import { MAIN_FILE, filesOf } from './files.ts';

/** The program's name as `argv[0]` and as learners would type it. */
export const PROGRAM = './main';

/** What a terminal's line that starts the program with these arguments looks like. */
export function commandLine(args: readonly string[]): string {
  return [PROGRAM, ...args.map((arg) => (arg === '' || /\s/.test(arg) ? `"${arg}"` : arg))].join(' ');
}

/** The arguments of a typed line: words at blanks, except between double quotes. */
export function splitArgs(line: string): string[] {
  return (line.match(/(?:"[^"]*"?|[^\s"])+/g) ?? []).map((word) => word.replaceAll('"', ''));
}

const COMMAND = /^\/\/ \$ \.\/main (.+?)\r?$/;

/** The arguments an example is started with: its first line may say so, as `// $ ./main 3 roster.txt`. */
export function argsOf(code: string): string[] | undefined {
  const main = filesOf(code).find((f) => f.name === MAIN_FILE.c || f.name === MAIN_FILE.cpp)?.text ?? '';
  const line = COMMAND.exec(main.slice(0, /\n|$/.exec(main)?.index))?.[1];
  return line === undefined ? undefined : splitArgs(line);
}
