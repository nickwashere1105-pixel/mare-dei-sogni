// The Sabaody campaign: every quest, objective, scene and word. The rules that move it are in story-core.js, what happens on screen in story.js.
// The words of Act I are Nick's script: change them only when Nick does. Check with: node tools/check_story.js. Positions are in tiles of their place.
//
// A quest = { id, code, act, title, place, desc (the journal), steps, set (flags when it ends) }. Steps are done in order.
// A step = one objective of the journal, finished by one of:
//   { do: [targets], n }      talk to or use n of these (all when n is left out). A target is a person (CAST) or a thing (THINGS)
//   { go: zone }              be in a place (ZONES)
//   { scene: id }             a scene that plays by itself (SCENES)
//   { regroup: zone }         the whole crew must be there
//   also: [targets] = may be done meanwhile, never needed · set: [flags] when the step is done · follow: who walks with you
//   at: zone where the arrow points · hide: no arrow over the person, you have to look for them · desc: the journal's words from here on
// A script is a list of lines [who, words] and questions { ask: key, say: [[answer, [lines…], deed?], …] }. 'you' is the pirate who speaks, 'act' is what is seen (no speaker).
'use strict';
(() => {
  const ACTS = { 1: 'Act I · A Place Between Two Worlds' };
  const ACT_NEXT = 'Act II: The Men Beneath the Roots';

  // ---- the flags of the whole campaign. A flag is only ever set by something that happened ----
  const FLAGS = ['SABAODY_ARRIVAL_COMPLETE', 'PAPPAG_FIRST_MET', 'COATING_REQUIRED', 'COATING_LOCATION_DISCOVERED', 'SHIPYARD_RESTRICTIONS_DISCOVERED', 'MARINE_PRESENCE_NOTICED', 'SHAKKY_LOCATION_DISCOVERED', 'SHAKKY_MET', 'RAYLEIGH_LOCATION_UNKNOWN', 'RAYLEIGH_DISCOVERED', 'RAYLEIGH_AGREED_TO_COAT', 'SHIP_INSPECTION_COMPLETE', 'SHIP_COATING_STARTED', 'SHIP_COATING_COMPLETE', 'ACT1_COMPLETED', 'BUBBLE_TRANSPORT_DISCOVERED', 'PAPPAG_QUEST_COMPLETED',
    'DUVAL_TRUST', 'HATCHAN_TRUST', 'CAMIE_SAVED', 'RAYLEIGH_TRUST', 'SENTOMARU_DOUBT', 'DISCO_EVIDENCE', 'MACRO_ROUTE_RECORDS', 'TRAFFICKING_ROUTE_DISCOVERED', 'AUCTION_DESTROYED', 'ROSY_ROUTE_UNLOCKED', 'SERAPHIM_ALERT', 'MARINE_SUSPICION', 'CAPTIVES_FREED', 'GOVERNMENT_EVIDENCE', 'KIZARU_ENCOUNTER_COMPLETED', 'DUVAL_DISCOVERED', 'HATCHAN_DISCOVERED', 'GROVE_1_LEAD_DISCOVERED'];
  // the ones a side story may set, outside the steps of the main road
  const SIDE_FLAGS = ['PAPPAG_FIRST_MET', 'PAPPAG_QUEST_STARTED', 'PAPPAG_QUEST_COMPLETED', 'BUBBLE_TRANSPORT_DISCOVERED', 'DRINK_PAID'];

  // ---- zones: a place, and if needed a circle in it [x, y, r] ----
  const ZONES = {
    platform: { place: 'sab-shore', at: [75, 52, 6] },
    town: { place: 'sab-tourist' },
    yard: { place: 'sab-yard' },
    bar: { place: 'shakky' },
    park: { place: 'sab-park' }, // no spot: Rayleigh has to be looked for
    berth: { place: 'sab-yard', at: [33, 108, 7] },
  };

  // ---- people. spots: where they are, from one quest to another (both included), if needed only at one step. No spot = not there ----
  // look = the choices of the small pirate (chunk.js). act = the little thing they do while they wait (story-art.js). pic = the portrait Nick drew
  const person = (name, look, extra = {}) => ({ name, sprite: { gender: 'masc', body: 'avg', age: 'adult', race: 'human', style: 'bare', weapon: 'unarmed', ...extra.body, look: { skin: 1, hair: 'short', hairColor: 1, eye: 0, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'shirt', clothColor: 0, clothHex: '#6a6a7a', trimHex: '#f3e6c4', pantsHex: '#3a3a52', acc: 'none', ...look } }, ...extra });
  const CAST = {
    pappag: person('Pappag', {}, { star: true, act: 'pose', pic: 'art/story/pappag.png', spots: [{ from: 'M01', place: 'sab-tourist', x: 43, y: 54, face: 0 }] }),
    porter: person('Porter', { skin: 3, hair: 'buzz', clothes: 'vest', clothHex: '#a8643e', acc: 'headband' }, { body: { body: 'broad' }, act: 'wipe', spots: [{ from: 'M01', place: 'sab-tourist', x: 62, y: 45, face: 0 }] }),
    hawker: person('Souvenir seller', { skin: 2, hair: 'curly', hairColor: 3, clothes: 'tunic', clothHex: '#c85a78', acc: 'scarf' }, { body: { gender: 'fem', age: 'seasoned' }, act: 'wave', spots: [{ from: 'M01', place: 'sab-tourist', x: 76, y: 47, face: 0 }] }),
    wright: person('Shipyard worker', { skin: 2, hair: 'swept', hairColor: 2, beard: 'stubble', clothes: 'vest', clothHex: '#4f7fa8', acc: 'goggles' }, { act: 'hammer', spots: [{ from: 'M02', place: 'sab-yard', x: 70, y: 36, face: 0 }] }),
    dockhand: person('Dock worker', { skin: 4, hair: 'bald', beard: 'mustache', clothes: 'shirt', clothHex: '#c8b890', acc: 'bandana' }, { body: { body: 'heavy', age: 'seasoned' }, act: 'nervous', spots: [{ from: 'M03', place: 'sab-yard', x: 83, y: 34, face: 1 }] }),
    watch1: person('Marine', {}, { marine: true, act: 'watch', spots: [{ from: 'M02', place: 'sab-yard', x: 86, y: 32, face: 0 }] }),
    docs: person('Marine', {}, { marine: true, act: 'read', spots: [{ from: 'M03', place: 'sab-yard', x: 100, y: 33, face: 1 }] }),
    hullman: person('Marine', {}, { marine: true, act: 'watch', spots: [{ from: 'M03', place: 'sab-yard', x: 105, y: 33, face: 2 }] }),
    shakky: person('Shakuyaku', { hair: 'bob', hairColor: 0, clothes: 'wrap', clothHex: '#b01f62', trimHex: '#e8e2f4', acc: 'earring', face: 'sharp' }, { body: { gender: 'fem', age: 'seasoned' }, act: 'smoke', pic: 'art/story/shakky.png', spots: [{ from: 'M04', place: 'shakky', x: 11.5, y: 4.4, face: 0 }] }),
    customer1: person('Customer', { skin: 2, hair: 'wavy', hairColor: 5, clothes: 'jacket', clothHex: '#3f6a7a', beard: 'full' }, { act: 'drink', spots: [{ from: 'M04', place: 'shakky', x: 4, y: 9, face: 1 }] }),
    customer2: person('Customer', { skin: 3, hair: 'mohawk', hairColor: 3, clothes: 'vest', clothHex: '#5a4a6a' }, { body: { body: 'slim' }, act: 'count', spots: [{ from: 'M04', place: 'shakky', x: 19, y: 9, face: 3 }] }),
    visitor: person('Visitor', { skin: 1, hair: 'spiky', hairColor: 4, clothes: 'shirt', clothHex: '#5a9a6a', acc: 'wide' }, { act: 'count', spots: [{ from: 'M06', to: 'M06', step: 0, place: 'sab-park', x: 68, y: 31, face: 0 }] }),
    rayleigh: person('Rayleigh', { skin: 2, hair: 'swept', hairColor: 6, beard: 'goatee', clothes: 'coat', clothHex: '#c6ccd6', trimHex: '#d0902c', pantsHex: '#5a4a3a', face: 'stern', scar: 'none' }, { body: { age: 'elder', body: 'broad' }, act: 'drink', pic: 'art/story/rayleigh.png', spots: [{ from: 'M06', to: 'M06', step: 0, act: 'sit', place: 'sab-park', x: 99, y: 50, face: 0 }, { from: 'M06', place: 'sab-yard', x: 37, y: 107, face: 0 }] }),
  };

  // ---- things to look at or use. kind = how it is drawn (story-art.js) ----
  const thing = (kind, place, x, y, label, from, to, extra = {}) => ({ kind, place, x, y, label, from, to, ...extra });
  const THINGS = {
    // A1-01: looking around, only for those who want to
    bubbles: thing('spring', 'sab-shore', 59, 47, 'Watch the bubbles', 'M01', 'M01', { lines: [['act', 'The bubbles come out of the ground itself. They swell, let go, and climb until they are too small to see.']] }),
    carrier: thing('carrier', 'sab-shore', 42, 42, 'Look at the bubble carriage', 'M01', 'M01', { lines: [['act', 'A seat hung under a bubble. People ride them from grove to grove as if it were the most ordinary thing on the sea.']] }),
    ships: thing('mark', 'sab-shore', 28, 61, 'Watch the other ships', 'M01', 'M01', { lines: [['act', 'Ship after ship at the piers, sails down, waiting.']] }),
    // A1-02
    hull: thing('plank', 'sab-shore', 73, 64, 'Inspect Ship', 'M02', 'M02', { lines: [['act', 'Sound planks, tight seams, good rope. She has carried the crew across the Grand Line.'], ['act', 'Nothing on her would keep the sea out from above. She is not prepared for a journey under water.']] }),
    // A1-07
    prepare: thing('plank', 'sab-yard', 30, 108, 'Prepare the vessel', 'M07', 'M07', { step: 1, lines: [['you', 'Lines checked, hatches shut, everything loose stowed below.'], ['rayleigh', 'Good. Leave the moving to me.']] }),
    leave: thing('mark', 'sab-yard', 30, 108, 'Leave Rayleigh to his work', 'M07', 'M07', { step: 4, lines: [['rayleigh', 'Off you go.']] }),
    // a coating being shown off on a small boat, next to the worker
    demo: thing('demo', 'sab-yard', 74, 37, null, 'M02', 'M99'),
    // the bubble ride: the same stop in three districts
    stopTown: thing('stop', 'sab-tourist', 55, 41, 'Bubble transport', 'M02', 'M99', { stop: 'town' }),
    stopPark: thing('stop', 'sab-park', 118, 66, 'Bubble transport', 'M02', 'M99', { stop: 'park' }),
    stopYard: thing('stop', 'sab-yard', 62, 40, 'Bubble transport', 'M02', 'M99', { stop: 'yard' }),
  };
  const STOPS = { town: { name: 'the Shopping District', thing: 'stopTown' }, park: { name: 'Sabaody Park', thing: 'stopPark' }, yard: { name: 'the Shipyard District', thing: 'stopYard' } };

  const Q = (n, title, place, desc, steps, set = []) => ({ id: 'M0' + n, code: 'A1-0' + n, act: 1, title, place, desc, steps, set });
  const QUESTS = [
    Q(1, 'A Place Between Two Worlds', 'sab-shore', 'The journey has brought the crew to Sabaody Archipelago, the final gateway before the New World. Before continuing, the ship needs to be prepared for the journey beneath the Red Line.', [
      { scene: 'arrival', text: 'Arrive at Sabaody', at: 'platform' },
      { go: 'platform', also: ['bubbles', 'carrier', 'ships'], text: 'Reach the landing platform' },
      { regroup: 'platform', also: ['bubbles', 'carrier', 'ships'], text: 'Regroup with the crew' },
      { go: 'town', also: ['bubbles', 'carrier', 'ships'], text: 'Explore, and find the entrance to the Shopping District', extra: 'Look around on the way (optional)' },
      { scene: 'commerce', text: 'Take in the Shopping District' },
    ], ['SABAODY_ARRIVAL_COMPLETE']),
    Q(2, 'The Deep Road', 'sab-tourist', 'The crew has learned that ordinary ships cannot survive the descent. Find a coating specialist in Sabaody.', [
      { do: ['hull'], text: 'Inspect your ship at the landing (grove 41)' },
      { go: 'yard', text: 'Find someone who can prepare the ship for the journey beneath the Red Line: the Shipyard District, south over grove 50' },
      { scene: 'yardview', text: 'Look over the shipyard' },
      { do: ['wright'], text: 'Speak with a shipyard worker', set: ['COATING_REQUIRED', 'COATING_LOCATION_DISCOVERED'] },
    ]),
    Q(3, 'No Room at the Docks', 'sab-yard', 'The official coating facilities are under restrictions. Another way of arranging the service must be found.', [
      { do: ['dockhand'], text: 'Go to the coating berths (grove 53)', also: ['watch1'] },
      { scene: 'patrol', text: 'Watch the Marine patrol' },
      { do: ['dockhand'], text: 'Ask the worker about another way', also: ['watch1'], set: ['SHIPYARD_RESTRICTIONS_DISCOVERED', 'MARINE_PRESENCE_NOTICED'] },
    ]),
    Q(4, 'Ask the Right People', 'sab-yard', 'The shipyard workers have suggested asking someone familiar with Sabaody’s independent craftsmen. Pappag might know where to start.', [
      { go: 'town', text: 'Return to the Shopping District' },
      { do: ['pappag'], text: 'Ask Pappag about independent coating craftsmen', set: ['SHAKKY_LOCATION_DISCOVERED'] },
      { go: 'bar', text: 'Find Shakky’s bar (grove 13, among the eastern mangroves)', note: 'Keep to the edge of grove 13: the Marines have closed the square.', desc: 'Pappag has pointed you toward Shakuyaku, a woman who seems to know more about Sabaody than most. Find her establishment and ask about an independent coating specialist.' },
    ]),
    Q(5, 'The Woman Who Knows', 'shakky', 'Pappag has pointed you toward Shakuyaku, a woman who seems to know more about Sabaody than most.', [
      { scene: 'barintro', text: 'Step into the bar' },
      { do: ['shakky'], text: 'Speak with Shakuyaku', set: ['SHAKKY_MET', 'RAYLEIGH_LOCATION_UNKNOWN'] },
    ]),
    Q(6, 'The Coating Man', 'sab-park', 'Shakuyaku knows the person capable of coating the ship. Unfortunately, Rayleigh is nowhere to be found.', [
      { do: ['rayleigh'], hide: true, at: 'park', also: ['visitor'], text: 'Find Rayleigh: the lawless groves, the gambling halls, Sabaody Park', set: ['RAYLEIGH_DISCOVERED'] },
      { go: 'berth', follow: 'rayleigh', text: 'Bring Rayleigh to your ship (berth 55, in the Shipyard)', desc: 'Rayleigh has agreed to inspect the vessel. Bring him to the ship.' },
      { scene: 'inspect', text: 'Let Rayleigh look over the ship', set: ['RAYLEIGH_AGREED_TO_COAT', 'SHIP_INSPECTION_COMPLETE'] },
    ]),
    Q(7, 'A Place for the Ship', 'sab-yard', 'Rayleigh is ready to begin coating, but a suitable working location must be arranged.', [
      { do: ['rayleigh'], text: 'Speak with Rayleigh' },
      { do: ['prepare'], text: 'Prepare the vessel' },
      { scene: 'relocate', text: 'Move the ship' },
      { scene: 'work', text: 'Watch the work begin', set: ['SHIP_COATING_STARTED'] },
      { do: ['leave'], also: ['rayleigh'], text: 'Leave Rayleigh to his work', extra: 'You can speak with him first (optional)' },
      { scene: 'ending', text: 'Three days' },
    ], ['ACT1_COMPLETED']),
  ];
  // Rayleigh walks to the ship with you, and afterwards stands by her
  const NOTES = { PAPPAG_FIRST_MET: 'Pappag seems to know his way around Sabaody. He might be worth speaking to again.' };

  // ---- what is said. SCRIPTS[person][quest or quest.step] = the talk that counts · first = the first time you stop by · idle = the last entry that fits ----
  const PAPPAG_FIRST = [
    ['pappag', 'HEY! Watch where you’re going!'],
    ['act', 'He looks at your clothes.'],
    ['pappag', 'Hm…'],
    ['pappag', 'Well, that’s certainly a choice.'],
    { ask: 'pappag_hello', say: [
      ['“What’s that supposed to mean?”', [['pappag', 'It means you look like you dressed in the dark!'], ['pappag', 'Relax! I’m a professional. I wouldn’t criticize something unless I knew how to improve it.']]],
      ['“Who are you?”', [['pappag', 'Who am I?!'], ['pappag', 'Excuse me? I’m Pappag!'], ['pappag', 'Designer. Entrepreneur. Fashion visionary.'], ['pappag', 'And apparently the only person around here with functioning eyes.']]],
      ['“Is this the Shopping District?”', [['pappag', 'Obviously!'], ['pappag', 'Look around you! Shops everywhere!'], ['pappag', 'Unless you’ve mistaken Sabaody for a deserted island, in which case I have even bigger concerns.']]],
    ] },
    ['you', 'We just arrived. We’re looking around.'],
    ['pappag', 'New arrivals, huh?'],
    ['pappag', 'Then here’s a free piece of advice.'],
    ['pappag', 'Don’t spend all your money in the first hour.'],
    ['act', 'Pause.'],
    ['pappag', 'Actually, spend it in my shop. I was talking about everyone else’s shop.'],
    { ask: 'pappag_island', say: [
      ['“What do you know about Sabaody?”', [['pappag', 'Enough to know that the place is a lot bigger than it looks.'], ['pappag', 'Different groves, different people, different problems.'], ['pappag', 'Stay in the tourist areas and you’ll probably have a wonderful time.'], ['pappag', 'Start wandering into the wrong places…'], ['act', 'He shrugs.'], ['pappag', 'Well. That’s your problem.']]],
      ['“We’ll keep looking around.”', [['pappag', 'You do that. And buy a mirror on the way.']]],
    ] },
  ];
  const SCRIPTS = {
    pappag: {
      first: PAPPAG_FIRST,
      M04: [
        ['pappag', 'Oh! It’s you again!'],
        ['pappag', 'Back already?'],
        ['you', 'We need help finding someone who can coat our ship.'],
        ['pappag', 'Ah.'],
        ['pappag', 'That explains why you look so serious.'],
        ['you', 'Do you know anyone?'],
        ['pappag', 'Someone who knows someone?'],
        ['pappag', 'Now you’re speaking my language.'],
        ['act', 'He folds his arms.'],
        ['pappag', 'There’s a woman around here who knows considerably more than she lets on.'],
        ['pappag', 'Shakuyaku. Shakky, if you prefer.'],
        ['pappag', 'She knows the island. Its people. Its businesses.'],
        ['pappag', 'And probably what you had for breakfast.'],
        { ask: 'pappag_shakky', say: [
          ['“Where can we find her?”', [['pappag', 'She runs a bar.'], ['pappag', 'Hard to miss, provided you can read a sign.'], ['pappag', 'Just don’t complain about the prices.']]],
          ['“Why should we trust her?”', [['pappag', 'Trust her?'], ['pappag', 'I didn’t say that.'], ['pappag', 'I said she knows things.'], ['pappag', 'There’s a difference.']]],
          ['“What’s wrong with the prices?”', [['pappag', 'Nothing.'], ['pappag', 'If you enjoy paying triple for a drink.'], ['pappag', 'Personally, I think her business model is criminal.'], ['act', 'Pause.'], ['pappag', 'Then again, so are most businesses around here.']]],
        ] },
        ['you', 'Anything else we should know?'],
        ['pappag', 'Yes.'],
        ['pappag', 'Don’t go around acting like you own the place.'],
        ['pappag', 'Sabaody has a way of reminding newcomers that they don’t.'],
      ],
      idle: [{ from: 'M01', bark: ['A scarf, my friend. One good scarf changes a life.', 'Red is finished this season. Don’t tell the Marines, they just bought flags.'] }, { from: 'M05', bark: ['Shakky hasn’t taken all your money yet? Impressive.'] }],
    },
    porter: { idle: [{ from: 'M01', bark: ['Mind the bubbles. Catch one with your hat and you lose the hat.'] }, { from: 'M02', bark: ['Shipyard’s south, over the bridge at grove 50. Follow the smell of resin.'] }] },
    hawker: { idle: [{ from: 'M01', bark: ['Bubbles! Fresh bubbles! Picked this morning!', 'Everything here floats. Except prices: those only go up.'] }] },
    wright: {
      M02: [
        ['wright', 'You’re looking for something?'],
        { ask: 'wright_q', say: [
          ['“We need to prepare our ship for the New World.”', [['wright', 'New World, huh?'], ['wright', 'Another crew thinking about crossing beneath the Red Line.'], ['wright', 'Well, your ship isn’t getting there without coating.'], ['you', 'Coating?'], ['wright', 'Special resin. Forms a bubble around the hull.'], ['wright', 'Without it, the pressure down there will crush your vessel.'], ['wright', 'You need somebody who knows what they’re doing.']]],
          ['“Where can we get our vessel coated?”', [['wright', 'Then you’ve come to the right district.'], ['wright', 'Though you might be a little late.'], ['you', 'Late?'], ['wright', 'Good coating craftsmen don’t exactly sit around waiting for customers.'], ['wright', 'Especially when the Government decides it wants half the docks.']]],
          ['“What exactly happens here?”', [['wright', 'You’ve never seen a coated ship?'], ['wright', 'Well, the sea beneath the Red Line isn’t exactly friendly to ordinary vessels.'], ['wright', 'The resin protects the hull during the descent.'], ['wright', 'That’s why every crew heading toward Fish-Man Island needs a proper coating.']]],
        ] },
        ['you', 'How long does it take?'],
        ['wright', 'Several days, depending on the ship and the person doing the work.'],
        ['wright', 'Don’t expect somebody to slap a bubble on your hull and send you on your way.'],
        ['you', 'Where can we find someone?'],
        ['wright', 'That’s the problem.'],
        ['wright', 'Most of the available facilities are occupied or restricted.'],
      ],
      idle: [{ from: 'M02', bark: ['Coat or no coat, a plank still wants nailing.'] }, { from: 'M03', bark: ['Ask me about nails. I am very open about nails.'] }],
    },
    dockhand: {
      'M03.0': [
        ['you', 'We were told this is where ships get coated.'],
        ['dockhand', 'It is.'],
        ['you', 'Then why can’t we get through?'],
        ['dockhand', 'Because that dock is currently restricted.'],
        ['you', 'By whom?'],
        ['act', 'He looks toward the Marines.'],
        ['dockhand', 'Take a guess.'],
        { ask: 'dock_q', say: [
          ['“What happened?”', [['dockhand', 'Government order.'], ['dockhand', 'Certain facilities have been reserved.'], ['dockhand', 'That’s all I know.']]],
          ['“When will it reopen?”', [['dockhand', 'Nobody’s told us.'], ['dockhand', 'And nobody’s asking questions.']]],
          ['“Can’t we pay for access?”', [['dockhand', 'Believe me. People have tried.'], ['dockhand', 'Money doesn’t change an order from the Marines.']]],
        ] },
      ],
      'M03.2': [
        ['you', 'Is there another way to get our ship coated?'],
        ['dockhand', 'Independent craftsmen still operate around Sabaody.'],
        ['dockhand', 'Some don’t even use these facilities.'],
        ['you', 'Do you know anyone?'],
        ['dockhand', 'Not personally.'],
        ['dockhand', 'But if you’re looking for somebody who knows everybody around here…'],
        ['act', 'He looks toward the commercial district.'],
        ['dockhand', 'Try asking around the Shopping District.'],
      ],
      idle: [{ from: 'M03', bark: ['Not so loud. They have ears.'] }],
    },
    watch1: {
      M03: [
        ['watch1', 'This area is restricted.'],
        ['watch1', 'Move along.'],
        { ask: 'marine_q', say: [
          ['“We’re looking for a coating mechanic.”', [['watch1', 'Then speak to the civilian workers.'], ['watch1', 'We’re not here to arrange your private business.']]],
          ['“Why is the dock closed?”', [['watch1', 'Restricted Government operations.'], ['watch1', 'That’s all you need to know.']]],
          ['“Understood.”', [['watch1', 'Good. Keep moving.']]],
        ] },
      ],
      idle: [{ from: 'M02', bark: ['This area is restricted.'] }, { from: 'M04', bark: ['Keep moving.'] }],
    },
    docs: { idle: [{ from: 'M03', bark: ['Papers, stamp, stamp, papers.'] }] },
    hullman: { idle: [{ from: 'M03', bark: ['Nothing to see. Move along.'] }] },
    shakky: {
      M05: [
        ['shakky', 'Come in.'],
        ['shakky', 'What’ll it be?'],
        ['act', 'She looks at the crew.'],
        ['shakky', 'Oh?'],
        ['shakky', 'New faces.'],
        ['shakky', 'That’s always interesting.'],
        ['you', 'We’re looking for someone.'],
        ['shakky', 'That’s usually why people come here.'],
        ['shakky', 'Some are looking for information.'],
        ['shakky', 'Others are looking for trouble.'],
        ['shakky', 'And a surprising number are looking for both.'],
        { ask: 'shakky_who', say: [
          ['“Pappag sent us.”', [['shakky', 'Pappag?'], ['act', 'She smiles slightly.'], ['shakky', 'That little starfish has been sending people my way?'], ['shakky', 'I suppose I should be grateful.']]],
          ['“We’re looking for a coating mechanic.”', [['shakky', 'Straight to business.'], ['shakky', 'Good.'], ['shakky', 'At least you know what you need.']]],
          ['“We heard you know this island.”', [['shakky', 'Whoever told you that talks too much.'], ['shakky', 'But I suppose they’re not entirely wrong.']]],
        ] },
        ['you', 'We want to reach the New World.'],
        ['shakky', 'Do you now?'],
        ['shakky', 'That’s quite an ambition.'],
        ['you', 'We need our ship coated.'],
        ['shakky', 'Then you’re looking for the right man.'],
        { ask: 'shakky_intro', say: [
          ['“Can you introduce us?”', [['shakky', 'His name is Silvers Rayleigh.'], ['shakky', 'He’s an independent coating craftsman.'], ['shakky', 'Former pirate, too.'], ['act', 'She takes a sip.'], ['shakky', 'Quite an experienced one.']]],
        ] },
        ['you', 'Where is he?'],
        ['shakky', 'That’s the inconvenient part.'],
        ['shakky', 'He’s not here.'],
        ['you', 'Where did he go?'],
        ['shakky', 'Who knows?'],
        ['shakky', 'That man has never been particularly good at staying in one place.'],
        ['shakky', 'One day he’s around the lawless groves.'],
        ['shakky', 'The next he’s found somewhere gambling.'],
        ['shakky', 'And occasionally he decides that Sabaody Park is the most interesting place in the world.'],
        { ask: 'shakky_where', say: [
          ['“So you have no idea where he is?”', [['shakky', 'I didn’t say that.'], ['shakky', 'I said he doesn’t stay in one place.'], ['shakky', 'There’s a difference.']]],
          ['“Can’t you contact him?”', [['shakky', 'He’s not exactly the type who checks his messages.'], ['shakky', 'Besides, finding him is part of the experience.']]],
          ['“How long have you known him?”', [['shakky', 'Long enough to know that he won’t appreciate being rushed.'], ['shakky', 'Though he has a remarkable talent for taking his time.']]],
        ] },
        ['you', 'Anything else we should know about Sabaody?'],
        ['shakky', 'Quite a lot.'],
        ['shakky', 'But I’ll spare you the lecture.'],
        ['shakky', 'Just remember something.'],
        ['shakky', 'This island is full of people who look harmless.'],
        ['shakky', 'And quite a few who aren’t.'],
        ['shakky', 'Keep your eyes open.'],
      ],
      idle: [
        { from: 'M04', bark: ['Drinks are on the list. The list changes while you read it.'] },
        { from: 'M06', talk: [['you', 'We haven’t found him yet.'], ['shakky', 'Already?'], ['shakky', 'I was beginning to think you’d given up.'], ['shakky', 'Try looking somewhere people go to waste their time.'], ['shakky', 'He’s very experienced at that.']] },
        { flag: 'RAYLEIGH_DISCOVERED', talk: [['shakky', 'You found him?'], ['shakky', 'Well, that’s one problem solved.']] },
      ],
    },
    customer1: { idle: [{ from: 'M04', bark: ['I only asked what it cost. She charged me for asking.', 'Put it on my account. …What do you mean, which century?'] }] },
    customer2: { idle: [{ from: 'M04', bark: ['I’m not refusing to pay. I’m refusing slowly.', 'Eighteen thousand, nineteen thousand… I was sure I had it.'] }] },
    visitor: { M06: [['visitor', 'That old man?'], ['visitor', 'Think I saw him around the park.'], ['visitor', 'Was playing some kind of game.'], ['visitor', 'Didn’t look like he had anywhere else to be.']], idle: [{ from: 'M06', bark: ['Red again. Why is it always red?'] }] },
    rayleigh: {
      M06: [
        ['rayleigh', 'Hm?'],
        ['rayleigh', 'Are you looking for someone?'],
        ['you', 'Are you Silvers Rayleigh?'],
        ['rayleigh', 'Depends.'],
        ['rayleigh', 'Who’s asking?'],
        { ask: 'ray_who', say: [
          ['“Shakky sent us.”', [['rayleigh', 'Ah.'], ['rayleigh', 'So she found somebody who needs something.'], ['rayleigh', 'That sounds about right.']]],
          ['“We need our ship coated.”', [['rayleigh', 'Straight to business, then.'], ['rayleigh', 'At least you’re not wasting my time.']]],
          ['“We’ve heard you’re a coating specialist.”', [['rayleigh', 'People still remember that?'], ['rayleigh', 'How troublesome.'], ['act', 'He smiles.']]],
        ] },
        ['rayleigh', 'Where are you heading?'],
        ['you', 'The New World.'],
        ['rayleigh', 'Is that so?'],
        ['rayleigh', 'Big destination.'],
        ['rayleigh', 'Have you given any thought to what happens once you get there?'],
        { ask: 'ray_ambition', say: [
          ['“We’ll figure it out when we arrive.”', [['rayleigh', 'Ha!'], ['rayleigh', 'That’s one way of doing things.'], ['rayleigh', 'Though it doesn’t always end well.']]],
          ['“We’re going to find the One Piece.”', [['rayleigh', 'Hm.'], ['rayleigh', 'That’s an ambitious answer.'], ['rayleigh', 'Well, I suppose there would be little point in setting sail otherwise.']]],
          ['“We want to become stronger.”', [['rayleigh', 'Then the New World should be an interesting place for you.'], ['rayleigh', 'It has a way of testing people.']]],
        ] },
        ['you', 'Can you coat our ship?'],
        ['rayleigh', 'I can.'],
        ['rayleigh', 'But I’ll need to see the vessel first.'],
        ['you', 'Then come with us.'],
        ['rayleigh', 'Very well.'],
        ['rayleigh', 'Let’s have a look at what you’ve brought all this way.'],
        ['act', 'He gets to his feet, settles his coat on his shoulders and falls in beside you.'],
      ],
      'M07.0': [
        ['rayleigh', 'All right.'],
        ['rayleigh', 'I’ve found a place that should do.'],
        ['rayleigh', 'It’s a little quieter than these docks.'],
        ['you', 'Will it be safe?'],
        ['rayleigh', 'Safe?'],
        ['act', 'He smiles.'],
        ['rayleigh', 'Now there’s a word people use rather carelessly.'],
        ['rayleigh', 'It’ll do.'],
      ],
      'M07.4': [
        ['you', 'Do you think we’ll make it?'],
        ['rayleigh', 'That’s something you’ll have to find out for yourselves.'],
        ['you', 'You’ve been to the New World, haven’t you?'],
        ['rayleigh', 'Quite a few times.'],
        ['you', 'Then what should we expect?'],
        ['act', 'He pauses.'],
        ['rayleigh', 'Expect to have your expectations changed.'],
      ],
      idle: [{ from: 'M06', bark: ['Lead on. I’m old, not lost.'] }, { flag: 'SHIP_COATING_STARTED', talk: [['rayleigh', 'Everything’s going smoothly.'], ['rayleigh', 'Try not to disturb the work.']] }],
    },
  };

  // ---- scenes. arrival and movie are pictures of their own · pan = the camera looks around the place [x, y, seconds, caption] · talk = a conversation in front of a picture ----
  const SCENES = {
    arrival: { kind: 'arrival', place: 'sab-shore' },
    commerce: { kind: 'pan', place: 'sab-tourist', path: [[58, 46, 2.6, 'Shops, restaurants, merchants'], [42, 52, 3, 'Workers carrying goods, tourists who have seen it all'], [76, 45, 3, 'Colourful houses, and bubbles to carry you between them']] },
    yardview: { kind: 'pan', place: 'sab-yard', path: [[86, 24, 3.4, 'Ships on the slips, one already inside its bubble'], [70, 38, 2.6, 'Workers, tools, vats of resin'], [97, 34, 3, 'And Marines at the doors that matter']] },
    patrol: { kind: 'pan', place: 'sab-yard', path: [[102, 32, 3, 'Two Marines board a vessel that is not theirs'], [100, 33, 2.8, 'One reads the captain’s papers'], [105, 33, 2.8, 'The other looks under every hatch']] },
    barintro: { kind: 'pan', place: 'shakky', path: [[12, 8, 2.8, 'Shakky’s Rip-off Bar'], [6, 8, 2.4, 'Tables, bottles, a customer arguing with the bill'], [12, 5, 2.4, 'And behind the counter, in no hurry at all, its owner']] },
    found: { kind: 'pan', place: 'sab-park', path: [[99, 50, 3.6, 'An old man on a bench, with a bottle and nowhere to be']] },
    inspect: { kind: 'talk', place: 'sab-yard', back: 'hull', lines: [
      ['rayleigh', 'Not bad.'],
      ['rayleigh', 'She’s made it this far, at least.'],
      ['you', 'Can you do it?'],
      ['rayleigh', 'Yes.'],
      ['rayleigh', 'But you should understand something first.'],
      ['rayleigh', 'The coating isn’t a quick job.'],
      ['rayleigh', 'Three days.'],
      ['rayleigh', 'That’s how long I’ll need.'],
      ['you', 'Three days?'],
      ['rayleigh', 'Would you rather I rushed it?'],
      ['act', 'Pause.'],
      ['rayleigh', 'Your lives will depend on this work.'],
      ['rayleigh', 'I don’t intend to send you down there with a half-finished coating.'],
      { ask: 'ray_wait', say: [
        ['“We’ll wait.”', [['rayleigh', 'Good.'], ['rayleigh', 'Patience is useful.'], ['rayleigh', 'Though I wouldn’t recommend spending all three days staring at the ship.']]],
        ['“Can you work faster?”', [['rayleigh', 'Not if you want the job done properly.']]],
        ['“What happens after the coating?”', [['rayleigh', 'Then you’ll be able to begin the descent.'], ['rayleigh', 'Whether you’re ready for what comes after that is another question.']]],
      ] },
      ['you', 'Then let’s start.'],
      ['rayleigh', 'Not here.'],
      ['rayleigh', 'The surrounding docks are too restricted.'],
      ['rayleigh', 'And I don’t particularly enjoy working with Marines looking over my shoulder.'],
      ['you', 'So what do we do?'],
      ['rayleigh', 'I know a quieter place.'],
      ['rayleigh', 'I’ll arrange the work.'],
      ['rayleigh', 'But first, we need to move the vessel somewhere suitable.'],
    ] },
    relocate: { kind: 'movie', place: 'sab-yard', draw: 'relocate', len: 9, captions: [[0.8, 4, 'She weighs anchor and slips away from the docks'], [4.6, 8.6, 'Round the roots, to a place where no patrol looks']] },
    work: { kind: 'talk', place: 'sab-yard', back: 'coating', lines: [
      ['act', 'Rayleigh unrolls his brushes, opens a pot of resin and lays the first long stroke on the hull.'],
      ['you', 'So, that’s it?'],
      ['rayleigh', 'That’s the beginning.'],
      ['rayleigh', 'Come back in three days.'],
      ['you', 'And until then?'],
      ['rayleigh', 'Enjoy the island.'],
      ['rayleigh', 'Buy something.'],
      ['rayleigh', 'Eat something.'],
      ['rayleigh', 'Try not to get yourselves killed.'],
      ['act', 'He smiles slightly.'],
      ['rayleigh', 'I’d rather not have to explain to Shakky that I lost my customers.'],
    ] },
    ending: { kind: 'movie', place: 'sab-yard', draw: 'ending', len: 16, captions: [[1, 5, 'The work goes on'], [6, 10.5, 'Sabaody stays as beautiful as it was this morning'], [11.5, 15.5, 'Far off, a patrol goes down a road nobody else may use']] },
  };

  // ---- side stories ----
  const SIDE = {
    // O-A1 Pappag’s Eye: once met, he offers advice; change what you wear and go back to him
    pappag: {
      offer: [
        ['pappag', 'You’re back!'],
        ['pappag', 'I was starting to think you’d run away after my first review.'],
        ['you', 'What review?'],
        ['pappag', 'Your clothes.'],
        ['pappag', 'Don’t worry.'],
        ['pappag', 'I’ve seen worse.'],
        { ask: 'pappag_eye', say: [
          ['“Can you help us?”', [['pappag', 'Now that’s a question I like!'], ['pappag', 'Finally, somebody around here with taste.'], ['act', 'Change something you wear (the clothing shop is just there), then show him.']], 'accept'],
          ['“We’re fine.”', [['pappag', 'That’s what everyone says.'], ['pappag', 'Until they see what they’re missing.']]],
        ] },
      ],
      again: [['pappag', 'Still here? Go on, change something. Anything. I’ll wait.']],
      done: [['pappag', 'Hm…'], ['pappag', 'Not bad.'], ['pappag', 'Still not perfect.'], ['pappag', 'But I suppose perfection takes time.'], ['pappag', 'Here. A designer’s present, so you can see what you were walking past.']],
      reward: 'spectacles',
      after: ['My favourite customers! Stand up straight, you’re wearing my advice.'],
    },
    // O-A2 The Bubble Ride
    ride: { first: [['act', 'A great bubble with a seat slung under it bobs at its post. The sign lists where it goes.']], dry: [['act', 'You climb on. The bubble lifts off.']] },
    // O-A3 The Price of a Drink
    drink: {
      price: 20000,
      offer: [
        ['shakky', 'Would you like something to drink?'],
        ['you', 'Sure.'],
        ['shakky', 'Excellent.'],
        ['shakky', 'That’ll be 20,000 Berries.'],
        ['you', 'Twenty thousand?!'],
        ['shakky', 'Well, you did ask.'],
        ['act', 'She smiles.'],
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

  const DATA = { ACTS, ACT_NEXT, FLAGS, SIDE_FLAGS, NOTES, ZONES, CAST, THINGS, STOPS, QUESTS, SCRIPTS, SCENES, SIDE, NEXT: 'M08' };
  if (typeof window !== 'undefined') window.STORY_DATA = DATA; else module.exports = DATA;
})();
