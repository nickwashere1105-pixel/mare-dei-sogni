# Decisions and open questions

Only Nick closes a question. Until then, work with the "For now" column and do not build anything that would be expensive to undo.

## Conflicts between the studio brief (2027-01-02) and the existing game
| # | The brief says | The game today | For now |
|---|---|---|---|
| C1 | A commercially viable indie game | An unofficial, **free** One Piece fan game (names, characters, fruits). It cannot be sold without a licence from the rights holders | Keep it free and unofficial. Quality target stays "commercial grade". Selling would need an original setting: Nick's call |
| C2 | A "game engine" | No engine: plain JavaScript on a 2D canvas, no build step, no package manager | Keep it. Do not propose an engine port |
| C3 | Precise hitboxes and hurtboxes | Blows are tested with reach, arc, radius and shapes on the ground; enemies are circles. No per-frame hit/hurt boxes | Keep the current model |
| C4 | Soulslike RPG | Has stamina, roll with invulnerability, parry, poise, telegraphs, lock-on, rest points that bring enemies back. No loss on death (`CURRENCY.deathLoss = 0`), most enemies in early areas die fast | Keep. Death penalty is Q1 |
| C5 | Jumping and falling "if applicable" | Only some fruits and forms jump or fly | No general jump |
| C6 | "Original" game world | `ART-STYLE.md` (N): the crew and the enemies drawn are original; the setting and several clothes, weapons and bosses are from the series | Follow `ART-STYLE.md`; new art is drawn new, never copied |

## Open questions
| # | Question | Asked by |
|---|---|---|
| Q1 | Should dying cost something (Berry, dropped loot, nothing)? | Director |
| Q2 | Should there be music outside boss and quest fights? None exists elsewhere | Audio |
| Q3 | Blood: how much, and for which weapons? No general rule | VFX |
| Q4 | Which language is the game's text? Today English, Nick writes Italian | UI, World |
| Q5 | Which platforms are supported (desktop browser + controller today; touch and mobile are not built) | UI, Tech |
| Q6 | What comes after quest 2 in the main story? | World |

## Decision log
Newest first: `date · decision · who · where it is applied`.

- 2027-01-02 · Pull requests are merged without asking Nick first · (N) · `PIPELINE.md`
- 2027-01-02 · The studio documents describe the existing Mare dei Sogni, not a new game (reading of Nick's brief) · Director · `docs/studio/`
- 2027-01-02 · The Kizaru boss fight is set aside for now · (N)
- 2027-01-02 · The `ponytail` skill is used in every thread · (N)
