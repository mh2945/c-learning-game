import { describe, it, expect } from 'vitest';
import { markPrologueSeen, pendingPrologue, prologueScenes } from './prologue.ts';
import type { Epilogue, Prologue } from './schema/content.ts';
import { newSave } from './save/save.ts';
import { fixedClock } from './ports.ts';
import { makeBundle } from './test-fixtures.ts';

const clock = fixedClock('2026-12-06T09:00:00.000Z');

const prologue: Prologue = {
  title: '서막',
  scenes: [
    { for: 'mudang', text: 'm1' },
    { for: 'sorim', text: 's1' },
    { for: 'shared', text: 'a' },
    { for: 'shared', text: 'b' },
    { for: 'shared', text: 'c' },
    { for: 'mudang', text: 'm2' },
  ],
  history: [{ year: 1972, fact: 'C was created.', source: 'https://example.com/c' }],
};

describe('prologueScenes', () => {
  it("keeps shared scenes and the chosen faction's, in file order", () => {
    const got = prologueScenes(prologue, 'mudang');
    expect(got).toEqual([0, 2, 3, 4, 5].map((i) => prologue.scenes[i]));
  });
  it("reads an ending's scenes the same way: it has no history", () => {
    const ending: Epilogue = { title: '맺음말', scenes: prologue.scenes };
    expect(prologueScenes(ending, 'sorim').map((s) => s.text)).toEqual(['s1', 'a', 'b', 'c']);
  });
  it('shows only shared scenes without a faction', () => {
    expect(prologueScenes(prologue, null).map((s) => s.text)).toEqual(['a', 'b', 'c']);
  });
});

describe('pendingPrologue', () => {
  const base = makeBundle();
  const first = base.chapters[0]!;
  const withPrologue = {
    ...base,
    chapters: [{ ...first, prologue }, ...base.chapters.slice(1)],
  };
  const save = newSave('검객', 'mudang', clock);

  it('is true when the chapter has a prologue not yet seen', () => {
    expect(pendingPrologue(save, withPrologue, first.id)).toBe(true);
  });
  it('is false once seen', () => {
    const seen = markPrologueSeen(save, first.id);
    expect(pendingPrologue(seen, withPrologue, first.id)).toBe(false);
  });
  it('is false when the chapter has no prologue', () => {
    expect(pendingPrologue(save, base, first.id)).toBe(false);
  });
  it('is false for an unknown chapter', () => {
    expect(pendingPrologue(save, withPrologue, 'c99')).toBe(false);
  });
});

describe('markPrologueSeen', () => {
  it('appends a new chapter at the end', () => {
    const s = newSave('검객', 'mudang', clock);
    const a = markPrologueSeen(s, 'c01');
    const b = markPrologueSeen(a, 'c02');
    expect(b.progress.seenPrologues).toEqual(['c01', 'c02']);
  });
  it('returns the same object when already seen', () => {
    const s = markPrologueSeen(newSave('검객', 'mudang', clock), 'c01');
    expect(markPrologueSeen(s, 'c01')).toBe(s);
  });
});
