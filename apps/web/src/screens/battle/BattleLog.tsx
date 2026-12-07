import { useId } from 'react';

/**
 * The battle log on a sewn page, newest line first and in full ink, older ones softer. The list is
 * always there and polite-live, so each new line is read out once.
 */
export function BattleLog({ lines }: { lines: readonly string[] }) {
  const titleId = useId();
  const newestFirst = lines.map((text, i) => ({ text, turn: i })).reverse();
  return (
    <section className="page battle-log" aria-labelledby={titleId}>
      <h2 id={titleId} className="battle-log__title">
        전투 기록
      </h2>
      {/* role="list": Safari drops the list role from a list drawn without markers. */}
      <ol role="list" className="battle-log__list" aria-labelledby={titleId} aria-live="polite">
        {newestFirst.map(({ text, turn }) => (
          <li key={turn} className="battle-log__line">
            {text}
          </li>
        ))}
      </ol>
      {lines.length === 0 && <p className="battle-log__empty">행동을 고르면 여기에 한 줄씩 적힙니다.</p>}
    </section>
  );
}
