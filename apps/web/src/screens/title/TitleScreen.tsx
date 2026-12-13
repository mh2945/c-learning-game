import {
  allNodes,
  backupReminderDue,
  levelInfo,
  serializeSave,
  type ContentBundle,
  type ParseResult,
  type SaveData,
} from '@clg/core';
import { Fragment, useEffect, useId, useRef, useState, type ChangeEvent, type Ref } from 'react';
import { titleText } from '../../app/factions.ts';
import { useGame, useGameStore } from '../../state/GameProvider.tsx';
import { markExported } from '../../state/save-actions.ts';
import { statusOf } from '../../state/selectors.ts';
import { CompilerBand } from './CompilerBand.tsx';
import { CreditsDialog } from './CreditsDialog.tsx';
import { ImportDialog } from './ImportDialog.tsx';
import { NewGameDialog } from './NewGameDialog.tsx';
import { TitleArt } from './TitleArt.tsx';
import { daysSince, exportFileName, readImportFile } from './save-file.ts';
import './title.css';

const NEVER_EXPORTED = '아직 내보낸 적이 없습니다. 세이브를 내보내 백업하십시오.';

type Dialog = { kind: 'new-game' } | { kind: 'import'; result: ParseResult } | { kind: 'credits' } | null;

/** Offers `blob` as a download named `fileName`. */
function download(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // The click has already resolved the URL, so the download keeps its data.
  URL.revokeObjectURL(url);
}

function progressLine(bundle: ContentBundle, save: SaveData): string {
  const nodes = allNodes(bundle);
  const done = nodes.filter((node) => statusOf(node.id, bundle, save) === 'done').length;
  return `노드 ${nodes.length}개 중 ${done}개 완료`;
}

/** The backup reminder for the status strip, or null when the last backup (or the start) is recent. */
function backupReminder(save: SaveData, now: Date): string | null {
  if (!backupReminderDue(save, now)) return null;
  const { lastExportAt } = save.settings;
  return lastExportAt === null ? NEVER_EXPORTED : `마지막 내보내기 ${daysSince(lastExportAt, now)}일 전`;
}

/**
 * A menu entry: a large label (the button's name) over smaller lines (its description), one per line.
 */
function MenuButton({
  label,
  lines,
  primary = false,
  disabled = false,
  onClick,
  ref,
}: {
  label: string;
  lines: readonly string[];
  primary?: boolean;
  disabled?: boolean;
  onClick: () => void;
  ref?: Ref<HTMLButtonElement>;
}) {
  const labelId = useId();
  const linesId = useId();
  return (
    <button
      ref={ref}
      type="button"
      className={primary ? 'btn btn--ink title-menu__button' : 'btn title-menu__button'}
      aria-labelledby={labelId}
      aria-describedby={linesId}
      disabled={disabled}
      onClick={onClick}
    >
      <span id={labelId} className="title-menu__label">
        {label}
      </span>
      <span id={linesId} className="title-menu__lines">
        {lines.map((line, i) => (
          // Lines are fixed per entry and never reorder; the space keeps them apart when read aloud.
          <Fragment key={i}>
            {i > 0 && ' '}
            <span className="title-menu__line">{line}</span>
          </Fragment>
        ))}
      </span>
    </button>
  );
}

/**
 * The cover of the book: the title slip, the picture, the menu page and the compiler strip.
 * Continue, start over (named and checked first), export the save as a file, or import one after
 * checking it. Warns when the stored save could not be read and when a backup is overdue.
 */
