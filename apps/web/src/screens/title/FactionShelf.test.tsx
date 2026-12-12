import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HERO_GRID } from '../../art/heroes.ts';
import { FactionShelf } from './FactionShelf.tsx';

describe('FactionShelf', () => {
  it('is a radio group named 문파 with one book per faction', () => {
    render(<FactionShelf value={null} onChange={() => {}} scale={3} />);
    expect(screen.getByRole('radiogroup', { name: '문파' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio').map((r) => r.getAttribute('aria-label'))).toEqual(['무당', '소림', '마교']);
  });

  it('moves focus with the right arrow and chooses with Space', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<FactionShelf value={null} onChange={onChange} scale={3} />);
    await user.tab();
    expect(screen.getByRole('radio', { name: '무당' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: '소림' })).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenCalledWith('sorim');
  });

  it('wraps around with the arrows', async () => {
    const user = userEvent.setup();
    render(<FactionShelf value="magyo" onChange={() => {}} scale={2} />);
    await user.tab();
    expect(screen.getByRole('radio', { name: '마교' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: '무당' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: '마교' })).toHaveFocus();
  });

  it('shows the blurb of the chosen faction, or asks for a choice', () => {
    const { rerender } = render(<FactionShelf value={null} onChange={() => {}} scale={3} />);
    expect(screen.getByText('문파를 고르십시오')).toBeInTheDocument();
    rerender(<FactionShelf value="mudang" onChange={() => {}} scale={3} />);
    expect(screen.getByRole('radio', { name: '무당' })).toBeChecked();
    expect(screen.getByText(/검을 쓰는 도가 계열 문파입니다\. 의협과 예를 중히 여깁니다\./)).toBeInTheDocument();
  });

  it('shows each hero without the empty room beside it', () => {
    render(<FactionShelf value={null} onChange={() => {}} scale={3} />);
    const widths = screen.getAllByRole('radio').map((book) => Number(book.querySelector('canvas')?.getAttribute('width')));
    expect(widths).toHaveLength(3);
    for (const width of widths) {
      expect(width).toBeGreaterThan(24);
      expect(width).toBeLessThan(HERO_GRID.w);
    }
  });
});
