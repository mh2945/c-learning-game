import {
  chaptersOf,
  ensureDailyQuest,
  toLocalDate,
  type Book,
  type Chapter,
  type ContentBundle,
  type LocalDate,
  type NodeId,
  type SaveData,
} from '@clg/core';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { TopBar } from '../../app/TopBar.tsx';
import { useGameStore, useGame } from '../../state/GameProvider.tsx';
import { statusesOf, type NodeStatus } from '../../state/selectors.ts';
import { NodeDetail } from './NodeDetail.tsx';
import { LockIcon, NodeGraph } from './NodeGraph.tsx';
import { PlayerStrip } from './PlayerStrip.tsx';
import { nextNodeId } from './layout.ts';
import './map.css';

const LOCKED_CHAPTERS = '잠긴 장은 앞 장의 보스를 물리치면 열립니다.';
const ALL_CHAPTERS_DONE = '이 책의 모든 장을 마쳤습니다. 복습으로 숙련도를 올리십시오.';
const WRITTEN_CHAPTERS_DONE = '지금까지 나온 장을 모두 마쳤습니다. 다음 장은 아직 쓰고 있습니다.';
const MASTERY_CELLS = Array.from({ length: 10 }, (_, i) => i);

const chapterName = (chapter: Chapter): string => `${chapter.order}장 ${chapter.title}`;

const isUnlocked = (chapter: Chapter, statuses: ReadonlyMap<NodeId, NodeStatus>): boolean =>
  chapter.nodes.some((node) => statuses.get(node.id) !== 'locked');

function progressText(chapter: Chapter, statuses: ReadonlyMap<NodeId, NodeStatus>): string {
  const done = chapter.nodes.filter((node) => statuses.get(node.id) === 'done').length;
  return `노드 ${chapter.nodes.length}개 중 ${done}개 완료`;
}

/**
 * The open chapter: its heading (with ways to read its prologue and, once its boss is beaten, its ending
 * again, when it has them), the node graph and the mastery of each of its concepts.
 */
