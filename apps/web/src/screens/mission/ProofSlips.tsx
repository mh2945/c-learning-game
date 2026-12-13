import type { Diagnostic } from '@clg/core';
import { useId } from 'react';
import { placeLabel } from '../../editor/diagnostics.ts';
import './mission.css';

const SEVERITY_NAMES = {
  error: '오류',
  warning: '경고',
  note: '참고',
} as const satisfies Record<Diagnostic['severity'], string>;

/**
 * 사부의 쪽지: every diagnostic of the last compile, under the editor on the same plate. Each slip names
 * its kind (with a square, triangle or hollow square mark, not colour alone) and its place, then the
 * Korean explanation, then clang's own words in small code type. `null`: nothing compiled yet.
 */
export function ProofSlips({ diagnostics }: { diagnostics: readonly Diagnostic[] | null }) {
  const titleId = useId();
  const count = diagnostics?.length ?? 0;
  return (
    <section className="proof-slips" aria-labelledby={titleId}>
      <h2 id={titleId} className="proof-slips__title">
        {count === 0 ? '사부의 쪽지' : `사부의 쪽지 ${count}개`}
      </h2>
      {diagnostics === null ? (
        <p className="proof-slips__empty">실행하거나 제출하면 컴파일러가 살펴본 내용을 여기에 적습니다.</p>
      ) : count === 0 ? (
        <p className="proof-slips__empty" data-clear="true">
          오류와 경고가 없습니다.
        </p>
      ) : (
        <ul role="list" className="proof-slips__list">
          {diagnostics.map((d, i) => (
            // A response's list never changes, and clang may repeat a diagnostic word for word.
            <li key={i} className="proof-slip" data-severity={d.severity}>
              <p className="proof-slip__where">
                {SEVERITY_NAMES[d.severity]}
                {placeLabel(d) !== '' && <span className="proof-slip__line">{placeLabel(d)}</span>}
              </p>
              {d.hint !== undefined && <p className="proof-slip__hint">{d.hint}</p>}
              <p className="proof-slip__message">
                <code lang="en">{d.message}</code>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
