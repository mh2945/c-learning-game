# M0+M1 모노레포 기반 + core 게임 로직 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** npm workspaces 모노레포를 세우고, UI·Node에 의존하지 않는 순수 TS 게임 로직 패키지 `@clg/core`를 TDD로 완성한다.

**Architecture:** `packages/core`는 소스 TS를 그대로 export한다(`exports: ./src/index.ts`). Vite, Vitest, tsx가 직접 소비하므로 빌드 단계가 없다. 모듈은 rng → grading → schema → ports → progression → unlock → review → quiz → battle → save → game 순으로 쌓인다. 마지막 `game` 모듈이 나머지를 조합해 "세이브 + 결과 → 새 세이브 + 보상"이라는 순수 함수를 제공하고, 웹(M4)은 이 함수만 호출한다.

**Tech Stack:** Node 26, npm workspaces, TypeScript(strict, ESM), zod 4, Vitest, fast-check, ESLint(flat config + typescript-eslint)

**Spec:** `docs/superpowers/specs/2026-12-06-c-learning-game-design.md` (§5.1, §6, §9, §10). ADR: `docs/adr/0001~0003`.

## Global Constraints

- 패키지 이름: `@clg/core`(이번 계획), 이후 `@clg/runner`, `@clg/content`, `@clg/web`. 루트 `package.json`은 `"private": true`, `"type": "module"`, `"workspaces": ["packages/*", "apps/*"]`, `"engines": {"node": ">=26"}`.
- core의 런타임 의존성은 `zod` 하나뿐이다. React, Node API(`fs`, `process`, `Buffer`), DOM 타입을 쓰지 않는다. core tsconfig의 `lib`은 `["ES2023"]`만 둔다. 현재 시각은 `Date.now()`/`new Date()`를 직접 부르지 않고 `Clock`으로 주입받는다(`systemClock` 정의만 예외).
- 모든 함수는 입력을 변경하지 않는다(불변). 무작위는 전부 `createRng(seed)`로만 만든다.
- 식별자는 영어, 사용자에게 보이는 문자열(에러 메시지 등)은 한국어.
- 성장 수치는 스펙 §6.2 값을 그대로 쓴다: 퀴즈 정답 10, 미션 30, 보스 100, 복습 5, 클린 코드 +5, 힌트 1단계당 미션 XP −20%, 레벨 L→L+1 필요 XP `round(50 * L^1.5)`, 숙련도 정답 `m += (100 - m) * 0.25` / 오답 `m -= m * 0.15`, 퀴즈 통과 80%, Leitner 간격 1/2/4/7/14일, 일일 퀘스트 최대 10문항, 7일 스트릭마다 보호권 1개.
- ID 형식(영구 고정): 챕터 `^[a-z]+\d{2}$`(예 `c01`), 개념 `^[a-z]+\d{2}\.[a-z0-9-]+$`(`c03.int-div`), 문항 템플릿 `^[a-z]+\d{2}-q-[a-z0-9-]+$`, 미션 `^[a-z]+\d{2}-m-[a-z0-9-]+$`, 보스 `^[a-z]+\d{2}-boss$`, 노드 `^[a-z]+\d{2}-[a-z0-9-]+$`.
- 저작권: `c_main.pdf`/`cpp_main.pdf`의 문장을 코드·주석·테스트 문자열 어디에도 옮기지 않는다.
- 줄바꿈은 LF(`.gitattributes`에 `* text=auto eol=lf` 이미 있음). 테스트는 소스 옆에 `*.test.ts`로 둔다.
- 커밋: Conventional Commits(`feat(core): ...`), 메시지 끝에 빈 줄 + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. git 작성자는 저장소 로컬 설정에 이미 있다.
- 각 태스크는 자신이 만든 공개 심볼을 `packages/core/src/index.ts`에 export로 추가한다. `src/test-fixtures.ts`는 export하지 않는다.
- 아래 테스트 코드는 단언(assertion)이 기준이다. strict 타입 때문에 `!`나 타입 주석이 더 필요하면 단언을 바꾸지 않는 선에서 추가한다.
- 태스크 완료 조건: 루트에서 `npm run check`(lint + typecheck + test) 통과.

## Review Focus

스펙이 암시하지만 쉽게 빠지는 입력 5가지. 각 줄의 테스트는 해당 태스크에 들어 있다.

1. **자정 경계와 시계 역행**: 23:59에 푼 복습과 00:00 이후는 다른 날이어야 한다. 사용자가 시스템 날짜를 과거로 돌려도 스트릭이 깨지거나 늘면 안 된다. → Task 7 `dates`/`streak` 테스트
2. **콘텐츠가 바뀐 뒤의 오래된 세이브**: 세이브에 지금 번들에 없는 노드·템플릿 ID가 있어도 크래시 없이 무시해야 한다. → Task 7 `buildDailyQuest`, Task 11 `unknown ids` 테스트
3. **깨지거나 엉뚱한 가져오기 파일**: JSON이 아니거나, 배열이거나, 미래 버전이거나, 1MB를 넘는 파일을 가져와도 예외 없이 한국어 에러를 돌려줘야 한다. → Task 10 `parseSave` 테스트(fast-check로 "절대 throw 안 함" 포함)
4. **전투 중 중복 클릭·순서 어긋난 액션**: 정답 버튼 두 번, 시전 중 공격 같은 액션은 상태를 바꾸지 않고 이벤트도 내지 않아야 한다(피해 중복 방지). → Task 9 `out-of-phase` 테스트
5. **아주 작은 문항 풀**: 변형이 1개뿐인 템플릿이나 세트 크기보다 작은 풀에서도 무한 루프나 빈 세트 없이 동작해야 한다. → Task 8 `pickVariant` 단일 변형, `buildQuizSet` 작은 풀 테스트

---

## 파일 구조

```
package.json                 루트 (workspaces, scripts)
tsconfig.base.json           공통 컴파일 옵션
eslint.config.js             flat config
packages/core/
  package.json               @clg/core
  tsconfig.json              extends base, lib ES2023
  src/
    index.ts                 공개 API 배럴
    rng.ts                   mulberry32 시드 RNG
    grading.ts               출력 정규화·비교
    schema/ids.ts            ID zod 스키마
    schema/content.ts        콘텐츠 번들 zod 스키마 + 참조 검사
    schema/run.ts            실행기 요청/응답 zod 스키마
    ports.ts                 CodeRunner, HintProvider, SaveStore, Clock
    progression.ts           XP, 레벨, 숙련도
    unlock.ts                해금 그래프
    review/dates.ts          로컬 날짜 연산
    review/leitner.ts        Leitner 상자
    review/streak.ts         스트릭·보호권
    review/daily.ts          일일 퀘스트 구성
    quiz.ts                  변형 선택, 세트 구성, 채점
    battle.ts                전투 상태머신
    save/schema.ts           세이브 zod 스키마
    save/save.ts             생성·직렬화·파싱·마이그레이션·백업 알림
    game.ts                  결과 적용(조합 계층)
    test-fixtures.ts         테스트용 미니 번들 (export 안 함)
```

---

### Task 1: 모노레포 스캐폴드 + 시드 RNG

**Files:**
- Create: `package.json`, `tsconfig.base.json`, `eslint.config.js`
- Create: `packages/core/package.json`, `packages/core/tsconfig.json`, `packages/core/src/index.ts`, `packages/core/src/rng.ts`
- Test: `packages/core/src/rng.test.ts`

**Interfaces:**
- Produces:
  - `interface Rng { next(): number; int(min: number, max: number): number; pick<T>(items: readonly T[]): T; shuffle<T>(items: readonly T[]): T[]; state(): number }`
  - `createRng(seed: number): Rng` — `next()`는 [0,1), `int`는 양끝 포함, `shuffle`은 새 배열을 만든다(입력 불변). `state()`는 현재 내부 상태이고, `createRng(r.state())`는 `r`의 수열을 그대로 이어서 낸다.
  - 루트 스크립트: `npm test`, `npm run typecheck`, `npm run lint`, `npm run check`

