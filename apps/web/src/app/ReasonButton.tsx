import type { ReactNode, Ref } from 'react';

export interface ReasonButtonProps {
  label: ReactNode;
  className: string;
  /** Ids of the lines that say why it cannot be pressed now; none: it can. */
  reasons: readonly string[];
  /** Ids of lines that always describe it. */
  describedBy?: readonly string[];
  onClick(): void;
  buttonRef?: Ref<HTMLButtonElement>;
  /** Disabled for good (an answered question): out of the tab order, as a disabled button is. */
  disabled?: boolean;
}

/**
 * A button that stays focusable while it cannot act (R7h): aria-disabled, inert, and described by the
 * lines that say why. A disabled button would drop the focus of whoever pressed it to <body>. It looks
 * disabled through frames.css (`.btn[aria-disabled='true']`).
 */
export function ReasonButton({
  label,
  className,
  reasons,
  describedBy = [],
  onClick,
  buttonRef,
  disabled = false,
}: ReasonButtonProps) {
  const inert = reasons.length > 0 && !disabled;
  const described = [...describedBy, ...(inert ? reasons : [])];
  return (
    <button
      ref={buttonRef}
      type="button"
      className={className}
      disabled={disabled}
      aria-disabled={inert ? true : undefined}
      aria-describedby={described.length > 0 ? described.join(' ') : undefined}
      onClick={inert || disabled ? undefined : onClick}
    >
      {label}
    </button>
  );
}
