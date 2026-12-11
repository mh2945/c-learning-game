import {
  allNodes,
  applyBossVictory,
  battleConfigFor,
  buildQuizSet,
  createRng,
  DEFAULT_BATTLE_CONFIG,
  levelInfo,
  recordPracticeAnswer,
  reduceBattle,
  startBattle,
  type BattleAction,
  type BattleEvent,
  type BattleState,
  type Boss,
  type ContentBundle,
  type NodeId,
  type QuizItem,
  type QuizTemplate,
  type Reward,
  type Rng,
  type SaveData,
} from '@clg/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameStore } from '../state/GameProvider.tsx';
import { newSeed } from '../util/seed.ts';

export interface BattleQuestion {
  template: QuizTemplate;
  item: QuizItem;
}

export interface BattleApi {
  state: BattleState;
  boss: Boss;
  /** The last question asked; it stays until the next attack (the screen decides when it is put away). */
  question: BattleQuestion | null;
  /** Every line so far, oldest first. */
  log: string[];
  attack(): void;
  answer(correct: boolean): void;
  finisher(): void;
  finisherResult(passed: boolean, summary: string): void;
  cancelCast(): void;
  restart(): void;
  /** The events of the last action that had any (a new array each time). */
  lastEvents: BattleEvent[];
  /** What this battle's win paid: null before a win, and null for a boss beaten before. */
  reward: Reward | null;
  /** Lets a level-up held back by the win show (`holdLevelUpOnWin`). Also done on a restart and on leaving. */
  releaseLevelUp(): void;
}

export interface BattleOptions {
  /**
   * Hold the level-up dialog back from the win until `releaseLevelUp` (the screen plays the boss's fall
   * first). Taken in the action itself, before the win is applied, so the dialog never shows early.
   */
  holdLevelUpOnWin: boolean;
}

interface Fight {
  state: BattleState;
  question: BattleQuestion | null;
  log: string[];
  lastEvents: BattleEvent[];
  reward: Reward | null;
  /** Picks the questions; one per fight, so a restart is a new draw. */
  rng: Rng;
}

/** The boss of a boss node. The screen checks first, so a missing one is a bug. */
function bossOf(bundle: ContentBundle, nodeId: NodeId): Boss {
  const node = allNodes(bundle).find((n) => n.id === nodeId);
  const boss = node?.kind === 'boss' && Object.hasOwn(bundle.bosses, node.bossId) ? bundle.bosses[node.bossId] : undefined;
  if (boss === undefined) throw new Error(`no boss for node ${nodeId}`);
  return boss;
}

function heroLevel(save: SaveData | null): number {
  return save === null ? 1 : levelInfo(save.player.totalXp).level;
}

/** A fresh fight at the hero's level now: its max hp stays what it was when the fight started. */
function newFight(boss: Boss, level: number): Fight {
  return {
    state: startBattle(battleConfigFor(boss, DEFAULT_BATTLE_CONFIG, level), newSeed()),
    question: null,
    log: [],
    lastEvents: [],
    reward: null,
    rng: createRng(newSeed()),
  };
}

/**
 * The battle log line for an event, or null for none. Names and numbers never sit where a Korean
 * particle would have to change with them.
 */
function logLine(event: BattleEvent, boss: Boss, summary: string): string | null {
  switch (event.type) {
    case 'questionRequested':
      return null;
    case 'hit':
      return `정답입니다. ${boss.name}에게 ${event.damage}의 피해를 주었습니다.`;
    case 'crit':
      return `치명타입니다. ${boss.name}에게 ${event.damage}의 피해를 주었습니다.`;
    case 'miss':
      return '오답입니다. 공격이 막혔습니다.';
    case 'bossAttack':
      return `${boss.name}의 반격으로 ${event.damage}의 피해를 입었습니다.`;
    case 'castStart':
      return '필살기를 준비합니다. 코드를 작성하십시오.';
    case 'finisherHit':
      return `필살기가 적중했습니다. ${event.damage}의 피해를 주었습니다.`;
    case 'finisherFail':
      return `필살기가 불발되었습니다. ${summary}`;
    case 'castCancelled':
      return '필살기를 취소했습니다. 집중력을 돌려받았습니다.';
    case 'victory':
      return '전투에서 이겼습니다.';
    case 'defeat':
      return '전투에서 졌습니다. 진행도는 그대로 남습니다.';
  }
}

