# ADR-0004: 코드 실행은 WebAssembly 샌드박스로 (ADR-0002 대체)

**Date**: 2026-12-06
**Status**: accepted (ADR-0002를 대체)
**Deciders**: 사용자 ("WebAssembly 실행기" 선택), Claude (브라우저 안에서 실행하는 구조와 세부 설계)

## Context

ADR-0002대로 MSYS2 ucrt64 gcc 16.2를 설치하고 컴파일까지는 됐다. 그런데 gcc가 만든 exe를 실행하자 Windows가 막았다: `An Application Control policy has blocked this file`. 이 PC는 스마트 앱 컨트롤이 켜져 있어(`VerifiedAndReputablePolicyState = 1`) 서명 없는 새 실행 파일을 모두 차단한다. 제출할 때마다 새 exe가 생기는 방식은 이 PC에서 동작할 수 없다.

사용자에게 세 가지 안(WebAssembly 실행기, gcc 진단 + WASM 실행, 스마트 앱 컨트롤 끄기)을 보여줬고, 사용자는 WebAssembly 실행기를 골랐다.

사용자 승인 후 확인한 결과(`@yowasp/clang` 22.0.0-git20695-13, Node 26):
- 첫 컴파일 770ms(컴파일러 104MB 로딩 포함), 이후 컴파일 50~80ms
- `printf("안녕 %d\n")` 출력이 UTF-8로 그대로 나온다. 입력이 비어 있으면 `scanf`가 EOF를 받는다(무한 대기 없음).
- 진단은 `main.c:2:27: error: expected ';' ...` 형식이고, 경고(`-Wunused-variable`)도 나온다.

## Decision

- **컴파일러**: `@yowasp/clang`(LLVM/Clang을 WebAssembly로 빌드한 npm 패키지)을 정확한 버전으로 고정한다. 대상은 `wasm32-wasip1`이고 플래그는 `-std=c11 -Wall -Wextra -O0 -fno-color-diagnostics`다. 메모리 상한(약 64MB)은 링커 옵션으로 건다(정확한 옵션은 구현할 때 확인).
- **실행**: 사용자 프로그램(wasm)은 직접 만든 최소 WASI preview1 구현 위에서 돌린다.
  - stdout·stderr는 메모리 버퍼로 받고 64KB를 넘으면 중단한다. stdin은 미리 넣은 문자열을 읽고 끝나면 EOF다.
  - 파일 시스템, 네트워크, 프로세스 기능은 제공하지 않는다. `system("...")`이나 `fopen`은 실패한다.
- **격리와 시간 제한**: 컴파일과 실행은 Worker(브라우저 Web Worker / Node worker_threads) 안에서 한다. 실행이 2초를 넘으면 Worker를 종료한다.
- **위치**: 환경에 의존하지 않는 패키지 `packages/runner` 하나로 만든다. 컴파일, 실행, 진단 파싱, 한국어 해설이 여기 있다.
  - 게임(웹)은 이 패키지를 **브라우저의 Web Worker에서** 쓴다. 로컬 HTTP 실행기 서버는 두지 않는다.
  - Node는 같은 패키지를 `verify:content`와 테스트에 쓴다.
- **인터페이스**: core의 `CodeRunner`, `RunRequest`, `RunResponse`는 그대로 쓴다.
- **런타임 오류의 한국어 변환**: `memory access out of bounds` → 메모리 접근 위반(배열 범위나 포인터 확인), `divide by zero` → 0으로 나눔, `unreachable` → 비정상 종료(abort 등), 스택 소진 → 스택 오버플로(재귀와 지역 배열 크기 확인).
- **대비책**: 브라우저 통합(M4)이 막히면 같은 패키지를 감싼 얇은 Node HTTP 서버로 바꾼다. 이때는 ADR-0002의 보안 장치(Origin·Host 검사, JSON Content-Type 강제, 토큰)를 그대로 적용한다.

### 구현 확인 (M2)

- 링커 옵션은 `-Wl,--max-memory=67108864 -Wl,-z,stack-size=1048576 -Wl,--export=__stack_pointer`이다. 스택은 선형 메모리 [0, 1MiB)에 놓이고 1MiB에서 아래로 자란다.
  - (M13) `O0`과 `trap`에서는 메모리 검사의 표시가 스택 아래에 놓이므로 스택이 [9.4MiB, 10.4MiB)이다. 함수에 들어갈 때마다 스택이 남았는지 확인하고(`-finstrument-function-entry-bare`), 넘으면 스택 오버플로로 알린다. `O2`는 위와 같다.
