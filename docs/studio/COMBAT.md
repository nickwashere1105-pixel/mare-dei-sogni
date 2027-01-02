# Combat Design Documentation

All numbers: `combat-data.js` (balance there, never in systems). This page is the map; read the file for values.

| Topic | Where | Today |
|---|---|---|
| Move | `mv(m, wu, act, rec, stam, stag, lunge)` | damage multiplier, seconds, stamina, poise damage, step |
| Weapon classes | `WEAPONS`, `families.js` | katana(1/2/3), cutlass, greatsword, daggers, staff, spear, pistol, rifle, slingshot, knuckles, unarmed |
| Styles | `STYLES`, `STYLE_SKILLS` | one skill per style |
| Stamina | `CONFIG`, `RULES` | regen delay 0.65 s, exhaustion, heavy guard cost |
| Roll | `CONFIG` | 20 stamina, 0.42 s, invulnerable 0.04-0.30 s |
| Block / parry | `CONFIG`, `RULES.guard` | 80% reduction in a 110° arc; parry window 0.18 s; riposte ×2.5 |
| Poise / stagger | `RULES.steady`, enemy `poise` | no permanent stun-lock |
| Damage | `RULES.balance`, `progression.js` | weapon base × attribute scaling; `100/(100+defense)` |
| One-blow cap on healthy ordinary enemies | `RULES.cap` | grows with level |
| Enemy AI | `foe-ai.js`, `FOE_AI` | roles, tiers, attack tokens `[1,2,2,3]` |
| Telegraphs | `STRIKE.warn`, ground shapes | `!` on noticing; one mark, heavy two marks; unblockable "crush" |
| Fruits | `docs/fruits/STANDARD.md` | budgets are a PROPOSAL there |
| Players | — | no damage between players |

## Design rules
- Every mechanic states its purpose and its counter-play.
- A change of number is a change of `combat-data.js` plus `node tools/test_balance.js` / `test_foes.js`.
- Step 4 rules are off during the Admiral fight on purpose.
- UNDECIDED: target time-to-kill and deaths-per-boss; difficulty options; death penalty.
