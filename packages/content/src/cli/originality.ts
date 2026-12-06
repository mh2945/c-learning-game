import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { z } from 'zod';
import { loadContent } from '../source/load.ts';
import { formatIssues } from '../report.ts';
import { collectTextUnits } from '../originality/units.ts';
import { loadReferenceText, mainCheckoutRoot, resolveReferencePdfs } from '../originality/reference.ts';
import { runOriginality } from '../originality/run.ts';

const root = new URL('../../../../', import.meta.url);
const rootPath = (rel: string): string => fileURLToPath(new URL(rel, root));

function main(): number {
  z.config(z.locales.ko());
  const { values } = parseArgs({
    options: {
      pdf: { type: 'string', multiple: true, default: [] },
      require: { type: 'boolean', default: false },
      chapters: { type: 'string' },
      'cache-dir': { type: 'string' },
    },
  });
  const { content, issues } = loadContent(values.chapters ?? rootPath('packages/content/chapters'));
  const errors = issues.filter((i) => i.level === 'error');
  if (errors.length > 0) {
    console.log(formatIssues(issues));
    return 1;
  }

  const repoRoot = rootPath('.');
  const pdfs = resolveReferencePdfs({
    explicit: values.pdf,
    repoRoot,
    mainRoot: mainCheckoutRoot(repoRoot),
    exists: existsSync,
  });
  const cacheDir = values['cache-dir'] ?? rootPath('tools/.reference/');
  const result = runOriginality({
    units: collectTextUnits(content),
    pdfs,
    load: (pdf) => loadReferenceText(pdf, { cacheDir }),
    require: values.require,
  });

  for (const o of result.overlaps) console.log(`일치  ${o.where}: "${o.excerpt}" (${o.length}자, ${o.reference})`);
  for (const w of result.warnings) console.log(`경고  ${w}`);
  if (result.status === 'skipped') console.log('독창성 검사를 건너뛰었습니다');
  else console.log(`독창성 검사: 일치 ${result.overlaps.length}건 (참고 ${pdfs.found.length}개)`);
  return result.exitCode;
}

try {
  process.exitCode = main();
} catch (e) {
  console.error(e instanceof Error ? (e.stack ?? e.message) : e);
  process.exitCode = 2;
}
