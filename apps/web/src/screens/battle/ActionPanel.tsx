import { useEffect, useId, useRef } from 'react';
import { ReasonButton } from '../../app/ReasonButton.tsx';
import { CompilerRetry } from '../../runner/CompilerRetry.tsx';

/** Says why the actions wait while the last blow's effects play. */
export const LOCK_TEXT = '효과가 끝나면 고를 수 있습니다.';

export interface ActionPanelProps {
  focus: number;
  finisherCost: number;
  hitDamage: number;
  finisherDamage: number;
  focusPerHit: number;
  /** Why the finisher cannot be cast for want of a compiler, or null when it is ready. */
  compilerReason: string | null;
  /** The last blow's effects are still playing. */
  locked: boolean;
  onAttack(): void;
  onFinisher(): void;
}

/**
 * The choose step (design §7 Battle): a basic attack (one question, judged at once) and the finisher (a
 * coding mission that costs focus). The finisher stays focusable but inert while focus is short or the
 * compiler is not ready, with the reason under it; both wait while the effects of the last blow play.
 * A compiler that failed to load adds 다시 시도, which hands its focus to the finisher once it is ready.
 * When it appears while nothing has focus (the question or the cast just closed), the attack takes it.
 */
export function ActionPanel(props: ActionPanelProps) {
  const { focus, finisherCost, compilerReason, locked } = props;
  const titleId = useId();
  const attackMetaId = useId();
  const finisherMetaId = useId();
  const lockId = useId();
  const shortId = useId();
  const compilerId = useId();
  const attackRef = useRef<HTMLButtonElement>(null);
  const finisherRef = useRef<HTMLButtonElement>(null);
  const short = Math.max(0, finisherCost - focus);

  useEffect(() => {
    const active = document.activeElement;
    if (active === null || active === document.body) attackRef.current?.focus();
  }, []);

  const lockReasons = locked ? [lockId] : [];
  const finisherReasons = [
    ...lockReasons,
    ...(short > 0 ? [shortId] : []),
    ...(compilerReason === null ? [] : [compilerId]),
  ];

  return (
    <section className="battle-actions" aria-labelledby={titleId}>
      <h2 id={titleId} className="battle-side__title">
        행동을 고르십시오
      </h2>
      <div className="battle-actions__choice">
        <ReasonButton
          label="기본 공격"
          className="btn battle-act"
          reasons={lockReasons}
          describedBy={[attackMetaId]}
          onClick={props.onAttack}
          buttonRef={attackRef}
        />
        <p id={attackMetaId} className="battle-actions__meta">
          {`문제 하나를 바로 풉니다. 맞히면 피해 ${props.hitDamage}, 집중력 방울 ${props.focusPerHit}개를 얻습니다.`}
        </p>
      </div>
      <div className="battle-actions__choice">
        <ReasonButton
          label="필살기"
          className="btn btn--seal battle-act"
          reasons={finisherReasons}
          describedBy={[finisherMetaId]}
          onClick={props.onFinisher}
          buttonRef={finisherRef}
        />
        <p id={finisherMetaId} className="battle-actions__meta">
          {`보스 전용 코드 미션입니다. 집중력 방울 ${finisherCost}개를 쓰고, 통과하면 피해 ${props.finisherDamage}입니다.`}
        </p>
      </div>
      <div className="battle-actions__reasons">
        {locked && <p id={lockId}>{LOCK_TEXT}</p>}
        {short > 0 && <p id={shortId}>{`집중력 ${short}만큼 더 필요합니다.`}</p>}
        {compilerReason !== null && <p id={compilerId}>{compilerReason}</p>}
        <CompilerRetry readyFocus={finisherRef} />
      </div>
      <p className="battle-actions__note">
        문제를 틀리거나 필살기 코드가 테스트를 통과하지 못하면 보스가 반격합니다.
      </p>
    </section>
  );
}
