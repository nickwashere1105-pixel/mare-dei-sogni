# Level pass ("pass dei livelli")

Nick, 2027-01-02: a pass that gives rewards at every level, based on combat style and crew role, so that levelling is not boring. The tables below are the Director's first version; numbers live in one data file and may be tuned.

## Rules
- Every level from 2 to 100 gives one reward, handed over at once when the level is bought.
- **Even level = fighting style** (the pirate's style group, `CC.STYLE_GROUPS`). **Odd level = crew role** (the profession chosen at creation, `CC.PROFESSIONS`). Not the captain/officer/crew rank on the ship.
- **Every 10th level = milestone**, in place of the normal one.
- Paid once per level per pirate: the save remembers the highest level paid (`pass`). Respec, or the price reset of `fairReset`, never pays twice.
- A pirate already above level 1 gets the missing rewards once, on loading.
- Personal, no network messages. No new items and no legendary or mythical things. Nothing is lost if the bag is full (follow what treasures do).

## Style track (even levels), in turn
| Style group | 1 | 2 | 3 |
|---|---|---|---|
| swords | ironingot ×3 | stamtonic ×2 | steelplate ×1 |
| brawl | leather ×3 | bonemeat ×2 | medkit ×2 |
| martial | rope ×4 | stamtonic ×2 | herbtea ×2 |
| kick | leather ×3 | stamtonic ×2 | grillfish ×2 |
| pole | plank ×4 | medkit ×2 | ironingot ×3 |
| ranged | nails ×10 | smoke ×2 | glass ×1 |

## Role track (odd levels), in turn
| Profession | 1 | 2 | 3 |
|---|---|---|---|
| sword | ironingot ×3 | medkit ×2 | steelplate ×1 |
| nav | 300 Berry | rope ×4 | sailcloth ×3 |
| cook | rice ×5 | rawmeat ×3 | spice ×3 |
| doc | medkit ×3 | antidote ×3 | herbtea ×2 |
| wright | plank ×6 | nails ×12 | resin ×2 |
| sniper | nails ×8 | smoke ×2 | glass ×1 |
| helm | rope ×5 | pitch ×3 | sailcloth ×3 |
| arch | 300 Berry | glass ×1 | 400 Berry |
| music | 300 Berry | spice ×2 | 400 Berry |
| fight | stamtonic ×2 | bonemeat ×2 | medkit ×2 |

## Milestones
| Level | Reward |
|---|---|
| 10 | 1000 Berry + a clothing piece by style: swords bandana, brawl wraps, martial tunic, kick dockpants, pole vest, ranged goggles |
| 20 | 2000 Berry + bigmedkit ×3 |
| 30 | the epic weapon of the pirate's style: swords alvidamace (great blade styles) or kitetsu (other sword styles), brawl ironfist, martial ironfist, kick rootboots, pole kalgaraspear, ranged burnbazooka |
| 40, 60, 80 | 4000 Berry + steelplate ×4 |
| 50 | an epic accessory by role: wright and helm tidering, cook and doc glassbreath, music rattle, others firefly |
| 70 | bubblecoat |
| 90 | scalecoat |
| 100 | coralcrown + 20000 Berry |

## Screen
In the Character screen (K): a "Level pass" list with the current level, the next 10 rewards with icon and name, and the next milestone. Keyboard and controller. A toast names each reward when it arrives. Player text in English, like the rest of the game.

## Done when
A `tools/check_levelpass.js` shows: every id exists, every style group and profession has its three rewards, no level is paid twice, old saves load. Saves stay compatible.
