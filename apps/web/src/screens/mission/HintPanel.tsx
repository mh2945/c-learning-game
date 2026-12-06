import { HINT_PENALTY_PER_STEP, recordHintShown, type MissionId } from '@clg/core';
import { useEffect, useId, useRef, useState } from 'react';
import { MarkdownView } from '../../markdown/MarkdownView.tsx';
import { useGame, useGameStore } from '../../state/GameProvider.tsx';
import './mission.css';

const PENALTY_NOTE = `힌트를 볼 때마다 이 미션의 경험치가 ${Math.round(HINT_PENALTY_PER_STEP * 100)}%씩 줄어듭니다.`;

/**
 * The mission's hints, revealed one step at a time with `recordHintShown`, so the count lives in the
 * save and a revisit shows the same hints. The XP cost sits above the button. A polite live line,
 * mounted (and empty) from the start so its first change is heard, says which hint was just opened;
 * focus stays on the button, and when the last hint replaces the button it takes the button's focus.
 */
export function HintPanel({ missionId, hints }: { missionId: MissionId; hints: readonly string[] }) {
  const store = useGameStore();
  const shown = Math.min(useGame((s) => s.save?.progress.missionHints[missionId] ?? 0), hints.length);
  const titleId = useId();
  const lastRef = useRef<HTMLLIElement>(null);
  const revealing = useRef(false);
  // The hint this visit opened last, for the live line; null until one is opened here.
  const [opened, setOpened] = useState<number | null>(null);

  useEffect(() => {
    if (revealing.current && shown === hints.length) lastRef.current?.focus();
    revealing.current = false;
  }, [shown, hints.length]);

  if (hints.length === 0) return null;

  const reveal = (): void => {
    revealing.current = true;
    setOpened(shown + 1);
    store.update((s, c) => recordHintShown(s, c, missionId, shown + 1));
  };

  return (
    <section className="hint-panel" aria-labelledby={titleId}>
      <h3 id={titleId} className="hint-panel__title">
        힌트
      </h3>
      <p className="visually-hidden" aria-live="polite">
        {opened === null ? '' : `힌트 ${opened}번을 열었습니다.`}
      </p>
      <ol className="hint-panel__list">
        {hints.slice(0, shown).map((hint, i) => (
          <li key={i} ref={i === shown - 1 ? lastRef : undefined} tabIndex={-1} className="hint-panel__hint">
            <span className="hint-panel__step">{`힌트 ${i + 1}`}</span>
            <MarkdownView source={hint} />
          </li>
        ))}
      </ol>
      {shown < hints.length && (
        <div className="hint-panel__more">
          <p className="hint-panel__note">{PENALTY_NOTE}</p>
          <button type="button" className="btn" onClick={reveal}>
            {`힌트 보기 (${shown + 1}/${hints.length})`}
          </button>
        </div>
      )}
    </section>
  );
}
