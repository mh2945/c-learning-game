import { physicalToLogical, unifyLineEnds } from './c-text.ts';
import type { SourceRule } from './schema/content.ts';

type TokenKind = 'word' | 'number' | 'char' | 'string' | 'punctuator';
interface Token {
  kind: TokenKind;
  text: string;
}

/** One token or one piece of blank (a comment counts as blank). Always matches, so a scan always moves on. */
const PIECE =
  /(?<blank>\s+|\/\/[^\n]*|\/\*[^]*?(?:\*\/|$))|(?<string>(?:u8|[uUL])?"(?:[^"\\\n]|\\.)*"?)|(?<char>[uUL]?'(?:[^'\\\n]|\\.)*'?)|(?<number>\.?\d(?:[eEpP][+-]|[\w.])*)|(?<word>[A-Za-z_]\w*)|(?<punctuator><<=|>>=|\.\.\.|->|\+\+|--|<<|>>|[<>=!*/%+\-&^|]=|&&|\|\||##|[^])/y;
const INCLUDE_LINE = /[ \t]*include\b[^\n]*/y;

/** The code's tokens, without comments and `#include` lines (a header name is no division). */
function tokenize(code: string): Token[] {
  const text = physicalToLogical(unifyLineEnds(code));
  const tokens: Token[] = [];
  let lineStart = true;
  let at = 0;
  while (at < text.length) {
    PIECE.lastIndex = at;
    const groups = PIECE.exec(text)?.groups ?? {};
    const [kind, piece] = Object.entries(groups).find(([, value]) => value !== undefined) ?? ['punctuator', text[at] ?? ''];
    at += piece.length;
    if (kind === 'blank') {
      lineStart ||= piece.includes('\n');
      continue;
    }
    if (piece === '#' && lineStart) {
      INCLUDE_LINE.lastIndex = at;
      const include = INCLUDE_LINE.exec(text);
      if (include !== null) {
        at += include[0].length;
        continue;
      }
    }
    lineStart = false;
    tokens.push({ kind: kind as TokenKind, text: piece });
  }
  return tokens;
}

/** A C number's value, whatever its notation and suffix; NaN for one that is none. */
function numberValue(text: string): number {
  if (/^0x/i.test(text)) return Number(text.replace(/[uUlL]+$/, ''));
  if (/^0[0-7]+[uUlL]*$/.test(text)) return Number.parseInt(text, 8);
  return Number(text.replace(/[uUlLfF]+$/, ''));
}

function sameToken(a: Token, b: Token): boolean {
  if (a.kind !== b.kind || a.kind === 'string') return false;
  return a.text === b.text || (a.kind === 'number' && numberValue(a.text) === numberValue(b.text));
}

/** Whether `wanted` (C tokens, such as `<<` or `= 185`) stands somewhere in `tokens`, in a row. */
function holds(tokens: readonly Token[], wanted: string): boolean {
  const run = tokenize(wanted);
  return tokens.some((_, i) => run.every((t, k) => {
    const token = tokens[i + k];
    return token !== undefined && sameToken(token, t);
  }));
}

const ESCAPES: Readonly<Record<string, string>> = { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', f: '\f', v: '\v' };

/** What a string literal holds: its escapes turned into the characters they stand for. */
function unescape(literal: string): string {
  const body = literal.replace(/^(?:u8|[uUL])?"/, '').replace(/"$/, '');
  return body.replace(/\\(?:x([0-9a-fA-F]+)|([0-7]{1,3})|([^]))/g, (_all, hex?: string, octal?: string, one?: string) => {
    if (one !== undefined) return ESCAPES[one] ?? one;
    const code = hex === undefined ? Number.parseInt(octal ?? '0', 8) : Number.parseInt(hex, 16);
    return String.fromCharCode(code);
  });
}

/** The program's strings as the compiler joins them: literals side by side are one. */
function stringsOf(tokens: readonly Token[]): string[] {
  const out: string[] = [];
  tokens.forEach((t, i) => {
    if (t.kind !== 'string') return;
    if (tokens[i - 1]?.kind === 'string') out.push((out.pop() ?? '') + unescape(t.text));
    else out.push(unescape(t.text));
  });
  return out;
}

const CONVERSION = /%(?:%|[-+ #0]*(?:\d+|\*)?(?:\.(\d+|\*)?)?(?:hh|h|ll|l|j|z|t|L)?([A-Za-z]))/g;
/** Stands where a conversion was: no letter, digit or dot, so the text beside it keeps its edges. */
const CUT = '\0';

/** A string's conversions, and its text without them (`%%` is a percent sign). */
function readFormat(text: string): { conversions: { precision: string | undefined; letter: string }[]; plain: string } {
  const conversions: { precision: string | undefined; letter: string }[] = [];
  const plain = text.replace(CONVERSION, (_all, precision?: string, letter?: string) => {
    if (letter === undefined) return '%';
    conversions.push({ precision, letter: letter === 'i' ? 'd' : letter });
    return CUT;
  });
  return { conversions, plain };
}

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** `value` written out in `text`, not as a part of a longer word or number (`39` is not in `139` or `3.39`). */
function writesOut(text: string, value: string): boolean {
  return new RegExp(`(?<![0-9A-Za-z_]|\\d\\.)${escapeRegExp(value)}(?![0-9A-Za-z_]|\\.\\d)`).test(text);
}

/**
 * The rules `code` breaks, in their order. The code is read as C tokens, so spacing does not matter and a
 * comment never counts; it need not compile. This checks what the prompt asks for, not honesty: code that
 * uses an operator and ignores its result keeps the rule.
 */
export function unmetRules(rules: readonly SourceRule[], code: string): SourceRule[] {
  if (rules.length === 0) return [];
  const tokens = tokenize(code);
  const strings = stringsOf(tokens).map(readFormat);
  const numbers = tokens.flatMap((t) => (t.kind === 'number' ? [numberValue(t.text)] : []));

  const uses = (entry: string | string[]): boolean => [entry].flat().some((wanted) => holds(tokens, wanted));
  const formats = (wanted: string): boolean => {
    const { precision, letter } = readFormat(wanted).conversions[0] ?? {};
    return strings.some((s) =>
      s.conversions.some((c) => c.letter === letter && (precision === undefined || c.precision === precision)),
    );
  };
  return rules.filter(
    (rule) =>
      !(
        (rule.uses ?? []).every(uses) &&
        (rule.format ?? []).every(formats) &&
        !(rule.notInText ?? []).some((value) => strings.some((s) => writesOut(s.plain, value))) &&
        !(rule.notAsNumber ?? []).some((value) => numbers.includes(numberValue(value)))
      ),
  );
}
