import { afterAll, describe, expect, it } from 'vitest';
import { createNodeRunner } from './index.ts';

// C++ through the real compiler: the library, exceptions (cpp-runtime.ts), and what a learner is told when a
// program stops.
const runner = createNodeRunner();
afterAll(() => runner.dispose());

const run = async (code: string, optLevel: 'O0' | 'O2' | 'trap' = 'O0', stdin = '') => {
  const resp = await runner.run({ code, language: 'cpp', optLevel, stdin });
  if (!resp.compile.ok) throw new Error(JSON.stringify(resp.compile.diagnostics));
  return resp.results[0]!;
};
const lines = (...text: string[]): string => `${text.join('\n')}\n`;

describe('C++ programs', () => {
  it.each(['O0', 'O2', 'trap'] as const)('read, compute and print at %s', async (opt) => {
    const code = lines(
      '#include <iostream>',
      '#include <map>',
      '#include <memory>',
      '#include <string>',
      '#include <vector>',
      'struct Shape { virtual ~Shape() = default; virtual int area() const = 0; };',
      'struct Square : Shape { int side; explicit Square(int s) : side(s) {} int area() const override { return side * side; } };',
      'int main() {',
      '  int n;',
      '  std::cin >> n;',
      '  std::vector<std::unique_ptr<Shape>> shapes;',
      '  for (int i = 1; i <= n; i++) shapes.push_back(std::make_unique<Square>(i));',
      '  std::map<std::string, int> total;',
      '  for (const auto& s : shapes) total["합"] += s->area();',
      '  std::cout << total["합"] << std::endl;',
      '}',
    );
    expect(await run(code, opt, '3\n')).toMatchObject({ outcome: 'ok', exitCode: 0, stdout: '14\n' });
  });

  it('come in several files', async () => {
    const code = lines(
      '// === hero.hpp ===',
      'int power(int n);',
      '// === hero.cpp ===',
      '#include "hero.hpp"',
      'int power(int n) { return n * 2; }',
      '// === main.cpp ===',
      '#include <iostream>',
      '#include "hero.hpp"',
      'int main() { std::cout << power(21) << "\\n"; }',
    );
    expect(await run(code)).toMatchObject({ outcome: 'ok', stdout: '42\n' });
  });

  it('give back what the library took', async () => {
    const code = lines(
      '#include <iostream>',
      '#include <string>',
      '#include <vector>',
      'int main() {',
      '  std::vector<std::string> v;',
      '  for (int i = 0; i < 40; i++) v.push_back("a text too long to be kept inside " + std::to_string(i));',
      '  std::cout << v.size() << "\\n";',
      '}',
    );
    const result = await run(code);
    expect(result).toMatchObject({ outcome: 'ok', stdout: '40\n' });
    expect(result.leak).toBeUndefined();
  });
});