export function TitleScreen() {
  const store = useGameStore();
  const save = useGame((s) => s.save);
  const storedSaveError = useGame((s) => s.storedSaveError);
  const backupKey = useGame((s) => s.unreadableBackupKey);
  const { bundle, now } = store.context();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [notice, setNotice] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const newGameRef = useRef<HTMLButtonElement>(null);
  const importRef = useRef<HTMLButtonElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const creditsRef = useRef<HTMLButtonElement>(null);
  const menuHeadingId = useId();

  // As TopBar does for the other screens: arriving here puts keyboard and reader focus on the title.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const exportSave = (): void => {
    const at = store.context().now;
    const exported = store.update((s) => markExported(s, at));
    if (exported === null) return;
    // The file is a written copy, so it carries the time it was written, as the stored copy does.
    const text = serializeSave({ ...exported, updatedAt: at.toISOString() });
    download(new Blob([text], { type: 'application/json' }), exportFileName(at));
    setNotice('세이브를 내보냈습니다.');
  };

  const onFileChosen = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    // Cleared so that choosing the same file again (after fixing it) is a change too.
    input.value = '';
    if (file === undefined) return;
    setDialog({ kind: 'import', result: await readImportFile(file) });
  };

  const importSave = (imported: SaveData): void => {
    store.replaceSave(imported);
    setDialog(null);
    setNotice('세이브를 가져왔습니다.');
  };

  const reminder = save === null ? null : backupReminder(save, now);

  return (
    <div className="title-cover">
      <div className="title-cover__spine" aria-hidden="true" />

      <div className="title-cover__slip slip">
        <h1 ref={headingRef} tabIndex={-1} className="title-cover__name">
          C언어 비급서
        </h1>
        <p className="title-cover__motto">비급을 한 장씩 넘기며 C를 익힙니다</p>
      </div>

      <figure className="title-cover__hero">
        <TitleArt />
        <figcaption className="title-cover__caption">
          비급은 읽기만 해서는 몸에 붙지 않습니다. 한 줄씩 직접 써 보아야 초식이 됩니다.
        </figcaption>
      </figure>

      <nav className="title-menu page" aria-labelledby={menuHeadingId}>
        {storedSaveError !== null && (
          <p className="title-menu__error">
            <span aria-hidden="true">■ </span>
            <span>
              {`저장된 진행도를 읽지 못했습니다: ${storedSaveError}. 세이브 파일을 가져오거나 새로 시작하십시오. ` +
                `어느 쪽이든 원래 내용은 지우지 않고 이 브라우저의 localStorage에 ${backupKey ?? ''} 키로 남겨 둡니다.`}
            </span>
          </p>
        )}
        <h2 id={menuHeadingId} className="title-menu__heading">
          수련 고르기
        </h2>
        <ul className="title-menu__list">
          {save !== null && (
            <li>
              <MenuButton
                label="이어서 하기"
                primary
                lines={[
                  save.player.name,
                  titleText(save),
                  `레벨 ${levelInfo(save.player.totalXp).level}`,
                  progressLine(bundle, save),
                ]}
                onClick={() => store.go({ name: 'map' })}
              />
            </li>
          )}
          <li>
            <MenuButton
              ref={newGameRef}
              label="새로 시작하기"
              primary={save === null}
              lines={[
                save === null
                  ? bundle.books.length > 1
                    ? '이름을 정하고 배울 책을 고릅니다.'
                    : '이름을 정하고 1장부터 시작합니다.'
                  : '지금 세이브를 지우기 전에 한 번 더 묻습니다.',
              ]}
              onClick={() => setDialog({ kind: 'new-game' })}
            />
          </li>
          <li className="title-menu__pair">
            <MenuButton
              label="세이브 내보내기"
              lines={[save === null ? '내보낼 세이브가 없습니다.' : 'JSON 파일로 내려받습니다.']}
              disabled={save === null}
              onClick={exportSave}
            />
            <MenuButton
              ref={importRef}
              label="세이브 가져오기"
              lines={['파일을 검사한 뒤 불러옵니다.']}
              onClick={() => fileRef.current?.click()}
            />
          </li>
        </ul>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label="가져올 세이브 파일"
          onChange={(event) => void onFileChosen(event)}
        />
        <p className="title-menu__notice" role="status">
          {notice}
        </p>
        <button ref={creditsRef} type="button" className="title-menu__credits" onClick={() => setDialog({ kind: 'credits' })}>
          이 게임에 쓴 것들
        </button>
      </nav>

      <CompilerBand>
        {reminder !== null && (
          <p className="backup-reminder">
            <span aria-hidden="true">▲ </span>
            <span>{reminder}</span>
          </p>
        )}
      </CompilerBand>

      {dialog?.kind === 'new-game' && (
        <NewGameDialog hasSave={save !== null} onClose={() => setDialog(null)} returnFocus={newGameRef} />
      )}
      {dialog?.kind === 'import' && (
        <ImportDialog
          result={dialog.result}
          hasSave={save !== null}
          onImport={importSave}
          onClose={() => setDialog(null)}
          returnFocus={importRef}
        />
      )}
      {dialog?.kind === 'credits' && <CreditsDialog onClose={() => setDialog(null)} returnFocus={creditsRef} />}
    </div>
  );
}
