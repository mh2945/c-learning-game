# M7 C언어 비급서 컨셉 전환 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 활자 공방 세계를 무림 비급서로 바꾼다. 문파 선택(무당, 소림, 마교), 장마다 서막 두루마리와 실제 역사 상자, 혼돈문 보스 6명, 새 이름 "C언어 비급서"를 넣는다. 문제, 성장 규칙, 채점은 그대로 둔다.

**Architecture:**
- 세이브 v2(문파, 본 서막)와 칭호 별칭, 서막 판정은 `packages/core`의 순수 함수로 TDD한다(Task 1~3).
- 서막은 장마다 `prologue.yaml`로 콘텐츠 패키지에 두고, 파이프라인이 번들의 `chapter.prologue`로 싣는다(Task 4~7).
- 콘텐츠 소재는 장마다 하나씩 다시 쓴다(Task 8~13).
- 웹은 문구, 주인공 3종, 문파 선택, 서막 화면, 보스와 무대 그림 순서로 바꾼다(Task 14~21).

**Tech Stack:** Node 26(타입 스트리핑), TypeScript 6 strict ESM, zod 4, React 19, Vite, Vitest + Testing Library, Playwright(시스템 Edge), pixelfx(벤더 복사본)

**Spec:** `docs/superpowers/specs/2026-12-11-bigeupseo-concept-design.md`(정본)와 `docs/design/2026-12-11-bigeupseo-direction.md`(화면 방향). 둘이 다루지 않는 규칙은 `docs/superpowers/specs/2026-12-06-c-learning-game-design.md`와 `docs/design/2026-12-06-visual-direction.md`를 따른다.

**선행 조건:** main `55b4920` 위의 `feat/m7-bigeupseo` 브랜치. 설계 문서 커밋은 `5badb8e`이다.

**덧붙임 (2026-12-11, 사용자 결정):** Task 18을 마친 뒤 사용자가 "먼 미래의 사이버 무림"을 얹었다(설계 §14, 화면 방향 §11). 화면의 토큰과 틀은 그대로이고, 미래는 그림과 서막 장면 글에만 들어간다. 그래서 Task 22(서막의 미래 틀)와 Task 23(주인공 사이버 부품)을 더하고, Task 19~21의 그림 방향을 §11로 바꾼다. **실행 순서:** 22 → 23 → 19 → 20 → 21.

**덧붙임 2 (2026-12-11, 사용자 컨셉 시트):** 사용자가 캐릭터 컨셉 시트(`docs/superpowers/컨셉아트.png`)를 주었다. 그림은 이제 시트가 이끌고, 화면 방향 §12가 시트를 픽셀 지시로 옮긴다. 주인공을 시트대로 다시 그리는 Task 24를 더하고, Task 19~21은 §11 위에 §12를 따른다(§12가 다른 곳은 §12가 이긴다). 그림 작업은 따로 꾸린 그림 세션(아트 디렉터와 그림 담당)이 맡고, 서로 다른 체크아웃에서 함께 진행한 뒤 체리픽으로 모은다.

## Global Constraints

- 화면 문구, 콘텐츠(레슨, 문항, 미션), 서막의 해설 장면(`speaker` 없음), 실제 역사 상자는 한국어 합니다체다. 서막에서 `speaker`가 있는 장면의 `text`만 설계 §5.4의 말투를 쓴다: 무당 사부 하게체, 소림 사부 하오체, 마교 사부 해라체, 혼돈문 고수 반말(해라체), 실존 고수 하오체. 주인공은 말하지 않는다.
- 숫자나 이름 바로 뒤에 받침에 따라 바뀌는 조사를 붙이지 않는다.
- 식별자와 코드 주석은 영어다.
- 문파 ID는 `mudang`, `sorim`, `magyo`로 영구 고정한다. 보스, 노드, 개념, 문항, 미션 ID는 바꾸지 않는다.
- 세이브: `SAVE_SCHEMA_VERSION = 2`. `saveSchema`의 키 순서는 `newSave`가 만드는 객체와 같아야 한다(왕복 비교가 JSON 문자열로 한다).
- CSS 클래스 이름과 디자인 토큰은 바꾸지 않고, 새 토큰도 만들지 않는다. 문파 색: 무당 `--indigo`, 소림 `--cover`, 마교 `--seal` + `--ink`.
- 은유는 제목, 장식, 상태 이름에만 쓴다. 버튼과 오류는 하는 일을 쉬운 말로 말한다("다음", "건너뛰기", "비급 펼치기", "지도로").
- 책 PDF(`c_main.pdf`, `cpp_main.pdf`)와 `tools/.reference/`는 열지 않는다. 모든 문장은 새로 쓴다. `npm run verify:originality`가 통과해야 한다.
- 실존 인물은 실명에 별호를 붙인 존경받는 고수로만 그린다. 악역, 우스개, 다툼은 지어낸 인물이 맡는다. 실존 인물의 지어낸 대사는 한 장에 두 줄까지다.
- 역사 사실은 출처 페이지를 직접 열어 확인한 것만 쓴다. 출처는 cppreference, 위키백과, Bell Labs나 저자 본인이 펴낸 1차 자료다. 모든 사실은 `docs/story/c-history-facts.md`에 `id | 연도 | 사실 | 출처 URL | 확인일` 꼴로 적는다.
- 서막 규칙:
  - 장면 `text`는 160자(코드 포인트) 이하다.
  - 장면 순서는 문파별 도입 1~2개 → 공통 3~4개 → 문파별 마무리 정확히 1개다.
  - `history`는 2~5개이고, `source`는 `https://`로 시작한다.
- 그림:
  - 코드 픽셀 행(`*_ROWS`)으로 직접 그린다. 주인공은 24×38이고 기본 체형 칸(발 위치, 어깨선)을 지킨다. 보스는 40×38이고 `apps/web/src/art/bosses/c0N.ts`에 하나씩 둔다.
  - 기존 게임이나 작품의 캐릭터를 흉내 내지 않는다. 소림, 무당 같은 일반 무협 소재는 써도 된다.
  - ppgen(perfectpixel)은 쓰지 않는다.
- `prefers-reduced-motion`과 설정의 "움직임 줄이기"를 존중한다. 서막 두루마리는 움직임을 줄이면 펼침 없이 보인다.
- 게임 규칙은 core의 순수 함수에 두고 TDD로 쓴다. 웹은 core가 돌려준 값을 보여 준다.
- 스마트 앱 컨트롤 때문에 새로 컴파일한 네이티브 실행 파일은 실행하지 않는다. Playwright 브라우저를 내려받지 않고 시스템 Edge를 쓴다.
- `eslint.config.js`는 고치지 않는다. lint를 우회하는 주석도 달지 않는다.
- 사이버 무림(설계 §14, 화면 방향 §11):
  - 네온 색(청람 `#6FC3FF`, 호박 `#FFB938`, 인주 `#FF4A5C`, 녹청 `#41E0A8`)과 강철 색은 그림 모듈의 팔레트 값으로만 둔다. `tokens.css`에 더하지 않는다.
  - 녹청 네온 `#41E0A8`은 혼돈문(보스) 전용이다. 주인공과 주인공 효과는 자기 문파의 네온만 쓴다.
  - 사슬이나 갈고리가 달린 팔은 아무에게도 그리지 않는다. (주인공의 기계 부품은 사용자 컨셉 시트를 따른다. 마교의 기계 왼팔은 시트에 있으므로 그린다. 화면 방향 §12.)
  - 산나비는 분위기만 참고한다. 그 게임의 인물, 도시, 고유 장치, 이야기, 화면 구성, 색 구성은 따오지 않는다.
  - 미래 이야기는 서막의 장면 글에만 쓴다. 실제 역사 상자(`history`)는 바꾸지 않는다.

## Review Focus

