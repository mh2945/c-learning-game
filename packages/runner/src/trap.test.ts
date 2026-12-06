import { describe, expect, it } from 'vitest';
import { describeTrap } from './trap.ts';

describe('describeTrap', () => {
  it.each([
    [new WebAssembly.RuntimeError('memory access out of bounds'), '메모리 접근 위반: 배열 범위를 벗어났거나 잘못된 포인터를 썼습니다.'],
    [new WebAssembly.RuntimeError('divide by zero'), '0으로 나눔: 나누는 값이 0인지 확인하세요.'],
    [new WebAssembly.RuntimeError('remainder by zero'), '0으로 나눔: 나누는 값이 0인지 확인하세요.'],
    [new WebAssembly.RuntimeError('integer overflow'), '정수 오버플로: 나눗셈 결과가 int 범위를 넘었습니다.'],
    [new WebAssembly.RuntimeError('float unrepresentable in integer range'), '변환 오류: 실수 값이 정수 범위를 넘었습니다.'],
    [new WebAssembly.RuntimeError('unreachable'), '비정상 종료: abort()가 호출되었거나 실행이 도달하면 안 되는 곳에 도달했습니다.'],
    [new RangeError('Maximum call stack size exceeded'), '스택 오버플로: 재귀 호출이 끝나는지 확인하세요.'],
    [new RangeError('Invalid array length'), '알 수 없는 실행 오류: Invalid array length'],
    [new Error('boom'), '알 수 없는 실행 오류: boom'],
    ['plain string', '알 수 없는 실행 오류: plain string'],
  ])('maps %s', (err, expected) => {
    expect(describeTrap(err)).toBe(expected);
  });
});
