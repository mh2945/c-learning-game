import { describe, expect, it } from 'vitest';
import { dataFiles, fileMark, filesOf, inLanguage, isSeveralFiles, languageOf, lineName, replaceFile, sourceText, strayMarks } from './files.ts';
import { tokenize } from './c-text.ts';

const PROGRAM = `// === gate.h ===
int open(int n);
// === gate.c ===
#include "gate.h"
int open(int n) { return n; }
// === main.c ===
#include "gate.h"
int main(void) { return open(0); }
`;

describe('filesOf', () => {
  it('reads a program without marks as main.c alone', () => {
    const code = 'int main(void) { return 0; }\n';
    expect(filesOf(code)).toEqual([{ name: 'main.c', text: code, firstLine: 1 }]);
    expect(isSeveralFiles(code)).toBe(false);
  });

  it('splits a marked program, with the line each file starts on', () => {
    expect(filesOf(PROGRAM)).toEqual([
      { name: 'gate.h', text: 'int open(int n);\n', firstLine: 2 },
      { name: 'gate.c', text: '#include "gate.h"\nint open(int n) { return n; }\n', firstLine: 4 },
      { name: 'main.c', text: '#include "gate.h"\nint main(void) { return open(0); }\n', firstLine: 7 },
    ]);
    expect(isSeveralFiles(PROGRAM)).toBe(true);
  });

  it('keeps an empty file and a last line without its end', () => {
    expect(filesOf('// === gate.h ===\n// === main.c ===\nint main(void) { return 0; }')).toEqual([
      { name: 'gate.h', text: '', firstLine: 2 },
      { name: 'main.c', text: 'int main(void) { return 0; }', firstLine: 3 },
    ]);
  });

  it.each([
    ['the first line is not a mark', `\n${PROGRAM}`],
    ['there is no main.c', PROGRAM.replace('main.c', 'start.c')],
    ['two files have one name', PROGRAM.replace('gate.c', 'gate.h')],
    ['the first name leaves the folder', PROGRAM.replace('gate.h', '../gate.h')],
  ])('reads one file when %s', (_why, code) => {
    expect(filesOf(code)).toEqual([{ name: 'main.c', text: code, firstLine: 1 }]);
  });

  it('takes only plain names of C files and texts', () => {
    expect(filesOf(`${fileMark('roster.txt')}\n// === main.c ===\n`)).toHaveLength(2);
    for (const name of ['roster.dat', 'txt', '.txt', 'Gate.c', 'gate.cpp', 'a/b.c', 'gate', '1.c', 'gate .c', 'a-b.h']) {
      expect(filesOf(`${fileMark(name)}\n// === main.c ===\n`), name).toHaveLength(1);
    }
  });

  it('splits lines that end with CR LF as well', () => {
    expect(filesOf(PROGRAM.replaceAll('\n', '\r\n')).map((f) => f.name)).toEqual(['gate.h', 'gate.c', 'main.c']);
  });
});

describe('languageOf', () => {
  it('is what the id of a chapter, or of anything in it, says', () => {
    for (const id of ['cpp01', 'cpp12-m-own', 'cpp03-q-size', 'cpp16-boss-node']) expect(languageOf(id), id).toBe('cpp');
    for (const id of ['c01', 'c22-m-boss-record', 'c10-lesson-null']) expect(languageOf(id), id).toBe('c');
  });
});

describe('inLanguage', () => {
  it('adds no key to a request in C, so that its kept result still answers it', () => {
    expect(Object.keys({ ...inLanguage('c10-m-boss') })).toEqual([]);
    expect(inLanguage('cpp01-m-hello')).toEqual({ language: 'cpp' });
  });
});

describe('tokenize', () => {
  it('reads the mark between a C++ namespace and its name whole', () => {
    expect(tokenize('std::cout << a ? b : c;').map((t) => t.text)).toEqual(['std', '::', 'cout', '<<', 'a', '?', 'b', ':', 'c', ';']);
  });
});

