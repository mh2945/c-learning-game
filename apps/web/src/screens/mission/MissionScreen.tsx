import {
  MAIN_FILE,
  inLanguage,
  isSeveralFiles,
  languageOf,
  XP,
  allNodes,
  applyMissionResult,
  bookIdOf,
  commandLine,
  judgeMission,
  missionXp,
  splitArgs,
  suppressesDiagnostics,
  type BookId,
  type ContentBundle,
  type MapNode,
  type Mission,
  type NodeId,
  type RunResponse,
  type SaveData,
  type SourceRule,
} from '@clg/core';
import { useEffect, useId, useRef, useState } from 'react';
import { usePrefs } from '../../app/AppProviders.tsx';
import { LockedNotice } from '../../app/LockedNotice.tsx';
import { ReasonButton } from '../../app/ReasonButton.tsx';
import { TopBar } from '../../app/TopBar.tsx';
import { useOpenNode } from '../../app/useOpenNode.ts';
import { ProgramEditor } from '../../editor/ProgramEditor.tsx';
import { NO_DIAGNOSTICS } from '../../editor/diagnostics.ts';
import { MarkdownView } from '../../markdown/MarkdownView.tsx';
import { COMPILER_TEXT, runDisabledReason, useCompiler } from '../../runner/CompilerProvider.tsx';
import { CompilerRetry } from '../../runner/CompilerRetry.tsx';
import { RunOutput } from '../../runner/RunOutput.tsx';
import { argsProblem, limitProblem, missionRunRequest } from '../../runner/results.ts';
import { useRun } from '../../runner/useRun.ts';
import { useGame, useGameStore } from '../../state/GameProvider.tsx';
import { nextNodeId } from '../map/layout.ts';
import { HintPanel } from './HintPanel.tsx';
import { ProofSlips } from './ProofSlips.tsx';
import { RunWithInput } from './RunWithInput.tsx';
import { TestResults } from './TestResults.tsx';
import { useDraft } from './useDraft.ts';
import './mission.css';

type MissionNode = Extract<MapNode, { kind: 'mission' }>;

const NO_RULES: readonly SourceRule[] = [];
const RUN_BUSY = '실행이 끝나면 다시 누를 수 있습니다.';
const SEALED = '경고 없이 통과해 무결 인장을 받았습니다.';
const DIRECTIVE_BLOCKED = '진단을 끄는 지시문이 있어 무결 인장을 받을 수 없습니다.';
const ALREADY_DONE = '이미 완료한 미션입니다.';

/**
 * How many nodes are still to do before this node's chapter boss: the boss's requirements, followed
 * all the way back, that the save has not completed. Null when the chapter has no boss.
 */
function nodesBeforeBoss(nodeId: NodeId, bundle: ContentBundle, save: SaveData): number | null {
  const chapter = bundle.chapters.find((c) => c.nodes.some((n) => n.id === nodeId));
  const boss = chapter?.nodes.find((n) => n.kind === 'boss');
  if (boss === undefined) return null;
  const requires = new Map(allNodes(bundle).map((n) => [n.id, n.requires]));
  const needed = new Set<NodeId>();
  const stack = [...boss.requires];
  for (let id = stack.pop(); id !== undefined; id = stack.pop()) {
    if (needed.has(id)) continue;
    needed.add(id);
    stack.push(...(requires.get(id) ?? []));
  }
  const completed = new Set(save.progress.completedNodes);
  return [...needed].filter((id) => !completed.has(id)).length;
}

/** The node to offer after a pass, from the save as it stands then (so the node just finished is never it). */
function nextNodeOf(bundle: ContentBundle, save: SaveData, bookId: BookId): { id: NodeId; title: string } | null {
  const id = nextNodeId(bundle, new Set(save.progress.completedNodes), bookId);
  const node = id === null ? undefined : allNodes(bundle).find((n) => n.id === id);
  return node === undefined ? null : { id: node.id, title: node.title };
}

