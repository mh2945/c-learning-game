import { LIMITS } from './limits.ts';

const OUT_OF_BOUNDS = /memory access out of bounds/;

export const STACK_OVERFLOW_REASON = '스택 오버플로: 재귀 호출이 끝나는지, 지역 배열이 너무 크지 않은지 확인하십시오.';

const RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [OUT_OF_BOUNDS, '메모리 접근 위반: 배열 범위를 벗어났거나 잘못된 포인터를 썼습니다.'],
  [/divide by zero|remainder by zero/, '0으로 나눔: 나누는 값이 0인지 확인하십시오.'],
  [/integer overflow/, '정수 오버플로: 나눗셈 결과가 int 범위를 넘었습니다.'],
  [/float unrepresentable/, '변환 오류: 실수 값이 정수 범위를 넘었습니다.'],
  [/unreachable/, '비정상 종료: abort()가 호출되었거나 실행이 도달하면 안 되는 곳에 도달했습니다.'],
];

// `stackPointer` is the program's __stack_pointer (as u32) when it trapped, if known. The linker
// puts the stack at [0, stackSizeBytes) growing down, so an exhausted stack wraps the pointer past
// stackSizeBytes and the next frame access traps as out of bounds. Without that, a deep recursion
// reads as RangeError only when the engine's own stack runs out first.
export function describeTrap(err: unknown, stackPointer?: number): string {
  const message = err instanceof Error ? err.message : String(err);
  if (err instanceof RangeError && /call stack/i.test(message)) return STACK_OVERFLOW_REASON;
  if (
    err instanceof WebAssembly.RuntimeError &&
    OUT_OF_BOUNDS.test(message) &&
    stackPointer !== undefined &&
    stackPointer > LIMITS.stackSizeBytes
  ) {
    return STACK_OVERFLOW_REASON;
  }
  for (const [pattern, reason] of RULES) {
    if (pattern.test(message)) return reason;
  }
  return `알 수 없는 실행 오류: ${message}`;
}
