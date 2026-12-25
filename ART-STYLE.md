# Art style: the 8-bit rework

The rules for every picture in the game. Newer than `SABAODY-ART.md`: where the two differ on drawing, this one wins; that one still says what each district is and where things stand.
**(N)** = decided by Nick. Everything else follows from those decisions and may be corrected by him.

## One pixel size
- (N) The world and everybody in it are **chunky**. One art pixel is a square of 2 × 2 on the 640 × 360 picture, always on even positions. No half pixels, no turning of finished pictures, no smooth scaling.
- (N) Only **cutscenes** use the fine size, 1 × 1: big figures, few colours, heavy black, dither for half-shadow.
- The map, the tiles (16 × 16 = 8 × 8 art pixels), footprints, hitboxes, reach and timing are never changed for a picture. A picture stands on its feet, and its feet are where they were.

## Characters
- (N) The men and women of the approved samples are the standard. Front view: a man is 31 art pixels tall, a woman 29, hair and head about 12 or 13 of them.
- (N) In the world they stand as tall as before: about 22 art pixels (44 on the screen), drawn again by hand at that size in `chunk.js`, never shrunk. The bigger drawings above are for the character creator and portraits.
- A stride is 8 whole drawings. No shadow under whoever stands on the ground; only a body in the air has one.
- Everything stands on even pixels: camera, bodies, houses. Pictures of Sabaody pass through `bigger` in `sabaody-art.js`, which keeps one colour for every 2x2 pixels and saves the dark lines.
- (N) Women: soft shoulders, narrow waist, full hips and thighs, arms bent a little outward so that the waist shows. Men: wide shoulders, arms away from the body.
- (N) Edge: **black on everybody who lives** (players, townsfolk, enemies, bosses, with what they wear). It runs only at the sides and in gaps; hair and feet end in their own colour.
- (N) No shadow on the ground behind anybody.
- Face: narrow, framed by hair. Two-pixel lash, two rows of eye with the colour toward the nose and white outside. No brows, at most one pixel of mouth.
- Hair: three to five uneven clumps with a broken top edge, in three flat tones.
- Shading: light from the upper left, two or three flat tones, the dark one shifted toward red or violet. Large patches by form (chin, inside of the arms, folds), no gradients, no dither on people.
- Everything worn stays visible, and the colours chosen in the creator stay the player's.
- The cast is original. Nobody from the series is redrawn.

## Movement
- (N) Smooth: six to eight whole drawings for each movement. Every drawing is a complete body, never a part pushed around.
- Walk: contact, down, passing, up, then the same with the other leg. Arms swing against the legs. The body is one pixel lower on "down" and one higher on "up".
- Blow: guard, back, high, over, strike, through, settle, guard. The strike is on screen exactly while the clip in `anims.js` hits. `arc`, `sweep`, `hits` and `radius` are read from there and never edited.
- Four views as today: front, back, side, and the side in a mirror.

## World
- (N) Edge: **never black in the background** (ground, houses, trees, props). It is a darker shade of the colour it closes (wood, stone, leaves), so that nothing is cut out of the world.
- Same light as the people, but quieter: fewer tones, less contrast, so that whoever fights is seen first.
- Ground: two or three close tones and a few loose marks. Grass ends in uneven tufts, water in one pale line.
- Dawn Island gets the same trees, stones, shores and wood as Sabaody.
- Every place has one palette of at most 48 colours. Shared by all: edge, skin, wood, stone, white. Its own: ground, leaves, water, roofs.

| Place | Its own colours |
|---|---|
| Dawn Island | warm green, straw sand, clear blue |
| Sabaody, streets | turquoise, pale teal trunks, cream stone, coloured domes |
| Lawless groves | sea green, violet, rust |
| Park | pink, gold, red, cyan |
| Shipyard and port | wood, rust, white |
| Hotels | cream, lavender, gold |
| The ship | honey wood, brass, navy |

## Light, fruits and Haki
- Hard-edged shapes in two or three flat tones. A glow is a ring of paler pixels, not a blur.
- Limbs and copies are solid, never see-through.
- Warnings on the ground keep their shape, size and time, and stay brighter than anything around them.

## Menus and HUD
- (N) **Pirate ship**: wooden frames, parchment pages, rope and brass, chunky pixel letters. Two grounds, each with its own ink (`ui.css`): wood has cream letters, paper has brown ones. A colour of the game that is written on paper goes through `ITEMS.ink`.
- One look for all three of today (dark glass, casino blue, ship wood). Places, order and keys of the buttons stay.
- Dark brown on parchment for reading. Rarity, health, stamina and warnings keep their colours.
- Icons have a dark edge, the same light and pixel size as the world.

## Speed
- What never changes is painted once and kept (`PX.Shelf`). Places are painted ahead in `steps()` of at most 3 ms.
- Never `getImageData` in a frame. Many small squares go through `PX.pen`.
- Outdoors, stay under 110 `drawImage` and 15 `putImageData` a frame.
- Draw by code or from small letter grids. The 15 MB of `art/azure` are replaced by something much smaller.
- Drawing never touches the steps of the game or what is sent online.
