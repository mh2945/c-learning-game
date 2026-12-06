# M2 WebAssembly 코드 실행기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 사용자 C 코드를 clang(WebAssembly)으로 컴파일하고, 파일·네트워크·프로세스가 없는 최소 WASI 위에서 실행·채점하는 `@clg/runner`를 만든다. core의 `CodeRunner`를 구현하고 Node(worker_threads)에서 통합 테스트까지 통과시킨다.

**Architecture:** `packages/runner`는 환경에 의존하지 않는 부분(`src/*.ts`, `src/worker/*`)과 Node 전용 부분(`src/node/*`)으로 나뉜다. 컴파일러 Worker 하나를 재사용하고, 사용자 프로그램은 별도 실행 Worker에서 돌린다. 메인 스레드의 `WasmCodeRunner`(host)가 시간 제한을 넘긴 Worker를 종료하고 다시 띄우며, core `compareOutput`으로 테스트를 채점한다. 브라우저용 Worker 진입점은 M4에서 같은 handler를 감싸 만든다.

**Tech Stack:** Node 26(타입 스트리핑), TypeScript strict ESM, `@yowasp/clang` 22.0.0-git20695-13, Vitest 5, zod 4

**Spec:** `docs/superpowers/specs/2026-12-06-c-learning-game-design.md` §5.2, §8.3, §10. ADR: `docs/adr/0004-wasm-sandbox-runner.md`. 이월 항목: M0–M1 최종 리뷰의 M2 항목(`judgeMission`, 최적화 수준, stderr, AbortSignal, Worker의 core 로딩) — 이 계획의 Task 1·4·5·6에 들어 있다.

## Global Constraints

- 패키지 이름 `@clg/runner`, `"private": true`, `"type": "module"`, `exports`: `"."` → `./src/index.ts`, `"./node"` → `./src/node/index.ts`. 의존성: `@clg/core`(`"*"`, workspace), `@yowasp/clang`(정확히 `"22.0.0-git20695-13"`, `^` 금지). dev: `@types/node`.
- 상대 import는 `.ts` 확장자를 붙인다(`allowImportingTsExtensions`). Node 26이 빌드 없이 Worker 파일을 직접 실행해야 하기 때문이다. `enum`·`namespace`·parameter property 같은 타입 스트리핑 불가 문법을 쓰지 않는다.
- `src/node/` 밖의 runner 코드는 Node 내장 모듈(`node:*`)과 `process`·`Buffer`를 쓰지 않는다(브라우저 Worker에서도 쓰므로). ESLint `no-restricted-imports`로 강제한다(Task 2).
- core는 계속 의존성 0이다. core에 DOM·Node 타입을 들이지 않는다(AbortSignal은 구조적 타입으로 정의).
- clang 인자(순서 그대로): `--target=wasm32-wasip1 -std=c11 -Wall -Wextra -fno-color-diagnostics`, 이어서 최적화 `-O0` 또는 `-O2 -Werror`, 이어서 `-Wl,--max-memory=67108864 -Wl,-z,stack-size=1048576 -Wl,--export=__stack_pointer main.c -o main.wasm`. (`--export=__stack_pointer`는 최종 리뷰 fix wave의 결정 R4로 추가: 스택 소진과 다른 범위 밖 접근을 구별한다.)
- 제한값: 컴파일 15000ms, 실행 2000ms(테스트 1개당), 출력 65536바이트(stdout+stderr 합계), 메모리 67108864바이트, 스택 1048576바이트.
- 사용자 프로그램에는 파일 시스템(preopen 없음), 네트워크, 프로세스, 환경 변수가 없다. argv는 `["main"]` 하나다.
- 사용자에게 보이는 문자열은 한국어 합니다체. 식별자는 영어.
- 새로 컴파일된 네이티브 실행 파일을 실행하지 않는다(스마트 앱 컨트롤). wasm만 실행한다.
- 저작권: PDF 문장을 코드·주석·테스트·해설 문구에 옮기지 않는다.
- 커밋: Conventional Commits(`feat(runner): ...`, `feat(core): ...`), 끝에 빈 줄 + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- 태스크 완료 조건: 루트 `npm run check` 통과. clang을 실제로 쓰는 테스트 파일 이름은 `*.int.test.ts`로 하고 테스트 타임아웃은 60000ms로 둔다.

## Review Focus