- V8이 내는 트랩 메시지는 `divide by zero`/`remainder by zero`다. 스택 소진은 V8 스택이 먼저 바닥나면 `RangeError: Maximum call stack size exceeded`, 1MiB 선형 메모리 스택이 먼저 바닥나면 `__stack_pointer`가 0 아래로 넘어가(u32로 1MiB 위) `memory access out of bounds`로 나타난다. 실행기는 트랩 직후 export된 `__stack_pointer`를 읽어 두 경우 모두(끝없는 재귀, 스택보다 큰 지역 배열) 스택 오버플로로 알린다.
- `system`은 실행 시 실패가 아니라 링크 오류(`undefined symbol: system`)다. `fopen`은 NULL, `getenv`는 NULL, `argc`는 1이다. (2026-12-13부터 `fopen`은 한 번의 실행 안에만 있는 메모리 파일을 연다. 실제 파일은 여전히 열리지 않는다. [P5 설계](../superpowers/specs/2026-12-13-memory-files-design.md))
- `main`이 없거나 철자가 틀리면 wasm-ld가 트랩 스텁(`undefined_weak:main`)을 링크해 링크가 성공한다. 실행기는 wasm name 섹션에서 이 스텁을 찾아 `undefined symbol: main` 컴파일 오류로 바꾼다.
- (2026-12-13) C++17도 같은 컴파일러로 돌린다. 꾸러미에 없는 예외 처리는 직접 쓴 런타임(`cpp-runtime.ts`)이 맡고, `<iostream>`을 미리 컴파일해 두어 한 번에 0.2~0.4초다([설계](../superpowers/specs/2026-12-13-cpp-runner-design.md)).
- 컴파일러 Worker는 stderr를 64KiB까지만 모으고, 진단은 100개, 메시지는 500자까지만 넘긴다(core 스키마도 같은 상한). WASI 함수는 범위를 벗어난 포인터·길이에 `EFAULT`(21)를 돌려준다.
- Worker 오류, 컴파일러 자원 로드 실패, 형식이 틀린 Worker 응답의 자세한 내용(호스트 경로 포함)은 `console.error`로만 남기고, 학습자에게는 고정 문구(`내부 오류가 발생했습니다.`)를 보여준다. host는 Worker 응답을 core 스키마로 검사한다.
- 한 요청 안에서 첫 시간 초과가 나면 남은 테스트는 실행하지 않고 생략한다. 크래시는 남은 테스트를 막지 않는다.

### 구현 확인 (M4)

- 브라우저 진입점은 `@clg/runner/browser`다. 컴파일러와 실행기는 각각 `type: 'module'` Web Worker로 뜨고, Vite 설정은 `worker.format: 'es'`다.
- clang 자산(wasm 모듈 4개와 리소스 tar)은 Vite가 앱과 같은 출처의 자산으로 내보낸다. 컴파일러 Worker는 `fetch`를 감싸 이 자산을 받을 때 `integrity`(SRI)로 고정 해시를 붙이고, 해시가 다르면 브라우저가 응답을 막는다.
  - (M18 변경) Worker가 본문을 직접 읽고 길이와 SHA-256을 같은 고정 값에 견준다. SRI를 쓰면 브라우저가 마지막 바이트까지 응답을 붙잡아서 진행률을 알 수 없다. 해시를 계산할 수 없는 페이지(https도 이 컴퓨터의 주소도 아닌 곳)에서는 전처럼 SRI에 맡긴다. 30초 동안 한 바이트도 오지 않으면 받기를 끊어서, 다시 시도할 때 새로 받는다.
- 앱은 시작할 때 `health()`로 컴파일러를 미리 불러오고, 준비가 끝나기 전에는 실행 버튼을 잠근다.
- 브라우저의 `healthTimeoutMs`는 60초다. Node는 15초 그대로다.
  - (M18 변경) 컴파일러를 받는 동안에는 진행 소식이 올 때마다 이 시간을 처음부터 다시 잰다. 처음 받는 약 28MB가 초당 3Mb에서는 100초쯤 걸리는데, 전에는 65초에 '불러오지 못했습니다'로 끝났다.
- 브라우저에서는 실행 하나에 전체 기한 30초(`runDeadlineMs`)를 둔다. 기한은 테스트 사이에서만 확인하고, 넘으면 남은 테스트를 건너뜀으로 돌려준다.
- `dispose()` 뒤에 들어온 `run`은 거부한다. 차례를 기다리던 실행을 취소하면 곧바로 reject한다.

## Alternatives Considered

### 스마트 앱 컨트롤 끄기 (ADR-0002 유지)
- **장점**: 원래 설계 그대로 실제 gcc를 쓴다.
- **단점**: PC 전체의 보호 수준이 낮아진다. Windows 버전에 따라 다시 켜려면 초기화가 필요하다. 입문자 PC에도 같은 문제가 생긴다.
- **기각 이유**: 사용자가 선택하지 않았다.

### gcc 진단(`-fsyntax-only`) + WASM 실행
- **장점**: 에러 문구가 실제 gcc다.
- **단점**: 컴파일러를 두 개 써서 느려지고, 둘의 판단이 어긋날 수 있다. 브라우저 안에서 실행할 수 없어 서버가 필요하다.
- **기각 이유**: 사용자가 선택하지 않았다. clang 진단도 실제 컴파일러 메시지라서 학습 가치가 같다.

