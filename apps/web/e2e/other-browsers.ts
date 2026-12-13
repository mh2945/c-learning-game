// Plays the parts of the game that lean on the browser (the compiler, the editor's keys, the stage, the save)
// in Firefox or Safari, which Playwright can only drive in builds of its own. This speaks WebDriver to the
// browser that is installed. Run by .github/workflows/browsers.yml against the e2e build:
//   node e2e/other-browsers.ts <firefox|safari> <address of the game> <folder for the pictures>
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import type { CodeRunner, NodeId, RunResponse, RunnerHealth } from '@clg/core';
import { COMPILER_TIMEOUT_MS, SAVE_KEY, doneSave, loadBundle, type DebugWindow } from './helpers.ts';

const BROWSERS = {
  firefox: {
    driver: ['geckodriver', '--port', '4444'],
    capabilities: { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-headless'] } },
    selectAll: '\uE009', // Control
  },
  safari: {
    driver: ['safaridriver', '-p', '4444'],
    capabilities: { browserName: 'safari' },
    selectAll: '\uE03D', // Command
  },
} as const;
const ENTER = '\uE007';
/** The key under which WebDriver hands over a page element. */
const ELEMENT = 'element-6066-11e4-a52e-4f735466cecf';
type ElementRef = { [ELEMENT]: string };
type RunnerWindow = { __clg: { runner: CodeRunner } };
type ErrorWindow = { __errors: string[] };

const [, , name, address, out] = process.argv;
if ((name !== 'firefox' && name !== 'safari') || address === undefined || out === undefined) {
  throw new Error('usage: node e2e/other-browsers.ts <firefox|safari> <address> <out>');
}
const browser = BROWSERS[name];
const bundle = loadBundle();
mkdirSync(out, { recursive: true });

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function call<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const response = await fetch(`http://127.0.0.1:4444${path}`, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }),
  });
  const { value } = (await response.json()) as { value: T & { error?: string; message?: string } };
  if (!response.ok) throw new Error(`${method} ${path}: ${value.error}: ${value.message}`);
  return value;
}

let session = '';
const inSession = <T>(path: string, body: unknown = {}): Promise<T> => call('POST', `${session}${path}`, body);

/** Calls `fn` in the page with `args` and waits for what it resolves to. */
async function inPage<A extends unknown[], R>(fn: (...args: A) => R | Promise<R>, ...args: A): Promise<R> {
  const script = `const done = arguments[arguments.length - 1];
    Promise.resolve().then(() => (${fn.toString()})(...Array.prototype.slice.call(arguments, 0, -1)))
      .then((ok) => done({ ok }), (err) => done({ error: String(err) + '\\n' + ((err && err.stack) || '') }));`;
  const result = await inSession<{ ok?: R; error?: string }>('/execute/async', { script, args });
  if (result.error !== undefined) throw new Error(`in the page: ${result.error}`);
  return result.ok as R;
}

async function until<T>(what: string, look: () => Promise<T | null | false>, limitMs = 20_000): Promise<T> {
  const start = Date.now();
  for (;;) {
    const found = await look();
    if (found !== null && found !== false) return found;
    if (Date.now() - start > limitMs) throw new Error(`waited ${limitMs / 1000} s for ${what}`);
    await sleep(100);
  }
}

const element = (what: string, css: string): Promise<string> =>
  until(what, async () => (await inPage((q) => document.querySelector(q) as unknown as ElementRef | null, css))?.[ELEMENT] ?? null);
const button = (label: string): Promise<string> =>
  until(`the button ${label}`, async () => {
    const found = await inPage(
      (text) =>
        ([...document.querySelectorAll('button')].find((b) => {
          const named = document.getElementById(b.getAttribute('aria-labelledby') ?? '');
          const label = b.getAttribute('aria-label') ?? (named ?? b).textContent ?? '';
          return label.trim() === text && b.getAttribute('aria-disabled') !== 'true' && !b.disabled;
        }) ?? null) as unknown as ElementRef | null,
      label,
    );
    return found?.[ELEMENT] ?? null;
  });
