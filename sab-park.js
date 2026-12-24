// Sabaody Park, groves 30 to 39. The rides really turn (live parts in sabaody-parts.js) and the coaster runs on its own rails over the streets of grove 36.
'use strict';
{
  const { city, add } = SABKIT, { T } = PLACES, S = T.STREET, X = SABPARTS;
  // the rails of the Bubble Runner: [x, y, height in pixels], in tiles. Down past the station, up the great hill, around, and back under itself
  const RAILS = [[24, 42, 12], [36, 43, 12], [48, 42, 26], [57, 35, 76], [56, 22, 122], [46, 14, 112], [37, 18, 58], [30, 27, 24], [21, 32, 50], [11, 26, 88], [12, 15, 62], [22, 10, 34], [32, 15, 34], [39, 27, 70], [29, 35, 40], [14, 39, 18]];
  add('sab-park', () => {
    const C = city('sab-park', 150, 104);
    C.land(76, 52, 40, 18, .94); C.land(76, 84, 22, 14, .92); C.land(118, 66, 24, 16, .94);
    C.way([[150, 67.5], [122, 68]], 6); C.way([[121.5, 72], [121.5, 50]], 6); C.way([[121.5, 50], [94, 49], [72, 50]], 6); C.way([[72, 50], [48, 53], [24, 54], [0, 54]], 5);
    C.way([[121, 50], [120, 36], [104, 34], [88, 38], [68, 40], [66, 50]], 4); C.way([[68, 40], [56, 46], [40, 47], [22, 47], [12, 50]], 4); C.way([[121.5, 72], [122, 80], [108, 79], [94, 78], [76, 78], [60, 76], [44, 80], [26, 79], [10, 70], [10, 54]], 4); C.way([[76, 50], [76, 78], [76.5, 104]], 5);
    C.lamp([72, 60], [80, 70], [72, 86], [80, 96], [58, 49], [100, 45], [36, 57], [18, 57], [84, 45], [56, 80]); C.sign([80, 55], [70, 82], [16, 50]); C.put('garland', 88, 52, 0); C.put('garland', 88, 46, 2); C.put('garland', 60, 57, 4); C.put('garland', 88, 82, 1); C.put('garland', 100, 40, 3);
    C.post(143, 63, 'Sabaody Park, groves 30 to 39. East: the Tourist District. Please keep your arms inside the bubbles.'); C.post(4, 51, 'West: the smugglers’ coast. The park is not responsible for whoever goes that way.'); C.post(81, 99, 'South: the middle groves of the Lawless District. The music does not reach that far.');

    C.grove(30, 'The Grand Gate', 121, 62, () => { // where everybody meets, and where everybody loses a child
      C.pave(-13, 4, 27, 9); C.pave(-6, -10, 13, 9); C.put('parkgate', 0.5, -1); C.row('fence', [[-9, -1], [10, -1], [13, -1]], 0); C.tree(18, -6, 4, 30, [[200, 3], [110, 2]]);
      C.put('ticket', -9, 4, 0); C.put('ticket', 9, 4, 1); C.house(-22, 2, 8, 5, 4, 'arcade', { icon: 'gift' }); C.put('balloons', -6, 12, 0); C.put('balloons', 8, 12, 3); C.row('flowers', [[-10, 11], [12, 11]], 0); C.plant([-5, 1], [6, 1], [15, 12]); C.bench([-13, 9], [14, 5]); C.lamp([-4, 13], [5, 13], [-5, -5], [6, -5]); C.put('candy', 13, 8, 1); C.foam([22, 10, 5], [-18, -4, 5]); C.spring([0, 6, 18], [10, 8, 18]);
      C.folk([-7, 6], [-6, 7], [8, 7], [9, 7], [-10, 8, 12, 9], [1, 10, 0, -9], [-3, -8], [-2, -8], [20, 6, 8, 5], [-18, 8]); C.look(0, 1, '“WELCOME.” Under it, in smaller letters: “The park closes when the last bubble pops.”');
    });
    C.grove(31, 'Carousel Garden', 93, 63, () => { // flowers in circles around a carousel in circles
      C.pave(-9, -7, 19, 15); C.put('carousel', 0, 1); C.tree(12, -5, 3, 31, [[160, 2], [80, 2]]); C.row('flowers', [[-7, -5], [8, -5], [-7, 6], [7, 7], [-12, 0]], 0); C.row('hedge', [[-13, -7], [-13, 9], [-10, 9], [13, 6]], 1); C.bench([-4, -6], [4, -6], [-4, 8], [4, 8]); C.plant([-12, -4], [-12, 5], [11, 2]); C.put('candy', -10, -4, 0); C.lamp([-9, -7], [7, -7], [-9, 8]); C.foam([-14, 4, 5], [15, -3, 4]); C.spring([0, 6, 18]);
      C.folk([-6, 2], [-6, 3], [5, 5], [6, 5], [-8, -2, -8, 5], [-10, -2], [-4, -5, 5, -5]); C.look(0, 4, 'A shell, a fish, a sea horse, a shell, a fish, a sea horse. The girl on the shell has not come down since noon.');
    });
    C.grove(32, 'Arcade Row', 127, 88, () => { // lights, coins and little noises
      C.land(0, 0, 21, 15, .92); C.field(-14, 2, 28, 7, S); C.way([[-5, -8], [-6, 4], [-18, 5]], 4); C.house(-12, -4, 9, 5, 4, 'arcade'); C.house(-1, -4, 9, 5, 4, 'arcade'); C.house(8, 8, 8, 4, 4, 'sweet'); C.tree(14, -5, 4, 32, [[230, 3], [120, 2]]); C.put('game', -9, 10, 1); C.put('game', -2, 10, 2); C.put('striker', 4, 9); C.put('game', 12, 3, 0); C.put('balloons', 5, 3, 2); C.bench([-13, 3]); C.plant([-3, 2], [8, 2]); C.lamp([-14, 8], [2, 3]); C.foam([-16, -5, 5], [17, 4, 5]); C.box([17, 1, 'crate'], [15, 1, 'barrel']); C.put('garland', -4, 7, 5);
      C.folk([-8, 2], [-7, 2], [3, 2], [-9, 12], [-2, 12], [-1, 12], [5, 11], [-13, 5, 12, 6], [12, 5]); C.look(4, 11, '“Ring the bell and win a prize.” The bell has a dent the size of a fist. The prize shelf is empty since then.'); C.look(-9, 12, 'Wooden ducks on painted waves. One of them has learned to duck.');
    });
    C.grove(33, 'The Bubble Dome', 74, 24, () => { // the great hall: songs in the evening, fireflies at night
      C.land(0, 0, 25, 18, .93); C.house(-10, -4, 20, 6, 10, 'dome'); C.pave(-16, 3, 33, 9); C.tree(-19, -2, 4, 33, [[60, 3], [170, 2]]); C.tree(19, -6, 3, null, [[120, 3], [230, 2]]); C.put('stage', 14, 7); C.row('flowers', [[-14, 5], [-6, 10], [6, 10]], 1); C.row('garland', [[0, 9]], 1); C.put('ticket', -8, 5, 2); C.put('ticket', 8, 5, 2); C.bench([9, 11], [13, 11], [17, 11], [11, 13], [15, 13]); C.lamp([-16, 9], [-4, 4], [4, 4]); C.plant([-11, 3], [11, 3]); C.foam([-20, 7, 5], [21, 5, 5]); C.spring([0, 5, 18], [-10, 8, 18]);
      C.folk([-1, 6], [0, 7], [1, 6], [10, 10], [13, 10], [16, 10], [17, 10], [-14, 9, 6, 8], [-9, 8, -10, 11]); C.look(0, 3, 'Tonight: a singer whose name fills the whole poster. The queue started three days ago. One man says he is only waiting for a friend.'); C.look(14, 9, 'A drum, a microphone, and a note: “Whoever borrowed the trumpet: we can hear you.”');
    });
    C.grove(34, 'The Great Wheel', 112, 22, () => { // ten bubbles above a lake
      C.land(0, 1, 25, 18, .93); C.water(-14, -13, 27, 10, T.DEEP); C.pave(-12, 0, 24, 9); C.put('wheel', 0, 4); C.tree(18, 0, 4, 34, [[190, 3], [80, 3]]); C.put('swan', -10, -5, 0); C.put('swan', -5, -8, 1); C.put('swan', 9, -6, 2); C.pier([[-15, -3], [-8, -3]], 2); C.row('fence', [[-13, -2], [8, -2], [11, -2]], 1); C.put('candy', -9, 3, 2); C.put('candy', 9, 3, 0); C.bench([-7, 8], [7, 8]); C.row('flowers', [[-10, 8], [11, 8]], 2); C.lamp([-12, 1], [12, 0]); C.put('balloons', 5, 9, 1); C.foam([-20, 3, 5], [20, 8, 5], [-14, -13, 5]); C.spring([-6, -8, 27], [4, -9, 27], [0, 8, 18]);
      C.folk([-3, 7], [-2, 7], [-1, 7], [2, 8], [-9, 5], [9, 5], [-11, 6, 11, 6], [-12, -3]); C.look(0, 6, 'One turn takes as long as a good silence. From the top you can see the sea on every side.');
    });
    C.grove(35, 'Candy Street', 94, 91, () => { // you smell it two groves away
      C.land(0, 0, 21, 14, .93); C.field(-16, 1, 33, 5, S); C.way([[-18, 3], [16, 3]], 4); C.house(-13, -5, 7, 5, 3, 'sweet'); C.house(-4, -5, 7, 5, 3, 'sweet'); C.house(6, -5, 8, 5, 4, 'sweet'); C.tree(17, -3, 3, 35, [[200, 2], [70, 3]]); C.put('candy', -14, 6, 0); C.put('candy', -8, 6, 1); C.put('candy', 8, 6, 2); C.put('candy', 13, 6, 3); C.row('table', [[-3, 6], [2, 6], [-3, 9], [2, 9]], 0); C.plant([-5, 1], [5, 1], [-16, 2]); C.lamp([-10, 2], [11, 2]); C.bench([7, 9]); C.foam([-18, 7, 5], [16, 9, 5]); C.box([15, 1, 'barrel']);
      C.folk([-14, 8], [-8, 8], [8, 8], [13, 8], [-5, 7], [-1, 6], [4, 6], [-12, 3, 14, 3], [0, 8]); C.look(2, 8, 'Somebody has eaten everything here except the cherry. That is not a person to trust.');
    });
    C.grove(36, 'The Bubble Runner', 34, 26, () => { // the coaster. Its shadow is a grove, its street is a dare
      C.land(0, 0, 29, 20, .95); C.house(-12, 11, 14, 4, null, 'station'); C.field(-14, 15, 32, 4, S); C.tree(-10, -4, 4, 36, [[20, 3], [140, 3]]); C.tree(16, 4, 3, null, [[200, 2], [320, 2]]); C.way([[4, 20], [5, 8], [14, -6], [2, -13], [-14, -13], [-18, -2], [-16, 8], [-12, 20]], 3); C.pond(8, -2, 4, T.SHALLOW); C.put('swan', 8, -1, 3);
      for (const [i, [x, y, z]] of RAILS.entries()) if (z > 30 && ![7, 14].includes(i)) C.put('pylon', x - 34, y - 26, z - 4); C.put('ticket', 5, 14, 0); C.row('flowers', [[-3, -9], [0, 3], [-20, 4]], 0); C.bench([-4, 8], [13, -3]); C.lamp([2, 7], [-15, 10], [10, -11], [-8, -15]); C.box([-6, 1, 'crate'], [19, 10, 'stack']); C.foam([-24, 8, 6], [24, 12, 6], [20, -14, 5]); C.spring([8, -2, 27], [0, -5, 18]); C.put('candy', 11, 15, 3); C.rock([21, 0, 9]);
      C.folk([-4, 17], [-3, 17], [-2, 18], [6, 17], [5, 10, 12, -4], [-14, -11, -2, -12]); C.look(5, 16, 'You must be this tall to ride. The line is drawn at the height of a man standing on another man.'); C.look(-4, 16, 'The bench of the brave. Everybody on it has just come down, and nobody wants to talk about it.');
    });
    C.grove(37, 'Thrill Plaza', 28, 66, () => { // the swinging ship and the tower
      C.land(0, 0, 25, 17, .94); C.pave(-13, -3, 27, 12); C.put('swing', -6, 4); C.put('drop', 9, 3); C.tree(18, -4, 4, 37, [[170, 3], [280, 2]]); C.put('game', 15, 6, 3); C.put('ticket', 3, 7, 1); C.row('fence', [[-13, 5], [-13, -2]], 1); C.bench([3, -4], [-14, 9]); C.row('flowers', [[-16, 1], [12, 8]], 1); C.lamp([1, -5], [-12, 8], [13, 0]); C.put('balloons', 5, -3, 4); C.foam([-20, 6, 5], [20, 7, 5]); C.box([-16, 5, 'crate'], [-17, 6, 'barrel']); C.spring([0, 0, 18]); C.field(24, -7, 19, 14); C.house(26, -7, 11, 6, 5, 'circus'); C.row('table', [[25, 3], [30, 4], [35, 3], [39, 6]], 1); C.row('flowers', [[24, -8], [39, -2], [28, 7]], 2); C.row('hedge', [[33, 7], [36, 7]], 1); C.bench([38, 1]); C.put('balloons', 38, -6, 2); C.lamp([32, 1]); C.folk([31, 1], [30, 1], [26, 3], [31, 5], [36, 4], [24, 0, 37, 0]); C.look(31, 0, 'Through the gap in the cloth: sawdust, one lamp, and a man teaching a crab to walk forwards.');
      C.folk([-2, 7], [-1, 7], [0, 8], [9, 6], [10, 6], [6, 7], [-10, 8, 2, 9], [15, 9]); C.look(9, 5, 'It goes up slowly, so that you have time to think about your choices.'); C.look(-6, 6, 'A ship that has never seen the sea and has made more sailors sick than the sea ever did.');
    });
    C.grove(38, 'Little Harbour', 55, 90, () => { // for small captains
      C.land(0, 0, 18, 14, .92); C.water(-2, 3, 14, 7, T.SHALLOW); C.put('swan', 2, 5, 0); C.put('swan', 7, 7, 3); C.put('rowboat', 1, 8, 2); C.pier([[-4, 5], [0, 5]], 2); C.pave(-13, -8, 25, 9); C.put('teacups', -6, -2); C.put('slide', 7, -3); C.tree(-13, 4, 3, 38, [[30, 3], [190, 2]]); C.row('fence', [[1, 2], [4, 2], [7, 2], [10, 2]], 0); C.put('balloons', 2, -6, 5); C.put('candy', 11, -6, 2); C.bench([-9, -7], [-1, 1]); C.plant([-13, -6], [13, -2]); C.lamp([-12, 0], [1, -1]); C.foam([-15, -2, 4], [14, 4, 5]);
      C.folk([-6, 2], [-5, 2], [6, 0], [9, 0], [-10, -5, 5, -6], [12, -4], [-6, 6]); C.look(-4, 6, 'A row of tiny captains in tiny boats. One of them has already declared war on the others.');
    });
    C.grove(39, 'Balloon Terrace', 24, 91, () => { // the quiet end of the park: three steps up, and the whole archipelago
      C.land(0, 0, 23, 13, .93); C.up(-10, -4, 16, 9); C.up(-10, -4, 9, 5, 2); C.up(-10, -4, 4, 3, 3); C.stair(-4, 1, 4, 1, 'n', 1); C.stair(-6, -3, 1, 2, 'w', 2); C.stair(1, 5, 4, 1, 'n'); C.tree(11, -3, 4, 39, [[100, 3], [340, 2]]); C.put('telescope', -9, -3); C.put('telescope', -3, -3); C.put('telescope', 4, -3); C.put('balloons', 3, 1, 1); C.put('balloons', -8, 3, 4); C.bench([-7, 2], [6, 7], [-3, 8]); C.row('flowers', [[-13, 2], [8, 9]], 2); C.plant([-2, 7], [0, 7], [5, 6]); C.lamp([-12, 6], [7, 4]); C.house(-20, -3, 7, 4, 3, 7); C.foam([-16, 7, 5], [18, 4, 5], [14, 8, 5]); C.spring([-6, 8, 27], [16, 0, 27]); C.rock([15, 7, 8]);
      C.folk([-1, -3], [5, 0], [-9, 1], [-12, 4, -4, 7]); C.look(-9, -3, 'Through the glass: trunks like towers, and behind them, very small, a red wall that goes from one end of the world to the other.'); C.look(4, -3, 'It costs a coin to look. For two coins the owner looks away while you look for free.');
    });
    C.islet([6, 6], [144, 10], [146, 98], [4, 100], [90, 6]); C.foam([88, 14, 5], [62, 60, 5], [46, 66, 6], [48, 98, 5], [110, 96, 5], [142, 58, 5], [96, 12, 5]); C.spring([62, 8, 27], [46, 68, 27], [142, 40, 40], [2, 30, 40], [66, 66, 18], [140, 78, 27]);
    C.row('flowers', [[96, 43], [104, 43], [112, 43]], 0); C.bench([100, 43], [108, 43], [92, 43]); C.plant([88, 43], [116, 43]); C.row('hedge', [[60, 67], [63, 67]], 2); C.folk([100, 45], [108, 45], [96, 45, 112, 46]);
    C.fire(70, 57);
    return C.done({ spawn: [66, 54], horizon: 6, over: () => X.coaster(RAILS.map(([x, y, z]) => [x * 16 + 8, y * 16 + 8, z])) });
  });
}
