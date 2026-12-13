// What the memory checker (memory-runtime.ts) found, in words. The numbers come from the program, which can also call
// the import itself with anything, so nothing here trusts them beyond printing them.

import { isCpp, placeOf, placeText, type Place } from './lines.ts';
import {
  LEAK_IMPORT,
  MEMORY_IMPORT,
  REPORT_KINDS,
  SHADOW,
  TAKEN_IMPORT,
  TRACED_BLOCKS,
  WRAPPED_FUNCTIONS,
  type ReportKind,
} from './memory-runtime.ts';
import { STACK_OVERFLOW_REASON } from './trap.ts';
import { NULL_WORDS } from './undefined.ts';

export interface MemoryReport {
  kind: ReportKind;
  /** The first byte that may not be used. */
  at: number;
  /** The first byte of the whole access, and its size. */
  start: number;
  size: number;
  /** The variable or block the access was meant for; size 0 when unknown. */
  object: number;
  objectSize: number;
  /** Why `at` may not be used (SHADOW). */
  shadow: number;
}

export class MemoryError extends Error {
  readonly report: MemoryReport;
  constructor(report: MemoryReport) {
    super(report.kind);
    this.name = 'MemoryError';
    this.report = report;
  }
}

// The learner's frame can lie below more library frames than an engine keeps by default (10 in Chromium).
const TRACE_FRAMES = 40;

export function withLongTrace<T>(make: () => T): T {
  const traced = Error as unknown as { stackTraceLimit?: number };
  const before = traced.stackTraceLimit;
  traced.stackTraceLimit = TRACE_FRAMES;
  try {
    return make();
  } finally {
    if (before === undefined) delete traced.stackTraceLimit;
    else traced.stackTraceLimit = before;
  }
}

export const memoryImports: Readonly<Record<string, (...args: unknown[]) => never>> = {
  [MEMORY_IMPORT]: (...args: unknown[]): never => {
    const [kind = 0, at = 0, start = 0, size = 0, object = 0, objectSize = 0, shadow = 0] = args.map((a) => Math.trunc(Number(a)) >>> 0);
    throw withLongTrace(
      () => new MemoryError({ kind: REPORT_KINDS[kind] ?? 'read', at, start, size, object, objectSize, shadow }),
    );
  },
};

/** What one run left allocated when it ended. */
export interface LeakWatch {
  imports: Readonly<Record<string, (...args: unknown[]) => void>>;
  /** In words, for the program's `file`; undefined when it gave everything back or never came to its end. */
  describe(file: Uint8Array | undefined): string | undefined;
}

export function watchLeaks(): LeakWatch {
  const traces = new Map<number, Error>();
  let left: { blocks: number; bytes: number; first: number } | undefined;
  const whole = (n: unknown): number => Math.trunc(Number(n)) >>> 0;
  return {
    imports: {
      [TAKEN_IMPORT]: (number) => {
        const key = whole(number);
        if (key < TRACED_BLOCKS) traces.set(key, withLongTrace(() => new Error()));
      },
      [LEAK_IMPORT]: (blocks, bytes, first) => {
        left = { blocks: whole(blocks), bytes: whole(bytes), first: whole(first) };
      },
    },
    describe: (file) => {
      if (left === undefined) return undefined;
      const { blocks, bytes, first } = left;
      const from = placeText(placeOf(traces.get(first)?.stack, file));
      const what =
        blocks === 1
          ? `${from}할당받은 ${bytes}바이트를 끝까지 돌려주지 않았습니다.`
          : `끝까지 돌려주지 않은 것이 ${blocks}개, 모두 ${bytes}바이트입니다.${from === '' ? '' : ` 처음 것은 ${from}할당받았습니다.`}`;
      return `돌려주지 않은 메모리: ${what} ${isCpp(file) ? CPP_WORDS.giveBack : C_WORDS.giveBack}`;
    },
  };
}

/** What to do about it, in each language's own words. */
const C_WORDS = {
  giveBack: '다 쓴 메모리는 free 함수로 돌려주십시오.',
  onlyOnce: 'free 함수는 할당 한 번에 한 번만 부르십시오.',
  sameAddress: 'malloc 함수가 준 주소를 그대로 넘기십시오.',
  notAfter: 'free나 realloc에 넘긴 뒤에는 그 포인터를 쓰지 마십시오.',
} as const;
const CPP_WORDS: Readonly<Record<keyof typeof C_WORDS, string>> = {
  giveBack: 'new로 받은 것은 delete로, new[]로 받은 것은 delete[]로 돌려주십시오.',
  onlyOnce: 'delete는 new 한 번에 한 번만 쓰십시오. 객체를 복사했다면 두 객체가 같은 포인터를 지녔는지 확인하십시오.',
  sameAddress: 'new가 준 주소를 그대로 delete하십시오.',
  notAfter:
    'delete한 뒤에는 그 포인터를 쓰지 마십시오. 직접 delete하지 않았다면, 벡터나 문자열이 자라면서 자리를 옮겼거나, 복사한 다른 객체가 같은 메모리를 먼저 delete한 것입니다.',
};

const POINTER_CHECK = '포인터에 올바른 주소를 넣었는지 확인하십시오.';
const SCANF = new Set(['scanf', 'fscanf', 'sscanf', 'vscanf', 'vfscanf', 'vsscanf']);
/** Functions that always write a text with its NUL: the byte learners forget. scanf says so itself ('word'). */
const WRITES_TEXT = new Set(['strcpy', 'strcat', 'strncat', 'sprintf', 'snprintf', 'vsprintf', 'vsnprintf']);

