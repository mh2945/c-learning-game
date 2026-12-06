import type { ContentBundle, Node } from './schema/content.ts';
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

function findNode(bundle: ContentBundle, id: NodeId): Node | undefined {
  return allNodes(bundle).find((n) => n.id === id);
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
    save: {
      ...save,
      progress: { ...save.progress, completedNodes: [...save.progress.completedNodes, nodeId] },
      updatedAt: ctx.now.toISOString(),
    },
    reward: { ...emptyReward(), completed: [nodeId] },
  };
}

export function applyQuizResult(
  save: SaveData,
  ctx: GameContext,
  nodeId: NodeId,
  answers: readonly { item: QuizItem; correct: boolean }[],
): ActionResult & { passed: boolean } {
  const node = findNode(ctx.bundle, nodeId);
  const valid = answers.filter((a) => ctx.bundle.templates[a.item.templateId] !== undefined);
  if (!node || node.kind !== 'quiz' || valid.length === 0) return { ...unchanged(save), passed: false };

  const today = toLocalDate(ctx.now);
  const { correct, passed } = scoreQuiz(valid.map((a) => a.correct));

  let mastery: Record<ConceptId, number> = { ...save.progress.mastery };
  const cards = { ...save.review.cards };
  for (const a of valid) {
    const id = a.item.templateId;
    mastery = masteryAfter(mastery, ctx.bundle.templates[id]?.concepts ?? [], a.correct);
    cards[id] = scheduleAnswer(cards[id], id, a.correct, today);
  }

  const first = passed && !save.progress.completedNodes.includes(nodeId);
  const xp = first ? XP.quizCorrect * correct : 0;
  const { player, levelsGained } = withXp(save, xp);
  const completedNodes = first ? [...save.progress.completedNodes, nodeId] : save.progress.completedNodes;

  return {
    save: {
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
    reward: { ...emptyReward(), xp, levelsGained, completed: first ? [nodeId] : [] },
    passed,
  };
}

export function recordHintUsed(save: SaveData, missionId: MissionId): SaveData {
  return {
    ...save,
    progress: {
      ...save.progress,
      missionHints: { ...save.progress.missionHints, [missionId]: (save.progress.missionHints[missionId] ?? 0) + 1 },
    },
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

  const first = !save.progress.completedNodes.includes(nodeId);
  const xp = first ? missionXp(save.progress.missionHints[node.missionId] ?? 0, result.clean) : 0;
  const { player, levelsGained } = withXp(save, xp);
  const cleanMissions =
    result.clean && !save.progress.cleanMissions.includes(node.missionId)
      ? [...save.progress.cleanMissions, node.missionId]
      : save.progress.cleanMissions;

  return {
    save: {
      ...save,
      player,
      progress: {
        ...save.progress,
        completedNodes: first ? [...save.progress.completedNodes, nodeId] : save.progress.completedNodes,
        mastery: masteryAfter(save.progress.mastery, mission.concepts, true),
        cleanMissions,
      },
      updatedAt: ctx.now.toISOString(),
    },
    reward: { ...emptyReward(), xp, levelsGained, completed: first ? [nodeId] : [] },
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

  return {
    save: {
      ...save,
      player: {
        ...player,
        titles: [...player.titles, ...titles],
        cosmetics: [...player.cosmetics, ...cosmetics],
      },
      progress: { ...save.progress, completedNodes: [...save.progress.completedNodes, nodeId] },
      updatedAt: ctx.now.toISOString(),
    },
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

export function applyReviewAnswer(
  save: SaveData,
  ctx: GameContext,
  templateId: TemplateId,
  correct: boolean,
): ActionResult & { questDone: boolean } {
  const today = toLocalDate(ctx.now);
  const quest = save.review.quest;
  const template = ctx.bundle.templates[templateId];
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
  const questDone = quest.templateIds.every((t) => answered.includes(t));
  const xp = correct ? XP.review : 0;
  const { player, levelsGained } = withXp(save, xp);

  return {
    save: {
      ...save,
      player,
      progress: { ...save.progress, mastery: masteryAfter(save.progress.mastery, template.concepts, correct) },
      review: {
        cards: {
          ...save.review.cards,
          [templateId]: scheduleAnswer(save.review.cards[templateId], templateId, correct, today),
        },
        streak: questDone ? completeDay(save.review.streak, today) : save.review.streak,
        quest: { ...quest, answered },
      },
      updatedAt: ctx.now.toISOString(),
    },
    reward: { ...emptyReward(), xp, levelsGained },
    questDone,
  };
}
