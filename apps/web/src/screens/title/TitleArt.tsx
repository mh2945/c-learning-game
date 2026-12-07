import { createRng } from '@clg/core';
import { useEffect, useRef } from 'react';

const WIDTH = 128;
const HEIGHT = 80;

// The picture's colours are the design tokens, read from the page so the stylesheet stays their only source.
const PALETTE = {
  lead: '--locked',
  leadLit: '--plate-muted',
  leadShade: '--plate-line',
  deep: '--ink-deep',
  face: '--plate-text',
  faceShade: '--plate-muted',
  paper: '--paper-hi',
  paperShade: '--paper-deep',
  ink: '--ink',
  seal: '--seal',
} as const;

type Palette = Record<keyof typeof PALETTE, string>;

function readPalette(el: Element): Palette {
  const style = getComputedStyle(el);
  const entries = Object.entries(PALETTE).map(([key, token]) => [key, style.getPropertyValue(token).trim()]);
  return Object.fromEntries(entries) as Palette;
}

/** The cells of a C: an oval ring `w`×`h` with a `stroke`-wide wall, open on the right (on the left when mirrored). */
function letterC(w: number, h: number, stroke: number, mirrored: boolean): [number, number][] {
  const cells: [number, number][] = [];
  const rx = w / 2;
  const ry = h / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - rx;
      const dy = y + 0.5 - ry;
      const outside = (dx / rx) ** 2 + (dy / ry) ** 2 > 1;
      const hole = (dx / (rx - stroke)) ** 2 + (dy / (ry - stroke)) ** 2 <= 1;
      const mouth = dx > 1 && Math.abs(dy) < h * 0.2;
      if (!outside && !hole && !mouth) cells.push([mirrored ? w - 1 - x : x, y]);
    }
  }
  return cells;
}

/** A sort of lead type seen from above and in front, its face carrying a mirrored C, beside the C it printed. */
function draw(ctx: CanvasRenderingContext2D, c: Palette): void {
  const rect = (x: number, y: number, w: number, h: number, colour: string): void => {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
  };
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  // The sort: the face (shoulder) on top, the body below it with its nick and foot.
  const sx = 10;
  const sy = 8;
  const size = 44;
  rect(sx, sy + size, size, 18, c.leadShade);
  rect(sx, sy + size, 2, 18, c.lead);
  rect(sx, sy + size + 6, size, 2, c.deep);
  rect(sx, sy + size + 16, size, 2, c.deep);
  rect(sx, sy, size, size, c.lead);
  rect(sx, sy, size, 2, c.leadLit);
  rect(sx, sy, 2, size, c.leadLit);
  rect(sx, sy + size - 2, size, 2, c.leadShade);
  rect(sx + size - 2, sy, 2, size, c.leadShade);
  // The raised, mirrored letter casts a one-pixel shadow and catches a little shade.
  const raised = letterC(24, 28, 6, true);
  for (const [x, y] of raised) rect(sx + 11 + x, sy + 9 + y, 1, 1, c.deep);
  for (const [x, y] of raised) rect(sx + 10 + x, sy + 8 + y, 1, 1, (x + y) % 6 === 0 ? c.faceShade : c.face);

  // The printed slip, with the letter the right way round and a few cells where the ink did not take
  // (a fixed seed, so the picture is the same every time).
  const inkMissed = createRng(11);
  const px = 72;
  const py = 6;
  rect(px + 2, py + 2, 48, 64, c.ink);
  rect(px, py, 48, 64, c.paper);
  rect(px, py, 48, 1, c.ink);
  rect(px, py + 63, 48, 1, c.ink);
  rect(px, py, 1, 64, c.ink);
  rect(px + 47, py, 1, 64, c.ink);
  rect(px + 1, py + 1, 46, 2, c.paperShade);
  for (const [x, y] of letterC(24, 28, 6, false)) {
    if (inkMissed.next() > 0.06) rect(px + 12 + x, py + 12 + y, 1, 1, c.ink);
  }
  // A small seal in the corner: a C cut out of vermilion.
  rect(px + 34, py + 48, 10, 10, c.seal);
  for (const [x, y] of letterC(6, 6, 2, false)) rect(px + 36 + x, py + 50 + y, 1, 1, c.paper);
}

/** The title picture, drawn once when it mounts. */
export function TitleArt() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas == null || ctx == null) return;
    draw(ctx, readPalette(canvas));
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="title-art"
      width={WIDTH}
      height={HEIGHT}
      role="img"
      aria-label="C를 좌우로 뒤집어 새긴 납 활자 하나와, 그 활자로 종이에 바로 찍어 낸 C 한 글자"
    />
  );
}
