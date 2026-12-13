import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { ContentIssue } from '../issues.ts';
import { FORBIDDEN_MESSAGE, forbiddenReason } from '../verify/forbidden.ts';
import { loadContent } from './load.ts';

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function writeTree(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'clg-load-'));
  dirs.push(dir);
  for (const [rel, text] of Object.entries(files)) {
    const abs = join(dir, rel);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, text, 'utf8');
  }
  return dir;
}

const chapterYaml = (over: { id?: string; order?: number; extra?: string; concept?: string } = {}): string => `
id: ${over.id ?? 'c01'}
order: ${over.order ?? 1}
title: 미니
concepts:
  - { id: ${over.concept ?? 'c01.a'}, name: 개념 }
nodes:
  - { id: ${over.id ?? 'c01'}-l-a, kind: lesson, title: 레슨, requires: [], file: lessons/a.md }
  - { id: ${over.id ?? 'c01'}-n-q, kind: quiz, title: 퀴즈, requires: [], templateIds: [c01-q-a], setSize: 4 }
  - { id: ${over.id ?? 'c01'}-n-m, kind: mission, title: 미션, requires: [], missionId: c01-m-a }
${over.extra ?? ''}`;

const template = (id = 'c01-q-a', code = 'int main(void) { return {n}; }\n'): string => `
type: predict-output
id: ${id}
concepts: [c01.a]
prompt: p
explain: e
template: |
  ${code.trim()}
params:
  n: { int: [1, 9] }
variants: 6
`;

const mission = (id = 'c01-m-a', expected = '"3"'): string => `
id: ${id}
concepts: [c01.a]
title: t
prompt: p
starter: |
  int main(void) {
  }
solution: |
  int main(void) { return 0; }
hints: [h]
tests:
  - stdin: "3\\n"
    expected: ${expected}
    visible: true
`;

const boss = `
id: c01-boss
name: 보스
hp: 10
attack: 1
templateIds: [c01-q-a]
finisherMissionId: c01-m-a
reward: { title: null, cosmetic: null }
`;

const minimal = (): Record<string, string> => ({
  '01-mini/chapter.yaml': chapterYaml(),
  '01-mini/lessons/a.md': '# 레슨\n\n본문\n',
  '01-mini/quizzes/c01-q-a.yaml': template(),
  '01-mini/missions/c01-m-a.yaml': mission(),
  '01-mini/boss.yaml': boss,
});

const prologueYaml = (chapter = 'c01'): string => `
chapter: ${chapter}
title: 서막
scenes:
  - { for: shared, text: 공통 장면입니다 }
history:
  - { year: 1972, fact: 사실입니다, source: 'https://example.com/a' }
`;

const epilogueYaml = (chapter = 'c01'): string => `
chapter: ${chapter}
title: 맺음말
scenes:
  - { for: shared, text: 마지막 장면입니다 }
`;

const errors = (issues: ContentIssue[]): ContentIssue[] => issues.filter((i) => i.level === 'error');