1. **실행기 재사용**: 시간 초과·크래시·취소 뒤에도 같은 `WasmCodeRunner`로 다음 실행이 정상이어야 한다(Worker 재생성). → Task 5 `recovers after timeout`, Task 6 통합 테스트
2. **제출 버튼 연타**: `run()`이 동시에 여러 번 불려도 순서대로 하나씩 처리하고 각자 자기 결과를 받아야 한다. → Task 5 `serializes concurrent runs`
3. **출력 한계 경계의 한글**: 64KB 경계에서 UTF-8 멀티바이트가 잘려도 예외 없이 문자열이 나와야 하고, 바이트는 정확히 65536에서 멈춰야 한다. → Task 2 `output limit keeps exactly limit bytes`, Task 4 `output flood`
4. **Windows 줄바꿈 입력**: "내 입력으로 실행"에 `\r\n`이 들어와도 `fgets`/`scanf` 결과가 `\n`과 같아야 한다(host가 stdin의 `\r\n`을 `\n`으로 바꾼다). → Task 5 `normalizes CRLF stdin`
5. **무한 루프 미션 제출**: 테스트 20개가 전부 무한 루프여도 40초를 기다리게 하면 안 된다. 첫 시간 초과 뒤 남은 테스트는 실행하지 않고 `timeout`으로 표시한다. → Task 5 `skips remaining tests after first timeout`

---

## 파일 구조

```
packages/core/src/
  schema/run.ts        (수정) optLevel, stderr
  ports.ts             (수정) RunOptions, AbortSignalLike
  mission.ts           (신규) judgeMission
packages/runner/
  package.json, tsconfig.json, vitest.config.ts
  src/
    index.ts           환경 무관 공개 API
    limits.ts          제한값 + clangArgs
    wasi.ts            최소 WASI preview1 (순수, 가짜 메모리로 단위 테스트)
    hints.ts           clang 메시지 → 한국어 해설 표
    diagnostics.ts     clang stderr → Diagnostic[]
    compile.ts         @yowasp/clang 호출
    trap.ts            wasm 트랩 → 한국어 사유
    execute.ts         wasm 1회 실행 (동기)
    protocol.ts        host ↔ Worker 메시지 타입, WorkerPort/WorkerFactory
    worker/compile-handler.ts, worker/exec-handler.ts   환경 무관 메시지 처리
    host.ts            WasmCodeRunner (큐, 시간 제한, 재생성, 채점, 취소)
    node/compile-worker.ts, node/exec-worker.ts         parentPort 진입점
    node/index.ts      createNodeRunner()
scripts/check-node-load.mjs   (수정) runner Node 진입점도 확인
```

---

### Task 1: core — 와이어 스키마 확장 + judgeMission

**Files:**
- Modify: `packages/core/src/schema/run.ts`, `packages/core/src/schema/run.test.ts`, `packages/core/src/ports.ts`, `packages/core/src/index.ts`
- Create: `packages/core/src/mission.ts`, `packages/core/src/mission.test.ts`

**Interfaces:**
- Produces:
  - `runRequestSchema`에 `optLevel: z.enum(['O0', 'O2']).optional()` (없으면 O0. O2는 `-O2 -Werror`를 뜻한다)
  - `testRunResultSchema`에 `stderr: z.string()` (필수)
  - `export type OptLevel = 'O0' | 'O2'`
  - `export interface AbortSignalLike { readonly aborted: boolean; addEventListener(type: 'abort', listener: () => void): void; removeEventListener(type: 'abort', listener: () => void): void }`
  - `export interface RunOptions { signal?: AbortSignalLike }`
  - `CodeRunner.run(req: RunRequest, opts?: RunOptions): Promise<RunResponse>`
  - `judgeMission(resp: RunResponse, testCount: number): { passed: boolean; clean: boolean }`

- [ ] **Step 1: 실패하는 테스트 작성** — `run.test.ts`에 추가:
  - `optLevel: 'O2'`는 통과, `optLevel: 'O3'`는 실패, 생략 시 `parsed.optLevel === undefined`
  - `testRunResultSchema`가 `stderr` 없는 객체를 거부한다

  `mission.test.ts` (`resp(results, diagnostics, compileOk = true)` 헬퍼로 RunResponse를 만든다):
  - 테스트 3개 모두 `passed: true`, 경고 없음 → `{ passed: true, clean: true }`
  - 위와 같고 `severity: 'warning'` 진단 1개 → `{ passed: true, clean: false }`
  - `severity: 'note'`만 있으면 clean은 true
  - 하나가 `passed: false` → `{ passed: false, clean: false }`
  - `passed: null`이 섞이면 → passed false
  - `compile.ok: false` → passed false
  - `testCount: 0`, results `[]` → passed false (테스트 없는 미션은 통과로 치지 않는다)
  - results 길이 2, testCount 3 → passed false
