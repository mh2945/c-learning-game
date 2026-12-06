import { allNodes, type MapNode, type NodeId } from '@clg/core';
import { useGame, useGameStore } from '../state/GameProvider.tsx';
import { statusOf } from '../state/selectors.ts';

/**
 * The node a node screen shows, or null when it must not be shown: no save, no such node, another
 * kind, or still locked (core actions do not check unlocks, so screens offer open and done nodes only).
 */
export function useOpenNode<K extends MapNode['kind']>(nodeId: NodeId, kind: K): Extract<MapNode, { kind: K }> | null {
  const { bundle } = useGameStore().context();
  const save = useGame((s) => s.save);
  if (save === null) return null;
  const node = allNodes(bundle).find((n) => n.id === nodeId);
  if (node === undefined || node.kind !== kind || statusOf(nodeId, bundle, save) === 'locked') return null;
  return node as Extract<MapNode, { kind: K }>;
}
