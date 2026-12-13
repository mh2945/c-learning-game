import { languageOf, type Diagnostic, type Mission } from '@clg/core';
import { useEffect, useId, useRef } from 'react';
import { ReasonButton } from '../../app/ReasonButton.tsx';
import { ProgramEditor } from '../../editor/ProgramEditor.tsx';
import { MarkdownView } from '../../markdown/MarkdownView.tsx';

const RUN_BUSY = '시전이 끝나면 다시 누를 수 있습니다.';

export interface FinisherPanelProps {
  mission: Mission;
  code: string;
  onCodeChange(code: string): void;
  diagnostics: readonly Diagnostic[];
  fontPx: 24 | 12;
  /** Why it cannot be cast for want of a compiler, or null. */
  compilerReason: string | null;
  /** A cast is compiling and running. */
  running: boolean;
  /** Why the runner would refuse this code (too long), or null. */
  codeProblem: string | null;
  /** Why the last cast came to nothing (the runner failed, or the cast was held), or null. */
  notice: string | null;
  onCast(): void;
  onCancel(): void;
}

/**
 * The casting step (design §7 Battle): the boss's finisher mission on the side page, a small editor
 * plate with 시전하기 (seal) and 시전 취소, and the note that a cancel gives the focus back. No hints:
 * this is not the map's mission. While a cast runs, 시전하기 stays focusable but inert (R7h). A cast that
 * could not run, or was held, says so in a polite live line, always there so the words are announced.
 */
export function FinisherPanel(props: FinisherPanelProps) {
  const { mission, compilerReason, running, codeProblem, notice } = props;
  const titleId = useId();
  const compilerId = useId();
  const busyId = useId();
  const problemId = useId();
  const rootRef = useRef<HTMLElement>(null);

  // The 필살기 button that opened this is gone: take the focus, so the prompt is read from the top.
  useEffect(() => {
    const active = document.activeElement;
    if (active === null || active === document.body) rootRef.current?.focus();
  }, []);

  const reasons = [
    ...(compilerReason === null ? [] : [compilerId]),
    ...(running ? [busyId] : []),
    ...(codeProblem === null ? [] : [problemId]),
  ];

  return (
    <section ref={rootRef} tabIndex={-1} className="battle-finisher" aria-labelledby={titleId}>
      <h2 id={titleId} className="battle-side__title">
        {mission.title}
      </h2>
      <div className="battle-finisher__prompt">
        <MarkdownView source={mission.prompt} omitHeading={mission.title} />
      </div>
      <div className="plate battle-finisher__editor">
        <ProgramEditor
          code={props.code}
          onChange={props.onCodeChange}
          diagnostics={props.diagnostics}
          fontPx={props.fontPx}
          language={languageOf(mission.id)}
        />
      </div>
      <div className="battle-finisher__actions">
        <ReasonButton label="시전하기" className="btn btn--seal" reasons={reasons} onClick={props.onCast} />
        <button type="button" className="btn" onClick={props.onCancel}>
          시전 취소
        </button>
      </div>
      <p className="battle-finisher__error" aria-live="polite">
        {notice}
      </p>
      {reasons.length > 0 && (
        <div className="battle-actions__reasons">
          {compilerReason !== null && <p id={compilerId}>{compilerReason}</p>}
          {running && <p id={busyId}>{RUN_BUSY}</p>}
          {codeProblem !== null && <p id={problemId}>{codeProblem}</p>}
        </div>
      )}
      <p className="battle-actions__note">시전 취소를 누르면 쓴 집중력을 돌려받습니다.</p>
    </section>
  );
}
