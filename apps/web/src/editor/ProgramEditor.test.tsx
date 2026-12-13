import { filesOf, type Diagnostic, type Language } from '@clg/core';
import { EditorView } from '@codemirror/view';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ProgramEditor } from './ProgramEditor.tsx';

const PROGRAM = '// === gate.h ===\nint unlock(int n);\n// === gate.c ===\n#include "gate.h"\n// === main.c ===\nint main(void) { return 0; }\n';
const NONE: readonly Diagnostic[] = [];

interface ScreenProps {
  start: string;
  diagnostics?: readonly Diagnostic[];
  onCode?: (code: string) => void;
  language?: Language;
}

function Screen({ start, diagnostics = NONE, onCode, language = 'c' }: ScreenProps) {
  const [code, setCode] = useState(start);
  return (
    <ProgramEditor
      code={code}
      onChange={(next) => {
        setCode(next);
        onCode?.(next);
      }}
      diagnostics={diagnostics}
      fontPx={24}
      language={language}
    />
  );
}

function view(): EditorView {
  const dom = document.querySelector<HTMLElement>('.cm-editor');
  const found = dom === null ? null : EditorView.findFromDOM(dom);
  if (found === null) throw new Error('no editor on screen');
  return found;
}
const shown = (): string => view().state.doc.toString();
const type = (text: string, at: number): void => view().dispatch({ changes: { from: at, insert: text } });

describe('ProgramEditor', () => {
  it('is a plain editor for a program of one file', () => {
    render(<Screen start={'int main(void) { return 0; }\n'} />);
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.getByRole('textbox', { name: 'main.c' })).toBeInTheDocument();
    expect(shown()).toBe('int main(void) { return 0; }\n');
  });

  it('calls a C++ program by its own file, and opens on it among several', () => {
    const { unmount } = render(<Screen start={'int main() {}\n'} language="cpp" />);
    expect(screen.getByRole('textbox', { name: 'main.cpp' })).toBeInTheDocument();
    unmount();
    render(<Screen start={PROGRAM.replace('gate.h ===', 'gate.hpp ===').replaceAll('.c ===', '.cpp ===')} language="cpp" />);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['gate.hpp', 'gate.cpp', 'main.cpp']);
    expect(screen.getByRole('tab', { name: 'main.cpp' })).toHaveAttribute('aria-selected', 'true');
  });

  it('has a tab for each file and opens on main.c', () => {
    render(<Screen start={PROGRAM} />);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['gate.h', 'gate.c', 'main.c']);
    expect(screen.getByRole('tab', { name: 'main.c' })).toHaveAttribute('aria-selected', 'true');
    expect(shown()).toBe('int main(void) { return 0; }');
    expect(screen.getByRole('tabpanel', { name: 'main.c' })).toContainElement(screen.getByRole('textbox', { name: 'main.c' }));
  });

  it('edits the chosen file and keeps the others', async () => {
    const onCode = vi.fn<(code: string) => void>();
    const user = userEvent.setup();
    render(<Screen start={PROGRAM} onCode={onCode} />);
    await user.click(screen.getByRole('tab', { name: 'gate.h' }));
    expect(shown()).toBe('int unlock(int n);');
    type('// 문\n', 0);
    const files = filesOf(onCode.mock.lastCall?.[0] ?? '');
    expect(files.map((f) => f.text)).toEqual(['// 문\nint unlock(int n);\n', '#include "gate.h"\n', 'int main(void) { return 0; }\n']);
    await user.click(screen.getByRole('tab', { name: 'gate.c' }));
    expect(shown()).toBe('#include "gate.h"');
    await user.click(screen.getByRole('tab', { name: 'gate.h' }));
    expect(shown()).toBe('// 문\nint unlock(int n);');
  });

  it('leaves the text alone while the end of a file is typed and emptied', async () => {
    const user = userEvent.setup();
    render(<Screen start={PROGRAM} />);
    await user.click(screen.getByRole('tab', { name: 'gate.c' }));
    const editor = view();
    for (const text of ['', 'int a;', 'int a;\n', 'int a;\n\n', 'int a;']) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: text } });
      expect(shown()).toBe(text);
    }
    expect(view()).toBe(editor);
  });

  it('moves between the tabs with the arrow keys', async () => {
    const user = userEvent.setup();
    render(<Screen start={PROGRAM} />);
    screen.getByRole('tab', { name: 'main.c' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'gate.h' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'gate.h' })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'gate.c' })).toHaveFocus();
    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'gate.h' })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'main.c' })).toHaveFocus();
  });

  it('marks what the compiler said of each file on its tab, and only the open file in the code', () => {
    const diagnostics: Diagnostic[] = [
      { file: 'gate.c', line: 1, column: 1, severity: 'error', message: 'a' },
      { file: 'gate.c', line: 1, column: 2, severity: 'warning', message: 'b' },
      { file: 'gate.h', line: 1, column: 1, severity: 'warning', message: 'c' },
      { line: 0, column: 0, severity: 'error', message: 'duplicate symbol' },
    ];
    render(<Screen start={PROGRAM} diagnostics={diagnostics} />);
    expect(within(screen.getByRole('tab', { name: /^gate\.c/ })).getByText('오류 1개')).toBeInTheDocument();
    expect(within(screen.getByRole('tab', { name: /^gate\.h/ })).getByText('경고 1개')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'main.c' })).toBeInTheDocument();
    expect(document.querySelector('.cm-lintRange-error, .cm-lintRange-warning')).toBeNull();
  });
});
