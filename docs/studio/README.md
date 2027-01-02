# Studio documentation

The source of truth for every department working on **Mare dei Sogni**. It describes the game that exists in this repository (checked on `main`, net `VERSION` 117, 2027-01-02) and how the studio works on it.

## Order of authority
1. What Nick says now.
2. The code and its data files. Numbers live there, not here.
3. `ART-STYLE.md` for drawing, then `SABAODY-ART.md`, `docs/fruits/STANDARD.md`, `docs/QUEST-*.md`.
4. These studio documents.
5. `README.md` at the root (detailed, but stale in places).

A studio document that disagrees with 2 or 3 is a bug: report it and fix it in the same pull request.

## Words used here
- **ESTABLISHED**: in the code or in a style file. Unmarked text is established.
- **(N)**: decided by Nick (as in `ART-STYLE.md`).
- **UNDECIDED**: nobody has decided. Do not invent a value; ask (see `DECISIONS.md`).
- **PROPOSAL**: a studio suggestion, not binding until Nick accepts it.

## Documents
| File | What |
|---|---|
| `DECISIONS.md` | Open questions, conflicts for Nick, decision log. **Read first** |
| `GDD.md` | Game design |
| `ART-BIBLE.md` | Identity and visual direction |
| `PIXEL-STYLE.md` | Pixel art rules |
| `CHARACTERS.md` | Character design standards |
| `SPRITE-SHEETS.md` | Sprite and drawing specifications |
| `ANIMATION.md` | Animation standards |
| `COMBAT.md` | Combat design |
| `VFX.md` | Effects |
| `UI.md` | Interface |
| `AUDIO.md` | Sound and music |
| `TECHNICAL.md` | Engine, architecture, tests, budgets |
| `NAMING.md` | Asset and file names |
| `PIPELINE.md` | How work moves from request to merge |
| `DEPARTMENTS.md` | The 12 roles, who owns which files, who depends on whom |
| `roles/_SHARED.md` + `roles/NN-*.md` | The working brief of each role thread |
