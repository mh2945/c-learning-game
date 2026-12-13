import { prologueScenes, type Chapter, type Epilogue, type PrologueScene } from '@clg/core';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { useReducedMotion } from '../../app/useReducedMotion.ts';
import { useGame } from '../../state/GameProvider.tsx';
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

export interface StoryScrollProps {
  chapter: Chapter;
  story: Epilogue;
  /** The page after the last scene, with the heading that takes the focus; without one the last scene ends the story. */
  closing?: (headingRef: RefObject<HTMLHeadingElement | null>) => ReactNode;
  /** What the button on the last page says. */
  endLabel: string;
  onFinish(): void;
}

/**
 * One hanji scroll between two rollers on the dark plate (design direction §4), unrolled once on opening.
 * The player's faction's scenes and the shared ones go by one at a time, a speaker's name on a slip beside
 * the words. "건너뛰기", Escape and the last page's button all hand over to `onFinish`.
 */
export function StoryScroll({ chapter, story, closing, endLabel, onFinish }: StoryScrollProps) {
  const faction = useGame((s) => s.save?.player.faction ?? null);
  const scenes = useMemo(() => prologueScenes(story, faction), [story, faction]);
  const [index, setIndex] = useState(0);
  const scene = scenes[index];
  const atClosing = scene === undefined;
  const pages = scenes.length + (closing === undefined ? 0 : 1);
  const atEnd = index === pages - 1;
  const titleId = useId();
  const slipId = useId();
  const textId = useId();
  const nextRef = useRef<HTMLButtonElement>(null);
  const closingRef = useRef<HTMLHeadingElement>(null);

  // The scroll unrolls once, when the screen opens; with motion reduced it is open from the start.
  const reducedMotion = useReducedMotion();
  const [unrolled, setUnrolled] = useState(reducedMotion);
  const open = unrolled || reducedMotion;

  // Focus starts on 다음, which is described by the scene in view (the live region announces only the
  // scenes that come after, not the one it mounts with). On the page after the scenes, its heading takes the focus.
  useEffect(() => {
    if (atClosing) closingRef.current?.focus();
    else nextRef.current?.focus();
  }, [atClosing]);

  const goOn = (): void => {
    if (atEnd) onFinish();
    else setIndex(index + 1);
  };

  // One key press, one action: a button's own Enter or Space is left to the button. Escape has no
  // meaning to a button, so it skips wherever the focus is.
  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      onFinish();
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
          {story.title}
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
            {atClosing && closing?.(closingRef)}
            <div className="prologue__actions">
              <button type="button" className="btn" onClick={onFinish}>
                건너뛰기
              </button>
              <button
                ref={nextRef}
                type="button"
                className="btn btn--ink"
                aria-describedby={atClosing ? undefined : scene.speaker === undefined ? textId : `${slipId} ${textId}`}
                onClick={goOn}
              >
                {atEnd ? endLabel : '다음'}
              </button>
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