### WSL의 Linux gcc
- **기각 이유**: 설치돼 있지 않다. 관리자 권한과 재부팅이 필요하고, 입문자 배포에 너무 무겁다.

### Node HTTP 서버에서 WASM 실행
- **장점**: Node에서 개발하고 테스트하기 쉽다.
- **단점**: 로컬 서버라는 공격 표면과 "실행기 꺼짐" 상태가 그대로 남는다.
- **기각 이유**: 브라우저 안에서 실행하면 두 문제가 모두 사라진다. 대비책으로만 남긴다.

## Consequences

### Positive
- Windows 설정을 바꿀 필요가 없다. 입문자 PC에서도 Node와 브라우저만 있으면 된다.
- 사용자 코드가 파일, 네트워크, 프로세스에 접근할 수 없다. 로컬 서버가 없으므로 "외부 웹사이트가 내 PC에서 코드를 실행"하는 위험(반목표)이 구조적으로 사라진다.
- "실행기가 꺼져 있음" 상태가 없다. 개발 서버는 Vite 하나뿐이다.
- 처음 한 번 이후에는 컴파일이 빠르다(50~80ms).
- `verify:content`가 게임과 **같은 컴파일러와 같은 실행 환경**으로 정답을 계산한다.

### Negative
- 에러 문구가 gcc가 아니라 clang이다. 한국어 해설 표를 clang 메시지 기준으로 만든다.
- 의존성이 약 104MB다. 브라우저에서 처음 로딩할 때 몇 초가 걸린다(이후 캐시). 로딩 중 상태를 UI에 보여준다.
- wasm32에서는 포인터와 `size_t`가 4바이트다(`long`은 Windows와 같은 4바이트). 1~6장 콘텐츠는 포인터 크기에 의존하지 않게 쓴다. 7장 이후 포인터 단원에서 다시 확인한다.
- LLVM 스냅샷 빌드(`-git`)라서 버전을 정확히 고정하고, 올릴 때는 `verify:content` 전체를 다시 돌린다.
- 이미 설치한 MSYS2 gcc는 쓰지 않는다. 지워도 된다.

### Risks
- **Vite에서 큰 wasm 자산 로딩**: 의존성 사전 번들링(`optimizeDeps`)에서 제외하고 `new URL(..., import.meta.url)` 로딩이 그대로 동작하는지 M4 첫 작업에서 확인한다.
- **브라우저 탭 메모리**: 컴파일러가 수백 MB를 쓸 수 있다. 컴파일러 Worker를 하나만 띄워 재사용한다.
- **무한 출력**: 최소 WASI 구현에서 바이트 수를 세다가 64KB에서 실행을 끊는다.
- **컴파일러 메모리**: 컴파일러가 쓰는 메모리는 clang의 wasm32 최대치(4GiB)와 15초 컴파일 제한으로만 묶인다. 매크로를 거듭 펼치는 짧은 소스로 호스트 메모리를 약 2GiB까지 쓰게 할 수 있다(M2 보안 리뷰 M2). 출력 상한을 둔 `clang -E` 사전 단계나 메모리 최대치를 고친 컴파일러 같은 완화책은 M4로 넘긴다.
  - M4 판정: 완화하지 않고 로컬 단일 사용자라 수용한다. 15초 컴파일 제한과 Worker 종료에만 맡긴다. 이 컴파일러로 코드를 돌리는 사람은 학습자 자신뿐이다. 사전 단계를 두면 모든 컴파일을 두 번 돌려 느려지고, wasm을 고치면 yowasp를 올릴 때마다 무결성 해시를 다시 맞춰야 한다. 이 판정이 틀리면 매크로 폭탄 같은 코드가 탭을 죽일 수 있다. 진행도는 자동 저장되므로 잃는 것은 편집 중인 코드뿐이다.
- **출력 스트리밍**: 시간 제한을 넘은 실행은 그 전에 찍은 출력을 돌려주지 않는다.
  - M4 판정: 시간 초과 전 출력을 스트리밍하지 않는다. 그러려면 SharedArrayBuffer와 교차 출처 격리(COOP/COEP)가 필요하다. 결과 화면이 시간 초과 전 출력은 보여 줄 수 없다고 알리는 것으로 충분하다. 이 판정이 틀리면 무한 루프를 디버깅하기가 조금 불편하다.
- **큰 전역 배열의 컴파일 시간**: 0으로 채운 큰 전역 배열은 clang/wasm-ld에서 느리게 컴파일된다(16MB 약 6.6초, 40MB 약 40초라 15초 컴파일 제한에 걸린다). 배열 단원을 만들 때 다시 확인한다.
- **브라우저 자산의 무결성**: yowasp는 wasm 모듈 4개와 29MB tar를 `fetch(new URL(..., import.meta.url))`로 받으며 무결성 검사를 하지 않는다. 브라우저(M4)에서는 이 자산을 앱과 같은 출처(origin)에서 직접 호스팅한다.
