import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { loadContent } from '@clg/content';
import {
  allNodes,
  contentBundleSchema,
  fixedClock,
  newSave,
  type ContentBundle,
  type MapNode,
  type MissionId,
  type NodeId,
  type SaveData,
} from '@clg/core';
import { expect, type Locator, type Page } from '@playwright/test';

/** How long the compiler may take to load (the runner's own browser health limit is 60 s). */
export const COMPILER_TIMEOUT_MS = 90_000;
/** How long a submit or a cast may take: a compile, the tests, and the deadline the runner keeps. */
export const RUN_TIMEOUT_MS = 60_000;

/** The content bundle the app is built with (`npm run e2e` rebuilds it first), checked by the core schema. */
export function loadBundle(): ContentBundle {
  const path = createRequire(import.meta.url).resolve('@clg/content/bundle.json');
  return contentBundleSchema.parse(JSON.parse(readFileSync(path, 'utf8')));
}

/** The bundle's node with this id; a test that names a missing node is wrong, so it throws. */
export function nodeOf(bundle: ContentBundle, nodeId: NodeId): MapNode {
  const node = allNodes(bundle).find((n) => n.id === nodeId);
  if (node === undefined) throw new Error(`the bundle has no node ${nodeId}`);
  return node;
}

/** `text` as a regular expression that matches it literally. */
export const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A node's button on the map: its accessible name is `${title}, ${kind}, ${status}`. */
export function mapNodeButton(page: Page, bundle: ContentBundle, nodeId: NodeId): Locator {
  const { title } = nodeOf(bundle, nodeId);
  return page.getByRole('button', { name: new RegExp(`^${escapeRegExp(title)}, `) });
}

/** The screen title (the top bar's `<h1>`). */
export function screenTitle(page: Page): Locator {
  return page.getByRole('main').getByRole('heading', { level: 1 });
}

/** On the map: selects the node, presses "시작하기" in its detail and waits for the node's screen. */
export async function openFromMap(page: Page, bundle: ContentBundle, nodeId: NodeId): Promise<void> {
  const node = nodeOf(bundle, nodeId);
  await expect(screenTitle(page)).toHaveText('지도');
  await mapNodeButton(page, bundle, nodeId).click();
  await page.getByRole('complementary', { name: '노드 상세' }).getByRole('button', { name: '시작하기', exact: true }).click();
  await expect(screenTitle(page)).toHaveText(node.title);
}

/**
 * A C string literal's body for `text`. Backslash, quote, line feed and tab get their short escapes;
 * `?` is escaped so that no `??x` trigraph forms (C11 has trigraphs on); any other control character
 * becomes a three-digit octal escape, which cannot run into the character after it.
 */
function cStringBody(text: string): string {
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (ch === '\\') out += '\\\\';
    else if (ch === '"') out += '\\"';
    else if (ch === '?') out += '\\?';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\t') out += '\\t';
    else if (code < 0x20 || code === 0x7f) out += `\\${code.toString(8).padStart(3, '0')}`;
    else out += ch;
  }
  return out;
}

/**
 * A warning-free C program that prints `expected` exactly. It uses `fputs`, so `%` needs no escape.
 */
export function programPrinting(expected: string): string {
  return `#include <stdio.h>\nint main(void) {\n  fputs("${cStringBody(expected)}", stdout);\n  return 0;\n}`;
}

/** Replaces everything in the code editor (`.cm-content`) with `code`, as one input. */
export async function writeProgram(page: Page, code: string): Promise<void> {
  const editor = page.locator('.cm-content');
  await editor.focus();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText(code);
}

/** The mission's model solution, from its source: the bundle the game ships leaves it out. */
export function solutionOf(missionId: MissionId): string {
  const chapters = fileURLToPath(new URL('../../../packages/content/chapters', import.meta.url));
  const solution = loadContent(chapters).content.missions[missionId]?.value.solution;
  if (solution === undefined) throw new Error(`the content has no mission ${missionId}`);
  return solution;
}

/**
 * Waits for `button` ("제출하기" or "시전하기") to become enabled (the compiler is ready), writes the mission's
 * model solution and presses the button.
 */
export async function solveMission(page: Page, missionId: MissionId, button: '제출하기' | '시전하기'): Promise<void> {
  const action = page.getByRole('button', { name: button, exact: true });
  await expect(action).toBeEnabled({ timeout: COMPILER_TIMEOUT_MS });
  await writeProgram(page, solutionOf(missionId));
  await action.click();
}

/**
 * Answers the question on screen (the one not answered yet) correctly, from the bundle: the template and
 * variant come from `data-template-id` and `data-variant-index`. Returns the answered question, once it
 * shows that the answer was right.
 */
