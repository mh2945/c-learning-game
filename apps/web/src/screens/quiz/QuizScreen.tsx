import {
  EMPTY_HISTORY,
  QUIZ_PASS_RATIO,
  allNodes,
  applyQuizResult,
  buildQuizSet,
  createRng,
  type ContentBundle,
  type MapNode,
  type NodeId,
  type QuizHistory,
  type QuizItem,
  type SaveData,
} from '@clg/core';
import { useEffect, useId, useRef, useState } from 'react';
import { LockedNotice } from '../../app/LockedNotice.tsx';
import { TopBar } from '../../app/TopBar.tsx';
import { useOpenNode } from '../../app/useOpenNode.ts';
import { QuestionView } from '../../quiz/QuestionView.tsx';
import { useGameStore } from '../../state/GameProvider.tsx';
import { statusOf } from '../../state/selectors.ts';
import { newSeed } from '../../util/seed.ts';
import { ProgressCells } from './ProgressCells.tsx';
import './quiz.css';

type QuizNode = Extract<MapNode, { kind: 'quiz' }>;

const ALREADY_PASSED = '이미 통과한 퀴즈라 경험치는 없습니다.';

/** What the set came to, once `applyQuizResult` has recorded it. */
interface Outcome {
  passed: boolean;
  xp: number;
  correct: number;
  total: number;
  /** Passed again after an earlier pass: no XP this time. */
  alreadyPassed: boolean;
  /** The mission to offer next, when the first node after the quiz is a mission that is now open. */
  missionId: NodeId | null;
}

interface QuizRun {
  /** Counts the sets built on this screen, so a retry remounts its first question. */
  round: number;
  items: QuizItem[];
  answers: { item: QuizItem; correct: boolean }[];
  index: number;
  outcome: Outcome | null;
}

function newRun(node: QuizNode, bundle: ContentBundle, history: QuizHistory, round: number): QuizRun {
  const items = buildQuizSet(node.templateIds, node.setSize, bundle.templates, history, createRng(newSeed()));
  return { round, items, answers: [], index: 0, outcome: null };
}

/**
 * The mission the result offers: the first node, in map order, that requires the quiz, when it is a
 * mission and is open in the save after the result. Otherwise null (the result offers the map).
 */
function missionAfter(quizId: NodeId, bundle: ContentBundle, save: SaveData): NodeId | null {
  const first = allNodes(bundle).find((n) => n.requires.includes(quizId));
  return first?.kind === 'mission' && statusOf(first.id, bundle, save) === 'open' ? first.id : null;
}

interface ResultProps {
  outcome: Outcome;
  onRetry(): void;
  onMission(missionId: NodeId): void;
  onMap(): void;
}

/**
 * The end of the set. Passed: the seal, the XP (or why there is none) and the way on. Not passed: the
 * score, the pass mark and a new set. The way on takes focus and carries `data-autofocus`, where the
 * level-up dialog sends focus back when it closes.
 */
function QuizResult({ outcome, onRetry, onMission, onMap }: ResultProps) {
  const primaryRef = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const summaryId = useId();
  const { passed, total, correct, xp, alreadyPassed, missionId } = outcome;

  useEffect(() => {
    primaryRef.current?.focus();
  }, []);

  return (
    <section className="page quiz-result" data-passed={passed} aria-labelledby={headingId}>
      {passed ? (
        <h2 id={headingId} className="seal-mark seal-mark--result">
          통과
        </h2>
      ) : (
        <h2 id={headingId} className="quiz-result__title">
          통과하지 못했습니다.
        </h2>
      )}
      <div id={summaryId} className="quiz-result__summary">
        {passed ? (
          <>
            <p>{`${total}문항 중 ${correct}개를 맞혔습니다.`}</p>
            {alreadyPassed ? <p>{ALREADY_PASSED}</p> : <p className="quiz-result__xp">{`받은 경험치: ${xp}`}</p>}
          </>
        ) : (
          <p>{`${total}문항 중 ${correct}개를 맞혔습니다. ${Math.round(QUIZ_PASS_RATIO * 100)}% 이상이면 통과입니다.`}</p>
        )}
      </div>
      <div className="page-way-on">
        <button
          ref={primaryRef}
          type="button"
          className="btn btn--ink"
          data-autofocus
          aria-describedby={`${headingId} ${summaryId}`}
          onClick={passed ? (missionId === null ? onMap : () => onMission(missionId)) : onRetry}
        >
          {passed ? (missionId === null ? '지도로' : '미션으로') : '다른 문제로 다시 풀기'}
        </button>
      </div>
    </section>
  );
}

