import { setFaction, type FactionId } from '@clg/core';
import { useId, useState } from 'react';
import { FactionShelf } from '../screens/title/FactionShelf.tsx';
import { useGame, useGameStore } from '../state/GameProvider.tsx';
import { Modal } from './Modal.tsx';
import { ReasonButton } from './ReasonButton.tsx';

/**
 * Asks a save that has no faction (one made before factions existed) to choose one. It shows over
 * every screen but the title, cannot be closed, and goes away once the choice is saved.
 */
export function FactionGate() {
  const store = useGameStore();
  const needsFaction = useGame((s) => s.save !== null && s.save.player.faction === null && s.screen.name !== 'title');
  const [faction, setChosen] = useState<FactionId | null>(null);
  const blurbId = useId();
  const introId = useId();

  if (!needsFaction) return null;

  return (
    <Modal title="문파를 고르십시오" describedBy={introId}>
      <p id={introId} className="modal__text">
        비급서가 새로워졌습니다. 함께 수련할 문파를 고르면 이어서 할 수 있습니다.
      </p>
      <FactionShelf value={faction} onChange={setChosen} scale={3} blurbId={blurbId} />
      <div className="modal__actions">
        <ReasonButton
          className="btn btn--ink"
          label="이 문파로 수련하기"
          reasons={faction === null ? [blurbId] : []}
          onClick={() => {
            if (faction !== null) store.update((s) => setFaction(s, faction));
          }}
        />
      </div>
    </Modal>
  );
}
