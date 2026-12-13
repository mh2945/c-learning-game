# 커리큘럼

C 1~22장의 주제 순서와 장별 콘텐츠 구성을 적는다. 기준은 [설계 문서](superpowers/specs/2026-12-06-c-learning-game-design.md) §8.2이고, 콘텐츠 원본은 `books/c/chapters/<NN-slug>/`에 있다. 여기에 나오는 ID(챕터, 개념, 노드, 템플릿, 미션, 보스)는 세이브가 참조하므로 영구 고정이다. 이미 낸 ID를 바꾸거나 지우면 `packages/content/src/verify/published-ids.test.ts`가 실패한다.

책 한 권이 `books/<ID>/` 폴더 하나다. ID는 그 권의 모든 ID가 시작하는 글자이고(C는 `c`, C++은 `cpp`), `book.yaml`에 제목, 차례(`order`), 표지 글자(`mark`), 소성과 대성이 되는 장(`small`, `great`. 아직 쓰지 않았으면 `null`), 먼저 배우면 좋은 권(`assumes`), 아직 쓰고 있는지(`draft`)를 적는다. 장의 번호, 앞 장의 보스, 가르친 문법, 보스의 세기는 권마다 따로 센다. 문법만은 `assumes`에 적은 권의 것도 쓸 수 있고, 만권루의 이름표가 그 권을 먼저 배우면 좋다고 알린다. `draft: true`인 권은 똑같이 검사받지만 게임에는 나오지 않는다. 쓰면서 해 보려면 `npm run build:content -- --drafts`로 묶는다.

주제 순서만 「씹어먹는 C 언어」를 참고했고 본문은 새로 썼다. 레슨, 문항, 미션, 보스의 문장과 예제 코드는 모두 새로 쓴 것이다. 코드형 문항의 정답은 빌드할 때 실제로 컴파일·실행해 계산하고, 개념 문항(객관식)은 cppreference나 C11 초안(N1570)을 근거로 단다. 책 텍스트와 겹치는 부분이 없는지는 `npm run verify:originality`로 검사한다.

## 주제 순서

| 장 | 제목 | 개념 | 상태 |
|---|---|---|---|
| 1 | C의 세계로 | 프로그램 구조, `printf`, 주석, 2진수·16진수, 비트·바이트 | M3 완성 |
| 2 | 변수 | 선언·초기화, `int/char/float/double`, 서식 지정자 | M5 완성 |
| 3 | 계산하기 | 산술·대입·증감 연산자, 우선순위, 비트 연산, 2의 보수 | M5 완성 |
| 4 | 입력 받기 | `scanf`, 서식, `&`, 입력 버퍼 | M5 완성 |
| 5 | 조건문 | `if/else`, 비교·논리 연산자 | M5 완성 |
| 6 | 반복문 | `for/while/do-while`, `break/continue`, 중첩 반복 | M5 완성 |
| 7 | 갈래와 형 변환 | `switch`, 이어 실행, 암시적 변환, 캐스트, 부호 섞어 쓰기 | M12 완성 |
| 8 | 배열 | 선언·초기화, 인덱스, 배열의 끝, `sizeof`, 2차원 배열 | M12 완성 |
| 9 | 함수 | 정의·호출, 값 복사, 반환값, 원형, 유효 범위 | M12 완성 |
| 10 | 포인터 | 주소와 역참조, 함수로 값 바꾸기, `NULL`, 포인터의 자료형과 크기 | M13 완성 |
| 11 | 포인터와 배열 | 배열 이름의 변환, 포인터 산술, 배열 넘기기, `const` | M13 완성 |
| 12 | 문자열 | 문자 배열과 널 문자, 리터럴, 읽기, 훑기, `<ctype.h>` | M13 완성 |
| 13 | 문자열 함수 | 길이, 비교, 복사와 버퍼 크기, 이어 붙이기, 수로 바꾸기 | M13 완성 |
| 14 | 변수의 수명과 재귀 | 저장 기간, `static` 변수, 전역 변수, 재귀, 호출 스택 | M14 완성 |
| 15 | 구조체 | 정의와 멤버, `->`, 대입과 넘기기, 구조체 배열, `typedef` | M14 완성 |
| 16 | 열거형과 공용체 | `enum`, `union`, 정렬과 빈칸, 비트 필드 | M14 완성 |
| 17 | 동적 메모리 | `malloc`과 할당 실패, `free`와 누수, `realloc`, 해제한 뒤의 포인터 | M15 완성 |
| 18 | 함수 포인터 | 함수 포인터, 콜백과 함수표, `void *`, `qsort`와 비교 함수 | M15 완성 |
| 19 | 연결 리스트 | 노드와 머리, 따라가기, 넣기와 빼기, 스택과 큐 | M15 완성 |
| 20 | 전처리기 | 매크로 상수와 매크로 함수, `?:`, 조건부 컴파일, 인클루드 가드, `assert` | M16 완성 |
| 21 | 여러 파일로 나누기 | 헤더, 선언과 정의, `extern`, 파일 안의 `static`, 링크 오류 | M16 완성 |
| 22 | 파일 입출력 | 열기와 닫기, 글로 읽고 쓰기, 파일의 끝, 이진 읽기·쓰기, 명령줄 인자 | M16 완성 |

장마다 §8.2 최소 구성(레슨 2~3개, 퀴즈 노드 2개 이상과 노드마다 템플릿 8개 이상·4종, 미션 2개 이상, 보스 1개, 개념마다 템플릿 3개 이상)을 따른다. `npm run verify:content`가 이 구성을 검사한다. 장을 쓰는 중에는 `chapter.yaml`에 `draft: true`를 두어 장 단위 최소 구성 검사(레슨·퀴즈 노드·미션·보스 개수, 노드별 템플릿 수와 4종, 레슨 분량)를 건너뛸 수 있다. 개념마다 템플릿 3개 이상인지는 draft여도 검사한다. 장을 완성하면 그 줄을 지운다. 글에는 HTML과 마크다운 표를 쓸 수 없고(게임이 그리지 않는다), 굵은 글씨가 되지 못해 화면에 남는 `**`도 검사가 막으며, 미션 문제의 예시는 한 줄에 32칸까지다. 7장 이후를 쓰면 아래 장들과 같은 모양의 절을 이 문서에 더한다. 7~22장에서 무엇을 다룰지는 [주제 목록](curriculum-7-22.md)에 있다. 제2권 C++의 주제 목록과 완성한 장은 [C++ 주제 목록](curriculum-cpp.md)에 있다.

`chapter.yaml`의 `syntax`에는 그 장에서 **처음 가르치는** 키워드, 표준 라이브러리 이름, 헤더, 연산자, 서식 지정자를 적는다. 레슨, 문항(정답 코드), 미션의 코드가 그 장과 앞 장의 `syntax`에 없는 것을 쓰면 `verify:content`가 오류를 낸다. 적은 이름은 그 장의 레슨에 실제로 나와야 한다. 주소와 곱셈에 함께 쓰는 `*`, `&`와 캐스트처럼 글자만 보고 가릴 수 없는 문법은 이 검사가 알 수 없으므로 사람이 살핀다(`packages/content/src/verify/syntax.ts`)

보스의 `hp`와 `attack`은 앞 장보다 무조건 올리지 않는다. 주인공의 레벨은 뒤로 갈수록 천천히 올라 22장에서도 9쯤이다. 보통 학습자가 이길 확률이 70%보다 낮으면 `npm run verify:content`가 경고한다(설계 문서 §6.3).

장마다 서막(`prologue.yaml`)도 있어야 한다. 없으면 `verify:content`가 "서막(prologue.yaml)이 없습니다"라고 알린다(draft 장은 건너뛴다). 한도는 `packages/content/src/verify/structure.ts`의 `PROLOGUE_LIMITS`가 정한다. 장면 글은 한 장면에 160자 이하이고, 공통 장면은 3~4개, 문파마다 도입 장면은 1~2개와 마무리 장면은 1개이며, 실제 역사 항목은 2~5개이다. 장면은 문파별 도입, 공통 장면, 문파별 마무리 순서로 놓고 공통 장면 사이에는 공통 장면만 둔다. 보스를 이긴 뒤에 읽는 맺음말(`epilogue.yaml`)은 있어도 되고 없어도 된다. 지금은 22장에만 있다([컨셉 설계](superpowers/specs/2026-12-11-bigeupseo-concept-design.md) §16).

미션에는 코드가 지킬 조건(`rules`)을 적을 수 있고, 입력이 없는 미션은 꼭 적어야 한다. 문제에 적은 요구만 조건으로 삼고, 문제대로 쓴 다른 답이 떨어지지 않는지 `packages/content/src/verify/mission-rules.test.ts`에 예를 더한다. 형식은 [미션 조건 검사 설계](superpowers/specs/2026-12-12-mission-rules-design.md)에 있다.

## 1장 C의 세계로 (`c01`)

### 개념

| ID | 이름 |
|---|---|
| `c01.structure` | 프로그램 구조 |
| `c01.printf` | printf 출력 |
| `c01.comment` | 주석 |
| `c01.radix` | 2진수와 16진수 |
| `c01.bits` | 비트와 바이트 |

### 노드 그래프

```mermaid
flowchart TD
  L1["c01-lesson-first-program<br/>레슨: 첫 프로그램"] --> Q1["c01-quiz-print<br/>퀴즈: 출력 연습"]
  Q1 --> M1["c01-mission-intro<br/>미션: 자기소개 출력"]
  Q1 --> L2["c01-lesson-numbers<br/>레슨: 수와 비트"]
  L2 --> Q2["c01-quiz-numbers<br/>퀴즈: 진법과 비트 연습"]
  Q2 --> M2["c01-mission-radix<br/>미션: 진법 출력"]
  M1 --> B["c01-boss-node<br/>보스: 무성객"]
  M2 --> B
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c01-lesson-first-program` | 레슨 | 없음 | `lessons/01-first-program.md`: 프로그램 뼈대, `printf`와 이스케이프 시퀀스, 주석 |
| `c01-quiz-print` | 퀴즈 (5문항 세트) | `c01-lesson-first-program` | 템플릿 8개: `c01-q-main-role`, `c01-q-include-stdio`, `c01-q-escape-output`, `c01-q-printf-order`, `c01-q-comment-skip`, `c01-q-comment-token`, `c01-q-missing-semicolon`, `c01-q-comment-hides-code` |
| `c01-mission-intro` | 미션 | `c01-quiz-print` | `c01-m-intro`: 탭과 큰따옴표가 든 자기소개 세 줄 |
| `c01-lesson-numbers` | 레슨 | `c01-quiz-print` | `lessons/02-numbers.md`: 진법, 비트와 바이트, `%d`·`%x`·`%o` |
| `c01-quiz-numbers` | 퀴즈 (5문항 세트) | `c01-lesson-numbers` | 템플릿 8개: `c01-q-bit-byte`, `c01-q-binary-value`, `c01-q-hex-to-dec`, `c01-q-dec-to-hex`, `c01-q-byte-range`, `c01-q-radix-specifier`, `c01-q-octal-literal`, `c01-q-byte-bits` |
| `c01-mission-radix` | 미션 | `c01-quiz-numbers` | `c01-m-radix`: 500을 10진·16진·8진 상수 표기로 출력 |
| `c01-boss-node` | 보스 | `c01-mission-intro`, `c01-mission-radix` | `c01-boss`: 아래 "보스" 참고 |

두 퀴즈 노드 모두 객관식 2개, 출력 예측 3개, 빈칸 채우기 1개, 버그 찾기 2개로 4종을 섞는다.

### 개념 → 문항 템플릿 매핑

템플릿 하나가 개념 여러 개를 가질 수 있으므로 같은 템플릿이 여러 줄에 나온다.

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c01.structure` | `c01-q-main-role` (객관식), `c01-q-include-stdio` (객관식), `c01-q-printf-order` (출력 예측), `c01-q-missing-semicolon` (버그 찾기) | 4 | `c01-m-intro`, `c01-m-boss-banner` |
| `c01.printf` | `c01-q-include-stdio` (객관식), `c01-q-escape-output` (출력 예측), `c01-q-printf-order` (출력 예측), `c01-q-dec-to-hex` (출력 예측), `c01-q-radix-specifier` (빈칸 채우기), `c01-q-comment-hides-code` (버그 찾기) | 6 | `c01-m-intro`, `c01-m-radix`, `c01-m-boss-banner` |
| `c01.comment` | `c01-q-comment-skip` (출력 예측), `c01-q-comment-token` (빈칸 채우기), `c01-q-comment-hides-code` (버그 찾기) | 3 | `c01-m-boss-banner` |
| `c01.radix` | `c01-q-binary-value` (객관식), `c01-q-hex-to-dec` (출력 예측), `c01-q-dec-to-hex` (출력 예측), `c01-q-radix-specifier` (빈칸 채우기), `c01-q-octal-literal` (버그 찾기) | 5 | `c01-m-radix` |
| `c01.bits` | `c01-q-bit-byte` (객관식), `c01-q-byte-range` (출력 예측), `c01-q-byte-bits` (버그 찾기) | 3 | 없음 |

### 보스

- `c01-boss` 무성객(無聲客): hp 80, attack 20
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 16개 전부
- 필살기 미션 `c01-m-boss-banner`(보스 전용, 어느 미션 노드도 쓰지 않는다): 주석 속에 갇힌 `printf` 한 줄을 꺼내고, `\\`·`\"`·`%%`로 역슬래시·큰따옴표·퍼센트 기호가 든 다섯 줄 현수막을 출력한다
- 보상: 칭호 "첫 초식의 개척자"(옛 이름 "첫 출력의 개척자"는 별칭으로 남겨 옛 세이브를 새 이름으로 옮긴다), 외형 `cape-red`

## 2장 변수 (`c02`)

### 개념

| ID | 이름 |
|---|---|
| `c02.declare` | 변수 선언과 초기화 |
| `c02.int` | 정수형 int |
| `c02.char` | 문자형 char |
| `c02.real` | 실수형 float·double |
| `c02.format` | 서식 지정자 |

### 노드 그래프

```mermaid
flowchart TD
  P["c01-boss-node<br/>1장 보스: 무성객"] --> L1["c02-lesson-variables<br/>레슨: 변수 만들기"]
  L1 --> Q1["c02-quiz-variables<br/>퀴즈: 변수 연습"]
  Q1 --> M1["c02-mission-profile<br/>미션: 제자 명부"]
  Q1 --> L2["c02-lesson-types<br/>레슨: 자료형과 서식 지정자"]
  L2 --> Q2["c02-quiz-types<br/>퀴즈: 자료형 연습"]
  Q2 --> M2["c02-mission-receipt<br/>미션: 약재 주문서"]
  M1 --> B["c02-boss-node<br/>보스: 허상수"]
  M2 --> B
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c02-lesson-variables` | 레슨 | `c01-boss-node` | `lessons/01-variables.md`: 선언과 초기화, 변수 이름 규칙(이 게임은 영문자·숫자·밑줄만 쓰고, C11이 다른 글자도 허용함을 밝힘), 다시 대입하기, `int`와 `%d` |
| `c02-quiz-variables` | 퀴즈 (5문항 세트) | `c02-lesson-variables` | 템플릿 8개: `c02-q-identifier`, `c02-q-init-value`, `c02-q-reassign`, `c02-q-int-args`, `c02-q-copy-value`, `c02-q-arg-order`, `c02-q-wrong-variable`, `c02-q-redeclare` |
| `c02-mission-profile` | 미션 | `c02-quiz-variables` | `c02-m-profile`: `int` 변수 셋으로 제자 명부를 찍고, 한 변수에 새 값을 대입해 다시 찍기 |
| `c02-lesson-types` | 레슨 | `c02-quiz-variables` | `lessons/02-types.md`: `char`와 문자 코드, `float`·`double`, `%c`·`%f`·`%.Nf`·`%e`, 형에 맞는 서식 지정자 |
| `c02-quiz-types` | 퀴즈 (5문항 세트) | `c02-lesson-types` | 템플릿 8개: `c02-q-type-choice`, `c02-q-specifier-match`, `c02-q-char-code`, `c02-q-precision`, `c02-q-float-double`, `c02-q-char-specifier`, `c02-q-precision-bug`, `c02-q-char-quote` |
| `c02-mission-receipt` | 미션 | `c02-quiz-types` | `c02-m-receipt`: `char` 등급, `int` 수량, `double` 단가를 `%c`·`%d`·`%.2f`로 찍는 주문서 |
| `c02-boss-node` | 보스 | `c02-mission-profile`, `c02-mission-receipt` | `c02-boss`: 아래 "보스" 참고 |

두 퀴즈 노드 모두 객관식 2개, 출력 예측 3개, 빈칸 채우기 1개, 버그 찾기 2개로 4종을 섞는다.

### 개념 → 문항 템플릿 매핑

