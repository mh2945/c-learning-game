import { readdirSync, readFileSync } from 'node:fs';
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

const rules: { name: string; pattern: RegExp }[] = [
  { name: 'node: specifier', pattern: /['"]node:[^'"]*['"]/ },
  { name: 'process usage', pattern: /\bprocess\./ },
  { name: 'Buffer usage', pattern: /\bBuffer\b/ },
];

describe('browser-safe runner sources', () => {
  it('do not use Node built-ins outside src/node', () => {
    const files = listTs(srcDir);
    expect(files.length).toBeGreaterThan(0);
    const violations: string[] = [];
    for (const file of files) {
      readFileSync(file, 'utf8')
        .split(/\r?\n/)
        .forEach((line, i) => {
          for (const rule of rules) {
            if (rule.pattern.test(line)) {
              violations.push(`${relative(srcDir, file)}:${i + 1} ${rule.name}: ${line.trim()}`);
            }
          }
        });
    }
    expect(violations).toEqual([]);
  });
});
