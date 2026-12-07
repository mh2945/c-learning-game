import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Browser APIs jsdom does not implement. Each stub is the smallest thing that lets code run.

class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
globalThis.ResizeObserver = ResizeObserverStub;

// No media query matches unless a test replaces this; afterEach puts it back.
const defaultMatchMedia = (query: string): MediaQueryList => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => false,
});
window.matchMedia = defaultMatchMedia;

// CodeMirror measures text through Range rectangles.
const emptyRects: DOMRectList = Object.assign([], { item: () => null });
Range.prototype.getClientRects = () => emptyRects;
Range.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 0, 0);

// jsdom lays nothing out, so there is nothing to scroll; tests spy on this to see what was asked.
Element.prototype.scrollIntoView = function scrollIntoView(): void {};

// jsdom logs "Not implemented" for getContext; a canvas without a context is what tests expect.
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;

// Unmount first: effect cleanups may still touch timers, storage or the <html> attributes reset below.
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  window.matchMedia = defaultMatchMedia;
  // The app reflects settings as <html data-motion> and <html data-editor>; jsdom's <html> starts bare.
  for (const name of document.documentElement.getAttributeNames()) document.documentElement.removeAttribute(name);
});
