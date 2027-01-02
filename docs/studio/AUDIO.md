# Audio Guidelines

## What exists
- **All sound is synthesised** with WebAudio; there are no audio files.
- `game.js`: `tone(freq, dur, type, vol, slide, delay)`, `noise(dur, vol, freq, delay)` and the `SFX` table (swing, heavy, hit, block, parry, roll, hurt, heal, die, shot, step, telegraph, crush, felled).
- Fruits, weapons and places have their own sounds in their files; `ship-fx.js`, `treasure-ui.js`.
- Music: the Admiral (three pieces, `admiral-sound.js`), the Enforcer (`enforcer.js`), Hakuba (`hakuba.js`). No music elsewhere.

## Rules
- Original and synthesised only (as for fruits); no copied melodies. Adding audio files is a Director + Nick decision.
- A warning sounds before the blow it announces, and is never covered by the blow's own effects.
- Weight: light < heavy < crush in length and low end.
- Reuse noise buffers (`hiss`); never build thousands of samples at the moment of an impact.
- Respect the sound on/off setting (`soundOn`).

UNDECIDED: music direction for exploration (Q2), a shared mixer with volume buses and levels, ambience per district.
