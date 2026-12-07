import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useGameStore } from '../state/GameProvider.tsx';
import { TopBar } from './TopBar.tsx';

/** In place of a screen that failed to draw: what happened, and the two ways on. */
function ScreenFailed({ reload }: { reload(): void }) {
  const store = useGameStore();
  return (
    <>
      <TopBar title="이 화면을 그리지 못했습니다" />
      <section className="page screen-failed">
        <p className="screen-failed__text">
          화면을 그리는 중에 오류가 났습니다. 지금까지의 진행도는 그대로 있습니다. 지도로 돌아가거나 새로
          고치십시오.
        </p>
        <div className="screen-failed__actions">
          <button type="button" className="btn btn--ink" onClick={() => store.go({ name: 'map' })}>
            지도로
          </button>
          <button type="button" className="btn" onClick={reload}>
            새로 고침
          </button>
        </div>
      </section>
    </>
  );
}

export interface ScreenErrorBoundaryProps {
  children: ReactNode;
  /** Reloads the page (a test passes its own). */
  reload?: () => void;
}

/**
 * Catches an error thrown while a screen draws, so the learner gets words and a way on instead of a
 * bare cover (React 19 would unmount the whole root). The save is safe either way: the store lives
 * outside React and writes on its own. App keys it by the screen, so the next screen starts clean.
 */
export class ScreenErrorBoundary extends Component<ScreenErrorBoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[screen]', error, info.componentStack);
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return <ScreenFailed reload={this.props.reload ?? (() => window.location.reload())} />;
  }
}
