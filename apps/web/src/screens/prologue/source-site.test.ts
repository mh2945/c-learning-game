import { describe, expect, it } from 'vitest';
import { sourceSiteName } from './source-site.ts';

describe('sourceSiteName', () => {
  it('names the sites the prologues cite', () => {
    expect(sourceSiteName('https://en.cppreference.com/w/c/language/history')).toBe('cppreference');
    expect(sourceSiteName('https://en.wikipedia.org/wiki/C_(programming_language)')).toBe('Wikipedia');
    expect(sourceSiteName('https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html')).toBe('Nokia Bell Labs');
  });

  it('falls back to the host name without a leading www.', () => {
    expect(sourceSiteName('https://www.open-std.org/jtc1/sc22/wg14/')).toBe('open-std.org');
    expect(sourceSiteName('https://gcc.gnu.org/onlinedocs/')).toBe('gcc.gnu.org');
  });

  it('never throws on a source that is not a URL', () => {
    expect(sourceSiteName('https://[x')).toBe('https://[x');
  });
});
