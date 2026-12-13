import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { ContentIssue } from '../issues.ts';
import { FORBIDDEN_MESSAGE, forbiddenReason } from '../verify/forbidden.ts';
import { loadBooks } from './load.ts';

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

const bookYaml = (over: { id?: string; order?: number; small?: string; great?: string; assumes?: string; draft?: boolean } = {}): string => `
id: ${over.id ?? 'c'}
order: ${over.order ?? 1}
title: 미니 비급서
mark: M
small: ${over.small ?? 'null'}
great: ${over.great ?? 'null'}
assumes: [${over.assumes ?? ''}]
draft: ${over.draft ?? false}
`;

/** A books folder with the one book `c`, whose chapters folder holds `files`. */
const writeBook = (files: Record<string, string>): string =>
  writeTree({
    'c/book.yaml': bookYaml(),
    ...Object.fromEntries(Object.entries(files).map(([rel, text]) => [`c/chapters/${rel}`, text])),
  });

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

describe('loadBooks', () => {
  it('attaches prologue.yaml to its chapter', () => {
    const files = { ...minimal(), '01-mini/prologue.yaml': prologueYaml() };
    const { content, issues } = loadBooks(writeBook(files));
    expect(issues).toEqual([]);
    const loaded = content.chapters[0];
    expect(loaded?.prologueFile).toBe('c/chapters/01-mini/prologue.yaml');
    expect(loaded?.chapter.prologue).toEqual({
      title: '서막',
      scenes: [{ for: 'shared', text: '공통 장면입니다' }],
      history: [{ year: 1972, fact: '사실입니다', source: 'https://example.com/a' }],
    });
  });

  it('reports a prologue whose chapter field names another chapter', () => {
    const files = { ...minimal(), '01-mini/prologue.yaml': prologueYaml('c02') };
    const { issues } = loadBooks(writeBook(files));
    expect(errors(issues)).toEqual([
      { level: 'error', where: 'c/chapters/01-mini/prologue.yaml', message: "서막의 chapter는 'c01'여야 합니다: c02" },
    ]);
  });

  it('attaches epilogue.yaml to its chapter', () => {
    const files = { ...minimal(), '01-mini/epilogue.yaml': epilogueYaml() };
    const { content, issues } = loadBooks(writeBook(files));
    expect(issues).toEqual([]);
    const loaded = content.chapters[0];
    expect(loaded?.epilogueFile).toBe('c/chapters/01-mini/epilogue.yaml');
    expect(loaded?.chapter.epilogue).toEqual({ title: '맺음말', scenes: [{ for: 'shared', text: '마지막 장면입니다' }] });
  });

  it('reports an epilogue whose chapter field names another chapter', () => {
    const { issues } = loadBooks(writeBook({ ...minimal(), '01-mini/epilogue.yaml': epilogueYaml('c02') }));
    expect(errors(issues)).toEqual([
      { level: 'error', where: 'c/chapters/01-mini/epilogue.yaml', message: "맺음말의 chapter는 'c01'여야 합니다: c02" },
    ]);
  });

  it('loads a chapter without prologue.yaml', () => {
    const { content, issues } = loadBooks(writeBook(minimal()));
    expect(issues).toEqual([]);
    expect(content.chapters[0]?.prologueFile).toBeNull();
    expect(content.chapters[0]?.chapter.prologue).toBeUndefined();
    expect(content.chapters[0]?.epilogueFile).toBeNull();
    expect(content.chapters[0]?.chapter).not.toHaveProperty('epilogue');
  });

  it('loads a minimal chapter', () => {
    const { content, issues } = loadBooks(writeBook(minimal()));
    expect(issues).toEqual([]);
    const node = content.chapters[0]?.chapter.nodes[0];
    expect(node?.kind === 'lesson' && node.body).toBe('# 레슨\n\n본문\n');
    expect(Object.keys(content.templates)).toEqual(['c01-q-a']);
    expect(content.templates['c01-q-a']?.file).toBe('c/chapters/01-mini/quizzes/c01-q-a.yaml');
    expect(Object.keys(content.missions)).toEqual(['c01-m-a']);
    expect(Object.keys(content.bosses)).toEqual(['c01-boss']);
    expect(content.chapters[0]?.lessonFiles).toEqual({ 'c01-l-a': 'c/chapters/01-mini/lessons/a.md' });
    expect(content.chapters[0]?.draft).toBe(false);
  });

  it('normalizes CRLF and BOM', () => {
    const files = minimal();
    files['01-mini/quizzes/c01-q-a.yaml'] = '\uFEFF' + template().replace(/\n/g, '\r\n');
    files['01-mini/missions/c01-m-a.yaml'] = '\uFEFF' + mission().replace(/\n/g, '\r\n');
    const { content, issues } = loadBooks(writeBook(files));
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
    const { content, issues } = loadBooks(writeBook(files));
    expect(issues).toEqual([]);
    const t = content.templates['c01-q-a']?.value;
    const code = t?.type === 'predict-output' ? t.template : '';
    expect(code).toBe('// x\r%:pragma clang optimize off\nint main(void) { return {n}; }');
    expect(forbiddenReason(code)).toBe(FORBIDDEN_MESSAGE);
  });

  it('strips trailing newline from code blocks only', () => {
    const files = minimal();
    files['01-mini/missions/c01-m-a.yaml'] = mission().replace('expected: "3"', 'expected: |\n      hi\n');
    const { content, issues } = loadBooks(writeBook(files));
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
    const { content, issues } = loadBooks(writeBook(files));
    expect(issues.some((i) => i.where.includes('missions/c01-m-a.yaml tests.0.expected'))).toBe(true);
    expect(content.missions).toEqual({});
  });

  it('reports a file name that differs from the id', () => {
    const files = minimal();
    files['01-mini/quizzes/c01-q-b.yaml'] = template('c01-q-a');
    delete files['01-mini/quizzes/c01-q-a.yaml'];
    const { issues } = loadBooks(writeBook(files));
    expect(errors(issues).some((i) => i.where === 'c/chapters/01-mini/quizzes/c01-q-b.yaml')).toBe(true);
  });

  it('reports a wrong chapter prefix', () => {
    const files = minimal();
    files['01-mini/quizzes/c02-q-x.yaml'] = template('c02-q-x');
    const { issues } = loadBooks(writeBook(files));
    expect(errors(issues).some((i) => i.where === 'c/chapters/01-mini/quizzes/c02-q-x.yaml' && i.message.includes('c01-'))).toBe(true);
  });

  it('reports duplicate concept ids', () => {
    const files = minimal();
    files['01-mini/chapter.yaml'] = chapterYaml().replace(
      'concepts:\n',
      'concepts:\n  - { id: c01.a, name: 중복 }\n',
    );
    const { issues } = loadBooks(writeBook(files));
    expect(errors(issues).some((i) => i.message.includes('중복'))).toBe(true);
  });

  it('reports a concept id with a wrong chapter prefix', () => {
    const files = minimal();
    files['01-mini/chapter.yaml'] = chapterYaml({ concept: 'c02.a' });
    const { issues } = loadBooks(writeBook(files));
    expect(errors(issues).some((i) => i.where.includes('concepts.0.id'))).toBe(true);
  });

  it('reports two directories using the same chapter id', () => {
    const files = minimal();
    files['02-other/chapter.yaml'] = chapterYaml({ order: 2 });
    files['02-other/lessons/a.md'] = 'x';
    const { content, issues } = loadBooks(writeBook(files));
    expect(errors(issues).some((i) => i.where === 'c/chapters/02-other/chapter.yaml' && i.message.includes('c01'))).toBe(true);
    expect(content.chapters.map((c) => c.file)).toEqual(['c/chapters/01-mini/chapter.yaml']);
  });

  it('reports two directories using the same order, with no particle right after the number', () => {
    const files = minimal();
    files['01-other/chapter.yaml'] = chapterYaml({ id: 'c02', concept: 'c02.a' });
    files['01-other/lessons/a.md'] = 'x';
    const { content, issues } = loadBooks(writeBook(files));
    expect(errors(issues)).toContainEqual({
      level: 'error',
      where: 'c/chapters/01-other/chapter.yaml',
      message: '같은 order를 c/chapters/01-mini/chapter.yaml에서도 씁니다: 1',
    });
    expect(content.chapters.map((c) => c.file)).toEqual(['c/chapters/01-mini/chapter.yaml']);
  });

  it('reports a YAML syntax error with the line number', () => {
    const files = minimal();
    files['01-mini/quizzes/c01-q-a.yaml'] = 'id: c01-q-a\nconcepts: [a\nprompt: x\n';
    const { issues } = loadBooks(writeBook(files));
    const issue = errors(issues).find((i) => i.where.startsWith('c/chapters/01-mini/quizzes/c01-q-a.yaml'));
    expect(issue?.where).toBe('c/chapters/01-mini/quizzes/c01-q-a.yaml:3');
  });

  it('reports unknown keys', () => {
    const files = minimal();
    files['01-mini/boss.yaml'] = boss + 'extra: 1\n';
    const { content, issues } = loadBooks(writeBook(files));
    expect(errors(issues)).toHaveLength(1);
    expect(content.bosses).toEqual({});
  });

  it('reports a directory number that differs from order', () => {
    const files = minimal();
    files['01-mini/chapter.yaml'] = chapterYaml({ order: 2 });
    const { content, issues } = loadBooks(writeBook(files));
    expect(errors(issues).some((i) => i.where === 'c/chapters/01-mini/chapter.yaml' && i.message.includes('order'))).toBe(true);
    expect(content.chapters).toEqual([]);
  });

  it('reports a malformed directory name and non-yaml quiz files', () => {
    const files = minimal();
    files['Bad_Dir/chapter.yaml'] = 'x: 1';
    files['01-mini/quizzes/c01-q-z.yml'] = '';
    const { issues } = loadBooks(writeBook(files));
    expect(errors(issues).map((i) => i.where).sort()).toEqual(['c/chapters/01-mini/quizzes/c01-q-z.yml', 'c/chapters/Bad_Dir']);
  });

  it('reports a missing lesson file and warns on an unused one', () => {
    const files = minimal();
    delete files['01-mini/lessons/a.md'];
    files['01-mini/lessons/unused.md'] = 'x';
    const { issues } = loadBooks(writeBook(files));
    expect(errors(issues).some((i) => i.where.includes('nodes.0.file'))).toBe(true);
    expect(issues.filter((i) => i.level === 'warning').map((i) => i.where)).toEqual(['c/chapters/01-mini/lessons/unused.md']);
  });

  it('passes draft through', () => {
    const files = minimal();
    files['01-mini/chapter.yaml'] = chapterYaml().replace('title: 미니', 'title: 미니\ndraft: true');
    const { content } = loadBooks(writeBook(files));
    expect(content.chapters[0]?.draft).toBe(true);
    expect(content.chapters[0]?.chapter).not.toHaveProperty('draft');
  });

  it('reports a missing books folder, and one without a book', () => {
    const missing = loadBooks(join(tmpdir(), 'clg-does-not-exist-xyz'));
    expect(errors(missing.issues).map((i) => i.message)).toEqual(['책 폴더를 찾을 수 없습니다']);
    expect(missing.content.chapters).toEqual([]);
    expect(errors(loadBooks(writeTree({ 'README.md': 'x' })).issues).map((i) => i.message)).toEqual(['책이 하나도 없습니다']);
  });
});

