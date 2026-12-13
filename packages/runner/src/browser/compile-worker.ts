// The fetch wrapper must be in place before @yowasp/clang is first evaluated, because its loader
// captures globalThis.fetch then. Nothing statically imported here may import that package;
// ../compile.ts loads it dynamically, on the first compile request, which runs after this wrap.
import type { FromCompiler, ToCompiler } from '../protocol.ts';
import { handleCompilerMessage } from '../worker/compile-handler.ts';
import { provideCppParts } from '../compile.ts';
import { fetchCppParts } from './cpp-parts.ts';
import { withAssetIntegrity } from './integrity.ts';

const scope = globalThis as unknown as {
  onmessage: ((e: MessageEvent) => void) | null;
  postMessage(msg: FromCompiler): void;
};

globalThis.fetch = withAssetIntegrity(globalThis.fetch.bind(globalThis), {
  onProgress: (progress) => scope.postMessage({ type: 'progress', ...progress }),
});

// Made by `npm run build:cpp`. The `new URL(...)` literal shape is what lets Vite put the files into the game.
// Only a learner's own runs (O0) happen here, so the header for the other levels stays out of it.
provideCppParts(
  fetchCppParts(
    (...args) => globalThis.fetch(...args),
    {
      'cpp.o': new URL('../../dist/cpp/cpp.o', import.meta.url).href,
      'O0.pch': new URL('../../dist/cpp/O0.pch', import.meta.url).href,
    },
    { onAlive: () => scope.postMessage({ type: 'alive' }) },
  ),
);

scope.onmessage = (e) => {
  void handleCompilerMessage(e.data as ToCompiler).then((reply) => scope.postMessage(reply));
};
