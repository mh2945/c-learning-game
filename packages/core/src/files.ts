// A program of several files is one text: a mark line, which is a C comment, stands before each file. Everything that
// handles a program as a text (requests, drafts, templates, rules, checks) so works for both kinds.

export interface SourceFile {
  name: string;
  text: string;
  /** The line of the whole text its first line stands on, from 1. */
  firstLine: number;
}

const MAIN = 'main.c';

/** The line that begins the file `name`. */
export const fileMark = (name: string): string => `// === ${name} ===`;

const LINE_END = /\r\n|\r|\n/;
/** Plain names only: the runner writes these files beside its own, and none may reach another folder. */
const MARK = /^\/\/ === ([a-z][a-z0-9_]{0,19}\.[ch]) ===$/;
/** What looks like a mark, whatever the name in it. */
const ANY_MARK = /^\/\/ === (.+) ===$/;

/** The text cut after each line end, so that the pieces put together are the text. */
const linesOf = (code: string): string[] => code.split(/(?<=\r\n|\n|\r(?!\n))/);

const bare = (line: string): string => line.replace(LINE_END, '');

/**
 * The files of a program. Marks count only when the first line is one, no name comes twice and one file is main.c;
 * otherwise the whole text is main.c, so a comment a learner happens to write changes nothing.
 */
export function filesOf(code: string): SourceFile[] {
  const files: SourceFile[] = [];
  linesOf(code).forEach((line, i) => {
    const name = MARK.exec(bare(line))?.[1];
    const current = files.at(-1);
    if (name !== undefined && (i === 0 || current !== undefined)) files.push({ name, text: '', firstLine: i + 2 });
    else if (current !== undefined) current.text += line;
  });
  const names = new Set(files.map((f) => f.name));
  if (!names.has(MAIN) || names.size !== files.length) return [{ name: MAIN, text: code, firstLine: 1 }];
  return files;
}

export const isSeveralFiles = (code: string): boolean => MARK.test(bare(linesOf(code)[0] ?? '')) && filesOf(code).length > 1;

/** The program with the text of one file changed. */
export function replaceFile(code: string, name: string, text: string): string {
  if (!isSeveralFiles(code)) return text;
  const files = filesOf(code);
  return files
    .map((f, i) => {
      // A mark typed into a file must not begin another one.
      let body = f.name === name ? linesOf(text).map((l) => (ANY_MARK.test(bare(l)) ? l.replace('//', '// ') : l)).join('') : f.text;
      if (i < files.length - 1 && body !== '' && !/[\r\n]$/.test(body)) body += '\n';
      return `${fileMark(f.name)}\n${body}`;
    })
    .join('');
}

/** The lines that look like marks but begin no file: a wrong name, no main.c, or a text before the first mark. */
export function strayMarks(code: string): number[] {
  const several = isSeveralFiles(code);
  return linesOf(code).flatMap((line, i) => {
    const text = bare(line);
    return ANY_MARK.test(text) && !(several && MARK.test(text)) ? [i + 1] : [];
  });
}

/** What a learner calls the line `line` of the whole text: "3행", or "gate.c 3행" in a program of several files. */
export function lineName(code: string, line: number): string {
  if (!isSeveralFiles(code)) return `${line}행`;
  const file = filesOf(code).findLast((f) => f.firstLine <= line);
  return file === undefined ? `${line}행` : `${file.name} ${line - file.firstLine + 1}행`;
}
