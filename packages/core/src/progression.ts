export const XP = { quizCorrect: 10, mission: 30, boss: 100, review: 5, cleanCode: 5 } as const;

export const HINT_PENALTY_PER_STEP = 0.2;

const MASTERY_GAIN = 0.25;
const MASTERY_LOSS = 0.15;

/** XP required to advance from `level` to `level + 1`. */
export function xpToNext(level: number): number {
  return Math.round(50 * level ** 1.5);
}

/** The hero's battle hp at `level`: 100 at level 1, 10 more for each level after. */
export function heroMaxHp(level: number): number {
  return 100 + 10 * (Math.max(1, Math.floor(level)) - 1);
}

export function levelInfo(totalXp: number): {
  level: number;
  xpIntoLevel: number;
  xpForNext: number;
} {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let need = xpToNext(level);
  while (remaining >= need) {
    remaining -= need;
    level += 1;
    need = xpToNext(level);
  }
  return { level, xpIntoLevel: remaining, xpForNext: need };
}

export function missionXp(hintsUsed: number, clean: boolean): number {
  const hints = Math.max(0, hintsUsed);
  const base = Math.round(XP.mission * Math.max(0, 1 - HINT_PENALTY_PER_STEP * hints));
  return base + (clean ? XP.cleanCode : 0);
}

export function updateMastery(m: number, correct: boolean): number {
  const next = correct ? m + (100 - m) * MASTERY_GAIN : m - m * MASTERY_LOSS;
  return Math.min(100, Math.max(0, next));
}
