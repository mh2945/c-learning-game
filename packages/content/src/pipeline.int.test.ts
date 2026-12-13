import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import type { MissionId, TemplateId } from '@clg/core';
import { buildCppParts, createNodeRunner } from '@clg/runner/node';
import { buildContent } from './pipeline.ts';
import { openRunCache } from './verify/cache.ts';
import { PARTICLE_MESSAGE } from './verify/particles.ts';

const fixture = (name: string): string => fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), 'clg-pipeline-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

const base = { createRunner: createNodeRunner, concurrency: 2, beforeCpp: buildCppParts };

describe('buildContent (good fixture)', () => {
  it('builds a clean bundle', async () => {
    const r = await buildContent({ ...base, booksDir: fixture('good') });
    expect(r.issues).toEqual([]);
    expect(r.bundle).not.toBeNull();
    expect(r.drafts).toEqual(['c01']);
    const templates = r.bundle!.templates;

    const double = templates['c01-q-double' as TemplateId]!;
    expect(double.variants).toHaveLength(6);
    for (const v of double.variants) {
      if (v.type !== 'predict-output') throw new Error('type');
      const a = Number(/(\d+) \* 2/.exec(v.code)![1]);
      expect(v.expected).toBe(`${2 * a}\n`);
    }

    const plus = templates['c01-q-plus' as TemplateId]!;
    for (const v of plus.variants) {
      if (v.type !== 'find-bug') throw new Error('type');
      expect(v.bugLine).toBe(4);
    }

    const spec = templates['c01-q-spec' as TemplateId]!;
    for (const v of spec.variants) expect(v.prompt).not.toContain('{{output}}');

    // The input appears only in the prompt; matching it to the output proves stdin reached the run.
    const echo = templates['c01-q-echo' as TemplateId]!;
    expect(echo.variants).toHaveLength(6);
    for (const v of echo.variants) {
      if (v.type !== 'predict-output') throw new Error('type');
      expect(v.prompt).not.toContain('{{input}}');
      expect('stdin' in v).toBe(false);
      const a = Number(/```text\n(\d+)/.exec(v.prompt)![1]);
      expect(v.expected).toBe(`${3 * a}\n`);
    }

    const mission = r.bundle!.missions['c01-m-a' as MissionId]!;
    expect('solution' in mission).toBe(false);
  });

  it('is deterministic and cached on the second run', async () => {
    const file = join(tmp, 'cache.json');
    const first = await buildContent({ ...base, booksDir: fixture('good'), cache: openRunCache(file) });
    const second = await buildContent({ ...base, booksDir: fixture('good'), cache: openRunCache(file) });
    expect(first.stats.executed).toBeGreaterThan(0);
    expect(second.stats.executed).toBe(0);
    expect(second.bundle?.contentHash).toBe(first.bundle?.contentHash);
  });
});

describe('buildContent (a chapter in C++)', () => {
  it('runs its lesson, questions and mission as C++', async () => {
    const r = await buildContent({ ...base, booksDir: fixture('cpp') });
    expect(r.issues).toEqual([]);
    for (const v of r.bundle!.templates['cpp01-q-size' as TemplateId]!.variants) {
      if (v.type !== 'predict-output') throw new Error('type');
      const a = Number(/v\((\d+)\)/.exec(v.code)![1]);
      expect(v.expected).toBe(`${a + 1}\n`);
    }
    for (const v of r.bundle!.templates['cpp01-q-index' as TemplateId]!.variants) {
      if (v.type !== 'find-bug') throw new Error('type');
      expect(v.bugLine).toBe(5);
    }
    // Where nothing is compiled ahead yet, as in a fresh checkout, that comes first.
  }, 240_000);
});

describe('buildContent (bad fixture)', () => {
  it('reports every defect and yields no bundle', async () => {
    const r = await buildContent({ ...base, booksDir: fixture('bad') });
    expect(r.bundle).toBeNull();
    const text = (needle: string) => r.issues.find((i) => i.message.includes(needle));
    expect(text('-O0과 -O2 결과가 다릅니다')?.where).toContain('c01-q-ub');
    // Every variant writes past its array through a pointer: the output is right, and only the checks notice.
    const stopped = r.issues.filter((i) => i.where.startsWith('c/chapters/01-bad/quizzes/c01-q-bounds.yaml 변형'));
    expect(stopped).toHaveLength(6);
    for (const i of stopped) {
      expect(i.message).toBe(
        '실행이 정상 종료되지 않았습니다: crash (배열 범위 초과: 7번째 줄에서 16바이트 공간 밖에 값을 쓰려 했습니다. ' +
          '4바이트 칸으로 세면 인덱스가 4인데, 쓸 수 있는 인덱스는 0부터 3까지입니다.)',
      );
    }
    expect(text('오답 보기 "%i"')).toBeDefined();
    expect(text('한 줄만')).toBeDefined();
    expect(text('시작 코드가 이미')).toBeDefined();
    expect(text('아직 가르치지 않은 문법을 씁니다: for ')?.where).toBe('c/chapters/01-bad/quizzes/c01-q-bounds.yaml');
    // 값 {{a}}에서 is fine; {{a}}를 renders as "1를" for some values.
    const particles = r.issues.filter((i) => i.message.startsWith(PARTICLE_MESSAGE));
    expect(particles).toEqual([
      { level: 'warning', where: 'c/chapters/01-bad/quizzes/c01-q-two-lines.yaml explain', message: `${PARTICLE_MESSAGE}: {{a}}를` },
    ]);
  });
});
