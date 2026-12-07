import { describe, expect, it } from 'vitest';
import fonts from './fonts.css?raw';
import tokens from './tokens.css?raw';

// Every stylesheet in the app, so a later one cannot bring rounded corners back.
const allCss = import.meta.glob<string>('../**/*.css', { query: '?raw', import: 'default', eager: true });

describe('tokens.css', () => {
  it('keeps the design values for the editor size and the paper colour', () => {
    expect(tokens).toContain('--fs-editor: 24px');
    expect(tokens).toContain('--lh-editor: 36px');
    expect(tokens).toContain('--paper: #EDE6D4');
  });
});

describe('stylesheets', () => {
  it('use no rounded corners anywhere', () => {
    const files = Object.entries(allCss);
    expect(files.length).toBeGreaterThanOrEqual(4);
    for (const [file, css] of files) expect(css, file).not.toContain('border-radius');
  });
});

describe('fonts.css', () => {
  it('loads nothing from another origin', () => {
    expect(fonts).not.toMatch(/url\(\s*['"]?(?:https?:)?\/\//i);
  });

  it('declares exactly five faces', () => {
    expect(fonts.match(/@font-face/g) ?? []).toHaveLength(5);
  });

  it('points every face at a bundled woff2 file and nothing else', () => {
    const sources = [...fonts.matchAll(/src:\s*([^;]+);/g)].map((m) => m[1]);
    expect(sources).toHaveLength(5);
    for (const src of sources) expect(src).toMatch(/^url\('@galmuri\/[\w-]+\.woff2'\) format\('woff2'\)$/);
  });
});
