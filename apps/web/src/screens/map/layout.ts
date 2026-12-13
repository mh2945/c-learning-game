import { chaptersOf, nodeStatus, type BookId, type ContentBundle, type MapNode, type NodeId } from '@clg/core';

/** Where a node sits in its chapter's grid, both counted from 0. */
export interface NodeCell {
  id: NodeId;
  col: number;
  row: number;
}

export type ArrowKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';

/**
 * Lays out one chapter's nodes. A node's column is the length of the longest chain of requirements
 * that leads to it inside the chapter (a requirement from another chapter counts as column 0). Nodes in
 * the same column take rows by the longest chain that goes on from them, so the way through the chapter
 * stays in the top row and a side mission hangs below it; equals keep the order the chapter declares. A
 * cycle (which content verification rejects) is cut where it closes, so this always ends.
 */
export function layoutChapter(nodes: readonly MapNode[]): NodeCell[] {
  const byId = new Map<NodeId, MapNode>();
  for (const node of nodes) if (!byId.has(node.id)) byId.set(node.id, node);

  const cols = new Map<NodeId, number>();
  const visiting = new Set<NodeId>();
  const colOf = (id: NodeId): number => {
    const known = cols.get(id);
    if (known !== undefined) return known;
    const node = byId.get(id);
    if (node === undefined || visiting.has(id)) return -1;
    visiting.add(id);
    let col = 0;
    for (const required of node.requires) col = Math.max(col, colOf(required) + 1);
    visiting.delete(id);
    cols.set(id, col);
    return col;
  };

  const ahead = new Map<NodeId, number>();
  const aheadOf = (id: NodeId): number => {
    const known = ahead.get(id);
    if (known !== undefined) return known;
    ahead.set(id, 0);
    let steps = 0;
    for (const node of byId.values()) if (node.requires.includes(id)) steps = Math.max(steps, aheadOf(node.id) + 1);
    ahead.set(id, steps);
    return steps;
  };

  const ids = [...byId.keys()];
  const rows = new Map<NodeId, number>();
  const rowsUsed = new Map<number, number>();
  for (const id of ids.toSorted((a, b) => aheadOf(b) - aheadOf(a))) {
    const col = colOf(id);
    const row = rowsUsed.get(col) ?? 0;
    rowsUsed.set(col, row + 1);
    rows.set(id, row);
  }
  return ids.map((id) => ({ id, col: colOf(id), row: rows.get(id) ?? 0 }));
}

/**
 * The node an arrow key moves to from `from`, or null when there is none. Right goes to the follower
 * (a node that requires `from`) in the top-most row, left to the first of `from`'s requirements that
 * is in this chapter, up and down to the next row of the same column.
 */
export function neighbor(
  cells: readonly NodeCell[],
  nodes: readonly MapNode[],
  from: NodeId,
  key: ArrowKey,
): NodeId | null {
  const here = cells.find((c) => c.id === from);
  if (here === undefined) return null;
  const cellOf = (id: NodeId): NodeCell | undefined => cells.find((c) => c.id === id);

  switch (key) {
    case 'ArrowRight': {
      let best: NodeCell | null = null;
      for (const node of nodes) {
        const cell = cellOf(node.id);
        if (cell === undefined || !node.requires.includes(from)) continue;
        if (best === null || cell.row < best.row || (cell.row === best.row && cell.col < best.col)) best = cell;
      }
      return best?.id ?? null;
    }
    case 'ArrowLeft': {
      const node = nodes.find((n) => n.id === from);
      return node?.requires.find((id) => cellOf(id) !== undefined) ?? null;
    }
    case 'ArrowUp':
    case 'ArrowDown': {
      const row = here.row + (key === 'ArrowUp' ? -1 : 1);
      return cells.find((c) => c.col === here.col && c.row === row)?.id ?? null;
    }
  }
}

/** The node to do next in a book: the first open one in map order, or null when nothing is open. */
export function nextNodeId(bundle: ContentBundle, completed: ReadonlySet<NodeId>, bookId: BookId): NodeId | null {
  const nodes = chaptersOf(bundle, bookId).flatMap((chapter) => chapter.nodes);
  return nodes.find((node) => nodeStatus(node.id, nodes, completed) === 'open')?.id ?? null;
}
