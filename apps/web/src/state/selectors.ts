import {
  allNodes,
  nodeStatus,
  type ContentBundle,
  type LocalDate,
  type MapNode,
  type NodeId,
  type SaveData,
  type TemplateId,
} from '@clg/core';

export type NodeStatus = ReturnType<typeof nodeStatus>;

/** What each node kind is called on screen. */
export const KIND_NAMES = {
  lesson: '레슨',
  quiz: '퀴즈',
  mission: '미션',
  boss: '보스',
} as const satisfies Record<MapNode['kind'], string>;

/** What each unlock status is called on screen. */
export const STATUS_NAMES = {
  locked: '잠김',
  open: '열림',
  done: '완료',
} as const satisfies Record<NodeStatus, string>;

/** A node's unlock status for this save. A node the bundle does not have is locked. */
export function statusOf(nodeId: NodeId, bundle: ContentBundle, save: SaveData): NodeStatus {
  return nodeStatus(nodeId, allNodes(bundle), new Set(save.progress.completedNodes));
}

/** The unlock status of every node in the bundle, in map order (the same answers as `statusOf`). */
export function statusesOf(bundle: ContentBundle, save: SaveData): ReadonlyMap<NodeId, NodeStatus> {
  const nodes = allNodes(bundle);
  const completed = new Set(save.progress.completedNodes);
  return new Map(nodes.map((node) => [node.id, nodeStatus(node.id, nodes, completed)]));
}

/**
 * Why a node cannot be started yet: `먼저 끝낼 노드: ` and the titles of its unfinished requirements,
 * in the order the node lists them. Null when the node is open or done (or has nothing left to name).
 */
export function lockedReason(nodeId: NodeId, bundle: ContentBundle, save: SaveData): string | null {
  const nodes = allNodes(bundle);
  const node = nodes.find((n) => n.id === nodeId);
  if (node === undefined || statusOf(nodeId, bundle, save) !== 'locked') return null;
  const completed = new Set(save.progress.completedNodes);
  const titles = [...new Set(node.requires)]
    .filter((id) => !completed.has(id))
    .map((id) => nodes.find((n) => n.id === id)?.title ?? id);
  return titles.length === 0 ? null : `먼저 끝낼 노드: ${titles.join(', ')}`;
}

/**
 * A quest's questions still to answer, in quest order: not answered yet, and still in the content (a
 * template the content no longer has can never be answered). The one filter behind both the map's
 * `reviewLeft` and the review screen, so the two never disagree.
 */
export function unansweredTemplates(
  quest: NonNullable<SaveData['review']['quest']>,
  bundle: ContentBundle,
): TemplateId[] {
  return quest.templateIds.filter((id) => Object.hasOwn(bundle.templates, id) && !quest.answered.includes(id));
}

/** How many of today's review questions are still unanswered (`unansweredTemplates`); another day's quest: none. */
export function reviewLeft(save: SaveData, bundle: ContentBundle, today: LocalDate): number {
  const quest = save.review.quest;
  return quest === null || quest.date !== today ? 0 : unansweredTemplates(quest, bundle).length;
}

/** The display name of a concept, or its id when no chapter names it. */
export function conceptName(bundle: ContentBundle, conceptId: string): string {
  for (const chapter of bundle.chapters) {
    const concept = chapter.concepts.find((c) => c.id === conceptId);
    if (concept !== undefined) return concept.name;
  }
  return conceptId;
}
