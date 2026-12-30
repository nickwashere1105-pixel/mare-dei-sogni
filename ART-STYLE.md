# Art style: the 8-bit rework

The rules for every picture in the game. Newer than `SABAODY-ART.md`: where the two differ on drawing, this one wins; that one still says what each district is and where things stand.
**(N)** = decided by Nick. Everything else follows from those decisions and may be corrected by him.

## The world since 2026-12-29 (look.js)
Approved by Nick after six reference pictures (top-down 16-bit RPGs). It wins over the World rules further down where they differ.
- Deep, warm colours; shadows turn to plum and navy. The painter's colours are swapped by `NEWLOOK.use(place)`.
- A busy ground: tufts, flowers, pebbles, grass that hangs over paths, stone ledges along the water.
- Houses: stone foot, plaster or boards, timber, shutters, lit windows, roofs of round tiles. Houses with their own shape keep it, with the same grain (`weather`).
- Everything that stands throws a long soft shadow down and to the right. A warm veil from the upper left, cool corners.
- Same 2x2 pixels, same maps, same collisions. Characters unchanged.
- Every place has it, Grove 13 and the Shopping District included. `?look=old` shows the old look everywhere (`KEEP` in look.js holds places that must stay old: none today).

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

A body of rubber (gumart.js) stays straight when it strikes: the feeling comes from a swelling arm that goes thin in flight, a fist that gets long and then flat, a body that bends back and snaps forward, and at most one soft bend on the way home. No zigzag (N).

The camera shakes by whole big pixels (even numbers), or the whole picture gets blurred.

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
What a fruit makes is drawn like everything else: whole drawings on big pixels, not smooth shapes and not clouds of dots.
- **Grid.** One art pixel is 2x2 on the 640x360 canvas. Positions, sizes and steps are even numbers. Nothing is turned or scaled freely: draw 8 or 16 directions (or 4 and a mirror) and keep them.
- **Size.** A person is about 10 art pixels wide and 22 tall. A hand is 2 or 3, a head 8. An effect in the hand is 4 to 8, a normal blow 12 to 24, a great one 30 to 60.
- **Tones.** Every matter has four: light, body, shade, deep. The shade turns toward violet or blue, never toward gray. Light comes from the upper left. No gradients, no blur, no `shadowBlur`, no see-through copies: a limb, a fist or a second image of a body is solid and outlined like the first one, or it isn't drawn (N). Two copies say more than six.
- **Edge.** (N) Bodies, and what is part of a body (limbs, hair, clothes, a form), have the black line at the sides (`#08060a`). What a fruit makes and is solid (metal, stone, dough, ice, petals) has an edge in its own colour, about half as bright. Light, wind, flame and force have no edge: their outermost tone is the darkest of their own colour.
- **Constructs** (hands, walls, spikes, metal arms, meteors, soldiers): build them from a few big pieces that can be told apart as a black silhouette. Show the matter with one sign, repeated a few times: rivets and hard white glints for metal, flat faces and one crack for ice, soft folds and round ends for dough, a pale rim and a hot core for a meteor. They rise in 3 or 4 whole drawings, stand still, and break into 4 to 8 pieces that fall and vanish.
- **Force you cannot see** (gravity, magnetism, a room): show what it does. Rings and arcs of one art pixel, in one pale and one dark tone, that change drawing every 80 to 130 ms; pebbles, dust and grass that move. Never a coloured veil over the picture.
- **Rhythm.** Gathering 2 to 4 drawings, the blow 1 or 2 with the biggest shape and the most light, the end 3 to 5 that get thinner and break up. 60 to 100 ms each. The drawing of the blow is on screen exactly while it hits.
- **Glow.** Two or three rings of flat, paler pixels (30%, 18%, 8%). White only in the middle of a blow, for at most two drawings.
- **Colours.** One leading colour for each fruit, so that friends can tell who did it, and the same one on its icon and its panel. Red on the ground is kept for warnings.
- **Warnings** on the ground keep their shape, size and time, and stay brighter than anything around them.
- **Limit.** One ability: at most 40 `drawImage`, 60 loose particles (2x2 squares), nothing painted from nothing in the frame of the blow. Prepare the drawings when the fruit is eaten.
- **Tools.** `DAWNART.still(rows, ink, edge)` (dawn-art.js) turns rows of letters into a picture on big pixels with its own edge; `SABAODYART.Sheet` with `tone()` paints round and shaded things, and its `canvas()` puts them on big pixels; `CHUNK` (chunk.js) draws the bodies: do not draw a second body. Whatever is drawn finer in the world is averaged on big pixels at the end of the frame (`CHUNK.whole`), and thin lines get lost there, so make them 2 wide from the start.
- **Icons.** 9x9 letters, a dark edge, three tones: one thing only, the hand or the matter in action, seen at 18 pixels.
- Cutscenes may use single pixels, with the same colours.

