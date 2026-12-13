export interface Asset {
  /** SRI hash of the file. */
  integrity: string;
  /** Its length in bytes, uncompressed. */
  size: number;
}

// The clang assets the compile Worker fetches. Values are taken from the installed @yowasp/clang gen/
// files; clang-integrity.int.test.ts fails when the package version changes them.
export const CLANG_ASSETS: Readonly<
  Record<'llvm.core.wasm' | 'llvm.core2.wasm' | 'llvm.core3.wasm' | 'llvm.core4.wasm' | 'llvm-resources.tar', Asset>
> = {
  'llvm.core.wasm': { integrity: 'sha256-VDSTETOEFB7jpaAAftEGS5vOfi25Y20ChsYB19LGr2A=', size: 74_467_624 },
  'llvm.core2.wasm': { integrity: 'sha256-lgwybrm123rtvBaVQEIVh6LT8/+YfpPWrVtNpDQw/9Q=', size: 37_626 },
  'llvm.core3.wasm': { integrity: 'sha256-Y2gMBDGSq6xHALvaanjkwZsTn6CGsehy0caRXTekKKg=', size: 5_458 },
  'llvm.core4.wasm': { integrity: 'sha256-9UTcnMRviKDyLRuDmk+whT3OLW4jHYgL0ZdUxZpaI00=', size: 787 },
  'llvm-resources.tar': { integrity: 'sha256-NoeDawinQS2gWcjKBBYQpi/XTse34E94n5Wn96wqSRU=', size: 29_634_560 },
};

type AssetKey = keyof typeof CLANG_ASSETS;

/** Bytes that have arrived, of all the assets together. */
export interface Progress {
  done: number;
  total: number;
}

export interface DownloadOptions {
  assets?: Readonly<Record<string, Asset>>;
  /** Called at most once per percent. */
  onProgress?: (progress: Progress) => void;
  /** How long a download may stand still before it is given up. */
  stallMs?: number;
}

const STALL_MS = 30_000;

// Only the last path segment counts (query and hash are ignored); a Vite content-hash suffix is allowed.
const ASSET_NAME = /^(llvm\.core[234]?|llvm-resources)(?:-[\w-]+)?\.(wasm|tar)$/;

export function assetKeyOf(url: string): AssetKey | null {
  const last = new URL(url, 'http://x').pathname.split('/').pop() ?? '';
  const m = ASSET_NAME.exec(last);
  if (m === null) return null;
  const key = `${m[1]}.${m[2]}`;
  return key in CLANG_ASSETS ? (key as AssetKey) : null;
}

async function sri(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return `sha256-${btoa(String.fromCharCode(...digest))}`;
}

/**
 * A `fetch` that lets a clang asset through only when it is byte for byte the one this game was built
 * with. `integrity` on the request would do the same check, but the browser then holds the answer back
 * until the last byte, and on a first visit that is minutes with nothing to show. So it reads the body
 * itself, says how far it is, and checks the whole before anyone gets to see it.
 */
export function withAssetIntegrity(
  fetchFn: typeof fetch,
  { assets = CLANG_ASSETS, onProgress, stallMs = STALL_MS }: DownloadOptions = {},
): typeof fetch {
  const total = Object.values(assets).reduce((sum, { size }) => sum + size, 0);
  const arrived = new Map<string, number>();
  let said = -1;
  const count = (key: string, bytes: number): void => {
    arrived.set(key, bytes);
    const done = [...arrived.values()].reduce((sum, n) => sum + n, 0);
    const percent = Math.floor((100 * done) / total);
    if (percent === said) return;
    said = percent;
    onProgress?.({ done, total });
  };

  async function download(key: string, asset: Asset, input: string | URL | Request, init?: RequestInit): Promise<Response> {
    const giveUp = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wait = (): void => {
      clearTimeout(timer);
      timer = setTimeout(
        () => giveUp.abort(new Error(`${key}: nothing arrived for ${stallMs / 1000} s`)),
        stallMs,
      );
    };
    const givenUp = new Promise<never>((_resolve, reject) => {
      giveUp.signal.addEventListener('abort', () => reject(giveUp.signal.reason as Error));
    });
    givenUp.catch(() => undefined); // the races below report it
    const wrong = (): Error => new Error(`${key} does not match its integrity hash`);
    wait();
    try {
      const response = await Promise.race([fetchFn(input, { ...init, signal: giveUp.signal }), givenUp]);
      if (!response.ok) throw new Error(`${key}: HTTP ${response.status}`);
      if (response.body === null) throw wrong();
      const bytes = new Uint8Array(asset.size);
      const reader = response.body.getReader();
      let at = 0;
      for (;;) {
        const { done, value } = await Promise.race([reader.read(), givenUp]);
        if (done) break;
        if (at + value.length > asset.size) throw wrong();
        bytes.set(value, at);
        at += value.length;
        wait();
        count(key, at);
      }
      clearTimeout(timer);
      if (at !== asset.size || (await sri(bytes)) !== asset.integrity) throw wrong();
      return new Response(bytes, {
        headers: { 'content-type': key.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream' },
      });
    } catch (err) {
      clearTimeout(timer);
      giveUp.abort(err); // no need for the rest of a file that is not used
      throw err;
    }
  }

  return ((input: string | URL | Request, init?: RequestInit) => {
    const key = assetKeyOf(input instanceof Request ? input.url : String(input));
    const asset = key === null ? undefined : assets[key];
    if (key === null || asset === undefined) return fetchFn(input, init);
    // Pages may hash only over https or on this computer; elsewhere the browser checks, without progress.
    if (globalThis.crypto?.subtle === undefined) return fetchFn(input, { ...init, integrity: asset.integrity });
    return download(key, asset, input, init);
  }) as typeof fetch;
}
