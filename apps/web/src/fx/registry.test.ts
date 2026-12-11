import { describe, expect, it } from 'vitest';
import { FX_MODULES, actTimingHits, type FxModule } from './pixelfx.ts';
import { FX_REGISTRY, type FxId } from './registry.ts';

/** Every effect the app plays: the level-up (Task 10) and the boss battle's (Task 11). */
const ALL_IDS: readonly FxId[] = [
  'level-up',
  'hit-spark',
  'crit-hit',
  'damage-number',
  'crit-number',
  'shield-block',
  'claw-swipe',
  'sword-slash',
  'claw-strike',
  'spell-charge',
  'rune-circle',
  'holy-smite',
  'impact-frame',
  'poof',
  'disintegrate',
  'iris',
];

describe('FX_REGISTRY', () => {
  it("gives the hero's faction blows the hit-spark's hit-stop values", () => {
    const spark = FX_REGISTRY['hit-spark'].hits[0];
    for (const id of ['sword-slash', 'claw-strike'] as const) {
      const [hit] = FX_REGISTRY[id].hits;
      expect({ freeze: hit?.freeze, shake: hit?.shake, amp: hit?.amp }).toEqual({ freeze: spark?.freeze, shake: spark?.shake, amp: spark?.amp });
    }
  });

  it("takes the level-up hit-stop from the effect's own act", () => {
    expect(FX_REGISTRY['level-up'].hits).toEqual([{ t: 0.28, freeze: 0.05, shake: 0.14, amp: 2 }]);
  });

  it('plays the vendored level-up module, also with reduced motion', () => {
    const entry = FX_REGISTRY['level-up'];
    expect(entry.mod.meta).toMatchObject({ duration: 3.2, loop: false, size: [176, 138], origin: [88, 114] });
    expect(entry.skipWhenReducedMotion).not.toBe(true);
  });

  it('has an entry with a vendored module for every effect id, and no other', () => {
    expect(Object.keys(FX_REGISTRY).sort()).toEqual([...ALL_IDS].sort());
    for (const id of ALL_IDS) {
      expect(FX_REGISTRY[id].mod.meta.duration, id).toBeGreaterThan(0);
      expect(Object.values(FX_MODULES), id).toContain(FX_REGISTRY[id].mod);
    }
  });

  it("keeps the shield block's own act hit-stop", () => {
    expect(FX_REGISTRY['shield-block'].hits).toEqual([{ t: 0.005, freeze: 0.09, shake: 0.2, amp: 2 }]);
  });

  it('plays holy/smite itself, so the seal ramp reaches it, with the holy-smite move as its hit-stops (F9)', () => {
    const entry = FX_REGISTRY['holy-smite'];
    expect(entry.mod).toBe(FX_MODULES['holy/smite']);
    expect(entry.hits[0]).toEqual({ t: 0.47, freeze: 0.14, shake: 0.32, amp: 3 });
    expect(entry.hits).toEqual(actTimingHits(FX_MODULES['moves/holy-smite']));
  });

  it('gives the hit sparks the host hit-stops, since they have no act', () => {
    expect(FX_REGISTRY['hit-spark'].hits).toEqual([{ t: 0, freeze: 0.07, shake: 0.14, amp: 2 }]);
    expect(FX_REGISTRY['crit-hit'].hits).toEqual([{ t: 0, freeze: 0.12, shake: 0.2, amp: 3 }]);
    for (const id of ['damage-number', 'crit-number', 'rune-circle', 'impact-frame', 'poof', 'iris'] as const) {
      expect(FX_REGISTRY[id].hits, id).toEqual([]);
    }
  });

  it('skips only the full-screen flash and the screen transition when motion is reduced', () => {
    expect(FX_REGISTRY['impact-frame'].skipWhenReducedMotion).toBe(true);
    expect(FX_REGISTRY.iris.skipWhenReducedMotion).toBe(true);
    const skipped = ALL_IDS.filter((id) => FX_REGISTRY[id].skipWhenReducedMotion === true);
    expect(skipped.sort()).toEqual(['impact-frame', 'iris']);
  });
});

describe('actTimingHits', () => {
  it('has nothing to say about an effect without an act', () => {
    const plain = { meta: { duration: 1, size: [8, 8], origin: [4, 4] } } satisfies FxModule;
    expect(actTimingHits(plain)).toBeNull();
  });
});
