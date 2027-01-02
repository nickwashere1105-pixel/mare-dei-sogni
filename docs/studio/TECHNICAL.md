# Technical Documentation

## Stack
Plain JavaScript (`'use strict'`, one global per module such as `window.COMBAT`), Canvas 2D, WebAudio, DOM menus. No engine, no bundler, no `package.json`. Pages: `index.html` (menu, creator), `game.html` (game, script tags in order). Online: WebRTC via `vendor/peerjs.min.js`, MQTT relay fallback (`relay.js`). The repository is public and served as a web page: **never commit secrets or keys**.

## Where things are
Root README describes each file in detail. Core: `game.js` (movement, combat, AI, HUD, render), `combat-data.js`, `anims.js`, `sprite.js` + `chunk.js`, `places.js`, `net.js`, `input.js`, `items.js`, `progression.js`, `fruits.js`.

## Rendering
640×360 canvas scaled to the window (`fitCanvas`), smoothing off. Entities are depth-sorted by feet `y`. The camera follows the player; scenes may lead it. Logic runs in fixed 1/60 s steps; drawing interpolates.

## Performance budget
60 fps (16.7 ms). Outdoors under 110 `drawImage` and 15 `putImageData` per frame. Never `getImageData` in a frame. Paint once and keep (`PX.Shelf`); build places in `steps()` slices of at most 3 ms.

## Save and online compatibility
- Saves: `localStorage` keys start with `mds.`; internal ids (`tide`, `pelt`…) and chest ids never change. Old saves must still load.
- A changed network message: raise `VERSION` in `net.js`. Run `node tools/stamp.js` before a release (once, at merge).

## Tests
`node tools/check_*.js` (fast, no browser). `node tools/test_*.js` (Playwright browser); `online` variants need the `peer` package (`PEER_DIR`). Developer mode: `game.html?dev=1` (needs the owner's key).

## Code rules
Smallest complete change. No new dependency. Data in data files, rules apart from drawing. The fruit hooks (`docs/fruits/STANDARD.md` §9) are the model for adding content without editing the core.
UNDECIDED: linting/formatting standard (none configured), CI (none).
