import {
  commandLine,
  compareOutput,
  wrongFiles,
  type LeftFile,
  type RunResponse,
  type SourceRule,
  type TestCase,
  type TestRunResult,
} from '@clg/core';
import { useId, type ReactNode, type Ref } from 'react';
import { InlineCode } from '../../markdown/InlineCode.tsx';
import { showWhitespace } from '../../quiz/variant.ts';
import { isSkipped, lineDiff, outcomeText, TIMEOUT_OUTPUT_NOTE, type LineDiff } from '../../runner/results.ts';
import './mission.css';

/** At most this many differing lines are drawn per test; the rest are counted. */
const MAX_DIFF_LINES = 5;

type TestState = 'pass' | 'fail' | 'skip';

const STATE_WORDS = { pass: '통과', fail: '실패', skip: '건너뜀' } as const satisfies Record<TestState, string>;

function stateOf(result: TestRunResult | undefined): TestState {
  if (result === undefined) return 'fail';
  if (result.passed === true) return 'pass';
  return isSkipped(result) ? 'skip' : 'fail';
}

/**
 * One line with its invisible characters drawn and the cell at `column` stamped in seal red (an empty
 * cell past the end of the line). A line the output does not have at all reads "(줄 없음)".
 */
function MarkedLine({ text, column, missing }: { text: string; column: number; missing: boolean }) {
  if (missing) return <span className="test-diff__none">(줄 없음)</span>;
  const at = text.slice(column, column + 1);
  return (
    <code className="test-diff__text">
      {showWhitespace(text.slice(0, column))}
      <mark className="test-diff__cell">{showWhitespace(at)}</mark>
      {showWhitespace(text.slice(column + 1))}
    </code>
  );
}

function Diff({ expected, actual, same = '기대 출력과 다릅니다.' }: { expected: string; actual: string; same?: string }) {
  const rows = lineDiff(expected, actual).filter((r): r is LineDiff & { column: number } => r.column !== null);
  const expectedLines = expected.replace(/\n+$/, '').split('\n').length;
  const actualLines = actual.replace(/\n+$/, '').split('\n').length;
  if (rows.length === 0) return <p className="test-result__detail">{same}</p>;
  return (
    <div className="test-diff">
      {rows.slice(0, MAX_DIFF_LINES).map((row) => (
        <div key={row.line} className="test-diff__row">
          <p className="test-diff__where">{`${row.line}행 ${row.column + 1}번째 글자부터 다릅니다.`}</p>
          <dl className="test-diff__lines">
            <dt>기대</dt>
            <dd>
              <MarkedLine text={row.expected} column={row.column} missing={row.line > expectedLines} />
            </dd>
            <dt>실제</dt>
            <dd>
              <MarkedLine text={row.actual} column={row.column} missing={row.line > actualLines} />
            </dd>
          </dl>
        </div>
      ))}
      {rows.length > MAX_DIFF_LINES && (
        <p className="test-result__detail">{`다른 줄이 ${rows.length - MAX_DIFF_LINES}개 더 있습니다.`}</p>
      )}
    </div>
  );
}

/** Why a file the test asks for is not right. */
function WrongFile({ name, expected, left }: { name: string; expected: string; left: LeftFile | undefined }) {
  if (left?.text === undefined) {
    return (
      <p className="test-result__detail">
        {left === undefined ? `프로그램이 ${name} 파일을 새로 쓰지 않았습니다.` : `${name} 파일에 글이 아닌 바이트가 있습니다.`}
      </p>
    );
  }
  return (
    <>
      <p className="test-result__detail">{`프로그램이 남긴 ${name} 파일의 내용이 다릅니다.`}</p>
      <Diff expected={expected} actual={left.text} same="기대한 내용과 다릅니다." />
    </>
  );
}

/** One line of what a test starts with, its invisible characters drawn. */
function Started({ label, text }: { label: string; text: string }) {
  return (
    <p className="test-result__stdin">
      {label} <code>{text.split('\n').map(showWhitespace).join('↵')}</code>
    </p>
  );
}

