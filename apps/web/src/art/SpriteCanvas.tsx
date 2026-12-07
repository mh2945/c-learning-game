import { useEffect, useRef } from 'react';

export interface SpriteCanvasProps {
  /** One string per row, one cell per character; `'.'` is empty, any other character a key of `pal`. */
  rows: readonly string[];
  pal: Readonly<Record<string, string>>;
  /** Whole-number zoom: the canvas is drawn at the sprite's size and shown `scale` times larger, pixelated. */
  scale: number;
  /** What the picture shows, for assistive technology. */
  label: string;
}

/** A still sprite: drawn once when it mounts and again when the sprite changes. No animation loop. */
export function SpriteCanvas({ rows, pal, scale, label }: SpriteCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = rows[0]?.length ?? 0;
  const height = rows.length;

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx == null) return;
    ctx.clearRect(0, 0, width, height);
    rows.forEach((row, y) => {
      [...row].forEach((cell, x) => {
        const color = pal[cell];
        if (cell === '.' || color === undefined) return;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      });
    });
  }, [rows, pal, width, height]);

  return (
    <canvas
      ref={canvasRef}
      className="sprite-canvas"
      role="img"
      aria-label={label}
      width={width}
      height={height}
      style={{ width: width * scale, height: height * scale, imageRendering: 'pixelated' }}
    />
  );
}
