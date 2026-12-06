# ADR-0001: 웹 React + Canvas(pixelfx) 모노레포

**Date**: 2026-12-06
**Status**: accepted
**Deciders**: 사용자 (인터뷰), Claude (제안)

## Context

C 학습용 성장형 픽셀 RPG를 로컬에서 먼저 만든다. 화면 대부분은 설명, 퀴즈, 코드 에디터, 메뉴 같은 텍스트·폼 UI이고, 보스전과 레벨업 연출만 픽셀 애니메이션이 필요하다. 이펙트는 pixelfx(JS/Canvas, 의존성 없음)를 쓴다. 나중에는 C++ 트랙과 입문자 배포로 확장한다.

## Decision

npm workspaces 모노레포로 구성한다.

| 패키지 | 내용 |
|---|---|
| `apps/web` | Vite + React + TS. 학습 UI는 DOM, 전투·연출은 `<canvas>` + pixelfx |
| ~~`apps/runner`~~ → `packages/runner` | ~~Node 로컬 실행기 (ADR-0002)~~ → 브라우저·Node 공용 WebAssembly 실행 패키지 (ADR-0004) |
| `packages/core` | 순수 TS 게임 로직 |
| `packages/content` | 데이터 기반 콘텐츠 |

## Alternatives Considered

### Phaser 엔진 + DOM 오버레이
- **장점**: 타일맵, 캐릭터 이동, 스프라이트 애니메이션이 풍부하다.
- **단점**: 학습 UI(긴 텍스트, 에디터, 폼)를 엔진 위의 오버레이로 다뤄야 해서 복잡하다. 테스트하기도 어렵다.
- **기각 이유**: 게임 핵심이 노드형 월드맵과 턴제 전투라 엔진 기능이 거의 필요 없다.

### 바닐라 TS + Canvas
- **장점**: 의존성이 가장 적다.
- **단점**: 퀴즈, 메뉴, 에디터 UI를 전부 손으로 만들어야 한다.
- **기각 이유**: 화면이 늘어날수록 유지보수 비용이 커진다.

### Godot / 터미널(TUI)
- **기각 이유**: 사용자가 웹 브라우저 게임을 선택했다.

## Consequences

### Positive
- 학습 UI는 React와 React Testing Library로 쉽게 만들고 테스트한다. E2E는 Playwright로 한다.
- core가 UI와 분리되어 있어 게임 규칙을 TDD로 빠르게 검증할 수 있다.
- pixelfx를 변환 없이 그대로 쓴다.

### Negative
- 자유 이동 맵이나 복잡한 애니메이션이 필요해지면 직접 구현해야 한다.
- React의 렌더링 주기와 캔버스 rAF 루프를 분리해야 한다(`usePixelStage` 훅).

### Risks
- **StrictMode 이중 마운트 때문에 rAF 루프가 두 번 도는 문제**: cleanup에서 반드시 취소하고, 생명주기 테스트로 확인한다.
