import { useEffect, useId, useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

const CANDIDATES = 'a[href], button, input, select, textarea, [tabindex]';

/** Whether the element is drawn: neither it nor an ancestor up to `root` is `display: none`, and it is visible. */
function rendered(el: HTMLElement, root: HTMLElement): boolean {
  if (getComputedStyle(el).visibility === 'hidden') return false;
  for (let node: HTMLElement | null = el; node !== null && node !== root.parentElement; node = node.parentElement) {
    if (getComputedStyle(node).display === 'none') return false;
  }
  return true;
}

/**
 * The elements Tab stops at, in order. A radio group is one stop: its checked radio, or its first
 * radio when none is checked (what browsers do). Hidden, invisible and inert controls are skipped.
 */
function tabStops(root: HTMLElement): HTMLElement[] {
  const all = [...root.querySelectorAll<HTMLElement>(CANDIDATES)].filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.matches(':disabled') &&
      el.closest('fieldset:disabled, [inert]') === null &&
      !(el instanceof HTMLInputElement && el.type === 'hidden') &&
      rendered(el, root),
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

/** Where focus starts: the `[data-autofocus]` control if it can take focus, else the first tab stop. */
function initialFocus(dialog: HTMLElement): HTMLElement {
  const stops = tabStops(dialog);
  return stops.find((el) => el.hasAttribute('data-autofocus')) ?? stops[0] ?? dialog;
}

const canTakeFocus = (el: HTMLElement | null): el is HTMLElement =>
  el !== null && el.isConnected && !el.matches(':disabled');

/** The first candidate that can still take focus, otherwise the screen title. */
function focusTarget(candidates: readonly (HTMLElement | null)[]): HTMLElement | null {
  return candidates.find(canTakeFocus) ?? document.querySelector<HTMLElement>('main h1');
}

export interface ModalProps {
  title: string;
  /** Called on Escape. Omit it for a dialog that cannot be dismissed: Escape then does nothing. */
  onClose?: () => void;
  /**
   * Where focus goes when the dialog closes, read at that moment. Pass the control that opened it:
   * a mouse click does not focus a button in every browser, so the default (whatever had focus on
   * open) can miss it. If the target is gone or disabled, focus goes to the screen's `<h1>`.
   */
  returnFocus?: RefObject<HTMLElement | null>;
  /**
   * On close, focus the screen's `[data-autofocus]` control (inside `<main>`) first, when it can take
   * focus; then `returnFocus` or the opener; then the screen's `<h1>`. For a dialog the app opens over a
   * screen that changes under it (the level-up dialog over a quiz result).
   */
  preferScreenAutofocus?: boolean;
  /**
   * The id(s) of the message the dialog asks about or reports, as its description. Focus starts on a
   * button such as 취소, so without it a screen reader hears the title and the button but not the question.
   */
  describedBy?: string;
  children: ReactNode;
}

/**
 * The app's one modal dialog. On open it focuses its `[data-autofocus]` control or else its first
 * control; Tab and Shift+Tab cycle inside it, and focus that lands outside it is pulled back; Escape
 * calls `onClose` (except while an IME is composing); when it unmounts, focus goes to `returnFocus`,
 * or to the element that had focus on open (after the screen's `[data-autofocus]` control with
 * `preferScreenAutofocus`). The parent decides when to unmount it.
 * Do not put `autoFocus` on its children (use `data-autofocus`): it would run before the opener is recorded.
 */
export function Modal({ title, onClose, returnFocus, preferScreenAutofocus = false, describedBy, children }: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  // Where focus goes on close, as the last render asked: the effect below runs once per open and reads it
  // when the dialog closes.
  const onLeave = useRef({ returnFocus, preferScreenAutofocus });
  useLayoutEffect(() => {
    onLeave.current = { returnFocus, preferScreenAutofocus };
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    // Body means nothing took focus on open (the opener was removed, or the click did not focus it).
    const active = document.activeElement;
    const opener = active instanceof HTMLElement && active !== document.body ? active : null;
    initialFocus(dialog).focus();

    // Focus that leaves for the page behind (Tab from <body>, a script) comes back. Another modal's
    // focus is left alone, so two open dialogs cannot pull focus back and forth.
    const onFocusIn = (event: FocusEvent): void => {
      const target = event.target;
      if (target instanceof Element && target.closest('[aria-modal="true"]') !== null) return;
      initialFocus(dialog).focus();
    };
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      const leave = onLeave.current;
      const screenAutofocus = leave.preferScreenAutofocus
        ? document.querySelector<HTMLElement>('main [data-autofocus]')
        : null;
      focusTarget([screenAutofocus, leave.returnFocus?.current ?? opener])?.focus();
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      // This Escape ends a Hangul (IME) composition; it is not a request to close.
      if (event.nativeEvent.isComposing) return;
      event.stopPropagation();
      onClose?.();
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
        aria-describedby={describedBy}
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
