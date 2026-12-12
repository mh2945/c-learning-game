import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { Frame } from './pixelfx.ts';
import { createStage, type Stage } from './stage.ts';

export interface PixelStageOptions {
  background: Uint32Array | number;
  reducedMotion: boolean;
  /** Draws the characters into the frame, between the effects' back and front layers, at stage time `now` (s). */
  drawActors: (frame: Frame, now: number) => void;
  width?: 320;
  height?: 180;
}

export type PixelStageApi = Pick<Stage, 'play' | 'stopAll' | 'now'>;

/** The longest step one animation frame takes (a hidden tab comes back without a jump). */
const MAX_DT = 0.05;

/** The largest whole scale at which width x height fits the box (at least 1). */
function scaleToFit(boxWidth: number, boxHeight: number, width: number, height: number): number {
  return Math.max(1, Math.floor(Math.min(boxWidth / width, boxHeight / height)));
}

/**
 * Runs a pixel stage on `canvasRef`'s canvas: one requestAnimationFrame loop while mounted that ticks the
 * stage and, when the canvas has a 2D context, draws it (shaken by the stage's offset). The canvas is
 * width x height pixels, shown at the largest whole scale that fits its parent, pixelated.
 *
 * The stage, its frame and the ImageData are made once. The latest options are read on every frame,
 * so new options never restart the loop; the effects live in the stage, not in React state. Without a
 * 2D context (jsdom) the effects still run, so their handles finish; nothing is drawn and nothing throws.
 * Returns the same `{ play, stopAll, now }` object on every render.
 */
export function usePixelStage(canvasRef: RefObject<HTMLCanvasElement | null>, options: PixelStageOptions): PixelStageApi {
  const width = options.width ?? 320;
  const height = options.height ?? 180;
  const latest = useRef(options);
  useLayoutEffect(() => {
    latest.current = options;
  });

  const [stage] = useState(() =>
    createStage({
      width,
      height,
      get background() {
        return latest.current.background;
      },
      get reducedMotion() {
        return latest.current.reducedMotion;
      },
    }),
  );
  const [api] = useState<PixelStageApi>(() => ({
    play: (id, opts) => stage.play(id, opts),
    stopAll: () => stage.stopAll(),
    get now() {
      return stage.now;
    },
  }));
  const image = useRef<ImageData | null>(null);

  // The loop. A StrictMode remount cancels the first loop before the second starts, so one runs.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    canvas.width = width;
    canvas.height = height;
    canvas.style.imageRendering = 'pixelated';
    const ctx = canvas.getContext('2d');
    if (ctx !== null) image.current ??= ctx.createImageData(width, height);

    let stopped = false;
    let last: number | null = null;
    let request = 0;
    const drawActors = (frame: Frame): void => latest.current.drawActors(frame, stage.now);
    const onFrame = (now: number): void => {
      if (stopped) return;
      const dt = last === null ? 0 : Math.min(MAX_DT, Math.max(0, (now - last) / 1000));
      last = now;
      stage.tick(dt);
      const img = image.current;
      if (ctx !== null && img !== null) {
        stage.render(img.data, drawActors);
        const [dx, dy] = stage.shake;
        // A shaken picture leaves a strip of the last frame at the edge; clear it first.
        if (dx !== 0 || dy !== 0) ctx.clearRect(0, 0, width, height);
        ctx.putImageData(img, dx, dy);
      }
      request = requestAnimationFrame(onFrame);
    };
    request = requestAnimationFrame(onFrame);
    return () => {
      stopped = true;
      cancelAnimationFrame(request);
    };
  }, [canvasRef, stage, width, height]);

  // Whole-number scaling to the parent's box.
  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (canvas == null || parent == null) return;
    const observer = new ResizeObserver((entries) => {
      const box = entries[entries.length - 1]?.contentRect;
      if (box === undefined) return;
      const scale = scaleToFit(box.width, box.height, width, height);
      canvas.style.width = `${width * scale}px`;
      canvas.style.height = `${height * scale}px`;
    });
    observer.observe(parent);
    return () => observer.disconnect();
  }, [canvasRef, width, height]);

  return api;
}
