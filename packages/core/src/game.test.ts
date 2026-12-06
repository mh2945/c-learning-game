import { describe, it, expect } from 'vitest';
import { makeBundle } from './test-fixtures.ts';
import { newSave } from './save/save.ts';
import { fixedClock } from './ports.ts';
import type { QuizItem } from './quiz.ts';
import {
  applyQuizResult,
  applyMissionResult,
  applyBossVictory,
  completeLesson,
  recordHintUsed,
  ensureDailyQuest,
  applyReviewAnswer,
} from './game.ts';

const bundle = makeBundle();
const now = new Date(2026, 11, 6, 10, 0, 0);
const ctx = { bundle, now };
const fresh = () => newSave('a', fixedClock(now.toISOString()));
const items = (ids: string[], correct: boolean[]): { item: QuizItem; correct: boolean }[] =>
  ids.map((t, i) => ({ item: { templateId: t, variantIndex: 0, optionOrder: null }, correct: correct[i]! }));
const ids5 = ['c01-q-t1', 'c01-q-t2', 'c01-q-t3', 'c01-q-t4', 'c01-q-t5'];
const all = [true, true, true, true, true];
const empty = { xp: 0, levelsGained: [], completed: [], titles: [], cosmetics: [] };

describe('game actions', () => {
  it('first quiz pass gives 10 xp per correct and completes the node', () => {
    const r = applyQuizResult(fresh(), ctx, 'c01-quiz-1', items(ids5, [true, true, true, true, false]));
    expect(r.passed).toBe(true);
    expect(r.reward.xp).toBe(40);
    expect(r.reward.completed).toEqual(['c01-quiz-1']);
    expect(r.save.progress.completedNodes).toContain('c01-quiz-1');
    expect(r.save.progress.mastery['c01.printf']).toBeGreaterThan(0);
    expect(r.save.review.cards['c01-q-t5']).toMatchObject({ box: 1, due: '2026-12-07' });
  });
  it('repeating a passed quiz gives no xp', () => {
    const once = applyQuizResult(fresh(), ctx, 'c01-quiz-1', items(ids5, all)).save;
    expect(applyQuizResult(once, ctx, 'c01-quiz-1', items(ids5, all)).reward.xp).toBe(0);
  });
  it('failing a quiz gives no xp and no completion but still schedules review', () => {
    const r = applyQuizResult(fresh(), ctx, 'c01-quiz-1', items(ids5, [true, true, true, false, false]));
    expect(r).toMatchObject({ passed: false, reward: { xp: 0 } });
    expect(r.save.progress.completedNodes).not.toContain('c01-quiz-1');
    expect(r.save.review.cards['c01-q-t4']?.box).toBe(1);
  });
  it('level up is reported', () => {
    const s = fresh();
    const rich = { ...s, player: { ...s.player, totalXp: 40 } };
    expect(applyQuizResult(rich, ctx, 'c01-quiz-1', items(ids5, all)).reward.levelsGained).toEqual([2]);
  });
  it('mission xp respects hints and clean bonus; failure changes nothing', () => {
    const hinted = recordHintUsed(fresh(), 'c01-m-hello');
    expect(applyMissionResult(hinted, ctx, 'c01-mission-1', { passed: true, clean: true }).reward.xp).toBe(29);
    const s = fresh();
    expect(applyMissionResult(s, ctx, 'c01-mission-1', { passed: false, clean: false }).save).toBe(s);
  });
  it('boss victory gives 100 xp and rewards once', () => {
    const r = applyBossVictory(fresh(), ctx, 'c01-boss-node');
    expect(r.reward).toMatchObject({ xp: 100, titles: ['첫 출력의 용사'], cosmetics: ['cape-red'] });
    expect(applyBossVictory(r.save, ctx, 'c01-boss-node').reward.xp).toBe(0);
  });
  it('unknown ids leave the save untouched', () => {
    const s = fresh();
    expect(applyQuizResult(s, ctx, 'c09-ghost', items(ids5, all)).save).toBe(s);
    expect(applyBossVictory(s, ctx, 'c09-ghost').reward.xp).toBe(0);
  });
  it('daily quest only uses completed quiz templates; finishing it extends the streak', () => {
    expect(ensureDailyQuest(fresh(), ctx).review.quest).toMatchObject({ date: '2026-12-06', templateIds: [] });
    const played = applyQuizResult(fresh(), ctx, 'c01-quiz-1', items(ids5, all)).save;
    let s = ensureDailyQuest(played, ctx);
    const quest = s.review.quest!.templateIds;
    expect(quest.length).toBeGreaterThan(0);
    expect(quest.every(t => t.startsWith('c01-q-'))).toBe(true);
    let done = false;
    let xp = 0;
    for (const t of quest) {
      const r = applyReviewAnswer(s, ctx, t, true);
      s = r.save;
      done = r.questDone;
      xp += r.reward.xp;
    }
    expect(done).toBe(true);
    expect(xp).toBe(5 * quest.length);
    expect(s.review.streak.count).toBe(1);
    expect(applyReviewAnswer(s, ctx, quest[0]!, true).reward.xp).toBe(0);
  });
  it('does not mutate the input save', () => {
    const s = fresh();
    const before = JSON.stringify(s);
    applyQuizResult(s, ctx, 'c01-quiz-1', items(ids5, all));
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('game actions: rulings', () => {
  it('completeLesson completes a lesson with 0 xp; repeat, unknown and wrong kind are no-ops', () => {
    const s = fresh();
    const r = completeLesson(s, ctx, 'c01-lesson-1');
    expect(r.reward).toEqual({ ...empty, completed: ['c01-lesson-1'] });
    expect(r.save.progress.completedNodes).toEqual(['c01-lesson-1']);
    expect(r.save.updatedAt).toBe(now.toISOString());
    expect(s.progress.completedNodes).toEqual([]);
    expect(completeLesson(r.save, ctx, 'c01-lesson-1')).toEqual({ save: r.save, reward: empty });
    expect(completeLesson(r.save, ctx, 'c01-lesson-1').save).toBe(r.save);
    expect(completeLesson(s, ctx, 'c09-ghost').save).toBe(s);
    expect(completeLesson(s, ctx, 'c01-quiz-1').save).toBe(s);
  });
  it('repeat mission pass updates mastery and clean list without xp or duplicates', () => {
    const first = applyMissionResult(fresh(), ctx, 'c01-mission-1', { passed: true, clean: false });
    expect(first.reward.xp).toBe(30);
    expect(first.reward.completed).toEqual(['c01-mission-1']);
    const again = applyMissionResult(first.save, ctx, 'c01-mission-1', { passed: true, clean: true });
    expect(again.reward).toEqual(empty);
    expect(again.save.progress.cleanMissions).toEqual(['c01-m-hello']);
    expect(again.save.progress.mastery['c01.printf']!).toBeGreaterThan(first.save.progress.mastery['c01.printf']!);
    expect(again.save.player.totalXp).toBe(first.save.player.totalXp);
    const third = applyMissionResult(again.save, ctx, 'c01-mission-1', { passed: true, clean: true });
    expect(third.save.progress.cleanMissions).toEqual(['c01-m-hello']);
  });
  it('repeat boss victory returns the same save; wrong kind is unknown', () => {
    const r = applyBossVictory(fresh(), ctx, 'c01-boss-node');
    const again = applyBossVictory(r.save, ctx, 'c01-boss-node');
    expect(again.save).toBe(r.save);
    expect(again.reward).toEqual(empty);
    const s = fresh();
    expect(applyBossVictory(s, ctx, 'c01-quiz-1').save).toBe(s);
  });
  it('quiz with no usable answers returns the same save and passed false', () => {
    const s = fresh();
    const none = applyQuizResult(s, ctx, 'c01-quiz-1', []);
    expect(none).toEqual({ save: s, reward: empty, passed: false });
    expect(none.save).toBe(s);
    const unknown = applyQuizResult(s, ctx, 'c01-quiz-1', items(['c01-q-zzz'], [true]));
    expect(unknown.save).toBe(s);
    expect(unknown.passed).toBe(false);
  });
});
