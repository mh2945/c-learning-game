import { prologueScenes } from '@clg/core';
import { expect, test, type Page } from '@playwright/test';
import {
  COMPILER_TIMEOUT_MS,
  RUN_TIMEOUT_MS,
  answerCurrentQuestion,
  answerQuestion,
  escapeRegExp,
  loadBundle,
  mapNodeButton,
  nodeOf,
  openFromMap,
  screenTitle,
  solveMission,
} from './helpers.ts';

const bundle = loadBundle();
const SAVE_KEY = 'clg:save';
/** 50 (quiz) + 35 (mission, clean) + 50 + 35 + 100 (boss). */
const CHAPTER_ONE_XP = 270;
const MAX_TURNS = 20;
/** The stage is 180 rows tall; the tallest boss's head is at row 112 of them (STAGE_LAYOUT's ground 150 - 38). */
const STAGE_HEIGHT = 180;
const HEAD_ROW = 112;

/** The level-up dialog for `level`: checked, then closed with 계속하기. */
async function continueAfterLevelUp(page: Page, level: number): Promise<void> {
  const dialog = page.getByRole('dialog', { name: new RegExp(`이제 레벨 ${level}입니다\\.$`) });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: '계속하기', exact: true }).click();
  await expect(dialog).toBeHidden();
}

/** Opens a node: the screen may already show it (a lesson goes on to its quiz); otherwise via the map. */
async function reach(page: Page, nodeId: string): Promise<void> {
  const { title } = nodeOf(bundle, nodeId);
  const heading = screenTitle(page);
  await expect(heading).toHaveText(new RegExp(`^(지도|${escapeRegExp(title)})$`));
  if ((await heading.textContent()) !== title) await openFromMap(page, bundle, nodeId);
}

/** A lesson read to the end, then its quiz answered right (`setSize` questions) to the result. */
async function lessonThenQuiz(page: Page, lessonId: string, quizId: string): Promise<void> {
  await openFromMap(page, bundle, lessonId);
  await page.getByRole('button', { name: /^(퀴즈로 확인하기|완료하고 지도로)$/ }).click();
  await reach(page, quizId);
  const quiz = nodeOf(bundle, quizId);
  if (quiz.kind !== 'quiz') throw new Error(`${quizId} is not a quiz`);
  for (let i = 0; i < quiz.setSize; i++) await answerCurrentQuestion(page, bundle);
  const result = page.getByRole('region', { name: '통과' });
  await expect(result).toContainText(`${quiz.setSize}문항 중 ${quiz.setSize}개를 맞혔습니다.`);
  await expect(result).toContainText(`받은 경험치: ${quiz.setSize * 10}`);
}

/**
 * A mission solved warning-free from the map or the quiz result before it, for 30 + 5. It then goes on
 * `after` the result: back to the map, or to the next node the result offers. Either way the next
 * button is the primary one, so it must hold the focus.
 */
async function cleanMission(page: Page, missionNodeId: string, after: 'map' | 'next'): Promise<void> {
  await reach(page, missionNodeId);
  const node = nodeOf(bundle, missionNodeId);
  if (node.kind !== 'mission') throw new Error(`${missionNodeId} is not a mission`);
  await solveMission(page, bundle, node.missionId, '제출하기');
  const done = page.getByRole('status').filter({ hasText: '미션 완료' });
  await expect(done).toContainText('받은 경험치: 35 (기본 30, 클린 코드 5)', { timeout: RUN_TIMEOUT_MS });
  const grading = page.getByRole('region', { name: '채점 결과' });
  const next = grading.getByRole('button', { name: /^다음: / });
  await expect(next).toHaveAttribute('data-autofocus', /.*/);
  if (after === 'next') await next.click();
  else await grading.getByRole('button', { name: '지도로', exact: true }).click();
}

