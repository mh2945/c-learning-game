import { heroMaxHp } from './progression.ts';
import { createRng } from './rng.ts';
import type { Boss } from './schema/content.ts';

export interface BattleConfig {
  bossHp: number;
  bossAttack: number;
  playerHp: number;
  hitDamage: number;
  critChance: number;
  critMultiplier: number;
  focusPerHit: number;
  focusMax: number;
  finisherCost: number;
  finisherDamage: number;
}

export const DEFAULT_BATTLE_CONFIG: Readonly<BattleConfig> = Object.freeze({
  bossHp: 80,
  bossAttack: 20,
  playerHp: 100,
  hitDamage: 10,
  critChance: 0.15,
  critMultiplier: 2,
  focusPerHit: 1,
  focusMax: 3,
  finisherCost: 2,
  finisherDamage: 40,
});

/** Battle config for a content boss: its hp and attack on top of `base`, and the hero's hp for `level`. */
export function battleConfigFor(
  boss: Boss,
  base: Readonly<BattleConfig> = DEFAULT_BATTLE_CONFIG,
  level = 1,
): BattleConfig {
  return { ...base, bossHp: boss.hp, bossAttack: boss.attack, playerHp: heroMaxHp(level) };
}

export type BattlePhase = 'choose' | 'answering' | 'casting' | 'victory' | 'defeat';

export interface BattleState {
  config: BattleConfig;
  phase: BattlePhase;
  bossHp: number;
  playerHp: number;
  focus: number;
  turn: number;
  rngState: number;
}

export type BattleAction =
  | { type: 'attack' }
  | { type: 'answer'; correct: boolean }
  | { type: 'finisher' }
  | { type: 'finisherResult'; passed: boolean }
  | { type: 'cancelCast' };

export type BattleEvent =
  | { type: 'questionRequested' }
  | { type: 'hit'; damage: number }
  | { type: 'crit'; damage: number }
  | { type: 'miss' }
  | { type: 'bossAttack'; damage: number }
  | { type: 'castStart' }
  | { type: 'finisherHit'; damage: number }
  | { type: 'finisherFail' }
  | { type: 'castCancelled' }
  | { type: 'victory' }
  | { type: 'defeat' };

export interface BattleResult {
  state: BattleState;
  events: BattleEvent[];
}

export function startBattle(config: BattleConfig, seed: number): BattleState {
  return {
    config,
    phase: 'choose',
    bossHp: config.bossHp,
    playerHp: config.playerHp,
    focus: 0,
    turn: 0,
    rngState: createRng(seed).state(),
  };
}

/** Applies the end-of-action victory/defeat check and returns the final result. */
function finish(state: BattleState, events: BattleEvent[]): BattleResult {
  if (state.bossHp <= 0) {
    return { state: { ...state, phase: 'victory' }, events: [...events, { type: 'victory' }] };
  }
  if (state.playerHp <= 0) {
    return { state: { ...state, phase: 'defeat' }, events: [...events, { type: 'defeat' }] };
  }
  return { state: { ...state, phase: 'choose' }, events };
}

export function reduceBattle(state: BattleState, action: BattleAction): BattleResult {
  const { config } = state;
  const ignored: BattleResult = { state, events: [] };

  switch (state.phase) {
    case 'choose': {
      if (action.type === 'attack') {
        return { state: { ...state, phase: 'answering' }, events: [{ type: 'questionRequested' }] };
      }
      if (action.type === 'finisher' && state.focus >= config.finisherCost) {
        return {
          state: { ...state, phase: 'casting', focus: state.focus - config.finisherCost },
          events: [{ type: 'castStart' }],
        };
      }
      return ignored;
    }
    case 'answering': {
      if (action.type !== 'answer') return ignored;
      if (action.correct) {
        const rng = createRng(state.rngState);
        const isCrit = rng.next() < config.critChance;
        const damage = isCrit ? Math.round(config.hitDamage * config.critMultiplier) : config.hitDamage;
        return finish(
          {
            ...state,
            bossHp: Math.max(0, state.bossHp - damage),
            focus: Math.min(config.focusMax, state.focus + config.focusPerHit),
            turn: state.turn + 1,
            rngState: rng.state(),
          },
          [{ type: isCrit ? 'crit' : 'hit', damage }],
        );
      }
      return finish(
        {
          ...state,
          playerHp: Math.max(0, state.playerHp - config.bossAttack),
          turn: state.turn + 1,
        },
        [{ type: 'miss' }, { type: 'bossAttack', damage: config.bossAttack }],
      );
    }
    case 'casting': {
      if (action.type === 'cancelCast') {
        return {
          state: { ...state, phase: 'choose', focus: Math.min(config.focusMax, state.focus + config.finisherCost) },
          events: [{ type: 'castCancelled' }],
        };
      }
      if (action.type !== 'finisherResult') return ignored;
      if (action.passed) {
        return finish(
          { ...state, bossHp: Math.max(0, state.bossHp - config.finisherDamage), turn: state.turn + 1 },
          [{ type: 'finisherHit', damage: config.finisherDamage }],
        );
      }
      return finish(
        { ...state, playerHp: Math.max(0, state.playerHp - config.bossAttack), turn: state.turn + 1 },
        [{ type: 'finisherFail' }, { type: 'bossAttack', damage: config.bossAttack }],
      );
    }
    default:
      return ignored;
  }
}