/** A chapter of one lesson. */
const small = (id: string, order = 1): string => `
id: ${id}
order: ${order}
title: 작은 장
concepts:
  - { id: ${id}.a, name: 개념 }
nodes:
  - { id: ${id}-l-a, kind: lesson, title: 레슨, requires: [], file: lessons/a.md }
`;
const lesson = '# 레슨\n';

/** C with chapters 1 and 2, and C++ with its own chapter 1. `over` replaces or adds files. */
const twoBooks = (over: Record<string, string> = {}): string =>
  writeTree({
    'c/book.yaml': bookYaml({ small: 'c01', great: 'c02' }),
    'c/chapters/01-a/chapter.yaml': small('c01'),
    'c/chapters/01-a/lessons/a.md': lesson,
    'c/chapters/02-b/chapter.yaml': small('c02', 2),
    'c/chapters/02-b/lessons/a.md': lesson,
    'cpp/book.yaml': bookYaml({ id: 'cpp', order: 2, assumes: 'c' }),
    'cpp/chapters/01-a/chapter.yaml': small('cpp01'),
    'cpp/chapters/01-a/lessons/a.md': lesson,
    ...over,
  });

describe('loadBooks with several books', () => {
  it('reads each book and its chapters, the books in their own order', () => {
    // The folder `b` sorts before `c`; the order is what book.yaml says.
    const { content, issues } = loadBooks(
      twoBooks({ 'b/book.yaml': bookYaml({ id: 'b', order: 3 }), 'b/chapters/01-a/chapter.yaml': small('b01'), 'b/chapters/01-a/lessons/a.md': lesson }),
    );
    expect(issues).toEqual([]);
    expect(content.books.map((b) => [b.file, b.book.id, b.book.assumes])).toEqual([
      ['c/book.yaml', 'c', []],
      ['cpp/book.yaml', 'cpp', ['c']],
      ['b/book.yaml', 'b', []],
    ]);
    expect(content.books[0]?.book).toEqual({ id: 'c', order: 1, title: '미니 비급서', mark: 'M', small: 'c01', great: 'c02', assumes: [] });
    expect(content.chapters.map((c) => c.chapter.id)).toEqual(['c01', 'c02', 'cpp01', 'b01']);
  });

  it('takes a book without a chapter only as a draft', () => {
    const draft = loadBooks(writeTree({ 'c/book.yaml': bookYaml({ draft: true }) }));
    expect(draft.issues).toEqual([]);
    expect(draft.content.books.map((b) => b.draft)).toEqual([true]);
    expect(errors(loadBooks(writeTree({ 'c/book.yaml': bookYaml() })).issues)).toEqual([
      { level: 'error', where: 'c/book.yaml', message: '장이 하나도 없는 책은 draft: true로 두어야 합니다' },
    ]);
  });

  it.each([
    ['a book without book.yaml', { 'py/chapters/01-a/chapter.yaml': small('py01') }, 'py/book.yaml', 'book.yaml이 없습니다'],
    ['an id that is not the folder', { 'cpp/book.yaml': bookYaml({ id: 'cxx', order: 2 }) }, 'cpp/book.yaml', '폴더 이름과 id가 다릅니다: cpp ≠ cxx'],
    ['a chapter of another book', { 'cpp/chapters/01-a/chapter.yaml': small('c03') }, 'cpp/chapters/01-a/chapter.yaml', "권 'cpp'의 장 id는 cpp01처럼 써야 합니다: c03"],
    ['two books in one place', { 'cpp/book.yaml': bookYaml({ id: 'cpp', order: 1 }) }, 'cpp/book.yaml', '같은 order를 c/book.yaml에서도 씁니다: 1'],
    ['a milestone that is no chapter of it', { 'cpp/book.yaml': bookYaml({ id: 'cpp', order: 2, great: 'c02' }) }, 'cpp/book.yaml', 'great의 장이 이 권에 없습니다: c02'],
    ['a book to learn before that comes later', { 'c/book.yaml': bookYaml({ assumes: 'cpp' }) }, 'c/book.yaml', 'assumes에는 앞에 오는 권만 적을 수 있습니다: cpp'],
    ['a book to learn before that is not there', { 'cpp/book.yaml': bookYaml({ id: 'cpp', order: 2, assumes: 'py' }) }, 'cpp/book.yaml', 'assumes에는 앞에 오는 권만 적을 수 있습니다: py'],
  ])('refuses %s', (_name, over, where, message) => {
    expect(errors(loadBooks(twoBooks(over)).issues)).toEqual([{ level: 'error', where, message }]);
  });

  it('still finds one id used in two books', () => {
    const { issues } = loadBooks(
      twoBooks({ 'c/chapters/01-a/boss.yaml': boss, 'cpp/chapters/01-a/boss.yaml': boss }),
    );
    expect(errors(issues).some((i) => i.where === 'cpp/chapters/01-a/boss.yaml' && i.message.includes('c01-boss'))).toBe(true);
  });
});
