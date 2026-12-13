import {
  codeColumns,
  judgeMission,
  type BattleEvent,
  type Chapter,
  type MapNode,
  type Mission,
  type NodeId,
  type MissionJudgement,
  type RunResponse,
} from '@clg/core';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { usePrefs } from '../../app/AppProviders.tsx';
import { LockedNotice } from '../../app/LockedNotice.tsx';
import { TopBar } from '../../app/TopBar.tsx';
import { useOpenNode } from '../../app/useOpenNode.ts';
import { useReducedMotion } from '../../app/useReducedMotion.ts';
import { bossFigure, heroFigure } from '../../art/frames.ts';
import { FACTION_RAMPS, STAGE_LAYOUT, cuesFor, endsCast, landsAt, type Cue, type Move } from '../../battle/choreography.ts';
import { drawFighter, type Fighter } from '../../battle/fighters.ts';
import { atBlow, contactOf, type Doing, type Stance } from '../../battle/motion.ts';
import { useLanded } from '../../battle/useLanded.ts';
import { useBattle } from '../../battle/useBattle.ts';
import { drawMotes } from '../../battle/motes.ts';
import { stagePicture } from '../../battle/stage-bg.ts';
import { packColor } from '../../fx/actor.ts';
import { NO_DIAGNOSTICS } from '../../editor/diagnostics.ts';
import type { Frame } from '../../fx/pixelfx.ts';
import type { FxHandle } from '../../fx/stage.ts';
import { usePixelStage } from '../../fx/usePixelStage.ts';
import { QuestionView } from '../../quiz/QuestionView.tsx';
import { variantOf } from '../../quiz/variant.ts';
import { runDisabledReason, useCompiler } from '../../runner/CompilerProvider.tsx';
import { limitProblem, missionRunRequest } from '../../runner/results.ts';
import { useRun } from '../../runner/useRun.ts';
import { useGame, useGameStore } from '../../state/GameProvider.tsx';
import { TestResults } from '../mission/TestResults.tsx';
import { useDraft } from '../mission/useDraft.ts';
import { ActionPanel } from './ActionPanel.tsx';
import { BattleHud } from './BattleHud.tsx';
import { BattleLog } from './BattleLog.tsx';
import { DefeatPanel, type WeakConcept } from './DefeatPanel.tsx';
import { FinisherPanel } from './FinisherPanel.tsx';
import { VictoryBanner } from './VictoryBanner.tsx';
import './battle.css';

type BossNode = Extract<MapNode, { kind: 'boss' }>;

const { groundY, heroX, bossX } = STAGE_LAYOUT;
/** How long a struck fighter shows the seal-red flash (six frames or so). */
const FLASH_MS = 100;
/** How long a word stays over the canvas. */
const WORD_MS = 1200;
/** The afterimages of a boss's pounce: 혼돈문's verdigris cloth (the neon stays in the drawing). */
const BOSS_TRAIL = '#256A52';
/** The two fighters breathe apart, by this many seconds. */
const BOSS_BEAT_S = 1.1;
/** The compiling notice over the canvas while a cast runs (design §7). */
const COMPILING = '운기 중: 코드를 컴파일하고 있습니다';
const NO_COMPILER = '컴파일러가 없어 기본 공격만 할 수 있습니다.';
const WRONG = '오답입니다.';
const HELD = '출력은 맞지만 지키지 않은 조건이 있어 시전하지 않았습니다. 채점 결과를 보고 고친 뒤 다시 시전하십시오.';
const NO_COSMETICS: readonly string[] = [];
const NO_EVENTS: readonly BattleEvent[] = [];

/** The handles the stage's drawing reads every frame. */
interface Scene {
  /** The cast's looping effects, stopped when the cast ends, each with how bright it glows while the code is written. */
  casting: { handle: FxHandle; light: number }[];
  /** Effects that wrap the boss (its disintegration): the boss is hidden while one wants it gone. */
  bossGone: FxHandle[];
  hero: Action;
  boss: Action;
}

