import { MAX_SAVE_CHARS, fixedClock, newSave, serializeSave } from '@clg/core';
import { describe, expect, it, vi } from 'vitest';
import { daysSince, exportFileName, formatSavedAt, readImportFile } from './save-file.ts';

describe('exportFileName', () => {
  it('names the file after the local date, in ASCII', () => {
    expect(exportFileName(new Date(2026, 11, 6, 23, 59))).toBe('c-hwalja-gongbang-2026-12-06.json');
    expect(exportFileName(new Date(2027, 0, 2, 0, 0))).toBe('c-hwalja-gongbang-2027-01-02.json');
  });
});

describe('readImportFile', () => {
  it('refuses a file too big to be a save without reading it', async () => {
    const text = vi.fn(() => Promise.resolve('{}'));
    const huge = { size: MAX_SAVE_CHARS * 4 + 1, text } as unknown as Blob;
    expect(await readImportFile(huge)).toEqual({ ok: false, error: '세이브 파일이 너무 큽니다' });
    expect(text).not.toHaveBeenCalled();
  });

  it('parses a save file', async () => {
    const save = newSave('견습생', null, fixedClock('2026-12-06T09:00:00'));
    const result = await readImportFile(new Blob([serializeSave(save)], { type: 'application/json' }));
    expect(result).toEqual({ ok: true, save, migratedFrom: null });
  });

  it('reports what is wrong with a file that is not a save', async () => {
    expect(await readImportFile(new Blob(['not json']))).toEqual({ ok: false, error: 'JSON 형식이 아닙니다' });
  });

  it('reports a file the browser could not read', async () => {
    const unreadable = { size: 10, text: () => Promise.reject(new DOMException('', 'NotReadableError')) };
    expect(await readImportFile(unreadable as unknown as Blob)).toEqual({
      ok: false,
      error: '파일을 읽지 못했습니다',
    });
  });
});

describe('daysSince', () => {
  const now = new Date('2026-12-14T09:00:00.000Z');

  it('counts whole days, rounding down', () => {
    expect(daysSince('2026-12-14T09:00:00.000Z', now)).toBe(0);
    expect(daysSince('2026-12-13T09:00:01.000Z', now)).toBe(0);
    expect(daysSince('2026-12-13T09:00:00.000Z', now)).toBe(1);
    expect(daysSince('2026-12-06T21:00:00.000Z', now)).toBe(7);
    expect(daysSince('2026-12-05T09:00:00.000Z', now)).toBe(9);
  });
});

describe('formatSavedAt', () => {
  it('shows the local date and time to the minute', () => {
    expect(formatSavedAt(new Date(2026, 11, 6, 9, 5, 30).toISOString())).toBe('2026-12-06 09:05');
  });
});