- [ ] **Step 2: 실패 확인** — `npm test -w @clg/core` → mission 모듈 없음, optLevel/stderr 단언 실패
- [ ] **Step 3: 구현** — 위 Interfaces 그대로. `judgeMission`: `passed = testCount > 0 && compile.ok && results.length === testCount && results.every(r => r.passed === true)`, `clean = passed && !diagnostics.some(d => d.severity === 'warning')`. index.ts에 `judgeMission`, `OptLevel`, `RunOptions`, `AbortSignalLike` export.
- [ ] **Step 4: 통과 확인** — `npm run check`
- [ ] **Step 5: 커밋** — `feat(core): add judgeMission, optLevel, stderr, and abortable run options`

### Task 2: runner 패키지 뼈대 + 제한값 + 최소 WASI

**Files:**
- Create: `packages/runner/package.json`, `packages/runner/tsconfig.json`, `packages/runner/vitest.config.ts`, `packages/runner/src/index.ts`, `packages/runner/src/limits.ts`, `packages/runner/src/limits.test.ts`, `packages/runner/src/wasi.ts`, `packages/runner/src/wasi.test.ts`
- Modify: `eslint.config.js`, `package-lock.json`

**Interfaces:**
- Consumes: `OptLevel` (Task 1)
- Produces:
  - `export const LIMITS = { compileTimeoutMs: 15_000, execTimeoutMs: 2_000, outputLimitBytes: 65_536, maxMemoryBytes: 67_108_864, stackSizeBytes: 1_048_576 } as const`
  - `export const CLANG_PACKAGE_VERSION = '22.0.0-git20695-13'`
  - `export function clangArgs(opt: OptLevel): string[]` (Global Constraints의 인자 순서 그대로)
  - `export class ProcExit extends Error { readonly code: number }`, `export class OutputLimitExceeded extends Error {}`
  - `export interface WasiSession { readonly imports: Record<string, (...args: never[]) => unknown>; bindMemory(memory: WebAssembly.Memory): void; stdoutBytes(): Uint8Array; stderrBytes(): Uint8Array }`
  - `export function createWasi(opts: { stdin: Uint8Array; outputLimitBytes: number }): WasiSession`

설정 결정: runner `tsconfig.json`은 base를 확장하고 `"lib": ["ES2023", "DOM"]`, `"types": ["node"]`, `"allowImportingTsExtensions": true`를 둔다(WebAssembly·Worker 타입과 Node 타입이 둘 다 필요). `vitest.config.ts`는 `testTimeout: 60_000`. `eslint.config.js`에 `files: ['packages/runner/src/**/*.ts'], ignores: ['packages/runner/src/node/**']` 블록을 추가해 `no-restricted-imports`로 `node:*` 패턴을 막는다. `npm install`로 의존성을 설치하고 lock 파일을 커밋한다.

WASI 함수와 반환값(errno: 성공 0, `EBADF` 8, `EFAULT` 21, `ENOSYS` 52, `ESPIPE` 70, `ENOTCAPABLE` 76). fix wave: 모든 포인터·길이 인자는 부호 없는 값으로 읽고, 메모리 범위를 벗어나면 아무것도 읽거나 쓰거나 세지 않고 `EFAULT`를 돌려준다:

| 함수 | 동작 |
|---|---|
| `fd_write(fd, iovs, iovsLen, nwrittenPtr)` | fd 1·2만 버퍼에 누적, 그 외 EBADF. stdout+stderr 합계가 한계를 넘으면 한계까지만 담고 `OutputLimitExceeded`를 던진다 |
| `fd_read(fd, iovs, iovsLen, nreadPtr)` | fd 0만. stdin 커서에서 읽고 끝이면 nread 0(EOF) |
| `fd_close` | fd 0~2는 0, 그 외 EBADF |
| `fd_seek` | fd 0~2는 ESPIPE, 그 외 EBADF |
| `fd_fdstat_get(fd, ptr)` | fd 0~2: filetype 2(CHARACTER_DEVICE)@0, flags 0@2, rights_base·rights_inheriting 모두 `0xFFFFFFFFFFFFFFFFn`@8·@16. 그 외 EBADF |
| `fd_fdstat_set_flags` | fd 0~2는 0 |
| `fd_prestat_get`, `fd_prestat_dir_name` | 항상 EBADF (preopen 없음 → `fopen` 실패) |
| `path_open` | ENOTCAPABLE |
| `args_sizes_get`/`args_get` | argv `["main"]` |
| `environ_sizes_get`/`environ_get` | 0개 |
| `clock_time_get(id, precision: bigint, ptr)` | `BigInt(Date.now()) * 1_000_000n`을 u64로 기록 |
| `random_get(buf, len)` | 범위 검사 후 guest 메모리를 64KiB 조각씩 `crypto.getRandomValues`로 직접 채운다 |
| `sched_yield` | 0 |
| `proc_exit(code)` | `throw new ProcExit(code)`. fix wave: 정수가 아닌 code(BigInt·실수·NaN)는 1 |
| 그 밖의 이름 | `imports`에 없다. execute(Task 4)가 ENOSYS 스텁으로 채운다 |

