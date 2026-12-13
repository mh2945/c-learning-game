import { sourceText, tokenize, unifyLineEnds } from '@clg/core';
import type { Token } from '@clg/core';
import type { ExpandedTemplate } from '../expand/expand.ts';
import type { ContentIssue } from '../issues.ts';
import type { LoadedContent, Located } from '../source/load.ts';
import { cCodeBlocks, codeBlocks, inlineCodes } from '../source/markdown.ts';
import { fillBlank } from './jobs.ts';

// What a chapter's code may use: the C it teaches (`syntax` in chapter.yaml) and what the chapters before it
// taught. Content code runs whether or not a learner has met its words, so only this check notices one used
// too early.

const words = (text: string): string[] => text.trim().split(/\s+/);

const KEYWORDS = words(`
  auto break case char const continue default do double else enum extern float for goto if inline int long
  register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while
  _Alignas _Alignof _Atomic _Bool _Complex _Generic _Imaginary _Noreturn _Static_assert _Thread_local
`);

/** Library names that are used without being called. */
const LIBRARY_VALUES = words(`
  BUFSIZ CHAR_BIT CHAR_MAX CHAR_MIN CLOCKS_PER_SEC DBL_DIG DBL_EPSILON DBL_MAX DBL_MIN EOF ERANGE EXIT_FAILURE
  EXIT_SUCCESS FILE FLT_DIG FLT_EPSILON FLT_MAX FLT_MIN HUGE_VAL INFINITY INT_MAX INT_MIN LLONG_MAX LLONG_MIN
  LONG_MAX LONG_MIN NAN NULL RAND_MAX SCHAR_MAX SCHAR_MIN SEEK_CUR SEEK_END SEEK_SET SHRT_MAX SHRT_MIN SIZE_MAX
  UCHAR_MAX UINT_MAX ULLONG_MAX ULONG_MAX USHRT_MAX __DATE__ __FILE__ __LINE__ __TIME__ __func__ bool errno false
  fpos_t int16_t int32_t int64_t int8_t intmax_t intptr_t offsetof ptrdiff_t size_t stderr stdin stdout time_t true
  uint16_t uint32_t uint64_t uint8_t uintmax_t uintptr_t va_arg va_end va_list va_start
`);

const LIBRARY_FUNCTIONS = words(`
  abort abs acos asin assert atan atan2 atexit atof atoi atol atoll bsearch calloc cbrt ceil clearerr clock cos cosh
  difftime div exit exp exp2 fabs fclose feof ferror fflush fgetc fgetpos fgets floor fmax fmin fmod fopen fprintf
  fputc fputs fread free freopen frexp fscanf fseek fsetpos ftell fwrite getc getchar getenv gets hypot isalnum isalpha
  isblank iscntrl isdigit isgraph isinf islower isnan isprint ispunct isspace isupper isxdigit labs ldexp llabs llround
  localtime log log10 log2 lround malloc memchr memcmp memcpy memmove memset modf perror pow printf putc putchar puts
  qsort rand realloc remove rename rewind round scanf setbuf setvbuf signal sin sinh snprintf sprintf sqrt srand sscanf
  strcat strchr strcmp strcoll strcpy strcspn strerror strftime strlen strncat strncmp strncpy strpbrk strrchr strspn
  strstr strtod strtof strtok strtol strtoll strtoul strtoull system tan tanh time tmpfile tmpnam tolower toupper trunc
  ungetc vfprintf vprintf vsnprintf vsprintf
`);

/** Operators and other marks that need teaching. `*` and `&` have two meanings and cannot be told apart here. */
const MARKS = words('[ -> . ? ... % ~ ^ | << >> ! && || ++ -- += -= *= /= %= &= |= ^= <<= >>= == != < > <= >=');

const DIRECTIVES = words('#define #undef #if #ifdef #ifndef #elif #else #endif #error');
const HEADERS = words(`
  <assert.h> <complex.h> <ctype.h> <errno.h> <fenv.h> <float.h> <inttypes.h> <iso646.h> <limits.h> <locale.h> <math.h>
  <setjmp.h> <signal.h> <stdalign.h> <stdarg.h> <stdatomic.h> <stdbool.h> <stddef.h> <stdint.h> <stdio.h> <stdlib.h>
  <stdnoreturn.h> <string.h> <tgmath.h> <threads.h> <time.h> <uchar.h> <wchar.h> <wctype.h>
`);

const VALUES = new Set([...KEYWORDS, ...LIBRARY_VALUES]);
const FUNCTIONS = new Set(LIBRARY_FUNCTIONS);
const MARK_SET = new Set(MARKS);

