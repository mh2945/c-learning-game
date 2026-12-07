import { MAX_SAVE_CHARS, parseSave, type ParseResult } from '@clg/core';

const DAY_MS = 24 * 3600 * 1000;

// A UTF-8 character is at most 4 bytes, so a bigger file cannot hold a save of MAX_SAVE_CHARS characters.
const MAX_SAVE_BYTES = MAX_SAVE_CHARS * 4;

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** YYYY-MM-DD in local time. */
function localDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** The exported file's name: the game's name in ASCII and the local date, e.g. `c-hwalja-gongbang-2026-12-06.json`. */
export function exportFileName(now: Date): string {
  return `c-hwalja-gongbang-${localDate(now)}.json`;
}

/** Reads a chosen file as a save. Never throws: a file too big, unreadable or not a save is a failed result. */
export async function readImportFile(file: Blob): Promise<ParseResult> {
  if (file.size > MAX_SAVE_BYTES) return { ok: false, error: '세이브 파일이 너무 큽니다' };
  let text: string;
  try {
    text = await file.text();
  } catch {
    // The file was moved or deleted after it was chosen, or the browser refused to read it.
    return { ok: false, error: '파일을 읽지 못했습니다' };
  }
  return parseSave(text);
}

/** Whole days from `iso` to `now`, rounded down. */
export function daysSince(iso: string, now: Date): number {
  return Math.floor((now.getTime() - Date.parse(iso)) / DAY_MS);
}

/** A save time as local `YYYY-MM-DD HH:mm`. */
export function formatSavedAt(iso: string): string {
  const d = new Date(iso);
  return `${localDate(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