템플릿 하나가 개념 여러 개를 가질 수 있으므로 같은 템플릿이 여러 줄에 나온다.

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c02.declare` | `c02-q-identifier` (객관식), `c02-q-init-value` (객관식), `c02-q-reassign` (출력 예측), `c02-q-copy-value` (출력 예측), `c02-q-wrong-variable` (버그 찾기), `c02-q-redeclare` (버그 찾기) | 6 | `c02-m-profile`, `c02-m-boss-ledger` |
| `c02.int` | `c02-q-reassign` (출력 예측), `c02-q-int-args` (출력 예측), `c02-q-copy-value` (출력 예측), `c02-q-arg-order` (빈칸 채우기), `c02-q-wrong-variable` (버그 찾기) | 5 | `c02-m-profile`, `c02-m-boss-ledger` |
| `c02.char` | `c02-q-type-choice` (객관식), `c02-q-char-code` (출력 예측), `c02-q-char-specifier` (빈칸 채우기), `c02-q-char-quote` (버그 찾기) | 4 | `c02-m-receipt`, `c02-m-boss-ledger` |
| `c02.real` | `c02-q-type-choice` (객관식), `c02-q-precision` (출력 예측), `c02-q-float-double` (출력 예측), `c02-q-precision-bug` (버그 찾기) | 4 | `c02-m-receipt`, `c02-m-boss-ledger` |
| `c02.format` | `c02-q-specifier-match` (객관식), `c02-q-char-code` (출력 예측), `c02-q-precision` (출력 예측), `c02-q-float-double` (출력 예측), `c02-q-char-specifier` (빈칸 채우기), `c02-q-precision-bug` (버그 찾기) | 6 | `c02-m-receipt`, `c02-m-boss-ledger` |

### 보스

- `c02-boss` 허상수(虛像手): hp 90, attack 20
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 16개 전부
- 필살기 미션 `c02-m-boss-ledger`(보스 전용, 어느 미션 노드도 쓰지 않는다): 시작 코드에 남은 `int` 변수 옆에 `char`·`float`·`double` 변수를 다시 만들어 네 자료형을 모두 쓰고, `%d`·`%c`·`%.1f`·`%f`·`%e` 다섯 서식 지정자와 `%%`로 장부 다섯 줄을 출력한다
- 보상: 칭호 "그릇을 다스리는 자"(옛 이름 "변수 상자지기"는 별칭으로 남겨 옛 세이브를 새 이름으로 옮긴다, 외형 없음)

## 3장 계산하기 (`c03`)

### 개념

| ID | 이름 |
|---|---|
| `c03.arith` | 산술 연산자 |
| `c03.int-div` | 정수 나눗셈과 나머지 |
| `c03.precedence` | 우선순위와 결합 방향 |
| `c03.assign` | 대입과 복합 대입 |
| `c03.incdec` | 증감 연산자 |
| `c03.bitwise` | 비트 연산자 |
| `c03.twos-complement` | 2의 보수 |

### 노드 그래프

```mermaid
flowchart TD
  P["c02-boss-node<br/>2장 보스: 허상수"] --> L1["c03-lesson-arith<br/>레슨: 산술 연산"]
  L1 --> Q1["c03-quiz-arith<br/>퀴즈: 산술 연습"]
  Q1 --> M1["c03-mission-time-split<br/>미션: 수련 시간 나누기"]
  Q1 --> L2["c03-lesson-assign<br/>레슨: 대입과 증감"]
  L2 --> Q2["c03-quiz-assign<br/>퀴즈: 대입 연습"]
  Q2 --> M2["c03-mission-stock<br/>미션: 약재 재고"]
  Q2 --> L3["c03-lesson-bits<br/>레슨: 비트와 2의 보수"]
  L3 --> Q3["c03-quiz-bits<br/>퀴즈: 비트 연습"]
  Q3 --> M3["c03-mission-flags<br/>미션: 무관 규칙 비트"]
  M1 --> B["c03-boss-node<br/>보스: 역산마"]
  M2 --> B
  M3 --> B
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c03-lesson-arith` | 레슨 | `c02-boss-node` | `lessons/01-arith.md`: `+ - * / %`, 0 쪽으로 자르는 정수 나눗셈과 나머지의 부호, 정수와 실수 섞기와 `(double)` 캐스트, 우선순위와 결합 방향 |
| `c03-quiz-arith` | 퀴즈 (5문항 세트) | `c03-lesson-arith` | 템플릿 8개: `c03-q-mod-sign`, `c03-q-precedence-rule`, `c03-q-int-division`, `c03-q-mixed-division`, `c03-q-precedence-eval`, `c03-q-paren-fill`, `c03-q-split-bug`, `c03-q-int-avg-bug` |
| `c03-mission-time-split` | 미션 | `c03-quiz-arith` | `c03-m-time-split`: 9875초를 `/`와 `%`로 시·분·초로 나누고, 회당 평균을 `(double)`로 나눠 `%.1f`로 찍기 |
| `c03-lesson-assign` | 레슨 | `c03-quiz-arith` | `lessons/02-assign.md`: 대입식의 값과 오른쪽부터 묶는 대입, 복합 대입(비트 연산자의 복합 대입은 다음 레슨)과 `=+` 함정, 전위·후위 증감, 한 식에서 같은 변수를 두 번 바꾸면 미정의 동작(` ```text `로만) |
| `c03-quiz-assign` | 퀴즈 (5문항 세트) | `c03-lesson-assign` | 템플릿 8개: `c03-q-incdec-meaning`, `c03-q-unsequenced`, `c03-q-compound`, `c03-q-postfix-print`, `c03-q-assign-chain`, `c03-q-compound-fill`, `c03-q-postfix-bug`, `c03-q-plus-assign-bug` |
| `c03-mission-stock` | 미션 | `c03-quiz-assign` | `c03-m-stock`: 재고 변수 하나에 `+=`·`--`·`*=`·`/=`·`++`·`%=`를 차례로 적용하며 단계마다 찍기 |
| `c03-lesson-bits` | 레슨 | `c03-quiz-assign` | `lessons/03-bits.md`: `unsigned int`(이 게임에서 32비트)와 `%u`·`%x`, `& \| ^ ~`, `<< >>`(범위를 넘으면 2³²로 나눈 나머지), 비트 복합 대입 `&= \|= ^= <<= >>=`와 `1u << n`으로 비트 하나를 켜고(`\|=`) 끄고(`&= ~`) 뒤집기(`^=`, ` ```text `), 음수의 비트와 2의 보수(`(unsigned int)x`), `unsigned` 넘침은 모듈로이고 `int` 넘침은 미정의 동작(` ```text `로만), C11은 2의 보수를 강제하지 않음(C23부터 강제) |
| `c03-quiz-bits` | 퀴즈 (5문항 세트) | `c03-lesson-bits` | 템플릿 8개: `c03-q-twos-negate`, `c03-q-shift-meaning`, `c03-q-bit-and-or`, `c03-q-shift-value`, `c03-q-negative-hex`, `c03-q-mask-fill`, `c03-q-byte-wrap-bug`, `c03-q-shift-dir-bug` |
| `c03-mission-flags` | 미션 | `c03-quiz-bits` | `c03-m-flags`: `unsigned` 설정값의 비트를 `\|=`로 켜고 `&= ~`로 끄고 `^=`로 뒤집은 뒤 `1u << n` 마스크로 확인하고, 마지막에 `-1`을 `unsigned int`로 바꿔 `%x`로 찍기 |
| `c03-boss-node` | 보스 | `c03-mission-time-split`, `c03-mission-stock`, `c03-mission-flags` | `c03-boss`: 아래 "보스" 참고 |

세 퀴즈 노드 모두 객관식 2개, 출력 예측 3개, 빈칸 채우기 1개, 버그 찾기 2개로 4종을 섞는다.

### 개념 → 문항 템플릿 매핑

템플릿 하나가 개념 여러 개를 가질 수 있으므로 같은 템플릿이 여러 줄에 나온다.

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c03.arith` | `c03-q-mod-sign` (객관식), `c03-q-int-division` (출력 예측), `c03-q-mixed-division` (출력 예측), `c03-q-precedence-eval` (출력 예측), `c03-q-split-bug` (버그 찾기), `c03-q-shift-value` (출력 예측) | 6 | `c03-m-time-split`, `c03-m-boss-checksum` |
| `c03.int-div` | `c03-q-mod-sign` (객관식), `c03-q-int-division` (출력 예측), `c03-q-mixed-division` (출력 예측), `c03-q-split-bug` (버그 찾기), `c03-q-int-avg-bug` (버그 찾기) | 5 | `c03-m-time-split`, `c03-m-boss-checksum` |
| `c03.precedence` | `c03-q-precedence-rule` (객관식), `c03-q-precedence-eval` (출력 예측), `c03-q-paren-fill` (빈칸 채우기), `c03-q-assign-chain` (출력 예측) | 4 | `c03-m-boss-checksum` |
| `c03.assign` | `c03-q-unsequenced` (객관식), `c03-q-compound` (출력 예측), `c03-q-assign-chain` (출력 예측), `c03-q-compound-fill` (빈칸 채우기), `c03-q-plus-assign-bug` (버그 찾기) | 5 | `c03-m-stock`, `c03-m-boss-checksum` |
| `c03.incdec` | `c03-q-incdec-meaning` (객관식), `c03-q-unsequenced` (객관식), `c03-q-postfix-print` (출력 예측), `c03-q-postfix-bug` (버그 찾기) | 4 | `c03-m-stock` |
| `c03.bitwise` | `c03-q-shift-meaning` (객관식), `c03-q-bit-and-or` (출력 예측), `c03-q-shift-value` (출력 예측), `c03-q-mask-fill` (빈칸 채우기), `c03-q-byte-wrap-bug` (버그 찾기), `c03-q-shift-dir-bug` (버그 찾기) | 6 | `c03-m-flags`, `c03-m-boss-checksum` |
| `c03.twos-complement` | `c03-q-twos-negate` (객관식), `c03-q-negative-hex` (출력 예측), `c03-q-byte-wrap-bug` (버그 찾기) | 3 | `c03-m-flags` |

### 보스

- `c03-boss` 역산마(逆算魔): hp 100, attack 20
- 기본 공격 문항 풀: 세 퀴즈 노드의 템플릿 24개 전부
- 필살기 미션 `c03-m-boss-checksum`(보스 전용, 어느 미션 노드도 쓰지 않는다): `unsigned int` 번호 다섯 개의 합, 5로 나눈 몫과 나머지, `^=`로 겹친 XOR 검사합, 검사합을 8칸 민 값과 합의 아래 8비트를 각각 괄호로 묶어 `|`로 합친 봉인 값을 `%u`와 `0x%x`로 찍는다
- 보상: 칭호 "셈의 달인"(옛 이름 "셈의 장인"은 별칭으로 남겨 옛 세이브를 새 이름으로 옮긴다, 외형 없음)

## 4장 입력 받기 (`c04`)

### 개념

| ID | 이름 |
|---|---|
| `c04.scanf` | scanf로 입력 받기 |
| `c04.format` | 입력 서식 |
| `c04.address` | 주소 연산자 & |
| `c04.buffer` | 입력 버퍼 |

### 노드 그래프

```mermaid
flowchart TD
  P["c03-boss-node<br/>3장 보스: 역산마"] --> L1["c04-lesson-scanf<br/>레슨: scanf로 입력 받기"]
  L1 --> Q1["c04-quiz-scanf<br/>퀴즈: 입력 연습"]
  Q1 --> M1["c04-mission-order-total<br/>미션: 약재 주문 합계"]
  Q1 --> L2["c04-lesson-buffer<br/>레슨: 입력 버퍼"]
  L2 --> Q2["c04-quiz-buffer<br/>퀴즈: 버퍼 연습"]
  Q2 --> M2["c04-mission-grade-card<br/>미션: 제자 등급패"]
  M1 --> B["c04-boss-node<br/>보스: 잔류객"]
  M2 --> B
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c04-lesson-scanf` | 레슨 | `c03-boss-node` | `lessons/01-scanf.md`: `scanf`와 인자, 주소 연산자 `&`(`&` 누락은 미정의 동작, ` ```text `로만), `%d %c %f %lf`(`scanf`에서 `float`는 `%f`, `double`은 `%lf`, `printf`에서는 둘 다 `%f`), 여러 값을 한 번에 읽기와 서식 안의 `:`, 이 게임의 입력(미리 넣는 입력, 안내 문구 없음, 레슨 예제는 입력 없이 실행되어 초깃값이 찍힘) |
| `c04-quiz-scanf` | 퀴즈 (5문항 세트) | `c04-lesson-scanf` | 템플릿 8개: `c04-q-ampersand`, `c04-q-lf-vs-f`, `c04-q-read-sum`, `c04-q-read-order`, `c04-q-read-double`, `c04-q-separator-fill`, `c04-q-wrong-target`, `c04-q-separator-bug` |
| `c04-mission-order-total` | 미션 | `c04-quiz-scanf` | `c04-m-order-total`(약재 주문 합계): 수량(`int`)과 단가(`double`)를 `%d`·`%lf`로 읽어 수량, 단가, 합계를 찍기(단가와 합계는 `%.2f`) |
| `c04-lesson-buffer` | 레슨 | `c04-quiz-scanf` | `lessons/02-buffer.md`: 입력 버퍼, 공백 문자를 건너뛰는 `%d`·`%f`·`%lf`와 건너뛰지 않는 `%c`, `" %c"`, 서식 안의 공백과 일반 문자, 반환값(값을 넣은 개수, 첫 값 전에 입력이 끝나면 `EOF`) |
| `c04-quiz-buffer` | 퀴즈 (5문항 세트) | `c04-lesson-buffer` | 템플릿 8개: `c04-q-whitespace-skip`, `c04-q-return-value`, `c04-q-char-leftover`, `c04-q-space-percent-c`, `c04-q-scanf-count`, `c04-q-space-fill`, `c04-q-leftover-bug`, `c04-q-missing-spec-bug` |
| `c04-mission-grade-card` | 미션 | `c04-quiz-buffer` | `c04-m-grade-card`(제자 등급패): 세 줄로 들어온 번호, 등급 글자, 점수를 읽어 등급패 세 줄을 찍기. 등급은 `" %c"`로 읽어야 빈 줄과 공백이 섞인 입력도 통과한다 |
| `c04-boss-node` | 보스 | `c04-mission-order-total`, `c04-mission-grade-card` | `c04-boss`: 아래 "보스" 참고 |

두 퀴즈 노드 모두 객관식 2개, 출력 예측 3개, 빈칸 채우기 1개, 버그 찾기 2개로 4종을 섞는다. 코드형 문항은 모두 입력(stdin)을 넣어 실행하고, 그 입력을 문제의 입력 상자로 보여 준다. 4장 미션은 모두 입력을 받으므로 테스트를 3개 이상(공개 1개, 숨김 2개 이상) 둔다.

### 개념 → 문항 템플릿 매핑

