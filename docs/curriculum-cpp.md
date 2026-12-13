# 제2권 C++ 비급서의 주제 목록

- 작성일: 2026-12-13
- 상태: C++을 **제2권**으로 나누는 것은 사용자가 정했다(2026-12-13). 주제와 순서는 같은 날 사용자가 "우선 C++ 먼저 합시다"라고 해서 이대로 쓰기 시작했다. **1~4장을 썼다.** 5장부터는 아직 제안이라 쓰기 전에 고칠 수 있다.
- 줄거리는 [제2권 줄거리](story/cpp-outline.md)에 있다. 장을 완성하면 그 장의 절을 이 문서의 끝에 더한다.
- 아직 쓰지 않은 장의 ID는 제안이다. 장을 main에 합치는 순간부터 영구 고정된다.

C 22장은 값과 메모리를 손으로 다루는 법을 가르쳤다. C++은 그 일을 **형(type)에게 맡기는 법**을 가르친다. 빌린 것을 돌려주는 일을 사람이 기억하지 않고 소멸자가 한다. 그래서 제2권의 중심은 "누가 이것의 주인인가"이다.

## 한눈에 보기

| 장 | 제목 | 개념 | 꼭 먼저 배울 장 |
|---|---|---|---|
| C++ 1 | C++의 첫걸음 | `iostream`, 이름 공간, `bool`, `auto`, `nullptr` | C 9, 10 |
| C++ 2 | 참조와 함수 | 참조, `const` 참조, 기본 인자, 함수 오버로딩 | 1 |
| C++ 3 | 문자열과 벡터 | `std::string`, `std::vector`, 범위 `for`, 크기와 용량 | 2 |
| C++ 4 | 클래스 | 멤버 함수, `public`과 `private`, `const` 멤버 함수, `this` | 3 |
| C++ 5 | 생성자와 소멸자 | 생성자, 초기화 목록, 소멸자, `new`와 `delete`, RAII | 4 |
| C++ 6 | 복사 | 복사 생성자, 복사 대입, 얕은 복사와 깊은 복사, `= delete` | 5 |
| C++ 7 | 연산자 오버로딩 | 산술과 비교, `<<`, `[]`, `friend`, `static` 멤버 | 6 |
| C++ 8 | 상속 | 파생 클래스, `protected`, 만들고 없애는 차례, 잘림 | 5 |
| C++ 9 | 가상 함수 | `virtual`, `override`, 순수 가상 함수, 가상 소멸자 | 8 |
| C++ 10 | 템플릿 | 함수 템플릿, 클래스 템플릿, 형 추론, 템플릿 오류 읽기 | 7 |
| C++ 11 | 컨테이너와 반복자 | `map`, `set`, 반복자, 알맞은 컨테이너 고르기 | 3, 10 |
| C++ 12 | 람다와 알고리즘 | 람다, 캡처, `sort`, `find_if`, `std::function` | 11 |
| C++ 13 | 예외 | `throw`와 `catch`, 표준 예외, 되감기와 소멸자, `noexcept` | 5, 9 |
| C++ 14 | 이동 | 우측값 참조, 이동 생성자, `std::move`, 빈 껍데기 | 6 |
| C++ 15 | 스마트 포인터 | `unique_ptr`, `shared_ptr`, `weak_ptr`, 소유권 | 9, 14 |
| C++ 16 | 한 권으로 묶기 | 여러 파일의 클래스, 파일 스트림, 앞 장을 모은 프로그램 | 모두 |

장의 구성(레슨 2~3개, 퀴즈 노드 2개 이상, 미션 2개 이상, 보스 1개)은 C 장과 같다.

## 순서를 이렇게 잡은 까닭

