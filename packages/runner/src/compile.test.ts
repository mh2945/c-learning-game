import { describe, expect, it, vi } from 'vitest';
import { cacheUntilRejected, textCollector } from './compile.ts';

describe('cacheUntilRejected', () => {
  it('shares one load between concurrent callers and keeps its result', async () => {
    const load = vi.fn(async () => 'clang');
    const get = cacheUntilRejected(load);
    const [a, b] = await Promise.all([get(), get()]);
    expect([a, b, await get()]).toEqual(['clang', 'clang', 'clang']);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('forgets a failed load so the next call retries', async () => {
    const load = vi.fn<() => Promise<string>>();
    load.mockRejectedValueOnce(new Error('ENOENT llvm.core.wasm')).mockResolvedValueOnce('clang');
    const get = cacheUntilRejected(load);
    await expect(get()).rejects.toThrow('ENOENT');
    await expect(get()).resolves.toBe('clang');
    await expect(get()).resolves.toBe('clang');
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('gives every caller of a failing load the same rejection', async () => {
    let fail: (err: Error) => void = () => undefined;
    const load = vi.fn(() => new Promise<string>((_resolve, reject) => (fail = reject)));
    const get = cacheUntilRejected(load);
    const first = get();
    const second = get();
    fail(new Error('offline'));
    await expect(first).rejects.toThrow('offline');
    await expect(second).rejects.toThrow('offline');
    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe('textCollector', () => {
  const enc = new TextEncoder();

  it('keeps text up to the limit and ignores the rest', () => {
    const sink = textCollector(10);
    sink.write(enc.encode('abcdef'));
    sink.write(enc.encode('ghijkl'));
    sink.write(enc.encode('mnop'));
    sink.write(null);
    expect(sink.text()).toBe('abcdefghij');
  });

  it('decodes a multibyte character split across writes', () => {
    const sink = textCollector(100);
    const bytes = enc.encode('가나');
    sink.write(bytes.subarray(0, 2));
    sink.write(bytes.subarray(2));
    sink.write(null);
    expect(sink.text()).toBe('가나');
  });

  it('flushes an unterminated stream when the text is read', () => {
    const sink = textCollector(100);
    sink.write(enc.encode('error: x'));
    expect(sink.text()).toBe('error: x');
  });
});
