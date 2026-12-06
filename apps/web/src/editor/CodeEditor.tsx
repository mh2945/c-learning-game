import type { Diagnostic } from '@clg/core';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { cpp } from '@codemirror/lang-cpp';
import { HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { lintGutter, setDiagnostics } from '@codemirror/lint';
import { Annotation, Compartment, EditorState, type Extension } from '@codemirror/state';
import { EditorView, keymap, lineNumbers } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { useEffect, useId, useRef } from 'react';
import { toCmDiagnostics } from './diagnostics.ts';
import './editor.css';

const TAB_NOTICE = 'Esc 다음 Tab을 누르면 편집기를 빠져나갑니다.';

/** Marks the transactions that bring in a new `value` from outside, so they do not echo to onChange. */
const fromProps = Annotation.define<boolean>();

/** Code colours on the plate (design §6.1 --syn-*). */
const plateHighlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.modifier, tags.controlKeyword, tags.operatorKeyword], color: 'var(--syn-keyword)' },
  { tag: [tags.typeName, tags.standard(tags.typeName)], color: 'var(--syn-keyword)' },
  { tag: [tags.processingInstruction, tags.macroName], color: 'var(--syn-keyword)' },
  { tag: [tags.string, tags.character, tags.special(tags.string)], color: 'var(--syn-string)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'var(--syn-number)' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: 'var(--syn-comment)' },
]);

/**
 * The editor on a 조판대 plate. The lint marks are proofreader's marks: an error is a bright seal
 * square in the margin and a wavy rule (or, where something is missing, an insertion caret) in the
 * code; a warning is a gold triangle and a dotted rule; a note a hollow square. The note that opens
 * over a mark is a paper slip.
 */
const plateTheme = EditorView.theme(
  {
    '&': { color: 'var(--plate-text)', backgroundColor: 'var(--plate)' },
    '&.cm-focused': { outline: 'var(--bw) solid var(--gold)', outlineOffset: '-2px' },
    '.cm-scroller': { fontFamily: 'var(--font-code)', scrollbarColor: 'var(--brass) var(--plate-2)' },
    '.cm-content': { caretColor: 'var(--plate-text)', padding: 'var(--s-2) 0' },
    '.cm-line': { padding: '0 var(--s-3) 0 var(--s-2)' },
    '.cm-gutters': {
      color: 'var(--plate-muted)',
      backgroundColor: 'var(--plate)',
      borderRight: '1px solid var(--plate-line)',
    },
    '.cm-lineNumbers .cm-gutterElement': { padding: '0 var(--s-2) 0 var(--s-1)' },
    '.cm-gutter-lint': { width: 'calc(10px + 2 * var(--s-2))' },
    '.cm-gutter-lint .cm-gutterElement': { display: 'flex', alignItems: 'center', padding: '0 var(--s-2)' },
    '.cm-lint-marker': { content: 'normal', boxSizing: 'border-box', width: '10px', height: '10px' },
    '.cm-lint-marker-error': { backgroundColor: 'var(--seal-light)' },
    '.cm-lint-marker-warning': {
      width: '0',
      height: '0',
      borderStyle: 'solid',
      borderWidth: '0 6px 10px',
      borderColor: 'transparent transparent var(--gold)',
    },
    '.cm-lint-marker-info': { border: 'var(--bw) solid var(--plate-muted)' },
    '.cm-lintRange': { backgroundImage: 'none', paddingBottom: '0', textUnderlineOffset: '4px' },
    '.cm-lintRange-error': { textDecoration: 'underline wavy var(--seal-light) 2px' },
    '.cm-lintRange-warning': { textDecoration: 'underline dotted var(--gold) 2px' },
    '.cm-lintRange-info, .cm-lintRange-hint': { textDecoration: 'underline dotted var(--plate-muted) 2px' },
    // The insertion caret where clang wants something added (an empty mark at the end of a line).
    '.cm-lintPoint:after': {
      left: '-4px',
      borderLeft: '4px solid transparent',
      borderRight: '4px solid transparent',
      borderBottom: '6px solid var(--seal-light)',
    },
    '.cm-lintPoint-warning:after': { borderBottomColor: 'var(--gold)' },
    '.cm-lintPoint-info:after, .cm-lintPoint-hint:after': { borderBottomColor: 'var(--plate-muted)' },
    '.cm-tooltip': {
      color: 'var(--ink)',
      backgroundColor: 'var(--paper-hi)',
      border: 'var(--bw) solid var(--ink)',
      boxShadow: '4px 4px 0 var(--ink-deep)',
    },
    '.cm-tooltip-lint': { maxWidth: '480px' },
    '.cm-diagnostic': {
      padding: 'var(--s-2) var(--s-3)',
      font: 'var(--fs-body)/var(--lh-body) var(--font-body)',
      borderLeft: '6px solid var(--ink-soft)',
    },
    '.cm-diagnostic-error': { borderLeftColor: 'var(--seal)' },
    '.cm-diagnostic-warning': { borderLeftColor: 'var(--ochre-text)' },
  },
  { dark: true },
);