- [ ] **Step 1: 실패하는 테스트 작성** — `limits.test.ts`: `clangArgs('O0')`가 위 순서의 배열과 같다. `clangArgs('O2')`는 `-O2`, `-Werror`를 포함하고 `-O0`은 없다.
  `wasi.test.ts`(`new WebAssembly.Memory({ initial: 1 })` + DataView로 iovec을 직접 쓰는 헬퍼):
  - `fd_write` fd 1에 iovec 2개("ab", "c") → 반환 0, nwritten 3, `stdoutBytes()`가 "abc"
  - fd 2 → `stderrBytes()`에 들어간다
  - fd 5 → 8
  - `output limit keeps exactly limit bytes`: 한계 10, 6바이트를 두 번 쓰면 두 번째에서 `OutputLimitExceeded`. stdout+stderr 합계는 정확히 10바이트
  - `fd_read`: stdin "hello", 버퍼 3 → nread 3("hel"), 다음 2("lo"), 그다음 0
  - `fd_prestat_get(3, ptr)` → 8
  - `proc_exit(7)` → `ProcExit`, `code === 7`
  - `clock_time_get` → 기록된 u64가 0보다 크다
- [ ] **Step 2: 실패 확인** — `npm test -w @clg/runner`
- [ ] **Step 3: 구현** — 위 표대로. 메모리는 매 호출마다 `new DataView(memory.buffer)`로 새로 얻는다(메모리 grow 뒤 버퍼 교체 대비).
- [ ] **Step 4: 통과 확인** — `npm run check`
- [ ] **Step 5: 커밋** — `feat(runner): scaffold @clg/runner with limits and a minimal WASI preview1`

### Task 3: 컴파일 + 진단 파싱 + 한국어 해설

**Files:**
- Create: `packages/runner/src/hints.ts`, `packages/runner/src/diagnostics.ts`, `packages/runner/src/diagnostics.test.ts`, `packages/runner/src/compile.ts`, `packages/runner/src/compile.int.test.ts`
- Modify: `packages/runner/src/index.ts`

**Interfaces:**
- Consumes: `Diagnostic`, `OptLevel` (core), `clangArgs`, `CLANG_PACKAGE_VERSION` (Task 2)
- Produces:
  - `export function hintFor(message: string): string | undefined`
  - `export function parseDiagnostics(stderr: string, compileOk: boolean): Diagnostic[]`
  - `export interface CompileOutput { ok: boolean; wasm: Uint8Array | null; diagnostics: Diagnostic[]; durationMs: number }`
  - `export async function compileC(code: string, opt?: OptLevel): Promise<CompileOutput>` (기본 O0)
  - `export async function compilerVersion(): Promise<string>` → `` `clang ${version}` `` (`@yowasp/clang`의 `version` export)

파싱 규칙:
- `^main\.c:(\d+):(\d+): (fatal error|error|warning|note): (.*)$` → line, column, severity(`fatal error`는 `error`), message
- `^wasm-ld: error: (?:.*?: )?(undefined symbol: .*)$` → `{ line: 0, column: 0, severity: 'error', message: <캡처> }`
- 소스 인용 줄, `^` 표시 줄, `N errors generated.` 같은 요약 줄은 버린다.
- `compileOk`가 false인데 파싱된 error가 하나도 없으면, stderr의 비어 있지 않은 첫 줄(없으면 `'컴파일에 실패했습니다.'`)로 line 0 error를 하나 만든다.
- 각 진단에 `hintFor(message)`가 값을 주면 `hint`로 붙인다.

`hints.ts`의 해설 대상(정규식, 위에서부터 첫 일치. 해설 문구는 한 문장 합니다체로 새로 쓴다):
`^expected ';'`, `^use of undeclared identifier`, `^call to undeclared function`, `^expected '\)'`, `^expected '\}'|^extraneous closing brace`, `^expected expression`, `^unknown type name`, `file not found$`, `^redefinition of`, `^format specifies type`, `^more '%' conversions than data arguments`, `^data argument not used by format string`, `^unused variable`, `is uninitialized when used here`, `^non-void function does not return a value`, `^too few arguments to function call`, `^too many arguments to function call`, `^incompatible (integer|pointer) to (integer|pointer) conversion`, `^using the result of an assignment as a condition`, `^missing terminating`, `^undefined symbol: main$`(main 함수가 없음), `^undefined symbol:`(이 실행 환경에서 쓸 수 없는 함수. 파일·프로세스 함수(system 등) 미지원).

