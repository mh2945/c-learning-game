import {
  ensureDailyQuest,
  toLocalDate,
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

const LOCKED_CHAPTER = '앞 장의 보스를 물리치면 열립니다';
const ALL_CHAPTERS_DONE = '모든 장을 마쳤습니다. 복습으로 숙련도를 올리십시오.';
const MASTERY_CELLS = Array.from({ length: 10 }, (_, i) => i);

const chapterName = (chapter: Chapter): string => `${chapter.order}장 ${chapter.title}`;

function progressText(chapter: Chapter, statuses: ReadonlyMap<NodeId, NodeStatus>): string {
  const done = chapter.nodes.filter((node) => statuses.get(node.id) === 'done').length;
  return `노드 ${chapter.nodes.length}개 중 ${done}개 완료`;
}

/**
 * The open chapter: its heading (with a way to read its prologue again, when it has one), the node
 * graph and the mastery of each of its concepts.
 */
function ChapterPage({
  chapter,
  statuses,
  nextId,
  selectedId,
  onSelect,
  mastery,
  allDone,
  focusOnMount,
}: {
  chapter: Chapter;
  statuses: ReadonlyMap<NodeId, NodeStatus>;
  nextId: NodeId | null;
  selectedId: NodeId;
  onSelect: (nodeId: NodeId) => void;
  mastery: SaveData['progress']['mastery'];
  allDone: boolean;
  focusOnMount: boolean;
}) {
  const store = useGameStore();
  const headingId = useId();
  const masteryId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Opening a folded chapter removes the button that was pressed; the new page's heading takes focus.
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
        {chapter.prologue !== undefined && (
          <button
            type="button"
            className="btn map-chapter__prologue"
            onClick={() => store.openPrologue(chapter.id, 'map', true)}
          >
            서막 다시 보기
          </button>
        )}
      </header>
      {allDone && (
        <p className="map-chapter__complete">
          <span className="map-chapter__stamp" aria-hidden="true" />
          {ALL_CHAPTERS_DONE}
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

/** A chapter with something open or done, folded to its spine; pressing it opens it. */
function FoldedChapter({ chapter, note, onOpen }: { chapter: Chapter; note: string; onOpen: () => void }) {
  return (
    <section className="map-fold map-fold--shut">
      <h2 className="map-fold__heading">
        <button type="button" className="map-fold__toggle" aria-expanded="false" onClick={onOpen}>
          <span className="map-fold__title">{chapterName(chapter)}</span>{' '}
          <span className="map-fold__note">{note}</span>
        </button>
      </h2>
    </section>
  );
}

/** A chapter whose nodes are all locked: its spine, a padlock and what opens it. */
function LockedChapter({ chapter }: { chapter: Chapter }) {
  const headingId = useId();
  return (
    <section className="map-fold map-fold--locked" aria-labelledby={headingId}>
      <h2 id={headingId} className="map-fold__title">
        {chapterName(chapter)}
      </h2>
      <LockIcon className="map-fold__lock" />
      <p className="map-fold__note">{LOCKED_CHAPTER}</p>
    </section>
  );
}

/** The map for a loaded save. */
function WorldMap({ save, bundle, today }: { save: SaveData; bundle: ContentBundle; today: LocalDate }) {
  const completedNodes = save.progress.completedNodes;
  const chapters = useMemo(() => [...bundle.chapters].sort((a, b) => a.order - b.order), [bundle]);
  const statuses = useMemo(() => statusesOf(bundle, save), [bundle, save]);
  const nextId = useMemo(() => nextNodeId(bundle, new Set(completedNodes)), [bundle, completedNodes]);
  const [opened, setOpened] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<NodeId | null>(null);

  const isUnlocked = (chapter: Chapter): boolean => chapter.nodes.some((n) => statuses.get(n.id) !== 'locked');
  const allDone = statuses.size > 0 && [...statuses.values()].every((status) => status === 'done');
  const lastChapter = chapters.at(-1);
  // Unless a chapter was opened by hand: the chapter of the next node, else (all done) the last one open.
  const expanded =
    chapters.find((c) => c.id === opened) ??
    chapters.find((c) => c.nodes.some((n) => n.id === nextId)) ??
    chapters.findLast(isUnlocked);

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
      <TopBar title="지도">
        <PlayerStrip save={save} bundle={bundle} today={today} />
      </TopBar>
      <div className="worldmap">
        <div className="map-book">
          {chapters.map((chapter) => {
            const finale = allDone && chapter === lastChapter;
            if (chapter === expanded && selected !== null) {
              return (
                <ChapterPage
                  key={chapter.id}
                  chapter={chapter}
                  statuses={statuses}
                  nextId={nextId}
                  selectedId={selected.id}
                  onSelect={setSelectedId}
                  mastery={save.progress.mastery}
                  allDone={finale}
                  focusOnMount={opened === chapter.id}
                />
              );
            }
            if (!isUnlocked(chapter)) return <LockedChapter key={chapter.id} chapter={chapter} />;
            return (
              <FoldedChapter
                key={chapter.id}
                chapter={chapter}
                note={finale ? ALL_CHAPTERS_DONE : progressText(chapter, statuses)}
                onOpen={() => openChapter(chapter.id)}
              />
            );
          })}
        </div>
        <NodeDetail
          node={selected}
          status={selected === null ? 'locked' : (statuses.get(selected.id) ?? 'locked')}
          bundle={bundle}
          save={save}
        />
      </div>
    </>
  );
}

/**
 * The world map: chapters as the folds of a book (the open one shows its node graph and concept
 * mastery, locked ones fold to a spine), the selected node's detail beside it, and the player strip in
 * the top bar. Opening the map sets today's review quest (once a day; core keeps an existing one).
 */
export function WorldMapScreen() {
  const store = useGameStore();
  const save = useGame((s) => s.save);
  const { bundle, now } = store.context();

  useEffect(() => {
    store.update(ensureDailyQuest);
  }, [store]);

  if (save === null) {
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
  return <WorldMap save={save} bundle={bundle} today={toLocalDate(now)} />;
}