- **`string`과 `vector`를 클래스보다 먼저 쓴다.** 잘 만든 클래스를 써 본 사람이 클래스를 만들 때 무엇을 흉내 낼지 안다. C에서 손으로 하던 일(널 문자, `realloc`)이 사라지는 것도 바로 느낀다.
- **복사 → 상속 → 템플릿.** 5장에서 소멸자를 만들면 곧바로 "복사하면 두 번 돌려준다"는 문제가 생긴다. 그래서 복사를 바로 뒤에 둔다.
- **이동과 스마트 포인터를 뒤에 둔다.** 복사의 값과 소유권의 문제를 겪은 뒤라야 왜 필요한지 보인다. 스마트 포인터를 배우면 5장의 `new`와 `delete`를 거의 쓰지 않게 된다.
- **문제와 글은 모두 새로 쓴다.** C 장과 같은 규칙이고, 독창성 검사도 똑같이 받는다.

## 다루지 않는 것

- **스레드:** 이 실행기에는 스레드가 없다.
- **정규식, 파일 시스템, 코루틴, 모듈, 템플릿 메타프로그래밍:** 처음 배우는 사람에게 급하지 않다.
- **C++20 이후의 문법:** 기준은 C++17이다. 컴파일러가 처음 받을 파일도 C++20보다 작다(8.6MB와 11.1MB).

## 언제 열리는가

처음부터 열려 있다. 만권루에서 C와 C++을 따로 고르고, C++의 이름표가 C를 먼저 배우면 좋다고 알린다. C의 포인터까지 안다면 C 22장을 끝내지 않아도 시작할 수 있다. 다 쓸 때까지는 `book.yaml`의 `draft: true`가 게임에서 가린다.

## 쓰기 전에 준비할 것

2026-12-13에 이 실행기(clang 22, WebAssembly)로 직접 돌려 보고 적었다.