describe('filesOf a C++ program', () => {
  const CPP = '// === hero.hpp ===\nclass Hero;\n// === hero.cpp ===\n#include "hero.hpp"\n// === main.cpp ===\nint main() {}\n';

  it('is main.cpp alone without marks', () => {
    expect(filesOf('int main() {}\n', 'cpp')).toEqual([{ name: 'main.cpp', text: 'int main() {}\n', firstLine: 1 }]);
  });

  it('takes C++ names beside main.cpp, whoever asks', () => {
    for (const language of ['c', 'cpp'] as const) {
      expect(filesOf(CPP, language).map((f) => f.name)).toEqual(['hero.hpp', 'hero.cpp', 'main.cpp']);
    }
    expect(filesOf(CPP.replaceAll('.hpp', '.h'), 'cpp').map((f) => f.name)).toEqual(['hero.h', 'hero.cpp', 'main.cpp']);
  });

  it('is one language: a .c file beside main.cpp makes it one file', () => {
    expect(filesOf(CPP.replace('hero.cpp', 'hero.c'), 'cpp').map((f) => f.name)).toEqual(['main.cpp']);
  });
});

describe('replaceFile', () => {
  it('changes one file and leaves the others', () => {
    const next = replaceFile(PROGRAM, 'gate.h', 'int open(void);\n');
    expect(filesOf(next).map((f) => f.text)).toEqual(['int open(void);\n', ...filesOf(PROGRAM).slice(1).map((f) => f.text)]);
  });

  it('is the text itself for a program of one file', () => {
    expect(replaceFile('old', 'main.c', 'new')).toBe('new');
  });

  it('gives a file its last line end, so the next mark stays on its own line', () => {
    const next = replaceFile(PROGRAM, 'gate.h', 'int open(void);');
    expect(filesOf(next).map((f) => f.name)).toEqual(['gate.h', 'gate.c', 'main.c']);
  });

  it('keeps the last file as it is typed, without adding a line end', () => {
    expect(replaceFile(PROGRAM, 'main.c', 'int x;')).toMatch(/=== main\.c ===\nint x;$/);
  });

  it('does not let a mark typed into a file make another file', () => {
    const next = replaceFile(PROGRAM, 'gate.h', '// === more.h ===\nint open(void);\n');
    expect(filesOf(next).map((f) => f.name)).toEqual(['gate.h', 'gate.c', 'main.c']);
    expect(filesOf(next)[0]?.text).toContain('more.h');
  });
});

describe('strayMarks', () => {
  it('finds marks that do not make files', () => {
    expect(strayMarks(PROGRAM)).toEqual([]);
    expect(strayMarks('int main(void) { return 0; }\n')).toEqual([]);
    expect(strayMarks(PROGRAM.replace('main.c', 'start.c'))).toEqual([1, 3, 6]);
    expect(strayMarks('// === Gate.h ===\n// === main.c ===\nint main(void) { return 0; }\n')).toEqual([1, 2]);
  });
});

describe('lineName', () => {
  it('counts lines of one file as they stand', () => {
    expect(lineName('int x;\nint y;\n', 2)).toBe('2행');
  });

  it('names the file and counts within it', () => {
    expect(lineName(PROGRAM, 2)).toBe('gate.h 1행');
    expect(lineName(PROGRAM, 5)).toBe('gate.c 2행');
    expect(lineName(PROGRAM, 8)).toBe('main.c 2행');
  });
});

describe('texts beside a program', () => {
  const code = `// === roster.txt ===\n가람 3\n"나래\n// === main.c ===\nint main(void) { return 0; }\n`;
  it('are what the program finds when it starts', () => {
    expect(dataFiles(code)).toEqual({ 'roster.txt': '가람 3\n"나래\n' });
    expect(dataFiles(PROGRAM)).toEqual({});
    expect(dataFiles('int main(void) { return 0; }\n')).toEqual({});
  });
  it('are no part of its C', () => {
    expect(sourceText(code)).toBe('int main(void) { return 0; }\n');
    expect(sourceText('int x;')).toBe('int x;');
    expect(sourceText(PROGRAM)).toBe(PROGRAM);
  });
});
