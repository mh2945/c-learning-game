import { describe, expect, it } from 'vitest';
import { UB_HANDLERS, UndefinedBehaviour, describeUndefined, undefinedImports } from './undefined.ts';

const thrown = (name: string, ...args: unknown[]): UndefinedBehaviour => {
  try {
    undefinedImports[name]!(...args);
  } catch (err) {
    if (err instanceof UndefinedBehaviour) return err;
    throw err;
  }
  throw new Error('the handler returned');
};

// Guest memory is the program's own: a program can call a handler itself with anything.
describe('describeUndefined on data the compiler did not write', () => {
  const GENERIC = '미정의 동작: C 표준이 결과를 정하지 않은 일을 해서 멈췄습니다.';
  const memory = new ArrayBuffer(65_536);

  it.each(UB_HANDLERS.map((h) => [h]))('survives %s with wild arguments', (name) => {
    for (const args of [[], [-1, -1, -1], [65_530, 65_535, 0], [0x7fffffff, 1.5, 2], [10n, 2n ** 63n]]) {
      const reason = describeUndefined(thrown(name, ...args), memory);
      expect(reason).toMatch(/^[^:]{2,20}: .+(?:니다|십시오)\.$/);
      expect(reason.length).toBeLessThan(200);
    }
  });

  it('falls back to a general reason without memory or a known handler', () => {
    expect(describeUndefined(thrown('__ubsan_handle_builtin_unreachable', 0), undefined)).toBe(GENERIC);
  });

  it('does not repeat a type name that is not a plain C type', () => {
    const bytes = new Uint8Array(memory.slice(0));
    const view = new DataView(bytes.buffer);
    const text = (at: number, s: string) => bytes.set(new TextEncoder().encode(`${s}\0`), at);
    text(100, 'main.c');
    view.setUint32(200, 100, true); // file
    view.setUint32(204, 3, true); // line
    view.setUint32(208, 1, true); // column
    view.setUint32(212, 300, true); // type
    view.setUint16(302, 11, true); // signed 32-bit
    text(304, "'<b>hello</b>'");
    expect(describeUndefined(thrown('__ubsan_handle_add_overflow_abort', 200, 1, 2), bytes.buffer)).toBe(
      '정수 오버플로: 3번째 줄에서 덧셈 결과가 정수형의 범위를 넘었습니다.',
    );
    text(304, "'int'");
    expect(describeUndefined(thrown('__ubsan_handle_add_overflow_abort', 200, 1, 2), bytes.buffer)).toBe(
      '정수 오버플로: 3번째 줄에서 덧셈 결과가 int의 범위를 넘었습니다.',
    );
    text(100, '/usr/include/x.h');
    expect(describeUndefined(thrown('__ubsan_handle_add_overflow_abort', 200, 1, 2), bytes.buffer)).toBe(
      '정수 오버플로: 덧셈 결과가 int의 범위를 넘었습니다.',
    );
  });
});

describe('undefinedImports', () => {
  it('has only the known handlers, none from Object.prototype', () => {
    expect(Object.keys(undefinedImports).sort()).toEqual([...UB_HANDLERS].sort());
    expect(new Set(UB_HANDLERS).size).toBe(UB_HANDLERS.length);
  });
});