`compileC` 구현: `@yowasp/clang`을 처음 호출할 때 동적 `import()`로 불러와 모듈 변수에 캐시한다. `commands.clang(clangArgs(opt), { 'main.c': code }, { stdout: null, stderr: <TextDecoder stream 누적> })`. `Exit` 예외는 실패(ok false)로, 그 밖의 예외는 다시 던진다. 결과 트리의 `main.wasm`이 `Uint8Array`가 아니면 실패로 친다.

- [ ] **Step 1: 실패하는 테스트 작성** — `diagnostics.test.ts` (고정 문자열):
  - `"main.c:2:27: error: expected ';' after expression\n    2 | ...\n      |   ^\n1 error generated.\n"` → 진단 1개 `{ line: 2, column: 27, severity: 'error' }`, `hint` 있음
  - warning + note 섞인 입력 → 순서와 severity 유지
  - `"wasm-ld: error: /tmp/main-1a.o: undefined symbol: system\n..."` → `{ line: 0, message: 'undefined symbol: system' }`, hint 있음
  - `hintFor('undefined symbol: main')`과 `hintFor('undefined symbol: system')`의 문구가 서로 다르다
  - 알 수 없는 메시지 → `hint` 속성 없음
  - `parseDiagnostics('', false)` → error 1개, message `'컴파일에 실패했습니다.'`
  `compile.int.test.ts` (실제 clang):
  - hello world → ok, 진단 0개, wasm 앞 4바이트가 `\0asm`
  - 세미콜론 빠짐(2번째 줄) → ok false, 첫 진단 line 2, error, hint 있음
  - 쓰지 않는 변수 → ok true, warning 1개 이상
  - `system("ping -t 127.0.0.1")` 호출 → ok false, `undefined symbol: system` 진단
  - `int main(void){ int x; return x; }` → O0은 ok true, O2는 ok false(`-Werror`)
  - `compilerVersion()` → `'clang 22.0.0-git20695-13'`
- [ ] **Step 2: 실패 확인** — `npm test -w @clg/runner`
- [ ] **Step 3: 구현** — 위 규칙대로
- [ ] **Step 4: 통과 확인** — `npm run check`
- [ ] **Step 5: 커밋** — `feat(runner): compile C to wasm with parsed diagnostics and Korean hints`

### Task 4: wasm 실행 + 트랩 해석

**Files:**
- Create: `packages/runner/src/trap.ts`, `packages/runner/src/trap.test.ts`, `packages/runner/src/execute.ts`, `packages/runner/src/execute.int.test.ts`
- Modify: `packages/runner/src/index.ts`

**Interfaces:**
- Consumes: `createWasi`, `ProcExit`, `OutputLimitExceeded`, `LIMITS` (Task 2), `compileC` (Task 3, 테스트에서만)
- Produces:
  - `export function describeTrap(err: unknown): string`
  - `export interface ExecResult { outcome: 'ok' | 'crash' | 'output-limit'; stdout: string; stderr: string; exitCode: number | null; crashReason?: string; durationMs: number }`
  - `export function executeWasm(module: WebAssembly.Module, stdin: string, opts?: { outputLimitBytes?: number }): ExecResult`

트랩 문구(메시지 정규식 → 한국어, 실제 V8 메시지 기준):

| 조건 | 사유 |
|---|---|
| `/memory access out of bounds/` | 메모리 접근 위반: 배열 범위를 벗어났거나 잘못된 포인터를 썼습니다. |
| `/divide by zero\|remainder by zero/` | 0으로 나눔: 나누는 값이 0인지 확인하십시오. |
| `/integer overflow/` | 정수 오버플로: 나눗셈 결과가 int 범위를 넘었습니다. |
| `/float unrepresentable/` | 변환 오류: 실수 값이 정수 범위를 넘었습니다. |
| `/unreachable/` | 비정상 종료: abort()가 호출되었거나 실행이 도달하면 안 되는 곳에 도달했습니다. |
| `RangeError` + `/call stack/i`, 또는 범위 밖 접근 트랩 + `__stack_pointer`(u32) > 1048576 (fix wave) | 스택 오버플로: 재귀 호출이 끝나는지, 지역 배열이 너무 크지 않은지 확인하십시오. |
| 그 밖 | `알 수 없는 실행 오류: ${message}` |

