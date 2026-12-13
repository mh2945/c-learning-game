import { playerNameSchema, type FactionId } from '@clg/core';
import { useId, useRef, useState, type FormEvent, type RefObject } from 'react';
import { Modal } from '../../app/Modal.tsx';
import { ReasonButton } from '../../app/ReasonButton.tsx';
import { useGameStore } from '../../state/GameProvider.tsx';
import { FactionShelf } from './FactionShelf.tsx';

const NEW_GAME_WARNING = '지금 진행도를 지우고 새로 시작합니다. 먼저 내보내기로 백업하십시오.';

/**
 * Names the player and starts a new game: at the shelf where there are books to choose from, else with the first
 * chapter's prologue, which leads to the map. The name is checked with `playerNameSchema` first, so a bad name shows
 * its reason under the field and creates nothing. With a save already there, one more step asks before it is replaced.
 */
export function NewGameDialog({
  hasSave,
  onClose,
  returnFocus,
}: {
  hasSave: boolean;
  onClose: () => void;
  returnFocus: RefObject<HTMLElement | null>;
}) {
  const store = useGameStore();
  const [name, setName] = useState('');
  const [faction, setFaction] = useState<FactionId | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Counts failed submits; it keys the error so each failure mounts a new alert, which screen readers
  // announce even when the message is the same as last time (focus may not move: Enter keeps it here).
  const [failures, setFailures] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const blurbId = useId();
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const warningId = useId();

  const start = (): void => {
    store.newGame(name, faction);
    // With books to choose from, the choice comes first. The only book starts with its first chapter's prologue (the map
    // at once when there is none).
    const { books, chapters } = store.context().bundle;
    const first = chapters[0];
    if (books.length > 1) store.go({ name: 'shelf' });
    else if (first === undefined) store.go({ name: 'map' });
    else store.openPrologue(first.id, 'map', false);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const parsed = playerNameSchema.safeParse(name);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? '이름을 다시 입력하십시오');
      setFailures((n) => n + 1);
      inputRef.current?.focus();
      return;
    }
    // No faction yet: Enter moves the focus to the shelf (its tabbable book), where the line under it says to choose.
    if (faction === null) {
      formRef.current?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus();
      return;
    }
    if (hasSave) setConfirming(true);
    else start();
  };

  // Separate keys: the confirm step is a fresh dialog that takes focus on its own first button.
  if (confirming) {
    return (
      <Modal key="confirm" title="새로 시작하기" onClose={onClose} returnFocus={returnFocus} describedBy={warningId}>
        <p id={warningId} className="modal__text">
          {NEW_GAME_WARNING}
        </p>
        <div className="modal__actions">
          <button type="button" className="btn" onClick={onClose}>
            취소
          </button>
          <button type="button" className="btn btn--ink" onClick={start}>
            새로 시작하기
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal key="name" title="이름 정하기" onClose={onClose} returnFocus={returnFocus}>
      <form ref={formRef} className="name-form" onSubmit={onSubmit} noValidate>
        <label htmlFor={inputId} className="name-form__label">
          이름
        </label>
        <input
          ref={inputRef}
          id={inputId}
          className="name-form__input"
          type="text"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError(null);
          }}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error !== null}
          aria-describedby={error === null ? hintId : `${hintId} ${errorId}`}
          data-autofocus
        />
        <p id={hintId} className="name-form__hint">
          게임 안에서 부를 이름입니다. 20자까지 쓸 수 있습니다.
        </p>
        {error !== null && (
          <p key={failures} id={errorId} className="name-form__error" role="alert">
            <span aria-hidden="true">■ </span>
            <span>{error}</span>
          </p>
        )}
        <FactionShelf value={faction} onChange={setFaction} scale={3} blurbId={blurbId} />
        <div className="modal__actions">
          <button type="button" className="btn" onClick={onClose}>
            취소
          </button>
          <ReasonButton
            className="btn btn--ink"
            label="시작하기"
            reasons={faction === null ? [blurbId] : []}
            onClick={() => formRef.current?.requestSubmit()}
          />
        </div>
      </form>
    </Modal>
  );
}
