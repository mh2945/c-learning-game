import { fixedClock, newSave, type MapNode, type SaveData } from '@clg/core';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TEST_NOW, renderApp } from '../test/render.tsx';
import { LockedNotice } from './LockedNotice.tsx';
import { useOpenNode } from './useOpenNode.ts';

function Probe({ nodeId, kind }: { nodeId: string; kind: MapNode['kind'] }) {
  const node = useOpenNode(nodeId, kind);
  return node === null ? <LockedNotice /> : <p>{`${node.kind}: ${node.title}`}</p>;
}

function saveWith(completedNodes: string[]): SaveData {
  const save = newSave('견습생', null, fixedClock(TEST_NOW));
  return { ...save, progress: { ...save.progress, completedNodes } };
}

const LOCKED_TEXT = '잠긴 노드입니다. 먼저 앞 노드를 끝내십시오.';

describe('useOpenNode', () => {
  it('returns an open node of the asked kind', () => {
    renderApp(<Probe nodeId="c01-lesson-a" kind="lesson" />);
    expect(screen.getByText('lesson: 첫 출력')).toBeInTheDocument();
  });

  it('returns a done node too', () => {
    renderApp(<Probe nodeId="c01-quiz-a" kind="quiz" />, { save: saveWith(['c01-lesson-a', 'c01-quiz-a']) });
    expect(screen.getByText('quiz: 출력 퀴즈')).toBeInTheDocument();
  });

  it.each<[string, string, MapNode['kind'], SaveData | null]>([
    ['a locked node', 'c01-quiz-a', 'quiz', saveWith([])],
    ['the wrong kind', 'c01-lesson-a', 'quiz', saveWith([])],
    ['a missing node', 'c09-nope', 'lesson', saveWith([])],
    ['no save', 'c01-lesson-a', 'lesson', null],
  ])('returns null for %s', (_case, nodeId, kind, save) => {
    renderApp(<Probe nodeId={nodeId} kind={kind} />, { save });
    expect(screen.getByText(LOCKED_TEXT)).toBeInTheDocument();
  });
});

describe('LockedNotice', () => {
  it('says the node is locked and leads back to the map', async () => {
    const { store, user } = renderApp(<Probe nodeId="c01-quiz-a" kind="quiz" />, {
      screen: { name: 'quiz', nodeId: 'c01-quiz-a' },
    });
    expect(screen.getByText(LOCKED_TEXT)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '지도로' }));
    expect(store.getState().screen).toEqual({ name: 'map' });
  });
});
