// clang's undefined-behaviour checks (-fsanitize=undefined). When a check fails, the program calls a
// handler that UBSan's runtime would provide. No such runtime exists for wasm, so the executor provides
// the handlers as imports: each stops the program and says what went wrong and on which line.
//
// The first argument points to data the compiler wrote into the program's memory (layouts in compiler-rt's
// ubsan_handlers.h). A program can also call a handler itself with anything, so nothing read is trusted.

import { isMain, placeText, plainFile } from './lines.ts';

const RECOVERABLE = [
  'add_overflow',
  'sub_overflow',
  'mul_overflow',
  'negate_overflow',
  'divrem_overflow',
  'shift_out_of_bounds',
  'out_of_bounds',
  'local_out_of_bounds',
  'pointer_overflow',
  'type_mismatch_v1',
  'vla_bound_not_positive',
  'float_cast_overflow',
  'load_invalid_value',
  'nonnull_arg',
  'nonnull_return_v1',
  'nullability_arg',
  'nullability_return_v1',
  'invalid_builtin',
  'alignment_assumption',
  'function_type_mismatch',
  'implicit_conversion',
] as const;

/** A pointer read from memory that malloc gave and nothing was put into: memory-runtime fills it with 0xbe. */
const NEVER_SET = 0xbebe_bebe;

const PREFIX = '__ubsan_handle_';
const SUFFIX = '_abort'; // -fno-sanitize-recover=all

export const UB_HANDLERS: readonly string[] = [
  ...RECOVERABLE.map((name) => `${PREFIX}${name}${SUFFIX}`),
  `${PREFIX}builtin_unreachable`,
  `${PREFIX}missing_return`,
];

/** The module wasm-ld imports an allowed undefined symbol from. */
export const UB_IMPORT_MODULE = 'env';

/** Tells wasm-ld which undefined symbols become imports; every other one stays a link error. */
export const UB_SYMBOLS_FILE = { name: 'ub.syms', text: `${UB_HANDLERS.join('\n')}\n` } as const;

export class UndefinedBehaviour extends Error {
  readonly handler: string;
  readonly args: readonly number[];
  constructor(handler: string, args: readonly number[]) {
    super(handler);
    this.name = 'UndefinedBehaviour';
    this.handler = handler;
    this.args = args;
  }
}

/** The handlers by import name. */
export const undefinedImports: Readonly<Record<string, (...args: unknown[]) => never>> = Object.fromEntries(
  UB_HANDLERS.map((handler) => [
    handler,
    (...args: unknown[]): never => {
      // A program that declares a handler itself can pass an i64 (a bigint) or a double.
      throw new UndefinedBehaviour(handler, args.map((a) => Math.trunc(Number(a)) || 0));
    },
  ]),
);

const MAX_TEXT_BYTES = 200;

interface TypeInfo {
  /** Bits and sign of an integer type; undefined for any other type. */
  int: { bits: number; signed: boolean } | undefined;
  /** As clang prints it, quotes removed: "int", "int[3][4]", "struct Node". */
  name: string;
}

/** Reads guest memory. An address outside it reads as zeros or an empty text. */
class Guest {
  readonly #view: DataView;
  constructor(memory: ArrayBufferLike) {
    this.#view = new DataView(memory);
  }

  #has(at: number, size: number): boolean {
    return at >= 0 && at + size <= this.#view.byteLength;
  }
  u8(at: number): number {
    return this.#has(at, 1) ? this.#view.getUint8(at) : 0;
  }
  u16(at: number): number {
    return this.#has(at, 2) ? this.#view.getUint16(at, true) : 0;
  }
  u32(at: number): number {
    return this.#has(at, 4) ? this.#view.getUint32(at, true) : 0;
  }
  text(at: number): string {
    const bytes: number[] = [];
    for (let b = this.u8(at); b !== 0 && bytes.length < MAX_TEXT_BYTES; b = this.u8(at + bytes.length)) bytes.push(b);
    return new TextDecoder().decode(new Uint8Array(bytes));
  }
  type(at: number): TypeInfo {
    const info = this.u16(at + 2);
    const bits = 2 ** ((info >> 1) & 0xf);
    return {
      int: this.u16(at) === 0 && bits <= 64 ? { bits, signed: (info & 1) === 1 } : undefined,
      name: /^'([^']+)'/.exec(this.text(at + 4))?.[1] ?? '',
    };
  }
  /** An integer argument: the value itself up to 32 bits, else the address of the value. */
  int(arg: number, type: TypeInfo): bigint {
    const { bits, signed } = type.int ?? { bits: 32, signed: true };
    if (bits <= 32) return BigInt(signed ? arg | 0 : arg >>> 0);
    const at = arg >>> 0;
    if (!this.#has(at, 8)) return 0n;
    return signed ? this.#view.getBigInt64(at, true) : this.#view.getBigUint64(at, true);
  }
}

