import type { MissionId } from './schema/ids.ts';
import type { RunRequest, RunResponse, RunnerHealth } from './schema/run.ts';

// Structural subset of AbortSignal so core needs no DOM or Node types.
export interface AbortSignalLike {
  readonly aborted: boolean;
  addEventListener(type: 'abort', listener: () => void): void;
  removeEventListener(type: 'abort', listener: () => void): void;
}

export interface RunOptions {
  signal?: AbortSignalLike;
}

export interface HealthOptions {
  /** How much of the compiler has been downloaded, from 0 to 1. Never called when there is no download. */
  onProgress?: ((fraction: number) => void) | undefined;
}

export interface CodeRunner {
  run(req: RunRequest, opts?: RunOptions): Promise<RunResponse>;
  health(opts?: HealthOptions): Promise<RunnerHealth>;
}

export interface HintContext {
  missionId: MissionId;
  code: string;
  hintsShown: number;
  lastCompile?: RunResponse['compile'];
}

export interface HintProvider {
  getHint(ctx: HintContext): Promise<string | null>;
}

export interface SaveStore {
  load(): string | null;
  save(raw: string): void;
}

export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };

export function fixedClock(iso: string): Clock {
  return { now: () => new Date(iso) };
}
