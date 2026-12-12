import type { MapNode, NodeId } from '@clg/core';
import { useEffect, useEffectEvent, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useReducedMotion } from '../../app/useReducedMotion.ts';
import { KIND_NAMES, STATUS_NAMES, type NodeStatus } from '../../state/selectors.ts';
import { layoutChapter, neighbor, type ArrowKey } from './layout.ts';

/** Room for the columns on the open page in a 1280px window. */
const GRID_W = 848;
/** The lines join sort centres, which sit this far below a cell's top. */
const SORT_Y = 64;

/**
 * One grid cell for a chapter of `cols` columns, in CSS pixels: narrower the more columns there are, so up to
 * eight fit `GRID_W`. Names wrap into more lines in a narrow cell, hence its extra height.
 */
function cellSize(cols: number): { w: number; h: number } {
  const w = Math.max(106, Math.min(160, Math.floor(GRID_W / cols)));
  return { w, h: w === 160 ? 160 : 180 };
}

/** Pixel drawings, one string per row; any character but '.' is a filled pixel. */
const DRAWINGS = {
  lesson: ['.kkkk.kkkk.', 'k....k....k', 'k.kk.k.kk.k', 'k....k....k', 'k.kk.k.kk.k', 'k....k....k', 'k.kk.k.kk.k', '.kkkk.kkkk.', '.....k.....'],
  quiz: ['.kkkkkkk.', 'k.......k', 'k..kkk..k', 'k.k...k.k', 'k.....k.k', 'k....k..k', 'k...k...k', 'k.......k', 'k...k...k', 'k.......k', '.kkkkkkk.'],
  mission: ['kkkkkkkkkkk', 'k.........k', 'k..k...k..k', 'k.k.....k.k', 'k.k.....k.k', 'kk.......kk', 'k.k.....k.k', 'k.k.....k.k', 'k..k...k..k', 'k.........k', 'kkkkkkkkkkk'],
  boss: ['.k.......k.', '..k.....k..', '...kkkkk...', '.kkk.k.kkk.', 'k.kkkkkkk.k', '..kkkkkkk..', 'k.kkkkkkk.k', '..kkkkkkk..', '.k.kkkkk.k.', '....k.k....'],
  lock: ['.kkk.', 'k...k', 'k...k', 'kkkkk', 'kk.kk', 'kk.kk', 'kkkkk'],
} as const;

type Drawing = keyof typeof DRAWINGS;

const SPRITES = Object.fromEntries(
  Object.entries(DRAWINGS).map(([name, rows]) => {
    let d = '';
    rows.forEach((row, y) => {
      [...row].forEach((pixel, x) => {
        if (pixel !== '.') d += `M${x} ${y}h1v1h-1z`;
      });
    });
    return [name, { width: Math.max(...rows.map((row) => row.length)), height: rows.length, d }];
  }),
) as Record<Drawing, { width: number; height: number; d: string }>;

/** A drawing at a whole-number scale, in the current text colour. Decorative: the words carry the meaning. */
function PixelIcon({ drawing, scale, className }: { drawing: Drawing; scale: number; className?: string }) {
  const { width, height, d } = SPRITES[drawing];
  return (
    <svg
      className={className}
      width={width * scale}
      height={height * scale}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} fill="currentColor" />
    </svg>
  );
}

/** The padlock drawn on locked nodes and locked chapters. */
export function LockIcon({ className }: { className?: string }) {
  return <PixelIcon drawing="lock" scale={3} className={className} />;
}

