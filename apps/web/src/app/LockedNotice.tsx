import { useGameStore } from '../state/GameProvider.tsx';
import { TopBar } from './TopBar.tsx';

/** Shown in place of a node screen whose node is locked or missing. */
export function LockedNotice() {
  const store = useGameStore();
  return (
    <>
      <TopBar title="잠긴 노드" />
      <section className="page">
        <p>잠긴 노드입니다. 먼저 앞 노드를 끝내십시오.</p>
        <button type="button" className="btn btn--ink" onClick={() => store.go({ name: 'map' })}>
          지도로
        </button>
      </section>
    </>
  );
}
