# Animation Standards

## Clock
Clips are in `anims.js`: keys `[moment, pose]` with moments **0 start · 1 end of wind-up · 2 end of active · 3 end of recovery**. Seconds (`wu`, `act`, `rec`) live with the move (`combat-data.js`). The drawing of the strike is on screen exactly while it hits. Animation never changes `arc`, `sweep`, `hits`, `radius` or timing; ask Combat for that.

## Rules (N unless noted)
- 6 to 8 whole drawings per movement; never a part pushed around.
- Walk: contact, down, passing, up, twice. 8 drawings per stride.
- Blow: guard, back, high, over, strike, through, settle, guard.
- Fruit abilities: 6-8 keys across startup, active, recovery.
- Rubber stays straight when it strikes. No zigzag.
- Camera shake in even pixels.

## Player states (code)
`move, attack, dodge, dodgeRec, stagger, hurt, useItem, parryWhiff, dead` plus block. Enemies: `idle, chase, windup, attack, recover, guard, parried, dead`. A new state is a programming change: agree it with the Programmer.

## Soulslike checklist
Anticipation visible before the hit · active moment clear · recovery long enough to punish (enemies) and to feel committed (player) · a heavy blow looks different from a light one already in the wind-up.

UNDECIDED: input-cancel windows as a written standard (today: `inputBuffer` 0.3 s, `comboReset` 0.7 s); jump and fall sets for non-flying pirates (not in the game).
