import { FACTION_IDS, type BattleEvent, type BossId, type FactionId } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { bossSprite } from '../art/sprites.ts';
import { actorFromSprite } from '../fx/actor.ts';
import { PAL } from '../fx/pixelfx.ts';
import { FX_REGISTRY } from '../fx/registry.ts';
import { FACTION_RAMPS, SEAL_RAMP, STAGE_LAYOUT, cuesFor, endsCast, landsAt, type Cue, type Move } from './choreography.ts';
import { STRIKE_MS, actLength } from './motion.ts';

const { groundY, heroX, bossX } = STAGE_LAYOUT;
const { rows, pal } = bossSprite('c01-boss');
const bossActor = actorFromSprite(rows, pal);

const motion = (events: readonly BattleEvent[]) => cuesFor(events, { reducedMotion: false, bossActor });
const reduced = (events: readonly BattleEvent[]) => cuesFor(events, { reducedMotion: true, bossActor });

/** The cues as `[atMs, fx, x, y]`, enough to read the table row. */
const where = (cues: readonly Cue[]) => cues.map((c) => [c.atMs, c.fx, c.opts.x, c.opts.y]);

/** The moves as `[atMs, who, act]`. */
const does = (moves: readonly Move[]) => moves.map((m) => [m.atMs, m.who, m.act]);

describe('STAGE_LAYOUT', () => {
  it('puts the hero and the boss on one floor of the 320 x 180 stage', () => {
    expect(STAGE_LAYOUT).toEqual({ width: 320, height: 180, groundY: 150, heroX: 96, bossX: 214 });
  });
});