/** A submission's grade, kept for the grading page until the next one. */
interface Graded {
  response: RunResponse;
  passed: boolean;
  /** The mission's rules the code breaks: with any, right output does not pass. */
  unmet: SourceRule[];
  warnings: number;
  /** Passed without warnings, but the code switches diagnostics off: no seal. */
  directiveBlocked: boolean;
  /** This submission stamped the seal (it was not there before). */
  newlySealed: boolean;
  /** What a pass was worth; null for a mission completed before. */
  reward: { xp: number; base: number; bonus: number } | null;
  /** The clean bonus a completed mission paid for its first warning-free pass; 0 otherwise. */
  sealBonus: number;
  bossLeft: number | null;
  /** The node to do next, taken from the save after this pass; null when nothing is open. */
  next: { id: NodeId; title: string } | null;
}

/** The submit request's view for the result plate: the first public test's run only (never a hidden one). */
function firstPublicRun(response: RunResponse, mission: Mission): RunResponse {
  const index = mission.tests.findIndex((t) => t.visible);
  const result = index < 0 ? undefined : response.results[index];
  return { ...response, results: result === undefined ? [] : [result] };
}

function sealText(stamped: boolean, graded: Graded | null): string {
  if (stamped) return SEALED;
  if (graded?.directiveBlocked === true) return DIRECTIVE_BLOCKED;
  if (graded?.passed === true && graded.warnings > 0) {
    return `경고 ${graded.warnings}개가 남아 무결 인장을 받지 못했습니다. 경고를 모두 고친 뒤 다시 제출하면 무결 인장이 찍히고 경험치가 ${XP.cleanCode} 더 붙습니다.`;
  }
  // Also for a mission completed without its seal: its first warning-free pass pays the bonus too.
  return `경고 없이 통과하면 무결 인장이 찍히고 경험치가 ${XP.cleanCode} 더 붙습니다.`;
}

/** The 무결 seal cell: an empty dashed square until a warning-free pass stamps it. */
function CleanSeal({ stamped, fresh, text }: { stamped: boolean; fresh: boolean; text: string }) {
  return (
    <div className="mission-seal" data-stamped={stamped}>
      <span
        className={stamped ? 'mission-seal__stamp seal-mark' : 'mission-seal__stamp'}
        data-fresh={fresh}
        aria-hidden="true"
      >
        무결
      </span>
      <p className="mission-seal__text">{text}</p>
    </div>
  );
}

/**
 * The 미션 완료 block. Its status region is always mounted (empty until a pass), so a screen reader
 * hears it fill; the way back to the map sits outside it.
 */
function MissionDone({ graded, onMap, onNext }: { graded: Graded | null; onMap(): void; onNext(id: NodeId): void }) {
  const shown = graded?.passed === true;
  const next = shown ? graded.next : null;
  return (
    <div className="mission-done" data-shown={shown}>
      <div role="status" className="mission-done__text">
        {shown && (
          <>
            <p className="mission-done__title">미션 완료</p>
            {graded.reward === null && graded.sealBonus > 0 ? (
              <p>{`받은 경험치: ${graded.sealBonus} (무결 인장)`}</p>
            ) : graded.reward === null ? (
              <p>{ALREADY_DONE}</p>
            ) : (
              <p>{`받은 경험치: ${graded.reward.xp} (기본 ${graded.reward.base}, 클린 코드 ${graded.reward.bonus})`}</p>
            )}
            {graded.bossLeft !== null && <p>{`보스까지 남은 노드: ${graded.bossLeft}개`}</p>}
          </>
        )}
      </div>
      {shown && (
        <div className="mission-done__actions">
          {next !== null && (
            <button type="button" className="btn btn--seal" data-autofocus onClick={() => onNext(next.id)}>
              {`다음: ${next.title}`}
            </button>
          )}
          <button type="button" className="btn" data-autofocus={next === null ? true : undefined} onClick={onMap}>
            지도로
          </button>
        </div>
      )}
    </div>
  );
}

/** The arguments to try a mission with at first: those of its first public test that has some. Null when none has. */
function argsToTry(mission: Mission): string | null {
  if (!mission.tests.some((t) => t.args !== undefined)) return null;
  const args = mission.tests.find((t) => t.visible && t.args !== undefined)?.args ?? [];
  return commandLine(args).slice(commandLine([]).length + 1);
}