/** What a fighter is doing, and whether it shows the struck flash. */
interface Action {
  doing: Doing;
  flash: boolean;
}

const standing = (): Action => ({ doing: { stance: 'idle', act: null, since: 0 }, flash: false });
const emptyScene = (): Scene => ({ casting: [], bossGone: [], hero: standing(), boss: standing() });

/** The chapter's concepts with the lowest mastery, lowest first (ties in chapter order). */
function weakestConcepts(chapter: Chapter | undefined, mastery: Readonly<Record<string, number>>, count: number): WeakConcept[] {
  if (chapter === undefined) return [];
  return chapter.concepts
    .map((c) => ({ id: c.id, name: c.name, mastery: mastery[c.id] ?? 0 }))
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, count);
}

/** Every test passed, but the code breaks one of the mission's rules. */
const isHeld = (judged: MissionJudgement): boolean => judged.testsPassed && !judged.passed;

interface Word {
  id: number;
  text: string;
}

function BattleView({ node, mission }: { node: BossNode; mission: Mission }) {
  const store = useGameStore();
  const reducedMotion = useReducedMotion();
  // With motion on, the win's level-up waits for the boss's fall (released with the lock, below).
  const battle = useBattle(node.id, { holdLevelUpOnWin: !reducedMotion });
  const { state, boss, lastEvents, releaseLevelUp } = battle;
  const [prefs] = usePrefs();
  const playerName = useGame((s) => s.save?.player.name) ?? '';
  const faction = useGame((s) => s.save?.player.faction) ?? null;
  const cosmetics = useGame((s) => s.save?.player.cosmetics) ?? NO_COSMETICS;
  const mastery = useGame((s) => s.save?.progress.mastery);
  const { state: compiler, percent, runner, noteResponse } = useCompiler();
  const run = useRun(runner, noteResponse);

  // The cast's code is a draft like a map mission's: it outlasts a fight that is left and fought again.
  const [code, setCode] = useDraft(mission.id, mission.starter);
  // The last cast that missed or was held: its grading stays on the page until the next cast or a new fight.
  const [missed, setMissed] = useState<{ response: RunResponse; judged: MissionJudgement } | null>(null);
  // The question stays open after it is answered, until "전투로" puts it away.
  const [putAway, setPutAway] = useState<object | null>(null);
  const [words, setWords] = useState<Word[]>([]);
  // Each question gets its own QuestionView (its answer state belongs to that one question).
  const questionKeys = useRef({ next: 0, of: new WeakMap<object, number>() });
  const questionKey = (question: object): number => {
    const keys = questionKeys.current;
    let key = keys.of.get(question);
    if (key === undefined) {
      key = keys.next++;
      keys.of.set(question, key);
    }
    return key;
  };

  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const questionOpen = battle.question !== null && battle.question !== putAway;

  // --- The stage -------------------------------------------------------------------------------
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLCanvasElement>(null);
  const heroBody = useMemo(() => heroFigure(faction, cosmetics), [faction, cosmetics]);
  const bossBody = useMemo(() => bossFigure(boss.id), [boss.id]);
  const bossActor = bossBody.frames.stand;
  const scene = useRef<Scene>(emptyScene());
  const motion = useRef(reducedMotion);
  useEffect(() => {
    motion.current = reducedMotion;
  }, [reducedMotion]);

  const heroTrail = packColor(FACTION_RAMPS[faction ?? 'mudang'][1] ?? BOSS_TRAIL);
  const drawActors = (frame: Frame, now: number): void => {
    const s = scene.current;
    const opts = { floorY: groundY, reducedMotion: motion.current };
    drawMotes(frame, now, opts.reducedMotion);
    const hero: Fighter = { ...s.hero, figure: heroBody, spot: heroX, trail: heroTrail, beat: 0 };
    const foe: Fighter = { ...s.boss, figure: bossBody, spot: bossX, trail: packColor(BOSS_TRAIL), beat: BOSS_BEAT_S };
    // Whoever is out of its own spot is in front, so the blow is never behind the body it lands on.
    const order = s.boss.doing.act === 'claw' ? [hero, foe] : [foe, hero];
    for (const f of order) {
      if (f === foe && s.bossGone.some((h) => h.actorAlpha() === 0)) continue;
      drawFighter(frame, f, now, opts);
    }
  };
  const { pixels: background, glow } = stagePicture();
  const stage = usePixelStage(canvasRef, { background, reducedMotion, drawActors, glow: { canvasRef: glowRef, picture: glow } });
  // On guard while a question is open, the weapon up while the code is written (design §8).
  const stance: Stance = state.phase === 'casting' ? 'cast' : questionOpen ? 'ready' : 'idle';
  useEffect(() => {
    const { hero } = scene.current;
    hero.doing = { ...hero.doing, stance };
  }, [stance]);

  // Timers for later cues, the flash and the words; all cancelled when the screen goes.
  const timers = useRef(new Set<number>());
  const later = useCallback((ms: number, fn: () => void): void => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  }, []);
  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const id of pending) window.clearTimeout(id);
      pending.clear();
    };
  }, []);

  // Each new set of events plays once: cues now or later, words over the canvas.
  const nextWord = useRef(0);
  useEffect(() => {
    if (lastEvents.length === 0) return;
    const s = scene.current;
    if (endsCast(lastEvents)) {
      for (const { handle } of s.casting) handle.stop();
      s.casting = [];
    }
    const plan = cuesFor(lastEvents, { reducedMotion: motion.current, bossActor, faction, bossId: boss.id });
    const act = (m: Move): void => {
      const body = s[m.who];
      body.doing = { ...body.doing, act: m.act, since: stage.now };
      // The flash is a white-out of the sprite: off with reduced motion (design §6.6).
      if ((m.act === 'hurt' || m.act === 'smitten') && !motion.current) {
        body.flash = true;
        later(FLASH_MS, () => {
          body.flash = false;
        });
      }
    };
    for (const m of plan.moves) {
      if (m.atMs === 0) act(m);
      else later(m.atMs, () => act(m));
      // Just before the blow's effects: a body that slow frames left behind catches up.
      if (contactOf(m.act) === 0 || motion.current) continue;
      later(m.atMs + contactOf(m.act), () => {
        const body = s[m.who];
        if (body.doing.act === m.act) body.doing = atBlow(body.doing, stage.now);
      });
    }
    const play = (c: Cue): void => {
      const handle = stage.play(c.fx, c.opts);
      if (c.role === 'casting') s.casting.push({ handle, light: c.opts.light ?? 1 });
      if (c.opts.actor === bossActor) s.bossGone.push(handle);
    };
    for (const c of plan.cues) {
      if (c.atMs === 0) play(c);
      else later(c.atMs, () => play(c));
    }
    for (const o of plan.overlays) {
      const show = (): void => {
        const word = { id: nextWord.current++, text: o.text };
        setWords((all) => [...all, word]);
        later(WORD_MS, () => setWords((all) => all.filter((w) => w !== word)));
      };
      if (o.atMs === 0) show();
      else later(o.atMs, show);
    }
  }, [lastEvents, stage, bossActor, faction, boss.id, later]);

  // The actions wait while the effects play; the result comes after them.
  const { lockMs, lands } = useMemo(() => {
    const plan = cuesFor(lastEvents, { reducedMotion, bossActor, faction, bossId: boss.id });
    return { lockMs: plan.lockMs, lands: landsAt(plan.cues) };
  }, [lastEvents, reducedMotion, bossActor, faction, boss.id]);
  // The gauges drop as the damage number rises, not when the answer is given.
  const heroLife = useLanded(state.playerHp, lastEvents, lands.hero);
  const bossLife = useLanded(state.bossHp, lastEvents, lands.boss);
  const [lockOver, setLockOver] = useState<readonly BattleEvent[]>(NO_EVENTS);
  // Events that came without a lock are over: turning reduced motion off later must not lock for them.
  if (lockMs === 0 && lockOver !== lastEvents) setLockOver(lastEvents);
  const locked = lockMs > 0 && lockOver !== lastEvents;
  useEffect(() => {
    if (lockMs === 0) return;
    const events = lastEvents;
    const id = window.setTimeout(() => setLockOver(events), lockMs);
    return () => window.clearTimeout(id);
  }, [lastEvents, lockMs]);
  // The same timer lets a held level-up show: after the commit that mounts the victory banner, so the
  // dialog opens over the banner and hands focus to its "지도로" when it closes.
  useEffect(() => {
    if (!locked) releaseLevelUp();
  }, [locked, releaseLevelUp]);

  // --- Actions ---------------------------------------------------------------------------------
  const running = run.state.status === 'running';
  const compilerReason = compiler.status === 'ready' ? null : NO_COMPILER;
  const codeProblem = limitProblem(code);

  const cast = async (): Promise<void> => {
    if (compiler.status !== 'ready' || codeProblem !== null) return;
    // The cast's second stage: the charge glows full while the code compiles (design §8).
    for (const { handle } of scene.current.casting) handle.setLight(1);
    const resp = await run.start('submit', missionRunRequest(mission, code));
    if (resp === null || !mounted.current) return;
    const total = mission.tests.length;
    const judged = judgeMission(resp, mission, code);
    const passing = resp.compile.ok ? resp.results.filter((r) => r.passed === true).length : 0;
    setMissed(judged.passed ? null : { response: resp, judged });
    // Right output by another way than the prompt asks is held, not missed: a miss costs half the hero's health.
    if (isHeld(judged)) {
      for (const { handle, light } of scene.current.casting) handle.setLight(light);
      return;
    }
    battle.finisherResult(judged.passed, `테스트 ${passing}/${total}개 통과.`);
  };

  const cancelCast = (): void => {
    // Forget the run, never abort it (R9b): the compiler worker would have to load again.
    run.cancel();
    // A held cast is over with it; a miss stays on the page, since it cost something.
    if (missed !== null && isHeld(missed.judged)) setMissed(null);
    battle.cancelCast();
  };

  const restart = (): void => {
    stage.stopAll();
    scene.current = emptyScene();
    setWords([]);
    setMissed(null);
    setPutAway(null);
    battle.restart();
  };

  const toMap = (): void => store.go({ name: 'map' });
  const { bundle } = store.context();
  const chapter = bundle.chapters.find((c) => c.nodes.some((n) => n.id === node.id));

  // The open question's code is set at a size that shows its widest line whole (battle.css).
  const codeCols = questionOpen && battle.question !== null ? codeColumns(variantOf(battle.question.template, battle.question.item)) : 0;

  let panel;
  if (questionOpen && battle.question !== null) {
    const question = battle.question;
    panel = (
      <QuestionView
        key={questionKey(question)}
        template={question.template}
        item={question.item}
        onAnswered={({ correct }) => battle.answer(correct)}
        onNext={() => setPutAway(question)}
        nextLabel="전투로"
        wrongText={WRONG}
        announceVerdict={false}
      />
    );
  } else if (state.phase === 'victory' && !locked) {
    const ending = chapter?.epilogue === undefined ? undefined : () => store.go({ name: 'epilogue', chapterId: chapter.id });
    panel = <VictoryBanner boss={boss} reward={battle.reward} onEnding={ending} onMap={toMap} />;
  } else if (state.phase === 'defeat' && !locked) {
    panel = (
      <DefeatPanel
        weak={weakestConcepts(chapter, mastery ?? {}, 2)}
        onReview={() => store.go({ name: 'review' })}
        onRetry={restart}
      />
    );
  } else if (state.phase === 'casting') {
    panel = (
      <FinisherPanel
        mission={mission}
        code={code}
        onCodeChange={setCode}
        diagnostics={missed?.response.compile.diagnostics ?? NO_DIAGNOSTICS}
        fontPx={prefs.editorFontPx}
        compilerReason={runDisabledReason(compiler, percent)}
        running={running}
        codeProblem={codeProblem}
        notice={run.state.error ?? (missed !== null && !running && isHeld(missed.judged) ? HELD : null)}
        onCast={() => void cast()}
        onCancel={cancelCast}
      />
    );
  } else {
    panel = (
      <ActionPanel
        focus={state.focus}
        finisherCost={state.config.finisherCost}
        hitDamage={state.config.hitDamage}
        finisherDamage={state.config.finisherDamage}
        focusPerHit={state.config.focusPerHit}
        compilerReason={compilerReason}
        locked={locked}
        onAttack={battle.attack}
        onFinisher={battle.finisher}
      />
    );
  }

  return (
    <>
      <TopBar title={node.title} onBack={{ label: state.phase === 'victory' ? '지도로' : '물러나기', onClick: toMap }}>
        {state.phase === 'victory' ? null : <p className="battle-promise">져도 진행도는 그대로 남습니다.</p>}
      </TopBar>
      {/* data-phase: while casting, the step page keeps room for the finisher's editor (battle.css). */}
      <div className="battle" data-phase={state.phase} style={{ '--code-cols': codeCols } as CSSProperties}>
        <div className="battle__main">
          <div className="plate battle-stage">
            <div className="battle-stage__screen">
              <canvas ref={canvasRef} className="battle-stage__canvas" aria-hidden="true" />
              <canvas ref={glowRef} className="battle-stage__glow" aria-hidden="true" />
              <BattleHud
                playerName={playerName}
                bossName={boss.name}
                hero={{ ...heroLife, max: state.config.playerHp }}
                boss={{ ...bossLife, max: state.config.bossHp }}
                focus={{ value: state.focus, max: state.config.focusMax }}
              />
              <div className="battle-fx" data-motion={reducedMotion ? 'reduce' : 'full'} aria-hidden="true">
                {words.map((w) => (
                  <span key={w.id} className="battle-fx__word">
                    {w.text}
                  </span>
                ))}
              </div>
              <p role="status" className="battle-casting" data-motion={reducedMotion ? 'reduce' : 'full'}>
                {running && (
                  <>
                    <span className="battle-casting__bar" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                    {COMPILING}
                  </>
                )}
              </p>
            </div>
          </div>
          <BattleLog lines={battle.log} />
        </div>
        <div className="battle__side">
          <div className="page battle-side">{panel}</div>
          {/* The last cast that missed or was held, graded, while the fight goes on. */}
          {missed !== null && (state.phase === 'choose' || state.phase === 'casting') && !questionOpen && (
            <TestResults
              tests={mission.tests}
              response={missed.response}
              rules={mission.rules}
              unmet={missed.judged.unmet}
              running={running}
            />
          )}
        </div>
      </div>
    </>
  );
}

/**
 * The chapter boss (design §7 Battle). A 320 x 180 pixel stage on a plate, its numbers and words in the
 * DOM over it, and the log under it; the actions at the right. A basic attack is one question judged the
 * moment it is answered; the finisher spends focus on the boss's coding mission, cast through the
 * compiler (never aborted; a cancel forgets the run and gives the focus back). Each step's events play
 * as pixelfx effects with the host's hit-stops; the actions wait for them, and the victory banner or the
 * defeat notice comes after them. A boss node that is locked, or a boss or mission missing from the
 * bundle: `LockedNotice`.
 */
export function BattleScreen({ nodeId }: { nodeId: NodeId }) {
  const node = useOpenNode(nodeId, 'boss');
  const { bundle } = useGameStore().context();
  const boss = node !== null && Object.hasOwn(bundle.bosses, node.bossId) ? bundle.bosses[node.bossId] : undefined;
  const mission =
    boss !== undefined && Object.hasOwn(bundle.missions, boss.finisherMissionId)
      ? bundle.missions[boss.finisherMissionId]
      : undefined;
  return node === null || mission === undefined ? <LockedNotice /> : <BattleView node={node} mission={mission} />;
}
