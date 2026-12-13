import { compileProgram, compilerVersion } from '../compile.ts';
import type { FromCompiler, ToCompiler } from '../protocol.ts';

// Environment-neutral body of the compiler worker. Never rejects: failures become `error` replies.
export async function handleCompilerMessage(msg: ToCompiler): Promise<FromCompiler> {
  try {
    if (msg.type === 'version') return { type: 'version', id: msg.id, version: await compilerVersion() };
    return { type: 'compiled', id: msg.id, output: await compileProgram(msg.code, msg.opt, msg.language) };
  } catch (err) {
    return { type: 'error', id: msg.id, message: err instanceof Error ? err.message : String(err) };
  }
}
