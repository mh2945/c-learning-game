import type { ToExecutor } from '../protocol.ts';
import { handleExecutorMessage } from '../worker/exec-handler.ts';

const scope = globalThis as unknown as {
  onmessage: ((e: MessageEvent) => void) | null;
  postMessage(msg: unknown): void;
};

scope.onmessage = (e) => {
  void handleExecutorMessage(e.data as ToExecutor).then((reply) => scope.postMessage(reply));
};