function ChapterPage({
  chapter,
  statuses,
  nextId,
  selectedId,
  onSelect,
  mastery,
  allDone,
  finished,
  focusOnMount,
}: {
  chapter: Chapter;
  statuses: ReadonlyMap<NodeId, NodeStatus>;
  nextId: NodeId | null;
  selectedId: NodeId;
  onSelect: (nodeId: NodeId) => void;
  mastery: SaveData['progress']['mastery'];
  allDone: boolean;
  /** The book is written to its end. */
  finished: boolean;
  focusOnMount: boolean;
}) {
  const store = useGameStore();
  // The ending is told once the boss is beaten.
  const ending = chapter.epilogue !== undefined && chapter.nodes.some((n) => n.kind === 'boss' && statuses.get(n.id) === 'done');
  const headingId = useId();
  const masteryId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);

  // A chapter opened from the contents: its heading takes focus, above the button that was pressed.
  useEffect(() => {
    if (focusOnMount) headingRef.current?.focus();
  }, [focusOnMount]);

  return (
    <section className="page map-fold map-fold--open" aria-labelledby={headingId}>
      <header className="map-chapter__head">
        <h2 ref={headingRef} id={headingId} tabIndex={-1} className="map-chapter__title">
          {chapterName(chapter)}
        </h2>
        <p className="map-chapter__progress">{progressText(chapter, statuses)}</p>
        {(chapter.prologue !== undefined || ending) && (
          <div className="map-chapter__stories">
            {chapter.prologue !== undefined && (
              <button
                type="button"
                className="btn map-chapter__prologue"
                onClick={() => store.openPrologue(chapter.id, 'map', true)}
              >
                서막 다시 보기
              </button>
            )}
            {ending && (
              <button
                type="button"
                className="btn map-chapter__epilogue"
                onClick={() => store.go({ name: 'epilogue', chapterId: chapter.id })}
              >
                맺음말 다시 보기
              </button>
            )}
          </div>
        )}
      </header>
      {allDone && (
        <p className="map-chapter__complete">
          <span className="map-chapter__stamp" aria-hidden="true" />
          {finished ? ALL_CHAPTERS_DONE : WRITTEN_CHAPTERS_DONE}
        </p>
      )}
      <NodeGraph
        nodes={chapter.nodes}
        statuses={statuses}
        nextId={nextId}
        selectedId={selectedId}
        onSelect={onSelect}
        labelledBy={headingId}
      />
      {chapter.concepts.length > 0 && (
        <section className="map-mastery" aria-labelledby={masteryId}>
          <h3 id={masteryId} className="map-mastery__title">
            이 장의 개념 숙련도
          </h3>
          <ul className="map-mastery__list">
            {chapter.concepts.map((concept) => {
              const value = Math.round(mastery[concept.id] ?? 0);
              const lit = Math.round(value / 10);
              return (
                <li key={concept.id} className="map-mastery__item">
                  <span className="map-mastery__name">{concept.name}</span>
                  <span
                    role="meter"
                    className="mastery-meter"
                    aria-label={`${concept.name} 숙련도`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={value}
                  >
                    {MASTERY_CELLS.map((i) => (
                      <i key={i} data-lit={i < lit} />
                    ))}
                  </span>
                  <span className="map-mastery__value">{`${value} / 100`}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </section>
  );
}

/**
 * The table of contents under the open chapter: each chapter with how much of it is done, and the way to
 * open another. A locked one has a padlock and no button; one sentence says what opens them.
 */
function Contents({
  chapters,
  openId,
  statuses,
  onOpen,
}: {
  chapters: readonly Chapter[];
  openId: string | undefined;
  statuses: ReadonlyMap<NodeId, NodeStatus>;
  onOpen: (chapterId: string) => void;
}) {
  const headingId = useId();
  const anyLocked = chapters.some((chapter) => !isUnlocked(chapter, statuses));
  return (
    <nav className="map-contents" aria-labelledby={headingId}>
      <h2 id={headingId} className="map-contents__title">
        차례
      </h2>
      {/* role="list": Safari drops the list role from a list drawn without markers. */}
      <ol role="list" className="map-contents__list">
        {chapters.map((chapter) => {
          const name = <span className="map-fold__title">{chapterName(chapter)}</span>;
          const leader = <span className="map-fold__leader" aria-hidden="true" />;
          if (!isUnlocked(chapter, statuses)) {
            return (
              <li key={chapter.id} className="map-fold map-fold--locked">
                {name} {leader}
                <LockIcon className="map-fold__lock" />
                <span className="visually-hidden">잠김</span>
              </li>
            );
          }
          const total = chapter.nodes.length;
          const done = chapter.nodes.filter((node) => statuses.get(node.id) === 'done').length;
          return (
            <li key={chapter.id} className="map-fold map-fold--shut">
              <button
                type="button"
                className="map-fold__toggle"
                aria-current={chapter.id === openId ? 'true' : undefined}
                onClick={() => onOpen(chapter.id)}
              >
                {name} {leader}
                {done === total ? (
                  <span className="map-fold__note" data-done="true">
                    완료
                  </span>
                ) : (
                  <>
                    <span className="map-fold__note" aria-hidden="true">{`${done}/${total}`}</span>
                    <span className="visually-hidden">{progressText(chapter, statuses)}</span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      {anyLocked && <p className="map-contents__hint">{LOCKED_CHAPTERS}</p>}
    </nav>
  );
}

/** The map of one book for a loaded save. */
function WorldMap({ save, bundle, book, today }: { save: SaveData; bundle: ContentBundle; book: Book; today: LocalDate }) {
  const completedNodes = save.progress.completedNodes;
  const chapters = useMemo(() => chaptersOf(bundle, book.id), [bundle, book]);
  const statuses = useMemo(() => statusesOf(bundle, save), [bundle, save]);
  const nextId = useMemo(() => nextNodeId(bundle, new Set(completedNodes), book.id), [bundle, completedNodes, book]);
  const [opened, setOpened] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<NodeId | null>(null);

  const nodes = chapters.flatMap((chapter) => chapter.nodes);
  const allDone = nodes.length > 0 && nodes.every((node) => statuses.get(node.id) === 'done');
  // Unless a chapter was opened by hand: the chapter of the next node, else (all done) the last one open.
  const expanded =
    chapters.find((c) => c.id === opened) ??
    chapters.find((c) => c.nodes.some((n) => n.id === nextId)) ??
    chapters.findLast((c) => isUnlocked(c, statuses));

  // The detail follows the open chapter: the node chosen there, else its next node, else its first.
  const chapterNodes = expanded?.nodes ?? [];
  const selected =
    chapterNodes.find((n) => n.id === selectedId) ??
    chapterNodes.find((n) => n.id === nextId) ??
    chapterNodes[0] ??
    null;

  const openChapter = (chapterId: string): void => {
    setOpened(chapterId);
    setSelectedId(null);
  };

  return (
    <>
      {/* One book needs no name on its map. */}
      <TopBar title={bundle.books.length > 1 ? `${book.title} 지도` : '지도'}>
        <PlayerStrip save={save} bundle={bundle} today={today} />
      </TopBar>
      <div className="worldmap">
        <div className="map-book">
          {expanded !== undefined && selected !== null && (
            <ChapterPage
              key={expanded.id}
              chapter={expanded}
              statuses={statuses}
              nextId={nextId}
              selectedId={selected.id}
              onSelect={setSelectedId}
              mastery={save.progress.mastery}
              allDone={allDone}
              finished={book.great !== null}
              focusOnMount={opened === expanded.id}
            />
          )}
        </div>
        <NodeDetail
          node={selected}
          status={selected === null ? 'locked' : (statuses.get(selected.id) ?? 'locked')}
          bundle={bundle}
          save={save}
        />
        <Contents chapters={chapters} openId={expanded?.id} statuses={statuses} onOpen={openChapter} />
      </div>
    </>
  );
}

/**
 * The world map: the open chapter with its node graph and concept mastery, the table of contents under it,
 * the selected node's detail beside it, and the player strip in the top bar. Opening the map sets today's review quest (once a day; core keeps an existing one).
 */
export function WorldMapScreen() {
  const store = useGameStore();
  const save = useGame((s) => s.save);
  const bookId = useGame((s) => s.bookId);
  const { bundle, now } = store.context();
  const book = bundle.books.find((b) => b.id === bookId);

  useEffect(() => {
    store.update(ensureDailyQuest);
  }, [store]);

  if (save === null || book === undefined) {
    return (
      <>
        <TopBar title="지도" />
        <section className="page">
          <p>불러온 세이브가 없습니다. 타이틀에서 새로 시작하거나 세이브를 가져오십시오.</p>
          <button type="button" className="btn btn--ink" onClick={() => store.go({ name: 'title' })}>
            타이틀로
          </button>
        </section>
      </>
    );
  }
  // A new key: another book's map starts with nothing opened or chosen.
  return <WorldMap key={book.id} save={save} bundle={bundle} book={book} today={toLocalDate(now)} />;
}
