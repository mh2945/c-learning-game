import { parentPort } from 'node:worker_threads';
import type { ToExecutor } from '../protocol.ts';
import { handleExecutorMessage } from '../worker/exec-handler.ts';

const port = parentPort;
if (port === null) throw new Error('exec-worker.ts must be started as a worker thread');

port.on('message', (msg: ToExecutor) => {
  void handleExecutorMessage(msg).then((reply) => port.postMessage(reply));
});