function PublicTest({ index, test, result }: { index: number; test: TestCase; result: TestRunResult | undefined }) {
  const state = stateOf(result);
  return (
    <li className="test-result" data-state={state}>
      <p className="test-result__head">
        <span className="test-result__state">{STATE_WORDS[state]}</span>
        <span className="test-result__name">{`공개 테스트 ${index}`}</span>
      </p>
      {test.args !== undefined && (
        <p className="test-result__stdin">
          명령 <code>{commandLine(test.args)}</code>
        </p>
      )}
      {Object.entries(test.files ?? {}).map(([name, text]) => (
        <Started key={name} label={`파일 ${name}`} text={text} />
      ))}
      {test.stdin !== '' && <Started label="입력" text={test.stdin} />}
      {state !== 'pass' &&
        (result === undefined ? (
          <p className="test-result__detail">이 테스트의 결과를 받지 못했습니다.</p>
        ) : result.outcome !== 'ok' ? (
          <>
            <p className="test-result__detail">{outcomeText(result)}</p>
            {result.outcome === 'timeout' && !isSkipped(result) && (
              <p className="test-result__detail">{TIMEOUT_OUTPUT_NOTE}</p>
            )}
          </>
        ) : (
          <>
            {!compareOutput(result.stdout, test.expected, test.mode) && <Diff expected={test.expected} actual={result.stdout} />}
            {wrongFiles(test.leaves, result.files, test.mode).map((name) => (
              <WrongFile
                key={name}
                name={name}
                expected={test.leaves?.[name] ?? ''}
                left={result.files?.find((file) => file.name === name)}
              />
            ))}
          </>
        ))}
    </li>
  );
}

/** `why` is what the runs say about a broken rule, for one the code alone cannot show. */
function RuleResult({ rule, kept, why }: { rule: SourceRule; kept: boolean; why: string | undefined }) {
  const state = kept ? 'pass' : 'fail';
  return (
    <li className="test-result" data-state={state}>
      <p className="test-result__head">
        <span className="test-result__state">{STATE_WORDS[state]}</span>
        <span className="test-result__name">
          {'조건: '}
          <InlineCode text={rule.text} />
        </span>
      </p>
      {!kept && why !== undefined && <p className="test-result__detail">{why}</p>}
    </li>
  );
}

function summaryOf(tests: readonly TestCase[], response: RunResponse | null, unmet: number, running: boolean): string {
  if (running) return '채점 중…';
  if (response === null) return '제출하면 테스트마다 통과했는지 여기에 찍힙니다.';
  if (!response.compile.ok) return '컴파일하지 못해 채점하지 않았습니다.';
  const passed = tests.filter((_, i) => response.results[i]?.passed === true).length;
  const summary = `테스트 ${tests.length}개 중 ${passed}개를 통과했습니다.`;
  return unmet === 0 ? summary : `${summary} 지키지 않은 조건이 ${unmet}개 있습니다.`;
}

export interface TestResultsProps {
  /** The mission's tests, hidden ones included, in the order they were sent. */
  tests: readonly TestCase[];
  /** The last submission's response (`results[i]` belongs to `tests[i]`), or null before one. */
  response: RunResponse | null;
  /** What the mission asks of the code itself, and those of them the last submission breaks. */
  rules: readonly SourceRule[];
  unmet: readonly SourceRule[];
  /** A submission is being graded: the summary says so. */
  running?: boolean;
  /** Drawn under the tests, inside the same region (the mission's seal cell). */
  children?: ReactNode;
  /** The grading page's section, for the screen to bring it into view. */
  ref?: Ref<HTMLElement>;
}

/**
 * The grading page: a polite live summary, then each public test with 통과, 실패 or 건너뜀 in words.
 * A failed public test opens to why: how the run ended, or its differing lines with the first
 * different character stamped. Hidden tests only say how many passed. The mission's rules come last, each kept
 * or not.
 */
export function TestResults({ tests, response, rules, unmet, running = false, children, ref }: TestResultsProps) {
  const titleId = useId();
  const graded = !running && response !== null && response.compile.ok ? response : null;
  const publicTests = tests.flatMap((test, i) => (test.visible ? [{ test, result: graded?.results[i] }] : []));
  const hidden = tests.flatMap((test, i) => (test.visible ? [] : [graded?.results[i]]));
  const leak = graded?.results.find((r) => r.leak !== undefined)?.leak;
  const hiddenPassed = hidden.filter((r) => r?.passed === true).length;

  return (
    <section ref={ref} className="page test-results" aria-labelledby={titleId}>
      <h2 id={titleId} className="test-results__title">
        채점 결과
      </h2>
      <p className="test-results__summary" aria-live="polite">
        {summaryOf(tests, response, unmet.length, running)}
      </p>
      {graded !== null && (
        // role="list": Safari drops the list role from a list drawn without markers.
        <ul role="list" className="test-results__list">
          {publicTests.map(({ test, result }, i) => (
            <PublicTest key={i} index={i + 1} test={test} result={result} />
          ))}
          {hidden.length > 0 && (
            <li className="test-result" data-state={hiddenPassed === hidden.length ? 'pass' : 'fail'}>
              <p className="test-result__head">
                <span className="test-result__name">{`숨김 테스트 ${hidden.length}개 중 ${hiddenPassed}개 통과`}</span>
              </p>
            </li>
          )}
          {rules.map((rule) => (
            <RuleResult key={rule.text} rule={rule} kept={!unmet.includes(rule)} why={rule.freesAll === true ? leak : undefined} />
          ))}
        </ul>
      )}
      {children}
    </section>
  );
}
