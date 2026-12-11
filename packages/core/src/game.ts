import type { ContentBundle, MapNode } from './schema/content.ts';
import type { ConceptId, MissionId, NodeId, TemplateId } from './schema/ids.ts';
import type { SaveData } from './save/schema.ts';
import { XP, levelInfo, missionXp, updateMastery } from './progression.ts';
import { scheduleAnswer } from './review/leitner.ts';
import { buildDailyQuest } from './review/daily.ts';
import { completeDay } from './review/streak.ts';
import { toLocalDate } from './review/dates.ts';
import { recordSeen, scoreQuiz, type QuizItem } from './quiz.ts';
import { allNodes } from './unlock.ts';

export interface GameContext {
  bundle: ContentBundle;
  now: Date;
}

export interface Reward {
  xp: number;
  /** Levels newly reached by this action. */
  levelsGained: number[];
  /** Nodes newly completed by this action. */
  completed: NodeId[];
  titles: string[];
  cosmetics: string[];
}

export interface ActionResult {
  save: SaveData;
  reward: Reward;
}

const emptyReward = (): Reward => ({ xp: 0, levelsGained: [], completed: [], titles: [], cosmetics: [] });
const unchanged = (save: SaveData): ActionResult => ({ save, reward: emptyReward() });

function findNode(bundle: ContentBundle, id: NodeId): MapNode | undefined {
  return allNodes(bundle).find((n) => n.id === id);
}

function hasTemplate(bundle: ContentBundle, id: TemplateId): boolean {
  return Object.hasOwn(bundle.templates, id);
}

type Quest = NonNullable<SaveData['review']['quest']>;

/** A quest is finished when every template is answered; templates removed from the content are skipped. */
function questFinished(quest: Quest, bundle: ContentBundle): boolean {
  return quest.templateIds.every((t) => !hasTemplate(bundle, t) || quest.answered.includes(t));
}

/**
 * Counts today toward the streak when a learning action happens on a day whose review quest is empty
 * or finished. Returns the same object when nothing changes.
 */
export function creditStudyDay(save: SaveData, ctx: GameContext): SaveData {
  const today = toLocalDate(ctx.now);
  const quest = save.review.quest;
  if (!quest || quest.date !== today || !questFinished(quest, ctx.bundle)) return save;
  const streak = completeDay(save.review.streak, today);
  if (streak === save.review.streak) return save;
  return { ...save, review: { ...save.review, streak } };
}

function levelsBetween(oldXp: number, newXp: number): number[] {
  const from = levelInfo(oldXp).level;
  const to = levelInfo(newXp).level;
  const levels: number[] = [];
  for (let l = from + 1; l <= to; l++) levels.push(l);
  return levels;
}

function masteryAfter(
  mastery: Readonly<Record<ConceptId, number>>,
  concepts: readonly ConceptId[],
  correct: boolean,
): Record<ConceptId, number> {
  const next = { ...mastery };
  for (const c of concepts) next[c] = updateMastery(next[c] ?? 0, correct);
  return next;
}

function withXp(save: SaveData, xp: number): { player: SaveData['player']; levelsGained: number[] } {
  const totalXp = save.player.totalXp + xp;
  return { player: { ...save.player, totalXp }, levelsGained: levelsBetween(save.player.totalXp, totalXp) };
}

export function completeLesson(save: SaveData, ctx: GameContext, nodeId: NodeId): ActionResult {
  const node = findNode(ctx.bundle, nodeId);
  if (!node || node.kind !== 'lesson' || save.progress.completedNodes.includes(nodeId)) {
    return unchanged(save);
  }
  return {
    save: creditStudyDay(
      {
        ...save,
        progress: { ...save.progress, completedNodes: [...save.progress.completedNodes, nodeId] },
        updatedAt: ctx.now.toISOString(),
      },
      ctx,
    ),
    reward: { ...emptyReward(), completed: [nodeId] },
  };
}

/**
 * Grades a finished quiz set for a quiz node.
 *
 * Only the first answer per template counts, and only for templates that are both in the node and
 * in the bundle. A set shorter than `min(setSize, usable templates)` is still recorded (history,
 * mastery, review cards) but cannot pass.
 */
