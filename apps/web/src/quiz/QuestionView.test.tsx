import type { QuizItem, QuizTemplate } from '@clg/core';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { makeTestBundle } from '../test/fixture-bundle.ts';
import { QuestionView } from './QuestionView.tsx';

const RIGHT = '정답입니다.';
const WRONG = '오답입니다. 복습에 넣었습니다.';
const TAB_NOTICE = 'Esc 다음 Tab을 누르면 입력란을 빠져나갑니다.';
const PREVIEW = '보이지 않는 글자 표시: 공백 ·, 탭 →, 줄바꿈 ↵';

function template(id: string): QuizTemplate {
  const found = makeTestBundle().templates[id];
  if (found === undefined) throw new Error(`the fixture has no template ${id}`);
  return found;
}

const MCQ: QuizItem = { templateId: 'c01-q-mcq', variantIndex: 0, optionOrder: [2, 0, 1] };
const PREDICT: QuizItem = { templateId: 'c01-q-predict', variantIndex: 0, optionOrder: null };
const FILL: QuizItem = { templateId: 'c01-q-fill', variantIndex: 1, optionOrder: [1, 0] };
const BUG: QuizItem = { templateId: 'c01-q-bug', variantIndex: 0, optionOrder: null };

function renderQuestion(
  item: QuizItem,
  opts: { nextLabel?: string; meta?: ReactNode; before?: ReactNode; wrongText?: string } = {},
) {
  const onAnswered = vi.fn();
  const onNext = vi.fn();
  const user = userEvent.setup();
  render(
    <>
      {opts.before}
      <QuestionView
        template={template(item.templateId)}
        item={item}
        onAnswered={onAnswered}
        onNext={onNext}
        nextLabel={opts.nextLabel}
        meta={opts.meta}
        wrongText={opts.wrongText}
      />
    </>,
  );
  return { user, onAnswered, onNext };
}

function question(): HTMLElement {
  const el = document.querySelector<HTMLElement>('[data-template-id]');
  if (el === null) throw new Error('no question on screen');
  return el;
}

function option(originalIndex: number): HTMLElement {
  const el = question().querySelector<HTMLElement>(`[data-original-index="${originalIndex}"]`);
  if (el === null) throw new Error(`no option ${originalIndex}`);
  return el;
}

/** The feedback line that screen readers hear: one polite live region, there before any answer. */
function verdict(): HTMLElement {
  const el = question().querySelector<HTMLElement>('[aria-live="polite"]');
  if (el === null) throw new Error('the question has no live region');
  return el;
}

const nextButton = (name = '다음'): HTMLElement => screen.getByRole('button', { name });
const outputBox = (): HTMLElement => screen.getByRole('textbox', { name: '출력' });

/** Presses keys straight on the question, in one batch, the way a fast double press reaches it. */
function pressAtOnce(...keys: string[]): void {
  act(() => {
    for (const key of keys) question().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  });
}

