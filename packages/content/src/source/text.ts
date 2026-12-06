/** 앞의 BOM을 지우고 줄바꿈을 `\n`으로 통일한다. */
export function normalizeNewlines(s: string): string {
  return s.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

export function stripTrailingNewlines(s: string): string {
  return s.replace(/\n+$/, '');
}
