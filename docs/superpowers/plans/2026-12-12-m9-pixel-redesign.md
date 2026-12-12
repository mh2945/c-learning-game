# M9 픽셀 재디자인 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 전투 배경, 주인공 3명(키 32칸), 보스 6명을 한 가지 스타일(큰 면, 먹선 없음, 부드러운 빛)로 다시 그린다.

**Architecture:** 그림은 지금처럼 코드 속 문자 그림이고 자세 엔진(`fx/pose.ts`)과 동작 시간표(`battle/motion.ts`)는 그대로 쓴다. 배경은 그림과 빛을 함께 만들고, 빛은 무대 캔버스 위의 두 번째 캔버스에 한 번만 그린다. 시안(`.superpowers/redesign-spike/`)의 그림과 색을 옮기되 코드는 새로 쓴다.

**Tech Stack:** TypeScript 6 strict ESM, React 19, Vitest + Testing Library, Playwright(시스템 Edge). 새 의존성은 없다.

**Spec:** `docs/superpowers/specs/2026-12-12-pixel-redesign-design.md`

**실행:** 주 세션이 직접 한다. PR마다 합치기 전에 새 리뷰어 하나가 전체 차이를 본다.

## Global Constraints

- 무대 320×180, 바닥 윗줄 y 150, 주인공 x 96, 보스 x 214. `motion.ts`, `pose.ts`, `vendor/pixelfx`, core, 저장 형식은 바꾸지 않는다.
- 주인공 칸 44×35(몸은 아래 32줄, 발 가운데 x 22, 발은 맨 아랫줄). 보스 칸 40×38.
- 부위마다 명암 2~3단계, 먹선 없음, 입과 코 없음.
- 네온 색값: 무당 `#6FC3FF` `#2B8CE3`, 소림 `#FFB938` `#D26220`, 마교 `#FF4A5C` `#C42A36`. 한 사람에 40칸 이하, 흰 심 10칸 이하. `#41E0A8`은 보스만 쓴다.
- 배경 네온은 분홍, 파랑, 보라, 호박색만 쓴다.
- 주인공 팔레트에 망토의 이름표 `E` `q` `Q` `Y`를 쓰지 않는다.
- 산나비의 인물, 의상, 장면을 옮기지 않는다. 사슬과 갈고리 팔을 그리지 않는다. 사용자가 보낸 그림을 저장소에 넣지 않는다.
- 움직임 줄이기: 입자 없음, 반사 흔들림 없음.
- 코드 주석은 영어, 화면 문구는 합니다체다.

## Review Focus

1. 브라우저가 빛 캔버스의 2D 컨텍스트를 주지 않아도 전투는 빛 없이 그대로 된다(Task 2).
2. 무대가 1배로 줄거나 창 크기가 바뀌어도 빛이 그림과 같은 자리에 겹친다(Task 2).
3. 전투 중에 움직임 줄이기를 켜면 입자가 바로 사라지고 반사가 멈춘다(Task 3).
4. 문파가 없는 옛 저장과 `cape-red`를 입은 저장이 새 그림으로 열린다(Task 4).
5. 보스가 흩어져 사라질 때 바닥의 반사도 같이 사라진다(Task 3).

---

## PR 1: 전투 배경 (`feat/m9-stage`)

### Task 1: 배경 그림과 빛 그림

**Files:**
- Rewrite: `apps/web/src/battle/stage-bg.ts`
- Create: `apps/web/src/battle/stage-signs.ts`(간판 글자 행), `apps/web/src/battle/bloom.ts`(빛 번짐)
- Create: `apps/web/src/battle/stage-bg.test.ts`(`choreography.test.ts`의 `paintStage` 묶음을 옮긴다), `apps/web/src/battle/bloom.test.ts`

**Interfaces:**
- Produces: `interface StagePicture { pixels: Uint32Array; glow: Uint32Array }`, `paintStage(): StagePicture`(늘 새로 그림), `stagePicture(): StagePicture`(처음 한 번만 그리고 기억함), `bloom(light: Float32Array, w: number, h: number): Uint32Array`(빛 RGB → 번진 불투명 그림)

