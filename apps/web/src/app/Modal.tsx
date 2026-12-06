import { useEffect, useId, useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const CANDIDATES = 'a[href], button, input, select, textarea, [tabindex]';

/**
 * The elements Tab stops at, in order. A radio group is one stop: its checked radio, or its first
 * radio when none is checked (what browsers do).
 */
function tabStops(root: HTMLElement): HTMLElement[] {
  const all = [...root.querySelectorAll<HTMLElement>(CANDIDATES)].filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.matches(':disabled') &&
      el.closest('fieldset:disabled') === null &&
      !(el instanceof HTMLInputElement && el.type === 'hidden'),
  );
  return all.filter((el) => {
    if (!(el instanceof HTMLInputElement) || el.type !== 'radio' || el.name === '') return true;
    const group = all.filter(
      (other): other is HTMLInputElement =>
        other instanceof HTMLInputElement && other.type === 'radio' && other.name === el.name,
    );
    return el === (group.find((radio) => radio.checked) ?? group[0]);
  });
}

/** The opener if it can still take focus, otherwise the screen title. */
function focusTarget(opener: HTMLElement | null): HTMLElement | null {
  if (opener !== null && opener.isConnected && !opener.matches(':disabled')) return opener;
  return document.querySelector<HTMLElement>('main h1');
}

/**
 * The app's one modal dialog. On open it focuses its first control; Tab and Shift+Tab cycle inside
 * it; Escape calls `onClose`; when it unmounts, focus goes back to the element that had it on open
 * (or to the screen's `<h1>` if that element is gone). The parent decides when to unmount it.
 * Do not put `autoFocus` on its children: it would run before the opener is recorded.
 */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    // Body means the opener was removed in the same commit that opened the dialog (focus fell back).
    const active = document.activeElement;
    const opener = active instanceof HTMLElement && active !== document.body ? active : null;
    (tabStops(dialog)[0] ?? dialog).focus();
    return () => focusTarget(opener)?.focus();
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const stops = tabStops(event.currentTarget);
    const first = stops[0];
    const last = stops.at(-1);
    if (first === undefined || last === undefined) {
      event.preventDefault();
      return;
    }
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === event.currentTarget)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  // A press on the backdrop must not move focus out of the dialog.
  const keepFocus = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget) event.preventDefault();
  };

  return createPortal(
    <div className="modal-backdrop" onMouseDown={keepFocus}>
      <div
        ref={dialogRef}
        className="modal page"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <h2 id={titleId} className="modal__title">
          {title}
        </h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}
