import {
  judgeMission,
  type BattleEvent,
  type Chapter,
  type MapNode,
  type Mission,
  type NodeId,
  type RunResponse,
} from '@clg/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePrefs } from '../../app/AppProviders.tsx';
import { LockedNotice } from '../../app/LockedNotice.tsx';
import { TopBar } from '../../app/TopBar.tsx';
import { useOpenNode } from '../../app/useOpenNode.ts';
import { useReducedMotion } from '../../app/useReducedMotion.ts';
import { bossSprite, heroSprite } from '../../art/sprites.ts';
import { STAGE_LAYOUT, cuesFor, endsCast, hitsBoss, type Cue } from '../../battle/choreography.ts';
import { useBattle } from '../../battle/useBattle.ts';
import { paintStage } from '../../battle/stage-bg.ts';
import { actorFromSprite, drawActorPixels, packColor, type PixelActor } from '../../fx/actor.ts';
import { NO_DIAGNOSTICS } from '../../editor/diagnostics.ts';
import type { Frame } from '../../fx/pixelfx.ts';
import type { FxHandle } from '../../fx/stage.ts';
import { usePixelStage } from '../../fx/usePixelStage.ts';
import { QuestionView } from '../../quiz/QuestionView.tsx';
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

const { width: WIDTH, height: HEIGHT, groundY, heroX, bossX } = STAGE_LAYOUT;
/** Painted once for every battle. */
const STAGE_BG = paintStage(WIDTH, HEIGHT);
/** A 1px rim that lifts the sprites' ink outlines off the dark stage (as in the level-up). */
const RIM = packColor('#4A5366');
/** How long the boss shows the seal-red flash when a blow lands (two frames or so). */
const FLASH_MS = 100;
/** How long a word stays over the canvas. */
const WORD_MS = 1200;
/** How far the boss lunges at the hero with its claw: to the claw's own spot, 58 px from the hero. */
const LUNGE_PX = 60;
/** With reduced motion the lunge is a short step (design §8). */
const LUNGE_PX_REDUCED = 16;
/** The compiling notice over the canvas while a cast runs (design §7). */
const COMPILING = '운기 중: 코드를 컴파일하고 있습니다';
const NO_COMPILER = '컴파일러가 없어 기본 공격만 할 수 있습니다.';
const WRONG = '오답입니다.';
const NO_COSMETICS: readonly string[] = [];
const NO_EVENTS: readonly BattleEvent[] = [];

/** The handles the stage's drawing reads every frame. */
interface Scene {
  /** The cast's looping effects, stopped when the cast ends. */
  casting: FxHandle[];
  /** Effects that wrap the boss (its disintegration): the boss is hidden while one wants it gone. */
  bossGone: FxHandle[];
  /** The boss's claw attacks: it lunges while one plays. */
  lunges: FxHandle[];
  /** The boss shows the seal-red flash. */
  flash: boolean;
}

const emptyScene = (): Scene => ({ casting: [], bossGone: [], lunges: [], flash: false });

/** The lunge's offset for a claw at effect time `t`: out fast, hold through the rake, back. */
function lungeAt(t: number, reach: number): number {
  const k = t < 0.08 ? 1 - (1 - t / 0.08) ** 3 : t < 0.45 ? 1 : t < 0.75 ? 1 - (t - 0.45) / 0.3 : 0;
  return -Math.round(reach * k);
}

/** The boss in one colour: its outline dark seal, the rest light seal. */
function flashActorOf(actor: PixelActor): PixelActor {
  const dark = packColor('#4A1410');
  const light = packColor('#FF7A6B');
  const outline = packColor('#1F2430');
  return { ...actor, pixels: actor.pixels.map((c) => (c === 0 ? 0 : c === outline ? dark : light)) };
}

/** The chapter's concepts with the lowest mastery, lowest first (ties in chapter order). */
function weakestConcepts(chapter: Chapter | undefined, mastery: Readonly<Record<string, number>>, count: number): WeakConcept[] {
  if (chapter === undefined) return [];
  return chapter.concepts
    .map((c) => ({ id: c.id, name: c.name, mastery: mastery[c.id] ?? 0 }))
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, count);
}

