// The Sabaody campaign: every quest, objective, scene and word. The rules that move it are in story-core.js, what happens on screen in story.js.
// The words of Act I are Nick's script: change them only when Nick does. Check with: node tools/check_story.js. Positions are in tiles of their place.
//
// A quest = { id, code, act, title, place, desc (the journal), steps, set (flags when it ends) }. Steps are done in order.
// A step = one objective of the journal, finished by one of:
//   { do: [targets], n }      talk to or use n of these (all when n is left out). A target is a person (CAST) or a thing (THINGS)
//   { go: zone }              be in a place (ZONES)
//   { scene: id }             a scene that plays by itself (SCENES)
//   { fight: id }             win a fight (FIGHTS, story-fights.js)
//   { regroup: zone }         the whole crew must be there
//   also: [targets] = may be done meanwhile, never needed · set: [flags] when the step is done · follow: who walks with you
//   at: zone where the arrow points · hide: no arrow over the person, you have to look for them · desc: the journal's words from here on
// A script is a list of lines [who, words] and questions { ask: key, say: [[answer, [lines…], deed?], …] }. 'you' is the pirate who speaks, 'act' is what is seen (no speaker).
'use strict';
(() => {
  const ACTS = { 1: 'Act I · A Place Between Two Worlds' };
  const ACT_NEXT = 'Act II: The Men Beneath the Roots';

  // ---- the flags of the whole campaign. A flag is only ever set by something that happened ----
  const done = (n) => 'A1_' + String(n).padStart(2, '0') + '_COMPLETE';
  const FLAGS = [...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(done), 'SABAODY_ARRIVAL_COMPLETE', 'PAPPAG_FIRST_MET', 'PAPPAG_SHIPMENT_RECOVERED', 'COATING_REQUIRED', 'COATING_PROCESS_DISCOVERED', 'SHIP_INSPECTION_COMPLETE', 'SHIPYARD_RESTRICTIONS_DISCOVERED', 'MARINE_PRESENCE_NOTICED',
    'SHIPYARD_THIEVES_DEFEATED', 'SHIPYARD_WORKER_SAVED', 'SHAKKY_DISCOVERED', 'SHAKKY_MET', 'RAYLEIGH_IDENTIFIED', 'RAYLEIGH_FOUND', 'RAYLEIGH_AGREED_TO_COAT', 'SHIP_BERTH_SECURED', 'SHIPYARD_ENEMIES_DEFEATED', 'SHIP_COATING_STARTED', 'SHIP_COATING_COMPLETE', 'BUBBLE_TRANSPORT_DISCOVERED', 'ACT1_COMPLETED'];
  // the ones a side story may set, outside the steps of the main road
  const SIDE_FLAGS = ['PAPPAG_FIRST_MET', 'PAPPAG_QUEST_STARTED', 'PAPPAG_QUEST_COMPLETED', 'BUBBLE_TRANSPORT_DISCOVERED', 'DRINK_PAID', 'PAPPAG_SHIPMENT_RECOVERED',
    'BERTH_BYPASS', 'BERTH_LIFT', 'CRANE_MOVED', 'SHIPMENT_TAKEN', 'SHIPMENT_CLUE_1', 'SHIPMENT_CLUE_2', 'SHIPMENT_CLUE_3', 'BUBBLE_CHALLENGE_DONE', 'UNDER_FOUND', 'UNDER_VALVE_A', 'UNDER_VALVE_B', 'UNDER_FLOW', 'UNDER_STORE_OPENED'];

  // ---- zones: a place, and if needed a circle in it [x, y, r] ----
  const ZONES = {
    platform: { place: 'sab-shore', at: [75, 52, 6] },
    town: { place: 'sab-tourist' },
    yard: { place: 'sab-yard' },
    closed: { place: 'sab-yard', at: [94, 36, 7] },
    working: { place: 'sab-yard', at: [86, 76, 7] },
    bar: { place: 'shakky' },
    park: { place: 'sab-park' }, // no spot: Rayleigh has to be looked for
    overlook: { place: 'sab-yard', at: [50, 93, 5] },
    berth: { place: 'sab-yard', at: [33, 108, 7] },
  };

  // ---- people. spots: where they are, from one quest to another (both included), if needed only at one step or with flags. No spot = not there ----
  // look = the choices of the small pirate (chunk.js). act = the little thing they do while they wait (story-art.js). pic = the portrait Nick drew
  const person = (name, look, extra = {}) => ({ name, sprite: { gender: 'masc', body: 'avg', age: 'adult', race: 'human', style: 'bare', weapon: 'unarmed', ...extra.body, look: { skin: 1, hair: 'short', hairColor: 1, eye: 0, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'shirt', clothColor: 0, clothHex: '#6a6a7a', trimHex: '#f3e6c4', pantsHex: '#3a3a52', acc: 'none', ...look } }, ...extra });
  const CAST = {
    pappag: person('Pappag', {}, { star: true, act: 'pose', pic: 'art/story/pappag.png', spots: [{ from: 'M01', place: 'sab-tourist', x: 43, y: 54, face: 0 }] }),
    porter: person('Porter', { skin: 3, hair: 'buzz', clothes: 'vest', clothHex: '#a8643e', acc: 'headband' }, { body: { body: 'broad' }, act: 'wipe', spots: [{ from: 'M01', place: 'sab-tourist', x: 62, y: 45, face: 0 }] }),
    hawker: person('Souvenir seller', { skin: 2, hair: 'curly', hairColor: 3, clothes: 'tunic', clothHex: '#c85a78', acc: 'scarf' }, { body: { gender: 'fem', age: 'seasoned' }, act: 'wave', spots: [{ from: 'M01', place: 'sab-tourist', x: 76, y: 47, face: 0 }] }),
    wright: person('Shipyard worker', { skin: 2, hair: 'swept', hairColor: 2, beard: 'stubble', clothes: 'vest', clothHex: '#4f7fa8', acc: 'goggles' }, { act: 'hammer', spots: [{ from: 'M02', place: 'sab-yard', x: 70, y: 36, face: 0 }] }),
    dockhand: person('Dock worker', { skin: 4, hair: 'bald', beard: 'mustache', clothes: 'shirt', clothHex: '#c8b890', acc: 'bandana' }, { body: { body: 'heavy', age: 'seasoned' }, act: 'nervous', spots: [{ from: 'M03', place: 'sab-yard', x: 83, y: 34, face: 1 }] }),
    watch1: person('Marine', {}, { marine: true, act: 'watch', walk: { a: [86, 32], b: [86, 41], pace: .16 }, spots: [{ from: 'M02', place: 'sab-yard', x: 86, y: 32, face: 0 }] }),
    docs: person('Marine', {}, { marine: true, act: 'read', spots: [{ from: 'M03', place: 'sab-yard', x: 100, y: 33, face: 1 }] }),
    hullman: person('Marine', {}, { marine: true, act: 'watch', spots: [{ from: 'M03', place: 'sab-yard', x: 105, y: 33, face: 2 }] }),
    shakky: person('Shakuyaku', { hair: 'bob', hairColor: 0, clothes: 'wrap', clothHex: '#b01f62', trimHex: '#e8e2f4', acc: 'earring', face: 'sharp' }, { body: { gender: 'fem', age: 'seasoned' }, act: 'smoke', pic: 'art/story/shakky.png', spots: [{ from: 'M06', place: 'shakky', x: 11.5, y: 4.4, face: 0 }] }),
    customer1: person('Customer', { skin: 2, hair: 'wavy', hairColor: 5, clothes: 'jacket', clothHex: '#3f6a7a', beard: 'full' }, { act: 'drink', spots: [{ from: 'M06', to: 'M06', place: 'shakky', x: 9, y: 6, face: 0, step: 0 }, { from: 'M06', to: 'M06', place: 'shakky', x: 9, y: 6, face: 0, step: 1 }, { from: 'M07', place: 'shakky', x: 4, y: 9, face: 1 }] }),
    customer2: person('Customer', { skin: 3, hair: 'mohawk', hairColor: 3, clothes: 'vest', clothHex: '#5a4a6a' }, { body: { body: 'slim' }, act: 'count', spots: [{ from: 'M06', place: 'shakky', x: 19, y: 9, face: 3 }] }),
    visitor: person('Visitor', { skin: 1, hair: 'spiky', hairColor: 4, clothes: 'shirt', clothHex: '#5a9a6a', acc: 'wide' }, { act: 'count', spots: [{ from: 'M07', to: 'M07', place: 'sab-park', x: 68, y: 31, face: 0 }] }),
    visitor2: person('Visitor', { skin: 3, hair: 'bun', hairColor: 2, clothes: 'tunic', clothHex: '#c8944a', acc: 'earring' }, { body: { gender: 'fem' }, act: 'wave', spots: [{ from: 'M07', to: 'M07', place: 'sab-park', x: 88, y: 58, face: 0 }] }),
    victim: person('Shipyard worker', { skin: 1, hair: 'short', hairColor: 5, clothes: 'shirt', clothHex: '#7aa0b8', acc: 'bandana' }, { act: 'nervous', spots: [{ from: 'M04', to: 'M04', place: 'sab-yard', x: 87, y: 76, face: 0 }] }),
    looter1: person('Pirate', { skin: 2, hair: 'spiky', clothes: 'vest', clothHex: '#7a2f3a', acc: 'bandana', scar: 'cheek' }, { act: 'wipe', spots: [{ from: 'M04', to: 'M04', step: 0, place: 'sab-yard', x: 92, y: 79, face: 3 }, { from: 'M04', to: 'M04', step: 1, place: 'sab-yard', x: 92, y: 79, face: 3 }] }),
    looter2: person('Pirate', { skin: 3, hair: 'bald', beard: 'full', clothes: 'vest', clothHex: '#3f3a4e' }, { body: { body: 'heavy' }, act: 'hammer', spots: [{ from: 'M04', to: 'M04', step: 0, place: 'sab-yard', x: 95, y: 80, face: 0 }, { from: 'M04', to: 'M04', step: 1, place: 'sab-yard', x: 95, y: 80, face: 0 }] }),
    snatch1: person('Thief', { skin: 2, hair: 'short', hairColor: 0, clothes: 'coat', clothHex: '#5a4632', acc: 'wide' }, { body: { body: 'slim' }, act: 'nervous', spots: [{ from: 'M01', place: 'sab-tourist', x: 66, y: 57, face: 1, need: ['SHIPMENT_CLUE_1'], not: ['SHIPMENT_CLUE_2'] }, { from: 'M01', place: 'sab-tourist', x: 93, y: 47, face: 1, need: ['SHIPMENT_CLUE_2'], not: ['SHIPMENT_CLUE_3'] }] }),
    rayleigh: person('Rayleigh', { skin: 2, hair: 'swept', hairColor: 6, beard: 'goatee', clothes: 'coat', clothHex: '#c6ccd6', trimHex: '#d0902c', pantsHex: '#5a4a3a', face: 'stern', scar: 'none' }, { body: { age: 'elder', body: 'broad' }, act: 'drink', pic: 'art/story/rayleigh.png', spots: [{ from: 'M07', to: 'M07', place: 'sab-park', x: 99, y: 50, face: 0, act: 'sit' }, { from: 'M08', to: 'M08', place: 'sab-park', x: 99, y: 50, face: 0, steps: [0], act: 'sit' }, { from: 'M08', to: 'M08', place: 'sab-yard', x: 37, y: 107, face: 0, steps: [2] }, { from: 'M09', to: 'M09', place: 'sab-yard', x: 37, y: 107, face: 0, steps: [0] }, { from: 'M09', to: 'M09', place: 'sab-yard', x: 52, y: 91, face: 0, steps: [2, 3] }, { from: 'M09', to: 'M09', place: 'sab-yard', x: 38, y: 95, face: 0, steps: [4] }, { from: 'M10', place: 'sab-yard', x: 37, y: 96, face: 0 }] }),
  };

  // ---- things to look at or use. kind = how it is drawn (story-art.js). need / not = flags that must be there, or must not ----
  const thing = (kind, place, x, y, label, from, to, extra = {}) => ({ kind, place, x, y, label, from, to, ...extra });
  const see = (kind, place, x, y, label, from, to, words, extra = {}) => thing(kind, place, x, y, label, from, to, { lines: [].concat(words).map((w) => ['act', w]), ...extra });
  const THINGS = {
    // A1-01: looking around, only for those who want to
    root: see('mark', 'sab-shore', 59, 47, 'Touch the mangrove root', 'M01', 'M99', 'The surface of the enormous root feels strangely soft in places. Small bubbles appear and disappear across it.'),
    water: see('spring', 'sab-shore', 66, 60, 'Watch the water', 'M01', 'M99', 'Bubbles rise continuously from the water beneath the archipelago.'),
    carrier: see('carrier', 'sab-shore', 42, 42, 'Look at the bubble carriage', 'M01', 'M99', 'This unusual transport appears to use bubbles to move people across the island.'),
    ships: see('mark', 'sab-shore', 28, 61, 'Watch the distant ship', 'M01', 'M99', 'A vessel is waiting near the shipyard. Its hull appears to be undergoing repairs.'),
    // A1-02
    hull: see('plank', 'sab-shore', 73, 64, 'Inspect Ship', 'M02', 'M02', ['Sound planks, tight seams, good rope. She has carried the crew this far.', 'Nothing on her would keep the sea out from above. The crew is ready to continue, but the vessel needs to be prepared for the crossing beneath the Red Line.'], { back: 'hull' }),
    demo: thing('demo', 'sab-yard', 74, 37, null, 'M02', 'M99'),
    // A1-03: the closed docks, from the walkway outside them
    notice: thing('board', 'sab-yard', 92, 34, 'Read the notice', 'M03', 'M03', { lines: [['board', 'ACCESS RESTRICTED UNDER GOVERNMENT AUTHORITY.']] }),
    ledger: see('plank', 'sab-yard', 89, 41, 'Read the cargo ledger', 'M03', 'M03', ['A cargo notice, pinned under a stone: coating resin, brushes and pump hoses are to leave the closed dock.', 'Somebody is moving the coating supplies away. The yard is working under unusual restrictions.']),
    gate: see('mark', 'sab-yard', 97, 37, 'Look at the docking gate', 'M03', 'M03', 'The gate to the dry dock is chained. Two sentries, a new padlock, and a ship inside that nobody may touch.'),
    route: see('mark', 'sab-yard', 80, 44, 'Find a way around', 'M03', 'M03', 'A plank walk runs behind the sheds and comes out past the checkpoint, on the working berths to the south. Nobody is watching it.'),
    // A1-09: what the looters have done, and the two ways around them
    gear: see('plank', 'sab-yard', 46, 90, 'Look at the equipment', 'M09', 'M09', 'A winch, taken apart. The good brass is already in a sack.'),
    tools: see('mark', 'sab-yard', 42, 94, 'Look at the tools', 'M09', 'M09', 'Coating brushes and scrapers with a shipwright’s mark burned into the handles. They are not the ones holding them.'),
    damage: see('mark', 'sab-yard', 24, 88, 'Look at the platform', 'M09', 'M09', 'Planks prised up for their nails. The platform will hold, if you watch your feet.'),
    empty: see('mark', 'sab-yard', 31, 96, 'Look at the empty berth', 'M09', 'M09', 'A quiet berth, sheltered by the roots. Exactly what Rayleigh had in mind.'),
    walkway: thing('plank', 'sab-yard', 46, 101, 'Take the maintenance walkway', 'M09', 'M09', { not: ['SHIPYARD_ENEMIES_DEFEATED', 'BERTH_BYPASS'], flag: 'BERTH_BYPASS', lines: [['act', 'You climb along the old maintenance walk, above their heads, and drop the rope ladder behind them. Their lookout on this side never sees you: one pirate fewer to fight.']] }),
    lever: thing('lever', 'sab-yard', 45, 84, 'Redirect the bubble platform', 'M09', 'M09', { not: ['SHIPYARD_ENEMIES_DEFEATED', 'BERTH_LIFT'], flag: 'BERTH_LIFT', lines: [['act', 'You swing the valve. A loaded bubble platform drifts across the side entrance and one of the pirates goes off with it, shouting. The side way in is open.']] }),
    crane: thing('lever', 'sab-yard', 27, 93, 'Work the crane', 'M09', 'M09', { toggle: 'CRANE_MOVED', lines: [['act', 'The crane swings the cargo container across the platform. Cover, somewhere else.']] }),
    // A1-10
    // the bubble ride: the same stop in three districts, and a fourth once the challenge is won
    stopTown: thing('stop', 'sab-tourist', 55, 41, 'Bubble transport', 'M02', 'M99', { stop: 'town' }),
    stopPark: thing('stop', 'sab-park', 118, 66, 'Bubble transport', 'M02', 'M99', { stop: 'park' }),
    stopYard: thing('stop', 'sab-yard', 62, 40, 'Bubble transport', 'M02', 'M99', { stop: 'yard' }),
    stopBerth: thing('stop', 'sab-yard', 55, 108, 'Bubble transport', 'M02', 'M99', { stop: 'berth', need: ['BUBBLE_CHALLENGE_DONE'] }),
    // A1-07: up to the bubble walk, the view from its far end, and the harder branch of The Bubble Ride
    skyIn: thing('board', 'sab-park', 60, 40, 'Climb to the bubble walk', 'M07', 'M99', { goto: ['skywalk', 4, 11] }),
    skyOut: thing('board', 'skywalk', 2, 10, 'Climb down to the park', 'M07', 'M99', { goto: ['sab-park', 60, 42] }),
    lookout: see('mark', 'skywalk', 37, 11, 'Look out over the park', 'M07', 'M07', ['From up here the whole park lies open: rides, stalls, the great wheel.', 'Down by the game tables, an old man with white hair is asleep on a bench with a bottle in his lap.']),
    prize: see('plank', 'skywalk', 36, 2, 'Open the rider’s locker', 'M07', 'M99', 'The ride’s best time board, and a locker for whoever gets this far. A purse, and a pass: the bubble riders will now stop at the quiet berth for you.', { flag: 'BUBBLE_CHALLENGE_DONE', not: ['BUBBLE_CHALLENGE_DONE'] }),
    // O-A1-05: beneath the walkways
    hatch: thing('mark', 'sab-yard', 66, 96, 'A loose hatch: climb down', 'M04', 'M99', { goto: ['underyard', 5, 10], flag: 'UNDER_FOUND' }),
    ladder: thing('board', 'underyard', 2, 8, 'Climb back up', 'M01', 'M99', { goto: ['sab-yard', 66, 98] }),
    valveA: thing('lever', 'underyard', 15, 2, 'Turn the first valve', 'M01', 'M99', { valve: 0, off: 0, flag: 'UNDER_VALVE_A' }),
    valveB: thing('lever', 'underyard', 15, 14, 'Turn the second valve', 'M01', 'M99', { valve: 1, off: 1.7, flag: 'UNDER_VALVE_B' }),
    stash: see('plank', 'underyard', 36, 6, 'Open the old storage', 'M01', 'M99', 'Shipwrights’ stores, forgotten under the planks: rope, and a tin of wages nobody ever came back for.', { need: ['UNDER_CLEARED'], not: ['UNDER_STORE_OPENED'], flag: 'UNDER_STORE_OPENED' }),
    // O-A1-03: where the shipment went
    crates: see('plank', 'sab-tourist', 37, 53, 'Inspect Pappag’s storeroom door', 'M05', 'M99', 'A broken latch, and a trail of packing straw leading east between the shops.', { need: ['SHIPMENT_TAKEN'], not: ['SHIPMENT_CLUE_1'], flag: 'SHIPMENT_CLUE_1' }),
    straw: see('mark', 'sab-tourist', 63, 56, 'Look at the dropped hanger', 'M05', 'M99', 'A coat hanger with one of Pappag’s labels. Somebody at the stalls says a man in a wide hat just ran east.', { need: ['SHIPMENT_CLUE_1'], not: ['SHIPMENT_CLUE_2'], flag: 'SHIPMENT_CLUE_2' }),
    awning: see('mark', 'sab-tourist', 90, 48, 'Follow them down the alley', 'M05', 'M99', 'A torn awning, an overturned fruit basket, and voices arguing about prices further on. You have them.', { need: ['SHIPMENT_CLUE_2'], not: ['SHIPMENT_CLUE_3'], flag: 'SHIPMENT_CLUE_3' }),
  };
  const STOPS = { town: { name: 'the Shopping District', thing: 'stopTown' }, park: { name: 'Sabaody Park', thing: 'stopPark' }, yard: { name: 'the Shipyard District', thing: 'stopYard' }, berth: { name: 'the quiet berth', thing: 'stopBerth' } };

  // ---- the fights. who = the enemies by the size of the crew (1, 2, 3, 4 pirates). flag = what winning leaves behind · pay = Berries for each pirate ----
  const FIGHTS = {
    thieves: { place: 'sab-yard', at: [93, 80], near: 14, flag: 'SHIPYARD_THIEVES_DEFEATED', who: [['st_cut', 'st_heavy', 'st_gun'], ['st_cut', 'st_heavy', 'st_gun', 'st_cut'], ['st_cut', 'st_heavy', 'st_gun', 'st_cut', 'st_cut'], ['st_cut', 'st_heavy', 'st_gun', 'st_cut', 'st_cut']] },
    berth: { place: 'sab-yard', at: [35, 93], near: 9, flag: 'SHIPYARD_ENEMIES_DEFEATED', less: ['BERTH_BYPASS', 'BERTH_LIFT'], who: [['st_cut', 'st_heavy', 'st_gun'], ['st_cut', 'st_heavy', 'st_gun', 'st_cut'], ['st_cut', 'st_heavy', 'st_gun', 'st_cut'], ['st_cut', 'st_heavy', 'st_gun', 'st_cut', 'st_cut']] },
    park: { place: 'sab-park', at: [76, 76], near: 10, need: ['SHAKKY_MET'], flag: 'PARK_THIEVES_DEFEATED', who: [['st_thief', 'st_thief'], ['st_thief', 'st_thief', 'st_thief'], ['st_thief', 'st_thief', 'st_thief'], ['st_thief', 'st_thief', 'st_thief', 'st_thief']] },
    shipment: { place: 'sab-tourist', at: [103, 55], near: 10, need: ['SHIPMENT_CLUE_3'], flag: 'SHIPMENT_FIGHT_WON', who: [['st_thief', 'st_thief'], ['st_thief', 'st_thief'], ['st_thief', 'st_thief', 'st_thief'], ['st_thief', 'st_thief', 'st_thief']] },
    under: { place: 'underyard', at: [31, 8], near: 7, need: ['UNDER_FLOW'], flag: 'UNDER_CLEARED', who: [['st_thief'], ['st_thief', 'st_cut'], ['st_thief', 'st_cut'], ['st_thief', 'st_cut', 'st_thief']] },
  };

  // what each pirate gets, once, when something is done while they are there
  const REWARDS = {
    SHIPYARD_THIEVES_DEFEATED: { pay: 3000, item: 'medkit' }, SHIPYARD_ENEMIES_DEFEATED: { pay: 5000, item: 'steelplate' }, PARK_THIEVES_DEFEATED: { pay: 1500 },
    PAPPAG_SHIPMENT_RECOVERED: { pay: 2000, item: 'bandana' }, UNDER_STORE_OPENED: { pay: 4000, item: 'rope' }, BUBBLE_CHALLENGE_DONE: { pay: 1500 }, PAPPAG_QUEST_COMPLETED: { item: 'spectacles' },
  };

  const Q = (n, title, place, desc, steps, set = []) => ({ id: 'M' + String(n).padStart(2, '0'), code: 'A1-' + String(n).padStart(2, '0'), act: 1, title, place, desc, steps, set: [...set, done(n)] });
  const QUESTS = [
    Q(1, 'A Place Between Two Worlds', 'sab-shore', 'The journey has brought the crew to Sabaody Archipelago, the final gateway before the New World. Before continuing, the ship needs to be prepared for the journey beneath the Red Line.', [
      { scene: 'arrival', text: 'Dock at Sabaody', at: 'platform' },
      { regroup: 'platform', also: ['root', 'water', 'carrier', 'ships'], text: 'Regroup with the crew on the landing' },
      { go: 'town', also: ['root', 'water', 'carrier', 'ships'], text: 'Explore, and enter the Shopping District', extra: 'Look around on the way (optional)' },
      { scene: 'commerce', text: 'Take in the Shopping District' },
    ], ['SABAODY_ARRIVAL_COMPLETE']),
    Q(2, 'The Deep Road', 'sab-tourist', 'Ordinary ships cannot survive the descent. Look over your own, then find out what coating takes.', [
      { do: ['hull'], text: 'Inspect your ship at the landing (grove 41)', set: ['SHIP_INSPECTION_COMPLETE'] },
      { go: 'yard', text: 'Find the shipyard: groves 50 to 59, south over grove 50' },
      { scene: 'yardview', text: 'Look over the shipyard' },
      { do: ['wright'], text: 'Ask a shipyard worker about the crossing' },
      { scene: 'demo', text: 'Watch the coating demonstration', set: ['COATING_REQUIRED', 'COATING_PROCESS_DISCOVERED'] },
    ]),
    Q(3, 'No Room at the Docks', 'sab-yard', 'The official coating docks are under Government restrictions. See what is going on without walking into it.', [
      { go: 'closed', text: 'Go to the closed docks' },
      { scene: 'patrol', text: 'Watch the Marine patrol' },
      { do: ['dockhand', 'notice', 'ledger', 'gate', 'route'], also: ['watch1'], text: 'Investigate from outside the checkpoint: the worker, the notice, the ledger, the gate, a way around', set: ['SHIPYARD_RESTRICTIONS_DISCOVERED', 'MARINE_PRESENCE_NOTICED'] },
    ]),
    Q(4, 'Trouble at the Shipyard', 'sab-yard', 'The working berths are south of the closed dock. Somebody there is shouting.', [
      { go: 'working', text: 'Walk on to the working berths (grove 55)' },
      { scene: 'thieftalk', text: 'See what the shouting is about' },
      { fight: 'thieves', text: 'Stop the pirates' },
      { do: ['victim'], text: 'Speak with the worker', set: ['SHIPYARD_WORKER_SAVED'] },
    ]),
    Q(5, 'A Starfish’s Recommendation', 'sab-tourist', 'The worker says a starfish in the Shopping District seems to know everybody.', [
      { go: 'town', text: 'Return to the Shopping District' },
      { do: ['pappag'], text: 'Ask Pappag who can coat a ship', set: ['SHAKKY_DISCOVERED'] },
    ]),
    Q(6, 'The Rip-Off Bar', 'shakky', 'Pappag has pointed you toward Shakuyaku, a woman who knows more about Sabaody than most.', [
      { go: 'bar', text: 'Find Shakky’s bar (grove 13, among the eastern mangroves)', note: 'Keep to the edge of grove 13: the Marines have closed the square.' },
      { scene: 'barintro', text: 'Step into the bar' },
      { scene: 'customer', text: 'Wait for the bill to be settled' },
      { do: ['shakky'], text: 'Speak with Shakuyaku', set: ['SHAKKY_MET', 'RAYLEIGH_IDENTIFIED'] },
    ]),
    Q(7, 'The Man Who Never Sits Still', 'sab-park', 'A coating man called Silvers Rayleigh can do it, if he can be found. He was last heard of around Sabaody Park, groves 30 to 39.', [
      { go: 'park', text: 'Investigate Sabaody Park' },
      { do: ['lookout'], at: 'park', also: ['visitor', 'visitor2'], text: 'Cross the bubble walk for a view over the park', extra: 'Ask visitors about an old man (optional)' },
      { do: ['rayleigh'], hide: true, at: 'park', also: ['visitor', 'visitor2'], text: 'Find Rayleigh', set: ['RAYLEIGH_FOUND'] },
    ]),
    Q(8, 'The Coating Man', 'sab-park', 'Rayleigh has been found. Now he has to be persuaded, and shown the ship.', [
      { do: ['rayleigh'], text: 'Ask Rayleigh for help' },
      { go: 'berth', follow: 'rayleigh', text: 'Bring Rayleigh to your ship (berth 55, in the Shipyard)', desc: 'Rayleigh needs to inspect the vessel. Bring him to the ship.' },
      { scene: 'inspect', text: 'Let Rayleigh look over the ship', set: ['RAYLEIGH_AGREED_TO_COAT'] },
    ]),
    Q(9, 'A Different Berth', 'sab-yard', 'Rayleigh knows a quieter working berth, west of your mooring. Somebody else may have found it first.', [
      { do: ['rayleigh'], text: 'Ask Rayleigh about the berth' },
      { go: 'overlook', follow: 'rayleigh', text: 'Follow the way to the quiet berth (grove 54)' },
      { scene: 'quietlook', text: 'Have a look ahead', set: [] },
      { fight: 'berth', also: ['gear', 'tools', 'damage', 'empty', 'walkway', 'lever', 'crane'], text: 'Clear the occupied berth', extra: 'Look around, or find another way in (optional)' },
      { do: ['rayleigh'], text: 'Speak with Rayleigh', set: ['SHIP_BERTH_SECURED'] },
    ]),
    { ...Q(10, 'Three Days to the Deep', 'sab-yard', 'The berth is clear. Move the ship, and let the coating begin.', [
      { scene: 'relocate', text: 'Move the ship to the quiet berth' },
      { do: ['rayleigh'], text: 'Speak with Rayleigh' },
      { scene: 'coat', text: 'Watch the work begin', set: ['SHIP_COATING_STARTED'] },
      { scene: 'threedays', text: 'Three days, then' },
      { scene: 'ending', text: 'Leave him to it' },
    ], ['ACT1_COMPLETED']), days: 3 },
  ];
  const NOTES = { PAPPAG_FIRST_MET: 'Pappag seems to know his way around Sabaody. He might be worth speaking to again.' };

  // ---- what is said. SCRIPTS[person][quest or quest.step] = the talk that counts · first = the first time you stop by · idle = the last entry that fits ----
  const PAPPAG_FIRST = [
    ['pappag', 'Hey! Watch where you’re going!'],
    ['act', 'He examines the crew.'],
    ['pappag', 'Hm...'],
    ['pappag', 'Interesting.'],
    { ask: 'pappag_hello', say: [
      ['“What’s that supposed to mean?”', [['pappag', 'It means your taste could use some work!'], ['pappag', 'Fortunately, I’m very good at fixing problems like that.']]],
      ['“Who are you?”', [['pappag', 'Who am I?!'], ['pappag', 'I’m Pappag!'], ['pappag', 'Designer. Entrepreneur. Fashion visionary.']]],
      ['“Is this the Shopping District?”', [['pappag', 'Obviously!'], ['pappag', 'Look around you!'], ['pappag', 'Unless you’ve mistaken Sabaody for a deserted island.']]],
    ] },
    ['you', 'We just arrived.'],
    ['pappag', 'New arrivals, huh?'],
    ['pappag', 'Welcome to Sabaody!'],
    ['pappag', 'Make sure you enjoy the place.'],
    ['pappag', 'There’s quite a lot to see.'],
  ];
  const say = (who, ...L) => L.map((w) => [who, w]);
  const SCRIPTS = {
    pappag: {
      first: PAPPAG_FIRST,
      M05: [
        ...say('pappag', 'Oh!', 'It’s you again!', 'Already getting into trouble?'),
        ['you', 'We need help finding someone who can coat our ship.'],
        ...say('pappag', 'Ah.', 'Well, that’s considerably less interesting than fashion.', 'But I suppose I’ll help.'),
        ['you', 'Do you know anyone?'],
        ...say('pappag', 'Actually, yes.', 'There’s a woman who runs a bar.', 'Shakuyaku.'),
        ['you', 'What does she know?'],
        ...say('pappag', 'Enough.', 'She knows who’s worth talking to and who’s better left alone.'),
        { ask: 'pappag_where', say: [
          ['“Where is she?”', say('pappag', 'Grove 13.', 'Look for the Rip-Off Bar.')],
          ['“Why is it called the Rip-Off Bar?”', say('pappag', 'Because she charges ridiculous prices!', 'It’s in grove 13. Bring money.')],
          ['“Can she help?”', say('pappag', 'Probably.', 'Whether she wants to is another matter.', 'Grove 13. The Rip-Off Bar.')],
        ] },
      ],
      idle: [{ from: 'M01', bark: ['A scarf, my friend. One good scarf changes a life.', 'Red is finished this season. Don’t tell the Marines, they just bought flags.'] }, { from: 'M06', bark: ['Shakky hasn’t taken all your money yet? Impressive.'] }, { flag: 'PAPPAG_SHIPMENT_RECOVERED', bark: ['My heroes! Every last parcel is accounted for. I counted twice.'] }],
    },
    porter: { idle: [{ from: 'M01', bark: ['Mind the bubbles. Catch one with your hat and you lose the hat.'] }, { from: 'M02', bark: ['Shipyard’s south, over the bridge at grove 50. Follow the smell of resin.'] }] },
    hawker: { idle: [{ from: 'M01', bark: ['Bubbles! Fresh bubbles! Picked this morning!', 'Everything here floats. Except prices: those only go up.'] }] },
    wright: {
      M02: [
        ['wright', 'Need something?'],
        ['you', 'We’re heading for the New World.'],
        ['wright', 'Then your ship needs coating.'],
        ['you', 'What is that?'],
        ...say('wright', 'Special resin.', 'Apply it to the hull, and it forms a protective bubble.', 'Without it, the pressure beneath the Red Line will crush your ship.'),
        ['you', 'How long does it take?'],
        ...say('wright', 'Several days.', 'Depending on the ship and the craftsman.'),
        ['you', 'Where can we find someone?'],
        ...say('wright', 'There’s no shortage of people claiming they can do it.', 'Finding somebody worth trusting is another matter.', 'Watch. I’ll show you what it looks like.'),
      ],
      idle: [{ from: 'M02', bark: ['Coat or no coat, a plank still wants nailing.'] }, { flag: 'SHIPYARD_THIEVES_DEFEATED', bark: ['Heard you saw those thieves off. A man can turn his back on a crate again.'] }],
    },
    dockhand: {
      M03: [
        ['you', 'What’s happening here?'],
        ['dockhand', 'Government order.'],
        ['you', 'Why?'],
        ...say('dockhand', 'Certain facilities have been reserved.', 'That’s all I know.'),
        { ask: 'dock_q', say: [
          ['“When will they reopen?”', say('dockhand', 'Nobody’s told us.')],
          ['“Can we pay for access?”', say('dockhand', 'Not unless you can convince the Marines.')],
          ['“We’re trying to get our vessel coated.”', say('dockhand', 'Then you should probably find somebody independent.')],
        ] },
      ],
      idle: [{ from: 'M04', bark: ['Still shut. Ask me tomorrow and I’ll say the same.'] }, { flag: 'SHIPYARD_THIEVES_DEFEATED', bark: ['Quieter on the south berths today. That’s your doing, I hear.'] }],
    },
    watch1: { M03: [['watch1', 'This dock is restricted. Keep your distance.']], idle: [{ from: 'M02', bark: ['Move along.', 'Nothing to see at this dock.'] }] },
    docs: { idle: [{ from: 'M03', bark: ['Papers in order. Next.'] }] },
    hullman: { idle: [{ from: 'M03', bark: ['Stand clear of the hull.'] }] },
    victim: {
      M04: [
        ...say('victim', 'Thank goodness!', 'Those idiots nearly made off with the whole shipment.'),
        ['you', 'What were they stealing?'],
        ...say('victim', 'Shipyard equipment.', 'Things people pay a lot of money for.'),
        ['you', 'Do they do this often?'],
        ['victim', 'More often than I’d like.'],
        ...say('victim', 'Listen.', 'You seem like you can handle yourselves.', 'If you’re looking for someone who knows this island, try asking around the Shopping District.', 'There’s a starfish there who seems to know everybody.'),
      ],
    },
    looter1: { idle: [{ from: 'M04', bark: ['Oi! Keep walking!'] }] },
    looter2: { idle: [{ from: 'M04', bark: ['Not your business!'] }] },
    snatch1: { idle: [{ from: 'M01', bark: ['You didn’t see me!'] }] },
    shakky: {
      M06: [
        ...say('shakky', 'Welcome.', 'What can I do for you?'),
        { ask: 'shakky_open', say: [
          ['“Pappag sent us.”', say('shakky', 'Pappag?', 'That little starfish.', 'Of course he did.')],
          ['“We’re looking for a coating mechanic.”', say('shakky', 'Straight to business.', 'You’re heading beneath the Red Line.')],
          ['“We heard you know this island.”', say('shakky', 'People say all kinds of things.', 'But I suppose I know enough.')],
        ] },
        ['you', 'We need someone who can coat our ship.'],
        ...say('shakky', 'There’s a man called Silvers Rayleigh.', 'An independent coating mechanic.', 'Quite experienced.'),
        ['you', 'Where is he?'],
        ...say('shakky', 'That’s the difficult part.', 'He doesn’t particularly enjoy staying in one place.'),
        ['you', 'Who exactly is he?'],
        ...say('shakky', 'Someone who’s seen a lot.', 'More than most people.'),
        ['you', 'Can we trust him?'],
        ...say('shakky', 'With his work? Absolutely.', 'With keeping track of time?', 'That’s another question.'),
        ['you', 'How long have you known him?'],
        ['shakky', 'Long enough.'],
        ...say('shakky', 'One more thing.', 'This island is beautiful.', 'People tend to forget that beautiful places can be dangerous.', 'Keep your eyes open.'),
      ],
      idle: [{ from: 'M06', talk: [['shakky', 'Try the park, groves 30 to 39. And keep your eyes open.']] }, { flag: 'SHIPYARD_THIEVES_DEFEATED', talk: [['shakky', 'Word travels quickly around here.'], ['shakky', 'Seems you’ve already found a little trouble.']] }],
    },
    customer1: { idle: [{ from: 'M06', bark: ['That’s not what it cost last time!'] }] },
    customer2: { idle: [{ from: 'M06', bark: ['I’m only here for the water. It’s the cheap thing. Relatively.'] }] },
    visitor: { M07: [['visitor', 'An old man with white hair?'], ['visitor', 'Think I saw someone near the game tables.'], ['visitor', 'Looked pretty comfortable.']] },
    visitor2: { M07: [['visitor2', 'Someone’s been winning quite a bit today.'], ['visitor2', 'Can’t say I’ve seen someone that lucky in a while.']] },
    rayleigh: {
      'M07': [
        ['rayleigh', 'Hm?'],
        ['rayleigh', 'Looking for someone?'],
        ['you', 'Are you Silvers Rayleigh?'],
        ['rayleigh', 'Depends.'],
        ['rayleigh', 'Who’s asking?'],
        { ask: 'ray_who', say: [
          ['“Shakky sent us.”', say('rayleigh', 'Ah.', 'That woman.', 'I should have guessed.')],
          ['“We need our ship coated.”', say('rayleigh', 'Straight to business, then.')],
          ['“We heard you’re a coating mechanic.”', say('rayleigh', 'People still remember that?', 'How troublesome.')],
        ] },
        ['rayleigh', 'Where are you heading?'],
        ['you', 'The New World.'],
        ['rayleigh', 'Is that so?'],
        ['rayleigh', 'Have you given any thought to what awaits you there?'],
        { ask: 'ray_ambition', say: [
          ['“We’re going to find the One Piece.”', say('rayleigh', 'I see.', 'Quite an ambition.')],
          ['“We want to become stronger.”', say('rayleigh', 'Then you’ll find plenty of opportunities.')],
          ['“We’ll figure it out when we get there.”', say('rayleigh', 'Ha.', 'That’s one way of doing things.')],
        ] },
      ],
      'M08.0': [
        ['you', 'Shakuyaku said you could help us.'],
        ['rayleigh', 'Did she now?'],
        ['rayleigh', 'I suppose she sent you my way.'],
        ['you', 'We need our ship coated.'],
        ['rayleigh', 'I can do that.'],
        ['rayleigh', 'But I’ll need to inspect the vessel.'],
        ['act', 'He gets to his feet, settles his coat on his shoulders and falls in beside you.'],
      ],
      'M09.0': [
        ['rayleigh', 'There’s a quieter berth around here.'],
        ['rayleigh', 'Should be suitable for the work.'],
        ['you', 'Then let’s go.'],
        ['rayleigh', 'Not so quickly.'],
        ['rayleigh', 'Have a look ahead.'],
      ],
      'M09.4': [
        ['you', 'Well, that was inconvenient.'],
        ['rayleigh', 'Not particularly surprising.'],
        ['you', 'You knew they were here?'],
        ['rayleigh', 'I suspected the place wasn’t being used properly.'],
        ['act', 'He looks at the shipyard.'],
        ['rayleigh', 'At least it’s clear now.'],
        ['rayleigh', 'Not bad. You seem capable of looking after your own ship.'],
        ['you', 'Can we use it?'],
        ['rayleigh', 'Yes.'],
        ['rayleigh', 'Let’s get the ship moved.'],
      ],
      'M10.1': [
        ['rayleigh', 'All right.'],
        ['rayleigh', 'That should do.'],
        ['you', 'So, we can begin?'],
        ['rayleigh', 'Yes.'],
        ['rayleigh', 'Three days.'],
        ['rayleigh', 'That’s how long I’ll need.'],
        ['you', 'And until then?'],
        ['rayleigh', 'Enjoy the island.'],
        ['rayleigh', 'Get whatever you need.'],
        ['rayleigh', 'Just try not to get yourselves into too much trouble.'],
      ],
      idle: [{ from: 'M08', bark: ['Lead on. I’m old, not lost.'] }, { flag: 'SHIP_BERTH_SECURED', talk: [['rayleigh', 'Not bad.'], ['rayleigh', 'You seem capable of looking after your own ship.']] }, { flag: 'ACT1_COMPLETED', talk: [['rayleigh', 'Everything’s going smoothly.'], ['rayleigh', 'Try not to disturb the work.']] }],
    },
  };

  // ---- scenes. arrival and movie are pictures of their own · pan = the camera looks around the place [x, y, seconds, caption] · talk = a conversation, with or without a picture behind ----
  const SCENES = {
    arrival: { kind: 'arrival', place: 'sab-shore' },
    commerce: { kind: 'pan', place: 'sab-tourist', path: [[58, 46, 2.6, 'Shops, restaurants, merchants'], [42, 52, 3, 'Workers carrying goods, tourists who have seen it all'], [76, 45, 3, 'Colourful houses, and bubbles to carry you between them']] },
    yardview: { kind: 'pan', place: 'sab-yard', path: [[86, 24, 3.4, 'Ships on the slips, one already inside its bubble'], [70, 38, 2.6, 'Workers, tools, vats of resin'], [97, 34, 3, 'And Marines at the doors that matter']] },
    demo: { kind: 'movie', place: 'sab-yard', draw: 'showing', len: 8, captions: [[0.6, 3.6, 'Resin, brushed onto the hull'], [4.2, 7.6, 'It takes hold, and a bubble begins to grow']] },
    patrol: { kind: 'pan', place: 'sab-yard', path: [[102, 32, 3, 'Two Marines board a vessel that is not theirs'], [100, 33, 2.8, 'Workers wait outside the gate'], [105, 33, 2.8, 'Every hatch is opened']] },
    thieftalk: { kind: 'talk', place: 'sab-yard', who: 'victim', lines: [
      ['victim', 'Hey! Put that down!'],
      ['act', 'One of the pirates shoves him aside. He falls. A second begins dragging the container toward a small boat.'],
      ['looter1', 'Oi!'],
      ['looter1', 'Keep walking!'],
      ['you', 'Looks like they’re stealing something.'],
      ['looter2', 'Not your business!'],
      ['victim', 'Please! Somebody stop them!'],
    ] },
    barintro: { kind: 'pan', place: 'shakky', path: [[12, 8, 2.8, 'Shakky’s Rip-off Bar'], [6, 8, 2.4, 'Warm lamps, bottles, tables worn smooth'], [12, 5, 2.4, 'And behind the counter, in no hurry at all, its owner']] },
    customer: { kind: 'talk', place: 'shakky', who: 'shakky', lines: [
      ['customer1', 'That’s outrageous!'],
      ['shakky', 'You ordered it.'],
      ['customer1', 'That’s not what it cost last time!'],
      ['shakky', 'Prices change.'],
      ['act', 'The customer leaves the counter, still grumbling. She turns to you.'],
    ] },
    found: { kind: 'pan', place: 'sab-park', path: [[99, 50, 3.6, 'An old man on a bench, with a bottle and nowhere to be']] },
    inspect: { kind: 'talk', place: 'sab-yard', back: 'hull', who: 'rayleigh', lines: [
      ['act', 'He walks her length, looks over the hull and the joints of the timber, crouches to see below the waterline, then stands back.'],
      ['rayleigh', 'Not bad.'],
      ['rayleigh', 'She’s made it this far, at least.'],
      ['you', 'Can you coat it?'],
      ['rayleigh', 'Yes.'],
      ['rayleigh', 'But it won’t be ready immediately.'],
      ['rayleigh', 'Three days.'],
      ['you', 'Three entire days?'],
      ['rayleigh', 'Would you rather I rushed it?'],
      ['rayleigh', 'Your lives will depend on the work.'],
      ['rayleigh', 'I don’t intend to send you down there with a half-finished coating.'],
      { ask: 'ray_wait', say: [
        ['“We’ll wait.”', say('rayleigh', 'Good.', 'Patience can be useful.')],
        ['“Can you work faster?”', say('rayleigh', 'Not if you want the work done properly.')],
        ['“What happens after the coating?”', say('rayleigh', 'Then you’ll be able to make the descent.', 'Whether you’re ready for what comes after that is another question.')],
      ] },
    ] },
    quietlook: { kind: 'talk', place: 'sab-yard', who: 'rayleigh', lines: [
      ['act', 'Below the walkway, pirates are taking the berth apart and carrying off what they can.'],
      ['you', 'Looks like someone’s already using the place.'],
      ['rayleigh', 'Looks that way.'],
      ['you', 'Should we ask them to leave?'],
      ['rayleigh', 'You can try.'],
      ['act', 'He smiles.'],
    ] },
    relocate: { kind: 'movie', place: 'sab-yard', draw: 'relocate', len: 9, captions: [[0.8, 4, 'She weighs anchor and slips away from the docks'], [4.6, 8.6, 'Round the roots, to the quiet berth']] },
    coat: { kind: 'movie', place: 'sab-yard', draw: 'coat', len: 20, captions: [[0.5, 3.4, 'He mixes the resin'], [3.8, 6.4, 'He reads the hull with his hand'], [6.8, 9, 'He chooses a brush'], [9.6, 13, 'Long, even strokes'], [13.4, 16.6, 'A film lifts off the wood, and swells'], [17, 19.8, 'The first layer holds']] },
    threedays: { kind: 'talk', place: 'sab-yard', back: 'coating', who: 'rayleigh', lines: [
      ['you', 'Three days, then.'],
      ['rayleigh', 'That’s right.'],
      ['you', 'We’ll be back.'],
      ['rayleigh', 'I’ll be here.'],
      ['act', 'He returns to working on the ship.'],
    ] },
    ending: { kind: 'movie', place: 'sab-yard', draw: 'ending', len: 16, captions: [[1, 5, 'The work goes on'], [6, 10.5, 'Sabaody stays as beautiful as it was this morning'], [11.5, 15.5, 'Far off, a patrol goes down a road nobody else may use']] },
  };

  // ---- side stories ----
  const SIDE = {
    // O-A1-01 Pappag’s Eye: once met, he offers advice; change what you wear and go back to him
    pappag: {
      offer: [
        ['pappag', 'Oh!'],
        ['pappag', 'You’re back.'],
        ['pappag', 'I’ve been thinking about your outfits.'],
        ['you', 'What’s wrong with them?'],
        ['pappag', 'Where do I begin?'],
        { ask: 'pappag_eye', say: [
          ['“Go on, then.”', [['pappag', 'Finally, somebody around here who wants to learn!'], ['act', 'Change something you wear (the clothing shop is in this district), then speak to him again.']], 'eye'],
          ['“We’re fine.”', say('pappag', 'That’s what everyone says.', 'Until they see what they’re missing.')],
        ] },
      ],
      again: [['pappag', 'Still here? Go on, change something. Anything. I’ll wait.']],
      done: [['pappag', 'Hm.'], ['pappag', 'Not bad.'], ['pappag', 'Still needs work.'], ['pappag', 'Here. A designer’s present, so you can see what you’re doing wrong.']],
      after: ['My favourite customers! Stand up straight, you’re wearing my advice.'],
    },
    // O-A1-02 The Bubble Ride
    ride: { first: [['act', 'A great bubble with a seat slung under it bobs at its post. The sign lists where it goes.']], dry: [['act', 'You climb on. The bubble lifts off.']] },
    // O-A1-03 A Missing Shipment
    shipment: {
      offer: [
        ['pappag', 'Unbelievable!'],
        ['pappag', 'Absolutely unbelievable!'],
        ['you', 'What happened?'],
        ['pappag', 'Somebody stole a shipment!'],
        ['pappag', 'Do you have any idea how much trouble that causes?'],
        ['you', 'What was inside?'],
        ...say('pappag', 'My designs!', 'My merchandise!', 'My work!', 'Fashion doesn’t simply appear out of nowhere!'),
        { ask: 'shipment', say: [
          ['“We’ll look for it.”', [['pappag', 'It was taken from my storeroom, just west of here. Start there!']], 'shipment'],
          ['“Not right now.”', [['pappag', 'Not right now? Fashion waits for no one!']]],
        ] },
      ],
      waiting: [['pappag', 'My parcels! East, west, I don’t care, just find them!']],
      done: [['pappag', 'My shipment!'], ['pappag', 'Finally!'], ['pappag', 'Do you have any idea how much I was going to charge for these?'], ['act', 'He looks at the crew.'], ['pappag', 'Well...'], ['pappag', 'I suppose I owe you one.']],
    },
    // O-A1-04 The Quiet Table
    drink: {
      price: 20000,
      offer: [
        ['shakky', 'Something to drink?'],
        ['you', 'Sure.'],
        ['shakky', 'That’ll be 20,000 Berries.'],
        ['you', 'Twenty thousand?!'],
        ['shakky', 'Well, you did ask.'],
        { ask: 'drink', say: [
          ['Pay.', [], 'pay'],
          ['Refuse.', [['shakky', 'Fair enough.'], ['shakky', 'Then perhaps next time.']]],
        ] },
      ],
      paid: [['shakky', 'Wonderful.'], ['shakky', 'Good customers are always welcome.']],
      short: [['shakky', 'You don’t have it, do you?'], ['shakky', 'Come back when your pockets are heavier.']],
      after: [['shakky', 'My favourite customer. The next one is still twenty thousand.']],
    },
  };
  FLAGS.push('PARK_THIEVES_DEFEATED', 'SHIPMENT_FIGHT_WON', 'UNDER_CLEARED');

  const DATA = { ACTS, ACT_NEXT, FLAGS, SIDE_FLAGS, NOTES, ZONES, CAST, THINGS, STOPS, FIGHTS, REWARDS, QUESTS, SCRIPTS, SCENES, SIDE, NEXT: 'M11' };
  if (typeof window !== 'undefined') window.STORY_DATA = DATA; else module.exports = DATA;
})();
