import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal.tsx';

function Harness({ onClose = () => {} }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <main>
      <h1 tabIndex={-1}>화면</h1>
      <button type="button" onClick={() => setOpen(true)}>
        열기
      </button>
      {open && (
        <Modal
          title="확인"
          onClose={() => {
            onClose();
            setOpen(false);
          }}
        >
          <input aria-label="이름" />
          <button type="button" disabled>
            꺼진 버튼
          </button>
          <button type="button">취소</button>
          <button type="button">확인하기</button>
        </Modal>
      )}
    </main>
  );
}

/**
 * An opener that does not take focus when clicked (as in Safari), so on open focus is on <body>.
 * `withReturnFocus` hands the opener to the modal as its return-focus target.
 */
function MouseOpened({ children, withReturnFocus = false }: { children: ReactNode; withReturnFocus?: boolean }) {
  const [open, setOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);
  return (
    <main>
      <h1 tabIndex={-1}>화면</h1>
      <button
        ref={openerRef}
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen(true)}
      >
        열기
      </button>
      {open && (
        <Modal title="확인" onClose={() => setOpen(false)} {...(withReturnFocus ? { returnFocus: openerRef } : {})}>
          {children}
        </Modal>
      )}
    </main>
  );
}

async function openMouseOpened(children: ReactNode, withReturnFocus = false) {
  const user = userEvent.setup();
  render(<MouseOpened withReturnFocus={withReturnFocus}>{children}</MouseOpened>);
  await user.click(screen.getByRole('button', { name: '열기' }));
  return user;
}

async function openHarness(onClose?: () => void) {
  const user = userEvent.setup();
  render(<Harness onClose={onClose} />);
  await user.click(screen.getByRole('button', { name: '열기' }));
  return user;
}

describe('Modal', () => {
  it('is a labelled modal dialog that takes focus on open', async () => {
    await openHarness();
    const dialog = screen.getByRole('dialog', { name: '확인' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('textbox', { name: '이름' })).toHaveFocus();
  });

  it('keeps Tab inside the dialog in both directions, skipping disabled controls', async () => {
    const user = await openHarness();
    await user.tab();
    expect(screen.getByRole('button', { name: '취소' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: '확인하기' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('textbox', { name: '이름' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: '확인하기' })).toHaveFocus();
  });

  it('closes on Escape and gives focus back to the opener', async () => {
    const onClose = vi.fn();
    const user = await openHarness(onClose);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: '열기' })).toHaveFocus();
  });

  it('gives focus to the screen title when the opener is gone', async () => {
    function VanishingOpener() {
      const [open, setOpen] = useState(false);
      return (
        <main>
          <h1 tabIndex={-1}>화면</h1>
          {open ? (
            <Modal title="확인" onClose={() => setOpen(false)}>
              <button type="button">확인하기</button>
            </Modal>
          ) : (
            <button type="button" onClick={() => setOpen(true)}>
              열기
            </button>
          )}
        </main>
      );
    }
    const user = userEvent.setup();
    render(<VanishingOpener />);
    await user.click(screen.getByRole('button', { name: '열기' }));
    expect(screen.getByRole('button', { name: '확인하기' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('heading', { name: '화면' })).toHaveFocus();
  });

  it('gives focus back to the return-focus target even when opening did not focus it', async () => {
    const user = await openMouseOpened(<button type="button">확인하기</button>, true);
    expect(screen.getByRole('button', { name: '확인하기' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: '열기' })).toHaveFocus();
  });

  it('starts on the [data-autofocus] control when there is one', async () => {
    await openMouseOpened(
      <>
        <button type="button">취소</button>
        <button type="button" data-autofocus>
          확인하기
        </button>
      </>,
    );
    expect(screen.getByRole('button', { name: '확인하기' })).toHaveFocus();
  });

  it('skips controls that are not displayed or not visible', async () => {
    const user = await openMouseOpened(
      <>
        <button type="button" style={{ display: 'none' }}>
          숨은 첫 버튼
        </button>
        <div hidden>
          <button type="button">감춘 버튼</button>
        </div>
        <button type="button">취소</button>
        <button type="button">확인하기</button>
        <span style={{ visibility: 'hidden' }}>
          <button type="button">안 보이는 버튼</button>
        </span>
        <div style={{ display: 'none' }}>
          <button type="button">숨은 끝 버튼</button>
        </div>
      </>,
    );
    const cancel = screen.getByRole('button', { name: '취소' });
    const confirm = screen.getByRole('button', { name: '확인하기' });
    expect(cancel).toHaveFocus();
    await user.tab();
    expect(confirm).toHaveFocus();
    await user.tab();
    expect(cancel).toHaveFocus();
    await user.tab({ shift: true });
    expect(confirm).toHaveFocus();
  });

  it('pulls focus back when it leaves the dialog', async () => {
    await openMouseOpened(
      <>
        <button type="button">취소</button>
        <button type="button">확인하기</button>
      </>,
    );
    act(() => screen.getByRole('button', { name: '열기', hidden: true }).focus());
    expect(screen.getByRole('button', { name: '취소' })).toHaveFocus();
  });

  describe("returning focus to the screen's [data-autofocus] control", () => {
    /** Opening also brings a `[data-autofocus]` control onto the screen, which stays after closing. */
    function ScreenWithResult({ prefer }: { prefer: boolean }) {
      const [open, setOpen] = useState(false);
      const [result, setResult] = useState(false);
      return (
        <main>
          <h1 tabIndex={-1}>화면</h1>
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setResult(true);
            }}
          >
            열기
          </button>
          {result && (
            <button type="button" data-autofocus>
              다음으로
            </button>
          )}
          {open && (
            <Modal title="확인" onClose={() => setOpen(false)} preferScreenAutofocus={prefer}>
              <button type="button">확인하기</button>
            </Modal>
          )}
        </main>
      );
    }

    it('goes there first when asked', async () => {
      const user = userEvent.setup();
      render(<ScreenWithResult prefer />);
      await user.click(screen.getByRole('button', { name: '열기' }));
      expect(screen.getByRole('button', { name: '확인하기' })).toHaveFocus();
      await user.keyboard('{Escape}');
      expect(screen.getByRole('button', { name: '다음으로' })).toHaveFocus();
    });

    it('goes back to the opener when not asked', async () => {
      const user = userEvent.setup();
      render(<ScreenWithResult prefer={false} />);
      await user.click(screen.getByRole('button', { name: '열기' }));
      await user.keyboard('{Escape}');
      expect(screen.getByRole('button', { name: '열기' })).toHaveFocus();
    });
  });

  it('does not close on an Escape that ends an IME composition', async () => {
    const onClose = vi.fn();
    const user = await openHarness(onClose);
    const input = screen.getByRole('textbox', { name: '이름' });
    fireEvent.keyDown(input, { key: 'Escape', isComposing: true });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('Modal without onClose', () => {
  it('stays open on Escape', async () => {
    const user = userEvent.setup();
    render(
      <Modal title="고정">
        <button type="button">확인</button>
      </Modal>,
    );
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: '고정' })).toBeInTheDocument();
  });
});
