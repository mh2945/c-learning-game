import type { RunnerHealth } from '@clg/core';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { isCompilerFailure } from '@clg/runner/browser';
import {
  FAKE_COMPILER,
  FakeRunner,
  compileFailure,
  compileTimedOut,
  compilerLost,
  okResponse,
} from '../test/fake-runner.ts';
import {
  COMPILER_TEXT,
  CompilerProvider,
  runDisabledReason,
  useCompiler,
  type CompilerState,
} from './CompilerProvider.tsx';

const READY: CompilerState = { status: 'ready', compiler: FAKE_COMPILER };
const FAILED_HEALTH: RunnerHealth = { ok: false, compiler: null };
const OK_HEALTH: RunnerHealth = { ok: true, compiler: FAKE_COMPILER };

// `reactStrictMode` puts StrictMode at the root, as main.tsx does. (React 19 double-mounts only a newly
// placed subtree that is already inside StrictMode, so a StrictMode inside the wrapper would not.)
function renderCompiler(runner: FakeRunner, reactStrictMode = false) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <CompilerProvider runner={runner}>{children}</CompilerProvider>
  );
  return renderHook(() => useCompiler(), { wrapper, reactStrictMode });
}

function heldHealth(): { promise: Promise<RunnerHealth>; resolve(h: RunnerHealth): void } {
  let resolve!: (h: RunnerHealth) => void;
  const promise = new Promise<RunnerHealth>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

const lineZero = (message: string) => compileFailure([{ line: 0, column: 0, severity: 'error', message }]);

describe('CompilerProvider', () => {
  it('loads the compiler on mount and reports it ready', async () => {
    const runner = new FakeRunner();
    const health = vi.spyOn(runner, 'health');
    const { result } = renderCompiler(runner);
    expect(result.current.state).toEqual({ status: 'loading' });
    expect(result.current.runner).toBe(runner);
    await waitFor(() => expect(result.current.state).toEqual(READY));
    expect(health).toHaveBeenCalledTimes(1);
  });

  it('reports a failed load and loads again on retry', async () => {
    const runner = new FakeRunner();
    runner.setHealth(FAILED_HEALTH);
    const { result } = renderCompiler(runner);
    await waitFor(() => expect(result.current.state).toEqual({ status: 'failed' }));

    runner.setHealth(OK_HEALTH);
    act(() => result.current.retry());
    expect(result.current.state).toEqual({ status: 'loading' });
    await waitFor(() => expect(result.current.state).toEqual(READY));
  });

  it('says how much of the compiler has been downloaded, only while it loads', async () => {
    const runner = new FakeRunner();
    const held = heldHealth();
    vi.spyOn(runner, 'health').mockImplementationOnce((opts) => {
      opts?.onProgress?.(0.099);
      return held.promise;
    });
    const { result } = renderCompiler(runner);
    // Whole percents, never more than there is.
    expect(result.current.percent).toBe(9);
    expect(result.current.state).toEqual({ status: 'loading' });
    await act(async () => held.resolve(OK_HEALTH));
    expect(result.current.state).toEqual(READY);
    expect(result.current.percent).toBeNull();
  });

  it('starts a retry without the percent of the load before it', async () => {
    const runner = new FakeRunner();
    const first = heldHealth();
    let tellFirst: ((fraction: number) => void) | undefined;
    vi.spyOn(runner, 'health').mockImplementationOnce((opts) => {
      tellFirst = opts?.onProgress;
      return first.promise;
    });
    const { result } = renderCompiler(runner);
    act(() => tellFirst?.(0.5));
    expect(result.current.percent).toBe(50);
    await act(async () => first.resolve(FAILED_HEALTH));
    expect(result.current.percent).toBeNull();

    runner.setHealth('never');
    act(() => result.current.retry());
    expect(result.current.percent).toBeNull();
    // News for the load that failed is no news for this one.
    act(() => tellFirst?.(0.6));
    expect(result.current.percent).toBeNull();
    act(() => runner.download(0.25));
    expect(result.current.percent).toBe(25);
  });

  it('treats a rejected health check as a failed load', async () => {
    const runner = new FakeRunner();
    vi.spyOn(runner, 'health').mockRejectedValue(new Error('worker died'));
    const { result } = renderCompiler(runner);
    await waitFor(() => expect(result.current.state).toEqual({ status: 'failed' }));
  });

  it('reloads after a response that the runner marks as a lost compiler worker', async () => {
    const runner = new FakeRunner();
    const health = vi.spyOn(runner, 'health');
    const { result } = renderCompiler(runner);
    await waitFor(() => expect(result.current.state).toEqual(READY));
    expect(isCompilerFailure(compileTimedOut())).toBe(true);
    expect(isCompilerFailure(compilerLost())).toBe(true);

    act(() => result.current.noteResponse(compileTimedOut()));
    expect(result.current.state).toEqual({ status: 'loading' });
    expect(health).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(result.current.state).toEqual(READY));

    act(() => result.current.noteResponse(compilerLost()));
    expect(result.current.state).toEqual({ status: 'loading' });
    expect(health).toHaveBeenCalledTimes(3);
    await waitFor(() => expect(result.current.state).toEqual(READY));
  });

  it('leaves the state alone for ordinary compile errors and good runs', async () => {
    const runner = new FakeRunner();
    const health = vi.spyOn(runner, 'health');
    const { result } = renderCompiler(runner);
    await waitFor(() => expect(result.current.state).toEqual(READY));

    const before = result.current;
    act(() => {
      result.current.noteResponse(
        compileFailure([{ line: 3, column: 5, severity: 'error', message: '컴파일이 안 되는 줄입니다' }]),
      );
      result.current.noteResponse(lineZero('undefined symbol: main'));
      result.current.noteResponse(okResponse(['hi\n']));
    });
    expect(result.current.state).toEqual(READY);
    expect(result.current).toBe(before);
    expect(health).toHaveBeenCalledTimes(1);
  });

  it('drops a health result that arrives after unmount, without a warning', async () => {
    const runner = new FakeRunner();
    const held = heldHealth();
    vi.spyOn(runner, 'health').mockReturnValue(held.promise);
    const errors = vi.spyOn(console, 'error');
    const { result, unmount } = renderCompiler(runner);
    expect(result.current.state).toEqual({ status: 'loading' });
    unmount();
    held.resolve(OK_HEALTH);
    await held.promise;
    await Promise.resolve();
    expect(result.current.state).toEqual({ status: 'loading' });
    expect(errors).not.toHaveBeenCalled();
  });

  it('ignores a health result that a retry superseded', async () => {
    const runner = new FakeRunner();
    const first = heldHealth();
    const second = heldHealth();
    vi.spyOn(runner, 'health').mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result } = renderCompiler(runner);
    act(() => result.current.retry());
    second.resolve(OK_HEALTH);
    await waitFor(() => expect(result.current.state).toEqual(READY));
    await act(async () => {
      first.resolve(FAILED_HEALTH);
      await first.promise;
    });
    expect(result.current.state).toEqual(READY);
  });

  it('survives the StrictMode double mount: the discarded mount cannot overwrite the state', async () => {
    const runner = new FakeRunner();
    const first = heldHealth();
    const second = heldHealth();
    const health = vi.spyOn(runner, 'health').mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result } = renderCompiler(runner, true);
    expect(health).toHaveBeenCalledTimes(2);
    second.resolve(OK_HEALTH);
    await waitFor(() => expect(result.current.state).toEqual(READY));
    await act(async () => {
      first.resolve(FAILED_HEALTH);
      await first.promise;
    });
    expect(result.current.state).toEqual(READY);
  });
});