/** `%d`, `%lf`, `%zu`: a conversion with its length, without flags, width and precision. */
const CONVERSION = /%[-+ #0]*(?:\d+|\*)?(?:\.(?:\d+|\*)?)?(hh|h|ll|l|z|t|j|L)?([diouxXeEfFgGaAcspn])/g;
const CONVERSION_NAME = /^%(?:hh|h|ll|l|z|t|j|L)?[diouxXeEfFgGaAcspn]$/;

/** Whether `name` is something this check can find in code, so a chapter may list it. */
export function isSyntaxName(name: string): boolean {
  return (
    VALUES.has(name) ||
    FUNCTIONS.has(name) ||
    MARK_SET.has(name) ||
    DIRECTIVES.includes(name) ||
    HEADERS.includes(name) ||
    CONVERSION_NAME.test(name)
  );
}

// Words that can stand right before a call. Any other word before `name(` is a type, so the code declares `name`.
const BEFORE_CALL = new Set(['return', 'else', 'do', 'case', 'sizeof']);

const isCall = (tokens: readonly Token[], i: number): boolean => {
  const before = tokens[i - 1];
  return tokens[i + 1]?.text === '(' && !(before?.kind === 'word' && !BEFORE_CALL.has(before.text));
};

/** Every piece of C in `code` that a chapter has to have taught, by its name in `syntax`. */
export function syntaxIn(code: string): Set<string> {
  const found = new Set<string>();
  for (const [, header = ''] of unifyLineEnds(code).matchAll(/^[ \t]*#[ \t]*include[ \t]*(<[^>\n]+>)/gm)) {
    found.add(header);
  }
  const tokens = tokenize(sourceText(code));
  // A function the code declares itself is not the library's, whatever its name.
  const own = new Set(tokens.filter((t, i) => t.kind === 'word' && tokens[i + 1]?.text === '(' && !isCall(tokens, i)).map((t) => t.text));
  tokens.forEach((t, i) => {
    const before = tokens[i - 1]?.text;
    if (t.kind === 'string') {
      for (const [, length = '', kind = ''] of t.text.replaceAll('%%', '').matchAll(CONVERSION)) found.add(`%${length}${kind}`);
    } else if (t.kind === 'punctuator') {
      if (MARK_SET.has(t.text)) found.add(t.text);
    } else if (t.kind === 'word') {
      if (before === '#') {
        if (DIRECTIVES.includes(`#${t.text}`)) found.add(`#${t.text}`);
      } else if (before === '.' || before === '->') {
        // A member of a struct: the program's own name.
      } else if (VALUES.has(t.text) || (FUNCTIONS.has(t.text) && !own.has(t.text) && isCall(tokens, i))) {
        found.add(t.text);
      }
    }
  });
  return found;
}

interface Program {
  where: string;
  code: string;
}

/** The programs a learner reads or writes in each chapter, by chapter id. */
function programsOf(content: LoadedContent, expanded: Readonly<Record<string, Located<ExpandedTemplate>>>): Map<string, Program[]> {
  const byChapter = new Map<string, Program[]>(content.chapters.map((c) => [c.chapter.id, []]));
  const add = (id: string, where: string, code: string | undefined): void => {
    if (code !== undefined) byChapter.get(id.slice(0, 3))?.push({ where, code });
  };
  for (const { chapter, lessonFiles } of content.chapters) {
    for (const node of chapter.nodes) {
      if (node.kind !== 'lesson') continue;
      for (const { line, code } of cCodeBlocks(node.body)) add(chapter.id, `${lessonFiles[node.id]}:${line}`, code);
    }
  }
  for (const { file, value: t } of Object.values(expanded)) {
    for (const v of t.variants) {
      // A wrong option may be no C at all (`--` for a comment), and the explanation says why it is wrong.
      if (v.type === 'fill-blank') add(t.id, file, fillBlank(v.code, v.options[v.answer] ?? ''));
      else add(t.id, file, v.code);
      if (v.type === 'find-bug') add(t.id, file, v.fixed);
    }
  }
  for (const { file, value: m } of Object.values(content.missions)) {
    add(m.id, `${file} starter`, m.starter);
    add(m.id, `${file} solution`, m.solution);
  }
  return byChapter;
}

/** Errors for C that a chapter's code uses before any chapter teaches it, and for wrong or idle `syntax` entries. */
export function checkSyntax(content: LoadedContent, expanded: Readonly<Record<string, Located<ExpandedTemplate>>>): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const error = (where: string, message: string): void => {
    issues.push({ level: 'error', where, message });
  };
  const programs = programsOf(content, expanded);
  const taught = new Map<string, string>();
  for (const { file, chapter, syntax } of content.chapters) {
    const lessons = chapter.nodes.flatMap((n) => (n.kind === 'lesson' ? [n.body] : []));
    const inline = lessons.flatMap(inlineCodes);
    const shown = new Set([
      ...lessons.flatMap((md) => codeBlocks(md).map((b) => b.code)).flatMap((code) => [...syntaxIn(code)]),
      ...inline.flatMap((code) => [...syntaxIn(code), ...words(code)]),
    ]);
    for (const name of syntax) {
      const before = taught.get(name);
      if (!isSyntaxName(name)) error(`${file} syntax`, `이 검사가 모르는 문법 이름입니다: ${name}`);
      else if (before !== undefined) error(`${file} syntax`, `이미 ${before}에서 가르친 문법입니다: ${name}`);
      else if (!shown.has(name)) error(`${file} syntax`, `이 장의 레슨에 나오지 않는 문법입니다: ${name}`);
      if (before === undefined) taught.set(name, chapter.id);
    }
    const reported = new Set<string>();
    for (const { where, code } of programs.get(chapter.id) ?? []) {
      for (const name of syntaxIn(code)) {
        const key = `${where} ${name}`;
        if (taught.has(name) || reported.has(key)) continue;
        reported.add(key);
        error(where, `아직 가르치지 않은 문법을 씁니다: ${name} (이 장에서 가르친다면 chapter.yaml의 syntax에 적으십시오)`);
      }
    }
  }
  return issues;
}
