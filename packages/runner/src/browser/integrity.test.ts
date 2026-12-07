import { describe, expect, it } from 'vitest';
import { CLANG_ASSET_INTEGRITY, assetKeyOf, withAssetIntegrity } from './integrity.ts';

const CORE = 'http://127.0.0.1:5173/node_modules/@yowasp/clang/gen/llvm.core.wasm';

const recorder = () => {
  const calls: { input: unknown; init: RequestInit | undefined }[] = [];
  const fake = ((input: unknown, init?: RequestInit) => {
    calls.push({ input, init });
    return Promise.resolve(new Response(''));
  }) as unknown as typeof fetch;
  return { calls, fake };
};

describe('assetKeyOf', () => {
  it.each([
    ['/assets/llvm.core2-AbC12_-x.wasm', 'llvm.core2.wasm'],
    ['/assets/llvm-resources-Zx9_ab12.tar', 'llvm-resources.tar'],
    ['/@fs/C:/x/gen/llvm.core4.wasm?v=1a2b#h', 'llvm.core4.wasm'],
    [CORE, 'llvm.core.wasm'],
  ])('%s -> %s', (url, key) => {
    expect(assetKeyOf(url)).toBe(key);
  });

  it.each(['/assets/index-abc.js', '/x/llvm.core5.wasm', '/x/evil-llvm.core.wasm.js', '/x/llvm.core.wasm/other.txt', '/x/evil-llvm.core.wasm'])(
    'rejects %s',
    (url) => {
      expect(assetKeyOf(url)).toBeNull();
    },
  );
});

describe('withAssetIntegrity', () => {
  it('adds integrity for known assets and keeps other init fields', async () => {
    const { calls, fake } = recorder();
    await withAssetIntegrity(fake)(CORE, { cache: 'no-store' });
    expect(calls[0]?.init?.integrity).toBe(CLANG_ASSET_INTEGRITY['llvm.core.wasm']);
    expect(calls[0]?.init?.cache).toBe('no-store');
  });

  it('handles URL object input', async () => {
    const { calls, fake } = recorder();
    await withAssetIntegrity(fake)(new URL('http://127.0.0.1:5173/node_modules/@yowasp/clang/gen/llvm.core3.wasm'));
    expect(calls[0]?.init?.integrity).toBe(CLANG_ASSET_INTEGRITY['llvm.core3.wasm']);
  });

  it('handles Request input, keeping its own properties', async () => {
    const { calls, fake } = recorder();
    const req = new Request(CORE, { method: 'GET', headers: { 'x-a': '1' } });
    await withAssetIntegrity(fake)(req);
    const first = calls[0]?.input;
    expect(calls[0]?.init?.integrity).toBe(CLANG_ASSET_INTEGRITY['llvm.core.wasm']);
    expect(first).toBe(req);
  });

  it('passes unknown URLs through untouched', async () => {
    const { calls, fake } = recorder();
    const init = { cache: 'reload' } as const;
    await withAssetIntegrity(fake)('/assets/index-abc.js', init);
    await withAssetIntegrity(fake)('/x/llvm.core5.wasm');
    expect(calls[0]?.init).toBe(init);
    expect(calls[0]?.init).not.toHaveProperty('integrity');
    expect(calls[1]?.init).toBeUndefined();
  });

  it('every table value is SRI sha256 base64', () => {
    for (const v of Object.values(CLANG_ASSET_INTEGRITY)) expect(v).toMatch(/^sha256-[A-Za-z0-9+/]{43}=$/);
  });
});
