import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { newSave, serializeSave, parseSave, backupReminderDue, MAX_SAVE_CHARS } from './save.ts';
import { playerNameSchema } from './schema.ts';
import { fixedClock } from '../ports.ts';

const clock = fixedClock('2026-12-06T09:00:00.000Z');

describe('save', () => {
  it('newSave has defaults', () => {
    const s = newSave('민호', clock);
    expect(s).toMatchObject({
      schemaVersion: 1,
      player: { name: '민호', totalXp: 0 },
      createdAt: '2026-12-06T09:00:00.000Z',
      review: { streak: { count: 0, shields: 0 }, quest: null },
    });
  });
  it('round-trips', () => {
    fc.assert(
      fc.property(
        fc.nat(1_000_000),
        fc.array(fc.constantFrom('c01-lesson-1', 'c01-quiz-1', 'c02-x')),
        fc.double({ min: 0, max: 100, noNaN: true }),
        (xp, nodes, m) => {
          const s = newSave('a', clock);
          const t = {
            ...s,
            player: { ...s.player, totalXp: xp },
            progress: { ...s.progress, completedNodes: nodes, mastery: { 'c01.printf': m } },
          };
          const r = parseSave(serializeSave(t));
          return r.ok && JSON.stringify(r.save) === JSON.stringify(t);
        },
      ),
    );
  });
  it('rejects bad input with korean errors, never throws', () => {
    expect(parseSave('not json')).toEqual({ ok: false, error: 'JSON 형식이 아닙니다' });
    expect(parseSave('[]')).toEqual({ ok: false, error: '세이브 파일 형식이 아닙니다' });
    expect(parseSave(JSON.stringify({ ...newSave('a', clock), schemaVersion: 2 }))).toEqual({
      ok: false,
      error: '더 새 버전 게임의 세이브입니다',
    });
    expect(parseSave('x'.repeat(MAX_SAVE_CHARS + 1))).toEqual({
      ok: false,
      error: '세이브 파일이 너무 큽니다',
    });
    expect(parseSave(JSON.stringify({ ...newSave('a', clock), player: { name: '' } })).ok).toBe(false);
    fc.assert(
      fc.property(fc.string(), (s) => {
        parseSave(s);
        return true;
      }),
    );
    fc.assert(
      fc.property(fc.jsonValue(), (v) => {
        parseSave(JSON.stringify(v));
        return true;
      }),
    );
  });
  it('runs migrations from older versions', () => {
    const { settings: _settings, ...rest } = newSave('a', clock);
    const v0 = { ...rest, schemaVersion: 0 };
    const migrations = {
      0: (d: Record<string, unknown>) => ({
        ...d,
        schemaVersion: 1,
        settings: { reducedMotion: 'system', lastExportAt: null },
      }),
    };
    expect(parseSave(JSON.stringify(v0), migrations)).toMatchObject({ ok: true, migratedFrom: 0 });
    expect(parseSave(JSON.stringify(v0), {})).toEqual({
      ok: false,
      error: '이 세이브 버전은 변환할 수 없습니다',
    });
  });
  it('turns a throwing migration into a failure', () => {
    const v0 = { ...newSave('a', clock), schemaVersion: 0 };
    const r = parseSave(JSON.stringify(v0), {
      0: () => {
        throw new Error('boom');
      },
    });
    expect(r).toEqual({ ok: false, error: '세이브 파일 형식이 아닙니다' });
  });
  it('reports the first issue path and validates dates', () => {
    const s = newSave('a', clock);
    const bad = { ...s, review: { ...s.review, streak: { ...s.review.streak, lastCompleted: 'garbage' } } };
    expect(parseSave(JSON.stringify(bad))).toEqual({
      ok: false,
      error: '세이브 내용이 올바르지 않습니다: review.streak.lastCompleted',
    });
    expect(parseSave(JSON.stringify({ ...s, createdAt: 'nope' })).ok).toBe(false);
    const badCard = {
      ...s,
      review: { ...s.review, cards: { 'c01-q-a': { templateId: 'c01-q-a', box: 6, due: '2026-12-07' } } },
    };
    expect(parseSave(JSON.stringify(badCard)).ok).toBe(false);
  });
  it('newSave does not share mutable/frozen objects', () => {
    const a = newSave('a', clock);
    const b = newSave('a', clock);
    expect(a.progress.quizHistory).not.toBe(b.progress.quizHistory);
    expect(Object.isFrozen(a.progress.quizHistory)).toBe(false);
    expect(a.review.streak).not.toBe(b.review.streak);
    expect(Object.isFrozen(a.review.streak)).toBe(false);
  });
  it('newSave rejects empty names with a RangeError and stores the trimmed name', () => {
    expect(() => newSave('', clock)).toThrow(RangeError);
    expect(() => newSave('   ', clock)).toThrow(RangeError);
    expect(() => newSave('', clock)).toThrow(playerNameSchema.safeParse('').error!.issues[0]!.message);
    expect(newSave('  민호  ', clock).player.name).toBe('민호');
  });
  it('asks for a name in the formal style when the name is blank', () => {
    expect(playerNameSchema.safeParse('   ').error?.issues[0]?.message).toBe('이름을 입력하십시오');
  });
  it('player names are limited to 20 code points, not UTF-16 units', () => {
    const emoji20 = '😀'.repeat(20);
    expect(playerNameSchema.safeParse(emoji20).success).toBe(true);
    expect(playerNameSchema.safeParse(emoji20 + '😀').success).toBe(false);
    expect(newSave(emoji20, clock).player.name).toBe(emoji20);
    expect(() => newSave(emoji20 + '😀', clock)).toThrow(RangeError);
    expect(parseSave(serializeSave(newSave(emoji20, clock))).ok).toBe(true);
  });
  it('a save from newSave always round-trips through parseSave', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary', maxLength: 24 }), (name) => {
        let s;
        try {
          s = newSave(name, clock);
        } catch (e) {
          return e instanceof RangeError;
        }
        const r = parseSave(serializeSave(s));
        return r.ok && JSON.stringify(r.save) === JSON.stringify(s);
      }),
    );
  });
  it('backup reminder after 7 days', () => {
    const s = newSave('a', clock);
    expect(backupReminderDue(s, new Date('2026-12-12T09:00:00.000Z'))).toBe(false);
    expect(backupReminderDue(s, new Date('2026-12-13T09:00:00.000Z'))).toBe(true);
    const exported = { ...s, settings: { ...s.settings, lastExportAt: '2026-12-12T09:00:00.000Z' } };
    expect(backupReminderDue(exported, new Date('2026-12-13T09:00:00.000Z'))).toBe(false);
  });
});
