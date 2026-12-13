import type { ChapterId, HistoryEntry } from '@clg/core';
import { useId, type RefObject } from 'react';
import { TopBar } from '../../app/TopBar.tsx';
import { useGameStore } from '../../state/GameProvider.tsx';
import { StoryScroll } from './StoryScroll.tsx';
import { sourceSiteName } from './source-site.ts';

/** The page after the last scene: what really happened, year by year, each with its source. */
function History({ entries, headingRef }: { entries: readonly HistoryEntry[]; headingRef: RefObject<HTMLHeadingElement | null> }) {
  const headingId = useId();
  const newTabId = useId();
  return (
    <section className="prologue-history" aria-labelledby={headingId}>
      <h2 ref={headingRef} id={headingId} tabIndex={-1} className="prologue-history__title">
        실제 역사
      </h2>
      <p id={newTabId} className="visually-hidden">
        출처 링크는 새 탭에서 열립니다.
      </p>
      {/* role="list": Safari drops the list role from a list drawn without markers. */}
      <ol role="list" className="prologue-history__list">
        {entries.map((entry, i) => (
          <li key={i} className="prologue-history__entry">
            <time className="prologue-history__year" dateTime={String(entry.year)}>
              {entry.year}
            </time>
            <p className="prologue-history__fact">{entry.fact}</p>
            <p className="prologue-history__source">
              출처{' '}
              <a href={entry.source} target="_blank" rel="noopener noreferrer" aria-describedby={newTabId}>
                {sourceSiteName(entry.source)}
              </a>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * A chapter's prologue (design direction §4): its scenes on the scroll, then a box of the real history
 * behind them. Every way out hands over to the store's `finishPrologue`.
 */
export function PrologueScreen({ chapterId }: { chapterId: ChapterId }) {
  const store = useGameStore();
  const chapter = store.context().bundle.chapters.find((c) => c.id === chapterId);
  if (chapter?.prologue === undefined) {
    return (
      <>
        <TopBar title="서막" />
        <section className="page">
          <p>이 장의 서막을 찾지 못했습니다.</p>
          <button type="button" className="btn btn--ink" onClick={() => store.finishPrologue()}>
            다음
          </button>
        </section>
      </>
    );
  }
  const { history } = chapter.prologue;
  return (
    <StoryScroll
      chapter={chapter}
      story={chapter.prologue}
      closing={(headingRef) => <History entries={history} headingRef={headingRef} />}
      endLabel="비급 펼치기"
      onFinish={() => store.finishPrologue()}
    />
  );
}
