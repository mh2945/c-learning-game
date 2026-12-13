const HINTS: readonly (readonly [RegExp, string])[] = [
  [/^expected ';'/, '문장 끝에 세미콜론(;)이 빠졌습니다. 해당 줄 끝을 확인하십시오.'],
  [/^use of undeclared identifier/, '이름의 철자가 맞는지, 쓰기 전에 선언했는지, 필요한 헤더를 포함했는지 확인하십시오.'],
  [/^call to undeclared function/, '함수 이름의 철자(예: printf를 prinft로 쓰지 않았는지)와 필요한 헤더를 포함했는지, 직접 만든 함수라면 부르는 곳보다 위에 원형이나 정의가 있는지 확인하십시오.'],
  [/^call to undeclared library function/, '표준 라이브러리 함수를 쓰려면 그 함수를 선언한 헤더(예: strlen은 <string.h>, malloc은 <stdlib.h>)를 포함해야 합니다.'],
  [/^'main' must return 'int'/, 'main 함수는 int를 반환해야 하므로 int main(void)로 쓰고 마지막에 return 0;을 두십시오.'],
  [/^expected '\)'/, '여는 괄호에 대응하는 닫는 괄호 )가 빠졌습니다.'],
  [/^expected '\}'|^extraneous closing brace/, '중괄호 { }의 짝이 맞지 않으므로, 여는 괄호와 닫는 괄호의 개수를 확인하십시오.'],
  [/^expected expression/, '식이 와야 할 자리에 올바른 식이 없습니다. 연산자나 값이 빠지지 않았는지 확인하십시오.'],
  [/^unknown type name/, '알 수 없는 자료형 이름입니다. 철자와 필요한 헤더 포함 여부를 확인하십시오.'],
  [/file not found$/, '포함하려는 헤더 파일을 찾을 수 없습니다. 헤더 이름을 확인하십시오.'],
  [/^redefinition of/, '같은 이름을 두 번 정의했습니다. 중복된 선언이나 정의를 하나로 줄이십시오.'],
  // A pointer (other than char * or void *, which printf's %s and %p also expect) given a plain value:
  // almost always a scanf argument without &.
  [
    /^format specifies type '(?!char \*|void \*)[^']*\*' but the argument has type '[^'*]*'/,
    'scanf에는 변수의 주소를 넘겨야 하므로 scanf("%d", &n)처럼 변수 이름 앞에 &를 붙이십시오.',
  ],
  [/^format specifies type/, 'printf나 scanf의 서식 지정자와 인자의 자료형이 맞지 않습니다.'],
  [/^more '%' conversions than data arguments/, '서식 지정자 개수보다 넘겨 준 인자가 적습니다.'],
  [/^data argument not used by format string/, '서식 문자열에서 사용하지 않는 인자가 있습니다. 서식 지정자를 확인하십시오.'],
  [/^unused variable/, '선언만 하고 사용하지 않은 변수입니다. 필요 없다면 지우십시오.'],
  [/is uninitialized when used here/, '값을 넣기 전에 변수를 사용했습니다. 먼저 초기화하십시오.'],
  [/^non-void function does not return a value/, '반환형이 void가 아닌 함수에서 값을 반환하지 않았습니다. return 문을 추가하십시오.'],
  [/^too few arguments to function call/, '함수에 넘긴 인자의 개수가 모자랍니다.'],
  [/^too many arguments to function call/, '함수에 넘긴 인자의 개수가 너무 많습니다.'],
  [/^incompatible (integer|pointer) to (integer|pointer) conversion/, '정수와 포인터 사이의 변환이 맞지 않습니다. 자료형을 확인하십시오.'],
  [/^using the result of an assignment as a condition/, '조건식에서 대입(=)을 사용했습니다. 비교하려면 ==를 쓰십시오.'],
  [/^missing terminating/, '문자열이나 문자 상수를 닫는 따옴표가 빠졌습니다.'],
  [/^undefined symbol: main$/, 'main 함수가 없습니다. int main(void) 함수를 작성하십시오.'],
  [
    /^undefined symbol:/,
    '선언만 하고 정의하지 않은 함수(또는 변수)이거나, 이 실행 환경에서 제공하지 않는 함수(system 등)입니다.',
  ],

  // Names and types
  [/^expected identifier/, '이름이 와야 할 자리이므로, 이름이 숫자로 시작하지 않는지, 바로 앞의 세미콜론이나 중괄호가 잘못 들어가지 않았는지 확인하십시오.'],
  [/^invalid (digit|suffix)/, '숫자 뒤에 쓸 수 없는 글자가 붙어 있으므로, 이름은 글자로 시작하고 수는 숫자로만 쓰십시오.'],
  [/^(type specifier missing|parameter .* was not declared)/, '자료형이 빠졌으므로, 이름 앞에 int 같은 자료형을 적으십시오.'],
  [/^a function definition without a prototype/, '매개변수마다 자료형을 적어 int f(int a)처럼 정의하십시오.'],
  [/^must use '(struct|union|enum)' tag/, '형의 이름 앞에 struct나 union, enum을 함께 적거나 typedef로 이름을 붙이십시오.'],
  [/^typedef redefinition/, '같은 이름으로 다른 형을 typedef했으므로, 한쪽의 이름을 바꾸십시오.'],
  [/ macro redefined/, '같은 이름의 매크로를 다른 내용으로 두 번 정의했으므로 하나로 줄이십시오.'],
  [/^invalid preprocessing directive/, '#으로 시작하는 지시문의 철자가 틀렸으므로, #include나 #define인지 확인하십시오.'],
  [/^unterminated \/\* comment/, '주석을 닫는 */가 빠졌습니다.'],

  // Values and statements
  [/changes value from|^overflow in expression/, '자료형이 담을 수 있는 범위를 넘어 값이 바뀌므로, 값을 줄이거나 더 큰 자료형을 쓰십시오.'],
  [/^multi-character character constant/, '작은따옴표 안에는 글자 하나만 적으므로, 문자열이라면 큰따옴표를 쓰십시오.'],
  [/^(division|remainder) by zero/, '0으로 나눌 수 없으므로 나누는 값을 확인하십시오.'],
  [/^shift count/, '옮기는 비트 수는 0 이상이고 그 자료형의 비트 수보다 작아야 합니다.'],
  [/^expression result unused/, '계산한 값을 어디에도 쓰지 않았으므로, 대입(=)을 빠뜨리지 않았는지 확인하십시오.'],
  [/set but not used/, '값을 넣기만 하고 쓰지 않은 변수이므로, 빠뜨린 계산이 없는지 확인하십시오.'],
  [/unsequenced modification/, '한 문장에서 같은 변수를 두 번 바꾸면 차례가 정해져 있지 않으므로, 문장을 나누십시오.'],
  [/has empty body/, '괄호 바로 뒤의 세미콜론 때문에 실행할 문장이 비어 있으므로, 그 세미콜론을 지우십시오.'],
  [/^expected '\(' after/, 'if, while, for, switch 뒤의 조건은 괄호 ( )로 감싸야 합니다.'],
  [/dangling else/, 'else는 가장 가까운 if에 붙으므로, 중괄호로 어느 if의 것인지 밝히십시오.'],
  [/^'&&' within '\|\|'|lower precedence|^logical not is only applied/, '연산자마다 먼저 묶이는 차례가 다르므로, 뜻한 대로 묶이도록 괄호를 넣으십시오.'],
  [/^self-comparison/, '같은 것끼리 비교하고 있으므로, 한쪽 이름을 잘못 적지 않았는지 확인하십시오.'],
  [/used uninitialized whenever/, '값을 넣지 않고 쓰게 되는 경우가 있으므로, 선언할 때 초기화하십시오.'],
  [/^'(break|continue)' statement not in/, 'break와 continue는 반복문 안에서(break는 switch 안에서도) 쓸 수 있습니다.'],
  [/^'(case|default)' statement not in/, 'case와 default는 switch의 중괄호 안에만 쓸 수 있습니다.'],
  [/^duplicate case value/, '같은 값의 case가 두 번 있으므로 하나로 합치십시오.'],
  [/^use of undeclared label/, 'goto가 가리키는 이름표가 이 함수 안에 없습니다.'],
  [/^unknown escape sequence/, '그런 이스케이프 문자는 없으므로, 역슬래시를 찍으려면 두 번 쓰십시오.'],
  [/^incomplete format specifier/, '서식 지정자가 덜 적혔으므로, % 글자를 그대로 찍으려면 %%로 쓰십시오.'],

  // Functions
  [/^function definition is not allowed here/, '함수 안에는 함수를 정의할 수 없으므로 밖으로 옮기고, 위 함수의 닫는 중괄호가 빠지지 않았는지 확인하십시오.'],
  [/^conflicting types for/, '같은 이름의 함수가 이미 다른 모양으로 선언되어 있으므로, 원형과 정의를 똑같이 맞추고 라이브러리 함수와 겹치는 이름이면 바꾸십시오.'],
  [/^incompatible redeclaration of library function/, '표준 라이브러리에 같은 이름의 함수가 있으므로 다른 이름을 쓰십시오.'],
  [/^unused parameter/, '받기만 하고 쓰지 않은 매개변수이므로, 빠뜨린 계산이 없는지 확인하고 필요 없다면 지우십시오.'],
  [/^unused function/, '정의만 하고 부르지 않은 함수입니다.'],
  [/^non-void function .* should return a value/, '반환형이 void가 아니므로 return 뒤에 돌려줄 값을 적으십시오.'],
  [/^void function .* should not return a value/, '반환형이 void인 함수는 값을 돌려줄 수 없으므로, 반환형을 바꾸거나 return 뒤의 값을 지우십시오.'],
  [/^passing 'void' to parameter/, '값이 없는 void를 넘겼으므로, 값을 돌려주는 함수를 부르거나 가리키는 값의 형을 아는 포인터로 따라가십시오.'],
  [/incompatible type 'void'/, '반환형이 void인 함수는 값을 돌려주지 않으므로 그 결과를 쓸 수 없습니다.'],
  [/^address of stack memory/, '함수가 끝나면 사라지는 지역 변수의 주소를 돌려주고 있으므로, 값을 돌려주거나 부른 쪽의 변수를 채우십시오.'],
  [/^all paths through this function will call itself/, '끝나는 조건이 없어 자기를 끝없이 부르므로, 더 부르지 않고 돌아오는 경우를 먼저 두십시오.'],
  [/^called object type/, '함수가 아닌 것을 괄호로 불렀으므로, 같은 이름의 변수가 있거나 곱셈 기호(*)가 빠지지 않았는지 확인하십시오.'],
  [/incompatible function (pointer )?type/, '함수 포인터의 형이 가리킬 함수와 다르므로, 반환형과 매개변수를 똑같이 맞추십시오.'],

  // Arrays and text
  [/^array index .* (past the end|before the beginning)/, '배열의 인덱스는 0부터 칸 수보다 1 작은 수까지만 쓸 수 있습니다.'],
  [/^excess elements/, '초기값이 배열의 칸이나 구조체의 멤버보다 많습니다.'],
  [/^initializer-string .* too long/, '문자열이 배열보다 길므로, 널 문자가 들어갈 칸까지 더해 칸 수를 늘리십시오.'],
  [/^array type .* is not assignable/, '배열에는 통째로 대입할 수 없으므로, 문자열은 strcpy나 snprintf로 옮기고 다른 배열은 한 칸씩 옮기십시오.'],
  [/^subscripted value is not/, '대괄호 [ ]는 배열이나 포인터에만 쓸 수 있습니다.'],
  [/^array subscript is not an integer/, '인덱스는 정수여야 합니다.'],
  [/^variable-sized object may not be initialized/, '칸 수가 변수인 배열은 선언하면서 초기화할 수 없으므로, 반복문으로 채우십시오.'],
  [/^result of comparison against a string literal/, '==는 문자열의 내용이 아니라 주소를 비교하므로, 내용은 strcmp로 비교하십시오.'],
  [/does not append to the string/, '문자열과 정수를 더해도 글자가 이어 붙지 않으므로, snprintf로 만드십시오.'],
  [/^comparison of integers of different signs/, '부호 있는 정수와 부호 없는 정수(strlen이나 sizeof의 값 등)를 비교했으므로, 한쪽을 (int)로 바꿔 같은 형으로 맞추십시오.'],
  [/^sizeof on array function parameter/, '함수가 받은 배열은 첫 칸의 주소이므로, sizeof로 전체 크기를 알 수 없어 칸 수를 따로 받아야 합니다.'],
  [/^'size' argument to memset is/, 'memset에는 채울 곳, 채울 값, 바이트 수의 차례로 넘기십시오.'],

  // Pointers
  [/^indirection requires pointer operand/, '별표(*)로 따라갈 수 있는 것은 포인터뿐이므로, 그 이름이 포인터인지 확인하십시오.'],
  [/^cannot take the address of/, '&는 이름이 있는 변수나 배열의 칸 앞에만 쓸 수 있습니다.'],
  [/discards qualifiers/, '바꾸지 않기로 한(const) 값의 주소를 바꿀 수 있는 포인터에 넣었으므로, 받는 쪽 포인터에도 const를 붙이십시오.'],
  [/^incompatible pointer types|^comparison of distinct pointer types/, '서로 다른 자료형의 포인터이므로, 가리키는 것과 같은 형의 포인터를 쓰십시오.'],
  [/^comparison between pointer and integer/, '포인터와 정수를 비교했으므로, 글자 하나라면 작은따옴표를 쓰고 가리키는 값이라면 별표(*)를 붙이십시오.'],
  [/with const-qualified type|^read-only variable/, 'const를 붙인 값은 바꿀 수 없으므로, 바꿔야 하는 값이라면 const를 떼십시오.'],
  [/indirection on operand of type 'void \*'|^argument type 'void' is incomplete/, 'void 포인터는 가리키는 값의 형을 모르므로, int * 같은 포인터에 옮겨 담은 뒤 따라가십시오.'],
  [/^attempt to call free on non-heap object/, 'malloc으로 할당받은 메모리가 아니므로 free로 돌려주면 안 됩니다.'],
  [/^initializer element is not a compile-time constant/, 'static 변수와 전역 변수의 초기값은 컴파일할 때 정해지는 값이어야 합니다.'],

  // Structures, enumerations and unions
  [/^no member named|^field designator .* does not refer/, '그런 이름의 멤버가 없으므로, 철자와 구조체의 정의를 확인하십시오.'],
  [/^member reference type .* is not a pointer/, '구조체 변수에는 화살표(->)가 아니라 점(.)을 써서 멤버를 고르십시오.'],
  [/^member reference type .* is a pointer/, '구조체의 주소에는 점(.)이 아니라 화살표(->)를 써서 멤버를 고르십시오.'],
  [/^member reference base type/, '점(.)이나 화살표(->)의 왼쪽에는 구조체나 공용체가 와야 합니다.'],
  [/^missing field .* initializer/, '초기값이 멤버보다 적으므로, 빠뜨린 값을 적거나 모두 0이면 {0}으로 쓰십시오.'],
  [/^field has incomplete type/, '아직 정의가 끝나지 않은 형은 멤버로 둘 수 없으므로, 자기와 같은 구조체를 가리키려면 포인터로 선언하십시오.'],
  [/incomplete (element |definition of )?type '(struct|union|enum)/, '정의를 찾을 수 없는 구조체이므로, 이름의 철자가 맞는지와 정의가 이 줄보다 위에 있는지 확인하십시오.'],
  [/^invalid operands to binary expression|requires expression of scalar type|incompatible (result )?type '/, '이 자료형으로는 할 수 없는 일이므로, 구조체라면 멤버를 골라 쓰고 아니라면 자료형을 맞추십시오.'],
  [/enumeration values? .*not handled in switch/, '열거형의 이름 가운데 case가 없는 것이 있으므로, 빠뜨린 것이라면 case를 더하십시오.'],
  [/^address of bit-field requested/, '비트 필드의 주소는 구할 수 없으므로, 보통 변수에 읽은 뒤 대입하십시오.'],
  [/^expression is not assignable/, '등호(=)의 왼쪽에는 값을 담을 수 있는 변수나 칸이 와야 합니다.'],
];

export function hintFor(message: string): string | undefined {
  for (const [re, hint] of HINTS) {
    if (re.test(message)) return hint;
  }
  return undefined;
}
