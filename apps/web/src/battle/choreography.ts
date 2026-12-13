import type { BattleEvent, BossId, FactionId } from '@clg/core';
import type { PixelActor } from '../fx/actor.ts';
import { PAL } from '../fx/pixelfx.ts';
import type { FxId } from '../fx/registry.ts';
import type { PlayOptions } from '../fx/stage.ts';
import { STRIKE_MS, type ActName } from './motion.ts';

/** The battle stage: 320 x 180, the floor at groundY, the hero's and the boss's feet on it. */
export const STAGE_LAYOUT = { width: 320, height: 180, groundY: 150, heroX: 96, bossX: 214 } as const;

/** The light a boss is struck with (design §8): seal red, dark to white. */
export const SEAL_RAMP: readonly string[] = ['#4A1410', '#A82A20', '#FF7A6B', '#FFD2C8', '#FFFFFF'];

/**
 * The light each faction strikes with (design §12.6, from the concept sheet), dark to bright. 무당: the light
 * sword; 소림: the chest orb and the staff head; 마교: the mechanical arm and the red haze. The cyan-green
 * neon `#41E0A8` belongs to 혼돈문 alone and never appears here.
 */
export const FACTION_RAMPS: Readonly<Record<FactionId, readonly string[]>> = {
  mudang: ['#162A5C', '#2B8CE3', '#6FC3FF', '#C3E7FC', '#F4F2EF'],
  sorim: ['#5A2410', '#D26220', '#F9891B', '#FFB938', '#FEFEEE'],
  magyo: ['#3A0E18', '#77202F', '#EB2F36', '#F96666', '#FFE4E0'],
};

/** The blow's own effect per faction; 무당 when the player has none yet. */
const ATTACK_FX: Readonly<Record<FactionId, FxId>> = { mudang: 'sword-slash', sorim: 'hit-spark', magyo: 'claw-strike' };

/**
 * The bosses whose weapon is swung, and the light of its cut, dark to bright (art/bosses: each one's `BLOW`). The
 * others rake with a claw, in the claw's own fire.
 */
const BOSS_CUTS: Readonly<Record<BossId, readonly string[]>> = {
  'c01-boss': ['#18473A', '#256A52', '#41E0A8', '#B8F5DC', '#FFFFFF'], // the short blade's verdigris edge
  'c03-boss': ['#6E5530', '#A87F3E', '#E0B04E', '#FFE9A8', '#FFFFFF'], // the abacus's brass
  'c04-boss': ['#256A52', '#3E8C6E', '#9FD8C4', '#F6F0E2', '#FFFFFF'], // what was left in the capsule
  'c05-boss': ['#6A1F23', '#9A2C2A', '#FF4A5C', '#FFC2C4', '#FFFFFF'], // the near light-sword's seal neon
  'c07-boss': ['#256A52', '#3E8C6E', '#D3C5AE', '#F2EAD9', '#FFFFFF'], // the mask's porcelain
  'c09-boss': ['#18473A', '#2E9474', '#41E0A8', '#B8F5DC', '#FFFFFF'], // the light the palm is made of
  'c10-boss': ['#3F3A36', '#6F6552', '#A29579', '#D2C6AB', '#FFFFFF'], // the hemp of the empty sleeve
  'c11-boss': ['#3A404F', '#6C7586', '#AAB2C0', '#D8FFEF', '#FFFFFF'], // the wheel's steel
  'c12-boss': ['#364D66', '#256A52', '#2E9474', '#41E0A8', '#DDEBF2'], // the song, over the singer's slate
  'c13-boss': ['#3F6A74', '#5A8A93', '#8FBFC2', '#D3ECEA', '#FFFFFF'], // the coolant
  'c14-boss': ['#6E5530', '#A87F3E', '#A9BACF', '#E9F0F6', '#FFFFFF'], // a mirror's glare in its gold frame
  'c16-boss': ['#2E2A38', '#4A4558', '#41E0A8', '#F0E9DC', '#FFFFFF'], // both souls, and the neon between them
  'cpp01-boss': ['#2F4A12', '#6E9420', '#C6F24E', '#EDFBC2', '#FFFFFF'], // a hero's cut in 만상공방's lime
  'cpp02-boss': ['#34397A', '#6370BC', '#8798EE', '#DDE7FF', '#FFFFFF'], // the light the outline is drawn in
  'cpp03-boss': ['#3B2216', '#8A5A3C', '#D6A044', '#F8DC8C', '#FFFFFF'], // the shutters' wood and brass
  'cpp04-boss': ['#4A403A', '#968C83', '#D2C9BF', '#FFF4D6', '#FFFFFF'], // a screwdriver's iron, in the light of his lamp
  'cpp05-boss': ['#6E6156', '#4A8A9C', '#7DBBC8', '#F4EBD8', '#FFFFFF'], // a stroke of fresh paint over bare plate
  'cpp06-boss': ['#541E34', '#B23A88', '#FF5CC8', '#FFB4E6', '#FFFFFF'], // the light of the one core
};

