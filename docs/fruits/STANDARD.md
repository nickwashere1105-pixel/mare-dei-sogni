# Devil Fruits: audit, shared standard and hooks

Written from the code of `main` after pull requests 73 and 74. The numbers below that start with "budget" are proposals: change them here first, then in a fruit.

## 1. How fruits work today

| Question | How it works |
|---|---|
| Registration | `COMBAT.FRUITS` in `combat-data.js` (`F(...)` = a fruit, `M(...)` = an ability). `items.js` makes a `fruit_<id>` item from each one. New fruits register through `fruits.js` (section 9) |
| Getting one | Chests (`treasure-core.js`), Marine Captain loot (1 in 100), the Test Chest. `off: true` or no moves = never drops, Test Chest only. One fruit per life; eating one takes away swimming |
| Abilities | Keys Z, X, C (pad: RB + X, Y, B), `useFruit(i)` → `startMove('fruit')`. A move with `parts` runs its own code every step; the others use `shot`, `zone`, `range` or `radius`, drawn by `castFx` from their `look` |
| M1 | The weapon's combo (`WEAPONS`, `STYLES`). Neko claws, Gura fists and Seiryu fists replace it; the technique key (Tab) puts the weapon back in the hand |
| Passives | No common system. Fields such as `slip`, `melee`, `hp`, and code per fruit (`gm()`, `catMod`, `quakeMod`, `seiMod`). Three gauges exist: Momentum, Quake Charge, Resolve |
| Damage | `dmg × (0.72 + willpower × 0.022 + level × 0.006) × (1 + mastery bonus)`, then `100 / (100 + enemy defense)` |
| Cooldown | `cd × (1 − mastery bonus)`. Mastery: 5 levels by default (+6% damage, −4% cooldown each), 10 for some fruits |
| Targeting | Lock-on or the facing direction; `range` + `arc`, `radius`, shots, zones. Walled places need a clear line |
| Bosses | Strong enemies (not `weak`) are stunned 55% as long. The Admiral is never frozen or held: stun costs them posture, burns and stuns hit their light body |
| Players | **There is no damage between players.** Only enemies hit pirates |
| Online | Each machine runs its own pirate. A guest's hit goes to the keeper of the place, who checks it (`cleanSt`). Friends see abilities from the `ab` message and each pirate's picture (`packMe`) |
| Saving | `mds.save.v1` keeps the fruit and its mastery. Old saves may name fruits that no longer exist: read `(COMBAT.FRUITS[p.fruit] \|\| {})` |

In the game today: Gomu (with Gears 2-5), Neko Leopard (with Hybrid), Gura, Uo Uo Seiryu (hybrid and full dragon), Ope (unfinished, `off`). Bara, Suna, Hie, Mera, Goro and Tori were taken out; their data is in commit `a976371` (`bara.js` still loads).

## 2. Ope Ope today

| Status | What |
|---|---|
| Done | ROOM on G (`room.js`: radius 240, stays until closed, no cost, online). Shambles on Z (`shambles.js`: 8 s, 18 stamina, no damage, moves enemies, crates, barrels and stacks; online, checked by the keeper) |
| Partly done | Out of the chests (`off: true`) until it has a kit |
| Missing | Abilities on X and C, its own M1, a real passive, a mastery sheet, the MES |
| Broken | Nothing found in ROOM or Shambles. The bug that let Marine Captains drop it was fixed in pull request 73 |
| Reusable | `room.js`; the targeting of Shambles (`shPick`, `shWhy`, `shEnds`); "the keeper checks, then tells everybody" for anything that moves another body |

**MES: nothing of it survives** in the repository or its history (searched every commit). No design for a grab or an execution is written anywhere. The old Ope of `a976371` had only Room, Shambles and Gamma Knife. The handoff names Amputate, Counter Shock and Gamma Knife as ideas. The handoff also asks whether 240 is the right size for ROOM.

## 3. What every fruit has

