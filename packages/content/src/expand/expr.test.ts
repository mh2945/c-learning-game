import { describe, expect, it } from 'vitest';
import { TemplateError, evalCondition } from './expr.ts';

describe('evalCondition', () => {
  it('evaluates modulo conditions', () => {
    expect(evalCondition('a % b != 0', { a: 7, b: 2 })).toBe(true);
    expect(evalCondition('a % b != 0', { a: 8, b: 2 })).toBe(false);
  });

  it('follows C semantics for division, remainder and precedence', () => {
    expect(evalCondition('-7 / 2 == -3', {})).toBe(true);
    expect(evalCondition('-7 % 2 == -1', {})).toBe(true);
    expect(evalCondition('1 + 2 * 3 == 7', {})).toBe(true);
    expect(evalCondition('(1 + 2) * 3 == 9', {})).toBe(true);
  });

  it('supports logic operators and string equality', () => {
    expect(evalCondition('!(a > 3) || s == "x"', { a: 5, s: 'x' })).toBe(true);
    expect(evalCondition("s != 'x'", { s: 'x' })).toBe(false);
    expect(evalCondition('a < b && b < 10', { a: 1, b: 5 })).toBe(true);
  });

  it('short-circuits', () => {
    expect(evalCondition('a == 0 || 1 / a > 0', { a: 0 })).toBe(true);
    expect(evalCondition('a != 0 && 1 / a > 0', { a: 0 })).toBe(false);
  });

  it('rejects invalid expressions with TemplateError', () => {
    expect(() => evalCondition('c > 1', { a: 1 })).toThrow(TemplateError);
    expect(() => evalCondition('c > 1', { a: 1 })).toThrow(/c/);
    expect(() => evalCondition('a / 0 == 1', { a: 1 })).toThrow(TemplateError);
    expect(() => evalCondition('a % 0 == 1', { a: 1 })).toThrow(TemplateError);
    expect(() => evalCondition('a +', { a: 1 })).toThrow(TemplateError);
    expect(() => evalCondition('s < 1', { s: 'x' })).toThrow(TemplateError);
    expect(() => evalCondition('s == 1', { s: 'x' })).toThrow(TemplateError);
    expect(() => evalCondition('"x"', {})).toThrow(TemplateError);
    expect(() => evalCondition('a = 1', { a: 1 })).toThrow(TemplateError);
    expect(() => evalCondition('a $ 1', { a: 1 })).toThrow(TemplateError);
    expect(() => evalCondition('(a', { a: 1 })).toThrow(TemplateError);
  });
});
