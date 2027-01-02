# Production Pipeline

## Steps for every task
1. **Understand** the asset or feature; restate it in one line.
2. **Dependencies**: which departments, which files, which open questions.
3. **Requirements**: sizes, timings, budgets from these documents. Missing = ask, mark UNDECIDED.
4. **Approach**: short proposal. If it changes Nick's goal, ask; otherwise proceed.
5. **Produce** the real thing (code, drawing code, numbers, sheet, document), not a description of it.
6. **Review**: run the checks, look at it in the game (screenshot or short run).
7. **Document**: update the studio document or file note it changes; add to the decision log if a standard moved.
8. **Hand off**: write what the next department needs.

## Feature order (when several departments are needed)
Director brief → Combat / World / Enemy design (numbers, states, places) → Character and Environment art → Animation → VFX, Audio, UI → Programmer → Technical Artist (integration, performance) → Director review → Nick.
Small tasks skip the steps they do not need.

## Handoff note (in the pull request description)
```
Delivered: <files>
Specs: <sizes, timings, ids>
Needs next from: <role>: <exactly what>
Open / UNDECIDED: <...>
Checked with: <commands run, screenshots>
```

## Git
One branch per thread, small pull requests, never push to `main` directly. Merge your own pull request without asking once the definition of done is met (N). Before editing a shared core file (`game.js`, `combat-data.js`, `net.js`, `anims.js`, `sprite.js`, `items.js`) look at open branches and say so in the handoff. `VERSION` and `stamp.js` at merge only.

## Definition of done
Works alone and online (if it touches play) · relevant `check_*` / `test_*` pass · old saves load · within performance budget · documented · Director review passed.
