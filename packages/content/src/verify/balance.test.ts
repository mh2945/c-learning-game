import { DEFAULT_BATTLE_CONFIG, createRng, reduceBattle, startBattle } from '@clg/core';
import type { BattleConfig, ChapterId, ContentBundle } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { LEARNER, WIN_CHANCE_MIN, checkBalance, levelsAtBosses, winChance } from './balance.ts';

const config = (over: Partial<BattleConfig>): BattleConfig => ({ ...DEFAULT_BATTLE_CONFIG, ...over });

/** One chapter per boss: a quiz of five, a mission and the boss. Holds only what checkBalance reads. */
const bundle = (bosses: readonly { hp: number; attack: number }[]): ContentBundle =>
  ({
    books: [{ id: 'c', order: 1 }],
    chapters: bosses.map((_, i) => ({
      id: `c0${i + 1}`,
      order: i + 1,
      nodes: [
        { id: `c0${i + 1}-lesson`, kind: 'lesson' },
        { id: `c0${i + 1}-quiz`, kind: 'quiz', setSize: 5 },
        { id: `c0${i + 1}-mission`, kind: 'mission' },
        { id: `c0${i + 1}-node`, kind: 'boss', bossId: `c0${i + 1}-boss` },
      ],
    })),
    bosses: Object.fromEntries(bosses.map((b, i) => [`c0${i + 1}-boss`, { id: `c0${i + 1}-boss`, ...b }])),
    missions: {},
    templates: {},
  }) as unknown as ContentBundle;

describe('winChance', () => {
  it('is certain for a learner who is always right, and nothing for one who never is', () => {
    expect(winChance(config({}), { questions: 1, finishers: 1 })).toBe(1);
    expect(winChance(config({}), { questions: 0, finishers: 1 })).toBe(0);
  });

  it('agrees with fights played by the real battle rules', () => {
    const rng = createRng(22);
    const learner = { questions: 0.65, finishers: 0.7 };
    const tough = config({ bossHp: 170, bossAttack: 30, playerHp: 160 });
    const fights = 20_000;
    let won = 0;
    for (let i = 0; i < fights; i++) {
      let state = startBattle(tough, Math.floor(rng.next() * 2 ** 31));
      while (state.phase !== 'victory' && state.phase !== 'defeat') {
        const cast = state.focus >= tough.finisherCost;
        state = reduceBattle(state, { type: cast ? 'finisher' : 'attack' }).state;
        state = reduceBattle(
          state,
          cast
            ? { type: 'finisherResult', passed: rng.next() < learner.finishers }
            : { type: 'answer', correct: rng.next() < learner.questions },
        ).state;
      }
      if (state.phase === 'victory') won++;
    }
    expect(Math.abs(won / fights - winChance(tough, learner))).toBeLessThan(0.015);
  });
});

describe('levelsAtBosses', () => {
  it('counts what a chapter gives before its boss, and the earlier bosses', () => {
    // 35 for the quiz and 24 for the mission make level 2 (50); the first boss then gives 100 more.
    const levels = levelsAtBosses(bundle([{ hp: 80, attack: 20 }, { hp: 80, attack: 20 }]));
    expect([...levels]).toEqual([['c01-boss', 2], ['c02-boss', 3]]);
  });

  it('starts every book with a learner who has done no other', () => {
    const c = bundle([{ hp: 80, attack: 20 }, { hp: 80, attack: 20 }]);
    const cpp = JSON.parse(JSON.stringify(c).replaceAll('c0', 'cpp0')) as ContentBundle;
    const both = {
      ...c,
      books: [{ id: 'c', order: 1 }, { id: 'cpp', order: 2 }],
      chapters: [...c.chapters, ...cpp.chapters],
      bosses: { ...c.bosses, ...cpp.bosses },
    } as unknown as ContentBundle;
    expect([...levelsAtBosses(both)]).toEqual([['c01-boss', 2], ['c02-boss', 3], ['cpp01-boss', 2], ['cpp02-boss', 3]]);
  });
});

describe('checkBalance', () => {
  it('lets a boss through that the usual learner beats', () => {
    expect(checkBalance(bundle([{ hp: 80, attack: 20 }]), new Set())).toEqual([]);
  });

  it('warns about a boss that is too strong for the level the learner has by then', () => {
    const issues = checkBalance(bundle([{ hp: 80, attack: 20 }, { hp: 300, attack: 50 }]), new Set());
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ level: 'warning', where: 'c02-boss' });
    expect(issues[0]!.message).toMatch(
      new RegExp(`^보스가 너무 강합니다: 레벨 3에서 이길 확률이 \\d+%입니다\\(최소 ${WIN_CHANCE_MIN * 100}%, 문제 ${LEARNER.questions * 100}%`),
    );
  });

  it('leaves a draft chapter alone', () => {
    const drafts = new Set(['c01' as ChapterId]);
    expect(checkBalance(bundle([{ hp: 300, attack: 50 }]), drafts)).toEqual([]);
  });
});
