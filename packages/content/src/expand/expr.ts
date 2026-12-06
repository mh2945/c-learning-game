export class TemplateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TemplateError';
  }
}

export type ParamValues = Readonly<Record<string, number | string>>;

type Value = number | string;

type Token =
  | { kind: 'int'; value: number }
  | { kind: 'ident'; value: string }
  | { kind: 'str'; value: string }
  | { kind: 'op'; value: string }
  | { kind: 'end' };

type Node =
  | { kind: 'lit'; value: Value }
  | { kind: 'var'; name: string }
  | { kind: 'unary'; op: string; arg: Node }
  | { kind: 'bin'; op: string; left: Node; right: Node };

const TWO_CHAR_OPS = ['||', '&&', '==', '!=', '<=', '>='];
const ONE_CHAR_OPS = '!-+*/%<>()';

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i] as string;
    if (/\s/.test(ch)) {
      i++;
    } else if (/[0-9]/.test(ch)) {
      const m = /^[0-9]+/.exec(src.slice(i)) as RegExpExecArray;
      tokens.push({ kind: 'int', value: Number(m[0]) });
      i += m[0].length;
    } else if (/[a-z]/.test(ch)) {
      const m = /^[a-z][a-z0-9_]*/.exec(src.slice(i)) as RegExpExecArray;
      tokens.push({ kind: 'ident', value: m[0] });
      i += m[0].length;
    } else if (ch === '"' || ch === "'") {
      const end = src.indexOf(ch, i + 1);
      if (end < 0) throw new TemplateError(`조건식에서 문자열이 닫히지 않았습니다: ${src}`);
      tokens.push({ kind: 'str', value: src.slice(i + 1, end) });
      i = end + 1;
    } else if (TWO_CHAR_OPS.includes(src.slice(i, i + 2))) {
      tokens.push({ kind: 'op', value: src.slice(i, i + 2) });
      i += 2;
    } else if (ONE_CHAR_OPS.includes(ch)) {
      tokens.push({ kind: 'op', value: ch });
      i++;
    } else {
      throw new TemplateError(`조건식에 허용되지 않는 문자 '${ch}'가 있습니다: ${src}`);
    }
  }
  tokens.push({ kind: 'end' });
  return tokens;
}

function parse(src: string, vars: ParamValues): Node {
  const tokens = tokenize(src);
  let pos = 0;
  const peek = (): Token => tokens[pos] as Token;
  const isOp = (...ops: string[]): boolean => {
    const t = peek();
    return t.kind === 'op' && ops.includes(t.value);
  };
  const fail = (): never => {
    throw new TemplateError(`조건식을 해석할 수 없습니다: ${src}`);
  };

  const binary = (next: () => Node, ops: string[]): (() => Node) => () => {
    let left = next();
    while (isOp(...ops)) {
      const op = (peek() as { value: string }).value;
      pos++;
      left = { kind: 'bin', op, left, right: next() };
    }
    return left;
  };

  const atom = (): Node => {
    const t = peek();
    pos++;
    if (t.kind === 'int') return { kind: 'lit', value: t.value };
    if (t.kind === 'str') return { kind: 'lit', value: t.value };
    if (t.kind === 'ident') {
      if (!Object.hasOwn(vars, t.value)) throw new TemplateError(`조건식에 알 수 없는 이름이 있습니다: ${t.value}`);
      return { kind: 'var', name: t.value };
    }
    if (t.kind === 'op' && t.value === '(') {
      const inner = or();
      if (!isOp(')')) fail();
      pos++;
      return inner;
    }
    return fail();
  };
  const unary = (): Node => {
    if (isOp('!', '-')) {
      const op = (peek() as { value: string }).value;
      pos++;
      return { kind: 'unary', op, arg: unary() };
    }
    return atom();
  };
  const mul = binary(unary, ['*', '/', '%']);
  const add = binary(mul, ['+', '-']);
  const cmp = (): Node => {
    const left = add();
    if (isOp('==', '!=', '<', '<=', '>', '>=')) {
      const op = (peek() as { value: string }).value;
      pos++;
      return { kind: 'bin', op, left, right: add() };
    }
    return left;
  };
  const and = binary(cmp, ['&&']);
  const or: () => Node = binary(and, ['||']);

  const root = or();
  if (peek().kind !== 'end') fail();
  return root;
}

function num(v: Value, src: string): number {
  if (typeof v !== 'number') throw new TemplateError(`조건식에서 문자열은 == 와 != 로만 비교할 수 있습니다: ${src}`);
  return v;
}

function evaluate(node: Node, vars: ParamValues, src: string): Value {
  switch (node.kind) {
    case 'lit':
      return node.value;
    case 'var':
      return vars[node.name] as Value;
    case 'unary': {
      const v = num(evaluate(node.arg, vars, src), src);
      return node.op === '!' ? (v === 0 ? 1 : 0) : -v;
    }
    case 'bin': {
      if (node.op === '&&' || node.op === '||') {
        const l = num(evaluate(node.left, vars, src), src) !== 0;
        if (node.op === '&&' && !l) return 0;
        if (node.op === '||' && l) return 1;
        return num(evaluate(node.right, vars, src), src) !== 0 ? 1 : 0;
      }
      const l = evaluate(node.left, vars, src);
      const r = evaluate(node.right, vars, src);
      if (node.op === '==' || node.op === '!=') {
        if (typeof l !== typeof r) {
          throw new TemplateError(`조건식에서 문자열과 숫자를 비교할 수 없습니다: ${src}`);
        }
        return (l === r) === (node.op === '==') ? 1 : 0;
      }
      const a = num(l, src);
      const b = num(r, src);
      switch (node.op) {
        case '+':
          return a + b;
        case '-':
          return a - b;
        case '*':
          return a * b;
        case '/':
        case '%':
          if (b === 0) throw new TemplateError(`조건식에서 0으로 나눌 수 없습니다: ${src}`);
          return node.op === '/' ? Math.trunc(a / b) : a % b;
        case '<':
          return a < b ? 1 : 0;
        case '<=':
          return a <= b ? 1 : 0;
        case '>':
          return a > b ? 1 : 0;
        default:
          return a >= b ? 1 : 0;
      }
    }
  }
}

/** 제약식을 평가한다. 최종 값은 숫자여야 하고 0이 아니면 참이다. */
export function evalCondition(src: string, vars: ParamValues): boolean {
  const result = evaluate(parse(src, vars), vars, src);
  if (typeof result !== 'number') throw new TemplateError(`조건식의 결과가 숫자가 아닙니다: ${src}`);
  return result !== 0;
}