/**
 * One boss fight for a boss node: core's battle reducer with the boss's config, a fresh seed per fight.
 * A basic attack asks one of the boss's questions (least-seen templates and unseen variants first) and
 * is judged the moment it is answered; the answer is recorded as practice (history and mastery only, no
 * experience and no review card). A win records `applyBossVictory` at once, so leaving during the
 * victory effects loses nothing; a level gained there opens the level-up dialog, held back until
 * `releaseLevelUp` with `holdLevelUpOnWin` (released anyway when the screen goes).
 *
 * The fight lives in a ref as well as in state, so two actions in one tick see each other and the save
 * is written from the action itself, never from inside a state updater.
 */
export function useBattle(nodeId: NodeId, { holdLevelUpOnWin }: BattleOptions): BattleApi {
  const store = useGameStore();
  const boss = useMemo(() => bossOf(store.context().bundle, nodeId), [store, nodeId]);
  const [fight, setFight] = useState(() => newFight(boss, heroLevel(store.getState().save)));
  const current = useRef(fight);

  const commit = useCallback((next: Fight): void => {
    current.current = next;
    setFight(next);
  }, []);

  // The release of the level-up hold a win took, until it is released.
  const levelUpHold = useRef<(() => void) | null>(null);
  const releaseLevelUp = useCallback((): void => {
    const release = levelUpHold.current;
    levelUpHold.current = null;
    release?.();
  }, []);
  // Leaving mid-victory: the dialog shows on the next screen rather than being lost.
  useEffect(() => releaseLevelUp, [releaseLevelUp]);

  /** Runs `action` through the reducer; records a win; logs and keeps the events. An ignored action does nothing. */
  const step = useCallback(
    (action: BattleAction, extra: { summary?: string; question?: BattleQuestion | null } = {}): void => {
      const before = current.current;
      const { state, events } = reduceBattle(before.state, action);
      if (events.length === 0) return;
      let reward = before.reward;
      if (events.some((e) => e.type === 'victory')) {
        // Before the apply: the store tells App of a new level at once, before any effect of the screen.
        if (holdLevelUpOnWin && levelUpHold.current === null) levelUpHold.current = store.holdLevelUp();
        const result = store.apply((s, c) => applyBossVictory(s, c, nodeId));
        reward = result !== null && result.reward.completed.includes(nodeId) ? result.reward : null;
      }
      const lines = events.flatMap((e) => logLine(e, boss, extra.summary ?? '') ?? []);
      commit({
        ...before,
        state,
        question: extra.question === undefined ? before.question : extra.question,
        log: lines.length === 0 ? before.log : [...before.log, ...lines],
        lastEvents: events,
        reward,
      });
    },
    [store, nodeId, boss, commit, holdLevelUpOnWin],
  );

  const attack = useCallback((): void => {
    const before = current.current;
    const save = store.getState().save;
    if (before.state.phase !== 'choose' || save === null) return;
    const { bundle } = store.context();
    const [item] = buildQuizSet(boss.templateIds, 1, bundle.templates, save.progress.quizHistory, before.rng);
    const template = item === undefined ? undefined : bundle.templates[item.templateId];
    // A boss with no question to ask cannot be attacked (content verification rules this out).
    if (item === undefined || template === undefined) return;
    step({ type: 'attack' }, { question: { template, item } });
  }, [store, boss, step]);

  const answer = useCallback(
    (correct: boolean): void => {
      const { state, question } = current.current;
      if (state.phase !== 'answering' || question === null) return;
      store.update((s, c) => recordPracticeAnswer(s, c, question.item, correct));
      step({ type: 'answer', correct });
    },
    [store, step],
  );

  const finisher = useCallback((): void => {
    step({ type: 'finisher' });
  }, [step]);

  const finisherResult = useCallback(
    (passed: boolean, summary: string): void => {
      step({ type: 'finisherResult', passed }, { summary });
    },
    [step],
  );

  const cancelCast = useCallback((): void => {
    step({ type: 'cancelCast' });
  }, [step]);

  const restart = useCallback((): void => {
    releaseLevelUp();
    commit(newFight(boss, heroLevel(store.getState().save)));
  }, [store, boss, commit, releaseLevelUp]);

  return {
    state: fight.state,
    boss,
    question: fight.question,
    log: fight.log,
    attack,
    answer,
    finisher,
    finisherResult,
    cancelCast,
    restart,
    lastEvents: fight.lastEvents,
    reward: fight.reward,
    releaseLevelUp,
  };
}