/** One effect to play, `atMs` after the events arrive. `role: 'casting'` marks the cast's looping effects. */
export interface Cue {
  atMs: number;
  fx: FxId;
  opts: PlayOptions;
  role?: 'casting';
}

/** Korean words over the canvas (the canvas draws digits only), `atMs` after the events arrive. */
export interface Overlay {
  atMs: number;
  text: string;
}

/** One thing a fighter does with its body, `atMs` after the events arrive (motion.ts). */
export interface Move {
  atMs: number;
  who: 'hero' | 'boss';
  act: ActName;
}

interface Beat {
  moves: Move[];
  cues: Cue[];
  overlays: Overlay[];
  /** How long the next event waits, and the actions stay locked, after this one starts. */
  lockMs: number;
}

const { groundY, heroX, bossX } = STAGE_LAYOUT;
/** Where a blow lands on a body (hit sparks draw their own height above this). */
const STRIKE_Y = groundY - 20;
/** Where a damage number starts rising, over a head. */
const NUMBER_Y = groundY - 40;
/** The claw's own act stands 58 px from the body it rakes. */
const CLAW_REACH = 58;
/** The impact frame covers the screen: its middle. */
const SCREEN_MIDDLE = { x: 160, y: 90 } as const;

/**
 * A struck body is knocked back just before its hit-stop, so the freeze shows it struck: a cut's freeze comes
 * 40 to 120 ms into the effect; a spark's comes with its first frame (moves are played before effects).
 */
const CUT_MS = STRIKE_MS + 40;
const SPARK_MS = STRIKE_MS;
/** 소림's spark goes off at the staff's head: this far before the boss's middle, and as low (it draws 23 px up). */
const THRUST = { x: bossX - 16, y: groundY + 4 } as const;

/** The hero goes down before the iris closes over it. */
const KNEEL_MS = 350;

const NOTHING: Beat = { moves: [], cues: [], overlays: [], lockMs: 0 };
const move = (atMs: number, who: Move['who'], act: ActName): Move => ({ atMs, who, act });
const cue = (atMs: number, fx: FxId, opts: PlayOptions, role?: 'casting'): Cue =>
  role === undefined ? { atMs, fx, opts } : { atMs, fx, opts, role };

/**
 * One event's moves, effects, words and lock, timed from the event's own start (design §8 table). A blow's
 * effects wait for the body to wind up and reach the other one (`STRIKE_MS`).
 */
function beatOf(event: BattleEvent, bossActor: PixelActor, faction: FactionId, bossCut: readonly string[] | undefined): Beat {
  const ramp = FACTION_RAMPS[faction];
  const attackFx = ATTACK_FX[faction];
  switch (event.type) {
    case 'questionRequested':
    case 'castCancelled':
      // A cancelled cast only stops the cast's effects; the host does that (endsCast).
      return NOTHING;
    case 'hit':
      return {
        moves: [move(0, 'hero', 'attack'), move(attackFx === 'hit-spark' ? SPARK_MS : CUT_MS, 'boss', 'hurt')],
        cues: [
          attackFx === 'hit-spark'
            ? cue(STRIKE_MS, attackFx, { ...THRUST, palette: ramp })
            : // The melee effects stand a reach off the body and cut towards it (their acts are 58 px).
              cue(STRIKE_MS, attackFx, {
                x: bossX - CLAW_REACH,
                y: groundY,
                palette: ramp,
                // The module's own spark colours are another faction's; the claw and the blade use the ramp's bright end.
                sparks: ramp.slice(2),
              }),
          cue(STRIKE_MS + 50, 'damage-number', { x: bossX, y: NUMBER_Y, text: `-${event.damage}`, palette: ramp }),
        ],
        overlays: [],
        lockMs: 900,
      };
    case 'crit':
      return {
        moves: [move(0, 'hero', 'attack'), move(SPARK_MS, 'boss', 'hurt')],
        cues: [
          cue(STRIKE_MS, 'crit-hit', { x: bossX, y: STRIKE_Y, palette: ramp }),
          // The effect's English label stays empty: "치명타!" goes over it in the DOM.
          cue(STRIKE_MS, 'crit-number', { x: bossX, y: NUMBER_Y, text: `-${event.damage}`, label: '', palette: ramp }),
        ],
        overlays: [{ atMs: STRIKE_MS, text: '치명타!' }],
        lockMs: 1100,
      };
    case 'miss':
      // The boss hides behind a page of paper (bone: the paper's ramp).
      return {
        moves: [move(0, 'hero', 'attackBlocked'), move(0, 'boss', 'guard')],
        cues: [cue(STRIKE_MS, 'shield-block', { x: bossX, y: groundY, flip: true, palette: PAL.bone })],
        overlays: [{ atMs: STRIKE_MS, text: '막혔습니다' }],
        lockMs: 900,
      };
    case 'bossAttack':
      return {
        moves: [move(0, 'boss', 'claw'), move(CUT_MS, 'hero', 'hurt')],
        cues: [
          bossCut === undefined
            ? cue(STRIKE_MS, 'claw-swipe', { x: heroX + CLAW_REACH, y: groundY, flip: true })
            : cue(STRIKE_MS, 'sword-slash', { x: heroX + CLAW_REACH, y: groundY, flip: true, palette: bossCut, sparks: bossCut.slice(2) }),
          cue(STRIKE_MS + 50, 'damage-number', { x: heroX, y: NUMBER_Y, text: `-${event.damage}` }),
        ],
        overlays: [],
        lockMs: 1150,
      };
    case 'castStart':
      // The hero's casting stance lasts as long as the phase does; the host holds it.
      return {
        moves: [],
        cues: [
          cue(0, 'spell-charge', { x: heroX, y: groundY, light: 0.4, palette: PAL.gold }, 'casting'),
          cue(0, 'rune-circle', { x: heroX, y: groundY, palette: PAL.gold }, 'casting'),
        ],
        overlays: [],
        lockMs: 0,
      };
    case 'finisherHit':
      return {
        moves: [move(0, 'hero', 'smite'), move(470, 'boss', 'smitten')],
        cues: [
          // F9: the bolt itself, on the boss (the move would drop it 118 px ahead of the hero: the same spot).
          cue(0, 'holy-smite', { x: bossX, y: groundY, palette: SEAL_RAMP }),
          cue(470, 'impact-frame', { x: SCREEN_MIDDLE.x, y: SCREEN_MIDDLE.y }),
          cue(500, 'poof', { x: bossX, y: groundY, palette: PAL.dust }),
          cue(500, 'damage-number', { x: bossX, y: NUMBER_Y, text: `-${event.damage}`, palette: PAL.gold }),
        ],
        overlays: [{ atMs: 0, text: '필살기 적중!' }],
        lockMs: 1400,
      };
    case 'finisherFail':
      return {
        moves: [move(0, 'hero', 'fizzle')],
        cues: [cue(0, 'poof', { x: heroX + 8, y: groundY - 24, palette: PAL.dust })],
        overlays: [{ atMs: 0, text: '불발' }],
        lockMs: 800,
      };
    case 'victory':
      // The effect draws the boss itself as it comes apart; the host hides its own drawing meanwhile.
      return {
        moves: [move(0, 'boss', 'still'), move(0, 'hero', 'cheer')],
        cues: [cue(0, 'disintegrate', { x: bossX, y: groundY, actor: bossActor, palette: SEAL_RAMP })],
        overlays: [],
        lockMs: 1700,
      };
    case 'defeat':
      // transitions/iris is screen-sized with its top-left as origin and closes on the screen's middle.
      return { moves: [move(0, 'hero', 'kneel')], cues: [cue(KNEEL_MS, 'iris', { x: 0, y: 0 })], overlays: [], lockMs: KNEEL_MS + 2200 };
  }
}