- **One identity**, written at the top of its brief: strength, weakness, range, defense, mobility, control, utility. A fruit is never best at everything.
- **M1**: its own chain of 3 or 4 hits, with startup, active and recovery for each, and a finisher. Tab gives the weapon back. A fruit whose identity does not need its own M1 may keep the weapon: say so in its file.
- **Z, X, C**: opener, control or movement, finisher. For each: name, purpose, input, animation, effect, hitbox and targeting, damage, range, cooldown, startup and recovery, control, what bosses do, combos, how to counter it.
- **Passives**: one or two. No new gauge unless the fruit cannot work without it.
- **No forced transformation** for Paramecia or Logia. Awakenings are not part of this step.
- **Animation**: six to eight drawings for each movement (Nick). Each M1 hit and each ability has 6 to 8 keys spread over startup, attack and recovery, and its effect changes at the same pace.
- **Its own file**: icon, drawing, effects, sounds, rules and numbers. Rules and drawing are separate functions, because the character drawings are being replaced.
- **Outlines** (Nick): characters keep their black outlines, so bodies, forms and limbs that a fruit creates are outlined like characters. The soft outline in the object's own colour is for backgrounds only.
- **Original pixel art and synthesised sound only.** Flat 2D, solid limbs are never see-through, no copies of drawn characters or logos.
- **No placeholders**, and every effect ends by itself.

## 4. Budgets (proposal, base numbers before level and willpower)

For scale: Gomu 140 dmg / 4.2 s and 300 / 20 s, Neko 215 / 5.5 s and 400 / 20 s, Gura and Seiryu (legendary) 540-620 / 12-15 s.

| | Damage | Cooldown | Stamina | Stagger | Startup | Recovery |
|---|---|---|---|---|---|---|
| Z | 160-260 | 5-9 s | 18-26 | 40-80 | 0.25-0.45 s | 0.25-0.5 s |
| X | 100-320 | 10-15 s | 28-36 | 60-120 | 0.3-0.55 s | 0.3-0.6 s |
| C | 320-500 | 18-24 s | 40-48 | 90-150 | 0.5-0.8 s | 0.6-0.85 s |

- A legendary fruit may go 15% higher in damage. A move that controls a lot does the low end.
- Many small hits add up to the band, they do not add to it.
- M1: multipliers of the chain add up to 3.5-4.6 (a katana chain is about 3.35, faster). Startup 0.09-0.2 s. Base attack: `W.handAtk(1.24)`, the default.
- Passives: at most about 15% of damage, speed or damage taken, and only under a condition.

## 5. Control, bosses and players

- A **hold** (frozen, pinned, stuck, lifted) lasts at most 2 s on ordinary enemies and 55% of that on strong ones. After it, nobody can be held again for 3 s. `fruits.js` does this for every status with `hold: true`.
- **Slow**: never below 0.45 of normal speed. Pulls and pushes: at most 120.
- **Bosses**: nothing holds the Admiral. A hold costs them posture. No ability kills a boss outright or skips a phase. Haki's once-a-fight rule is its own.
- **Players**: abilities do not harm friends. Where the request says "players", there is nothing to apply it to until Nick asks for fighting between players. Do not add it in a fruit.
- Level cap 100. Ordinary enemies grow with the crew's level, so budgets are not tuned for level 1.

## 6. Targeting

Locked enemy first, then the nearest in front. Use `W.targets()` (it already leaves out what is behind walls). Anything that moves a body uses `W.settle` and `W.walkable`, never crosses the edge of an arena, and asks the keeper when it moves an enemy.

## 7. Online

- Put nothing new in `net.js` or `game.js`. A kit talks with `W.send(fruit, event, data)` (keeper to everybody), `W.request(...)` (to the keeper) and `W.answer(friend, ...)`; they arrive in the kit's `net(from, event, data, W)`.
- `W.keeps()` says whether this machine runs the enemies. Only it moves or holds them. Check every number that arrives with `W.num`.
- What a friend must see all the time goes in `pack(p)` (at most 8 numbers, read as `q.fk`).
- Statuses left on enemies travel by themselves.
- Drawing and sound must work from what arrives: a friend's machine never runs your `attack`.

## 8. Tests each fruit needs

