const HINTS: readonly (readonly [RegExp, string])[] = [
  [/^expected ';'/, '문장 끝에 세미콜론(;)이 빠졌습니다. 해당 줄 끝을 확인하십시오.'],
  [/^use of undeclared identifier/, '선언하지 않은 이름을 사용했습니다. 철자와 변수 선언 위치를 확인하십시오.'],
  [/^call to undeclared function/, '선언되지 않은 함수를 호출했습니다. 필요한 헤더를 포함했는지 확인하십시오.'],
  [/^expected '\)'/, '여는 괄호에 대응하는 닫는 괄호 )가 빠졌습니다.'],
  [/^expected '\}'|^extraneous closing brace/, '중괄호 { }의 짝이 맞지 않습니다. 여는 괄호와 닫는 괄호의 개수를 확인하십시오.'],
  [/^expected expression/, '식이 와야 할 자리에 올바른 식이 없습니다. 연산자나 값이 빠지지 않았는지 확인하십시오.'],
  [/^unknown type name/, '알 수 없는 자료형 이름입니다. 철자와 필요한 헤더 포함 여부를 확인하십시오.'],
  [/file not found$/, '포함하려는 헤더 파일을 찾을 수 없습니다. 헤더 이름을 확인하십시오.'],
  [/^redefinition of/, '같은 이름을 두 번 정의했습니다. 중복된 선언이나 정의를 하나로 줄이십시오.'],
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
  [/^undefined symbol:/, '이 실행 환경에서 쓸 수 없는 함수입니다. 파일이나 프로세스 관련 함수(system 등)는 지원하지 않습니다.'],
];

export function hintFor(message: string): string | undefined {
  for (const [re, hint] of HINTS) {
    if (re.test(message)) return hint;
  }
  return undefined;
}
