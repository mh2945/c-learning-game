import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { z } from 'zod';
import { buildCppParts, createNodeRunner } from '@clg/runner/node';
import { buildContent } from '../pipeline.ts';
import { exitCodeFor, formatIssues } from '../report.ts';
import { openRunCache } from '../verify/cache.ts';
import { defaultConcurrency } from '../verify/pool.ts';
import { stableStringify } from '../util/stable-json.ts';

const root = new URL('../../../../', import.meta.url);
const rootPath = (rel: string): string => fileURLToPath(new URL(rel, root));

async function main(): Promise<number> {
  z.config(z.locales.ko());
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      books: { type: 'string' },
      out: { type: 'string' },
      jobs: { type: 'string' },
      'no-cache': { type: 'boolean', default: false },
      strict: { type: 'boolean', default: false },
      drafts: { type: 'boolean', default: false },
    },
  });
  const command = positionals[0];
  if (command !== 'verify' && command !== 'build') {
    console.error('사용법: content <verify|build> [--books DIR] [--out FILE] [--jobs N] [--no-cache] [--strict] [--drafts]');
    return 2;
  }
  const concurrency = values.jobs === undefined ? defaultConcurrency() : Number(values.jobs);
  if (!Number.isInteger(concurrency) || concurrency < 1) {
    console.error('--jobs는 1 이상의 정수여야 합니다');
    return 2;
  }

  const cache = values['no-cache'] ? undefined : openRunCache(rootPath('.cache/content-runs.json'));
  const result = await buildContent({
    booksDir: values.books ?? rootPath('books'),
    createRunner: createNodeRunner,
    keepDraftBooks: values.drafts,
    concurrency,
    beforeCpp: buildCppParts,
    ...(cache === undefined ? {} : { cache }),
    onProgress: (done, total) => {
      if (process.stderr.isTTY) process.stderr.write(`\r실행 ${done}/${total}`);
    },
  });
  if (process.stderr.isTTY) process.stderr.write('\n');

  const text = formatIssues(result.issues);
  if (text !== '') console.log(text);
  if (result.drafts.length > 0) console.log(`초안 챕터(§8.2 최소 구성 검사 생략): ${result.drafts.join(', ')}`);
  if (result.leftOut.length > 0) {
    console.log(`쓰고 있는 책이라 번들에 넣지 않습니다: ${result.leftOut.map((b) => b.title).join(', ')} (넣어 보려면 --drafts)`);
  }
  const errors = result.issues.filter((i) => i.level === 'error').length;
  const warnings = result.issues.length - errors;
  console.log(
    `검증 결과: 오류 ${errors}개, 경고 ${warnings}개 (실행 ${result.stats.executed}건, 캐시 ${result.stats.cached}건)`,
  );

  if (command === 'build') {
    if (result.bundle === null) {
      console.log('번들을 쓰지 않았습니다(오류를 먼저 고치십시오)');
    } else {
      const out = values.out ?? rootPath('packages/content/dist/bundle.json');
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, stableStringify(result.bundle, 2) + '\n');
      console.log(`번들을 썼습니다: ${out} (contentHash ${result.bundle.contentHash.slice(0, 12)})`);
    }
  }
  return exitCodeFor(result.issues, values.strict);
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (e: unknown) => {
    console.error(e instanceof Error ? (e.stack ?? e.message) : e);
    process.exitCode = 2;
  },
);
