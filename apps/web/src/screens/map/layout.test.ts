import type { MapNode } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { makeTestBundle } from '../../test/fixture-bundle.ts';
import { layoutChapter, neighbor, nextNodeId, type NodeCell } from './layout.ts';

const bundle = makeTestBundle();
const [c01, c02] = bundle.chapters as [(typeof bundle.chapters)[number], (typeof bundle.chapters)[number]];
const C01_ALL = ['c01-lesson-a', 'c01-quiz-a', 'c01-mission-a', 'c01-boss-node'];

const lesson = (id: string, requires: string[]): MapNode => ({ id, kind: 'lesson', title: id, requires, body: '' });

describe('layoutChapter', () => {
  it('puts each node one column after the longest chain of requirements before it', () => {
    expect(layoutChapter(c01.nodes)).toEqual([
      { id: 'c01-lesson-a', col: 0, row: 0 },
      { id: 'c01-quiz-a', col: 1, row: 0 },
      { id: 'c01-mission-a', col: 2, row: 0 },
      { id: 'c01-boss-node', col: 3, row: 0 },
    ]);
  });

  it('counts a requirement from another chapter as column 0', () => {
    expect(layoutChapter(c02.nodes)).toEqual([{ id: 'c02-lesson-a', col: 0, row: 0 }]);
  });

  it('stacks nodes of the same column in declaration order and follows the longest chain', () => {
    const nodes = [
      lesson('a', []),
      lesson('b', ['a']),
      lesson('c', ['a']),
      lesson('d', ['b']),
      lesson('e', ['a', 'd']),
      lesson('f', []),
    ];
    expect(layoutChapter(nodes)).toEqual([
      { id: 'a', col: 0, row: 0 },
      { id: 'b', col: 1, row: 0 },
      { id: 'c', col: 1, row: 1 },
      { id: 'd', col: 2, row: 0 },
      { id: 'e', col: 3, row: 0 },
      { id: 'f', col: 0, row: 1 },
    ]);
  });

  it('ends on a cycle instead of looping', () => {
    const cells = layoutChapter([lesson('a', ['b']), lesson('b', ['a'])]);
    expect(cells.map((c) => c.id)).toEqual(['a', 'b']);
  });
});

describe('layoutChapter rows', () => {
  it('keeps the longest way on in the top row and hangs a side branch below it', () => {
    const chapter = [
      { id: 'lesson-1', requires: [] },
      { id: 'quiz-1', requires: ['lesson-1'] },
      { id: 'mission-1', requires: ['quiz-1'] },
      { id: 'lesson-2', requires: ['quiz-1'] },
      { id: 'quiz-2', requires: ['lesson-2'] },
      { id: 'boss', requires: ['mission-1', 'quiz-2'] },
    ].map((n) => ({ ...n, kind: 'lesson', title: n.id, body: '' })) as unknown as MapNode[];
    expect(layoutChapter(chapter)).toEqual([
      { id: 'lesson-1', col: 0, row: 0 },
      { id: 'quiz-1', col: 1, row: 0 },
      { id: 'mission-1', col: 2, row: 1 },
      { id: 'lesson-2', col: 2, row: 0 },
      { id: 'quiz-2', col: 3, row: 0 },
      { id: 'boss', col: 4, row: 0 },
    ]);
  });
});

describe('neighbor', () => {
  const cells = layoutChapter(c01.nodes);

  it('follows the requirement lines left and right', () => {
    expect(neighbor(cells, c01.nodes, 'c01-quiz-a', 'ArrowRight')).toBe('c01-mission-a');
    expect(neighbor(cells, c01.nodes, 'c01-quiz-a', 'ArrowLeft')).toBe('c01-lesson-a');
  });

  it('has nothing above or below a node alone in its column, nor past either end', () => {
    expect(neighbor(cells, c01.nodes, 'c01-quiz-a', 'ArrowUp')).toBeNull();
    expect(neighbor(cells, c01.nodes, 'c01-quiz-a', 'ArrowDown')).toBeNull();
    expect(neighbor(cells, c01.nodes, 'c01-lesson-a', 'ArrowLeft')).toBeNull();
    expect(neighbor(cells, c01.nodes, 'c01-boss-node', 'ArrowRight')).toBeNull();
  });

  it('does not leave the chapter', () => {
    const c02Cells = layoutChapter(c02.nodes);
    expect(neighbor(c02Cells, c02.nodes, 'c02-lesson-a', 'ArrowLeft')).toBeNull();
  });

  it('goes right to the follower in the top row, left to the first requirement, up and down the column', () => {
    const nodes = [lesson('a', []), lesson('b', ['a']), lesson('c', ['a']), lesson('d', ['c', 'b'])];
    const grid: NodeCell[] = layoutChapter(nodes);
    expect(neighbor(grid, nodes, 'a', 'ArrowRight')).toBe('b');
    expect(neighbor(grid, nodes, 'd', 'ArrowLeft')).toBe('c');
    expect(neighbor(grid, nodes, 'b', 'ArrowDown')).toBe('c');
    expect(neighbor(grid, nodes, 'c', 'ArrowUp')).toBe('b');
    expect(neighbor(grid, nodes, 'c', 'ArrowDown')).toBeNull();
  });

  it('returns null for a node the chapter does not have', () => {
    expect(neighbor(cells, c01.nodes, 'c09-nope', 'ArrowRight')).toBeNull();
  });
});

describe('nextNodeId', () => {
  it('is the first lesson for a new save', () => {
    expect(nextNodeId(bundle, new Set(), 'c')).toBe('c01-lesson-a');
  });

  it('moves on to the quiz once the lesson is done', () => {
    expect(nextNodeId(bundle, new Set(['c01-lesson-a']), 'c')).toBe('c01-quiz-a');
  });

  it('crosses into the next chapter once the first is done', () => {
    expect(nextNodeId(bundle, new Set(C01_ALL), 'c')).toBe('c02-lesson-a');
  });

  it('is null when every node is done', () => {
    expect(nextNodeId(bundle, new Set([...C01_ALL, 'c02-lesson-a']), 'c')).toBeNull();
  });
});
