// Finds sections in a wasm binary, and reads function names from its "name" custom section (subsection 1,
// the function name map). Only section headers are walked; code and data are skipped, so text that happens
// to appear in them (a string literal, say) is never mistaken for a name.

const MAGIC_AND_VERSION = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];
const CUSTOM_SECTION = 0;
const CODE_SECTION = 10;
const FUNCTION_NAMES = 1;

class Reader {
  readonly #bytes: Uint8Array;
  pos: number;
  end: number;

  constructor(bytes: Uint8Array, pos: number, end: number) {
    this.#bytes = bytes;
    this.pos = pos;
    this.end = end;
  }

  get done(): boolean {
    return this.pos >= this.end;
  }

  byte(): number {
    if (this.pos >= this.end) throw new Error('malformed wasm: unexpected end');
    return this.#bytes[this.pos++] as number;
  }

  // Unsigned LEB128, at most 5 bytes for a u32.
  u32(): number {
    let result = 0;
    for (let shift = 0; shift < 35; shift += 7) {
      const b = this.byte();
      result += (b & 0x7f) * 2 ** shift;
      if ((b & 0x80) === 0) {
        if (result > 0xffff_ffff) throw new Error('malformed wasm: u32 out of range');
        return result;
      }
    }
    throw new Error('malformed wasm: LEB128 too long');
  }

  // A sub-reader over the next `size` bytes; this reader moves past them.
  take(size: number): Reader {
    if (size > this.end - this.pos) throw new Error('malformed wasm: size past the end');
    const sub = new Reader(this.#bytes, this.pos, this.pos + size);
    this.pos += size;
    return sub;
  }

  rest(): Uint8Array {
    return this.#bytes.subarray(this.pos, this.end);
  }

  name(): string {
    return new TextDecoder().decode(this.take(this.u32()).rest());
  }
}

function* sections(wasm: Uint8Array): Generator<{ id: number; content: Reader }> {
  if (wasm.length < MAGIC_AND_VERSION.length || MAGIC_AND_VERSION.some((b, i) => wasm[i] !== b)) {
    throw new Error('malformed wasm: bad header');
  }
  const module = new Reader(wasm, MAGIC_AND_VERSION.length, wasm.length);
  while (!module.done) {
    const id = module.byte();
    yield { id, content: module.take(module.u32()) };
  }
}

/** Where the code section's content starts in the file: what the line table's addresses count from. */
export function codeStart(wasm: Uint8Array): number {
  for (const { id, content } of sections(wasm)) if (id === CODE_SECTION) return content.pos;
  throw new Error('malformed wasm: no code');
}

/** The content of the first custom section of that name. */
export function customSection(wasm: Uint8Array, name: string): Uint8Array | undefined {
  for (const { id, content } of sections(wasm)) {
    if (id === CUSTOM_SECTION && content.name() === name) return content.rest();
  }
  return undefined;
}

/** Function names by function index, in the section's order. */
export function functionNames(wasm: Uint8Array): Map<number, string> {
  const names = new Map<number, string>();
  for (const { id, content } of sections(wasm)) {
    if (id !== CUSTOM_SECTION || content.name() !== 'name') continue;
    while (!content.done) {
      const subId = content.byte();
      const sub = content.take(content.u32());
      if (subId !== FUNCTION_NAMES) continue;
      for (let count = sub.u32(); count > 0; count--) names.set(sub.u32(), sub.name());
      return names;
    }
  }
  return names;
}