describe('runDisabledReason', () => {
  it('explains why a run cannot start, or returns null when it can', () => {
    expect(runDisabledReason(READY)).toBeNull();
    expect(runDisabledReason({ status: 'loading' })).toBe('컴파일러 준비 중이라 아직 실행할 수 없습니다.');
    expect(runDisabledReason({ status: 'loading' }, 43)).toBe('컴파일러 준비 중(43%)이라 아직 실행할 수 없습니다.');
    expect(runDisabledReason({ status: 'failed' })).toBe('컴파일러를 불러오지 못해 실행할 수 없습니다.');
  });

  it('keeps the fixed compiler messages', () => {
    expect(COMPILER_TEXT).toEqual({
      loading: '컴파일러 준비 중',
      loadingDetail: '레슨과 퀴즈는 지금 바로 할 수 있습니다.',
      ready: '컴파일러 준비 완료',
      failed: '컴파일러를 불러오지 못했습니다.',
      failedDetail: '코딩 미션만 잠기고 레슨, 퀴즈, 복습은 그대로 할 수 있습니다.',
      retry: '다시 시도',
      notReady: '컴파일러 준비 중이라 아직 실행할 수 없습니다.',
      unavailable: '컴파일러를 불러오지 못해 실행할 수 없습니다.',
    });
  });
});
