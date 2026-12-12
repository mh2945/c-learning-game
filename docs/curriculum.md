# 커리큘럼

MVP 커리큘럼(C 1~6장)의 주제 순서와 장별 콘텐츠 구성을 적는다. 기준은 [설계 문서](superpowers/specs/2026-12-06-c-learning-game-design.md) §8.2이고, 콘텐츠 원본은 `packages/content/chapters/<NN-slug>/`에 있다. 여기에 나오는 ID(챕터, 개념, 노드, 템플릿, 미션, 보스)는 세이브가 참조하므로 영구 고정이다. 이미 낸 ID를 바꾸거나 지우면 `packages/content/src/verify/published-ids.test.ts`가 실패한다.

주제 순서만 「씹어먹는 C 언어」를 참고했고 본문은 새로 썼다. 레슨, 문항, 미션, 보스의 문장과 예제 코드는 모두 새로 쓴 것이다. 코드형 문항의 정답은 빌드할 때 실제로 컴파일·실행해 계산하고, 개념 문항(객관식)은 cppreference나 C11 초안(N1570)을 근거로 단다. 책 텍스트와 겹치는 부분이 없는지는 `npm run verify:originality`로 검사한다.

## 1~6장 주제 순서

| 장 | 제목 | 개념 | 상태 |
|---|---|---|---|
| 1 | C의 세계로 | 프로그램 구조, `printf`, 주석, 2진수·16진수, 비트·바이트 | M3 완성 |
| 2 | 변수 | 선언·초기화, `int/char/float/double`, 서식 지정자 | M5 완성 |
| 3 | 계산하기 | 산술·대입·증감 연산자, 우선순위, 비트 연산, 2의 보수 | M5 완성 |
| 4 | 입력 받기 | `scanf`, 서식, `&`, 입력 버퍼 | M5 완성 |
| 5 | 조건문 | `if/else`, 비교·논리 연산자 | M5 완성 |
| 6 | 반복문 | `for/while/do-while`, `break/continue`, 중첩 반복 | M5 완성 |

장마다 §8.2 최소 구성(레슨 2~3개, 퀴즈 노드 2개 이상과 노드마다 템플릿 8개 이상·4종, 미션 2개 이상, 보스 1개, 개념마다 템플릿 3개 이상)을 따른다. `npm run verify:content`가 이 구성을 검사한다. 장을 쓰는 중에는 `chapter.yaml`에 `draft: true`를 두어 장 단위 최소 구성 검사(레슨·퀴즈 노드·미션·보스 개수, 노드별 템플릿 수와 4종, 레슨 분량)를 건너뛸 수 있다. 개념마다 템플릿 3개 이상인지는 draft여도 검사한다. 장을 완성하면 그 줄을 지운다. 7장 이후를 쓰면 아래 장들과 같은 모양의 절을 이 문서에 더한다. 7~22장에서 무엇을 다룰지는 [주제 목록](curriculum-7-22.md)에 있다.

`chapter.yaml`의 `syntax`에는 그 장에서 **처음 가르치는** 키워드, 표준 라이브러리 이름, 헤더, 연산자, 서식 지정자를 적는다. 레슨, 문항(정답 코드), 미션의 코드가 그 장과 앞 장의 `syntax`에 없는 것을 쓰면 `verify:content`가 오류를 낸다. 적은 이름은 그 장의 레슨에 실제로 나와야 한다. 주소와 곱셈에 함께 쓰는 `*`, `&`와 캐스트처럼 글자만 보고 가릴 수 없는 문법은 이 검사가 알 수 없으므로 사람이 살핀다(`packages/content/src/verify/syntax.ts`)

장마다 서막(`prologue.yaml`)도 있어야 한다. 없으면 `verify:content`가 "서막(prologue.yaml)이 없습니다"라고 알린다(draft 장은 건너뛴다). 한도는 `packages/content/src/verify/structure.ts`의 `PROLOGUE_LIMITS`가 정한다. 장면 글은 한 장면에 160자 이하이고, 공통 장면은 3~4개, 문파마다 도입 장면은 1~2개와 마무리 장면은 1개이며, 실제 역사 항목은 2~5개이다. 장면은 문파별 도입, 공통 장면, 문파별 마무리 순서로 놓고 공통 장면 사이에는 공통 장면만 둔다.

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
