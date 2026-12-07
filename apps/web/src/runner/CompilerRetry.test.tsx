import type { RunnerHealth } from '@clg/core';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef } from 'react';
import { describe, expect, it } from 'vitest';
import { FAKE_COMPILER, FakeRunner } from '../test/fake-runner.ts';
import { COMPILER_TEXT, CompilerProvider } from './CompilerProvider.tsx';
import { CompilerRetry } from './CompilerRetry.tsx';

const FAILED: RunnerHealth = { ok: false, compiler: null };
const OK: RunnerHealth = { ok: true, compiler: FAKE_COMPILER };

function heldHealth(): { promise: Promise<RunnerHealth>; resolve(h: RunnerHealth): void } {
  let resolve!: (h: RunnerHealth) => void;
  const promise = new Promise<RunnerHealth>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

/** The retry beside the control a ready compiler unlocks, as a host lays them out. */
function Host() {
  const runRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <CompilerRetry readyFocus={runRef} />
      <button ref={runRef} type="button">
        실행하기
      </button>
    </>
  );
}

function renderHost(runner: FakeRunner) {
  const user = userEvent.setup();
  render(
    <CompilerProvider runner={runner}>
      <Host />
    </CompilerProvider>,
  );
  return { user };
}

const retryButton = (): HTMLElement => screen.getByRole('button', { name: COMPILER_TEXT.retry });

describe('CompilerRetry', () => {
  it('is not there while the compiler first loads, nor once it is ready', async () => {
    const runner = new FakeRunner();
    const first = heldHealth();
    runner.health = () => first.promise;
    renderHost(runner);
    expect(screen.queryByRole('button', { name: COMPILER_TEXT.retry })).not.toBeInTheDocument();
    await act(async () => first.resolve(OK));
    expect(screen.queryByRole('button', { name: COMPILER_TEXT.retry })).not.toBeInTheDocument();
  });

  it('keeps its focus while the retry loads, inert and described by the loading text', async () => {
    const runner = new FakeRunner();
    runner.setHealth(FAILED);
    const { user } = renderHost(runner);
    await waitFor(() => expect(retryButton()).not.toHaveAttribute('aria-disabled'));

    runner.setHealth('never');
    await user.click(retryButton());
    expect(retryButton()).toHaveFocus();
    expect(retryButton()).toHaveAttribute('aria-disabled', 'true');
    expect(retryButton()).toHaveAccessibleDescription(COMPILER_TEXT.loading);
  });

  it('is pressable again, still focused, when the retry fails too', async () => {
    const runner = new FakeRunner();
    runner.setHealth(FAILED);
    const { user } = renderHost(runner);
    await waitFor(() => expect(retryButton()).toBeInTheDocument());

    const second = heldHealth();
    runner.health = () => second.promise;
    await user.click(retryButton());
    const pressed = retryButton();
    await act(async () => second.resolve(FAILED));
    expect(retryButton()).toBe(pressed);
    expect(pressed).toHaveFocus();
    expect(pressed).not.toHaveAttribute('aria-disabled');
  });

  it('hands its focus to what the ready compiler unlocks as it leaves', async () => {
    const runner = new FakeRunner();
    runner.setHealth(FAILED);
    const { user } = renderHost(runner);
    await waitFor(() => expect(retryButton()).toBeInTheDocument());

    const second = heldHealth();
    runner.health = () => second.promise;
    await user.click(retryButton());
    await act(async () => second.resolve(OK));
    expect(screen.queryByRole('button', { name: COMPILER_TEXT.retry })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '실행하기' })).toHaveFocus();
  });

  it('leaves focus where the learner moved it when the retry ends ready', async () => {
    const runner = new FakeRunner();
    runner.setHealth(FAILED);
    const { user } = renderHost(runner);
    await waitFor(() => expect(retryButton()).toBeInTheDocument());

    const second = heldHealth();
    runner.health = () => second.promise;
    await user.click(retryButton());
    const elsewhere = document.body.appendChild(document.createElement('input'));
    elsewhere.focus();
    await act(async () => second.resolve(OK));
    expect(elsewhere).toHaveFocus();
    elsewhere.remove();
  });
});
