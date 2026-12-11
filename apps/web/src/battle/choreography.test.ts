import { FACTION_IDS, type BattleEvent, type FactionId } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { bossSprite } from '../art/sprites.ts';
import { actorFromSprite, packColor } from '../fx/actor.ts';
import { PAL } from '../fx/pixelfx.ts';
import { FX_REGISTRY } from '../fx/registry.ts';
import { FACTION_RAMPS, SEAL_RAMP, STAGE_LAYOUT, cuesFor, endsCast, hitsBoss, type Cue } from './choreography.ts';
import { paintStage } from './stage-bg.ts';

const { groundY, heroX, bossX } = STAGE_LAYOUT;
const { rows, pal } = bossSprite('c01-boss');
const bossActor = actorFromSprite(rows, pal);

const motion = (events: readonly BattleEvent[]) => cuesFor(events, { reducedMotion: false, bossActor });
const reduced = (events: readonly BattleEvent[]) => cuesFor(events, { reducedMotion: true, bossActor });

/** The cues as `[atMs, fx, x, y]`, enough to read the table row. */
const where = (cues: readonly Cue[]) => cues.map((c) => [c.atMs, c.fx, c.opts.x, c.opts.y]);

describe('STAGE_LAYOUT', () => {
  it('puts the hero and the boss on one floor of the 320 x 180 stage', () => {
    expect(STAGE_LAYOUT).toEqual({ width: 320, height: 180, groundY: 150, heroX: 96, bossX: 214 });
  });
});