1. **노드에 들어가는 길이 여럿이다.** 지도, 미션 결과의 "다음: <노드>", 퀴즈 결과의 "미션으로"가 모두 노드를 연다. 어느 길로 새 장의 첫 노드에 들어가도 그 장의 서막이 한 번 나와야 한다. Task 18에서 화면 이동을 모두 `store.openNode`로 모으고 테스트한다.
2. **키 한 번에 동작 하나.** 서막 화면에서 초점이 "건너뛰기"에 있을 때 Space를 누르면 건너뛰기만 일어나야 한다. "다음"으로 한 장 넘기는 일이 같이 일어나면 안 된다. Enter도 같다. Task 18에서 테스트한다.
3. **옛 세이브를 여는 길이 둘이다.** 저장소에서 불러올 때와 JSON을 가져올 때다. 두 경우 모두 칭호 이름이 바뀌어야 하고, 제목 화면 밖의 어느 화면보다 먼저 문파 선택 창이 떠야 한다. Task 2(칭호)와 Task 17(창)의 store/App 테스트에서 다룬다.
4. **서막 글에 C 조각이 들어간다.** `printf("%d\n")`이나 `<stdio.h>` 같은 글이 해석되지 않고 그대로 보여야 한다. Task 18에서 테스트한다.
5. **다시 보기는 진행에 영향을 주지 않는다.** 지도의 "서막 다시 보기"는 `seenPrologues`를 바꾸지 않고, 끝나면 노드가 아니라 지도로 돌아가야 한다. Task 18에서 테스트한다.

---

## 파일 구조

| 파일 | 맡는 일 | Task |
|---|---|---|
| `packages/core/src/schema/ids.ts` | `FACTION_IDS`, `factionIdSchema`, `FactionId` | 1 |
| `packages/core/src/save/schema.ts`, `save/save.ts` | 세이브 v2, `MIGRATIONS[1]`, `newSave(name, faction, clock)` | 1 |
| `packages/core/src/faction.ts` (새) | `setFaction` | 1 |
| `packages/core/src/titles.ts` (새) | `normalizeTitles` | 2 |
| `packages/core/src/schema/content.ts` | `reward.titleAliases`, `prologueSchema`, `chapter.prologue` | 2, 3 |
| `packages/core/src/prologue.ts` (새) | `prologueScenes`, `pendingPrologue`, `markPrologueSeen` | 3 |
| `packages/content/src/source/schema.ts` | `bossSourceSchema.reward.titleAliases`, `prologueSourceSchema` | 2, 4 |
| `packages/content/src/source/load.ts` | `prologue.yaml` 읽기 | 4 |
| `packages/content/src/originality/units.ts` | 서막 문장을 서막 파일 위치로 모으기 | 4 |
| `packages/content/src/verify/structure.ts` | 별칭 검사, 서막 구조 검사, 서막 필수 검사 | 2, 4, 7 |
| `packages/content/chapters/0N-*/prologue.yaml` (새) | 서막 6편 | 5~7 |
| `docs/story/c-history-facts.md` (새) | 사실과 출처 목록 | 5~7 |
| `packages/content/chapters/0N-*/**` | 소재 다시 쓰기 | 8~13 |
| `apps/web/src/art/heroes.ts` (새), `art/sprites.ts` | 주인공 3종, `heroSprite(faction, cosmetics)` | 15 |
| `apps/web/src/app/factions.ts` (새) | 문파 표시 정보, `titleText` | 16 |
| `apps/web/src/screens/title/FactionShelf.tsx` (새) | 책등 세 권 라디오 그룹 | 16 |
| `apps/web/src/app/FactionGate.tsx` (새) | 문파가 없는 세이브의 선택 창 | 17 |
| `apps/web/src/screens/prologue/PrologueScreen.tsx` (새) | 두루마리 화면 | 18 |
| `apps/web/src/art/bosses/c01.ts` … `c06.ts` (새) | 보스 그림 | 19 |
| `apps/web/src/battle/stage-bg.ts` (`workshop-bg.ts`에서 이름 바꿈), `screens/title/TitleArt.tsx` | 무대와 표지 | 20 |

---

### Task 1: 문파 ID와 세이브 v2

**Files:**
- Modify: `packages/core/src/schema/ids.ts`, `packages/core/src/save/schema.ts`, `packages/core/src/save/save.ts`, `packages/core/src/index.ts`
- Create: `packages/core/src/faction.ts`
- Modify (호출부): `newSave`를 부르는 모든 곳(core·web 테스트, `apps/web/src/state/store.ts`, `apps/web/src/screens/title/NewGameDialog.tsx`)
- Test: `packages/core/src/save/save.test.ts`, `packages/core/src/faction.test.ts`

**Interfaces:**
- Produces:
  - `FACTION_IDS = ['mudang', 'sorim', 'magyo'] as const`, `factionIdSchema = z.enum(FACTION_IDS)`, `type FactionId` (ids.ts)
  - `SAVE_SCHEMA_VERSION = 2`
  - `player = { name, faction: FactionId | null, totalXp, equippedTitle, titles, cosmetics }`. `faction`은 `name` 바로 뒤에 둔다.
  - `progress = { completedNodes, mastery, quizHistory, missionHints, cleanMissions, seenPrologues: ChapterId[] }`
  - `newSave(name: string, faction: FactionId | null, clock: Clock): SaveData`
  - `MIGRATIONS[1]`: `player.faction = null`, `progress.seenPrologues = []`를 더한다.
  - `setFaction(save: SaveData, faction: FactionId): SaveData`. 같은 문파면 같은 객체를 돌려준다. 다르면 `player.faction`만 바꾼다.
  - 웹 `GameStore.newGame(name: string, faction: FactionId | null): void`. 이 Task에서 `NewGameDialog`는 `null`을 넘긴다. 문파 고르기는 Task 16이 붙인다.

- [ ] **Step 1: 실패하는 테스트를 쓴다**
  - `newSave puts the faction and an empty seenPrologues`: `newSave('검객', 'sorim', clock).player.faction === 'sorim'`, `progress.seenPrologues`는 `[]`, `schemaVersion === 2`
  - `migrates a version 1 save`: v1 객체(지금 `newSave` 결과에서 `faction`과 `seenPrologues`를 빼고 `schemaVersion: 1`)를 `serializeSave` 꼴 JSON으로 `parseSave`하면 `ok: true`, `migratedFrom: 1`, `faction: null`, `seenPrologues: []`. 칭호, 진행도, 복습 카드는 그대로다.
  - `rejects a broken version 1 save without throwing`: `{"schemaVersion":1,"player":"x"}`이면 `ok: false`이고, 오류는 `세이브 내용이 올바르지 않습니다:`로 시작한다.
  - `round-trips a new save`: `serializeSave(parseSave(serializeSave(s)).save) === serializeSave(s)`
  - `setFaction`: 바꾸면 `faction`만 다르다. 같은 문파면 `toBe(save)`.
- [ ] **Step 2: 실패를 확인한다** — `npm test -w @clg/core -- src/save src/faction`
- [ ] **Step 3: 구현한다.** 마이그레이션은 `player`나 `progress`가 객체가 아니면 데이터를 그대로 돌려준다. 그러면 스키마가 실패를 알린다. 호출부는 모두 새 시그니처로 고친다.
- [ ] **Step 4: 통과를 확인한다** — `npm run check`
- [ ] **Step 5: 커밋한다** — `feat(core): add factions and save schema v2 with a v1 migration`

### Task 2: 칭호 별칭과 normalizeTitles

**Files:**
- Modify: `packages/core/src/schema/content.ts`(`bossSchema.reward`), `packages/content/src/source/schema.ts`(`bossSourceSchema.reward`), `packages/content/src/verify/structure.ts`, `apps/web/src/state/store.ts`
- Create: `packages/core/src/titles.ts`
- Modify (타입 맞추기): 번들 객체를 직접 만드는 테스트 픽스처(`apps/web/src/test/fixture-bundle.ts`, core 테스트 픽스처)
- Test: `packages/core/src/titles.test.ts`, `packages/content/src/verify/structure.test.ts`, `apps/web/src/state/store.test.ts`

**Interfaces:**
- Consumes: Task 1의 `SaveData`
- Produces:
  - 번들과 원본 스키마 모두 `reward: { title, cosmetic, titleAliases: string[] }`이고, `titleAliases`는 `.default([])`다.
  - `normalizeTitles(save: SaveData, bundle: ContentBundle): SaveData`