- [ ] **Step 1: 실패하는 테스트.** 확인할 것:
  - `pixels`와 `glow`의 길이가 320×180이고 모두 불투명하다.
  - 두 번 그려도 같은 그림이다. `stagePicture()`는 같은 객체를 돌려준다.
  - y 150 줄은 한 색이고 y 149 줄과 다르다.
  - 배경에 `#41E0A8`과 `#FF4A5C`가 없다.
  - 두 사람의 머리 뒤(x 77~123, x 194~234, y 110~126)의 가장 밝은 칸의 밝기가 0.5 이하다.
  - `bloom`: 빛 한 칸은 가운데가 가장 밝고 좌우가 같으며, 빛이 없으면 온통 검정이다.
- [ ] **Step 2:** `npx vitest run src/battle/stage-bg.test.ts src/battle/bloom.test.ts` → 실패
- [ ] **Step 3: 구현.** 그림은 시안 `scene.mjs`의 `paint`를 옮긴다. 번짐은 반지름 1, 4, 10의 상자 흐림 세 번씩을 0.35, 0.55, 0.75로 더한다. 창을 미끄러뜨려 합을 구해 반지름과 상관없이 같은 시간이 들게 한다.
- [ ] **Step 4:** 같은 명령 → 통과. 브라우저에서 `stagePicture()` 첫 호출이 100ms 이하인지 잰다.
- [ ] **Step 5: 커밋** `feat(web): paint the battle's neon city and its light`

### Task 2: 빛 층

**Files:**
- Modify: `apps/web/src/fx/usePixelStage.ts`, `apps/web/src/screens/battle/BattleScreen.tsx`, `apps/web/src/screens/battle/battle.css`
- Test: `apps/web/src/fx/usePixelStage.test.tsx`

**Interfaces:**
- Consumes: `stagePicture()`
- Produces: `PixelStageOptions.glow?: { canvasRef: RefObject<HTMLCanvasElement | null>; picture: Uint32Array }`

- [ ] **Step 1: 실패하는 테스트.**
  - 빛 캔버스에는 프레임이 여러 번 지나도 `putImageData`가 한 번만 불린다.
  - 빛 캔버스의 CSS 크기가 무대 캔버스와 늘 같다(배율 1과 3).
  - 흔들림 `[dx, dy]`와 배율 s에서 빛 캔버스의 `transform`이 `translate(dx*s px, dy*s px)`이다.
  - 빛 캔버스의 `getContext`가 null이어도 루프가 돈다. `glow`가 없으면 지금과 같다.
- [ ] **Step 2:** `npx vitest run src/fx/usePixelStage.test.tsx` → 실패
- [ ] **Step 3: 구현.** CSS `.battle-stage__glow`: 무대 캔버스와 같은 격자 칸, `mix-blend-mode: screen`, `image-rendering: auto`, `pointer-events: none`, HUD 아래.
- [ ] **Step 4:** 같은 명령 → 통과
- [ ] **Step 5: 커밋** `feat(web): lay the city's light over the stage`

### Task 3: 반사, 입자, 무기의 빛

**Files:**
- Modify: `apps/web/src/battle/fighters.ts`, `apps/web/src/screens/battle/BattleScreen.tsx`
- Create: `apps/web/src/battle/motes.ts`
- Test: `apps/web/src/battle/fighters.test.ts`, `apps/web/src/battle/motes.test.ts`

**Interfaces:**
- Produces: `drawMotes(frame: Frame, now: number, reducedMotion: boolean): void`. `drawFighter`의 모양은 그대로다.

- [ ] **Step 1: 실패하는 테스트.**
  - 입자는 26개 이하의 칸을 칠하고, `now`가 바뀌면 자리가 바뀐다. 움직임 줄이기에서는 한 칸도 칠하지 않는다.
  - `drawFighter`는 y 151 아래에 불투명하지 않은 칸을 남긴다(반사). 움직임 줄이기에서는 `now`가 달라도 같은 자리다.
  - 그리지 않은 보스(`bossGone`)는 반사도 없다.
  - 네온 칸에서 4칸 떨어진 곳까지 빛이 닿고 5칸에는 닿지 않는다. 네온 칸 자신의 색은 그대로다.
