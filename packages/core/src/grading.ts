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

/** The files a run should have left (made or changed) and did not, or left with another text. */
export function wrongFiles(
  leaves: Readonly<Record<string, string>> | undefined,
  left: readonly { name: string; text?: string | undefined }[] | undefined,
  mode: CompareMode = 'lenient',
): string[] {
  return Object.entries(leaves ?? {}).flatMap(([name, expected]) => {
    const text = left?.find((file) => file.name === name)?.text;
    return text !== undefined && compareOutput(text, expected, mode) ? [] : [name];
  });
}
