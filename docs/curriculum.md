# 커리큘럼

MVP 커리큘럼(C 1~6장)의 주제 순서와 장별 콘텐츠 구성을 적는다. 기준은 [설계 문서](superpowers/specs/2026-12-06-c-learning-game-design.md) §8.2이고, 콘텐츠 원본은 `packages/content/chapters/<NN-slug>/`에 있다. 여기에 나오는 ID(챕터, 개념, 노드, 템플릿, 미션, 보스)는 세이브가 참조하므로 영구 고정이다.

주제 순서만 「씹어먹는 C 언어」를 참고했고 본문은 새로 썼다. 레슨, 문항, 미션, 보스의 문장과 예제 코드는 모두 새로 쓴 것이다. 코드형 문항의 정답은 빌드할 때 실제로 컴파일·실행해 계산하고, 개념 문항(객관식)은 cppreference나 C11 초안(N1570)을 근거로 단다. 책 텍스트와 겹치는 부분이 없는지는 `npm run verify:originality`로 검사한다.

## 1~6장 주제 순서

| 장 | 제목 | 개념 | 상태 |
|---|---|---|---|
| 1 | C의 세계로 | 프로그램 구조, `printf`, 주석, 2진수·16진수, 비트·바이트 | M3 완성 |
| 2 | 변수 | 선언·초기화, `int/char/float/double`, 서식 지정자 | M5 완성 |
| 3 | 계산하기 | 산술·대입·증감 연산자, 우선순위, 비트 연산, 2의 보수 | M5 |
| 4 | 입력 받기 | `scanf`, 서식, `&`, 입력 버퍼 | M5 |
| 5 | 조건문 | `if/else`, 비교·논리 연산자 | M5 |
| 6 | 반복문 | `for/while/do-while`, `break/continue`, 중첩 반복 | M5 |

장마다 §8.2 최소 구성(레슨 2~3개, 퀴즈 노드 2개 이상과 노드마다 템플릿 8개 이상·4종, 미션 2개 이상, 보스 1개, 개념마다 템플릿 3개 이상)을 따른다. `npm run verify:content`가 이 구성을 검사한다. 장을 쓰는 중에는 `chapter.yaml`에 `draft: true`를 두어 장 단위 최소 구성 검사(레슨·퀴즈 노드·미션·보스 개수, 노드별 템플릿 수와 4종, 레슨 분량)를 건너뛸 수 있다. 개념마다 템플릿 3개 이상인지는 draft여도 검사한다. 장을 완성하면 그 줄을 지운다. 2~6장을 쓰면 아래 1장과 같은 절을 이 문서에 더한다.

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
  M1 --> B["c01-boss-node<br/>보스: 먹물 도깨비"]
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

- `c01-boss` 먹물 도깨비: hp 80, attack 20
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 16개 전부
- 필살기 미션 `c01-m-boss-banner`(보스 전용, 어느 미션 노드도 쓰지 않는다): 주석 속에 갇힌 `printf` 한 줄을 꺼내고, `\\`·`\"`·`%%`로 역슬래시·큰따옴표·퍼센트 기호가 든 다섯 줄 현수막을 출력한다
- 보상: 칭호 "첫 출력의 개척자", 외형 `cape-red`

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
  P["c01-boss-node<br/>1장 보스: 먹물 도깨비"] --> L1["c02-lesson-variables<br/>레슨: 변수 만들기"]
  L1 --> Q1["c02-quiz-variables<br/>퀴즈: 변수 연습"]
  Q1 --> M1["c02-mission-profile<br/>미션: 견습생 명부"]
  Q1 --> L2["c02-lesson-types<br/>레슨: 자료형과 서식 지정자"]
  L2 --> Q2["c02-quiz-types<br/>퀴즈: 자료형 연습"]
  Q2 --> M2["c02-mission-receipt<br/>미션: 활자 주문서"]
  M1 --> B["c02-boss-node<br/>보스: 빈 상자 귀신"]
  M2 --> B
```

| 노드 | 종류 | 해금 조건 | 내용 |
|---|---|---|---|
| `c02-lesson-variables` | 레슨 | `c01-boss-node` | `lessons/01-variables.md`: 선언과 초기화, 변수 이름 규칙, 다시 대입하기, `int`와 `%d` |
| `c02-quiz-variables` | 퀴즈 (5문항 세트) | `c02-lesson-variables` | 템플릿 8개: `c02-q-identifier`, `c02-q-init-value`, `c02-q-reassign`, `c02-q-int-args`, `c02-q-copy-value`, `c02-q-arg-order`, `c02-q-wrong-variable`, `c02-q-redeclare` |
| `c02-mission-profile` | 미션 | `c02-quiz-variables` | `c02-m-profile`: `int` 변수 셋으로 견습생 명부를 찍고, 한 변수에 새 값을 대입해 다시 찍기 |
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

- `c02-boss` 빈 상자 귀신: hp 90, attack 20
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 16개 전부
- 필살기 미션 `c02-m-boss-ledger`(보스 전용, 어느 미션 노드도 쓰지 않는다): 시작 코드에 남은 `int` 변수 옆에 `char`·`float`·`double` 변수를 다시 만들어 네 자료형을 모두 쓰고, `%d`·`%c`·`%.1f`·`%f`·`%e` 다섯 서식 지정자와 `%%`로 장부 다섯 줄을 출력한다
- 보상: 칭호 "변수 상자지기"(외형 없음)