const click = (id: string): Promise<void> => inSession(`/element/${id}/click`);
const type = (id: string, text: string): Promise<void> => inSession(`/element/${id}/value`, { text });
const press = async (label: string): Promise<void> => click(await button(label));
const textOf = (css: string): Promise<string> => inPage((q) => document.querySelector(q)?.textContent ?? '', css);

async function picture(label: string): Promise<void> {
  writeFileSync(`${out}/${name}-${label}.png`, Buffer.from(await call<string>('GET', `${session}/screenshot`), 'base64'));
}

const failures: string[] = [];
async function step(what: string, run: () => Promise<string | void>): Promise<void> {
  const start = Date.now();
  try {
    const note = await run();
    console.log(`ok    ${what} (${((Date.now() - start) / 1000).toFixed(1)} s)${note ? ` - ${note}` : ''}`);
  } catch (err) {
    failures.push(what);
    console.log(`FAIL  ${what}: ${err instanceof Error ? err.message : String(err)}`);
    await picture(`failed-${failures.length}`).catch(() => undefined);
  }
}
function expectThat(holds: boolean, what: string): void {
  if (!holds) throw new Error(what);
}

const openNode = async (nodeId: NodeId): Promise<void> => {
  expectThat(await inPage((id) => (window as unknown as DebugWindow).__clg.store.openNode(id), nodeId), `${nodeId} did not open`);
};
const go = (screen: 'map' | 'character' | 'review'): Promise<void> =>
  inPage((target) => (window as unknown as DebugWindow).__clg.store.go({ name: target as 'map' }), screen);
