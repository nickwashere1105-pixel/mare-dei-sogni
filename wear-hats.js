// Mare dei Sogni — the famous things worn on the head: hats, bands, masks, horns and two pairs of shades.
// Every piece is one small drawing on the big pixels of the world (a head is 8 cells wide), seen from the front, the side (looking right) and behind.
// The same drawing is used by every body: chunk.js paints it cell by cell, wear-art.js stretches it over the finer head of the menus and the forms.
// A drawing: [x, y, rows], x and y counted from the upper left corner of the head (row 4 = the eyes). '.' is nothing, every letter is a colour of the piece.
'use strict';
(() => {
  const INK = '#16110d', T = (s) => s.trim().split(/\s+/), art = (x, y, s) => [x, y, T(s)];
  // flat = the hair lies down under it
  const H = {};

  // ================= hats =================
  H.strawhat = {
    name: 'Straw Hat', rarity: 'legendary', def: 3, weight: .3, flat: 1, desc: 'A straw hat with a red ribbon. It has been promised to somebody, and given back, more than once.',
    ink: { y: '#f2cc5a', l: '#ffe48c', d: '#c2902e', r: '#d8362c', R: '#97201c' },
    front: art(-4, -4, '......llyy...... .....llyyyy..... ....llyyyyyd.... ....rrrrrrrR.... .llllyyyyyyyyyy. llyyyyyyyyyyyydd .dddddddddddddd.'),
    side: art(-4, -4, '......llyy...... .....llyyyy..... ....llyyyyyd.... ....rrrrrrrR.... .llllyyyyyyyyyy. llyyyyyyyyyyyydd .dddddddddddddd.'),
    back: art(-4, -4, '......llyy...... .....llyyyy..... ....llyyyyyd.... ....rrrrrrrR.... .llllyyyyyyyyyy. llyyyyyyyyyyyydd .ddddddrRdddddd. .......r.R...... ......r...R.....'),
    icon: ['.........', '...yyy...', '..yyyyy..', '..rrrrr..', 'yyyyyyyyy', '.ddddddd.', '.........', '.........', '.........'],
  };
  H.acehat = {
    name: 'Fire Fist Hat', rarity: 'epic', def: 3, weight: .4, flat: 1, desc: 'An orange cowboy hat with two little faces on the band, one smiling and one not, and a string of red beads.',
    ink: { o: '#f08a24', l: '#ffb04a', d: '#b85a12', k: '#3a2414', b: '#3a86e0', w: '#ffffff', r: '#d8362c' },
    front: art(-4, -4, '.....lo..od..... ....lloooooo.... ....llooooood... l...kbbkkrrk...d oo.looooooooo.od .oooooooooooood. ..ddddddddddd... ...r........r... ....r......r.... ......rrrr......'),
    side: art(-4, -4, '.....lo..od..... ....lloooooo.... ....llooooood... l...kkkkkbbk...d oo.looooooooo.od .oooooooooooood. ..ddddddddddd... .....r.......... ......r......... .......rr.......'),
    back: art(-4, -4, '.....lo..od..... ....lloooooo.... ....llooooood... l...kkkkkkkk...d oo.looooooooo.od .oooooooooooood. ..ddddddddddd... ....r......r.... .....rr..rr..... .......rr.......'),
    icon: ['.........', '..o...o..', '..ooooo..', 'o.kbkrk.o', 'ooooooooo', '.ddddddd.', '..r...r..', '...rrr...', '.........'],
  };
  H.sabohat = {
    name: 'Revolutionary’s Top Hat', rarity: 'epic', def: 3, weight: .5, flat: 1, desc: 'A tall black hat with blue goggles strapped round it. The brim is scorched at one edge.',
    ink: { k: '#24212e', l: '#4a4660', d: '#141218', s: '#8a6a3a', g: '#c8a040', b: '#5ac8e8', w: '#ffffff' },
    front: art(-3, -6, '...llkkkk..... ...lkkkkkd.... ...lkkkkkd.... ..ggggsgggg... ..gwbgsgwbg... ..ggggkgggg... llkkkkkkkkkkdd .dddddddddddd.'),
    side: art(-3, -6, '...llkkkk..... ...lkkkkkd.... ...lkkkkkd.... ...ssssggggg.. ...ssssgwbbg.. ...lkkkggggg.. llkkkkkkkkkkdd .dddddddddddd.'),
    back: art(-3, -6, '...llkkkk..... ...lkkkkkd.... ...lkkkkkd.... ...ssssssss... ...sssggsss... ...lkkkkkkd... llkkkkkkkkkkdd .dddddddddddd.'),
    icon: ['..kkkkk..', '..kkkkk..', '..kkkkk..', '.gbgsgbg.', '..kkkkk..', 'kkkkkkkkk', '.........', '.........', '.........'],
  };
  H.lawcap = {
    name: 'Spotted Fur Cap', rarity: 'epic', def: 4, weight: .5, flat: 1, desc: 'A thick white cap with brown spots and a short peak. A surgeon never takes it off.',
    ink: { w: '#f4f0e6', g: '#cfc8b8', d: '#a29a88', s: '#5a4030' },
    front: art(-2, -4, '...wwwwww... .wwsswwwsww. .wwsswwwwwg. wwwwwwsswwgg wwswwwsswsgg ggggggggggdd .dddddddddd.'),
    side: art(-2, -4, '...wwwwww... .wwsswwwsww. .wwsswwwwwg. wwwwwwsswwgg. wwswwwsswsggg ggggggggdddddd wg..........'),
    back: art(-2, -4, '...wwwwww... .wwsswwwsww. .wwsswwwwwg. wwwwwwsswwgg wwswwwsswsgg wwwsswwwwwgg .gwsswwsswg. ..gggggggg..'),
    icon: ['.........', '..wwwww..', '.wswwwsw.', 'wwwwswwww', 'wswwwwwsw', 'ddddddddd', '.........', '.........', '.........'],
  };
  H.choppercap = {
    name: 'Little Doctor’s Hat', rarity: 'rare', def: 3, weight: .4, flat: 1, desc: 'A tall pink hat with a white cross sewn on it. It smells of medicine and candy floss.',
    ink: { p: '#f07aa0', l: '#ffa8c4', d: '#b84470', w: '#ffffff' },
    front: art(-3, -6, '....llpppp.... ...llppppppd.. ...lpwppwppd.. ...lppwwpppd.. ...lppwwpppd.. ...lpwppwppd.. llppppppppppdd .dddddddddddd.'),
    side: art(-3, -6, '....llpppp.... ...llppppppd.. ...lpppwppwd.. ...lppppwwpd.. ...lppppwwpd.. ...lpppwppwd.. llppppppppppdd .dddddddddddd.'),
    back: art(-3, -6, '....llpppp.... ...llppppppd.. ...lpppppppd.. ...lpppppppd.. ...lpppppppd.. ...lpppppppd.. llppppppppppdd .dddddddddddd.'),
    icon: ['..ppppp..', '.ppppppp.', '.pwpppwp.', '.ppwpwpp.', '.pppwppp.', '.ppwpwpp.', 'ppppppppp', '.........', '.........'],
  };
  H.rogerhat = {
    name: 'Pirate King’s Hat', rarity: 'mythical', def: 5, weight: .9, flat: 1, desc: 'A great black captain’s hat, heavy with gold. Whoever wore it has seen the last island.',
    ink: { k: '#2a2434', l: '#4c4460', d: '#17141e', g: '#f4c844', G: '#b07e1e', w: '#fff6d0', r: '#c0302a' },
    front: art(-5, -5, '.......lkkk....... gg....lkkkkkd...gg gkg..lkkkgkkkd.gkg .kkg.kkkgwgkkkgkk. .kkkgggggrgggggkk. ..kkkkkkkkkkkkkk.. ...GGGGGGGGGGGG...'),
    side: art(-5, -5, '.......lkkk....... gg....lkkkkkd..... gkg..lkkkkkkkd.gg. .kkg.kkkkkkkkkgkg. .kkkggggggggggkkg. ..kkkkkkkkkkkkkkk. ...GGGGGGGGGGGGG..'),
    back: art(-5, -5, '.......lkkk....... gg....lkkkkkd...gg gkg..lkkkkkkkd.gkg .kkg.kkkkkkkkkgkk. .kkkggggggggggggk. ..kkkkkkkkkkkkkk.. ...GGGGGGGGGGGG...'),
    icon: ['.........', 'g..kkk..g', 'gk.kgk.kg', 'kkggwggkk', '.kkkrkkk.', '..GGGGG..', '.........', '.........', '.........'],
  };
  H.buggyhat = {
    name: 'Clown Captain’s Hat', rarity: 'rare', def: 3, weight: .7, flat: 1, desc: 'A loud red captain’s hat with crossed bones and two striped tails. Do not mention its owner’s nose.',
    ink: { r: '#c8302a', l: '#f05a48', d: '#80181a', w: '#f4eedc', o: '#f08a24', y: '#f4cc40' },
    front: art(-4, -5, '......lrrr...... .....lrrrrrd.... yy..lrwrrwrd..yy ryy.lrrwwrrd.yyr .rrrrrwrrwrrrrr. ..rrrrrrrrrrrr.. ...yyyyyyyyyy... .ow..........wo. .wo..........ow. .ow..........wo.'),
    side: art(-4, -5, '......lrrr...... .....lrrrrrd.... y...lrrrrrrd.... ryy.lrrrrrrd.yy. .rrrrrrrrrrrrry. ..rrrrrrrrrrrrr. ...yyyyyyyyyyy.. ..ow............ ..wo............ ..ow............'),
    back: art(-4, -5, '......lrrr...... .....lrrrrrd.... yy..lrrrrrrd..yy ryy.lrrrrrrd.yyr .rrrrrrrrrrrrrr. ..rrrrrrrrrrrr.. ...yyyyyyyyyy... ...ow......wo... ...wo......ow... ...ow......wo...'),
    icon: ['.........', 'y..rrr..y', 'ryrwrwryr', '.rrrwrrr.', '..rwrwr..', '..yyyyy..', '.o.....o.', '.w.....w.', '.........'],
  };
  H.hawkhat = {
    name: 'Hawk-Eye’s Hat', rarity: 'legendary', def: 4, weight: .7, flat: 1, desc: 'A very wide black hat with one enormous plume. It makes a doorway feel narrow.',
    ink: { k: '#22202a', l: '#444056', d: '#121016', w: '#ffffff', g: '#c8ccd8', r: '#b0242a' },
    front: art(-5, -6, '...........wwww... ..........wwggww.. .......kkkwgg..ww. ......lkkkwkd...g. ......lkkkkkd..... ......rrrrrrr..... llkkkkkkkkkkkkkkdd .kkkkkkkkkkkkkkkk. ..dd..........dd..'),
    side: art(-5, -6, '.wwww............. wwggww............ ww..ggwkkk........ g....lkwkkkd...... ......lkkkkkd..... ......rrrrrrr..... llkkkkkkkkkkkkkkdd .kkkkkkkkkkkkkkkk. ..dd..........dd..'),
    back: art(-5, -6, '...wwww........... ..wwggww.......... .ww..ggwkkk....... .g....lkwkkd...... ......lkkkkkd..... ......rrrrrrr..... llkkkkkkkkkkkkkkdd .kkkkkkkkkkkkkkkk. ..dd..........dd..'),
    icon: ['......ww.', '.....wwgw', '..kkkw..g', '..kkkkk..', '..rrrrr..', 'kkkkkkkkk', '.........', '.........', '.........'],
  };
  H.brookhat = {
    name: 'Musician’s Top Hat', rarity: 'rare', def: 2, weight: .4, flat: 0, desc: 'A very tall, very thin black hat with a yellow band. It sits best on a great deal of hair. Yohoho.',
    ink: { k: '#2c2636', l: '#544a68', d: '#18141e', y: '#f4cc40' },
    front: art(-1, -10, '..lkkk.... ..lkkkkd.. ..lkkkkd.. ..lkkkkd.. ..lkkkkd.. ..lkkkkd.. ..yyyyyy.. ..lkkkkd.. lkkkkkkkkd .dddddddd.'),
    side: art(-1, -10, '..lkkk.... ..lkkkkd.. ..lkkkkd.. ..lkkkkd.. ..lkkkkd.. ..lkkkkd.. ..yyyyyy.. ..lkkkkd.. lkkkkkkkkd .dddddddd.'),
    back: art(-1, -10, '..lkkk.... ..lkkkkd.. ..lkkkkd.. ..lkkkkd.. ..lkkkkd.. ..lkkkkd.. ..yyyyyy.. ..lkkkkd.. lkkkkkkkkd .dddddddd.'),
    icon: ['...kkk...', '...kkk...', '...kkk...', '...kkk...', '...yyy...', '...kkk...', '.kkkkkkk.', '.........', '.........'],
  };
  H.luccihat = {
    name: 'Agent’s Black Hat', rarity: 'rare', def: 3, weight: .5, flat: 1, desc: 'A neat black hat with a white band, the kind worn by a man who is about to say “Sit down.”',
    ink: { k: '#1e1c24', l: '#3e3a4c', d: '#0f0e13', w: '#f4f2ea' },
    front: art(-3, -5, '....lkkkk..... ...lkkkkkkd... ...lkkkkkkd... ...wwwwwwww... ...wwwwwwww... .lkkkkkkkkkkd. ..dddddddddd..'),
    side: art(-3, -5, '....lkkkk..... ...lkkkkkkd... ...lkkkkkkd... ...wwwwwwww... ...wwwwwwww... .lkkkkkkkkkkd. ..dddddddddd..'),
    back: art(-3, -5, '....lkkkk..... ...lkkkkkkd... ...lkkkkkkd... ...wwwwwwww... ...wwwwwwww... .lkkkkkkkkkkd. ..dddddddddd..'),
    icon: ['.........', '..kkkkk..', '..kkkkk..', '..wwwww..', '..wwwww..', 'kkkkkkkkk', '.........', '.........', '.........'],
  };
  H.kakucap = {
    name: 'Long-Peaked Cap', rarity: 'uncommon', def: 2, weight: .2, flat: 1, desc: 'A shipwright’s cap with a very long, square peak. Good for shade. Very good for shade.',
    ink: { c: '#3a3e4a', l: '#5a6070', d: '#22242c', w: '#e8e6de' },
    front: art(-1, -3, '..lllccc.. .llcccccd. llcwwwcccd .cccccccc. .dddwwwdd. ...dwwwd...'),
    side: art(-1, -3, '..lllccc...... .llccccccd.... llcccccwwd.... ccccccccccccccc dd.....ddddddd'),
    back: art(-1, -3, '..lllccc.. .llcccccd. llcccccccd .ccc..ccc. .ddwwwwdd.'),
    icon: ['.........', '..lccc...', '.lccccc..', '.cccwwc..', '.cccccccc', '....ddddd', '.........', '.........', '.........'],
  };
  H.bonneycap = {
    name: 'Glutton’s Cap', rarity: 'uncommon', def: 2, weight: .3, flat: 1, desc: 'A soft olive cap that slouches to one side, with a gold pin and a forgotten crumb.',
    ink: { g: '#5e7a3a', l: '#82a254', d: '#3c5024', y: '#f4cc40', k: '#26301a' },
    front: art(-3, -4, '...lllgg...... ..llggggggg... .lgggggggggggd .gggggggyggggd ..gggggyyygdd. ..kkkkkkkkkk..'),
    side: art(-3, -4, '...lllgg...... ..llggggggg... lgggggggggg... ggggggggyggg.. dggggggyyygg.. .d.kkkkkkkkkkk'),
    back: art(-3, -4, '......ggll.... ...gggggggll.. dggggggggggggl dggggggggggggg .ddgggggggggg. ..kkkkkkkkkk..'),
    icon: ['.........', '..lgg....', '.lggggg..', '.gggyggg.', '..gyyygg.', '..kkkkk..', '.........', '.........', '.........'],
  };
  H.marinecap = {
    name: 'Marine Cap', rarity: 'common', def: 2, weight: .3, flat: 1, desc: 'A white sailor’s cap with a blue peak. Wearing one does not make you a Marine. Tell them that.',
    ink: { w: '#f8f8f2', g: '#ced4dc', b: '#2a4a8a', B: '#182c58' },
    front: art(-1, -3, '..wwwwww.. .wwwbbwwg. wwwbwwbwgg bbbbbbbbbb .BBBBBBBB.'),
    side: art(-1, -3, '..wwwwww.... .wwwwwwwg... wwwwwwbbgg.. bbbbbbbbbbbb ......BBBBBBB'),
    back: art(-1, -3, '..wwwwww.. .wwwwwwwg. wwwwwwwwgg bbbbbbbbbb ....BB....'),
    icon: ['.........', '..wwwww..', '.wwbbbww.', '.wbwwwbw.', '.bbbbbbb.', '..BBBBB..', '.........', '.........', '.........'],
  };
  H.gullcap = {
    name: 'Fleet Admiral’s Gull Cap', rarity: 'legendary', def: 5, weight: .8, flat: 1, desc: 'A Marine cap with a gull sitting on top of it. The gull has attended every meeting.',
    ink: { w: '#ffffff', g: '#c4ccd8', s: '#7a8698', b: '#2a4a8a', B: '#182c58', o: '#f08a24', k: '#16110d' },
    front: art(-3, -8, '......ww...... .....wkwk..... ......oo...... gsw..wwww..wsg .sggwwwwwwggs. ....wwwwww.... ....wwwwwwg... ...wwwbbwwwg.. ...bbbbbbbbbb. ....BBBBBBBB..'),
    side: art(-3, -8, '.........ww... ........wwkoo. ........ww.... .sgggwwwww.... ssggwwwwww.... ....wwwwww.... ....wwwwwwg... ...wwwwwbbwg.. ...bbbbbbbbbbb ........BBBBBBB'),
    back: art(-3, -8, '......ww...... .....wwww..... ......ww...... gsw..wwww..wsg .sggwwggwwggs. ....wwssww.... ....wwwwwwg... ...wwwwwwwwg.. ...bbbbbbbbbb. ......BB......'),
    icon: ['....ww...', '....wko..', 'sgwwwwwgs', '...www...', '..wwwww..', '.wwbbbww.', '.bbbbbbb.', '..BBBBB..', '.........'],
  };
  H.doghood = {
    name: 'Hero’s Dog Hood', rarity: 'epic', def: 6, weight: .9, flat: 1, desc: 'A white hood with the face, ears and nose of a very patient dog. Worn by a hero who likes rice crackers.',
    ink: { w: '#f6f4ee', g: '#cfccc2', d: '#9a968c', k: '#1a1612', p: '#e8a0a0' },
    front: art(-2, -5, 'ww........ww wpw......wpg wwwwwwwwwwwg .wwwwwwwwwg. wwwkwwwwkwwg wwwwwkkwwwwg wg.gggggg.wg wg........wg wg........wg gg........gd .dg......gd.'),
    side: art(-2, -5, '.ww......... .wpw........ .wwwwwwww... wwwwwwwwwwg. wwwwwwwkwwww. wwwwwwwwwwwwkk wwgggggggggg. wwg......... wwg......... ggg......... .dg.........'),
    back: art(-2, -5, 'ww........ww wpw......wpg wwwwwwwwwwwg .wwwwwwwwwg. wwwwwwwwwwwg wwwwwggwwwwg wwwwwwwwwwwg wwwwwwwwwwgg gwwwwwwwwwgg .gggggggggg. ..dddddddd..'),
    icon: ['ww.....ww', 'wpwwwwwpw', '.wwwwwww.', '.wkwwwkw.', '.wwwkwww.', '.ww...ww.', '.gg...gg.', '.........', '.........'],
  };

  // ================= bands, masks and horns =================
  H.zorobandana = {
    name: 'Swordsman’s Black Cloth', rarity: 'epic', def: 2, weight: .2, flat: 1, desc: 'A dark green cloth that stays on an arm until things get serious. Pulled low, right over the brow.',
    ink: { c: '#1e3428', l: '#3a5c48', d: '#0e1a14' },
    front: art(-2, -2, '..llllcccc.. .llccccccccd .cccccccccc. .cccccccccc. .ddcccccccdd ..d......d..'),
    side: art(-4, -2, '....llllcccc.. ...llccccccccd ...cccccccccc. ..dcccccccccc. .cc.ddccccccdd cc.d.......... d.............'),
    back: art(-2, -2, '..llllcccc.. .llccccccccd .cccccccccc. .ccccddcccc. .ddcclccddd. ....cc.cc... ...cc...cc.. ...d.....d..'),
    icon: ['.........', '..llccc..', '.lccccccc', '.ccccccc.', '.ddddddd.', 'd.......d', '.........', '.........', '.........'],
  };
  H.captainbandana = {
    name: 'Old Captain’s Bandana', rarity: 'legendary', def: 4, weight: .4, flat: 1, desc: 'A great black cloth with long tails, knotted by a man who called every one of his crew a child of his.',
    ink: { k: '#211c28', l: '#463e56', d: '#100d14', w: '#d8d4e0' },
    front: art(-4, -2, '....llllkkkk.... ...llkkkkkkkkd.. ...kwkwkwkwkwk.. ...dddddddddd... ..kk........kk.. ..kk........kk.. .kkd........dkk. .kd..........dk. kkd..........dkk'),
    side: art(-6, -2, '......llllkkkk. .....llkkkkkkkkd .....kwkwkwkwkw. ....kddddddddd. ...kkk......... ..kkkd......... .kkkd.......... kkkd........... kk.kk..........'),
    back: art(-4, -2, '....llllkkkk.... ...llkkkkkkkkd.. ...kwkwkwkwkwk.. ...kkkkkkkkkkd.. ....kkkddkkkd... ....kkk..kkk.... ...kkk....kkk... ...kkd....dkk... ..kkd......dkk..'),
    icon: ['.........', '..lkkkk..', '.lkkkkkk.', '.wkwkwkw.', '.ddddddd.', 'kk.....kk', 'k.......k', 'k.......k', '.........'],
  };
  H.kidgoggles = {
    name: 'Rival’s Goggle Band', rarity: 'rare', def: 2, weight: .4, flat: 0, desc: 'Big red-lensed goggles on a studded band, pushed up to hold the hair back.',
    ink: { k: '#2a2028', s: '#d8dce8', m: '#8a8e9a', r: '#e0383a', R: '#8a1420', w: '#ffffff' },
    front: art(-2, -2, '.mssm..mssm. msrrsmmsrrsm kmwrRmkmwrRk kkmmkkkkmmkk .s.s....s.s.'),
    side: art(-2, -2, '.......mssm. ......msrrsm kkkkkkmwrRmk kskskkkmmkkk'),
    back: art(-2, -2, '............ ............ kkkkkmmkkkkk kskskmmksksk'),
    icon: ['.........', '.ss...ss.', 'srrs.srrs', 'kwRkkkwRk', '.ss...ss.', '.........', '.........', '.........', '.........'],
  };
  H.sogemask = {
    name: 'Sniper King’s Mask', rarity: 'epic', def: 3, weight: .4, flat: 0, desc: 'A golden mask with a red crest and a long beak. Nobody knows who is under it. Nobody at all.',
    ink: { y: '#f4c438', l: '#ffe47a', d: '#b07e1c', r: '#d8342c', k: '#16110d', w: '#ffffff', s: '#4a2e1a' },
    front: art(-2, -3, '.....rr..... ....rrrr.... ..r..rr..r.. .rr......rr. ..yyyyyyyy.. .lyyyyyyyyd. .lkkkyykkkd. .ylwkyykwyd. .yyyyllyyyd. ..dyylldyd.. .....ld.....'),
    side: art(-2, -3, '........rr.. .......rrrr. ........rr.. ......r..... .....yyyyyy. sssssyyyyyyd .....yykkkyd .....yykwkyyll ......yyyyyylld ......dyyyyd ...........'),
    back: art(-2, -3, '.....rr..... ....rrrr.... ............ ............ ............ ............ ssssssssssss .....ss.....'),
    icon: ['....r....', '...rrr...', '..yyyyy..', '.yyyyyyy.', '.kkyyykk.', '.wkylykw.', '..yyly...', '...yl....', '.........'],
  };
  H.killermask = {
    name: 'Massacre Helmet', rarity: 'epic', def: 7, weight: 2.2, flat: 1, desc: 'A striped iron helmet that covers the whole face, with holes to breathe through. It never smiles.',
    ink: { w: '#dfe4ee', g: '#aab2c4', b: '#3c5ea8', B: '#24386a', k: '#14121a' },
    front: art(-1, -3, '..wwbbww.. .wwbbbbww. wwwbbbbwwg wwwbbbbwwg wwwwbbwwwg wkkkbbkkkg wwwwbbwwwg wkwkbbkwkg wwkwbbwkwg wkwkbbkwkg .gggBBggg. ..dd..dd..'),
    side: art(-1, -3, '..wwbbww... .wwbbbbwww. wwbbbbwwwwg wwbbbbwwwwg wbbbbwwwwwg wbbbwwkkkkg wbbwwwwwwwg wbbwwkwkwkg wwwwwwkwkwg wwwwwkwkwkg .ggggggggg..'),
    back: art(-1, -3, '..wwbbww.. .wwbbbbww. wwwbbbbwwg wwwbbbbwwg wwwbbbbwwg wwwbbbbwwg wwwbbbbwwg wwwbbbbwwg gwwbbbbwgg .ggBBBBgg. ..gggggg..'),
    icon: ['..wbbw...', '.wwbbww..', '.wwbbww..', '.kkbbkk..', '.wwbbww..', '.kwbbwk..', '.wkbbkw..', '..gggg...', '.........'],
  };
  H.yamatohorns = {
    name: 'Oni Princess Horns', rarity: 'legendary', def: 3, weight: .3, flat: 0, desc: 'A pair of long curved horns, red fading to white at the tips. For a person who has decided to be Oden.',
    ink: { w: '#fff4e4', o: '#f0906a', r: '#c8303a', R: '#841c2a' },
    front: art(-4, -6, 'w..............w ww............ww .oo..........oo. .oor........roo. ..rrr......rrr.. ...rrR....Rrr... ....RR....RR....'),
    side: art(-4, -6, '...........w.... ...........ww... ............oo.. ...........roo.. ..........rrr... .........rrR.... ........RR......'),
    back: art(-4, -6, 'w..............w ww............ww .oo..........oo. .oor........roo. ..rrr......rrr.. ...rrR....Rrr... ....RR....RR....'),
    icon: ['w.......w', 'ww.....ww', '.o.....o.', '.oo...oo.', '..rr.rr..', '...R.R...', '.........', '.........', '.........'],
  };
  H.kobyband = {
    name: 'Rookie’s Headband and Specs', rarity: 'uncommon', def: 2, weight: .2, flat: 0, desc: 'A white headband with a pair of green-rimmed spectacles pushed up onto it. Smells of soap and hard work.',
    ink: { w: '#f6f4ec', g: '#cac6b8', k: '#2e7a4a', b: '#bfeaf4', o: '#ffffff' },
    front: art(-1, -1, '.kkk..kkk. kobkkkkobk wkkkwwkkkw gggggggggg'),
    side: art(-3, -1, '........kkk. .......kkobk wwwwwwwwkkkw ggggggggggg. .g.......... g...........'),
    back: art(-1, -1, '.......... .......... wwwwwwwwww ggggwwgggg ....ww.... ...w..g...'),
    icon: ['.........', '.kkk.kkk.', 'kobkkkobk', 'wkkkwkkkw', 'ggggggggg', '.........', '.........', '.........', '.........'],
  };
  H.sleepmask = {
    name: 'Nap Mask', rarity: 'rare', def: 1, weight: .1, flat: 0, desc: 'A blue sleeping mask with two painted rings, pushed up on the forehead. For a lazy sort of justice.',
    ink: { b: '#2c4a86', l: '#4a70b8', d: '#182c56', w: '#ffffff', k: '#12182a' },
    front: art(-1, 0, '.llll.llll blwwbbbwwbd kbwkwbwkwbk .bwwbdbwwb. .dddd.dddd'),
    side: art(-1, 0, '.....llll. kkkkkbbwwbd kkkkkbwkwbd ......bwwbd ......dddd.'),
    back: art(-1, 0, '.......... kkkkkkkkkk kkkkkkkkkk'),
    icon: ['.........', '.........', '.lll.lll.', 'bwwbbbwwb', 'wkwbdbwkw', '.ddd.ddd.', '.........', '.........', '.........'],
  };

  // ================= shades: worn on the eyes, in an accessory place =================
  const E = {
    pinkshades: {
      name: 'Puppet Master’s Shades', rarity: 'legendary', desc: 'Slanted shades with red-violet lenses. Behind them somebody is always laughing.', passive: '+5% Berry found.', fx: { coinMul: 1.05 },
      rim: '#f4f0e8', lens: '#c8286a', shine: '#ff8ab8', ink: { w: '#f4f0e8', p: '#c8286a', l: '#ff8ab8', d: '#74103c' },
      front: art(-1, 3, 'ww......ww wlppwwlppw .wpdw.wpdw ..ww...ww.'),
      side: art(-1, 3, '......ww..ww wwwwwwwlpppw .......wpddw. ........www..'),
      back: art(-1, 4, '..........'),
      icon: ['.........', 'ww.....ww', 'wlpw.wlpw', '.wpdwwpdw', '..ww..ww.', '.........', '.........', '.........', '.........'],
    },
    wideshades: {
      name: 'Shipwright’s Shades', rarity: 'rare', desc: 'Very large, very black, very super. Striped arms and a bridge like a ship’s bow.', passive: 'Lock-on range +10%.', fx: { lockMul: 1.1 },
      rim: '#1c1a22', lens: '#34303e', shine: '#f4f0ff', ink: { k: '#16141c', g: '#34303e', w: '#f4f0ff', r: '#e0403a', y: '#f4cc40' },
      front: art(-1, 3, 'kkkkkkkkkk ywggkkwggr kggkr.kggk .kk....kk.'),
      side: art(-1, 3, '.....kkkkkk yryrykwgggk ......kgggk. .......kkk..'),
      back: art(-1, 4, '..........'),
      icon: ['.........', '.........', 'kkkkkkkkk', 'ywgkkkwgr', 'kggk.kggk', '.kk...kk.', '.........', '.........', '.........'],
    },
  };

  // ================= into the lists =================
  const items = [], views = (q) => ({ front: q.front, side: q.side, back: q.back }), LOOK = {};
  for (const [id, q] of Object.entries(H)) { items.push({ id, name: q.name, cat: 'armor', part: 'head', wardrobe: true, def: q.def, weight: q.weight, poise: 0, rarity: q.rarity, desc: q.desc, sprite: { acc: 'wide' }, icon: [id, q.ink] }); LOOK[id] = { id, slot: 'head', cut: id, c: Object.values(q.ink)[0], flat: q.flat }; }
  for (const [id, q] of Object.entries(E)) { items.push({ id, name: q.name, cat: 'accessory', wardrobe: true, rarity: q.rarity, desc: q.desc, passive: q.passive, weight: .2, ...q.fx, icon: [id, q.ink] }); LOOK[id] = { id, slot: 'acc', at: 'eyes', cut: id, rim: q.rim, lens: q.lens, shine: q.shine }; }
  ITEMS.add(items); Object.assign(WEAR.LOOKS, LOOK); ITEMS.DB.strawhat.set = 'Luffy'; /* part of Luffy’s set (wear-sets.js) */
  for (const [id, q] of Object.entries({ ...H, ...E })) PX.ICONS[id] = q.icon;

  // every cell of a drawing, as it is seen: from behind, from the side or from the front
  const each = (q, side, back, f) => { const [x0, y0, rows] = q[side ? 'side' : back ? 'back' : 'front']; for (let r = 0; r < rows.length; r++) for (let i = 0; i < rows[r].length; i++) { const c = q.ink[rows[r][i]]; if (c) f(x0 + i, y0 + r, c); } };
  for (const [id, q] of Object.entries({ ...H, ...E })) {
    const v = { ink: q.ink, ...views(q) };
    // on the big pixels of the world
    if (window.CHUNK) CHUNK.HATS[id] = ({ hx, hy, side, back }) => each(v, side, back, (i, j, c) => CHUNK.brush.put(hx + i, hy + j, c));
    // on the finer head: a cell of the drawing covers the eighth part of its width
    const fine = (k, ex, ey) => { const s = k.hw / 8, at = (n) => Math.round(n * s); each(v, k.side, k.back, (i, j, c) => WEARART.brush(ex + at(i), ey + at(j), Math.max(1, at(i + 1) - at(i)), Math.max(1, at(j + 1) - at(j)), c)); };
    if (window.WEARART) { if (H[id]) WEARART.HAT[id] = (k) => fine(k, k.hx, k.hy); else WEARART.FACE[id] = (k, look, er) => fine(k, k.hx, er - Math.round(4 * k.hw / 8)); }
  }
})();