- [ ] **Step 1: 루트 설정 파일 작성**

  - `package.json`: Global Constraints의 필드에 scripts를 더한다. `"test": "npm run test --workspaces --if-present"`, `"typecheck": "npm run typecheck --workspaces --if-present"`, `"lint": "eslint ."`, `"check": "npm run lint && npm run typecheck && npm test"`.
  - `tsconfig.base.json` compilerOptions: `target ES2023`, `module ESNext`, `moduleResolution Bundler`, `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `verbatimModuleSyntax`, `isolatedModules`, `skipLibCheck`, `noEmit`, `resolveJsonModule`, `forceConsistentCasingInFileNames`.
  - `eslint.config.js`: `@eslint/js` recommended + `typescript-eslint` recommended. ignores는 `**/node_modules/**`, `**/dist/**`, `**/vendor/**`, `coverage/**`. 언더스코어로 시작하는 미사용 변수는 허용(`argsIgnorePattern`/`varsIgnorePattern: '^_'`).
  - 루트 devDependencies 설치: `npm i -D typescript vitest eslint @eslint/js typescript-eslint globals`

- [ ] **Step 2: core 패키지 골격**

  - `packages/core/package.json`: `"name": "@clg/core"`, `"version": "0.1.0"`, `"private": true`, `"type": "module"`, `"exports": {".": "./src/index.ts"}`, scripts `"test": "vitest run"`, `"typecheck": "tsc --noEmit -p ."`.
  - `npm i -w @clg/core zod@^4`, `npm i -D -w @clg/core fast-check`
  - `packages/core/tsconfig.json`: extends `../../tsconfig.base.json`, `"compilerOptions": {"lib": ["ES2023"], "types": []}`, `"include": ["src"]`.

- [ ] **Step 3: 실패하는 테스트 작성** (`rng.test.ts`)

```ts
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { createRng } from './rng';

describe('createRng', () => {
  it('same seed -> same sequence', () => {
    const a = createRng(42), b = createRng(42);
    expect([a.next(), a.next(), a.next()]).toEqual([b.next(), b.next(), b.next()]);
  });
  it('different seeds -> different first value', () => {
    expect(createRng(1).next()).not.toBe(createRng(2).next());
  });
  it('next() in [0,1)', () => {
    fc.assert(fc.property(fc.integer(), (seed) => {
      const r = createRng(seed);
      for (let i = 0; i < 50; i++) { const v = r.next(); if (v < 0 || v >= 1) return false; }
      return true;
    }));
  });
  it('int(min,max) is inclusive and hits both ends', () => {
    const r = createRng(7); const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) seen.add(r.int(1, 3));
    expect([...seen].sort()).toEqual([1, 2, 3]);
  });
  it('shuffle returns a permutation and does not mutate input', () => {
    const input = [1, 2, 3, 4, 5]; const out = createRng(3).shuffle(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
  });
  it('state() resumes the same sequence', () => {
    const a = createRng(99); for (let i = 0; i < 5; i++) a.next();
    const b = createRng(a.state());
    expect(b.next()).toBe(a.next());
  });
});
```

- [ ] **Step 4: 실패 확인** — Run: `npm test` / Expected: FAIL (`./rng` 모듈 없음)
- [ ] **Step 5: `createRng(seed: number): Rng`를 `packages/core/src/rng.ts`에 구현** — mulberry32 알고리즘. 시드는 `seed >>> 0`으로 32비트 정수로 만든다. `shuffle`은 복사본에 Fisher–Yates. `index.ts`에서 `createRng`, `type Rng` export.
- [ ] **Step 6: 통과 확인** — Run: `npm run check` / Expected: lint 0 에러, typecheck 통과, 6 tests passed
- [ ] **Step 7: 커밋**

```bash
git add package.json package-lock.json tsconfig.base.json eslint.config.js packages/core
git commit -m "chore: scaffold npm workspaces monorepo with @clg/core and seeded rng"
```

---

### Task 2: 출력 비교 (grading)

**Files:**
- Create: `packages/core/src/grading.ts`
- Test: `packages/core/src/grading.test.ts`

**Interfaces:**
- Produces:
  - `type CompareMode = 'exact' | 'lenient' | 'tokens'`
  - `normalizeOutput(text: string, mode: CompareMode): string`
  - `compareOutput(actual: string, expected: string, mode?: CompareMode): boolean` — 기본값 `'lenient'`
  - 규칙: 모든 모드에서 먼저 `\r\n`→`\n`. `exact`는 끝의 `\n`들만 제거한다. `lenient`는 줄마다 끝 공백·탭을 지우고 끝의 빈 줄을 지운다(앞 공백은 유지). `tokens`는 모든 공백류로 나눈 토큰 배열을 비교한다(normalize 결과는 토큰을 공백 하나로 join).

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { compareOutput, normalizeOutput, type CompareMode } from './grading';

describe('compareOutput', () => {
  it('exact: CRLF and final newlines are ignored', () => {
    expect(compareOutput('a\r\nb\r\n', 'a\nb', 'exact')).toBe(true);
  });
  it('exact: trailing spaces matter', () => {
    expect(compareOutput('a \nb', 'a\nb', 'exact')).toBe(false);
  });
  it('lenient: trailing spaces/tabs and blank tail lines ignored', () => {
    expect(compareOutput('a  \nb\t\n\n\n', 'a\nb', 'lenient')).toBe(true);
  });
  it('lenient: leading spaces matter', () => {
    expect(compareOutput(' a\nb', 'a\nb', 'lenient')).toBe(false);
  });
  it('default mode is lenient', () => {
    expect(compareOutput('x \n', 'x')).toBe(true);
  });
  it('tokens: any whitespace run is one separator', () => {
    expect(compareOutput('1  2\n3', '1 2 3', 'tokens')).toBe(true);
    expect(compareOutput('12 3', '1 2 3', 'tokens')).toBe(false);
  });
  it('korean text with CRLF', () => {
    expect(compareOutput('안녕 \r\n', '안녕')).toBe(true);
  });
  it('empty outputs', () => {
    expect(compareOutput('', '', 'exact')).toBe(true);
    expect(compareOutput('\n', '', 'lenient')).toBe(true);
  });
  it('normalizeOutput is idempotent', () => {
    const modes: CompareMode[] = ['exact', 'lenient', 'tokens'];
    fc.assert(fc.property(fc.string(), fc.constantFrom(...modes), (s, m) =>
      normalizeOutput(normalizeOutput(s, m), m) === normalizeOutput(s, m)));
  });
});
```

- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL (`./grading` 없음)
- [ ] **Step 3: `normalizeOutput`, `compareOutput`를 `grading.ts`에 구현**하고 index에 export
- [ ] **Step 4: 통과 확인** — Run: `npm run check` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "feat(core): add output normalization and comparison modes"`

---

### Task 3: 콘텐츠 번들 스키마 + 테스트 픽스처

**Files:**
- Create: `packages/core/src/schema/ids.ts`, `packages/core/src/schema/content.ts`, `packages/core/src/test-fixtures.ts`
- Test: `packages/core/src/schema/content.test.ts`

**Interfaces:**
- Consumes: `CompareMode` (Task 2)
- Produces (zod 스키마와 `z.infer` 타입을 함께 export):
  - `ids.ts`: `chapterIdSchema`, `conceptIdSchema`, `templateIdSchema`, `missionIdSchema`, `bossIdSchema`, `nodeIdSchema`와 타입 `ChapterId`, `ConceptId`, `TemplateId`, `MissionId`, `BossId`, `NodeId` (브랜드 없이 string + regex. 정규식은 Global Constraints)
  - `content.ts`:
    - `testCaseSchema` → `TestCase { stdin: string /*default ''*/; expected: string; visible: boolean /*default false*/; mode: CompareMode /*default 'lenient'*/ }`
    - `missionSchema` → `Mission { id: MissionId; concepts: ConceptId[] /*min 1*/; title: string; prompt: string; starter: string; hints: string[]; tests: TestCase[] /*min 1, visible 1개 이상*/ }` (모범답안은 번들에 넣지 않는다)
    - `quizVariantSchema` → `type`으로 구분하는 판별 유니온. 모든 변형에 `prompt: string; explain: string`이 있다.
      - `{ type: 'mcq'; code?: string; options: string[] /*2..6*/; answer: number /*보기 인덱스*/ }`
      - `{ type: 'predict-output'; code: string; expected: string }`
      - `{ type: 'fill-blank'; code: string /*'____'를 정확히 1번 포함*/; options: string[] /*2..6*/; answer: number }`
      - `{ type: 'find-bug'; code: string; bugLine: number /*1..코드 줄 수*/; fixed: string }`
    - `quizTemplateSchema` → `QuizTemplate { id: TemplateId; type: QuizVariant['type']; concepts: ConceptId[] /*min 1*/; source?: string /*URL*/; variants: QuizVariant[] /*min 1, 모두 같은 type*/ }`. `type === 'mcq'`이면 `source` 필수.
    - `nodeSchema` → `Node = { id: NodeId; title: string; requires: NodeId[] } & ({ kind: 'lesson'; body: string } | { kind: 'quiz'; templateIds: TemplateId[] /*min 1*/; setSize: 4 | 5 } | { kind: 'mission'; missionId: MissionId } | { kind: 'boss'; bossId: BossId })`
    - `chapterSchema` → `Chapter { id: ChapterId; order: number; title: string; concepts: { id: ConceptId; name: string }[]; nodes: Node[] }`
    - `bossSchema` → `Boss { id: BossId; name: string; hp: number; attack: number; templateIds: TemplateId[] /*기본 공격 풀*/; finisherMissionId: MissionId; reward: { title: string | null; cosmetic: string | null } }`
    - `contentBundleSchema` → `ContentBundle { formatVersion: 1; contentHash: string; chapters: Chapter[]; templates: Record<TemplateId, QuizTemplate>; missions: Record<MissionId, Mission>; bosses: Record<BossId, Boss> }`
    - `findMissingRefs(bundle: ContentBundle): string[]` — 노드가 가리키는 템플릿·미션·보스, 보스가 가리키는 템플릿·필살 미션, 템플릿·미션의 개념(어느 챕터의 `concepts`에든 정의됐는지)을 확인한다. 없는 것은 `"<참조하는 id> -> <없는 id>"` 문자열로 반환한다.
  - `test-fixtures.ts`: `makeBundle(): ContentBundle` — 호출마다 새 객체. 내용은 고정이다.
    - 챕터 `c01`(order 1, 개념 `c01.printf` "printf", `c01.comment` "주석"). 노드: `c01-lesson-1`(lesson, requires []), `c01-quiz-1`(quiz, requires [`c01-lesson-1`], setSize 5, templateIds `c01-q-t1`~`c01-q-t6`), `c01-mission-1`(mission `c01-m-hello`, requires [`c01-quiz-1`]), `c01-boss-node`(boss `c01-boss`, requires [`c01-quiz-1`, `c01-mission-1`])
    - 챕터 `c02`(order 2, 개념 `c02.var` "변수"), 노드 `c02-lesson-1`(lesson, requires [`c01-boss-node`])
    - 템플릿: `c01-q-t1`~`c01-q-t5`는 `predict-output`, 변형 6개(변형 i의 expected는 `String(i)`). t1~t3의 개념은 `c01.printf`, t4~t5는 `c01.comment`. `c01-q-t6`은 `mcq`, 변형 1개(보기 3개, answer 0, source `https://en.cppreference.com/w/c/io/fprintf`), 개념 `c01.printf`
    - 미션 `c01-m-hello`(개념 `c01.printf`, 힌트 2개, 테스트 1개: visible, expected `"Hello"`), 보스 `c01-boss`(hp 80, attack 20, templateIds t1~t5, finisherMissionId `c01-m-hello`, reward title `"첫 출력의 용사"`, cosmetic `"cape-red"`)

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
import { describe, it, expect } from 'vitest';
import { contentBundleSchema, quizTemplateSchema, missionSchema, findMissingRefs } from './content';
import { chapterIdSchema, conceptIdSchema } from './ids';
import { makeBundle } from '../test-fixtures';

