import type { CppPart } from '../compile.ts';

export interface PartOptions {
  /** Called with every piece that arrives: the compile that waits for it is not stuck. */
  onAlive: () => void;
  /** How long a download may stand still before it is given up. Less than a compile may take (LIMITS.compileTimeoutMs). */
  stallMs?: number;
}

const STALL_MS = 10_000;

/**
 * Downloads what C++ programs need compiled ahead, from `urls`. Null for a part that is not among them; a download that
 * fails rejects, so that the next compile asks again (this one goes on without, only slower).
 */
export function fetchCppParts(
  fetchFn: typeof fetch,
  urls: Readonly<Partial<Record<CppPart, string>>>,
  { onAlive, stallMs = STALL_MS }: PartOptions,
): (part: CppPart) => Promise<Uint8Array | null> {
  return async (part) => {
    const url = urls[part];
    if (url === undefined) return null;
    const giveUp = new AbortController();
    const stalled = new Promise<never>((_resolve, reject) => {
      giveUp.signal.addEventListener('abort', () => reject(giveUp.signal.reason as Error));
    });
    stalled.catch(() => undefined); // the races below report it
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wait = (): void => {
      clearTimeout(timer);
      timer = setTimeout(() => giveUp.abort(new Error(`${part}: nothing arrived for ${stallMs / 1000} s`)), stallMs);
    };
    wait();
    try {
      const response = await Promise.race([fetchFn(url, { signal: giveUp.signal }), stalled]);
      if (!response.ok || response.body === null) throw new Error(`${part}: HTTP ${response.status}`);
      const pieces: Uint8Array[] = [];
      const reader = response.body.getReader();
      for (;;) {
        const { done, value } = await Promise.race([reader.read(), stalled]);
        if (done) break;
        pieces.push(value);
        wait();
        onAlive();
      }
      const whole = new Uint8Array(pieces.reduce((sum, piece) => sum + piece.length, 0));
      let at = 0;
      for (const piece of pieces) {
        whole.set(piece, at);
        at += piece.length;
      }
      return whole;
    } finally {
      clearTimeout(timer);
    }
  };
}
