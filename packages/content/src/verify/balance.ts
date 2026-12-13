import { DEFAULT_BATTLE_CONFIG, XP, battleConfigFor, booksInOrder, chaptersOf, levelInfo, missionXp } from '@clg/core';
import type { BattleConfig, BossId, ChapterId, ContentBundle } from '@clg/core';
import type { ContentIssue } from '../issues.ts';

export interface Learner {
  /** The share of questions answered right. */
  questions: number;
  /** The share of finishers that pass. */
  finishers: number;
}

/** The learner every boss is measured against. They take one hint per mission and do no reviews, so their level is a low guess. */
export const LEARNER: Readonly<Learner> = Object.freeze({ questions: 0.7, finishers: 0.8 });
const HINTS_PER_MISSION = 1;

/** LEARNER should win at least this often. */
export const WIN_CHANCE_MIN = 0.7;

/** The chance that `learner` wins a battle, casting the finisher whenever there is focus for it. */
export function winChance(config: BattleConfig, learner: Learner): number {
  const known = new Map<string, number>();
  const from = (bossHp: number, playerHp: number, focus: number): number => {
    if (bossHp <= 0) return 1;
    if (playerHp <= 0) return 0;
    const key = `${bossHp},${playerHp},${focus}`;
    const before = known.get(key);
    if (before !== undefined) return before;
    let chance: number;
    if (focus >= config.finisherCost) {
      const left = focus - config.finisherCost;
      chance =
        learner.finishers * from(bossHp - config.finisherDamage, playerHp, left) +
        (1 - learner.finishers) * from(bossHp, playerHp - config.bossAttack, left);
    } else {
      const next = Math.min(config.focusMax, focus + config.focusPerHit);
      const crit = from(bossHp - Math.round(config.hitDamage * config.critMultiplier), playerHp, next);
      const hit = from(bossHp - config.hitDamage, playerHp, next);
      chance =
        learner.questions * (config.critChance * crit + (1 - config.critChance) * hit) +
        (1 - learner.questions) * from(bossHp, playerHp - config.bossAttack, focus);
    }
    known.set(key, chance);
    return chance;
  };
  return from(config.bossHp, config.playerHp, 0);
}

/** The level LEARNER has when they reach each boss, playing that book's chapters in order and no other book. */
export function levelsAtBosses(bundle: ContentBundle): Map<BossId, number> {
  const levels = new Map<BossId, number>();
  for (const book of booksInOrder(bundle)) {
    let xp = 0;
    for (const chapter of chaptersOf(bundle, book.id)) {
      for (const node of chapter.nodes) {
        if (node.kind === 'quiz') xp += XP.quizCorrect * node.setSize * LEARNER.questions;
        if (node.kind === 'mission') xp += missionXp(HINTS_PER_MISSION, false);
      }
      for (const node of chapter.nodes) {
        if (node.kind !== 'boss') continue;
        levels.set(node.bossId, levelInfo(xp).level);
        xp += XP.boss;
      }
    }
  }
  return levels;
}

const percent = (share: number): string => `${Math.round(share * 100)}%`;

/** Warnings for bosses that LEARNER would lose to too often. */
export function checkBalance(bundle: ContentBundle, drafts: ReadonlySet<ChapterId>): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const levels = levelsAtBosses(bundle);
  for (const chapter of bundle.chapters) {
    if (drafts.has(chapter.id)) continue;
    for (const node of chapter.nodes) {
      if (node.kind !== 'boss') continue;
      const boss = bundle.bosses[node.bossId];
      const level = levels.get(node.bossId);
      if (boss === undefined || level === undefined) continue;
      const chance = winChance(battleConfigFor(boss, DEFAULT_BATTLE_CONFIG, level), LEARNER);
      if (chance >= WIN_CHANCE_MIN) continue;
      issues.push({
        level: 'warning',
        where: boss.id,
        message:
          `보스가 너무 강합니다: 레벨 ${level}에서 이길 확률이 ${percent(chance)}입니다` +
          `(최소 ${percent(WIN_CHANCE_MIN)}, 문제 ${percent(LEARNER.questions)}와 마무리 코드 ${percent(LEARNER.finishers)}를 맞힐 때)`,
      });
    }
  }
  return issues;
}