- [ ] **Step 1: 실패하는 테스트를 쓴다**
  - 테스트 번들은 보스 하나를 둔다: `reward.title: '새 칭호'`, `titleAliases: ['옛 칭호']`.
  - `renames an old title and the worn one`: `titles: ['옛 칭호']`, `equippedTitle: '옛 칭호'` → `['새 칭호']`와 `'새 칭호'`
  - `keeps one copy when both names are held`: `['옛 칭호', '새 칭호']` → `['새 칭호']`
  - `keeps titles it does not know`: `['다른 칭호']` → 그대로
  - `returns the same save when nothing changes`: `toBe(save)`
  - `is idempotent`: `normalizeTitles(normalizeTitles(s, b), b)`가 첫 결과와 `toBe`
  - structure 검사:
    - `flags an alias that is another boss's current title`: 별칭이 다른 보스의 지금 칭호와 같으면 error
    - `flags an alias used twice`: 같은 별칭이 두 보스(또는 한 보스에 두 번)에 있으면 error
    - 메시지는 한국어다.
  - store:
    - `normalizes titles of the stored save`: 저장소의 v1 세이브에 옛 칭호가 있으면, store를 만든 직후 `state.save.player.titles`가 새 이름이다.
    - `normalizes titles of an imported save`: `replaceSave`에 옛 칭호를 넘겨도 새 이름으로 들어간다.
- [ ] **Step 2: 실패를 확인한다** — `npm test -w @clg/core -- src/titles` 그리고 `npm test -w @clg/content -- src/verify/structure` 그리고 `npm test -w @clg/web -- src/state/store`
- [ ] **Step 3: 구현한다.** 별칭에서 지금 칭호로 가는 표를 번들 보스에서 만든다(`reward.title`이 null인 보스는 건너뛴다). 중복은 처음 나온 순서대로 하나만 남긴다. store는 시작할 때 읽은 세이브와 `replaceSave`의 세이브에 한 번씩 적용한다. 별칭 검사는 `checkStructure`에 더한다.
- [ ] **Step 4: 통과를 확인한다** — `npm run check`
- [ ] **Step 5: 커밋한다** — `feat(core): rename old boss titles through aliases`

### Task 3: 서막 번들 스키마와 판정 함수

**Files:**
- Modify: `packages/core/src/schema/content.ts`, `packages/core/src/index.ts`
- Create: `packages/core/src/prologue.ts`
- Test: `packages/core/src/prologue.test.ts`, `packages/core/src/schema/content.test.ts`

**Interfaces:**
- Consumes: Task 1의 `factionIdSchema`, `FactionId`, `SaveData`
- Produces:
  - `prologueSceneSchema = z.object({ for: z.union([z.literal('shared'), factionIdSchema]), speaker: z.string().min(1).optional(), text: z.string().min(1) })`
  - `historyEntrySchema = z.object({ year: z.number().int(), fact: z.string().min(1), source: z.string().regex(/^https:\/\/\S+$/) })`
  - `prologueSchema = z.object({ title: z.string().min(1), scenes: z.array(prologueSceneSchema).min(1), history: z.array(historyEntrySchema).min(1) })`
  - `chapterSchema`에 `prologue: prologueSchema.optional()`를 더한다.
  - 타입 `Prologue`, `PrologueScene`, `HistoryEntry`
  - `prologueScenes(prologue: Prologue, faction: FactionId | null): PrologueScene[]`
  - `pendingPrologue(save: SaveData, bundle: ContentBundle, chapterId: ChapterId): boolean`
  - `markPrologueSeen(save: SaveData, chapterId: ChapterId): SaveData`

- [ ] **Step 1: 실패하는 테스트를 쓴다**
  - `prologueScenes`:
    - `keeps shared scenes and the chosen faction's, in file order`: 섞인 목록 `[mudang, sorim, shared, shared, shared, mudang]`에 `'mudang'`이면 위치 0, 2, 3, 4, 5의 장면
    - `shows only shared scenes without a faction`: `null`이면 shared만
  - `pendingPrologue`:
    - 서막이 있고 본 적이 없으면 `true`
    - `seenPrologues`에 있으면 `false`
    - 그 장에 서막이 없으면 `false`
    - 모르는 장이면 `false`
  - `markPrologueSeen`: 없으면 끝에 더한다. 이미 있으면 `toBe(save)`.
  - 스키마: `rejects a history source that is not https`(`http://…`는 실패), `accepts a chapter without a prologue`
- [ ] **Step 2: 실패를 확인한다** — `npm test -w @clg/core -- src/prologue src/schema`
- [ ] **Step 3: 구현한다.** `updatedAt`은 같은 파일의 다른 세이브 갱신 함수(예: `recordHintShown`)와 같은 방식으로 다룬다.
- [ ] **Step 4: 통과를 확인한다** — `npm run check`
- [ ] **Step 5: 커밋한다** — `feat(core): add prologue schema and prologue progress helpers`

### Task 4: 콘텐츠 파이프라인에 서막 싣기

**Files:**
- Modify: `packages/content/src/source/schema.ts`, `packages/content/src/source/load.ts`, `packages/content/src/originality/units.ts`, `packages/content/src/verify/structure.ts`, `packages/content/src/index.ts`
- Test: `packages/content/src/source/schema.test.ts`, `load.test.ts`, `originality/units.test.ts`, `verify/structure.test.ts`, 그리고 기존 로더 테스트 픽스처 방식대로 만든 서막 픽스처

**Interfaces:**
- Consumes: Task 3의 번들 `prologueSchema`
- Produces:
  - `prologueSourceSchema = z.strictObject({ chapter: chapterIdSchema, title: z.string(), scenes: z.array(z.strictObject({ for, speaker?: z.string(), text: z.string() })).min(1), history: z.array(z.strictObject({ year: z.number().int(), fact: z.string(), source: z.string().regex(/^https:\/\/\S+$/) })).min(1) })`
  - `LoadedChapter.prologueFile: string | null`
  - 로더는 `<장 디렉터리>/prologue.yaml`이 있으면 읽어 `chapter.prologue = { title, scenes, history }`로 붙인다.
  - `PROLOGUE_LIMITS = { sceneTextMax: 160, sharedMin: 3, sharedMax: 4, introMin: 1, introMax: 2, outro: 1, historyMin: 2, historyMax: 5 } as const` (structure.ts에서 export)

- [ ] **Step 1: 실패하는 테스트를 쓴다**
  - 스키마: 좋은 예는 통과한다. 모르는 키, `for: 'jeongpa'`, `http://` 출처는 실패한다.
  - 로더:
    - `attaches prologue.yaml to its chapter`
    - `reports a prologue whose chapter field names another chapter`: 오류 `서막의 chapter는 '<id>'여야 합니다: <값>`
    - `loads a chapter without prologue.yaml`: `prologueFile`이 null이다.
  - 원문성: 서막의 `text`, `speaker`, `title`, `fact`는 모으고 `source`는 건너뛴다. 위치는 `<dir>/prologue.yaml`이다(`chapter.yaml`이 아니다).
  - structure 검사(서막이 있는 초안이 아닌 장마다, 메시지는 한국어):
    - 161자 장면 → error
    - 공통 장면 2개 → error, 5개 → error
    - 한 문파의 도입이 0개 → error
    - 공통 장면 사이에 문파 장면이 있음 → error
    - 마무리가 2개 → error
    - history 1개 → error, 6개 → error
    - 규칙에 맞는 서막은 문제가 없다.
- [ ] **Step 2: 실패를 확인한다** — `npm test -w @clg/content -- src/source src/originality src/verify/structure`
- [ ] **Step 3: 구현한다.**
  - 도입은 첫 공통 장면보다 앞에 있는 그 문파의 장면이다.
  - 마무리는 마지막 공통 장면보다 뒤에 있는 그 문파의 장면이다.
  - 첫 공통 장면과 마지막 공통 장면 사이에는 공통 장면만 있어야 한다.
  - 글자 수는 `[...text].length`로 센다.
  - 이 Task는 서막이 없는 장을 오류로 보지 않는다. 그 검사는 Task 7이 더한다.
