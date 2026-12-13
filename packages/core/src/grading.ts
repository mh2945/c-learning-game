export const COMPARE_MODES = ['exact', 'lenient', 'tokens'] as const;
export type CompareMode = (typeof COMPARE_MODES)[number];

export function normalizeOutput(text: string, mode: CompareMode): string {
  // `\r+\n` (not just `\r\n`) keeps normalization idempotent for inputs like `\r\r\n`.
  const unix = text.replace(/\r+\n/g, '\n');
  switch (mode) {
    case 'exact':
      return unix.replace(/\n+$/, '');
    case 'lenient':
      return unix
        .split('\n')
        .map((line) => line.replace(/[ \t]+$/, ''))
        .join('\n')
        .replace(/\n+$/, '');
    case 'tokens':
      return unix.split(/\s+/).filter((t) => t !== '').join(' ');
  }
}

export function compareOutput(
  actual: string,
  expected: string,
  mode: CompareMode = 'lenient',
): boolean {
  return normalizeOutput(actual, mode) === normalizeOutput(expected, mode);
}

/** What a test says about files: those there at the start and those that must be there at the end. */
export interface FileTest {
  files?: Readonly<Record<string, string>> | undefined;
  leaves?: Readonly<Record<string, string>> | undefined;
  mode?: CompareMode | undefined;
}

/**
 * The files that should be there after a run and are not, or hold another text. `left` has only those the run
 * made or changed: any other is as the test gave it (one the program removed counts as that, too).
 */
export function wrongFiles(
  { files = {}, leaves = {}, mode = 'lenient' }: FileTest,
  left: readonly { name: string; text?: string | undefined }[] | undefined,
): string[] {
  return Object.entries(leaves).flatMap(([name, expected]) => {
    const changed = left?.find((file) => file.name === name);
    const text = changed === undefined ? files[name] : changed.text;
    return text !== undefined && compareOutput(text, expected, mode) ? [] : [name];
  });
}
