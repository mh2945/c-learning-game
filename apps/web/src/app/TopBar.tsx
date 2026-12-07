import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { SettingsDialog } from './SettingsDialog.tsx';

export interface TopBarProps {
  /** The screen title, the page's `<h1>`. */
  title: string;
  /** The back button; the caller names it ("지도로", ...). */
  onBack?: { label: string; onClick: () => void };
  /** The right-hand slot, before the settings button. */
  children?: ReactNode;
}

/** The custom property on `<html>` that holds the sticky bar's height (base.css, lesson.css, battle.css). */
const HEIGHT_PROPERTY = '--topbar-h';

/**
 * Keeps `--topbar-h` on `<html>` at the bar's height while it is mounted, wrapped lines included, so the
 * page can keep that strip clear when it scrolls focus into view (WCAG 2.4.11) and sticky columns sit
 * below it. Where ResizeObserver is missing (jsdom) the bar is measured once.
 */
function useHeightOnRoot(ref: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const bar = ref.current;
    if (bar === null) return;
    const root = document.documentElement;
    const measure = (): void => root.style.setProperty(HEIGHT_PROPERTY, `${bar.getBoundingClientRect().height}px`);
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(bar);
    return () => {
      observer?.disconnect();
      root.style.removeProperty(HEIGHT_PROPERTY);
    };
  }, [ref]);
}

/**
 * The slip across the top of every screen. Its `<h1>` takes focus when it mounts, so a screen change
 * (App remounts the screen) moves keyboard and screen-reader users to the new screen's title.
 */
export function TopBar({ title, onBack, children }: TopBarProps) {
  const barRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  useHeightOnRoot(barRef);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <header ref={barRef} className="topbar slip">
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
