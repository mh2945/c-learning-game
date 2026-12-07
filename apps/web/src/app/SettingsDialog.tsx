import type { SaveData } from '@clg/core';
import { useId } from 'react';
import { useGame, useGameStore } from '../state/GameProvider.tsx';
import type { Prefs } from '../state/prefs.ts';
import { setReducedMotion } from '../state/save-actions.ts';
import { usePrefs } from './AppProviders.tsx';
import { Modal } from './Modal.tsx';

type Motion = SaveData['settings']['reducedMotion'];

const FONT_CHOICES: { value: Prefs['editorFontPx']; label: string }[] = [
  { value: 24, label: '24px (기본)' },
  { value: 12, label: '12px' },
];

const MOTION_CHOICES: { value: Motion; label: string }[] = [
  { value: 'system', label: '시스템 설정 따름' },
  { value: 'on', label: '켜기' },
  { value: 'off', label: '끄기' },
];

/** Editor font size (this device) and reduced motion (the save). */
export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const store = useGameStore();
  const [prefs, setPrefs] = usePrefs();
  // null: no save yet, so there is nowhere to keep the motion setting.
  const motion = useGame((s) => s.save?.settings.reducedMotion ?? null);
  const fontName = useId();
  const motionName = useId();
  const motionNoteId = useId();

  return (
    <Modal title="설정" onClose={onClose}>
      <div className="settings">
        <fieldset>
          <legend>편집기 글자 크기</legend>
          {FONT_CHOICES.map(({ value, label }) => (
            <label key={value}>
              <input
                type="radio"
                name={fontName}
                checked={prefs.editorFontPx === value}
                onChange={() => setPrefs({ ...prefs, editorFontPx: value })}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <fieldset disabled={motion === null} aria-describedby={motion === null ? motionNoteId : undefined}>
          <legend>움직임 줄이기</legend>
          {MOTION_CHOICES.map(({ value, label }) => (
            <label key={value}>
              <input
                type="radio"
                name={motionName}
                checked={(motion ?? 'system') === value}
                onChange={() => store.update((s) => setReducedMotion(s, value))}
              />
              {label}
            </label>
          ))}
          {motion === null && (
            <p id={motionNoteId} className="settings__note">
              게임을 시작하면 바꿀 수 있습니다.
            </p>
          )}
        </fieldset>
        <button type="button" className="btn btn--ink" onClick={onClose}>
          닫기
        </button>
      </div>
    </Modal>
  );
}
