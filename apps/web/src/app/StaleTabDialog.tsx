import { useId } from 'react';
import { useGameStore } from '../state/GameProvider.tsx';
import { Modal } from './Modal.tsx';

/**
 * Another tab went on with the game, so nothing done here is saved any more. It stops play over every screen
 * and cannot be closed: the only way on is to take the game over here, from the save as it is now.
 */
export function StaleTabDialog() {
  const store = useGameStore();
  const textId = useId();
  return (
    <Modal title="다른 탭에서 게임이 이어졌습니다" describedBy={textId}>
      <p id={textId} className="modal__text">
        이 탭에서 하는 일은 이제 저장되지 않습니다. 다른 탭에서 계속하거나, 저장된 진행도를 이 탭으로 불러오십시오.
      </p>
      <div className="modal__actions">
        <button type="button" className="btn btn--ink" onClick={() => store.resumeHere()}>
          이 탭에서 계속하기
        </button>
      </div>
    </Modal>
  );
}