`executeWasm`: `WebAssembly.Module.imports(module)`를 훑는다. `wasi_snapshot_preview1` 함수는 세션에 있으면 그것을, 없으면 52를 반환하는 스텁을 쓴다. 다른 모듈 import가 있으면 crash(`알 수 없는 실행 오류: 지원하지 않는 import <module>.<name>`)로 돌려준다. `new WebAssembly.Instance`로 동기 생성하고 `memory` export를 `bindMemory`에 넘긴 뒤 `_start`를 호출한다.
- 정상 반환 → ok, exitCode 0
- `ProcExit` → ok, exitCode code(0이 아니어도 ok)
- `OutputLimitExceeded` → output-limit, exitCode null
- 그 밖의 예외 → crash, exitCode null, crashReason
- stdout·stderr는 실행이 끝난 뒤 바이트 전체를 `new TextDecoder()`(fatal 아님)로 한 번에 디코딩한다. fix wave: output-limit이면 `{ stream: true }`로 디코딩하고 flush하지 않아, 한계에서 잘린 멀티바이트 문자는 U+FFFD 대신 버린다.

- [ ] **Step 1: 실패하는 테스트 작성** — `trap.test.ts`: 위 표의 각 행(`new WebAssembly.RuntimeError('divide by zero')`, `'remainder by zero'`, `new RangeError('Maximum call stack size exceeded')` 등)과 문자열 예외.
  `execute.int.test.ts` (`compileC` → `new WebAssembly.Module(wasm)` → `executeWasm`):
  - hello → `{ outcome: 'ok', stdout: 'hello\n', exitCode: 0 }`
  - `printf("안녕 %d\n", 3)` → stdout `'안녕 3\n'`
  - `scanf("%d")`, stdin `'7\n'` → 7을 읽은 출력. stdin `''` → scanf가 EOF를 받은 분기 출력
  - `fprintf(stderr, "e")` → stderr `'e'`, stdout `''`
  - `exit(3)` → ok, exitCode 3
  - 0 나눗셈(`volatile int z=0`) → crash, crashReason이 `'0으로 나눔'`으로 시작. `%` 0도 같다
  - 범위 밖 쓰기(`*(volatile int*)0x7ffffff0 = 1`) → `'메모리 접근 위반'`
  - `abort()` → `'비정상 종료'`
  - 끝없는 재귀 → `'스택 오버플로'`
  - `malloc(100u*1024u*1024u)` → NULL 분기 출력(메모리 상한)
  - `fopen("/etc/passwd","r")` → NULL 분기 출력
  - `getenv("PATH")` → NULL 분기 출력
  - `output flood`: `for(;;) putchar('a');` → output-limit, stdout 길이 65536
- [ ] **Step 2: 실패 확인** — `npm test -w @clg/runner`
- [ ] **Step 3: 구현** — 위 규칙대로
- [ ] **Step 4: 통과 확인** — `npm run check`
- [ ] **Step 5: 커밋** — `feat(runner): execute wasm on the minimal WASI and explain traps in Korean`

### Task 5: Worker 프로토콜 + WasmCodeRunner + Node 진입점

**Files:**
- Create: `packages/runner/src/protocol.ts`, `packages/runner/src/worker/compile-handler.ts`, `packages/runner/src/worker/exec-handler.ts`, `packages/runner/src/host.ts`, `packages/runner/src/host.test.ts`, `packages/runner/src/node/compile-worker.ts`, `packages/runner/src/node/exec-worker.ts`, `packages/runner/src/node/index.ts`, `packages/runner/src/node/node-runner.int.test.ts`
- Modify: `packages/runner/src/index.ts`

**Interfaces:**
- Consumes: `CodeRunner`, `RunRequest`, `RunResponse`, `RunnerHealth`, `RunOptions`, `runRequestSchema`, `compareOutput` (core), `compileC`, `compilerVersion`, `CompileOutput` (Task 3), `executeWasm`, `ExecResult` (Task 4), `LIMITS`
- Produces:
  - `protocol.ts`:
    - `ToCompiler = { type: 'compile'; id: number; code: string; opt: OptLevel } | { type: 'version'; id: number }`
    - `FromCompiler = { type: 'compiled'; id: number; output: CompileOutput } | { type: 'version'; id: number; version: string } | { type: 'error'; id: number; message: string }`
    - `ToExecutor = { type: 'exec'; id: number; wasm: Uint8Array; stdin: string }`
    - `FromExecutor = { type: 'executed'; id: number; result: ExecResult } | { type: 'error'; id: number; message: string }`
    - `interface WorkerPort { postMessage(msg: unknown): void; onMessage(cb: (msg: unknown) => void): void; onError(cb: (err: Error) => void): void; terminate(): void }`. 비정상 종료도 onError로 알린다
    - `interface WorkerFactory { compiler(): WorkerPort; executor(): WorkerPort }`
  - `handleCompilerMessage(msg: ToCompiler): Promise<FromCompiler>`, `handleExecutorMessage(msg: ToExecutor): Promise<FromExecutor>` (실행 쪽은 `WebAssembly.compile` 후 `executeWasm`)
  - `class WasmCodeRunner implements CodeRunner`
    - `constructor(factory: WorkerFactory, limits?: Partial<Pick<typeof LIMITS, 'compileTimeoutMs' | 'execTimeoutMs'>>)`
    - `run(req, opts?)`, `health()`, `warmup(): Promise<void>`, `dispose(): void`
  - `createNodeRunner(limits?): WasmCodeRunner` (`./node`)

