import { describe, expect, it } from 'vitest';
import { actTimingHits, type FxModule } from './pixelfx.ts';
import { FX_REGISTRY } from './registry.ts';

describe('FX_REGISTRY', () => {
  it("takes the level-up hit-stop from the effect's own act", () => {
    expect(FX_REGISTRY['level-up'].hits).toEqual([{ t: 0.28, freeze: 0.05, shake: 0.14, amp: 2 }]);
  });

  it('plays the vendored level-up module, also with reduced motion', () => {
    const entry = FX_REGISTRY['level-up'];
    expect(entry.mod.meta).toMatchObject({ duration: 3.2, loop: false, size: [176, 138], origin: [88, 114] });
    expect(entry.skipWhenReducedMotion).not.toBe(true);
  });
});

describe('actTimingHits', () => {
  it('has nothing to say about an effect without an act', () => {
    const plain = { meta: { duration: 1, size: [8, 8], origin: [4, 4] } } satisfies FxModule;
    expect(actTimingHits(plain)).toBeNull();
  });
});
