import { describe, it, expect } from 'vitest';
import { startBattle, reduceBattle, DEFAULT_BATTLE_CONFIG, type BattleAction, type BattleEvent, type BattleState } from './battle.ts';

const noCrit = { ...DEFAULT_BATTLE_CONFIG, critChance: 0 };
const run = (s: BattleState, ...actions: BattleAction[]) => {
  const events: BattleEvent[] = [];
  for (const a of actions) { const r = reduceBattle(s, a); s = r.state; events.push(...r.events); }
  return { s, events };
};
const hitTwice: BattleAction[] = [{ type: 'attack' }, { type: 'answer', correct: true }, { type: 'attack' }, { type: 'answer', correct: true }];

describe('battle', () => {
  it('starts in choose with full hp', () => {
    expect(startBattle(noCrit, 1)).toMatchObject({ phase: 'choose', bossHp: 80, playerHp: 100, focus: 0, turn: 0 });
  });
  it('attack -> answer correct deals damage and builds focus', () => {
    const { s, events } = run(startBattle(noCrit, 1), { type: 'attack' }, { type: 'answer', correct: true });
    expect(events).toEqual([{ type: 'questionRequested' }, { type: 'hit', damage: 10 }]);
    expect(s).toMatchObject({ phase: 'choose', bossHp: 70, focus: 1, turn: 1 });
  });
  it('crit doubles damage', () => {
    const { events } = run(startBattle({ ...noCrit, critChance: 1 }, 1), { type: 'attack' }, { type: 'answer', correct: true });
    expect(events[1]).toEqual({ type: 'crit', damage: 20 });
  });
  it('wrong answer triggers boss counterattack', () => {
    const { s, events } = run(startBattle(noCrit, 1), { type: 'attack' }, { type: 'answer', correct: false });
    expect(events.slice(1)).toEqual([{ type: 'miss' }, { type: 'bossAttack', damage: 20 }]);
    expect(s.playerHp).toBe(80);
  });
  it('finisher needs focus, then resolves', () => {
    const base = startBattle(noCrit, 1);
    expect(reduceBattle(base, { type: 'finisher' })).toEqual({ state: base, events: [] });
    const charged = run(base, ...hitTwice).s;
    const { s, events } = run(charged, { type: 'finisher' }, { type: 'finisherResult', passed: true });
    expect(events).toEqual([{ type: 'castStart' }, { type: 'finisherHit', damage: 40 }]);
    expect(s).toMatchObject({ bossHp: 20, focus: 0, phase: 'choose' });
  });
  it('cancelCast refunds focus', () => {
    const charged = run(startBattle(noCrit, 1), ...hitTwice).s;
    const { s, events } = run(charged, { type: 'finisher' }, { type: 'cancelCast' });
    expect(events.at(-1)).toEqual({ type: 'castCancelled' });
    expect(s).toMatchObject({ phase: 'choose', focus: 2 });
  });
  it('victory and defeat end the battle; later actions are ignored', () => {
    const win = run(startBattle({ ...noCrit, bossHp: 10 }, 1), { type: 'attack' }, { type: 'answer', correct: true });
    expect(win.events.at(-1)).toEqual({ type: 'victory' });
    expect(win.s).toMatchObject({ phase: 'victory', bossHp: 0 });
    expect(reduceBattle(win.s, { type: 'attack' }).events).toEqual([]);
    const lose = run(startBattle({ ...noCrit, playerHp: 20 }, 1), { type: 'attack' }, { type: 'answer', correct: false });
    expect(lose.events.at(-1)).toEqual({ type: 'defeat' });
    expect(lose.s.playerHp).toBe(0);
  });
  it('out-of-phase actions (double click) change nothing', () => {
    const s0 = startBattle(noCrit, 1);
    expect(reduceBattle(s0, { type: 'answer', correct: true })).toEqual({ state: s0, events: [] });
    const answering = reduceBattle(s0, { type: 'attack' }).state;
    expect(reduceBattle(answering, { type: 'attack' })).toEqual({ state: answering, events: [] });
    const after = reduceBattle(answering, { type: 'answer', correct: true }).state;
    expect(reduceBattle(after, { type: 'answer', correct: true })).toEqual({ state: after, events: [] });
  });
  it('is deterministic for the same seed and actions', () => {
    const cfg = { ...DEFAULT_BATTLE_CONFIG, critChance: 0.5 };
    const acts: BattleAction[] = Array.from({ length: 6 }, () => [{ type: 'attack' as const }, { type: 'answer' as const, correct: true }]).flat();
    expect(run(startBattle(cfg, 7), ...acts).events).toEqual(run(startBattle(cfg, 7), ...acts).events);
  });
});
