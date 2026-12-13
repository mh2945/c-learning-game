import { fixedClock, newSave, parseSave, serializeSave, type SaveData } from '@clg/core';
import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { App } from '../../app/App.tsx';
import { COMPILER_TEXT } from '../../runner/CompilerProvider.tsx';
import { equipTitle, markExported, setReducedMotion } from '../../state/save-actions.ts';
import { FAKE_COMPILER, FakeRunner } from '../../test/fake-runner.ts';
import { makeTestBundle } from '../../test/fixture-bundle.ts';
import { TEST_NOW, TEST_PLAYER, renderApp } from '../../test/render.tsx';
import { formatSavedAt } from './save-file.ts';

const NOW = new Date(TEST_NOW);
const DAY_MS = 24 * 3600 * 1000;
const daysAgo = (days: number): Date => new Date(NOW.getTime() - days * DAY_MS);

const NEW_GAME_WARNING = '지금 진행도를 지우고 새로 시작합니다. 먼저 내보내기로 백업하십시오.';
const NEVER_EXPORTED = '아직 내보낸 적이 없습니다. 세이브를 내보내 백업하십시오.';

/** The menu's notice line (the compiler band has a status line of its own). */
const menuNotice = (): HTMLElement => within(screen.getByRole('navigation')).getByRole('status');

function saveFrom(daysOld: number, name = TEST_PLAYER): SaveData {
  return newSave(name, null, fixedClock(daysAgo(daysOld).toISOString()));
}

function jsonFile(text: string, name = 'save.json'): File {
  return new File([text], name, { type: 'application/json' });
}

/** jsdom has no object URLs and no downloads: record what the screen hands to an <a download>. */
function captureDownloads(): { blobs: Blob[]; names: string[] } {
  const blobs: Blob[] = [];
  const names: string[] = [];
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: (blob: Blob) => {
      blobs.push(blob);
      return `blob:test/${blobs.length}`;
    },
  });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: () => {} });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    names.push(this.download);
  });
  onTestFinished(() => {
    Reflect.deleteProperty(URL, 'createObjectURL');
    Reflect.deleteProperty(URL, 'revokeObjectURL');
  });
  return { blobs, names };
}

