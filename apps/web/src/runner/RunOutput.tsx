import type { Diagnostic, RunResponse, TestRunResult } from '@clg/core';
import { useId } from 'react';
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

// Task 9's outcomeText (runner/results.ts) takes over here and words timeout, output-limit and crash.
function outcomeText(result: TestRunResult): string {
  return result.outcome === 'ok' ? '정상 종료' : '정상적으로 끝나지 않았습니다.';
}

function Diagnostics({ diagnostics }: { diagnostics: readonly Diagnostic[] }) {
  return (
    <ul className="run-output__diags">
      {diagnostics.map((d, i) => (
        // A response's list never changes, and clang may repeat a diagnostic word for word.
        <li key={i} className="run-output__diag" data-severity={d.severity}>
          <p className="run-output__where">
            {SEVERITY_NAMES[d.severity]}
            {d.line > 0 && <span className="run-output__line">{`${d.line}행 ${d.column}열`}</span>}
          </p>
          {d.hint !== undefined && <p className="run-output__hint">{d.hint}</p>}
          <p className="run-output__message">
            <code>{d.message}</code>
          </p>
        </li>
      ))}
    </ul>
  );
}

function Stream({ label, text }: { label: string; text: string }) {
  const captionId = useId();
  return (
    <figure className="run-output__stream" aria-labelledby={captionId}>
      <figcaption id={captionId} className="run-output__label">
        {label}
      </figcaption>
      {text === '' ? <p className="run-output__empty">{RUN_TEXT.noOutput}</p> : <pre>{text}</pre>}
    </figure>
  );
}

export interface RunOutputProps {
  response: RunResponse | null;
  /** Why the run could not happen at all (the runner rejected). */
  error: string | null;
  /** A run is on its way: the plate says so and shows nothing older. */
  running?: boolean;
}

/**
 * The result plate of one run: its stdout (and stderr apart), or why it did not compile with every
 * diagnostic, the Korean explanation before the compiler's own words. One polite live region, always
 * mounted, carries the headline (running, finished, the compile failure, the error), never the output.
 */
export function RunOutput({ response, error, running = false }: RunOutputProps) {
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
  } else if (response !== null) {
    failed = !compiled;
    status = compiled ? RUN_TEXT.finished : compileFailureText(response.compile.diagnostics);
  }

  return (
    <section className="plate run-output" aria-labelledby={titleId}>
      <p className="run-output__head">
        <span id={titleId} className="run-output__title">
          실행 결과
        </span>
        {!running && result !== undefined && <span className="run-output__outcome">{outcomeText(result)}</span>}
      </p>
      <p className="run-output__status" aria-live="polite" data-failed={failed}>
        {status}
      </p>
      {!running && response === null && error === null && <p className="run-output__idle">{RUN_TEXT.idle}</p>}
      {!running && response !== null && error === null && !compiled && (
        <Diagnostics diagnostics={response.compile.diagnostics} />
      )}
      {!running && error === null && compiled && (
        <>
          <Stream label={RUN_TEXT.stdout} text={result?.stdout ?? ''} />
          {result !== undefined && result.stderr !== '' && <Stream label={RUN_TEXT.stderr} text={result.stderr} />}
        </>
      )}
    </section>
  );
}