describe('content schema', () => {
  it('fixture bundle parses', () => {
    expect(contentBundleSchema.safeParse(makeBundle()).success).toBe(true);
  });
  it('rejects malformed ids', () => {
    expect(chapterIdSchema.safeParse('C01').success).toBe(false);
    expect(chapterIdSchema.safeParse('c1').success).toBe(false);
    expect(chapterIdSchema.safeParse('cpp01').success).toBe(true);
    expect(conceptIdSchema.safeParse('c03.int-div').success).toBe(true);
  });
  it('mcq template without source is rejected', () => {
    const t = { ...makeBundle().templates['c01-q-t6']! }; delete t.source;
    expect(quizTemplateSchema.safeParse(t).success).toBe(false);
  });
  it('fill-blank code must contain exactly one ____', () => {
    const t = { id: 'c01-q-fb', type: 'fill-blank', concepts: ['c01.printf'],
      variants: [{ type: 'fill-blank', prompt: 'p', explain: 'e', code: 'int x;', options: ['a', 'b'], answer: 0 }] };
    expect(quizTemplateSchema.safeParse(t).success).toBe(false);
  });
  it('find-bug bugLine must be within code lines', () => {
    const t = { id: 'c01-q-fbug', type: 'find-bug', concepts: ['c01.printf'],
      variants: [{ type: 'find-bug', prompt: 'p', explain: 'e', code: 'a\nb', bugLine: 3, fixed: 'a\nc' }] };
    expect(quizTemplateSchema.safeParse(t).success).toBe(false);
  });
  it('variant type must match template type', () => {
    const t = { ...makeBundle().templates['c01-q-t1']!, type: 'mcq', source: 'https://x.example' };
    expect(quizTemplateSchema.safeParse(t).success).toBe(false);
  });
  it('mission needs at least one visible test; test defaults applied', () => {
    const m = makeBundle().missions['c01-m-hello']!;
    expect(missionSchema.safeParse({ ...m, tests: [{ expected: 'x', visible: false }] }).success).toBe(false);
    const parsed = missionSchema.parse({ ...m, tests: [{ expected: 'x', visible: true }] });
    expect(parsed.tests[0]).toEqual({ stdin: '', expected: 'x', visible: true, mode: 'lenient' });
  });
  it('findMissingRefs reports dangling references', () => {
    const b = makeBundle();
    expect(findMissingRefs(b)).toEqual([]);
    const quiz = b.chapters[0]!.nodes.find(n => n.kind === 'quiz')!;
    if (quiz.kind === 'quiz') quiz.templateIds.push('c01-q-ghost');
    delete b.missions['c01-m-hello'];
    const errs = findMissingRefs(b);
    expect(errs).toContain('c01-quiz-1 -> c01-q-ghost');
    expect(errs).toContain('c01-mission-1 -> c01-m-hello');
    expect(errs).toContain('c01-boss -> c01-m-hello');
  });
});
```

- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL
- [ ] **Step 3: `ids.ts`, `content.ts`, `test-fixtures.ts` 구현** — zod 4 API(`z.discriminatedUnion`, `z.record(keySchema, valueSchema)`, `.superRefine`)를 쓴다. 여러 필드에 걸친 규칙(mcq source, 변형 type 일치, `____` 1회, bugLine 범위, visible 테스트)은 `superRefine`으로 검사한다.
- [ ] **Step 4: 통과 확인** — Run: `npm run check` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "feat(core): add content bundle schemas, id formats, and test fixture"`

---

### Task 4: 실행기 와이어 스키마 + 포트 인터페이스

**Files:**
- Create: `packages/core/src/schema/run.ts`, `packages/core/src/ports.ts`
- Test: `packages/core/src/schema/run.test.ts`

**Interfaces:**
- Consumes: `CompareMode` (Task 2), `MissionId` (Task 3)
- Produces:
  - `RUN_LIMITS = { codeMaxChars: 32_000, stdinMaxChars: 16_000, expectedMaxChars: 16_000, maxTests: 20 } as const`
  - `runRequestSchema` → `RunRequest { code: string; tests?: { stdin: string; expected: string; mode: CompareMode }[]; stdin?: string }`. `tests`와 `stdin`은 함께 올 수 없다(메시지 `"tests와 stdin은 함께 보낼 수 없습니다"`). 둘 다 없으면 빈 stdin으로 한 번 실행하는 자유 실행이다. 알 수 없는 키는 거부한다(`z.strictObject`, 실행기 보안 경계).
  - `diagnosticSchema` → `Diagnostic { line: number; column: number; severity: 'error' | 'warning' | 'note'; message: string; hint?: string /*한국어 해설*/ }`
  - `testRunResultSchema` → `TestRunResult { passed: boolean | null /*자유 실행이면 null*/; stdout: string; exitCode: number | null; outcome: 'ok' | 'timeout' | 'crash' | 'output-limit'; crashReason?: string; durationMs: number }`
  - `runResponseSchema` → `RunResponse { compile: { ok: boolean; diagnostics: Diagnostic[]; durationMs: number }; results: TestRunResult[] }`
  - `runnerHealthSchema` → `RunnerHealth { ok: boolean; gcc: string | null }`
  - `ports.ts`:
    - `interface CodeRunner { run(req: RunRequest): Promise<RunResponse>; health(): Promise<RunnerHealth> }`
    - `interface HintContext { missionId: MissionId; code: string; hintsShown: number; lastCompile?: RunResponse['compile'] }`
    - `interface HintProvider { getHint(ctx: HintContext): Promise<string | null> }`
    - `interface SaveStore { load(): string | null; save(raw: string): void }`
    - `interface Clock { now(): Date }`, `const systemClock: Clock`, `fixedClock(iso: string): Clock`

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
import { describe, it, expect } from 'vitest';
import { runRequestSchema, runResponseSchema, RUN_LIMITS } from './run';
import { fixedClock } from '../ports';

const CODE = 'int main(void){return 0;}';

describe('run wire schema', () => {
  it('accepts minimal request and applies test defaults', () => {
    expect(runRequestSchema.parse({ code: CODE })).toEqual({ code: CODE });
    const r = runRequestSchema.parse({ code: CODE, tests: [{ expected: 'x' }] });
    expect(r.tests![0]).toEqual({ stdin: '', expected: 'x', mode: 'lenient' });
  });
  it('rejects empty or oversized code', () => {
    expect(runRequestSchema.safeParse({ code: '' }).success).toBe(false);
    expect(runRequestSchema.safeParse({ code: 'x'.repeat(RUN_LIMITS.codeMaxChars + 1) }).success).toBe(false);
  });
  it('rejects too many tests', () => {
    const tests = Array.from({ length: RUN_LIMITS.maxTests + 1 }, () => ({ expected: '' }));
    expect(runRequestSchema.safeParse({ code: CODE, tests }).success).toBe(false);
  });
  it('rejects tests together with stdin', () => {
    expect(runRequestSchema.safeParse({ code: CODE, tests: [{ expected: '' }], stdin: '1' }).success).toBe(false);
  });
  it('rejects unknown keys', () => {
    expect(runRequestSchema.safeParse({ code: CODE, flags: '-O2' }).success).toBe(false);
  });
  it('response round-trips', () => {
    const resp = { compile: { ok: true, diagnostics: [], durationMs: 800 },
      results: [{ passed: true, stdout: 'Hello', exitCode: 0, outcome: 'ok', durationMs: 12 }] };
    expect(runResponseSchema.parse(resp)).toEqual(resp);
  });
});

describe('fixedClock', () => {
  it('returns the fixed instant', () => {
    expect(fixedClock('2026-12-06T09:00:00.000Z').now().toISOString()).toBe('2026-12-06T09:00:00.000Z');
  });
});
```

- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL
- [ ] **Step 3: `run.ts`, `ports.ts` 구현**하고 export
- [ ] **Step 4: 통과 확인** — Run: `npm run check` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "feat(core): add runner wire schemas and port interfaces"`

