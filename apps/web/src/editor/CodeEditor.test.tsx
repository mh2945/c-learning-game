import type { Diagnostic } from '@clg/core';
import { EditorView } from '@codemirror/view';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CodeEditor, type CodeEditorProps } from './CodeEditor.tsx';

const STARTER = '#include <stdio.h>\nint main(void) {\n  return 0;\n}';
const NOTICE = 'Esc 다음 Tab을 누르면 편집기를 빠져나갑니다. Ctrl+M을 누르면 다시 누를 때까지 Tab만으로 빠져나갑니다.';

function props(overrides: Partial<CodeEditorProps> = {}): CodeEditorProps {
  return { value: STARTER, onChange: () => {}, diagnostics: [], fontPx: 24, label: 'main.c', ...overrides };
}

function editorView(): EditorView {
  const dom = document.querySelector<HTMLElement>('.cm-editor');
  const view = dom === null ? null : EditorView.findFromDOM(dom);
  if (view === null) throw new Error('no editor on screen');
  return view;
}

const content = (): HTMLElement => screen.getByRole('textbox', { name: 'main.c' });

describe('CodeEditor', () => {
  it('shows the value in an editor named by its label, with the way out above it', () => {
    render(<CodeEditor {...props()} />);
    expect(content()).toHaveTextContent('int main(void) {');
    expect(editorView().state.doc.toString()).toBe(STARTER);
    expect(screen.getByText(NOTICE)).toBeInTheDocument();
    expect(content()).toHaveAccessibleDescription(NOTICE);
    // The notice comes first in reading order.
    const notice = screen.getByText(NOTICE);
    expect(notice.compareDocumentPosition(content()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('calls onChange with the whole text as the learner types', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<CodeEditor {...props({ onChange })} />);
    const view = editorView();
    view.dispatch({ selection: { anchor: view.state.doc.line(3).to } });
    await user.click(content());
    view.dispatch({ selection: { anchor: view.state.doc.line(3).to } });
    await user.keyboard('x');
    expect(onChange).toHaveBeenLastCalledWith(STARTER.replace('return 0;', 'return 0;x'));
  });

  it('marks a diagnostic in the code and moves with new ones', () => {
    const diagnostics: Diagnostic[] = [{ line: 2, column: 5, severity: 'error', message: 'oops', hint: '고치십시오.' }];
    const { rerender } = render(<CodeEditor {...props()} />);
    expect(document.querySelector('.cm-lintRange-error')).toBeNull();

    rerender(<CodeEditor {...props({ diagnostics })} />);
    const mark = document.querySelector('.cm-lintRange-error');
    expect(mark).not.toBeNull();
    expect(mark?.textContent).toBe('m');

    rerender(<CodeEditor {...props({ diagnostics: [] })} />);
    expect(document.querySelector('.cm-lintRange-error')).toBeNull();
  });

  it('sets the code size from fontPx: 24 by the editor tokens, 12 at 12px', () => {
    const { rerender } = render(<CodeEditor {...props()} />);
    const scroller = document.querySelector<HTMLElement>('.cm-scroller');
    if (scroller === null) throw new Error('no scroller');
    expect(getComputedStyle(scroller).fontSize).not.toBe('12px');

    rerender(<CodeEditor {...props({ fontPx: 12 })} />);
    expect(getComputedStyle(scroller).fontSize).toBe('12px');
    expect(getComputedStyle(scroller).lineHeight).toBe('20px');
  });

  it('takes a new value from outside without calling onChange', () => {
    const onChange = vi.fn();
    const { rerender } = render(<CodeEditor {...props({ onChange })} />);
    rerender(<CodeEditor {...props({ onChange, value: 'int x;' })} />);
    expect(editorView().state.doc.toString()).toBe('int x;');
    expect(onChange).not.toHaveBeenCalled();
  });

  describe('the way out', () => {
    /** The editor between two buttons, its caret at the end of line 3, the clock under the test's control. */
    async function renderBetweenButtons() {
      let now = 1_000_000;
      vi.spyOn(Date, 'now').mockImplementation(() => now);
      const user = userEvent.setup();
      render(
        <>
          <button type="button">before</button>
          <CodeEditor {...props()} />
          <button type="button">after</button>
        </>,
      );
      await user.click(content());
      const view = editorView();
      view.dispatch({ selection: { anchor: view.state.doc.line(3).to } });
      return { user, view, wait: (ms: number) => (now += ms) };
    }

    it('leaves on Escape then Tab however long the learner waits in between', async () => {
      const { user, wait } = await renderBetweenButtons();
      await user.keyboard('{Escape}');
      wait(10_000);
      await user.keyboard('{Tab}');
      expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();
      expect(editorView().state.doc.toString()).toBe(STARTER);
    });

    it('leaves backwards on Escape then Shift+Tab', async () => {
      const { user, wait } = await renderBetweenButtons();
      await user.keyboard('{Escape}');
      wait(10_000);
      await user.keyboard('{Shift>}{Tab}{/Shift}');
      expect(screen.getByRole('button', { name: 'before' })).toHaveFocus();
    });

    it('indents again once the learner is back in the editor', async () => {
      const { user, view } = await renderBetweenButtons();
      await user.keyboard('{Escape}{Tab}');
      expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();

      await user.click(content());
      view.dispatch({ selection: { anchor: view.state.doc.line(3).to } });
      await user.keyboard('{Tab}');
      expect(content()).toHaveFocus();
      expect(view.state.doc.line(3).text).toBe('      return 0;');
    });

    it('lets Tab leave every time after Ctrl+M, until Ctrl+M again', async () => {
      const { user, view } = await renderBetweenButtons();
      await user.keyboard('{Control>}m{/Control}{Tab}');
      expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();

      await user.click(content());
      await user.keyboard('{Tab}');
      expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();

      await user.click(content());
      view.dispatch({ selection: { anchor: view.state.doc.line(3).to } });
      await user.keyboard('{Control>}m{/Control}{Tab}');
      expect(content()).toHaveFocus();
      expect(view.state.doc.line(3).text).toBe('      return 0;');
    });

    it('cancels the way out when another key comes after Escape', async () => {
      const { user, view } = await renderBetweenButtons();
      await user.keyboard('{Escape}x{Tab}');
      expect(content()).toHaveFocus();
      expect(view.state.doc.line(3).text).toBe('      return 0;x');
    });
  });

  it('keeps one editor across renders', () => {
    const { rerender } = render(<CodeEditor {...props()} />);
    const view = editorView();
    rerender(<CodeEditor {...props({ label: 'main.c', fontPx: 12 })} />);
    expect(editorView()).toBe(view);
    expect(document.querySelectorAll('.cm-editor')).toHaveLength(1);
  });
});