/**
 * What the stage plays for one reducer step's events. They play one after another: each event starts
 * when the one before it stops locking. `lockMs` is the whole wait, during which the actions are locked
 * (the victory banner and the defeat notice come after it). With reduced motion every effect still
 * plays (the stage itself skips the full-screen ones), but all at once, and nothing locks; the hero's cheer is
 * left out then, as it would hide the blow that won.
 */
export function cuesFor(
  events: readonly BattleEvent[],
  opts: { reducedMotion: boolean; bossActor: PixelActor; faction?: FactionId | null; bossId?: BossId | undefined },
): { moves: Move[]; cues: Cue[]; overlays: Overlay[]; lockMs: number } {
  const moves: Move[] = [];
  const cues: Cue[] = [];
  const overlays: Overlay[] = [];
  const bossCut = opts.bossId !== undefined && Object.hasOwn(BOSS_CUTS, opts.bossId) ? BOSS_CUTS[opts.bossId] : undefined;
  let start = 0;
  for (const event of events) {
    const beat = beatOf(event, opts.bossActor, opts.faction ?? 'mudang', bossCut);
    const at = (ms: number): number => (opts.reducedMotion ? 0 : start + ms);
    for (const m of beat.moves) {
      if (opts.reducedMotion && m.act === 'cheer' && moves.some((x) => x.who === m.who)) continue;
      moves.push({ ...m, atMs: at(m.atMs) });
    }
    for (const c of beat.cues) cues.push({ ...c, atMs: at(c.atMs) });
    for (const o of beat.overlays) overlays.push({ ...o, atMs: at(o.atMs) });
    start += beat.lockMs;
  }
  return { moves, cues, overlays, lockMs: opts.reducedMotion ? 0 : start };
}

/** When the damage shows over the hero and over the boss, in ms after the events (0: no damage, or at once). */
export function landsAt(cues: readonly Cue[]): { hero: number; boss: number } {
  const over = (x: number): number =>
    cues.find((c) => (c.fx === 'damage-number' || c.fx === 'crit-number') && c.opts.x === x)?.atMs ?? 0;
  return { hero: over(heroX), boss: over(bossX) };
}

/** Whether these events end the cast, so the cast's looping effects must stop. */
export function endsCast(events: readonly BattleEvent[]): boolean {
  return events.some((e) => e.type === 'finisherHit' || e.type === 'finisherFail' || e.type === 'castCancelled');
}
