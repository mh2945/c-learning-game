// SRI hashes of the clang assets the compile Worker fetches. Values are computed from the installed
// @yowasp/clang gen/ files; clang-integrity.int.test.ts fails when the package version changes them.
export const CLANG_ASSET_INTEGRITY: Readonly<
  Record<'llvm.core.wasm' | 'llvm.core2.wasm' | 'llvm.core3.wasm' | 'llvm.core4.wasm' | 'llvm-resources.tar', string>
> = {
  'llvm.core.wasm': 'sha256-VDSTETOEFB7jpaAAftEGS5vOfi25Y20ChsYB19LGr2A=',
  'llvm.core2.wasm': 'sha256-lgwybrm123rtvBaVQEIVh6LT8/+YfpPWrVtNpDQw/9Q=',
  'llvm.core3.wasm': 'sha256-Y2gMBDGSq6xHALvaanjkwZsTn6CGsehy0caRXTekKKg=',
  'llvm.core4.wasm': 'sha256-9UTcnMRviKDyLRuDmk+whT3OLW4jHYgL0ZdUxZpaI00=',
  'llvm-resources.tar': 'sha256-NoeDawinQS2gWcjKBBYQpi/XTse34E94n5Wn96wqSRU=',
};

type AssetKey = keyof typeof CLANG_ASSET_INTEGRITY;

// Only the last path segment counts (query and hash are ignored); a Vite content-hash suffix is allowed.
const ASSET_NAME = /^(llvm\.core[234]?|llvm-resources)(?:-[\w-]+)?\.(wasm|tar)$/;

export function assetKeyOf(url: string): AssetKey | null {
  const last = new URL(url, 'http://x').pathname.split('/').pop() ?? '';
  const m = ASSET_NAME.exec(last);
  if (m === null) return null;
  const key = `${m[1]}.${m[2]}`;
  return key in CLANG_ASSET_INTEGRITY ? (key as AssetKey) : null;
}

export function withAssetIntegrity(
  fetchFn: typeof fetch,
  table: Readonly<Record<string, string>> = CLANG_ASSET_INTEGRITY,
): typeof fetch {
  return ((input: string | URL | Request, init?: RequestInit) => {
    const key = assetKeyOf(input instanceof Request ? input.url : String(input));
    const integrity = key === null ? undefined : table[key];
    if (integrity === undefined) return fetchFn(input, init);
    return fetchFn(input, { ...init, integrity });
  }) as typeof fetch;
}
