import { FACTION_IDS, allNodes, bookIdOf, chaptersInOrder, findMissingRefs, openNodes, prologueScenes, validateGraph } from '@clg/core';
import type { Chapter, ChapterId, ContentBundle, MapNode, NodeId, PrologueScene } from '@clg/core';
import type { ContentIssue } from '../issues.ts';
import { findLooseMarks, findRawHtml, findTables, proseLength } from '../source/markdown.ts';

export const CHAPTER_MINIMUMS = {
  lessonsMin: 2,
  lessonsMax: 3,
  quizNodesMin: 2,
  poolMin: 8,
  missionNodesMin: 2,
  bossNodes: 1,
  reviewItemsPerConcept: 3,
  lessonProseMax: 2000,
} as const;

export const PROLOGUE_LIMITS = {
  sceneTextMax: 160,
  sharedMin: 3,
  sharedMax: 4,
  introMin: 1,
  introMax: 2,
  outro: 1,
  historyMin: 2,
  historyMax: 5,
} as const;

/** How many scenes of an ending one player reads. */
export const EPILOGUE_LIMITS = { scenesMin: 3, scenesMax: 8 } as const;

const MIN_PREFIX = '§8.2 최소 구성: ';
const TYPES = ['mcq', 'predict-output', 'fill-blank', 'find-bug'] as const;

type Report = (where: string, message: string) => void;

function checkSceneLength(at: string, scenes: readonly PrologueScene[], error: Report): void {
  const max = PROLOGUE_LIMITS.sceneTextMax;
  scenes.forEach((s, i) => {
    const length = [...s.text].length;
    if (length > max) error(`${at} scenes.${i}`, `장면 글은 ${max}자 이하여야 합니다 (${length}자)`);
  });
}

/** An ending is optional, and its scenes come in any order: only their length and how many a player sees are checked. */
function checkEpilogue(chapter: Chapter, error: Report): void {
  const { epilogue } = chapter;
  if (epilogue === undefined) return;
  const at = `${chapter.id} epilogue`;
  checkSceneLength(at, epilogue.scenes, error);
  const { scenesMin, scenesMax } = EPILOGUE_LIMITS;
  for (const faction of FACTION_IDS) {
    const seen = prologueScenes(epilogue, faction).length;
    if (seen < scenesMin || seen > scenesMax) {
      error(at, `한 문파가 보는 장면은 ${scenesMin}~${scenesMax}개여야 합니다 (문파: ${faction}, ${seen}개)`);
    }
  }
}

/** Every chapter checked here needs a prologue. Scene order is faction intros, then shared scenes only, then faction outros. */
function checkPrologue(chapter: Chapter, error: Report): void {
  const prologue = chapter.prologue;
  const at = `${chapter.id} prologue`;
  if (prologue === undefined) {
    error(at, '서막(prologue.yaml)이 없습니다');
    return;
  }
  const L = PROLOGUE_LIMITS;
  const { scenes } = prologue;

  checkSceneLength(at, scenes, error);

  const sharedAt = scenes.flatMap((s, i) => (s.for === 'shared' ? [i] : []));
  if (sharedAt.length < L.sharedMin || sharedAt.length > L.sharedMax) {
    error(at, `공통 장면은 ${L.sharedMin}~${L.sharedMax}개여야 합니다 (${sharedAt.length}개)`);
  }
  const first = sharedAt[0];
  const last = sharedAt[sharedAt.length - 1];
  if (first !== undefined && last !== undefined) {
    scenes.forEach((s, i) => {
      if (i > first && i < last && s.for !== 'shared') {
        error(`${at} scenes.${i}`, '첫 공통 장면과 마지막 공통 장면 사이에는 공통 장면만 둘 수 있습니다');
      }
    });
    for (const faction of FACTION_IDS) {
      const own = scenes.flatMap((s, i) => (s.for === faction ? [i] : []));
      const intro = own.filter((i) => i < first).length;
      const outro = own.filter((i) => i > last).length;
      if (intro < L.introMin || intro > L.introMax) {
        error(at, `도입 장면은 ${L.introMin}~${L.introMax}개여야 합니다 (문파: ${faction}, ${intro}개)`);
      }
      if (outro !== L.outro) {
        error(at, `마무리 장면은 정확히 ${L.outro}개여야 합니다 (문파: ${faction}, ${outro}개)`);
      }
    }
  }

  const count = prologue.history.length;
  if (count < L.historyMin || count > L.historyMax) {
    error(at, `역사 항목은 ${L.historyMin}~${L.historyMax}개여야 합니다 (${count}개)`);
  }
}

