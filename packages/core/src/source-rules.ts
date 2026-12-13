import { filesOf, sourceText } from './files.ts';
import { numberValue, tokenize, type Token } from './c-text.ts';
import type { SourceRule } from './schema/content.ts';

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

// The width cannot start with 0 (that is a flag), so no run of digits can be split two ways.
const CONVERSION = /%(?:%|[-+ #0]*(?:[1-9]\d*|\*)?(?:\.(\d+|\*)?)?(?:hh|h|ll|l|j|z|t|L)?([A-Za-z]))/g;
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

/** `.02` and `.2` ask for the same two places. */
const samePrecision = (a: string | undefined, b: string): boolean => a !== undefined && a !== '*' && Number(a) === Number(b);

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** `value` written out in `text`, not as a part of a longer word or number (`39` is not in `139` or `3.39`). */
function writesOut(text: string, value: string): boolean {
  return new RegExp(`(?<![0-9A-Za-z_]|\\d\\.)${escapeRegExp(value)}(?![0-9A-Za-z_]|\\.\\d)`).test(text);
}

/**
 * The rules `code` breaks, in their order. The code is read as C tokens, so spacing does not matter and a
 * comment never counts; it need not compile. This checks what the prompt asks for, not honesty: code that
 * uses an operator and ignores its result keeps the rule. `freesAll` is not about the code: `judgeMission` reads it
 * off the runs.
 */
export function unmetRules(rules: readonly SourceRule[], code: string): SourceRule[] {
  return rules.filter((rule) => !keeps(rule, rule.in === undefined ? sourceText(code) : fileText(code, rule.in)));
}

const fileText = (code: string, name: string): string => filesOf(code).find((f) => f.name === name)?.text ?? '';

function keeps(rule: SourceRule, code: string): boolean {
  const tokens = tokenize(code);
  const strings = stringsOf(tokens).map(readFormat);
  const numbers = tokens.flatMap((t) => (t.kind === 'number' ? [numberValue(t.text)] : []));

  const uses = (entry: string | string[]): boolean => [entry].flat().some((wanted) => holds(tokens, wanted));
  const formats = (wanted: string): boolean => {
    const { precision, letter } = readFormat(wanted).conversions[0] ?? {};
    return strings.some((s) =>
      s.conversions.some((c) => c.letter === letter && (precision === undefined || samePrecision(c.precision, precision))),
    );
  };
  return (
    (rule.uses ?? []).every(uses) &&
    (rule.format ?? []).every(formats) &&
    !(rule.notInText ?? []).some((value) => strings.some((s) => writesOut(s.plain, value))) &&
    !(rule.notAsNumber ?? []).some((value) => numbers.includes(numberValue(value)))
  );
}
