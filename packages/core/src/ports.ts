import type { MissionId } from './schema/ids.ts';
import type { RunRequest, RunResponse, RunnerHealth } from './schema/run.ts';

export interface CodeRunner {
  run(req: RunRequest): Promise<RunResponse>;
  health(): Promise<RunnerHealth>;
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