- [ ] **Step 4: 통과를 확인한다** — `npm run check`
- [ ] **Step 5: 커밋한다** — `feat(content): load chapter prologues and check their structure`

### Task 5: 역사 사실 목록과 1장 서막

**Files:**
- Create: `docs/story/c-history-facts.md`, `packages/content/chapters/01-c-world/prologue.yaml`

**Interfaces:**
- Consumes: Task 4의 서막 형식과 `PROLOGUE_LIMITS`

- [ ] **Step 1: 사실 목록을 쓴다**
  - 설계 §6.2 표의 1~6장 사실을 출처 페이지를 직접 열어 확인하고, 한 줄씩 적는다. 출처: https://en.cppreference.com/w/c/language/history, 위키백과 C, ANSI C, Hello world 문서.
  - 확인하지 못한 사실은 목록에 넣지 않고, 문서 끝 "뺀 사실"에 이유와 함께 적는다. 3장의 `=+` → `+=`과 4장의 입출력 라이브러리를 만든 사람은 이미 확인하지 못한 상태다.
  - 표에 없는 사실도 장의 주제와 맞으면 확인한 뒤 더한다.
  - 장마다 쓸 수 있는 사실이 2개 이상인지 문서 끝에 장별로 적는다.
- [ ] **Step 2: 1장 서막을 쓴다**
  - 제목: "벨 연구문의 두 고수"(가안).
  - 1장 서막은 새 게임의 여는 장면이다. 세계(설계 §5.1), 세 문파 사부의 첫 인사, 혼돈문의 등장, 1장 보스 무성객의 예고를 담는다.
  - 실존 인물은 별호로 부른다: 벨 연구문 리치 대사부, 톰슨 노사, 커니핸 서생.
  - `history`의 사실과 `source`는 모두 Step 1 목록에 있어야 한다.
- [ ] **Step 3: 확인한다**
  - `npm run verify:content -- --strict`와 `npm run verify:originality`가 통과한다.
  - 장면을 문파마다 차례로 소리 내어 읽듯 점검한다: 해설은 합니다체이고, 대사는 §5.4 말투다. 조사가 숫자나 이름 바로 뒤에 붙지 않는다. 실존 인물 대사는 두 줄 이하다.
- [ ] **Step 4: 커밋한다** — `content: add the C history fact list and the chapter 1 prologue`

### Task 6: 2~4장 서막

**Files:**
- Create: `packages/content/chapters/02-variables/prologue.yaml`, `03-operators/prologue.yaml`, `04-input/prologue.yaml`
- Modify: `docs/story/c-history-facts.md`(더한 사실)

- [ ] **Step 1: 쓴다** — 설계 §6.2의 2~4장 줄과 Task 5의 1장 서막을 기준으로 쓴다. 말투, 사부 이름, 별호는 1장과 같게 한다. 각 장의 마무리 장면은 그 장 보스(§8: 허상수, 역산마, 잔류객)를 예고한다.
- [ ] **Step 2: 확인한다** — Task 5 Step 3과 같다.
- [ ] **Step 3: 커밋한다** — `content: add the chapter 2-4 prologues`

### Task 7: 5~6장 서막과 서막 필수 검사

**Files:**
- Create: `packages/content/chapters/05-conditions/prologue.yaml`, `06-loops/prologue.yaml`
- Modify: `packages/content/src/verify/structure.ts`, `docs/story/c-history-facts.md`
- Test: `packages/content/src/verify/structure.test.ts`

- [ ] **Step 1: 실패하는 테스트를 쓴다** — `requires a prologue in every non-draft chapter`: 서막이 없는 장(초안 아님)은 error `서막(prologue.yaml)이 없습니다`이다. 초안 장은 문제가 없다.
- [ ] **Step 2: 구현하고, 5장과 6장 서막을 쓴다.** 6장의 마무리 장면은 혼돈문주 윤회마군과의 결전을 예고한다.
- [ ] **Step 3: 확인한다** — `npm run check`. 그리고 Task 5 Step 3의 말투 점검.
- [ ] **Step 4: 커밋한다** — `content: add the chapter 5-6 prologues and require a prologue per chapter`

### Task 8~13: 장별 소재 다시 쓰기 (1장부터 6장까지 한 Task에 한 장)

Task 8은 1장, Task 9는 2장, … Task 13은 6장이다. 단계는 모두 같다.

**Files:** 그 장의 `packages/content/chapters/0N-*/` 아래 `boss.yaml`, `chapter.yaml`, `missions/*.yaml`, `quizzes/*.yaml`, `lessons/*.md`

**바꾸는 것** (설계 §8, §10.2)
- `boss.yaml`:
  - `name`과 `reward.title`을 §8 표의 새 이름으로 바꾼다.
  - `reward.titleAliases`에 옛 칭호를 넣는다. 5장은 칭호가 같으므로 넣지 않는다.
  - 1장은 `cosmetic: cape-red`를 그대로 둔다.
- `chapter.yaml`: 보스 노드 `title`을 새 보스 이름에 맞춘다.
- 미션: 제목, 시나리오, 시작 코드와 모범답안의 문자열과 식별자를 바꾼다. 문자열이 바뀌면 `tests[].expected`를 함께 바꾼다.
- 문항: 배경 문장, 보기, 풀이의 소재와 식별자를 바꾼다.
- 레슨: 예제 문장과 예제 코드의 소재를 바꾼다.
- 공방, 활자, 잉크, 식자, 조판, 윤전기, 인쇄 소재는 문파, 비급, 내공, 표국, 객잔, 무관, 연무장 소재로 바꾼다.
- `ink` 같은 식별자는 `qi`, `sect`, `scroll` 같은 영문 이름으로 바꾼다.

**바꾸지 않는 것:** 개념, 난이도, 테스트 개수와 `mode`와 `visible`, 입력 형식, 모든 ID, 보스 `hp`, `attack`, `templateIds`, `finisherMissionId`

- [ ] **Step 1: 다시 쓴다** — 보스 필살기 미션의 첫 문장처럼 보스를 부르는 문장은 새 이름으로 고친다. 무림 은유는 시나리오에만 쓰고, 문제가 요구하는 C 동작 설명은 쉬운 말로 둔다.
- [ ] **Step 2: 남은 옛 소재를 찾는다** — `grep -rnE "활자|공방|잉크|식자|조판|윤전기|먹물|도깨비|C활자|\bink" packages/content/chapters/0N-*`에 소재로 쓴 줄이 없어야 한다. C의 출력을 뜻하는 '출력'은 그대로 쓴다.
- [ ] **Step 3: 확인한다** — `npm run verify:content -- --strict`와 `npm run verify:originality`가 통과한다. 그리고 `npm test -w @clg/content`. 웹 단위 테스트나 e2e가 이 장의 옛 이름(보스 이름, 칭호, 미션 제목)을 실제 번들에서 기대하면 함께 고친다. 그래서 `npm run check`와 `npm run e2e`도 통과해야 한다.
- [ ] **Step 4: 커밋한다** — `content: retheme chapter N to the wuxia manual`

### Task 14: 웹의 이름과 문구

**Files:**
- Modify: `apps/web/index.html`, `apps/web/src/app/App.tsx`, `apps/web/src/main.tsx`, `apps/web/src/screens/title/TitleScreen.tsx`, `apps/web/src/screens/title/save-file.ts`, `apps/web/src/art/sprites.ts`(`COSMETIC_NAMES`), 문구가 있는 화면 파일, `apps/web/src/test/fixture-bundle.ts`
- Test: 바뀐 문구를 기대하는 단위 테스트와 e2e(`e2e/smoke.spec.ts`, `e2e/golden-path.spec.ts`, `TitleScreen.test.tsx`, `save-file.test.ts`, `App.test.tsx`, `BattleScreen.test.tsx`, `CharacterScreen.test.tsx`, `MissionScreen.test.tsx`, `WorldMapScreen.test.tsx`)

**정해진 문구** (설계 §5.3, §10.1, 화면 방향 §8)

