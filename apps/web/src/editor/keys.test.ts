import { describe, expect, it } from 'vitest';
import { tabFocusKeyLabel } from './keys.ts';

describe('tabFocusKeyLabel', () => {
  it('names Shift+Alt+M on macOS platforms', () => {
    expect(tabFocusKeyLabel('MacIntel')).toBe('Shift+Alt+M');
    expect(tabFocusKeyLabel('macOS')).toBe('Shift+Alt+M');
  });

  it('names Ctrl+M elsewhere and when the platform is unknown', () => {
    expect(tabFocusKeyLabel('Win32')).toBe('Ctrl+M');
    expect(tabFocusKeyLabel('')).toBe('Ctrl+M');
  });
});
