import type { WorkerPort } from '../protocol.ts';

// Adapts a Web Worker to WorkerPort. Once terminate() is called, later events are dropped.
export function browserWorkerPort(worker: Worker): WorkerPort {
  let terminated = false;
  return {
    postMessage: (msg) => worker.postMessage(msg),
    onMessage: (cb) => {
      worker.addEventListener('message', (event) => {
        if (!terminated) cb((event as MessageEvent).data);
      });
    },
    onError: (cb) => {
      const handler = (event: Event): void => {
        if (terminated) return;
        const message = (event as ErrorEvent).message;
        cb(new Error(message || 'Worker를 불러오지 못했습니다.'));
      };
      worker.addEventListener('error', handler);
      worker.addEventListener('messageerror', handler);
    },
    terminate: () => {
      terminated = true;
      worker.terminate();
    },
  };
}
