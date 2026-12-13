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
 * Loading fills the cells with what has been downloaded and writes the percent beside them; until the
 * first byte it lights them one after another once, then holds them still (still from the start when
 * motion is reduced). Ready fills them in verdigris, failed turns the strip seal red and offers a retry.
 * The message is one live region that stays mounted, so screen readers hear each change; the percent
 * stays out of it, or they would read out every one. A retry that ends ready hands its focus to the
 * message, which then says so.
 * `children` go at the right-hand end of the strip.
 */
export function CompilerBand({ children }: { children?: ReactNode }) {
  const { state, percent } = useCompiler();
  const still = useReducedMotion();
  const messageRef = useRef<HTMLParagraphElement>(null);
  const { head, detail } = MESSAGE[state.status];

  return (
    <div className="compiler-band slip" data-state={state.status}>
      {percent === null ? (
        <span className="compiler-band__stick" data-still={still} aria-hidden="true">
          {CELLS.map((i) => (
            <i key={i} style={{ animationDelay: `${i * 100}ms` }} />
          ))}
        </span>
      ) : (
        <>
          <span
            className="compiler-band__stick"
            role="progressbar"
            aria-label="컴파일러 내려받기"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            {CELLS.map((i) => (
              <i key={i} data-lit={percent >= (100 * (i + 1)) / CELLS.length} />
            ))}
          </span>
          <span className="compiler-band__percent" aria-hidden="true">
            {percent}%
          </span>
        </>
      )}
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
