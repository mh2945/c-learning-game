import {
  prologueScenes,
  type Chapter,
  type ChapterId,
  type HistoryEntry,
  type Prologue,
  type PrologueScene,
} from '@clg/core';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { TopBar } from '../../app/TopBar.tsx';
import { useReducedMotion } from '../../app/useReducedMotion.ts';
import { useGame, useGameStore } from '../../state/GameProvider.tsx';
import { sourceSiteName } from './source-site.ts';
import './prologue.css';

/** Elements whose own Enter or Space does their one thing; the screen's keys leave those alone. */
const CONTROLS = 'a[href], button, input, select, textarea';

/** The lower roller's keyframes in prologue.css; when they end, the scroll is open for good. */
const UNROLL_ANIMATION = 'prologue-roll-down';

/**
 * One scene. A spoken one has the speaker's slip beside it (no quotation marks) and is named "<이름>의
 * 말"; the slip says so too, so the live region reads who speaks. Narration has no slip.
 */
function Scene({ scene, slipId, textId }: { scene: PrologueScene; slipId: string; textId: string }) {
  if (scene.speaker === undefined) return <p id={textId} className="prologue__text">{scene.text}</p>;
  return (
    <figure className="prologue__said" aria-label={`${scene.speaker}의 말`}>
      <figcaption id={slipId} className="slip prologue__slip">
        {scene.speaker}
        <span className="visually-hidden">의 말</span>
      </figcaption>
      <p id={textId} className="prologue__text">{scene.text}</p>
    </figure>
  );
}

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

function PrologueScroll({ chapter, prologue }: { chapter: Chapter; prologue: Prologue }) {
  const store = useGameStore();
  const faction = useGame((s) => s.save?.player.faction ?? null);
  const scenes = useMemo(() => prologueScenes(prologue, faction), [prologue, faction]);
  // 0 .. scenes.length; the last page is the history.
  const [index, setIndex] = useState(0);
  const scene = scenes[index];
  const atHistory = scene === undefined;
  const pages = scenes.length + 1;
  const titleId = useId();
  const slipId = useId();
  const textId = useId();
  const nextRef = useRef<HTMLButtonElement>(null);
  const historyRef = useRef<HTMLHeadingElement>(null);

  // The scroll unrolls once, when the screen opens; with motion reduced it is open from the start.
  const reducedMotion = useReducedMotion();
  const [unrolled, setUnrolled] = useState(reducedMotion);
  const open = unrolled || reducedMotion;

  // Focus starts on 다음, which is described by the scene in view (the live region announces only the
  // scenes that come after, not the one it mounts with). When 다음 gives way to the history, its heading takes the focus.
  useEffect(() => {
    if (atHistory) historyRef.current?.focus();
    else nextRef.current?.focus();
  }, [atHistory]);

  const finish = (): void => store.finishPrologue();
  const goOn = (): void => {
    if (atHistory) finish();
    else setIndex(index + 1);
  };

  // One key press, one action: a button's own Enter or Space is left to the button. Escape has no
  // meaning to a button, so it skips wherever the focus is.
  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      finish();
      return;
    }
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (event.target instanceof Element && event.target.closest(CONTROLS) !== null) return;
    event.preventDefault();
    goOn();
  };

  return (
    <section className="prologue plate" aria-labelledby={titleId} tabIndex={-1} onKeyDown={onKeyDown}>
      <header className="prologue__head">
        <p className="prologue__chapter">{`${chapter.order}장 ${chapter.title}`}</p>
        <h1 id={titleId} className="prologue__title">
          {prologue.title}
        </h1>
      </header>
      <div
        className={`prologue__scroll ${open ? 'prologue__scroll--open' : 'prologue__scroll--unroll'}`}
        onAnimationEnd={(event) => {
          if (event.animationName === UNROLL_ANIMATION) setUnrolled(true);
        }}
      >
        <div className="prologue__rod" aria-hidden="true" />
        <div className="prologue__sheet">
          <div className="prologue__paper">
            <div className="prologue__page" aria-live="polite">
              {scene !== undefined && <Scene scene={scene} slipId={slipId} textId={textId} />}
            </div>
            {atHistory && <History entries={prologue.history} headingRef={historyRef} />}
            <div className="prologue__actions">
              <button type="button" className="btn" onClick={finish}>
                건너뛰기
              </button>
              {atHistory ? (
                <button type="button" className="btn btn--ink" onClick={finish}>
                  비급 펼치기
                </button>
              ) : (
                <button
                  ref={nextRef}
                  type="button"
                  className="btn btn--ink"
                  aria-describedby={scene?.speaker === undefined ? textId : `${slipId} ${textId}`}
                  onClick={goOn}
                >
                  다음
                </button>
              )}
            </div>
          </div>
          <div className="prologue__rod prologue__rod--lower" aria-hidden="true" />
        </div>
      </div>
      <div className="prologue__dots" role="img" aria-label={`장면 위치: ${pages}개 중 ${index + 1}번째`}>
        {Array.from({ length: pages }, (_, i) => (
          <span key={i} className="prologue__dot" data-state={i < index ? 'past' : i === index ? 'current' : 'ahead'} />
        ))}
      </div>
    </section>
  );
}

/**
 * A chapter's prologue (design direction §4): one hanji scroll between two rollers on the dark plate,
 * unrolled once on opening. The player's faction's scenes and the shared ones go by one at a time (a
 * speaker's name stands on a slip beside the words), then a box of the real history behind them.
 * "건너뛰기", Escape, and "비급 펼치기" at the end all hand over to the store's `finishPrologue`.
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
  return <PrologueScroll chapter={chapter} prologue={chapter.prologue} />;
}
