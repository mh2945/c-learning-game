import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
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
});