| 자리 | 문구 |
|---|---|
| 게임 이름(탭, h1, favicon 대체 글) | C언어 비급서 |
| 컴파일 중 | 운기 중: 코드를 컴파일하고 있습니다 |
| 컴파일 오류 쪽지 제목 | 사부의 쪽지 |
| 미션의 기대 출력 제목 | 출력해야 할 결과 |
| 제목 화면 표어 | 비급을 한 장씩 넘기며 C를 익힙니다 |
| 제목 화면 설명 | 비급은 읽기만 해서는 몸에 붙지 않습니다. 한 줄씩 직접 써 보아야 초식이 됩니다. |
| 제목 화면 메뉴 제목 | 수련 고르기 |
| `cape-red` 이름 | 붉은 피풍의 |
| 내보내기 파일 이름 | `c-bigeupseo-<날짜>.json` |

- [ ] **Step 1: 기대 문자열을 먼저 바꾼다** — 단위 테스트와 e2e의 기대 문자열을 위 표대로 바꾸고 실패를 확인한다. `save-file.test.ts`는 `c-bigeupseo-2026-12-11.json` 꼴을 기대한다.
- [ ] **Step 2: 화면 문구를 바꾼다** — 표에 없는 활자 공방 문구도 같은 원칙으로 바꾼다. 주인공 설명("견습 식자공" 등)은 이 Task에서 "주인공"으로 두고, 문파별 이름은 Task 16이 붙인다. 픽스처 번들의 옛 소재 이름(글자좀 등)도 무림 소재로 바꾼다.
- [ ] **Step 3: 남은 문구를 찾는다** — `grep -rnE "활자|공방|조판|식자|교정 쪽지|찍어 내|hwalja" apps/web/src apps/web/index.html apps/web/e2e`에 사용자에게 보이는 문자열이 없어야 한다. CSS 클래스 이름은 그대로 둔다.
- [ ] **Step 4: 통과를 확인한다** — `npm run check`와 `npm run e2e`
- [ ] **Step 5: 커밋한다** — `feat(web): rename the game to C언어 비급서 and retheme its copy`

### Task 15: 주인공 3종과 피풍의

**Files:**
- Create: `apps/web/src/art/heroes.ts`
- Modify: `apps/web/src/art/sprites.ts`(`HERO_ROWS`/`HERO_PAL`을 heroes.ts로 옮기고 `heroSprite` 바꿈, `CAPE_ROWS`), `apps/web/src/app/LevelUpOverlay.tsx`, `apps/web/src/screens/battle/BattleScreen.tsx`, `apps/web/src/screens/character/CharacterScreen.tsx`
- Test: `apps/web/src/fx/actor.test.ts`, `apps/web/src/art/sprites.test.ts`

**Interfaces:**
- Consumes: Task 1의 `FactionId`, `save.player.faction`
- Produces:
  - `HEROES: Readonly<Record<FactionId, { rows: readonly string[]; pal: Readonly<Record<string, string>> }>>` (heroes.ts)
  - `heroSprite(faction: FactionId | null, cosmetics: readonly string[]): { rows: string[]; pal: Record<string, string> }`. `null`이면 `mudang`이다.

**그림 방향:** 화면 방향 문서 §6의 표를 따른다. 무당은 흰 도포와 비스듬히 찬 검이고, 소림은 민머리와 세운 봉이고, 마교는 검은 실루엣과 붉은 허리띠다.

- [ ] **Step 1: 실패하는 테스트를 쓴다**
  - `draws three heroes on the stock body`: 세 그림 모두 38행 × 24자다. 마지막으로 비어 있지 않은 행(발)이 지금 `HERO_ROWS`와 같다. `actorFromSprite`가 던지지 않는다(팔레트가 빠짐없다). 세 그림의 행이 서로 다르다.
  - `falls back to the mudang hero without a faction`: `heroSprite(null, [])`가 `heroSprite('mudang', [])`와 같다.
  - `fits the cape on every hero`: `heroSprite(f, ['cape-red'])`의 행이 망토 없는 그림과 다르다(세 문파 모두). 모르는 cosmetic은 무시한다.
- [ ] **Step 2: 그린다** — pixelfx 고리를 쓴다(초안 → 렌더 → 보기 → 다듬기, 그림마다 최소 세 번).
  - 렌더는 두 가지다. 전투 무대 미리보기(주인공, 보스, 1px 테두리, 3배)와 확대본(14배). 1배에서 실루엣이 읽혀야 한다.
  - 판단 기준: 실루엣, 초점 하나, 왼쪽 위 광원, 다른 두 문파와 헷갈리지 않는지.
  - 렌더 이미지는 저장소 밖(스크래치 폴더)에 둔다.
- [ ] **Step 3: 호출부를 바꾼다** — 레벨업 창, 전투, 캐릭터 화면이 `heroSprite(save.player.faction, cosmetics)`를 쓴다.
- [ ] **Step 4: 통과를 확인한다** — `npm test -w @clg/web -- src/art src/fx src/battle` 그리고 `npm run check`
- [ ] **Step 5: 실제 화면에서 본다** — 개발 서버(127.0.0.1:5173)에서 세 문파 세이브로 캐릭터 화면과 1장 전투를 1280으로 열고 스크린숏을 본다. 세이브의 `player.faction`을 바꿔 열어도 된다.
- [ ] **Step 6: 커밋한다** — `feat(web): draw the mudang, sorim and magyo heroes`

### Task 16: 문파 고르기(새 게임)와 신분 칭호

**Files:**
- Create: `apps/web/src/app/factions.ts`, `apps/web/src/screens/title/FactionShelf.tsx`
- Modify: `apps/web/src/screens/title/NewGameDialog.tsx`, `apps/web/src/screens/title/TitleScreen.tsx`, `apps/web/src/screens/character/CharacterScreen.tsx`, 해당 CSS
- Test: `NewGameDialog.test.tsx`, `FactionShelf.test.tsx`, `CharacterScreen.test.tsx`, `TitleScreen.test.tsx`, `e2e/golden-path.spec.ts`

**Interfaces:**
- Consumes: Task 1의 `setFaction`, `FactionId`, `FACTION_IDS`; Task 15의 `heroSprite`
- Produces:
  - `FACTIONS: Readonly<Record<FactionId, { name: string; master: string; identityTitle: string; blurb: string; color: string }>>`

    | id | name | master | identityTitle | blurb | color |
    |---|---|---|---|---|---|
    | mudang | 무당 | 청운 검선 | 무당 견습 검객 | 검을 쓰는 도가 계열 문파입니다. 의협과 예를 중히 여깁니다. | `var(--indigo)` |
    | sorim | 소림 | 혜각 대사 | 소림 속가제자 | 불가의 권법과 봉법을 씁니다. 수행과 인내를 중히 여깁니다. | `var(--cover)` |
    | magyo | 마교 | 흑염 장로 | 마교 신입 교도 | 마공을 쓰고 힘과 자부를 중히 여깁니다. | `var(--seal)` |

  - `titleText(save: SaveData): string`. 착용한 칭호, 없으면 문파의 `identityTitle`, 문파도 없으면 `'칭호 없음'`이다.
  - `<FactionShelf value={FactionId | null} onChange={(f: FactionId) => void} scale={2 | 3} />`
    - `role="radiogroup"`이고, 접근 가능한 이름은 "문파"다.
    - 책 한 권이 `role="radio"` 하나다. 화살표 키로 옮기고 Space로 고른다.
    - 고른 문파의 `blurb`를 아래 한 줄에 보여 준다.

- [ ] **Step 1: 실패하는 테스트를 쓴다**
  - `FactionShelf`: 라디오 세 개(무당, 소림, 마교). 오른쪽 화살표로 다음 문파에 초점이 간다. Space로 `onChange('sorim')`이 불린다. 고른 문파의 소개 문장이 보인다.
  - `NewGameDialog`:
    - 문파를 고르기 전에는 "시작하기"가 꺼져 있고, 이유 "문파를 고르십시오"를 알린다.
    - 이름과 소림을 고르고 시작하면 `save.player.faction === 'sorim'`이다.
  - `CharacterScreen`:
    - 착용한 칭호가 없고 문파가 무당이면 "무당 견습 검객"이 보인다.
    - "문파 바꾸기"에서 마교를 고르면 `faction === 'magyo'`이고, "문파를 바꿨습니다"를 알린다(`aria-live`).
    - 주인공 설명이 문파 제자 이름을 쓴다.
  - `TitleScreen`: 이어서 하기의 칭호 줄이 `titleText`를 쓴다.
  - e2e golden path: 새 게임에서 문파를 하나 고른다.