- [ ] **Step 2:** `npx vitest run src/battle` → 실패
- [ ] **Step 3: 구현.** 반사는 키를 0.55배로 눌러 뒤집고 알파 0.22로 칠한다. 순서는 입자, 반사, 그림자, 잔상, 몸이다.
- [ ] **Step 4:** `npx vitest run src/battle` → 통과
- [ ] **Step 5:** 전투 화면을 1280×720, 1920×1080, 390×844에서 찍어 본다. 필살기(무대 1배)와 움직임 줄이기도 본다.
- [ ] **Step 6: 커밋** `feat(web): mirror the fighters in the wet floor`
- [ ] **Step 7:** `npm run check`, `npm run e2e` 통과 → 리뷰 → PR → 합치기

## PR 2: 주인공 (`feat/m9-heroes`)

### Task 4: 서 있는 그림과 망토

**Files:**
- Rewrite: `apps/web/src/art/heroes.ts`
- Modify: `apps/web/src/art/sprites.ts`
- Test: `apps/web/src/art/sprites.test.ts`, `apps/web/src/fx/actor.test.ts`, `apps/web/src/screens/character/CharacterScreen.test.tsx`

**Interfaces:**
- Produces: `HERO_GRID = { w: 44, h: 35, waist, belt, shoulder } as const`, `HEROES[f]: { rows; tail; pal }`(`rows`는 꼬리를 포함한 그림, `tail`은 목도리 꼬리 칸만), `CAPE_ROWS`(44×35). `heroSprite`의 모양은 그대로다.

- [ ] **Step 1: 테스트를 새 약속으로 고친다.** 확인할 것:
  - 세 그림이 44×35이고 맨 아랫줄에 발이 있으며, 발의 가운데가 x 22다.
  - 먹선 색 `#1F2430`이 없다. 네온은 40칸 이하, 흰 심은 10칸 이하다.
  - 비급서 칸이 세 사람 모두 같다. 망토 이름표를 쓰지 않는다.
  - `cape-red`를 입으면 꼬리 색만 쓰던 칸이 망토이거나 비어 있고, 목의 문파 색은 남는다.
  - 문파 네온, 녹청 금지, `null` 문파는 무당이라는 테스트는 그대로 둔다.
- [ ] **Step 2:** `npx vitest run src/art src/fx/actor.test.ts` → 실패
- [ ] **Step 3: 그린다.** 시안 `hero2.mjs`의 32칸 그림을 행 문자열로 옮긴다(x에 4, y에 3을 더한다). 이름표와 네온 색값을 위 제약에 맞춘다.
- [ ] **Step 4:** 같은 명령 → 통과. 6배로 그려 눈으로 본다.
- [ ] **Step 5: 커밋** `feat(web): redraw the heroes 32 cells tall`

### Task 5: 공격 자세와 `Rig`

**Files:**
- Modify: `apps/web/src/art/frames.ts`, `apps/web/src/battle/fighters.ts`
- Test: `apps/web/src/art/frames.test.ts`, `apps/web/src/battle/fighters.test.ts`

**Interfaces:**
- Consumes: `HERO_GRID`, `HEROES`
- Produces: `Figure.rim: boolean`(보스의 옛 그림만 true. Task 9에서 없앤다)

- [ ] **Step 1: 테스트.**
  - 네 그림 모두 발이 바닥에 있다. 타격은 발 가운데에서 18칸 이상, 당김보다 4칸 넘게 더 나간다.
  - 문파마다 타격이 닿는 거리가 지금과 2칸 이내로 같다(지금 값을 먼저 재서 상수로 적는다).
  - 눈을 깜박이면 눈 칸만 바뀐다. 번쩍임에서 어두운 칸은 `#4A1410`, 밝은 칸은 `#FF7A6B`이고 두 색이 모두 나온다.
