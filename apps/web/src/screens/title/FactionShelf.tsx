import { FACTION_IDS, type FactionId } from '@clg/core';
import { useMemo, useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { FACTIONS } from '../../app/factions.ts';
import { SpriteCanvas } from '../../art/SpriteCanvas.tsx';
import { heroSprite, trimColumns } from '../../art/sprites.ts';
import './faction-shelf.css';

const NONE_CHOSEN = '문파를 고르십시오';

function Spine({
  faction,
  checked,
  scale,
  tabbable,
  onChoose,
  setRef,
}: {
  faction: FactionId;
  checked: boolean;
  scale: 2 | 3;
  tabbable: boolean;
  onChoose: () => void;
  setRef: (el: HTMLButtonElement | null) => void;
}) {
  const info = FACTIONS[faction];
  // The bare hero: a faction's look before any boss gives a cosmetic.
  const sprite = useMemo(() => {
    const { rows, pal } = heroSprite(faction, []);
    return { rows: trimColumns(rows), pal };
  }, [faction]);
  return (
    <button
      ref={setRef}
      type="button"
      role="radio"
      aria-checked={checked}
      aria-label={info.name}
      tabIndex={tabbable ? 0 : -1}
      className="faction-book"
      data-faction={faction}
      data-checked={checked}
      style={{ '--faction': info.color } as CSSProperties}
      onClick={onChoose}
    >
      <span className="faction-book__slip" aria-hidden="true">
        {info.name}
      </span>
      <span className="faction-book__hero" aria-hidden="true">
        <SpriteCanvas rows={sprite.rows} pal={sprite.pal} scale={scale} label="" />
      </span>
    </button>
  );
}

/**
 * Three manuals standing spine-out on a shelf, one per faction, as a radio group: arrows move the
 * focus, Space chooses. The chosen book is drawn out 4px and its blurb is read on the line below.
 * Used by the new-game dialog, the old-save dialog and the character screen.
 */
export function FactionShelf({
  value,
  onChange,
  scale,
  blurbId,
}: {
  value: FactionId | null;
  onChange: (faction: FactionId) => void;
  scale: 2 | 3;
  /** An id for the line under the shelf, so a button can name it as its reason. */
  blurbId?: string;
}) {
  const books = useRef(new Map<FactionId, HTMLButtonElement>());
  const stop = value ?? FACTION_IDS[0];

  // Arrows act on the focused book, so the keys are read where they bubble to the group.
  const moveFocus = (event: KeyboardEvent<HTMLDivElement>): void => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (step === undefined) return;
    const current = FACTION_IDS.findIndex((id) => books.current.get(id) === document.activeElement);
    if (current < 0) return;
    event.preventDefault();
    const next = FACTION_IDS[(current + step + FACTION_IDS.length) % FACTION_IDS.length];
    if (next !== undefined) books.current.get(next)?.focus();
  };

  return (
    <div className="faction-shelf" data-scale={scale}>
      <div role="radiogroup" aria-label="문파" className="faction-shelf__books" onKeyDown={moveFocus}>
        {FACTION_IDS.map((id) => (
          <Spine
            key={id}
            faction={id}
            checked={value === id}
            scale={scale}
            tabbable={id === stop}
            onChoose={() => onChange(id)}
            setRef={(el) => {
              if (el === null) books.current.delete(id);
              else books.current.set(id, el);
            }}
          />
        ))}
      </div>
      <p id={blurbId} className="faction-shelf__blurb">
        {value === null ? (
          NONE_CHOSEN
        ) : (
          <>
            <b>{`고른 문파: ${FACTIONS[value].name}`}</b>
            {` ─ ${FACTIONS[value].blurb}`}
          </>
        )}
      </p>
    </div>
  );
}
