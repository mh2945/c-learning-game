const RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/memory access out of bounds/, '메모리 접근 위반: 배열 범위를 벗어났거나 잘못된 포인터를 썼습니다.'],
  [/divide by zero|remainder by zero/, '0으로 나눔: 나누는 값이 0인지 확인하세요.'],
  [/integer overflow/, '정수 오버플로: 나눗셈 결과가 int 범위를 넘었습니다.'],
  [/float unrepresentable/, '변환 오류: 실수 값이 정수 범위를 넘었습니다.'],
  [/unreachable/, '비정상 종료: abort()가 호출되었거나 실행이 도달하면 안 되는 곳에 도달했습니다.'],
];

export function describeTrap(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (err instanceof RangeError && /call stack/i.test(message)) {
    return '스택 오버플로: 재귀 호출이 끝나는지 확인하세요.';
  }
  for (const [pattern, reason] of RULES) {
    if (pattern.test(message)) return reason;
  }
  return `알 수 없는 실행 오류: ${message}`;
}
