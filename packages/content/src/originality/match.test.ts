import { describe, expect, it } from 'vitest';
import { findOverlaps, normalizeForOriginality } from './match.ts';

const ours35 = 'abcdefghijklmnopqrstuvwxyz1234567nm'; // 35 chars
const ref = (text: string) => ({ name: 'ref.pdf', text });

describe('findOverlaps', () => {
  it('reports a 35-char sentence found verbatim in the reference', () => {
    expect(ours35).toHaveLength(35);
    const result = findOverlaps(
      [{ where: 'a.md body', text: ours35 }],
      ref(`before text here, ${ours35} and after text.`),
    );
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ where: 'a.md body', length: 35, reference: 'ref.pdf' });
  });

  it('matches even when only our side has whitespace and line breaks', () => {
    const spaced = ['abcdefghij klmnopqrs', ' tuvwxyz12  34567', 'nm'].join('\n');
    const result = findOverlaps([{ where: 'w', text: spaced }], ref(`xx${ours35.replace(/\s+/g, '')}yy`));
    expect(result).toHaveLength(1);
  });

  it('does not report a 29-char overlap', () => {
    const ours = 'abcdefghijklmnopqrstuvwxyzabc'; // 29
    const result = findOverlaps([{ where: 'w', text: `${ours}QQQ` }], ref(`zz${ours}RRR`));
    expect(result).toEqual([]);
  });

  it('ignores idiom-only lines on both sides', () => {
    const idioms = '#include <stdio.h>\nint main(void) {\n  return 0;\n}';
    expect(findOverlaps([{ where: 'w', text: idioms }], ref(idioms))).toEqual([]);
  });

  it('treats an idiom line as a segment boundary', () => {
    const a = 'first twenty chars!!';
    const b = 'second twenty chars!';
    expect(a).toHaveLength(20);
    expect(b).toHaveLength(20);
    const ours = `${a}\n#include <stdio.h>\n${b}`;
    const result = findOverlaps([{ where: 'w', text: ours }], ref(`${a}${b}`));
    expect(result).toEqual([]);
  });

  it('normalizes full-width letters', () => {
    expect(normalizeForOriginality('ＡＢＣ')).toBe('abc');
  });

  it('truncates the excerpt to 80 chars', () => {
    const long = 'x1y2z3'.repeat(30);
    const result = findOverlaps([{ where: 'w', text: long }], ref(long));
    expect(result).toHaveLength(1);
    expect(result[0]?.length).toBe(180);
    expect(result[0]?.excerpt.length).toBeLessThanOrEqual(80);
  });
});