export function applyQuizResult(
  save: SaveData,
  ctx: GameContext,
  nodeId: NodeId,
  answers: readonly { item: QuizItem; correct: boolean }[],
): ActionResult & { passed: boolean } {
  const node = findNode(ctx.bundle, nodeId);
  if (!node || node.kind !== 'quiz') return { ...unchanged(save), passed: false };

  const usable = new Set(node.templateIds.filter((id) => hasTemplate(ctx.bundle, id)));
  const keptIds = new Set<TemplateId>();
  const valid = answers.filter(({ item }) => {
    if (!usable.has(item.templateId) || keptIds.has(item.templateId)) return false;
    keptIds.add(item.templateId);
    return true;
  });
  if (valid.length === 0) return { ...unchanged(save), passed: false };

  const today = toLocalDate(ctx.now);
  const required = Math.min(node.setSize, usable.size);
  const score = scoreQuiz(valid.map((a) => a.correct));
  const passed = valid.length >= required && score.passed;

  let mastery: Record<ConceptId, number> = { ...save.progress.mastery };
  const cards = { ...save.review.cards };
  for (const a of valid) {
    const id = a.item.templateId;
    mastery = masteryAfter(mastery, ctx.bundle.templates[id]?.concepts ?? [], a.correct);
    cards[id] = scheduleAnswer(cards[id], id, a.correct, today);
  }

  const first = passed && !save.progress.completedNodes.includes(nodeId);
  const xp = first ? XP.quizCorrect * score.correct : 0;
  const { player, levelsGained } = withXp(save, xp);
  const completedNodes = first ? [...save.progress.completedNodes, nodeId] : save.progress.completedNodes;

  return {
    save: creditStudyDay(
      {
        ...save,
        player,
        progress: {
          ...save.progress,
          completedNodes,
          mastery,
          quizHistory: recordSeen(save.progress.quizHistory, valid.map((a) => a.item)),
        },
        review: { ...save.review, cards },
        updatedAt: ctx.now.toISOString(),
      },
      ctx,
    ),
    reward: { ...emptyReward(), xp, levelsGained, completed: first ? [nodeId] : [] },
    passed,
  };
}

/**
 * Records that a mission's hints are revealed up to `step` (1-based: how many hints are now shown).
 * Showing an already-revealed hint again never counts twice; the step is capped at the hint count.
 */
export function recordHintShown(save: SaveData, ctx: GameContext, missionId: MissionId, step: number): SaveData {
  const mission = Object.hasOwn(ctx.bundle.missions, missionId) ? ctx.bundle.missions[missionId] : undefined;
  if (!mission || !Number.isInteger(step) || step < 1) return save;
  const shown = Math.min(step, mission.hints.length);
  if (shown <= (save.progress.missionHints[missionId] ?? 0)) return save;
  return {
    ...save,
    progress: { ...save.progress, missionHints: { ...save.progress.missionHints, [missionId]: shown } },
    updatedAt: ctx.now.toISOString(),
  };
}

export function applyMissionResult(
  save: SaveData,
  ctx: GameContext,
  nodeId: NodeId,
  result: { passed: boolean; clean: boolean },
): ActionResult {
  const node = findNode(ctx.bundle, nodeId);
  if (!node || node.kind !== 'mission' || !result.passed) return unchanged(save);
  const mission = ctx.bundle.missions[node.missionId];
  if (!mission) return unchanged(save);

  const newlyClean = result.clean && !save.progress.cleanMissions.includes(node.missionId);
  const cleanMissions = newlyClean ? [...save.progress.cleanMissions, node.missionId] : save.progress.cleanMissions;

  // A repeat pass can only earn the clean mark and its bonus xp: no mastery change.
  if (save.progress.completedNodes.includes(nodeId)) {
    if (!newlyClean) return unchanged(save);
    const { player, levelsGained } = withXp(save, XP.cleanCode);
    return {
      save: creditStudyDay(
        { ...save, player, progress: { ...save.progress, cleanMissions }, updatedAt: ctx.now.toISOString() },
        ctx,
      ),
      reward: { ...emptyReward(), xp: XP.cleanCode, levelsGained },
    };
  }

  const xp = missionXp(save.progress.missionHints[node.missionId] ?? 0, result.clean);
  const { player, levelsGained } = withXp(save, xp);

  return {
    save: creditStudyDay(
      {
        ...save,
        player,
        progress: {
          ...save.progress,
          completedNodes: [...save.progress.completedNodes, nodeId],
          mastery: masteryAfter(save.progress.mastery, mission.concepts, true),
          cleanMissions,
        },
        updatedAt: ctx.now.toISOString(),
      },
      ctx,
    ),
    reward: { ...emptyReward(), xp, levelsGained, completed: [nodeId] },
  };
}

