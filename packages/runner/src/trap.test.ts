import { describe, expect, it } from 'vitest';
import { describeTrap } from './trap.ts';

const STACK = '스택 오버플로: 재귀 호출이 끝나는지, 지역 배열이 너무 크지 않은지 확인하십시오.';
const FUNCTION =
  '잘못된 함수 포인터: 함수 포인터로 함수를 부를 수 없습니다. 포인터가 NULL인지, 가리키는 함수의 반환형과 매개변수가 포인터의 형과 같은지 확인하십시오.';
const OOB = '메모리 접근 위반: 배열 범위를 벗어났거나 잘못된 포인터를 썼습니다.';

describe('describeTrap', () => {
  it.each([
    [new WebAssembly.RuntimeError('memory access out of bounds'), OOB],
    [new WebAssembly.RuntimeError('divide by zero'), '0으로 나눔: 나누는 값이 0인지 확인하십시오.'],
    [new WebAssembly.RuntimeError('remainder by zero'), '0으로 나눔: 나누는 값이 0인지 확인하십시오.'],
    [new WebAssembly.RuntimeError('integer overflow'), '정수 오버플로: 나눗셈 결과가 int 범위를 넘었습니다.'],
    [new WebAssembly.RuntimeError('float unrepresentable in integer range'), '변환 오류: 실수 값이 정수 범위를 넘었습니다.'],
    [new WebAssembly.RuntimeError('unreachable'), '비정상 종료: abort()가 호출되었거나 실행이 도달하면 안 되는 곳에 도달했습니다.'],
    [new WebAssembly.RuntimeError('null function or function signature mismatch'), FUNCTION],
    [new WebAssembly.RuntimeError('indirect call to null'), FUNCTION],
    [new WebAssembly.RuntimeError('table index is out of bounds'), FUNCTION],
    [new RangeError('Maximum call stack size exceeded'), STACK],
    [new RangeError('Invalid array length'), '알 수 없는 실행 오류: Invalid array length'],
    [new Error('boom'), '알 수 없는 실행 오류: boom'],
    ['plain string', '알 수 없는 실행 오류: plain string'],
  ])('maps %s', (err, expected) => {
    expect(describeTrap(err)).toBe(expected);
  });

  it('names the line of a bad call through a pointer when it is known', () => {
    const err = new WebAssembly.RuntimeError('function signature mismatch');
    expect(describeTrap(err, undefined, '7번째 줄에서 ')).toBe(FUNCTION.replace('함수 포인터로 함수를', '7번째 줄에서 함수 포인터로 함수를'));
  });

  // An unchecked program's stack is [0, 1 MiB), so an exhausted one wraps __stack_pointer (read as u32) to just
  // under 4 GiB. A checked program's begins above the checker's marks, so an exhausted one can stop short of 0.
  const unchecked = 1_048_576;
  const checked = 10_878_976;

  it('reports an out-of-bounds trap with the stack pointer outside the stack as stack overflow', () => {
    const oob = new WebAssembly.RuntimeError('memory access out of bounds');
    expect(describeTrap(oob, { pointer: 4_294_815_840, high: unchecked })).toBe(STACK);
    expect(describeTrap(oob, { pointer: unchecked + 1, high: unchecked })).toBe(STACK);
    expect(describeTrap(oob, { pointer: 4_294_815_840, high: checked })).toBe(STACK);
    expect(describeTrap(oob, { pointer: checked - 1_048_577, high: checked })).toBe(STACK);
  });

  it('keeps an out-of-bounds trap with the stack pointer inside the stack as a memory error', () => {
    const oob = new WebAssembly.RuntimeError('memory access out of bounds');
    expect(describeTrap(oob, { pointer: unchecked, high: unchecked })).toBe(OOB);
    expect(describeTrap(oob, { pointer: 0, high: unchecked })).toBe(OOB);
    expect(describeTrap(oob, { pointer: checked - 1_048_576, high: checked })).toBe(OOB);
  });

  it('uses the stack pointer only for out-of-bounds runtime errors', () => {
    const exhausted = { pointer: 4_294_815_840, high: unchecked };
    expect(describeTrap(new WebAssembly.RuntimeError('divide by zero'), exhausted)).toBe(
      '0으로 나눔: 나누는 값이 0인지 확인하십시오.',
    );
    expect(describeTrap(new Error('memory access out of bounds'), exhausted)).toBe(OOB);
  });

  it('writes every reason in 합니다체', () => {
    const errors = [
      new WebAssembly.RuntimeError('memory access out of bounds'),
      new WebAssembly.RuntimeError('divide by zero'),
      new WebAssembly.RuntimeError('integer overflow'),
      new WebAssembly.RuntimeError('float unrepresentable in integer range'),
      new WebAssembly.RuntimeError('unreachable'),
      new RangeError('Maximum call stack size exceeded'),
    ];
    for (const err of errors) expect(describeTrap(err)).not.toMatch(/세요|어요|아요|해요/);
  });
});
