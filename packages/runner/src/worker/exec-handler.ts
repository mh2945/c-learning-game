import { executeWasm } from '../execute.ts';
import type { FromExecutor, ToExecutor } from '../protocol.ts';

// Environment-neutral body of the executor worker. executeWasm is synchronous, so an endless
// user program blocks this worker until the host terminates it. Never rejects.
export async function handleExecutorMessage(msg: ToExecutor): Promise<FromExecutor> {
  try {
    const module = await WebAssembly.compile(msg.wasm as BufferSource);
    return { type: 'executed', id: msg.id, result: executeWasm(module, msg.given, { file: msg.wasm }) };
  } catch (err) {
    return { type: 'error', id: msg.id, message: err instanceof Error ? err.message : String(err) };
  }
}