- [ ] **Step 2: 실패를 확인한다** — `npm test -w @clg/web -- src/screens/title src/screens/character`
- [ ] **Step 3: 구현한다** — 화면 방향 문서 §5를 따른다.
  - 책등은 한지 페이지 틀을 세운 꼴이다. 위쪽에 문파 색 제첨이 있고, 아래쪽에 주인공 그림을 3배(캐릭터 화면은 2배)로 둔다.
  - 고른 책은 4px 위로 뽑힌다(`steps(2)`). 움직임을 줄이면 위치만 바뀐다.
  - 새 게임은 이 Task에서는 지도로 간다. Task 18이 1장 서막으로 바꾼다.
- [ ] **Step 4: 통과를 확인한다** — `npm run check`와 `npm run e2e`
- [ ] **Step 5: 커밋한다** — `feat(web): pick a faction in the new game dialog and show its identity title`

### Task 17: 문파가 없는 세이브의 선택 창

**Files:**
- Create: `apps/web/src/app/FactionGate.tsx`
- Modify: `apps/web/src/app/App.tsx`, `apps/web/src/app/Modal.tsx`(닫을 수 없는 창이 필요하면)
- Test: `apps/web/src/app/FactionGate.test.tsx`, `apps/web/src/app/App.test.tsx`, `e2e/golden-path.spec.ts`(또는 새 `e2e/old-save.spec.ts`)와 v1 세이브 픽스처

**Interfaces:**
- Consumes: Task 1의 `setFaction`; Task 16의 `FactionShelf`
- Produces: `<FactionGate />`. `save !== null`이고 `save.player.faction === null`이며 화면이 `title`이 아닐 때 Modal을 띄운다.
  - 제목: 문파를 고르십시오
  - 설명: 비급서가 새로워졌습니다. 함께 수련할 문파를 고르면 이어서 할 수 있습니다.
  - 닫기 단추가 없고, Escape로 닫히지 않는다.
  - 문파를 고르고 "이 문파로 수련하기"를 누르면 `store.update((s) => setFaction(s, f))`가 실행되고 창이 닫힌다.

- [ ] **Step 1: 실패하는 테스트를 쓴다**
  - `asks for a faction before a game screen`: 문파가 null인 세이브로 지도 화면이면 창이 보이고, Escape를 눌러도 남는다.
  - `does not ask on the title screen`
  - `closes once a faction is chosen`: 고르고 확인하면 `faction`이 저장되고 창이 사라진다.
  - e2e:
    - v1 세이브 JSON(옛 칭호 "첫 출력의 개척자" 착용)을 저장소에 넣고 시작한다.
    - 이어서 하기 → 창이 뜬다 → 소림을 고른다 → 지도.
    - 캐릭터 화면에 "첫 초식의 개척자"가 보인다.
- [ ] **Step 2: 실패를 확인한다** — `npm test -w @clg/web -- src/app`
- [ ] **Step 3: 구현한다** — App의 `<main>` 다음에 둔다. 초점은 창 안의 첫 라디오로 간다.
- [ ] **Step 4: 통과를 확인한다** — `npm run check`와 `npm run e2e`
- [ ] **Step 5: 커밋한다** — `feat(web): ask an old save to choose a faction before it continues`

### Task 18: 서막 두루마리 화면

**Files:**
- Create: `apps/web/src/screens/prologue/PrologueScreen.tsx`와 그 CSS(기존 CSS 배치 방식을 따른다)
- Modify: `apps/web/src/state/store.ts`(`Screen`, `openNode`, 새 메서드), `apps/web/src/app/App.tsx`(`ScreenView`, `screenKey`), `apps/web/src/screens/title/NewGameDialog.tsx`, `apps/web/src/screens/map/WorldMapScreen.tsx`, 노드 화면으로 직접 가는 모든 곳
- Test: `PrologueScreen.test.tsx`, `store.test.ts`, `WorldMapScreen.test.tsx`, `NewGameDialog.test.tsx`, `MissionScreen.test.tsx`, `QuizScreen.test.tsx`, `e2e/golden-path.spec.ts`

**Interfaces:**
- Consumes: Task 3의 `prologueScenes`, `pendingPrologue`, `markPrologueSeen`
- Produces:
  - `Screen`에 `{ name: 'prologue'; chapterId: ChapterId; next: NodeId | 'map'; replay: boolean }`를 더한다.
  - `screenKey`는 `prologue:<chapterId>`다.
  - `openNode(nodeId)`: 잠기지 않은 노드이고 그 노드의 장에 `pendingPrologue`가 참이면 `{ name: 'prologue', chapterId, next: nodeId, replay: false }`로 간다. 아니면 지금처럼 노드 화면으로 간다. 반환값 규칙은 그대로다.
  - `GameStore.openPrologue(chapterId: ChapterId, next: NodeId | 'map', replay: boolean): void`. 그 장에 서막이 없으면 `next`로 바로 간다.
  - `GameStore.finishPrologue(): void`. 서막 화면에서만 동작한다. `replay`가 아니면 `markPrologueSeen`을 저장한다. 그다음 `next === 'map'`이면 지도로, 아니면 그 노드 화면으로 간다.

- [ ] **Step 1: 실패하는 테스트를 쓴다**
  - store:
    - `opens the chapter prologue before its first node`
    - `opens the node directly once the prologue is seen`
    - `finishPrologue marks the chapter seen and goes on to the node`
    - `a replay changes nothing and returns to the map`(Review Focus 5)
  - `PrologueScreen`:
    - `h1`은 서막 제목이다.
    - 고른 문파의 장면만 순서대로 보인다(`prologueScenes`).
    - 대사 장면에는 말하는 사람 제첨이 있고, 화면 읽기 이름은 "<이름>의 말"이다. 해설 장면에는 제첨이 없다.
    - 장면 글은 `aria-live="polite"` 영역에 있다.
    - 마지막 장면 다음은 "실제 역사" 상자다. 연도, 사실, 출처 링크가 있다(`target="_blank"`, `rel="noopener noreferrer"`, 링크 글은 사이트 이름).
    - "비급 펼치기"를 누르면 `finishPrologue`가 실행된다.
    - "건너뛰기"는 어디서든 `finishPrologue`를 실행한다.
  - 키(Review Focus 2):
    - `one key press does one thing`: 초점이 "건너뛰기"일 때 Space를 누르면 건너뛰기만 일어난다. 초점이 "다음"일 때 Enter를 누르면 장면이 정확히 한 장 넘어간다. 초점이 버튼에 없을 때 Enter와 Space는 다음, Escape는 건너뛰기다.
  - `shows code in a scene literally`(Review Focus 4): `printf("%d\n")`와 `<stdio.h>`가 든 장면 글이 그대로 보인다.
  - 움직임 줄이기: `data-motion="reduce"`이면 처음부터 펼친 상태 클래스다.
  - 새 게임: 시작하면 첫 장(번들 `chapters[0]`)의 서막으로 간다(`next: 'map'`).
  - 지도: 펼친 장에 서막이 있으면 "서막 다시 보기" 단추가 있고, 누르면 `replay: true`로 간다.
  - 다른 길(Review Focus 1):
    - 미션 결과의 "다음: <노드>"와 퀴즈 결과의 "미션으로"가 `store.openNode`를 쓴다.
    - 다음 노드가 새 장의 첫 노드이고 서막을 본 적이 없으면 서막이 먼저 나온다.
  - e2e golden path: 새 게임 → 문파 → 1장 서막에서 "다음"으로 두 장을 넘기고 "건너뛰기" → 지도 → 기존 흐름. 2장 첫 노드를 열면 2장 서막이 나온다.
