import { allNodes, findMissingRefs, validateGraph } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { makeTestBundle } from '../test/fixture-bundle.ts';
import { parseBundle } from './load-bundle.ts';

const BUNDLE_ERROR = '콘텐츠 번들이 올바르지 않습니다. npm run build:content를 다시 실행하십시오.';

describe('parseBundle', () => {
  it('accepts the test bundle, which has no broken references', () => {
    const parsed = parseBundle(makeTestBundle());
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(findMissingRefs(parsed.bundle)).toEqual([]);
    expect(validateGraph(allNodes(parsed.bundle))).toEqual({ duplicates: [], missing: [], cycles: [] });
  });

  it('rejects anything else with one fixed message', () => {
    expect(parseBundle({})).toEqual({ ok: false, error: BUNDLE_ERROR });
    expect(parseBundle(null)).toEqual({ ok: false, error: BUNDLE_ERROR });
    expect(parseBundle({ ...makeTestBundle(), formatVersion: 2 })).toEqual({ ok: false, error: BUNDLE_ERROR });
  });

  it('returns a fresh test bundle on every call', () => {
    expect(makeTestBundle()).not.toBe(makeTestBundle());
    expect(makeTestBundle()).toEqual(makeTestBundle());
  });
});