describe('cuesFor', () => {
  it('plays nothing for a question and does not lock', () => {
    expect(motion([{ type: 'questionRequested' }])).toEqual({ moves: [], cues: [], overlays: [], lockMs: 0 });
  });

  it('hit: the hero rushes in, and the 무당 blade (no faction yet) starts with the strike, the number 50 ms later, locked 900 ms', () => {
    const { moves, cues, overlays, lockMs } = motion([{ type: 'hit', damage: 10 }]);
    expect(where(cues)).toEqual([
      [STRIKE_MS, 'sword-slash', bossX - 58, groundY],
      [STRIKE_MS + 50, 'damage-number', bossX, groundY - 40],
    ]);
    expect(does(moves)).toEqual([
      [0, 'hero', 'attack'],
      [STRIKE_MS + 40, 'boss', 'hurt'],
    ]);
    expect(cues[1]?.opts.text).toBe('-10');
    expect(cues[0]?.opts.palette).toEqual(FACTION_RAMPS.mudang);
    expect(overlays).toEqual([]);
    expect(lockMs).toBe(900);
  });

  it('crit: the crit burst and a crit number without its English label, "치명타!" over it, locked 1100 ms', () => {
    const { moves, cues, overlays, lockMs } = motion([{ type: 'crit', damage: 20 }]);
    expect(where(cues)).toEqual([
      [STRIKE_MS, 'crit-hit', bossX, groundY - 20],
      [STRIKE_MS, 'crit-number', bossX, groundY - 40],
    ]);
    expect(does(moves).map(([, who, act]) => [who, act])).toEqual([
      ['hero', 'attack'],
      ['boss', 'hurt'],
    ]);
    expect(cues[1]?.opts).toMatchObject({ text: '-20', label: '' });
    expect(overlays).toEqual([{ atMs: STRIKE_MS, text: '치명타!' }]);
    expect(lockMs).toBe(1100);
  });

  it('miss: the hero strikes and is thrown off, the boss blocks, facing the hero, "막혔습니다", locked 900 ms', () => {
    const { moves, cues, overlays, lockMs } = motion([{ type: 'miss' }]);
    expect(where(cues)).toEqual([[STRIKE_MS, 'shield-block', bossX, groundY]]);
    expect(does(moves)).toEqual([
      [0, 'hero', 'attackBlocked'],
      [0, 'boss', 'guard'],
    ]);
    expect(cues[0]?.opts.flip).toBe(true);
    expect(overlays).toEqual([{ atMs: STRIKE_MS, text: '막혔습니다' }]);
    expect(lockMs).toBe(900);
  });

  it('bossAttack: the boss pounces, the claw rakes the hero from 58 px ahead and the damage shows over the hero (F8), locked 1150 ms', () => {
    const { moves, cues, lockMs } = motion([{ type: 'bossAttack', damage: 50 }]);
    expect(where(cues)).toEqual([
      [STRIKE_MS, 'claw-swipe', heroX + 58, groundY],
      [STRIKE_MS + 50, 'damage-number', heroX, groundY - 40],
    ]);
    expect(does(moves)).toEqual([
      [0, 'boss', 'claw'],
      [STRIKE_MS + 40, 'hero', 'hurt'],
    ]);
    expect(cues[0]?.opts.flip).toBe(true);
    expect(cues[1]?.opts.text).toBe('-50');
    expect(lockMs).toBe(1150);
  });

  it('bossAttack: the mark on the hero is the weapon\'s own: claws and nails rake, what is swung cuts', () => {
    const markOf = (bossId?: BossId): Cue | undefined => cuesFor([{ type: 'bossAttack', damage: 20 }], { reducedMotion: false, bossActor, bossId }).cues[0];
    const slashers = ['c01-boss', 'c03-boss', 'c04-boss', 'c05-boss', 'c07-boss', 'c09-boss', 'c10-boss', 'c11-boss', 'c12-boss', 'c13-boss', 'c14-boss', 'c16-boss', 'cpp01-boss', 'cpp02-boss', 'cpp03-boss', 'cpp04-boss', 'cpp05-boss', 'cpp06-boss'] as BossId[];
    for (const id of slashers) {
      const mark = markOf(id);
      // The same place and moment as the claw, toward the hero, in the weapon's own colours and sparks.
      expect([mark?.atMs, mark?.fx, mark?.opts.x, mark?.opts.y, mark?.opts.flip], id).toEqual([STRIKE_MS, 'sword-slash', heroX + 58, groundY, true]);
      expect(mark?.opts.sparks, id).toEqual(mark?.opts.palette?.slice(2));
    }
    expect(new Set(slashers.map((id) => markOf(id)?.opts.palette?.join())).size).toBe(slashers.length);
    // A hero's light is never a boss's.
    for (const id of slashers) for (const who of FACTION_IDS) expect(markOf(id)?.opts.palette, `${id} ${who}`).not.toEqual(FACTION_RAMPS[who]);
    for (const id of ['c02-boss', 'c06-boss', 'c08-boss', 'c15-boss', 'c17-boss', 'constructor', undefined] as (BossId | undefined)[]) expect(markOf(id)?.fx, id).toBe('claw-swipe');
  });

  it('runs a miss and the counter-attack one after the other', () => {
    const { moves, cues, overlays, lockMs } = motion([{ type: 'miss' }, { type: 'bossAttack', damage: 20 }]);
    expect(moves.find((m) => m.act === 'claw')?.atMs).toBe(900);
    expect(cues.find((c) => c.fx === 'claw-swipe')?.atMs).toBe(900 + STRIKE_MS);
    expect(overlays).toEqual([{ atMs: STRIKE_MS, text: '막혔습니다' }]);
    expect(lockMs).toBe(2050);
  });

  it('castStart: a gold charge (glow 0.4) and a rune circle at the hero, both marked as the cast, no lock', () => {
    const { cues, lockMs } = motion([{ type: 'castStart' }]);
    expect(where(cues)).toEqual([
      [0, 'spell-charge', heroX, groundY],
      [0, 'rune-circle', heroX, groundY],
    ]);
    expect(cues.map((c) => c.role)).toEqual(['casting', 'casting']);
    expect(cues[0]?.opts.light).toBe(0.4);
    expect(cues[0]?.opts.palette).toEqual(PAL.gold);
    expect(lockMs).toBe(0);
  });

  it('finisherHit: the seal-red smite on the boss, the impact frame at 470 ms, dust and the number at 500 ms, locked 1400 ms', () => {
    const { cues, overlays, lockMs } = motion([{ type: 'finisherHit', damage: 40 }]);
    expect(where(cues)).toEqual([
      [0, 'holy-smite', bossX, groundY],
      [470, 'impact-frame', 160, 90],
      [500, 'poof', bossX, groundY],
      [500, 'damage-number', bossX, groundY - 40],
    ]);
    expect(does(motion([{ type: 'finisherHit', damage: 40 }]).moves)).toEqual([
      [0, 'hero', 'smite'],
      [470, 'boss', 'smitten'],
    ]);
    expect(cues[0]?.opts.palette).toEqual(['#4A1410', '#A82A20', '#FF7A6B', '#FFD2C8', '#FFFFFF']);
    expect(SEAL_RAMP).toEqual(['#4A1410', '#A82A20', '#FF7A6B', '#FFD2C8', '#FFFFFF']);
    expect(cues[2]?.opts.palette).toEqual(PAL.dust);
    expect(cues[3]?.opts.text).toBe('-40');
    expect(overlays).toEqual([{ atMs: 0, text: '필살기 적중!' }]);
    expect(lockMs).toBe(1400);
  });

  it('finisherFail: the hero recoils from a puff of dust in the hand, "불발", locked 800 ms', () => {
    const { cues, overlays, lockMs } = motion([{ type: 'finisherFail' }]);
    expect(where(cues)).toEqual([[0, 'poof', heroX + 8, groundY - 24]]);
    expect(does(motion([{ type: 'finisherFail' }]).moves)).toEqual([[0, 'hero', 'fizzle']]);
    expect(overlays).toEqual([{ atMs: 0, text: '불발' }]);
    expect(lockMs).toBe(800);
  });

  it('castCancelled: nothing new, no lock', () => {
    expect(motion([{ type: 'castCancelled' }])).toEqual({ moves: [], cues: [], overlays: [], lockMs: 0 });
  });

  it('victory: the boss disintegrates (the effect wraps its sprite), the banner after 1700 ms', () => {
    const { cues, lockMs } = motion([{ type: 'victory' }]);
    expect(where(cues)).toEqual([[0, 'disintegrate', bossX, groundY]]);
    expect(cues[0]?.opts.actor).toBe(bossActor);
    // The effect draws the boss's plain drawing, so the boss must hold it.
    expect(does(motion([{ type: 'victory' }]).moves)).toEqual([
      [0, 'boss', 'still'],
      [0, 'hero', 'cheer'],
    ]);
    expect(lockMs).toBe(1700);
  });

  it('defeat: the hero goes down, then the iris closes over the whole screen, the notice after 2550 ms', () => {
    const { moves, cues, lockMs } = motion([{ type: 'defeat' }]);
    // transitions/iris is screen-sized with its origin at the top-left, and closes on the screen's middle.
    expect(where(cues)).toEqual([[350, 'iris', 0, 0]]);
    expect(does(moves)).toEqual([[0, 'hero', 'kneel']]);
    expect(lockMs).toBe(2550);
  });

  it('starts the victory after the finisher it follows', () => {
    const { cues, lockMs } = motion([{ type: 'finisherHit', damage: 40 }, { type: 'victory' }]);
    expect(cues.find((c) => c.fx === 'disintegrate')?.atMs).toBe(1400);
    expect(lockMs).toBe(3100);
  });

  it('with reduced motion keeps every effect but plays them all at once and never locks', () => {
    const events: BattleEvent[] = [{ type: 'finisherFail' }, { type: 'bossAttack', damage: 20 }, { type: 'defeat' }];
    const { moves, cues, overlays, lockMs } = reduced(events);
    expect(moves.every((m) => m.atMs === 0)).toBe(true);
    expect(cues.map((c) => c.fx)).toEqual(['poof', 'claw-swipe', 'damage-number', 'iris']);
    expect(cues.every((c) => c.atMs === 0)).toBe(true);
    expect(overlays).toEqual([{ atMs: 0, text: '불발' }]);
    expect(lockMs).toBe(0);
    // At once, a win's raised weapon would hide the blow that won it: the blow stays.
    const won = (blow: BattleEvent) => does(reduced([blow, { type: 'victory' }]).moves).map(([, who, act]) => `${who} ${act}`);
    expect(won({ type: 'hit', damage: 10 })).toEqual(['hero attack', 'boss hurt', 'boss still']);
    expect(won({ type: 'finisherHit', damage: 40 })).toEqual(['hero smite', 'boss smitten', 'boss still']);
    const finisher = reduced([{ type: 'finisherHit', damage: 40 }]);
    expect(finisher.cues.map((c) => c.atMs)).toEqual([0, 0, 0, 0]);
  });
});

