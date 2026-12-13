import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import type { Options } from 'react-markdown';
import { describe, expect, it, vi } from 'vitest';
import { MarkdownView } from './MarkdownView.tsx';

// react-markdown as it is, counting the times it parses a source.
const markdownParses = vi.hoisted(() => ({ count: 0 }));
vi.mock('react-markdown', async (importOriginal) => {
  const actual: { default: (options: Readonly<Options>) => ReactElement } = await importOriginal();
  return {
    ...actual,
    default: (options: Readonly<Options>) => {
      markdownParses.count++;
      return actual.default(options);
    },
  };
});

const RUN = /^직접 실행해 보기/;
const HELLO = '#include <stdio.h>\nint main(void) {\n  printf("hi\\n");\n  return 0;\n}';
const BYE = 'int main(void) {\n  return 1;\n}';

const fence = (lang: string, code: string): string => '```' + lang + '\n' + code + '\n```';

describe('MarkdownView', () => {
  it('does not parse the lesson again when the screen around it re-renders with the same props', () => {
    const onRunCode = (): void => {};
    function Screen({ tick }: { tick: number }) {
      return (
        <>
          <p>{tick}</p>
          <MarkdownView source={fence('c', HELLO)} onRunCode={onRunCode} runDisabledReason={null} />
        </>
      );
    }
    const { rerender } = render(<Screen tick={1} />);
    const parses = markdownParses.count;
    rerender(<Screen tick={2} />);
    expect(markdownParses.count).toBe(parses);
  });

  it('drops inline HTML and keeps the text around it', () => {
    const { container } = render(<MarkdownView source="a <b>x</b> c" />);
    expect(container.querySelector('b')).toBeNull();
    expect(container).toHaveTextContent('a x c');
  });

  it('drops an HTML block with its text', () => {
    const { container } = render(<MarkdownView source="<script>alert(1)</script>" />);
    expect(container.querySelector('script')).toBeNull();
    expect(container).not.toHaveTextContent('alert(1)');
  });

  it('renders no images, so nothing is fetched', () => {
    const { container } = render(<MarkdownView source="![x](http://example.com/x.png)" />);
    expect(container.querySelector('img')).toBeNull();
  });

  it('runs a c block exactly as written, without the last line break', async () => {
    const user = userEvent.setup();
    const onRunCode = vi.fn();
    const { container } = render(<MarkdownView source={fence('c', HELLO)} onRunCode={onRunCode} />);
    expect(container.querySelector('.plate code')).toHaveTextContent('printf("hi\\n");');

    // One block: the name is the visible text alone.
    await user.click(screen.getByRole('button', { name: '직접 실행해 보기' }));
    expect(onRunCode).toHaveBeenCalledExactlyOnceWith(HELLO);
  });

  it('runs a C++ block the same way', async () => {
    const onRunCode = vi.fn();
    render(<MarkdownView source={fence('cpp', 'int main() {}')} onRunCode={onRunCode} />);
    await userEvent.click(screen.getByRole('button', { name: RUN }));
    expect(onRunCode).toHaveBeenCalledExactlyOnceWith('int main() {}');
  });

  it('gives no run button to other code blocks or to inline code', () => {
    const source = [fence('text', 'hello'), '`printf`를 씁니다.', fence('', 'plain'), fence('C', HELLO)].join('\n\n');
    const { container } = render(<MarkdownView source={source} onRunCode={vi.fn()} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.querySelector('.plate')).toBeNull();
    expect(screen.getByText('printf').tagName).toBe('CODE');
    expect(screen.getByText('hello').closest('pre')).not.toBeNull();
  });

  it('shows a c block on a plate with no button when nothing can run it', () => {
    const { container } = render(<MarkdownView source={fence('c', HELLO)} />);
    expect(container.querySelector('.plate code')).not.toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('numbers the run buttons in their names when there are several examples', async () => {
    const user = userEvent.setup();
    const onRunCode = vi.fn();
    render(<MarkdownView source={[fence('c', HELLO), '사이 문단', fence('c', BYE)].join('\n\n')} onRunCode={onRunCode} />);

    const buttons = screen.getAllByRole('button', { name: RUN });
    expect(buttons.map((b) => b.textContent)).toEqual(['직접 실행해 보기, 예제 1', '직접 실행해 보기, 예제 2']);
    expect(buttons[1]).toHaveAccessibleName('직접 실행해 보기, 예제 2');
    // The ordinal is for assistive technology only; the visible label stays the same.
    expect(within(buttons[1]!).getByText(', 예제 2')).toHaveClass('visually-hidden');

    await user.click(buttons[1]!);
    expect(onRunCode).toHaveBeenCalledExactlyOnceWith(BYE);
  });

  it('keeps the run button disabled with its reason beside it', async () => {
    const user = userEvent.setup();
    const onRunCode = vi.fn();
    const reason = '컴파일러 준비 중이라 아직 실행할 수 없습니다.';
    render(<MarkdownView source={fence('c', HELLO)} onRunCode={onRunCode} runDisabledReason={reason} />);

    const button = screen.getByRole('button', { name: RUN });
    // aria-disabled, not disabled: a run started from the keyboard keeps focus on the button.
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(reason)).toBeInTheDocument();
    expect(button).toHaveAccessibleDescription(reason);
    await user.click(button);
    expect(onRunCode).not.toHaveBeenCalled();
  });

  it('opens links in a new tab without a referrer', () => {
    render(<MarkdownView source="[cppreference](https://en.cppreference.com/w/c)" />);
    const link = screen.getByRole('link', { name: 'cppreference' });
    expect(link).toHaveAttribute('href', 'https://en.cppreference.com/w/c');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
  });

  it('never renders a javascript: link', () => {
    const { container } = render(<MarkdownView source="[x](javascript:alert(1))" />);
    for (const el of container.querySelectorAll('[href]')) {
      expect(el.getAttribute('href')).not.toMatch(/^\s*javascript:/i);
    }
  });

  it('sets every heading one level down, so the screen keeps its only h1', () => {
    render(<MarkdownView source={'# 하나\n\n## 둘\n\n### 셋'} />);
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: '하나' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: '둘' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 4, name: '셋' })).toBeInTheDocument();
  });

  it('leaves out a first heading that repeats the screen title', () => {
    render(<MarkdownView source={'# 첫 출력\n\n본문입니다.\n\n## 첫 출력'} omitHeading="첫 출력" />);
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    // Only the first heading: a later one with the same words stays.
    expect(screen.getByRole('heading', { level: 3, name: '첫 출력' })).toBeInTheDocument();
    expect(screen.getByText('본문입니다.')).toBeInTheDocument();
  });

  it('keeps a first heading with other words', () => {
    render(<MarkdownView source={'# 다른 제목\n\n본문입니다.'} omitHeading="첫 출력" />);
    expect(screen.getByRole('heading', { level: 2, name: '다른 제목' })).toBeInTheDocument();
  });
});