describe('QuestionView', () => {
  it('marks the question with its template and variant, and shows the prompt', () => {
    renderQuestion({ ...MCQ, variantIndex: 1 }, { meta: <span>상자 2</span> });
    expect(question()).toHaveAttribute('data-template-id', 'c01-q-mcq');
    expect(question()).toHaveAttribute('data-variant-index', '1');
    expect(screen.getByText('printf로 나이(int)를 쓸 때 고르는 지정자는 무엇입니까?')).toBeInTheDocument();
    expect(screen.getByText('상자 2')).toBeInTheDocument();
    // Prompts never get a run button.
    expect(screen.queryByRole('button', { name: /직접 실행해 보기/ })).toBeNull();
  });

  describe('multiple choice', () => {
    it('shows the options in the shuffled order, each with its original index', () => {
      renderQuestion(MCQ);
      const options = within(question())
        .getAllByRole('button')
        .filter((b) => b.hasAttribute('data-original-index'));
      expect(options.map((b) => b.textContent)).toEqual(['1%c', '2%d', '3%s']);
      expect(options.map((b) => b.getAttribute('data-original-index'))).toEqual(['2', '0', '1']);
      expect(screen.getByRole('button', { name: '%d' })).toHaveAttribute('aria-keyshortcuts', '2');
    });

    it('grades the right option once, locks the options and opens the explanation', async () => {
      const { user, onAnswered } = renderQuestion(MCQ);
      expect(verdict()).toBeEmptyDOMElement();
      expect(screen.queryByText('%d는 int를 십진수로 씁니다.')).toBeNull();

      await user.click(option(0));
      expect(onAnswered).toHaveBeenCalledTimes(1);
      expect(onAnswered).toHaveBeenCalledWith({ correct: true });
      expect(verdict()).toHaveTextContent(RIGHT);
      for (const index of [0, 1, 2]) expect(option(index)).toBeDisabled();
      expect(screen.getByText('%d는 int를 십진수로 씁니다.')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: '근거 보기' })).toHaveAttribute(
        'href',
        'https://en.cppreference.com/w/c/io/fprintf',
      );
      expect(nextButton()).toHaveFocus();
    });

    it('shows the verdict without announcing it when the caller announces it elsewhere', async () => {
      const onAnswered = vi.fn();
      const user = userEvent.setup();
      render(
        <QuestionView
          template={template(MCQ.templateId)}
          item={MCQ}
          onAnswered={onAnswered}
          onNext={() => {}}
          announceVerdict={false}
        />,
      );
      expect(question().querySelector('[aria-live]')).toBeNull();
      await user.click(option(0));
      expect(question().querySelector('.question__verdict')).toHaveTextContent(RIGHT);
      expect(question().querySelector('[aria-live]')).toBeNull();
    });

    it('says only what the caller gives for a wrong answer when nothing goes into the review', async () => {
      const { user } = renderQuestion(MCQ, { wrongText: '오답입니다.' });
      await user.click(option(1));
      expect(verdict()).toHaveTextContent(/^×오답입니다\.$/);
      expect(screen.queryByText(/복습에 넣었습니다/)).not.toBeInTheDocument();
    });

    it('grades another option as wrong, puts it in review and shows the answer', async () => {
      const { user, onAnswered } = renderQuestion(MCQ);
      await user.click(option(1));
      expect(onAnswered).toHaveBeenCalledExactlyOnceWith({ correct: false });
      expect(verdict()).toHaveTextContent(WRONG);
      expect(screen.getByText('정답: %d')).toBeInTheDocument();
      expect(within(option(0)).getByText('정답')).toBeInTheDocument();
      expect(within(option(1)).getByText('고른 답')).toBeInTheDocument();
      expect(nextButton()).toHaveFocus();
    });

    it("draws an option's code between backticks as code, in the options and in the answer", async () => {
      const codeMcq: QuizTemplate = {
        ...template('c01-q-mcq'),
        variants: [
          {
            type: 'mcq',
            prompt: '무엇이 찍힙니까?',
            explain: '설명입니다.',
            options: ['`끝`만 찍힙니다', '*, / 와 <stdio.h>', '짝이 없는 ` 하나'],
            answer: 0,
          },
        ],
      };
      const user = userEvent.setup();
      const item: QuizItem = { templateId: 'c01-q-mcq', variantIndex: 0, optionOrder: [0, 1, 2] };
      render(<QuestionView template={codeMcq} item={item} onAnswered={vi.fn()} onNext={vi.fn()} />);
      expect(within(option(0)).getByText('끝').tagName).toBe('CODE');
      expect(screen.getByRole('button', { name: '끝만 찍힙니다' })).toBe(option(0));
      // Only the backticks mean anything: the rest is not Markdown, and a lone backtick is text.
      expect(option(1)).toHaveTextContent('2*, / 와 <stdio.h>');
      expect(option(2)).toHaveTextContent('3짝이 없는 ` 하나');

      await user.click(option(1));
      const answer = question().querySelector('.question__answer');
      expect(answer).toHaveTextContent(/^정답: 끝만 찍힙니다$/);
      expect(answer?.querySelector('code')).toHaveTextContent('끝');
    });

    it('chooses the option at the pressed number key', async () => {
      const { user, onAnswered } = renderQuestion(MCQ);
      expect(question()).toHaveFocus();
      await user.keyboard('2');
      expect(onAnswered).toHaveBeenCalledExactlyOnceWith({ correct: true });
      expect(within(option(0)).getByText('정답')).toBeInTheDocument();
      expect(within(question()).queryByText('고른 답')).toBeNull();
    });

    it('ignores number keys with Ctrl, Alt or Meta, while composing, past the last option, or in a field', async () => {
      const { user, onAnswered } = renderQuestion(MCQ, { meta: <input aria-label="메모" /> });
      fireEvent.keyDown(question(), { key: '1', ctrlKey: true });
      fireEvent.keyDown(question(), { key: '1', altKey: true });
      fireEvent.keyDown(question(), { key: '1', metaKey: true });
      fireEvent.keyDown(question(), { key: '1', isComposing: true });
      await user.keyboard('4');
      await user.type(screen.getByRole('textbox', { name: '메모' }), '1');
      expect(onAnswered).not.toHaveBeenCalled();
    });

    // A number key answers for good (and in battle draws a counterattack), so it acts only where the
    // learner is working: with focus inside the question (WCAG 2.1.4).
    it('answers number keys only while focus is inside the question', async () => {
      const { user, onAnswered } = renderQuestion(MCQ, { before: <button type="button">물러나기</button> });
      await user.click(screen.getByRole('button', { name: '물러나기' }));
      await user.keyboard('2');
      fireEvent.keyDown(document.body, { key: '2' });
      expect(onAnswered).not.toHaveBeenCalled();

      option(1).focus();
      await user.keyboard('2');
      expect(onAnswered).toHaveBeenCalledExactlyOnceWith({ correct: true });
    });

    it('answers only once however fast the presses come', async () => {
      const { user, onAnswered } = renderQuestion(MCQ);
      pressAtOnce('1', '2');
      expect(onAnswered).toHaveBeenCalledExactlyOnceWith({ correct: false });
      await user.dblClick(option(0));
      await user.keyboard('2');
      expect(onAnswered).toHaveBeenCalledTimes(1);
      expect(verdict()).toHaveTextContent(WRONG);
    });

    it('goes on with the given label', async () => {
      const { user, onNext } = renderQuestion(MCQ, { nextLabel: '전투로' });
      expect(screen.queryByRole('button', { name: '전투로' })).toBeNull();
      await user.click(option(0));
      await user.click(nextButton('전투로'));
      expect(onNext).toHaveBeenCalledTimes(1);
    });
  });

  describe('predict the output', () => {
    it('accepts the output with trailing spaces (lenient grading)', async () => {
      const { user, onAnswered } = renderQuestion(PREDICT);
      expect(document.querySelector('.plate code')?.textContent).toContain('printf("%d\\n", 40 + 0);');
      await user.type(outputBox(), '40 ');
      await user.click(screen.getByRole('button', { name: '답하기' }));
      expect(onAnswered).toHaveBeenCalledExactlyOnceWith({ correct: true });
      expect(verdict()).toHaveTextContent(RIGHT);
      expect(outputBox()).toHaveAttribute('readonly');
      expect(screen.getByRole('button', { name: '답하기' })).toBeDisabled();
      expect(screen.getByText('printf는 40 + 0의 값을 한 줄에 찍습니다.')).toBeInTheDocument();
      expect(nextButton()).toHaveFocus();
    });

    it('rejects a different output and shows the expected one with visible line ends', async () => {
      const { user, onAnswered } = renderQuestion(PREDICT);
      await user.type(outputBox(), '41');
      await user.click(screen.getByRole('button', { name: '답하기' }));
      expect(onAnswered).toHaveBeenCalledExactlyOnceWith({ correct: false });
      expect(verdict()).toHaveTextContent(WRONG);
      expect(screen.getByRole('figure', { name: '정답 출력' })).toHaveTextContent('40↵');
    });

    it('starts the answer box at three rows', () => {
      renderQuestion(PREDICT);
      expect(outputBox()).toHaveAttribute('rows', '3');
    });

    it('keeps 답하기 inert, focused and saying why, until the output is written; a space counts', async () => {
      const { user, onAnswered } = renderQuestion(PREDICT);
      const answer = screen.getByRole('button', { name: '답하기' });
      expect(answer).toHaveAttribute('aria-disabled', 'true');
      expect(answer).toHaveAccessibleDescription('출력을 먼저 적으십시오.');
      await user.click(answer);
      expect(onAnswered).not.toHaveBeenCalled();
      expect(answer).toHaveFocus();

      await user.type(outputBox(), ' ');
      expect(answer).not.toHaveAttribute('aria-disabled');
      expect(answer).not.toHaveAccessibleDescription();
      await user.click(answer);
      expect(onAnswered).toHaveBeenCalledExactlyOnceWith({ correct: false });
    });

    it('previews spaces, tabs and line ends under the field', async () => {
      const { user } = renderQuestion(PREDICT);
      await user.type(outputBox(), '4 0');
      await user.keyboard('{Tab}{Enter}x');
      expect(screen.getByRole('figure', { name: PREVIEW })).toHaveTextContent('4·0→↵ x');
    });

    it('types a tab at the caret with Tab, and leaves the field with Escape then Tab', async () => {
      const { user } = renderQuestion(PREDICT);
      expect(screen.getByText(TAB_NOTICE)).toBeInTheDocument();
      await user.type(outputBox(), 'ab');
      await user.keyboard('{ArrowLeft}{Tab}');
      expect(outputBox()).toHaveValue('a\tb');
      expect(outputBox()).toHaveFocus();

      await user.keyboard('{Escape}{Tab}');
      expect(outputBox()).not.toHaveFocus();
      expect(outputBox()).toHaveValue('a\tb');

      // Escape lets one Tab through, not every Tab after it.
      await user.click(outputBox());
      await user.keyboard('{Tab}');
      expect(outputBox()).toHaveFocus();
      expect(outputBox()).toHaveValue('a\tb\t');
    });

    it('leaves Tab and Escape to the IME while it composes', () => {
      renderQuestion(PREDICT);
      fireEvent.keyDown(outputBox(), { key: 'Escape', isComposing: true });
      const tab = fireEvent.keyDown(outputBox(), { key: 'Tab', isComposing: true });
      expect(tab).toBe(true);
      expect(outputBox()).toHaveValue('');
      // The composing Escape armed nothing: the next Tab still types a tab.
      expect(fireEvent.keyDown(outputBox(), { key: 'Tab' })).toBe(false);
      expect(outputBox()).toHaveValue('\t');
    });

    it('does not answer with number keys typed into the field', async () => {
      const { user, onAnswered } = renderQuestion(PREDICT);
      await user.type(outputBox(), '12');
      expect(onAnswered).not.toHaveBeenCalled();
      expect(outputBox()).toHaveValue('12');
    });
  });

  describe('fill in the blank', () => {
    it('draws one blank cell in the code and grades the chosen option', async () => {
      const { user, onAnswered } = renderQuestion(FILL);
      const code = document.querySelector('.plate code');
      expect(code?.querySelectorAll('.question__blank')).toHaveLength(1);
      expect(code?.textContent).not.toContain('____');
      expect(code?.textContent).toContain('12);');

      await user.click(option(0));
      expect(onAnswered).toHaveBeenCalledExactlyOnceWith({ correct: true });
      expect(code?.querySelector('.question__blank')).toHaveTextContent('%d');
    });

    it('grades the other option as wrong', async () => {
      const { user, onAnswered } = renderQuestion(FILL);
      await user.click(option(1));
      expect(onAnswered).toHaveBeenCalledExactlyOnceWith({ correct: false });
      expect(screen.getByText('정답: %d')).toBeInTheDocument();
    });
  });

  describe('find the bug', () => {
    it('makes each code line a button and grades the chosen line', async () => {
      const { user, onAnswered } = renderQuestion(BUG);
      const lines = ['1행', '2행', '3행', '4행'].map((name) => screen.getByRole('button', { name }));
      expect(lines[2]).toHaveAccessibleDescription('/* hi printf("hi\\n");');
      expect(screen.queryByRole('button', { name: '5행' })).toBeNull();

      await user.click(screen.getByRole('button', { name: '3행' }));
      expect(screen.getByRole('button', { name: '3행' })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByRole('button', { name: '2행' })).toHaveAttribute('aria-pressed', 'false');
      await user.click(screen.getByRole('button', { name: '이 줄이 틀렸습니다' }));
      expect(onAnswered).toHaveBeenCalledExactlyOnceWith({ correct: true });
      expect(verdict()).toHaveTextContent(RIGHT);
      expect(screen.getByRole('button', { name: '1행' })).toBeDisabled();
      expect(nextButton()).toHaveFocus();
    });

    it('grades another line as wrong and names the right one', async () => {
      const { user, onAnswered } = renderQuestion(BUG);
      await user.click(screen.getByRole('button', { name: '2행' }));
      await user.click(screen.getByRole('button', { name: '이 줄이 틀렸습니다' }));
      expect(onAnswered).toHaveBeenCalledExactlyOnceWith({ correct: false });
      expect(screen.getByText('정답: 3행')).toBeInTheDocument();
    });

    it('keeps the confirm button inert until a line is chosen', async () => {
      const { user, onAnswered } = renderQuestion(BUG);
      const confirm = screen.getByRole('button', { name: '이 줄이 틀렸습니다' });
      expect(confirm).toHaveAttribute('aria-disabled', 'true');
      expect(confirm).toHaveAccessibleDescription('틀린 줄을 먼저 고르십시오.');
      await user.click(confirm);
      expect(onAnswered).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: '1행' }));
      expect(confirm).not.toHaveAttribute('aria-disabled');
      // Pressing the chosen line again lets it go.
      await user.click(screen.getByRole('button', { name: '1행' }));
      expect(screen.getByRole('button', { name: '1행' })).toHaveAttribute('aria-pressed', 'false');
      expect(confirm).toHaveAttribute('aria-disabled', 'true');
    });
  });
});

