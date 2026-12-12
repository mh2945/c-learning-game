import { describe, expect, it } from 'vitest';
import { placeOf } from './lines.ts';
import { MemoryError, describeMemory, memoryImports, watchLeaks, type MemoryReport } from './memory.ts';
import { LEAK_IMPORT, MEMORY_IMPORT, REPORT_KINDS, SHADOW, TAKEN_IMPORT } from './memory-runtime.ts';

// The messages for real mistakes are checked in node/memory.int.test.ts; here are the ones a compiled program
// hardly reaches, and the numbers a program can make up by calling the import itself.
const report = (over: Partial<MemoryReport>): MemoryReport => ({
  kind: 'read', at: 0, start: 0, size: 4, object: 0, objectSize: 0, shadow: SHADOW.nothing, ...over,
});
const nowhere = { line: 0, callee: undefined };

describe('describeMemory', () => {
  it('names NULL by itself', () => {
    expect(describeMemory(report({ kind: 'write' }), { line: 3, callee: undefined })).toBe(
      'NULL 포인터 접근: 3번째 줄에서 NULL 포인터로 값을 쓰려 했습니다. 포인터가 NULL인지 먼저 확인하십시오.',
    );
    expect(describeMemory(report({ kind: 'text', size: 1 }), { line: 3, callee: 'strcmp' })).toBe(
      'NULL 포인터 접근: 3번째 줄에서 strcmp 함수가 NULL 포인터로 값을 읽으려 했습니다. 포인터가 NULL인지 먼저 확인하십시오.',
    );
  });

  it('counts no index where the sizes do not fit one', () => {
    const inside = { object: 100, objectSize: 10, shadow: SHADOW.heap };
    expect(describeMemory(report({ ...inside, at: 110, start: 108 }), nowhere)).toBe(
      '할당 범위 초과: 할당받은 10바이트 밖의 값을 읽으려 했습니다.',
    );
  });

  it('repeats no function name it does not know', () => {
    const freed = report({ at: 100, start: 100, shadow: SHADOW.freed });
    expect(describeMemory(freed, { line: 2, callee: 'strlen' })).toContain('strlen 함수가');
    expect(describeMemory(freed, { line: 2, callee: '<b>나쁜 말</b>' })).not.toContain('나쁜');
  });

  it('says something for every kind and mark, in 합니다체', () => {
    for (const kind of REPORT_KINDS) {
      for (const shadow of [0, ...Object.values(SHADOW), 0xffff_ffff]) {
        for (const size of [0, 4]) {
          for (const callee of [undefined, 'scanf', 'fgets', 'memcpy']) {
            const text = describeMemory(
              report({ kind, shadow, size, at: 40, start: 36, object: 20, objectSize: 20 }),
              { line: 1, callee },
            );
            expect(text).toMatch(/^[^:]+: .+(?:니다|시오)\.$/);
            expect(text).not.toMatch(/NaN|Infinity|undefined/);
          }
        }
      }
    }
  });
});

describe('the import', () => {
  it('turns whatever a program passes into a report', () => {
    const call = (...args: unknown[]): MemoryReport => {
      try {
        memoryImports[MEMORY_IMPORT]!(...args);
      } catch (e) {
        if (e instanceof MemoryError) return e.report;
        throw e;
      }
      throw new Error('the import came back');
    };
    expect(call(1, -4, 8, 4, 16, 20, 0xfa)).toEqual({
      kind: 'write', at: 4_294_967_292, start: 8, size: 4, object: 16, objectSize: 20, shadow: 0xfa,
    });
    expect(call(99, Number.NaN, 5n)).toEqual({ kind: 'read', at: 0, start: 5, size: 0, object: 0, objectSize: 0, shadow: 0 });
  });

  it('leaves the trace limit as it was', () => {
    const limit = (): unknown => (Error as unknown as { stackTraceLimit?: number }).stackTraceLimit;
    const before = limit();
    expect(() => memoryImports[MEMORY_IMPORT]!(0)).toThrow(MemoryError);
    expect(limit()).toBe(before);
  });
});

describe('watchLeaks', () => {
  it('knows of nothing until the program says so', () => {
    const watch = watchLeaks();
    watch.imports[TAKEN_IMPORT]!(0);
    expect(watch.describe(undefined)).toBeUndefined();
  });

  it('puts whatever a program passes into words', () => {
    const watch = watchLeaks();
    watch.imports[TAKEN_IMPORT]!(Number.NaN, 'x');
    watch.imports[LEAK_IMPORT]!(1, 12, 4_000);
    expect(watch.describe(undefined)).toBe(
      '돌려주지 않은 메모리: 할당받은 12바이트를 끝까지 돌려주지 않았습니다. 다 쓴 메모리는 free 함수로 돌려주십시오.',
    );
    watch.imports[LEAK_IMPORT]!('나쁜 말', -1);
    expect(watch.describe(undefined)).toBe(
      '돌려주지 않은 메모리: 끝까지 돌려주지 않은 것이 0개, 모두 4294967295바이트입니다. 다 쓴 메모리는 free 함수로 돌려주십시오.',
    );
  });
});

describe('placeOf', () => {
  const HEADER = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];
  const name = [...new TextEncoder().encode('.debug_line')];
  const file = (table: number[]): Uint8Array =>
    new Uint8Array([...HEADER, 10, 2, 0, 0, 0, name.length + 1 + table.length, name.length, ...name, ...table]);
  const stack = 'at f (wasm://wasm/main.wasm-0001e0a2:wasm-function[3]:0x0a)';

  it.each([
    ['no trace', undefined, file([])],
    ['no file', stack, undefined],
    ['a file that is not wasm', stack, new Uint8Array([1, 2, 3])],
    ['an empty table', stack, file([])],
    ['a table of another version', stack, file([0x0a, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0])],
    ['a table that ends early', stack, file([0x7f, 0, 0, 0, 4, 0, 1, 0, 0, 0, 1, 1])],
    ['a table full of one byte', stack, file(Array.from({ length: 100 }, () => 4))],
  ])('knows nothing from %s', (_name, trace, wasm) => {
    expect(placeOf(trace, wasm)).toEqual(nowhere);
  });
});
