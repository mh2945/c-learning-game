import { describe, expect, it } from 'vitest';
import { actorFromSprite, packColor, type PixelActor } from './actor.ts';
import { STILL, poseActor, type Rig } from './pose.ts';

const PAL = { k: '#000001', a: '#aa0000', b: '#00bb00', c: '#0000cc', e: '#ffffff', l: '#777777' };

/** 8 x 10: a head with an eye, an arm on the right, cloth on the left, two legs. */
const ROWS = [
  '..kkkk..',
  '..kaek..',
  '..kaak..',
  'ccbbbb..',
  'ccbbbbaa',
  '..bbbb..',
  '..bbbb..',
  '..k..k..',
  '..k..k..',
  '..k..k..',
];
const RIG: Rig = {
  w: 8,
  h: 10,
  facing: 1,
  waist: 6,
  arm: { top: 4, bottom: 4, joint: 6 },
  cloth: [{ top: 3, bottom: 4, root: 2, dir: -1 }],
  eyes: { cells: [[4, 1]], lid: '#777777' },
};
const actor = actorFromSprite(ROWS, PAL);

/** The posed body as `key` rows in base coordinates from (x0, y0), '.' where empty. */
function read(posed: PixelActor, x0: number, y0: number, w: number, h: number): string[] {
  const keyOf = new Map(Object.entries(PAL).map(([k, hex]) => [packColor(hex), k]));
  return Array.from({ length: h }, (_, r) =>
    Array.from({ length: w }, (_, c) => {
      const i = x0 + c - Math.floor(RIG.w / 2) - posed.x;
      const j = y0 + r - RIG.h - posed.y;
      if (i < 0 || j < 0 || i >= posed.w || j >= posed.h) return '.';
      const colour = posed.pixels[j * posed.w + i] ?? 0;
      expect(posed.mask.data[j * posed.w + i], 'the mask follows the pixels').toBe(colour === 0 ? 0 : 1);
      return colour === 0 ? '.' : (keyOf.get(colour) ?? '?');
    }).join(''),
  );
}

describe('poseActor', () => {
  it('draws the sprite as it is when still', () => {
    expect(read(poseActor(actor, RIG, STILL), 0, 0, 8, 10)).toEqual(ROWS);
  });

  it('crouches into the legs, the feet staying on the floor', () => {
    const rows = read(poseActor(actor, RIG, { ...STILL, crouch: 2 }), 0, 0, 8, 10);
    expect(rows.slice(0, 2)).toEqual(['........', '........']);
    expect(rows.slice(2, 8)).toEqual(ROWS.slice(0, 6));
    expect(rows.slice(8)).toEqual(ROWS.slice(8));
  });

  describe('with a weapon that crosses the waist', () => {
    /** The same body with a blade of `e` from the hand at row 4 down past the waist, marked rigid. */
    const blade = ['', '', '', '', '', '........e...', '.........e..', '..........e.', '', ''];
    const rows = ROWS.map((row, y) => [...row.padEnd(12, '.')].map((k, x) => (blade[y]?.[x] === 'e' ? 'e' : k)).join(''));
    const held = {
      ...actorFromSprite(rows, PAL),
      x: -RIG.w / 2,
      rigid: Uint8Array.from(rows.join(''), (_, i) => (blade[Math.floor(i / 12)]?.[i % 12] === 'e' ? 1 : 0)),
    };
    const bladeOf = (crouch: number): string[] => {
      const seen = read(poseActor(held, RIG, { ...STILL, crouch }), 8, 0, 4, 10).map((row) => row.replace(/[^e]/g, '.'));
      const first = seen.findIndex((row) => row.includes('e'));
      return [`row ${first}`, ...seen.filter((row) => row.includes('e'))];
    };

    it('sinks it with the body, whole', () => {
      expect(bladeOf(0)).toEqual(['row 5', 'e...', '.e..', '..e.']);
      expect(bladeOf(1)).toEqual(['row 6', 'e...', '.e..', '..e.']);
      expect(bladeOf(2)).toEqual(['row 7', 'e...', '.e..', '..e.']);
    });

    it('leaves the arm where the drawing has it: what is held is already reaching', () => {
      expect(read(poseActor(held, RIG, { ...STILL, reach: 2 }), 0, 0, 12, 10)).toEqual(rows);
    });

    it('stops it at the floor instead of cutting off its point', () => {
      expect(bladeOf(4)).toEqual(['row 7', 'e...', '.e..', '..e.']);
    });
  });

  it('stretches by repeating the waist, so no row is left empty', () => {
    const rows = read(poseActor(actor, RIG, { ...STILL, crouch: -1 }), 0, -1, 8, 11);
    expect(rows.slice(0, 6)).toEqual(ROWS.slice(0, 6));
    expect(rows[6]).toBe(ROWS[6]);
    expect(rows.slice(7)).toEqual(ROWS.slice(6));
  });

  it('leans the head toward the enemy and keeps the feet', () => {
    const right = read(poseActor(actor, RIG, { ...STILL, lean: 2 }), 0, 0, 11, 10);
    expect(right[0]).toBe('....kkkk...');
    expect(right[9]).toBe('..k..k.....');
    const left = read(poseActor(actor, { ...RIG, facing: -1 }, { ...STILL, lean: 2 }), 0, 0, 8, 10);
    expect(left[0]).toBe('kkkk....');
    expect(left[9]).toBe('..k..k..');
  });

  it('reaches with the arm, filling the stretch from the joint', () => {
    const rows = read(poseActor(actor, RIG, { ...STILL, reach: 2 }), 0, 0, 10, 10);
    expect(rows[4]).toBe('ccbbbbaaaa');
    expect(rows[3]).toBe('ccbbbb....');
    expect(read(poseActor(actor, RIG, { ...STILL, reach: -1 }), 0, 0, 8, 10)[4]).toBe('ccbbbaa.');
  });

  it('waves the cloth from its root and never over the body', () => {
    const rows = read(poseActor(actor, RIG, { ...STILL, sway: 4, phase: Math.PI / 2 + 0.5 }), 0, 0, 8, 10);
    expect(rows.map((r) => r.slice(2))).toEqual(ROWS.map((r) => r.slice(2)));
    expect(rows.map((r) => r.slice(0, 2))).not.toEqual(ROWS.map((r) => r.slice(0, 2)));
    expect(rows.join('').split('c').length).toBe(ROWS.join('').split('c').length);
  });

  it('shuts the eyes', () => {
    expect(read(poseActor(actor, RIG, { ...STILL, blink: true }), 0, 0, 8, 10)[1]).toBe('..kalk..');
  });

  it('never changes the sprite it poses', () => {
    const before = actor.pixels.slice();
    poseActor(actor, RIG, { ...STILL, crouch: 2, lean: 3, reach: 2, sway: 2, phase: 1, blink: true });
    expect(actor.pixels).toEqual(before);
  });
});