// Only names of C's own types are repeated: the text comes from the program's memory.
const PLAIN_TYPE = /^(?:_Bool|bool|(?:(?:signed|unsigned|short|long|int|char|float|double) ?){1,4})$/;

const plainName = (type: TypeInfo, fallback: string): string => (PLAIN_TYPE.test(type.name) ? type.name : fallback);

/** The pointer that points nowhere, in each language's own words. */
export const NULL_WORDS = {
  c: {
    nothing: 'NULL 포인터',
    by: 'NULL 포인터로',
    given: 'NULL을 받지 않는 함수에 NULL 포인터를',
    or: 'NULL을',
    check: '포인터가 NULL인지 먼저 확인하십시오.',
  },
  cpp: {
    nothing: 'nullptr',
    by: 'nullptr인 포인터로',
    given: 'nullptr를 받지 않는 함수에 nullptr를',
    or: 'nullptr를',
    check: '포인터가 nullptr인지 먼저 확인하십시오.',
  },
} as const;

const ARITHMETIC: Readonly<Record<string, string>> = {
  add_overflow: '덧셈 결과가',
  sub_overflow: '뺄셈 결과가',
  mul_overflow: '곱셈 결과가',
  negate_overflow: '부호를 바꾼 결과가',
};

// What a checked memory access was for (TypeCheckKind in clang's CodeGenFunction.h).
const ACCESS = ['값을 읽으려', '값을 쓰려', '접근하려', '멤버에 접근하려', '멤버 함수를 부르려'] as const;

const overflow = (line: string, what: string, type: TypeInfo): string =>
  `정수 오버플로: ${line}${what} ${plainName(type, '정수형')}의 범위를 넘었습니다.`;

function shiftReason(line: string, left: bigint, count: bigint, type: TypeInfo): string {
  const bits = BigInt(type.int?.bits ?? 32);
  const name = plainName(type, '이');
  if (count < 0n || count >= bits) {
    return `잘못된 시프트: ${line}시프트 수가 ${count}입니다. ${name} 값은 0부터 ${bits - 1n}까지만 시프트할 수 있습니다.`;
  }
  if (left < 0n) return `잘못된 시프트: ${line}음수를 왼쪽으로 시프트했습니다.`;
  return `잘못된 시프트: ${line}시프트 결과가 ${plainName(type, '정수형')}의 범위를 넘었습니다.`;
}

function outOfBoundsReason(line: string, index: bigint, array: TypeInfo): string {
  // The first size belongs to the array that was indexed: g[r] on int g[3][4] has the type int[3][4].
  const size = /\[(\d{1,10})\]/.exec(array.name)?.[1];
  if (size === undefined) return `배열 범위 초과: ${line}배열의 범위를 벗어났습니다. 인덱스가 ${index}입니다.`;
  return (
    `배열 범위 초과: ${line}칸이 ${size}개인 배열의 범위를 벗어났습니다. ` +
    `인덱스가 ${index}인데, 쓸 수 있는 인덱스는 0부터 ${BigInt(size) - 1n}까지입니다.`
  );
}

/**
 * Why the program stopped, in Korean. `memory` is the program's memory, if it has one; `several`, whether it was compiled
 * from several source files; `cpp`, whether it is a program in C++.
 */
