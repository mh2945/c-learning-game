import type { Diagnostic, LeftFile, RunResponse, TestRunResult } from '@clg/core';
import { useId } from 'react';
import { placeLabel } from '../editor/diagnostics.ts';
import { isSkipped, outcomeText, TIMEOUT_OUTPUT_NOTE } from './results.ts';
import './run-output.css';

const RUN_TEXT = {
  running: '실행 중…',
  finished: '실행을 마쳤습니다.',
  idle: '실행하면 결과가 여기에 찍힙니다.',
  noOutput: '(출력 없음)',
  stdout: '표준 출력',
  stderr: '표준 오류',
} as const;

const SEVERITY_NAMES = {
  error: '오류',
  warning: '경고',
  note: '참고',
} as const satisfies Record<Diagnostic['severity'], string>;

/** The headline of a compile failure. Only errors count: a failed link can leave none at all. */
function compileFailureText(diagnostics: readonly Diagnostic[]): string {
  const errors = diagnostics.filter((d) => d.severity === 'error').length;
  return errors === 0
    ? '컴파일하지 못했습니다. 오류를 고친 뒤 다시 실행하십시오.'
    : `컴파일하지 못했습니다. 오류 ${errors}개를 고친 뒤 다시 실행하십시오.`;
}

/** A timeout that really ran (not one skipped after an earlier timeout): the runner dropped its output. */
function lostOutput(result: TestRunResult | undefined): boolean {
  return result !== undefined && result.outcome === 'timeout' && !isSkipped(result);
}

function Diagnostics({ diagnostics }: { diagnostics: readonly Diagnostic[] }) {
  return (
    <ul className="run-output__diags">
      {diagnostics.map((d, i) => (
        // A response's list never changes, and clang may repeat a diagnostic word for word.
        <li key={i} className="run-output__diag" data-severity={d.severity}>
          <p className="run-output__where">
            {SEVERITY_NAMES[d.severity]}
            {placeLabel(d) !== '' && <span className="run-output__line">{placeLabel(d)}</span>}
          </p>
          {d.hint !== undefined && <p className="run-output__hint">{d.hint}</p>}
          <p className="run-output__message">
            <code lang="en">{d.message}</code>
          </p>
        </li>
      ))}
    </ul>
  );
}

function Stream({ label, text, empty = RUN_TEXT.noOutput }: { label: string; text: string; empty?: string }) {
  const captionId = useId();
  return (
    <figure className="run-output__stream" aria-labelledby={captionId}>
      <figcaption id={captionId} className="run-output__label">
        {label}
      </figcaption>
      {text === '' ? <p className="run-output__empty">{empty}</p> : <pre>{text}</pre>}
    </figure>
  );
}

/** A file the program left: its text, or the bytes of one that is not a text. */
function FileLeft({ file }: { file: LeftFile }) {
  const label = `남긴 파일 ${file.name} (${file.size}바이트)`;
  if (file.text !== undefined) return <Stream label={label} text={file.text} empty="(빈 파일)" />;
  const shown = file.hex ?? '';
  const more = file.size > shown.split(' ').length ? ' …' : '';
  return <Stream label={`${label}, 16진수로 적은 바이트`} text={shown + more} />;
}

export interface RunOutputProps {
  response: RunResponse | null;
  /** Why the run could not happen at all (the runner rejected). */
  error: string | null;
  /** A run is on its way: the plate says so and shows nothing older. */
  running?: boolean;
  /**
   * List a compile failure's diagnostics on the plate (the default). The mission screen turns this off:
   * its proof slips under the editor list them already.
   */
  listDiagnostics?: boolean;
}

/**
 * The result plate of one run: its stdout (and stderr apart) and the files it left, or why it did not compile with every
 * diagnostic, the Korean explanation before the compiler's own words. A run that did not end normally
 * says why (`outcomeText`). One polite live region, always mounted, carries the headline (running,
 * finished, how the program stopped, the compile failure, the error), never the output.
 */
export function RunOutput({ response, error, running = false, listDiagnostics = true }: RunOutputProps) {
  const titleId = useId();
  const compiled = response?.compile.ok ?? false;
  const result = compiled ? response?.results[0] : undefined;

  let status = '';
  let failed = false;
  if (running) {
    status = RUN_TEXT.running;
  } else if (error !== null) {
    status = error;
    failed = true;
  } else if (response !== null && !compiled) {
    failed = true;
    status = compileFailureText(response.compile.diagnostics);
  } else if (response !== null) {
    failed = result !== undefined && result.outcome !== 'ok';
    status = result !== undefined && failed ? outcomeText(result) : (result?.leak ?? RUN_TEXT.finished);
  }
  const shown = !running && error === null;

  return (
    <section className="plate run-output" aria-labelledby={titleId}>
      <p className="run-output__head">
        <span id={titleId} className="run-output__title">
          실행 결과
        </span>
        {shown && result?.outcome === 'ok' && <span className="run-output__outcome">{outcomeText(result)}</span>}
      </p>
      <p className="run-output__status" aria-live="polite" data-failed={failed}>
        {status}
      </p>
      {shown && response === null && <p className="run-output__idle">{RUN_TEXT.idle}</p>}
      {shown && response !== null && !compiled && listDiagnostics && (
        <Diagnostics diagnostics={response.compile.diagnostics} />
      )}
      {shown && compiled && (
        <>
          {lostOutput(result) ? (
            <p className="run-output__note">{TIMEOUT_OUTPUT_NOTE}</p>
          ) : (
            <Stream label={RUN_TEXT.stdout} text={result?.stdout ?? ''} />
          )}
          {result !== undefined && result.stderr !== '' && <Stream label={RUN_TEXT.stderr} text={result.stderr} />}
          {result?.files?.map((file) => <FileLeft key={file.name} file={file} />)}
        </>
      )}
    </section>
  );
}
