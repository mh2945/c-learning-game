import { describe, expect, it } from 'vitest';
import { codeStart, customSection, functionNames } from './wasm-names.ts';

// Hand-built wasm binaries: just the parts the parser reads.
const enc = new TextEncoder();
const HEADER = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];

function leb(n: number): number[] {
  const out: number[] = [];
  do {
    let byte = n & 0x7f;
    n >>>= 7;
    if (n !== 0) byte |= 0x80;
    out.push(byte);
  } while (n !== 0);
  return out;
}
const str = (s: string): number[] => {
  const bytes = [...enc.encode(s)];
  return [...leb(bytes.length), ...bytes];
};
const section = (id: number, payload: number[]): number[] => [id, ...leb(payload.length), ...payload];
const custom = (name: string, payload: number[]): number[] => section(0, [...str(name), ...payload]);
const nameMap = (names: string[]): number[] => [...leb(names.length), ...names.flatMap((n, i) => [...leb(i), ...str(n)])];
const wasm = (...sections: number[][]): Uint8Array => new Uint8Array([...HEADER, ...sections.flat()]);

describe('functionNames', () => {
  it('reads the function names subsection of the name section', () => {
    const bytes = wasm(
      section(1, [0x00]), // an (empty) type section before it
      custom('name', [...section(0, str('main.wasm')), ...section(1, nameMap(['_start', 'undefined_weak:main']))]),
    );
    expect([...functionNames(bytes)]).toEqual([[0, '_start'], [1, 'undefined_weak:main']]);
  });

  it('handles section sizes that need more than one LEB128 byte', () => {
    const many = Array.from({ length: 40 }, (_, i) => `function_number_${i}`);
    const bytes = wasm(custom('name', section(1, nameMap(many))));
    expect(bytes.length).toBeGreaterThan(128 + HEADER.length);
    expect([...functionNames(bytes).values()]).toEqual(many);
  });

  it('ignores the text in other sections, such as a string literal in data', () => {
    const data = section(11, [0x01, 0x00, 0x41, 0x00, 0x0b, ...str('undefined_weak:main')]);
    expect(functionNames(wasm(data)).size).toBe(0);
  });

  it('ignores other custom sections and other name subsections', () => {
    const bytes = wasm(
      custom('producers', str('undefined_weak:main')),
      custom('name', [...section(0, str('undefined_weak:main')), ...section(2, [0x00])]),
    );
    expect(functionNames(bytes).size).toBe(0);
  });

  it('returns no names when there is no name section', () => {
    expect(functionNames(wasm(section(1, [0x00]))).size).toBe(0);
  });

  it.each([
    ['a bad magic number', new Uint8Array([0x00, 0x61, 0x73, 0x6e, 0x01, 0x00, 0x00, 0x00])],
    ['a section longer than the module', wasm([0x00, 0x7f, 0x01])],
    ['a name longer than its section', wasm(custom('name', section(1, [0x01, 0x00, 0x7f])))],
    ['an unterminated LEB128', wasm([0x00, 0xff, 0xff, 0xff, 0xff, 0xff, 0x01])],
  ])('rejects a malformed module: %s', (_name, bytes) => {
    expect(() => functionNames(bytes)).toThrow(/wasm/);
  });
});

describe('sections', () => {
  const bytes = wasm(section(1, [0x00]), section(10, [0x07, 0x08]), custom('.debug_line', [1, 2, 3]));

  it('finds where the code begins', () => {
    expect(bytes[codeStart(bytes)]).toBe(0x07);
    expect(() => codeStart(wasm(section(1, [0x00])))).toThrow(/no code/);
  });

  it('reads a custom section by its name', () => {
    expect(customSection(bytes, '.debug_line')).toEqual(new Uint8Array([1, 2, 3]));
    expect(customSection(bytes, 'name')).toBeUndefined();
  });
});
