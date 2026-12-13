import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLANG_ASSETS, assetKeyOf, withAssetIntegrity, type Asset, type Progress } from './integrity.ts';

const CORE = 'http://127.0.0.1:5173/node_modules/@yowasp/clang/gen/llvm.core.wasm';

const RESOURCES = '/assets/llvm-resources-Zx9_ab12.tar';

/** Bytes that stand in for an asset, and the table row that names them. */
const asset = async (length: number, fill: number): Promise<{ bytes: Uint8Array<ArrayBuffer>; row: Asset }> => {
  const bytes = new Uint8Array(length).fill(fill);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return { bytes, row: { integrity: `sha256-${btoa(String.fromCharCode(...digest))}`, size: length } };
};
const core = await asset(300, 7);
const resources = await asset(100, 9);
const TABLE = { 'llvm.core.wasm': core.row, 'llvm-resources.tar': resources.row };

/** A body that arrives in the given pieces, then ends (or, with `open`, never does). */
const stream = (pieces: Uint8Array<ArrayBuffer>[], open = false): ReadableStream<Uint8Array<ArrayBuffer>> =>
  new ReadableStream({
    start(controller) {
      for (const piece of pieces) controller.enqueue(piece);
      if (!open) controller.close();
    },
  });

const recorder = (answer: (url: string) => Response = () => new Response('')) => {
  const calls: { input: unknown; init: RequestInit | undefined }[] = [];
  const fake = ((input: unknown, init?: RequestInit) => {
    calls.push({ input, init });
    const url = input instanceof Request ? input.url : String(input);
    return new Promise<Response>((resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason as Error));
      resolve(answer(url));
    });
  }) as unknown as typeof fetch;
  return { calls, fake };
};
const bytesOf = async (response: Response): Promise<Uint8Array> => new Uint8Array(await response.arrayBuffer());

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
  it('hands on a known asset whole, as the type its name says', async () => {
    const { calls, fake } = recorder(() => new Response(stream([core.bytes.slice(0, 120), core.bytes.slice(120)])));
    const response = await withAssetIntegrity(fake, { assets: TABLE })(CORE, { cache: 'no-store' });
    expect(await bytesOf(response)).toEqual(core.bytes);
    // Whatever type the host gives the file: WebAssembly.compileStreaming takes no other.
    expect(response.headers.get('content-type')).toBe('application/wasm');
    expect(calls[0]?.input).toBe(CORE);
    expect(calls[0]?.init?.cache).toBe('no-store');
  });

  it.each([
    ['URL', (): URL => new URL(CORE)],
    ['Request', (): Request => new Request(CORE, { headers: { 'x-a': '1' } })],
  ])('takes a %s', async (_name, make) => {
    const { calls, fake } = recorder(() => new Response(core.bytes));
    const input = make();
    expect(await bytesOf(await withAssetIntegrity(fake, { assets: TABLE })(input))).toEqual(core.bytes);
    expect(calls[0]?.input).toBe(input);
  });

  it.each([
    ['a changed byte', core.bytes.with(150, 8)],
    ['a byte more', new Uint8Array([...core.bytes, 7])],
    ['a byte less', core.bytes.slice(1)],
    ['nothing', new Uint8Array(0)],
  ])('turns away %s, naming the file', async (_what, bytes) => {
    const { calls, fake } = recorder(() => new Response(stream([bytes])));
    await expect(withAssetIntegrity(fake, { assets: TABLE })(CORE)).rejects.toThrow(/llvm\.core\.wasm.*integrity/);
    // Nothing more is downloaded of a file that is not used.
    expect(calls[0]?.init?.signal?.aborted).toBe(true);
  });

  it('turns away an answer that is not the file', async () => {
    const { fake } = recorder(() => new Response('not found', { status: 404 }));
    await expect(withAssetIntegrity(fake, { assets: TABLE })(CORE)).rejects.toThrow('llvm.core.wasm: HTTP 404');
  });

  it('passes unknown URLs through untouched', async () => {
    const { calls, fake } = recorder();
    const init = { cache: 'reload' } as const;
    await withAssetIntegrity(fake)('/assets/index-abc.js', init);
    await withAssetIntegrity(fake)('/x/llvm.core5.wasm');
    expect(calls[0]?.init).toBe(init);
    expect(calls[1]?.init).toBeUndefined();
  });

  it('every table row is an SRI sha256 and a size', () => {
    for (const { integrity, size } of Object.values(CLANG_ASSETS)) {
      expect(integrity).toMatch(/^sha256-[A-Za-z0-9+/]{43}=$/);
      expect(size).toBeGreaterThan(0);
    }
  });

  it('leaves the check to the browser where a page may not hash (http on another address than this computer)', async () => {
    vi.stubGlobal('crypto', {});
    try {
      const { calls, fake } = recorder(() => new Response(core.bytes));
      await withAssetIntegrity(fake, { assets: TABLE })(CORE, { cache: 'no-store' });
      expect(calls[0]?.init).toMatchObject({ integrity: core.row.integrity, cache: 'no-store' });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('the progress of the downloads', () => {
  const answer = (url: string): Response =>
    new Response(url === CORE ? stream([core.bytes.slice(0, 100), core.bytes.slice(100)]) : stream([resources.bytes]));

  it('counts every asset together, up to the whole', async () => {
    const heard: Progress[] = [];
    const get = withAssetIntegrity(recorder(answer).fake, { assets: TABLE, onProgress: (p) => heard.push(p) });
    await get(CORE);
    await get(RESOURCES);
    expect(heard).toEqual([
      { done: 100, total: 400 },
      { done: 300, total: 400 },
      { done: 400, total: 400 },
    ]);
  });

  it('counts an asset anew when it is downloaded again', async () => {
    const heard: number[] = [];
    const get = withAssetIntegrity(recorder(answer).fake, { assets: TABLE, onProgress: (p) => heard.push(p.done) });
    await get(CORE);
    await get(CORE);
    expect(heard).toEqual([100, 300, 100, 300]);
  });

  it('speaks once per percent, not once per piece', async () => {
    const big = await asset(10_000, 3);
    const pieces = Array.from({ length: 1000 }, (_, i) => big.bytes.slice(i * 10, i * 10 + 10));
    const heard: number[] = [];
    const get = withAssetIntegrity(recorder(() => new Response(stream(pieces))).fake, {
      assets: { 'llvm.core.wasm': big.row },
      onProgress: (p) => heard.push(p.done),
    });
    await get(CORE);
    expect(heard.length).toBeLessThanOrEqual(101);
    expect(heard.at(-1)).toBe(10_000);
  });
});

describe('a download that stands still', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is given up after the wait, so that a retry can ask anew', async () => {
    const { calls, fake } = recorder(() => new Response(stream([core.bytes.slice(0, 100)], true)));
    const got = withAssetIntegrity(fake, { assets: TABLE, stallMs: 30_000 })(CORE).then(
      () => 'whole',
      (err: unknown) => String(err),
    );
    await vi.advanceTimersByTimeAsync(29_999);
    expect(calls[0]?.init?.signal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await got).toContain('llvm.core.wasm: nothing arrived for 30 s');
    expect(calls[0]?.init?.signal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('is given up too when not even an answer comes', async () => {
    const silent = ((_input: unknown, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason as Error));
      })) as unknown as typeof fetch;
    const got = withAssetIntegrity(silent, { assets: TABLE, stallMs: 30_000 })(CORE).catch(String);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(await got).toContain('nothing arrived for 30 s');
  });

  it('is not given up while pieces keep coming, however slowly', async () => {
    const pieces = new ReadableStream<Uint8Array<ArrayBuffer>>({
      async pull(controller) {
        const at = given;
        given += 100;
        await new Promise((r) => setTimeout(r, 20_000));
        controller.enqueue(core.bytes.slice(at, at + 100));
        if (given === 300) controller.close();
      },
    });
    let given = 0;
    const got = withAssetIntegrity(recorder(() => new Response(pieces)).fake, { assets: TABLE, stallMs: 30_000 })(CORE);
    await vi.advanceTimersByTimeAsync(60_000);
    vi.useRealTimers();
    expect(await bytesOf(await got)).toEqual(core.bytes);
  });
});
