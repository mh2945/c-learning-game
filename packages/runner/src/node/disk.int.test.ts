import { fileMark, type OptLevel } from '@clg/core';
import { afterAll, describe, expect, it } from 'vitest';
import { createNodeRunner } from './index.ts';

// Files and arguments through the real C library: programs of chapter 22 behave as on a learner's own computer.
const runner = createNodeRunner();
afterAll(() => runner.dispose());

type Extra = { stdin?: string; args?: string[]; files?: Record<string, string>; optLevel?: OptLevel };

const prog = (body: string): string =>
  `#include <stdio.h>\n#include <stdlib.h>\n#include <errno.h>\nint main(int argc, char *argv[]) {\n(void)argc; (void)argv;\n${body}\nreturn 0;\n}\n`;

async function run(body: string, { files = {}, ...extra }: Extra = {}) {
  const texts = Object.entries(files).map(([name, text]) => `${fileMark(name)}\n${text}`);
  const code = texts.length === 0 ? prog(body) : `${texts.join('')}${fileMark('main.c')}\n${prog(body)}`;
  const res = await runner.run({ code, ...extra });
  expect(res.compile.ok, JSON.stringify(res.compile.diagnostics)).toBe(true);
  const r = res.results[0];
  if (r === undefined) throw new Error('no result');
  return r;
}

describe('arguments', () => {
  it.each(['O0', 'O2', 'trap'] as const)('are in argv at the level %s', async (optLevel) => {
    const r = await run('for (int i = 0; i < argc; i++) printf("[%s]", argv[i]); printf("%d", argv[argc] == NULL);', {
      args: ['3', '홍 길동', ''],
      optLevel,
    });
    expect(r).toMatchObject({ outcome: 'ok', stdout: '[./main][3][홍 길동][]1' });
  });
});

describe('files', () => {
  const roster = { 'roster.txt': '가람 3\n나래 7\n' };

  it.each(['O0', 'O2', 'trap'] as const)('are read line by line at the level %s', async (optLevel) => {
    const r = await run(
      'FILE *f = fopen("roster.txt", "r"); if (f == NULL) return 1;' +
        'char line[32]; while (fgets(line, sizeof line, f) != NULL) printf("> %s", line);' +
        'printf("%d %d", feof(f) != 0, ferror(f)); fclose(f);',
      { files: roster, optLevel },
    );
    expect(r).toMatchObject({ outcome: 'ok', stdout: '> 가람 3\n> 나래 7\n1 0' });
    expect(r.files).toBeUndefined();
    expect(r.leak).toBeUndefined();
  });

  it('are read with fscanf and fgetc', async () => {
    const r = await run(
      'FILE *f = fopen("./roster.txt", "r"); char name[16]; int n, sum = 0;' +
        'while (fscanf(f, "%15s %d", name, &n) == 2) sum += n;' +
        "rewind(f); int c, lines = 0; while ((c = fgetc(f)) != EOF) if (c == '\\n') lines++;" +
        'printf("%d %d", sum, lines); fclose(f);',
      { files: roster },
    );
    expect(r.stdout).toBe('10 2');
  });

  it('are written, added to and read back, and shown when the program ends', async () => {
    const r = await run(
      'FILE *f = fopen("log.txt", "w"); fprintf(f, "%d\\n", 1); fclose(f);' +
        "f = fopen(\"log.txt\", \"a\"); fputs(\"둘\\n\", f); fputc('3', f); fclose(f);" +
        'f = fopen("log.txt", "r"); char line[8]; while (fgets(line, 8, f)) printf("%s|", line); fclose(f);',
    );
    expect(r.stdout).toBe('1\n|둘\n|3|');
    expect(r.files).toEqual([{ name: 'log.txt', size: 7, text: '1\n둘\n3' }]);
  });

  it('hold numbers as bytes, at any place', async () => {
    const r = await run(
      'int a[3] = {1, 256, -1}, b[3] = {0}; FILE *f = fopen("n.bin", "wb");' +
        'printf("%zu ", fwrite(a, sizeof a[0], 3, f)); fclose(f);' +
        'f = fopen("n.bin", "r+b"); fseek(f, sizeof(int), SEEK_SET); int v = 9; fwrite(&v, sizeof v, 1, f);' +
        'printf("%ld ", ftell(f)); fseek(f, 0, SEEK_END); printf("%ld ", ftell(f)); rewind(f);' +
        'printf("%zu ", fread(b, sizeof b[0], 3, f)); printf("%d %d %d ", b[0], b[1], b[2]);' +
        'printf("%zu", fread(b, sizeof b[0], 3, f)); fclose(f);',
    );
    expect(r.stdout).toBe('3 8 12 3 1 9 -1 0');
    expect(r.files).toEqual([{ name: 'n.bin', size: 12, hex: '01 00 00 00 09 00 00 00 ff ff ff ff' }]);
  });

  it('say why they do not open', async () => {
    const r = await run(
      'FILE *f = fopen("none.txt", "r"); printf("%d %d ", f == NULL, errno == ENOENT); perror("none.txt");' +
        'f = fopen("/etc/passwd", "r"); printf("%d ", f == NULL); f = fopen("../x.txt", "w"); printf("%d", f == NULL);',
    );
    expect(r).toMatchObject({ outcome: 'ok', stdout: '1 1 1 1', stderr: 'none.txt: No such file or directory\n' });
  });

  it('are removed and renamed', async () => {
    const r = await run(
      'printf("%d ", remove("roster.txt")); printf("%d ", remove("roster.txt") != 0);' +
        'FILE *f = fopen("a.txt", "w"); fputs("a", f); fclose(f); printf("%d", rename("a.txt", "b.txt"));',
      { files: roster },
    );
    expect(r.stdout).toBe('0 1 0');
    expect(r.files).toEqual([{ name: 'b.txt', size: 1, text: 'a' }]);
  });

  it('are new for every run', async () => {
    const write =
      'FILE *f = fopen("seen.txt", "r"); printf("%d", f != NULL); if (f) fclose(f); f = fopen("seen.txt", "w"); fclose(f);';
    expect((await run(write)).stdout).toBe('0');
    expect((await run(write)).stdout).toBe('0');
  });

  it('have an end: an endless writer hears that the disk is full', async () => {
    const r = await run(
      'FILE *f = fopen("big.txt", "w"); long n = 0; while (fputs("0123456789abcdef", f) != EOF) n++;' +
        'printf("%d %d", n >= 4096, ferror(f) != 0); fclose(f);',
    );
    expect(r).toMatchObject({ outcome: 'ok', stdout: '1 1' });
    expect(r.files?.[0]).toMatchObject({ name: 'big.txt', size: 65_536 });
  });

  it('lose what was still on its way when the program stops', async () => {
    const r = await run(
      'FILE *f = fopen("a.txt", "w"); fputs("saved\\n", f); fflush(f); fputs("lost\\n", f); printf("shown"); int *p = NULL; printf("%d", *p);',
    );
    expect(r).toMatchObject({ outcome: 'crash', stdout: 'shown' });
    expect(r.files).toEqual([{ name: 'a.txt', size: 6, text: 'saved\n' }]);
  });

  it('are named when they are left open, and their memory is not told of as well', async () => {
    const r = await run('FILE *f = fopen("a.txt", "w"); fputs("x", f); fopen("roster.txt", "r");', { files: roster });
    expect(r.files).toEqual([{ name: 'a.txt', size: 1, text: 'x' }]);
    expect(r.leak).toBe('닫지 않은 파일: a.txt, roster.txt. 다 쓴 파일은 fclose 함수로 닫으십시오.');
  });

  it('are told of beside memory that was not given back', async () => {
    const r = await run('FILE *f = fopen("a.txt", "w"); (void)f; char *p = malloc(8); p[0] = 1;');
    expect(r.leak).toMatch(/^돌려주지 않은 메모리: 6번째 줄에서 할당받은 8바이트를.* 닫지 않은 파일: a\.txt\./);
  });
});

