import { afterAll, describe, expect, it } from 'vitest';
import { createNodeRunner } from './index.ts';

// The mistakes a learner makes with what the chapters teach, compiled for real: clang's own words change between
// versions, and a hint that no longer matches its message simply disappears.
const runner = createNodeRunner();
afterAll(() => runner.dispose());

const HEAD =
  '#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n' +
  'struct D { char name[8]; int age; };\nenum G { SHUT, OPEN, LOCKED };\nint add(int a, int b) { return a + b; }\n';
const inMain = (body: string): string => `${HEAD}int main(void) {\n${body}\nreturn 0;\n}\n`;
const NO_MAIN = 'int main(void) { return 0; }\n';

/** What the learner wrote inside main, and a word of every hint it draws, in the order of the messages. */
const statements: Array<[string, ...RegExp[]]> = [
  // Values and statements
  ['int 2a = 1;', /이름/],
  ['int a = 12a; add(a, a);', /숫자/],
  ["char c = 'ab'; putchar(c);", /작은따옴표/, /범위/],
  ['int a = 3000000000; add(a, a);', /범위/],
  ['int a = 2147483647 + 1; add(a, a);', /범위/],
  ['int x = 3; add(x / 0, 1);', /0으로/],
  ['int x = 3; add(x % 0, 1);', /0으로/],
  ['int x = 1; add(x << 40, x << -1);', /비트 수/, /비트 수/],
  ['int a = 1; a + 1; add(a, a);', /대입/],
  ['int a = 1; a = 2;', /넣기만/],
  ['int i = 1; i = i++ + 1; add(i, i);', /한 문장/],
  ['int a = 1; if (a == 2); puts("x");', /세미콜론/],
  ['int a = 1; while (a); puts("x");', /세미콜론/],
  ['for (int i = 0; i < 3; i++); puts("x");', /세미콜론/],
  ['int a = 1; if a == 1 puts("x");', /괄호/],
  ['int a = 1, b = 0; if (a) if (b) puts("x"); else puts("y");', /else/],
  ['int a = 1, b = 0, c = 1; if (a || b && c) puts("x");', /괄호/],
  ['int a = 1; if (a & 1 == 1) puts("x");', /괄호/],
  ['int a = 1; if (!a == 1) puts("x");', /괄호/],
  ['int a = 1; if (a == a) puts("x");', /같은 것/],
  ['int a; int b = add(1, 2); if (b) a = 1; add(a, 1);', /넣지 않고/],
  ['break;', /반복문/],
  ['case 1: puts("a");', /switch/],
  ['int a = 1; switch (a) { case 1: break; case 1: break; }', /case/],
  ['goto x;', /이름표/],
  ['printf("\\q");', /역슬래시/],
  ['printf("100%");', /%%/],
  // Functions
  ['int g(int a) { return a; } puts("x");', /밖/],
  ['int a = 1; add(a(2), 1);', /함수가 아닌/],
  // Arrays and text
  ['int a[3] = {1, 2, 3}; add(a[3], a[-1]);', /0부터/, /0부터/],
  ['int a[2] = {1, 2, 3}; add(a[0], 1);', /많습니다/],
  ['char s[3] = "abcd"; puts(s);', /널 문자/],
  ['char s[8]; s = "abc"; puts(s);', /strcpy/],
  ['int a = 1; add(a[0], 1);', /배열/],
  ['int a[2] = {1, 2}; double d = 1; add(a[d], 1);', /정수/],
  ['int n = 3; int a[n] = {1}; add(a[0], 1);', /변수/],
  ['char s[4] = "a"; if (s == "a") puts("x");', /strcmp/],
  ['char c = \'a\'; if (c == "a") puts("x");', /strcmp/, /작은따옴표/],
  ['const char *s = "a" + 1; puts(s);', /이어/],
  ['int n = 3; for (int i = 0; i < strlen("abc"); i++) n++; add(n, n);', /부호/],
  ['int a[2]; memset(a, sizeof a, 0); add(a[0], 1);', /차례/],
  // Pointers
  ['int a = 1; add(*a, 1);', /포인터/],
  ['int a = 1; int *p = &(a + 1); add(*p, 1);', /&/],
  ['int a = 1; int *p = a; add(*p, 1);', /&/],
  ['int a = 1, *p = &a; int **q = p; add(**q, 1);', /&/],
  ['int a = 1; double *p = &a; add(*p > 1, 1);', /같은 형/],
  ['int a = 1; int *p = &a; if (p == 1) puts("x");', /별표/],
  ['int a = 1; double d = 2; if (&a == &d) puts("x");', /같은 형/],
  ['const int a = 1; a = 2; add(a, a);', /const/],
  ['int a = 1; const int *p = &a; *p = 2; add(a, a);', /const/],
  ['int a = 1; void *p = &a; add(*p, 1);', /void/, /void/],
  ['int a[2] = {1, 2}; int *p = a; *p++; add(*p, 1);', /대입/],
  ['int a = 1; free(&a);', /malloc/],
  ['int (*f)(int) = add; add(f(1), 1);', /함수 포인터/],
  ['int (*f)(int) = (int (*)(int))add; add(f(1), 1);', /함수 포인터/],
  ['int *f(int, int) = add; add(*f(1, 2), 1);', /괄호/],
  ['int (*f)(int, int) = add; *f = add; add(f(1, 2), 1);', /별표/],
  ['int a = 1; const void *p = &a; int b = *p; add(b, 1);', /void/, /형/],
  ['int n = 3; static int a = n; add(a, 1);', /정해지는/],
  // Structures, enumerations and unions
  ['struct D d = {"a", 1}; add(d.aeg, 1);', /멤버/],
  ['struct D d = {"a", 1}; add(d->age, 1);', /점/],
  ['struct D d = {"a", 1}; struct D *p = &d; add(p.age, 1);', /화살표/],
  ['struct D d = {"a"}; add(d.age, 1);', /\{0\}/],
  ['struct D d = {.agee = 1}; add(d.age, 1);', /멤버/],
  ['struct D d = {"a", 1}, e = d; if (d == e) puts("x");', /멤버/],
  ['struct D d = {"a", 1}; if (d) puts("x");', /멤버/],
  ['struct D d = {"a", 1}; struct D *p = d; add(p->age, 1);', /&/],
  ['D d = {"a", 1}; add(d.age, 1);', /struct/],
  ['struct D d = {"a", 1}; int a = d; a = d; add(d, a);', /멤버/, /멤버/, /멤버/],
  ['struct Q q; add(sizeof q, 1);', /구조체/],
  ['struct Q q[3]; add(sizeof q, 1);', /구조체/],
  ['int a = 1; add(a.b, 1);', /구조체/],
  ['enum G g = SHUT; switch (g) { case SHUT: break; case OPEN: break; }', /case/],
  ['enum G g = SHUT; switch (g) { case SHUT: break; }', /case/],
  ['SHUT = 3;', /왼쪽/],
  // Files
  ["FILE *f = fopen(\"a\", 'r'); if (f) fclose(f);", /큰따옴표/],
  ['FILE f = fopen("a", "r"); fclose(&f);', /별표/],
  ['FILE *f = fopen("a", "w"); fprintf("%d", f, 1); fclose(f);', /맨 앞/, /같은 형/],
  ['FILE *f = fopen("a", "w"); fputs(f, "x"); fclose(f);', /같은 형/, /맨 앞/],
  ['FILE *f = fopen("a", "w"); int a = 1; fwrite(a, sizeof a, 1, f); fclose(f);', /&/],
  ['unsigned char c; while ((c = getchar()) != EOF) putchar(c);', /int 변수/],
  ['char s[4] = "a"; printf(s);', /%s/],
];

