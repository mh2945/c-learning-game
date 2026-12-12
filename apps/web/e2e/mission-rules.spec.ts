import { allNodes, fixedClock, newSave, type NodeId } from '@clg/core';
import { expect, test, type Page } from '@playwright/test';
import {
  COMPILER_TIMEOUT_MS,
  RUN_TIMEOUT_MS,
  answerCurrentQuestion,
  loadBundle,
  openFromMap,
  programPrinting,
  screenTitle,
  solutionOf,
  writeProgram,
} from './helpers.ts';

const bundle = loadBundle();
const SAVE_KEY = 'clg:save';
const MISSION = 'c01-m-radix';

/** Continues a save that has done `completedNodes` (and seen every prologue), on the map. */
async function continueWith(page: Page, completedNodes: NodeId[]): Promise<void> {
  const save = newSave('견습생', 'mudang', fixedClock('2026-12-07T09:00:00'));
  const raw = JSON.stringify({
    ...save,
    progress: { ...save.progress, completedNodes, seenPrologues: bundle.chapters.map((c) => c.id) },
  });
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE_KEY, raw] as const);
  await page.goto('/');
  await page.getByRole('button', { name: '이어서 하기', exact: true }).click();
  await expect(screenTitle(page)).toHaveText('지도');
}

test('a mission wants the way its prompt asks for, not only the right output', async ({ page }) => {
  await continueWith(page, ['c01-lesson-first-program', 'c01-quiz-print', 'c01-lesson-numbers', 'c01-quiz-numbers']);
  await openFromMap(page, bundle, 'c01-mission-radix');

  const submit = page.getByRole('button', { name: '제출하기', exact: true });
  const grading = page.getByRole('region', { name: '채점 결과' });
  await expect(submit).toBeEnabled({ timeout: COMPILER_TIMEOUT_MS });
  await writeProgram(page, programPrinting(bundle.missions[MISSION]?.tests[0]?.expected ?? ''));
  await submit.click();
  await expect(grading).toContainText('테스트 1개 중 1개를 통과했습니다. 지키지 않은 조건이 1개 있습니다.', { timeout: RUN_TIMEOUT_MS });
  await expect(grading).not.toContainText('미션 완료');

  await writeProgram(page, solutionOf(MISSION));
  await submit.click();
  await expect(grading).toContainText('미션 완료', { timeout: RUN_TIMEOUT_MS });
});

test('a program that leaves its array stops, and the result says where', async ({ page }) => {
  await continueWith(page, ['c01-lesson-first-program', 'c01-quiz-print', 'c01-lesson-numbers', 'c01-quiz-numbers']);
  await openFromMap(page, bundle, 'c01-mission-radix');

  const submit = page.getByRole('button', { name: '제출하기', exact: true });
  await expect(submit).toBeEnabled({ timeout: COMPILER_TIMEOUT_MS });
  await writeProgram(
    page,
    '#include <stdio.h>\nint main(void) {\n  int a[3] = {1, 2, 3};\n  for (int i = 0; i <= 3; i++)\n    printf("%d ", a[i]);\n  return 0;\n}',
  );
  const reason =
    '배열 범위 초과: 5번째 줄에서 칸이 3개인 배열의 범위를 벗어났습니다. 인덱스가 3인데, 쓸 수 있는 인덱스는 0부터 2까지입니다.';
  await submit.click();
  await expect(page.getByRole('region', { name: '채점 결과' })).toContainText(reason, { timeout: RUN_TIMEOUT_MS });

  // A plain run also shows how far the program got.
  await page.getByRole('button', { name: '실행하기', exact: true }).click();
  const plate = page.getByRole('region', { name: '실행 결과' });
  await expect(plate).toContainText(reason, { timeout: RUN_TIMEOUT_MS });
  await expect(plate).toContainText('1 2 3');

  // Inside a library function only the memory checker sees it, and finds the line in this engine's stack trace.
  await writeProgram(
    page,
    '#include <stdio.h>\n#include <string.h>\nint main(void) {\n  char name[5];\n  strcpy(name, "hello");\n  puts(name);\n  return 0;\n}',
  );
  await page.getByRole('button', { name: '실행하기', exact: true }).click();
  await expect(plate).toContainText(
    '배열 범위 초과: 5번째 줄에서 strcpy 함수가 6바이트를 쓰려 했는데, 쓸 수 있는 자리는 5바이트입니다.',
    { timeout: RUN_TIMEOUT_MS },
  );
});

test('a finisher with the right output but a broken rule is held: nothing lost, the reason under the editor', async ({ page }) => {
  const node = allNodes(bundle).find((n) => n.id === 'c02-boss-node');
  if (node?.kind !== 'boss') throw new Error('no c02 boss node');
  const boss = bundle.bosses[node.bossId];
  const finisherMission = bundle.missions[boss?.finisherMissionId ?? ''];
  if (boss === undefined || finisherMission === undefined) throw new Error('no c02 boss or finisher');
  await continueWith(page, allNodes(bundle).map((n) => n.id));
  await page.evaluate((id) => {
    (window as unknown as { __clg: { store: { openNode(nodeId: string): boolean } } }).__clg.store.openNode(id);
  }, node.id);

  const attack = page.getByRole('button', { name: '기본 공격', exact: true });
  const finisher = page.getByRole('button', { name: '필살기', exact: true });
  for (let i = 0; i < 2; i++) {
    await attack.click();
    await answerCurrentQuestion(page, bundle);
  }
  await expect(finisher).toBeEnabled({ timeout: COMPILER_TIMEOUT_MS });
  await finisher.click();
  const health = page.getByRole('meter', { name: '견습생 체력' });
  const before = await health.getAttribute('aria-valuenow');
  await writeProgram(page, programPrinting(finisherMission.tests[0]?.expected ?? ''));
  await page.getByRole('button', { name: '시전하기', exact: true }).click();

  const grading = page.getByRole('region', { name: '채점 결과' });
  await expect(grading).toContainText('지키지 않은 조건이 2개 있습니다.', { timeout: RUN_TIMEOUT_MS });
  await expect(page.getByText('출력은 맞지만 지키지 않은 조건이 있어 시전하지 않았습니다.')).toBeVisible();
  await expect(health).toHaveAttribute('aria-valuenow', before ?? '');
  // The grading comes under the step page, so the editor keeps the width its code needs.
  const panel = await page.locator('.battle-side').boundingBox();
  const results = await grading.boundingBox();
  if (panel === null || results === null) throw new Error('a page has no box');
  expect(results.y).toBeGreaterThanOrEqual(panel.y + panel.height);

  await writeProgram(page, solutionOf(finisherMission.id));
  await page.getByRole('button', { name: '시전하기', exact: true }).click();
  await expect(page.getByText(/^필살기가 적중했습니다/)).toBeVisible({ timeout: RUN_TIMEOUT_MS });
});
