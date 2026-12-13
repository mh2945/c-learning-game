import { FACTION_IDS, type BossId, type FactionId } from '@clg/core';
import { describe, expect, it } from 'vitest';
import { packColor } from '../fx/actor.ts';
import { STILL, poseActor, type Drawing } from '../fx/pose.ts';
import { bossFigure, heroFigure, type FrameName } from './frames.ts';
import { HERO_GRID, SCARF_TAIL } from './heroes.ts';
import { bossSprite, heroSprite } from './sprites.ts';

const FRAMES: FrameName[] = ['stand', 'windup', 'dash', 'swing', 'strike', 'kneel'];
/** 망각곡's bosses, who wear its strip of eight lights. */
const VALLEY = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22].map((n) => `c${String(n).padStart(2, '0')}-boss` as BossId);
/** 만상공방's bosses, who wear its owner's plate. */
const WORKS = ['cpp01-boss', 'cpp02-boss', 'cpp03-boss', 'cpp04-boss', 'cpp05-boss', 'cpp06-boss'] as BossId[];
const BOSSES = [...[1, 2, 3, 4, 5, 6].map((n) => `c0${n}-boss` as BossId), ...VALLEY, ...WORKS];
/** The bosses whose blow is drawn; the others strike with the one drawing they stand in, bent by the rig. */
const DRAWN_BLOWS = [...BOSSES.slice(0, 16), ...WORKS];
const VERDIGRIS = packColor('#41E0A8');
const NEON: Readonly<Record<FactionId, number>> = {
  mudang: packColor('#6FC3FF'),
  sorim: packColor('#FFB938'),
  magyo: packColor('#FF4A5C'),
};

const BOSS_NEONS = ['#41E0A8', '#FF4A5C', '#C6F24E', '#8798EE', '#FF5CC8'];

/** As far as motion.ts bends a boss: through its own blow, then struck down by the finisher. */
const BLOW_POSES = [
  { crouch: 4, lean: -4, reach: -3, sway: 2 },
  { crouch: 3, lean: 5, reach: 4, sway: 2 },
  { crouch: 5, lean: 6, reach: 4, sway: 2 },
];
const STRUCK_DOWN = { crouch: 7, lean: -5, sway: 2 };

/** The filled cells, as [x, y] from the feet. */
function cells(d: Drawing): [number, number][] {
  return [...d.pixels].flatMap((c, i): [number, number][] => (c === 0 ? [] : [[d.x + (i % d.w), d.y + Math.floor(i / d.w)]]));
}
const reachOf = (d: Drawing): number => Math.max(...cells(d).map(([x]) => x));
const feet = (d: Drawing): number => Math.max(...cells(d).map(([, y]) => y));

/** Where a pattern of cells lies in a drawing, as the [x, y] of its first: each letter stands for the colours it may have. */
function found(d: Drawing, pattern: readonly string[], colours: Readonly<Record<string, readonly string[]>>): [number, number][] {
  const packed = new Map(Object.entries(colours).map(([key, list]) => [key, list.map(packColor)]));
  return cells(d).filter(([x, y]) =>
    pattern.every((line, j) => [...line].every((key, i) => packed.get(key)?.includes(d.pixels[(y + j - d.y) * d.w + x + i - d.x] ?? 0))),
  );
}

/** The empty cells with the fighter all round them, as [x, y] from the feet: what one sees between a frame's bars. */
function windows(d: Drawing): [number, number][] {
  const outside = new Set<number>();
  const open = [...d.pixels.keys()].filter((i) => i % d.w === 0 || i % d.w === d.w - 1 || i < d.w || i >= d.pixels.length - d.w);
  for (let i = open.pop(); i !== undefined; i = open.pop()) {
    if (d.pixels[i] !== 0 || outside.has(i)) continue;
    outside.add(i);
    open.push(...[i - d.w, i + d.w, ...(i % d.w > 0 ? [i - 1] : []), ...(i % d.w < d.w - 1 ? [i + 1] : [])]);
  }
  return [...d.pixels.keys()].filter((i) => d.pixels[i] === 0 && !outside.has(i)).map((i) => [d.x + (i % d.w), d.y + Math.floor(i / d.w)]);
}

