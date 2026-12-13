import { bookOf, chaptersInOrder, heroMaxHp, levelInfo, type Chapter, type ContentBundle, type SaveData } from '@clg/core';
import { setFaction, type FactionId } from '@clg/core';
import { useId, useMemo, useState } from 'react';
import { FACTIONS, titleText } from '../../app/factions.ts';
import { SpriteCanvas } from '../../art/SpriteCanvas.tsx';
import { FactionShelf } from '../title/FactionShelf.tsx';
import { COSMETIC_NAMES, heroSprite } from '../../art/sprites.ts';
import { TopBar } from '../../app/TopBar.tsx';
import { useGame, useGameStore } from '../../state/GameProvider.tsx';
import { equipTitle } from '../../state/save-actions.ts';
import './character.css';

const EMPTY = '1장 보스를 물리치면 첫 칭호를 받습니다.';
const HERO_LABEL = '주인공';
/** The sprite's zoom on this screen (design §7 Character). */
const PORTRAIT_SCALE = 6;
const XP_CELLS = Array.from({ length: 12 }, (_, i) => i);
const MASTERY_CELLS = Array.from({ length: 10 }, (_, i) => i);

const cosmeticName = (id: string): string => COSMETIC_NAMES[id] ?? id;

/** The cosmetics some boss of this content gives (bosses that give none are skipped). */
function bossCosmetics(bundle: ContentBundle): ReadonlySet<string> {
  const ids = Object.values(bundle.bosses).map((boss) => boss.reward.cosmetic);
  return new Set(ids.filter((id): id is string => id !== null));
}

/** The proof of the hero, the name and title, the cosmetics owned and the title to wear. */
function CharacterCard({ save, bundle }: { save: SaveData; bundle: ContentBundle }) {
  const store = useGameStore();
  const headingId = useId();
  const cosmeticsId = useId();
  const factionId = useId();
  const titleGroup = useId();
  const { name, faction, titles, cosmetics, equippedTitle } = save.player;
  const sprite = useMemo(() => heroSprite(faction, cosmetics), [faction, cosmetics]);
  const fromBosses = useMemo(() => bossCosmetics(bundle), [bundle]);
  const worn = cosmetics.filter((id) => Object.hasOwn(COSMETIC_NAMES, id)).map(cosmeticName);
  const who = faction === null ? HERO_LABEL : `${HERO_LABEL}, ${FACTIONS[faction].name} 제자`;
  const label = worn.length === 0 ? who : `${who}. 입은 외형: ${worn.join(', ')}`;
  // Counts faction changes; it keys the announcement so each change mounts a new node in the live region
  // (the text is the same every time, and a screen reader only speaks what changes).
  const [changes, setChanges] = useState(0);
  const changeFaction = (next: FactionId): void => {
    if (next === faction) return;
    store.update((s) => setFaction(s, next));
    setChanges((n) => n + 1);
  };
  const nothingYet = titles.length === 0 && cosmetics.length === 0;

  return (
    <section className="page character-card" aria-labelledby={headingId}>
      <header className="character-card__head">
        <h2 id={headingId} className="character-card__name">
          {name}
        </h2>
        <p className="character-card__title" data-none={equippedTitle === null}>
          {titleText(save)}
        </p>
      </header>
      <figure className="character-proof">
        <SpriteCanvas rows={sprite.rows} pal={sprite.pal} scale={PORTRAIT_SCALE} label={label} />
      </figure>

      <section className="character-card__part" aria-labelledby={factionId}>
        <h3 id={factionId} className="character-card__part-title">
          문파 바꾸기
        </h3>
        <FactionShelf value={faction} onChange={changeFaction} scale={2} />
        <p className="character-card__note" role="status">
          {changes > 0 && <span key={changes}>문파를 바꿨습니다</span>}
        </p>
      </section>

      {nothingYet ? (
        <p className="character-card__empty">{EMPTY}</p>
      ) : (
        <>
          <section className="character-card__part" aria-labelledby={cosmeticsId}>
            <h3 id={cosmeticsId} className="character-card__part-title">
              외형
            </h3>
            {cosmetics.length === 0 ? (
              <p className="character-card__note">받은 외형이 없습니다.</p>
            ) : (
              <>
                <ul className="cosmetic-list" aria-labelledby={cosmeticsId}>
                  {cosmetics.map((id) => {
                    const bossReward = fromBosses.has(id);
                    return (
                      <li key={id} className="cosmetic" data-boss-reward={bossReward}>
                        <span className="cosmetic__name">{cosmeticName(id)}</span>
                        {bossReward && <span className="cosmetic__tag">보스 보상</span>}
                      </li>
                    );
                  })}
                </ul>
                <p className="character-card__note">가진 외형은 모두 입습니다.</p>
              </>
            )}
          </section>
          {titles.length === 0 ? (
            <p className="character-card__note">받은 칭호가 없습니다.</p>
          ) : (
            <fieldset className="title-choice" role="radiogroup" aria-labelledby={`${titleGroup}-legend`}>
              <legend id={`${titleGroup}-legend`} className="character-card__part-title">
                칭호
              </legend>
              {[null, ...titles].map((title) => (
                <label key={title ?? ''} className="title-choice__option">
                  <input
                    type="radio"
                    name={titleGroup}
                    checked={equippedTitle === title}
                    onChange={() => store.update((s) => equipTitle(s, title))}
                  />
                  {title ?? '없음'}
                </label>
              ))}
            </fieldset>
          )}
        </>
      )}
    </section>
  );
}

