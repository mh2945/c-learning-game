import { afterAll, describe, expect, it } from 'vitest';
import { CPP_HINTS, CPP_HINTS_AT } from '../cpp-hints.ts';
import { createNodeRunner } from './index.ts';

// The mistakes a learner makes in C++, compiled for real (see hints.int.test.ts): the line each is told on, and a word
// of its hint. Warnings count as well; notes do not.
const runner = createNodeRunner();
afterAll(() => runner.dispose());

const IO = '#include <iostream>\n';
const TEXT = '#include <iostream>\n#include <string>\n#include <vector>\n';
const LAMP =
  'class Lamp { public: Lamp(int w) : watt_(w) {} void on() { lit_ = true; } int watt() const; private: int watt_; bool lit_ = false; };\nint Lamp::watt() const { return watt_; }\n';
// Two namespaces that have one name in common.
const HOUSES = 'namespace a { int strike(int n) { return n; } struct Hero { int hp; }; int power = 3; }\nnamespace b { int strike(int n) { return n + 1; } int kick() { return 1; } }\n';

const programs: Array<[string, string, ...Array<[number, RegExp]>]> = [
  // Names and headers
  ['cout without std', `${IO}int main() { cout << 1; }`, [2, /std::를/]],
  ['a header left out', `${IO}int main() { int a[2] = {1, 2}; std::cout << std::accumulate(a, a + 2, 0); }`, [2, /헤더/]],
  ['one name in two places', `${IO}using namespace std;\nint count = 1;\nint main() { cout << count; }`, [4, /이름 공간/]],
  ['the header of std left out', 'int main() { std::cout << 1; }', [1, /#include <iostream>/]],
  ['a namespace left out', 'namespace a { int strike(int n) { return n; } }\nint main() { return strike(1); }', [2, /::까지/]],
  ['a namespace left out before a type', `${HOUSES}int main() { Hero h{1}; return h.hp; }`, [3, /::까지/]],
  ['a name of the other namespace', `${HOUSES}int main() { return a::kick(); }`, [3, /::까지/]],
  ['a name that two namespaces have', `${HOUSES}int main() { return strike(1); }`, [3, /a::strike처럼/]],
  ['a name that is not in the namespace', `${HOUSES}int main() { return a::hit(1); }`, [3, /어느 이름 공간에 정의했는지/]],
  ['a type that is not in the namespace', `${HOUSES}int main() { a::Monster m; }`, [3, /어느 이름 공간에 정의했는지/]],
  ['two namespaces opened', `${HOUSES}using namespace a;\nusing namespace b;\nint main() { return strike(1); }`, [5, /a::strike처럼/]],
  ['two functions that fit as well', 'int f(long n) { return n > 0; }\nint f(double n) { return n > 0; }\nint main() { return f(1); }', [3, /인자의 형/]],
  ['a namespace nobody defined', 'using namespace game;\nint main() {}', [1, /이미 정의한 이름 공간/]],
  ['a dot after a namespace', `${HOUSES}int main() { return a.strike(1); }`, [3, /콜론 두 개/]],
  ['a namespace in a function', 'int main() { namespace a { int x; } }', [1, /함수 밖/]],
  ['one function twice', 'int weigh(int g) { return g * 600; }\nint weigh(int g) { return g * 500; }\nint main() { return weigh(1); }', [2, /다른 이름 공간에/]],
  ['one type twice', 'struct Hero { int hp; };\nstruct Hero { int mp; };\nint main() { Hero h{1}; return h.hp; }', [2, /다른 이름 공간에/]],
  ['one variable twice', 'int main() { int a = 1; int a = 2; return a; }', [1, /하나로 줄이/]],
  ['two functions with one list of parameters', 'int f(int a) { return a; }\ndouble f(int a) { return a; }\nint main() { return f(1); }', [2, /반환형만/]],
  ['one member twice', 'struct H { int f() { return 1; } int f() { return 2; } };\nint main() { return H{}.f(); }', [1, /같은 멤버/]],
  ['cin the wrong way round', `${IO}int main() { int a = 0; std::cin << a; }`, [2, />>/]],
  ['an own type printed', `${IO}struct P { int x; };\nint main() { P p{1}; std::cout << p; }`, [3, /operator<</]],
  ['an own type printed after a comparison', `${IO}struct P { int x; };\nint main() { P p{1}; std::cout << (p.x > 1) << p; }`, [3, /operator<</]],
  ['an own type read', `${IO}struct P { int x; };\nint main() { P p{1}; std::cin >> p; }`, [3, /멤버를 하나씩/]],
  // What << and >> take before the rest of the line does
  ['a comparison printed bare', `${IO}int main() { int a = 3, b = 5; std::cout << a > b; }`, [2, /괄호/], [2, /괄호/]],
  ['a comparison and a line end', `${IO}int main() { int a = 3, b = 5; std::cout << a > b << '\\n'; }`, [2, /괄호/], [2, /괄호/]],
  ['a comparison and a text', `${IO}int main() { int a = 3, b = 5; std::cout << a == b << "\\n"; }`, [2, /괄호/], [2, /괄호/]],
  ['a comparison and endl', `${IO}int main() { int a = 3, b = 5; std::cout << a != b << std::endl; }`, [2, /괄호/], [2, /괄호/]],
  ['two texts compared', `${IO}#include <string>\nint main() { std::string s = "a"; std::cout << s > "b" << "\\n"; }`, [3, /괄호/], [3, /괄호/]],
  ['a comparison after Korean', `${IO}int main() { int a = 3, b = 5; std::cout << "비교: " << a > b << '\\n'; }`, [2, /괄호/], [2, /괄호/]],
  ['a comparison over two lines', `${IO}int main() {\nint a = 3, b = 5;\nstd::cout << a > b\n  << "\\n";\n}`, [5, /괄호/], [4, /괄호/]],
  ['cout left out of the next statement', `${IO}int main() { std::cout << 1; "a" << "b"; }`, [2, /맨 앞에 std::cout/]],
  ['bits printed bare', `${IO}int main() { int a = 3; std::cout << a & 2; }`, [2, /괄호/]],
  ['two conditions printed bare', `${IO}int main() { int a = 3, b = 5; std::cout << a && b << "\\n"; }`, [2, /괄호/]],
  ['a choice printed bare', `${IO}int main() { int a = 3; std::cout << a > 3 ? 1 : 2; }`, [2, /괄호/], [2, /괄호/]],
  ['cout the wrong way round', `${IO}int main() { int a = 3; std::cout >> a; }`, [2, /^std::cout에 찍을 때는 <</]],
  ['cout with one arrow', `${IO}int main() { int a = 3; std::cout < a; }`, [2, /^std::cout에 찍을 때는 <</]],
  ['cout left out', `${IO}int main() { "a" << "b"; }`, [2, /맨 앞에 std::cout/]],
  ['a value compared while it is read', `${IO}int main() { int a = 0; if (std::cin >> a == 3) return 1; }`, [2, /먼저 읽은 다음/], [2, /먼저 읽은 다음/]],
  ['a number added to a text', `${IO}int main() { std::cout << "점수" + 1; }`, [2, /std::to_string/]],
  ['reading into a number', `${IO}int main() { std::cin >> 5; }`, [2, /변수/]],
  // References and the values of parameters
  ['a reference to a temporary returned', `${TEXT}const std::string& f() { return "abc"; }\nint main() { std::cout << f(); }`, [4, /&를 떼고/]],
  ['a default given twice', 'int f(int a = 1);\nint f(int a = 1) { return a; }\nint main() { return f(); }', [2, /원형에 한 번만/]],
  ['a default that is not the last', 'int f(int a = 1, int b) { return a + b; }\nint main() { return f(1, 2); }', [1, /오른쪽 끝/]],
  ['a const without its value', 'int main() { const int a; return 0; }', [1, /선언할 때/]],
  ['a function printed, not called', `${IO}int f() { return 1; }\nint main() { std::cout << f; }`, [3, /뒤에 \(\)를/]],
  ['nothing printed', `${IO}void f() {}\nint main() { std::cout << f(); }`, [3, /값을 돌려주지 않는 함수/]],
  ['nothing put in a variable', 'void f() {}\nint main() { int a = f(); return a; }', [2, /값을 돌려주지 않는 함수/]],
  // Strings and vectors
  ['two literals added', `${TEXT}int main() { std::string s = "red" + "gate"; std::cout << s; }`, [4, /한쪽을 std::string으로/]],
  ['a character added to a literal', `${TEXT}int main() { std::string s = 'a' + "gate"; std::cout << s; }`, [4, /글자나 정수/], [4, /글자나 정수/]],
  ['a number added to a string', `${TEXT}int main() { std::string s = "x"; s = s + 3; std::cout << s; }`, [4, /std::to_string/]],
  ['a string compared with a number', `${TEXT}int main() { std::string s = "3"; if (s == 3) std::cout << 1; }`, [4, /std::stoi/]],
  ['a string in a character', `${TEXT}int main() { char c = "a"; std::cout << c; }`, [4, /작은따옴표/]],
  ['a character compared with a string', `${TEXT}int main() { std::string s = "a"; if (s[0] == "a") std::cout << 1; }`, [4, /작은따옴표/], [4, /작은따옴표/]],
  ['size without its parentheses', `${TEXT}int main() { std::string s = "x"; std::cout << s.size; }`, [4, /size\(\)처럼/]],
  ['a member of a literal', `${TEXT}int main() { std::cout << "abc".size(); }`, [4, /std::string 변수/]],
  ['strlen of a string', `${TEXT}#include <cstring>\nint main() { std::string s = "abc"; std::cout << strlen(s); }`, [5, /size\(\)/]],
  ['printf of a string', `${TEXT}#include <cstdio>\nint main() { std::string s = "abc"; printf("%s", s); }`, [5, /c_str\(\)/]],
  ['a member a vector does not have', `${TEXT}int main() { std::vector<int> v; v.add(1); }`, [4, /push_back/]],
  ['a whole vector printed', `${TEXT}int main() { std::vector<int> v{1}; std::cout << v; }`, [4, /통째로/]],
  ['a vector from a number', `${TEXT}int main() { std::vector<int> v = 3; std::cout << v.size(); }`, [4, /v\(3\)/]],
  ['a vector with brackets', `${TEXT}int main() { std::vector<int> v[3]; v.push_back(1); }`, [4, /v\(3\)/]],
  ['an index that has a sign', `${TEXT}int main() { std::vector<int> v{1}; for (int i = 0; i < v.size(); i++) std::cout << v[i]; }`, [4, /std::size_t/]],
  ['a value cut by braces', `${TEXT}int main() { std::vector<int> v{1.5}; std::cout << v[0]; }`, [4, /중괄호/], [4, /범위/]],
  ['a bool that counts', `${IO}int main() { bool b = false; b++; std::cout << b; }`, [2, /int로 선언/]],
  ['a bool that counts down', `${IO}int main() { bool b = true; b--; std::cout << b; }`, [2, /int로 선언/]],
  // Types
  ['auto alone', 'int main() { auto x; }', [1, /처음 넣는 값/]],
  ['nullptr in a number', 'int main() { int n = nullptr; return n; }', [1, /포인터에만/]],
  ['a text in a number', '#include <string>\nint main() { std::string s = "1"; int n = s; return n; }', [2, /std::stoi/]],
  ['a vector of nothing said', '#include <vector>\nint main() { std::vector v; }', [2, /꺾쇠/]],
  ['a loop over a number', 'int main() { for (int x : 5) { (void)x; } }', [1, /콜론 뒤/]],
  // References and functions
  ['a value for a reference', 'void f(int& n) { n++; }\nint main() { f(3); }', [2, /개수와 형/]],
  ['a reference without a variable', 'int main() { int& r; }', [1, /선언할 때/]],
  ['a const value behind a plain reference', 'int main() { const int a = 1; int& r = a; return r; }', [1, /const/]],
  ['too few arguments', 'int add(int a, int b) { return a + b; }\nint main() { return add(1); }', [2, /개수와 형/]],
  ['a reference to a local', 'int& f() { int x = 1; return x; }\nint main() { return f(); }', [1, /남는 변수/]],
  ['an own function whose name begins with str', 'int strike(int a, int b) { return a + b; }\nint main() { return strike(1); }', [2, /개수와 형/]],
  // Statements where none can be
  ['a print outside every function', `${IO}std::cout << 1;\nint main() {}`, [2, /닫는 중괄호가 너무 일찍/], [2, /함수 밖/]],
  ['an assignment outside every function', 'int a = 1;\na = 2;\nint main() {}', [2, /함수 안으로/]],
  ['a return outside every function', 'int main() {}\nreturn 0;', [2, /함수 밖/]],
  ['a type without its name', 'int main() { int = 3; }', [1, /이름을 빠뜨렸/]],
  // Classes
  ['the class left out of a definition', 'class A { int n = 0; public: int f(); };\nint f() { return n; }\nint main() { return A().f(); }', [2, /Lamp::처럼/]],
  ['a name of an enum class by itself', 'enum class Color { Red, Blue };\nint main() { Color c = Red; return c == Color::Red; }', [2, /Color::Red처럼/]],
  ['a member without an object', `${LAMP}int main() { on(); }`, [3, /점\(\.\)/]],
  ['a member function called through the class', `${LAMP}int main() { Lamp::on(); }`, [3, /객체에 점/]],
  ['a definition that does not match', 'class A { int n = 0; public: int f(); };\nint A::f() const { return n; }\nint main() { return A().f(); }', [2, /const까지 똑같이/]],
  ['a change in a const function', 'class A { int n = 0; public: void f() const { n = 1; } };\nint main() { A().f(); }', [1, /const를 떼/]],
  ['a private constructor', 'class A { A() {} };\nint main() { A a; }', [2, /public: 아래/]],
  ['a constructor that returns', 'class A { public: void A() {} };\nint main() {}', [1, /반환형을 적지 않/]],
  ['a constructor with another name', 'class Lamp { public: lamp() {} };\nint main() {}', [1, /클래스와 대소문자까지/]],
  ['an object with empty parentheses', 'struct B { int f() { return 1; } };\nint main() { B b(); return b.f(); }', [2, /괄호를 빼/], [2, /빈 괄호를 빼/]],
  ['public without its colon', 'class A { public int f() { return 1; } };\nint main() {}', [1, /콜론\(:\)/]],
  ['a type for a value', 'struct A { int n = 1; };\nint main() { A a = A; return a.n; }', [2, /A\{\}처럼/]],
  ['new into an object', `${LAMP}int main() { Lamp a = new Lamp(1); }`, [3, /new를 빼고/]],
  ['a pointer put in an object', `${LAMP}int main() { Lamp a(1); Lamp* p = &a; Lamp b = p; b.on(); }`, [3, /앞에 별표/]],
  ['this returned for the object', 'class A { int n = 0; public: A& add() { n++; return this; } };\nint main() { A a; a.add(); }', [1, /\*this/]],
  ['this returned for a const object', 'class A { public: int n = 0; const A& self() const { return this; } };\nint main() { A a; return a.self().n; }', [1, /\*this/]],
  ['this returned for a copy of the object', 'class A { public: int n = 0; A self() const { return this; } };\nint main() { A a; return a.self().n; }', [1, /\*this/]],
  ['a number in an object', 'struct A { explicit A(int) {} };\nint main() { A a = 3; }', [2, /생성자를 직접/]],
  ['a parameter put in itself', 'class A { int n = 0; public: A(int n) { n = n; } int f() { return n; } };\nint main() { return A(1).f(); }', [1, /this->/]],
  ['no semicolon after a class', 'class A { int x; }\nint main() { A a; (void)a; }', [1, /중괄호 뒤/], [1, /쓰지 않은/]],
  ['a private member', `${IO}class A { int x = 1; };\nint main() { A a; std::cout << a.x; }`, [3, /public/]],
  ['no constructor for that', 'struct A { explicit A(int n) : x(n) {} int x; };\nint main() { A a; return a.x; }', [2, /생성자/]],
  ['a change through const', 'struct A { int x = 0; void set(int n) { x = n; } };\nint main() { const A a; a.set(1); }', [2, /const를 붙이/]],
  ['a copy that is not allowed', '#include <memory>\nint main() { auto a = std::make_unique<int>(1); auto b = a; return *b; }', [2, /std::move/]],
  ['members set out of order', 'struct A { int x; int y; A() : y(1), x(y) {} };\nint main() { A a; return a.x; }', [1, /선언한 순서/], [1, /넣기 전/]],
  ['a member left out', 'struct A { int& r; A() {} };\nint main() { A a; return a.r; }', [1, /초기화 목록/]],
  // Inheritance
  ['an abstract object', 'struct S { virtual int area() const = 0; };\nint main() { S s; return s.area(); }', [2, /순수 가상/]],
  [
    'an override that overrides nothing',
    'struct S { virtual int area() const { return 0; } virtual ~S() {} };\nstruct T : S { int area() override { return 1; } };\nint main() { T t; return t.area(); }',
    [2, /똑같은 가상 함수/],
  ],
  ['delete without a virtual destructor', 'struct A { virtual void f() {} };\nint main() { A* a = new A; delete a; }', [2, /소멸자에 virtual/]],
  ['the wrong delete', 'int main() { int* p = new int[3]; delete p; }', [1, /delete\[\]/]],
  ['a virtual function never defined', 'struct A { virtual void f(); virtual ~A() {} };\nint main() { A a; a.f(); }', [0, /정의하지 않았거나/], [0, /가상 함수/]],
  // Templates, the library, lambdas
  ['a type that cannot be added', 'template <typename T> T twice(T a) { return a + a; }\nstruct P {};\nint main() { P p; twice(p); }', [1, /자료형/]],
  [
    'sorting what cannot be compared',
    '#include <algorithm>\n#include <vector>\nstruct P { int x; };\nint main() { std::vector<P> v(3); std::sort(v.begin(), v.end()); }',
    [4, /operator</],
  ],
  ['a key that cannot be compared', '#include <map>\nstruct K { int x; };\nint main() { std::map<K, int> m; m[K{1}] = 2; }', [3, /operator</]],
  ['a library that makes the object', '#include <memory>\nstruct A { A(int) {} };\nint main() { auto p = std::make_unique<A>(); }', [3, /생성자/]],
  ['a lambda without its capture', 'int main() { int n = 1; auto f = [] { return n; }; return f(); }', [1, /대괄호/]],
];

describe('hints for real mistakes in C++', () => {
  it('find the place in the file they are about', async () => {
    const code =
      '// === hero.cpp ===\n#include <iostream>\nvoid tell(int a, int b) { std::cout << a > b; }\n// === main.cpp ===\nvoid tell(int a, int b);\nint main() { tell(1, 2); }\n';
    const { compile } = await runner.run({ code, language: 'cpp', stdin: '' });
    expect(compile.diagnostics.find((d) => d.severity === 'error')).toMatchObject({ file: 'hero.cpp', line: 2, hint: expect.stringMatching(/괄호/) });
  });

  it.each(programs)('%s', async (_name, code, ...wanted) => {
    const { compile } = await runner.run({ code: `${code}\n`, language: 'cpp', stdin: '' });
    const shown = compile.diagnostics.filter((d) => d.severity !== 'note');
    expect(shown.map((d) => [d.line, d.hint ?? d.message])).toEqual(wanted.map(([line, word]) => [line, expect.stringMatching(word)]));
  });

  it('say colon for in, above the errors that follow from it', async () => {
    const { compile } = await runner.run({ code: `${TEXT}int main() { std::vector<int> v{1}; for (int x in v) std::cout << x; }\n`, language: 'cpp', stdin: '' });
    expect(compile.diagnostics[0]).toMatchObject({ line: 4, hint: expect.stringMatching(/콜론\(:\)/) });
  });

  it('tell whether a function takes a variable or its address', async () => {
    const noteOf = async (code: string): Promise<(string | undefined)[]> =>
      (await runner.run({ code: `${code}\n`, language: 'cpp', stdin: '' })).compile.diagnostics.filter((d) => d.severity === 'note').map((d) => d.hint);
    expect(await noteOf('void twice(int& n) { n *= 2; }\nint main() { int a = 1; twice(&a); }')).toEqual([expect.stringMatching(/&를 붙이지 않고/)]);
    expect(await noteOf('void twice(int* n) { *n *= 2; }\nint main() { int a = 1; twice(a); }')).toEqual([expect.stringMatching(/앞에 &를 붙이/)]);
  });

  it('are one whole sentence each', () => {
    for (const hint of [...CPP_HINTS.map(([, hint]) => hint), ...CPP_HINTS_AT.map(([, , hint]) => hint)]) {
      expect(hint).toMatch(/(니다|십시오)\.$/);
      expect(hint.match(/\.(\s|$)/g), hint).toHaveLength(1);
    }
  });

  it('names the file in a program of several', async () => {
    const code = '// === hero.hpp ===\nint power();\n// === hero.cpp ===\n#include "hero.hpp"\nint power() { return x; }\n// === main.cpp ===\n#include "hero.hpp"\nint main() { return power(); }\n';
    const { compile } = await runner.run({ code, language: 'cpp', stdin: '' });
    expect(compile.diagnostics).toMatchObject([{ file: 'hero.cpp', line: 2, severity: 'error' }]);
  });
});
