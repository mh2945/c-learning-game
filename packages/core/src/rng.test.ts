import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { createRng } from './rng.ts';

describe('createRng', () => {
  it('same seed -> same sequence', () => {
    const a = createRng(42), b = createRng(42);
    expect([a.next(), a.next(), a.next()]).toEqual([b.next(), b.next(), b.next()]);
  });
  it('different seeds -> different first value', () => {
    expect(createRng(1).next()).not.toBe(createRng(2).next());
  });
  it('next() in [0,1)', () => {
    fc.assert(fc.property(fc.integer(), (seed) => {
      const r = createRng(seed);
      for (let i = 0; i < 50; i++) { const v = r.next(); if (v < 0 || v >= 1) return false; }
      return true;
    }));
  });
  it('int(min,max) is inclusive and hits both ends', () => {
    const r = createRng(7); const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) seen.add(r.int(1, 3));
    expect([...seen].sort()).toEqual([1, 2, 3]);
  });
  it('shuffle returns a permutation and does not mutate input', () => {
    const input = [1, 2, 3, 4, 5]; const out = createRng(3).shuffle(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
  });
  it('state() resumes the same sequence', () => {
    const a = createRng(99); for (let i = 0; i < 5; i++) a.next();
    const b = createRng(a.state());
    expect(b.next()).toBe(a.next());
  });
});
