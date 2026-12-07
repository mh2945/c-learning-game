import { useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { ReasonButton } from '../app/ReasonButton.tsx';
import { COMPILER_TEXT, useCompiler } from './CompilerProvider.tsx';

export interface CompilerRetryProps {
  /** What a ready compiler unlocks (a run button): focus moves there when a retry ends ready. */
  readyFocus: RefObject<HTMLElement | null>;
}

/**
 * 다시 시도, for a compiler that failed to load. A host keeps it mounted; it shows itself only after a
 * failure. Pressed, it stays where it is, aria-disabled and described by the loading text, while the
 * retry loads (R7h): a button that vanished as it was pressed would drop the learner's focus to
 * <body>. A retry that fails again leaves it pressable, focus and all. One that ends ready takes it
 * away, and if it still had focus, the focus goes on to `readyFocus` first.
 */
export function CompilerRetry({ readyFocus }: CompilerRetryProps) {
  const { state, retry } = useCompiler();
  // A retry this button started, until the compiler comes back ready.
  const [retrying, setRetrying] = useState(false);
  const loadingId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Ready: hand the focus on while the button is still there to hold it, then leave.
  useLayoutEffect(() => {
    if (!retrying || state.status !== 'ready') return;
    if (document.activeElement === buttonRef.current) readyFocus.current?.focus();
    setRetrying(false);
  }, [retrying, state.status, readyFocus]);

  if (state.status !== 'failed' && !retrying) return null;
  const waiting = state.status !== 'failed';
  return (
    <>
      <ReasonButton
        label={COMPILER_TEXT.retry}
        className="btn"
        reasons={waiting ? [loadingId] : []}
        buttonRef={buttonRef}
        onClick={() => {
          setRetrying(true);
          retry();
        }}
      />
      <span id={loadingId} hidden>
        {COMPILER_TEXT.loading}
      </span>
    </>
  );
}