describe('exceptions', () => {
  const cases: Array<[string, string, string]> = [
    [
      'a standard one caught by its base',
      lines('#include <iostream>', '#include <stdexcept>', 'int main() {', '  try { throw std::runtime_error("독"); }', '  catch (const std::exception& e) { std::cout << "잡음 " << e.what(); }', '}'),
      '잡음 독',
    ],
    [
      'the handler that fits',
      lines(
        '#include <iostream>',
        '#include <stdexcept>',
        'int main() {',
        '  for (int i = 0; i < 4; i++) {',
        '    try { if (i == 0) throw 1; if (i == 1) throw std::out_of_range("r"); if (i == 2) throw std::logic_error("l"); throw "text"; }',
        '    catch (const std::out_of_range&) { std::cout << "range "; }',
        '    catch (const std::logic_error&) { std::cout << "logic "; }',
        '    catch (const char* s) { std::cout << s << " "; }',
        '    catch (...) { std::cout << "other "; }',
        '  }',
        '}',
      ),
      'other range logic text ',
    ],
    [
      'destructors on the way out',
      lines(
        '#include <iostream>',
        'struct Door { const char* name; ~Door() { std::cout << "~" << name << " "; } };',
        'void f(int x) { Door d{"in"}; if (x > 2) throw x; }',
        'int main() {',
        '  for (int i = 2; i < 4; i++) try { Door d{"out"}; f(i); } catch (int x) { std::cout << x; }',
        '}',
      ),
      '~in ~out ~in ~out 3',
    ],
    [
      'one thrown again, and one inside a handler',
      lines(
        '#include <iostream>',
        '#include <stdexcept>',
        'int main() {',
        '  try { try { throw std::runtime_error("x"); } catch (std::exception& e) { std::cout << "in "; throw; } }',
        '  catch (std::runtime_error& e) { std::cout << "out " << e.what() << " "; }',
        '  try { throw 1; } catch (int a) { try { throw 2; } catch (int b) { std::cout << a << b; } std::cout << a; }',
        '}',
      ),
      'in out x 121',
    ],
    [
      'those the library throws, also from its compiled part',
      lines(
        '#include <iostream>',
        '#include <stdexcept>',
        '#include <string>',
        '#include <vector>',
        'int main() {',
        '  std::vector<int> v{1, 2};',
        '  try { std::cout << v.at(2); } catch (const std::out_of_range& e) { std::cout << "at "; }',
        '  try { std::cout << std::stoi("one"); } catch (const std::invalid_argument& e) { std::cout << e.what() << " "; }',
        '  try { std::cout << std::stoi("99999999999"); } catch (const std::out_of_range& e) { std::cout << "big"; }',
        '}',
      ),
      'at stoi: no conversion big',
    ],
  ];
  it.each(cases)('%s', async (_name, code, stdout) => {
    for (const opt of ['O0', 'O2', 'trap'] as const) {
      const result = await run(code, opt);
      expect(result, opt).toMatchObject({ outcome: 'ok', exitCode: 0, stdout });
      expect(result.leak, opt).toBeUndefined();
    }
  });

  it('may be many', async () => {
    const code = lines(
      '#include <iostream>',
      'void f(int i) { int a[16] = {i}; int* p = a; if (p[0] % 2) throw i; }',
      'int main() {',
      '  long sum = 0;',
      '  for (int i = 0; i < 20000; i++) try { f(i); } catch (int x) { sum += x; }',
      '  std::cout << sum;',
      '}',
    );
    expect(await run(code)).toMatchObject({ outcome: 'ok', stdout: '100000000' });
  });
});

const NOT_AFTER =
  'delete한 뒤에는 그 포인터를 쓰지 마십시오. 직접 delete하지 않았다면, 벡터나 문자열이 자라면서 자리를 옮겼거나, 복사한 다른 객체가 같은 메모리를 먼저 delete한 것입니다.';
const NULLPTR_CHECK = '포인터가 nullptr인지 먼저 확인하십시오.';
const CATCH_IT = '던지는 곳을 try로 감싸고 catch로 받으십시오.';