describe('mistakes with files', () => {
  const reason = async (body: string, files?: Record<string, string>) => {
    const r = await run(body, files === undefined ? {} : { files });
    expect(r.outcome).toBe('crash');
    return r.crashReason;
  };

  it.each([
    ['fgets', 'char s[8]; fgets(s, 8, f);'],
    ['fscanf', 'int n; fscanf(f, "%d", &n);'],
    ['fprintf', 'fprintf(f, "%d", 1);'],
    ['fputs', 'fputs("x", f);'],
    ['fputc', "fputc('x', f);"],
    ['fgetc', 'fgetc(f);'],
    ['fread', 'int n; fread(&n, sizeof n, 1, f);'],
    ['fwrite', 'int n = 1; fwrite(&n, sizeof n, 1, f);'],
    ['feof', 'printf("%d", feof(f));'],
    ['fseek', 'fseek(f, 0, SEEK_SET);'],
    ['fclose', 'fclose(f);'],
  ])('%s with a file that did not open', async (name, use) => {
    expect(await reason(`FILE *f = fopen("none.txt", "r"); ${use}`)).toBe(
      `열지 못한 파일: 6번째 줄에서 ${name} 함수에 파일 대신 NULL을 넘겼습니다. fopen 함수가 NULL을 내놓았는지 먼저 확인하십시오.`,
    );
  });

  it.each([
    ['fputs', 'fputs("x", f);'],
    ['fprintf', 'fprintf(f, "%d", 1);'],
    ['fclose', 'fclose(f);'],
  ])('%s with a file that was closed', async (name, use) => {
    expect(await reason(`FILE *f = fopen("a.txt", "w"); fclose(f); ${use}`)).toBe(
      `닫은 파일: 6번째 줄에서 ${name} 함수에 이미 닫은 파일을 넘겼습니다. fclose 함수로 닫은 뒤에는 그 파일을 쓰지 마십시오.`,
    );
  });

  it('reading or writing more than the array holds', async () => {
    const files = { 'a.txt': '0123456789012345678901234567890123456789\n' };
    expect(
      await reason('int a[4]; FILE *f = fopen("a.txt", "rb"); fread(a, sizeof a[0], 8, f); printf("%d", a[0]);', files),
    ).toBe('배열 범위 초과: 6번째 줄에서 fread 함수에 넘긴 크기는 32인데, 쓸 수 있는 자리는 16바이트입니다.');
    expect(await reason('int a[4] = {0}; FILE *f = fopen("b.bin", "wb"); fwrite(a, sizeof a[0], 8, f);')).toMatch(
      /^배열 범위 초과: 6번째 줄에서 fwrite 함수가 32바이트를 읽으려 했는데, 읽을 수 있는 자리는 16바이트입니다\./,
    );
  });

  it('fflush with NULL is right: it writes out every file', async () => {
    expect((await run('printf("x"); fflush(NULL); fflush(stdout);')).outcome).toBe('ok');
  });
});
