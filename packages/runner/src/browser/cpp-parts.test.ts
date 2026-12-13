import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchCppParts } from './cpp-parts.ts';

const URLS = { 'O0.pch': 'https://game.test/O0.pch' } as const;
const pieces = (...all: number[][]): Response =>
  new Response(
    new ReadableStream({
      start(controller) {
        for (const piece of all) controller.enqueue(new Uint8Array(piece));
        controller.close();
      },
    }),
  );

describe('fetchCppParts', () => {
  it('hands on the file whole and says that it is alive with every piece', async () => {
    const fetchFn = vi.fn(() => Promise.resolve(pieces([1, 2], [3])));
    const onAlive = vi.fn();
    const load = fetchCppParts(fetchFn, URLS, { onAlive });
    expect(await load('O0.pch')).toEqual(new Uint8Array([1, 2, 3]));
    expect(fetchFn).toHaveBeenCalledWith(URLS['O0.pch'], expect.anything());
    expect(onAlive.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('has nothing for a part that the game does not carry', async () => {
    const fetchFn = vi.fn();
    expect(await fetchCppParts(fetchFn, URLS, { onAlive: () => undefined })('trap.pch')).toBeNull();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('fails on an answer that is no file, so that the next compile asks again', async () => {
    const load = fetchCppParts(() => Promise.resolve(new Response('not found', { status: 404 })), URLS, { onAlive: () => undefined });
    await expect(load('O0.pch')).rejects.toThrow('404');
  });

  describe('when a download stands still', () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it('gives up well before the time a compile may take', async () => {
      let signal: AbortSignal | undefined;
      const fetchFn = ((_url: string, init?: RequestInit) => {
        signal = init?.signal ?? undefined;
        return new Promise<Response>(() => undefined);
      }) as typeof fetch;
      const loading = fetchCppParts(fetchFn, URLS, { onAlive: () => undefined })('O0.pch');
      const failed = expect(loading).rejects.toThrow('O0.pch');
      await vi.advanceTimersByTimeAsync(10_000);
      await failed;
      expect(signal?.aborted).toBe(true);
    });
  });
});
