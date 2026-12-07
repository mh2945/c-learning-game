import { levelInfo, type ParseResult, type SaveData } from '@clg/core';
import { useId, type RefObject } from 'react';
import { Modal } from '../../app/Modal.tsx';
import { formatSavedAt } from './save-file.ts';

/**
 * The result of checking a chosen save file. A file that failed shows why and changes nothing; a
 * good one shows whose save it is and asks before it replaces the current one.
 */
export function ImportDialog({
  result,
  hasSave,
  onImport,
  onClose,
  returnFocus,
}: {
  result: ParseResult;
  hasSave: boolean;
  onImport: (save: SaveData) => void;
  onClose: () => void;
  returnFocus: RefObject<HTMLElement | null>;
}) {
  const reasonId = useId();
  const keptId = useId();
  const askId = useId();

  if (!result.ok) {
    return (
      <Modal
        title="세이브를 가져오지 못했습니다"
        onClose={onClose}
        returnFocus={returnFocus}
        describedBy={`${reasonId} ${keptId}`}
      >
        <p id={reasonId} className="modal__text import-error">
          <span aria-hidden="true">■ </span>
          {result.error}
        </p>
        <p id={keptId} className="modal__text">
          지금 세이브는 그대로입니다.
        </p>
        <div className="modal__actions">
          <button type="button" className="btn btn--ink" onClick={onClose}>
            닫기
          </button>
        </div>
      </Modal>
    );
  }

  const { save } = result;
  return (
    <Modal title="세이브 가져오기" onClose={onClose} returnFocus={returnFocus} describedBy={askId}>
      <p id={askId} className="modal__text">
        {hasSave ? '지금 진행도를 이 파일의 진행도로 바꿉니다.' : '이 파일의 진행도로 시작합니다.'}
      </p>
      <ul className="import-facts">
        <li>{save.player.name}</li>
        <li>레벨 {levelInfo(save.player.totalXp).level}</li>
        <li>마지막 저장 {formatSavedAt(save.updatedAt)}</li>
      </ul>
      <div className="modal__actions">
        <button type="button" className="btn" onClick={onClose}>
          취소
        </button>
        <button type="button" className="btn btn--ink" onClick={() => onImport(save)}>
          가져오기
        </button>
      </div>
    </Modal>
  );
}