1. `node tools/test_fruits.js compare <copy of main>`: the other fruits are identical.
2. `node tools/test_fruits.js online <copy of main>` (needs the npm package `peer`, `PEER_DIR=...`): nothing changed online.
3. Its own `tools/test_<id>.js`: every ability hits, respects cooldown and stamina, works on an ordinary enemy, a captain and the Admiral, works for a guest, and leaves nothing behind after its time, a death, a change of fruit and a change of place.
4. The `tools/check_*.js` scripts.
5. A look at every movement in a screenshot, and the frame time in a crowded fight (limit 16.7 ms; many `drawImage` calls hitch, use `ImageData`).

## 9. Hooks (`fruits.js`)

A fruit edits only `fruit-<id>*.js` (more files are fine: add their `<script>` tags beside its own), `tools/test_<id>.js` and `docs/fruits/<id>.md`. It does not edit `game.js`, `combat-data.js`, `anims.js`, `net.js` or `sprite.js`, does not raise `VERSION` and does not run `tools/stamp.js` (stamp once, when merging). A missing hook is a change to the shared code: ask for it.

```js
FRUITKIT.add({
  id, fruit /* a new entry */ or moves /* more moves for Ope */, casts, icons, status, run: { 'cast:name': (p, m, dt, W) => {} },
  // every hook is optional
});
```

`W` is what a kit can reach: `player, mates, enemies(), crew(), targets(), keeps(), damage(t, m, angle), abilityDamage, cooldownOf, spend, canAct, startMove, input, handAtk(mul), mastery(), strong(t), movable(t), heal(share), place(), walkable, clear, settle, obstacles(), smash, wall(o), unwall(o), send, request, answer, num, later, EFX, ZONES, projectiles, particles, floater, toast, tone, noise, spark, camera(), shake, freeze, save`.

| Hook | When, and what it may return |
|---|---|
| `attack(kind, p, W)` | M1 and the rest: `light`, `heavy`, `dodgeAtk`, `counter`, `skill`. Return `{ cast, mv, atk? }` or nothing (the weapon) |
| `use(i, ability, W)` | Before Z, X or C starts. `true` = done by the kit |
| `veto(kind, move, p, W)` | A text refuses the move and shows it |
| `cast(F, move, cast, mine, W)` | Effects of an ability, also for friends. `true` = no common effects |
| `sound(slot, W)` | `true` = no common sound |
| `hit(t, move, angle, dmg, W)` | Return a status `{ k, time, v }` to leave it, in place of the move's own |
| `deal(t, move, p, W)` | Multiplier for damage |
| `hurt(enemy, dmg, poise, p, W)` | `'dodged'`, `'none'` or `{ dmg, poise }` |
| `stat(k, p)` | Multiplier, like `gm()`: `speed`, `regen`, `dodge`, ... |
| `tick(p, dt, W)`, `air(p, dt, W)` | Every step for its owner. `air` returning `true` = the kit looks after height |
| `dodge(p, W)`, `gear(p, W)` | `true` = replaces the dodge, or the G key |
| `floor(x, y, W)` | `true` = can walk there although the ground says no |
| `body(ctx, p, pirate, opts, fx, clip, now, S, W)` | `true` = the kit drew the pirate (owner and friends) |
| `zoom(Z, W)` | Every frame on Dawn Island, for every kit: raise `Z.v` (at most 2) to draw the view back |
| `under(ctx, now, W)`, `things(add, ctx, now, W)`, `over(ctx, now, W)` | Drawing below, sorted with bodies, above. Called for every kit, whoever holds the fruit |
| `world(W, dt)` | Every step, for every kit: what stays in the world |
| `reset(p, W)`, `leave(W)` | Fruit gone, changed or death; place changed or room lost |
| `pack(p)`, `net(from, event, data, W)` | Section 7 |
| `hud(p, F, W)`, `hudKey(p)`, `sheet(F, W)` | HTML under the abilities, what makes it redraw, HTML on the fruit page |
| `style`, `skill` | Name of the M1 style, label of the skill key |

A status: `{ hold, max, boss, slow, tint, draw(ctx, enemy, now, mark), tick(W, enemy, dt, mark), shape(enemy, now, mark) }`. `light: true` also stays on the Admiral's body of light; `snuff: true` shuts that light down while it lasts. `shape` changes how the body is drawn: `{ sx, sy, lift, rot }`, or nothing.

`node tools/test_fruits.js hooks` checks every hook with the test fruit in `tools/fixtures/`.
