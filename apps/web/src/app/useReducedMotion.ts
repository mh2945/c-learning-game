import { useEffect, useSyncExternalStore } from 'react';
import { useGame } from '../state/GameProvider.tsx';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribeSystemMotion(onChange: () => void): () => void {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

const systemReducesMotion = (): boolean => window.matchMedia(QUERY).matches;

/**
 * Whether to reduce motion: the save's setting when it is 'on' or 'off', otherwise (or with no save)
 * the system's, followed live. Also mirrors the setting on `<html data-motion>` for the CSS tokens
 * ('reduce' or 'full'; no attribute for 'system', where the media query decides).
 */
export function useReducedMotion(): boolean {
  const setting = useGame((s) => s.save?.settings.reducedMotion ?? 'system');
  const system = useSyncExternalStore(subscribeSystemMotion, systemReducesMotion);

  // Every caller writes the same value, so no cleanup: one unmounting must not clear it for the rest.
  useEffect(() => {
    const root = document.documentElement;
    if (setting === 'system') root.removeAttribute('data-motion');
    else root.setAttribute('data-motion', setting === 'on' ? 'reduce' : 'full');
  }, [setting]);

  return setting === 'system' ? system : setting === 'on';
}
