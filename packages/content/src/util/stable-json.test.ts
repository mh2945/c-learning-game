import { describe, expect, it } from 'vitest';
import { stableStringify } from './stable-json.ts';

describe('stableStringify', () => {
  it('sorts keys recursively, keeps array order and drops undefined', () => {
    expect(stableStringify({ b: 1, a: { d: 2, c: [3, { f: 1, e: 0 }] }, u: undefined })).toBe(
      '{"a":{"c":[3,{"e":0,"f":1}],"d":2},"b":1}',
    );
  });

  it('indents like JSON.stringify', () => {
    const sorted = { a: { c: [3, { e: 0, f: 1 }], d: 2 }, b: 1 };
    expect(stableStringify({ b: 1, a: { d: 2, c: [3, { f: 1, e: 0 }] } }, 2)).toBe(JSON.stringify(sorted, null, 2));
  });
});
