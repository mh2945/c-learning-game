import { describe, expect, it } from 'vitest';
import type { NodeId } from '@clg/core';
import { expandAll } from '../expand/expand.ts';
import type { LoadedChapter, LoadedContent } from '../source/load.ts';
import { missionSourceSchema, templateSourceSchema } from '../source/schema.ts';
import { checkSyntax, isSyntaxName, syntaxIn } from './syntax.ts';

describe('syntaxIn', () => {
  it.each([
    ['keywords and types', 'int main(void) { return 0; }', ['int', 'return', 'void']],
    ['a header', '#include <stdio.h>\n#include "my.h"\n', ['<stdio.h>']],
    ['directives', '#define SIZE 5\n  #  ifdef SIZE\n#endif\n', ['#define', '#endif', '#ifdef']],
    ['a library call', 'x = strlen(s);', ['strlen']],
    ['a call after return', 'return abs(x);', ['abs', 'return']],
    ['library values', 'p = NULL; m = INT_MAX;', ['INT_MAX', 'NULL']],
    ['marks', 'a[0] = p->x > 1 ? ~y : s.z;', ['->', '.', '>', '?', '[', '~']],
    ['conversions', 'printf("%5.2f %%d %-3d %zu %ld\\n", x);', ['%d', '%f', '%ld', '%zu', 'printf']],
    ['nothing in comments', '/* while */ // switch\nx;', []],
    ['nothing in text but conversions', 'puts("while [0] %s");', ['%s', 'puts']],
  ])('finds %s', (_name, code, names) => {
    expect([...syntaxIn(code)].sort()).toEqual([...names].sort());
  });

  it.each([
    ['a variable', 'int time = 3; time++;', 'time'],
    ['a member', 'p.remove = 1; q->abs = 2;', 'remove'],
    ["the program's own function", 'int abs(int x) { return x; }\nint main(void) { return abs(3); }', 'abs'],
  ])('does not take %s for the library', (_name, code, name) => {
    expect(syntaxIn(code).has(name)).toBe(false);
  });

  it('knows the names a chapter may list', () => {
    for (const name of ['while', 'printf', '<stdio.h>', '#define', '->', '%lf', 'NULL']) expect(isSyntaxName(name), name).toBe(true);
    for (const name of ['whlie', 'myFunction', '<mine.h>', '#pragma', '%y', '']) expect(isSyntaxName(name), name).toBe(false);
  });
});

describe('syntaxIn C++', () => {
  it.each([
    ['headers and names of std', '#include <iostream>\nint main() { std::cout << 1; }', ['::', '<<', '<iostream>', 'int', 'std::cout']],
    ['keywords C does not have', 'class A { public: virtual ~A() {} };\ntry { throw 1; } catch (...) {}', ['...', 'catch', 'class', 'public', 'throw', 'try', 'virtual', '~']],
    ['members of the library', 'v.push_back(1); s.size(); p->reset();', ['->', '.', '.push_back', '.reset', '.size']],
    ['a library function by its full name', 'std::sort(a, b); std::abs(x);', ['::', 'std::abs', 'std::sort']],
  ])('finds %s', (_name, code, names) => {
    expect([...syntaxIn(code, 'cpp')].sort()).toEqual([...names].sort());
  });

  it("leaves the program's own member functions alone", () => {
    const code = 'struct Bag { int size() const { return 3; } };\nint main() { Bag b; return b.size(); }';
    expect(syntaxIn(code, 'cpp').has('.size')).toBe(false);
  });

  it('knows the names a chapter in C++ may list, which one in C may not', () => {
    for (const name of ['class', 'std::vector', '<vector>', '.push_back', '::', 'nullptr', 'while', '<cstdio>']) {
      expect(isSyntaxName(name, 'cpp'), name).toBe(true);
    }
    for (const name of ['class', 'std::vector', '<vector>', '.push_back']) expect(isSyntaxName(name), name).toBe(false);
    for (const name of ['<vectr>', 'std::', '.myMember']) expect(isSyntaxName(name, 'cpp'), name).toBe(false);
  });
});

const chapter = (n: number, syntax: string[], lesson: string): LoadedChapter => ({
  file: `0${n}-x/chapter.yaml`,
  draft: true,
  syntax,
  prologueFile: null,
  epilogueFile: null,
  lessonFiles: { [`c0${n}-l` as NodeId]: `0${n}-x/lessons/a.md` } as Record<NodeId, string>,
  chapter: {
    id: `c0${n}`,
    order: n,
    title: 'x',
    concepts: [{ id: `c0${n}.a`, name: 'a' }],
    nodes: [{ id: `c0${n}-l`, kind: 'lesson', title: 'l', requires: [], body: lesson }],
  } as unknown as LoadedChapter['chapter'],
});
const content = (...chapters: LoadedChapter[]): LoadedContent => ({ books: [], chapters, templates: {}, missions: {}, bosses: {} });
const check = (c: LoadedContent): string[] => checkSyntax(c, expandAll(c).expanded).map((i) => `${i.level} ${i.where}: ${i.message}`);
const block = (code: string): string => `글\n\n\`\`\`c\n${code}\n\`\`\`\n`;
const UNTAUGHT = (name: string): string =>
  `아직 가르치지 않은 문법을 씁니다: ${name} (이 장에서 가르친다면 chapter.yaml의 syntax에 적으십시오)`;

