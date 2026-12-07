import { useEffect, useId, useRef } from 'react';

export interface WeakConcept {
  id: string;
  name: string;
  mastery: number;
}

export interface DefeatPanelProps {
  /** The chapter's weakest concepts, weakest first. */
  weak: readonly WeakConcept[];
  onReview(): void;
  onRetry(): void;
}

/**
 * The defeat notice in the action panel's place: progress is kept, the chapter's two weakest concepts
 * with their mastery, then 복습하기 and 다시 도전. 다시 도전 takes focus when it appears with nothing
 * focused (the question or the cast that ended the fight just closed).
 */
export function DefeatPanel({ weak, onReview, onRetry }: DefeatPanelProps) {
  const titleId = useId();
  const retryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const active = document.activeElement;
    if (active === null || active === document.body) retryRef.current?.focus();
  }, []);

  return (
    <section className="battle-result battle-result--loss" aria-labelledby={titleId}>
      <h2 id={titleId} className="battle-side__title">
        전투에서 졌습니다.
      </h2>
      <p className="battle-result__text">진행도는 그대로 남습니다. 이 장에서 숙련도가 가장 낮은 개념부터 다시 보십시오.</p>
      {/* role="list": Safari drops the list role from a list drawn without markers. */}
      <ul role="list" className="battle-result__weak">
        {weak.map((c) => (
          <li key={c.id} className="battle-result__concept">
            <span className="battle-result__concept-name">{c.name}</span>
            <span className="battle-result__concept-mastery">{`숙련도 ${Math.round(c.mastery)}`}</span>
          </li>
        ))}
      </ul>
      <div className="battle-result__actions">
        <button type="button" className="btn" onClick={onReview}>
          복습하기
        </button>
        <button ref={retryRef} type="button" className="btn btn--ink" onClick={onRetry}>
          다시 도전
        </button>
      </div>
    </section>
  );
}