function Quiz({ node }: { node: QuizNode }) {
  const store = useGameStore();
  const { bundle } = store.context();
  const historyNow = (): QuizHistory => store.getState().save?.progress.quizHistory ?? EMPTY_HISTORY;
  const [run, setRun] = useState(() => newRun(node, bundle, historyNow(), 0));
  // The result is applied once per set, even if "다음" is pressed again before the screen re-renders.
  const applied = useRef(false);

  const onAnswered = ({ correct }: { correct: boolean }): void => {
    setRun((r) => {
      const item = r.items[r.index];
      if (item === undefined || r.answers.length !== r.index) return r;
      return { ...r, answers: [...r.answers, { item, correct }] };
    });
  };

  const onNext = (): void => {
    if (run.outcome !== null || run.answers.length <= run.index) return;
    if (run.index + 1 < run.items.length) {
      setRun({ ...run, index: run.index + 1 });
      return;
    }
    if (applied.current) return;
    applied.current = true;
    const result = store.apply((s, c) => applyQuizResult(s, c, node.id, run.answers));
    if (result === null) {
      store.go({ name: 'map' });
      return;
    }
    const outcome: Outcome = {
      passed: result.passed,
      xp: result.reward.xp,
      correct: run.answers.filter((a) => a.correct).length,
      total: run.answers.length,
      alreadyPassed: result.passed && !result.reward.completed.includes(node.id),
      missionId: result.passed ? missionAfter(node.id, bundle, result.save) : null,
    };
    setRun({ ...run, outcome });
  };

  const retry = (): void => {
    applied.current = false;
    setRun(newRun(node, bundle, historyNow(), run.round + 1));
  };

  const pageRef = useRef<HTMLDivElement>(null);
  // On entry the first question takes focus, as each next question does, so its number keys work at once.
  // This runs after the TopBar's own effect (it is the parent's), so it wins over the <h1> focus.
  useEffect(() => {
    pageRef.current?.querySelector<HTMLElement>('.question')?.focus();
  }, []);

  const toMap = (): void => store.go({ name: 'map' });
  const item = run.items[run.index];
  const template = item === undefined ? undefined : bundle.templates[item.templateId];

  return (
    <>
      <TopBar title={node.title} onBack={{ label: '지도로', onClick: toMap }} />
      <div className="quiz">
        {run.items.length > 0 && (
          <ProgressCells
            total={run.items.length}
            results={run.answers.map((a) => a.correct)}
            current={run.outcome === null ? run.index : null}
          />
        )}
        {run.outcome !== null ? (
          <QuizResult
            outcome={run.outcome}
            onRetry={retry}
            onMission={(missionId) => {
              if (!store.openNode(missionId)) toMap();
            }}
            onMap={toMap}
          />
        ) : item !== undefined && template !== undefined ? (
          <div ref={pageRef} className="page quiz-page">
            <QuestionView
              key={`${run.round}:${run.index}`}
              template={template}
              item={item}
              onAnswered={onAnswered}
              onNext={onNext}
            />
          </div>
        ) : (
          <p className="page quiz-page">이 퀴즈에는 낼 문항이 없습니다.</p>
        )}
      </div>
    </>
  );
}

/**
 * A quiz node: a set built once from the node's templates (fewest-seen first, unseen variants first),
 * answered one question at a time, then recorded with `applyQuizResult`. Passing at 80% completes the
 * node the first time; a set that falls short can be retried with a fresh set. Locked: `LockedNotice`.
 */
export function QuizScreen({ nodeId }: { nodeId: NodeId }) {
  const node = useOpenNode(nodeId, 'quiz');
  return node === null ? <LockedNotice /> : <Quiz node={node} />;
}