// The names a reason may repeat: the function name comes from the program's file, which a learner's code can shape.
const LIBRARY_FUNCTIONS = new Set([
  ...WRAPPED_FUNCTIONS,
  ...WRITES_TEXT,
  ...SCANF,
  ...['printf', 'fprintf', 'vprintf', 'puts', 'strdup', 'qsort', 'memcpy', 'memmove', 'memset'],
]);

/** Why the program stopped, in Korean; `cpp`, whether it is a program in C++. */
export function describeMemory(report: MemoryReport, place: Place, cpp = false): string {
  const words = cpp ? CPP_WORDS : C_WORDS;
  const { kind, at, start, size, object, objectSize, shadow } = report;
  const callee = place.callee !== undefined && LIBRARY_FUNCTIONS.has(place.callee) ? place.callee : undefined;
  const line = placeText(place);
  const who = `${line}${callee === undefined ? '' : `${callee} 함수가 `}`;
  const writes = kind === 'write' || kind === 'size' || kind === 'word';
  const use = writes ? '에 값을 쓰려 했습니다.' : '의 값을 읽으려 했습니다.';

  if (kind === 'stack') return STACK_OVERFLOW_REASON;
  if (kind === 'file') {
    const to = `${line}${callee ?? '파일'} 함수에`;
    if (at === 0) {
      return `열지 못한 파일: ${to} 파일 대신 NULL을 넘겼습니다. fopen 함수가 NULL을 내놓았는지 먼저 확인하십시오.`;
    }
    return shadow === SHADOW.freed
      ? `닫은 파일: ${to} 이미 닫은 파일을 넘겼습니다. fclose 함수로 닫은 뒤에는 그 파일을 쓰지 마십시오.`
      : `잘못된 파일: ${to} 연 파일이 아닌 것을 넘겼습니다. fopen 함수가 준 포인터를 그대로 넘기십시오.`;
  }
  if (kind === 'free-twice') {
    return `두 번 해제: ${line}이미 돌려준 메모리를 다시 돌려주려 했습니다. ${words.onlyOnce}`;
  }
  if (kind === 'free-other') {
    return `잘못된 해제: ${line}할당받은 메모리의 시작 주소가 아닌 포인터를 돌려주려 했습니다. ${words.sameAddress}`;
  }

  switch (shadow) {
    case SHADOW.freed:
      return `해제한 메모리 접근: ${who}이미 돌려준 메모리${use} ${words.notAfter}`;
    case SHADOW.returned:
      return `사라진 변수 접근: ${who}이미 끝난 함수의 지역 변수${writes ? '에 값을 쓰려' : '를 읽으려'} 했습니다. 지역 변수는 함수가 끝나면 사라집니다.`;
    case SHADOW.scope:
      return `사라진 변수 접근: ${who}이미 끝난 블록의 변수${writes ? '에 값을 쓰려' : '를 읽으려'} 했습니다. 블록 안에서 선언한 변수는 블록이 끝나면 사라집니다.`;
    default:
  }

  const known = objectSize > 0 && at >= object;
  if (!known && objectSize === 0) {
    if (callee !== undefined && SCANF.has(callee) && writes) {
      return `잘못된 포인터: ${who}변수가 없는 주소에 값을 쓰려 했습니다. 변수 앞에 &를 붙였는지 확인하십시오.`;
    }
    if (at === 0) {
      const { nothing, by, check } = NULL_WORDS[cpp ? 'cpp' : 'c'];
      return `${nothing} 접근: ${who}${by} 값을 ${writes ? '쓰려' : '읽으려'} 했습니다. ${check}`;
    }
    return `잘못된 포인터: ${who}변수도 할당받은 메모리도 없는 주소${use} ${POINTER_CHECK}`;
  }

  const heap = shadow === SHADOW.heap;
  const title = heap ? '할당 범위 초과' : '배열 범위 초과';
  const room = object + objectSize - start;
  if (known && start >= object && room >= 0) {
    if (kind === 'text') {
      return `문자열 오류: ${who}널 문자를 찾지 못하고 ${objectSize}바이트 공간의 끝을 지나쳤습니다. 배열에 널 문자가 들어갈 칸이 있는지 확인하십시오.`;
    }
    if (kind === 'size' && callee !== undefined) {
      return `${title}: ${line}${callee} 함수에 넘긴 크기는 ${size}인데, 쓸 수 있는 자리는 ${room}바이트입니다.`;
    }
    if (callee !== undefined) {
      const verb = writes ? '쓰려 했는데, 쓸' : '읽으려 했는데, 읽을';
      const nul = kind === 'word' || (writes && WRITES_TEXT.has(callee)) ? ' 글자 뒤의 널 문자도 한 칸을 씁니다.' : '';
      return `${title}: ${who}${size}바이트를 ${verb} 수 있는 자리는 ${room}바이트입니다.${nul}`;
    }
  }

  const space = heap ? `할당받은 ${objectSize}바이트` : `${objectSize}바이트 공간`;
  const outside = `${title}: ${who}${space} 밖${use}`;
  const offset = start - object;
  if (callee !== undefined || size === 0 || offset % size !== 0 || objectSize % size !== 0) return outside;
  const last = objectSize / size - 1;
  const usable = last === 0 ? '0뿐입니다.' : `0부터 ${last}까지입니다.`;
  return `${outside} ${size}바이트 칸으로 세면 인덱스가 ${offset / size}인데, 쓸 수 있는 인덱스는 ${usable}`;
}
