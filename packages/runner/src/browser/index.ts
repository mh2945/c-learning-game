import { WasmCodeRunner, type RunnerLimits } from '../host.ts';
import { browserWorkerPort } from './port.ts';

export type { WasmCodeRunner };
// The page's own entry, so it need not load the whole runner package to tell a lost compiler.
export { isCompilerFailure } from '../host.ts';

export const BROWSER_LIMITS: Readonly<Required<Pick<RunnerLimits, 'healthTimeoutMs' | 'runDeadlineMs'>>> = {
  healthTimeoutMs: 60_000,
  runDeadlineMs: 30_000,
};

// The `new Worker(new URL(...), ...)` literal shape is what lets Vite bundle each worker.
export function createBrowserRunner(limits?: RunnerLimits): WasmCodeRunner {
  return new WasmCodeRunner(
    {
      compiler: () =>
        browserWorkerPort(new Worker(new URL('./compile-worker.ts', import.meta.url), { type: 'module', name: 'clg-compiler' })),
      executor: () =>
        browserWorkerPort(new Worker(new URL('./exec-worker.ts', import.meta.url), { type: 'module', name: 'clg-executor' })),
    },
    { ...BROWSER_LIMITS, ...limits },
  );
}
