# Asset Naming Conventions

These are the conventions already in use; follow the neighbour.

| Thing | Pattern | Example |
|---|---|---|
| Game module | `kebab-case.js`, by feature: `<feature>-core.js` rules, `-data.js`, `-art.js`, `-ui.js`, `-view.js` | `story-core.js` |
| Fruit | `fruit-<id>[-art].js`, `tools/test_<id>.js`, `docs/fruits/<id>.md` | `fruit-hie.js` |
| Item id | short lowercase, no separators; **never renamed** (saves) | `nidaikitetsu` |
| Item picture | `art/items/<id>.png`; fruit `fruit_<id>.png` | `fruit_gomu.png` |
| Art originals | `art/<topic>/source/` | `art/mobs/source/` |
| Effect bitmaps | `fx/<owner>-<what>.png` | `fx/bako-name.png` |
| Tools | `tools/make_<x>.py|js` builds art, `check_<x>.js` fast check, `test_<x>.js` browser test | |
| Docs | `docs/QUEST-NN.md`, `docs/fruits/<id>.md`, `docs/studio/*.md` | |
| Branch | the branch your session was given | |

Animation names inside code: lowercase (`idle`, `walk`, `run`, `guard`, `attack`…), fruit casts `cast:<name>`.