- [ ] **Step 2: 실패를 확인한다** — `npm test -w @clg/web -- src/screens/prologue src/state src/screens/map src/screens/title src/screens/mission src/screens/quiz`
- [ ] **Step 3: 구현한다** — 화면 방향 문서 §4를 따른다.
  - 조판대 바탕 위에 한지 두루마리 하나를 둔다. 너비는 `min(640px, 100% - 2 × var(--s-5))`다.
  - 세로 제첨(`writing-mode: vertical-rl`)과 장면 위치 점(현재 점은 `--seal`)을 둔다.
  - 펼침은 처음 열 때 한 번, `steps(8)`로 `--dur-slow` 동안이다.
  - 600px 이하에서는 제첨을 가로 한 줄로 옮긴다.
  - 키 처리기는 화면 컨테이너에 둔다. 이벤트 대상이 버튼이면 처리하지 않는다.
  - 노드 화면으로 직접 가는 `go({ name: 'lesson' | 'quiz' | 'mission' | 'battle', … })`를 찾아 `openNode`로 바꾼다.
- [ ] **Step 4: 통과를 확인한다** — `npm run check`와 `npm run e2e`
- [ ] **Step 5: 개발 서버에서 본다** — 세 문파로 1장 서막을 1280과 600에서 보고, 움직임 줄이기도 켜서 본다. 콘솔 오류가 없어야 한다.
- [ ] **Step 6: 커밋한다** — `feat(web): show each chapter's prologue scroll before its first node`

### Task 19: 혼돈문 보스 6종

**Files:**
- Create: `apps/web/src/art/bosses/c01.ts` … `c06.ts`
- Modify: `apps/web/src/art/sprites.ts`(`BOSS_SPRITES`가 모듈을 모은다. 옛 보스 행은 지운다), `docs/design/2026-12-11-bigeupseo-direction.md`(완성한 그림을 한 줄씩 기록)
- Test: `apps/web/src/art/sprites.test.ts`, `apps/web/src/battle/choreography.test.ts`

**Interfaces:**
- Produces: 각 모듈은 `ROWS: readonly string[]`와 `PAL: Readonly<Record<string, string>>`를 export한다. `BOSS_SPRITES`와 `bossSprite(id)`의 이름과 대체 동작(없으면 1장 보스)은 그대로다.

**그림 방향:** 화면 방향 문서 §7의 표에 §11.1(네온 색)과 §11.3(기계화)을 더해 따른다.
- 모두 사람 무인이고, 왼쪽을 보며, 빛은 왼쪽 위에서 받는다.
- 허리에 혼돈문의 녹청 매듭을 달고, 매듭에 녹청 네온 `#41E0A8` 점이 빛난다.
- 얼굴과 무기는 위쪽 2/3 안에 둔다. 시전 중에는 보스 패널이 아랫부분을 가리기 때문이다.
- 눈은 팔레트 키 `e`로 칠한다(판단 R5).

- [ ] **Step 1: 실패하는 테스트를 쓴다**
  - `draws every chapter's boss in its own module`: `c01-boss`~`c06-boss` 여섯 그림이 40×38이고, 서로 모두 다르고, 팔레트가 빠짐없다.
  - `keeps the face in the upper two thirds`: 각 그림에서 키 `e`가 처음 나오는 행이 25보다 작다.
  - `marks every boss with the glowing 혼돈문 knot`: 각 `PAL`에 값 `#41E0A8`인 키가 있고, 그 키가 `ROWS`에 한 번 이상 나온다.
  - 그림이 없는 보스 ID는 1장 보스로 대체된다.
- [ ] **Step 2: 그린다** — Task 15와 같은 고리를 보스마다 최소 세 번 돈다. 끝나면 여섯 보스를 한 장에 나란히 렌더하고, 주인공 셋과도 함께 렌더해 서로 구별되는지 본다. §11.7의 물음("그 게임의 한 장면처럼 보이는가")도 함께 본다.
- [ ] **Step 3: 통과를 확인한다** — `npm test -w @clg/web -- src/art src/fx src/battle`
- [ ] **Step 4: 실제 전투에서 본다** — 1장과 6장 보스전의 시전 화면을 1280으로 연다. 세이브의 `completedNodes`를 조작해 열어도 된다.
- [ ] **Step 5: 커밋한다** — `feat(web): redraw the six bosses as 혼돈문 cyber martial artists`

### Task 20: 네온 도시 옥상 연무장 배경, 비급서 표지, favicon

**Files:**
- Rename: `apps/web/src/battle/workshop-bg.ts` → `apps/web/src/battle/stage-bg.ts`(`paintWorkshop` → `paintStage`)
- Modify: `apps/web/src/screens/battle/BattleScreen.tsx`, `apps/web/src/battle/choreography.test.ts`, `apps/web/src/screens/title/TitleArt.tsx`, `apps/web/src/screens/title/TitleScreen.test.tsx`, favicon 파일과 `index.html`
- Test: 기존 배경 테스트(있으면), `TitleScreen.test.tsx`(그림의 대체 글)

- [ ] **Step 1: 실패하는 테스트를 쓴다**
  - `TitleArt`의 접근 가능한 이름이 "네온 불빛 아래 실로 꿰맨 C언어 비급서 한 권과 붓"이다(Task 14의 기대 문자열을 바꾼다).
  - `paintStage`가 320×180을 빈칸 없이 칠한다(옛 `paintWorkshop` 테스트를 옮긴다).
  - `keeps the floor where the actors stand`: 배경 바닥의 윗선 행이 옛 `workshop-bg.ts`의 바닥 윗선 행과 같다. 이름을 바꾸기 전에 옛 파일에서 그 값을 숫자 상수로 읽어 둔다.
- [ ] **Step 2: 그린다** — 화면 방향 문서 §11.4(배경)와 §11.5(표지, favicon)를 따른다.
  - 배경: 고층 실루엣 두 겹(`--plate`, `--plate-2`)과 드문 창 불빛, 세로 네온 간판 두 개(인주 테, 청람 테, 안은 획 무늬), 오른쪽 옥상의 기와 정자, 네온 등롱 두 개(인주 네온을 약한 가산 광원으로), 돌판 줄눈 바닥과 낮은 난간. 달, 비, 젖은 바닥 반사는 그리지 않는다.
  - 표지: 쪽빛 표지에 실 제본, 세로 제첨에 'C', 작은 낙관, 옆에 붓. 위쪽에서 청람 네온 빛 1px, 뒤쪽에 인주 네온 간판 조각 하나. 토큰 색은 CSS에서 읽고 네온 두 색만 모듈 상수로 둔다.
  - favicon: 쪽빛 표지에 C 한 글자(획은 청람 네온이어도 된다).
  - pixelfx 고리를 세 번 이상 돈다.
- [ ] **Step 3: 통과를 확인한다** — `npm run check`와 `npm run e2e`
- [ ] **Step 4: 커밋한다** — `feat(web): paint the neon rooftop training ground and the manual cover`

### Task 21: (선택) 문파별 공격 연출

**Files:** `apps/web/src/fx/registry.ts`, `apps/web/src/battle/choreography.ts`, 필요하면 `apps/web/src/fx/` 아래 pixelfx 효과 파일(고정 커밋에서 최대 3개 더 가져온다)

- [ ] **Step 1: 실패하는 테스트를 쓴다**
  - `picks the faction's attack effect`: 무당, 소림, 마교 세이브의 기본 공격 효과 id가 서로 다르다. hit-stop 시간(`act`의 freeze)은 문파와 상관없이 지금 값과 같다. `faction`이 null이면 무당 효과다.
  - `keeps 혼돈문 green out of the heroes' effects`: 세 문파 효과의 색 램프에 `#41E0A8`이 없다.
- [ ] **Step 2: 구현한다** — 화면 방향 문서 §11.6의 표를 따른다. 이미 가져온 효과의 색을 바꾸는 것을 먼저 쓴다.
- [ ] **Step 3: 통과를 확인한다** — `npm run check`와 `npm run e2e`. 세 문파로 1장 보스전을 한 번씩 본다.
- [ ] **Step 4: 커밋한다** — `feat(web): give each faction its own attack effect`