function MissionView({ node, mission }: { node: MissionNode; mission: Mission }) {
  const store = useGameStore();
  const save = useGame((s) => s.save);
  const [prefs] = usePrefs();
  const { state: compiler, percent, runner, noteResponse } = useCompiler();
  const runRef = useRef<HTMLButtonElement>(null);
  const run = useRun(runner, noteResponse);

  const language = languageOf(mission.id);
  const [code, onCodeChange] = useDraft(mission.id, mission.starter);
  const [stdin, setStdin] = useState('');
  const [args, setArgs] = useState(() => argsToTry(mission));
  // The last response of either kind: its diagnostics stay on the slips and in the code until the next.
  const [latest, setLatest] = useState<RunResponse | null>(null);
  const [graded, setGraded] = useState<Graded | null>(null);

  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Below 1600px the grading page sits under the editor, often below the fold: bring a graded submission
  // into view (instantly, which also suits reduced motion). A compile failure is read on the proof slips
  // under the code, so the page stays put for it.
  const gradingRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (graded?.response.compile.ok === true) gradingRef.current?.scrollIntoView({ block: 'nearest' });
  }, [graded]);

  const briefId = useId();
  const compilerId = useId();
  const busyId = useId();
  const codeProblemId = useId();
  const inputProblemId = useId();
  const compilerReason = runDisabledReason(compiler, percent);
  const running = run.state.status === 'running';
  const codeProblem = limitProblem(code);
  const words = splitArgs(args ?? '');
  const inputProblem = codeProblem === null ? (argsProblem(words) ?? limitProblem(code, stdin)) : null;
  const blockers = [
    compilerReason === null ? null : compilerId,
    running ? busyId : null,
    codeProblem === null ? null : codeProblemId,
  ].filter((id): id is string => id !== null);
  const runBlockers = inputProblem === null ? blockers : [...blockers, inputProblemId];

  const runWithInput = (): void => {
    void run.start('input', { code, ...inLanguage(mission.id), stdin, ...(args === null ? {} : { args: words }) }).then((resp) => {
      if (resp !== null) setLatest(resp);
    });
  };

  /** Grades a submission's response and records a pass in the save. */
  const grade = (resp: RunResponse, submitted: string): Graded => {
    const judged = judgeMission(resp, mission, submitted);
    const directive = suppressesDiagnostics(submitted);
    const clean = judged.clean && !directive;
    const before = store.getState().save;
    const result = judged.passed
      ? store.apply((s, c) => applyMissionResult(s, c, node.id, { passed: true, clean }))
      : null;
    const firstPass = result?.reward.completed.includes(node.id) ?? false;
    const bonus = firstPass && clean ? XP.cleanCode : 0;
    const after = result?.save ?? before;
    return {
      response: resp,
      passed: judged.passed,
      unmet: judged.unmet,
      warnings: resp.compile.diagnostics.filter((d) => d.severity === 'warning').length,
      directiveBlocked: judged.passed && judged.clean && directive,
      newlySealed: judged.passed && clean && !(before?.progress.cleanMissions.includes(mission.id) ?? false),
      reward: firstPass && result !== null ? { xp: result.reward.xp, base: result.reward.xp - bonus, bonus } : null,
      sealBonus: firstPass ? 0 : (result?.reward.xp ?? 0),
      bossLeft: after === null ? null : nodesBeforeBoss(node.id, store.context().bundle, after),
      next: judged.passed && after !== null ? nextNodeOf(store.context().bundle, after, bookIdOf(mission.id)) : null,
    };
  };

  const submit = async (): Promise<void> => {
    const submitted = code;
    const player = store.getState().save?.createdAt;
    // Graded as soon as it is back, even when the learner has left the mission meanwhile: the pass is theirs.
    // A save is told apart by when it was made (as for drafts), so a new game never gets the last one's pass.
    let result: Graded | null = null;
    const resp = await run.start('submit', missionRunRequest(mission, submitted), (r) => {
      if (store.getState().save?.createdAt === player) result = grade(r, submitted);
    });
    if (resp === null || !mounted.current) return;
    setLatest(resp);
    setGraded(result);
  };

  const toMap = (): void => store.go({ name: 'map' });
  const completed = save?.progress.completedNodes.includes(node.id) ?? false;
  const stamped = save?.progress.cleanMissions.includes(mission.id) ?? false;
  const hintsShown = save?.progress.missionHints[mission.id] ?? 0;
  const output =
    run.state.status !== 'done' || run.state.response === null
      ? null
      : run.state.kind === 'submit'
        ? firstPublicRun(run.state.response, mission)
        : run.state.response;

  return (
    <>
      <TopBar title={node.title} onBack={{ label: '지도로', onClick: toMap }}>
        <p className="mission-reward">
          {completed ? (
            '완료한 미션입니다.'
          ) : (
            <>
              통과하면 경험치 <b>{missionXp(hintsShown, false)}</b>, 경고가 없으면 <b>{`+${XP.cleanCode}`}</b>
            </>
          )}
        </p>
      </TopBar>
      <div className="mission">
        <section className="page mission-brief" aria-labelledby={briefId}>
          <h2 id={briefId} className="mission-brief__title">
            문제
          </h2>
          <MarkdownView source={mission.prompt} omitHeading={mission.title} />
          <HintPanel missionId={mission.id} hints={mission.hints} />
        </section>

        <section className="plate mission-editor" aria-label="코드 편집기">
          <div className="mission-editor__bar">
            {/* Several files have their names on tabs of their own. */}
            {!isSeveralFiles(code) && <span className="mission-editor__file">{MAIN_FILE[language]}</span>}
            <span className="mission-editor__compiler" data-status={compiler.status}>
              {COMPILER_TEXT[compiler.status]}
            </span>
            <CompilerRetry readyFocus={runRef} />
            <span className="mission-editor__actions">
              <ReasonButton
                label="실행하기"
                className="btn"
                reasons={runBlockers}
                onClick={runWithInput}
                buttonRef={runRef}
              />
              <ReasonButton
                label="제출하기"
                className="btn btn--seal"
                reasons={blockers}
                onClick={() => void submit()}
              />
            </span>
          </div>
          {blockers.length > 0 && (
            <div className="mission-editor__reasons">
              {compilerReason !== null && <p id={compilerId}>{compilerReason}</p>}
              {running && <p id={busyId}>{RUN_BUSY}</p>}
              {codeProblem !== null && <p id={codeProblemId}>{codeProblem}</p>}
            </div>
          )}
          <ProgramEditor
            code={code}
            onChange={onCodeChange}
            diagnostics={latest?.compile.diagnostics ?? NO_DIAGNOSTICS}
            fontPx={prefs.editorFontPx}
            language={language}
          />
          <ProofSlips diagnostics={latest?.compile.diagnostics ?? null} />
        </section>

        <div className="mission-side">
          <RunWithInput
            args={args}
            onArgsChange={setArgs}
            stdin={stdin}
            onStdinChange={setStdin}
            onRun={runWithInput}
            blockedBy={blockers}
            inputProblem={inputProblem}
            problemId={inputProblemId}
          />
          <RunOutput response={output} error={run.state.error} running={running} listDiagnostics={false} />
          <TestResults
            ref={gradingRef}
            tests={mission.tests}
            response={graded?.response ?? null}
            rules={mission.rules}
            unmet={graded?.unmet ?? NO_RULES}
            running={running && run.state.kind === 'submit'}
          >
            <CleanSeal
              stamped={stamped}
              fresh={stamped && graded?.newlySealed === true}
              text={sealText(stamped, graded)}
            />
            <MissionDone graded={graded} onMap={toMap} onNext={(id) => store.openNode(id)} />
          </TestResults>
        </div>
      </div>
    </>
  );
}

/**
 * A coding mission (design §7 Mission): the problem and its hints on a sewn page; the editor plate
 * with run and submit, the code's lint marks and the proof slips; then the learner's own input run,
 * the result plate and the grading page with the 무결 seal. Submitting runs every test, grades with
 * `judgeMission` (no seal when the code switches diagnostics off) and records `applyMissionResult`.
 * Runs are never aborted and one runs at a time; a submission that comes back after the learner left is
 * still recorded, and any other late run is dropped. Locked: `LockedNotice`.
 */
export function MissionScreen({ nodeId }: { nodeId: NodeId }) {
  const node = useOpenNode(nodeId, 'mission');
  const { bundle } = useGameStore().context();
  const mission = node !== null && Object.hasOwn(bundle.missions, node.missionId) ? bundle.missions[node.missionId] : undefined;
  return node === null || mission === undefined ? <LockedNotice /> : <MissionView node={node} mission={mission} />;
}
