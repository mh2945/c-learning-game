import type { CodeRunner, RunResponse, RunnerHealth } from '@clg/core';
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
export function runDisabledReason(state: CompilerState): string | null {
  switch (state.status) {
    case 'ready':
      return null;
    case 'loading':
      return COMPILER_TEXT.notReady;
    case 'failed':
      return COMPILER_TEXT.unavailable;
  }
}

// The runner reports a lost compiler worker (killed after a compile timeout, or crashed) as a line-0
// compile error with one of these prefixes; the next compile reloads it from scratch.
const WORKER_LOST_PREFIXES = ['컴파일이 ', '컴파일러 오류'];

function compilerWorkerLost(resp: RunResponse): boolean {
  return (
    !resp.compile.ok &&
    resp.compile.diagnostics.some(
      (d) => d.line === 0 && WORKER_LOST_PREFIXES.some((prefix) => d.message.startsWith(prefix)),
    )
  );
}

function stateFromHealth(health: RunnerHealth): CompilerState {
  return health.ok ? { status: 'ready', compiler: health.compiler ?? '' } : { status: 'failed' };
}

const LOADING: CompilerState = { status: 'loading' };

export interface CompilerApi {
  state: CompilerState;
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
  // Only the latest check of a mounted provider may set the state: results that arrive after unmount,
  // or after a newer check started (retry, StrictMode's second mount), are dropped.
  const mounted = useRef(false);
  const latestCheck = useRef(0);

  const check = useCallback(() => {
    const id = ++latestCheck.current;
    setState(LOADING);
    const settle = (next: CompilerState): void => {
      if (mounted.current && id === latestCheck.current) setState(next);
    };
    void runner.health().then(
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
      if (compilerWorkerLost(resp)) check();
    },
    [check],
  );

  const api = useMemo<CompilerApi>(
    () => ({ state, runner, retry: check, noteResponse }),
    [state, runner, check, noteResponse],
  );
  return <CompilerContext value={api}>{children}</CompilerContext>;
}

export function useCompiler(): CompilerApi {
  const api = useContext(CompilerContext);
  if (api === null) throw new Error('useCompiler must be used inside CompilerProvider');
  return api;
}