// A stopped program is over: an object still alive has no more say, though its destructor waits on the way out.
describe('a C++ program stopped with an object alive', () => {
  const LOUD = 'struct Loud { ~Loud() { std::cout << "gone" << std::endl; } };';
  const BOX = [
    'class Box {',
    'public:',
    '  Box(int f) : d_(new int(f)) {}',
    '  ~Box() { delete d_; }',
    '  int f() const { return *d_; }',
    'private:',
    '  int *d_;',
    '};',
  ];

  const cases: Array<[string, string, RegExp]> = [
    [
      'reads what it deleted, assigning an object to itself',
      lines(
        'struct Box {',
        '  int *d;',
        '  Box(int f) : d(new int(f)) {}',
        '  Box &operator=(const Box &o) {',
        '    delete d;',
        '    d = new int(*o.d);',
        '    return *this;',
        '  }',
        '  ~Box() { delete d; }',
        '};',
        'int main() {',
        '  Box a(1);',
        '  Box &b = a;',
        '  a = b;',
        '}',
      ),
      /^해제한 메모리 접근: 6번째 줄에서 /,
    ],
    [
      'reads a copy in a vector whose original is gone',
      lines('#include <iostream>', '#include <vector>', ...BOX, 'int main() {', '  std::vector<Box> v;', '  v.push_back(Box(3));', '  std::cout << v[0].f();', '}'),
      /^해제한 메모리 접근: 7번째 줄에서 /,
    ],
    [
      'deletes a copy in a vector whose original is gone',
      lines('#include <iostream>', '#include <vector>', ...BOX, 'int main() {', '  std::vector<Box> v;', '  v.push_back(Box(3));', '}'),
      /^두 번 해제: 6번째 줄에서 /,
    ],
  ];
  it.each(cases)('says what came first: it %s', async (_name, code, reason) => {
    for (const opt of ['O0', 'trap'] as const) {
      const result = await run(code, opt);
      expect(result.outcome, opt).toBe('crash');
      expect(result.crashReason, opt).toMatch(reason);
    }
  });

  const silent: Array<[string, string, RegExp]> = [
    ['a nullptr read', 'int *p = nullptr; std::cout << *p;', /^nullptr 접근: 5번째 줄에서 /],
    ['an index past a vector', 'std::vector<int> v(3); std::cout << v[3];', /^라이브러리 오류: 5번째 줄에서 벡터의 범위를/],
    ['a deleted object read', 'int *p = new int(1); delete p; std::cout << *p;', /^해제한 메모리 접근: 5번째 줄에서 /],
  ];
  it.each(silent)('runs no destructor after %s', async (_name, code, reason) => {
    const result = await run(lines('#include <iostream>', '#include <vector>', LOUD, 'int main() {', `  Loud a; std::cout << "in\\n"; ${code}`, '}'));
    expect(result).toMatchObject({ outcome: 'crash', stdout: 'in\n' });
    expect(result.crashReason).toMatch(reason);
  });

  it.each(['O0', 'O2', 'trap'] as const)('has printed too much at %s', async (opt) => {
    const result = await run(lines('#include <iostream>', LOUD, 'int main() {', '  Loud a;', '  while (true) std::cout << "again\\n";', '}'), opt);
    expect(result.outcome).toBe('output-limit');
    expect(result.crashReason).toBeUndefined();
  });

  it('has called exit', async () => {
    const result = await run(
      lines('#include <cstdlib>', '#include <iostream>', LOUD, 'void leave() { Loud b; std::exit(3); }', 'int main() {', '  Loud a;', '  leave();', '  std::cout << "never";', '}'),
    );
    expect(result).toMatchObject({ outcome: 'ok', exitCode: 3, stdout: '' });
  });
});

