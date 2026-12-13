import { chaptersInOrder } from './books.ts';
import type { ContentBundle, MapNode } from './schema/content.ts';
import type { NodeId } from './schema/ids.ts';

export type GraphNode = { id: NodeId; requires: readonly NodeId[] };

export function allNodes(bundle: ContentBundle): MapNode[] {
  return chaptersInOrder(bundle).flatMap((chapter) => chapter.nodes);
}

export function validateGraph(nodes: readonly GraphNode[]): {
  duplicates: NodeId[];
  missing: { node: NodeId; ref: NodeId }[];
  cycles: NodeId[][];
} {
  const seen = new Set<NodeId>();
  const duplicates: NodeId[] = [];
  const edges = new Map<NodeId, NodeId[]>();
  for (const n of nodes) {
    if (seen.has(n.id)) {
      if (!duplicates.includes(n.id)) duplicates.push(n.id);
    } else {
      seen.add(n.id);
    }
    // Duplicated ids contribute the union of their requires.
    const list = edges.get(n.id) ?? [];
    for (const r of n.requires) if (!list.includes(r)) list.push(r);
    edges.set(n.id, list);
  }

  const missing: { node: NodeId; ref: NodeId }[] = [];
  for (const n of nodes) {
    for (const ref of n.requires) {
      if (!seen.has(ref)) missing.push({ node: n.id, ref });
    }
  }

  // DFS with three colors: absent = white, 1 = gray (on stack), 2 = black.
  const color = new Map<NodeId, 1 | 2>();
  const stack: NodeId[] = [];
  const cycles: NodeId[][] = [];
  const cycleKeys = new Set<string>();
  const visit = (id: NodeId): void => {
    color.set(id, 1);
    stack.push(id);
    for (const next of edges.get(id) ?? []) {
      if (!seen.has(next)) continue;
      const c = color.get(next);
      if (c === undefined) {
        visit(next);
      } else if (c === 1) {
        const cycle = stack.slice(stack.indexOf(next));
        const key = [...cycle].sort().join('\u0000');
        if (!cycleKeys.has(key)) {
          cycleKeys.add(key);
          cycles.push(cycle);
        }
      }
    }
    stack.pop();
    color.set(id, 2);
  };
  for (const id of seen) if (!color.has(id)) visit(id);

  return { duplicates, missing, cycles };
}

export function nodeStatus(
  id: NodeId,
  nodes: readonly GraphNode[],
  completed: ReadonlySet<NodeId>,
): 'locked' | 'open' | 'done' {
  const matches = nodes.filter((n) => n.id === id);
  if (matches.length === 0) return 'locked';
  if (completed.has(id)) return 'done';
  return matches.every((n) => n.requires.every((r) => completed.has(r))) ? 'open' : 'locked';
}

export function openNodes(nodes: readonly GraphNode[], completed: ReadonlySet<NodeId>): NodeId[] {
  return nodes
    .filter((n) => nodeStatus(n.id, nodes, completed) === 'open')
    .map((n) => n.id);
}
