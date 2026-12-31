// The Shipyard District, groves 51 to 59. Grove 50 (grove13.js) is its northern gate. The coater of the crew's ship works in grove 53, the first thing you see when you come over the bridge.
'use strict';
{
  const { city, add } = SABKIT, { T } = PLACES, { sin, round } = Math, { P, Sheet } = SABAODYART, X = SABPARTS;
  // a dry dock, seen from above: steps of stone down to a wet floor, the gate toward the sea. w, h in tiles
  const pit = (g, ox, oy, x, y, w, h) => { const S = new Sheet(w * 16, h * 16); for (let j = 0; j < h * 16; j++) for (let i = 0; i < w * 16; i++) { const d = Math.min(i, w * 16 - 1 - i, j, h * 16 - 1 - j), k = Math.floor(d / 7), n = SABAODYART.noise(i * 3, j * 3); if (k < 3) S.tone(i, j, P.stone, .8 - k * .16 - (d % 7 === 0 ? .22 : 0) - ((i + j * 2) % 17 === 0 ? .1 : 0) + (j < h * 8 ? -.05 : .06)); else S.tone(i, j, n > .58 ? X.C.resin : P.stone, n > .58 ? .3 + (sin(i * .3 + j * .8) > .8 ? .4 : 0) : .3 + (n - .5) * .5); } for (let j = 0; j < h * 16; j++) for (let i = 0; i < 9; i++) S.tone(w * 16 - 9 + i, j, P.wood, .66 - (j % 9 === 0 ? .24 : 0) - i * .02); g.drawImage(S.canvas(), ox + x * 16, oy + y * 16); };
  add('sab-yard', () => {
    const C = city('sab-yard', 188, 112);
    // the streets every grove hangs on: down from the bridge, across to the lawless groves, around the two harbours
    C.land(62, 20, 18, 15); C.land(58, 50, 34, 16, .92); C.land(62, 86, 16, 13); const S = T.STREET; // yards of beaten stone: here people work, nobody mows
    C.way([[61.5, 0], [61.5, 16], [60, 32], [62, 52], [62, 80], [61.5, 112]], 6); C.way([[0, 53.5], [22, 54], [42, 52], [62, 52], [88, 51], [112, 52], [135, 51]], 5);
    C.way([[60, 19], [45, 17], [32, 29], [15, 33], [16, 54]], 4); C.way([[60, 34], [76, 36], [98, 36], [118, 37], [135, 38], [135, 51]], 4); C.way([[20, 54], [13, 68], [24, 89], [44, 90], [62, 86]], 4); C.way([[62, 80], [84, 81], [104, 84], [126, 80], [135, 66], [135, 51]], 4);
    C.dock(12, 108, 49, 3); C.pier([[45.5, 90], [45.5, 108]], 3); // the berth of the crew’s ship: a quay in front of the sail loft, a pier from the street, and the bridge to the south
    C.lamp([57, 8], [66, 8], [57, 24], [57, 44], [67, 46], [54, 50], [32, 57], [78, 48], [100, 48], [66, 72], [57, 90], [66, 98], [66, 108], [90, 39], [112, 41]); C.sign([67, 22], [56, 56], [67, 78]);
    C.post(56, 6, 'The Shipyard, groves 51 to 59. North: grove 50 and the Tourist District.'); C.post(67, 30, 'East: grove 53, the coating dock. Look for the ship in the bubble.'); C.post(4, 50, 'West: the lower lawless groves. The yard answers for nothing beyond this bridge.'); C.post(56, 98, 'South: the Waterside District, groves 60 to 69.');

    C.grove(51, 'The Timber Yard', 28, 20, () => { // tree trunks come in by water, planks go out by the street
      C.land(0, 0, 22, 17); C.field(-13, -3, 28, 8, S); C.field(12, 9, 16, 8, S); C.tree(-9, -3, 4, 51, [[200, 3], [120, 3], [330, 2]]); C.house(0, -12, 11, 6, 3, 'saw'); C.water(-21, 4, 9, 6, T.DEEP); C.pier([[-12, 8], [-20, 8]], 2);
      C.row('logs', [[14, -3], [18, 0], [13, 3], [-4, 13], [0, 16]]); C.row('planks', [[1, 1], [6, 1], [-1, 4]]); C.put('sawbench', 9, -3); C.put('derrick', 3, 9, 1); C.put('bollard', -13, 11); C.house(17, 10, 9, 5, 4, 'store'); C.row('logs', [[14, 18], [20, 18]], 1); C.row('planks', [[27, 13], [27, 16]], 1); C.lamp([-4, -2], [15, 16]); C.stall([10, 14]); C.put('capstan', 12, 9);
      C.bit([13, -7, 'coil'], [-3, -4, 'pots']); C.box([10, 1, 'crate'], [2, 6, 'stack']); C.rock([-14, -11, 9]); C.foam([-15, 14, 5], [18, -10, 5]); C.pebble([-6, 5]); C.folk([4, -1, 11, 0], [-8, 9, -11, 8], [7, 5], [13, 16, 24, 17]); C.look(9, -2, 'The blade is taller than most of the people who feed it. A note: “Fingers are not refunded.”'); C.look(-14, 9, 'Trunks floating in rows, each with a number burned into it. They wait a year here before anybody may cut them.');
    });
    C.grove(52, 'The Great Slipway', 122, 21, () => { // the biggest ship of the island, not finished yet, and a terrace to watch it grow
      C.land(0, 1, 25, 19); C.field(-14, -2, 26, 8, S); C.pave(-19, 5, 38, 8); C.tree(-9, -12, 4, 52, [[40, 3], [150, 3]]); C.put('hull', -2, 1, 1); C.low(-12, -1, 20, 3); C.put('derrick', -14, 7, 0); C.put('derrick', 11, 6, 1); C.row('resin', [[8, 7]], 1); C.lamp([-16, 12], [9, 12]);
      C.up(13, -10, 9, 7); C.up(17, -10, 5, 4, 2); C.stair(18, -6, 3, 1, 'n', 1); C.stair(14, -3, 4, 1, 'n'); C.bench([15, -9]); C.row('planks', [[-6, 8], [2, 9]]); C.put('logs', 15, 9, 1); C.put('anvil', -10, 11); C.box([6, 9, 'stack'], [-17, 10, 'crate'], [20, -9, 'barrel']); C.foam([21, 10, 6], [-20, 2, 5]); C.spring([0, 6, 18], [18, 0, 27]);
      C.folk([-8, 5, 6, 5], [15, -7], [16, -7], [-3, 11, 8, 11]); C.look(-2, 4, 'She has ribs, and half of her skin. Somebody has already painted a name on the bow and painted it over again. Twice.'); C.look(20, -8, 'From up here you can see the whole hull. The builders look like ants who have a plan.');
    });
    C.grove(53, 'The Coating Dock', 86, 22, () => { // the workplace of the pirate who will coat the crew's ship
      C.land(-4, 0, 21, 17); C.land(4, 12, 20, 6); C.water(-3, -10, 25, 15, T.DEEP); C.put('coated', 10, 4); C.dock(-4, 5, 26, 2); C.dock(-5, -4, 2, 11);
      C.house(-20, -4, 13, 6, 9, 'sawblue', { icon: 'bubble' }); C.pave(-21, 4, 17, 6); C.pave(-4, 7, 22, 4); C.tree(-14, -9, 4, 53, [[160, 3], [250, 2]]);
      C.put('coatsign', -15, 12); C.put('vat', -17, 6); C.put('vat', 14, 9); C.row('resin', [[-20, 9], [-7, 4], [5, 10], [19, 8]]); C.put('coater', -8, 9); C.put('coater', 9, 10); C.put('bollard', -2, 7); C.put('bollard', 20, 6); C.lamp([-4, 11], [18, 11]); C.foam([-9, -9, 6], [20, 12, 5], [-22, 1, 5]); C.spring([-17, 5, 18], [14, 8, 18], [2, 6, 27], [10, 6, 27], [17, 6, 27]);
      C.box([-6, 2, 'barrel'], [21, 9, 'crate']); C.folk([-12, 10, -9, 11], [8, 7, 16, 7]); C.look(10, 6, 'A whole ship inside a bubble. Under water the bubble will hold the air in and the sea out. Up here it only holds the light.'); C.look(-17, 8, 'Resin of the mangroves, warm, thick, and the colour of the shallows. It smells of rain.');
    });
    C.grove(54, 'The Dry Docks', 88, 65, () => { // two ships out of the water, one mended, one opened up
      C.land(0, 0, 24, 14, .92); C.field(-24, -9, 34, 14, S); C.field(-24, 4, 40, 6, S); C.field(-20, -24, 24, 9, S); C.house(-19, -24, 9, 4, 4, 'archred', { icon: 'cup' }); C.row('table', [[-20, -17], [-15, -17], [-8, -17]]); C.row('planks', [[-6, -22], [-1, -22], [-3, -19]], 1); C.row('logs', [[3, -20]]); C.put('scrapheap', 7, -17, 2); C.lamp([-11, -18]); C.folk([-18, -16], [-13, -16], [-5, -17, 5, -16]); C.decal((g, x, y) => { pit(g, x, y, -21, -7, 25, 8); }); C.low(-21, -7, 25, 8); C.put('hull', -9, -1, 2, { base: 8 }); C.tree(14, -3, 4, 54, [[20, 3], [110, 3], [300, 3]]);
      C.put('derrick', -22, 4, 1); C.put('capstan', 7, -7); C.put('capstan', 7, 3); C.house(6, 5, 9, 4, 4, 'archred'); C.row('planks', [[-14, 5], [-5, 6]]); C.put('scrapheap', 1, 7, 1); C.put('anvil', -9, 10); C.box([-17, 6, 'stack'], [4, 5, 'barrel'], [14, 10, 'crate'], [0, -22, 'stack']); C.lamp([-18, 3], [2, 3]); C.bench([-11, 4]); C.foam([20, -8, 5], [21, 6, 5]);
      C.folk([-16, 4, -2, 4], [-12, -9, 2, -9], [9, 11]); C.look(-9, 2, 'The dock was pumped dry in one night. A crab the size of a dog is still furious about it.'); C.look(5, -7, 'Eight men turn this capstan to open the gate to the sea. The ninth tells them they are doing it wrong.');
    });
    C.grove(55, 'The Sail Loft and the Ropewalk', 30, 77, () => { // the longest house of the island, and a meadow full of sails
      C.land(0, 1, 24, 18, .92); C.field(-10, -6, 26, 4, S); C.house(-9, -10, 20, 4, 5, 'long'); C.house(15, 1, 9, 5, 5, 'archred'); C.tree(-3, 3, 4, 55, [[25, 3], [170, 3], [270, 2]]);
      C.row('sails', [[5, 0], [11, -1], [5, 5], [11, 9], [-12, 2], [-12, 8], [4, 11]]); C.put('nets', 17, -5, 1); C.bit([-7, -4, 'coil'], [2, -5, 'coil'], [14, -7, 'coil'], [22, 8, 'coil']); C.plant([-11, -5], [13, 6]); C.bench([5, -5]); C.box([14, 8, 'crate'], [-15, -3, 'stack']); C.foam([-18, -4, 5], [0, 17, 5]);
      C.folk([-6, -3, 10, -3], [8, 0], [-9, 5, -9, 9], [17, 8]); C.look(8, 2, 'White cloth, ten steps wide, snapping in the wind. Walking between them feels like sailing.'); C.look(-1, -5, 'Through the window: one rope, as long as the house, and a woman walking backwards along it all day.');
    });
    C.grove(56, 'The Warehouse Quay', 120, 58, () => { // cargo, cranes, narrow ways between crates
      C.land(2, 2, 24, 17, .93); C.field(-16, 1, 36, 8, S); C.field(-16, 13, 34, 5, S); C.house(-14, -3, 9, 5, 4, 'store'); C.house(-3, -3, 9, 5, 4, 'storegold'); C.house(-15, 9, 8, 5, 4, 'arch'); C.house(-4, 9, 10, 5, 5, 'store'); C.tree(17, -4, 4, 56, [[250, 3], [130, 3]]);
      C.water(20, 0, 9, 20, T.DEEP); C.dock(18, 1, 3, 17); C.put('sloop', 25, 6, 1); C.put('sloop', 25, 15, 4); C.put('derrick', 11, 14, 1); C.put('bollard', 19, 4); C.put('bollard', 19, 13);
      C.box([-12, 5, 'stack'], [-9, 6, 'stack'], [-6, 5, 'crate'], [8, 1, 'stack'], [8, 9, 'stack'], [9, 14, 'crate'], [1, 5, 'barrel'], [2, 5, 'barrel'], [-1, 6, 'stack'], [15, 9, 'crate'], [12, 3, 'stack'], [14, 6, 'crate'], [-13, 16, 'stack'], [-9, 17, 'barrel'], [3, 16, 'stack']); C.put('resin', 5, 5, 1); C.put('planks', -16, 6, 2); C.lamp([-5, 4], [7, 5], [16, 14]); C.bit([15, 5, 'coil'], [14, 16, 'anchor']); C.foam([-18, 2, 5]);
      C.folk([-13, 4, 4, 4], [16, 3, 16, 14], [10, 7]); C.look(11, 16, '“LIFT WITH THE KNEES” is painted on the crane. Under it, smaller: “It has no knees.”');
    });
    C.grove(57, 'Chandlers’ Street', 34, 46, () => { // everything a ship needs and a sailor forgets
      C.land(-4, -1, 27, 15, .94); C.field(-15, 2, 36, 4, S); C.field(-14, 17, 28, 3, S); C.house(-13, -2, 9, 5, 4, 'sawblue'); C.house(-2, -2, 9, 5, 4, 'storegold'); C.house(9, -3, 9, 5, 5, 'arch'); C.house(-12, 13, 9, 5, 5, 7); C.house(3, 11, 9, 5, 4, 'store');
      C.tree(-17, 1, 3, 57, [[70, 3], [200, 2]]); C.stall([-7, 5], [8, 5]); C.put('nets', 21, 1, 0); C.put('resin', 8, -5, 0); C.put('rowboat', 20, 13, 1); C.put('bollard', 15, 14); C.plant([-13, 4], [0, 5], [19, 5]); C.lamp([-11, 5], [6, 5]); C.bench([-1, 5], [-2, 18]); C.bit([-15, 5, 'anchor'], [13, 5, 'coil'], [-4, 16, 'fishbox'], [14, 17, 'cart']); C.box([19, -1, 'crate'], [20, 0, 'barrel'], [1, 14, 'stack']); C.foam([-20, -6, 5], [22, -7, 5]); C.spring([0, 9, 18]);
      C.folk([-10, 7, 6, 7], [-7, 7], [8, 7], [9, 7], [12, 4], [14, 9, 24, 7]);
    });
    C.grove(58, 'The Little Harbour', 90, 90, () => { // fishing boats, nets, and the only people of the yard who are not in a hurry
      C.land(-6, -2, 26, 12, .9); C.water(-14, 3, 34, 11, T.DEEP); C.pier([[-9, 1], [-9, 12]], 3); C.pier([[2, 1], [2, 12]], 3); C.pier([[13, 1], [13, 11]], 3); C.dock(-13, 1, 31, 2);
      C.tree(-13, -5, 3, 58, [[190, 3], [300, 2]]); C.house(-6, -7, 7, 4, 3, 4); C.house(4, -7, 8, 4, 4, 2); C.put('sloop', -3, 8, 0); C.put('sloop', 8, 7, 3); C.put('rowboat', 17, 6, 2); C.put('rowboat', 17, 10, 3); C.put('rowboat', -13, 9, 0); C.put('nets', -8, -1, 0); C.put('nets', 13, -2, 1); C.row('bollard', [[-10, 11], [3, 12], [1, 6]]); C.stall([2, -1]); C.bit([-5, 0, 'fishbox'], [16, 0, 'fishbox'], [5, 0, 'coil'], [-12, -1, 'pots']); C.box([-12, 2, 'barrel'], [11, 0, 'crate']); C.lamp([-11, 0], [15, 0]); C.bench([8, -1]);
      C.folk([-9, 10], [2, 9], [12, 9], [-10, 0, 12, 0], [2, 1], [8, 0]); C.look(2, 12, 'The end of the pier. Bubbles rise from the roots below, and now and then one of them has a fish in it, looking surprised.');
    });
    C.grove(59, 'The Breakers’ Beach', 122, 90, () => { // where old ships are taken apart. Whoever walks here alone is taken apart too
      C.land(1, 0, 24, 14, .52); C.put('wreck', -2, -2, 1); C.low(-9, -3, 15, 2); C.put('wreck', 6, 9, 3); C.low(-1, 8, 15, 2); C.tree(18, -5, 3, 59, [[210, 3], [100, 2]]); C.row('scrapheap', [[-14, 1], [13, 2], [-10, 9], [-4, 4]]); C.put('anvil', 10, -6); C.put('derrick', -11, -4, 0); C.bit([-8, 3, 'anchor'], [17, 5, 'anchor'], [2, 2, 'coil'], [16, 11, 'coil']); C.box([-6, 7, 'crate'], [8, 3, 'barrel'], [9, 4, 'barrel'], [-6, 12, 'stack']); C.rock([-18, 3, 9], [4, 5, 7], [19, 3, 8]); C.pebble([0, 2], [12, 6]); C.foam([20, -10, 5]);
      C.folk([11, -4]); C.look(-2, 0, 'Ribs of a great ship. Sixty cannon ports, and moss in every one of them.'); C.look(9, 11, 'Somebody lives in what used to be the captain’s cabin. The curtains are new.');
    });
    C.islet([146, 4], [8, 6], [4, 97], [144, 105]); C.put('bollard', 13, 108); C.put('bollard', 40, 108); C.put('bollard', 54, 109); C.put('derrick', 50, 109, 1); C.row('planks', [[56, 110]], 1); C.box([17, 109, 'stack'], [47, 110, 'crate'], [15, 110, 'barrel']); C.put('resin', 43, 110, 1); C.foam([50, 4, 5], [74, 3, 5], [48, 70, 6], [46, 33, 6], [106, 47, 5], [72, 100, 5]); C.spring([50, 32, 27], [44, 66, 27], [110, 30, 27], [100, 98, 40], [144, 60, 40], [8, 80, 40]);
    // the Old Berth, east of the Warehouse Quay: where the ship of the first quest came back to (story-data.js has what lies on it, story-art.js draws it)
    C.pier([[135.5, 45], [149.5, 45], [149.5, 52]], 3); C.dock(147, 50, 39, 4); // the way there goes north of the warehouse tree
    C.lamp([150, 53], [170, 53], [184, 53]); C.box([184, 51, 'stack'], [181, 53, 'barrel'], [147, 53, 'crate']); C.put('bollard', 185, 50); C.foam([160, 57, 5], [180, 58, 6]); C.spring([175, 62, 27]);
    C.fire(68, 57);
    return SHIPBERTH.moor('sab-yard', C.done({ spawn: [66, 60], taste: 'yard', horizon: 6 }));
  });
}