describe('why a C++ program stopped', () => {
  const cases: Array<[string, string, string]> = [
    [
      'an exception nobody catches',
      lines('#include <iostream>', '#include <stdexcept>', 'int main() {', '  std::cout << "before\\n";', '  throw std::runtime_error("문이 잠겼다");', '}'),
      `잡지 않은 예외: 5번째 줄에서 던진 예외를 아무도 잡지 않았습니다. 예외의 형은 std::runtime_error이고, 담긴 글은 "문이 잠겼다"입니다. ${CATCH_IT}`,
    ],
    [
      'a number nobody catches',
      lines('void f(int n) {', '  if (n > 1) throw n;', '}', 'int main() {', '  f(7);', '}'),
      `잡지 않은 예외: 2번째 줄에서 던진 예외를 아무도 잡지 않았습니다. 예외의 형은 int입니다. ${CATCH_IT}`,
    ],
    [
      'an own class nobody catches',
      lines('namespace game { class Poison {}; }', 'int main() {', '  throw game::Poison();', '}'),
      `잡지 않은 예외: 3번째 줄에서 던진 예외를 아무도 잡지 않았습니다. 예외의 형은 game::Poison입니다. ${CATCH_IT}`,
    ],
    [
      'an exception out of a noexcept function',
      lines('#include <iostream>', 'void g() { throw 1; }', 'void f() noexcept { g(); }', 'int main() {', '  try { f(); } catch (int) { std::cout << "never"; }', '}'),
      '나갈 수 없는 예외: noexcept로 선언한 함수나 소멸자 밖으로 예외가 나가려 했습니다. 그 안에서 catch로 받으십시오.',
    ],
    [
      'an index past a vector',
      lines('#include <iostream>', '#include <vector>', 'int main() {', '  std::vector<int> v{1, 2, 3};', '  std::cout << v[3] << "\\n";', '}'),
      '라이브러리 오류: 5번째 줄에서 벡터의 범위를 벗어난 인덱스를 썼습니다. 쓸 수 있는 인덱스는 0부터 size() - 1까지입니다.',
    ],
    [
      'the first of an empty vector',
      lines('#include <iostream>', '#include <vector>', 'int main() {', '  std::vector<int> v;', '  std::cout << v.front() << "\\n";', '}'),
      '라이브러리 오류: 5번째 줄에서 빈 벡터나 문자열의 값을 꺼내려 했습니다. empty()로 비었는지 먼저 확인하십시오.',
    ],
    [
      'an index past a string',
      lines('#include <iostream>', '#include <string>', 'int main() {', '  std::string s = "abc";', '  std::cout << s[10] << "\\n";', '}'),
      '라이브러리 오류: 5번째 줄에서 문자열의 범위를 벗어난 인덱스를 썼습니다. 쓸 수 있는 인덱스는 0부터 size() - 1까지입니다.',
    ],
    [
      'an object used after delete',
      lines('#include <iostream>', 'int main() {', '  int* p = new int(5);', '  delete p;', '  std::cout << *p << "\\n";', '}'),
      `해제한 메모리 접근: 5번째 줄에서 이미 돌려준 메모리의 값을 읽으려 했습니다. ${NOT_AFTER}`,
    ],
    [
      'a reference into a vector that moved',
      lines('#include <iostream>', '#include <vector>', 'int main() {', '  std::vector<int> v{1};', '  int& first = v[0];', '  for (int i = 0; i < 9; i++) v.push_back(i);', '  std::cout << first << "\\n";', '}'),
      `해제한 메모리 접근: 7번째 줄에서 이미 돌려준 메모리의 값을 읽으려 했습니다. ${NOT_AFTER}`,
    ],
    [
      'two objects that delete one pointer',
      lines('struct Box {', '  int* p;', '  Box() : p(new int(1)) {}', '  ~Box() {', '    delete p;', '  }', '};', 'int main() {', '  Box a;', '  Box b = a;', '}'),
      '두 번 해제: 5번째 줄에서 이미 돌려준 메모리를 다시 돌려주려 했습니다. delete는 new 한 번에 한 번만 쓰십시오. 객체를 복사했다면 두 객체가 같은 포인터를 지녔는지 확인하십시오.',
    ],
    [
      'a delete of what new did not give',
      lines('int main() {', '  int* p = new int[3]{1, 2, 3};', '  p++;', '  delete[] p;', '}'),
      '잘못된 해제: 4번째 줄에서 할당받은 메모리의 시작 주소가 아닌 포인터를 돌려주려 했습니다. new가 준 주소를 그대로 delete하십시오.',
    ],
    [
      'an empty unique_ptr',
      lines('#include <iostream>', '#include <memory>', 'int main() {', '  std::unique_ptr<int> p;', '  std::cout << *p << "\\n";', '}'),
      `nullptr 접근: 5번째 줄에서 nullptr인 포인터로 값을 읽으려 했습니다. ${NULLPTR_CHECK}`,
    ],
    [
      'a nullptr read',
      lines('#include <iostream>', 'int main() {', '  int *p = nullptr;', '  std::cout << *p;', '}'),
      `nullptr 접근: 4번째 줄에서 nullptr인 포인터로 값을 읽으려 했습니다. ${NULLPTR_CHECK}`,
    ],
    [
      'a member function called through nullptr',
      lines('struct Hero {', '  int hp = 3;', '  int show() { return hp; }', '};', 'int main() {', '  Hero *h = nullptr;', '  return h->show();', '}'),
      `nullptr 접근: 7번째 줄에서 nullptr인 포인터로 멤버 함수를 부르려 했습니다. ${NULLPTR_CHECK}`,
    ],
    [
      'a function pointer that holds nullptr',
      lines('int main() {', '  int (*f)(int) = nullptr;', '  return f(1);', '}'),
      '잘못된 함수 포인터: 3번째 줄에서 함수 포인터로 함수를 부를 수 없습니다. 포인터가 nullptr인지, 가리키는 함수의 반환형과 매개변수가 포인터의 형과 같은지 확인하십시오.',
    ],
    [
      'a function that ends without its value',
      lines('#include <iostream>', 'int bigger(int a, int b) {', '  if (a > b) return a;', '}', 'int main() {', '  std::cout << bigger(1, 2);', '}'),
      '반환값 없음: 2번째 줄에서 정의한 함수가 값을 돌려주지 않고 끝났습니다. 모든 갈래에 return이 있는지 확인하십시오.',
    ],
  ];
  it.each(cases)('%s', async (_name, code, reason) => {
    const result = await run(code);
    expect(result.outcome).toBe('crash');
    expect(result.crashReason).toBe(reason);
  });

  it('names the types learners throw', async () => {
    const thrown: Array<[string, string]> = [
      ['std::string("독")', 'std::string'],
      ['"독"', 'const char*'],
      ['3.5', 'double'],
      ['std::vector<int>{1}', 'std::vector<…>'],
    ];
    for (const [what, type] of thrown) {
      const { crashReason } = await run(lines('#include <iostream>', '#include <string>', '#include <vector>', 'int main() {', `  throw ${what};`, '}'));
      expect(crashReason, what).toContain(`5번째 줄에서 던진 예외를 아무도 잡지 않았습니다. 예외의 형은 ${type}입니다.`);
    }
  });

  it('finds a comparison that is no order', async () => {
    const code = lines(
      '#include <algorithm>',
      '#include <vector>',
      'int main() {',
      '  std::vector<int> v(30, 1);',
      '  std::sort(v.begin(), v.end(), [](int a, int b) { return a <= b; });',
      '}',
    );
    expect((await run(code)).crashReason).toMatch(/^라이브러리 오류: 5번째 줄에서 정렬에 준 비교 함수가/);
  });

  it('prints what a program makes up, cut, and stops only that program', async () => {
    const said = lines(
      '#include <string>',
      'extern "C" void tell(const char*) __attribute__((import_module("env"), import_name("clg_library")));',
      'int main() {',
      '  std::string s(5000, \'x\');',
      '  tell(s.c_str());',
      '}',
    );
    const made = await run(said);
    expect(made.outcome).toBe('crash');
    expect(made.crashReason?.length).toBeLessThan(400);
    const nowhere = said.replace('s.c_str()', 'reinterpret_cast<const char*>(0xfffffff0)');
    expect((await run(nowhere)).crashReason).toMatch(/^라이브러리 오류: /);
    const lying = lines(
      '#include <exception>',
      'struct Loud : std::exception { const char* what() const noexcept override { return reinterpret_cast<const char*>(0xfffffff0); } };',
      'int main() { throw Loud(); }',
    );
    expect((await run(lying)).crashReason).toMatch(/^잡지 않은 예외: /);
    expect(await run(lines('#include <iostream>', 'int main() { std::cout << "still here"; }'))).toMatchObject({ outcome: 'ok', stdout: 'still here' });
  });

  it('tells of an object nobody deleted', async () => {
    const result = await run(lines('#include <iostream>', 'int main() {', '  int* p = new int(5);', '  std::cout << *p;', '}'));
    expect(result).toMatchObject({ outcome: 'ok', stdout: '5' });
    expect(result.leak).toBe(
      '돌려주지 않은 메모리: 3번째 줄에서 할당받은 4바이트를 끝까지 돌려주지 않았습니다. new로 받은 것은 delete로, new[]로 받은 것은 delete[]로 돌려주십시오.',
    );
  });
});
