import { Worker } from 'node:worker_threads';
import { WasmCodeRunner, type RunnerLimits } from '../host.ts';
import type { WorkerPort } from '../protocol.ts';

export { buildCppParts } from './cpp-parts.ts';

// Node's worker files run under native type stripping (no bundler), so every module they load must be strippable.
function nodeWorkerPort(worker: Worker): WorkerPort {
  let terminating = false;
  return {
    postMessage: (msg) => worker.postMessage(msg),
    onMessage: (cb) => {
      worker.on('message', cb);
    },
    onError: (cb) => {
      worker.on('error', cb);
      worker.on('exit', (code) => {
        if (!terminating && code !== 0) cb(new Error(`Worker가 예기치 않게 종료되었습니다(종료 코드 ${code}).`));
      });
    },
    terminate: () => {
      terminating = true;
      void worker.terminate();
    },
  };
}

export function createNodeRunner(limits?: RunnerLimits): WasmCodeRunner {
  return new WasmCodeRunner(
    {
      compiler: () => nodeWorkerPort(new Worker(new URL('./compile-worker.ts', import.meta.url))),
      executor: () => nodeWorkerPort(new Worker(new URL('./exec-worker.ts', import.meta.url))),
    },
    limits,
  );
}