## Big figures in the menus

Where a menu is there to show a person or a thing, it uses fine pixels and a big figure (N). The world stays on 2x2 cells. bust.js paints the half figure of the creator on a sheet of 160x192, shown three times as big.

- Few flat colours: each matter has its own colour, a light, a shade and a deep one. No gradients, no half transparent pixels.
- Black does the drawing: a black line around every part, thicker upper eyelids, and big dark shapes in the hair on the side away from the light. The light comes from the upper left.
- Faces look a little to the right. Eyes and brows carry the character; the nose is one shadow, the mouth one line.
- Everything is built from the same choices as the small pirate (`WEAR.of`, `CC.LOOK`), so the two always match. Original faces only.

## Menus and HUD
- (N) **Night** (from pictures Nick sent 2026-12-30: `nick-ref2-*.png` in the project's mockups; replaces the sticker menus and the crimson blades HUD). Near black, flat panels with one thin pale line, four small white squares around what is chosen, a big pale brush-written word for the screen you are on (Damion), headings in Righteous, text in Poppins, white key caps. Rarity colours the cards. Original art only: nothing from the pictures' game.
- (N) Inventory and Equipment: cards on the left (equipped on top), the thing itself big in the middle with its story in brush letters, its numbers as lines on the right, the worn one beside it. Inventory, Equipment, Map and Journal are one book: Tab (View) turns the page.
- (N) Game screen: a little grey map upper left, the quest under it, life lower left, weapon card, quick item and moves lower right.
- (N) The look lives in `ui.css`. The screens that draw themselves (ship windows, dock, decorating, casino, Haki tree, shops) keep their own layout in the same style: thin pale frames, plain white pictures on the big buttons, a white main button; the ship's boards are drawn in `ship-ui.js`, the buttons are overridden in `ui.css`.
- (N) Shipyard bench and shops (pictures from Nick, 2026-12-30): the list on the left (parts of the ship, or cards of what is on the counter), the ship or the thing big in the middle with a few words under it, its numbers and the button on the right, key caps bottom right.
- (N) Map: the place as it looks, close on you, with zoom (wheel, Q / E, LB / RB, + and −) and dragging. What matters has a round mark with a little drawing of what it is (`map-ui.js`), the same drawings in the list beside it. Hidden treasure is not marked.
- (N) Text always fits: it wraps instead of being cut with dots, and no menu scrolls sideways. A colour of the game written on a menu goes through `ITEMS.ink`, which lightens dark ones.
- (N) Items in menus and on the weapon card may be smooth pictures (Nick 2026-12-29): `art/items/<id>.png`, added with `node tools/item_pictures.js <folder>`. The world and the hand keep the pixel icons.
- Places, order and keys of the buttons stay. Green still means go, gold still means are you sure; rarity, health, stamina and warnings keep their colours. Things of the world drawn on paper (the wanted poster) stay paper.
- Icons have a dark edge, the same light and pixel size as the world.

## Speed
- What never changes is painted once and kept (`PX.Shelf`). Places are painted ahead in `steps()` of at most 3 ms.
- Never `getImageData` in a frame. Many small squares go through `PX.pen`.
- Outdoors, stay under 110 `drawImage` and 15 `putImageData` a frame.
- Draw by code or from small letter grids. The 15 MB of `art/azure` are replaced by something much smaller.
- Drawing never touches the steps of the game or what is sent online.