export function describeUndefined(
  { handler, args }: UndefinedBehaviour,
  memory: ArrayBufferLike | undefined,
  { several = false, cpp = false }: { several?: boolean; cpp?: boolean } = {},
): string {
  const words = NULL_WORDS[cpp ? 'cpp' : 'c'];
  const guest = new Guest(memory ?? new ArrayBuffer(0));
  const name = handler.slice(PREFIX.length).replace(SUFFIX, '');
  // Every data block but the bounds pass's starts with a location { file, line, column }, mostly followed by a type.
  const data = (args[0] ?? 0) >>> 0;
  const source = name === 'local_out_of_bounds' ? undefined : plainFile(guest.text(guest.u32(data)));
  const line = source === undefined ? '' : placeText({ line: guest.u32(data + 4), ...(several || !isMain(source) ? { file: source } : {}) });
  const type = guest.type(guest.u32(data + 12));
  const second = args[1] ?? 0;
  const third = args[2] ?? 0;

  const arithmetic = Object.hasOwn(ARITHMETIC, name) ? ARITHMETIC[name] : undefined;
  if (arithmetic !== undefined) return overflow(line, arithmetic, type);

  switch (name) {
    case 'divrem_overflow':
      return guest.int(third, type) === 0n
        ? `0으로 나눔: ${line}나누는 값이 0입니다. 나누기 전에 0인지 확인하십시오.`
        : overflow(line, '나눗셈 결과가', type);
    case 'shift_out_of_bounds':
      return shiftReason(line, guest.int(second, type), guest.int(third, guest.type(guest.u32(data + 16))), type);
    case 'out_of_bounds':
      return outOfBoundsReason(line, guest.int(second, guest.type(guest.u32(data + 16))), type);
    case 'local_out_of_bounds':
      return '메모리 접근 위반: 배열이나 할당받은 공간의 범위를 벗어났습니다.';
    case 'type_mismatch_v1': {
      const address = second >>> 0;
      const what = ACCESS[guest.u8(data + 17)] ?? '접근하려';
      if (address === 0) return `${words.nothing} 접근: ${line}${words.by} ${what} 했습니다. ${words.check}`;
      if (address >= NEVER_SET && address < NEVER_SET + 4096) {
        return `값을 넣지 않은 포인터: ${line}할당받은 뒤 값을 넣지 않은 포인터로 ${what} 했습니다. 가리킬 주소나 ${words.or} 먼저 넣으십시오.`;
      }
      const align = 2 ** (guest.u8(data + 16) & 0x1f);
      return address % align === 0
        ? `메모리 접근 위반: ${line}배열이나 할당받은 공간의 범위를 벗어났습니다.`
        : `잘못된 포인터: ${line}포인터가 ${plainName(type, '그 자료형의')} 값이 놓일 수 없는 주소를 가리킵니다.`;
    }
    case 'pointer_overflow':
      return second === 0
        ? `${words.nothing} 접근: ${line}${words.by} 다른 칸의 주소를 계산하려 했습니다. ${words.check}`
        : `잘못된 포인터: ${line}포인터를 계산한 결과가 메모리의 범위를 벗어났습니다.`;
    case 'nonnull_arg':
      return `${words.nothing} 접근: ${line}${words.given} 넘겼습니다. ${words.check}`;
    case 'vla_bound_not_positive':
      return `배열 크기 오류: ${line}배열의 칸 수가 ${guest.int(second, type)}입니다. 칸 수는 1 이상이어야 합니다.`;
    case 'float_cast_overflow':
      return `변환 오류: ${line}실수 값이 ${plainName(guest.type(guest.u32(data + 16)), '정수형')}의 범위를 넘었습니다.`;
    case 'load_invalid_value':
      return `잘못된 값: ${line}읽은 변수에 ${type.name === '_Bool' || type.name === 'bool' ? type.name : '그 자료형'}이 가질 수 없는 값이 들어 있습니다. 값을 넣지 않은 변수인지 확인하십시오.`;
    case 'missing_return':
      // Only C++ checks it: C lets such a function end, and only its result may not be used.
      return `반환값 없음: ${line}정의한 함수가 값을 돌려주지 않고 끝났습니다. 모든 갈래에 return이 있는지 확인하십시오.`;
    default:
      return `미정의 동작: ${line}${cpp ? 'C++' : 'C'} 표준이 결과를 정하지 않은 일을 해서 멈췄습니다.`;
  }
}
