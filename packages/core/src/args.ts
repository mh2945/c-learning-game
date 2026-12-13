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
