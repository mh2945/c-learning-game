import { displayStreak, levelInfo, type ContentBundle, type LocalDate, type SaveData } from '@clg/core';
import { useId } from 'react';
import { useGameStore } from '../../state/GameProvider.tsx';
import { reviewLeft } from '../../state/selectors.ts';

/** Cells in the experience bar. */
const XP_CELLS = 12;
const CELLS = Array.from({ length: XP_CELLS }, (_, i) => i);

export interface PlayerStripProps {
  save: SaveData;
  bundle: ContentBundle;
  today: LocalDate;
}

/**
 * The map's part of the top bar: level and the experience bar toward the next one, the study streak,
 * the way to the other books, today's review with the questions left, and the character page.
 */
export function PlayerStrip({ save, bundle, today }: PlayerStripProps) {
  const store = useGameStore();
  const xpLabelId = useId();
  const { level, xpIntoLevel, xpForNext } = levelInfo(save.player.totalXp);
  const lit = Math.floor((xpIntoLevel / xpForNext) * XP_CELLS);
  const left = reviewLeft(save, bundle, today);

  return (
    <div className="player-strip">
      <div className="player-strip__level">
        <strong className="player-strip__level-number">{`레벨 ${level}`}</strong>
        <span id={xpLabelId} className="player-strip__label">
          경험치
        </span>
        <span
          role="meter"
          className="xp-meter"
          aria-labelledby={xpLabelId}
          aria-valuemin={0}
          aria-valuemax={xpForNext}
          aria-valuenow={xpIntoLevel}
          aria-valuetext={`${xpIntoLevel} / ${xpForNext}`}
        >
          {CELLS.map((i) => (
            <i key={i} data-lit={i < lit} />
          ))}
        </span>
        <span className="player-strip__xp">{`${xpIntoLevel} / ${xpForNext}`}</span>
      </div>
      <p className="player-strip__streak">{`연속 학습 ${displayStreak(save.review.streak, today)}일`}</p>
      <button type="button" className="btn" onClick={() => store.go({ name: 'shelf' })}>
        책 고르기
      </button>
      <button
        type="button"
        className={left > 0 ? 'btn btn--ink' : 'btn'}
        onClick={() => store.go({ name: 'review' })}
      >
        {`오늘의 복습 (남은 ${left})`}
      </button>
      <button type="button" className="btn" onClick={() => store.go({ name: 'character' })}>
        캐릭터
      </button>
    </div>
  );
}
