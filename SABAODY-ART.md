# Sabaody: art guide

How the island is drawn, so that every new section looks like the same place. Painter: `sabaody-art.js`. Bubbles: `bubbles.js`. What stands where: `sabaody.js`.

## Rules
- Light comes from the upper left. Shadows lean to sea blue, lights to warm white: `tones(colour)` gives the six tones of any colour. Never use pure black or grey.
- One pixel is one pixel: nothing is scaled, everything is painted at its real size, with a fine dither between two tones and a dark blue outline.
- Trunks are at least three times as tall as a pirate, pale teal, fluted, with moss at the foot. They end in leaves and mist. The grove number is painted on them.
- Roots are thick tubes with stripes along them and moss on the back. Big ones pass over streets.
- Every street has water, a root or a trunk in sight.
- Buildings: round roofs, small dark windows under the dome, a pale front, moss on the ledge, a wooden board with a picture and no words. Two neighbours never have the same roof.
- Whatever stands in front of a pirate or an enemy turns transparent.
- The buildings are original designs. The famous landmarks need their own original design too: right place, right purpose, right mood, not a copy of the drawing in the series.

- Stones are blue-grey, cut in flat faces, with moss on the side of the light. Crates, barrels and signs are warm wood with moss on top. Dawn Island keeps its own simpler ones.
- A pale board over a door with a dark picture means that you can go in. Wooden boards are only decoration.
- Rooms are small and stay in the middle of the screen: one wall with windows and mint light, a counter, a rug, and a root of the great tree in a corner. The wares on the shelves are the real icons of what is sold.

## The districts, as they are built
| District | Colours | Light | What tells it apart | People |
|---|---|---|---|---|
| Lawless 1-29 | sea green, violet, rust | a violet veil, warm rings around fires and lanterns (`dusk`) | houses nailed together (`tin`, `tarp`, `keel`, `stack`, `cracked`), broken lamps, wanted papers, cages, black flags | rogues, bruisers, bounty hunters, dealers |
| Amusement 30-39 | pink, gold, red, purple, cyan | strings of coloured bulbs | the wheel, the coaster over the streets, the carousel, the dome | families, performers, pickpockets |
| Shipyard 50-59 | wood, rust, white, aqua resin | open sky, wide water | hulls on the slip, cranes, a ship in a bubble, saw-tooth roofs | workers, thieves |
| Waterside 60-69 | cream, terracotta, sky | the same as the Tourist District | tall rows of houses, canals, cafés, the clock tower, a mill, the small garrison of grove 66 | neighbours, Marines |
| Hotels 70-79 | cream, lavender, gold, white | clear | domes with golden ribs, rose gardens, pools, fountains, carpets | guests, porters |

Landmarks: 1 auction house (heavy, too grand, unsettling), 8 the kennel (hideout behind a palisade), 13 bar, 27 the old port, 33 the bubble dome, 53 the coating dock, 66 the garrison.

## Rules for new pictures
- A picture stands on its foot (`ox`, `oy`) and brings its own circles for the feet (`foot`), in pixels from there. Whatever is taller than a pirate is `tall`: it turns transparent when somebody stands behind it.
- Light that is really light (`glow`, bulbs) is painted after the outline.
- What moves is a list of pictures, made once for the whole archipelago.
