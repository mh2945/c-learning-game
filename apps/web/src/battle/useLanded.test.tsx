import type { BattleEvent } from '@clg/core';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useLanded } from './useLanded.ts';

type Props = { hp: number; events: readonly BattleEvent[]; ms: number };
const START: Props = { hp: 100, events: [], ms: 0 };
const hit = (damage: number): BattleEvent[] => [{ type: 'bossAttack', damage }];

function landing() {
  vi.useFakeTimers();
  const hook = renderHook((p: Props) => useLanded(p.hp, p.events, p.ms), { initialProps: START });
  return { show: hook.rerender, now: () => hook.result.current, pass: (ms: number) => act(() => vi.advanceTimersByTime(ms)) };
}

describe('useLanded', () => {
  it('shows the life from before the blow until it lands, then what it took', () => {
    const { show, now, pass } = landing();
    show({ hp: 70, events: hit(30), ms: 300 });
    pass(299);
    expect(now()).toEqual({ hp: 100, lost: 0 });
    pass(1);
    expect(now()).toEqual({ hp: 70, lost: 30 });
  });

  it('takes no more than there was', () => {
    const { show, now } = landing();
    show({ hp: 10, events: hit(90), ms: 0 });
    show({ hp: 0, events: hit(50), ms: 0 });
    expect(now()).toEqual({ hp: 0, lost: 10 });
  });

  it('does not play a landed blow again when its wait changes (reduced motion turned off)', () => {
    const { show, now } = landing();
    const events = hit(30);
    show({ hp: 70, events, ms: 0 });
    show({ hp: 70, events, ms: 300 });
    expect(now()).toEqual({ hp: 70, lost: 30 });
  });

  it('fills up at once for a new fight', () => {
    const { show, now } = landing();
    show({ hp: 0, events: hit(100), ms: 0 });
    show({ hp: 100, events: [], ms: 0 });
    expect(now()).toEqual({ hp: 100, lost: 0 });
  });
});
