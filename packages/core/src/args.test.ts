import { describe, expect, it } from 'vitest';
import { argsOf, commandLine, splitArgs } from './args.ts';

describe('commandLine', () => {
  it('shows how the program is started', () => {
    expect(commandLine([])).toBe('./main');
    expect(commandLine(['3', 'roster.txt'])).toBe('./main 3 roster.txt');
  });
  it('quotes a word with a blank in it, and an empty one', () => {
    expect(commandLine(['홍 길동', ''])).toBe('./main "홍 길동" ""');
  });
});

describe('splitArgs', () => {
  it('splits at blanks', () => {
    expect(splitArgs('')).toEqual([]);
    expect(splitArgs('  3\t roster.txt ')).toEqual(['3', 'roster.txt']);
  });
  it('keeps what is between quotes together', () => {
    expect(splitArgs('"홍 길동" "" a"b c"d')).toEqual(['홍 길동', '', 'ab cd']);
    expect(splitArgs('"not closed')).toEqual(['not closed']);
  });
  it('reads back what commandLine shows', () => {
    const args = ['가람', '두 낱말', '', '-n'];
    expect(splitArgs(commandLine(args)).slice(1)).toEqual(args);
  });
});

describe('argsOf', () => {
  it('reads the command in the first line of main.c', () => {
    expect(argsOf('// $ ./main 3 "홍 길동"\nint main(void) { return 0; }\n')).toEqual(['3', '홍 길동']);
    expect(argsOf('// === a.txt ===\n// $ ./main 1\n// === main.c ===\n// $ ./main 2\r\nint x;\n')).toEqual(['2']);
    expect(argsOf('// === hero.hpp ===\n// === main.cpp ===\n// $ ./main 5\nint x;\n')).toEqual(['5']);
  });
  it('finds none anywhere else', () => {
    for (const code of ['int x;\n// $ ./main 3\n', '// $ ./main\n', '// $ ./mainly 3\n', '// ./main 3\n', '']) {
      expect(argsOf(code), code).toBeUndefined();
    }
  });
});
