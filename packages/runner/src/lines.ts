// Where in its source a program stopped. The engine's stack trace holds each frame's function and offset in the wasm
// file, and the program carries clang's line tables (-gline-tables-only, DWARF 4 ".debug_line") of its own source files
// only, so the first frame the tables know is the learner's, and the frame above it the library function called there.

import { customSection, functionNames, codeStart } from './wasm-names.ts';

export interface Place {
  /** The source file, only for a program of several. */
  file?: string;
  /** 0 when unknown. */
  line: number;
  /** The library function the program's own code had called when the program stopped, by its C name. */
  callee: string | undefined;
}

const NOWHERE: Place = { line: 0, callee: undefined };

/** "3번째 줄에서 ", after the file's name in a program of several files; empty when the line is unknown. */
export const placeText = ({ file, line }: Pick<Place, 'file' | 'line'>): string =>
  line > 0 ? `${file === undefined ? '' : `${file}의 `}${line}번째 줄에서 ` : '';

/** A source file's plain name; undefined for anything a program could not have called a file of its own (files.ts). */
export const plainFile = (path: string): string | undefined => /^(?:\.\/)?([a-z][a-z0-9_]{0,19}\.[ch])$/.exec(path)?.[1];

interface Row {
  address: number;
  line: number;
  /** Its file's name as the table has it. */
  file: string | undefined;
  /** The row ends its run of code: none of the program's own code follows. */
  end: boolean;
}

// The standard opcodes of DWARF 4, §6.2.5.2 and 6.2.5.3.
const OP = { extended: 0, copy: 1, advancePc: 2, advanceLine: 3, setFile: 4, constAddPc: 8, fixedAdvancePc: 9 } as const;
const EXTENDED = { endSequence: 1, setAddress: 2 } as const;

/** The rows of the line tables, by address within the code section, and how many source files were compiled. Anything
 * unexpected ends the reading. */
function readRows(table: Uint8Array): { rows: Row[]; units: number } {
  const view = new DataView(table.buffer, table.byteOffset, table.byteLength);
  const rows: Row[] = [];
  let units = 0;
  let at = 0;
  const text = (): string => {
    const end = table.indexOf(0, at);
    const bytes = table.subarray(at, end === -1 ? table.length : end);
    at += bytes.length + 1;
    return new TextDecoder().decode(bytes);
  };
  const leb = (signed: boolean): number => {
    let value = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = view.getUint8(at++);
      value += (byte & 0x7f) * 2 ** shift;
      shift += 7;
    } while (byte & 0x80);
    return signed && byte & 0x40 ? value - 2 ** shift : value;
  };

  while (at + 4 < view.byteLength) {
    const unitEnd = at + 4 + view.getUint32(at, true);
    if (view.getUint16(at + 4, true) !== 4) return { rows, units };
    units++;
    const programStart = at + 10 + view.getUint32(at + 6, true);
    const minLength = view.getUint8(at + 10);
    const lineBase = view.getInt8(at + 13);
    const lineRange = view.getUint8(at + 14);
    const opcodeBase = view.getUint8(at + 15);
    const operands = [0, ...table.subarray(at + 16, at + 15 + opcodeBase)];
    at += 15 + opcodeBase;
    while (at < programStart && text() !== '');
    const files: (string | undefined)[] = [undefined]; // counted from 1
    for (let name = text(); at < programStart && name !== ''; name = text()) {
      files.push(name);
      for (let k = 0; k < 3; k++) leb(false); // its folder, time and size
    }
    at = programStart;
    let address = 0;
    let line = 1;
    let file = files[1];
    while (at < unitEnd) {
      const op = view.getUint8(at++);
      if (op >= opcodeBase) {
        address += Math.floor((op - opcodeBase) / lineRange) * minLength;
        line += lineBase + ((op - opcodeBase) % lineRange);
        rows.push({ address, line, file, end: false });
      } else if (op === OP.extended) {
        const next = leb(false) + at;
        const kind = view.getUint8(at);
        if (kind === EXTENDED.setAddress) address = view.getUint32(at + 1, true);
        if (kind === EXTENDED.endSequence) {
          rows.push({ address, line, file, end: true });
          address = 0;
          line = 1;
          file = files[1];
        }
        at = next;
      } else if (op === OP.copy) rows.push({ address, line, file, end: false });
      else if (op === OP.advancePc) address += leb(false) * minLength;
      else if (op === OP.advanceLine) line += leb(true);
      else if (op === OP.setFile) file = files[leb(false)];
      else if (op === OP.constAddPc) address += Math.floor((255 - opcodeBase) / lineRange) * minLength;
      else if (op === OP.fixedAdvancePc) {
        address += view.getUint16(at, true);
        at += 2;
      } else for (let k = operands[op] ?? 0; k > 0; k--) leb(false);
    }
    at = unitEnd;
  }
  return { rows, units };
}

function rowAt(rows: readonly Row[], address: number): Row | undefined {
  let best: Row | undefined;
  for (const row of rows) {
    if (row.address <= address && (best === undefined || row.address >= best.address)) best = row;
  }
  return best?.end === true ? undefined : best;
}

// "at f (wasm://wasm/main.wasm-0001e0a2:wasm-function[12]:0x42c)" in Chromium, "f@...:wasm-function[12]:0x42c" in Firefox.
const FRAME = /wasm-function\[(\d{1,7})\]:0x([0-9a-f]{1,8})/g;

/** `stack` is the error's stack trace, `wasm` the program's file. Never throws: a place is a help, not a must. */
export function placeOf(stack: string | undefined, wasm: Uint8Array | undefined): Place {
  if (stack === undefined || wasm === undefined) return NOWHERE;
  try {
    const table = customSection(wasm, '.debug_line');
    if (table === undefined) return NOWHERE;
    const { rows, units } = readRows(table);
    const start = codeStart(wasm);
    let above: number | undefined;
    for (const [, index, offset] of stack.matchAll(FRAME)) {
      const row = rowAt(rows, Number.parseInt(offset ?? '', 16) - start);
      if (row !== undefined && row.line > 0) {
        const name = above === undefined ? undefined : functionNames(wasm).get(above);
        const place: Place = { line: row.line, callee: name?.replace(/^__(?:wrap|asan)_/, '') };
        const source = plainFile(row.file ?? '');
        // One file compiled, and stopped in it: there is nothing to tell apart.
        return source === undefined || (units === 1 && source === 'main.c') ? place : { file: source, ...place };
      }
      above = Number(index);
    }
  } catch {
    // A table this reader does not know, or a program that changed its own sections.
  }
  return NOWHERE;
}

/** Whether `wasm` was compiled from several source files. */
export function hasSeveralSources(wasm: Uint8Array | undefined): boolean {
  try {
    const table = wasm === undefined ? undefined : customSection(wasm, '.debug_line');
    return table !== undefined && readRows(table).units > 1;
  } catch {
    return false;
  }
}
