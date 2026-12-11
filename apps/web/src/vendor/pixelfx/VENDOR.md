# pixelfx (vendored)

- 출처: https://github.com/patch-gg/pixelfx (MIT, `LICENSE`와 `NOTICE.md` 참고)
- 커밋: `5294518ce7c72e48b6100a744596e0acf57f2826` (0.3.1)
- 꺼내는 방법: `git -c core.autocrlf=false archive 5294518ce7c72e48b6100a744596e0acf57f2826 <경로들> | tar -x`로 꺼내고
  `src/` 접두어를 뗀다. `core.autocrlf=false`는 커밋에 든 바이트(LF) 그대로 꺼내기 위해서다. 파일마다 `cmp`로 그 커밋의
  blob과 바이트가 같은지 확인한다.

## 파일

| 여기 | 원본 경로 |
|---|---|
| `LICENSE`, `NOTICE.md` | `LICENSE`, `NOTICE.md` |
| `core/act.js`, `actor.js`, `chain.js`, `color.js`, `font.js`, `fx.js`, `index.js`, `math.js`, `painter.js`, `particles.js`, `poses.js`, `rig.js`, `scene.js`, `shapes.js`, `sim.js` | `src/core/` 같은 이름 (`index.js`가 모두 다시 내보낸다) |
| `fx/ui/level-up.js`, `fx/ui/_lib.js` | `src/fx/ui/` 같은 이름 |
| `fx/ui/damage-number.js`, `fx/ui/crit-number.js` | `src/fx/ui/` 같은 이름 (Task 11 보스전) |
| `fx/impacts/hit-spark.js`, `crit-hit.js`, `shield-block.js`, `impact-frame.js`, `_lib.js` | `src/fx/impacts/` 같은 이름 (Task 11) |
| `fx/melee/claw-swipe.js`, `_lib.js` | `src/fx/melee/` 같은 이름 (Task 11) |
| `fx/melee/sword-slash.js` | `src/fx/melee/` 같은 이름 (Task 21. 무당의 기본 공격) |
| `fx/arcane/spell-charge.js`, `rune-circle.js`, `_lib.js` | `src/fx/arcane/` 같은 이름 (Task 11) |
| `fx/moves/holy-smite.js` | `src/fx/moves/holy-smite.js` (Task 11. `../holy/smite.js`를 import한다) |
| `fx/holy/smite.js`, `_lib.js` | `src/fx/holy/` 같은 이름 (Task 11) |
| `fx/spawn/poof.js`, `disintegrate.js`, `_lib.js` | `src/fx/spawn/` 같은 이름 (Task 11) |
| `fx/transitions/iris.js`, `_lib.js` | `src/fx/transitions/` 같은 이름 (Task 11) |

## 규칙

- 수정하지 않는다. 효과의 상대 import(`../../core/index.js`)는 이 배치에서 그대로 맞는다.
- TypeScript에는 `src/fx/pixelfx.ts` 하나로만 노출한다. 다른 파일은 이 폴더를 직접 import하지 않는다.
- 새 효과는 태스크에서 같은 방법(같은 커밋, `git archive`, `cmp`)으로 추가하고 위 표를 갱신한다.
