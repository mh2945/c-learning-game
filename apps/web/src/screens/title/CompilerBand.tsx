import { useRef, type ReactNode } from 'react';
import { useReducedMotion } from '../../app/useReducedMotion.ts';
import { COMPILER_TEXT, useCompiler, type CompilerState } from '../../runner/CompilerProvider.tsx';
import { CompilerRetry } from '../../runner/CompilerRetry.tsx';

const CELLS = Array.from({ length: 16 }, (_, i) => i);

const MESSAGE: Record<CompilerState['status'], { head: string; detail: string | null }> = {
  loading: { head: COMPILER_TEXT.loading, detail: COMPILER_TEXT.loadingDetail },
  ready: { head: COMPILER_TEXT.ready, detail: null },
  failed: { head: COMPILER_TEXT.failed, detail: COMPILER_TEXT.failedDetail },
};

/**
 * The compiler status strip: a composing stick of 16 cells and what the state means for play.
 * Loading lights the cells one after another once, then holds them still (there is no progress to
 * show; still from the start when motion is reduced), ready fills them in verdigris, failed turns the
 * strip seal red and offers a retry.
 * The message is one live region that stays mounted, so screen readers hear each change. A retry that
 * ends ready hands its focus to the message, which then says so.
 * `children` go at the right-hand end of the strip.
 */
export function CompilerBand({ children }: { children?: ReactNode }) {
  const { state } = useCompiler();
  const still = useReducedMotion();
  const messageRef = useRef<HTMLParagraphElement>(null);
  const { head, detail } = MESSAGE[state.status];

  return (
    <div className="compiler-band slip" data-state={state.status}>
      <span className="compiler-band__stick" data-still={still} aria-hidden="true">
        {CELLS.map((i) => (
          <i key={i} style={{ animationDelay: `${i * 100}ms` }} />
        ))}
      </span>
      <p
        ref={messageRef}
        className="compiler-band__message"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        tabIndex={-1}
      >
        {state.status === 'failed' && <span aria-hidden="true">■ </span>}
        <strong className="compiler-band__head">{head}</strong>
        {detail !== null && (
          <>
            {' '}
            <span className="compiler-band__detail">{detail}</span>
          </>
        )}
      </p>
      <CompilerRetry readyFocus={messageRef} />
      {children}
    </div>
  );
}
