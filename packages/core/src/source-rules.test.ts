import { describe, expect, it } from 'vitest';
import type { SourceRule } from './schema/content.ts';
import { unmetRules } from './source-rules.ts';

/** Whether `code` (a body, or a whole file) keeps a rule with these checks. */
const keeps = (checks: Omit<SourceRule, 'text'>, code: string): boolean => unmetRules([{ text: 't', ...checks }], code).length === 0;

describe('unmetRules', () => {
  it('returns the rules the code breaks, in their order', () => {
    const rules: SourceRule[] = [
      { text: 'a', uses: ['<<'] },
      { text: 'b', uses: ['|='] },
      { text: 'c', uses: ['~'] },
    ];
    expect(unmetRules(rules, 'x |= 1u;').map((r) => r.text)).toEqual(['a', 'c']);
    expect(unmetRules([], '')).toEqual([]);
  });

  it('keeps a rule only when every check in it holds', () => {
    const rule = { format: ['%x'], notInText: ['0x1f4'] };
    expect(keeps(rule, 'printf("0x%x", 500u);')).toBe(true);
    expect(keeps(rule, 'printf("0x1f4");')).toBe(false);
    expect(keeps(rule, 'printf("0x1f4 %x", 500u);')).toBe(false);
  });

  describe('uses', () => {
    it('finds whole tokens, whatever the spacing', () => {
      expect(keeps({ uses: ['+='] }, 'stock+=36;')).toBe(true);
      expect(keeps({ uses: ['char'] }, 'character = 1;')).toBe(false);
      expect(keeps({ uses: ['/'] }, 'stock /= 4;')).toBe(false);
      expect(keeps({ uses: ['&'] }, 'if (a && b) {}')).toBe(false);
      expect(keeps({ uses: ['<<'] }, 'x <<= 2;')).toBe(false);
    });

    it('does not look into comments, strings or include lines', () => {
      expect(keeps({ uses: ['/'] }, '#include <sys/types.h>\nint a; // a / b\n/* a / b */ char *s = "a / b";')).toBe(false);
      expect(keeps({ uses: ['/'] }, '#define HALF(n) ((n) / 2)')).toBe(true);
      expect(keeps({ uses: ['%'] }, 'printf("%d", a);')).toBe(false);
    });

    it('skips only the header name of an include line: a comment after it may run on', () => {
      const code = '#include <stdio.h> /* a label\n 500, "0764" and a / b */\nint a;';
      expect(keeps({ uses: ['/'] }, code)).toBe(false);
      expect(keeps({ notInText: ['0764'], notAsNumber: ['500'] }, code)).toBe(true);
      expect(keeps({ uses: ['int'] }, code)).toBe(true);
      expect(keeps({ uses: ['/'] }, '#include "sys/types.h"\nint a;')).toBe(false);
    });

    it('needs every entry, and one of an entry with alternatives', () => {
      expect(keeps({ uses: ['/', '%'] }, 'a / b')).toBe(false);
      expect(keeps({ uses: [['++', '+= 1']] }, 'stock += 1;')).toBe(true);
      expect(keeps({ uses: [['++', '+= 1']] }, 'stock++;')).toBe(true);
      expect(keeps({ uses: [['++', '+= 1']] }, 'stock += 2;')).toBe(false);
    });

    it('matches tokens in a row, numbers by their value', () => {
      expect(keeps({ uses: ['= 185'] }, 'count=185;')).toBe(true);
      expect(keeps({ uses: ['= 185'] }, 'count == 185;')).toBe(false);
      expect(keeps({ uses: ['= 185'] }, 'count = 0xb9;')).toBe(true);
      expect(keeps({ uses: ['= 62.5'] }, 'float q = 62.5f;')).toBe(true);
      expect(keeps({ uses: ['1284000'] }, 'double s = 1.284e6;')).toBe(true);
      expect(keeps({ uses: ["= 'B'"] }, "char g = 'B';")).toBe(true);
    });
  });

  describe('format', () => {
    it('finds a conversion in a string, with any flags and width', () => {
      expect(keeps({ format: ['%x'] }, 'printf("%#x", n);')).toBe(true);
      expect(keeps({ format: ['%d'] }, 'printf("%-5d|", n);')).toBe(true);
      expect(keeps({ format: ['%d'] }, 'printf("%i", n);')).toBe(true);
      expect(keeps({ format: ['%d'] }, 'printf("%ld", n);')).toBe(true);
      expect(keeps({ format: ['%x'] }, 'printf("%d", n);')).toBe(false);
      expect(keeps({ format: ['%d'] }, 'int n = a %d;')).toBe(false);
    });

    it('looks at the precision only when the rule gives one', () => {
      expect(keeps({ format: ['%.2f'] }, 'printf("%.2f", n);')).toBe(true);
      expect(keeps({ format: ['%.2f'] }, 'printf("%.3f", n);')).toBe(false);
      expect(keeps({ format: ['%f'] }, 'printf("%.3f", n);')).toBe(true);
    });

    it('takes a precision for a number, however it is written', () => {
      expect(keeps({ format: ['%.2f'] }, 'printf("%.02f", n);')).toBe(true);
      expect(keeps({ format: ['%.2f'] }, 'printf("%05.2lf", n);')).toBe(true);
      expect(keeps({ format: ['%.2f'] }, 'printf("%.*f", 2, n);')).toBe(false);
    });

    it('takes %% for a percent sign', () => {
      expect(keeps({ format: ['%d'] }, 'printf("100%%d");')).toBe(false);
      expect(keeps({ format: ['%d'] }, 'printf("%%%d", n);')).toBe(true);
    });
  });

  describe('notInText', () => {
    it('finds a value written in a string, but not as part of another', () => {
      expect(keeps({ notInText: ['39'] }, 'printf("4번 켜기: 39\\n");')).toBe(false);
      expect(keeps({ notInText: ['39'] }, 'printf("139, 390, 3.39, 39.5");')).toBe(true);
      expect(keeps({ notInText: ['7'] }, 'printf("번호:\\t7\\n");')).toBe(false);
      expect(keeps({ notInText: ['62.5'] }, 'printf("62.5%%\\n");')).toBe(false);
    });

    it('does not take a width for a value, nor look outside strings', () => {
      expect(keeps({ notInText: ['7'] }, 'int n = 7; printf("%7d", n); // 7')).toBe(true);
    });

    it('reads strings side by side as one', () => {
      expect(keeps({ notInText: ['0x1f4'] }, 'printf("0x" "1f4\\n");')).toBe(false);
    });
  });

  describe('notAsNumber', () => {
    it('finds a number by its value, however it is written', () => {
      expect(keeps({ notAsNumber: ['448'] }, 'printf("%u", 448u);')).toBe(false);
      expect(keeps({ notAsNumber: ['448'] }, 'printf("%u", 0x1C0);')).toBe(false);
      expect(keeps({ notAsNumber: ['448'] }, 'printf("%u", 0700);')).toBe(false);
      expect(keeps({ notAsNumber: ['1234.4'] }, 'printf("%.1f", 1234.40);')).toBe(false);
      expect(keeps({ notAsNumber: ['448'] }, 'int box448 = 4480; // 448')).toBe(true);
    });
  });

  it('survives code that does not compile', () => {
    for (const code of ['/* open', '"open\nint a;', "'", '\\', '#', '']) {
      expect(unmetRules([{ text: 't', uses: ['int'], notInText: ['1'] }], code).length).toBeLessThanOrEqual(1);
    }
    expect(keeps({ uses: ['int'] }, '"open\nint a;')).toBe(true);
  });

  it('looks at one file of several when the rule names it', () => {
    const code = '// === bell.c ===\nint ring(int n) { return n; }\n// === main.c ===\nint main(void) { return 3; }\n';
    expect(keeps({ in: 'bell.c', uses: ['int ring('] }, code)).toBe(true);
    expect(keeps({ in: 'main.c', uses: ['int ring('] }, code)).toBe(false);
    expect(keeps({ in: 'bell.c', notAsNumber: ['3'] }, code)).toBe(true);
    expect(keeps({ in: 'main.c', notAsNumber: ['3'] }, code)).toBe(false);
    expect(keeps({ in: 'none.c', uses: ['int'] }, code)).toBe(false);
  });

  it('stays quick on a long file', () => {
    const rule = { text: 't', uses: ['='], format: ['%d'], notInText: ['1'], notAsNumber: ['1'] };
    for (const code of [`${'/*'.repeat(8_000)}\n${'"a'.repeat(8_000)}`, `"%${'0'.repeat(200_000)}"`]) {
      const from = Date.now();
      unmetRules([rule], code);
      expect(Date.now() - from).toBeLessThan(500);
    }
  });
});
