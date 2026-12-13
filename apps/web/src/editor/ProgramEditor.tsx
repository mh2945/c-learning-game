import { MAIN_FILE, filesOf, isSeveralFiles, replaceFile, type Diagnostic, type Language, type SourceFile } from '@clg/core';
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { CodeEditor } from './CodeEditor.tsx';
import './editor.css';

export interface ProgramEditorProps {
  /** The whole program, of one file or of several (files.ts in core). */
  code: string;
  onChange(code: string): void;
  diagnostics: readonly Diagnostic[];
  fontPx: 24 | 12;
  /** C when left out. */
  language?: Language;
}

const count = (diagnostics: readonly Diagnostic[], file: string, severity: Diagnostic['severity']): number =>
  diagnostics.filter((d) => d.file === file && d.severity === severity).length;

/** What the compiler said of a file, in a word for its tab. */
function TabMark({ diagnostics, file }: { diagnostics: readonly Diagnostic[]; file: string }) {
  const errors = count(diagnostics, file, 'error');
  const warnings = count(diagnostics, file, 'warning');
  if (errors + warnings === 0) return null;
  return (
    <span className="file-tab__mark" data-severity={errors > 0 ? 'error' : 'warning'}>
      {errors > 0 ? `오류 ${errors}개` : `경고 ${warnings}개`}
    </span>
  );
}

/**
 * The editor of a program: one file fills it, several share it behind tabs, opened on the one with main. The files are the
 * mission's own; a learner changes their text, never the list. Each tab says what the last compile found in its file.
 */
export function ProgramEditor({ code, onChange, diagnostics, fontPx, language = 'c' }: ProgramEditorProps) {
  const main = MAIN_FILE[language];
  if (isSeveralFiles(code)) {
    return <FileTabs main={main} files={filesOf(code)} code={code} onChange={onChange} diagnostics={diagnostics} fontPx={fontPx} />;
  }
  return <CodeEditor value={code} onChange={onChange} diagnostics={diagnostics} fontPx={fontPx} label={main} />;
}

function FileTabs({ main, files, code, onChange, diagnostics, fontPx }: Omit<ProgramEditorProps, 'language'> & { main: string; files: SourceFile[] }) {
  const [chosen, setChosen] = useState(main);
  const baseId = useId();
  const tabs = useRef(new Map<string, HTMLButtonElement>());
  const at = Math.max(0, files.findIndex((f) => f.name === chosen));
  const file = files[at];
  const name = file?.name ?? main;
  // One array for as long as the diagnostics stay: the editor marks the code again whenever it gets another.
  const own = useMemo(() => diagnostics.filter((d) => d.file === name), [diagnostics, name]);

  const open = (index: number): void => {
    const next = files[(index + files.length) % files.length];
    if (next === undefined) return;
    setChosen(next.name);
    tabs.current.get(next.name)?.focus();
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: files.length - 1 }[event.key];
    if (to === undefined || event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    open(to);
  };

  return (
    <div className="program-editor">
      <div role="tablist" aria-label="파일" className="file-tabs" onKeyDown={onKeyDown}>
        {files.map((f, i) => (
          <button
            key={f.name}
            ref={(el) => {
              if (el === null) tabs.current.delete(f.name);
              else tabs.current.set(f.name, el);
            }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${i}`}
            aria-selected={i === at}
            aria-controls={`${baseId}-panel`}
            tabIndex={i === at ? 0 : -1}
            className="file-tab"
            onClick={() => setChosen(f.name)}
          >
            {f.name}
            <TabMark diagnostics={diagnostics} file={f.name} />
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${at}`} className="program-editor__panel">
        {/* A file ends with a line end of its own; the editor shows the text before it, so none has to be typed. */}
        <CodeEditor
          key={name}
          value={(file?.text ?? '').replace(/\r?\n$/, '')}
          onChange={(text) => onChange(replaceFile(code, name, `${text}\n`))}
          diagnostics={own}
          fontPx={fontPx}
          label={name}
        />
      </div>
    </div>
  );
}