export async function answerQuestion(page: Page, bundle: ContentBundle): Promise<Locator> {
  const open = page.locator('[data-template-id]').filter({ hasNot: page.locator('[data-result]') });
  await expect(open).toHaveCount(1);
  const templateId = await open.getAttribute('data-template-id');
  const variantIndex = await open.getAttribute('data-variant-index');
  const template =
    templateId !== null && Object.hasOwn(bundle.templates, templateId) ? bundle.templates[templateId] : undefined;
  const variant = variantIndex === null ? undefined : template?.variants[Number(variantIndex)];
  if (variant === undefined) throw new Error(`the bundle has no variant ${variantIndex} of template ${templateId}`);

  switch (variant.type) {
    case 'mcq':
    case 'fill-blank':
      await open.locator(`[data-original-index="${variant.answer}"]`).click();
      break;
    case 'predict-output':
      await open.getByRole('textbox', { name: '출력', exact: true }).fill(variant.expected.replace(/\n+$/, ''));
      await open.getByRole('button', { name: '답하기', exact: true }).click();
      break;
    case 'find-bug':
      await open.getByRole('button', { name: `${variant.bugLine}행`, exact: true }).click();
      await open.getByRole('button', { name: '이 줄이 틀렸습니다', exact: true }).click();
      break;
  }

  const answered = page.locator('[data-template-id]').filter({ has: page.locator('[data-result]') });
  await expect(answered.locator('[data-result]')).toHaveAttribute('data-result', 'right');
  return answered;
}

/** Answers the question on screen correctly, then goes on with "다음" (or, in a battle, "전투로"). */
export async function answerCurrentQuestion(page: Page, bundle: ContentBundle): Promise<void> {
  const answered = await answerQuestion(page, bundle);
  await answered.getByRole('button', { name: /^(다음|전투로)$/ }).click();
}

/** What the e2e build puts on `window` (debug-handle.ts), as far as the tests use it. */
export type DebugWindow = { __clg: { store: { openNode(nodeId: string): boolean; go(screen: { name: 'map' }): void } } };

export const SAVE_KEY = 'clg:save';
/** As long as a name may be, every letter a wide one. */
const LONGEST_NAME = '가나다라마바사아자차카타파하거너더러머버';

/** A save that has done everything, so any boss can be fought. */
export function doneSave(bundle: ContentBundle): SaveData {
  const save = newSave(LONGEST_NAME, 'mudang', fixedClock('2026-12-07T09:00:00'));
  return {
    ...save,
    progress: {
      ...save.progress,
      completedNodes: allNodes(bundle).map((n) => n.id),
      seenPrologues: bundle.chapters.map((c) => c.id),
    },
  };
}

/** Loads a save that has done everything and opens `bossNode`'s battle. The result opens it again, from any screen. */
export async function openDoneBoss(page: Page, bundle: ContentBundle, bossNode: NodeId): Promise<() => Promise<boolean>> {
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [SAVE_KEY, JSON.stringify(doneSave(bundle))] as const);
  await page.goto('/');
  await page.getByRole('button', { name: '이어서 하기', exact: true }).click();
  const open = (): Promise<boolean> =>
    page.evaluate((nodeId) => (window as unknown as DebugWindow).__clg.store.openNode(nodeId), bossNode);
  expect(await open()).toBe(true);
  await expect(screenTitle(page)).toHaveText(nodeOf(bundle, bossNode).title);
  return open;
}

/** The stage is 180 rows tall; the tallest boss's head is at row 112 of them (STAGE_LAYOUT's ground 150 - 38). */
const STAGE_HEIGHT = 180;
const HEAD_ROW = 112;

/**
 * At `size`, the two HUD plates stay whole and apart on the stage, however narrow, and the boss plate does not
 * cover the boss: its bottom edge stays above the boss's head line (row HEAD_ROW of the canvas).
 */
export async function expectClearHud(page: Page, size: { width: number; height: number }): Promise<void> {
  await page.setViewportSize(size);
  const at = `${size.width}x${size.height}`;
  const heroBox = await page.locator('.battle-hud--hero').boundingBox();
  const bossBox = await page.locator('.battle-hud--boss').boundingBox();
  if (heroBox === null || bossBox === null) throw new Error('a HUD plate has no box');
  const apart =
    heroBox.x + heroBox.width <= bossBox.x ||
    bossBox.x + bossBox.width <= heroBox.x ||
    heroBox.y + heroBox.height <= bossBox.y ||
    bossBox.y + bossBox.height <= heroBox.y;
  expect(apart, `the HUD plates overlap at ${at}: ${JSON.stringify({ heroBox, bossBox })}`).toBe(true);
  const screenBox = await page.locator('.battle-stage__screen').boundingBox();
  if (screenBox === null) throw new Error('the stage has no box');
  for (const box of [heroBox, bossBox]) {
    const inside = box.x >= screenBox.x && box.x + box.width <= screenBox.x + screenBox.width;
    expect(inside, `a HUD plate is cut off at ${at}: ${JSON.stringify({ screenBox, box })}`).toBe(true);
  }
  const canvasBox = await page.locator('.battle-stage__canvas').boundingBox();
  if (canvasBox === null) throw new Error('the stage canvas has no box');
  const headLine = canvasBox.y + (canvasBox.height * HEAD_ROW) / STAGE_HEIGHT;
  expect(
    bossBox.y + bossBox.height,
    `the boss plate covers the boss at ${at}: ${JSON.stringify({ canvasBox, bossBox, headLine })}`,
  ).toBeLessThanOrEqual(headLine);
}

/** The question on screen shows its code whole: nothing of it is cut off at the plate's right edge. */
export async function expectWholeCode(page: Page): Promise<void> {
  const code = page.locator('.question__code, .question__lines');
  if ((await code.count()) === 0) return;
  // The first code on a page is drawn in a wider fallback face until its own arrives.
  await page.evaluate(() => document.fonts.ready);
  const { shown, needed } = await code.evaluate((el) => ({ shown: el.clientWidth, needed: el.scrollWidth }));
  expect(needed, 'the question cuts its code off').toBeLessThanOrEqual(shown);
}