/** Nothing may stand wider than the window. */
const expectNoSideways = async (): Promise<void> => {
  const [page, view] = await inPage(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expectThat((page ?? 0) <= (view ?? 0), `the page is ${page}px wide in a window of ${view}px`);
};
const open = async (): Promise<void> => {
  await inSession('/url', { url: address });
  await inPage(() => {
    const kept: string[] = ((window as unknown as ErrorWindow).__errors = []);
    window.addEventListener('error', (e) => kept.push(`error: ${e.message}`));
    window.addEventListener('unhandledrejection', (e) => kept.push(`rejection: ${String(e.reason)}`));
    const log = console.error.bind(console);
    console.error = (...args: unknown[]) => {
      kept.push(args.map(String).join(' '));
      log(...args);
    };
  });
};

const [command, ...driverArgs] = browser.driver;
const driver = spawn(command, driverArgs, { stdio: ['ignore', 'ignore', 'inherit'] });
try {
  await until('the driver', () => call<unknown>('GET', '/status').then(() => true, () => false));
  const made = await call<{ sessionId: string; capabilities: { browserVersion: string } }>('POST', '/session', {
    capabilities: { alwaysMatch: browser.capabilities },
  });
  session = `/session/${made.sessionId}`;
  console.log(`${name} ${made.capabilities.browserVersion}`);
  await inSession('/timeouts', { script: 120_000, pageLoad: 60_000 });
  await inSession('/window/rect', { width: 1280, height: 900 });
  // A Safari that can draw on no canvas, not even on an empty page, says nothing about the game. GitHub's Macs
  // with Apple chips gave us such ones (2026-12-13), and every picture in the game was missing.
  await inSession('/url', { url: 'about:blank' });
  const drawn = await inPage(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 8;
    const ctx = canvas.getContext('2d');
    if (ctx === null) return 'no 2D context';
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(0, 0, 8, 8);
    return [...ctx.getImageData(4, 4, 1, 1).data].join(',');
  }).catch((err: unknown) => String(err));
  expectThat(drawn === '255,0,0,255', `this ${name} cannot draw, whatever the page; try another machine (${drawn})`);
  await open();

  await step('the compiler downloads and starts', async () => {
    const seen = new Set<string>();
    await until(
      'a ready compiler',
      async () => {
        const [state, percent] = await inPage(() => {
          const band = document.querySelector('.compiler-band');
          return [band?.getAttribute('data-state') ?? '', band?.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow') ?? ''];
        });
        if (percent !== '' && percent !== undefined) seen.add(percent);
        expectThat(state !== 'failed', 'the compiler did not load');
        return state === 'ready';
      },
      COMPILER_TIMEOUT_MS,
    );
    const health = await inPage<[], RunnerHealth>(() => (window as unknown as RunnerWindow).__clg.runner.health());
    return `${health.compiler}; percents seen: ${[...seen].join(', ')}`;
  });
  await step('programs in C and C++ run, an endless one is stopped, a wild one is caught', async () => {
    const run = (code: string): Promise<RunResponse> =>
      inPage((source) => (window as unknown as RunnerWindow).__clg.runner.run({ code: source }), code);
    const hello = await run('#include <stdio.h>\nint main(void){printf("안녕 %d\\n", 3);return 0;}');
    expectThat(hello.results[0]?.stdout === '안녕 3\n', JSON.stringify(hello));
    const cpp = await inPage(
      (source) => (window as unknown as RunnerWindow).__clg.runner.run({ code: source, language: 'cpp' }),
      '#include <iostream>\n#include <stdexcept>\nint main() {\n  try { throw std::runtime_error("독"); }\n  catch (const std::exception& e) { std::cout << "잡음 " << e.what(); }\n  throw 1;\n}\n',
    );
    // Safari says which function a program stopped in but not where in it, so there the line stays out.
    const uncaught = name === 'safari' ? /^잡지 않은 예외: 던진 .* int입니다/ : /^잡지 않은 예외: 6번째 줄에서 던진 .* int입니다/;
    expectThat(cpp.results[0]?.stdout === '잡음 독' && uncaught.test(cpp.results[0].crashReason ?? ''), JSON.stringify(cpp));
    // The program ends in a trap, which the clean-up code of C++ must not catch: no destructor runs, and the reason stays.
    const alive = await inPage(
      (source) => (window as unknown as RunnerWindow).__clg.runner.run({ code: source, language: 'cpp' }),
      '#include <iostream>\nstruct Loud { ~Loud() { std::cout << "gone" << std::endl; } };\nint main() {\n  Loud a;\n  int *p = nullptr;\n  std::cout << "in" << std::endl;\n  std::cout << *p;\n}\n',
    );
    expectThat(alive.results[0]?.stdout === 'in\n' && /^nullptr 접근: /.test(alive.results[0].crashReason ?? ''), JSON.stringify(alive));
    const endless = await run('int main(void){for(;;){}}');
    expectThat(endless.results[0]?.outcome === 'timeout', JSON.stringify(endless));
    const wild = await run('int main(void){int a[2]={0};int i=5;return a[i];}');
    expectThat(wild.results[0]?.outcome === 'crash', JSON.stringify(wild));
    return `hello compiled in ${Math.round(hello.compile.durationMs)} ms, C++ with its files in ${Math.round(cpp.compile.durationMs)} ms`;
  });
  await step('the game sets its own fonts', async () => {
    const faces = await inPage(async () => (await document.fonts.load('12px Galmuri11')).length);
    expectThat(faces > 0, 'no Galmuri11');
    await picture('title');
  });

  await step('a save from before opens again', async () => {
    await inPage((key, value) => localStorage.setItem(key, value), SAVE_KEY, JSON.stringify(doneSave(bundle)));
    await open();
    await press('이어서 하기');
    await until('the map', async () => (await textOf('main h1')) === '지도');
    await expectNoSideways();
    await picture('map');
  });
  await step('lessons, the character and the review fit the window', async () => {
    await openNode('c01-lesson-first-program');
    await sleep(300);
    await expectNoSideways();
    await picture('lesson');
    for (const screen of ['character', 'review'] as const) {
      await go(screen);
      await sleep(300);
      await expectNoSideways();
      await picture(screen);
    }
  });
  await step('a program typed on the keyboard runs', async () => {
    await openNode('c01-mission-intro');
    await button('실행하기');
    const editor = await element('the editor', '.cm-content');
    await click(editor);
    await inSession('/actions', {
      actions: [
        {
          type: 'key',
          id: 'keys',
          actions: [
            { type: 'keyDown', value: browser.selectAll },
            { type: 'keyDown', value: 'a' },
            { type: 'keyUp', value: 'a' },
            { type: 'keyUp', value: browser.selectAll },
          ],
        },
      ],
    });
    await type(editor, `#include <stdio.h>${ENTER}int main(void){printf("typed %d", 6*7);return 0;}`);
    const lines = await inPage(() => [...document.querySelectorAll('.cm-line')].map((line) => line.textContent ?? ''));
    // Safari leaves an empty line at the end when keys replace the whole program. It changes nothing for clang.
    expectThat(lines.join('\n').trimEnd() === '#include <stdio.h>\nint main(void){printf("typed %d", 6*7);return 0;}', JSON.stringify(lines));
    await press('실행하기');
    await until('its output', async () => (await textOf('.run-output')).includes('typed 42'));
    await expectNoSideways();
    await picture('mission');
  });
  await step('the battle draws, asks, and takes a blow', async () => {
    await openNode('c06-boss-node');
    await button('기본 공격');
    await sleep(500);
    const colours = await inPage(() => {
      const canvas = document.querySelector<HTMLCanvasElement>('.battle-stage__screen canvas');
      if (canvas === null) return -1;
      const copy = document.createElement('canvas');
      copy.width = canvas.width;
      copy.height = canvas.height;
      const ctx = copy.getContext('2d');
      if (ctx === null) return -2;
      ctx.drawImage(canvas, 0, 0);
      return new Set(new Uint32Array(ctx.getImageData(0, 0, copy.width, copy.height).data.buffer)).size;
    });
    expectThat(colours > 20, `${colours} colours on the stage`);
    const frames = await inPage(
      () =>
        new Promise<{ perSecond: number; longest: number }>((resolve) => {
          const times: number[] = [];
          const tick = (now: number): void => {
            times.push(now);
            const first = times[0] ?? now;
            if (now - first < 2000) requestAnimationFrame(tick);
            else {
              const gaps = times.slice(1).map((t, i) => t - (times[i] ?? t));
              resolve({ perSecond: Math.round((1000 * gaps.length) / (now - first)), longest: Math.round(Math.max(...gaps)) });
            }
          };
          requestAnimationFrame(tick);
        }),
    );
    await expectNoSideways();
    await picture('battle');

    const boss = await textOf('.battle-hud--boss .battle-hud__num');
    await press('기본 공격');
    const asked = await until('a question', () =>
      inPage(() => {
        const q = document.querySelector<HTMLElement>('[data-template-id]');
        return q === null ? null : { id: q.dataset.templateId ?? '', variant: Number(q.dataset.variantIndex) };
      }),
    );
    const variant = bundle.templates[asked.id]?.variants[asked.variant];
    if (variant === undefined) throw new Error(`no question ${JSON.stringify(asked)}`);
    if (variant.type === 'mcq' || variant.type === 'fill-blank') {
      await click(await element('the answer', `[data-original-index="${variant.answer}"]`));
    } else if (variant.type === 'predict-output') {
      const lines = variant.expected.replace(/\n+$/, '').replaceAll('\n', ENTER);
      await type(await element('the output box', '[data-template-id] textarea, [data-template-id] input'), lines);
      await press('답하기');
    } else {
      await press(`${variant.bugLine}행`);
      await press('이 줄이 틀렸습니다');
    }
    await sleep(350);
    await picture('blow');
    const result = await element('the result', '[data-result]').then(() => inPage(() => document.querySelector('[data-result]')?.getAttribute('data-result')));
    expectThat(result === 'right', `the right answer of ${asked.id} counted as ${result}`);
    const after = await until('the blow to land', async () => {
      const now = await textOf('.battle-hud--boss .battle-hud__num');
      return now !== boss && now;
    });
    return `${frames.perSecond} frames a second, longest ${frames.longest} ms; the boss ${boss} -> ${after}`;
  });
  await step('a narrow window', async () => {
    await inSession('/window/rect', { width: 600, height: 900 });
    await sleep(500);
    await expectNoSideways();
    await picture('narrow');
  });
  await step('nothing complained', async () => {
    const errors = await inPage(() => (window as unknown as ErrorWindow).__errors);
    expectThat(errors.length === 0, errors.join('\n'));
  });
} finally {
  if (session !== '') await call('DELETE', session).catch(() => undefined);
  driver.kill();
}
console.log(failures.length === 0 ? `${name}: everything passed` : `${name}: ${failures.length} failed`);
process.exit(failures.length === 0 ? 0 : 1);
