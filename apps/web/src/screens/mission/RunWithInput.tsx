import { useId } from 'react';
import './mission.css';

const FEED_NOTICE =
  '입력은 실행 전에 한꺼번에 넣습니다. 프로그램이 읽을 내용을 모두 적은 뒤 실행하십시오. 다 읽으면 입력이 끝난 것(EOF)으로 처리됩니다.';
const LIMITS_NOTICE = '실행은 2초까지, 출력은 64KB까지입니다.';

export interface RunWithInputProps {
  stdin: string;
  onStdinChange(stdin: string): void;
  onRun(): void;
  /** The ids of the reasons the run cannot start now; any reason leaves the button aria-disabled. */
  blockedBy: readonly string[];
  /** Why the input itself is refused (too long), shown under the field with `problemId`. */
  inputProblem: string | null;
  problemId: string;
}

/**
 * Runs the code with the learner's own input. The input is fed whole before the run (no interaction),
 * which the notice under the field says, with the time and output limits.
 */
export function RunWithInput({ stdin, onStdinChange, onRun, blockedBy, inputProblem, problemId }: RunWithInputProps) {
  const fieldId = useId();
  const noticeId = useId();
  const reasons = inputProblem === null ? blockedBy : [...blockedBy, problemId];
  const inert = reasons.length > 0;
  return (
    <div className="plate run-input">
      <label htmlFor={fieldId} className="run-input__label">
        입력
      </label>
      <textarea
        id={fieldId}
        className="run-input__field"
        rows={3}
        value={stdin}
        aria-describedby={inputProblem === null ? noticeId : `${problemId} ${noticeId}`}
        aria-invalid={inputProblem === null ? undefined : true}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        onChange={(event) => onStdinChange(event.target.value)}
      />
      {inputProblem !== null && (
        <p id={problemId} className="run-input__problem">
          {inputProblem}
        </p>
      )}
      <div id={noticeId} className="run-input__notes">
        <p>{FEED_NOTICE}</p>
        <p>{LIMITS_NOTICE}</p>
      </div>
      <div className="run-input__actions">
        {/* aria-disabled rather than disabled: a disabled button drops the focus of whoever pressed it. */}
        <button
          type="button"
          className="btn"
          aria-disabled={inert ? true : undefined}
          aria-describedby={inert ? reasons.join(' ') : undefined}
          onClick={inert ? undefined : onRun}
        >
          내 입력으로 실행
        </button>
      </div>
    </div>
  );
}
