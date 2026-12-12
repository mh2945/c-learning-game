import type { CodeRunner, RunRequest, RunResponse } from '@clg/core';
import { useCallback, useEffect, useRef, useState } from 'react';

export type RunKind = 'input' | 'submit';

export interface RunState {
  status: 'idle' | 'running' | 'done' | 'error';
  kind: RunKind | null;
  response: RunResponse | null;
  error: string | null;
}

export interface RunApi {
  state: RunState;
  /**
   * Runs `req` and resolves to its response. Resolves to null without running while this hook's
   * previous run is still in flight, and null when the run fails or is forgotten (cancel, unmount).
   * `onSettled` gets the response even when the run was forgotten, for what must be recorded anyway.
   */
  start(kind: RunKind, req: RunRequest, onSettled?: (resp: RunResponse) => void): Promise<RunResponse | null>;
  /** Forgets the run in flight: back to idle, its response dropped. The runner still finishes it. */
  cancel(): void;
}

const RUN_FAILED = '실행하지 못했습니다. 다시 시도하십시오.';
const IDLE: RunState = { status: 'idle', kind: null, response: null, error: null };

/**
 * One run at a time against `runner`, never aborted: aborting a compile kills the compiler worker and
 * the next run would load it all over again. Each run takes a generation number; a cancel or an
 * unmount moves the generation on, so a response that arrives afterwards changes nothing. Every
 * response, shown or not, still goes to `onResponse` (the compiler's `noteResponse`).
 */
export function useRun(runner: CodeRunner, onResponse?: (resp: RunResponse) => void): RunApi {
  const [state, setState] = useState<RunState>(IDLE);
  const generation = useRef(0);
  // The generation of the run in flight, or null when none is.
  const inFlight = useRef<number | null>(null);
  const report = useRef(onResponse);
  useEffect(() => {
    report.current = onResponse;
  }, [onResponse]);

  useEffect(
    () => () => {
      generation.current += 1;
      inFlight.current = null;
    },
    [],
  );

  const start = useCallback(
    async (kind: RunKind, req: RunRequest, onSettled?: (resp: RunResponse) => void): Promise<RunResponse | null> => {
      if (inFlight.current !== null) return null;
      const id = ++generation.current;
      inFlight.current = id;
      setState({ status: 'running', kind, response: null, error: null });
      let response: RunResponse | null = null;
      try {
        response = await runner.run(req);
      } catch {
        // Handled below: a failed run has no response.
      }
      if (inFlight.current === id) inFlight.current = null;
      if (response !== null) {
        report.current?.(response);
        onSettled?.(response);
      }
      if (id !== generation.current) return null;
      setState(
        response === null
          ? { status: 'error', kind, response: null, error: RUN_FAILED }
          : { status: 'done', kind, response, error: null },
      );
      return response;
    },
    [runner],
  );

  const cancel = useCallback(() => {
    generation.current += 1;
    inFlight.current = null;
    setState(IDLE);
  }, []);

  return { state, start, cancel };
}
