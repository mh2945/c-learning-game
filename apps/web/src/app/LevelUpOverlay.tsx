import { heroMaxHp, type FactionId } from '@clg/core';
import { useEffect, useId, useMemo, useRef } from 'react';
import { heroSprite } from '../art/sprites.ts';
import { actorFromSprite, drawActorPixels, packColor } from '../fx/actor.ts';
import { PAL, type Frame } from '../fx/pixelfx.ts';
import { usePixelStage } from '../fx/usePixelStage.ts';
import { useGame, useGameStore } from '../state/GameProvider.tsx';
import { Modal } from './Modal.tsx';
import { useReducedMotion } from './useReducedMotion.ts';
import './level-up.css';

const WIDTH = 320;
const HEIGHT = 180;
/** The hero's feet on the stage. */
const HERO = { x: 160, y: 150 } as const;
const NO_COSMETICS: readonly string[] = [];

// The stage is a dark plate (additive light needs a dark ground): --plate, with a low --plate-2 platform
// under the hero, its top edge --plate-line. The platform stops short of both sides, so it reads as a
// platform at any scale rather than a floor cut off by the canvas edge. The rim lifts the hero's
// dark hair and boots off the dark plate.
const RIM = packColor('#4A5366');
const PLATFORM = { left: 48, right: 272, bottom: 164 } as const;

function paintStage(): Uint32Array {
  const plate = packColor('#191E29');
  const body = packColor('#252B38');
  const edge = packColor('#3A4254');
  const pixels = new Uint32Array(WIDTH * HEIGHT).fill(plate);
  for (let y = HERO.y; y < PLATFORM.bottom; y++) {
    pixels.fill(y === HERO.y ? edge : body, y * WIDTH + PLATFORM.left, y * WIDTH + PLATFORM.right);
  }
  return pixels;
}

const STAGE_BACKGROUND = paintStage();

/** The pixelfx level-up round the hero, on a canvas in a plate. Mounted only when motion is not reduced. */
function LevelUpStage({ faction, cosmetics }: { faction: FactionId | null; cosmetics: readonly string[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const actor = useMemo(() => {
    const { rows, pal } = heroSprite(faction, cosmetics);
    return actorFromSprite(rows, pal);
  }, [faction, cosmetics]);
  const stage = usePixelStage(canvasRef, {
    background: STAGE_BACKGROUND,
    reducedMotion: false,
    drawActors: (frame: Frame) => drawActorPixels(frame, actor, HERO.x, HERO.y, { outline: RIM }),
  });

  // Once per dialog: the stage outlives StrictMode's second effect run, so it must not play twice.
  const played = useRef(false);
  useEffect(() => {
    if (played.current) return;
    played.current = true;
    // The words are in the dialog title (Korean stays in the DOM), so the effect's own text is empty.
    stage.play('level-up', { x: HERO.x, y: HERO.y, text: '', actor, palette: PAL.holy });
  }, [stage, actor]);

  return (
    <div className="plate levelup__stage">
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}

/**
 * The level-up dialog App shows over every screen while the store has a level to celebrate. It is the
 * app's Modal: focus starts on 계속하기; Escape or 계속하기 dismisses it; focus then goes to the screen's
 * `[data-autofocus]` control, else the control that had focus before, else the screen's `<h1>`. With
 * reduced motion it is words only.
 */
export function LevelUpOverlay({ level }: { level: number }) {
  const store = useGameStore();
  const reducedMotion = useReducedMotion();
  const faction = useGame((s) => s.save?.player.faction) ?? null;
  const cosmetics = useGame((s) => s.save?.player.cosmetics) ?? NO_COSMETICS;
  const hpId = useId();
  const dismiss = (): void => store.dismissLevelUp();

  return (
    <Modal title={`레벨이 올랐습니다. 이제 레벨 ${level}입니다.`} onClose={dismiss} preferScreenAutofocus describedBy={hpId}>
      <div className="levelup">
        {!reducedMotion && <LevelUpStage faction={faction} cosmetics={cosmetics} />}
        <p id={hpId} className="levelup__hp">{`전투 체력 ${heroMaxHp(level - 1)} → ${heroMaxHp(level)}`}</p>
        <div className="modal__actions">
          <button type="button" className="btn btn--ink" data-autofocus onClick={dismiss}>
            계속하기
          </button>
        </div>
      </div>
    </Modal>
  );
}
