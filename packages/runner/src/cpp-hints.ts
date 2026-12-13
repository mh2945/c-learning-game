const GROUP = '<<가 먼저 묶이므로, std::cout에 찍을 비교나 계산은 (a > b)처럼 괄호로 묶으십시오.';
const READ_FIRST = '>>가 먼저 묶여 변수가 아니라 std::cin이 비교되므로, 먼저 읽은 다음 그 변수를 따로 비교하십시오.';
const PRINT = 'std::cout에 찍을 때는 <<를 쓰십시오.';
const NO_COUT = '<<로 찍으려면 맨 앞에 std::cout이 있어야 하므로, 빠뜨리지 않았는지 확인하십시오.';

const TWICE = '이미 정의한 이름이므로, 하나를 지우거나 둘 다 필요하면 저마다 다른 이름 공간에 두십시오.';

const STRING_AND_NUMBER =
  /^invalid operands to binary expression \('(const )?(std::)?string'.* and '(const )?(int|long|double|float)'\)|^invalid operands to binary expression \('(const )?(int|long|double|float)' and '(const )?(std::)?string'/;

const OUT = /^invalid operands to binary expression \('(std::)?(basic_)?ostream\b/;
const IN = /^invalid operands to binary expression \('(std::)?(basic_)?istream\b/;

/** Where in a program in C++ a message points. */
export interface Place {
  /** The statement it is in, broken in two there. */
  statement: string;
  /** The whole file. */
  source: string;
}

/** No program for a lesson has more classes than this; a longer list is only slow to look through. */
const MAX_CLASSES = 50;

/** Whether the first name in the message is written inside the braces that follow such a head in the program. */
const namesInside =
  (head: RegExp) =>
  (message: string, { source }: Place): boolean => {
    const name = new RegExp(`\\b${/'(\w+)'/.exec(message)?.[1] ?? '$^'}\\b`);
    return [...source.matchAll(head)].slice(0, MAX_CLASSES).some(({ index, 0: before }) => {
      const from = index + before.length;
      let to = from;
      for (let depth = 1; to < source.length && depth > 0; to++) depth += source[to] === '{' ? 1 : source[to] === '}' ? -1 : 0;
      return name.test(source.slice(from, to));
    });
  };
const inEnumClass = namesInside(/\benum\s+(?:class|struct)\s+\w+[^;{}()]{0,200}\{/g);
const inClass = namesInside(/(?<!\benum\s+)\b(?:class|struct)\s+\w+[^;{}()]{0,200}\{/g);

/**
 * Hints that need the source as well, asked before the others: what clang says, then what the statement it says it of
 * looks like, broken in two at the place, or a test of the whole program. `std::cout << a > b` and `std::cout << hero` get the same words; only the operator there differs.
 * Here are also those for words that C shares but means otherwise.
 */
export const CPP_HINTS_AT: readonly (readonly [RegExp, RegExp | ((message: string, place: Place) => boolean), string])[] = [
  // std::cout itself, not what a << before it gave.
  [/^invalid operands to binary expression \('ostream' \(aka/, /\n(?!<<)/, PRINT],
  [OUT, /\n>>/, PRINT],
  [OUT, /\n(?!<<)/, GROUP],
  [IN, /\n(?!<<|>>)/, READ_FIRST],
  [/^invalid operands to binary expression \('.*istream.* and '(const )?[a-z ]+(\[\d+\])?'\)/, /\n>>/, '>>의 오른쪽에는 읽은 값을 담을 변수가 와야 합니다.'],
  // The rest of the line has come apart from its std::cout: `std::cout << a > b << "\n"`.
  [/^invalid operands to binary expression \('(?!.*[io]stream.* and )/, /<<.*\n<</, GROUP],
  [/^invalid operands to binary expression \(.* and 'const char\[\d+\]'\)/, /\n<</, NO_COUT],
  [/^reference to overloaded function could not be resolved/, /<<.*<<.*\n(std::)?endl/, GROUP],
  [/^reference to overloaded function could not be resolved/, /<<.*\n(std::)?endl/, NO_COUT],
  // Whole functions and types; a variable named twice is only a slip.
  [/^redefinition of '(?!main')\w+'$/, /\b(class|enum|struct|union)\s+\n|\n\w+\s*\(/, TWICE],
  [
    /^use of undeclared identifier '(?!std')\w+'$/,
    inEnumClass,
    'enum class 안에 있는 이름이므로, Color::Red처럼 앞에 그 형의 이름과 ::를 적으십시오.',
  ],
  [
    /^use of undeclared identifier '(?!std')\w+'$/,
    inClass,
    '클래스의 멤버이므로, 클래스 밖에서 정의하는 멤버 함수라면 이름 앞에 Lamp::처럼 클래스를 적고 아니라면 객체에 점(.)을 붙여 쓰십시오.',
  ],
  [/^expected ':'$/, /\b(public|private|protected)\s*\n/, 'public과 private 뒤에는 콜론(:)을 붙이십시오.'],
  [
    /^use of undeclared identifier '(?!std')\w+'$/,
    /\n/,
    '이름의 철자, 필요한 헤더, 쓰기 전에 선언했는지를 확인하고, 이름 공간 안에 정의한 이름이라면 a::strike처럼 적으십시오.',
  ],
  [
    /^adding '.*' to a string (pointer )?does not append/,
    /\n/,
    '따옴표로 묶은 글에 글자나 정수를 더해도 이어 붙지 않으므로, 찍을 때는 <<로 잇고 정수를 문자열에 더할 때는 std::to_string을 쓰십시오.',
  ],
  // Strings and vectors
  [
    /^invalid operands to binary expression \('const char\[\d+\]' and 'const char\[\d+\]'\)/,
    /\n\+/,
    '따옴표로 묶은 글끼리는 더할 수 없으므로, 한쪽을 std::string으로 만든 다음 이으십시오.',
  ],
  [STRING_AND_NUMBER, /\n\+/, '문자열에는 수를 바로 더할 수 없으므로, std::to_string으로 바꿔 더하십시오.'],
  [STRING_AND_NUMBER, /\n[=!<>]/, '문자열과 수는 비교할 수 없으므로, 수를 따옴표로 묶거나 문자열을 std::stoi로 바꾸십시오.'],
  [
    /^result of comparison against a string literal/,
    /\n/,
    '글자 하나와 견주려면 작은따옴표를 쓰고, 글 전체를 견주려면 std::string끼리 비교하십시오.',
  ],
  [
    /^comparison of integers of different signs/,
    /\.(size|length)\(\)\s*\n|\n[=!<>]+\s*[\w.]+\.(size|length)\(\)/,
    'size()의 값은 부호 없는 정수이므로, 인덱스를 std::size_t로 선언하거나 범위 for를 쓰십시오.',
  ],
  [/^no viable conversion from '(.+) \*' to '\1'/, /=\s*new\b/, 'new는 객체의 주소를 주므로, 포인터로 받거나 new를 빼고 객체를 바로 만드십시오.'],
  [/^(non-const lvalue )?reference to type .* bind to |^no viable conversion from returned value/, /\breturn\s+\nthis\b|\nreturn\s+this\b/, 'this는 객체의 주소이므로, 객체를 돌려주려면 *this라고 적으십시오.'],
  [/^base of member reference is a function/, /\n/, '객체가 아니라 함수이므로, 객체를 선언한 줄에서 빈 괄호를 빼십시오.'],
  [/^expected ';' in 'for' statement specifier/, /\nin\b/, '범위 for에서는 for (int x : v)처럼 in이 아니라 콜론(:)을 쓰십시오.'],
  [/^address of function '.*' will always evaluate/, /\n/, '함수를 부르지 않고 이름만 적었으므로, 뒤에 ()를 붙이십시오.'],
];

// Hints for what clang says of C++ (see hints.ts, which asks these first). One sentence each.
export const CPP_HINTS: readonly (readonly [RegExp, string])[] = [
  // Names and headers
  [/; did you mean 'std::/, '표준 라이브러리의 이름은 std 이름 공간에 있으므로, 앞에 std::를 붙이십시오.'],
  [
    /^no type named '(cout|cin|cerr)' in namespace 'std'/,
    '실행할 문장은 함수 안에만 둘 수 있으므로, 위 함수의 닫는 중괄호가 너무 일찍 나오지 않았는지 확인하십시오.',
  ],
  [
    /^a type specifier is required for all declarations/,
    '함수 밖과 클래스 안에는 선언만 둘 수 있으므로, 앞에 형을 적거나 실행할 문장을 함수 안으로 옮기십시오.',
  ],
  [
    /^expected unqualified-id/,
    '이름이 와야 할 자리이므로, 이름을 빠뜨렸거나 숫자로 시작하지 않았는지, 실행할 문장을 함수 밖에 두지 않았는지 확인하십시오.',
  ],
  [
    /^no (template|type|member) named '.*' in namespace 'std'/,
    '표준 라이브러리에서 그 이름을 찾지 못했으므로, 철자와 함께 필요한 헤더(예: vector는 <vector>, map은 <map>)를 포함했는지 확인하십시오.',
  ],
  [/^use of undeclared identifier 'std'/, 'std::로 시작하는 이름은 헤더에 들어 있으므로, #include <iostream>처럼 필요한 헤더를 맨 위에 적으십시오.'],
  [/; did you mean '(\w+::)+\w+'\?/, '이름 공간이나 클래스 안에 있는 이름이므로, 컴파일러가 알려 준 것처럼 앞의 이름과 ::까지 적으십시오.'],
  [/^no (template|type|member) named '.*' in namespace '/, '그 이름 공간에 없는 이름이므로, 철자와 어느 이름 공간에 정의했는지 확인하십시오.'],
  [/^reference to '.*' is ambiguous/, '같은 이름이 두 곳에 있어 고를 수 없으므로, 이름 공간을 앞에 적거나 using namespace를 지우십시오.'],
  [/^expected namespace name/, 'using namespace 뒤에는 이미 정의한 이름 공간의 이름이 와야 합니다.'],
  [/^unexpected namespace name/, '이름 공간과 그 안의 이름은 점(.)이 아니라 콜론 두 개(::)로 이어 적으십시오.'],
  [/^namespaces can only be defined/, '이름 공간은 함수 밖에서만 정의할 수 있습니다.'],
  [
    /^invalid operands to binary expression \('(std::)?(istream|basic_istream|wistream)/,
    'std::cin에서 읽을 때는 >>를 쓰며, 방향이 맞다면 그 형을 읽는 연산자가 없는 것이므로 멤버를 하나씩 읽으십시오.',
  ],
  [
    /^invalid operands to binary expression \('.*ostream.* and '(const )?std::(vector|array|list|map|set)</,
    '여러 값을 담은 벡터 같은 것은 통째로 찍을 수 없으므로, 범위 for로 하나씩 찍으십시오.',
  ],
  [/^invalid operands to binary expression \('.*ostream.* and 'void'\)|^cannot initialize .* type 'void'/, '값을 돌려주지 않는 함수이므로, 찍거나 변수에 담지 말고 함수만 따로 부르십시오.'],
  [
    /^invalid operands to binary expression \('(std::)?(ostream|basic_ostream|wostream|__ostream)/,
    'std::cout에 그 형을 찍는 연산자가 없으므로, 멤버를 하나씩 찍거나 operator<<를 정의하십시오.',
  ],
  [
    /^invalid operands to binary expression \('const ((?!struct |union )[^']+)' .*and 'const \1'|^no matching function for call to object of type 'const std::less/,
    '이 형의 값끼리 비교하는 방법이 없으므로, 정렬하거나 map의 키로 쓰려면 operator<를 정의하십시오.',
  ],

  [/^overloaded operator << has higher precedence/, GROUP],
  [/^overloaded operator >> has higher precedence/, READ_FIRST],

  // Types
  [/with deduced type 'auto.*' requires an initializer/, 'auto는 처음 넣는 값을 보고 형을 정하므로, 선언할 때 값을 넣으십시오.'],
  [/^cannot initialize .* type 'std::nullptr_t'/, 'nullptr는 포인터에만 넣을 수 있습니다.'],
  [/^cannot initialize .* type 'char' with an lvalue of type 'const char\[/, '큰따옴표는 문자열을 만들므로, 글자 하나는 작은따옴표로 묶으십시오.'],
  [/^no viable conversion from '.*' to 'std::vector</, '벡터의 칸 수는 v(3)처럼 괄호로, 넣을 값은 v{3}처럼 중괄호로 적으십시오.'],
  [/^member reference base type 'std::\w+<.*>\[\d+\]'/, '대괄호로 선언하면 벡터 여러 개의 배열이 되므로, 칸 수는 v(3)처럼 괄호로 적으십시오.'],
  [/^member reference base type 'const char\[\d+\]'/, '따옴표로 묶은 글에는 멤버 함수가 없으므로, std::string 변수에 담은 다음 부르십시오.'],
  [/^cannot pass non-trivial object of type/, 'printf는 std::string을 찍지 못하므로, std::cout으로 찍거나 s.c_str()을 넘기십시오.'],
  [/^no member named '.*' in 'std::/, '표준 라이브러리의 그 형에 없는 멤버이므로, 벡터에 넣기는 push_back, 개수는 size처럼 정해진 이름을 쓰십시오.'],
  [/cannot be narrowed to/, '중괄호로 값을 넣을 때는 값이 잘릴 수 있는 변환을 하지 못하므로, 두 형을 맞추십시오.'],
  [
    /does not allow incrementing expression of type bool|^cannot decrement expression of type bool/,
    'bool에는 참과 거짓만 담기므로, 개수를 세려면 int로 선언하십시오.',
  ],
  [/^default initialization of an object of const type/, 'const 변수에는 나중에 값을 넣을 수 없으므로, 선언할 때 값을 넣으십시오.'],
  [/^no viable conversion from '(.+) \*' to '\1'/, '주소를 객체에 넣으려 했으므로, 앞에 별표(*)를 붙여 포인터가 가리키는 객체를 쓰십시오.'],
  [
    /^no viable conversion from (?!.*string)/,
    '저절로 바뀌지 않는 형이므로, 받는 형에 맞는 값을 넣거나 A(3)처럼 생성자를 직접 부르십시오.',
  ],
  [/does not refer to a value$/, '형의 이름만으로는 값이 되지 않으므로, 객체를 만들려면 A{}처럼 중괄호까지 적으십시오.'],
  [
    /^no viable conversion from/,
    '저절로 바뀌지 않는 형이므로, 문자열을 수로 바꾸려면 std::stoi를, 수를 문자열로 바꾸려면 std::to_string을 쓰십시오.',
  ],
  [/^cannot initialize (a|an|the|return) /, '넣으려는 값의 형이 받는 쪽과 다르고 저절로 바뀌지 않으므로, 두 형을 맞추십시오.'],
  [
    /^use of class template .* requires template arguments|^no viable constructor or deduction guide/,
    '클래스 템플릿은 std::vector<int>처럼 꺾쇠 안에 형을 적어야 합니다.',
  ],
  [/^invalid range expression of type/, '범위 for의 콜론 뒤에는 배열이나 벡터처럼 처음과 끝이 있는 것이 와야 합니다.'],

  // References and functions
  [/^declaration of reference variable .* requires an initializer/, '참조는 나중에 바꿀 수 없으므로, 선언할 때 가리킬 변수를 정하십시오.'],
  [/^binding reference of type .* drops '?const/, 'const인 것을 const가 아닌 참조로 받으려 했으므로, 참조에도 const를 붙이십시오.'],
  [
    /^non-const lvalue reference to type .* cannot bind|^candidate .* not viable: expects an lvalue/,
    '참조(&)로 받는 자리에는 변수를 넘겨야 하므로, 값을 바꾸지 않을 함수라면 const 참조로 받으십시오.',
  ],
  [
    /^reference to stack memory associated with/,
    '함수가 끝나면 사라지는 지역 변수의 참조를 돌려주고 있으므로, 함수가 끝나도 남는 변수나 배열 칸의 참조를 돌려주거나 값으로 돌려주십시오.',
  ],
  [/^returning reference to local temporary object/, '함수가 끝나면 사라지는 임시 값의 참조를 돌려주고 있으므로, 반환형에서 &를 떼고 값으로 돌려주십시오.'],
  [/^redefinition of default argument/, '매개변수의 기본값은 원형에 한 번만 적으므로, 정의에서는 =와 그 뒤의 값을 지우십시오.'],
  [
    /^missing default argument on parameter/,
    '기본값은 오른쪽 끝 매개변수부터 빈틈없이 적어야 하므로, 이 매개변수에도 기본값을 적거나 왼쪽의 기본값을 지우십시오.',
  ],
  [/^candidate .* not viable: .*; remove &/, '참조로 받는 함수이므로, &를 붙이지 않고 변수를 그대로 넘기십시오.'],
  [/^candidate .* not viable: .*; take the address of the argument with &/, '포인터로 받는 함수이므로, 변수 앞에 &를 붙이십시오.'],
  [/^reference to non-static member function must be called/, '멤버 함수를 부르려면 괄호가 있어야 하므로, size()처럼 이름 뒤에 괄호까지 적으십시오.'],
  [
    /^no matching function for call to '(strlen|strn?(cmp|cpy|cat)|strchr|strstr|atoi|atof|puts)'/,
    'C의 문자열 함수는 std::string을 받지 않으므로, size()나 ==를 쓰고 꼭 넘겨야 하면 c_str()을 붙이십시오.',
  ],
  [/^no matching (member )?function for call to/, '넘긴 인자에 맞는 함수가 없으므로, 인자의 개수와 형이 함수의 매개변수와 맞는지 확인하십시오.'],
  [
    /^call to .* is ambiguous/,
    '똑같이 잘 맞는 함수가 둘 이상이므로, 이름 공간이 서로 다르면 a::strike처럼 앞에 적고 아니면 인자의 형을 하나에 꼭 맞추십시오.',
  ],
  [/^functions that differ only in their return type/, '반환형만 다른 함수는 함께 둘 수 없으므로, 매개변수를 다르게 하거나 이름을 바꾸십시오.'],
  [/^candidate .* not viable/, '이 함수는 넘긴 인자와 맞지 않아 고르지 않았습니다.'],

  // Classes
  [/^expected ';' after (class|struct|union|enum)/, '형의 정의는 닫는 중괄호 뒤에 세미콜론(;)을 붙여 끝내십시오.'],
  [/^class member cannot be redeclared/, '클래스 안에 같은 멤버가 이미 있으므로, 하나를 지우거나 이름을 바꾸십시오.'],
  [/^private field .* is not used/, '선언만 하고 쓰지 않은 private 멤버이므로, 필요 없다면 지우십시오.'],
  [/^calling a (private|protected) constructor/, '생성자가 private이라 밖에서 객체를 만들 수 없으므로, 생성자를 public: 아래에 두십시오.'],
  [/within const member function/, 'const 멤버 함수 안에서는 멤버를 바꿀 수 없으므로, 바꿔야 하는 함수라면 매개변수 목록 뒤의 const를 떼십시오.'],
  [/^out-of-line definition of '.*' does not match/, '클래스 안의 선언과 다르므로, 이름과 매개변수, 뒤에 붙는 const까지 똑같이 맞추십시오.'],
  [/^call to non-static member function without an object/, '멤버 함수는 객체가 있어야 부를 수 있으므로, 클래스 이름 대신 객체에 점(.)을 붙여 부르십시오.'],
  [/^constructor cannot have a return type/, '생성자에는 반환형을 적지 않으므로, 앞에 적은 형을 지우십시오.'],
  [
    /^missing return type for function/,
    '반환형이 빠졌으므로 앞에 적고, 생성자를 쓰려던 것이라면 이름을 클래스와 대소문자까지 똑같이 맞추십시오.',
  ],
  [
    /^empty parentheses interpreted as a function declaration/,
    '이름 뒤에 빈 괄호를 붙이면 함수의 선언이 되므로, 인자 없이 객체를 만들 때는 괄호를 빼십시오.',
  ],
  [/did you mean to assign to member/, '매개변수와 멤버의 이름이 같아 제 값을 다시 넣었으므로, 멤버 앞에 this->를 붙이거나 이름을 다르게 하십시오.'],
  [/is a (private|protected) member of/, 'private 멤버는 그 클래스 안에서만 쓸 수 있으므로, public 멤버 함수를 거치십시오.'],
  [/^no matching constructor for initialization of/, '넘긴 인자에 맞는 생성자가 없으므로, 인자의 개수와 형을 맞추거나 그런 생성자를 정의하십시오.'],
  [/but function is not marked const/, 'const 객체에서는 const 멤버 함수만 부를 수 있으므로, 값을 바꾸지 않는 함수라면 매개변수 목록 뒤에 const를 붙이십시오.'],
  [
    /^call to (implicitly-)?deleted|^attempt to use a deleted function|selected deleted/,
    '복사할 수 없게 한 형이므로, 참조로 받거나 std::move로 옮기십시오.',
  ],
  [/^field .* will be initialized after/, '멤버는 클래스에 선언한 순서대로 만들어지므로, 초기화 목록도 그 순서로 적으십시오.'],
  [
    /^constructor for .* must explicitly initialize/,
    '참조나 const 멤버, 기본 생성자가 없는 멤버는 생성자의 초기화 목록에서 값을 넣어야 합니다.',
  ],

  // Inheritance
  [
    /is an abstract class|of abstract class type/,
    '순수 가상 함수(= 0)가 남은 클래스로는 객체를 만들 수 없으므로, 그 함수를 모두 정의한 파생 클래스로 만드십시오.',
  ],
  [/marked 'override'/, '기본 클래스에 똑같은 가상 함수가 없으므로, 이름과 매개변수, 뒤에 붙는 const까지 같은지 확인하십시오.'],
  [
    /has virtual functions but non-virtual destructor/,
    '기본 클래스의 포인터로 지우면 파생 클래스의 소멸자가 불리지 않으므로, 기본 클래스의 소멸자에 virtual을 붙이십시오.',
  ],
  [/^'delete(\[\])?' applied to a pointer/, 'new[]로 받은 것은 delete[]로, new로 받은 것은 delete로 돌려주십시오.'],
  [/^undefined symbol: (vtable|typeinfo) for/, '선언만 하고 정의하지 않은 가상 함수가 있으므로, 정의를 쓰거나 순수 가상 함수라면 = 0을 붙이십시오.'],

  // Lambdas and templates
  [/cannot be implicitly captured in a lambda/, '람다 안에서 바깥의 지역 변수를 쓰려면 [n]이나 [&n]처럼 대괄호 안에 적으십시오.'],
  [/^in instantiation of/, '템플릿에 이 형을 넣으면서 생긴 오류입니다.'],
];
