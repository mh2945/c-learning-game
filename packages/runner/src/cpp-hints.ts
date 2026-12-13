const GROUP = '<<가 먼저 묶이므로, std::cout에 찍을 비교나 계산은 (a > b)처럼 괄호로 묶으십시오.';
const READ_FIRST = '>>가 먼저 묶여 변수가 아니라 std::cin이 비교되므로, 먼저 읽은 다음 그 변수를 따로 비교하십시오.';
const PRINT = 'std::cout에 찍을 때는 <<를 쓰십시오.';
const NO_COUT = '<<로 찍으려면 맨 앞에 std::cout이 있어야 하므로, 빠뜨리지 않았는지 확인하십시오.';

const TWICE = '이미 정의한 이름이므로, 하나를 지우거나 둘 다 필요하면 저마다 다른 이름 공간에 두십시오.';

const OUT = /^invalid operands to binary expression \('(std::)?(basic_)?ostream\b/;
const IN = /^invalid operands to binary expression \('(std::)?(basic_)?istream\b/;

/**
 * Hints that need the source as well, asked before the others: what clang says, then the statement it says it of, broken
 * in two at the place. `std::cout << a > b` and `std::cout << hero` get the same words; only the operator there differs.
 * Here are also those for words that C shares but means otherwise.
 */
export const CPP_HINTS_AT: readonly (readonly [RegExp, RegExp, string])[] = [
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
    /\n/,
    '이름의 철자, 필요한 헤더, 쓰기 전에 선언했는지를 확인하고, 이름 공간 안에 정의한 이름이라면 a::strike처럼 적으십시오.',
  ],
  [
    /^adding '.*' to a string does not append/,
    /\n/,
    '따옴표로 묶은 글에 정수를 더해도 이어 붙지 않으므로, 찍을 때는 <<로 잇고 문자열을 만들 때는 std::to_string으로 바꿔 더하십시오.',
  ],
];

// Hints for what clang says of C++ (see hints.ts, which asks these first). One sentence each.
export const CPP_HINTS: readonly (readonly [RegExp, string])[] = [
  // Names and headers
  [/; did you mean 'std::/, '표준 라이브러리의 이름은 std 이름 공간에 있으므로, 앞에 std::를 붙이십시오.'],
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
  [/^reference to stack memory associated with/, '함수가 끝나면 사라지는 지역 변수의 참조를 돌려주고 있으므로, 값으로 돌려주십시오.'],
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
