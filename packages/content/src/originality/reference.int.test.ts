import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { extractWithPdftotext } from './reference.ts';

function pdftotextRuns(): boolean {
  try {
    execFileSync(process.env.CLG_PDFTOTEXT ?? 'pdftotext', ['-v'], { stdio: 'ignore' });
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code !== 'ENOENT';
  }
}

function minimalPdf(sentence: string): Buffer {
  const stream = `BT /F1 12 Tf 72 700 Td (${sentence}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) pdf += `${String(o).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

it.skipIf(!pdftotextRuns())('extracts text from a minimal PDF with pdftotext', () => {
  const dir = mkdtempSync(join(tmpdir(), 'clg-pdf-'));
  const pdf = join(dir, 'probe.pdf');
  const out = join(dir, 'probe.txt');
  writeFileSync(pdf, minimalPdf('Originality probe sentence'));
  extractWithPdftotext(pdf, out);
  expect(readFileSync(out, 'utf8')).toContain('Originality probe');
});
