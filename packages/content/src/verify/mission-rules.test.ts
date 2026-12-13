import { fileURLToPath } from 'node:url';
import { fileMark, unmetRules } from '@clg/core';
import type { MissionId } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { loadBooks } from '../source/load.ts';

// The rules of the real missions against code a learner may well write: each body follows the prompt but not
// the model solution, so none of them may break a rule. (verify:content checks the model solutions.)
const { content } = loadBooks(fileURLToPath(new URL('../../../../books', import.meta.url)));

/** The rules the body of `main` breaks, with `functions` defined or declared around it. */
const broken = (id: string, body: string, functions = { above: '', below: '' }): string[] => {
  const mission = content.missions[id as MissionId]?.value;
  if (mission === undefined) throw new Error(`no mission ${id}`);
  const code = `#include <stdio.h>\n${functions.above}\nint main(void) {\n${body}\nreturn 0;\n}\n${functions.below}`;
  return unmetRules(mission.rules, code).map((r) => r.text);
};

describe('mission rules', () => {
  it.each([
    ['c01-m-radix', 'int n = 500;\nprintf("%d\\n%#x\\n%#o\\n", n, n, n);'],
    ['c01-m-radix', 'printf("500\\n"); // 500\nprintf("0x%x\\n", 0x1f4);\nprintf("0%o\\n", 0764);'],
    [
      'c02-m-profile',
      'printf("[제자 명부]\\n");\nint no=7, age=16, reps;\nreps=120;\nprintf("번호: %d\\n나이: %d\\n검법 연습: %d회\\n", no, age, reps);\nreps=185;\nprintf("검법 연습: %d회\\n", reps);',
    ],
    [
      'c02-m-receipt',
      "char g; int q; double p;\ng = 'B'; q = 240; p = 3.41720;\nprintf(\"[약재 주문서]\\n등급: %c\\n수량: %d첩\\n단가: %.2f냥\\n\", g, q, p);",
    ],
    [
      'c02-m-receipt',
      'printf("[약재 주문서]\\n");\nchar g = 66; int q = 240; double p = 3.4172;\nprintf("등급: %c\\n수량: %i첩\\n단가: %.02f냥\\n", g, q, p);',
    ],
    [
      'c02-m-boss-ledger',
      'int ledgerNo = 17;\nprintf("장부 번호: %d\\n", ledgerNo);\nchar g = \'S\'; float q = 62.5; double w = 2.375, s = 1.284e6;\nprintf("보관 등급: %c\\n내공 잔량: %.1f%%\\n", g, q);\nprintf("철 무게: %.6f근\\n누적 매출: %e냥\\n", w, s);',
    ],
    [
      'c03-m-stock',
      'int stock = 120;\nprintf("처음: %d개\\n", stock);\nstock += 36; printf("입고 후: %d개\\n", stock);\nstock -= 1; printf("판매 후: %d개\\n", stock);\nstock *= 3; printf("조제 후: %d개\\n", stock);\nstock /= 4; printf("나눈 뒤: %d개\\n", stock);\nstock += 1; printf("반품 후: %d개\\n", stock);\nstock %= 10; printf("낱개: %d개\\n", stock);',
    ],
    [
      'c03-m-stock',
      'int stock = 120;\nint received = 36;\nint sold = 1;\nint returned = 1;\nstock += received; printf("입고 후: %d개\\n", stock);\nstock -= sold; printf("판매 후: %d개\\n", stock);\nstock += stock * 2; printf("조제 후: %d개\\n", stock);\nstock /= 4; printf("나눈 뒤: %d개\\n", stock);\nstock += returned; printf("반품 후: %d개\\n", stock);\nstock -= stock / 10 * 10; printf("낱개: %d개\\n", stock);',
    ],
    [
      'c03-m-time-split',
      'int totalSeconds = 9875;\nint sessionCount = 8;\nprintf("총 수련: %d초, %d회\\n", totalSeconds, sessionCount);\nint left = totalSeconds;\nint h = left / (60 * 60);\nleft -= h * 3600;\nprintf("수련 시간: %d시간 %d분 %d초\\n", h, left / 60, left % 60);\nprintf("회당 평균: %.1f초\\n", totalSeconds / (double)sessionCount);',
    ],
    [
      'c03-m-flags',
      'unsigned int settings = 0x29u;\nprintf("처음: %x\\n", settings);\nunsigned int mask = 1 << 4;\nsettings |= mask; printf("4번 켜기: %x\\n", settings);\nsettings &= ~(1u << 3); printf("3번 끄기: %x\\n", settings);\nsettings ^= 1u << 7; printf("7번 뒤집기: %x\\n", settings);\nprintf("5번 확인: %x\\n1번 확인: %x\\n", settings & 1u << 5, settings & 1u << 1);\nint n = -1; unsigned int bits = n;\nprintf("-1의 비트: %x\\n", bits);',
    ],
    [
      'c03-m-flags',
      'unsigned int settings = 0x29u;\nprintf("처음: %x\\n", settings);\nunsigned int mask = 1u; mask <<= 4;\nsettings |= mask; printf("4번 켜기: %x\\n", settings);\nmask >>= 1; settings &= ~mask; printf("3번 끄기: %x\\n", settings);\nmask <<= 4; settings ^= mask; printf("7번 뒤집기: %x\\n", settings);\nunsigned int bit = settings; mask >>= 2; bit &= mask; printf("5번 확인: %x\\n", bit);\nbit = settings; mask >>= 4; bit &= mask; printf("1번 확인: %x\\n", bit);\nint n = -1; printf("-1의 비트: %x\\n", (unsigned int)n);',
    ],
    [
      'c03-m-boss-checksum',
      'unsigned int boxA = 58u, boxB = 127u, boxC = 21u, boxD = 196u, boxE = 46u;\nprintf("함 번호: %u %u %u %u %u\\n", boxA, boxB, boxC, boxD, boxE);\nunsigned int sum = 0;\nsum += boxA; sum += boxB; sum += boxC; sum += boxD; sum += boxE;\nunsigned int x = boxA ^ boxB ^ boxC ^ boxD ^ boxE;\nunsigned int low = sum & 255;\nunsigned int seal = x; seal <<= 8; seal |= low;\nprintf("합: %u (%#x)\\n평균: %u, 나머지: %u\\n", sum, sum, sum / 5, sum % 5);\nprintf("XOR 검사합: %u (0x%x)\\n봉인 값: %u (0x%x)\\n", x, x, seal, seal);',
    ],
  ])('lets a fair answer to %s through', (id, body) => {
    expect(broken(id, body)).toEqual([]);
  });

  it('names the price when a rounded one is stored', () => {
    const body = 'char g = \'B\'; int q = 240; double p = 3.42;\nprintf("등급: %c\\n수량: %d첩\\n단가: %.2f냥\\n", g, q, p);';
    expect(broken('c02-m-receipt', body)).toEqual(['단가 변수에는 3.4172를 그대로 담습니다.']);
  });

  it('stops results that were worked out by hand', () => {
    expect(broken('c01-m-radix', 'printf("%d\\n0x1f4\\n0764\\n", 500);')).toHaveLength(1);
    expect(broken('c03-m-time-split', 'printf("수련 시간: %d시간 %d분 %d초\\n회당 평균: %.1f초\\n", 2, 44, 35, 1234.4);')).toHaveLength(2);
    expect(broken('c03-m-stock', 'int stock = 120; stock = 156; printf("입고 후: %d개\\n", stock);')).toHaveLength(2);
  });

  const REPORT = {
    above: 'void line(int width);\ndouble average(int a, int b, int c);\nchar grade(double score);',
    below:
      'char grade(double score)\n{\n  return score >= 90 ? 65 : 70;\n}\nvoid line( int width ) { while (width-- > 0) printf("-"); }\ndouble average(int a, int b, int c) { return (double)(a + b + c) / 3; }',
  };
  it('wants a function the prompt asks for to be defined, not only declared', () => {
    expect(broken('c09-m-report', 'line(12);', REPORT)).toEqual([]);
    expect(broken('c09-m-report', 'line(12);', { above: REPORT.above, below: '' })).toHaveLength(1);
    expect(broken('c09-m-prime', '', { above: 'int isPrime(int number)\n{ return number > 1; }', below: '' })).toEqual([]);
    expect(broken('c09-m-prime', 'int isPrime = 1;')).toHaveLength(1);
    expect(broken('c09-m-boss-shadow', '', { above: 'void digitSum(int n) {}', below: '' })).toHaveLength(1);
    expect(broken('c07-m-qi-orders', 'char c; if (c == 1) {}')).toHaveLength(1);
  });

  /** The rules a whole program of several files breaks. */
  const brokenIn = (id: string, ...files: [name: string, text: string][]): string[] => {
    const mission = content.missions[id as MissionId]?.value;
    if (mission === undefined) throw new Error(`no mission ${id}`);
    return unmetRules(mission.rules, files.map(([name, text]) => `${fileMark(name)}\n${text}`).join('\n')).map((r) => r.text);
  };

  it('lets a helper of one file stay out of the header', () => {
    const pages = (bookCount: string): string[] =>
      brokenIn(
        'c21-m-boss-pages',
        ['book.h', `extern struct Book books[];\n${bookCount}\nint addPage(const char *name, int page);`],
        [
          'book.c',
          'struct Book books[20];\nint bookCount;\nstatic struct Book *findBook(const char *name) {}\nint addPage(const char *name, int page) {}',
        ],
        ['main.c', 'int main(void) {}'],
      );
    expect(pages('extern int bookCount;')).toEqual([]);
    expect(pages('extern int bookCount, dropped;')).toEqual([]);
    expect(pages('int bookCount;')).toHaveLength(1);
  });

  it('counts a call wherever it stands', () => {
    const bell = 'int ringCount(int hour);\nint watchCount(int from, int to);';
    const files: [string, string][] = [['bell.h', `#ifndef BELL_H\n${bell}\n#endif`], ['bell.c', bell]];
    for (const call of ['rings += watchCount(from, to);', 'printf("%d\\n", watchCount(from, to));']) {
      expect(brokenIn('c21-m-bell', ...files, ['main.c', call])).toEqual([]);
    }
    expect(brokenIn('c21-m-bell', ...files, ['main.c', 'rings = ringCount(from);'])).toHaveLength(1);
  });

  it('takes a check and a switch in any of their forms', () => {
    const watch = (check: string, on: string, define = '#define TRACE 0'): string[] =>
      brokenIn('c20-m-watch', ['main.c', `${define}\n${check}\n${on}\nprintf("x");\n#endif`]);
    for (const check of ['assert(n > 0);', 'assert(!(count <= 0));', 'assert(0 != count);']) expect(watch(check, '#if TRACE')).toEqual([]);
    for (const on of ['#if 0 != TRACE', '#if TRACE == 1', '#if !TRACE\n#else', '#if defined(TRACE) && TRACE']) {
      expect(watch('assert(count);', on)).toEqual([]);
    }
    expect(watch('assert(count);', '#ifdef TRACE', '')).toHaveLength(1);
    expect(watch('assert(count);', '#if 0')).toHaveLength(1);
    expect(watch('if (count == 0) {}', '#if TRACE')).toHaveLength(1);
  });

  it('finds a namespace however its brace is set', () => {
    const scales = (...houses: string[]): string[] =>
      brokenIn('cpp01-m-scales', ['main.cpp', `#include <iostream>\nusing namespace std;\n${houses.join('\n')}\nint main() {}`]);
    const weigh = 'int weigh(int geun) { return geun * 600; }';
    expect(scales(`namespace gangho\n{\n  ${weigh}\n}`, `namespace workshop { ${weigh} }`)).toEqual([]);
    expect(scales(`namespace gangho{${weigh}}`, 'namespace workshop{ int weigh (long g); }')).toEqual([]);
    expect(scales('namespace gangho { long weigh(int geun); }', 'namespace workshop { auto weigh(int geun) { return geun * 500; } }')).toEqual([]);
    expect(scales('int weighOurs(int geun) {}', 'int weighTheirs(int geun) {}')).toHaveLength(1);
    expect(scales(`namespace gangho { ${weigh} }`, `// namespace workshop\n${weigh}`)).toHaveLength(1);
  });

  it('wants nullptr in the code, not in a comment', () => {
    const dim = (end: string): string[] =>
      brokenIn('cpp01-m-lamps', ['main.cpp', `const int *findDim(const int *lamps, int n, int limit) {\n${end}\n}\nint main() {}`]);
    expect(dim('return nullptr;')).toEqual([]);
    expect(dim('auto found = lamps; found = nullptr; return found;')).toEqual([]);
    expect(dim('return lamps; // nullptr')).toHaveLength(1);
  });

  it('lets the hero call the strike of either house in any way', () => {
    const houses = 'namespace hero {\nint strike(int power) {}\n}\nnamespace impostor\n{\nint strike(int power) {}\n}';
    for (const body of ['hero::strike(1);', 'using hero::strike;\nstrike(1);', 'using namespace hero;\nstrike(1);']) {
      expect(brokenIn('cpp01-m-boss-namesake', ['main.cpp', `${houses}\nint main() {\n${body}\n}`])).toEqual([]);
    }
    expect(brokenIn('cpp01-m-boss-namesake', ['main.cpp', 'int heroStrike(int power) {}\nint main() {}'])).toHaveLength(1);
  });

  it('reads a reference wherever its sign stands', () => {
    const pour = (signature: string): string[] => brokenIn('cpp02-m-pour', ['main.cpp', `${signature} { return 0; }\nint main() {}`]);
    for (const good of ['int pour(int &from, int &to, int amount)', 'int pour(int& from, int& to, int amount)', 'int pour(int & a, int & b, int n)']) {
      expect(pour(good)).toEqual([]);
    }
    expect(pour('int pour(int from, int to, int amount)')).toHaveLength(1);
    expect(pour('int pour(int *from, int *to, int amount)')).toHaveLength(1);
    const strongest = (signature: string): string[] => brokenIn('cpp02-m-boss-afterimage', ['main.cpp', `${signature} {}\nint main() {}`]);
    expect(strongest('Shadow& strongest(Shadow all[], int n)')).toEqual([]);
    expect(strongest('Shadow strongest(Shadow *all, int n)')).toHaveLength(1);
    expect(strongest('Shadow *strongest(Shadow *all, int n)')).toHaveLength(1);
  });

  it('wants one tag for each type, and the defaults of line where they are written once', () => {
    const tags = 'void tag(int n) {}\nvoid tag(const double w) {}\nvoid tag(char g) {}';
    const program = (...parts: string[]): string[] => brokenIn('cpp02-m-tags', ['main.cpp', `${parts.join('\n')}\nint main() {}`]);
    expect(program(tags, "void line(char mark = '-', int width = 10) {}")).toEqual([]);
    expect(program(tags, "void line(char = '-', int = 10);", 'void line(char mark, int width) {}')).toEqual([]);
    expect(program(tags, 'void line(char mark, int width) {}')).toHaveLength(1);
    expect(program('void tag(double value) {}', "void line(char mark = '-', int width = 10) {}")).toHaveLength(1);
  });

  it('takes a vector by reference with or without std::', () => {
    const rain = (first: string): string[] => brokenIn('cpp03-m-yard', ['main.cpp', `void rain(${first}, int water) {}\nint main() {}`]);
    for (const good of ['std::vector<int> &yard', 'std::vector<int>& yard', 'vector<int> &yard', 'std::vector< int > &boxes']) expect(rain(good)).toEqual([]);
    expect(rain('std::vector<int> yard')).toHaveLength(1);
    expect(rain('std::vector<int> *yard')).toHaveLength(1);
    // What it gives back is the learner's business.
    expect(brokenIn('cpp03-m-yard', ['main.cpp', 'int rain(std::vector<int> &yard, int water) { return water; }\nint main() {}'])).toEqual([]);
  });

  it('takes a class whose value is closed, whichever way it is closed', () => {
    const tank = (body: string): string[] => brokenIn('cpp04-m-tank', ['main.cpp', `${body}\nint main() {}`]);
    expect(tank('class Tank {\npublic:\n    int pour(int n);\nprivate:\n    int oil_ = 0;\n};')).toEqual([]);
    expect(tank('struct Tank {\n    int pour(int n);\nprivate :\n    int oil_ = 0;\n};')).toEqual([]);
    expect(tank('class Tank {\n    int oil_ = 0;\npublic:\n    int pour(int n);\n};')).toEqual([]);
    expect(tank('struct Tank { int oil = 0; };  // private:')).toHaveLength(1);
    expect(tank('class Tank {\npublic:\n    int oil = 0;\n};')).toHaveLength(1);
  });

  it('wants a chain of blows on the combo itself, not on copies of it', () => {
    const chain = (hit: string, blows: string, report = 'void report(int no, const Combo& combo) {}'): string[] =>
      brokenIn('cpp04-m-chain', ['main.cpp', `class Combo { public: ${hit}(int n); bool beats(const Combo &other) const; };\n${report}\nint main() { ${blows} }`]);
    expect(chain('Combo &hit', 'combo.hit(a).hit(b).hit(c);')).toEqual([]);
    expect(chain('Combo& hit', 'combo\n    .hit(a)\n    .hit(b)\n    .hit(c);')).toEqual([]);
    expect(chain('Combo &hit', 'combo.hit(a); combo.hit(b); combo.hit(c);')).toHaveLength(1);
    expect(chain('Combo hit', 'combo = combo.hit(a).hit(b).hit(c);')).toHaveLength(1);
    // Another function that takes a const reference does not stand in for report.
    expect(chain('Combo &hit', 'combo.hit(a).hit(b).hit(c);', 'void report(int no, Combo &combo) {}')).toHaveLength(1);
  });
});
