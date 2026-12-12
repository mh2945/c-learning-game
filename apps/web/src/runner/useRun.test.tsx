import type { RunResponse } from '@clg/core';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FakeRunner, okResponse } from '../test/fake-runner.ts';
import { useRun } from './useRun.ts';

const RUN_FAILED = '실행하지 못했습니다. 다시 시도하십시오.';

describe('useRun', () => {
  it('starts idle, then shows the response of a finished run', async () => {
    const runner = new FakeRunner();
    runner.respondWith(okResponse(['hi\n']));
    const { result } = renderHook(() => useRun(runner));
    expect(result.current.state).toStrictEqual({ status: 'idle', kind: null, response: null, error: null });

    let resp: RunResponse | null = null;
    await act(async () => {
      resp = await result.current.start('input', { code: 'int main;', stdin: '3\n' });
    });
    expect(resp).toStrictEqual(okResponse(['hi\n']));
    expect(result.current.state).toStrictEqual({ status: 'done', kind: 'input', response: resp, error: null });
    expect(runner.calls).toStrictEqual([{ req: { code: 'int main;', stdin: '3\n' } }]);
  });

  it('blocks a second run while one is in flight and ignores a late response after leaving', async () => {
    const runner = new FakeRunner();
    const held = runner.deferNext();
    const onResponse = vi.fn();
    const onSettled = vi.fn();
    const consoleError = vi.spyOn(console, 'error');
    const { result, unmount } = renderHook(() => useRun(runner, onResponse));

    let first: Promise<RunResponse | null> = Promise.resolve(null);
    act(() => {
      first = result.current.start('submit', { code: 'a' }, onSettled);
    });
    expect(result.current.state).toStrictEqual({ status: 'running', kind: 'submit', response: null, error: null });

    let second: RunResponse | null = okResponse([]);
    await act(async () => {
      second = await result.current.start('input', { code: 'b' });
    });
    expect(second).toBeNull();
    expect(runner.calls).toHaveLength(1);
    // Nothing is ever aborted: aborting a compile kills the compiler worker.
    expect(runner.calls[0]?.signal).toBeUndefined();
    expect(result.current.state.status).toBe('running');

    unmount();
    const late = okResponse(['late\n']);
    held.resolve(late);
    await expect(first).resolves.toBeNull();
    // The one who started the run still hears how it ended, to record it.
    expect(onSettled).toHaveBeenCalledExactlyOnceWith(late);
    // The compiler still hears about every response, even one nobody shows.
    expect(onResponse).toHaveBeenCalledWith(late);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('reports a rejected run as an error and allows another', async () => {
    const runner = new FakeRunner();
    const run = vi.spyOn(runner, 'run').mockRejectedValueOnce(new Error('worker gone'));
    const { result } = renderHook(() => useRun(runner));

    let resp: RunResponse | null = okResponse([]);
    await act(async () => {
      resp = await result.current.start('submit', { code: 'a' });
    });
    expect(resp).toBeNull();
    expect(result.current.state).toStrictEqual({ status: 'error', kind: 'submit', response: null, error: RUN_FAILED });

    await act(async () => {
      resp = await result.current.start('submit', { code: 'a' });
    });
    expect(run).toHaveBeenCalledTimes(2);
    expect(result.current.state.status).toBe('done');
  });

  it('forgets a cancelled run: back to idle, its late response dropped, and a new run may start', async () => {
    const runner = new FakeRunner();
    const forgotten = runner.deferNext();
    const next = runner.deferNext();
    const onResponse = vi.fn();
    const { result } = renderHook(() => useRun(runner, onResponse));

    let first: Promise<RunResponse | null> = Promise.resolve(null);
    act(() => {
      first = result.current.start('submit', { code: 'a' });
    });
    act(() => result.current.cancel());
    expect(result.current.state).toStrictEqual({ status: 'idle', kind: null, response: null, error: null });

    let second: Promise<RunResponse | null> = Promise.resolve(null);
    act(() => {
      second = result.current.start('submit', { code: 'b' });
    });
    expect(runner.calls).toHaveLength(2);
    expect(runner.calls.every((c) => c.signal === undefined)).toBe(true);

    await act(async () => forgotten.resolve(okResponse(['old\n'])));
    await expect(first).resolves.toBeNull();
    expect(result.current.state.status).toBe('running');
    expect(onResponse).toHaveBeenCalledTimes(1);

    const fresh = okResponse(['new\n']);
    await act(async () => next.resolve(fresh));
    await expect(second).resolves.toBe(fresh);
    expect(result.current.state).toStrictEqual({ status: 'done', kind: 'submit', response: fresh, error: null });
  });
});
