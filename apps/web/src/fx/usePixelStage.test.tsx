import { act, render } from '@testing-library/react';
import { StrictMode, useRef } from 'react';
import { describe, expect, it, vi, type Mock } from 'vitest';
import type { Frame } from './pixelfx.ts';
import type { FxHandle } from './stage.ts';
import { usePixelStage } from './usePixelStage.ts';

/** A requestAnimationFrame the test drives: callbacks wait in a queue until `step(now)` runs them. */
function fakeFrames() {
  const queue = new Map<number, FrameRequestCallback>();
  let nextId = 1;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback): number => {
    const id = nextId++;
    queue.set(id, callback);
    return id;
  });
  const cancel = vi.fn((id: number): void => {
    queue.delete(id);
  });
  vi.stubGlobal('cancelAnimationFrame', cancel);
  return {
    queue,
    cancel,
    step(now: number): void {
      const due = [...queue.values()];
      queue.clear();
      for (const callback of due) callback(now);
    },
  };
}

/** A 2D context with just what the hook calls. */
function fakeContext() {
  const ctx = {
    createImageData: vi.fn((w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) })),
    putImageData: vi.fn(),
    clearRect: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  return ctx;
}

type StageApi = ReturnType<typeof usePixelStage>;

function Probe({ onStage, drawActors = () => {}, label = '' }: { onStage(api: StageApi): void; drawActors?: (frame: Frame) => void; label?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  onStage(usePixelStage(canvasRef, { background: 0xff291e19, reducedMotion: false, drawActors }));
  return (
    <div data-testid="parent">
      <canvas ref={canvasRef} aria-label={label} />
    </div>
  );
}

describe('usePixelStage', () => {
  it('runs one animation-frame loop while mounted and cancels it on unmount', () => {
    const frames = fakeFrames();
    const { unmount } = render(<Probe onStage={() => {}} />);
    expect(frames.queue.size).toBe(1);
    frames.step(0);
    frames.step(16);
    expect(frames.queue.size).toBe(1);
    unmount();
    expect(frames.cancel).toHaveBeenCalled();
    expect(frames.queue.size).toBe(0);
  });

  it('keeps a single loop after the StrictMode double mount', () => {
    const frames = fakeFrames();
    render(
      <StrictMode>
        <Probe onStage={() => {}} />
      </StrictMode>,
    );
    expect(frames.queue.size).toBe(1);
    frames.step(0);
    expect(frames.queue.size).toBe(1);
  });

  it('keeps the effects running without a 2D context, and throws nothing', () => {
    const frames = fakeFrames();
    let api: StageApi | null = null;
    render(<Probe onStage={(a) => (api = a)} />);
    let handle: FxHandle | null = null;
    act(() => {
      handle = (api as StageApi | null)?.play('level-up', { x: 160, y: 150 }) ?? null;
    });
    expect(() => {
      frames.step(0);
      frames.step(1000);
    }).not.toThrow();
    // The first frame only sets the clock; the next one is cut to 50 ms.
    expect((handle as FxHandle | null)?.t).toBe(0.05);
  });

  it('draws each frame into one ImageData, actors included, at the shake offset', () => {
    const frames = fakeFrames();
    const ctx = fakeContext();
    const drawActors = vi.fn();
    render(<Probe onStage={() => {}} drawActors={drawActors} />);
    const canvas = document.querySelector('canvas');
    expect(canvas).toHaveAttribute('width', '320');
    expect(canvas).toHaveAttribute('height', '180');
    expect(canvas?.style.imageRendering).toBe('pixelated');

    frames.step(0);
    frames.step(16);
    expect(ctx.createImageData).toHaveBeenCalledTimes(1);
    expect(ctx.createImageData).toHaveBeenCalledWith(320, 180);
    expect(ctx.putImageData).toHaveBeenCalledTimes(2);
    expect(ctx.putImageData).toHaveBeenLastCalledWith(ctx.createImageData.mock.results[0]?.value, 0, 0);
    expect(drawActors).toHaveBeenCalledTimes(2);
  });

  it('uses the latest drawActors without starting a new loop', () => {
    const frames = fakeFrames();
    fakeContext();
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<Probe onStage={() => {}} drawActors={first} />);
    frames.step(0);
    rerender(<Probe onStage={() => {}} drawActors={second} />);
    expect(frames.queue.size).toBe(1);
    frames.step(16);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('returns the same handle on every render', () => {
    fakeFrames();
    const seen: StageApi[] = [];
    const { rerender } = render(<Probe onStage={(a) => seen.push(a)} label="a" />);
    rerender(<Probe onStage={(a) => seen.push(a)} label="b" />);
    expect(seen.length).toBeGreaterThanOrEqual(2);
    expect(seen.every((a) => Object.is(a, seen[0]))).toBe(true);
  });

  it('scales the canvas by whole steps to fit its parent', () => {
    fakeFrames();
    let notify: ResizeObserverCallback = () => {};
    const observed: Element[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: ResizeObserverCallback) {
          notify = callback;
        }
        observe(target: Element): void {
          observed.push(target);
        }
        unobserve(): void {}
        disconnect(): void {}
      },
    );
    const { getByTestId } = render(<Probe onStage={() => {}} />);
    const parent = getByTestId('parent');
    expect(observed).toEqual([parent]);
    const resize = (width: number, height: number): void =>
      act(() =>
        notify([{ target: parent, contentRect: { width, height } } as unknown as ResizeObserverEntry], {} as ResizeObserver),
      );
    const canvas = document.querySelector('canvas') as HTMLCanvasElement;

    resize(700, 400);
    expect([canvas.style.width, canvas.style.height]).toEqual(['640px', '360px']);
    resize(1000, 400);
    expect([canvas.style.width, canvas.style.height]).toEqual(['640px', '360px']);
    resize(200, 100);
    expect([canvas.style.width, canvas.style.height]).toEqual(['320px', '180px']);
  });

  describe('with a light to lay over the picture', () => {
    const GLOW = new Uint32Array(320 * 180).fill(0xff204080);

    function Lit({ onStage = () => {} }: { onStage?(api: StageApi): void }) {
      const canvasRef = useRef<HTMLCanvasElement>(null);
      const glowRef = useRef<HTMLCanvasElement>(null);
      onStage(
        usePixelStage(canvasRef, {
          background: 0xff291e19,
          reducedMotion: false,
          drawActors: () => {},
          glow: { canvasRef: glowRef, picture: GLOW },
        }),
      );
      return (
        <div>
          <canvas ref={canvasRef} data-testid="stage" />
          <canvas ref={glowRef} data-testid="glow" />
        </div>
      );
    }

    /** A transform as the browser gives it back (jsdom shortens a zero). */
    function asWritten(transform: string): string {
      const probe = document.createElement('div');
      probe.style.transform = transform;
      return probe.style.transform;
    }

    /** A context per canvas, so what each was told can be told apart. */
    function contexts(refuse?: string) {
      const made = new Map<string, { put: Mock<(...at: number[]) => void>; last: ImageData | null }>();
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
        const id = this.dataset['testid'] ?? '';
        if (id === refuse) return null;
        const entry = made.get(id) ?? { put: vi.fn(), last: null };
        made.set(id, entry);
        return {
          createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
          putImageData: (image: ImageData, ...at: number[]) => {
            entry.last = image;
            entry.put(...at);
          },
          clearRect: () => {},
        } as unknown as CanvasRenderingContext2D;
      } as unknown as HTMLCanvasElement['getContext']);
      return made;
    }

    it('draws the light once, however many frames pass', () => {
      const frames = fakeFrames();
      const made = contexts();
      const { getByTestId } = render(<Lit />);
      for (const now of [0, 16, 32]) frames.step(now);
      expect(made.get('stage')?.put).toHaveBeenCalledTimes(3);
      expect(made.get('glow')?.put).toHaveBeenCalledTimes(1);
      expect([...(made.get('glow')?.last?.data.slice(0, 4) ?? [])]).toEqual([0x80, 0x40, 0x20, 0xff]);
      expect(getByTestId('glow')).toHaveAttribute('width', '320');
      expect(getByTestId('glow')).toHaveAttribute('height', '180');
    });

    it('keeps the light the size of the picture, and shakes it with it', () => {
      const frames = fakeFrames();
      const made = contexts();
      let notify: ResizeObserverCallback = () => {};
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: ResizeObserverCallback) {
            notify = callback;
          }
          observe(): void {}
          unobserve(): void {}
          disconnect(): void {}
        },
      );
      let api: StageApi | null = null;
      const { getByTestId } = render(<Lit onStage={(a) => (api = a)} />);
      const resize = (width: number, height: number): void =>
        act(() => notify([{ contentRect: { width, height } } as unknown as ResizeObserverEntry], {} as ResizeObserver));
      const size = (id: string) => [getByTestId(id).style.width, getByTestId(id).style.height];

      resize(200, 100);
      expect(size('glow')).toEqual(['320px', '180px']);
      resize(1000, 600);
      expect(size('glow')).toEqual(['960px', '540px']);
      expect(size('glow')).toEqual(size('stage'));

      act(() => {
        (api as StageApi | null)?.play('crit-hit', { x: 160, y: 120 });
      });
      let shaken = 0;
      for (let now = 0; now < 1500; now += 16) {
        frames.step(now);
        const [dx, dy] = (made.get('stage')?.put.mock.lastCall ?? [0, 0]) as [number, number];
        expect(getByTestId('glow').style.transform).toBe(dx === 0 && dy === 0 ? '' : asWritten(`translate(${dx * 3}px, ${dy * 3}px)`));
        if (dx !== 0) shaken++;
      }
      expect(shaken).toBeGreaterThan(0);
    });

    it('plays on without the light when its canvas has no 2D context', () => {
      const frames = fakeFrames();
      const made = contexts('glow');
      render(<Lit />);
      expect(() => {
        frames.step(0);
        frames.step(16);
      }).not.toThrow();
      expect(made.get('stage')?.put).toHaveBeenCalledTimes(2);
    });
  });
});
