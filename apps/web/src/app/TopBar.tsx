import { useEffect, useRef, useState, type ReactNode } from 'react';
import { SettingsDialog } from './SettingsDialog.tsx';

export interface TopBarProps {
  /** The screen title, the page's `<h1>`. */
  title: string;
  /** The back button; the caller names it ("지도로", ...). */
  onBack?: { label: string; onClick: () => void };
  /** The right-hand slot, before the settings button. */
  children?: ReactNode;
}

/**
 * The slip across the top of every screen. Its `<h1>` takes focus when it mounts, so a screen change
 * (App remounts the screen) moves keyboard and screen-reader users to the new screen's title.
 */
export function TopBar({ title, onBack, children }: TopBarProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <header className="topbar slip">
      {onBack !== undefined && (
        <button type="button" className="btn" onClick={onBack.onClick}>
          {onBack.label}
        </button>
      )}
      <h1 ref={headingRef} tabIndex={-1} className="topbar__title">
        {title}
      </h1>
      <div className="topbar__slot">
        {children}
        <button type="button" className="btn" onClick={() => setSettingsOpen(true)}>
          설정
        </button>
      </div>
      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}
    </header>
  );
}
