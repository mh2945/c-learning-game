import type { LoadedContent } from '../source/load.ts';
import type { TextUnit } from './match.ts';

const SKIPPED_KEYS = new Set(['id', 'source', 'file', 'type', 'kind', 'mode']);

function collect(value: unknown, file: string, path: string, out: TextUnit[]): void {
  if (typeof value === 'string') {
    if (value.trim() !== '') out.push({ where: `${file} ${path}`, text: value });
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => collect(v, file, path === '' ? String(i) : `${path}.${i}`, out));
  } else if (typeof value === 'object' && value !== null) {
    for (const [key, v] of Object.entries(value)) {
      if (SKIPPED_KEYS.has(key)) continue;
      collect(v, file, path === '' ? key : `${path}.${key}`, out);
    }
  }
}

/** 챕터·템플릿·미션·보스의 문자열 잎을 모두 모은다. 레슨 본문의 위치는 레슨 파일이다. */
export function collectTextUnits(content: LoadedContent): TextUnit[] {
  const out: TextUnit[] = [];
  for (const { file, chapter, prologueFile, epilogueFile, lessonFiles } of content.chapters) {
    chapter.nodes.forEach((node, i) => {
      const nodeFile = node.kind === 'lesson' ? (lessonFiles[node.id] ?? file) : file;
      collect(node, nodeFile, `nodes.${i}`, out);
    });
    const { nodes: _nodes, prologue, epilogue, ...rest } = chapter;
    collect(rest, file, '', out);
    if (prologue !== undefined) collect(prologue, prologueFile ?? file, '', out);
    if (epilogue !== undefined) collect(epilogue, epilogueFile ?? file, '', out);
  }
  for (const group of [content.templates, content.missions, content.bosses]) {
    for (const { file, value } of Object.values(group)) collect(value, file, '', out);
  }
  return out;
}
