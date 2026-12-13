import { LIMITS } from './limits.ts';

const OUT_OF_BOUNDS = /memory access out of bounds/;

export const STACK_OVERFLOW_REASON = '스택 오버플로: 재귀 호출이 끝나는지, 지역 배열이 너무 크지 않은지 확인하십시오.';

// A call through a pointer that holds NULL, a number, or a function of another type. Each engine has its own words.
const BAD_CALL = /signature mismatch|indirect call|table index is out of bounds|undefined element|uninitialized element/i;

const RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [OUT_OF_BOUNDS, '메모리 접근 위반: 배열 범위를 벗어났거나 잘못된 포인터를 썼습니다.'],
  [/divide by zero|remainder by zero/, '0으로 나눔: 나누는 값이 0인지 확인하십시오.'],
  [/integer overflow/, '정수 오버플로: 나눗셈 결과가 int 범위를 넘었습니다.'],
  [/float unrepresentable/, '변환 오류: 실수 값이 정수 범위를 넘었습니다.'],
  [/unreachable/, '비정상 종료: abort()가 호출되었거나 실행이 도달하면 안 되는 곳에 도달했습니다.'],
];

/** The program's stack pointer (as u32) and where its stack began. */
export interface StackState {
  pointer: number;
  high: number;
}

// The stack grows down from `high`, with nothing but the memory checker's marks between it and address 0
// (limits.ts). So an exhausted stack leaves the pointer below its room, or wrapped around to a huge address,
// and the next frame access can trap as out of bounds. Without that, a deep recursion reads as RangeError only
// when the engine's own stack runs out first.
const isExhausted = ({ pointer, high }: StackState): boolean => pointer > high || pointer < high - LIMITS.stackSizeBytes;

/** Whether the program gave up itself: what abort() and a failed assert end in. */
export const isAbort = (err: unknown): boolean => err instanceof WebAssembly.RuntimeError && /unreachable/.test(err.message);

const ASSERT_FAILED = /^Assertion failed: (.*) \(([^:\n]+): [^:\n]+: (\d+)\)$/;

/** Why a program stopped by its own assert did, from the line the C library wrote as its last words. */
export function describeAssert(stderr: string, several: boolean): string | undefined {
  const [, condition = '', file = '', line = ''] = ASSERT_FAILED.exec(stderr.trimEnd().split('\n').at(-1) ?? '') ?? [];
  if (condition === '') return undefined;
  const shown = condition.length > 60 ? `${condition.slice(0, 60)}…` : condition;
  return `assert 실패: ${several ? `${file}의 ` : ''}${line}번째 줄에 적은 조건이 거짓입니다. 그 조건은 ${shown}입니다. 어느 값이 잘못되었는지 여기에서부터 거슬러 올라가 보십시오.`;
}

/** `where` says where it stopped, empty when unknown (placeText); `cpp`, whether it is a program in C++. */
export function describeTrap(err: unknown, stack?: StackState, where = '', cpp = false): string {
  const message = err instanceof Error ? err.message : String(err);
  if (err instanceof RangeError && /call stack/i.test(message)) return STACK_OVERFLOW_REASON;
  if (
    err instanceof WebAssembly.RuntimeError &&
    OUT_OF_BOUNDS.test(message) &&
    stack !== undefined &&
    isExhausted(stack)
  ) {
    return STACK_OVERFLOW_REASON;
  }
  if (err instanceof WebAssembly.RuntimeError && BAD_CALL.test(message)) {
    return `잘못된 함수 포인터: ${where}함수 포인터로 함수를 부를 수 없습니다. 포인터가 ${cpp ? 'nullptr' : 'NULL'}인지, 가리키는 함수의 반환형과 매개변수가 포인터의 형과 같은지 확인하십시오.`;
  }
  for (const [pattern, reason] of RULES) {
    if (pattern.test(message)) return reason;
  }
  return `알 수 없는 실행 오류: ${message}`;
}