host 동작(결정 사항):
- `run`은 `runRequestSchema.parse(req)`로 검증한다. 실패하면 ZodError로 reject한다.
- 큐: 실행은 한 번에 하나다. 앞 실행이 끝나야(성공·실패·취소 모두) 다음 실행이 시작된다.
- stdin(`req.stdin`과 각 `test.stdin`)의 `\r\n`은 `\n`으로 바꾼다.
- 컴파일: compiler Worker는 처음 필요할 때 만들어 재사용한다.
  - `compileTimeoutMs`를 넘기면 Worker를 종료하고, 다음 요청 때 새로 만든다. 결과는 `compile: { ok: false, diagnostics: [{ line: 0, column: 0, severity: 'error', message: '컴파일이 15초 안에 끝나지 않아 중단했습니다.' }] }`, `results: []`. 메시지 속 초는 제한값에서 계산한다.
  - Worker 오류나 `error` 응답은 ok false이고, 진단 message는 `컴파일러 오류: ${message}`다.
- 실행:
  - `tests`가 없으면 `req.stdin ?? ''`로 1회 실행한다. 결과의 `passed`는 null이다.
  - `tests`가 있으면 순서대로 실행한다. `passed = outcome === 'ok' && compareOutput(stdout, test.expected, test.mode)`. `tests: []`이면 `results: []`다.
  - 실행 Worker는 재사용한다. `execTimeoutMs`를 넘기면 Worker를 종료하고(다음에 새로 만든다) 결과를 `{ outcome: 'timeout', stdout: '', stderr: '', exitCode: null, passed: false(tests 있을 때)/null }`로 둔다.
  - 시간 초과 이후 남은 테스트는 실행하지 않는다. 같은 timeout 결과에 `durationMs: 0`으로 채운다.
  - 실행 Worker 오류는 `outcome: 'crash'`, `crashReason: '실행기 오류: …'`로 둔다.
- 취소:
  - `opts.signal`이 이미 aborted면 즉시 reject한다.
  - 진행 중에 abort되면 활성 Worker를 종료하고 reject한다(`name === 'AbortError'`, 메시지 `'실행이 취소되었습니다.'`). 다음 실행은 새 Worker로 정상 동작해야 한다.
- `health()`: compiler Worker에 `version`을 보낸다. 응답이 오면 `{ ok: true, compiler }`, 시간 초과나 오류면 `{ ok: false, compiler: null }`이다. `warmup()`은 `int main(void){return 0;}`을 한 번 컴파일한다.
- `durationMs`는 host가 `performance.now()`로 잰다.
- Node 진입점: `new Worker(new URL('./compile-worker.ts', import.meta.url))`. `exit` 이벤트(코드 ≠ 0, 의도한 terminate가 아닐 때)와 `error`를 onError로 연결한다. Worker 파일은 `parentPort.on('message')`로 handler를 호출하고 결과를 `postMessage`한다.

