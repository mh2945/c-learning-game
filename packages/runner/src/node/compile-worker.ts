import { parentPort } from 'node:worker_threads';
import type { ToCompiler } from '../protocol.ts';
import { handleCompilerMessage } from '../worker/compile-handler.ts';

const port = parentPort;
if (port === null) throw new Error('compile-worker.ts must be started as a worker thread');

port.on('message', (msg: ToCompiler) => {
  void handleCompilerMessage(msg).then((reply) => port.postMessage(reply));
});