템플릿 하나가 개념 여러 개를 가질 수 있으므로 같은 템플릿이 여러 줄에 나온다.

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c04.scanf` | `c04-q-ampersand` (객관식), `c04-q-read-sum` (출력 예측), `c04-q-read-order` (출력 예측), `c04-q-read-double` (출력 예측), `c04-q-wrong-target` (버그 찾기), `c04-q-return-value` (객관식), `c04-q-scanf-count` (출력 예측), `c04-q-missing-spec-bug` (버그 찾기) | 8 | `c04-m-order-total`, `c04-m-grade-card`, `c04-m-boss-ticket` |
| `c04.format` | `c04-q-lf-vs-f` (객관식), `c04-q-read-order` (출력 예측), `c04-q-read-double` (출력 예측), `c04-q-separator-fill` (빈칸 채우기), `c04-q-separator-bug` (버그 찾기), `c04-q-char-leftover` (출력 예측), `c04-q-scanf-count` (출력 예측), `c04-q-missing-spec-bug` (버그 찾기) | 8 | `c04-m-order-total`, `c04-m-grade-card`, `c04-m-boss-ticket` |
| `c04.address` | `c04-q-ampersand` (객관식), `c04-q-read-order` (출력 예측), `c04-q-wrong-target` (버그 찾기) | 3 | `c04-m-order-total`, `c04-m-boss-ticket` |
| `c04.buffer` | `c04-q-whitespace-skip` (객관식), `c04-q-char-leftover` (출력 예측), `c04-q-space-percent-c` (출력 예측), `c04-q-space-fill` (빈칸 채우기), `c04-q-leftover-bug` (버그 찾기) | 5 | `c04-m-grade-card`, `c04-m-boss-ticket` |

### 보스

- `c04-boss` 잔류객(殘留客): hp 110, attack 20
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 16개 전부
- 필살기 미션 `c04-m-boss-ticket`(보스 전용, 어느 미션 노드도 쓰지 않는다): `시:분` 꼴의 입장 시각을 `"%d:%d"`로, 좌석 글자를 `" %c"`로, 요금을 `%lf`로 읽어 입장패 세 줄을 찍는다. 숨김 테스트에는 값 앞의 공백과 줄 사이의 빈 줄이 섞여 있다
- 보상: 칭호 "버퍼를 비우는 자"(옛 칭호 "버퍼 청소부"는 `titleAliases`로 남긴다, 외형 없음)

## 5장 조건문 (`c05`)

### 개념

| ID | 이름 |
|---|---|
| `c05.if` | if문과 블록 |
| `c05.else` | else와 else if |
| `c05.compare` | 비교 연산자 |
| `c05.logical` | 논리 연산자 |

### 노드 그래프

```mermaid
flowchart TD
  P["c04-boss-node<br/>4장 보스: 잔류객"] --> L1["c05-lesson-if<br/>레슨: 갈림길 만들기"]
  L1 --> Q1["c05-quiz-if<br/>퀴즈: 조건 연습"]
  Q1 --> M1["c05-mission-ticket-price<br/>미션: 관람료"]
  Q1 --> L2["c05-lesson-logic<br/>레슨: 조건 엮기"]
  L2 --> Q2["c05-quiz-logic<br/>퀴즈: 논리 연습"]
  Q2 --> M2["c05-mission-leap-year<br/>미션: 윤년 판정"]
  M1 --> B["c05-boss-node<br/>보스: 쌍갈래 검마"]
  M2 --> B
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c05-lesson-if` | 레슨 | `c04-boss-node` | `lessons/01-if.md`: `if`와 블록(중괄호 없이 딸리는 문장 하나, `;`로 끝나지 않는 `if`문과 블록으로 1장의 약속을 닫음, 조건 뒤의 `;`), 비교 연산자 6개와 그 값(`int` 1 또는 0), `=`와 `==`(`if (count = 3)`은 늘 참, 인라인 코드로만 보이고 컴파일하지 않음), `else`, 처음 참인 갈래 하나만 실행하는 `else if` 사슬과 조건의 순서 |
| `c05-quiz-if` | 퀴즈 (5문항 세트) | `c05-lesson-if` | 템플릿 8개: `c05-q-compare-value`, `c05-q-else-if-order`, `c05-q-if-branch`, `c05-q-grade-chain`, `c05-q-compare-print`, `c05-q-compare-fill`, `c05-q-assign-in-if`, `c05-q-semicolon-if` |
| `c05-mission-ticket-price` | 미션 | `c05-quiz-if` | `c05-m-ticket-price`: 나이를 읽어 네 구간(7세 이하, 8~13세, 14~64세, 65세 이상)의 관람료를 `else if` 사슬로 찍기. 테스트는 구간마다 하나와 경계 나이 |
| `c05-lesson-logic` | 레슨 | `c05-quiz-if` | `lessons/02-logic.md`: `&&`·`\|\|`·`!`(결과는 `int` 1 또는 0, 0이 아닌 값은 참), 우선순위(`&&`와 `\|\|`를 섞으면 괄호), 단락 평가, 범위 검사 `lo <= x && x <= hi`와 `lo <= x <= hi`의 차이(` ```text `로만), 중첩 `if`와 짝 없는 `else`(` ```text `로만) |
| `c05-quiz-logic` | 퀴즈 (5문항 세트) | `c05-lesson-logic` | 템플릿 8개: `c05-q-short-circuit`, `c05-q-dangling-else`, `c05-q-range-check`, `c05-q-not-or`, `c05-q-short-circuit-run`, `c05-q-logic-fill`, `c05-q-chained-compare-bug`, `c05-q-and-or-bug` |
| `c05-mission-leap-year` | 미션 | `c05-quiz-logic` | `c05-m-leap-year`: 연도를 읽어 `윤년입니다`나 `평년입니다`를 찍기. 테스트는 400의 배수, 400의 배수가 아닌 100의 배수, 100의 배수가 아닌 4의 배수, 4의 배수가 아닌 해를 덮는다 |
| `c05-boss-node` | 보스 | `c05-mission-ticket-price`, `c05-mission-leap-year` | `c05-boss`: 아래 "보스" 참고 |

두 퀴즈 노드 모두 객관식 2개, 출력 예측 3개, 빈칸 채우기 1개, 버그 찾기 2개로 4종을 섞는다. 퀴즈 코드는 입력 없이 코드 안의 값으로 실행하고, 5장 미션은 모두 입력을 받으므로 테스트를 3개 이상(공개 1개, 숨김 2개 이상) 둔다. 컴파일러가 경고하는 함정(`if (x = k)`, `if (조건);`, `1 <= x <= 9`, 짝 없는 `else`)은 `-O0`으로만 실행하는 버그 코드와 필살기 미션의 시작 코드, 실행하지 않는 객관식 코드, 레슨 ` ```text `에만 둔다. 이 게임의 컴파일러는 `1 <= x <= 9` 꼴의 식을 경고가 아니라 오류로 거부하므로 `c05-q-chained-compare-bug`의 버그 코드는 컴파일되지 않는다.

### 개념 → 문항 템플릿 매핑

템플릿 하나가 개념 여러 개를 가질 수 있으므로 같은 템플릿이 여러 줄에 나온다.

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c05.if` | `c05-q-if-branch` (출력 예측), `c05-q-compare-fill` (빈칸 채우기), `c05-q-assign-in-if` (버그 찾기), `c05-q-semicolon-if` (버그 찾기), `c05-q-dangling-else` (객관식) | 5 | `c05-m-ticket-price`, `c05-m-boss-gate` |
| `c05.else` | `c05-q-else-if-order` (객관식), `c05-q-if-branch` (출력 예측), `c05-q-grade-chain` (출력 예측), `c05-q-dangling-else` (객관식), `c05-q-and-or-bug` (버그 찾기) | 5 | `c05-m-ticket-price`, `c05-m-leap-year`, `c05-m-boss-gate` |
| `c05.compare` | `c05-q-compare-value` (객관식), `c05-q-if-branch` (출력 예측), `c05-q-grade-chain` (출력 예측), `c05-q-compare-print` (출력 예측), `c05-q-compare-fill` (빈칸 채우기), `c05-q-assign-in-if` (버그 찾기), `c05-q-range-check` (출력 예측), `c05-q-chained-compare-bug` (버그 찾기) | 8 | `c05-m-ticket-price`, `c05-m-leap-year`, `c05-m-boss-gate` |
| `c05.logical` | `c05-q-short-circuit` (객관식), `c05-q-range-check` (출력 예측), `c05-q-not-or` (출력 예측), `c05-q-short-circuit-run` (출력 예측), `c05-q-logic-fill` (빈칸 채우기), `c05-q-chained-compare-bug` (버그 찾기), `c05-q-and-or-bug` (버그 찾기) | 7 | `c05-m-leap-year`, `c05-m-boss-gate` |

### 보스

- `c05-boss` 쌍갈래 검마: hp 120, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 16개 전부
- 필살기 미션 `c05-m-boss-gate`(보스 전용, 어느 미션 노드도 쓰지 않는다): 등급 글자, 나이, 내공 수치를 `" %c %d %d"`로 읽어 출입 여부와 이유를 한 줄로 찍는다. 규칙은 나이, `||`로 이은 정식 제자 자격, `&&`로 이은 견습 제자 자격 순서로 가른다. 시작 코드의 낡은 심사표에는 짝 없는 `else`가 있어, 중괄호나 `else if` 사슬로 짝을 바로잡아야 통과한다
- 보상: 칭호 "갈림길의 판관"(외형 없음)

## 6장 반복문 (`c06`)

### 개념

| ID | 이름 |
|---|---|
| `c06.while` | while문 |
| `c06.do-while` | do-while문 |
| `c06.for` | for문 |
| `c06.break-continue` | break와 continue |
| `c06.nested` | 중첩 반복 |

### 노드 그래프

```mermaid
flowchart TD
  P["c05-boss-node<br/>5장 보스: 쌍갈래 검마"] --> L1["c06-lesson-loops<br/>레슨: 되풀이하기"]
  L1 --> Q1["c06-quiz-loops<br/>퀴즈: 반복 연습"]
  Q1 --> M1["c06-mission-sum-until-zero<br/>미션: 0이 나올 때까지"]
  Q1 --> L2["c06-lesson-control<br/>레슨: 반복 다루기"]
  L2 --> Q2["c06-quiz-control<br/>퀴즈: 반복 제어 연습"]
  Q2 --> M2["c06-mission-type-tray<br/>미션: 연무장 진형 짜기"]
  M1 --> B["c06-boss-node<br/>보스: 윤회마군"]
  M2 --> B
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c06-lesson-loops` | 레슨 | `c05-boss-node` | `lessons/01-loops.md`: 조건식을 먼저 검사하는 `while`과 반복이 끝난 뒤의 변수 값, `for`의 초기식·조건식·몸통·증감식 순서와 초기식의 선언, 반복 횟수 세기(`i < n`과 `i <= n`), `for (...);`의 빈 몸통(초기식의 변수를 뒤 블록에서 쓰면 컴파일 오류), 몸통을 적어도 한 번 실행하는 `do-while`, 몸통에서 바퀴마다 수 하나를 읽기(먼저 한 번 읽고 몸통 끝에서 다음 수를 읽으며, 읽기 전에 0을 넣어 두는 스케치, ` ```text `), 끝나지 않는 반복과 이 게임의 실행 한계(2초, 출력량) |
| `c06-quiz-loops` | 퀴즈 (5문항 세트) | `c06-lesson-loops` | 템플릿 8개: `c06-q-do-while-once`, `c06-q-for-parts`, `c06-q-while-sum`, `c06-q-for-count`, `c06-q-do-while-false`, `c06-q-while-bound-fill`, `c06-q-for-off-by-one`, `c06-q-do-while-cond-bug` |
| `c06-mission-sum-until-zero` | 미션 | `c06-quiz-loops` | `c06-m-sum-until-zero`: 정수를 0이 나올 때까지 읽어 개수, 합계, 최댓값을 찍기. 0 앞에 수가 없으면 최댓값은 `없음`이다. 시작 코드는 `change`, `count`, `total`, `largest`를 0으로 선언해 두고(최댓값을 0에서 시작하는 함정은 그대로 남는다), prompt는 몸통에서 읽는 방법(레슨 1)과 조건식에서 읽는 방법(레슨 2)을 가리킨다. 테스트는 첫 수가 0인 입력, 음수만 있는 입력, 최댓값이 맨 앞이나 맨 뒤에 있는 입력, 0 뒤에 수가 더 있는 입력을 덮는다 |
| `c06-lesson-control` | 레슨 | `c06-quiz-loops` | `lessons/02-control.md`: `break`, `continue`(`while`·`do-while`은 조건식으로, `for`는 증감식으로 간다)와 `while`에서 값을 바꾸는 문장을 건너뛰는 `continue`(` ```text `로만), 중첩 반복과 가장 안쪽 반복문만 끝내는 `break`, `while (scanf("%d", &x) == 1)`로 입력이 끝날 때까지 읽기와 특정 값에서 멈추는 `== 1 && x != 0` |
| `c06-quiz-control` | 퀴즈 (5문항 세트) | `c06-lesson-control` | 템플릿 8개: `c06-q-break-scope`, `c06-q-loop-choice`, `c06-q-break-first`, `c06-q-continue-skip`, `c06-q-nested-grid`, `c06-q-nested-bound-fill`, `c06-q-break-continue-bug`, `c06-q-inner-start-bug` |
| `c06-mission-type-tray` | 미션 | `c06-quiz-control` | `c06-m-type-tray`: 행 수, 열 수, `step`을 읽어 중첩 `for`로 격자를 찍기. 줄이 바뀌어도 이어지는 칸 번호가 `step`의 배수이면 `#`, 아니면 `.`다. 테스트는 1행 1열, 10행 10열, `step`이 1인 입력, `step`이 칸 수보다 큰 입력, 열 수가 `step`의 배수인 입력과 아닌 입력을 덮는다 |
| `c06-boss-node` | 보스 | `c06-mission-sum-until-zero`, `c06-mission-type-tray` | `c06-boss`: 아래 "보스" 참고 |

두 퀴즈 노드 모두 객관식 2개, 출력 예측 3개, 빈칸 채우기 1개, 버그 찾기 2개로 4종을 섞는다. 퀴즈 코드는 입력 없이 코드 안의 값으로 실행하고, 6장 미션은 모두 입력을 받으므로 테스트를 3개 이상(공개 1개, 숨김 2개 이상) 둔다. 버그 코드, 빈칸 채우기의 오답 보기, 시작 코드까지 모든 프로그램의 반복은 코드에 보이는 경계에서 끝난다. 버그는 경계가 하나 어긋나거나 반복이 일찍 끝나는 것뿐이고, 끝없이 도는 반복은 레슨 ` ```text `에만 둔다. 입력을 되풀이해 읽는 모범답안과 시작 코드는 `scanf`를 조건식에 두어, 기다리던 값이 오지 않고 입력이 끝나도 멈춘다.

### 개념 → 문항 템플릿 매핑

템플릿 하나가 개념 여러 개를 가질 수 있으므로 같은 템플릿이 여러 줄에 나온다.

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c06.while` | `c06-q-while-sum` (출력 예측), `c06-q-do-while-false` (출력 예측), `c06-q-while-bound-fill` (빈칸 채우기), `c06-q-loop-choice` (객관식) | 4 | `c06-m-sum-until-zero`, `c06-m-boss-press` |
| `c06.do-while` | `c06-q-do-while-once` (객관식), `c06-q-do-while-false` (출력 예측), `c06-q-do-while-cond-bug` (버그 찾기), `c06-q-loop-choice` (객관식) | 4 | 없음 |
| `c06.for` | `c06-q-for-parts` (객관식), `c06-q-for-count` (출력 예측), `c06-q-for-off-by-one` (버그 찾기), `c06-q-loop-choice` (객관식), `c06-q-break-first` (출력 예측), `c06-q-continue-skip` (출력 예측), `c06-q-nested-bound-fill` (빈칸 채우기) | 7 | `c06-m-type-tray`, `c06-m-boss-press` |
| `c06.break-continue` | `c06-q-break-scope` (객관식), `c06-q-break-first` (출력 예측), `c06-q-continue-skip` (출력 예측), `c06-q-break-continue-bug` (버그 찾기) | 4 | `c06-m-boss-press` |
| `c06.nested` | `c06-q-break-scope` (객관식), `c06-q-nested-grid` (출력 예측), `c06-q-nested-bound-fill` (빈칸 채우기), `c06-q-inner-start-bug` (버그 찾기) | 4 | `c06-m-type-tray`, `c06-m-boss-press` |

### 보스

- `c06-boss` 윤회마군(輪廻魔君): hp 130, attack 25. MVP의 마지막 보스다
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 16개 전부
- 필살기 미션 `c06-m-boss-press`(보스 전용, 어느 미션 노드도 쓰지 않는다): 초식 번호를 `while (scanf("%d", &move) == 1)`로 읽어 0은 `continue`로 건너뛰고 음수에서 `break`로 멈춘다. 양수인 초식마다 안쪽 `for`로 초식 번호만큼 `*`를 출력하고, 마지막에 펼친 초식 수를 출력한다. 시작 코드의 낡은 반복문은 조건식 `move > 0` 때문에 빈 초식(0)에서 멈추므로 공개 테스트부터 틀린다
- 보상: 칭호 "윤회를 끊은 자"(옛 칭호 "윤전기의 주인"은 `titleAliases`로 남긴다, 외형 없음)

## 7장 갈래와 형 변환 (`c07`)

### 개념

| ID | 이름 |
|---|---|
| `c07.switch` | switch와 case |
| `c07.fallthrough` | break와 이어 실행 |
| `c07.implicit` | 암시적 변환 |
| `c07.cast` | 캐스트 |
| `c07.signed-mix` | 부호 있는 수와 없는 수 |

### 노드 그래프

```mermaid
flowchart TD
  P["c06-boss-node<br/>6장 보스"]
  N1["c07-lesson-switch<br/>레슨: 갈래 고르기"]
  N2["c07-quiz-switch<br/>퀴즈: 갈래 연습"]
  N3["c07-mission-qi-orders<br/>미션: 내공 장치"]
  N4["c07-lesson-conversion<br/>레슨: 저절로 바뀌는 형"]
  N5["c07-lesson-signed<br/>레슨: 부호가 섞일 때"]
  N6["c07-quiz-conversion<br/>퀴즈: 형 변환 연습"]
  N7["c07-mission-caravan<br/>미션: 표국의 큰 장부"]
  N8["c07-boss-node<br/>보스: 환면객"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N2 --> N4
  N4 --> N5
  N5 --> N6
  N6 --> N7
  N3 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c07-lesson-switch` | 레슨 | `c06-boss-node` | `lessons/01-switch.md`: `switch`가 이름표로 건너뛰는 방식과 이름표의 제한(정수 상수, 겹침 금지), `break`가 없을 때의 이어 실행, 이름표 묶기, 반복문 안의 `switch`에서 `break`와 `continue` |
| `c07-quiz-switch` | 퀴즈 (5문항 세트) | `c07-lesson-switch` | 템플릿 9개: `c07-q-switch-rules`, `c07-q-no-match`, `c07-q-switch-branch`, `c07-q-fallthrough-sum`, `c07-q-case-group`, `c07-q-break-in-loop`, `c07-q-after-case-fill`, `c07-q-missing-break`, `c07-q-digit-case` |
| `c07-mission-qi-orders` | 미션 | `c07-quiz-switch` | `c07-m-qi-orders`: 글자 명령을 `switch`로 가르기. 대소문자 묶기, `default`, 표시 변수로 반복 끝내기. 조건: `switch`를 쓴다 |
| `c07-lesson-conversion` | 레슨 | `c07-quiz-switch` | `lessons/02-conversion.md`: 대입할 때의 변환(실수는 버림, 좁은 부호 없는 형은 나머지), 계산할 때 형 맞추기와 정수 승격, `long long`과 `%lld`, 캐스트가 붙는 자리. `long`은 이 게임에서 32비트라고 밝힌다 |
| `c07-lesson-signed` | 레슨 | `c07-lesson-conversion` | `lessons/03-signed.md`: 부호 없는 뺄셈, 부호를 섞은 비교와 컴파일러 경고, 끝나지 않는 거꾸로 세기(뒤의 둘은 ` ```text `로만) |
| `c07-quiz-conversion` | 퀴즈 (5문항 세트) | `c07-lesson-signed` | 템플릿 10개: `c07-q-assign-cut`, `c07-q-narrow`, `c07-q-promotion`, `c07-q-division-order`, `c07-q-round-fill`, `c07-q-mul-overflow`, `c07-q-round-bug`, `c07-q-unsigned-minus`, `c07-q-signed-compare`, `c07-q-mixed-sum` |
| `c07-mission-caravan` | 미션 | `c07-quiz-conversion` | `c07-m-caravan`: `int` 범위를 넘는 곱과 합계를 `long long`으로, 평균을 `double`로 계산하기. 시작 코드는 작은 짐만 바르다 |
| `c07-boss-node` | 보스 | `c07-mission-qi-orders`, `c07-mission-caravan` | `c07-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c07.switch` | `c07-q-break-in-loop` (객관식), `c07-q-case-group` (출력 예측), `c07-q-digit-case` (버그 찾기), `c07-q-no-match` (객관식), `c07-q-switch-branch` (출력 예측), `c07-q-switch-rules` (객관식) | 6 | `c07-m-boss-masks`, `c07-m-qi-orders` |
| `c07.fallthrough` | `c07-q-after-case-fill` (빈칸 채우기), `c07-q-break-in-loop` (객관식), `c07-q-case-group` (출력 예측), `c07-q-fallthrough-sum` (출력 예측), `c07-q-missing-break` (버그 찾기), `c07-q-no-match` (객관식) | 6 | `c07-m-boss-masks`, `c07-m-qi-orders` |
| `c07.implicit` | `c07-q-assign-cut` (출력 예측), `c07-q-division-order` (객관식), `c07-q-mul-overflow` (버그 찾기), `c07-q-narrow` (출력 예측), `c07-q-promotion` (객관식) | 5 | `c07-m-boss-masks`, `c07-m-caravan` |
| `c07.cast` | `c07-q-division-order` (객관식), `c07-q-mixed-sum` (출력 예측), `c07-q-mul-overflow` (버그 찾기), `c07-q-round-bug` (버그 찾기), `c07-q-round-fill` (빈칸 채우기) | 5 | `c07-m-boss-masks`, `c07-m-caravan` |
| `c07.signed-mix` | `c07-q-mixed-sum` (출력 예측), `c07-q-signed-compare` (객관식), `c07-q-unsigned-minus` (출력 예측) | 3 | 없음 |

### 보스

- `c07-boss` 환면객(換面客): hp 140, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 19개 전부
- 필살기 미션 `c07-m-boss-masks`(보스 전용): `q`, `r`, `m`, `p`로 나뉘는 셈을 바르게 고친다. 시작 코드에는 `break` 빠뜨림, 늦은 캐스트, `int` 곱셈, 정수 백분율이 있다
- 보상: 칭호 "가면을 벗긴 자" (외형 없음)

## 8장 배열 (`c08`)

### 개념

| ID | 이름 |
|---|---|
| `c08.declare` | 배열 선언과 초기화 |
| `c08.index` | 인덱스와 순회 |
| `c08.bounds` | 배열의 끝 |
| `c08.sizeof` | sizeof와 칸 수 |
| `c08.two-d` | 2차원 배열 |

### 노드 그래프

```mermaid
flowchart TD
  P["c07-boss-node<br/>7장 보스"]
  N1["c08-lesson-array<br/>레슨: 한 줄로 늘어선 칸"]
  N2["c08-quiz-array<br/>퀴즈: 배열 연습"]
  N3["c08-mission-highest<br/>미션: 가장 높은 내공"]
  N4["c08-lesson-bounds<br/>레슨: 배열의 끝"]
  N5["c08-lesson-grid<br/>레슨: 격자"]
  N6["c08-quiz-bounds<br/>퀴즈: 끝과 격자 연습"]
  N7["c08-mission-flags<br/>미션: 연무장의 깃발"]
  N8["c08-boss-node<br/>보스: 월장귀"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N2 --> N4
  N4 --> N5
  N5 --> N6
  N6 --> N7
  N3 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c08-lesson-array` | 레슨 | `c07-boss-node` | `lessons/01-array.md`: 선언과 인덱스, 초기화 네 가지, 통째로 대입할 수 없음, 첫 칸에서 시작해 가장 큰 값의 **번호** 찾기 |
| `c08-quiz-array` | 퀴즈 (5문항 세트) | `c08-lesson-array` | 템플릿 8개: `c08-q-init-rules`, `c08-q-array-assign`, `c08-q-read-cell`, `c08-q-running-sum`, `c08-q-shift-left`, `c08-q-best-fill`, `c08-q-sum-start-bug`, `c08-q-largest-bug` |
| `c08-mission-highest` | 미션 | `c08-quiz-array` | `c08-m-highest`: 최댓값의 번호(처음 것)와 실수 평균보다 큰 개수. 배열을 두 번 지난다. 테스트는 모두 음수, 같은 값, 30명을 덮는다 |
| `c08-lesson-bounds` | 레슨 | `c08-quiz-array` | `lessons/02-bounds.md`: 없는 칸에 접근하는 미정의 동작(이 게임은 멈추고 알려 준다), 쓰기 전에 번호 검사, `#define`으로 칸 수에 이름 붙이기, `sizeof`로 칸 수 구하기 |
| `c08-lesson-grid` | 레슨 | `c08-lesson-bounds` | `lessons/03-grid.md`: 행과 열의 순서, 한 행을 넘는 접근도 미정의 동작, 2차원 초기화, 행의 합과 열의 합 |
| `c08-quiz-bounds` | 퀴즈 (5문항 세트) | `c08-lesson-grid` | 템플릿 10개: `c08-q-bounds-rule`, `c08-q-start-fill`, `c08-q-sizeof-count`, `c08-q-define`, `c08-q-sizeof-bug`, `c08-q-reverse-bug`, `c08-q-grid-rows`, `c08-q-grid-shape`, `c08-q-grid-swap-bug`, `c08-q-column-fill` |
| `c08-mission-flags` | 미션 | `c08-quiz-bounds` | `c08-m-flags`: 격자를 읽어 행마다 세고 가장 많은 열 찾기. 한 칸, 행이 많은 격자, 10열, 깃발 없는 격자를 덮는다 |
| `c08-boss-node` | 보스 | `c08-mission-highest`, `c08-mission-flags` | `c08-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c08.declare` | `c08-q-array-assign` (객관식), `c08-q-define` (객관식), `c08-q-init-rules` (객관식) | 3 | `c08-m-boss-wall`, `c08-m-highest` |
| `c08.index` | `c08-q-array-assign` (객관식), `c08-q-best-fill` (빈칸 채우기), `c08-q-largest-bug` (버그 찾기), `c08-q-read-cell` (출력 예측), `c08-q-reverse-bug` (버그 찾기), `c08-q-running-sum` (출력 예측), `c08-q-shift-left` (출력 예측), `c08-q-start-fill` (빈칸 채우기), `c08-q-sum-start-bug` (버그 찾기) | 9 | `c08-m-boss-wall`, `c08-m-flags`, `c08-m-highest` |
| `c08.bounds` | `c08-q-bounds-rule` (객관식), `c08-q-grid-swap-bug` (버그 찾기), `c08-q-reverse-bug` (버그 찾기), `c08-q-sizeof-bug` (버그 찾기), `c08-q-start-fill` (빈칸 채우기) | 5 | `c08-m-boss-wall` |
| `c08.sizeof` | `c08-q-define` (객관식), `c08-q-sizeof-bug` (버그 찾기), `c08-q-sizeof-count` (출력 예측) | 3 | 없음 |
| `c08.two-d` | `c08-q-column-fill` (빈칸 채우기), `c08-q-grid-rows` (출력 예측), `c08-q-grid-shape` (객관식), `c08-q-grid-swap-bug` (버그 찾기) | 4 | `c08-m-flags` |

### 보스

- `c08-boss` 월장귀(越牆鬼): hp 140, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 18개 전부
- 필살기 미션 `c08-m-boss-wall`(보스 전용): 칸을 채운 뒤 번호를 받아 담 안이면 값을, 밖이면 `담 밖`을 찍고, 마지막에 거꾸로 찍는다. 시작 코드는 범위를 검사하지 않고 끝 칸을 하나 넘는다
- 보상: 칭호 "담을 지킨 자" (외형 없음)

## 9장 함수 (`c09`)

### 개념

| ID | 이름 |
|---|---|
| `c09.define` | 함수 정의와 호출 |
| `c09.params` | 매개변수와 값 복사 |
| `c09.return` | 반환값과 void |
| `c09.prototype` | 함수 원형 |
| `c09.scope` | 지역 변수와 유효 범위 |

### 노드 그래프

```mermaid
flowchart TD
  P["c08-boss-node<br/>8장 보스"]
  N1["c09-lesson-function<br/>레슨: 일을 나누기"]
  N2["c09-quiz-function<br/>퀴즈: 함수 연습"]
  N3["c09-mission-prime<br/>미션: 소수의 문"]
  N4["c09-lesson-params<br/>레슨: 값은 복사되어 건너갑니다"]
  N5["c09-lesson-prototype<br/>레슨: 먼저 알려 주기"]
  N6["c09-quiz-scope<br/>퀴즈: 복사와 원형 연습"]
  N7["c09-mission-report<br/>미션: 장부를 나누어 쓰기"]
  N8["c09-boss-node<br/>보스: 분영마"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N2 --> N4
  N4 --> N5
  N5 --> N6
  N6 --> N7
  N3 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c09-lesson-function` | 레슨 | `c08-boss-node` | `lessons/01-function.md`: 정의와 호출, 매개변수와 인자, `return`이 함수를 끝낸다는 것, `return`이 빠진 길, `void` 함수 |
| `c09-quiz-function` | 퀴즈 (5문항 세트) | `c09-lesson-function` | 템플릿 8개: `c09-q-parts`, `c09-q-call-flow`, `c09-q-early-return`, `c09-q-return-fill`, `c09-q-star-lines`, `c09-q-missing-return`, `c09-q-lost-result-bug`, `c09-q-arg-order-bug` |
| `c09-mission-prime` | 미션 | `c09-quiz-function` | `c09-m-prime`: `int isPrime(int n)` 완성하기. 조건: 그 함수를 정의한다. 테스트는 0과 음수, 1000000 근처, 빈 입력을 덮는다 |
| `c09-lesson-params` | 레슨 | `c09-quiz-function` | `lessons/02-params.md`: 인자는 복사본이라는 것, 돌아온 값 대입하기, 순서로 짝짓기, 유효 범위와 이름 가리기 |
| `c09-lesson-prototype` | 레슨 | `c09-lesson-params` | `lessons/03-prototype.md`: 원형과 오류 세 가지(`call to undeclared function`, `conflicting types`, `undefined symbol`), `(void)`와 빈 괄호, 함수로 나누는 요령 |
| `c09-quiz-scope` | 퀴즈 (5문항 세트) | `c09-lesson-prototype` | 템플릿 8개: `c09-q-copy`, `c09-q-copy-trace`, `c09-q-shadow-trace`, `c09-q-scope-rule`, `c09-q-prototype-rule`, `c09-q-argument-cast`, `c09-q-prototype-fill`, `c09-q-shadow-bug` |
| `c09-mission-report` | 미션 | `c09-quiz-scope` | `c09-m-report`: 원형 세 개에 맞춰 함수를 정의하고 표 찍기. 조건: 세 정의가 원형과 매개변수 이름까지 같다 |
| `c09-boss-node` | 보스 | `c09-mission-prime`, `c09-mission-report` | `c09-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c09.define` | `c09-q-call-flow` (출력 예측), `c09-q-parts` (객관식), `c09-q-star-lines` (출력 예측) | 3 | `c09-m-boss-shadow`, `c09-m-prime`, `c09-m-report` |
| `c09.params` | `c09-q-arg-order-bug` (버그 찾기), `c09-q-argument-cast` (출력 예측), `c09-q-copy-trace` (출력 예측), `c09-q-copy` (객관식), `c09-q-lost-result-bug` (버그 찾기), `c09-q-star-lines` (출력 예측) | 6 | `c09-m-boss-shadow`, `c09-m-report` |
| `c09.return` | `c09-q-call-flow` (출력 예측), `c09-q-early-return` (출력 예측), `c09-q-lost-result-bug` (버그 찾기), `c09-q-missing-return` (객관식), `c09-q-parts` (객관식), `c09-q-return-fill` (빈칸 채우기) | 6 | `c09-m-boss-shadow`, `c09-m-prime` |
| `c09.prototype` | `c09-q-argument-cast` (출력 예측), `c09-q-prototype-fill` (빈칸 채우기), `c09-q-prototype-rule` (객관식) | 3 | `c09-m-report` |
| `c09.scope` | `c09-q-copy-trace` (출력 예측), `c09-q-scope-rule` (객관식), `c09-q-shadow-bug` (버그 찾기), `c09-q-shadow-trace` (출력 예측) | 4 | `c09-m-boss-shadow` |

### 보스

- `c09-boss` 분영마(分影魔): hp 150, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 16개 전부
- 필살기 미션 `c09-m-boss-shadow`(보스 전용): 각 자리 숫자의 합을 되풀이해 한 자리가 될 때까지 찍는다. 시작 코드의 `void digitSum(int n)`은 복사본만 바꾼다. 조건: `int digitSum(int n)`을 정의한다
- 보상: 칭호 "그림자를 가른 자" (외형 없음)

## 10장 포인터 (`c10`)

### 개념

| ID | 이름 |
|---|---|
| `c10.address` | 주소와 포인터 변수 |
| `c10.deref` | 역참조 |
| `c10.out-param` | 함수로 값 바꾸기 |
| `c10.null` | NULL 포인터 |
| `c10.type` | 포인터의 자료형과 크기 |

### 노드 그래프

```mermaid
flowchart TD
  P["c09-boss-node<br/>9장 보스"]
  N1["c10-lesson-address<br/>레슨: 값이 사는 곳"]
  N2["c10-lesson-out-param<br/>레슨: 부른 쪽의 변수를 바꾸기"]
  N3["c10-quiz-address<br/>퀴즈: 주소와 역참조 연습"]
  N4["c10-mission-order<br/>미션: 가벼운 봉지부터"]
  N5["c10-lesson-null<br/>레슨: 가리킬 곳이 없을 때"]
  N6["c10-quiz-null<br/>퀴즈: 빈 주소와 자료형 연습"]
  N7["c10-mission-pack<br/>미션: 수레에 나누어 싣기"]
  N8["c10-boss-node<br/>보스: 무주귀"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N3 --> N4
  N3 --> N5
  N5 --> N6
  N6 --> N7
  N4 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c10-lesson-address` | 레슨 | `c09-boss-node` | `lessons/01-address.md`: 주소와 포인터 변수, `&`와 `*`, 선언의 별표와 식의 별표, `where = &gold;`와 `*where = 30;`의 차이, `%p`(` ```text `로만) |
| `c10-lesson-out-param` | 레슨 | `c10-lesson-address` | `lessons/02-out-param.md`: 주소의 복사본이 건너가 부른 쪽의 변수를 고치는 것, 결과 둘 이상 돌려주기, `scanf`에 `&`를 붙이는 까닭, `(*count)++`의 괄호 |
| `c10-quiz-address` | 퀴즈 (5문항 세트) | `c10-lesson-out-param` | 템플릿 10개: `c10-q-parts`, `c10-q-deref-trace`, `c10-q-retarget`, `c10-q-star-copy`, `c10-q-address-fill`, `c10-q-assign-fill`, `c10-q-overwrite-bug`, `c10-q-out-param`, `c10-q-turn-trace`, `c10-q-raise-bug` |
| `c10-mission-order` | 미션 | `c10-quiz-address` | `c10-m-order`: `void order(int *light, int *heavy)`를 세 번 불러 세 수를 차례로 놓기. 시작 코드는 값을 덮어써 하나를 잃는다 |
| `c10-lesson-null` | 레슨 | `c10-quiz-address` | `lessons/03-null.md`: `NULL`과 따라가기 전의 검사, 초기화하지 않은 포인터, 포인터의 자료형과 크기(이 게임은 4바이트), `int *a, b;`의 함정, 지역 변수의 주소를 돌려주지 않기 |
| `c10-quiz-null` | 퀴즈 (5문항 세트) | `c10-lesson-null` | 템플릿 8개: `c10-q-call-fill`, `c10-q-body-fill`, `c10-q-null-rule`, `c10-q-null-trace`, `c10-q-null-flip-bug`, `c10-q-size`, `c10-q-type-rule`, `c10-q-type-fill` |
| `c10-mission-pack` | 미션 | `c10-quiz-null` | `c10-m-pack`: `int pack(int total, int size, int *full, int *rest)`로 몫과 나머지를 함께 받고, 성공했는지는 반환값으로 알리기. 0과 음수를 덮는다 |
| `c10-boss-node` | 보스 | `c10-mission-order`, `c10-mission-pack` | `c10-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c10.address` | `c10-q-address-fill` (빈칸 채우기), `c10-q-assign-fill` (빈칸 채우기), `c10-q-call-fill` (빈칸 채우기), `c10-q-overwrite-bug` (버그 찾기), `c10-q-parts` (객관식), `c10-q-raise-bug` (버그 찾기), `c10-q-retarget` (출력 예측), `c10-q-star-copy` (출력 예측), `c10-q-type-fill` (빈칸 채우기) | 9 | `c10-m-order` |
| `c10.deref` | `c10-q-assign-fill` (빈칸 채우기), `c10-q-body-fill` (빈칸 채우기), `c10-q-deref-trace` (출력 예측), `c10-q-overwrite-bug` (버그 찾기), `c10-q-parts` (객관식), `c10-q-retarget` (출력 예측), `c10-q-star-copy` (출력 예측), `c10-q-turn-trace` (출력 예측) | 8 | `c10-m-boss-nowhere`, `c10-m-order`, `c10-m-pack` |
| `c10.out-param` | `c10-q-body-fill` (빈칸 채우기), `c10-q-call-fill` (빈칸 채우기), `c10-q-null-trace` (출력 예측), `c10-q-out-param` (객관식), `c10-q-raise-bug` (버그 찾기), `c10-q-turn-trace` (출력 예측) | 6 | `c10-m-boss-nowhere`, `c10-m-order`, `c10-m-pack` |
| `c10.null` | `c10-q-null-flip-bug` (버그 찾기), `c10-q-null-rule` (객관식), `c10-q-null-trace` (출력 예측) | 3 | `c10-m-boss-nowhere` |
| `c10.type` | `c10-q-size` (출력 예측), `c10-q-type-fill` (빈칸 채우기), `c10-q-type-rule` (객관식) | 3 | 없음 |

### 보스

- `c10-boss` 무주귀(無住鬼): hp 150, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 18개 전부
- 필살기 미션 `c10-m-boss-nowhere`(보스 전용): 번호로 세 사람의 내공을 찾아 고치고, 없는 번호는 막는다. 마지막에 고친 사람을 포인터로 기억한다. 시작 코드는 `NULL`을 검사하지 않고 따라간다. 조건: `int *find(int no, int *a, int *b, int *c)`를 정의한다
- 보상: 칭호 "빈 주소를 알아본 자" (외형 없음)

## 11장 포인터와 배열 (`c11`)

### 개념

| ID | 이름 |
|---|---|
| `c11.decay` | 배열 이름과 첫 칸의 주소 |
| `c11.arith` | 포인터 산술 |
| `c11.array-param` | 배열을 함수에 넘기기 |
| `c11.const` | const와 포인터 |

### 노드 그래프

```mermaid
flowchart TD
  P["c10-boss-node<br/>10장 보스"]
  N1["c11-lesson-walk<br/>레슨: 칸을 따라 걷기"]
  N2["c11-quiz-walk<br/>퀴즈: 걸음 연습"]
  N3["c11-mission-reverse<br/>미션: 양 끝에서 다가가기"]
  N4["c11-lesson-param<br/>레슨: 배열을 함수에 넘기기"]
  N5["c11-lesson-const<br/>레슨: 고치지 않겠다는 약속"]
  N6["c11-quiz-param<br/>퀴즈: 배열과 const 연습"]
  N7["c11-mission-ledger<br/>미션: 장부를 읽는 세 함수"]
  N8["c11-boss-node<br/>보스: 축지객"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N2 --> N4
  N4 --> N5
  N5 --> N6
  N6 --> N7
  N3 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c11-lesson-walk` | 레슨 | `c10-boss-node` | `lessons/01-walk.md`: 배열 이름이 첫 칸의 주소로 바뀌는 것, 한 걸음은 한 칸, `p[i]`와 `*(p + i)`, 포인터의 뺄셈, 마지막 칸 다음 주소까지만 갈 수 있다는 것 |
| `c11-quiz-walk` | 퀴즈 (5문항 세트) | `c11-lesson-walk` | 템플릿 9개: `c11-q-decay-rule`, `c11-q-same-cell`, `c11-q-offset-trace`, `c11-q-star-plus`, `c11-q-walk-sum`, `c11-q-step-rule`, `c11-q-distance`, `c11-q-end-fill`, `c11-q-end-bug` |
| `c11-mission-reverse` | 미션 | `c11-quiz-walk` | `c11-m-reverse`: 포인터 `left`와 `right`로 제자리에서 뒤집고, 뒤집어도 같은 길인지 알아내기. 조건: 두 포인터를 쓴다 |
| `c11-lesson-param` | 레슨 | `c11-quiz-walk` | `lessons/02-param.md`: 함수가 첫 칸의 주소를 받는 것, 칸 수를 함께 넘기기, 매개변수의 `sizeof`(` ```text `로만), 배열의 일부 넘기기 |
| `c11-lesson-const` | 레슨 | `c11-lesson-param` | `lessons/03-const.md`: `const int *`로 읽기만 하겠다고 약속하기, `const` 배열을 넘길 때, 약속의 범위, 별표의 왼쪽과 오른쪽 |
| `c11-quiz-param` | 퀴즈 (5문항 세트) | `c11-lesson-const` | 템플릿 8개: `c11-q-param-rule`, `c11-q-raise-trace`, `c11-q-slice`, `c11-q-call-fill`, `c11-q-shift-bug`, `c11-q-const-rule`, `c11-q-const-fill`, `c11-q-const-trace` |
| `c11-mission-ledger` | 미션 | `c11-quiz-param` | `c11-m-ledger`: `sum`, `highest`, `below` 세 함수로 장부 읽기. 배열의 절반만 넘기고 주소의 차로 날짜를 구한다. 조건: 세 함수가 `const int *`로 받는다 |
| `c11-boss-node` | 보스 | `c11-mission-reverse`, `c11-mission-ledger` | `c11-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c11.decay` | `c11-q-call-fill` (빈칸 채우기), `c11-q-decay-rule` (객관식), `c11-q-end-bug` (버그 찾기), `c11-q-end-fill` (빈칸 채우기), `c11-q-same-cell` (출력 예측), `c11-q-star-plus` (출력 예측) | 6 | `c11-m-reverse` |
| `c11.arith` | `c11-q-distance` (출력 예측), `c11-q-end-bug` (버그 찾기), `c11-q-end-fill` (빈칸 채우기), `c11-q-offset-trace` (출력 예측), `c11-q-slice` (출력 예측), `c11-q-star-plus` (출력 예측), `c11-q-step-rule` (객관식), `c11-q-walk-sum` (출력 예측) | 8 | `c11-m-boss-stride`, `c11-m-ledger`, `c11-m-reverse` |
| `c11.array-param` | `c11-q-call-fill` (빈칸 채우기), `c11-q-param-rule` (객관식), `c11-q-raise-trace` (출력 예측), `c11-q-shift-bug` (버그 찾기), `c11-q-slice` (출력 예측) | 5 | `c11-m-boss-stride`, `c11-m-ledger` |
| `c11.const` | `c11-q-const-fill` (빈칸 채우기), `c11-q-const-rule` (객관식), `c11-q-const-trace` (출력 예측) | 3 | `c11-m-boss-stride`, `c11-m-ledger` |

### 보스

- `c11-boss` 축지객(縮地客): hp 160, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 17개 전부
- 필살기 미션 `c11-m-boss-stride`(보스 전용): 길 위를 포인터로 걸으며 부른 만큼만 움직이고, 길 밖으로 나가는 걸음은 막는다. 시작 코드는 걸음에 4를 곱하고 끝을 보지 않는다. 조건: `const int *`를 돌려주는 `stride`를 정의한다
- 보상: 칭호 "걸음을 잰 자" (외형 없음)

## 12장 문자열 (`c12`)

### 개념

| ID | 이름 |
|---|---|
| `c12.char-array` | 문자 배열과 널 문자 |
| `c12.literal` | 문자열 리터럴 |
| `c12.read` | 문자열 읽기 |
| `c12.walk` | 글자 하나씩 훑기 |
| `c12.ctype` | 문자 분류 |

### 노드 그래프

```mermaid
flowchart TD
  P["c11-boss-node<br/>11장 보스"]
  N1["c12-lesson-string<br/>레슨: 끝이 있는 글자 줄"]
  N2["c12-lesson-read<br/>레슨: 문자열 읽기"]
  N3["c12-quiz-string<br/>퀴즈: 문자열 연습"]
  N4["c12-mission-count<br/>미션: 기억패의 글자 세기"]
  N5["c12-lesson-walk<br/>레슨: 글자 하나씩 훑기"]
  N6["c12-quiz-walk<br/>퀴즈: 훑기와 분류 연습"]
  N7["c12-mission-case<br/>미션: 이름 다시 새기기"]
  N8["c12-boss-node<br/>보스: 무종가객"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N3 --> N4
  N3 --> N5
  N5 --> N6
  N6 --> N7
  N4 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c12-lesson-string` | 레슨 | `c11-boss-node` | `lessons/01-string.md`: 널 문자와 한 칸 더 큰 배열, 널 문자까지 세기, 숫자 글자 견주기, 배열에 복사한 문자열과 `const char *`로 받은 리터럴, 포인터의 배열과 2차원 배열, `'a'`와 `"a"` |
| `c12-lesson-read` | 레슨 | `c12-lesson-string` | `lessons/02-read.md`: `%9s`와 폭, `fgets`와 개행 지우기, `scanf`와 섞어 쓸 때, `gets`를 쓰지 않는 까닭 |
| `c12-quiz-string` | 퀴즈 (5문항 세트) | `c12-lesson-read` | 템플릿 10개: `c12-q-null-rule`, `c12-q-cut`, `c12-q-terminate-fill`, `c12-q-missing-null-bug`, `c12-q-literal-rule`, `c12-q-literal-pointer`, `c12-q-names`, `c12-q-read-rule`, `c12-q-scanf-split`, `c12-q-newline-bug` |
| `c12-mission-count` | 미션 | `c12-quiz-string` | `c12-m-count`: 줄마다 길이, 숫자, 공백, 나머지를 세고 가장 긴 줄 찾기. 시작 코드는 개행까지 센다. 빈 줄, 개행 없는 마지막 줄, 60글자를 덮는다 |
| `c12-lesson-walk` | 레슨 | `c12-quiz-string` | `lessons/03-walk.md`: 포인터로 걷기, `<ctype.h>`(0이 아닌 값, 대입해야 바뀜), `'0'` 빼기, `getchar`와 `int`, `EOF` |
| `c12-quiz-walk` | 퀴즈 (5문항 세트) | `c12-lesson-walk` | 템플릿 8개: `c12-q-getchar-mark`, `c12-q-walk-pointer`, `c12-q-walk-fill`, `c12-q-mirror-bug`, `c12-q-ctype-trace`, `c12-q-ctype-rule`, `c12-q-ctype-fill`, `c12-q-digit-sum-bug` |
| `c12-mission-case` | 미션 | `c12-quiz-walk` | `c12-m-case`: 이름의 첫 글자와 `-` 다음 글자만 대문자로 고치기. 조건: `void tidy(char *name)`. 시작 코드는 첫 글자만 고친다 |
| `c12-boss-node` | 보스 | `c12-mission-count`, `c12-mission-case` | `c12-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c12.char-array` | `c12-q-cut` (출력 예측), `c12-q-missing-null-bug` (버그 찾기), `c12-q-newline-bug` (버그 찾기), `c12-q-null-rule` (객관식), `c12-q-terminate-fill` (빈칸 채우기) | 5 | `c12-m-boss-song`, `c12-m-count` |
| `c12.literal` | `c12-q-literal-pointer` (출력 예측), `c12-q-literal-rule` (객관식), `c12-q-names` (출력 예측) | 3 | 없음 |
| `c12.read` | `c12-q-getchar-mark` (출력 예측), `c12-q-newline-bug` (버그 찾기), `c12-q-read-rule` (객관식), `c12-q-scanf-split` (출력 예측) | 4 | `c12-m-boss-song`, `c12-m-case`, `c12-m-count` |
| `c12.walk` | `c12-q-ctype-trace` (출력 예측), `c12-q-digit-sum-bug` (버그 찾기), `c12-q-getchar-mark` (출력 예측), `c12-q-mirror-bug` (버그 찾기), `c12-q-walk-fill` (빈칸 채우기), `c12-q-walk-pointer` (출력 예측) | 6 | `c12-m-boss-song`, `c12-m-case` |
| `c12.ctype` | `c12-q-ctype-fill` (빈칸 채우기), `c12-q-ctype-rule` (객관식), `c12-q-ctype-trace` (출력 예측), `c12-q-digit-sum-bug` (버그 찾기) | 4 | `c12-m-boss-song`, `c12-m-case` |

### 보스

- `c12-boss` 무종가객(無終歌客): hp 160, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 18개 전부
- 필살기 미션 `c12-m-boss-song`(보스 전용): 낱말에서 영문자만 골라 소문자로, 숨의 길이까지 옮기고 노래 수를 센다. 시작 코드는 널 문자를 붙이지 않아 앞 노래의 꼬리가 나온다. 조건: `int sing(char *to, const char *from, int breath)`를 정의한다
- 보상: 칭호 "노래를 끝맺은 자" (외형 없음)

## 13장 문자열 함수 (`c13`)

### 개념

| ID | 이름 |
|---|---|
| `c13.length` | strlen과 size_t |
| `c13.compare` | strcmp로 견주기 |
| `c13.copy` | 복사와 버퍼 크기 |
| `c13.concat` | 이어 붙이기 |
| `c13.parse` | 문자열을 수로 바꾸기 |

### 노드 그래프

```mermaid
flowchart TD
  P["c12-boss-node<br/>12장 보스"]
  N1["c13-lesson-compare<br/>레슨: 길이와 비교"]
  N2["c13-quiz-compare<br/>퀴즈: 길이와 비교 연습"]
  N3["c13-mission-roster<br/>미션: 명부에서 이름 찾기"]
  N4["c13-lesson-copy<br/>레슨: 그릇의 크기"]
  N5["c13-lesson-parse<br/>레슨: 글에서 수 꺼내기"]
  N6["c13-quiz-copy<br/>퀴즈: 복사와 변환 연습"]
  N7["c13-mission-command<br/>미션: 한 줄 명령 풀이하기"]
  N8["c13-boss-node<br/>보스: 범람마"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N2 --> N4
  N4 --> N5
  N5 --> N6
  N6 --> N7
  N3 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c13-lesson-compare` | 레슨 | `c12-boss-node` | `lessons/01-compare.md`: `strlen`과 바이트 수, 부호 없는 `size_t`의 뺄셈 함정, `strcmp`의 0·음수·양수와 사전 순서, `strcspn`으로 개행 지우기 |
| `c13-quiz-compare` | 퀴즈 (5문항 세트) | `c13-lesson-compare` | 템플릿 8개: `c13-q-length-size`, `c13-q-length-cut`, `c13-q-length-rule`, `c13-q-last-fill`, `c13-q-compare-rule`, `c13-q-compare-fill`, `c13-q-compare-bug`, `c13-q-dictionary` |
| `c13-mission-roster` | 미션 | `c13-quiz-compare` | `c13-m-roster`: 사전에서 맨 앞 이름과 가장 긴 이름을 찍고, 이름을 받아 내공이나 `없음`을 출력하기. 시작 코드에는 찾는 부분이 비어 있다 |
| `c13-lesson-copy` | 레슨 | `c13-quiz-compare` | `lessons/02-copy.md`: `strcpy`와 `strcat`에 필요한 칸 수(널 문자 포함), `snprintf`의 잘림과 돌아온 값, 함수에 크기를 함께 넘기기, `gets`와 `strncpy`는 글로만 |
| `c13-lesson-parse` | 레슨 | `c13-lesson-copy` | `lessons/03-parse.md`: `strtol`의 진수와 멈춘 자리, `atoi`를 쓰지 않는 까닭(글로만), `sscanf`가 돌려주는 개수, `fgets`로 읽고 나서 풀이하기 |
| `c13-quiz-copy` | 퀴즈 (5문항 세트) | `c13-lesson-parse` | 템플릿 10개: `c13-q-copy-rule`, `c13-q-copy-cut`, `c13-q-size-fill`, `c13-q-fit-bug`, `c13-q-concat-trace`, `c13-q-concat-rule`, `c13-q-concat-bug`, `c13-q-parse-trace`, `c13-q-parse-rule`, `c13-q-parse-fill` |
| `c13-mission-command` | 미션 | `c13-quiz-copy` | `c13-m-command`: `put`, `take`, `show` 한 줄 명령과 모르는 명령 풀이하기. 시작 코드는 `sscanf`가 돌려준 개수를 버려 틀린 줄에서 앞줄의 수를 다시 쓴다 |
| `c13-boss-node` | 보스 | `c13-mission-roster`, `c13-mission-command` | `c13-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c13.length` | `c13-q-concat-trace` (출력 예측), `c13-q-fit-bug` (버그 찾기), `c13-q-last-fill` (빈칸 채우기), `c13-q-length-cut` (출력 예측), `c13-q-length-rule` (객관식), `c13-q-length-size` (출력 예측), `c13-q-size-fill` (빈칸 채우기) | 7 | `c13-m-boss-flood`, `c13-m-roster` |
| `c13.compare` | `c13-q-compare-bug` (버그 찾기), `c13-q-compare-fill` (빈칸 채우기), `c13-q-compare-rule` (객관식), `c13-q-dictionary` (출력 예측) | 4 | `c13-m-boss-flood`, `c13-m-command`, `c13-m-roster` |
| `c13.copy` | `c13-q-concat-bug` (버그 찾기), `c13-q-copy-cut` (출력 예측), `c13-q-copy-rule` (객관식), `c13-q-fit-bug` (버그 찾기), `c13-q-size-fill` (빈칸 채우기) | 5 | `c13-m-boss-flood` |
| `c13.concat` | `c13-q-concat-bug` (버그 찾기), `c13-q-concat-rule` (객관식), `c13-q-concat-trace` (출력 예측) | 3 | `c13-m-boss-flood` |
| `c13.parse` | `c13-q-parse-fill` (빈칸 채우기), `c13-q-parse-rule` (객관식), `c13-q-parse-trace` (출력 예측) | 3 | `c13-m-command` |

### 보스

- `c13-boss` 범람마(氾濫魔): hp 170, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 18개 전부
- 필살기 미션 `c13-m-boss-flood`(보스 전용): 16칸 그릇에 낱말을 `-`로 이어 담고, 넘칠 낱말은 막고, `.`이면 비운다. 시작 코드는 크기를 보지 않고 `strcat`으로 붓는다
- 보상: 칭호 "그릇을 잰 자" (외형 없음)

## 14장 변수의 수명과 재귀 (`c14`)

### 개념

| ID | 이름 |
|---|---|
| `c14.storage` | 저장 기간 |
| `c14.static` | static 지역 변수 |
| `c14.global` | 전역 변수 |
| `c14.recursion` | 재귀 |
| `c14.stack` | 호출 스택과 끝나는 조건 |

### 노드 그래프

```mermaid
flowchart TD
  P["c13-boss-node<br/>13장 보스"]
  N1["c14-lesson-lifetime<br/>레슨: 사라지는 변수"]
  N2["c14-quiz-lifetime<br/>퀴즈: 수명 연습"]
  N3["c14-mission-record<br/>미션: 기억하는 함수"]
  N4["c14-lesson-recursion<br/>레슨: 자기를 부르는 함수"]
  N5["c14-lesson-stack<br/>레슨: 쌓이는 호출"]
  N6["c14-quiz-recursion<br/>퀴즈: 재귀 연습"]
  N7["c14-mission-hanoi<br/>미션: 기억판 옮기기"]
  N8["c14-boss-node<br/>보스: 중경마"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N2 --> N4
  N4 --> N5
  N5 --> N6
  N6 --> N7
  N3 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c14-lesson-lifetime` | 레슨 | `c13-boss-node` | `lessons/01-lifetime.md`: 저장 기간, 블록과 함께 사라지는 변수와 그 주소, `static` 지역 변수(한 번만 초기화, 0에서 시작), 전역 변수와 아껴 쓰는 까닭, 이름 가리기 |
| `c14-quiz-lifetime` | 퀴즈 (5문항 세트) | `c14-lesson-lifetime` | 템플릿 9개: `c14-q-storage-rule`, `c14-q-ticket-trace`, `c14-q-static-auto`, `c14-q-static-rule`, `c14-q-static-fill`, `c14-q-global-trace`, `c14-q-global-rule`, `c14-q-reset-bug`, `c14-q-hidden-global-bug` |
| `c14-mission-record` | 미션 | `c14-quiz-lifetime` | `c14-m-record`: `int ticket(void)`와 `int record(int score)`가 앞의 값을 스스로 기억하게 하기. 첫 점수가 음수인 경우와 같은 점수를 덮는다 |
| `c14-lesson-recursion` | 레슨 | `c14-quiz-lifetime` | `lessons/02-recursion.md`: 재귀, 끝나는 조건과 작아지는 문제, 호출 뒤의 줄이 거꾸로 실행되는 것, 값을 모아 돌아오기, 반복문과의 비교 |
| `c14-lesson-stack` | 레슨 | `c14-lesson-recursion` | `lessons/03-stack.md`: 호출마다 따로 생기는 지역 변수, 호출 스택, 스택 오버플로(조건을 건너뛰는 경우), 호출 횟수가 빠르게 느는 재귀 |
| `c14-quiz-recursion` | 퀴즈 (5문항 세트) | `c14-lesson-stack` | 템플릿 10개: `c14-q-stairs-trace`, `c14-q-value-trace`, `c14-q-base-rule`, `c14-q-stop-fill`, `c14-q-combine-fill`, `c14-q-skip-base-bug`, `c14-q-digits-bug`, `c14-q-frames-trace`, `c14-q-calls-trace`, `c14-q-stack-rule` |
| `c14-mission-hanoi` | 미션 | `c14-quiz-recursion` | `c14-m-hanoi`: 하노이 탑. `void carry(int count, char from, char to, char via)`를 재귀로 만들고 횟수를 전역 변수로 센다 |
| `c14-boss-node` | 보스 | `c14-mission-record`, `c14-mission-hanoi` | `c14-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c14.storage` | `c14-q-reset-bug` (버그 찾기), `c14-q-static-auto` (출력 예측), `c14-q-static-fill` (빈칸 채우기), `c14-q-storage-rule` (객관식) | 4 | `c14-m-record` |
| `c14.static` | `c14-q-reset-bug` (버그 찾기), `c14-q-static-auto` (출력 예측), `c14-q-static-fill` (빈칸 채우기), `c14-q-static-rule` (객관식), `c14-q-ticket-trace` (출력 예측) | 5 | `c14-m-record` |
| `c14.global` | `c14-q-calls-trace` (출력 예측), `c14-q-global-rule` (객관식), `c14-q-global-trace` (출력 예측), `c14-q-hidden-global-bug` (버그 찾기) | 4 | `c14-m-hanoi` |
| `c14.recursion` | `c14-q-base-rule` (객관식), `c14-q-combine-fill` (빈칸 채우기), `c14-q-digits-bug` (버그 찾기), `c14-q-skip-base-bug` (버그 찾기), `c14-q-stairs-trace` (출력 예측), `c14-q-stop-fill` (빈칸 채우기), `c14-q-value-trace` (출력 예측) | 7 | `c14-m-boss-mirror`, `c14-m-hanoi` |
| `c14.stack` | `c14-q-base-rule` (객관식), `c14-q-calls-trace` (출력 예측), `c14-q-frames-trace` (출력 예측), `c14-q-skip-base-bug` (버그 찾기), `c14-q-stack-rule` (객관식), `c14-q-stairs-trace` (출력 예측) | 6 | `c14-m-boss-mirror` |

### 보스

- `c14-boss` 중경마(重鏡魔): hp 170, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 19개 전부
- 필살기 미션 `c14-m-boss-mirror`(보스 전용): 두 변이 주어진 거울을 정사각형으로 잘라 가며 마지막 조각을 찾는다(최대공약수). 시작 코드는 끝나는 조건이 비틀려 멈추지 않는다. 조건: `int shatter(int big, int small, int *last)`를 재귀로 만든다
- 보상: 칭호 "거울을 닫은 자" (외형 없음)

## 15장 구조체 (`c15`)

### 개념

| ID | 이름 |
|---|---|
| `c15.define` | 구조체 정의와 멤버 |
| `c15.arrow` | 화살표 연산자 |
| `c15.copy` | 대입과 함수에 넘기기 |
| `c15.array` | 구조체 배열 |
| `c15.typedef` | typedef |

### 노드 그래프

```mermaid
flowchart TD
  P["c14-boss-node<br/>14장 보스"]
  N1["c15-lesson-struct<br/>레슨: 값을 하나로 묶기"]
  N2["c15-lesson-arrow<br/>레슨: 주소로 건네기"]
  N3["c15-quiz-struct<br/>퀴즈: 구조체 연습"]
  N4["c15-mission-duel<br/>미션: 비무 기록"]
  N5["c15-lesson-array<br/>레슨: 명부 만들기"]
  N6["c15-quiz-array<br/>퀴즈: 명부 연습"]
  N7["c15-mission-roster<br/>미션: 내공 순서로 세우기"]
  N8["c15-boss-node<br/>보스: 봉합사"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N3 --> N4
  N3 --> N5
  N5 --> N6
  N6 --> N7
  N4 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c15-lesson-struct` | 레슨 | `c14-boss-node` | `lessons/01-struct.md`: 구조체 정의와 멤버, 점, 초기화(`{0}`과 지정 초기화), 통째로 대입하면 사본, `==`로 견줄 수 없는 것 |
| `c15-lesson-arrow` | 레슨 | `c15-lesson-struct` | `lessons/02-arrow.md`: 함수에 넘기면 사본이 가는 것, 주소로 넘기고 `->`로 고치기, `const struct`로 읽기만 하기, 구조체 돌려주기 |
| `c15-quiz-struct` | 퀴즈 (5문항 세트) | `c15-lesson-arrow` | 템플릿 10개: `c15-q-define-rule`, `c15-q-member-trace`, `c15-q-member-fill`, `c15-q-copy-trace`, `c15-q-copy-rule`, `c15-q-lost-change-bug`, `c15-q-arrow-rule`, `c15-q-arrow-trace`, `c15-q-arrow-fill`, `c15-q-return-trace` |
| `c15-mission-duel` | 미션 | `c15-quiz-struct` | `c15-m-duel`: 두 사람이 번갈아 공격해 체력이 0이 될 때까지 적기. 조건: `void strike(const struct Fighter *from, struct Fighter *to)`. 시작 코드는 사본을 때린다 |
| `c15-lesson-array` | 레슨 | `c15-quiz-struct` | `lessons/03-array.md`: 구조체 배열, 자리 바꾸기, 칸의 사본과 칸의 주소, 포인터로 걷기, `typedef`, 구조체 안의 구조체 |
| `c15-quiz-array` | 퀴즈 (5문항 세트) | `c15-lesson-array` | 템플릿 8개: `c15-q-array-trace`, `c15-q-array-fill`, `c15-q-walk-trace`, `c15-q-best-bug`, `c15-q-copy-target-bug`, `c15-q-typedef-rule`, `c15-q-typedef-fill`, `c15-q-typedef-trace` |
| `c15-mission-roster` | 미션 | `c15-quiz-array` | `c15-m-roster`: 내공과 이름으로 명부를 정렬하고 평균보다 낮은 사람에게 표시하기. 시작 코드는 자리를 바꿀 때 내공만 옮긴다 |
| `c15-boss-node` | 보스 | `c15-mission-duel`, `c15-mission-roster` | `c15-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c15.define` | `c15-q-define-rule` (객관식), `c15-q-member-fill` (빈칸 채우기), `c15-q-member-trace` (출력 예측), `c15-q-return-trace` (출력 예측) | 4 | `c15-m-duel` |
| `c15.arrow` | `c15-q-arrow-fill` (빈칸 채우기), `c15-q-arrow-rule` (객관식), `c15-q-arrow-trace` (출력 예측), `c15-q-walk-trace` (출력 예측) | 4 | `c15-m-boss-stitch`, `c15-m-duel` |
| `c15.copy` | `c15-q-copy-rule` (객관식), `c15-q-copy-target-bug` (버그 찾기), `c15-q-copy-trace` (출력 예측), `c15-q-lost-change-bug` (버그 찾기), `c15-q-return-trace` (출력 예측), `c15-q-typedef-trace` (출력 예측) | 6 | `c15-m-boss-stitch`, `c15-m-roster` |
| `c15.array` | `c15-q-array-fill` (빈칸 채우기), `c15-q-array-trace` (출력 예측), `c15-q-best-bug` (버그 찾기), `c15-q-copy-target-bug` (버그 찾기), `c15-q-walk-trace` (출력 예측) | 5 | `c15-m-boss-stitch`, `c15-m-roster` |
| `c15.typedef` | `c15-q-typedef-fill` (빈칸 채우기), `c15-q-typedef-rule` (객관식), `c15-q-typedef-trace` (출력 예측) | 3 | 없음 |

### 보스

- `c15-boss` 봉합사(縫合師): hp 180, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 18개 전부
- 필살기 미션 `c15-m-boss-stitch`(보스 전용): 부품을 들이고 쓰는 장부. 시작 코드는 사본만 고쳐 개수가 그대로다. 조건: `struct Part *find(struct Part *parts, int count, const char *name)`을 정의한다
- 보상: 칭호 "조각을 맞춘 자" (외형 없음)

## 16장 열거형과 공용체 (`c16`)

### 개념

| ID | 이름 |
|---|---|
| `c16.enum` | 열거형 |
| `c16.union` | 공용체 |
| `c16.layout` | 정렬과 빈칸 |
| `c16.bit-field` | 비트 필드 |

### 노드 그래프

```mermaid
flowchart TD
  P["c15-boss-node<br/>15장 보스"]
  N1["c16-lesson-enum<br/>레슨: 이름 붙은 선택지"]
  N2["c16-lesson-union<br/>레슨: 한 자리의 두 값"]
  N3["c16-quiz-union<br/>퀴즈: 선택지와 꼬리표"]
  N4["c16-mission-gate<br/>미션: 문지기 기계"]
  N5["c16-lesson-layout<br/>레슨: 빈칸과 비트"]
  N6["c16-quiz-layout<br/>퀴즈: 빈칸과 비트 연습"]
  N7["c16-mission-memo<br/>미션: 작은 기억패"]
  N8["c16-boss-node<br/>보스: 쌍혼자"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N3 --> N4
  N3 --> N5
  N5 --> N6
  N6 --> N7
  N4 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c16-lesson-enum` | 레슨 | `c15-boss-node` | `lessons/01-enum.md`: 열거형의 이름과 값, 상수라서 대입할 수 없는 것, `switch`와 `default`를 쓰지 않는 까닭, 이름 없는 값 |
| `c16-lesson-union` | 레슨 | `c16-lesson-enum` | `lessons/02-union.md`: 공용체의 크기, 덮어쓰기, 열거형 꼬리표와 묶기, 넣을 때와 읽을 때 지킬 것, 구조체와 고르기 |
| `c16-quiz-union` | 퀴즈 (5문항 세트) | `c16-lesson-union` | 템플릿 10개: `c16-q-enum-rule`, `c16-q-enum-trace`, `c16-q-enum-turn`, `c16-q-enum-fill`, `c16-q-enum-bug`, `c16-q-union-rule`, `c16-q-union-trace`, `c16-q-tag-trace`, `c16-q-tag-fill`, `c16-q-tag-bug` |
| `c16-mission-gate` | 미션 | `c16-quiz-union` | `c16-m-gate`: 닫힘, 열림, 잠김을 오가는 상태 기계. 안 되는 명령과 모르는 명령을 막는다. 조건: `enum`을 쓴다. 시작 코드는 문을 열 줄만 안다 |
| `c16-lesson-layout` | 레슨 | `c16-quiz-union` | `lessons/03-layout.md`: 정렬과 빈칸, 멤버의 차례와 크기, `sizeof`로 묻기, 비트 필드의 범위와 넘친 값, 비트 필드에는 주소가 없는 것 |
| `c16-quiz-layout` | 퀴즈 (5문항 세트) | `c16-lesson-layout` | 템플릿 8개: `c16-q-layout-rule`, `c16-q-layout-size`, `c16-q-layout-order`, `c16-q-layout-bug`, `c16-q-bits-trace`, `c16-q-bits-rule`, `c16-q-bits-fill`, `c16-q-bits-bug` |
| `c16-mission-memo` | 미션 | `c16-quiz-layout` | `c16-m-memo`: 비트 필드 세 개로 한 칸을 4바이트에 담고, 담기 전에 범위를 검사하기. 조건: 비트 필드와 `sizeof`를 쓴다. 시작 코드는 비트를 나누지 않아 한 칸이 12바이트다 |
| `c16-boss-node` | 보스 | `c16-mission-gate`, `c16-mission-memo` | `c16-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c16.enum` | `c16-q-enum-bug` (버그 찾기), `c16-q-enum-fill` (빈칸 채우기), `c16-q-enum-rule` (객관식), `c16-q-enum-trace` (출력 예측), `c16-q-enum-turn` (출력 예측), `c16-q-tag-fill` (빈칸 채우기), `c16-q-tag-trace` (출력 예측) | 7 | `c16-m-boss-souls`, `c16-m-gate` |
| `c16.union` | `c16-q-tag-bug` (버그 찾기), `c16-q-tag-fill` (빈칸 채우기), `c16-q-tag-trace` (출력 예측), `c16-q-union-rule` (객관식), `c16-q-union-trace` (출력 예측) | 5 | `c16-m-boss-souls` |
| `c16.layout` | `c16-q-layout-bug` (버그 찾기), `c16-q-layout-order` (출력 예측), `c16-q-layout-rule` (객관식), `c16-q-layout-size` (출력 예측) | 4 | `c16-m-memo` |
| `c16.bit-field` | `c16-q-bits-bug` (버그 찾기), `c16-q-bits-fill` (빈칸 채우기), `c16-q-bits-rule` (객관식), `c16-q-bits-trace` (출력 예측) | 4 | `c16-m-memo` |

### 보스

- `c16-boss` 쌍혼자(雙魂者): hp 180, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 18개 전부
- 필살기 미션 `c16-m-boss-souls`(보스 전용): 정수, 실수, 글을 한 배열에 담고 꼬리표를 보고 바르게 읽는다. 시작 코드는 꼬리표 없이 모두 정수로 읽는다. 조건: `enum`과 `union`을 쓴다
- 보상: 칭호 "두 혼을 가른 자" (외형 없음)

## 17장 동적 메모리 (`c17`)

### 개념

| ID | 이름 |
|---|---|
| `c17.malloc` | 할당과 크기 |
| `c17.failure` | 할당 실패 |
| `c17.free` | 해제와 누수 |
| `c17.realloc` | 크기 바꾸기 |
| `c17.dangling` | 해제한 뒤의 포인터 |

### 노드 그래프

```mermaid
flowchart TD
  P["c16-boss-node<br/>16장 보스"]
  N1["c17-lesson-malloc<br/>레슨: 빌려 쓰는 메모리"]
  N2["c17-lesson-free<br/>레슨: 돌려주기"]
  N3["c17-quiz-free<br/>퀴즈: 빌리고 돌려주기"]
  N4["c17-mission-fit<br/>미션: 꼭 맞는 칸"]
  N5["c17-lesson-realloc<br/>레슨: 자라는 배열"]
  N6["c17-quiz-realloc<br/>퀴즈: 자라는 배열 연습"]
  N7["c17-mission-grow<br/>미션: 끝을 모르는 장부"]
  N8["c17-boss-node<br/>보스: 차용귀"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N3 --> N4
  N3 --> N5
  N5 --> N6
  N6 --> N7
  N4 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c17-lesson-malloc` | 레슨 | `c16-boss-node` | `lessons/01-malloc.md`: 개수를 실행해야 알 때 빌리는 까닭, `malloc`과 바이트 수, `NULL` 확인, 초기화되지 않은 메모리와 `calloc` |
| `c17-lesson-free` | 레슨 | `c17-lesson-malloc` | `lessons/02-free.md`: `free`와 누수, 돌려준 뒤의 포인터와 `NULL`, 두 번 해제, 빌린 주소를 잃는 경우, 함수가 빌려 돌려줄 때 누가 돌려주는지 |
| `c17-quiz-free` | 퀴즈 (5문항 세트) | `c17-lesson-free` | 템플릿 10개: `c17-q-malloc-rule`, `c17-q-size-trace`, `c17-q-size-fill`, `c17-q-fill-trace`, `c17-q-fail-rule`, `c17-q-fail-trace`, `c17-q-fail-fill`, `c17-q-free-rule`, `c17-q-leak-bug`, `c17-q-dangling-rule` |
| `c17-mission-fit` | 미션 | `c17-quiz-free` | `c17-m-fit`: 개수를 읽어 꼭 그만큼 빌리고 평균보다 큰 수 세기. 조건: `malloc`이나 `calloc`을 쓰고 모두 돌려준다. 시작 코드는 빈 배열에 담는다 |
| `c17-lesson-realloc` | 레슨 | `c17-quiz-free` | `lessons/03-realloc.md`: 두 배로 늘리기, `realloc`을 새 변수로 받는 까닭, 글을 꼭 맞게 담기(`copyText`), 구조체 안의 포인터와 돌려주는 차례 |
| `c17-quiz-realloc` | 퀴즈 (5문항 세트) | `c17-lesson-realloc` | 템플릿 8개: `c17-q-realloc-rule`, `c17-q-grow-trace`, `c17-q-grow-fill`, `c17-q-grow-bug`, `c17-q-old-bug`, `c17-q-text-trace`, `c17-q-text-bug`, `c17-q-order-fill` |
| `c17-mission-grow` | 미션 | `c17-quiz-realloc` | `c17-m-grow`: 끝을 모르는 입력을 두 배씩 늘리며 담기. 조건: `int *grow(int *cells, int cap)`과 `realloc`을 쓰고 모두 돌려준다. 시작 코드는 옛 배열을 잃는다 |
| `c17-boss-node` | 보스 | `c17-mission-fit`, `c17-mission-grow` | `c17-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c17.malloc` | `c17-q-fill-trace` (출력 예측), `c17-q-malloc-rule` (객관식), `c17-q-size-fill` (빈칸 채우기), `c17-q-size-trace` (출력 예측), `c17-q-text-bug` (버그 찾기), `c17-q-text-trace` (출력 예측) | 6 | `c17-m-boss-debt`, `c17-m-fit` |
| `c17.failure` | `c17-q-fail-fill` (빈칸 채우기), `c17-q-fail-rule` (객관식), `c17-q-fail-trace` (출력 예측) | 3 | `c17-m-fit` |
| `c17.free` | `c17-q-fail-trace` (출력 예측), `c17-q-fill-trace` (출력 예측), `c17-q-free-rule` (객관식), `c17-q-leak-bug` (버그 찾기), `c17-q-order-fill` (빈칸 채우기) | 5 | `c17-m-boss-debt`, `c17-m-fit`, `c17-m-grow` |
| `c17.realloc` | `c17-q-grow-bug` (버그 찾기), `c17-q-grow-fill` (빈칸 채우기), `c17-q-grow-trace` (출력 예측), `c17-q-old-bug` (버그 찾기), `c17-q-realloc-rule` (객관식) | 5 | `c17-m-grow` |
| `c17.dangling` | `c17-q-dangling-rule` (객관식), `c17-q-old-bug` (버그 찾기), `c17-q-order-fill` (빈칸 채우기) | 3 | `c17-m-boss-debt` |

### 보스

- `c17-boss` 차용귀(借用鬼): hp 180, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 18개 전부
- 필살기 미션 `c17-m-boss-debt`(보스 전용): 빌린 이름을 장부에 적고 갚으면 지운다. 시작 코드는 입력 배열의 주소만 적어 모든 이름이 마지막 이름으로 바뀐다. 조건: `char *copyText(const char *text)`로 사본을 만들고 모두 돌려준다
- 보상: 칭호 "빌린 것을 갚은 자" (외형 없음)

## 18장 함수 포인터 (`c18`)

### 개념

| ID | 이름 |
|---|---|
| `c18.declare` | 함수 포인터 |
| `c18.callback` | 함수 넘기기와 함수표 |
| `c18.void-ptr` | void 포인터 |
| `c18.qsort` | qsort와 비교 함수 |

### 노드 그래프

```mermaid
flowchart TD
  P["c17-boss-node<br/>17장 보스"]
  N1["c18-lesson-declare<br/>레슨: 함수를 가리키기"]
  N2["c18-lesson-callback<br/>레슨: 함수를 넘기고 고르기"]
  N3["c18-quiz-callback<br/>퀴즈: 함수 포인터 연습"]
  N4["c18-mission-moves<br/>미션: 초식표"]
  N5["c18-lesson-qsort<br/>레슨: qsort로 줄 세우기"]
  N6["c18-quiz-qsort<br/>퀴즈: 비교 함수 연습"]
  N7["c18-mission-ranks<br/>미션: 두 기준으로 세우기"]
  N8["c18-boss-node<br/>보스: 괴뢰사"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N3 --> N4
  N3 --> N5
  N5 --> N6
  N6 --> N7
  N4 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c18-lesson-declare` | 레슨 | `c17-boss-node` | `lessons/01-declare.md`: 함수의 주소, 선언을 읽는 법과 괄호, 담을 때와 부를 때, 형이 같은 함수만 담는 것, `NULL`, `typedef` |
| `c18-lesson-callback` | 레슨 | `c18-lesson-declare` | `lessons/02-callback.md`: 함수를 매개변수로 받기(콜백), 글자와 함수를 묶은 함수표, 함수 포인터의 배열과 열거형의 차례 |
| `c18-quiz-callback` | 퀴즈 (5문항 세트) | `c18-lesson-callback` | 템플릿 10개: `c18-q-declare-rule`, `c18-q-call-trace`, `c18-q-declare-fill`, `c18-q-null-rule`, `c18-q-total-trace`, `c18-q-pass-fill`, `c18-q-table-trace`, `c18-q-table-bug`, `c18-q-callback-bug`, `c18-q-member-fill` |
| `c18-mission-moves` | 미션 | `c18-quiz-callback` | `c18-m-moves`: 글자마다 다른 초식을 표에서 찾아 부르기. 조건: 함수 포인터로 부른다. 시작 코드는 무엇을 들어도 더하기만 한다 |
| `c18-lesson-qsort` | 레슨 | `c18-quiz-callback` | `lessons/03-qsort.md`: `qsort`의 인자 넷, `void` 포인터, 비교 함수의 약속과 빼기의 오버플로, 같은 원소의 차례, 두 기준으로 정렬하기 |
| `c18-quiz-qsort` | 퀴즈 (5문항 세트) | `c18-lesson-qsort` | 템플릿 8개: `c18-q-void-rule`, `c18-q-void-trace`, `c18-q-void-fill`, `c18-q-cmp-rule`, `c18-q-cmp-fill`, `c18-q-sort-trace`, `c18-q-size-bug`, `c18-q-key-bug` |
| `c18-mission-ranks` | 미션 | `c18-quiz-qsort` | `c18-m-ranks`: 공은 큰 순, 이름은 사전 순으로 명단 세우기. 조건: `qsort`를 쓴다. 시작 코드는 빼기로만 견주어 오버플로가 난다 |
| `c18-boss-node` | 보스 | `c18-mission-moves`, `c18-mission-ranks` | `c18-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c18.declare` | `c18-q-call-trace` (출력 예측), `c18-q-declare-fill` (빈칸 채우기), `c18-q-declare-rule` (객관식), `c18-q-null-rule` (객관식) | 4 | `c18-m-moves` |
| `c18.callback` | `c18-q-callback-bug` (버그 찾기), `c18-q-member-fill` (빈칸 채우기), `c18-q-pass-fill` (빈칸 채우기), `c18-q-table-bug` (버그 찾기), `c18-q-table-trace` (출력 예측), `c18-q-total-trace` (출력 예측) | 6 | `c18-m-boss-puppet`, `c18-m-moves` |
| `c18.void-ptr` | `c18-q-size-bug` (버그 찾기), `c18-q-void-fill` (빈칸 채우기), `c18-q-void-rule` (객관식), `c18-q-void-trace` (출력 예측) | 4 | `c18-m-ranks` |
| `c18.qsort` | `c18-q-cmp-fill` (빈칸 채우기), `c18-q-cmp-rule` (객관식), `c18-q-key-bug` (버그 찾기), `c18-q-size-bug` (버그 찾기), `c18-q-sort-trace` (출력 예측), `c18-q-void-fill` (빈칸 채우기) | 6 | `c18-m-boss-puppet`, `c18-m-ranks` |

### 보스

- `c18-boss` 괴뢰사(傀儡師): hp 190, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 18개 전부
- 필살기 미션 `c18-m-boss-puppet`(보스 전용): 명령의 이름으로 함수를 찾아 배열을 정렬하고 바꾼다. 시작 코드는 이름과 함수의 차례가 어긋나 있고 명령 두 개가 빠져 있다. 조건: 함수 포인터와 `qsort`를 쓴다
- 보상: 칭호 "남의 손을 거둔 자" (외형 없음)

## 19장 연결 리스트 (`c19`)

### 개념

| ID | 이름 |
|---|---|
| `c19.node` | 노드와 머리 |
| `c19.traverse` | 따라가기 |
| `c19.insert` | 노드 넣기 |
| `c19.remove` | 노드 빼기와 해제 |
| `c19.stack-queue` | 스택과 큐 |

### 노드 그래프

```mermaid
flowchart TD
  P["c18-boss-node<br/>18장 보스"]
  N1["c19-lesson-node<br/>레슨: 다음을 가리키기"]
  N2["c19-lesson-insert<br/>레슨: 노드를 빌려 잇기"]
  N3["c19-quiz-insert<br/>퀴즈: 잇고 따라가기"]
  N4["c19-mission-line<br/>미션: 층별로 줄 세우기"]
  N5["c19-lesson-remove<br/>레슨: 빼기, 스택과 큐"]
  N6["c19-quiz-remove<br/>퀴즈: 빼고 돌려주기"]
  N7["c19-mission-undo<br/>미션: 되돌리는 기록"]
  N8["c19-boss-node<br/>보스: 등롱행자"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N3 --> N4
  N3 --> N5
  N5 --> N6
  N6 --> N7
  N4 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c19-lesson-node` | 레슨 | `c18-boss-node` | `lessons/01-node.md`: 자기와 같은 형을 가리키는 멤버, 머리와 끝, 따라가기와 반복 조건, 배열과의 차이 |
| `c19-lesson-insert` | 레슨 | `c19-lesson-node` | `lessons/02-insert.md`: 노드를 빌려 맨 앞에 넣기, 새 머리를 돌려주는 방법과 `struct Node **`, 맨 뒤와 가운데, 모두 돌려주기 |
| `c19-quiz-insert` | 퀴즈 (5문항 세트) | `c19-lesson-insert` | 템플릿 10개: `c19-q-node-rule`, `c19-q-link-trace`, `c19-q-next-fill`, `c19-q-walk-fill`, `c19-q-until-trace`, `c19-q-walk-bug`, `c19-q-insert-rule`, `c19-q-push-trace`, `c19-q-push-fill`, `c19-q-append-bug` |
| `c19-mission-line` | 미션 | `c19-quiz-insert` | `c19-m-line`: 층이 낮은 순으로 끼워 넣기, 같은 층은 온 차례. 조건: 노드를 빌려 `next`로 잇고 모두 돌려준다. 시작 코드는 무조건 맨 앞에 넣는다 |
| `c19-lesson-remove` | 레슨 | `c19-quiz-insert` | `lessons/03-remove.md`: 앞 노드를 기억하며 빼기(없을 때, 첫 노드, 그 밖), 스택, 꼬리를 둔 큐 |
| `c19-quiz-remove` | 퀴즈 (5문항 세트) | `c19-lesson-remove` | 템플릿 8개: `c19-q-free-rule`, `c19-q-remove-trace`, `c19-q-remove-fill`, `c19-q-remove-bug`, `c19-q-stack-rule`, `c19-q-stack-trace`, `c19-q-queue-trace`, `c19-q-queue-bug` |
| `c19-mission-undo` | 미션 | `c19-quiz-remove` | `c19-m-undo`: 움직이기 전의 층을 스택에 쌓아 몇 번이든 되돌리기. 조건: 노드를 빌려 잇고 모두 돌려준다. 시작 코드는 한 번만 되돌린다 |
| `c19-boss-node` | 보스 | `c19-mission-line`, `c19-mission-undo` | `c19-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c19.node` | `c19-q-link-trace` (출력 예측), `c19-q-next-fill` (빈칸 채우기), `c19-q-node-rule` (객관식) | 3 | `c19-m-line` |
| `c19.traverse` | `c19-q-append-bug` (버그 찾기), `c19-q-until-trace` (출력 예측), `c19-q-walk-bug` (버그 찾기), `c19-q-walk-fill` (빈칸 채우기) | 4 | `c19-m-boss-lanterns`, `c19-m-line` |
| `c19.insert` | `c19-q-append-bug` (버그 찾기), `c19-q-insert-rule` (객관식), `c19-q-push-fill` (빈칸 채우기), `c19-q-push-trace` (출력 예측) | 4 | `c19-m-boss-lanterns`, `c19-m-line`, `c19-m-undo` |
| `c19.remove` | `c19-q-free-rule` (객관식), `c19-q-remove-bug` (버그 찾기), `c19-q-remove-fill` (빈칸 채우기), `c19-q-remove-trace` (출력 예측) | 4 | `c19-m-boss-lanterns`, `c19-m-undo` |
| `c19.stack-queue` | `c19-q-queue-bug` (버그 찾기), `c19-q-queue-trace` (출력 예측), `c19-q-stack-rule` (객관식), `c19-q-stack-trace` (출력 예측) | 4 | `c19-m-undo` |

### 보스

- `c19-boss` 등롱행자(燈籠行者): hp 190, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 18개 전부
- 필살기 미션 `c19-m-boss-lanterns`(보스 전용): 등불을 앞뒤로 더하고, 빼고, 행렬을 뒤집는다. 시작 코드는 하나를 빼면서 그 뒤를 모두 잃는다. 조건: 노드를 빌려 `next`로 잇고 모두 돌려준다
- 보상: 칭호 "등불을 이은 자" (외형 없음)

## 20장 전처리기 (`c20`)

### 개념

| ID | 이름 |
|---|---|
| `c20.define` | 매크로 상수 |
| `c20.macro-fn` | 매크로 함수와 괄호 |
| `c20.conditional` | 조건부 컴파일 |
| `c20.include` | 헤더와 인클루드 가드 |
| `c20.assert` | assert |

### 노드 그래프

```mermaid
flowchart TD
  P["c19-boss-node<br/>19장 보스"]
  N1["c20-lesson-define<br/>레슨: 글을 바꿔 쓰는 단계"]
  N2["c20-lesson-choose<br/>레슨: 고르는 식과 assert"]
  N3["c20-quiz-macro<br/>퀴즈: 바뀐 글 읽기"]
  N4["c20-mission-charms<br/>미션: 괄호를 잃은 부적"]
  N5["c20-lesson-conditional<br/>레슨: 골라 컴파일하기"]
  N6["c20-quiz-conditional<br/>퀴즈: 고르고 감싸기"]
  N7["c20-mission-watch<br/>미션: 기록은 끄고 검사는 켜고"]
  N8["c20-boss-node<br/>보스: 대필귀"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N3 --> N4
  N3 --> N5
  N5 --> N6
  N6 --> N7
  N4 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c20-lesson-define` | 레슨 | `c19-boss-node` | `lessons/01-define.md`: 번역하기 전에 글이 바뀌는 것, `#define`과 낱말, 값이 아니라 글이라는 것, 매크로 함수와 괄호, 두 번 계산되는 인자 |
| `c20-lesson-choose` | 레슨 | `c20-lesson-define` | `lessons/02-choose.md`: 조건 연산자 `?:`와 `LARGER` 매크로, `assert`로 약속을 검사하고 `NDEBUG`로 끄기, 입력 검사에는 쓰지 않는 까닭 |
| `c20-quiz-macro` | 퀴즈 (5문항 세트) | `c20-lesson-choose` | 템플릿 13개: `c20-q-define-rule`, `c20-q-define-trace`, `c20-q-define-fill`, `c20-q-define-bug`, `c20-q-macro-rule`, `c20-q-macro-trace`, `c20-q-macro-fill`, `c20-q-macro-bug`, `c20-q-choose-trace`, `c20-q-twice-trace`, `c20-q-assert-rule`, `c20-q-assert-trace`, `c20-q-assert-fill` |
| `c20-mission-charms` | 미션 | `c20-quiz-macro` | `c20-m-charms`: 괄호를 잃은 매크로 세 개를 고치기. 조건: `SQUARE`, `GAP`, `HALF`를 쓰고 `main`의 세 식은 그대로 둔다. 시작 코드는 매크로에 괄호가 없다 |
| `c20-lesson-conditional` | 레슨 | `c20-quiz-macro` | `lessons/03-conditional.md`: `#if`, `#elif`, `#ifdef`로 골라 컴파일하기, `#include`가 글을 끼워 넣는 것, 인클루드 가드 |
| `c20-quiz-conditional` | 퀴즈 (5문항 세트) | `c20-lesson-conditional` | 템플릿 8개: `c20-q-cond-rule`, `c20-q-cond-trace`, `c20-q-cond-fill`, `c20-q-cond-bug`, `c20-q-guard-rule`, `c20-q-guard-trace`, `c20-q-guard-fill`, `c20-q-guard-bug` |
| `c20-mission-watch` | 미션 | `c20-quiz-conditional` | `c20-m-watch`: 중간 기록을 `#if`로 끄고 `average`의 약속을 `assert`로 검사하기. 시작 코드는 기록이 그대로 찍히고 0으로 나눈다 |
| `c20-boss-node` | 보스 | `c20-mission-charms`, `c20-mission-watch` | `c20-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c20.define` | `c20-q-define-bug` (버그 찾기), `c20-q-define-fill` (빈칸 채우기), `c20-q-define-rule` (객관식), `c20-q-define-trace` (출력 예측) | 4 | 없음 |
| `c20.macro-fn` | `c20-q-choose-trace` (출력 예측), `c20-q-macro-bug` (버그 찾기), `c20-q-macro-fill` (빈칸 채우기), `c20-q-macro-rule` (객관식), `c20-q-macro-trace` (출력 예측), `c20-q-twice-trace` (출력 예측) | 6 | `c20-m-boss-scribe`, `c20-m-charms` |
| `c20.conditional` | `c20-q-cond-bug` (버그 찾기), `c20-q-cond-fill` (빈칸 채우기), `c20-q-cond-rule` (객관식), `c20-q-cond-trace` (출력 예측) | 4 | `c20-m-watch` |
| `c20.include` | `c20-q-guard-bug` (버그 찾기), `c20-q-guard-fill` (빈칸 채우기), `c20-q-guard-rule` (객관식), `c20-q-guard-trace` (출력 예측) | 4 | `c20-m-boss-scribe` |
| `c20.assert` | `c20-q-assert-fill` (빈칸 채우기), `c20-q-assert-rule` (객관식), `c20-q-assert-trace` (출력 예측) | 3 | `c20-m-watch` |

### 보스

- `c20-boss` 대필귀(代筆鬼): hp 200, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 21개 전부
- 필살기 미션 `c20-m-boss-scribe`(보스 전용): 두 힘으로 피해를 계산하는 매크로를 헤더로 옮겨 고친다. 시작 코드는 매크로에 괄호가 없고 인자가 두 번 계산되며, 식이 덜 되어 있다. 조건: `LARGER`와 `HALF`를 `brush.h`에 두고 인클루드 가드로 감싼다
- 보상: 칭호 "글을 되읽은 자" (외형 없음)

## 21장 여러 파일로 나누기 (`c21`)

### 개념

| ID | 이름 |
|---|---|
| `c21.header` | 헤더 파일 |
| `c21.declare-define` | 선언과 정의 |
| `c21.extern` | extern 변수 |
| `c21.internal` | 파일 안에서만 쓰는 static |
| `c21.link` | 링크 오류 |

### 노드 그래프

```mermaid
flowchart TD
  P["c20-boss-node<br/>20장 보스"]
  N1["c21-lesson-split<br/>레슨: 헤더와 두 파일"]
  N2["c21-quiz-split<br/>퀴즈: 나누고 잇기"]
  N3["c21-mission-bell<br/>미션: 종지기에게 맡기기"]
  N4["c21-lesson-names<br/>레슨: 나누어 쓰는 이름"]
  N5["c21-lesson-link<br/>레슨: 링크 오류 읽기"]
  N6["c21-quiz-link<br/>퀴즈: 감추고 찾기"]
  N7["c21-mission-seam<br/>미션: 끊어진 이음매"]
  N8["c21-boss-node<br/>보스: 파책객"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N2 --> N4
  N4 --> N5
  N5 --> N6
  N6 --> N7
  N3 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c21-lesson-split` | 레슨 | `c20-boss-node` | `lessons/01-split.md`: 헤더와 두 파일, 큰따옴표 `#include`, 선언과 정의, 헤더에 두는 것과 두지 않는 것 |
| `c21-quiz-split` | 퀴즈 (5문항 세트) | `c21-lesson-split` | 템플릿 8개: `c21-q-header-rule`, `c21-q-header-trace`, `c21-q-header-fill`, `c21-q-header-bug`, `c21-q-declare-rule`, `c21-q-declare-trace`, `c21-q-declare-fill`, `c21-q-declare-bug` |
| `c21-mission-bell` | 미션 | `c21-quiz-split` | `c21-m-bell`: 한 파일을 `bell.h`, `bell.c`, `main.c`로 나누고 `watchCount`를 더하기. 조건: 원형은 헤더에, 정의는 `bell.c`에 둔다 |
| `c21-lesson-names` | 레슨 | `c21-quiz-split` | `lessons/02-names.md`: `extern` 선언과 정의 하나, 파일 안에만 두는 `static` 함수와 변수 |
| `c21-lesson-link` | 레슨 | `c21-lesson-names` | `lessons/03-link.md`: 정의가 없을 때와 둘일 때의 링크 오류, 링크 오류에 줄 번호가 없는 까닭 |
| `c21-quiz-link` | 퀴즈 (5문항 세트) | `c21-lesson-link` | 템플릿 10개: `c21-q-extern-rule`, `c21-q-extern-trace`, `c21-q-extern-fill`, `c21-q-extern-bug`, `c21-q-internal-rule`, `c21-q-internal-trace`, `c21-q-internal-fill`, `c21-q-link-rule`, `c21-q-link-cause`, `c21-q-link-fill` |
| `c21-mission-seam` | 미션 | `c21-quiz-link` | `c21-m-seam`: 이어지지 않는 세 파일의 링크 오류를 차례로 고치기. 조건: `crowd`는 `enter.c`에서 정의하고 두 `fit`은 `static`으로 감춘다. 시작 코드는 일부러 컴파일되지 않는다 |
| `c21-boss-node` | 보스 | `c21-mission-bell`, `c21-mission-seam` | `c21-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c21.header` | `c21-q-header-bug` (버그 찾기), `c21-q-header-fill` (빈칸 채우기), `c21-q-header-rule` (객관식), `c21-q-header-trace` (출력 예측) | 4 | `c21-m-bell`, `c21-m-boss-pages` |
| `c21.declare-define` | `c21-q-declare-bug` (버그 찾기), `c21-q-declare-fill` (빈칸 채우기), `c21-q-declare-rule` (객관식), `c21-q-declare-trace` (출력 예측) | 4 | `c21-m-bell` |
| `c21.extern` | `c21-q-extern-bug` (버그 찾기), `c21-q-extern-fill` (빈칸 채우기), `c21-q-extern-rule` (객관식), `c21-q-extern-trace` (출력 예측), `c21-q-link-fill` (빈칸 채우기) | 5 | `c21-m-boss-pages`, `c21-m-seam` |
| `c21.internal` | `c21-q-extern-bug` (버그 찾기), `c21-q-internal-fill` (빈칸 채우기), `c21-q-internal-rule` (객관식), `c21-q-internal-trace` (출력 예측) | 4 | `c21-m-seam` |
| `c21.link` | `c21-q-link-cause` (객관식), `c21-q-link-fill` (빈칸 채우기), `c21-q-link-rule` (객관식) | 3 | `c21-m-boss-pages`, `c21-m-seam` |

### 보스

- `c21-boss` 파책객(破冊客): hp 200, attack 25
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 18개 전부
- 필살기 미션 `c21-m-boss-pages`(보스 전용): 책마다 꽂힌 장을 세고 같은 장을 버린다. 시작 코드는 헤더에 변수를 정의해 일부러 이어지지 않는다. 조건: `book.h`에는 선언만, 정의는 `book.c`에 하나씩 둔다
- 보상: 칭호 "흩어진 장을 묶은 자" (외형 없음)

## 22장 파일 입출력 (`c22`)

### 개념

| ID | 이름 |
|---|---|
| `c22.open` | 열기와 닫기 |
| `c22.text` | 글로 읽고 쓰기 |
| `c22.eof` | 파일의 끝과 오류 |
| `c22.binary` | 이진 읽기와 쓰기 |
| `c22.args` | 명령줄 인자 |

### 노드 그래프

```mermaid
flowchart TD
  P["c21-boss-node<br/>21장 보스"]
  N1["c22-lesson-open<br/>레슨: 파일에 남기기"]
  N2["c22-lesson-end<br/>레슨: 끝까지 읽기"]
  N3["c22-quiz-text<br/>퀴즈: 열고 읽고 닫기"]
  N4["c22-mission-roster<br/>미션: 높은 층에 오를 사람"]
  N5["c22-lesson-binary<br/>레슨: 그대로 담기와 인자"]
  N6["c22-quiz-binary<br/>퀴즈: 바이트와 인자"]
  N7["c22-mission-ledger<br/>미션: 장부를 고쳐 적기"]
  N8["c22-boss-node<br/>보스: 백지신군"]
  P --> N1
  N1 --> N2
  N2 --> N3
  N3 --> N4
  N3 --> N5
  N5 --> N6
  N6 --> N7
  N4 --> N8
  N7 --> N8
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c22-lesson-open` | 레슨 | `c21-boss-node` | `lessons/01-open.md`: `fopen`과 여는 방식, `NULL` 확인, `fprintf`, `fclose`, `fgets`로 한 줄씩 읽기 |
| `c22-lesson-end` | 레슨 | `c22-lesson-open` | `lessons/02-end.md`: `fscanf`가 내놓는 값으로 끝까지 읽기, `feof`로 돌지 않는 까닭, 안내는 `stderr`로 |
| `c22-quiz-text` | 퀴즈 (5문항 세트) | `c22-lesson-end` | 템플릿 10개: `c22-q-open-rule`, `c22-q-open-trace`, `c22-q-open-fill`, `c22-q-open-bug`, `c22-q-text-rule`, `c22-q-text-trace`, `c22-q-text-fill`, `c22-q-end-rule`, `c22-q-end-trace`, `c22-q-end-fill` |
| `c22-mission-roster` | 미션 | `c22-quiz-text` | `c22-m-roster`: `roster.txt`에서 힘이 60 이상인 사람만 `climb.txt`로 옮기기. 조건: 연 파일을 모두 닫는다. 시작 코드는 명부가 있는지 보지 않고, `feof`로 돌아 한 명을 더 센다 |
| `c22-lesson-binary` | 레슨 | `c22-quiz-text` | `lessons/03-binary.md`: `fwrite`와 `fread`로 구조체를 그대로 담기, `argc`와 `argv`, 인자의 수 확인과 `strtol` |
| `c22-quiz-binary` | 퀴즈 (5문항 세트) | `c22-lesson-binary` | 템플릿 9개: `c22-q-binary-rule`, `c22-q-binary-trace`, `c22-q-binary-fill`, `c22-q-seek-trace`, `c22-q-seek-bug`, `c22-q-args-rule`, `c22-q-args-trace`, `c22-q-args-fill`, `c22-q-args-bug` |
| `c22-mission-ledger` | 미션 | `c22-quiz-binary` | `c22-m-ledger`: 명령줄 인자로 받은 장부 파일을 읽어 고치고 다시 적기. 조건: 연 파일을 모두 닫는다. 시작 코드는 인자의 수만 검사한다 |
| `c22-boss-node` | 보스 | `c22-mission-roster`, `c22-mission-ledger` | `c22-boss`: 아래 "보스" 참고 |

### 개념 → 문항 템플릿 매핑

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `c22.open` | `c22-q-open-bug` (버그 찾기), `c22-q-open-fill` (빈칸 채우기), `c22-q-open-rule` (객관식), `c22-q-open-trace` (출력 예측) | 4 | `c22-m-boss-record`, `c22-m-roster` |
| `c22.text` | `c22-q-text-fill` (빈칸 채우기), `c22-q-text-rule` (객관식), `c22-q-text-trace` (출력 예측) | 3 | `c22-m-boss-record`, `c22-m-ledger`, `c22-m-roster` |
| `c22.eof` | `c22-q-end-fill` (빈칸 채우기), `c22-q-end-rule` (객관식), `c22-q-end-trace` (출력 예측), `c22-q-text-fill` (빈칸 채우기) | 4 | `c22-m-boss-record`, `c22-m-roster` |
| `c22.binary` | `c22-q-binary-fill` (빈칸 채우기), `c22-q-binary-rule` (객관식), `c22-q-binary-trace` (출력 예측), `c22-q-seek-bug` (버그 찾기), `c22-q-seek-trace` (출력 예측) | 5 | 없음 |
| `c22.args` | `c22-q-args-bug` (버그 찾기), `c22-q-args-fill` (빈칸 채우기), `c22-q-args-rule` (객관식), `c22-q-args-trace` (출력 예측) | 4 | `c22-m-ledger` |

### 보스

- `c22-boss` 백지신군(白紙神君): hp 200, attack 30
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 19개 전부
- 필살기 미션 `c22-m-boss-record`(보스 전용): 이름을 `roll.txt`에 적어 전원이 꺼져도 남긴다. 시작 코드는 명부가 메모리에만 있다. 조건: 파일에서 읽고 파일에 적고, 연 파일을 모두 닫는다
- 보상: 칭호 "기록을 남긴 자" (외형 없음)