describe('cuesFor', () => {
  it('plays nothing for a question and does not lock', () => {
    expect(motion([{ type: 'questionRequested' }])).toEqual({ cues: [], overlays: [], lockMs: 0 });
  });

  it('hit: the 무당 blade (no faction yet) on the boss, the number 50 ms later, locked 500 ms', () => {
    const { cues, overlays, lockMs } = motion([{ type: 'hit', damage: 10 }]);
    expect(where(cues)).toEqual([
      [0, 'sword-slash', bossX - 58, groundY],
      [50, 'damage-number', bossX, groundY - 40],
    ]);
    expect(cues[1]?.opts.text).toBe('-10');
    expect(cues[0]?.opts.palette).toEqual(FACTION_RAMPS.mudang);
    expect(overlays).toEqual([]);
    expect(lockMs).toBe(500);
  });

  it('crit: the crit burst and a crit number without its English label, "치명타!" over it, locked 900 ms', () => {
    const { cues, overlays, lockMs } = motion([{ type: 'crit', damage: 20 }]);
    expect(where(cues)).toEqual([
      [0, 'crit-hit', bossX, groundY - 20],
      [0, 'crit-number', bossX, groundY - 40],
    ]);
    expect(cues[1]?.opts).toMatchObject({ text: '-20', label: '' });
    expect(overlays).toEqual([{ atMs: 0, text: '치명타!' }]);
    expect(lockMs).toBe(900);
  });

  it('miss: the boss blocks, facing the hero, "막혔습니다", locked 600 ms', () => {
    const { cues, overlays, lockMs } = motion([{ type: 'miss' }]);
    expect(where(cues)).toEqual([[0, 'shield-block', bossX, groundY]]);
    expect(cues[0]?.opts.flip).toBe(true);
    expect(overlays).toEqual([{ atMs: 0, text: '막혔습니다' }]);
    expect(lockMs).toBe(600);
  });

  it('bossAttack: the claw rakes the hero from 58 px ahead and the damage shows over the hero (F8), locked 900 ms', () => {
    const { cues, lockMs } = motion([{ type: 'bossAttack', damage: 50 }]);
    expect(where(cues)).toEqual([
      [0, 'claw-swipe', heroX + 58, groundY],
      [0, 'damage-number', heroX, groundY - 40],
    ]);
    expect(cues[0]?.opts.flip).toBe(true);
    expect(cues[1]?.opts.text).toBe('-50');
    expect(lockMs).toBe(900);
  });

  it('runs a miss and the counter-attack one after the other', () => {
    const { cues, overlays, lockMs } = motion([{ type: 'miss' }, { type: 'bossAttack', damage: 20 }]);
    expect(cues.find((c) => c.fx === 'claw-swipe')?.atMs).toBe(600);
    expect(overlays).toEqual([{ atMs: 0, text: '막혔습니다' }]);
    expect(lockMs).toBe(1500);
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
    expect(cues[0]?.opts.palette).toEqual(['#4A1410', '#A82A20', '#FF7A6B', '#FFD2C8', '#FFFFFF']);
    expect(SEAL_RAMP).toEqual(['#4A1410', '#A82A20', '#FF7A6B', '#FFD2C8', '#FFFFFF']);
    expect(cues[2]?.opts.palette).toEqual(PAL.dust);
    expect(cues[3]?.opts.text).toBe('-40');
    expect(overlays).toEqual([{ atMs: 0, text: '필살기 적중!' }]);
    expect(lockMs).toBe(1400);
  });

  it('finisherFail: a puff of dust from the hand, "불발", locked 800 ms', () => {
    const { cues, overlays, lockMs } = motion([{ type: 'finisherFail' }]);
    expect(where(cues)).toEqual([[0, 'poof', heroX + 8, groundY - 24]]);
    expect(overlays).toEqual([{ atMs: 0, text: '불발' }]);
    expect(lockMs).toBe(800);
  });

  it('castCancelled: nothing new, no lock', () => {
    expect(motion([{ type: 'castCancelled' }])).toEqual({ cues: [], overlays: [], lockMs: 0 });
  });

  it('victory: the boss disintegrates (the effect wraps its sprite), the banner after 1700 ms', () => {
    const { cues, lockMs } = motion([{ type: 'victory' }]);
    expect(where(cues)).toEqual([[0, 'disintegrate', bossX, groundY]]);
    expect(cues[0]?.opts.actor).toBe(bossActor);
    expect(lockMs).toBe(1700);
  });

  it('defeat: the iris closes over the whole screen, the notice after 2200 ms', () => {
    const { cues, lockMs } = motion([{ type: 'defeat' }]);
    // transitions/iris is screen-sized with its origin at the top-left, and closes on the screen's middle.
    expect(where(cues)).toEqual([[0, 'iris', 0, 0]]);
    expect(lockMs).toBe(2200);
  });

  it('starts the victory after the finisher it follows', () => {
    const { cues, lockMs } = motion([{ type: 'finisherHit', damage: 40 }, { type: 'victory' }]);
    expect(cues.find((c) => c.fx === 'disintegrate')?.atMs).toBe(1400);
    expect(lockMs).toBe(3100);
  });

  it('with reduced motion keeps every effect but plays them all at once and never locks', () => {
    const events: BattleEvent[] = [{ type: 'finisherFail' }, { type: 'bossAttack', damage: 20 }, { type: 'defeat' }];
    const { cues, overlays, lockMs } = reduced(events);
    expect(cues.map((c) => c.fx)).toEqual(['poof', 'claw-swipe', 'damage-number', 'iris']);
    expect(cues.every((c) => c.atMs === 0)).toBe(true);
    expect(overlays).toEqual([{ atMs: 0, text: '불발' }]);
    expect(lockMs).toBe(0);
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

describe('hitsBoss', () => {
  it('marks the damage on the boss, not the damage on the hero', () => {
    const onBoss = motion([{ type: 'hit', damage: 10 }]).cues;
    const onHero = motion([{ type: 'bossAttack', damage: 20 }]).cues;
    expect(onBoss.filter(hitsBoss).map((c) => c.fx)).toEqual(['damage-number']);
    expect(onHero.filter(hitsBoss)).toEqual([]);
    expect(motion([{ type: 'crit', damage: 20 }]).cues.filter(hitsBoss).map((c) => c.fx)).toEqual(['crit-number']);
  });
});

/** The row of the floor's top line in the old print-workshop background (workshop-bg.ts), read before it went. */
const OLD_FLOOR_TOP = 150;

describe('paintStage', () => {
  const pixels = paintStage(320, 180);
  const row = (y: number) => new Set(pixels.subarray(y * 320, (y + 1) * 320));

  it('paints every pixel of the 320 x 180 stage, opaque', () => {
    expect(pixels).toHaveLength(320 * 180);
    expect(pixels.every((c) => c >>> 24 === 255)).toBe(true);
  });

  it('keeps the floor where the actors stand', () => {
    expect(groundY).toBe(OLD_FLOOR_TOP);
    // The floor's lit top line (direction §12.4) runs the whole width in one colour, and the row above it is
    // something else.
    expect(row(OLD_FLOOR_TOP)).toEqual(new Set([packColor('#403A52')]));
    expect(row(OLD_FLOOR_TOP - 1)).not.toEqual(row(OLD_FLOOR_TOP));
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
      expect(lockMs).toBe(500);
    }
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
