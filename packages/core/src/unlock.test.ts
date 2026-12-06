import { describe, it, expect } from 'vitest';
import { allNodes, validateGraph, nodeStatus, openNodes } from './unlock.ts';
import { makeBundle } from './test-fixtures.ts';

const nodes = allNodes(makeBundle());

describe('unlock', () => {
  it('fixture graph is valid', () => {
    expect(validateGraph(nodes)).toEqual({ duplicates: [], missing: [], cycles: [] });
  });
  it('only the first lesson is open at start', () => {
    expect(openNodes(nodes, new Set())).toEqual(['c01-lesson-1']);
  });
  it('boss needs quiz and mission', () => {
    const done = new Set(['c01-lesson-1', 'c01-quiz-1']);
    expect(nodeStatus('c01-boss-node', nodes, done)).toBe('locked');
    done.add('c01-mission-1');
    expect(nodeStatus('c01-boss-node', nodes, done)).toBe('open');
  });
  it('next chapter opens after the boss', () => {
    const done = new Set(['c01-lesson-1', 'c01-quiz-1', 'c01-mission-1', 'c01-boss-node']);
    expect(nodeStatus('c02-lesson-1', nodes, done)).toBe('open');
    expect(nodeStatus('c01-boss-node', nodes, done)).toBe('done');
  });
  it('unknown id is locked', () => {
    expect(nodeStatus('c09-nope', nodes, new Set())).toBe('locked');
  });
  it('detects cycle, missing ref, duplicate', () => {
    const r = validateGraph([
      { id: 'a01-x', requires: ['a01-y'] }, { id: 'a01-y', requires: ['a01-x'] },
      { id: 'a01-z', requires: ['a01-ghost'] }, { id: 'a01-z', requires: [] },
    ]);
    expect(r.duplicates).toEqual(['a01-z']);
    expect(r.missing).toEqual([{ node: 'a01-z', ref: 'a01-ghost' }]);
    expect(r.cycles.length).toBe(1);
    expect([...r.cycles[0]!].sort()).toEqual(['a01-x', 'a01-y']);
  });
});