/** Damage to the hero and to the boss in these events (for the gauge cells that go out). */
function damageIn(events: readonly BattleEvent[]): { hero: number; boss: number } {
  let hero = 0;
  let boss = 0;
  for (const e of events) {
    if (e.type === 'bossAttack') hero += e.damage;
    if (e.type === 'hit' || e.type === 'crit' || e.type === 'finisherHit') boss += e.damage;
  }
  return { hero, boss };
}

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
  const { state: compiler, runner, noteResponse } = useCompiler();
  const run = useRun(runner, noteResponse);

  // The cast's code is a draft like a map mission's: it outlasts a fight that is left and fought again.
  const [code, setCode] = useDraft(mission.id, mission.starter);
  // The last cast that missed: its grading stays on the page until the next cast or a new fight.
  const [missed, setMissed] = useState<RunResponse | null>(null);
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

  // --- The stage -------------------------------------------------------------------------------
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroActor = useMemo(() => {
    const { rows, pal } = heroSprite(faction, cosmetics);
    return actorFromSprite(rows, pal);
  }, [faction, cosmetics]);
  const bossActor = useMemo(() => {
    const { rows, pal } = bossSprite(boss.id);
    return actorFromSprite(rows, pal);
  }, [boss.id]);
  const bossFlash = useMemo(() => flashActorOf(bossActor), [bossActor]);
  const scene = useRef<Scene>(emptyScene());
  const motion = useRef(reducedMotion);
  useEffect(() => {
    motion.current = reducedMotion;
  }, [reducedMotion]);

  const drawActors = (frame: Frame): void => {
    const s = scene.current;
    drawActorPixels(frame, heroActor, heroX, groundY, { outline: RIM });
    if (s.bossGone.some((h) => h.actorAlpha() === 0)) return;
    s.lunges = s.lunges.filter((h) => !h.done());
    const claw = s.lunges[s.lunges.length - 1];
    const dx = claw === undefined ? 0 : lungeAt(claw.t, motion.current ? LUNGE_PX_REDUCED : LUNGE_PX);
    drawActorPixels(frame, s.flash ? bossFlash : bossActor, bossX + dx, groundY, { outline: RIM });
  };
  const stage = usePixelStage(canvasRef, { background: STAGE_BG, reducedMotion, drawActors });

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
      for (const h of s.casting) h.stop();
      s.casting = [];
    }
    const plan = cuesFor(lastEvents, { reducedMotion: motion.current, bossActor, faction });
    const play = (c: Cue): void => {
      const handle = stage.play(c.fx, c.opts);
      if (c.role === 'casting') s.casting.push(handle);
      if (c.opts.actor === bossActor) s.bossGone.push(handle);
      if (c.fx === 'claw-swipe') s.lunges.push(handle);
      // The flash is a white-out of the sprite: off with reduced motion (design §6.6).
      if (hitsBoss(c) && !motion.current) {
        s.flash = true;
        later(FLASH_MS, () => {
          s.flash = false;
        });
      }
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
  }, [lastEvents, stage, bossActor, later]);

  // The actions wait while the effects play; the result comes after them.
  const lockMs = useMemo(() => cuesFor(lastEvents, { reducedMotion, bossActor, faction }).lockMs, [lastEvents, reducedMotion, bossActor, faction]);
  const [lockOver, setLockOver] = useState<readonly BattleEvent[]>(NO_EVENTS);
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
    for (const h of scene.current.casting) h.setLight(1);
    const resp = await run.start('submit', missionRunRequest(mission, code));
    if (resp === null || !mounted.current) return;
    const total = mission.tests.length;
    const { passed } = judgeMission(resp, total);
    const passing = resp.compile.ok ? resp.results.filter((r) => r.passed === true).length : 0;
    setMissed(passed ? null : resp);
    battle.finisherResult(passed, `테스트 ${passing}/${total}개 통과.`);
  };

  const cancelCast = (): void => {
    // Forget the run, never abort it (R9b): the compiler worker would have to load again.
    run.cancel();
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
  const damage = damageIn(lastEvents);
  const questionOpen = battle.question !== null && battle.question !== putAway;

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
    panel = <VictoryBanner boss={boss} reward={battle.reward} onMap={toMap} />;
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
        diagnostics={missed?.compile.diagnostics ?? NO_DIAGNOSTICS}
        fontPx={prefs.editorFontPx}
        compilerReason={runDisabledReason(compiler)}
        running={running}
        codeProblem={codeProblem}
        runError={run.state.error}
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
      {/* data-phase: while casting, the step page widens for the finisher's editor (battle.css). */}
      <div className="battle" data-phase={state.phase}>
        <div className="battle__main">
          <div className="plate battle-stage">
            <div className="battle-stage__screen">
              <canvas ref={canvasRef} className="battle-stage__canvas" aria-hidden="true" />
              <BattleHud
                playerName={playerName}
                bossName={boss.name}
                hero={{ hp: state.playerHp, max: state.config.playerHp, lost: damage.hero }}
                boss={{ hp: state.bossHp, max: state.config.bossHp, lost: damage.boss }}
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
          {/* The last cast that missed, graded, while the fight goes on. */}
          {missed !== null && (state.phase === 'choose' || state.phase === 'casting') && !questionOpen && (
            <TestResults tests={mission.tests} response={missed} running={running} />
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
