import type { BattleEvent, FactionId } from '@clg/core';
import type { PixelActor } from '../fx/actor.ts';
import { PAL } from '../fx/pixelfx.ts';
import type { FxId } from '../fx/registry.ts';
import type { PlayOptions } from '../fx/stage.ts';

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

interface Beat {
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

const NOTHING: Beat = { cues: [], overlays: [], lockMs: 0 };
const cue = (atMs: number, fx: FxId, opts: PlayOptions, role?: 'casting'): Cue =>
  role === undefined ? { atMs, fx, opts } : { atMs, fx, opts, role };

/** One event's effects, words and lock, timed from the event's own start (design §8 table). */
function beatOf(event: BattleEvent, bossActor: PixelActor, faction: FactionId): Beat {
  const ramp = FACTION_RAMPS[faction];
  const attackFx = ATTACK_FX[faction];
  switch (event.type) {
    case 'questionRequested':
    case 'castCancelled':
      // A cancelled cast only stops the cast's effects; the host does that (endsCast).
      return NOTHING;
    case 'hit':
      return {
        cues: [
          attackFx === 'hit-spark'
            ? cue(0, attackFx, { x: bossX, y: STRIKE_Y, palette: ramp })
            : // The melee effects stand a reach off the body and cut towards it (their acts are 58 px).
              cue(0, attackFx, {
                x: bossX - CLAW_REACH,
                y: groundY,
                palette: ramp,
                // The module's own spark colours are another faction's; the claw and the blade use the ramp's bright end.
                sparks: ramp.slice(2),
              }),
          cue(50, 'damage-number', { x: bossX, y: NUMBER_Y, text: `-${event.damage}`, palette: ramp }),
        ],
        overlays: [],
        lockMs: 500,
      };
    case 'crit':
      return {
        cues: [
          cue(0, 'crit-hit', { x: bossX, y: STRIKE_Y, palette: ramp }),
          // The effect's English label stays empty: "치명타!" goes over it in the DOM.
          cue(0, 'crit-number', { x: bossX, y: NUMBER_Y, text: `-${event.damage}`, label: '', palette: ramp }),
        ],
        overlays: [{ atMs: 0, text: '치명타!' }],
        lockMs: 900,
      };
    case 'miss':
      // The boss hides behind a page of paper (bone: the paper's ramp).
      return {
        cues: [cue(0, 'shield-block', { x: bossX, y: groundY, flip: true, palette: PAL.bone })],
        overlays: [{ atMs: 0, text: '막혔습니다' }],
        lockMs: 600,
      };
    case 'bossAttack':
      return {
        cues: [
          cue(0, 'claw-swipe', { x: heroX + CLAW_REACH, y: groundY, flip: true }),
          cue(0, 'damage-number', { x: heroX, y: NUMBER_Y, text: `-${event.damage}` }),
        ],
        overlays: [],
        lockMs: 900,
      };
    case 'castStart':
      return {
        cues: [
          cue(0, 'spell-charge', { x: heroX, y: groundY, light: 0.4, palette: PAL.gold }, 'casting'),
          cue(0, 'rune-circle', { x: heroX, y: groundY, palette: PAL.gold }, 'casting'),
        ],
        overlays: [],
        lockMs: 0,
      };
    case 'finisherHit':
      return {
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
        cues: [cue(0, 'poof', { x: heroX + 8, y: groundY - 24, palette: PAL.dust })],
        overlays: [{ atMs: 0, text: '불발' }],
        lockMs: 800,
      };
    case 'victory':
      // The effect draws the boss itself as it comes apart; the host hides its own drawing meanwhile.
      return {
        cues: [cue(0, 'disintegrate', { x: bossX, y: groundY, actor: bossActor, palette: SEAL_RAMP })],
        overlays: [],
        lockMs: 1700,
      };
    case 'defeat':
      // transitions/iris is screen-sized with its top-left as origin and closes on the screen's middle.
      return { cues: [cue(0, 'iris', { x: 0, y: 0 })], overlays: [], lockMs: 2200 };
  }
}

/**
 * What the stage plays for one reducer step's events. They play one after another: each event starts
 * when the one before it stops locking. `lockMs` is the whole wait, during which the actions are locked
 * (the victory banner and the defeat notice come after it). With reduced motion every effect still
 * plays (the stage itself skips the full-screen ones), but all at once, and nothing locks.
 */
export function cuesFor(
  events: readonly BattleEvent[],
  opts: { reducedMotion: boolean; bossActor: PixelActor; faction?: FactionId | null },
): { cues: Cue[]; overlays: Overlay[]; lockMs: number } {
  const cues: Cue[] = [];
  const overlays: Overlay[] = [];
  let start = 0;
  for (const event of events) {
    const beat = beatOf(event, opts.bossActor, opts.faction ?? 'mudang');
    const at = (ms: number): number => (opts.reducedMotion ? 0 : start + ms);
    for (const c of beat.cues) cues.push({ ...c, atMs: at(c.atMs) });
    for (const o of beat.overlays) overlays.push({ ...o, atMs: at(o.atMs) });
    start += beat.lockMs;
  }
  return { cues, overlays, lockMs: opts.reducedMotion ? 0 : start };
}

/** Whether these events end the cast, so the cast's looping effects must stop. */
export function endsCast(events: readonly BattleEvent[]): boolean {
  return events.some((e) => e.type === 'finisherHit' || e.type === 'finisherFail' || e.type === 'castCancelled');
}

/** Whether this cue is the damage dealt to the boss: the moment the boss takes the seal-red flash. */
export function hitsBoss(c: Cue): boolean {
  return (c.fx === 'damage-number' || c.fx === 'crit-number') && c.opts.x === bossX;
}
