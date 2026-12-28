// The Sabaody campaign: every quest, every objective and every word. The rules that move it are in story-core.js, what happens on screen in story.js.
// Check it with: node tools/check_story.js. Positions are in tiles of their place.
//
// A quest = { id, act, title, place (where it starts), cast, steps, set (flags when it ends) }. Steps are done in order.
// A step = one objective of the journal:
//   { do: [targets], n }      talk to or use n of these (n: all of them when left out). A target is a person (CAST) or a thing (THINGS)
//   { go: zone }              be in a place (ZONES)
//   { scene: id }             a scene that plays by itself
//   { regroup: zone }         the whole crew must be there
//   also: [targets] = may be done meanwhile, never needed · set: [flags] when the step is done · at: where the marker points
// A script (SCRIPTS) is a list of lines [who, words] and questions { ask: key, say: [[answer, [lines…]], …] }. 'you' is the pirate who speaks.
'use strict';
(() => {
  const ACTS = { 1: 'Act I · Arrival at Sabaody' };

  // ---- the flags of the whole campaign. A flag is only ever set by something that happened ----
  const FLAGS = ['DUVAL_TRUST', 'HATCHAN_TRUST', 'CAMIE_SAVED', 'RAYLEIGH_TRUST', 'SENTOMARU_DOUBT', 'DISCO_EVIDENCE', 'MACRO_ROUTE_RECORDS', 'TRAFFICKING_ROUTE_DISCOVERED', 'AUCTION_DESTROYED', 'ROSY_ROUTE_UNLOCKED', 'SERAPHIM_ALERT', 'MARINE_SUSPICION', 'CAPTIVES_FREED', 'GOVERNMENT_EVIDENCE', 'SHIPPED_COATING_STARTED', 'SHIP_COATING_COMPLETE', 'KIZARU_ENCOUNTER_COMPLETED', 'RAYLEIGH_DISCOVERED', 'DUVAL_DISCOVERED', 'HATCHAN_DISCOVERED', 'GROVE_1_LEAD_DISCOVERED'];

  // ---- zones: a place, and if needed a circle in it [x, y, r] ----
  const ZONES = {
    shore: { place: 'sab-shore' },
    landing: { place: 'sab-shore', at: [72, 62, 11] },
    town: { place: 'sab-tourist' },
    yard: { place: 'sab-yard' },
    bar: { place: 'shakky' },
    outside: { place: 'sab-grove13' },
    grove8: { place: 'sab-auction', at: [33, 94, 20] },
  };

  // ---- people. spots: where they are, from one quest to another (both included). A person with no spot for this quest is not there ----
  // look = the choices of the small pirate (chunk.js). Their looks are this game's own. act = the little thing they do while they wait (story-art.js)
  const person = (name, look, extra = {}) => ({ name, sprite: { gender: 'masc', body: 'avg', age: 'adult', race: 'human', style: 'bare', weapon: 'unarmed', ...extra.body, look: { skin: 1, hair: 'short', hairColor: 1, eye: 0, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'shirt', clothColor: 0, clothHex: '#6a6a7a', trimHex: '#f3e6c4', pantsHex: '#3a3a52', acc: 'none', ...look } }, ...extra });
  const CAST = {
    pappag: person('Pappag', {}, { star: true, act: 'pose', spots: [{ from: 'M01', place: 'sab-tourist', x: 43, y: 54, face: 0 }] }),
    porter: person('Porter', { skin: 3, hair: 'buzz', clothes: 'vest', clothHex: '#a8643e', acc: 'headband' }, { body: { body: 'broad' }, act: 'wipe', spots: [{ from: 'M01', place: 'sab-tourist', x: 62, y: 45, face: 0 }] }),
    hawker: person('Souvenir seller', { skin: 2, hair: 'curly', hairColor: 3, clothes: 'tunic', clothHex: '#c85a78', acc: 'scarf' }, { body: { gender: 'fem', age: 'seasoned' }, act: 'wave', spots: [{ from: 'M01', place: 'sab-tourist', x: 76, y: 47, face: 0 }] }),
    wright: person('Dock worker', { skin: 2, hair: 'swept', hairColor: 2, beard: 'stubble', clothes: 'vest', clothHex: '#4f7fa8', acc: 'goggles' }, { act: 'hammer', spots: [{ from: 'M02', place: 'sab-yard', x: 70, y: 36, face: 0 }] }),
    caulker: person('Caulker', { skin: 4, hair: 'bald', beard: 'mustache', clothes: 'shirt', clothHex: '#c8b890', acc: 'bandana' }, { body: { body: 'heavy', age: 'seasoned' }, act: 'wipe', spots: [{ from: 'M02', place: 'sab-yard', x: 95, y: 36, face: 0 }] }),
    splicer: person('Old splicer', { skin: 1, hair: 'bun', hairColor: 7, clothes: 'tunic', clothHex: '#6f8f6a' }, { body: { gender: 'fem', age: 'elder' }, act: 'wipe', spots: [{ from: 'M02', place: 'sab-yard', x: 40, y: 50, face: 0 }] }),
    watch1: person('Marine', {}, { marine: true, act: 'watch', spots: [{ from: 'M02', place: 'sab-yard', x: 79, y: 32, face: 0 }] }),
    watch2: person('Marine', {}, { marine: true, act: 'watch', spots: [{ from: 'M02', place: 'sab-yard', x: 93, y: 32, face: 0 }] }),
    shakky: person('Shakuyaku', { skin: 1, hair: 'bob', hairColor: 0, clothes: 'wrap', clothHex: '#4a3a6a', trimHex: '#eebd4c', acc: 'earring', face: 'sharp' }, { body: { gender: 'fem', age: 'seasoned' }, act: 'smoke', spots: [{ from: 'M04', place: 'shakky', x: 11.5, y: 4.4, face: 0 }] }),
    rayleigh: person('Rayleigh', { skin: 2, hair: 'long', hairColor: 6, beard: 'full', scar: 'eye', clothes: 'coat', clothHex: '#2f6a62', trimHex: '#c8a05a', pantsHex: '#4a3a30', face: 'stern' }, { body: { age: 'elder', body: 'broad' }, act: 'drink', big: { beard: 'none' }, spots: [{ from: 'M06', to: 'M06', step: 0, act: 'fish', place: 'sab-yard', x: 92, y: 98, face: 1 }, { from: 'M06', place: 'sab-yard', x: 37, y: 107, face: 0 }] }),
  };

  // ---- things to look at or use. kind = how it is drawn (story-art.js) ----
  const thing = (kind, place, x, y, label, from, to, extra = {}) => ({ kind, place, x, y, label, from, to, ...extra });
  const THINGS = {
    // M01: looking around
    bubbles: thing('spring', 'sab-shore', 59, 47, 'Watch the bubbles', 'M01', 'M01', { lines: [['you', 'The bubbles come out of the ground itself. They swell, let go, and climb until they are too small to see.']] }),
    carrier: thing('carrier', 'sab-shore', 42, 42, 'Look at the bubble carriage', 'M01', 'M01', { lines: [['you', 'A seat hung under a bubble. People ride them from grove to grove, as if it were the most ordinary thing on the sea.']] }),
    roots: thing('mark', 'sab-shore', 40, 33, 'Look at the roots', 'M01', 'M01', { lines: [['you', 'The roots are thicker than our ship is wide. This whole island is one forest standing in the sea.']] }),
    ships: thing('mark', 'sab-shore', 28, 61, 'Watch the other ships', 'M01', 'M01', { lines: [['you', 'Ship after ship, waiting at the piers. None of them is sailing on from here yet. They are all waiting for something.']] }),
    // M02 and on: our own ship
    hull: thing('plank', 'sab-shore', 73, 64, 'Inspect your ship', 'M02', 'M02', { lines: [['you', 'She is sound enough for the sea we know. Planks, pitch, rope.'], ['you', 'But ten thousand metres of water would fold her like paper. There is nothing on her that keeps the sea out from above.'], ['you', 'To get under the Red Line she needs something we do not have. Somebody in town will know what.']] }),
    notice: thing('board', 'sab-tourist', 55, 41, 'Read the notice board', 'M02', 'M02', { lines: [['board', '“CAPTAINS BOUND FOR FISH-MAN ISLAND: no vessel leaves the surface without a COATING. Apply at the Shipyard, groves 50 to 59.”'], ['board', 'Across it, newer and in red: “BY ORDER OF THE MARINES, coating berths are under inspection until further notice.”']] }),
    gate: thing('gate', 'sab-yard', 86, 31, 'Try the gate of the coating berths', 'M02', 'M02', { lines: [['watch1', 'Berth’s closed. Inspection.'], ['you', 'How long?'], ['watch1', 'Until it isn’t.'], ['you', 'We can pay.'], ['watch1', 'Everybody can pay. That’s why there’s a gate.']] }),
    // M03: what is wrong with the docks
    order: thing('board', 'sab-yard', 74, 33, 'Read the posted order', 'M03', 'M03', { lines: [['board', '“Berths 1 to 6 are reserved for Government use. Coating work on private vessels requires written authorisation.”'], ['you', 'The ink is new. The nails are already rusty from the spray: a few weeks, not more.']] }),
    patrol: thing('mark', 'sab-yard', 101, 34, 'Watch the patrol', 'M03', 'M03', { lines: [['you', 'Two Marines walk the quay, turn, walk back. They do not look at the pirates. They look at the workers.'], ['you', 'And the workers look at their own hands.']] }),
    waiting: thing('mark', 'sab-yard', 103, 30, 'Look at the waiting ships', 'M03', 'M03', { lines: [['you', 'A ship with her sails tied down, weed already on the anchor chain. Somebody has been waiting for authorisation for a long time.']] }),
    // M06: the ship, with the man who knows
    myship: thing('hullmark', 'sab-yard', 30, 108, 'Show Rayleigh your ship', 'M06', 'M06', { scene: 'hull' }),
    // M07: the berths
    berthA: thing('gate', 'sab-yard', 86, 31, 'Check the great berth', 'M07', 'M07', { lines: [['you', 'The best slip on the island: deep, covered, with a crane. A chain across it, and a Marine seal on the chain.']] }),
    berthB: thing('board', 'sab-yard', 88, 66, 'Check the dry docks', 'M07', 'M07', { lines: [['you', '“Government vessels only until the end of the inspection.” Under it somebody scratched: “what inspection?”']] }),
    berthC: thing('mark', 'sab-yard', 52, 108, 'Check the open quay', 'M07', 'M07', { lines: [['you', 'Free, but in plain sight. A ship lying here for days, wet with resin, would be the first thing every patrol sees.'], ['you', 'We need a place the Marines do not look at. That is not the kind of place anybody prints on a sign.']] }),
  };

  const Q = (id, act, title, place, cast, steps, set = []) => ({ id, act, title, place, cast, steps, set });
  const QUESTS = [
    Q('M01', 1, 'A Place Between Two Worlds', 'sab-shore', ['pappag'], [
      { scene: 'arrival', text: 'Come ashore at Sabaody (Arrival Shore, grove 41)', at: 'shore' },
      { regroup: 'landing', text: 'Regroup with your crew on the landing' },
      { go: 'town', also: ['bubbles', 'carrier', 'roots', 'ships'], text: 'Follow the street west to the shopping district', extra: 'Look around on the way (optional)' },
    ]),
    Q('M02', 1, 'A Ship Without a Coating', 'sab-tourist', ['porter', 'hawker', 'wright', 'watch1'], [
      { do: ['hull'], text: 'Inspect your ship at the landing (grove 41)' },
      { do: ['notice', 'porter', 'hawker'], n: 1, text: 'Find out where ships are coated: ask in the shopping district' },
      { go: 'yard', text: 'Go to the Shipyard, groves 50 to 59 (south, over grove 50)' },
      { do: ['wright'], text: 'Speak with a worker on the docks' },
      { do: ['gate'], text: 'See the coating berths (grove 53)' },
    ]),
    Q('M03', 1, 'No Room at the Docks', 'sab-yard', ['caulker', 'wright', 'splicer', 'watch1', 'watch2'], [
      { do: ['order', 'patrol', 'waiting'], n: 2, text: 'Examine the restricted docks' },
      { do: ['caulker', 'wright'], text: 'Ask the workers what is going on' },
      { do: ['splicer'], text: 'Find somebody who will talk: the old splicer by the rope walk' },
      { go: 'town', text: 'Go back to the shopping district' },
    ]),
    Q('M04', 1, 'Ask the Right People', 'sab-tourist', ['pappag', 'hawker', 'porter', 'shakky'], [
      { do: ['pappag', 'hawker', 'porter'], n: 1, text: 'Ask around about coaters who work on their own' },
      { go: 'bar', text: 'Find Shakky’s Rip-off Bar (grove 13, among the eastern mangroves)', note: 'Keep to the edge of grove 13: the Marines have closed the square.' },
    ]),
    Q('M05', 1, 'The Woman Who Knows', 'shakky', ['shakky'], [
      { do: ['shakky'], text: 'Speak with Shakky' },
      { go: 'outside', text: 'Leave the bar and go looking for the coating man' },
    ]),
    Q('M06', 1, 'The Coating Man', 'sab-yard', ['rayleigh'], [
      { do: ['rayleigh'], text: 'Find the old man who fishes off the little harbour (grove 58)', set: ['RAYLEIGH_DISCOVERED'] },
      { do: ['myship'], text: 'Show Rayleigh your ship (berth 55)' },
    ]),
    Q('M07', 1, 'A Place at the Docks', 'sab-yard', ['rayleigh', 'splicer'], [
      { do: ['berthA', 'berthB', 'berthC'], text: 'Look for a berth where she can be coated' },
      { do: ['rayleigh'], text: 'Tell Rayleigh what you found' },
      { do: ['splicer'], text: 'Ask the old splicer for a way the Marines do not watch' },
      { go: 'grove8', text: 'Go to grove 8 in the lawless district' },
    ]),
  ];

  // ---- what is said. SCRIPTS[person][quest] = the talk that counts for that quest; idle = what they say otherwise (the last line that has begun) ----
  const SCRIPTS = {
    pappag: {
      first: [ // the first time you stop by him, whenever that is (while he has nothing the journal asks for)
        ['pappag', 'Stop right there! Don’t move. Let me look at you.'],
        ['you', 'Are you… a starfish?'],
        ['pappag', 'I am a designer. Pappag. You may have heard of the Criminal brand. You may be wearing a cheap copy of it.'],
        ['pappag', 'You walked off a ship dressed like that? In THIS district? People here buy a new hat before they buy bread.'],
        { ask: 'pappag_hello', say: [
          ['“What’s so special about this district?”', [['pappag', 'Everything that has a price is sold here. Clothes, sweets, souvenirs. It is the respectable end of Sabaody.'], ['pappag', 'The end with the lower numbers is where they sell the things that are not respectable. Stay at this end.']]],
          ['“Our clothes are fine.”', [['pappag', 'They are clean. That is the kindest word I have, and I am using it.']]],
          ['“Do you dress fish too?”', [['pappag', 'I dress whoever has taste. A mermaid models for me. She has never once worn a thing I did not choose. …Except on Sundays.']]],
        ] },
        ['pappag', 'Visitors these days. Shoes with no socks, three belts, a cape in this humidity. I have seen things, my friend.'],
      ],
      M04: [
        ['pappag', 'You again. Still wearing that. Brave.'],
        ['you', 'We need somebody who can coat a ship. Not at the yard.'],
        ['pappag', 'Not at the yard? Hmm. I sell shirts, not resin.'],
        ['pappag', 'But when somebody in this town wants a thing that is not on a shelf, they go and drink badly at Shakky’s.'],
        ['pappag', 'Shakky’s Rip-off Bar, grove 13. Yes, it is really called that. Yes, she really does it.'],
        ['pappag', 'She knows everybody who knows how to do anything. Go politely. And if she offers you a drink, ask the price first.'],
      ],
      idle: [['M01', ['A scarf, my friend. One good scarf changes a life.', 'Red is finished this season. Don’t tell the Marines, they just bought flags.']], ['M05', ['You met Shakky and you still have your wallet? Impressive.']]],
    },
    porter: {
      M02: [
        ['porter', 'Coating? You’re at the wrong end of the island.'],
        ['porter', 'Groves 50 to 59. South, over the bridge at grove 50. Look for the smell of resin and men shouting.'],
        ['porter', 'I’d not be in a hurry, mind. I carried crates down there last week. Half the berths had a chain on them.'],
      ],
      M04: [
        ['porter', 'A coater who works by himself? There was talk of an old one.'],
        ['porter', 'I never learned the name. Ask at Shakky’s bar, grove 13. If it can be found, she has already found it.'],
      ],
      idle: [['M01', ['Mind the bubbles. Catch one with your hat and you lose the hat.']]],
    },
    hawker: {
      M02: [
        ['hawker', 'Souvenir bubble? Lasts a whole hour if you don’t look at it too hard.'],
        ['you', 'We are looking for somebody to coat a ship.'],
        ['hawker', 'Then you want the Shipyard, groves 50 to 59, south of here. Same trick as my bubbles, only bigger and you pray harder.'],
      ],
      M04: [
        ['hawker', 'The yard won’t do it? No, I heard. My cousin’s ship has been waiting a month.'],
        ['hawker', 'There are people who do it on the quiet. I don’t know them. Shakky does: she runs a bar in grove 13 and collects that sort.'],
      ],
      idle: [['M01', ['Bubbles! Fresh bubbles! Picked this morning!', 'Everything here floats. Except prices: those only go up.']]],
    },
    wright: {
      M02: [
        ['wright', 'Coating? Put your hand on this trunk. Sticky? That’s the resin the mangroves breathe out.'],
        ['wright', 'Lay it over a whole hull the right way and it makes a bubble round the ship. Air stays in. Sea stays out.'],
        ['wright', 'Fish-Man Island is ten thousand metres down. Without a coat you don’t get there. You get flat.'],
        ['you', 'How fast can it be done?'],
        ['wright', 'It can’t be done fast. Days. Every seam by hand, and you let it breathe in between.'],
        ['wright', 'And not by any man with a brush. A bad coat holds for an hour. You find out at the bottom of the hour.'],
        { ask: 'wright_q', say: [
          ['“Can you do it?”', [['wright', 'Me? I drive nails. There are maybe a handful here who are trusted with a whole coat.']]],
          ['“Who’s stopping the work?”', [['wright', 'Go and look at the berths in 53 yourself. I’ve said nothing.']]],
        ] },
      ],
      M03: [
        ['wright', 'You saw the chains. Temporary measures, they call it.'],
        ['wright', 'I’ve a family and a licence. One of them depends on the other, and the licence depends on those gentlemen in white.'],
        ['wright', 'Ask me about nails. I am very open about nails.'],
      ],
      idle: [['M02', ['Coat or no coat, a plank still wants nailing.']]],
    },
    caulker: {
      M03: [
        ['caulker', 'Keep your voice down and look at the boat, not at me.'],
        ['caulker', 'Navy came three weeks back. Took the good berths. Took two of the coaters too, “to assist”.'],
        ['you', 'What for?'],
        ['caulker', 'Didn’t ask. Asking is how you get assisted.'],
      ],
      idle: [['M02', ['Seam, pitch, seam. It’s a good life if nobody wants anything from you.']]],
    },
    splicer: {
      M03: [
        ['splicer', 'You’re the ones asking. The whole yard knows by now. Sit, you’re blocking my light.'],
        ['splicer', 'The yard won’t coat you. Not this month. But the yard is not the only pair of hands on the island.'],
        ['splicer', 'There are old ones who learned the trade before there were licences. They work where they please.'],
        { ask: 'splicer_q', say: [
          ['“Where do we find one?”', [['splicer', 'I don’t carry names. I carry rope.'], ['splicer', 'Somebody in the shopping streets will know who knows. Shopkeepers hear everything twice.']]],
          ['“Why help us?”', [['splicer', 'Because a ship that waits here long enough rots, and I hate to see good rope go with it.'], ['splicer', 'Ask in the shopping streets who knows such people.']]],
        ] },
      ],
      M07: [
        ['splicer', 'A berth they don’t watch? There is no such berth in the yard.'],
        ['splicer', 'There are coves under the lawless groves. You can’t find them from the streets, and the streets will rob you while you try.'],
        ['splicer', 'There’s a gang that goes over the roofs of this island on flying fish. The Rosy Life Riders. Their boss is a man called Duval.'],
        ['splicer', 'They know every way round a patrol. Look for them past grove 8. Don’t laugh at his face. Or do laugh: he likes being looked at.'],
      ],
      idle: [['M02', ['Left over right, and don’t talk to me while I count.']]],
    },
    watch1: { idle: [['M02', ['“Restricted. Move along.”']], ['M03', ['“Authorisation, or distance. I’ll take either.”']]] },
    watch2: { idle: [['M02', ['“This isn’t the queue. There isn’t a queue.”']]] },
    shakky: {
      M05: [
        ['shakky', 'Well. New faces. You looked at the sign on the way in, I hope. It says rip-off. I am an honest woman.'],
        ['shakky', 'You’ve been staring at the bubbles all morning. It shows. People from here stopped seeing them years ago.'],
        ['shakky', 'So. What is it you’re after?'],
        { ask: 'ambition', say: [
          ['“The New World.”', [['shakky', 'Of course you are. They all say it with exactly that face.']]],
          ['“What’s beyond the Red Line.”', [['shakky', 'Poetic. The answer is a great many people stronger than you.']]],
          ['“A way off this island.”', [['shakky', 'Back the way you came is free. It’s forward that costs.']]],
        ] },
        ['shakky', 'Wanting to get there is the easy part. Anybody can want. The sea does not take orders from wanting.'],
        ['shakky', 'Two years ago the boldest crew I ever poured a drink for went up against one of the Emperors, and there is no crew now.'],
        ['shakky', 'I’m not saying turn round. I’m saying know what you are asking.'],
        { ask: 'coating', say: [
          ['“We need our ship coated, and the yard won’t do it.”', [['shakky', 'No, it won’t. The Navy is keeping the docks warm for something of its own.']]],
          ['“Do you know a coater who works alone?”', [['shakky', 'I know one. I’ve known him a very long time.']]],
        ] },
        ['shakky', 'Rayleigh. He can coat anything that floats, and better than anyone licensed to.'],
        ['you', 'Rayleigh… the Rayleigh?'],
        ['shakky', 'There’s only the one, and he’d rather you didn’t shout it. The Navy knows where he is. It has decided not to.'],
        { ask: 'where', say: [
          ['“Where is he?”', [['shakky', 'Not here, or my bottles would be empty.'], ['shakky', 'When he has no money he fishes. Try the little harbour in grove 58. The pier with nobody sensible on it.']]],
          ['“Will he help us?”', [['shakky', 'He might. He helps when something amuses him. Try being amusing.'], ['shakky', 'The little harbour in grove 58. He fishes there when his pockets are empty.']]],
        ] },
        ['shakky', 'One more thing, free, which you won’t get often. The square outside: don’t walk through the middle of it. An Admiral has an appointment there.'],
      ],
      idle: [['M05', ['Grove 58. He’ll still be there. He never catches anything.', 'Drinks are on the list. The list changes while you read it.']]],
    },
    rayleigh: {
      M06: [
        ['rayleigh', '…Stand a little to the left. You’re frightening the fish.'],
        ['rayleigh', 'Not that there have been any since Tuesday. Well. What can an old man do for you?'],
        ['you', 'Shakky sent us. We mean to reach the New World.'],
        ['rayleigh', 'Do you. And do you know what is waiting there?'],
        { ask: 'ahead', say: [
          ['“Stronger enemies. We’ll get stronger.”', [['rayleigh', 'Maybe. Most find out the order is the other way round: the enemy arrives first.']]],
          ['“No. That’s why we’re going.”', [['rayleigh', 'Ha! That is either very wise or very short. We’ll see which.']]],
          ['“Four Emperors, and Kaido who beat Luffy.”', [['rayleigh', '…', 'still'], ['rayleigh', 'You’ve done your reading. I knew that boy. Don’t say his name as if it were a warning sign.']]],
        ] },
        ['you', 'We need somebody who can coat a ship.'],
        ['rayleigh', 'I have been known to hold a brush.'],
        ['rayleigh', 'Before I hold it, I’ll see the vessel. I don’t put a week of work on a hull that means to die anyway. Berth 55? Go on. I’ll walk.'],
      ],
      M07: [
        ['rayleigh', 'Well? Did the Government leave you a corner?'],
        ['you', 'The good berths are sealed, and the open quay is in plain sight.'],
        ['rayleigh', 'As I thought. I can coat her. I cannot coat her under a Marine’s nose: resin shines, and it takes days.'],
        ['rayleigh', 'Find a place for her that is quiet. I’ll begin the moment she is in it.'],
        { ask: 'ray_pay', say: [
          ['“What will it cost us?”', [['rayleigh', 'Shakky would say everything you own. I say we talk about it when you are alive at the end.']]],
          ['“Why would you do this for strangers?”', [['rayleigh', 'I haven’t decided that I am doing it for you. I like the work. Don’t read more into it yet.']]],
        ] },
        ['rayleigh', 'The woman who splices rope by the walk knows the back ways. Ask her. She likes to be asked.'],
      ],
      idle: [['M06', ['Berth 55. I’m old, not lost.']], ['M07', ['No hurry. The resin will wait. So will the fish, apparently.']]],
    },
  };

  // ---- the scene at the ship: the camera goes along the hull while he talks ----
  const SCENES = {
    hull: [['rayleigh', 'Let’s see her, then.'], ['rayleigh', 'Keel is straight. Someone loved her enough to tar the seams.'], ['rayleigh', 'These planks have had salt in them for years. The resin will bite well.'], ['rayleigh', 'Your rudder is tired. On the way down the current will pull at it like a child at a sleeve.'], ['rayleigh', 'She’ll do. She is not proud, and the deep likes that.'], ['you', 'How long will it take?'], ['rayleigh', 'Several days, if I’m left alone. More if I’m given wine.'], ['rayleigh', 'The trouble isn’t the time. It is where. Look around you: every berth fit for the work has a seal on it.']],
  };

  const DATA = { ACTS, FLAGS, ZONES, CAST, THINGS, QUESTS, SCRIPTS, SCENES, NEXT: 'M08' };
  if (typeof window !== 'undefined') window.STORY_DATA = DATA; else module.exports = DATA;
})();