test('plays chapter 1 from a new game to a review on the next day', async ({ page, context, baseURL }) => {
  // Anything the page asks of the server must succeed, nothing may leave the origin, and nothing may
  // log an error, in the page or in its workers.
  const problems: string[] = [];
  const sameOrigin = (url: string): boolean => url.startsWith(`${baseURL}/`);
  context.on('request', (request) => {
    const url = request.url();
    if (!sameOrigin(url) && !/^(?:data|blob):/.test(url)) problems.push(`left the origin: ${url}`);
  });
  page.on('requestfailed', (request) => problems.push(`failed: ${request.url()} (${request.failure()?.errorText})`));
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()}: ${response.url()}`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push(`console: ${msg.text()}`);
  });
  page.on('worker', (worker) =>
    worker.on('console', (msg) => {
      if (msg.type() === 'error') problems.push(`worker console: ${msg.text()}`);
    }),
  );
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));

  await test.step('starts a new game with no save', async () => {
    await page.clock.setFixedTime(new Date(2026, 11, 7, 9, 0));
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'C언어 비급서' })).toBeVisible();
    await expect(page.getByRole('button', { name: '이어서 하기', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: '새로 시작하기', exact: true }).click();
  });

  await test.step("names the player, reads into chapter 1's prologue, skips it and lands on the map", async () => {
    const dialog = page.getByRole('dialog', { name: '이름 정하기' });
    await dialog.getByRole('textbox', { name: '이름' }).fill('견습생');
    await dialog.getByRole('radio', { name: '무당', exact: true }).click();
    await dialog.getByRole('button', { name: '시작하기', exact: true }).click();

    const first = bundle.chapters[0];
    if (first?.prologue === undefined) throw new Error('the first chapter has no prologue');
    const scenes = prologueScenes(first.prologue, 'mudang');
    await expect(screenTitle(page)).toHaveText(first.prologue.title);
    const next = page.getByRole('button', { name: '다음', exact: true });
    await expect(next).toBeFocused();
    // Two scenes on with 다음, each shown in its turn, then the rest skipped.
    const sceneText = page.locator('.prologue [aria-live="polite"]');
    const [shown, ...rest] = scenes.slice(0, 3);
    if (shown === undefined || rest.length < 2) throw new Error('the first prologue has fewer than three scenes');
    await expect(sceneText).toContainText(shown.text);
    for (const scene of rest) {
      await next.click();
      await expect(sceneText).toContainText(scene.text);
    }
    await page.getByRole('button', { name: '건너뛰기', exact: true }).click();
    await expect(screenTitle(page)).toHaveText('지도');
    await expect(mapNodeButton(page, bundle, 'c01-lesson-first-program')).toHaveAccessibleDescription('다음');
  });

  await test.step('serves its own icon', async () => {
    const href = await page.locator('link[rel="icon"]').getAttribute('href');
    expect(href).not.toBeNull();
    const icon = await page.request.get(href ?? '');
    expect(icon.status()).toBe(200);
    expect(icon.headers()['content-type']).toContain('image/svg+xml');
  });

  await test.step('passes the first lesson and quiz to level 2', async () => {
    await lessonThenQuiz(page, 'c01-lesson-first-program', 'c01-quiz-print');
    await continueAfterLevelUp(page, 2);
  });

  await test.step('solves the first mission warning-free', async () => {
    // The result offers the mission it opened (R8a), or the map when there is none.
    await page
      .getByRole('region', { name: '통과' })
      .getByRole('button', { name: /^(미션으로|지도로)$/ })
      .click();
    await reach(page, 'c01-mission-intro');

    // Tab indents in the editor; Escape then Tab leaves it, with no time limit in between.
    const editor = page.locator('.cm-content');
    await editor.focus();
    await page.keyboard.press('Tab');
    await expect(editor).toBeFocused();
    await page.keyboard.press('Escape');
    // The one deliberate wait in this suite, and the behaviour under test: CodeMirror's own way out
    // closes 2 s after Escape, and ours must still be open after it.
    await page.waitForTimeout(2_500);
    await page.keyboard.press('Tab');
    await expect(editor).not.toBeFocused();
    expect(
      await page.evaluate(() => {
        const active = document.activeElement;
        return active !== null && active !== document.body && active.closest('.cm-editor') === null;
      }),
    ).toBe(true);
    // Back in the editor, Tab indents again.
    await editor.focus();
    await page.keyboard.press('Tab');
    await expect(editor).toBeFocused();

    await cleanMission(page, 'c01-mission-intro', 'map');
  });

  await test.step('passes the second lesson, quiz and mission', async () => {
    await lessonThenQuiz(page, 'c01-lesson-numbers', 'c01-quiz-numbers');
    // 135 experience: no new level.
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page
      .getByRole('region', { name: '통과' })
      .getByRole('button', { name: /^(미션으로|지도로)$/ })
      .click();
    // The result offers the boss next; following it needs no trip through the map.
    await cleanMission(page, 'c01-mission-radix', 'next');
  });

  await test.step('beats the boss without a wrong answer', async () => {
    const node = nodeOf(bundle, 'c01-boss-node');
    if (node.kind !== 'boss') throw new Error('c01-boss-node is not a boss');
    const boss = bundle.bosses[node.bossId];
    if (boss === undefined) throw new Error(`the bundle has no boss ${node.bossId}`);
    const attack = page.getByRole('button', { name: '기본 공격', exact: true });
    const finisher = page.getByRole('button', { name: '필살기', exact: true });
    await expect(attack).toBeVisible();
    // The win's level-up: 170 + 100 = 270 experience is level 3. With reduced motion it opens at once.
    const levelUp = page.getByRole('dialog', { name: /이제 레벨 3입니다\.$/ });
    let wonBy: 'attack' | 'finisher' | null = null;

    for (let turn = 1; turn <= MAX_TURNS && wonBy === null; turn++) {
      await expect(attack).toBeEnabled();
      if (await finisher.isEnabled()) {
        await finisher.click();
        // While casting, the two HUD plates must stay apart on the narrowed stage, even at the narrowest
        // two-column width (1024px), and the boss plate must not cover the boss: its bottom edge stays above
        // the boss's head line.
        const original = page.viewportSize();
        if (original === null) throw new Error('the page has no viewport size');
        for (const size of [
          { width: 1280, height: 800 },
          { width: 1024, height: 768 },
        ]) {
          await page.setViewportSize(size);
          await expect(page.locator('.battle[data-phase="casting"]')).toBeVisible();
          const heroBox = await page.locator('.battle-hud--hero').boundingBox();
          const bossBox = await page.locator('.battle-hud--boss').boundingBox();
          if (heroBox === null || bossBox === null) throw new Error('a HUD plate has no box');
          const apart =
            heroBox.x + heroBox.width <= bossBox.x ||
            bossBox.x + bossBox.width <= heroBox.x ||
            heroBox.y + heroBox.height <= bossBox.y ||
            bossBox.y + bossBox.height <= heroBox.y;
          expect(
            apart,
            `the HUD plates overlap at ${size.width}x${size.height}: ${JSON.stringify({ heroBox, bossBox })}`,
          ).toBe(true);
          // The boss stands from row HEAD_ROW of the 180-row canvas down (its tallest sprite, STAGE_LAYOUT's
          // ground at 150 minus 38), so the boss plate's bottom edge must be above that line on the screen.
          const canvasBox = await page.locator('.battle-stage__canvas').boundingBox();
          if (canvasBox === null) throw new Error('the stage canvas has no box');
          const headLine = canvasBox.y + (canvasBox.height * HEAD_ROW) / STAGE_HEIGHT;
          expect(
            bossBox.y + bossBox.height,
            `the boss plate covers the boss at ${size.width}x${size.height}: ${JSON.stringify({ canvasBox, bossBox, headLine })}`,
          ).toBeLessThanOrEqual(headLine);
        }
        await page.setViewportSize(original);
        await solveMission(page, bundle, boss.finisherMissionId, '시전하기');
        // The cast ends back at the choice, or in the win.
        await expect(attack.or(levelUp)).toBeVisible({ timeout: RUN_TIMEOUT_MS });
        if (await levelUp.isVisible()) wonBy = 'finisher';
      } else {
        await attack.click();
        // The boss strikes back only at a wrong answer or a failed cast, so a right answer never loses.
        await answerQuestion(page, bundle);
        if (await levelUp.isVisible()) wonBy = 'attack';
        else await page.getByRole('button', { name: '전투로', exact: true }).click();
      }
    }
    expect(wonBy, `the boss still stands after ${MAX_TURNS} turns`).not.toBeNull();

    await continueAfterLevelUp(page, 3);
    // A winning question stays open until "전투로" puts it away; the banner then takes its place.
    if (wonBy === 'attack') await page.getByRole('button', { name: '전투로', exact: true }).click();
    const victory = page.getByRole('region', { name: '전투에서 이겼습니다.' });
    await expect(victory).toContainText('받은 경험치: 100');
    await expect(victory).toContainText(`칭호: ${boss.reward.title}`);
  });

  await test.step('saves the experience', async () => {
    await page.waitForFunction(
      ([key, xp]) => {
        const raw = localStorage.getItem(key);
        return raw !== null && (JSON.parse(raw) as { player?: { totalXp?: unknown } }).player?.totalXp === xp;
      },
      [SAVE_KEY, CHAPTER_ONE_XP] as const,
    );
  });

  await test.step('keeps the progress after a reload', async () => {
    await page.reload();
    // Loaded before going on, so the next reload interrupts no download.
    await expect(page.getByText('컴파일러 준비 완료', { exact: true })).toBeVisible({ timeout: COMPILER_TIMEOUT_MS });
    const resume = page.getByRole('button', { name: '이어서 하기', exact: true });
    await expect(resume).toHaveAccessibleDescription(/레벨 3/);
    await resume.click();
    await expect(screenTitle(page)).toHaveText('지도');
    // With later chapters in the bundle, the map opens the next one and folds chapter 1 to its spine,
    // which counts every node done; opening it shows the boss node done too.
    const chapterOne = bundle.chapters.find((c) => c.nodes.some((n) => n.id === 'c01-boss-node'));
    if (chapterOne === undefined) throw new Error('no chapter holds c01-boss-node');
    const total = chapterOne.nodes.length;
    const fold = page.getByRole('button', {
      name: `${chapterOne.order}장 ${chapterOne.title} 노드 ${total}개 중 ${total}개 완료`,
      exact: true,
    });
    if (bundle.chapters.length > 1) await fold.click();
    await expect(mapNodeButton(page, bundle, 'c01-boss-node')).toHaveAccessibleName(/, 완료$/);
  });

  await test.step("opens chapter 2's prologue before its first node", async () => {
    const second = [...bundle.chapters].sort((a, b) => a.order - b.order)[1];
    const firstNode = second?.nodes[0];
    if (second?.prologue === undefined || firstNode === undefined) throw new Error('chapter 2 has no prologue or no node');
    await page.getByRole('button', { name: new RegExp(`^${second.order}장 ${escapeRegExp(second.title)} `) }).click();
    await mapNodeButton(page, bundle, firstNode.id).click();
    await page.getByRole('complementary', { name: '노드 상세' }).getByRole('button', { name: '시작하기', exact: true }).click();
    await expect(screenTitle(page)).toHaveText(second.prologue.title);
    await page.getByRole('button', { name: '건너뛰기', exact: true }).click();
    await expect(screenTitle(page)).toHaveText(firstNode.title);
  });

  await test.step('reviews the next day and keeps the streak going', async () => {
    await page.clock.setFixedTime(new Date(2026, 11, 8, 9, 0));
    await page.reload();
    await page.getByRole('button', { name: '이어서 하기', exact: true }).click();
    await expect(screenTitle(page)).toHaveText('지도');
    // Opening the map sets the new day's quest; the button counts what is left of it.
    const review = page.getByRole('button', { name: /^오늘의 복습 \(남은 \d+\)$/ });
    await expect(review).toHaveText(/^오늘의 복습 \(남은 [1-9]\d*\)$/);
    const left = Number(/\d+/.exec((await review.textContent()) ?? '')?.[0]);
    await review.click();
    await expect(screenTitle(page)).toHaveText('오늘의 복습');
    for (let i = 0; i < left; i++) await answerCurrentQuestion(page, bundle);
    // Day one already counted (the first lesson credits the streak), so the next-day review makes two.
    await expect(page.getByText('연속 학습 2일이 되었습니다.')).toBeVisible();
  });

  expect(problems).toEqual([]);
});
