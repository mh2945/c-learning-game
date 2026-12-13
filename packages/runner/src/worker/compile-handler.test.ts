import { afterEach, describe, expect, it, vi } from 'vitest';

// A stand-in for @yowasp/clang whose resources fail to load until `failing` is cleared.
function fakeClang(state: { failing: boolean }) {
  class Exit extends Error {}
  const clang = vi.fn(async () => {
    if (state.failing) throw new Error('ENOENT: C:\\Users\\learner\\node_modules\\@yowasp\\clang\\gen\\llvm.core.wasm');
    return { 'memory.o': new Uint8Array(1) };
  });
  return { module: { version: '1.2.3', Exit, commands: { clang } }, clang };
}

afterEach(() => {
  vi.doUnmock('@yowasp/clang');
  vi.resetModules();
});

describe('handleCompilerMessage with compiler resources that fail to load', () => {
  it('answers version only after the resources load, and retries after a failure', async () => {
    const state = { failing: true };
    const { module, clang } = fakeClang(state);
    vi.doMock('@yowasp/clang', () => module);
    const { handleCompilerMessage } = await import('./compile-handler.ts');

    const failed = await handleCompilerMessage({ type: 'version', id: 1 });
    expect(failed).toMatchObject({ type: 'error', id: 1 });
    expect(clang).toHaveBeenCalledTimes(1);

    state.failing = false;
    await expect(handleCompilerMessage({ type: 'version', id: 2 })).resolves.toEqual({
      type: 'version',
      id: 2,
      version: 'clang 1.2.3',
    });
    // The failed preload was retried once and the memory checker compiled once; both are then cached.
    await handleCompilerMessage({ type: 'version', id: 3 });
    expect(clang).toHaveBeenCalledTimes(3);
  });

  it('fails a compile while the resources cannot load', async () => {
    const { module } = fakeClang({ failing: true });
    vi.doMock('@yowasp/clang', () => module);
    const { handleCompilerMessage } = await import('./compile-handler.ts');
    await expect(handleCompilerMessage({ type: 'compile', id: 7, code: 'int main(void){}', opt: 'O0', language: 'c' })).resolves.toMatchObject(
      { type: 'error', id: 7 },
    );
  });
});