/** Under a moved arm the drawing has the same body without it, for when the two bend apart. */
function bodyBehind(d: Drawing, name: string): void {
  const under = d.under ?? new Uint32Array();
  expect(under.length, name).toBe(d.pixels.length);
  const arm = [...under.keys()].filter((i) => d.rigid?.[i] === 1);
  // Beside the arm it is the drawing itself. Under it there is the body, and nothing where the arm is off the body.
  expect([...under.keys()].filter((i) => d.rigid?.[i] !== 1 && under[i] !== d.pixels[i]), name).toEqual([]);
  expect(arm.filter((i) => under[i] !== 0).length, name).toBeGreaterThan(0);
  expect(arm.filter((i) => under[i] === 0).length, name).toBeGreaterThan(0);
}

describe('heroFigure', () => {
  it('stands exactly as the hero is drawn everywhere else, cape and all', () => {
    for (const who of FACTION_IDS) {
      for (const worn of [[], ['cape-red']]) {
        const { rows, pal } = heroSprite(who, worn);
        const drawn = rows.flatMap((row, y) => [...row].flatMap((k, x) => (k === '.' ? [] : [`${x - HERO_GRID.w / 2},${y - HERO_GRID.h},${packColor(pal[k] ?? '')}`])));
        const { stand } = heroFigure(who, worn).frames;
        const stood = cells(stand).map(([x, y]) => `${x},${y},${stand.pixels[(y - stand.y) * stand.w + x - stand.x]}`);
        expect(stood, `${who} ${worn.join()}`).toEqual(drawn);
        expect(stood.length).toBeGreaterThan(400);
      }
    }
  });

  it('keeps the feet on the floor in every drawing', () => {
    for (const who of FACTION_IDS) for (const f of FRAMES) expect(feet(heroFigure(who, []).frames[f]), `${who} ${f}`).toBe(-1);
  });

  it('strikes further than it stands or winds up, so the blow reads', () => {
    for (const who of FACTION_IDS) {
      const { frames } = heroFigure(who, []);
      expect(reachOf(frames.strike), who).toBeGreaterThanOrEqual(18);
      expect(reachOf(frames.strike), who).toBeGreaterThan(reachOf(frames.windup) + 4);
    }
  });

  it('strikes as far as the rush and the effects were timed for', () => {
    // How far the M8 drawings struck, from the middle of the feet: motion.ts and choreography.ts place the
    // blow by it.
    const TIMED_FOR: Readonly<Record<FactionId, number>> = { mudang: 31, sorim: 32, magyo: 19 };
    for (const who of FACTION_IDS) {
      expect(Math.abs(reachOf(heroFigure(who, []).frames.strike) - TIMED_FOR[who]), who).toBeLessThanOrEqual(2);
    }
  });

  it('closes both eyes to skin in a blink, and moves nothing else', () => {
    for (const who of FACTION_IDS) {
      const { frames, rig } = heroFigure(who, []);
      const open = poseActor(frames.stand, rig, STILL);
      const shut = poseActor(frames.stand, rig, { ...STILL, blink: true });
      const changed = [...open.pixels.keys()].filter((i) => open.pixels[i] !== shut.pixels[i]);
      expect(changed, who).toHaveLength(10);
      expect(new Set(changed.map((i) => shut.pixels[i])), who).toEqual(new Set([packColor(rig.eyes?.lid ?? '')]));
    }
  });

  it("lights every drawing with the faction's own neon and no other's", () => {
    for (const who of FACTION_IDS) {
      const { frames, neon } = heroFigure(who, []);
      expect(neon.map(packColor)).toEqual([NEON[who]]);
      for (const f of FRAMES) {
        const colours = new Set(frames[f].pixels);
        expect(colours.has(NEON[who]), `${who} ${f}`).toBe(true);
        for (const other of [VERDIGRIS, ...FACTION_IDS.filter((x) => x !== who).map((x) => NEON[x])]) {
          expect(colours.has(other), `${who} ${f}`).toBe(false);
        }
      }
    }
  });

  it('marks the moved weapon rigid, so it never waves with the scarf it crosses', () => {
    for (const who of FACTION_IDS) {
      const { stand, windup } = heroFigure(who, []).frames;
      expect(stand.rigid?.some((r) => r === 1) ?? false, who).toBe(false);
      expect(windup.rigid?.some((r) => r === 1), who).toBe(true);
    }
  });

  it('sinks the arm with the shoulder in a blow, so it never crosses the eyes', () => {
    for (const who of FACTION_IDS) {
      const { frames, rig } = heroFigure(who, []);
      const { pal } = heroSprite(who, []);
      const lash = packColor(pal['e'] ?? '');
      const lashes = (d: Drawing): number => d.pixels.filter((c) => c === lash).length;
      for (const f of FRAMES) {
        const standing = lashes(poseActor(frames[f], rig, STILL));
        expect(standing, `${who} ${f}`).toBeGreaterThan(4);
        for (const crouch of [2, 4, 5]) expect(lashes(poseActor(frames[f], rig, { ...STILL, crouch })), `${who} ${f}, sunk ${crouch}`).toBe(standing);
      }
      // The arm is as high over the belt as it was drawn: both sank as far.
      const top = (d: Drawing): number => Math.min(...cells(d).filter(([x]) => x > 12).map(([, y]) => y));
      expect(top(poseActor(frames.strike, rig, { ...STILL, crouch: 4 })) - top(poseActor(frames.strike, rig, STILL)), who).toBe(4);
    }
  });

  it("keeps 무당's sword in one piece however low the body is held", () => {
    const { frames, rig } = heroFigure('mudang', []);
    const blade = ['#F4F2EF', '#6FC3FF', '#2B8CE3'].map(packColor);
    /** How many cells of the blade are joined to its white core's lowest one, corners included. */
    const joined = (d: Drawing): number => {
      const cell = (i: number): boolean => blade.includes(d.pixels[i] ?? 0);
      const start = [...d.pixels.keys()].filter((i) => d.pixels[i] === blade[0]).at(-1) ?? 0;
      const seen = new Set([start]);
      for (const i of seen) for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) if (cell(i + dy * d.w + dx)) seen.add(i + dy * d.w + dx);
      return seen.size;
    };
    for (const f of FRAMES) {
      const whole = joined(poseActor(frames[f], rig, STILL));
      // Beaten, the hero leans on it: most of the blade is in the ground.
      expect(whole, f).toBeGreaterThan(f === 'kneel' ? 12 : 20);
      for (const crouch of [1, 2, 4, 5]) expect(joined(poseActor(frames[f], rig, { ...STILL, crouch })), `${f}, sunk ${crouch}`).toBe(whole);
    }
  });

  it('wears the cape through every blow, with no scarf tail flying out from under it', () => {
    const cape = new Set(['#D9584A', '#A82A20', '#74201A'].map(packColor));
    const worn = (d: Drawing): Set<string> => new Set(cells(d).filter(([x, y]) => cape.has(d.pixels[(y - d.y) * d.w + x - d.x] ?? 0)).map(String));
    for (const who of FACTION_IDS) {
      const { frames } = heroFigure(who, ['cape-red']);
      const { pal } = heroSprite(who, []);
      const scarf = new Set([...SCARF_TAIL.keys].flatMap((key) => (pal[key] === undefined ? [] : [packColor(pal[key])])));
      const standing = worn(frames.stand);
      expect(standing.size, who).toBeGreaterThan(80);
      for (const f of FRAMES) {
        const d = frames[f];
        // A blow's arm or staff may cross the cape, never move or tear it.
        const now = worn(d);
        for (const at of now) expect(standing.has(at), `${who} ${f} ${at}`).toBe(true);
        expect(now.size, `${who} ${f}`).toBeGreaterThan(standing.size * 0.6);
        // Behind the shoulder, only a drawn arm (rigid) has the scarf's colours.
        const loose = cells(d).filter(([x, y]) => {
          const at = (y - d.y) * d.w + x - d.x;
          return x < SCARF_TAIL.right - HERO_GRID.w / 2 && d.rigid?.[at] === 0 && scarf.has(d.pixels[at] ?? 0);
        });
        expect(loose, `${who} ${f}`).toEqual([]);
      }
    }
  });

  it('knows the whole fighter behind a moved weapon: the legs as thrown apart, and the cape', () => {
    for (const who of FACTION_IDS) {
      for (const worn of [[], ['cape-red']]) {
        const { frames } = heroFigure(who, worn);
        for (const f of ['windup', 'dash', 'swing', 'strike'] as const) bodyBehind(frames[f], `${who} ${worn.join()} ${f}`);
      }
    }
  });

  it('falls back to 무당 without a faction, and waves the cape in place of the scarf it hides', () => {
    expect(heroFigure(null, []).frames.stand.pixels).toEqual(heroFigure('mudang', []).frames.stand.pixels);
    expect(heroFigure('sorim', []).rig.cloth[0]?.bottom).toBe(25);
    expect(heroFigure('sorim', ['cape-red']).rig.cloth[0]?.bottom).toBe(32);
  });
});