describe('endsCast', () => {
  it('is true for the events that end a cast, so its looping effects stop', () => {
    expect(endsCast([{ type: 'finisherHit', damage: 40 }, { type: 'victory' }])).toBe(true);
    expect(endsCast([{ type: 'finisherFail' }, { type: 'bossAttack', damage: 20 }])).toBe(true);
    expect(endsCast([{ type: 'castCancelled' }])).toBe(true);
    expect(endsCast([{ type: 'castStart' }])).toBe(false);
    expect(endsCast([{ type: 'hit', damage: 10 }])).toBe(false);
  });
});

describe('landsAt', () => {
  it('is when the damage number rises over each fighter, 0 for one that takes none', () => {
    expect(landsAt(motion([{ type: 'hit', damage: 10 }]).cues)).toEqual({ hero: 0, boss: STRIKE_MS + 50 });
    expect(landsAt(motion([{ type: 'miss' }, { type: 'bossAttack', damage: 20 }]).cues)).toEqual({ hero: 900 + STRIKE_MS + 50, boss: 0 });
    expect(landsAt(reduced([{ type: 'finisherHit', damage: 40 }]).cues)).toEqual({ hero: 0, boss: 0 });
    expect(landsAt([])).toEqual({ hero: 0, boss: 0 });
  });
});