describe('checkSyntax', () => {
  it('lets a chapter use what it and the chapters before it teach', () => {
    expect(check(content(chapter(1, ['int'], block('int a;')), chapter(2, ['while'], block('int b; while (b) b;'))))).toEqual([]);
  });

  it('reports C used a chapter too early, once per place', () => {
    const early = content(chapter(1, ['int'], block('int a; while (a) while (a) a;')), chapter(2, ['while'], block('while (1) ;')));
    expect(check(early)).toEqual([`error 01-x/lessons/a.md:3: ${UNTAUGHT('while')}`]);
  });

  it('reads a C++ chapter as C++, and wants its examples marked so', () => {
    const cpp = (syntax: string[], lesson: string): LoadedChapter => {
      const made = JSON.parse(JSON.stringify(chapter(2, syntax, lesson)).replaceAll('c02', 'cpp01')) as LoadedChapter;
      return made;
    };
    const fenced = block('std::cout;').replace('```c\n', '```cpp\n');
    expect(check(content(chapter(1, ['int'], block('int a;')), cpp(['std::cout', '::'], fenced)))).toEqual([]);
    expect(check(content(chapter(1, ['int'], block('int a;')), cpp(['::'], fenced)))).toEqual([`error 02-x/lessons/a.md:3: ${UNTAUGHT('std::cout')}`]);
    expect(check(content(cpp(['int'], block('int a;'))))).toEqual(['error 02-x/lessons/a.md:3: 이 장의 예제 코드는 ```cpp로 시작해야 합니다']);
  });

  it('counts what another book teaches only where the book is said to build on it', () => {
    const c = content(chapter(1, ['int', 'while'], block('int a; while (a) a;')));
    const other = JSON.parse(JSON.stringify(chapter(1, [], block('while (1) ;').replace('```c\n', '```cpp\n'))).replaceAll('c01', 'cpp01')) as LoadedChapter;
    c.chapters.push({ ...other, file: 'cpp/chapters/01-x/chapter.yaml' });
    const cpp = (assumes: string[]): LoadedContent => ({
      ...c,
      books: [{ file: 'cpp/book.yaml', draft: false, book: { id: 'cpp', order: 2, title: 'C++ 비급서', mark: 'C++', small: null, great: null, assumes } }],
    });
    expect(check(cpp(['c']))).toEqual([]);
    expect(check(cpp([]))).toEqual([`error 01-x/lessons/a.md:3: ${UNTAUGHT('while')}`]);
  });

  it('reads questions with the answer filled in, and missions', () => {
    const c = content(chapter(1, ['int'], block('int a;')));
    c.templates = {
      'c01-q-a': {
        file: '01-x/quizzes/c01-q-a.yaml',
        value: templateSourceSchema.parse({
          id: 'c01-q-a',
          type: 'fill-blank',
          concepts: ['c01.a'],
          prompt: 'p',
          explain: 'e',
          template: '____ a = {{n}};',
          params: { n: { int: [1, 9] } },
          variants: 6,
          options: ['int', 'long', 'while'],
          answer: 1,
        }),
      },
    } as LoadedContent['templates'];
    c.missions = {
      'c01-m-a': {
        file: '01-x/missions/c01-m-a.yaml',
        value: missionSourceSchema.parse({
          id: 'c01-m-a',
          concepts: ['c01.a'],
          title: 't',
          prompt: 'p',
          starter: 'int a;',
          solution: 'int a; a++;',
          hints: ['h'],
          tests: [{ stdin: '1', expected: '1', visible: true }],
        }),
      },
    } as unknown as LoadedContent['missions'];
    expect(check(c)).toEqual([
      `error 01-x/quizzes/c01-q-a.yaml: ${UNTAUGHT('long')}`,
      `error 01-x/missions/c01-m-a.yaml solution: ${UNTAUGHT('++')}`,
    ]);
  });

  it('reports entries that are unknown, taught before, or in no lesson of the chapter', () => {
    const c = content(chapter(1, ['int', 'whlie'], block('int a;')), chapter(2, ['int', 'do', '->'], '글 `->` 글'));
    expect(check(c)).toEqual([
      'error 01-x/chapter.yaml syntax: 이 검사가 모르는 문법 이름입니다: whlie',
      'error 02-x/chapter.yaml syntax: 이미 c01에서 가르친 문법입니다: int',
      'error 02-x/chapter.yaml syntax: 이 장의 레슨에 나오지 않는 문법입니다: do',
    ]);
  });
});
