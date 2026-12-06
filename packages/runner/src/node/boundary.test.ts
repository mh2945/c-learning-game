import { readdirSync, readFileSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const srcDir = fileURLToPath(new URL('..', import.meta.url));
const nodeDir = join(srcDir, 'node');

function listTs(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return full === nodeDir ? [] : listTs(full);
    return entry.name.endsWith('.ts') ? [full] : [];
  });
}

// Bare built-in specifiers ('fs', 'fs/promises', 'worker_threads', ...) in an import or require.
const builtins = builtinModules.filter((name) => !name.startsWith('node:')).join('|');

const rules: { name: string; pattern: RegExp }[] = [
  { name: 'node: specifier', pattern: /['"]node:[^'"]*['"]/ },
  {
    name: 'bare built-in specifier',
    pattern: new RegExp(`(?:\\bfrom\\s*|\\bimport\\s*\\(?\\s*|\\brequire\\s*\\(\\s*)['"](?:${builtins})(?:/[^'"]*)?['"]`),
  },
  { name: 'require()', pattern: /\brequire\s*\(/ },
  { name: 'process usage', pattern: /\bprocess\s*(?:\.|\?\.|\[)/ },
  { name: 'globalThis.process', pattern: /\bglobalThis\s*(?:\.|\?\.)\s*process\b|\bglobalThis\s*\[\s*['"]process['"]/ },
  { name: '__dirname', pattern: /\b__dirname\b/ },
  { name: '__filename', pattern: /\b__filename\b/ },
  { name: 'setImmediate', pattern: /\bsetImmediate\b/ },
  { name: 'Buffer usage', pattern: /\bBuffer\b/ },
];

const flagged = (line: string): string[] => rules.filter((r) => r.pattern.test(line)).map((r) => r.name);

describe('node boundary rules', () => {
  it.each([
    "import { readFileSync } from 'node:fs';",
    "const fs = require('fs');",
    'const { Worker } = require ("worker_threads");',
    "import { join } from 'path';",
    "import { readFile } from 'fs/promises';",
    "const os = await import('os');",
    'const env = globalThis.process?.env;',
    "const env = globalThis['process'];",
    'if (process.env.CI) {}',
    'process?.exit(1);',
    "process['exit'](1);",
    'const here = __dirname;',
    'const file = __filename;',
    'setImmediate(() => {});',
    "const b = Buffer.from('x');",
  ])('flags %s', (line) => {
    expect(flagged(line)).not.toEqual([]);
  });

  it.each([
    "import { hintFor } from './hints.ts';",
    "const clang = await import('@yowasp/clang');",
    '// 파일이나 프로세스 관련 함수(system 등)는 지원하지 않습니다.',
    'const processed = 1;',
    "const kind = 'path';",
    'crypto.getRandomValues(bytes);',
    'const text = new TextDecoder().decode(bytes);',
  ])('does not flag %s', (line) => {
    expect(flagged(line)).toEqual([]);
  });
});

describe('browser-safe runner sources', () => {
  it('do not use Node built-ins outside src/node', () => {
    const files = listTs(srcDir);
    expect(files.length).toBeGreaterThan(0);
    const violations: string[] = [];
    for (const file of files) {
      readFileSync(file, 'utf8')
        .split(/\r?\n/)
        .forEach((line, i) => {
          for (const name of flagged(line)) {
            violations.push(`${relative(srcDir, file)}:${i + 1} ${name}: ${line.trim()}`);
          }
        });
    }
    expect(violations).toEqual([]);
  });
});