describe('the moves and the lock', () => {
  const each: BattleEvent[] = [
    { type: 'hit', damage: 10 },
    { type: 'crit', damage: 20 },
    { type: 'miss' },
    { type: 'bossAttack', damage: 20 },
    { type: 'finisherHit', damage: 40 },
    { type: 'finisherFail' },
  ];

  it('gives every blow a body that strikes or a body that is struck', () => {
    for (const event of each) expect(motion([event]).moves, event.type).not.toHaveLength(0);
  });

  it('lets a body be back on its feet about when the actions come free', () => {
    for (const event of each) {
      const { moves, lockMs } = motion([event]);
      for (const m of moves) expect(m.atMs + actLength(m.act), `${event.type} ${m.who}`).toBeLessThanOrEqual(lockMs + 100);
    }
  });
});

describe('faction attack effects', () => {
  const as = (faction: FactionId | null, events: readonly BattleEvent[]) =>
    cuesFor(events, { reducedMotion: false, bossActor, faction });
  const hit: BattleEvent[] = [{ type: 'hit', damage: 10 }];

  it("picks the faction's attack effect", () => {
    const ids = FACTION_IDS.map((f) => as(f, hit).cues[0]?.fx);
    expect(ids).toEqual(['sword-slash', 'hit-spark', 'claw-strike']);
    expect(new Set(ids).size).toBe(3);
    expect(as(null, hit).cues[0]?.fx).toBe('sword-slash');
    for (const f of FACTION_IDS) expect(as(f, hit).cues[0]?.opts.palette).toEqual(FACTION_RAMPS[f]);
  });

  it('keeps the hit-stop and the lock the same for every faction', () => {
    for (const f of FACTION_IDS) {
      const { cues, lockMs } = as(f, hit);
      const fx = cues[0]?.fx;
      expect(fx).toBeDefined();
      if (fx === undefined) continue;
      expect(FX_REGISTRY[fx].hits.map(({ freeze, shake, amp }) => ({ freeze, shake, amp }))).toEqual([
        { freeze: 0.07, shake: 0.14, amp: 2 },
      ]);
      expect(lockMs).toBe(900);
    }
  });

  it("knocks the boss back with the first frame of a spark's hit-stop, and 40 ms into a cut, before its own", () => {
    const struckAt = (f: FactionId, type: 'hit' | 'crit') => as(f, [{ type, damage: 5 }]).moves.find((m) => m.who === 'boss')?.atMs;
    expect(FACTION_IDS.map((f) => struckAt(f, 'hit'))).toEqual([STRIKE_MS + 40, STRIKE_MS, STRIKE_MS + 40]);
    expect(FACTION_IDS.map((f) => struckAt(f, 'crit'))).toEqual([STRIKE_MS, STRIKE_MS, STRIKE_MS]);
  });

  it('gives the crit the faction ramp too', () => {
    for (const f of FACTION_IDS) {
      const { cues } = as(f, [{ type: 'crit', damage: 20 }]);
      expect(cues[0]?.fx).toBe('crit-hit');
      expect(cues[0]?.opts.palette).toEqual(FACTION_RAMPS[f]);
    }
  });

  it("keeps 혼돈문 green out of the heroes' effects", () => {
    const green = '#41E0A8';
    for (const f of FACTION_IDS) {
      expect(FACTION_RAMPS[f].map((c) => c.toUpperCase())).not.toContain(green);
      for (const type of ['hit', 'crit'] as const) {
        for (const c of as(f, [{ type, damage: 5 }]).cues) {
          expect((c.opts.palette ?? []).map((x) => x.toUpperCase())).not.toContain(green);
          expect((c.opts.sparks ?? []).map((x) => x.toUpperCase())).not.toContain(green);
        }
      }
    }
  });

  it("draws every colour of the hero's blow from that faction's own ramp, module defaults included", () => {
    for (const f of FACTION_IDS) {
      const own = FACTION_RAMPS[f].map((c) => c.toUpperCase());
      for (const type of ['hit', 'crit'] as const) {
        for (const c of as(f, [{ type, damage: 5 }]).cues) {
          if (c.fx === 'damage-number' || c.fx === 'crit-number') {
            expect((c.opts.palette ?? []).map((x) => x.toUpperCase()), `${f} ${c.fx}`).toEqual(own);
            continue;
          }
          const defaults = FX_REGISTRY[c.fx].mod.meta as unknown as { options?: { sparks?: string[] } };
          const sparks = c.opts.sparks ?? defaults.options?.sparks ?? [];
          for (const x of [...(c.opts.palette ?? []), ...sparks]) expect(own, `${f} ${c.fx} ${x}`).toContain(x.toUpperCase());
        }
      }
    }
  });
});
