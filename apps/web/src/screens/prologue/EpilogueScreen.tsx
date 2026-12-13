import type { ChapterId } from '@clg/core';
import { TopBar } from '../../app/TopBar.tsx';
import { useGameStore } from '../../state/GameProvider.tsx';
import { StoryScroll } from './StoryScroll.tsx';

/** The closing scroll after a chapter's boss. It records nothing: the map offers it again once the boss is beaten. */
export function EpilogueScreen({ chapterId }: { chapterId: ChapterId }) {
  const store = useGameStore();
  const chapter = store.context().bundle.chapters.find((c) => c.id === chapterId);
  const toMap = (): void => store.go({ name: 'map' });
  if (chapter?.epilogue === undefined) {
    return (
      <>
        <TopBar title="맺음말" />
        <section className="page">
          <p>이 장의 맺음말을 찾지 못했습니다.</p>
          <button type="button" className="btn btn--ink" onClick={toMap}>
            지도로
          </button>
        </section>
      </>
    );
  }
  return <StoryScroll chapter={chapter} story={chapter.epilogue} endLabel="지도로" onFinish={toMap} />;
}
