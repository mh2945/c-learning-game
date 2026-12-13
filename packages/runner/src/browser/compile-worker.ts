// The fetch wrapper must be in place before @yowasp/clang is first evaluated, because its loader
// captures globalThis.fetch then. Nothing statically imported here may import that package;
// ../compile.ts loads it dynamically, on the first compile request, which runs after this wrap.
import type { FromCompiler, ToCompiler } from '../protocol.ts';
import { handleCompilerMessage } from '../worker/compile-handler.ts';
import { withAssetIntegrity } from './integrity.ts';

const scope = globalThis as unknown as {
  onmessage: ((e: MessageEvent) => void) | null;
  postMessage(msg: FromCompiler): void;
};

globalThis.fetch = withAssetIntegrity(globalThis.fetch.bind(globalThis), {
  onProgress: (progress) => scope.postMessage({ type: 'progress', ...progress }),
});

scope.onmessage = (e) => {
  void handleCompilerMessage(e.data as ToCompiler).then((reply) => scope.postMessage(reply));
};