/** The code size: the editor tokens at 24 (they follow the setting too), 12px on 20px lines at 12. */
function sizeTheme(fontPx: 24 | 12): Extension {
  const size =
    fontPx === 24
      ? { fontSize: 'var(--fs-editor)', lineHeight: 'var(--lh-editor)' }
      : { fontSize: '12px', lineHeight: '20px' };
  return EditorView.theme({ '.cm-scroller': size });
}

function contentAttributes(label: string, noticeId: string): Extension {
  return EditorView.contentAttributes.of({ 'aria-label': label, 'aria-describedby': noticeId });
}

export interface CodeEditorProps {
  /** The text. Typing reports through onChange; a different value from outside replaces the text. */
  value: string;
  onChange(value: string): void;
  /** Marked in the code (line 0 has no place there and is skipped). */
  diagnostics: readonly Diagnostic[];
  fontPx: 24 | 12;
  /** The editor's accessible name. */
  label: string;
}

/**
 * A CodeMirror 6 editor for C on a dark plate: line numbers, undo history, C highlighting, a lint
 * gutter, and Tab to indent. Esc then Tab leaves it (CodeMirror's tab focus mode), as the notice above
 * it says. The view is made once on mount; later props reach it through transactions.
 */
export function CodeEditor({ value, onChange, diagnostics, fontPx, label }: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const noticeId = useId();
  const sizeSlot = useRef(new Compartment());
  const attrSlot = useRef(new Compartment());
  const reportChange = useRef(onChange);
  const initial = useRef({ value, fontPx, label, noticeId });

  useEffect(() => {
    reportChange.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const host = hostRef.current;
    if (host === null) return;
    const first = initial.current;
    const view = new EditorView({
      parent: host,
      state: EditorState.create({
        doc: first.value,
        extensions: [
          lintGutter(),
          lineNumbers(),
          history(),
          cpp(),
          indentUnit.of('    '),
          EditorState.tabSize.of(4),
          keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
          syntaxHighlighting(plateHighlight),
          plateTheme,
          sizeSlot.current.of(sizeTheme(first.fontPx)),
          attrSlot.current.of(contentAttributes(first.label, first.noticeId)),
          EditorView.updateListener.of((update) => {
            if (!update.docChanged || update.transactions.some((tr) => tr.annotation(fromProps) === true)) return;
            reportChange.current(update.state.doc.toString());
          }),
        ],
      }),
    });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (view === null || view.state.doc.toString() === value) return;
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: value },
      annotations: fromProps.of(true),
    });
  }, [value]);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: sizeSlot.current.reconfigure(sizeTheme(fontPx)) });
  }, [fontPx]);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: attrSlot.current.reconfigure(contentAttributes(label, noticeId)) });
  }, [label, noticeId]);

  useEffect(() => {
    const view = viewRef.current;
    if (view === null) return;
    view.dispatch(setDiagnostics(view.state, toCmDiagnostics(view.state.doc, diagnostics)));
  }, [diagnostics]);

  return (
    <div className="code-editor">
      <p id={noticeId} className="code-editor__notice">
        {TAB_NOTICE}
      </p>
      <div ref={hostRef} className="code-editor__host" />
    </div>
  );
}
