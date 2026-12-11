import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { xpToNext, levelInfo, missionXp, updateMastery, heroMaxHp } from './progression.ts';

describe('progression', () => {
  it('xpToNext follows round(50*L^1.5)', () => {
    expect(xpToNext(1)).toBe(50);
    expect(xpToNext(2)).toBe(141);
    expect(xpToNext(3)).toBe(260);
    expect(xpToNext(4)).toBe(400);
  });
  it('levelInfo boundaries', () => {
    expect(levelInfo(0)).toEqual({ level: 1, xpIntoLevel: 0, xpForNext: 50 });
    expect(levelInfo(49)).toEqual({ level: 1, xpIntoLevel: 49, xpForNext: 50 });
    expect(levelInfo(50)).toEqual({ level: 2, xpIntoLevel: 0, xpForNext: 141 });
    expect(levelInfo(190)).toEqual({ level: 2, xpIntoLevel: 140, xpForNext: 141 });
    expect(levelInfo(191)).toEqual({ level: 3, xpIntoLevel: 0, xpForNext: 260 });
  });
  it('levelInfo clamps negative and floors fractional input', () => {
    expect(levelInfo(-5)).toEqual(levelInfo(0));
    expect(levelInfo(49.9)).toEqual(levelInfo(49));
  });
  it('level is non-decreasing in xp', () => {
    fc.assert(
      fc.property(
        fc.nat(100_000),
        fc.nat(1000),
        (xp, d) => levelInfo(xp + d).level >= levelInfo(xp).level,
      ),
    );
  });
  it('missionXp applies 20% per hint and clean bonus', () => {
    expect(missionXp(0, false)).toBe(30);
    expect(missionXp(1, false)).toBe(24);
    expect(missionXp(3, false)).toBe(12);
    expect(missionXp(2, true)).toBe(23);
    expect(missionXp(5, false)).toBe(0);
    expect(missionXp(9, true)).toBe(5);
    expect(missionXp(-2, false)).toBe(30);
  });
  it('updateMastery EWMA values', () => {
    expect(updateMastery(0, true)).toBe(25);
    expect(updateMastery(25, true)).toBe(43.75);
    expect(updateMastery(100, false)).toBe(85);
  });
  it('mastery stays in range and moves the right way', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 100, noNaN: true }), fc.boolean(), (m, ok) => {
        const n = updateMastery(m, ok);
        return n >= 0 && n <= 100 && (ok ? n >= m : n <= m);
      }),
    );
  });

  it('heroMaxHp grows by 10 per level and never drops below 100', () => {
    expect(heroMaxHp(1)).toBe(100);
    expect(heroMaxHp(2)).toBe(110);
    expect(heroMaxHp(6)).toBe(150);
    expect(heroMaxHp(0)).toBe(100);
  });
});