describe('loadContent', () => {
  it('attaches prologue.yaml to its chapter', () => {
    const files = { ...minimal(), '01-mini/prologue.yaml': prologueYaml() };
    const { content, issues } = loadContent(writeTree(files));
    expect(issues).toEqual([]);
    const loaded = content.chapters[0];
    expect(loaded?.prologueFile).toBe('01-mini/prologue.yaml');
    expect(loaded?.chapter.prologue).toEqual({
      title: '서막',
      scenes: [{ for: 'shared', text: '공통 장면입니다' }],
      history: [{ year: 1972, fact: '사실입니다', source: 'https://example.com/a' }],
    });
  });

  it('reports a prologue whose chapter field names another chapter', () => {
    const files = { ...minimal(), '01-mini/prologue.yaml': prologueYaml('c02') };
    const { issues } = loadContent(writeTree(files));
    expect(errors(issues)).toEqual([
      { level: 'error', where: '01-mini/prologue.yaml', message: "서막의 chapter는 'c01'여야 합니다: c02" },
    ]);
  });

  it('attaches epilogue.yaml to its chapter', () => {
    const files = { ...minimal(), '01-mini/epilogue.yaml': epilogueYaml() };
    const { content, issues } = loadContent(writeTree(files));
    expect(issues).toEqual([]);
    const loaded = content.chapters[0];
    expect(loaded?.epilogueFile).toBe('01-mini/epilogue.yaml');
    expect(loaded?.chapter.epilogue).toEqual({ title: '맺음말', scenes: [{ for: 'shared', text: '마지막 장면입니다' }] });
  });

  it('reports an epilogue whose chapter field names another chapter', () => {
    const { issues } = loadContent(writeTree({ ...minimal(), '01-mini/epilogue.yaml': epilogueYaml('c02') }));
    expect(errors(issues)).toEqual([
      { level: 'error', where: '01-mini/epilogue.yaml', message: "맺음말의 chapter는 'c01'여야 합니다: c02" },
    ]);
  });

  it('loads a chapter without prologue.yaml', () => {
    const { content, issues } = loadContent(writeTree(minimal()));
    expect(issues).toEqual([]);
    expect(content.chapters[0]?.prologueFile).toBeNull();
    expect(content.chapters[0]?.chapter.prologue).toBeUndefined();
    expect(content.chapters[0]?.epilogueFile).toBeNull();
    expect(content.chapters[0]?.chapter).not.toHaveProperty('epilogue');
  });

  it('loads a minimal chapter', () => {
    const { content, issues } = loadContent(writeTree(minimal()));
    expect(issues).toEqual([]);
    const node = content.chapters[0]?.chapter.nodes[0];
    expect(node?.kind === 'lesson' && node.body).toBe('# 레슨\n\n본문\n');
    expect(Object.keys(content.templates)).toEqual(['c01-q-a']);
    expect(content.templates['c01-q-a']?.file).toBe('01-mini/quizzes/c01-q-a.yaml');
    expect(Object.keys(content.missions)).toEqual(['c01-m-a']);
    expect(Object.keys(content.bosses)).toEqual(['c01-boss']);
    expect(content.chapters[0]?.lessonFiles).toEqual({ 'c01-l-a': '01-mini/lessons/a.md' });
    expect(content.chapters[0]?.draft).toBe(false);
  });

  it('normalizes CRLF and BOM', () => {
    const files = minimal();
    files['01-mini/quizzes/c01-q-a.yaml'] = '\uFEFF' + template().replace(/\n/g, '\r\n');
    files['01-mini/missions/c01-m-a.yaml'] = '\uFEFF' + mission().replace(/\n/g, '\r\n');
    const { content, issues } = loadContent(writeTree(files));
    expect(issues).toEqual([]);
    const t = content.templates['c01-q-a']?.value;
    expect(t?.type === 'predict-output' && t.template).toBe('int main(void) { return {n}; }');
    expect(content.missions['c01-m-a']?.value.starter).toBe('int main(void) {\n}');
  });

  it('keeps a lone CR from a double-quoted "\\r" escape, and the forbidden check still sees what it hides', () => {
    const files = minimal();
    // The file itself has LF line ends only; the CR comes from the YAML escape.
    files['01-mini/quizzes/c01-q-a.yaml'] = template().replace(
      /template: \|\n.*\n/,
      'template: "// x\\r%:pragma clang optimize off\\nint main(void) { return {n}; }"\n',
    );
    const { content, issues } = loadContent(writeTree(files));
    expect(issues).toEqual([]);
    const t = content.templates['c01-q-a']?.value;
    const code = t?.type === 'predict-output' ? t.template : '';
    expect(code).toBe('// x\r%:pragma clang optimize off\nint main(void) { return {n}; }');
    expect(forbiddenReason(code)).toBe(FORBIDDEN_MESSAGE);
  });

  it('strips trailing newline from code blocks only', () => {
    const files = minimal();
    files['01-mini/missions/c01-m-a.yaml'] = mission().replace('expected: "3"', 'expected: |\n      hi\n');
    const { content, issues } = loadContent(writeTree(files));
    expect(issues).toEqual([]);
    const m = content.missions['c01-m-a']?.value;
    expect(m?.starter.endsWith('\n')).toBe(false);
    expect(m?.solution.endsWith('\n')).toBe(false);
    expect(m?.tests[0]?.expected).toBe('hi\n');
    expect(m?.tests[0]?.stdin).toBe('3\n');
  });

  it('reports schema errors with file and path', () => {
    const files = minimal();
    files['01-mini/missions/c01-m-a.yaml'] = mission('c01-m-a', '010');
    const { content, issues } = loadContent(writeTree(files));
    expect(issues.some((i) => i.where.includes('missions/c01-m-a.yaml tests.0.expected'))).toBe(true);
    expect(content.missions).toEqual({});
  });

  it('reports a file name that differs from the id', () => {
    const files = minimal();
    files['01-mini/quizzes/c01-q-b.yaml'] = template('c01-q-a');
    delete files['01-mini/quizzes/c01-q-a.yaml'];
    const { issues } = loadContent(writeTree(files));
    expect(errors(issues).some((i) => i.where === '01-mini/quizzes/c01-q-b.yaml')).toBe(true);
  });

  it('reports a wrong chapter prefix', () => {
    const files = minimal();
    files['01-mini/quizzes/c02-q-x.yaml'] = template('c02-q-x');
    const { issues } = loadContent(writeTree(files));
    expect(errors(issues).some((i) => i.where === '01-mini/quizzes/c02-q-x.yaml' && i.message.includes('c01-'))).toBe(true);
  });

  it('reports duplicate concept ids', () => {
    const files = minimal();
    files['01-mini/chapter.yaml'] = chapterYaml().replace(
      'concepts:\n',
      'concepts:\n  - { id: c01.a, name: 중복 }\n',
    );
    const { issues } = loadContent(writeTree(files));
    expect(errors(issues).some((i) => i.message.includes('중복'))).toBe(true);
  });

  it('reports a concept id with a wrong chapter prefix', () => {
    const files = minimal();
    files['01-mini/chapter.yaml'] = chapterYaml({ concept: 'c02.a' });
    const { issues } = loadContent(writeTree(files));
    expect(errors(issues).some((i) => i.where.includes('concepts.0.id'))).toBe(true);
  });

  it('reports two directories using the same chapter id', () => {
    const files = minimal();
    files['02-other/chapter.yaml'] = chapterYaml({ order: 2 });
    files['02-other/lessons/a.md'] = 'x';
    const { content, issues } = loadContent(writeTree(files));
    expect(errors(issues).some((i) => i.where === '02-other/chapter.yaml' && i.message.includes('c01'))).toBe(true);
    expect(content.chapters.map((c) => c.file)).toEqual(['01-mini/chapter.yaml']);
  });

  it('reports two directories using the same order, with no particle right after the number', () => {
    const files = minimal();
    files['01-other/chapter.yaml'] = chapterYaml({ id: 'c02', concept: 'c02.a' });
    files['01-other/lessons/a.md'] = 'x';
    const { content, issues } = loadContent(writeTree(files));
    expect(errors(issues)).toContainEqual({
      level: 'error',
      where: '01-other/chapter.yaml',
      message: '같은 order를 01-mini/chapter.yaml에서도 씁니다: 1',
    });
    expect(content.chapters.map((c) => c.file)).toEqual(['01-mini/chapter.yaml']);
  });

  it('reports a YAML syntax error with the line number', () => {
    const files = minimal();
    files['01-mini/quizzes/c01-q-a.yaml'] = 'id: c01-q-a\nconcepts: [a\nprompt: x\n';
    const { issues } = loadContent(writeTree(files));
    const issue = errors(issues).find((i) => i.where.startsWith('01-mini/quizzes/c01-q-a.yaml'));
    expect(issue?.where).toBe('01-mini/quizzes/c01-q-a.yaml:3');
  });

  it('reports unknown keys', () => {
    const files = minimal();
    files['01-mini/boss.yaml'] = boss + 'extra: 1\n';
    const { content, issues } = loadContent(writeTree(files));
    expect(errors(issues)).toHaveLength(1);
    expect(content.bosses).toEqual({});
  });

  it('reports a directory number that differs from order', () => {
    const files = minimal();
    files['01-mini/chapter.yaml'] = chapterYaml({ order: 2 });
    const { content, issues } = loadContent(writeTree(files));
    expect(errors(issues).some((i) => i.where === '01-mini/chapter.yaml' && i.message.includes('order'))).toBe(true);
    expect(content.chapters).toEqual([]);
  });

  it('reports a malformed directory name and non-yaml quiz files', () => {
    const files = minimal();
    files['Bad_Dir/chapter.yaml'] = 'x: 1';
    files['01-mini/quizzes/c01-q-z.yml'] = '';
    const { issues } = loadContent(writeTree(files));
    expect(errors(issues).map((i) => i.where).sort()).toEqual(['01-mini/quizzes/c01-q-z.yml', 'Bad_Dir']);
  });

  it('reports a missing lesson file and warns on an unused one', () => {
    const files = minimal();
    delete files['01-mini/lessons/a.md'];
    files['01-mini/lessons/unused.md'] = 'x';
    const { issues } = loadContent(writeTree(files));
    expect(errors(issues).some((i) => i.where.includes('nodes.0.file'))).toBe(true);
    expect(issues.filter((i) => i.level === 'warning').map((i) => i.where)).toEqual(['01-mini/lessons/unused.md']);
  });

  it('passes draft through', () => {
    const files = minimal();
    files['01-mini/chapter.yaml'] = chapterYaml().replace('title: 미니', 'title: 미니\ndraft: true');
    const { content } = loadContent(writeTree(files));
    expect(content.chapters[0]?.draft).toBe(true);
    expect(content.chapters[0]?.chapter).not.toHaveProperty('draft');
  });

  it('reports a missing chaptersDir', () => {
    const { content, issues } = loadContent(join(tmpdir(), 'clg-does-not-exist-xyz'));
    expect(issues).toHaveLength(1);
    expect(issues[0]?.level).toBe('error');
    expect(content.chapters).toEqual([]);
  });
});