export function applyBossVictory(save: SaveData, ctx: GameContext, nodeId: NodeId): ActionResult {
  const node = findNode(ctx.bundle, nodeId);
  if (!node || node.kind !== 'boss' || save.progress.completedNodes.includes(nodeId)) return unchanged(save);
  const boss = ctx.bundle.bosses[node.bossId];
  if (!boss) return unchanged(save);

  const titles =
    boss.reward.title !== null && !save.player.titles.includes(boss.reward.title) ? [boss.reward.title] : [];
  const cosmetics =
    boss.reward.cosmetic !== null && !save.player.cosmetics.includes(boss.reward.cosmetic)
      ? [boss.reward.cosmetic]
      : [];
  const { player, levelsGained } = withXp(save, XP.boss);
  // The first title a player ever wins is worn at once; later titles wait in the list.
  const equippedTitle =
    save.player.titles.length === 0 && titles.length > 0 ? titles[0]! : player.equippedTitle;

  return {
    save: creditStudyDay(
      {
        ...save,
        player: {
          ...player,
          equippedTitle,
          titles: [...player.titles, ...titles],
          cosmetics: [...player.cosmetics, ...cosmetics],
        },
        progress: { ...save.progress, completedNodes: [...save.progress.completedNodes, nodeId] },
        updatedAt: ctx.now.toISOString(),
      },
      ctx,
    ),
    reward: { xp: XP.boss, levelsGained, completed: [nodeId], titles, cosmetics },
  };
}

export function reviewEligible(
  bundle: ContentBundle,
  completed: ReadonlySet<NodeId>,
): { templateId: TemplateId; concepts: ConceptId[] }[] {
  const seen = new Set<TemplateId>();
  const out: { templateId: TemplateId; concepts: ConceptId[] }[] = [];
  for (const node of allNodes(bundle)) {
    if (node.kind !== 'quiz' || !completed.has(node.id)) continue;
    for (const templateId of node.templateIds) {
      const template = bundle.templates[templateId];
      if (!template || seen.has(templateId)) continue;
      seen.add(templateId);
      out.push({ templateId, concepts: [...template.concepts] });
    }
  }
  return out;
}

export function ensureDailyQuest(save: SaveData, ctx: GameContext): SaveData {
  const today = toLocalDate(ctx.now);
  if (save.review.quest?.date === today) return save;
  const templateIds = buildDailyQuest({
    today,
    cards: Object.values(save.review.cards),
    eligible: reviewEligible(ctx.bundle, new Set(save.progress.completedNodes)),
    mastery: save.progress.mastery,
  });
  return {
    ...save,
    review: { ...save.review, quest: { date: today, templateIds, answered: [] } },
    updatedAt: ctx.now.toISOString(),
  };
}

/** Records a boss-battle question: variant history and mastery only (no xp, no review card change). */
export function recordPracticeAnswer(save: SaveData, ctx: GameContext, item: QuizItem, correct: boolean): SaveData {
  const template = hasTemplate(ctx.bundle, item.templateId) ? ctx.bundle.templates[item.templateId] : undefined;
  if (!template) return save;
  return {
    ...save,
    progress: {
      ...save.progress,
      mastery: masteryAfter(save.progress.mastery, template.concepts, correct),
      quizHistory: recordSeen(save.progress.quizHistory, [item]),
    },
    updatedAt: ctx.now.toISOString(),
  };
}

export function applyReviewAnswer(
  save: SaveData,
  ctx: GameContext,
  item: QuizItem,
  correct: boolean,
): ActionResult & { questDone: boolean } {
  const today = toLocalDate(ctx.now);
  const quest = save.review.quest;
  const { templateId } = item;
  const template = hasTemplate(ctx.bundle, templateId) ? ctx.bundle.templates[templateId] : undefined;
  if (
    !quest ||
    quest.date !== today ||
    !template ||
    !quest.templateIds.includes(templateId) ||
    quest.answered.includes(templateId)
  ) {
    return { ...unchanged(save), questDone: false };
  }

  const answered = [...quest.answered, templateId];
  // Templates removed from the content since the quest was built can never be answered; skip them.
  const nextQuest = { ...quest, answered };
  const questDone = questFinished(nextQuest, ctx.bundle);
  const xp = correct ? XP.review : 0;
  const { player, levelsGained } = withXp(save, xp);

  return {
    save: {
      ...save,
      player,
      progress: {
        ...save.progress,
        mastery: masteryAfter(save.progress.mastery, template.concepts, correct),
        quizHistory: recordSeen(save.progress.quizHistory, [item]),
      },
      review: {
        cards: {
          ...save.review.cards,
          [templateId]: scheduleAnswer(save.review.cards[templateId], templateId, correct, today),
        },
        streak: questDone ? completeDay(save.review.streak, today) : save.review.streak,
        quest: nextQuest,
      },
      updatedAt: ctx.now.toISOString(),
    },
    reward: { ...emptyReward(), xp, levelsGained },
    questDone,
  };
}