- [ ] **Step 1: 실패하는 테스트 작성** — `host.test.ts` (가짜 `WorkerPort`, `vi.useFakeTimers()`. 가짜 compiler/executor가 스크립트대로 응답한다):
  - 컴파일 성공 + 테스트 2개 → results 2개. `lenient`/`exact` 모드에 따라 passed가 달라진다
  - tests 없음 → results 1개, passed null
  - 컴파일 실패 → results `[]`, 실행 Worker를 만들지 않는다
  - `compile timeout`: 15000ms 진행 → compiler `terminate` 호출, 진단 message에 `15초` 포함. 다음 run에서 factory.compiler()가 다시 불린다
  - `skips remaining tests after first timeout`: 테스트 3개, 첫 테스트 2000ms 무응답 → 3개 모두 timeout, executor `terminate` 1회, executor에 보낸 exec 메시지 1개
  - `recovers after timeout`: 이어지는 run에서 새 executor로 정상 결과
  - `normalizes CRLF stdin`: `'1\r\n2\r\n'` → executor가 받은 stdin `'1\n2\n'`
  - `serializes concurrent runs`: run 두 개를 동시에 호출해도 두 번째 compile 메시지는 첫 run이 끝난 뒤에 전송되고, 각 promise가 자기 결과를 받는다
  - abort: 실행 중 `controller.abort()` → `AbortError`로 reject, executor terminate. 이미 aborted인 signal → Worker 메시지 없이 reject
  - executor `onError` → crash, crashReason이 `'실행기 오류'`로 시작
  - 잘못된 요청(`code: ''`) → reject
  - `health()`가 version 응답이면 ok true, compiler 무응답이면 `{ ok: false, compiler: null }`

  `node-runner.int.test.ts` (실제 Worker, `createNodeRunner()`, `afterAll` dispose):
  - hello + 테스트 `{ expected: 'hello' }` → passed true, stderr `''`
  - `for(;;){}` → outcome timeout, 실측 시간 1900~5000ms. 같은 runner로 이어서 hello 실행 → ok
  - `health()` → `{ ok: true, compiler: 'clang 22.0.0-git20695-13' }`
- [ ] **Step 2: 실패 확인** — `npm test -w @clg/runner`
- [ ] **Step 3: 구현** — 위 결정대로. 타이머는 `setTimeout`을 쓰고 응답이 오면 해제한다.
- [ ] **Step 4: 통과 확인** — `npm run check`
- [ ] **Step 5: 커밋** — `feat(runner): add worker-isolated WasmCodeRunner with timeouts, queueing, and abort`

### Task 6: 보안 통합 스위트 + Node 로딩 검사 + 문서

**Files:**
- Create: `packages/runner/src/node/security.int.test.ts`
- Modify: `scripts/check-node-load.mjs`, `docs/adr/0004-wasm-sandbox-runner.md`, `docs/superpowers/specs/2026-12-06-c-learning-game-design.md`(§5.2)

**Interfaces:**
- Consumes: `createNodeRunner` (Task 5)

- [ ] **Step 1: 보안 스위트 작성** — 실제 Worker 경로로 확인한다(`createNodeRunner()` 하나를 공유):

  | 케이스 | 결과 |
  |---|---|
  | `fopen` | NULL 출력 |
  | `system()` | 컴파일 실패, `undefined symbol: system` |
  | `getenv` | NULL |
  | `argc` | 1 |
  | 출력 폭주 | `output-limit`, stdout 65536자 |
  | 거대 `malloc` | NULL |
  | 메모리 접근, 0 나눗셈, 스택 오버플로 | 각각 crash와 한국어 사유 |
  | 무한 루프 | timeout(1900~5000ms) 후 회복 |
  | 한글 출력 | 그대로 나온다 |
  | 입력 없는 `scanf` | 멈추지 않고 끝난다 |
  | `optLevel: 'O2'` + 경고 코드 | 컴파일 실패 |
- [ ] **Step 2: 실행 확인** — `npm test -w @clg/runner` 통과
- [ ] **Step 3: `check-node-load.mjs` 확장** — `packages/runner/src/node/index.ts`를 plain Node로 import해 `createNodeRunner`가 함수인지 확인한다. 실패하면 exit 1이고, 성공 메시지에 runner를 추가한다.
- [ ] **Step 4: 문서 갱신**
  - ADR-0004 Decision 아래에 "구현 확인 (M2)" 단락을 추가한다:
    - 링커 옵션 `-Wl,--max-memory=67108864 -Wl,-z,stack-size=1048576`
    - V8 메시지가 `divide by zero`/`remainder by zero`이고, 스택 소진은 `RangeError: Maximum call stack size exceeded`다
    - `system`은 링크 오류(`undefined symbol`)다
    - 첫 시간 초과 뒤 남은 테스트는 생략한다
  - 스펙 §5.2 "결과 해석"의 트랩 문구도 같은 내용으로 맞춘다.
- [ ] **Step 5: 확인** — `npm run check`(node-load 메시지에 runner 포함)
- [ ] **Step 6: 커밋** — `test(runner): add sandbox security suite and document verified runner behavior`

---

## 완료 후 (계획 밖, 컨트롤러가 수행)

- 최종 전체 브랜치 리뷰(가장 강한 모델) + **`ecc:security-reviewer`**(스펙 §11: M2는 security-reviewer 리뷰 필수)
- 태스크별 브랜치로 나눠 PR(기능 API 단위)
