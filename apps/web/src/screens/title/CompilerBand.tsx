import type { ReactNode } from 'react';
import { useReducedMotion } from '../../app/useReducedMotion.ts';
import { COMPILER_TEXT, useCompiler, type CompilerState } from '../../runner/CompilerProvider.tsx';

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
 * The message is one live region that stays mounted, so screen readers hear each change.
 * `children` go at the right-hand end of the strip.
 */
export function CompilerBand({ children }: { children?: ReactNode }) {
  const { state, retry } = useCompiler();
  const still = useReducedMotion();
  const { head, detail } = MESSAGE[state.status];

  return (
    <div className="compiler-band slip" data-state={state.status}>
      <span className="compiler-band__stick" data-still={still} aria-hidden="true">
        {CELLS.map((i) => (
          <i key={i} style={{ animationDelay: `${i * 100}ms` }} />
        ))}
      </span>
      <p className="compiler-band__message" role="status" aria-live="polite" aria-atomic="true">
        {state.status === 'failed' && <span aria-hidden="true">■ </span>}
        <strong className="compiler-band__head">{head}</strong>
        {detail !== null && (
          <>
            {' '}
            <span className="compiler-band__detail">{detail}</span>
          </>
        )}
      </p>
      {state.status === 'failed' && (
        <button type="button" className="btn" onClick={retry}>
          {COMPILER_TEXT.retry}
        </button>
      )}
      {children}
    </div>
  );
}
