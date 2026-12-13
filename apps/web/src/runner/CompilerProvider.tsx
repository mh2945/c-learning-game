import type { CodeRunner, RunResponse, RunnerHealth } from '@clg/core';
import { isCompilerFailure } from '@clg/runner/browser';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export type CompilerState = { status: 'loading' } | { status: 'ready'; compiler: string } | { status: 'failed' };

// RunnerHealth carries no message, so a failure always shows these fixed words.
export const COMPILER_TEXT = {
  loading: '컴파일러 준비 중',
  loadingDetail: '레슨과 퀴즈는 지금 바로 할 수 있습니다.',
  ready: '컴파일러 준비 완료',
  failed: '컴파일러를 불러오지 못했습니다.',
  failedDetail: '코딩 미션만 잠기고 레슨, 퀴즈, 복습은 그대로 할 수 있습니다.',
  retry: '다시 시도',
  notReady: '컴파일러 준비 중이라 아직 실행할 수 없습니다.',
  unavailable: '컴파일러를 불러오지 못해 실행할 수 없습니다.',
} as const;

/** The reason to show next to a disabled run button, or null when runs can start. */
export function runDisabledReason(state: CompilerState, percent: number | null = null): string | null {
  switch (state.status) {
    case 'ready':
      return null;
    case 'loading':
      return percent === null ? COMPILER_TEXT.notReady : `컴파일러 준비 중(${percent}%)이라 아직 실행할 수 없습니다.`;
    case 'failed':
      return COMPILER_TEXT.unavailable;
  }
}

function stateFromHealth(health: RunnerHealth): CompilerState {
  return health.ok ? { status: 'ready', compiler: health.compiler ?? '' } : { status: 'failed' };
}

const LOADING: CompilerState = { status: 'loading' };

export interface CompilerApi {
  state: CompilerState;
  /** How much of the compiler has been downloaded, in whole percents; null when that is not known or over. */
  percent: number | null;
  runner: CodeRunner;
  /** Loads the compiler again (after a failure). */
  retry(): void;
  /** Feed every run response here: a lost compiler worker turns the state back to loading and reloads. */
  noteResponse(resp: RunResponse): void;
}

const CompilerContext = createContext<CompilerApi | null>(null);

/**
 * Loads the compiler on mount with `runner.health()`, so the first real compile does not spend its
 * time limit on the download. The runner comes from main.tsx and is never disposed here: a StrictMode
 * remount must not fetch the compiler a second time.
 */
export function CompilerProvider({ runner, children }: { runner: CodeRunner; children: ReactNode }) {
  const [state, setState] = useState<CompilerState>(LOADING);
  const [percent, setPercent] = useState<number | null>(null);
  // Only the latest check of a mounted provider may set the state: results that arrive after unmount,
  // or after a newer check started (retry, StrictMode's second mount), are dropped.
  const mounted = useRef(false);
  const latestCheck = useRef(0);

  const check = useCallback(() => {
    const id = ++latestCheck.current;
    const current = (): boolean => mounted.current && id === latestCheck.current;
    setState(LOADING);
    setPercent(null);
    const settle = (next: CompilerState): void => {
      if (!current()) return;
      setState(next);
      setPercent(null);
    };
    const onProgress = (fraction: number): void => {
      if (current()) setPercent(Math.floor(100 * fraction));
    };
    void runner.health({ onProgress }).then(
      (health) => settle(stateFromHealth(health)),
      () => settle({ status: 'failed' }),
    );
  }, [runner]);

  useEffect(() => {
    mounted.current = true;
    check();
    return () => {
      mounted.current = false;
    };
  }, [check]);

  const noteResponse = useCallback(
    (resp: RunResponse) => {
      // The compiler worker was lost (stopped after a compile timeout, or crashed): load it again now,
      // so the next compile does not spend its time limit on the download.
      if (isCompilerFailure(resp)) check();
    },
    [check],
  );

  const api = useMemo<CompilerApi>(
    () => ({ state, percent, runner, retry: check, noteResponse }),
    [state, percent, runner, check, noteResponse],
  );
  return <CompilerContext value={api}>{children}</CompilerContext>;
}

export function useCompiler(): CompilerApi {
  const api = useContext(CompilerContext);
  if (api === null) throw new Error('useCompiler must be used inside CompilerProvider');
  return api;
}
