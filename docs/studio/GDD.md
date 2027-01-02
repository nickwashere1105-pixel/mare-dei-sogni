# Game Design Document

## Pitch
Create your pirate, gather a crew (1 to 5, online), board your ship and set a course for Sabaody. Top-down pixel-art action RPG with Soulslike combat: stamina, commitment, readable warnings, parry and roll.
Unofficial free fan game (see C1 in `DECISIONS.md`). Original tone to keep: a warm sea adventure with hard, fair fights.

## Pillars (PROPOSAL, drawn from what the game already does)
1. **Your pirate.** Every choice and every piece of clothing is seen, everywhere.
2. **Fights you can read.** Each blow has a wind-up, an active moment and a recovery; the picture and the hit are the same clock.
3. **A crew.** Everything works alone and with friends.
4. **A world worth walking.** Places are dense, lit and full of things to find.

## Core loop
Explore a grove → fight → find chests, materials and Berry → level up (Training Post), equip, learn Haki, master weapons and fruit → improve the ship → go further / take the next quest.

## What exists
| Area | State | Detail |
|---|---|---|
| Start menu, creator (races, homelands, backgrounds, styles), lobby | built | `data.js`, root README |
| Places: ship, Sabaody (79 groves), Dawn Island (old start) | built | `places.js`, `sabaody*.js` |
| Quests | 1 "The Ship That Returned Empty", 2 "A Beautiful Disaster" | `story*.js`, `quest2*.js` |
| Bosses in quests | Salvage Enforcer, Hakuba | |
| Admiral (Kizaru) fight | in progress, set aside (N) | `admiral*.js` |
| Progression | levels to 100, 6 attributes (vit, end, str, dex, tec, wil), respec | `progression.js` |
| Weapons | named weapons with two moves each, family mastery 1-5 | `families.js`, `swords.js`, `arms*.js`, `blades*.js` |
| Devil Fruits | one per pirate, taking away swimming | `combat-data.js`, `fruit-*.js` |
| Haki | skill tree, one point per level | `haki.js` |
| Equipment | 8 slots (main, off, third, head, body, legs, acc1, acc2) | `items.js`, `wear*.js` |
| Ship | shared, upgradable, rooms, voyages, contracts | `ship-*.js` |
| Kitchen and potions | 8 dishes, 8 potions, two minigames (ship cook and doctor) | `kitchen*.js` |
| Sword forge | the shipwright makes blades, graded by a minigame | `forge*.js` |
| Shops, casino, treasures | built | |
| Co-op | up to 5, no damage between players | `net.js`, `crew.js` |

Levels are expensive on purpose since 2026-12-31 (quest 1 ends around level 4): `progression.js`.

## Death and rest
Dying: back to spawn (on the ship, in the infirmary), nothing lost. Healing flasks (3) refill by **resting**, not by dying; resting brings enemies back when playing alone.

## UNDECIDED
Main story beyond quest 2, death penalty, ending, difficulty options, music outside fights, localisation, platforms. See `DECISIONS.md`.