### Task 22: 서막에 먼 미래의 틀을 넣는다

**Files:**
- Modify: `packages/content/chapters/0[1-6]-*/prologue.yaml`의 `scenes`만
- Test: 콘텐츠 검사(`verify:content --strict`, `verify:originality`)와 `npm test -w @clg/content`

**Interfaces:** 없음. 스키마와 장면 수 규칙은 그대로다.

- [ ] **Step 1: 1장을 고친다** — 설계 §14.4와 §14.6을 따른다.
  - 세 문파의 첫 도입 해설 장면(`speaker` 없음)을 먼 미래의 무대로 다시 쓴다. 무당산, 소림사, 마교 총단은 그대로이고 그 둘레에 네온의 도시가 섰다. 사부가 종이로 남은 'C언어 비급서'를 건네는 흐름은 남긴다.
  - 첫 공통 해설 장면이 C의 역사를 '고대의 기록'으로 부르게 한다. 그 장면의 사실(1969년 B, 1972년 C, 톰슨 노사, 리치 대사부)은 바꾸지 않는다.
  - 대사 장면은 고치지 않는다.
- [ ] **Step 2: 2~6장에 한 문장씩 넣는다** — 장마다 공통 해설 장면 하나를 골라, 지금이 먼 미래이고 장의 역사가 고대의 일이라는 것을 떠올리게 하는 한 문장을 넣는다. 새 장면을 더하지 않는다(공통 장면은 이미 4개다).
- [ ] **Step 3: 규칙을 확인한다**
  - 모든 장면 `text`가 160자(코드 포인트) 이하다.
  - 해설은 합니다체이고, 숫자나 이름 바로 뒤에 받침에 따라 바뀌는 조사가 없다.
  - `history` 줄은 하나도 바뀌지 않았다: `git diff -- packages/content/chapters/*/prologue.yaml`에 `history:` 아래 줄이 나오지 않는다.
  - 실존 인물의 지어낸 대사 줄 수는 바뀌지 않는다.
- [ ] **Step 4: 통과를 확인한다** — `npm run verify:content -- --strict`, `npm run verify:originality`, `npm run check`
- [ ] **Step 5: 커밋한다** — `content: frame the prologues in the far-future murim`

### Task 23: 주인공 3종의 사이버 부품

**Files:**
- Modify: `apps/web/src/art/heroes.ts`
- Test: `apps/web/src/art/sprites.test.ts`, `apps/web/src/fx/actor.test.ts`

**Interfaces:**
- Consumes: Task 15의 `HEROES`, `heroSprite(faction, cosmetics)`(이름과 반환 꼴 그대로)

- [ ] **Step 1: 실패하는 테스트를 쓴다**
  - `gives every hero its faction neon`: 무당 팔레트에 `#6FC3FF`, 소림에 `#FFB938`, 마교에 `#FF4A5C` 값의 키가 있고, 그 키가 각 그림의 행에 한 번 이상 나온다.
  - `keeps 혼돈문 green off the heroes`: 세 주인공 팔레트에 `#41E0A8`이 없다.
  - `keeps the stock shoulder line`: 세 주인공의 어깨선 행(Task 15에서 기본 체형으로 정한 행)이 지금 값과 같다. Task 15 리뷰에서 미룬 항목이다.
  - 기존 검사(38×24, 발 행, 망토가 주인공 색을 바꾸지 않음)는 그대로 통과한다.
- [ ] **Step 2: 그린다** — 화면 방향 문서 §11.2의 표를 따른다. 문파마다 최소 세 번 돌고, 1배와 6배, 망토를 입은 모습까지 본다. 의수와 의족은 그리지 않는다. 마교 손끝의 녹청은 인주 네온으로 바꾼다.
- [ ] **Step 3: 통과를 확인한다** — `npm test -w @clg/web -- src/art src/fx src/battle`, 그리고 `npm run check`
- [ ] **Step 4: 실제 화면에서 본다** — 캐릭터 화면(6배)과 1장 전투(1배)를 세 문파로 1280에서 본다.
- [ ] **Step 5: 커밋한다** — `feat(web): add each faction's cyber parts to the heroes`

### Task 24: 주인공 3종을 사용자 컨셉 시트대로

**Files:**
- Modify: `apps/web/src/art/heroes.ts`, 필요하면 `apps/web/src/art/sprites.ts`(망토 오버레이만)
- Test: `apps/web/src/art/sprites.test.ts`, `apps/web/src/fx/actor.test.ts`

**Interfaces:**
- Consumes: `HEROES`, `heroSprite(faction, cosmetics)`(이름과 반환 꼴 그대로)

- [ ] **Step 1: 실패하는 테스트를 쓴다**
  - 문파 네온 검사의 기대값을 화면 방향 §12.2의 팔레트로 맞춘다(각 주인공의 문파 네온 키가 행에 나온다, `#41E0A8`은 없다).
  - `wears the faction scarf`: 각 주인공 팔레트에 §12.2의 스카프 색 키가 있고, 머리 아래 어깨 근처 행에 그 키가 나온다.
  - 어깨선 검사는 행 전체 문자열 대신 몸의 바깥선 폭(맨 왼쪽과 맨 오른쪽의 칠한 칸)이 기본 체형과 같은지로 바꾼다. 스카프가 16행에 걸려도 망토가 맞는다는 것을 지킨다(Task 23 리뷰의 미룬 항목).
  - 기존 검사(38×24, 발 행 37 = `STOCK_FEET`, 망토가 주인공 색을 바꾸지 않음)는 그대로 통과한다.
- [ ] **Step 2: 그린다** — 화면 방향 §12.2를 따른다. 문파마다 최소 세 번 돌고, 1배와 6배, 망토를 입은 모습, 시트의 픽셀 미니와 나란히 놓은 비교를 본다.
- [ ] **Step 3: 통과를 확인한다** — `npm test -w @clg/web -- src/art src/fx src/battle`, `npm run lint`, `npm run typecheck`
- [ ] **Step 4: 실제 화면에서 본다** — 캐릭터 화면(6배), 새 게임의 책장(3배), 1장 전투(1배)를 세 문파로 본다.
- [ ] **Step 5: 커밋한다** — `feat(web): redraw the three heroes from the user's concept sheet`

### 마무리

- [ ] `npm run check`와 `npm run e2e`가 통과한다.
- [ ] 개발 서버(Chrome DevTools)에서 직접 플레이한다.
  - 세 문파로 각각 새 게임을 시작해 1장 서막의 말투, 먼 미래의 틀, 주인공 그림(사이버 부품)을 본다.
  - 1장 보스와 6장 보스의 시전 화면을 네온 옥상 배경 위에서 본다. 어느 화면도 산나비의 한 장면처럼 보이지 않는지 함께 본다.
  - 움직임 줄이기에서 서막을 본다.
  - 기존 세이브로 이어서 하기 → 문파 선택 → 칭호 새 이름을 확인한다.
  - 콘솔 오류는 0이어야 한다.
- [ ] PR은 커밋 순서대로, 기능 묶음마다 하나씩 연다. 머리 커밋마다 `npm run check`와 `npm run e2e`를 돌린다.

| PR | 내용 | Task |
|---|---|---|
| 1 | 설계 문서(덧붙임 §14와 화면 방향 §11 포함), 이 계획 | — |
| 2 | core: 세이브 v2, 문파, 칭호 별칭, 서막 판정 | 1~3 |
| 3 | content: 서막 파이프라인과 구조 검사 | 4 |
| 4 | content: 역사 사실 목록과 서막 6편, 먼 미래의 틀 | 5~7, 22 |
| 5 | content: 1~6장 소재 다시 쓰기 | 8~13 |
| 6 | web: 이름과 문구 | 14 |
| 7 | web: 주인공 3종, 사이버 부품, 컨셉 시트대로 다시 그리기 | 15, 23, 24 |
| 8 | web: 문파 선택, 옛 세이브 창, 서막 화면 | 16~18 |
| 9 | web: 보스 6종, 네온 옥상 무대, 표지 | 19, 20 |
| 10 | (선택) 문파별 공격 연출 | 21 |
| 11 | 판단 기록 | — |
