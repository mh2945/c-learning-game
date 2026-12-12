import { describe, expect, it } from 'vitest';
import { cCodeBlocks, findRawHtml, findTables, proseLength } from './markdown.ts';

describe('findRawHtml', () => {
  it('finds inline html with its line', () => {
    const found = findRawHtml('첫 줄\n\n둘째 <b>굵게</b>');
    expect(found.length).toBeGreaterThanOrEqual(1);
    expect(found[0]?.line).toBe(3);
  });
  it('finds block html', () => {
    expect(findRawHtml('<div>\nx\n</div>')[0]?.line).toBe(1);
  });
  it.each(['`<b>`', '```html\n<b>\n```', '<https://example.com>', '#include <stdio.h>를 씁니다', 'a < b'])(
    'ignores %j',
    (md) => {
      expect(findRawHtml(md)).toEqual([]);
    },
  );
});

describe('findTables', () => {
  it.each([
    ['앞 글\n\n| 코드 | 뜻 |\n|---|---|\n| `a` | 값 |', 4],
    ['코드 | 뜻\n:--- | ---:\na | b', 2],
    ['- 항목\n\n  | a |\n  | --- |\n  | b |', 4],
  ])('finds the line under the head of the table in %j', (md, line) => {
    expect(findTables(md)).toEqual([line]);
  });
  it.each(['```text\n| a | b |\n|---|---|\n```', '위\n\n---\n\n아래', '제목\n---', '`|---|---|`', '`a | b`는 비트 연산입니다'])(
    'ignores %j',
    (md) => {
      expect(findTables(md)).toEqual([]);
    },
  );
});

describe('cCodeBlocks', () => {
  it('returns only c blocks', () => {
    expect(cCodeBlocks('```c\nint main(void){return 0;}\n```\n\n```text\nx\n```')).toEqual([
      { line: 1, code: 'int main(void){return 0;}' },
    ]);
  });
});

describe('proseLength', () => {
  it('excludes inline code', () => {
    expect(proseLength('가나 `code` 다')).toBe(5);
  });
});