describe('TitleScreen', () => {
  it('names the browser tab after the game', () => {
    renderApp(<App />);
    expect(document.title).toBe('C언어 비급서');
    expect(screen.getByRole('heading', { level: 1, name: 'C언어 비급서' })).toHaveFocus();
  });

  it('shows the manual motto, the explanation and the menu heading', () => {
    renderApp(<App />);
    expect(screen.getByText('비급을 한 장씩 넘기며 C를 익힙니다')).toBeInTheDocument();
    expect(
      screen.getByText('비급은 읽기만 해서는 몸에 붙지 않습니다. 한 줄씩 직접 써 보아야 초식이 됩니다.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: '수련 고르기' })).toBeInTheDocument();
  });

  it('draws the title picture as a described image', () => {
    renderApp(<App />);
    const art = screen.getByRole('img', {
      name: '네온 도시의 어둠 앞에 비스듬히 놓인 C언어 비급서 한 권. 놋쇠 모서리를 댄 짙은 표지에서 금빛 C 글자가 빛납니다.',
    });
    expect(art).toHaveAttribute('width', '128');
    expect(art).toHaveAttribute('height', '80');
  });

  it('offers a new game first and nothing to continue when there is no save', () => {
    renderApp(<App />, { save: null });
    expect(screen.queryByRole('button', { name: '이어서 하기' })).toBeNull();
    expect(screen.getByRole('button', { name: '새로 시작하기' })).toHaveClass('btn--ink');
    expect(screen.getByRole('button', { name: '세이브 내보내기' })).toBeDisabled();
  });

  it('validates the name before creating a save', async () => {
    const { user, store } = renderApp(<App />, { save: null });
    await user.click(screen.getByRole('button', { name: '새로 시작하기' }));
    const dialog = screen.getByRole('dialog', { name: '이름 정하기' });
    const input = within(dialog).getByRole('textbox', { name: '이름' });
    const start = within(dialog).getByRole('button', { name: '시작하기' });
    expect(input).toHaveFocus();

    // The name is checked once a faction is chosen: until then the start button is inert.
    await user.click(within(dialog).getByRole('radio', { name: '무당' }));
    await user.type(input, '   ');
    await user.click(start);
    expect(within(dialog).getByText('이름을 입력하십시오')).toBeInTheDocument();
    expect(input).toHaveAccessibleDescription(/이름을 입력하십시오/);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(store.getState().save).toBeNull();

    await user.clear(input);
    await user.type(input, '가'.repeat(21));
    await user.click(start);
    expect(input).toHaveAccessibleDescription(/이름은 20자 이하여야 합니다/);
    expect(store.getState().save).toBeNull();

    await user.clear(input);
    await user.type(input, '견습생');
    await user.click(start);
    expect(store.getState().save?.player.name).toBe('견습생');
    expect(store.getState().screen).toEqual({ name: 'map' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('announces a name error submitted with Enter, again on every failed try', async () => {
    const { user, store } = renderApp(<App />, { save: null });
    await user.click(screen.getByRole('button', { name: '새로 시작하기' }));
    const dialog = screen.getByRole('dialog', { name: '이름 정하기' });
    const input = within(dialog).getByRole('textbox', { name: '이름' });

    await user.type(input, '   {Enter}');
    const first = within(dialog).getByRole('alert');
    expect(first).toHaveTextContent('이름을 입력하십시오');
    expect(input).toHaveFocus();
    expect(input).toHaveAccessibleDescription(/이름을 입력하십시오/);
    expect(input).toHaveAttribute('aria-invalid', 'true');

    // The same message again: a new alert element, so screen readers speak it again.
    await user.keyboard('{Enter}');
    const repeated = within(dialog).getByRole('alert');
    expect(repeated).toHaveTextContent('이름을 입력하십시오');
    expect(repeated).not.toBe(first);

    await user.type(input, `${'가'.repeat(21)}{Enter}`);
    expect(within(dialog).getByRole('alert')).toHaveTextContent('이름은 20자 이하여야 합니다');
    expect(input).toHaveAccessibleDescription(/이름은 20자 이하여야 합니다/);
    expect(store.getState().save).toBeNull();
  });

  it('asks before a new game replaces the save, and keeps it on cancel', async () => {
    const { user, store } = renderApp(<App />);
    const before = store.getState().save;
    const newGame = screen.getByRole('button', { name: '새로 시작하기' });
    expect(newGame).not.toHaveClass('btn--ink');

    const nameThenConfirm = async (): Promise<HTMLElement> => {
      await user.click(newGame);
      const nameDialog = screen.getByRole('dialog', { name: '이름 정하기' });
      await user.type(within(nameDialog).getByRole('textbox', { name: '이름' }), '새내기');
      await user.click(within(nameDialog).getByRole('radio', { name: '마교' }));
      await user.click(within(nameDialog).getByRole('button', { name: '시작하기' }));
      const confirm = screen.getByRole('dialog', { name: '새로 시작하기' });
      // Focus starts on 취소, so the dialog itself must say what it asks.
      expect(confirm).toHaveAccessibleDescription(NEW_GAME_WARNING);
      return confirm;
    };

    await user.click(within(await nameThenConfirm()).getByRole('button', { name: '취소' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.getState().save).toBe(before);
    expect(store.getState().screen).toEqual({ name: 'title' });
    expect(newGame).toHaveFocus();

    await user.click(within(await nameThenConfirm()).getByRole('button', { name: '새로 시작하기' }));
    expect(store.getState().save?.player.name).toBe('새내기');
    expect(store.getState().save).not.toBe(before);
    expect(store.getState().screen).toEqual({ name: 'map' });
  });

  it('continues the saved game, showing who and how far', async () => {
    const save = equipTitle(
      { ...saveFrom(0), player: { ...saveFrom(0).player, titles: ['무성객 격파자'] } },
      '무성객 격파자',
    );
    const progressed = { ...save, progress: { ...save.progress, completedNodes: ['c01-lesson-a'] } };
    const { user, store } = renderApp(<App />, { save: progressed });
    const resume = screen.getByRole('button', { name: '이어서 하기' });
    expect(resume).toHaveClass('btn--ink');
    expect(within(resume).getByText(TEST_PLAYER)).toBeInTheDocument();
    expect(within(resume).getByText('무성객 격파자')).toBeInTheDocument();
    expect(within(resume).getByText('레벨 1')).toBeInTheDocument();
    expect(within(resume).getByText('노드 5개 중 1개 완료')).toBeInTheDocument();
    expect(resume).toHaveAccessibleDescription(/견습생.*레벨 1/);

    await user.click(resume);
    expect(store.getState().screen).toEqual({ name: 'map' });
  });

  it('says when no title is equipped and no faction is chosen', () => {
    renderApp(<App />, { save: saveFrom(0) });
    expect(within(screen.getByRole('button', { name: '이어서 하기' })).getByText('칭호 없음')).toBeInTheDocument();
  });

  it('shows the faction identity title on continue when no title is worn', () => {
    const base = saveFrom(0);
    renderApp(<App />, { save: { ...base, player: { ...base.player, faction: 'sorim' } } });
    expect(within(screen.getByRole('button', { name: '이어서 하기' })).getByText('소림 속가제자')).toBeInTheDocument();
  });

  it('exports the save as a dated JSON file and clears the backup reminder', async () => {
    const downloads = captureDownloads();
    const { user, store } = renderApp(<App />, { save: saveFrom(8) });
    expect(screen.getByText(NEVER_EXPORTED)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '세이브 내보내기' }));
    expect(downloads.names).toEqual(['c-bigeupseo-2026-12-06.json']);
    const parsed = parseSave(await (downloads.blobs[0] as Blob).text());
    expect(parsed.ok).toBe(true);
    expect(parsed.ok && parsed.save.settings.lastExportAt).toBe(NOW.toISOString());
    expect(store.getState().save?.settings.lastExportAt).toBe(NOW.toISOString());
    expect(menuNotice()).toHaveTextContent('세이브를 내보냈습니다.');
    expect(screen.queryByText(NEVER_EXPORTED)).toBeNull();
  });

  it('reminds to back up a save made 8 days ago and never exported', () => {
    renderApp(<App />, { save: saveFrom(8) });
    expect(screen.getByText(NEVER_EXPORTED)).toBeInTheDocument();
  });

  it('says how many days ago the last export was once that is a week or more', () => {
    renderApp(<App />, { save: markExported(saveFrom(30), daysAgo(9)) });
    expect(screen.getByText('마지막 내보내기 9일 전')).toBeInTheDocument();
  });

  it('shows no backup reminder for a recent save', () => {
    renderApp(<App />, { save: markExported(saveFrom(30), daysAgo(6)) });
    expect(screen.queryByText(/마지막 내보내기/)).toBeNull();
    expect(screen.queryByText(NEVER_EXPORTED)).toBeNull();
  });

  it('shows why an import failed and keeps the current save', async () => {
    const { user, store } = renderApp(<App />);
    const before = store.getState().save;
    await user.upload(screen.getByLabelText('가져올 세이브 파일'), jsonFile('not json'));
    const dialog = await screen.findByRole('dialog', { name: '세이브를 가져오지 못했습니다' });
    expect(dialog).toHaveAccessibleDescription(/JSON 형식이 아닙니다.*지금 세이브는 그대로입니다\.$/);
    await user.click(within(dialog).getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.getState().save).toBe(before);
  });

  it('imports a checked save file after confirmation', async () => {
    const incoming: SaveData = { ...saveFrom(2, '수습공'), player: { ...saveFrom(2, '수습공').player, totalXp: 60 } };
    const { user, store } = renderApp(<App />);
    const before = store.getState().save;
    const fileInput = screen.getByLabelText('가져올 세이브 파일');

    await user.upload(fileInput, jsonFile(serializeSave(incoming)));
    let dialog = await screen.findByRole('dialog', { name: '세이브 가져오기' });
    await user.click(within(dialog).getByRole('button', { name: '취소' }));
    expect(store.getState().save).toBe(before);

    await user.upload(fileInput, jsonFile(serializeSave(incoming)));
    dialog = await screen.findByRole('dialog', { name: '세이브 가져오기' });
    expect(dialog).toHaveAccessibleDescription('지금 진행도를 이 파일의 진행도로 바꿉니다.');
    expect(dialog).toHaveTextContent('수습공');
    expect(dialog).toHaveTextContent('레벨 2');
    expect(dialog).toHaveTextContent(formatSavedAt(incoming.updatedAt));
    await user.click(within(dialog).getByRole('button', { name: '가져오기' }));
    expect(store.getState().save).toEqual(incoming);
    expect(menuNotice()).toHaveTextContent('세이브를 가져왔습니다.');
    expect(within(screen.getByRole('button', { name: '이어서 하기' })).getByText('수습공')).toBeInTheDocument();
  });

  it('imports a version 1 save file, asks for a faction on continuing, and shows the renamed title', async () => {
    const bundle = makeTestBundle();
    const boss = Object.values(bundle.bosses)[0];
    if (boss === undefined) throw new Error('the test bundle has no boss');
    boss.reward = { title: '새 칭호', cosmetic: null, titleAliases: ['옛 칭호'] };
    // A save from before factions: schema version 1, no faction, no seen prologues, the old title worn.
    const v1 = JSON.parse(serializeSave(saveFrom(2))) as {
      schemaVersion: number;
      player: Record<string, unknown>;
      progress: Record<string, unknown>;
    };
    delete v1.player['faction'];
    delete v1.progress['seenPrologues'];
    v1.player['titles'] = ['옛 칭호'];
    v1.player['equippedTitle'] = '옛 칭호';
    const file = jsonFile(JSON.stringify({ ...v1, schemaVersion: 1 }));

    const { user, store } = renderApp(<App />, { save: null, bundle });
    await user.upload(screen.getByLabelText('가져올 세이브 파일'), file);
    const importing = await screen.findByRole('dialog', { name: '세이브 가져오기' });
    await user.click(within(importing).getByRole('button', { name: '가져오기' }));
    expect(store.getState().save?.player.faction).toBeNull();

    await user.click(screen.getByRole('button', { name: '이어서 하기' }));
    const gate = await screen.findByRole('dialog', { name: '문파를 고르십시오' });
    await user.click(within(gate).getByRole('radio', { name: '소림' }));
    await user.click(within(gate).getByRole('button', { name: '이 문파로 수련하기' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.getState().save?.player.faction).toBe('sorim');

    await user.click(screen.getByRole('button', { name: '캐릭터' }));
    expect(document.querySelector('.character-card__title')).toHaveTextContent('새 칭호');
    expect(screen.queryByText('옛 칭호')).toBeNull();
  });

  it('shows why the stored save could not be read, and where its original is kept', () => {
    renderApp(<App />, { raw: '{x' });
    const key = `clg:save:unreadable:${NOW.toISOString()}`;
    expect(
      screen.getByText(
        `저장된 진행도를 읽지 못했습니다: JSON 형식이 아닙니다. 세이브 파일을 가져오거나 새로 시작하십시오. 어느 쪽이든 원래 내용은 지우지 않고 이 브라우저의 localStorage에 ${key} 키로 남겨 둡니다.`,
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '새로 시작하기' })).toHaveClass('btn--ink');
  });
});

describe('CompilerBand', () => {
  it('says lessons and quizzes work while the compiler loads', () => {
    const runner = new FakeRunner();
    runner.setHealth('never');
    renderApp(<App />, { runner });
    expect(screen.getByText(COMPILER_TEXT.loading)).toBeInTheDocument();
    expect(screen.getByText(COMPILER_TEXT.loadingDetail)).toBeInTheDocument();
  });

  it('offers a retry that loads the compiler again after a failure', async () => {
    const runner = new FakeRunner();
    runner.setHealth({ ok: false, compiler: null });
    const health = vi.spyOn(runner, 'health');
    const { user } = renderApp(<App />, { runner });
    expect(await screen.findByText(COMPILER_TEXT.failed)).toBeInTheDocument();
    expect(screen.getByText(COMPILER_TEXT.failedDetail)).toBeInTheDocument();
    expect(health).toHaveBeenCalledTimes(1);

    // It stays put, pressed and focused, while the compiler loads again (and fails again here).
    await user.click(screen.getByRole('button', { name: COMPILER_TEXT.retry }));
    expect(health).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: COMPILER_TEXT.retry })).toHaveFocus();
  });

  it('announces every compiler state through one live region that stays mounted', async () => {
    const runner = new FakeRunner();
    runner.setHealth({ ok: false, compiler: null });
    const { user } = renderApp(<App />, { runner });
    const live = screen.getByText(COMPILER_TEXT.loading).closest('[aria-live]');
    expect(live).toHaveAttribute('aria-live', 'polite');
    expect(live).toHaveAttribute('role', 'status');

    await waitFor(() => expect(live).toHaveTextContent(COMPILER_TEXT.failed));
    runner.setHealth({ ok: true, compiler: FAKE_COMPILER });
    await user.click(screen.getByRole('button', { name: COMPILER_TEXT.retry }));
    await waitFor(() => expect(live).toHaveTextContent(COMPILER_TEXT.ready));
    expect(live).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: COMPILER_TEXT.retry })).toBeNull();
  });

  it('holds the loading cells still when motion is reduced', () => {
    const runner = new FakeRunner();
    runner.setHealth('never');
    renderApp(<App />, { runner, save: setReducedMotion(saveFrom(0), 'on') });
    expect(document.querySelector('.compiler-band__stick')).toHaveAttribute('data-still', 'true');
  });

  it('fills the stick with what has been downloaded', () => {
    const runner = new FakeRunner();
    runner.setHealth('never');
    renderApp(<App />, { runner });
    expect(screen.queryByRole('progressbar')).toBeNull();

    act(() => runner.download(0.43));
    const bar = screen.getByRole('progressbar', { name: '컴파일러 내려받기' });
    expect(bar).toHaveAttribute('aria-valuenow', '43');
    expect(screen.getByText('43%')).toBeInTheDocument();
    // 16 cells: 6 whole ones stand for 37.5%, the seventh would say 43.75%.
    expect(bar.querySelectorAll('[data-lit="true"]')).toHaveLength(6);
    // The live region would read every percent aloud: the number stays out of it.
    expect(screen.getByText(COMPILER_TEXT.loading).closest('[aria-live]')).not.toHaveTextContent('43');
  });

  it('animates the loading cells otherwise', () => {
    const runner = new FakeRunner();
    runner.setHealth('never');
    renderApp(<App />, { runner });
    const stick = document.querySelector('.compiler-band__stick');
    expect(stick).toHaveAttribute('data-still', 'false');
    expect(stick?.children).toHaveLength(16);
  });
});