---

### Task 5: 성장 수치 (progression)

**Files:**
- Create: `packages/core/src/progression.ts`
- Test: `packages/core/src/progression.test.ts`

**Interfaces:**
- Produces:
  - `XP = { quizCorrect: 10, mission: 30, boss: 100, review: 5, cleanCode: 5 } as const`
  - `HINT_PENALTY_PER_STEP = 0.2`
  - `xpToNext(level: number): number` — `Math.round(50 * level ** 1.5)`
  - `levelInfo(totalXp: number): { level: number; xpIntoLevel: number; xpForNext: number }` — 레벨은 1부터
  - `missionXp(hintsUsed: number, clean: boolean): number` — `Math.round(30 * Math.max(0, 1 - 0.2 * hintsUsed)) + (clean ? 5 : 0)`
  - `updateMastery(m: number, correct: boolean): number` — 결과를 [0,100]으로 clamp

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { xpToNext, levelInfo, missionXp, updateMastery } from './progression';

describe('progression', () => {
  it('xpToNext follows round(50*L^1.5)', () => {
    expect(xpToNext(1)).toBe(50);
    expect(xpToNext(2)).toBe(141);
    expect(xpToNext(3)).toBe(260);
    expect(xpToNext(4)).toBe(400);
  });
  it('levelInfo boundaries', () => {
    expect(levelInfo(0)).toEqual({ level: 1, xpIntoLevel: 0, xpForNext: 50 });
    expect(levelInfo(49)).toEqual({ level: 1, xpIntoLevel: 49, xpForNext: 50 });
    expect(levelInfo(50)).toEqual({ level: 2, xpIntoLevel: 0, xpForNext: 141 });
    expect(levelInfo(190)).toEqual({ level: 2, xpIntoLevel: 140, xpForNext: 141 });
    expect(levelInfo(191)).toEqual({ level: 3, xpIntoLevel: 0, xpForNext: 260 });
  });
  it('level is non-decreasing in xp', () => {
    fc.assert(fc.property(fc.nat(100_000), fc.nat(1000), (xp, d) =>
      levelInfo(xp + d).level >= levelInfo(xp).level));
  });
  it('missionXp applies 20% per hint and clean bonus', () => {
    expect(missionXp(0, false)).toBe(30);
    expect(missionXp(1, false)).toBe(24);
    expect(missionXp(3, false)).toBe(12);
    expect(missionXp(2, true)).toBe(23);
    expect(missionXp(5, false)).toBe(0);
    expect(missionXp(9, true)).toBe(5);
  });
  it('updateMastery EWMA values', () => {
    expect(updateMastery(0, true)).toBe(25);
    expect(updateMastery(25, true)).toBe(43.75);
    expect(updateMastery(100, false)).toBe(85);
  });
  it('mastery stays in range and moves the right way', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 100, noNaN: true }), fc.boolean(), (m, ok) => {
      const n = updateMastery(m, ok);
      return n >= 0 && n <= 100 && (ok ? n >= m : n <= m);
    }));
  });
});
```

- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL
- [ ] **Step 3: `progression.ts` 구현**하고 export
- [ ] **Step 4: 통과 확인** — Run: `npm run check` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "feat(core): add xp curve, levels, mission xp, and mastery ewma"`

---

### Task 6: 해금 그래프 (unlock)

**Files:**
- Create: `packages/core/src/unlock.ts`
- Test: `packages/core/src/unlock.test.ts`

**Interfaces:**
- Consumes: `ContentBundle`, `Node`, `NodeId` (Task 3)
- Produces:
  - `type GraphNode = { id: NodeId; requires: readonly NodeId[] }`
  - `allNodes(bundle: ContentBundle): Node[]` — 챕터 `order` 순, 챕터 안에서는 선언 순
  - `validateGraph(nodes: readonly GraphNode[]): { duplicates: NodeId[]; missing: { node: NodeId; ref: NodeId }[]; cycles: NodeId[][] }` — 문제가 없으면 세 배열 모두 비어 있다
  - `nodeStatus(id: NodeId, nodes: readonly GraphNode[], completed: ReadonlySet<NodeId>): 'locked' | 'open' | 'done'` — 모르는 id는 `'locked'`
  - `openNodes(nodes: readonly GraphNode[], completed: ReadonlySet<NodeId>): NodeId[]` — 입력 순서 유지

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
import { describe, it, expect } from 'vitest';
import { allNodes, validateGraph, nodeStatus, openNodes } from './unlock';
import { makeBundle } from './test-fixtures';

const nodes = allNodes(makeBundle());

describe('unlock', () => {
  it('fixture graph is valid', () => {
    expect(validateGraph(nodes)).toEqual({ duplicates: [], missing: [], cycles: [] });
  });
  it('only the first lesson is open at start', () => {
    expect(openNodes(nodes, new Set())).toEqual(['c01-lesson-1']);
  });
  it('boss needs quiz and mission', () => {
    const done = new Set(['c01-lesson-1', 'c01-quiz-1']);
    expect(nodeStatus('c01-boss-node', nodes, done)).toBe('locked');
    done.add('c01-mission-1');
    expect(nodeStatus('c01-boss-node', nodes, done)).toBe('open');
  });
  it('next chapter opens after the boss', () => {
    const done = new Set(['c01-lesson-1', 'c01-quiz-1', 'c01-mission-1', 'c01-boss-node']);
    expect(nodeStatus('c02-lesson-1', nodes, done)).toBe('open');
    expect(nodeStatus('c01-boss-node', nodes, done)).toBe('done');
  });
  it('unknown id is locked', () => {
    expect(nodeStatus('c09-nope', nodes, new Set())).toBe('locked');
  });
  it('detects cycle, missing ref, duplicate', () => {
    const r = validateGraph([
      { id: 'a01-x', requires: ['a01-y'] }, { id: 'a01-y', requires: ['a01-x'] },
      { id: 'a01-z', requires: ['a01-ghost'] }, { id: 'a01-z', requires: [] },
    ]);
    expect(r.duplicates).toEqual(['a01-z']);
    expect(r.missing).toEqual([{ node: 'a01-z', ref: 'a01-ghost' }]);
    expect(r.cycles.length).toBe(1);
    expect([...r.cycles[0]!].sort()).toEqual(['a01-x', 'a01-y']);
  });
});
```

- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL
- [ ] **Step 3: `unlock.ts` 구현** — 순환 탐지는 DFS 3색 표시로 하고, 같은 순환은 한 번만 보고한다.
- [ ] **Step 4: 통과 확인** — Run: `npm run check` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "feat(core): add unlock graph validation and node status"`

---

### Task 7: 복습 (날짜, Leitner, 스트릭, 일일 퀘스트)

**Files:**
- Create: `packages/core/src/review/dates.ts`, `review/leitner.ts`, `review/streak.ts`, `review/daily.ts`
- Test: `review/dates.test.ts`, `review/leitner.test.ts`, `review/streak.test.ts`, `review/daily.test.ts`

**Interfaces:**
- Consumes: `TemplateId`, `ConceptId` (Task 3)
- Produces:
  - `dates.ts`: `type LocalDate = string /*'YYYY-MM-DD'*/`; `toLocalDate(d: Date): LocalDate`(로컬 시간대 기준); `addDays(date: LocalDate, n: number): LocalDate`; `daysBetween(from: LocalDate, to: LocalDate): number`(to − from). 날짜 산술은 `Date.UTC`로 해서 서머타임 영향을 피한다.
  - `leitner.ts`: `LEITNER_INTERVALS = [1, 2, 4, 7, 14] as const`; `type Box = 1 | 2 | 3 | 4 | 5`; `interface ReviewCard { templateId: TemplateId; box: Box; due: LocalDate }`; `scheduleAnswer(card: ReviewCard | undefined, templateId: TemplateId, correct: boolean, today: LocalDate): ReviewCard` — 새 카드는 box 1에서 시작한 것으로 보고 규칙을 적용한다(정답 → box+1, 최대 5 / 오답 → box 1). `due = today + LEITNER_INTERVALS[box-1]`. `isDue(card: ReviewCard, today: LocalDate): boolean`
  - `streak.ts`: `interface StreakState { count: number; best: number; lastCompleted: LocalDate | null; shields: 0 | 1 }`; `INITIAL_STREAK: StreakState`(0, 0, null, 0); `completeDay(s: StreakState, today: LocalDate): StreakState`; `displayStreak(s: StreakState, today: LocalDate): number`
    - `completeDay` 규칙: today가 lastCompleted보다 이르거나 같으면 그대로 반환. 차이가 1일이거나 lastCompleted가 null이면 count+1. 차이가 2일(하루 빠짐)이고 shields가 1이면 shields 0, count+1. 그 밖에는 count 1(보호권은 유지). count가 7의 배수가 되면 shields 1(최대 1). best = max(best, count).
    - `displayStreak`: lastCompleted가 today 또는 어제면 count. 2일 전이고 shields가 1이면 count. 그 밖에는 0.
  - `daily.ts`: `DAILY_QUEST_MAX = 10`; `buildDailyQuest(input: { today: LocalDate; cards: readonly ReviewCard[]; eligible: readonly { templateId: TemplateId; concepts: readonly ConceptId[] }[]; mastery: Readonly<Record<ConceptId, number>>; max?: number }): TemplateId[]`
    - 결정적이다(무작위 없음). ① `eligible`에 있는 템플릿의 기한이 된 카드만 고르고, `due` 오름차순 → `box` 오름차순 → id 오름차순으로 정렬한다. ② `max`보다 적으면 나머지 `eligible`(이미 넣은 것 제외)을 "템플릿 개념들의 최저 숙련도"(없는 개념은 0) 오름차순 → id 오름차순으로 채운다. 중복은 없다.