/** The same for mistakes outside main. */
const files: Array<[string, ...RegExp[]]> = [
  [`int main(void) { return strlen("a") > 0; }\n`, /헤더/],
  [`#inclde <stdio.h>\n${NO_MAIN}`, /#include/],
  [`int main(void) { /* x\nreturn 0;\n}\n`, /\*\//, /중괄호/],
  [`#include <stdio.h>\nint main(void);\n{\nputs("a");\n}\n`, /세미콜론/],
  [`f(int a) { return a; }\nint main(void) { return f(0); }\n`, /자료형/],
  [`int f(a) { return a; }\nint main(void) { return f(0); }\n`, /자료형/, /자료형/],
  [`int f(int a);\ndouble f(int a) { return a; }\nint main(void) { return f(0) > 1; }\n`, /원형/],
  [`#include <stdio.h>\nvoid remove(void) {}\n${NO_MAIN}`, /겹치는 이름/],
  [`int round(int a) { return a; }\nint main(void) { return round(0); }\n`, /다른 이름/],
  [`int f(int a, int b) { return a; }\nint main(void) { return f(0, 1); }\n`, /매개변수/],
  [`int f(void) { return; }\nint main(void) { return f(); }\n`, /return/],
  [`void f(void) { return 1; }\nint main(void) { f(); return 0; }\n`, /void/],
  [`void f(void) {}\nint main(void) { int a = f(); return a; }\n`, /void/],
  [`static int f(void) { return 1; }\n${NO_MAIN}`, /부르지 않은/],
  [`int *f(void) { int a = 1; return &a; }\nint main(void) { return *f(); }\n`, /사라지는/],
  [`int f(int n) { return f(n - 1); }\nint main(void) { return f(3); }\n`, /끝나는 조건/],
  [`int f(int a[5]) { return sizeof(a) > 4; }\nint main(void) { int a[5] = {0}; return f(a); }\n`, /주소/],
  [`void f(int *p) { *p = 1; }\nint main(void) { const int a = 1; f(&a); return 0; }\n`, /const/],
  [`struct N { int v; struct N next; };\n${NO_MAIN}`, /포인터/],
  [`struct Q;\nint f(struct Q *q) { return q->a; }\n${NO_MAIN}`, /구조체/],
  [`struct D { int a; };\nint f(struct D d) { return d; }\nint main(void) { struct D d = {1}; return f(d); }\n`, /멤버/],
  [`struct B { unsigned a : 3; };\nint main(void) { struct B b = {0}; unsigned *p = &b.a; return *p > 1; }\n`, /비트 필드/],
  [`struct B { unsigned a : 3; };\nint main(void) { struct B b = {9}; return b.a > 1; }\n`, /범위/],
  [`typedef int T;\ntypedef double T;\nint main(void) { T a = 1; return a > 2; }\n`, /typedef/],
  [`#define A 1\n#define A 2\nint main(void) { return A; }\n`, /매크로/],
  // The preprocessor
  [`#define SIZE 3;\nint main(void) { int a[SIZE] = {0}; return a[0]; }\n`, /세미콜론/],
  [`#define ADD(a, b) ((a) + (b))\nint main(void) { return ADD(1); }\n`, /개수/, /철자/],
  [`#define ADD(a, b) ((a) + (b))\nint main(void) { return ADD(1, 2, 3); }\n`, /개수/, /철자/],
  [`#define 3 N\n${NO_MAIN}`, /이름/],
  [`#ifdef\n#endif\n${NO_MAIN}`, /이름/],
  [`#ifdef A\n${NO_MAIN}`, /#endif/],
  [`#else\n#endif\n${NO_MAIN}`, /#if/, /#if/],
  [`#include <stdio.h>;\n#ifdef A\n#endif A\n${NO_MAIN}`, /남는 글자/, /남는 글자/],
  [`#define N\n#if N > 3\n#endif\n#if\n#endif\n${NO_MAIN}`, /정수/, /정수/],
  [`#include stdio.h\n${NO_MAIN}`, /묶어/],
  [`int main(void) { assert(1); return 0; }\n`, /<assert\.h>/],
  // Several files
  [`// === gate.h ===\nint f(void);\n// === main.c ===\n#include <gate.h>\n${NO_MAIN}`, /큰따옴표/],
  [`// === gate.h ===\n#ifndef GATE_H\n#define GATEH\n#endif\n// === main.c ===\n#include "gate.h"\n${NO_MAIN}`, /#ifndef/],
  [`extern int a = 3;\nint main(void) { return a; }\n`, /extern/],
  [`int f(int a);\nstatic int f(int a) { return a; }\nint main(void) { return f(0); }\n`, /static/],
  [`static int f(int a);\nint main(void) { return f(0); }\n`, /이 파일/, /정의/],
  [`extern int a;\ndouble a = 3;\nint main(void) { return a > 1; }\n`, /형/],
  // Arguments
  [`int main(int argc) { return argc; }\n`, /argv/, /main/],
  [`int main(int argc, char *argv[]) { int n = argv[1]; return n > argc; }\n`, /strtol/],
];

describe('hints for real mistakes', () => {
  const check = async (code: string, words: RegExp[]): Promise<void> => {
    const { compile } = await runner.run({ code, stdin: '' });
    const shown = compile.diagnostics.filter((d) => d.severity !== 'note');
    expect(shown.map((d) => d.hint ?? d.message)).toEqual(words.map((w) => expect.stringMatching(w)));
    for (const d of shown) {
      expect(d.hint).toMatch(/(니다|십시오)\.$/);
      expect(d.hint?.match(/\.(\s|$)/g)).toHaveLength(1);
    }
  };
  it.each(statements)('%s', (code, ...words) => check(inMain(code), words));
  it.each(files)('%s', (code, ...words) => check(code, words));
});