const ARROW_KEYS: ReadonlySet<string> = new Set<ArrowKey>(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
const isArrowKey = (key: string): key is ArrowKey => ARROW_KEYS.has(key);

export interface NodeGraphProps {
  /** The chapter's nodes, in the order it declares them. */
  nodes: readonly MapNode[];
  statuses: ReadonlyMap<NodeId, NodeStatus>;
  /** The node marked "다음", if it is in this chapter. */
  nextId: NodeId | null;
  /** The node the detail shows; one of `nodes`. */
  selectedId: NodeId;
  onSelect: (nodeId: NodeId) => void;
  /** The chapter heading that names the graph. */
  labelledBy: string;
}

/**
 * One chapter's nodes as type sorts on a grid, joined by lines from each requirement: seal-red dashes
 * into finished nodes, solid ink into open ones, grey dashes into locked ones. The graph is one tab
 * stop (roving tabindex): the arrow keys follow the lines (see `neighbor`), Enter or a click selects.
 */
export function NodeGraph({ nodes, statuses, nextId, selectedId, onSelect, labelledBy }: NodeGraphProps) {
  const cells = useMemo(() => layoutChapter(nodes), [nodes]);
  const [activeId, setActiveId] = useState<NodeId | null>(null);
  const buttons = useRef(new Map<NodeId, HTMLButtonElement>());
  const hintId = useId();
  const nextMarkId = useId();
  const reducedMotion = useReducedMotion();

  // Keep the chosen node in view as the selection changes (the first choice included); a change of the
  // motion setting alone does not scroll. jsdom has no scrollIntoView.
  const scrollToChosen = useEffectEvent((nodeId: NodeId) => {
    const button = buttons.current.get(nodeId);
    if (typeof button?.scrollIntoView !== 'function') return;
    button.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
  });
  useEffect(() => {
    scrollToChosen(selectedId);
  }, [selectedId]);

  const cols = Math.max(0, ...cells.map((c) => c.col)) + 1;
  const rows = Math.max(0, ...cells.map((c) => c.row)) + 1;
  const cell = cellSize(cols);
  const centre = (col: number, row: number) => ({ x: col * cell.w + cell.w / 2, y: row * cell.h + SORT_Y });
  const cellOf = new Map(cells.map((c) => [c.id, c]));
  const tabStop = activeId !== null && cellOf.has(activeId) ? activeId : selectedId;

  const lines = nodes.flatMap((node) => {
    const to = cellOf.get(node.id);
    if (to === undefined) return [];
    return [...new Set(node.requires)].flatMap((required) => {
      const from = cellOf.get(required);
      if (from === undefined) return [];
      const a = centre(from.col, from.row);
      const b = centre(to.col, to.row);
      const status = statuses.get(node.id) ?? 'locked';
      return [{ key: `${required}>${node.id}`, status, a, b }];
    });
  });

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, from: NodeId): void => {
    if (!isArrowKey(event.key)) return;
    // The arrows move between nodes here, not the page.
    event.preventDefault();
    const target = neighbor(cells, nodes, from, event.key);
    if (target !== null) buttons.current.get(target)?.focus();
  };

  // map.css places each sort so its centre is --sort-y below the top of its cell, where the lines end.
  const gridStyle = {
    gridTemplateColumns: `repeat(${cols}, ${cell.w}px)`,
    gridTemplateRows: `repeat(${rows}, ${cell.h}px)`,
    '--sort-y': `${SORT_Y}px`,
  } as CSSProperties;

  return (
    <div className="map-graph">
      <div className="map-graph__scroll">
        <div
          role="group"
          aria-labelledby={labelledBy}
          aria-describedby={hintId}
          className="map-graph__grid"
          style={gridStyle}
        >
          <svg
            className="map-graph__lines"
            width={cols * cell.w}
            height={rows * cell.h}
            viewBox={`0 0 ${cols * cell.w} ${rows * cell.h}`}
            shapeRendering="crispEdges"
            aria-hidden="true"
            focusable="false"
          >
            {lines.map(({ key, status, a, b }) => (
              <line key={key} className={`map-line map-line--${status}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
            ))}
          </svg>
          {nodes.map((node) => {
            const place = cellOf.get(node.id);
            if (place === undefined) return null;
            const status = statuses.get(node.id) ?? 'locked';
            const isNext = node.id === nextId;
            return (
              <button
                key={node.id}
                ref={(element) => {
                  if (element !== null) buttons.current.set(node.id, element);
                  return () => {
                    buttons.current.delete(node.id);
                  };
                }}
                type="button"
                className="map-node"
                data-kind={node.kind}
                data-status={status}
                style={{ gridColumn: place.col + 1, gridRow: place.row + 1 }}
                tabIndex={node.id === tabStop ? 0 : -1}
                aria-label={`${node.title}, ${KIND_NAMES[node.kind]}, ${STATUS_NAMES[status]}`}
                aria-describedby={isNext ? nextMarkId : undefined}
                aria-current={node.id === selectedId ? 'true' : undefined}
                onClick={() => onSelect(node.id)}
                onFocus={() => setActiveId(node.id)}
                onKeyDown={(event) => onKeyDown(event, node.id)}
              >
                {isNext && (
                  <span id={nextMarkId} className="map-node__next">
                    다음
                  </span>
                )}
                <span className="map-node__sort">
                  <PixelIcon drawing={node.kind} scale={node.kind === 'boss' ? 4 : 3} />
                  {status === 'locked' && <LockIcon className="map-node__lock" />}
                </span>
                <span className="map-node__name">{node.title}</span>
                <span className="map-node__state">{`${KIND_NAMES[node.kind]}, ${STATUS_NAMES[status]}`}</span>
              </button>
            );
          })}
        </div>
      </div>
      <p id={hintId} className="map-graph__hint">
        화살표 키로 연결선을 따라 옮기고 Enter로 고릅니다.
      </p>
    </div>
  );
}