- [ ] **Step 2:** `npx vitest run src/art/frames.test.ts src/battle/fighters.test.ts` → 실패
- [ ] **Step 3: 그린다.** 문파마다 당김, 돌진(당김 + 벌린 다리), 타격. 번쩍임의 경계는 밝기 0.3이다.
- [ ] **Step 4:** `npx vitest run` → 통과. 자세 네 장을 늘어놓아 눈으로 본다.
- [ ] **Step 5: 커밋** `feat(web): redraw the heroes' attacks`

### Task 6: 다른 화면과 방향 문서

**Files:**
- Modify: `apps/web/src/art/SpriteCanvas.tsx`, `apps/web/src/screens/title/FactionShelf.tsx`, `apps/web/src/screens/title/faction-shelf.css`, `docs/design/2026-12-11-bigeupseo-direction.md`(§13)
- Test: `apps/web/src/screens/title/` 안의 기존 테스트

**Interfaces:**
- Produces: `trimColumns(rows: readonly string[]): string[]`(`art/sprites.ts`, 양옆의 빈 열만 자른다)

- [ ] **Step 1: 테스트.** `trimColumns(['..a.', '.b..'])`는 `['.a', 'b.']`다. 모두 빈 그림은 빈 행을 돌려준다. 문파 책장의 캔버스 폭이 44보다 작다.
- [ ] **Step 2:** 실패 확인 → **Step 3: 구현.** 600px 이하에서는 CSS로 2배 크기를 쓴다.
- [ ] **Step 4:** 문파 선택(1280px, 390px), 캐릭터, 레벨 업 화면을 찍어 본다. 가로 스크롤이 없어야 한다.
- [ ] **Step 5:** §13에 설계의 스타일 규칙과 칸 약속을 적는다.
- [ ] **Step 6: 커밋** `feat(web): fit the wider heroes on the shelf` → `npm run check`, `npm run e2e` → 리뷰 → PR → 합치기

## PR 3: 보스 (`feat/m9-bosses`)

### Task 7: 무성객과 허상수 / Task 8: 역산마와 잔류객 / Task 9: 쌍갈래 검마와 윤회마군

세 과제의 모양이 같다.

**Files:**
- Rewrite: `apps/web/src/art/bosses/c01.ts`, `c02.ts` / `c03.ts`, `c04.ts` / `c05.ts`, `c06.ts`
- Modify: `apps/web/src/art/frames.ts`(`BOSS_RIGS`)
- Test: `apps/web/src/art/sprites.test.ts`, `apps/web/src/art/frames.test.ts`

**읽혀야 하는 한 가지:** 무성객은 가린 입, 허상수는 빈 소매와 떠도는 조각, 역산마는 거꾸로 든 주판, 잔류객은 삿갓과 물방울, 쌍갈래 검마는 두 칼, 윤회마군은 등 뒤의 깨진 고리다.

- [ ] **Step 1: 테스트.** 다시 그린 보스는 `#1F2430`이 없고 키가 36~38칸이다. 매듭, 눈 이름표, 네온, `Rig` 테스트는 뜻을 그대로 두고 `WAIST_ROWS`만 새 그림에 맞춘다.
- [ ] **Step 2:** `npx vitest run src/art` → 실패
- [ ] **Step 3: 그린다.** 3등신 안팎, 스타일 규칙 1~5. `Rig`의 허리, 팔, 천을 다시 적고 그 보스의 `rim`을 끈다.
- [ ] **Step 4:** `npx vitest run src/art src/battle` → 통과. 새 배경 위에서 주인공과 나란히 본다.
- [ ] **Step 5: 커밋** `feat(web): redraw <두 보스의 장>`

**Task 9의 마무리**
- [ ] `Figure.rim`과 전투의 회색 테두리를 없앤다(레벨 업 화면의 테두리는 남긴다).
- [ ] 세 문파 × 여섯 보스의 전투 화면 18장을 한 장에 모아 본다.
- [ ] 전투 화면의 프레임 시간 중앙값이 17ms 이하인지 잰다.
- [ ] `npm run check`, `npm run e2e` → 리뷰 → PR → 합치기