describe('a question whose code has several files', () => {
  const FILES = '// === gate.h ===\nint unlock(int n);\n// === main.c ===\n#include "gate.h"\nint main(void) { return ____; }';
  const show = (variant: QuizTemplate['variants'][number]) => {
    const item: QuizItem = { templateId: 'c01-q-bug', variantIndex: 0, optionOrder: variant.type === 'fill-blank' ? [0, 1] : null };
    const onAnswered = vi.fn();
    const question = { ...template('c01-q-bug'), type: variant.type, variants: [variant] };
    render(<QuestionView template={question} item={item} onAnswered={onAnswered} onNext={() => {}} />);
    return { user: userEvent.setup(), onAnswered };
  };
  const base = { prompt: '문제', explain: '설명' };

  it('names each file above its code, without the mark lines', () => {
    show({ type: 'predict-output', ...base, code: FILES.replace('____', '0'), expected: '0' });
    const plate = question().querySelector('.question__code');
    expect(plate?.textContent).not.toContain('===');
    expect([...(plate?.querySelectorAll('.file-name') ?? [])].map((e) => e.textContent)).toEqual(['gate.h', 'main.c']);
    expect(plate?.textContent).toContain('int main(void) { return 0; }');
  });

  it('keeps the blank of a fill-in question', () => {
    show({ type: 'fill-blank', ...base, code: FILES, options: ['0', '1'], answer: 0 });
    expect(question().querySelectorAll('.question__blank')).toHaveLength(1);
    expect(question().querySelectorAll('.file-name')).toHaveLength(2);
  });

  it('counts the lines of a find-the-bug question by file, and answers with the line of the whole text', async () => {
    const { user, onAnswered } = show({ type: 'find-bug', ...base, code: FILES.replace('____', '0'), bugLine: 2, fixed: '' });
    expect(screen.getAllByRole('button', { name: /행$/ }).map((b) => b.getAttribute('aria-label'))).toEqual(['gate.h 1행', 'main.c 1행', 'main.c 2행']);
    await user.click(screen.getByRole('button', { name: 'main.c 2행' }));
    await user.click(screen.getByRole('button', { name: '이 줄이 틀렸습니다' }));
    expect(onAnswered).toHaveBeenCalledTimes(1);
    expect(screen.getByText('정답: gate.h 1행')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'gate.h 1행' })).toHaveAttribute('data-bug', 'true');
  });
});