- [ ] **Step 1: 실패하는 테스트 작성** (네 파일)

```ts
// dates.test.ts
import { it, expect } from 'vitest';
import { toLocalDate, addDays, daysBetween } from './dates';
it('local date at midnight boundary', () => {
  expect(toLocalDate(new Date(2026, 11, 6, 23, 59, 59))).toBe('2026-12-06');
  expect(toLocalDate(new Date(2026, 11, 7, 0, 0, 0))).toBe('2026-12-07');
});
it('addDays crosses year and leap day', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  expect(addDays('2026-12-06', -6)).toBe('2026-11-30');
});
it('daysBetween', () => {
  expect(daysBetween('2026-12-06', '2026-12-09')).toBe(3);
  expect(daysBetween('2026-12-09', '2026-12-06')).toBe(-3);
});
```

```ts
// leitner.test.ts
import { it, expect } from 'vitest';
import fc from 'fast-check';
import { scheduleAnswer, LEITNER_INTERVALS, isDue, type Box } from './leitner';
const T = '2026-12-06';
it('new card', () => {
  expect(scheduleAnswer(undefined, 'c01-q-a', false, T)).toEqual({ templateId: 'c01-q-a', box: 1, due: '2026-12-07' });
  expect(scheduleAnswer(undefined, 'c01-q-a', true, T)).toEqual({ templateId: 'c01-q-a', box: 2, due: '2026-12-08' });
});
it('box 5 stays at 5 on correct; wrong drops to 1', () => {
  expect(scheduleAnswer({ templateId: 'c01-q-a', box: 5, due: T }, 'c01-q-a', true, T).due).toBe('2026-12-20');
  expect(scheduleAnswer({ templateId: 'c01-q-a', box: 3, due: T }, 'c01-q-a', false, T)).toMatchObject({ box: 1, due: '2026-12-07' });
});
it('correct never shortens the interval', () => {
  fc.assert(fc.property(fc.constantFrom<Box>(1, 2, 3, 4, 5), (box) => {
    const next = scheduleAnswer({ templateId: 'c01-q-a', box, due: T }, 'c01-q-a', true, T);
    return LEITNER_INTERVALS[next.box - 1]! >= LEITNER_INTERVALS[box - 1]!;
  }));
});
it('isDue', () => {
  expect(isDue({ templateId: 'c01-q-a', box: 1, due: T }, T)).toBe(true);
  expect(isDue({ templateId: 'c01-q-a', box: 1, due: '2026-12-07' }, T)).toBe(false);
});
```

```ts
// streak.test.ts
import { it, expect } from 'vitest';
import { completeDay, displayStreak, INITIAL_STREAK, type StreakState } from './streak';
it('counts consecutive days, ignores same day', () => {
  const d1 = completeDay(INITIAL_STREAK, '2026-12-06');
  expect(d1).toMatchObject({ count: 1, best: 1, lastCompleted: '2026-12-06' });
  expect(completeDay(d1, '2026-12-06')).toEqual(d1);
  expect(completeDay(d1, '2026-12-07').count).toBe(2);
});
it('a missed day resets without shield', () => {
  const s: StreakState = { count: 3, best: 3, lastCompleted: '2026-12-06', shields: 0 };
  expect(completeDay(s, '2026-12-08')).toMatchObject({ count: 1, best: 3 });
});
it('7-day streak grants one shield which covers one missed day', () => {
  let s = INITIAL_STREAK;
  for (let d = 1; d <= 7; d++) s = completeDay(s, `2026-12-0${d}`);
  expect(s).toMatchObject({ count: 7, shields: 1 });
  s = completeDay(s, '2026-12-09');
  expect(s).toMatchObject({ count: 8, shields: 0 });
});
it('clock going backwards changes nothing', () => {
  const s: StreakState = { count: 4, best: 4, lastCompleted: '2026-12-06', shields: 0 };
  expect(completeDay(s, '2026-12-01')).toEqual(s);
});
it('displayStreak', () => {
  const s: StreakState = { count: 5, best: 5, lastCompleted: '2026-12-06', shields: 0 };
  expect(displayStreak(s, '2026-12-07')).toBe(5);
  expect(displayStreak(s, '2026-12-08')).toBe(0);
  expect(displayStreak({ ...s, shields: 1 }, '2026-12-08')).toBe(5);
});
```

```ts
// daily.test.ts
import { it, expect } from 'vitest';
import { buildDailyQuest } from './daily';
import type { ReviewCard } from './leitner';
const T = '2026-12-06';
const card = (n: number, due: string): ReviewCard => ({ templateId: `c01-q-t${n}`, box: 1, due });
const elig = (n: number, concept: string) => ({ templateId: `c01-q-t${n}`, concepts: [concept] });
it('caps at 10 due cards, earliest due first', () => {
  const cards = Array.from({ length: 12 }, (_, i) => card(i, `2026-12-0${(i % 6) + 1}`));
  const eligible = Array.from({ length: 12 }, (_, i) => elig(i, 'c01.a'));
  const q = buildDailyQuest({ today: T, cards, eligible, mastery: {} });
  expect(q).toHaveLength(10);
  expect(q[0]).toBe('c01-q-t0');
});
it('skips cards whose template is not eligible (stale save)', () => {
  const q = buildDailyQuest({ today: T, cards: [card(99, T)], eligible: [elig(1, 'c01.a')], mastery: {} });
  expect(q).toEqual(['c01-q-t1']);
});
it('fills with lowest-mastery concepts, no duplicates', () => {
  const q = buildDailyQuest({ today: T, cards: [card(1, T)], max: 3,
    eligible: [elig(1, 'c01.a'), elig(2, 'c01.a'), elig(3, 'c01.b'), elig(4, 'c01.b')],
    mastery: { 'c01.a': 80, 'c01.b': 10 } });
  expect(q).toEqual(['c01-q-t1', 'c01-q-t3', 'c01-q-t4']);
});
```

- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL (모듈 없음)
- [ ] **Step 3: 네 파일 구현**하고 export
- [ ] **Step 4: 통과 확인** — Run: `npm run check` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "feat(core): add local dates, leitner scheduling, streaks, and daily quest"`

---

### Task 8: 퀴즈 (변형 선택, 세트, 채점)

**Files:**
- Create: `packages/core/src/quiz.ts`
- Test: `packages/core/src/quiz.test.ts`

**Interfaces:**
- Consumes: `Rng` (Task 1), `compareOutput` (Task 2), `QuizTemplate`, `QuizVariant`, `TemplateId` (Task 3)
- Produces:
  - `QUIZ_PASS_RATIO = 0.8`
  - `interface QuizHistory { seen: Record<TemplateId, number[]>; last: Record<TemplateId, number> }`, `EMPTY_HISTORY: QuizHistory`
  - `pickVariant(templateId: TemplateId, variantCount: number, history: QuizHistory, rng: Rng): number` — 안 본 변형 중에서 무작위로 고른다. 다 봤으면 직전 변형(`last`)을 뺀 나머지에서 고른다. 변형이 1개면 0.
  - `interface QuizItem { templateId: TemplateId; variantIndex: number; optionOrder: number[] | null }` — mcq·fill-blank면 보기 순열, 그 외에는 null
  - `makeItem(template: QuizTemplate, history: QuizHistory, rng: Rng): QuizItem`
  - `buildQuizSet(templateIds: readonly TemplateId[], setSize: number, templates: Readonly<Record<TemplateId, QuizTemplate>>, history: QuizHistory, rng: Rng): QuizItem[]` — 존재하지 않는 id는 건너뛴다. 크기는 min(setSize, 유효 풀). 풀을 섞은 뒤 `seen[id].length` 오름차순으로 안정 정렬해 앞에서부터 고른다(덜 본 문항 우선).
  - `recordSeen(history: QuizHistory, items: readonly QuizItem[]): QuizHistory` — 불변 갱신(`seen`에 추가, `last` 갱신)
  - `type QuizAnswer = { kind: 'choice'; index: number /*화면에 보인 순서*/ } | { kind: 'text'; text: string } | { kind: 'line'; line: number }`
  - `gradeAnswer(variant: QuizVariant, item: QuizItem, answer: QuizAnswer): boolean` — choice는 `optionOrder[index] === variant.answer`, predict-output은 `compareOutput(text, expected, 'lenient')`, find-bug는 `line === bugLine`. 답의 종류가 맞지 않으면 false.
  - `scoreQuiz(results: readonly boolean[]): { correct: number; total: number; passed: boolean }` — `correct / total >= 0.8`. 빈 배열은 passed false.

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
import { describe, it, expect } from 'vitest';
import { createRng } from './rng';
import { makeBundle } from './test-fixtures';
import { pickVariant, buildQuizSet, recordSeen, gradeAnswer, scoreQuiz, makeItem, EMPTY_HISTORY } from './quiz';

const b = makeBundle();
const pool = ['c01-q-t1', 'c01-q-t2', 'c01-q-t3', 'c01-q-t4', 'c01-q-t5', 'c01-q-t6'];

describe('pickVariant', () => {
  it('prefers unseen', () => {
    expect(pickVariant('c01-q-t1', 3, { seen: { 'c01-q-t1': [0, 1] }, last: {} }, createRng(1))).toBe(2);
  });
  it('when all seen, never repeats the last', () => {
    const h = { seen: { 'c01-q-t1': [0, 1, 2] }, last: { 'c01-q-t1': 2 } };
    for (let s = 0; s < 200; s++) expect(pickVariant('c01-q-t1', 3, h, createRng(s))).not.toBe(2);
  });
  it('single variant returns 0 even if it was last', () => {
    expect(pickVariant('c01-q-t6', 1, { seen: { 'c01-q-t6': [0] }, last: { 'c01-q-t6': 0 } }, createRng(1))).toBe(0);
  });
});

describe('buildQuizSet', () => {
  it('distinct templates, size min(setSize, pool), unknown ids skipped', () => {
    const set = buildQuizSet(pool, 5, b.templates, EMPTY_HISTORY, createRng(1));
    expect(new Set(set.map(i => i.templateId)).size).toBe(5);
    expect(buildQuizSet(pool.slice(0, 3), 5, b.templates, EMPTY_HISTORY, createRng(1))).toHaveLength(3);
    expect(buildQuizSet(['c01-q-ghost'], 5, b.templates, EMPTY_HISTORY, createRng(1))).toEqual([]);
  });
  it('retry gives a different variant for every repeated multi-variant template', () => {
    const first = buildQuizSet(pool, 5, b.templates, EMPTY_HISTORY, createRng(1));
    const h = recordSeen(EMPTY_HISTORY, first);
    const second = buildQuizSet(pool, 5, b.templates, h, createRng(2));
    for (const item of second) {
      const prev = first.find(f => f.templateId === item.templateId);
      if (prev && b.templates[item.templateId]!.variants.length > 1) expect(item.variantIndex).not.toBe(prev.variantIndex);
    }
  });
  it('optionOrder is a permutation for mcq, null otherwise', () => {
    const mcq = makeItem(b.templates['c01-q-t6']!, EMPTY_HISTORY, createRng(5));
    expect([...mcq.optionOrder!].sort()).toEqual([0, 1, 2]);
    expect(makeItem(b.templates['c01-q-t1']!, EMPTY_HISTORY, createRng(5)).optionOrder).toBeNull();
  });
});

describe('grading answers', () => {
  it('choice maps through optionOrder', () => {
    const v = b.templates['c01-q-t6']!.variants[0]!; // answer 0
    const item = { templateId: 'c01-q-t6', variantIndex: 0, optionOrder: [2, 0, 1] };
    expect(gradeAnswer(v, item, { kind: 'choice', index: 1 })).toBe(true);
    expect(gradeAnswer(v, item, { kind: 'choice', index: 0 })).toBe(false);
  });
  it('predict-output is lenient', () => {
    const v = b.templates['c01-q-t1']!.variants[3]!; // expected "3"
    expect(gradeAnswer(v, { templateId: 'c01-q-t1', variantIndex: 3, optionOrder: null }, { kind: 'text', text: '3 \r\n' })).toBe(true);
  });
  it('mismatched answer kind is wrong', () => {
    const v = b.templates['c01-q-t1']!.variants[0]!;
    expect(gradeAnswer(v, { templateId: 'c01-q-t1', variantIndex: 0, optionOrder: null }, { kind: 'choice', index: 0 })).toBe(false);
  });
  it('80% pass rule', () => {
    expect(scoreQuiz([true, true, true, true, false])).toEqual({ correct: 4, total: 5, passed: true });
    expect(scoreQuiz([true, true, true, false]).passed).toBe(false);
    expect(scoreQuiz([]).passed).toBe(false);
  });
});
```

- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL
- [ ] **Step 3: `quiz.ts` 구현**하고 export
- [ ] **Step 4: 통과 확인** — Run: `npm run check` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "feat(core): add quiz variant selection, set building, and answer grading"`

---

### Task 9: 보스 전투 상태머신

**Files:**
- Create: `packages/core/src/battle.ts`
- Test: `packages/core/src/battle.test.ts`

**Interfaces:**
- Consumes: `createRng` (Task 1)
- Produces:
  - `interface BattleConfig { bossHp: number; bossAttack: number; playerHp: number; hitDamage: number; critChance: number; critMultiplier: number; focusPerHit: number; focusMax: number; finisherCost: number; finisherDamage: number }`
  - `DEFAULT_BATTLE_CONFIG: BattleConfig = { bossHp: 80, bossAttack: 20, playerHp: 100, hitDamage: 10, critChance: 0.15, critMultiplier: 2, focusPerHit: 1, focusMax: 3, finisherCost: 2, finisherDamage: 40 }` — 스펙 §6.3 "필살기 1회 + 기본 공격 몇 번"에 맞춘 출발값. 보스별 `hp`/`attack`은 `Boss` 데이터로 덮어쓴다.
  - `type BattlePhase = 'choose' | 'answering' | 'casting' | 'victory' | 'defeat'`
  - `interface BattleState { config: BattleConfig; phase: BattlePhase; bossHp: number; playerHp: number; focus: number; turn: number; rngState: number }`
  - `type BattleAction = { type: 'attack' } | { type: 'answer'; correct: boolean } | { type: 'finisher' } | { type: 'finisherResult'; passed: boolean } | { type: 'cancelCast' }`
  - `type BattleEvent = { type: 'questionRequested' } | { type: 'hit'; damage: number } | { type: 'crit'; damage: number } | { type: 'miss' } | { type: 'bossAttack'; damage: number } | { type: 'castStart' } | { type: 'finisherHit'; damage: number } | { type: 'finisherFail' } | { type: 'castCancelled' } | { type: 'victory' } | { type: 'defeat' }`
  - `startBattle(config: BattleConfig, seed: number): BattleState`
  - `reduceBattle(state: BattleState, action: BattleAction): { state: BattleState; events: BattleEvent[] }` — 순수 함수. RNG는 `rngState`에서 복원해 쓰고 새 상태를 저장한다.
  - 상태 전이:
    - `choose` + attack → `answering`, [questionRequested]
    - `answering` + answer(true) → 치명타 판정(`rng.next() < critChance`) 후 `hit` 또는 `crit`, focus += focusPerHit(최대 focusMax), turn+1, `choose`로
    - `answering` + answer(false) → [miss, bossAttack], turn+1, `choose`로
    - `choose` + finisher(focus ≥ cost) → focus −cost, `casting`, [castStart]
    - `casting` + finisherResult(true) → [finisherHit] / (false) → [finisherFail, bossAttack], turn+1, `choose`로
    - `casting` + cancelCast → focus 환불, `choose`, [castCancelled] (실행기가 꺼졌을 때 대비)
    - HP는 0 아래로 내려가지 않는다. bossHp가 0이 되면 이벤트 끝에 victory를 붙이고 `victory`로, playerHp가 0이 되면 defeat를 붙이고 `defeat`로.
    - 그 밖의 모든 조합(잘못된 phase, 종료 후 액션, focus 부족)은 **입력과 같은 state 객체와 빈 events**를 반환한다.

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
import { describe, it, expect } from 'vitest';
import { startBattle, reduceBattle, DEFAULT_BATTLE_CONFIG, type BattleAction, type BattleEvent, type BattleState } from './battle';

const noCrit = { ...DEFAULT_BATTLE_CONFIG, critChance: 0 };
const run = (s: BattleState, ...actions: BattleAction[]) => {
  const events: BattleEvent[] = [];
  for (const a of actions) { const r = reduceBattle(s, a); s = r.state; events.push(...r.events); }
  return { s, events };
};
const hitTwice: BattleAction[] = [{ type: 'attack' }, { type: 'answer', correct: true }, { type: 'attack' }, { type: 'answer', correct: true }];

describe('battle', () => {
  it('starts in choose with full hp', () => {
    expect(startBattle(noCrit, 1)).toMatchObject({ phase: 'choose', bossHp: 80, playerHp: 100, focus: 0, turn: 0 });
  });
  it('attack -> answer correct deals damage and builds focus', () => {
    const { s, events } = run(startBattle(noCrit, 1), { type: 'attack' }, { type: 'answer', correct: true });
    expect(events).toEqual([{ type: 'questionRequested' }, { type: 'hit', damage: 10 }]);
    expect(s).toMatchObject({ phase: 'choose', bossHp: 70, focus: 1, turn: 1 });
  });
  it('crit doubles damage', () => {
    const { events } = run(startBattle({ ...noCrit, critChance: 1 }, 1), { type: 'attack' }, { type: 'answer', correct: true });
    expect(events[1]).toEqual({ type: 'crit', damage: 20 });
  });
  it('wrong answer triggers boss counterattack', () => {
    const { s, events } = run(startBattle(noCrit, 1), { type: 'attack' }, { type: 'answer', correct: false });
    expect(events.slice(1)).toEqual([{ type: 'miss' }, { type: 'bossAttack', damage: 20 }]);
    expect(s.playerHp).toBe(80);
  });
  it('finisher needs focus, then resolves', () => {
    const base = startBattle(noCrit, 1);
    expect(reduceBattle(base, { type: 'finisher' })).toEqual({ state: base, events: [] });
    const charged = run(base, ...hitTwice).s;
    const { s, events } = run(charged, { type: 'finisher' }, { type: 'finisherResult', passed: true });
    expect(events).toEqual([{ type: 'castStart' }, { type: 'finisherHit', damage: 40 }]);
    expect(s).toMatchObject({ bossHp: 20, focus: 0, phase: 'choose' });
  });
  it('cancelCast refunds focus', () => {
    const charged = run(startBattle(noCrit, 1), ...hitTwice).s;
    const { s, events } = run(charged, { type: 'finisher' }, { type: 'cancelCast' });
    expect(events.at(-1)).toEqual({ type: 'castCancelled' });
    expect(s).toMatchObject({ phase: 'choose', focus: 2 });
  });
  it('victory and defeat end the battle; later actions are ignored', () => {
    const win = run(startBattle({ ...noCrit, bossHp: 10 }, 1), { type: 'attack' }, { type: 'answer', correct: true });
    expect(win.events.at(-1)).toEqual({ type: 'victory' });
    expect(win.s).toMatchObject({ phase: 'victory', bossHp: 0 });
    expect(reduceBattle(win.s, { type: 'attack' }).events).toEqual([]);
    const lose = run(startBattle({ ...noCrit, playerHp: 20 }, 1), { type: 'attack' }, { type: 'answer', correct: false });
    expect(lose.events.at(-1)).toEqual({ type: 'defeat' });
    expect(lose.s.playerHp).toBe(0);
  });
  it('out-of-phase actions (double click) change nothing', () => {
    const s0 = startBattle(noCrit, 1);
    expect(reduceBattle(s0, { type: 'answer', correct: true })).toEqual({ state: s0, events: [] });
    const answering = reduceBattle(s0, { type: 'attack' }).state;
    expect(reduceBattle(answering, { type: 'attack' })).toEqual({ state: answering, events: [] });
    const after = reduceBattle(answering, { type: 'answer', correct: true }).state;
    expect(reduceBattle(after, { type: 'answer', correct: true })).toEqual({ state: after, events: [] });
  });
  it('is deterministic for the same seed and actions', () => {
    const cfg = { ...DEFAULT_BATTLE_CONFIG, critChance: 0.5 };
    const acts: BattleAction[] = Array.from({ length: 6 }, () => [{ type: 'attack' as const }, { type: 'answer' as const, correct: true }]).flat();
    expect(run(startBattle(cfg, 7), ...acts).events).toEqual(run(startBattle(cfg, 7), ...acts).events);
  });
});
```

- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL
- [ ] **Step 3: `battle.ts` 구현**하고 export
- [ ] **Step 4: 통과 확인** — Run: `npm run check` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "feat(core): add deterministic turn-based boss battle reducer"`

---

### Task 10: 세이브 (스키마, 직렬화, 마이그레이션, 백업 알림)

**Files:**
- Create: `packages/core/src/save/schema.ts`, `packages/core/src/save/save.ts`
- Test: `packages/core/src/save/save.test.ts`

**Interfaces:**
- Consumes: ID 스키마(Task 3), `Clock`(Task 4), `ReviewCard`, `StreakState`, `INITIAL_STREAK`, `LocalDate`(Task 7), `QuizHistory`, `EMPTY_HISTORY`(Task 8)
- Produces:
  - `SAVE_SCHEMA_VERSION = 1`, `MAX_SAVE_CHARS = 1_000_000`, `BACKUP_REMINDER_DAYS = 7`
  - `saveSchema` → `SaveData`:
    ```ts
    {
      schemaVersion: 1;
      player: { name: string /*1..20자*/; totalXp: number /*정수 ≥0*/; equippedTitle: string | null; titles: string[]; cosmetics: string[] };
      progress: { completedNodes: NodeId[]; mastery: Record<ConceptId, number /*0..100*/>; quizHistory: QuizHistory; missionHints: Record<MissionId, number /*정수 ≥0*/>; cleanMissions: MissionId[] };
      review: { cards: Record<TemplateId, ReviewCard>; streak: StreakState; quest: { date: LocalDate; templateIds: TemplateId[]; answered: TemplateId[] } | null };
      settings: { reducedMotion: 'system' | 'on' | 'off'; lastExportAt: string /*ISO*/ | null };
      createdAt: string /*ISO*/; updatedAt: string /*ISO*/;
    }
    ```
    세이브 안의 ID는 형식만 검사하고, 현재 번들에 있는지는 검사하지 않는다(오래된 세이브 허용).
  - `type Migration = (data: Record<string, unknown>) => Record<string, unknown>`; `MIGRATIONS: Readonly<Record<number, Migration>>` — 키 v는 v→v+1 변환. 지금은 빈 객체.
  - `newSave(name: string, clock: Clock): SaveData`
  - `serializeSave(save: SaveData): string` — `JSON.stringify(save, null, 2)`
  - `type ParseResult = { ok: true; save: SaveData; migratedFrom: number | null } | { ok: false; error: string }`
  - `parseSave(raw: string, migrations?: Readonly<Record<number, Migration>>): ParseResult` — **절대 throw하지 않는다.** 한국어 에러 문구:
    - 크기 초과: `"세이브 파일이 너무 큽니다"`
    - JSON 오류: `"JSON 형식이 아닙니다"`
    - 객체가 아니거나 `schemaVersion`이 숫자가 아님: `"세이브 파일 형식이 아닙니다"`
    - 미래 버전: `"더 새 버전 게임의 세이브입니다"`
    - 변환 함수 없음: `"이 세이브 버전은 변환할 수 없습니다"`
    - zod 실패: `"세이브 내용이 올바르지 않습니다: <첫 이슈 경로>"`
  - `backupReminderDue(save: SaveData, now: Date): boolean` — 기준 시각은 `lastExportAt ?? createdAt`. 7일(7×24시간) 이상 지났으면 true.

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { newSave, serializeSave, parseSave, backupReminderDue, MAX_SAVE_CHARS } from './save';
import { fixedClock } from '../ports';

const clock = fixedClock('2026-12-06T09:00:00.000Z');

describe('save', () => {
  it('newSave has defaults', () => {
    const s = newSave('민호', clock);
    expect(s).toMatchObject({ schemaVersion: 1, player: { name: '민호', totalXp: 0 }, createdAt: '2026-12-06T09:00:00.000Z',
      review: { streak: { count: 0, shields: 0 }, quest: null } });
  });
  it('round-trips', () => {
    fc.assert(fc.property(fc.nat(1_000_000), fc.array(fc.constantFrom('c01-lesson-1', 'c01-quiz-1', 'c02-x')),
      fc.double({ min: 0, max: 100, noNaN: true }), (xp, nodes, m) => {
        const s = newSave('a', clock);
        const t = { ...s, player: { ...s.player, totalXp: xp }, progress: { ...s.progress, completedNodes: nodes, mastery: { 'c01.printf': m } } };
        const r = parseSave(serializeSave(t));
        return r.ok && JSON.stringify(r.save) === JSON.stringify(t);
      }));
  });
  it('rejects bad input with korean errors, never throws', () => {
    expect(parseSave('not json')).toEqual({ ok: false, error: 'JSON 형식이 아닙니다' });
    expect(parseSave('[]')).toEqual({ ok: false, error: '세이브 파일 형식이 아닙니다' });
    expect(parseSave(JSON.stringify({ ...newSave('a', clock), schemaVersion: 2 }))).toEqual({ ok: false, error: '더 새 버전 게임의 세이브입니다' });
    expect(parseSave('x'.repeat(MAX_SAVE_CHARS + 1))).toEqual({ ok: false, error: '세이브 파일이 너무 큽니다' });
    expect(parseSave(JSON.stringify({ ...newSave('a', clock), player: { name: '' } })).ok).toBe(false);
    fc.assert(fc.property(fc.string(), (s) => { parseSave(s); return true; }));
    fc.assert(fc.property(fc.jsonValue(), (v) => { parseSave(JSON.stringify(v)); return true; }));
  });
  it('runs migrations from older versions', () => {
    const { settings: _settings, ...rest } = newSave('a', clock);
    const v0 = { ...rest, schemaVersion: 0 };
    const migrations = { 0: (d: Record<string, unknown>) => ({ ...d, schemaVersion: 1, settings: { reducedMotion: 'system', lastExportAt: null } }) };
    expect(parseSave(JSON.stringify(v0), migrations)).toMatchObject({ ok: true, migratedFrom: 0 });
    expect(parseSave(JSON.stringify(v0), {})).toEqual({ ok: false, error: '이 세이브 버전은 변환할 수 없습니다' });
  });
  it('backup reminder after 7 days', () => {
    const s = newSave('a', clock);
    expect(backupReminderDue(s, new Date('2026-12-12T09:00:00.000Z'))).toBe(false);
    expect(backupReminderDue(s, new Date('2026-12-13T09:00:00.000Z'))).toBe(true);
    const exported = { ...s, settings: { ...s.settings, lastExportAt: '2026-12-12T09:00:00.000Z' } };
    expect(backupReminderDue(exported, new Date('2026-12-13T09:00:00.000Z'))).toBe(false);
  });
});
```

- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL
- [ ] **Step 3: `save/schema.ts`, `save/save.ts` 구현**하고 export — `parseSave`는 전체를 try/catch로 감싸 예상하지 못한 예외도 `{ok:false}`로 바꾼다.
- [ ] **Step 4: 통과 확인** — Run: `npm run check` / Expected: PASS
- [ ] **Step 5: 커밋** — `git commit -m "feat(core): add versioned save schema with migrations and safe parsing"`

---

### Task 11: 게임 액션 (조합 계층) + 공개 API 정리

**Files:**
- Create: `packages/core/src/game.ts`
- Modify: `packages/core/src/index.ts` (빠진 export 정리)
- Test: `packages/core/src/game.test.ts`

**Interfaces:**
- Consumes: 앞 태스크 전부 — `ContentBundle`, `XP`, `levelInfo`, `missionXp`, `updateMastery`, `scheduleAnswer`, `completeDay`, `buildDailyQuest`, `toLocalDate`, `recordSeen`, `scoreQuiz`, `QuizItem`, `SaveData`
- Produces:
  - `interface GameContext { bundle: ContentBundle; now: Date }` — `today`는 내부에서 `toLocalDate(now)`로 구한다
  - `interface Reward { xp: number; levelsGained: number[] /*새로 도달한 레벨들*/; completed: NodeId[]; titles: string[]; cosmetics: string[] }`
  - `interface ActionResult { save: SaveData; reward: Reward }`
  - `applyQuizResult(save: SaveData, ctx: GameContext, nodeId: NodeId, answers: readonly { item: QuizItem; correct: boolean }[]): ActionResult & { passed: boolean }` — 항상 `recordSeen`, 각 템플릿 개념의 숙련도 갱신, 각 템플릿 Leitner 카드 `scheduleAnswer`를 한다. 통과했고 처음 완료하는 노드면 `XP.quizCorrect × 정답 수`를 주고 노드를 완료 처리한다. 이미 완료한 노드면 XP 0.
  - `recordHintUsed(save: SaveData, missionId: MissionId): SaveData` — `missionHints[id] += 1`
  - `applyMissionResult(save: SaveData, ctx: GameContext, nodeId: NodeId, result: { passed: boolean; clean: boolean }): ActionResult` — 통과했고 처음이면 `missionXp(hints, clean)`, 미션 개념 숙련도를 정답으로 갱신, 노드 완료, clean이면 `cleanMissions`에 추가. 실패하면 **입력 save 객체를 그대로** 반환한다(페널티 없음).
  - `applyBossVictory(save: SaveData, ctx: GameContext, nodeId: NodeId): ActionResult` — 처음이면 `XP.boss`, 보스 reward의 title·cosmetic 추가(중복 없이), 노드 완료.
  - `reviewEligible(bundle: ContentBundle, completed: ReadonlySet<NodeId>): { templateId: TemplateId; concepts: ConceptId[] }[]` — 완료한 퀴즈 노드의 템플릿 가운데 번들에 있는 것만
  - `ensureDailyQuest(save: SaveData, ctx: GameContext): SaveData` — `quest`가 없거나 `quest.date !== today`면 `buildDailyQuest`로 새로 만든다. 같은 날이면 그대로 둔다.
  - `applyReviewAnswer(save: SaveData, ctx: GameContext, templateId: TemplateId, correct: boolean): ActionResult & { questDone: boolean }` — 오늘 퀘스트에 있고 아직 풀지 않은 템플릿일 때만 처리한다. 정답이면 `XP.review`. 카드와 숙련도를 갱신하고 `answered`에 추가한다. 이 답으로 퀘스트를 모두 풀었으면 `completeDay`.
  - 공통: 번들이나 퀘스트에 없는 id면 입력 save 객체를 그대로 반환하고 reward는 0과 빈 배열이다. 변경이 있으면 `updatedAt = now.toISOString()`. 입력 save를 변경하지 않는다.

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
import { describe, it, expect } from 'vitest';
import { makeBundle } from './test-fixtures';
import { newSave } from './save/save';
import { fixedClock } from './ports';
import { applyQuizResult, applyMissionResult, applyBossVictory, recordHintUsed, ensureDailyQuest, applyReviewAnswer } from './game';

const bundle = makeBundle();
const now = new Date(2026, 11, 6, 10, 0, 0);
const ctx = { bundle, now };
const fresh = () => newSave('a', fixedClock(now.toISOString()));
const items = (ids: string[], correct: boolean[]) =>
  ids.map((t, i) => ({ item: { templateId: t, variantIndex: 0, optionOrder: null }, correct: correct[i]! }));
const ids5 = ['c01-q-t1', 'c01-q-t2', 'c01-q-t3', 'c01-q-t4', 'c01-q-t5'];
const all = [true, true, true, true, true];

describe('game actions', () => {
  it('first quiz pass gives 10 xp per correct and completes the node', () => {
    const r = applyQuizResult(fresh(), ctx, 'c01-quiz-1', items(ids5, [true, true, true, true, false]));
    expect(r.passed).toBe(true);
    expect(r.reward.xp).toBe(40);
    expect(r.save.progress.completedNodes).toContain('c01-quiz-1');
    expect(r.save.progress.mastery['c01.printf']).toBeGreaterThan(0);
    expect(r.save.review.cards['c01-q-t5']).toMatchObject({ box: 1, due: '2026-12-07' });
  });
  it('repeating a passed quiz gives no xp', () => {
    const once = applyQuizResult(fresh(), ctx, 'c01-quiz-1', items(ids5, all)).save;
    expect(applyQuizResult(once, ctx, 'c01-quiz-1', items(ids5, all)).reward.xp).toBe(0);
  });
  it('failing a quiz gives no xp and no completion but still schedules review', () => {
    const r = applyQuizResult(fresh(), ctx, 'c01-quiz-1', items(ids5, [true, true, true, false, false]));
    expect(r).toMatchObject({ passed: false, reward: { xp: 0 } });
    expect(r.save.progress.completedNodes).not.toContain('c01-quiz-1');
    expect(r.save.review.cards['c01-q-t4']?.box).toBe(1);
  });
  it('level up is reported', () => {
    const s = fresh(); const rich = { ...s, player: { ...s.player, totalXp: 40 } };
    expect(applyQuizResult(rich, ctx, 'c01-quiz-1', items(ids5, all)).reward.levelsGained).toEqual([2]);
  });
  it('mission xp respects hints and clean bonus; failure changes nothing', () => {
    const hinted = recordHintUsed(fresh(), 'c01-m-hello');
    expect(applyMissionResult(hinted, ctx, 'c01-mission-1', { passed: true, clean: true }).reward.xp).toBe(29);
    const s = fresh();
    expect(applyMissionResult(s, ctx, 'c01-mission-1', { passed: false, clean: false }).save).toBe(s);
  });
  it('boss victory gives 100 xp and rewards once', () => {
    const r = applyBossVictory(fresh(), ctx, 'c01-boss-node');
    expect(r.reward).toMatchObject({ xp: 100, titles: ['첫 출력의 용사'], cosmetics: ['cape-red'] });
    expect(applyBossVictory(r.save, ctx, 'c01-boss-node').reward.xp).toBe(0);
  });
  it('unknown ids leave the save untouched', () => {
    const s = fresh();
    expect(applyQuizResult(s, ctx, 'c09-ghost', items(ids5, all)).save).toBe(s);
    expect(applyBossVictory(s, ctx, 'c09-ghost').reward.xp).toBe(0);
  });
  it('daily quest only uses completed quiz templates; finishing it extends the streak', () => {
    expect(ensureDailyQuest(fresh(), ctx).review.quest).toMatchObject({ date: '2026-12-06', templateIds: [] });
    const played = applyQuizResult(fresh(), ctx, 'c01-quiz-1', items(ids5, all)).save;
    let s = ensureDailyQuest(played, ctx);
    const quest = s.review.quest!.templateIds;
    expect(quest.length).toBeGreaterThan(0);
    expect(quest.every(t => t.startsWith('c01-q-'))).toBe(true);
    let done = false; let xp = 0;
    for (const t of quest) { const r = applyReviewAnswer(s, ctx, t, true); s = r.save; done = r.questDone; xp += r.reward.xp; }
    expect(done).toBe(true);
    expect(xp).toBe(5 * quest.length);
    expect(s.review.streak.count).toBe(1);
    expect(applyReviewAnswer(s, ctx, quest[0]!, true).reward.xp).toBe(0);
  });
  it('does not mutate the input save', () => {
    const s = fresh(); const before = JSON.stringify(s);
    applyQuizResult(s, ctx, 'c01-quiz-1', items(ids5, all));
    expect(JSON.stringify(s)).toBe(before);
  });
});
```

- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL
- [ ] **Step 3: `game.ts` 구현**, `index.ts`에서 모든 공개 심볼 export 확인(모듈별 `export * from`)
- [ ] **Step 4: 전체 검증** — Run: `npm run check` / Expected: lint 0, typecheck 0, 모든 테스트 PASS
- [ ] **Step 5: 커밋** — `git commit -m "feat(core): add game action layer combining progression, review, and unlocks"`
