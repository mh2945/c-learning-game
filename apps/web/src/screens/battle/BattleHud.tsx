/** A gauge's cells: how many are lit for `value` of `max` (any life left lights at least one). */
function litCells(value: number, max: number, cells: number): number {
  if (max <= 0 || value <= 0) return 0;
  return Math.min(cells, Math.ceil((value / max) * cells));
}

interface GaugeProps {
  label: string;
  value: number;
  max: number;
  cells: number;
  /** What the last blow took: the cells it put out flash before they go dark. */
  lost: number;
  tone: 'hero' | 'boss';
}

/** A row of cells read as a meter; the number is written beside it. */
function Gauge({ label, value, max, cells, lost, tone }: GaugeProps) {
  const lit = litCells(value, max, cells);
  const litBefore = litCells(Math.min(max, value + lost), max, cells);
  return (
    <div
      className="battle-gauge"
      data-tone={tone}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${value} / ${max}`}
    >
      {Array.from({ length: cells }, (_, i) => (
        <i key={i} className="battle-gauge__cell" data-state={i < lit ? 'lit' : i < litBefore ? 'losing' : 'out'} />
      ))}
    </div>
  );
}

export interface BattleHudProps {
  playerName: string;
  bossName: string;
  hero: { hp: number; max: number; lost: number };
  boss: { hp: number; max: number; lost: number };
  focus: { value: number; max: number };
}

/** The most cells a boss gauge has: one per 10 hp up to this. */
const MAX_BOSS_CELLS = 12;

/**
 * The battle's numbers over the canvas, in the DOM so a screen reader can read them (design §7): the
 * hero's 10 verdigris cells and gold ink drops of focus at the left, the boss's seal-red cells at the
 * right, each with its numbers in words.
 */
export function BattleHud({ playerName, bossName, hero, boss, focus }: BattleHudProps) {
  const bossCells = Math.max(1, Math.min(MAX_BOSS_CELLS, Math.ceil(boss.max / 10)));
  return (
    <>
      <div className="battle-hud battle-hud--hero">
        <p className="battle-hud__row">
          <span className="battle-hud__name">{playerName}</span>
          <span className="battle-hud__num">{`체력 ${hero.hp} / ${hero.max}`}</span>
        </p>
        <Gauge label={`${playerName} 체력`} value={hero.hp} max={hero.max} cells={10} lost={hero.lost} tone="hero" />
        <p className="battle-hud__row">
          <span className="battle-hud__num">{`집중력 ${focus.value} / ${focus.max}`}</span>
          <span
            className="battle-drops"
            role="meter"
            aria-label="집중력"
            aria-valuemin={0}
            aria-valuemax={focus.max}
            aria-valuenow={focus.value}
            aria-valuetext={`${focus.value} / ${focus.max}`}
          >
            {Array.from({ length: focus.max }, (_, i) => (
              <i key={i} className="battle-drops__drop" data-full={i < focus.value} />
            ))}
          </span>
        </p>
      </div>
      <div className="battle-hud battle-hud--boss">
        <p className="battle-hud__row">
          <span className="battle-hud__num">{`체력 ${boss.hp} / ${boss.max}`}</span>
          <span className="battle-hud__name">{bossName}</span>
        </p>
        <Gauge label={`${bossName} 체력`} value={boss.hp} max={boss.max} cells={bossCells} lost={boss.lost} tone="boss" />
      </div>
    </>
  );
}
