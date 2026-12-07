import { contentBundleSchema, type ContentBundle } from '@clg/core';

export const BUNDLE_ERROR = '콘텐츠 번들이 올바르지 않습니다. npm run build:content를 다시 실행하십시오.';

/** Checks the built content bundle. Any failure gets one fixed message: the fix is always a rebuild. */
export function parseBundle(raw: unknown): { ok: true; bundle: ContentBundle } | { ok: false; error: string } {
  const parsed = contentBundleSchema.safeParse(raw);
  return parsed.success ? { ok: true, bundle: parsed.data } : { ok: false, error: BUNDLE_ERROR };
}
