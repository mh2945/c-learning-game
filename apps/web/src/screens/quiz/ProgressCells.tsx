import { useId } from 'react';

export interface ProgressCellsProps {
  total: number;
  /** Right (true) or wrong (false) for each question answered so far, in set order. */
  results: readonly boolean[];
  /** The question on screen (0-based), or null once the set is over. */
  current: number | null;
}

/**
 * The set as a row of type sorts in a composing stick: a right answer is a verdigris sort marked
 * "맞음", a wrong one a seal-red sort marked "틀림", one still ahead a bare sort on deep paper. The
 * sort on screen stands raised. The list is named by the caption beside it (`5문항 중 2번째`).
 */
export function ProgressCells({ total, results, current }: ProgressCellsProps) {
  const captionId = useId();
  const caption = current === null ? `${total}문항 결과` : `${total}문항 중 ${current + 1}번째`;
  return (
    <div className="slip quiz-progress">
      {/* role="list": Safari drops the list role from a list drawn without markers. */}
      <ol role="list" className="quiz-progress__cells" aria-labelledby={captionId}>
        {Array.from({ length: total }, (_, i) => {
          const result = results[i];
          const state = result === undefined ? 'ahead' : result ? 'right' : 'wrong';
          return (
            <li
              key={i}
              className="quiz-progress__cell"
              data-state={state}
              aria-current={i === current ? 'step' : undefined}
            >
              <span className="quiz-progress__number">{i + 1}</span>
              {result !== undefined && <span className="quiz-progress__mark">{result ? '맞음' : '틀림'}</span>}
            </li>
          );
        })}
      </ol>
      <p id={captionId} className="quiz-progress__caption">
        {caption}
      </p>
    </div>
  );
}
