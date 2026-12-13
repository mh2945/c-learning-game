import type { Boss, Reward } from '@clg/core';
import { useEffect, useId, useRef } from 'react';
import { COSMETIC_NAMES } from '../../art/sprites.ts';
import { useGameStore } from '../../state/GameProvider.tsx';

export interface VictoryBannerProps {
  boss: Boss;
  /** This win's reward, or null when the boss was beaten before (nothing more to give). */
  reward: Reward | null;
  /** Opens the chapter's ending; undefined when it has none. */
  onEnding?: (() => void) | undefined;
  onMap(): void;
}

/**
 * The win, on a page that takes the action panel's place (not a dialog): the experience, then the boss's
 * title and, when it has one, its cosmetic (R11b; a cosmetic with no name shows its id). The way on is
 * "지도로", or "맺음말 읽기" first where the chapter has an ending. It carries `data-autofocus`: it takes
 * focus as the banner shows, unless the level-up dialog is open, which hands focus to it when it closes.
 */
export function VictoryBanner({ boss, reward, onEnding, onMap }: VictoryBannerProps) {
  const store = useGameStore();
  const titleId = useId();
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (store.getState().levelUp === null) nextRef.current?.focus();
  }, [store]);

  const { title, cosmetic } = boss.reward;
  return (
    <section className="battle-result battle-result--win" aria-labelledby={titleId}>
      <h2 id={titleId} className="battle-side__title">
        전투에서 이겼습니다.
      </h2>
      {reward === null ? (
        <p className="battle-result__text">이미 물리친 보스라 보상은 없습니다.</p>
      ) : (
        // role="list": Safari drops the list role from a list drawn without markers.
        <ul role="list" className="battle-result__rewards">
          <li>{`받은 경험치: ${reward.xp}`}</li>
          {title !== null && <li>{`칭호: ${title}`}</li>}
          {cosmetic !== null && <li>{`외형: ${COSMETIC_NAMES[cosmetic] ?? cosmetic}`}</li>}
        </ul>
      )}
      <div className="battle-result__actions">
        <button ref={nextRef} type="button" className="btn btn--ink" data-autofocus onClick={onEnding ?? onMap}>
          {onEnding === undefined ? '지도로' : '맺음말 읽기'}
        </button>
        {onEnding !== undefined && (
          <button type="button" className="btn" onClick={onMap}>
            지도로
          </button>
        )}
      </div>
    </section>
  );
}