export function checkStructure(bundle: ContentBundle, drafts: ReadonlySet<ChapterId>): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const error = (where: string, message: string): void => {
    issues.push({ level: 'error', where, message });
  };
  const warn = (where: string, message: string): void => {
    issues.push({ level: 'warning', where, message });
  };

  // References.
  for (const ref of findMissingRefs(bundle)) {
    const [from = ''] = ref.split(' -> ');
    error(from, `없는 ID를 참조합니다: ${ref}`);
  }

  // Title aliases: an alias must name no current title and belong to one boss only.
  const titleOwner = new Map<string, string>();
  for (const boss of Object.values(bundle.bosses)) {
    if (boss.reward.title !== null) titleOwner.set(boss.reward.title, boss.id);
  }
  const aliasOwner = new Map<string, string>();
  for (const boss of Object.values(bundle.bosses)) {
    for (const alias of boss.reward.titleAliases) {
      const holder = titleOwner.get(alias);
      if (holder !== undefined) {
        error(`${boss.id} reward`, `칭호 별칭이 다른 칭호의 지금 이름과 같습니다: ${alias} (별칭을 둔 보스: ${boss.id}, 지금 칭호의 보스: ${holder})`);
      }
      const first = aliasOwner.get(alias);
      if (first !== undefined) {
        error(`${boss.id} reward`, `칭호 별칭이 겹칩니다: ${alias} (보스: ${first}, ${boss.id})`);
      } else {
        aliasOwner.set(alias, boss.id);
      }
    }
  }

  // Unlock graph.
  const nodes = allNodes(bundle);
  const graph = validateGraph(nodes);
  for (const id of graph.duplicates) error(id, '노드 ID가 중복됩니다');
  for (const m of graph.missing) error(`${m.node} requires`, `해금 조건의 노드가 없습니다: ${m.ref}`);
  for (const cycle of graph.cycles) {
    error(`${cycle[0] ?? ''} requires`, `해금 그래프에 순환이 있습니다: ${[...cycle, cycle[0]].join(' → ')}`);
  }
  const reached = new Set<NodeId>();
  for (;;) {
    const open = openNodes(nodes, reached).filter((id) => !reached.has(id));
    if (open.length === 0) break;
    for (const id of open) reached.add(id);
  }
  for (const n of nodes) if (!reached.has(n.id)) error(`${n.id} requires`, '도달할 수 없는 노드입니다');

  // Chapter links (D2): a chapter opens only from the boss node of the chapter just before it (by order).
  const chapterOf = new Map<NodeId, ChapterId>();
  for (const chapter of bundle.chapters) {
    for (const n of chapter.nodes) if (!chapterOf.has(n.id)) chapterOf.set(n.id, chapter.id);
  }
  const ordered = chaptersInOrder(bundle);
  ordered.forEach((chapter, k) => {
    // A book's first chapter has no previous chapter, so every reference to another chapter is an error there.
    const previous = ordered[k - 1];
    const prevBosses = (previous !== undefined && bookIdOf(previous.id) === bookIdOf(chapter.id) ? previous.nodes : []).filter((n) => n.kind === 'boss').map((n) => n.id);
    for (const n of chapter.nodes) {
      // An id that names no node is reported above as a missing requirement, so this rule skips it.
      const known = n.requires.filter((r) => chapterOf.has(r));
      for (const r of known) {
        if (chapterOf.get(r) !== chapter.id && !prevBosses.includes(r)) {
          error(`${n.id} requires`, `다른 장의 노드는 바로 앞 장의 보스 노드만 해금 조건에 넣을 수 있습니다: ${r}`);
        }
      }
      // A start node requires no node of its own chapter. One with an unresolved id is not judged until it is fixed.
      const isStart = known.length === n.requires.length && known.every((r) => chapterOf.get(r) !== chapter.id);
      if (isStart && prevBosses.length > 0 && !known.some((r) => prevBosses.includes(r))) {
        error(`${n.id} requires`, `앞 장의 보스 노드(${prevBosses.join(', ')})를 해금 조건에 넣어야 합니다`);
      }
    }
  });

  const requiresOf = new Map<NodeId, NodeId[]>();
  for (const n of nodes) requiresOf.set(n.id, [...(requiresOf.get(n.id) ?? []), ...n.requires]);
  const ancestors = (start: NodeId): Set<NodeId> => {
    const seen = new Set<NodeId>();
    const stack = [...(requiresOf.get(start) ?? [])];
    while (stack.length > 0) {
      const id = stack.pop() as NodeId;
      if (seen.has(id)) continue;
      seen.add(id);
      stack.push(...(requiresOf.get(id) ?? []));
    }
    return seen;
  };

  // Usage sets across all chapters.
  const quizNodes = nodes.filter((n): n is Extract<MapNode, { kind: 'quiz' }> => n.kind === 'quiz');
  const quizTemplates = new Set(quizNodes.flatMap((n) => n.templateIds));
  const bossTemplates = new Set(Object.values(bundle.bosses).flatMap((b) => b.templateIds));
  const missionNodeIds = new Set(
    nodes.flatMap((n) => (n.kind === 'mission' ? [n.missionId] : [])),
  );

  for (const chapter of bundle.chapters) {
    const chapterQuizTemplates = new Set(
      chapter.nodes.flatMap((n) => (n.kind === 'quiz' ? n.templateIds : [])),
    );
    const bossNodes = chapter.nodes.filter((n) => n.kind === 'boss');

    // Boss must be preceded by every other node of the chapter.
    for (const boss of bossNodes) {
      const before = ancestors(boss.id);
      for (const n of chapter.nodes) {
        if (n.id !== boss.id && !before.has(n.id)) {
          error(`${n.id} requires`, '보스 전에 끝내야 하는 노드로 연결되지 않았습니다');
        }
      }
      if (boss.kind !== 'boss') continue;
      const b = bundle.bosses[boss.bossId];
      if (b === undefined) continue;
      for (const t of b.templateIds) {
        if (!chapterQuizTemplates.has(t)) {
          error(`${b.id} templateIds`, `보스 문항이 이 챕터의 퀴즈 노드에 없습니다: ${t}`);
        }
      }
      for (const n of chapter.nodes) {
        if (n.kind === 'mission' && n.missionId === b.finisherMissionId) {
          error(`${n.id} missionId`, '필살기 미션은 보스 전용이어야 합니다');
        }
      }
    }

    for (const n of chapter.nodes) {
      if (n.kind === 'quiz' && new Set(n.templateIds).size < n.setSize) {
        error(`${n.id} templateIds`, `고유 템플릿 수가 setSize(${n.setSize})보다 적습니다`);
      }
    }
  }

  // Review items per concept.
  for (const chapter of bundle.chapters) {
    for (const concept of chapter.concepts) {
      let count = 0;
      for (const id of Object.keys(bundle.templates).sort()) {
        if (quizTemplates.has(id) && bundle.templates[id]?.concepts.includes(concept.id)) count++;
      }
      if (count < CHAPTER_MINIMUMS.reviewItemsPerConcept) {
        error(
          concept.id,
          `복습 문항이 부족합니다: ${concept.id} (${count}개, 최소 ${CHAPTER_MINIMUMS.reviewItemsPerConcept}개)`,
        );
      }
    }
  }

  // Orphans.
  for (const id of Object.keys(bundle.templates).sort()) {
    if (!quizTemplates.has(id) && !bossTemplates.has(id)) warn(id, '어느 퀴즈 노드나 보스도 쓰지 않는 템플릿입니다');
  }
  const finishers = new Set(Object.values(bundle.bosses).map((b) => b.finisherMissionId));
  for (const id of Object.keys(bundle.missions).sort()) {
    if (!missionNodeIds.has(id) && !finishers.has(id)) warn(id, '어느 미션 노드나 보스도 쓰지 않는 미션입니다');
  }

  // Markdown the game does not draw, in every field it shows.
  const drawable = (where: string, md: string): void => {
    for (const hit of findRawHtml(md)) error(where, `${hit.line}행: HTML을 쓸 수 없습니다 (${hit.html})`);
    for (const line of findTables(md)) error(where, `${line}행: 표를 쓸 수 없습니다. 목록으로 바꾸십시오`);
    for (const line of findLooseMarks(md)) error(where, `${line}행: \`**\`가 글자로 보입니다. 조사까지 감싸거나 굵은 글씨를 빼십시오`);
  };
  for (const chapter of bundle.chapters) {
    for (const n of chapter.nodes) if (n.kind === 'lesson') drawable(`${n.id} body`, n.body);
  }
  for (const id of Object.keys(bundle.missions).sort()) {
    const m = bundle.missions[id];
    if (m === undefined) continue;
    drawable(`${id} prompt`, m.prompt);
    m.hints.forEach((h, i) => drawable(`${id} hints.${i}`, h));
  }
  for (const id of Object.keys(bundle.templates).sort()) {
    bundle.templates[id]?.variants.forEach((v, i) => {
      drawable(`${id} variants.${i}.prompt`, v.prompt);
      drawable(`${id} variants.${i}.explain`, v.explain);
    });
  }

  // §8.2 minimums.
  const M = CHAPTER_MINIMUMS;
  for (const chapter of bundle.chapters) {
    if (drafts.has(chapter.id)) continue;
    checkPrologue(chapter, error);
    checkEpilogue(chapter, error);
    const min = (where: string, message: string): void => error(where, MIN_PREFIX + message);
    const lessons = chapter.nodes.filter((n) => n.kind === 'lesson');
    if (lessons.length < M.lessonsMin) min(chapter.id, `레슨은 ${M.lessonsMin}개 이상이어야 합니다 (${lessons.length}개)`);
    if (lessons.length > M.lessonsMax) {
      warn(chapter.id, `${MIN_PREFIX}레슨은 ${M.lessonsMax}개 이하를 권장합니다 (${lessons.length}개)`);
    }
    for (const n of lessons) {
      if (n.kind === 'lesson' && proseLength(n.body) > M.lessonProseMax) {
        min(`${n.id} body`, `레슨 본문은 ${M.lessonProseMax}자 이하여야 합니다 (${proseLength(n.body)}자)`);
      }
    }
    const quizzes = chapter.nodes.filter((n) => n.kind === 'quiz');
    if (quizzes.length < M.quizNodesMin) {
      min(chapter.id, `퀴즈 노드는 ${M.quizNodesMin}개 이상이어야 합니다 (${quizzes.length}개)`);
    }
    for (const n of quizzes) {
      if (n.kind !== 'quiz') continue;
      const unique = [...new Set(n.templateIds)];
      if (unique.length < M.poolMin) {
        min(`${n.id} templateIds`, `퀴즈 노드의 템플릿은 ${M.poolMin}개 이상이어야 합니다 (${unique.length}개)`);
      }
      const present = new Set(unique.map((id) => bundle.templates[id]?.type));
      const lacking = TYPES.filter((t) => !present.has(t));
      if (lacking.length > 0) {
        min(`${n.id} templateIds`, `퀴즈 노드에 없는 문항 종류가 있습니다: ${lacking.join(', ')}`);
      }
    }
    const missions = chapter.nodes.filter((n) => n.kind === 'mission');
    if (missions.length < M.missionNodesMin) {
      min(chapter.id, `미션 노드는 ${M.missionNodesMin}개 이상이어야 합니다 (${missions.length}개)`);
    }
    const bosses = chapter.nodes.filter((n) => n.kind === 'boss');
    if (bosses.length !== M.bossNodes) {
      min(chapter.id, `보스 노드는 정확히 ${M.bossNodes}개여야 합니다 (${bosses.length}개)`);
    }
  }

  return issues;
}
