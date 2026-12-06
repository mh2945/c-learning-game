# ADR-0002: 코드 채점은 로컬 gcc 실행기 (교체 가능한 CodeRunner)

**Date**: 2026-12-06
**Status**: superseded by [ADR-0004](0004-wasm-sandbox-runner.md) — 스마트 앱 컨트롤이 gcc가 만든 exe 실행을 차단해 WebAssembly 샌드박스로 바꿨다. 아래 보안 장치는 ADR-0004의 대비책(Node HTTP 서버)에서만 쓴다.
**Deciders**: 사용자 (인터뷰: "혼합: 퀴즈 + 로컬 gcc"), Claude (제안)

## Context

학습 효과의 핵심은 직접 C 코드를 쓰고, 실제 컴파일 에러를 보고, 고치는 경험이다. 그런데 개발 PC(Windows 11)에는 C 컴파일러가 없고 MSYS2 ucrt64만 있다. MVP는 로컬 전용이지만, 나중에 입문자에게 배포하면 그들의 PC에는 gcc가 없을 수 있다.

## Decision

- 개념 확인은 즉시 채점되는 퀴즈 4종으로 한다.
- 코딩 미션은 로컬 Node 실행기(`apps/runner`)가 ucrt64 gcc로 컴파일하고 테스트를 돌려 채점한다.
- 웹은 core의 `CodeRunner` 인터페이스로만 실행기를 호출한다. 그래서 나중에 WASM이나 원격 샌드박스로 바꿀 수 있다.

## Alternatives Considered

### 브라우저 내 실행 (WASM clang / C 인터프리터)
- **장점**: 설치도 서버도 필요 없어 배포가 쉽다.
- **단점**: clang-wasm은 수십 MB이고, 인터프리터(JSCPP, picoc 계열)는 C의 일부만 지원한다. 에러 메시지도 실제 gcc와 다르다.
- **기각 이유**: MVP에서는 실제 툴체인 경험이 더 중요하다. 다만 배포 단계에서 다시 검토할 후보로 남긴다.

### 퀴즈만 사용
- **장점**: 가장 빨리 만들 수 있다.
- **단점**: 직접 코딩하는 경험이 없다.
- **기각 이유**: 사용자가 혼합 방식을 선택했다.

## Consequences

### Positive
- 실제 gcc 에러와 경고를 경험하고, 한국어 해설을 덧붙일 수 있다.
- 같은 실행기로 콘텐츠 정답을 자동 검증할 수 있다(`verify:content`).

### Negative
- gcc 설치가 필요하다(`pacman -S mingw-w64-ucrt-x86_64-gcc`).
- 실행기를 따로 띄워야 한다. 웹과 함께 실행하는 스크립트로 해결한다.
- 컴파일에 약 1초가 걸리고, Windows Defender가 새 exe를 검사하면 더 지연된다.
- Windows에는 Job Object 없이 메모리 제한을 걸 수 없다. MVP에서는 이 위험을 감수한다.

### Risks
- **보안 (RCE)**: 127.0.0.1 바인딩만으로는 부족하다. 다른 웹사이트가 localhost로 요청을 보낼 수 있고, DNS rebinding도 가능하다.
  → 1차 방어는 Origin 정확 일치(`http://127.0.0.1:5173`), Host 검사, `Content-Type: application/json` 강제(다른 출처 요청은 사전 확인 단계에서 차단), CORS 미허용이다. 랜덤 토큰은 Vite를 거치지 않는 직접 호출을 막는 보조 수단이다. 프록시가 모든 요청에 토큰을 붙이므로 토큰만으로는 방어가 되지 않는다. 본문은 64KB로 제한한다. ecc:security-reviewer 리뷰를 필수로 거친다.
- **멈춘 프로그램**: 무한 루프나 입력을 기다리는 scanf.
  → stdin을 즉시 닫고, 2초 제한 후 `taskkill /T /F`로 종료하고, 출력을 64KB로 제한한다.
- **출력 손실**: 강제 종료되면 stdout 버퍼에 남은 출력이 사라진다.
  → `_IONBF` 헬퍼를 링크해 stdout을 무버퍼로 만든다.
- **줄바꿈과 인코딩**: Windows는 CRLF로 출력하고, 한글 인코딩이 어긋날 수 있다.
  → 비교 전에 개행을 정규화하고, UTF-8 charset 플래그를 쓰고, `TextDecoder('utf-8')`로 디코딩한다.
