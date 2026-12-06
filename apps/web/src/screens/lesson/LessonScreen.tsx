import {
  allNodes,
  completeLesson,
  nodeStatus,
  type ContentBundle,
  type MapNode,
  type NodeId,
  type RunResponse,
  type SaveData,
} from '@clg/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LockedNotice } from '../../app/LockedNotice.tsx';
import { TopBar } from '../../app/TopBar.tsx';
import { useOpenNode } from '../../app/useOpenNode.ts';
import { MarkdownView } from '../../markdown/MarkdownView.tsx';
import { runDisabledReason, useCompiler } from '../../runner/CompilerProvider.tsx';
import { RunOutput } from '../../runner/RunOutput.tsx';
import { useGame, useGameStore } from '../../state/GameProvider.tsx';
import './lesson.css';

type LessonNode = Extract<MapNode, { kind: 'lesson' }>;

const RUN_FAILED = '실행하지 못했습니다. 다시 시도하십시오.';
const RUN_BUSY = '실행이 끝나면 다시 누를 수 있습니다.';

/**
 * The quiz this lesson leads to: the first quiz, in map order, that requires the lesson and would be
 * open once the lesson is done. Null when there is none (the lesson's button then goes to the map).
 */
function quizAfter(lessonId: NodeId, bundle: ContentBundle, save: SaveData): NodeId | null {
  const nodes = allNodes(bundle);
  const completed = new Set([...save.progress.completedNodes, lessonId]);
  const quiz = nodes.find(
    (n) => n.kind === 'quiz' && n.requires.includes(lessonId) && nodeStatus(n.id, nodes, completed) === 'open',
  );
  return quiz?.id ?? null;
}

interface RunView {
  running: boolean;
  response: RunResponse | null;
  error: string | null;
}

const IDLE: RunView = { running: false, response: null, error: null };

function Lesson({ node }: { node: LessonNode }) {
  const store = useGameStore();
  const save = useGame((s) => s.save);
  const { bundle } = store.context();
  const { state: compiler, runner, noteResponse } = useCompiler();
  const [run, setRun] = useState<RunView>(IDLE);

  // Only the latest run of a mounted lesson may show its result: one that settles after the lesson was
  // left (or after a newer run) is dropped. The run is not aborted, since aborting a compile kills the
  // compiler worker and the next run would load it all over again.
  const mounted = useRef(false);
  const latestRun = useRef(0);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const runCode = useCallback(
    async (code: string) => {
      const id = ++latestRun.current;
      const show = (view: RunView): void => {
        if (mounted.current && id === latestRun.current) setRun(view);
      };
      setRun({ running: true, response: null, error: null });
      try {
        const response = await runner.run({ code });
        // Every response, shown or not, tells the compiler whether its worker was lost.
        noteResponse(response);
        show({ running: false, response, error: null });
      } catch {
        show({ running: false, response: null, error: RUN_FAILED });
      }
    },
    [runner, noteResponse],
  );
  const onRunCode = useCallback((code: string) => void runCode(code), [runCode]);

  const quizId = useMemo(() => (save === null ? null : quizAfter(node.id, bundle, save)), [node.id, bundle, save]);

  const finish = (): void => {
    store.apply((s, c) => completeLesson(s, c, node.id));
    if (quizId === null || !store.openNode(quizId)) store.go({ name: 'map' });
  };

  return (
    <>
      <TopBar title={node.title} onBack={{ label: '지도로', onClick: () => store.go({ name: 'map' }) }} />
      <div className="lesson">
        <article className="page lesson-page">
          <MarkdownView
            source={node.body}
            omitHeading={node.title}
            onRunCode={onRunCode}
            runDisabledReason={runDisabledReason(compiler) ?? (run.running ? RUN_BUSY : null)}
          />
          <footer className="lesson-page__end">
            <button type="button" className="btn btn--ink" onClick={finish}>
              {quizId === null ? '완료하고 지도로' : '퀴즈로 확인하기'}
            </button>
          </footer>
        </article>
        <div className="lesson-side">
          <RunOutput response={run.response} error={run.error} running={run.running} />
        </div>
      </div>
    </>
  );
}

/**
 * A lesson: its Markdown on a sewn page with each c example runnable in place, the result plate in the
 * right column, and at the end the way on (its quiz when the lesson opens one, else the map). A locked
 * or missing lesson shows `LockedNotice`. Lessons have no stored output, so nothing shows until a run.
 */
export function LessonScreen({ nodeId }: { nodeId: NodeId }) {
  const node = useOpenNode(nodeId, 'lesson');
  return node === null ? <LockedNotice /> : <Lesson node={node} />;
}
