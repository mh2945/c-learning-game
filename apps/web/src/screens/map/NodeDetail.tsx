import { XP, type ContentBundle, type MapNode, type SaveData } from '@clg/core';
import { useId } from 'react';
import { useGameStore } from '../../state/GameProvider.tsx';
import { KIND_NAMES, STATUS_NAMES, lockedReason, type NodeStatus } from '../../state/selectors.ts';

/** What finishing a node earns, in core's numbers; lessons earn no experience. */
function rewardText(kind: MapNode['kind']): string | null {
  switch (kind) {
    case 'lesson':
      return null;
    case 'quiz':
      return `정답 1개마다 경험치 ${XP.quizCorrect}`;
    case 'mission':
      return `경험치 ${XP.mission}, 경고 없이 통과하면 ${XP.cleanCode} 더`;
    case 'boss':
      return `경험치 ${XP.boss}과 보상`;
  }
}

/** The output a mission must print: its first public test's expected text. */
function missionPreview(bundle: ContentBundle, node: MapNode): string | null {
  if (node.kind !== 'mission' || !Object.hasOwn(bundle.missions, node.missionId)) return null;
  return bundle.missions[node.missionId]?.tests.find((test) => test.visible)?.expected ?? null;
}

export interface NodeDetailProps {
  /** The selected node, or null when the map shows none. */
  node: MapNode | null;
  status: NodeStatus;
  bundle: ContentBundle;
  save: SaveData;
}

/**
 * The page beside the graph: the selected node's kind, status, title and reward, a mission's expected
 * output on a small plate, and "시작하기". A locked node's button stays disabled with the nodes to
 * finish first next to it. One polite live region, kept mounted, so choosing a node is announced.
 */
export function NodeDetail({ node, status, bundle, save }: NodeDetailProps) {
  const store = useGameStore();
  const reasonId = useId();
  const reward = node === null ? null : rewardText(node.kind);
  const preview = node === null ? null : missionPreview(bundle, node);
  const reason = node === null ? null : lockedReason(node.id, bundle, save);

  return (
    <aside className="page map-detail" aria-label="노드 상세" aria-live="polite">
      {node !== null && (
        <>
          <p className="map-detail__tag" data-status={status}>
            {`${KIND_NAMES[node.kind]}, ${STATUS_NAMES[status]}`}
          </p>
          <h2 className="map-detail__title">{node.title}</h2>
          {reward !== null && (
            <dl className="map-detail__facts">
              <dt>보상</dt>
              <dd>{reward}</dd>
            </dl>
          )}
          {preview !== null && (
            <figure className="map-detail__preview">
              <figcaption>찍어 내야 할 결과</figcaption>
              <pre className="plate">{preview}</pre>
            </figure>
          )}
          <div className="map-detail__actions">
            <button
              type="button"
              className="btn btn--ink"
              disabled={status === 'locked'}
              aria-describedby={reason === null ? undefined : reasonId}
              onClick={() => store.openNode(node.id)}
            >
              시작하기
            </button>
            {reason !== null && (
              <p id={reasonId} className="map-detail__reason">
                {reason}
              </p>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