describe('bossFigure', () => {
  it('bends each boss inside its own drawing, the arm toward the hero and the cloth behind', () => {
    for (const id of BOSSES) {
      const { rig, frames } = bossFigure(id);
      const { rows } = bossSprite(id);
      expect([rig.w, rig.h, rig.facing], id).toEqual([rows[0]?.length, rows.length, -1]);
      if (!DRAWN_BLOWS.includes(id)) expect(new Set(Object.values(frames)), id).toEqual(new Set([frames.stand]));
      expect(rig.waist, id).toBeGreaterThan(24);
      const inCloth = (x: number, y: number): boolean => rig.cloth.some((c) => y >= c.top && y <= c.bottom && x > c.root);
      const { arm } = rig;
      const inArm = (x: number, y: number): boolean => arm !== undefined && y >= arm.top && y <= arm.bottom && x <= arm.joint;
      rows.forEach((row, y) => {
        [...row].forEach((key, x) => {
          if (key === '.') return;
          // The face stays on the head, and no cell is asked to do two things.
          if (key === 'e') expect(inCloth(x, y) || inArm(x, y), `${id} eye at (${x}, ${y})`).toBe(false);
          expect(inCloth(x, y) && inArm(x, y), `${id} at (${x}, ${y})`).toBe(false);
        });
      });
      if (arm !== undefined) {
        expect(arm.joint, id).toBeLessThan(20);
        // An arm that reaches out is drawn out from its joint's own cells: without any it comes off the body.
        const joined = rows.slice(arm.top, arm.bottom + 1).filter((row) => row[arm.joint] !== '.');
        expect(joined.length, `${id} joint`).toBeGreaterThan(1);
      }
      for (const c of rig.cloth) {
        expect(c.dir, id).toBe(1);
        const waving = rows.slice(c.top, c.bottom + 1).some((row) => /[^.]/.test(row.slice(c.root + 1)));
        expect(waving, id).toBe(true);
      }
    }
  });

  it('draws a blow over the body it stands in: the arm up, then out, then down at the hero', () => {
    for (const id of DRAWN_BLOWS) {
      const { frames, rig } = bossFigure(id);
      const { rows, pal } = bossSprite(id);
      const colourAt = (d: Drawing, x: number, y: number): number => d.pixels[(y - d.y) * d.w + x - d.x] ?? 0;
      const drawn = (d: Drawing): [number, number][] => cells(d).filter(([x, y]) => d.rigid?.[(y - d.y) * d.w + x - d.x] === 1);
      const left = (d: Drawing): number => Math.min(...drawn(d).map(([x]) => x));
      const high = (d: Drawing): number => Math.min(...drawn(d).map(([, y]) => y));
      const low = (d: Drawing): number => Math.max(...drawn(d).map(([, y]) => y));
      const { windup, swing, strike } = frames;
      expect(frames.dash, id).toBe(windup);

      // Up, out and down, each a drawing of its own, and the blow ends on the hero's body (its head is 32 cells up).
      expect(high(windup), `${id} windup`).toBeLessThan(high(swing));
      expect(high(swing), `${id} swing`).toBeLessThan(high(strike));
      expect(low(strike), `${id} strike`).toBeGreaterThan(low(swing));
      for (const d of [swing, strike]) expect(left(d), id).toBeLessThanOrEqual(Math.min(...cells(frames.stand).map(([x]) => x)) - 4);
      // The rush stops 58 cells from the hero: an arm any longer would go through them.
      for (const d of [swing, strike]) expect(left(d), id).toBeGreaterThanOrEqual(-36);

      const neon = [...BOSS_NEONS].map(packColor);
      const lit = (d: Drawing): number => d.pixels.filter((c) => neon.includes(c)).length;
      for (const f of ['windup', 'swing', 'strike'] as const) {
        const d = frames[f];
        bodyBehind(d, `${id} ${f}`);
        // The feet and both eyes stay, and no neon is added: the art rules allow a boss 40 cells of it.
        expect(feet(d), `${id} ${f}`).toBe(-1);
        rows.forEach((row, y) => [...row].forEach((key, x) => {
          if (key === 'e') expect(colourAt(d, x - rig.w / 2, y - rig.h), `${id} ${f} eye at (${x}, ${y})`).toBe(packColor(pal['e'] ?? ''));
        }));
        expect(lit(d), `${id} ${f}`).toBeLessThanOrEqual(Math.max(40, lit(frames.stand)));
      }
    }
  });

  it('takes the whole standing arm away in a blow, the sleeve that lay on the coat too', () => {
    // Cells of the sleeve, right of where the rig ends the arm.
    const SLEEVES = { 'c13-boss': [[9, 22], [11, 23], [12, 24], [10, 27]], 'c16-boss': [[9, 23], [9, 25]] } as const;
    for (const [id, sleeve] of Object.entries(SLEEVES)) {
      const { frames, rig } = bossFigure(id as BossId);
      const at = (d: Drawing, pixels: Uint32Array, x: number, y: number): number => pixels[(y - rig.h - d.y) * d.w + x - rig.w / 2 - d.x] ?? 0;
      for (const f of ['windup', 'swing', 'strike'] as const) {
        const d = frames[f];
        for (const [x, y] of sleeve) expect(at(d, d.under ?? d.pixels, x, y), `${id} ${f} (${x}, ${y})`).not.toBe(at(frames.stand, frames.stand.pixels, x, y));
      }
    }
  });

  it("keeps 망각곡's strip of eight lights in sight however the body is held", () => {
    const bits = [VERDIGRIS, packColor('#18473A')];
    const steel = ['#AAB2C0', '#6C7586', '#3A404F'].map(packColor);
    const strips = (d: Drawing): number => {
      const at = (i: number): number => d.pixels[i] ?? 0;
      return [...d.pixels.keys()].filter((i) => {
        const cells = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => at(i + n));
        return cells.every((c) => bits.includes(c)) && new Set(cells).size === 2 && steel.includes(at(i - 1)) && steel.includes(at(i + 8));
      }).length;
    };
    for (const id of VALLEY) {
      const { rig, frames } = bossFigure(id);
      const blow = [...new Set([frames.windup, frames.swing, frames.strike])];
      for (const d of blow) expect(strips(d), id).toBe(1);
      for (const phase of [0, 1.6, 3.1, 4.7]) {
        for (const pose of BLOW_POSES) {
          for (const d of [frames.stand, ...blow]) expect(strips(poseActor(d, rig, { ...STILL, ...pose, phase })), `${id} reach ${pose.reach}`).toBe(1);
        }
        expect(strips(poseActor(frames.stand, rig, { ...STILL, ...STRUCK_DOWN, phase })), `${id} struck down`).toBe(1);
      }
    }
  });

  it("keeps 만상공방's owner's plate whole and in sight however the body is held", () => {
    const colours = { b: ['#F8DC8C', '#D6A044', '#94662A', '#5E3D1C'], '.': ['#100C0B'], L: ['#C6F24E'] };
    const plates = (d: Drawing): number => found(d, ['bbbbbbbb', 'b....bLb', 'b....bLb', 'bbbbbbbb'], colours).length;
    for (const id of WORKS) {
      const { rig, frames, neon } = bossFigure(id);
      const all = [...new Set(Object.values(frames))];
      for (const d of all) expect(plates(d), id).toBe(1);
      // Its lamp is a neon like the others: it glows.
      expect(neon, id).toContain('#C6F24E');
      for (const phase of [0, 1.6, 3.1, 4.7]) {
        for (const pose of BLOW_POSES) for (const d of all) expect(plates(poseActor(d, rig, { ...STILL, ...pose, phase })), `${id} reach ${pose.reach}`).toBe(1);
        expect(plates(poseActor(frames.stand, rig, { ...STILL, ...STRUCK_DOWN, phase })), `${id} struck down`).toBe(1);
      }
    }
  });

  it("turns 동명객's name board over with his blow, in the same frame of brass", () => {
    const { frames, rig } = bossFigure('cpp01-boss' as BossId);
    const at = (d: Drawing, x: number, y: number): number => d.pixels[(y - rig.h - d.y) * d.w + x - rig.w / 2 - d.x] ?? 0;
    const boards = [frames.stand, frames.windup, frames.swing, frames.strike];
    // The four cards between the frame, and how many of their cells change from one drawing to the next.
    const cards = Array.from({ length: 16 * 11 }, (_, i): [number, number] => [11 + (i % 16), 15 + Math.floor(i / 16)]);
    boards.forEach((board, i) => {
      const next = boards[(i + 1) % boards.length] ?? board;
      expect(cards.filter(([x, y]) => at(board, x, y) !== at(next, x, y)).length, `drawing ${i}`).toBeGreaterThan(40);
      for (let x = 10; x <= 27; x++) expect(at(board, x, 14), `the rail of drawing ${i} at ${x}`).toBe(at(frames.stand, x, 14));
    });
  });

  it("leaves 잔영귀's old outline behind when he strikes, and the lantern with it", () => {
    const { frames } = bossFigure('cpp02-boss' as BossId);
    const [old, light] = [packColor('#6370BC'), packColor('#FFFFFF')];
    /** The columns the cells of a colour are in, from the feet, and how many there are. */
    const span = (d: Drawing, colour: number): { left: number; right: number; n: number } => {
      const xs = cells(d).filter(([x, y]) => d.pixels[(y - d.y) * d.w + x - d.x] === colour).map(([x]) => x);
      return { left: Math.min(...xs), right: Math.max(...xs), n: xs.length };
    };
    expect(span(frames.windup, old).right).toBeLessThan(span(frames.stand, old).right);
    for (const d of [frames.swing, frames.strike]) {
      expect(span(d, old).right).toBeGreaterThan(span(frames.stand, old).right + 4);
      expect(span(d, old).n).toBeGreaterThan(span(frames.stand, old).n);
      expect(span(d, light).left).toBeGreaterThan(span(frames.stand, light).right);
      expect(span(d, light).n).toBe(span(frames.stand, light).n);
    }
  });

  it("keeps 이거마's house in one piece, and its address board pointing back the way he came", () => {
    const { frames, rig } = bossFigure('cpp03-boss' as BossId);
    const colours = { '.': ['#EFE2C4'], x: ['#100C0B'], M: ['#D6A044'], m: ['#94662A'] };
    /** From the end of the roof's ridge to the arrow on the board under the floor, in columns and rows. */
    const apart = (d: Drawing): number[][] =>
      found(d, ['MMMMMMm'], colours).filter(([, y]) => y < -20).slice(0, 1).flatMap(([x, y]) =>
        // The head of the arrow is at its right: away from the hero.
        found(d, ['....x..', '.xxxxx.', '....x..'], colours).map(([i, j]) => [i - x, j - y]),
      );
    const standing = apart(frames.stand);
    expect(standing).toHaveLength(1);
    for (const d of new Set(Object.values(frames))) {
      expect(apart(d)).toEqual(standing);
      for (const pose of [...BLOW_POSES, STRUCK_DOWN]) expect(apart(poseActor(d, rig, { ...STILL, ...pose }))).toEqual(standing);
    }
  });

  it("keeps 개복사's chest open on its hinges whatever he does, and turns the needle in it with his blow", () => {
    const { frames, rig } = bossFigure('cpp04-boss' as BossId);
    const colours = { x: ['#100C0B'], Y: ['#F8DC8C'], d: ['#5E3D1C'], m: ['#94662A'] };
    /** From the hub of the gear in the case to the lock on the open door, in columns and rows. */
    const open = (d: Drawing): number[][] =>
      found(d, ['xYx'], colours).flatMap(([x, y]) => found(d, ['dddd', 'dmmd', 'dmmd', 'dddd'], colours).map(([i, j]) => [i - x, j - y]));
    const standing = open(frames.stand);
    expect(standing).toHaveLength(1);
    expect(standing[0]?.[0]).toBeGreaterThan(12);
    const drawings = [frames.stand, frames.windup, frames.swing, frames.strike];
    for (const d of drawings) for (const pose of [STILL, ...BLOW_POSES, STRUCK_DOWN]) expect(open(poseActor(d, rig, { ...STILL, ...pose }))).toEqual(standing);
    // The dial is the one ivory face on his chest: where its needle lies, cell by cell.
    const needle = (d: Drawing): string =>
      cells(d).filter(([x, y]) => x >= 0 && x < 7 && y >= -24 && y < -17 && d.pixels[(y - d.y) * d.w + x - d.x] === packColor('#1D1615')).join(' ');
    expect(new Set(drawings.map(needle)).size).toBe(drawings.length);
  });

  it("leaves 미완객 half made whatever he does: paint before one line, bare struts and an empty socket behind it", () => {
    const { frames, rig } = bossFigure('cpp05-boss' as BossId);
    const paint = ['#7DBBC8', '#4A8A9C', '#2E5C6C', '#E8944A', '#B8642C', '#EBC7A6', '#B98C6C'].map(packColor);
    const plate = ['#CFC2B1', '#A29382', '#6E6156'].map(packColor);
    const drawings = [frames.stand, frames.windup, frames.swing, frames.strike];
    for (const d of drawings) {
      // Row by row over the head and the body, every painted cell lies before every bare one.
      const at = (kind: readonly number[], y: number): number[] => cells(d).filter(([i, j]) => j === y && kind.includes(d.pixels[(j - d.y) * d.w + i - d.x] ?? 0)).map(([i]) => i);
      for (let y = -38; y < -5; y++) {
        const [painted, bare] = [at(paint, y), at(plate, y)];
        if (painted.length > 0 && bare.length > 0) expect(Math.max(...painted), `row ${y}`).toBeLessThan(Math.min(...bare));
      }
      for (const pose of [STILL, ...BLOW_POSES, STRUCK_DOWN]) {
        const posed = poseActor(d, rig, { ...STILL, ...pose });
        expect(found(posed, ['xxx', 'xxx'], { x: ['#100C0B'] }).filter(([x]) => x >= 0).length, 'the socket').toBeGreaterThan(0);
        expect(windows(posed).filter(([x]) => x >= 8).length, 'the street between the bars').toBeGreaterThan(3);
      }
    }
  });

  it("draws 공심쌍마 as one body twice, and between the two one core, which the second pulls to himself in the blow", () => {
    const { frames, rig } = bossFigure('cpp06-boss' as BossId);
    const at = (d: Drawing, x: number, y: number): number => d.pixels[(y - d.y) * d.w + x - d.x] ?? 0;
    // The second is the first, cell for cell, 21 columns on: their heads and legs whole, and their fronts where the core,
    // its pipes and the hands on it leave them bare.
    for (let y = -38; y < 0; y++) {
      const [from, to] = y < -29 || y >= -8 ? [-20, -2] : [-13, -9];
      for (let x = from; x <= to; x++) expect(at(frames.stand, x + 21, y), `(${x}, ${y})`).toBe(at(frames.stand, x, y));
    }
    const heart = (d: Drawing): [number, number][] => found(d, ['ooo', 'ooo'], { o: ['#FFF6FC'] });
    const pipe = ['#C87848', '#7E4224'].map(packColor);
    const drawings = [frames.stand, frames.windup, frames.swing, frames.strike];
    for (const d of drawings) {
      for (const pose of [STILL, ...BLOW_POSES, STRUCK_DOWN]) expect(heart(poseActor(d, rig, { ...STILL, ...pose }))).toHaveLength(1);
      // One pipe from the belly of the one to the belly of the other.
      const copper = cells(d).filter(([x, y]) => pipe.includes(at(d, x, y))).map(([x]) => x);
      expect(Math.min(...copper)).toBeLessThanOrEqual(-7);
      expect(Math.max(...copper)).toBeGreaterThanOrEqual(4);
    }
    const [standing, , swung, pulled] = drawings.map((d) => heart(d)[0]?.[0] ?? 0);
    expect(swung).toBeGreaterThan(standing ?? 0);
    expect(pulled).toBeGreaterThan(swung ?? 0);
  });

  it("moves a boss not drawn yet like the first chapter's (R11b)", () => {
    expect(bossFigure('c99-boss' as BossId).rig).toEqual(bossFigure('c01-boss' as BossId).rig);
    expect(bossFigure('constructor' as BossId).rig).toEqual(bossFigure('c01-boss' as BossId).rig);
  });
});
