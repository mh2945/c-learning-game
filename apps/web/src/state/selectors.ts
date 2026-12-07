import { allNodes, nodeStatus, type ContentBundle, type NodeId, type SaveData } from '@clg/core';

export type NodeStatus = ReturnType<typeof nodeStatus>;

/** A node's unlock status for this save. A node the bundle does not have is locked. */
export function statusOf(nodeId: NodeId, bundle: ContentBundle, save: SaveData): NodeStatus {
  return nodeStatus(nodeId, allNodes(bundle), new Set(save.progress.completedNodes));
}

/** The display name of a concept, or its id when no chapter names it. */
export function conceptName(bundle: ContentBundle, conceptId: string): string {
  for (const chapter of bundle.chapters) {
    const concept = chapter.concepts.find((c) => c.id === conceptId);
    if (concept !== undefined) return concept.name;
  }
  return conceptId;
}