/** A chapter's number and title, after its book's letters where there is more than one book. */
function chapterName(chapter: Chapter, bundle: ContentBundle): string {
  const name = `${chapter.order}장 ${chapter.title}`;
  const book = bundle.books.length > 1 ? bookOf(bundle, chapter.id) : undefined;
  return book === undefined ? name : `${book.mark} ${name}`;
}

/** One chapter's concepts: name, a ten-cell meter and the number (0 to 100). */
function MasteryTable({ name, chapter, mastery }: { name: string; chapter: Chapter; mastery: SaveData['progress']['mastery'] }) {
  return (
    <table className="mastery-table">
      <caption className="mastery-table__caption">{name}</caption>
      <thead>
        <tr>
          <th scope="col">개념</th>
          <th scope="col" colSpan={2}>
            숙련도 (0~100)
          </th>
        </tr>
      </thead>
      <tbody>
        {chapter.concepts.map((concept) => {
          const value = Math.round(mastery[concept.id] ?? 0);
          const lit = Math.round(value / 10);
          return (
            <tr key={concept.id}>
              <th scope="row">{concept.name}</th>
              <td className="mastery-table__meter">
                <span
                  role="meter"
                  className="character-meter character-meter--mastery"
                  aria-label={`${concept.name} 숙련도`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={value}
                >
                  {MASTERY_CELLS.map((i) => (
                    <i key={i} data-lit={i < lit} />
                  ))}
                </span>
              </td>
              <td className="mastery-table__value">{value}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** The level, the experience toward the next one, and every chapter's concept mastery. */
function GrowthPage({ save, bundle }: { save: SaveData; bundle: ContentBundle }) {
  const headingId = useId();
  const xpLabelId = useId();
  const masteryId = useId();
  const { level, xpIntoLevel, xpForNext } = levelInfo(save.player.totalXp);
  const lit = Math.floor((xpIntoLevel / xpForNext) * XP_CELLS.length);
  const chapters = useMemo(() => chaptersInOrder(bundle), [bundle]);

  return (
    <section className="page character-growth" aria-labelledby={headingId}>
      <h2 id={headingId} className="character-growth__level">{`레벨 ${level}`}</h2>
      <p className="character-growth__hp">{`전투 체력 ${heroMaxHp(level)}`}</p>
      <div className="character-growth__xp">
        <span id={xpLabelId} className="character-growth__label">
          경험치
        </span>
        <span
          role="meter"
          className="character-meter character-meter--xp"
          aria-labelledby={xpLabelId}
          aria-valuemin={0}
          aria-valuemax={xpForNext}
          aria-valuenow={xpIntoLevel}
          aria-valuetext={`${xpIntoLevel} / ${xpForNext}`}
        >
          {XP_CELLS.map((i) => (
            <i key={i} data-lit={i < lit} />
          ))}
        </span>
        <span className="character-growth__label">{`${xpIntoLevel} / ${xpForNext}`}</span>
      </div>
      <p className="character-growth__next">{`다음 레벨까지 ${xpForNext - xpIntoLevel}`}</p>

      <section className="character-growth__mastery" aria-labelledby={masteryId}>
        <h3 id={masteryId} className="character-card__part-title">
          개념 숙련도
        </h3>
        {chapters.map((chapter) => (
          <MasteryTable key={chapter.id} name={chapterName(chapter, bundle)} chapter={chapter} mastery={save.progress.mastery} />
        ))}
      </section>
    </section>
  );
}

/**
 * The character: on the left page the hero drawn large (with what the save has them wear), the
 * cosmetics owned (a boss reward in a seal frame) and the title to wear; on the right page the level,
 * the experience meter and the concept mastery of each chapter.
 */
export function CharacterScreen() {
  const store = useGameStore();
  const save = useGame((s) => s.save);
  const { bundle } = store.context();
  const toMap = { label: '지도로', onClick: () => store.go({ name: 'map' }) };

  if (save === null) {
    return (
      <>
        <TopBar title="캐릭터" onBack={toMap} />
        <section className="page">
          <p>불러온 세이브가 없습니다. 타이틀에서 새로 시작하거나 세이브를 가져오십시오.</p>
        </section>
      </>
    );
  }
  return (
    <>
      <TopBar title="캐릭터" onBack={toMap} />
      <div className="character">
        <CharacterCard save={save} bundle={bundle} />
        <GrowthPage save={save} bundle={bundle} />
      </div>
    </>
  );
}