| 번호 | 언제까지 | 준비할 것 | 상태 |
|---|---|---|---|
| Q1 | 1장 | C++을 0.7초 안에 컴파일하기 | 끝냄([설계](superpowers/specs/2026-12-13-cpp-runner-design.md)). 그냥은 1.3~1.7초다. `<iostream>`을 미리 컴파일해 두고 라이브러리 코드를 메모리 검사에서 빼면 보통 프로그램이 0.2~0.4초, 컨테이너를 여럿 쓰는 큰 프로그램이 1초쯤이다 |
| Q2 | 1장 | 메모리 검사가 C++의 말로 알리기 | 끝냄. `new`, `delete`, 벡터의 옛 참조까지 줄 번호와 함께 잡고 C++의 말로 알린다 |
| Q3 | 3장 | `v[3]`처럼 라이브러리 안에서 멈출 때 까닭과 줄을 알리기 | 끝냄. `sort`에 준 잘못된 비교 함수도 알린다 |
| Q4 | 13장 | 예외 | 끝냄. 잡지 않은 예외는 던진 줄과 형, 담긴 글까지 알린다. |
| Q5 | 1장 | 문항과 편집기가 C++을 알기 | 끝냄. ID가 `cpp`로 시작하는 장은 실행, 예제(`` ```cpp ``), 편집기의 파일 이름이 모두 C++이다. `syntax`에는 `class` 같은 키워드, `std::vector`처럼 `std::`를 붙인 이름, `<vector>` 같은 헤더, `.push_back`처럼 점을 붙인 라이브러리 멤버 함수를 적는다 |

## 장별 구성

완성한 장을 [C 커리큘럼](curriculum.md)의 장과 같은 모양으로 적는다. 여기에 나오는 ID는 세이브가 참조하므로 영구 고정이다.

### 1장 C++의 첫걸음 (`cpp01`)

| 개념 ID | 이름 |
|---|---|
| `cpp01.iostream` | 흐름으로 읽고 쓰기 |
| `cpp01.namespace` | 이름 공간 |
| `cpp01.bool` | 참과 거짓 |
| `cpp01.auto` | 형 추론 |
| `cpp01.nullptr` | 없음을 가리키기 |

```mermaid
flowchart TD
  N1["cpp01-lesson-stream<br/>레슨: 흘려보내는 출력"]
  N2["cpp01-lesson-names<br/>레슨: 이름에도 집이 있다"]
  N3["cpp01-quiz-stream<br/>퀴즈: 흐름과 이름"]
  N4["cpp01-mission-scales<br/>미션: 이름이 같은 두 저울"]
  N5["cpp01-lesson-types<br/>레슨: 참, 추론, 없음"]
  N6["cpp01-quiz-types<br/>퀴즈: 형이 말해 주는 것"]
  N7["cpp01-mission-lamps<br/>미션: 꺼져 가는 등"]
  N8["cpp01-boss-node<br/>보스: 동명객"]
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
| `cpp01-lesson-stream` | 레슨 | 없음 | `lessons/01-stream.md`: `std::cout`과 `<<`, `std::cin`과 `>>`, 다 읽을 때까지 되풀이하기, 견준 결과를 흘려보낼 때의 괄호 |
| `cpp01-lesson-names` | 레슨 | `cpp01-lesson-stream` | `lessons/02-names.md`: 이름 공간을 짓고 `::`로 부르기, `std`라는 집, `using`이 빌려 오는 것과 `using namespace`의 값, 집 밖의 이름 `::` |
| `cpp01-quiz-stream` | 퀴즈 (5문항 세트) | `cpp01-lesson-names` | 템플릿 10개: `cpp01-q-stream-rule`, `cpp01-q-stream-trace`, `cpp01-q-stream-fill`, `cpp01-q-stream-bug`, `cpp01-q-input-trace`, `cpp01-q-name-rule`, `cpp01-q-name-trace`, `cpp01-q-name-fill`, `cpp01-q-name-bug`, `cpp01-q-outer-trace` |
| `cpp01-mission-scales` | 미션 | `cpp01-quiz-stream` | `cpp01-m-scales`: 이름이 같은 두 `weigh`를 저마다의 이름 공간에 두고, 입력이 끝날 때까지 두 저울을 견주기. 조건: `gangho`와 `workshop`에 `weigh`를 하나씩 둔다. 시작 코드는 일부러 컴파일되지 않는다 |
| `cpp01-lesson-types` | 레슨 | `cpp01-quiz-stream` | `lessons/03-types.md`: `bool`과 `std::boolalpha`, `auto`가 정하는 형, `nullptr`와 `NULL`의 다른 점 |
| `cpp01-quiz-types` | 퀴즈 (5문항 세트) | `cpp01-lesson-types` | 템플릿 12개: `cpp01-q-bool-rule`, `cpp01-q-bool-trace`, `cpp01-q-bool-fill`, `cpp01-q-bool-bug`, `cpp01-q-auto-rule`, `cpp01-q-auto-trace`, `cpp01-q-auto-fill`, `cpp01-q-auto-bug`, `cpp01-q-null-rule`, `cpp01-q-null-trace`, `cpp01-q-null-fill`, `cpp01-q-null-bug` |
| `cpp01-mission-lamps` | 미션 | `cpp01-quiz-types` | `cpp01-m-lamps`: 기준보다 어두운 첫 등을 포인터로 찾고 평균 밝기를 구하기. 조건: `findDim`은 찾지 못하면 `nullptr`를 돌려준다. 시작 코드는 못 찾아도 첫 등을 돌려주고, 평균을 정수로 나눈다 |
| `cpp01-boss-node` | 보스 | `cpp01-mission-scales`, `cpp01-mission-lamps` | `cpp01-boss`: 아래 "보스" 참고 |

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `cpp01.iostream` | `cpp01-q-input-trace` (출력 예측), `cpp01-q-stream-bug` (버그 찾기), `cpp01-q-stream-fill` (빈칸 채우기), `cpp01-q-stream-rule` (객관식), `cpp01-q-stream-trace` (출력 예측) | 5 | `cpp01-m-scales` |
| `cpp01.namespace` | `cpp01-q-name-bug` (버그 찾기), `cpp01-q-name-fill` (빈칸 채우기), `cpp01-q-name-rule` (객관식), `cpp01-q-name-trace` (출력 예측), `cpp01-q-outer-trace` (출력 예측) | 5 | `cpp01-m-boss-namesake`, `cpp01-m-scales` |
| `cpp01.bool` | `cpp01-q-bool-bug` (버그 찾기), `cpp01-q-bool-fill` (빈칸 채우기), `cpp01-q-bool-rule` (객관식), `cpp01-q-bool-trace` (출력 예측) | 4 | `cpp01-m-boss-namesake` |
| `cpp01.auto` | `cpp01-q-auto-bug` (버그 찾기), `cpp01-q-auto-fill` (빈칸 채우기), `cpp01-q-auto-rule` (객관식), `cpp01-q-auto-trace` (출력 예측) | 4 | `cpp01-m-lamps` |
| `cpp01.nullptr` | `cpp01-q-null-bug` (버그 찾기), `cpp01-q-null-fill` (빈칸 채우기), `cpp01-q-null-rule` (객관식), `cpp01-q-null-trace` (출력 예측) | 4 | `cpp01-m-lamps` |

**보스**

- `cpp01-boss` 동명객(同名客): hp 80, attack 20
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 22개 전부
- 필살기 미션 `cpp01-m-boss-namesake`(보스 전용): 이름이 같은 두 `strike`를 집까지 불러 합마다 견주고, 가장 크게 이긴 합과 이름을 되찾았는지를 알린다. 시작 코드는 `using namespace impostor` 때문에 두 타격을 모두 동명객이 한다. 조건: `hero`와 `impostor`에 `strike`를 하나씩 둔다
- 보상: 칭호 "제 이름을 되찾은 자" (외형 없음)

### 2장 참조와 함수 (`cpp02`)

| 개념 ID | 이름 |
|---|---|
| `cpp02.reference` | 참조 |
| `cpp02.const-ref` | const 참조 |
| `cpp02.return-ref` | 참조를 돌려주기 |
| `cpp02.overload` | 함수 오버로딩 |
| `cpp02.default-arg` | 기본 인자 |

```mermaid
flowchart TD
  P["cpp01-boss-node<br/>1장 보스"]
  N1["cpp02-lesson-alias<br/>레슨: 별명으로 부르기"]
  N2["cpp02-lesson-lend<br/>레슨: 빌린 것을 돌려주기"]
  N3["cpp02-quiz-alias<br/>퀴즈: 누구의 별명인가"]
  N4["cpp02-mission-pour<br/>미션: 기운을 옮기다"]
  N5["cpp02-lesson-overload<br/>레슨: 이름 하나에 초식 여럿"]
  N6["cpp02-quiz-overload<br/>퀴즈: 어느 초식이 나오는가"]
  N7["cpp02-mission-tags<br/>미션: 이름표 다는 손"]
  N8["cpp02-boss-node<br/>보스: 잔영귀"]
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
| `cpp02-lesson-alias` | 레슨 | `cpp01-boss-node` | `lessons/01-alias.md`: 참조는 변수의 별명이고 주인을 바꿀 수 없다는 것, 매개변수로 받는 참조, `const` 참조와 값·참조 고르기, `struct` 없이 적는 형 이름 |
| `cpp02-lesson-lend` | 레슨 | `cpp02-lesson-alias` | `lessons/02-lend.md`: 참조를 돌려주는 함수, 돌려받을 때 복사되는 경우와 별명이 이어지는 경우, 사라진 변수의 참조 |
| `cpp02-quiz-alias` | 퀴즈 (5문항 세트) | `cpp02-lesson-lend` | 템플릿 10개: `cpp02-q-ref-rule`, `cpp02-q-ref-trace`, `cpp02-q-ref-fill`, `cpp02-q-ref-bug`, `cpp02-q-const-rule`, `cpp02-q-const-trace`, `cpp02-q-const-fill`, `cpp02-q-return-rule`, `cpp02-q-return-trace`, `cpp02-q-return-bug` |
| `cpp02-mission-pour` | 미션 | `cpp02-quiz-alias` | `cpp02-m-pour`: 두 기운통 사이에 기운을 옮기기. 조건: `pour`는 두 통을 참조로 받는다. 시작 코드는 값으로 받아 통이 그대로이고, 방향과 한도를 보지 않는다 |
| `cpp02-lesson-overload` | 레슨 | `cpp02-quiz-alias` | `lessons/03-overload.md`: 매개변수가 다른 같은 이름의 함수, 컴파일러가 고르는 기준, 기본 인자와 적는 자리, 둘이 겹칠 때 |
| `cpp02-quiz-overload` | 퀴즈 (5문항 세트) | `cpp02-lesson-overload` | 템플릿 9개: `cpp02-q-over-rule`, `cpp02-q-over-trace`, `cpp02-q-over-fill`, `cpp02-q-over-bug`, `cpp02-q-default-rule`, `cpp02-q-default-trace`, `cpp02-q-default-fill`, `cpp02-q-default-bug`, `cpp02-q-mixed-trace` |
| `cpp02-mission-tags` | 미션 | `cpp02-quiz-overload` | `cpp02-m-tags`: 개수, 무게, 등급에 저마다 다른 이름표를 달고 줄을 긋기. 조건: `tag`는 `int`, `double`, `char`를 하나씩 받는 함수 셋이고, `line`은 기본 인자를 둔다. 시작 코드는 무엇이든 무게로 찍는다 |
| `cpp02-boss-node` | 보스 | `cpp02-mission-pour`, `cpp02-mission-tags` | `cpp02-boss`: 아래 "보스" 참고 |

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `cpp02.reference` | `cpp02-q-ref-bug` (버그 찾기), `cpp02-q-ref-fill` (빈칸 채우기), `cpp02-q-ref-rule` (객관식), `cpp02-q-ref-trace` (출력 예측) | 4 | `cpp02-m-boss-afterimage`, `cpp02-m-pour` |
| `cpp02.const-ref` | `cpp02-q-const-fill` (빈칸 채우기), `cpp02-q-const-rule` (객관식), `cpp02-q-const-trace` (출력 예측) | 3 | 없음 |
| `cpp02.return-ref` | `cpp02-q-return-bug` (버그 찾기), `cpp02-q-return-rule` (객관식), `cpp02-q-return-trace` (출력 예측) | 3 | `cpp02-m-boss-afterimage` |
| `cpp02.overload` | `cpp02-q-mixed-trace` (출력 예측), `cpp02-q-over-bug` (버그 찾기), `cpp02-q-over-fill` (빈칸 채우기), `cpp02-q-over-rule` (객관식), `cpp02-q-over-trace` (출력 예측) | 5 | `cpp02-m-tags` |
| `cpp02.default-arg` | `cpp02-q-default-bug` (버그 찾기), `cpp02-q-default-fill` (빈칸 채우기), `cpp02-q-default-rule` (객관식), `cpp02-q-default-trace` (출력 예측), `cpp02-q-mixed-trace` (출력 예측) | 5 | `cpp02-m-tags` |

**보스**

- `cpp02-boss` 잔영귀(殘影鬼): hp 90, attack 20
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 19개 전부
- 필살기 미션 `cpp02-m-boss-afterimage`(보스 전용): 그때마다 가장 센 그림자를 찾아 그 힘을 절반으로 줄인다. 시작 코드는 지역 변수의 참조를 돌려주어 경고가 나오고, 실행하면 멈춘다. 조건: `strongest`는 가장 센 그림자의 참조를 돌려준다
- 보상: 칭호 "별명의 주인을 찾은 자" (외형 없음)

### 3장 문자열과 벡터 (`cpp03`)

| 개념 ID | 이름 |
|---|---|
| `cpp03.string` | 문자열 |
| `cpp03.getline` | 낱말과 한 줄 읽기 |
| `cpp03.vector` | 벡터 |
| `cpp03.range-for` | 범위 for |
| `cpp03.capacity` | 크기와 용량 |

```mermaid
flowchart TD
  P["cpp02-boss-node<br/>2장 보스"]
  N1["cpp03-lesson-string<br/>레슨: 제 길이를 아는 글"]
  N2["cpp03-lesson-vector<br/>레슨: 자라는 배열"]
  N3["cpp03-quiz-string<br/>퀴즈: 글과 줄"]
  N4["cpp03-mission-roll<br/>미션: 문 앞의 명부"]
  N5["cpp03-lesson-move<br/>레슨: 집을 옮기는 벡터"]
  N6["cpp03-quiz-move<br/>퀴즈: 옛 주소와 새 주소"]
  N7["cpp03-mission-yard<br/>미션: 쌓이는 상자"]
  N8["cpp03-boss-node<br/>보스: 이거마"]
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
| `cpp03-lesson-string` | 레슨 | `cpp02-boss-node` | `lessons/01-string.md`: `std::string`의 복사, 이어 붙이기, 길이와 견주기, `std::to_string`, 낱말과 한 줄 읽기, 수를 읽은 다음 남는 줄바꿈 |
| `cpp03-lesson-vector` | 레슨 | `cpp03-lesson-string` | `lessons/02-vector.md`: `std::vector`에 넣고 빼기, 빈 벡터, 범위 `for`와 사본·별명, 함수에 넘기기, 부호 없는 크기 |
| `cpp03-quiz-string` | 퀴즈 (5문항 세트) | `cpp03-lesson-vector` | 템플릿 10개: `cpp03-q-string-rule`, `cpp03-q-string-trace`, `cpp03-q-string-fill`, `cpp03-q-string-bug`, `cpp03-q-line-rule`, `cpp03-q-line-trace`, `cpp03-q-line-fill`, `cpp03-q-vector-rule`, `cpp03-q-vector-trace`, `cpp03-q-vector-fill` |
| `cpp03-mission-roll` | 미션 | `cpp03-quiz-string` | `cpp03-m-roll`: 빈칸이 든 별호를 한 줄씩 읽어 번호와 길이를 적고 가장 긴 것을 찾기. 시작 코드는 낱말마다 잘라 읽는다 |
| `cpp03-lesson-move` | 레슨 | `cpp03-quiz-string` | `lessons/03-move.md`: 크기와 용량, 자라면서 옮겨 가는 자리, 옛 자리를 가리키는 참조와 포인터, 인덱스로 찾아가기 |
| `cpp03-quiz-move` | 퀴즈 (5문항 세트) | `cpp03-lesson-move` | 템플릿 8개: `cpp03-q-range-rule`, `cpp03-q-range-trace`, `cpp03-q-range-fill`, `cpp03-q-range-bug`, `cpp03-q-grow-rule`, `cpp03-q-grow-trace`, `cpp03-q-grow-fill`, `cpp03-q-grow-bug` |
| `cpp03-mission-yard` | 미션 | `cpp03-quiz-move` | `cpp03-m-yard`: 상자를 쌓고 치우고 적시며 수와 무게의 합을 알리기. 조건: `rain`은 벡터를 참조로 받는다. 시작 코드는 사본만 적시고, 빈 뜰에서 치우다 멈춘다 |
| `cpp03-boss-node` | 보스 | `cpp03-mission-roll`, `cpp03-mission-yard` | `cpp03-boss`: 아래 "보스" 참고 |

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `cpp03.string` | `cpp03-q-string-bug` (버그 찾기), `cpp03-q-string-fill` (빈칸 채우기), `cpp03-q-string-rule` (객관식), `cpp03-q-string-trace` (출력 예측) | 4 | `cpp03-m-roll` |
| `cpp03.getline` | `cpp03-q-line-fill` (빈칸 채우기), `cpp03-q-line-rule` (객관식), `cpp03-q-line-trace` (출력 예측) | 3 | `cpp03-m-roll` |
| `cpp03.vector` | `cpp03-q-vector-fill` (빈칸 채우기), `cpp03-q-vector-rule` (객관식), `cpp03-q-vector-trace` (출력 예측) | 3 | `cpp03-m-boss-address`, `cpp03-m-yard` |
| `cpp03.range-for` | `cpp03-q-range-bug` (버그 찾기), `cpp03-q-range-fill` (빈칸 채우기), `cpp03-q-range-rule` (객관식), `cpp03-q-range-trace` (출력 예측) | 4 | `cpp03-m-yard` |
| `cpp03.capacity` | `cpp03-q-grow-bug` (버그 찾기), `cpp03-q-grow-fill` (빈칸 채우기), `cpp03-q-grow-rule` (객관식), `cpp03-q-grow-trace` (출력 예측) | 4 | `cpp03-m-boss-address` |

**보스**

- `cpp03-boss` 이거마(移居魔): hp 100, attack 20
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 18개 전부
- 필살기 미션 `cpp03-m-boss-address`(보스 전용): 집이 늘어나는 마을에서 편지를 나르고, 마지막으로 편지를 받은 집에 한 통 더 보낸다. 시작 코드는 그 집의 주소를 들고 다녀, 벡터가 옮겨 가면 멈춘다
- 보상: 칭호 "새 주소를 찾아간 자" (외형 없음)

### 4장 클래스 (`cpp04`)

| 개념 ID | 이름 |
|---|---|
| `cpp04.member` | 멤버 함수 |
| `cpp04.access` | public과 private |
| `cpp04.promise` | 클래스가 지키는 약속 |
| `cpp04.const-member` | const 멤버 함수 |
| `cpp04.this` | this |

```mermaid
flowchart TD
  P["cpp03-boss-node<br/>3장 보스"]
  N1["cpp04-lesson-member<br/>레슨: 제 일을 아는 구조체"]
  N2["cpp04-lesson-door<br/>레슨: 열린 문과 닫힌 문"]
  N3["cpp04-quiz-door<br/>퀴즈: 누가 열 수 있는가"]
  N4["cpp04-mission-tank<br/>미션: 새지 않는 기름통"]
  N5["cpp04-lesson-this<br/>레슨: 읽기만 하는 함수와 나"]
  N6["cpp04-quiz-this<br/>퀴즈: 바꾸는가, 누가 하는가"]
  N7["cpp04-mission-chain<br/>미션: 이어지는 초식"]
  N8["cpp04-boss-node<br/>보스: 개복사"]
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
| `cpp04-lesson-member` | 레슨 | `cpp03-boss-node` | `lessons/01-member.md`: 구조체 안의 함수, 점 앞에 온 객체, 멤버 변수의 첫 값, 몸을 밖에 적는 `Lamp::`, 클래스와 객체라는 말 |
| `cpp04-lesson-door` | 레슨 | `cpp04-lesson-member` | `lessons/02-door.md`: `public`과 `private`, `class`와 `struct`의 다른 점, 클래스가 지키는 약속과 할 일로 지은 함수 |
| `cpp04-quiz-door` | 퀴즈 (5문항 세트) | `cpp04-lesson-door` | 템플릿 12개: `cpp04-q-member-rule`, `cpp04-q-member-trace`, `cpp04-q-member-fill`, `cpp04-q-member-bug`, `cpp04-q-access-rule`, `cpp04-q-access-trace`, `cpp04-q-access-fill`, `cpp04-q-access-bug`, `cpp04-q-promise-rule`, `cpp04-q-promise-trace`, `cpp04-q-promise-fill`, `cpp04-q-promise-bug` |
| `cpp04-mission-tank` | 미션 | `cpp04-quiz-door` | `cpp04-m-tank`: 두 기름통에 붓고 옮기고 꺼내며 0에서 100까지를 지키기. 조건: `Tank`에 든 기름은 `private`이다. 시작 코드는 `main`이 기름을 바로 고쳐 음수가 되거나 넘친다 |
| `cpp04-lesson-this` | 레슨 | `cpp04-quiz-door` | `lessons/03-this.md`: `const` 멤버 함수와 `const` 참조, `this`와 이름이 겹칠 때, `*this`를 돌려주어 이어 부르기 |
| `cpp04-quiz-this` | 퀴즈 (5문항 세트) | `cpp04-lesson-this` | 템플릿 8개: `cpp04-q-const-rule`, `cpp04-q-const-trace`, `cpp04-q-const-fill`, `cpp04-q-const-bug`, `cpp04-q-this-rule`, `cpp04-q-this-trace`, `cpp04-q-this-fill`, `cpp04-q-this-bug` |
| `cpp04-mission-chain` | 미션 | `cpp04-quiz-this` | `cpp04-m-chain`: 세 타격을 이어 부르는 `Combo`를 고치고 으뜸인 연격을 찾기. 조건: `report`는 `const` 참조로 받고, 타격은 `hit(a).hit(b).hit(c)`로 이어 부른다. 시작 코드는 `const`가 없어 일부러 컴파일되지 않고, 고쳐도 사본에 더한다 |
| `cpp04-boss-node` | 보스 | `cpp04-mission-tank`, `cpp04-mission-chain` | `cpp04-boss`: 아래 "보스" 참고 |

| 개념 | 문항 템플릿 (종류) | 개수 | 미션 |
|---|---|---|---|
| `cpp04.member` | `cpp04-q-member-bug` (버그 찾기), `cpp04-q-member-fill` (빈칸 채우기), `cpp04-q-member-rule` (객관식), `cpp04-q-member-trace` (출력 예측) | 4 | `cpp04-m-tank` |
| `cpp04.access` | `cpp04-q-access-bug` (버그 찾기), `cpp04-q-access-fill` (빈칸 채우기), `cpp04-q-access-rule` (객관식), `cpp04-q-access-trace` (출력 예측) | 4 | `cpp04-m-boss-seal`, `cpp04-m-tank` |
| `cpp04.promise` | `cpp04-q-promise-bug` (버그 찾기), `cpp04-q-promise-fill` (빈칸 채우기), `cpp04-q-promise-rule` (객관식), `cpp04-q-promise-trace` (출력 예측) | 4 | `cpp04-m-boss-seal`, `cpp04-m-tank` |
| `cpp04.const-member` | `cpp04-q-const-bug` (버그 찾기), `cpp04-q-const-fill` (빈칸 채우기), `cpp04-q-const-rule` (객관식), `cpp04-q-const-trace` (출력 예측) | 4 | `cpp04-m-boss-seal`, `cpp04-m-chain` |
| `cpp04.this` | `cpp04-q-this-bug` (버그 찾기), `cpp04-q-this-fill` (빈칸 채우기), `cpp04-q-this-rule` (객관식), `cpp04-q-this-trace` (출력 예측) | 4 | `cpp04-m-chain` |

**보스**

- `cpp04-boss` 개복사(開腹師): hp 110, attack 20
- 기본 공격 문항 풀: 두 퀴즈 노드의 템플릿 20개 전부
- 필살기 미션 `cpp04-m-boss-seal`(보스 전용): 속이 열린 동력로 `Core`를 닫고, 채우기와 치기와 봉인으로 개복사의 손을 막는다. 시작 코드는 모든 값이 열려 있어 개복사가 아무 수나 넣는다. 조건: `Core`의 속은 `private`이다
- 보상: 칭호 "가슴판을 닫은 자" (외형 없음)
