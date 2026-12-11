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
  recordHintShown,
  ensureDailyQuest,
  applyReviewAnswer,
  recordPracticeAnswer,
  creditStudyDay,
} from './game.ts';

const bundle = makeBundle();
const now = new Date(2026, 11, 6, 10, 0, 0);
const ctx = { bundle, now };
const later = { bundle, now: new Date(2026, 11, 6, 11, 0, 0) };
const fresh = () => newSave('a', null, fixedClock(now.toISOString()));
const item = (templateId: string, variantIndex = 0): QuizItem => ({ templateId, variantIndex, optionOrder: null });
const items = (ids: string[], correct: boolean[]): { item: QuizItem; correct: boolean }[] =>
  ids.map((t, i) => ({ item: item(t), correct: correct[i]! }));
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
    const hinted = recordHintShown(fresh(), ctx, 'c01-m-hello', 1);
    expect(applyMissionResult(hinted, ctx, 'c01-mission-1', { passed: true, clean: true }).reward.xp).toBe(29);
    const s = fresh();
    expect(applyMissionResult(s, ctx, 'c01-mission-1', { passed: false, clean: false }).save).toBe(s);
  });
  it('boss victory gives 100 xp and rewards once', () => {
    const r = applyBossVictory(fresh(), ctx, 'c01-boss-node');
    expect(r.reward).toMatchObject({ xp: 100, titles: ['첫 출력의 용사'], cosmetics: ['cape-red'] });
    expect(applyBossVictory(r.save, ctx, 'c01-boss-node').reward.xp).toBe(0);
  });
  it('wears the first title won', () => {
    const r = applyBossVictory(fresh(), ctx, 'c01-boss-node');
    expect(r.save.player.equippedTitle).toBe('첫 출력의 용사');
  });
  it('leaves the title alone once the player owns one', () => {
    const s = fresh();
    const owned = { ...s, player: { ...s.player, titles: ['old-title'], equippedTitle: null } };
    const r = applyBossVictory(owned, ctx, 'c01-boss-node');
    expect(r.reward.titles).toEqual(['첫 출력의 용사']);
    expect(r.save.player.equippedTitle).toBe(null);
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
      const r = applyReviewAnswer(s, ctx, item(t), true);
      s = r.save;
      done = r.questDone;
      xp += r.reward.xp;
    }
    expect(done).toBe(true);
    expect(xp).toBe(5 * quest.length);
    expect(s.review.streak.count).toBe(1);
    expect(applyReviewAnswer(s, ctx, item(quest[0]!), true).reward.xp).toBe(0);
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
  it('pays the clean bonus when a completed mission is first passed without warnings', () => {
    const first = applyMissionResult(fresh(), ctx, 'c01-mission-1', { passed: true, clean: false });
    expect(first.reward.xp).toBe(30);
    expect(first.reward.completed).toEqual(['c01-mission-1']);
    expect(first.save.progress.cleanMissions).toEqual([]);
    const again = applyMissionResult(first.save, later, 'c01-mission-1', { passed: true, clean: true });
    expect(again.reward.xp).toBe(5);
    expect(again.reward.completed).toEqual([]);
    expect(again.save.progress.cleanMissions).toEqual(['c01-m-hello']);
    expect(again.save.progress.mastery).toEqual(first.save.progress.mastery);
    expect(again.save.player.totalXp).toBe(first.save.player.totalXp + 5);
    expect(again.save.updatedAt).toBe(later.now.toISOString());
  });
  it('never pays the clean bonus twice', () => {
    const first = applyMissionResult(fresh(), ctx, 'c01-mission-1', { passed: true, clean: false });
    const again = applyMissionResult(first.save, later, 'c01-mission-1', { passed: true, clean: true });
    const third = applyMissionResult(again.save, ctx, 'c01-mission-1', { passed: true, clean: true });
    expect(third.save).toBe(again.save);
    expect(third.reward.xp).toBe(0);
  });
  it('repeat mission passes give no xp and leave mastery where the first pass put it', () => {
    const first = applyMissionResult(fresh(), ctx, 'c01-mission-1', { passed: true, clean: true });
    const mastery = first.save.progress.mastery;
    let s = first.save;
    for (let i = 0; i < 10; i++) {
      const r = applyMissionResult(s, later, 'c01-mission-1', { passed: true, clean: i % 2 === 0 });
      expect(r.reward).toEqual(empty);
      expect(r.save).toBe(s);
      s = r.save;
    }
    expect(s.progress.mastery).toEqual(mastery);
    expect(s.player.totalXp).toBe(first.save.player.totalXp);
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

describe('applyQuizResult: quiz set validation', () => {
  it('one correct answer on the 5-question node does not pass, but is still recorded', () => {
    const r = applyQuizResult(fresh(), ctx, 'c01-quiz-1', items(['c01-q-t1'], [true]));
    expect(r.passed).toBe(false);
    expect(r.reward).toEqual(empty);
    expect(r.save.player.totalXp).toBe(0);
    expect(r.save.progress.completedNodes).not.toContain('c01-quiz-1');
    expect(r.save.progress.quizHistory.seen['c01-q-t1']).toEqual([0]);
    expect(r.save.progress.mastery['c01.printf']).toBeGreaterThan(0);
    expect(r.save.review.cards['c01-q-t1']).toMatchObject({ box: 2 });
  });
  it('answers to templates that are not in the node change nothing', () => {
    const b = makeBundle();
    const outside = ['c02-q-v1', 'c02-q-v2', 'c02-q-v3', 'c02-q-v4'];
    for (const id of outside) b.templates[id] = { ...b.templates['c01-q-t1']!, id, concepts: ['c02.var'] };
    const octx = { bundle: b, now };
    const s = fresh();
    const four = Array.from({ length: 4 }, () => 'c02-q-v1');
    const same = applyQuizResult(s, octx, 'c01-quiz-1', items(four, [true, true, true, true]));
    expect(same).toEqual({ save: s, reward: empty, passed: false });
    expect(same.save).toBe(s);
    const distinct = applyQuizResult(s, octx, 'c01-quiz-1', items(outside, [true, true, true, true]));
    expect(distinct.save).toBe(s);
    expect(distinct.passed).toBe(false);
  });
  it('duplicate answers to one template count once (the first answer is kept)', () => {
    const r = applyQuizResult(
      fresh(),
      ctx,
      'c01-quiz-1',
      [{ item: item('c01-q-t1', 2), correct: false }, ...items(ids5, all)],
    );
    expect(r.passed).toBe(true);
    expect(r.reward.xp).toBe(40);
    expect(r.save.review.cards['c01-q-t1']?.box).toBe(1);
    expect(r.save.progress.quizHistory.seen['c01-q-t1']).toEqual([2]);
    const spam = applyQuizResult(fresh(), ctx, 'c01-quiz-1', items(Array.from({ length: 5 }, () => 'c01-q-t1'), all));
    expect(spam.passed).toBe(false);
    expect(spam.reward.xp).toBe(0);
    expect(spam.save.progress.completedNodes).not.toContain('c01-quiz-1');
  });
  it('the required count shrinks to the node templates still in the bundle', () => {
    const b = makeBundle();
    for (const id of ['c01-q-t4', 'c01-q-t5', 'c01-q-t6']) delete b.templates[id];
    const r = applyQuizResult(fresh(), { bundle: b, now }, 'c01-quiz-1', items(['c01-q-t1', 'c01-q-t2', 'c01-q-t3'], [true, true, true]));
    expect(r.passed).toBe(true);
    expect(r.reward.xp).toBe(30);
  });
});

describe('variant recording in review and battle', () => {
  it('a review answer records the shown variant in quizHistory', () => {
    const played = applyQuizResult(fresh(), ctx, 'c01-quiz-1', items(ids5, all)).save;
    const s = ensureDailyQuest(played, ctx);
    expect(s.review.quest!.templateIds).toContain('c01-q-t1');
    const r = applyReviewAnswer(s, later, item('c01-q-t1', 3), true);
    expect(r.save.progress.quizHistory.seen['c01-q-t1']).toEqual([0, 3]);
    expect(r.save.progress.quizHistory.last['c01-q-t1']).toBe(3);
    expect(r.save.review.quest!.answered).toEqual(['c01-q-t1']);
  });
  it('recordPracticeAnswer records the variant and mastery, not xp or review cards', () => {
    const played = applyQuizResult(fresh(), ctx, 'c01-quiz-1', items(ids5, all)).save;
    const r = recordPracticeAnswer(played, later, item('c01-q-t4', 2), false);
    expect(r.progress.quizHistory.seen['c01-q-t4']).toEqual([0, 2]);
    expect(r.progress.quizHistory.last['c01-q-t4']).toBe(2);
    expect(r.progress.mastery['c01.comment']!).toBeLessThan(played.progress.mastery['c01.comment']!);
    expect(r.progress.mastery['c01.printf']).toBe(played.progress.mastery['c01.printf']);
    expect(r.review).toEqual(played.review);
    expect(r.player).toEqual(played.player);
    expect(r.updatedAt).toBe(later.now.toISOString());
    const right = recordPracticeAnswer(fresh(), ctx, item('c01-q-t4'), true);
    expect(right.progress.mastery['c01.comment']).toBe(25);
    expect(right.player.totalXp).toBe(0);
    expect(right.review.cards).toEqual({});
  });
  it('recordPracticeAnswer ignores unknown templates', () => {
    const s = fresh();
    expect(recordPracticeAnswer(s, ctx, item('c01-q-zzz'), true)).toBe(s);
  });
});

describe('hints are recorded by step', () => {
  it('showing step 1 seven times still counts as one hint', () => {
    let s = fresh();
    for (let i = 0; i < 7; i++) s = recordHintShown(s, ctx, 'c01-m-hello', 1);
    expect(s.progress.missionHints['c01-m-hello']).toBe(1);
    expect(applyMissionResult(s, ctx, 'c01-mission-1', { passed: true, clean: true }).reward.xp).toBe(29);
  });
  it('the step is capped at the mission hint count', () => {
    const s = recordHintShown(fresh(), ctx, 'c01-m-hello', 5);
    expect(s.progress.missionHints['c01-m-hello']).toBe(2);
    expect(applyMissionResult(s, ctx, 'c01-mission-1', { passed: true, clean: true }).reward.xp).toBe(23);
  });
  it('unknown missions, invalid steps and non-increases return the same save', () => {
    const s = fresh();
    expect(recordHintShown(s, ctx, 'c01-m-ghost', 1)).toBe(s);
    expect(recordHintShown(s, ctx, 'c01-m-hello', 0)).toBe(s);
    expect(recordHintShown(s, ctx, 'c01-m-hello', -1)).toBe(s);
    expect(recordHintShown(s, ctx, 'c01-m-hello', 1.5)).toBe(s);
    expect(recordHintShown(s, ctx, 'c01-m-hello', Number.NaN)).toBe(s);
    const two = recordHintShown(s, later, 'c01-m-hello', 2);
    expect(two.progress.missionHints['c01-m-hello']).toBe(2);
    expect(two.updatedAt).toBe(later.now.toISOString());
    expect(recordHintShown(two, ctx, 'c01-m-hello', 1)).toBe(two);
    expect(recordHintShown(two, ctx, 'c01-m-hello', 2)).toBe(two);
    expect(recordHintShown(two, ctx, 'c01-m-hello', 3)).toBe(two);
  });
});

describe('daily quest and content changes', () => {
  it('completes when a quest template was removed from the content the same day', () => {
    const s0 = fresh();
    const s = {
      ...s0,
      review: { ...s0.review, quest: { date: '2026-12-06', templateIds: ['c01-q-t1', 'c01-q-gone'], answered: [] } },
    };
    const r = applyReviewAnswer(s, ctx, item('c01-q-t1'), true);
    expect(r.questDone).toBe(true);
    expect(r.save.review.streak.count).toBe(s.review.streak.count + 1);
    expect(applyReviewAnswer(s, ctx, item('c01-q-gone'), true).save).toBe(s);
  });
});

describe('creditStudyDay', () => {
  const withQuest = (date: string, templateIds: string[], answered: string[] = []) => {
    const s = fresh();
    return { ...s, review: { ...s.review, quest: { date, templateIds, answered } } };
  };

  it('starts the streak with a lesson on a day with nothing to review', () => {
    const r = completeLesson(withQuest('2026-12-06', []), ctx, 'c01-lesson-1');
    expect(r.save.review.streak.count).toBe(1);
    expect(r.save.review.streak.lastCompleted).toBe('2026-12-06');
  });
  it("keeps the streak while today's review is unfinished", () => {
    const r = completeLesson(withQuest('2026-12-06', ['c01-q-t1']), ctx, 'c01-lesson-1');
    expect(r.save.review.streak.count).toBe(0);
  });
  it('ignores a quest built on another day', () => {
    const r = completeLesson(withQuest('2026-12-05', []), ctx, 'c01-lesson-1');
    expect(r.save.review.streak.count).toBe(0);
  });
  it('counts a day once', () => {
    const a = completeLesson(withQuest('2026-12-06', []), ctx, 'c01-lesson-1').save;
    const b = applyQuizResult(a, ctx, 'c01-quiz-1', items(ids5, all)).save;
    expect(b.review.streak.count).toBe(1);
  });
  it('counts the day through a quiz result', () => {
    const r = applyQuizResult(withQuest('2026-12-06', []), ctx, 'c01-quiz-1', items(ids5, all));
    expect(r.save.review.streak.count).toBe(1);
  });
  it('counts the day through a first mission pass', () => {
    const r = applyMissionResult(withQuest('2026-12-06', []), ctx, 'c01-mission-1', { passed: true, clean: false });
    expect(r.save.review.streak.count).toBe(1);
  });
  it('counts the day through a seal on an already completed mission', () => {
    const base = withQuest('2026-12-06', []);
    const done = { ...base, progress: { ...base.progress, completedNodes: ['c01-mission-1'] } };
    const r = applyMissionResult(done, ctx, 'c01-mission-1', { passed: true, clean: true });
    expect(r.reward.xp).toBe(5);
    expect(r.save.review.streak.count).toBe(1);
  });
  it('counts the day through a boss victory', () => {
    const r = applyBossVictory(withQuest('2026-12-06', []), ctx, 'c01-boss-node');
    expect(r.save.review.streak.count).toBe(1);
  });
  it('does not count the day when the action changes nothing', () => {
    const s = withQuest('2026-12-06', []);
    const failed = applyMissionResult(s, ctx, 'c01-mission-1', { passed: false, clean: false });
    expect(failed.save).toBe(s);
    expect(failed.save.review.streak.count).toBe(0);
    const base = { ...s, progress: { ...s.progress, completedNodes: ['c01-mission-1'], cleanMissions: ['c01-m-hello'] } };
    const repeat = applyMissionResult(base, ctx, 'c01-mission-1', { passed: true, clean: true });
    expect(repeat.save.review.streak.count).toBe(0);
  });
  it('counts a finished quest and a missing template as done', () => {
    const done = creditStudyDay(withQuest('2026-12-06', ['c01-q-t1', 'c01-q-gone'], ['c01-q-t1']), ctx);
    expect(done.review.streak.count).toBe(1);
  });
});
