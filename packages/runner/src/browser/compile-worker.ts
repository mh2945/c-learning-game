// The fetch wrapper must be in place before @yowasp/clang is first evaluated, because its loader
// captures globalThis.fetch then. Nothing statically imported here may import that package;
// ../compile.ts loads it dynamically, on the first compile request, which runs after this wrap.
import type { ToCompiler } from '../protocol.ts';
import { handleCompilerMessage } from '../worker/compile-handler.ts';
import { withAssetIntegrity } from './integrity.ts';

globalThis.fetch = withAssetIntegrity(globalThis.fetch.bind(globalThis));

const scope = globalThis as unknown as {
  onmessage: ((e: MessageEvent) => void) | null;
  postMessage(msg: unknown): void;
};

scope.onmessage = (e) => {
  void handleCompilerMessage(e.data as ToCompiler).then((reply) => scope.postMessage(reply));
};
