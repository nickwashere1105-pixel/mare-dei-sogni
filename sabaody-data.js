// Sabaody Archipelago: the facts of the island. Its shapes are in sabaody.js. Check it with: node tools/check_sabaody.js
'use strict';
window.SABAODY = (() => {
  // DISTRICTS: from, to = first and last grove. mood = what the place must say without a label (Step 5)
  const DISTRICTS = {
    lawless: { name: 'Lawless District', from: 1, to: 29, mood: 'dangerous, crowded, unpredictable' },
    amusement: { name: 'Amusement District', from: 30, to: 39, mood: 'colourful, cheerful, with a dangerous reputation behind it' },
    tourist: { name: 'Tourist District', from: 40, to: 49, mood: 'lively, commercial' },
    shipyard: { name: 'Shipping and Shipyard District', from: 50, to: 59, mood: 'busy, industrial' },
    town: { name: 'Waterside District', from: 60, to: 69, mood: 'homely and busy: the workshops end, the gardens begin' },
    hotel: { name: 'Hotel District', from: 70, to: 79, mood: 'peaceful, luxurious' },
  };

  // LANDMARKS: the groves that have a name. Add one here and it appears on its grove.
  // sure: true = fixed by the roadmap · false = from the manga according to the fan wiki, optional, to confirm before it is built
  const LANDMARKS = {
    1: { id: 'auction', name: 'Human Auctioning House', sure: true },
    8: { id: 'hounds', name: 'Hound Pets hideout', sure: true },
    13: { id: 'bar', name: 'Shakky’s Rip-off Bar', sure: true },
    22: { id: 'humanshop', name: 'Human shop', sure: false },
    24: { id: 'restaurant', name: 'Restaurant', sure: false },
    27: { id: 'port', name: 'Port', sure: true },
    30: { id: 'mall', name: 'Shopping mall', sure: false },
    33: { id: 'dome', name: 'Sabao Dome', sure: true },
    35: { id: 'graman', name: 'Graman shop', sure: false },
    42: { id: 'fishmonger', name: 'Fishmonger', sure: false },
    66: { id: 'base', name: 'Marine base', sure: true },
  };

  // CHART: where the groves lie, read from the map of the archipelago shown in the series. x goes east, y goes south; only the relations matter.
  // Each round is a group of ten groves (0 = 1-9). BRIDGES are the crossings drawn on that map: established geography, nothing may be added here
  const CHART = { 0: [583, 790], 10: [545, 550], 20: [250, 365], 30: [560, 220], 40: [880, 330], 50: [900, 675], 60: [565, 1010], 70: [200, 715] };
  const BRIDGES = [[20, 30], [20, 10], [20, 70], [30, 10], [30, 40], [40, 50], [50, 10], [50, 0], [50, 60], [10, 0], [10, 70], [0, 70], [0, 60], [70, 60]];

  // SECTIONS: the maps you really walk on, one loaded at a time. Every grove belongs to exactly one.
  // links = where its bridges go · first: true = needed by the main route of the roadmap · spot = its place on the chart, when it is only a part of a round
  // Two sections may be linked only if the chart has a crossing between their groves, or if they were cut out of the same round to keep the maps small (that is gameplay, not geography: see kind())
  // A grove that deserves its own scene later: take it out of its range, give it a new section, and link the two.
  const SECTIONS = {
    'sab-shore': { name: 'Arrival Shore', district: 'tourist', groves: [[41, 42]], links: ['sab-tourist'], first: true, spot: [985, 340] }, // the outer coast, where the sea is open: the ship on the chart lies east of the forties
    'sab-tourist': { name: 'Tourist District', district: 'tourist', groves: [[40, 40], [43, 49]], links: ['sab-shore', 'sab-park', 'sab-road'], first: true, spot: [850, 330] },
    'sab-road': { name: 'Grove 50: the quay road', district: 'shipyard', groves: [[50, 50]], links: ['sab-tourist', 'sab-yard', 'sab-grove13'], first: true, spot: [780, 640] }, // the northern tip of the fifties: the road from the forties to the tens
    'sab-grove13': { name: 'Grove 13: Abandoned District', district: 'lawless', groves: [[13, 13]], links: ['sab-bar', 'sab-road'], first: true, spot: [690, 480] }, // Shakky’s grove, on the eastern side of the tens. Kizaru arrives here (grove13.js)
    'sab-bar': { name: 'Lawless District: the middle groves', district: 'lawless', groves: [[10, 12], [14, 19]], links: ['sab-auction', 'sab-port', 'sab-park', 'sab-hotel', 'sab-grove13'], first: true, spot: [530, 570] },
    'sab-auction': { name: 'Lawless District: the lower groves', district: 'lawless', groves: [[1, 9]], links: ['sab-bar', 'sab-yard', 'sab-hotel', 'sab-town'], first: true },
    'sab-port': { name: 'Lawless District: the smugglers’ coast', district: 'lawless', groves: [[20, 29]], links: ['sab-bar', 'sab-park', 'sab-hotel'], first: false },
    'sab-park': { name: 'Sabaody Park', district: 'amusement', groves: [[30, 39]], links: ['sab-tourist', 'sab-port', 'sab-bar'], first: true },
    'sab-yard': { name: 'Shipyard District', district: 'shipyard', groves: [[51, 59]], links: ['sab-road', 'sab-auction', 'sab-town'], first: true, spot: [850, 760] },
    'sab-town': { name: 'Waterside District', district: 'town', groves: [[60, 69]], links: ['sab-yard', 'sab-auction', 'sab-hotel'], first: true },
    'sab-hotel': { name: 'Hotel District', district: 'hotel', groves: [[70, 79]], links: ['sab-port', 'sab-bar', 'sab-auction', 'sab-town'], first: false },
  };
  // the rounds a section has groves in, its place on the chart, and what a link is: 'chart' = a crossing of the map, 'split' = one round cut in two, null = it contradicts the map
  const rounds = (id) => [...new Set(SECTIONS[id].groves.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => Math.floor((a + i) / 10) * 10)))];
  const spot = (id) => { const s = SECTIONS[id], R = rounds(id); return s.spot || [0, 1].map((k) => R.reduce((n, r) => n + CHART[r][k], 0) / R.length); };
  const kind = (a, b) => { const A = rounds(a), B = rounds(b); return BRIDGES.some(([p, q]) => (A.includes(p) && B.includes(q)) || (A.includes(q) && B.includes(p))) ? 'chart' : A.some((r) => B.includes(r)) ? 'split' : null; };

  // PEOPLE with a name: they stand in their place, turn to whoever speaks to them and say `talk`, one line after the other. bark = what you hear from a distance, now and then. face: 0 down, 1 right, 2 up, 3 left. x, y in tiles.
  // A later quest finds them by their id (the coater of the crew's ship is `coater`)
  const PEOPLE = [
    // the shipyard
    { id: 'coater', name: 'Barnaby Glaze, the coater', section: 'sab-yard', x: 77, y: 32, face: 0, body: 'heavy', age: 'elder', look: { skin: 3, hair: 'swept', hairColor: 7, beard: 'full', clothes: 'vest', clothHex: '#3fa8a0', pantsHex: '#5a4a3a', acc: 'goggles', tattoo: 'bands' }, bark: 'Mind the resin! It remembers your boots.', talk: ['“You want a ship that can go under the sea and come up again? Then you want a coat. And for a coat, you want me.”', '“Thirty years a pirate, forty a coater. The sea tried to keep me both times.”', '“Bring your ship to this dock when the time comes. Not before: my bubbles don’t like waiting.”', '“Three days, three layers, no shouting near the vats. That’s how it’s done.”'] },
    { id: 'yard-ines', name: 'Ines Carrow, shipwright', section: 'sab-yard', x: 128, y: 30, face: 3, gender: 'fem', look: { skin: 2, hair: 'ponytail', hairColor: 3, clothes: 'tunic', clothHex: '#c8a05a', acc: 'headband' }, talk: ['“Two hundred ribs. I know each of them by name. Number ninety-one is a liar.”', '“She’ll be the biggest ship on this side of the Red Line. If nobody sits on that scaffold again.”'] },
    { id: 'yard-tam', name: 'Tam, the sawyer', section: 'sab-yard', x: 33, y: 23, face: 0, body: 'broad', look: { skin: 1, hair: 'buzz', hairColor: 1, beard: 'full', clothes: 'vest', clothHex: '#a8643e' }, talk: ['“Mangrove for the frame, oak for the deck. Never the other way round, or you’ll have a tree by spring.”', '“What? Speak up! Forty years next to that blade!”'] },
    { id: 'yard-quill', name: 'Quill, the dock keeper', section: 'sab-yard', x: 84, y: 71, face: 2, age: 'young', look: { skin: 4, hair: 'curly', hairColor: 0, clothes: 'shirt', acc: 'scarf' }, talk: ['“I open the gate, the sea comes in, the ship goes out. The other way round took us a week to explain to the owner.”'] },
    { id: 'yard-nell', name: 'Nell Twine, rope maker', section: 'sab-yard', x: 26, y: 73, face: 0, gender: 'fem', age: 'elder', look: { skin: 1, hair: 'bun', hairColor: 7, clothes: 'tunic', clothHex: '#6f8f6a' }, talk: ['“One rope, one day, one direction: backwards. I haven’t seen where I’m going since I was nineteen.”'] },
    { id: 'yard-bram', name: 'Bram, the foreman', section: 'sab-yard', x: 112, y: 65, face: 1, body: 'heavy', look: { skin: 3, hair: 'bald', beard: 'goatee', clothes: 'vest', clothHex: '#5b7ea8' }, bark: 'That goes LEFT! The other left!', talk: ['“Half of these crates are for the park, half are for the hotels, and half are missing. Yes, I can count. That’s the problem.”', '“Thieves from the west bridge come at night. Lately they come at noon.”'] },
    { id: 'yard-odette', name: 'Odette Marsh, harbour mistress', section: 'sab-yard', x: 94, y: 90, face: 0, gender: 'fem', look: { skin: 5, hair: 'curly', hairColor: 0, clothes: 'coat', clothHex: '#3f4f86', acc: 'wide' }, talk: ['“Name of the ship, name of the captain, name of whoever pays. In that order, and the last one had better be real.”', '“South over the bridge is the waterside. Good coffee. Tell them I sent you, and pay for it anyway.”'] },
    { id: 'yard-jem', name: 'Jem, the ship breaker', section: 'sab-yard', x: 134, y: 86, face: 3, look: { skin: 2, hair: 'mohawk', hairColor: 4, scar: 'cheek', clothes: 'vest', clothHex: '#6a3a4a', acc: 'patch' }, talk: ['“Every ship ends here, friend. The proud ones just take longer to cut.”', '“Those three by the wreck aren’t mine. Mine would have offered you a price first.”'] },
    // the park
    { id: 'park-pim', name: 'Pim, at the tickets', section: 'sab-park', x: 114, y: 67, face: 1, gender: 'fem', age: 'young', look: { skin: 1, hair: 'curly', hairColor: 4, clothes: 'tunic', clothHex: '#e07aa8', acc: 'headband' }, bark: 'Tickets! Get your tickets!', talk: ['“One ticket for the wheel, two for the runner, three if you want to sit next to somebody handsome.”', '“Pirates pay the same as everybody. That’s the rule, and I’m the one who has to tell them.”'] },
    { id: 'park-voss', name: 'Voss, who keeps the wheel', section: 'sab-park', x: 107, y: 27, face: 0, age: 'elder', look: { skin: 2, hair: 'swept', hairColor: 7, beard: 'mustache', clothes: 'coat', clothHex: '#5b7ea8', acc: 'wide' }, talk: ['“I’ve turned it for thirty years and never been on it. Somebody has to hold the lever.”', '“When the Admiral walked by, even the wheel stopped. I hadn’t touched a thing.”'] },
    { id: 'park-lio', name: 'Lio, driver of the Runner', section: 'sab-park', x: 38, y: 45, face: 0, look: { skin: 3, hair: 'spiky', hairColor: 2, clothes: 'jacket', clothHex: '#d8584e', acc: 'goggles' }, bark: 'Next train! Hold on to your hats!', talk: ['“Four carts, no brakes. I’m joking. Three brakes.”', '“If you hear a scream under the rails, that’s the wind. If the wind asks for its mother, that’s a guest.”'] },
    { id: 'park-orla', name: 'Orla, ringmistress', section: 'sab-park', x: 70, y: 31, face: 0, gender: 'fem', look: { skin: 4, hair: 'bun', hairColor: 0, clothes: 'coat', clothHex: '#8a5aa8', trimHex: '#eebd4c', acc: 'tricorn' }, talk: ['“Inside there are tables, outside there’s a stage, and between them there’s me.”', '“Everybody sings at the Dome sooner or later. The winners do it on purpose.”'] },
    { id: 'park-bo', name: 'Big Bo, with the hammer', section: 'sab-park', x: 134, y: 98, face: 3, body: 'heavy', look: { skin: 3, hair: 'bald', beard: 'full', clothes: 'vest', clothHex: '#3fb0ac', tattoo: 'anchor' }, talk: ['“Come, hit it! Everybody can do it! …Not with THAT arm. Leave some of it standing.”'] },
    { id: 'park-mina', name: 'Mina, sugar spinner', section: 'sab-park', x: 88, y: 97, face: 0, gender: 'fem', look: { skin: 1, hair: 'ponytail', hairColor: 5, clothes: 'tunic', clothHex: '#f3b6c6' }, talk: ['“Sugar, air, and a bit of resin so that it floats. No, that’s a secret. Forget it.”'] },
    { id: 'park-alto', name: 'Old Alto, balloon seller', section: 'sab-park', x: 29, y: 92, face: 0, age: 'elder', look: { skin: 5, hair: 'curly', hairColor: 7, beard: 'full', clothes: 'coat', clothHex: '#7cc95a', acc: 'scarf' }, talk: ['“Red ones go up, blue ones go up, they all go up. That’s the good thing about balloons.”', '“West of here, after dark, they don’t buy balloons. They take the string.”'] },
    // the waterside
    { id: 'town-hob', name: 'Hob, the cooper', section: 'sab-town', x: 112, y: 28, face: 0, body: 'broad', look: { skin: 2, hair: 'curly', hairColor: 3, beard: 'full', clothes: 'vest', clothHex: '#a8643e' }, talk: ['“A barrel is thirty planks that agree with each other. You should see my family.”'] },
    { id: 'town-rosa', name: 'Rosa, the orange seller', section: 'sab-town', x: 73, y: 41, face: 0, gender: 'fem', age: 'elder', look: { skin: 3, hair: 'bun', hairColor: 7, clothes: 'tunic', clothHex: '#f3c34f' }, bark: 'Oranges! Sweet as revenge!', talk: ['“Two for the price of two. I tried the other thing and it ruined me.”', '“The mayor? We don’t have a mayor. We have Rosa.”'] },
    { id: 'town-finn', name: 'Finn, clock keeper', section: 'sab-town', x: 76, y: 20, face: 0, age: 'elder', look: { skin: 1, hair: 'bald', beard: 'mustache', clothes: 'coat', clothHex: '#3f4f86', acc: 'goggles' }, talk: ['“It isn’t late. It is six minutes kinder than the others.”'] },
    { id: 'town-captain', name: 'Lieutenant Harrow', section: 'sab-town', x: 27, y: 26, face: 0, gender: 'fem', look: { skin: 1, hair: 'short', hairColor: 6, clothes: 'coat', clothHex: '#eef1f4', trimHex: '#2f5fae', pantsHex: '#2f4f8e', acc: 'none' }, talk: ['“Twelve soldiers, one bridge, and behind it twenty-nine groves of people who don’t like us. I sleep very well, thank you.”', '“You look like a pirate. I’m off duty in ten minutes. Let’s both agree that I saw you in eleven.”'] },
    { id: 'town-pere', name: 'Pere, the gondolier', section: 'sab-town', x: 116, y: 63, face: 0, look: { skin: 4, hair: 'swept', hairColor: 0, clothes: 'shirt', acc: 'wide' }, talk: ['“I take you there, I sing on the way. If I don’t sing it costs double.”'] },
    { id: 'town-lucille', name: 'Lucille, leading lady', section: 'sab-town', x: 31, y: 58, face: 0, gender: 'fem', look: { skin: 1, hair: 'long', hairColor: 4, clothes: 'coat', clothHex: '#d85f7a', acc: 'scarf' }, talk: ['“I die in the third act. Every evening. You’d think that one gets used to it.”', '“An Admiral sat in the second row once. He laughed at the sad part. Nobody else dared to.”'] },
    { id: 'town-marrow', name: 'Gran Marrow, gardener', section: 'sab-town', x: 85, y: 88, face: 0, gender: 'fem', age: 'elder', look: { skin: 5, hair: 'curly', hairColor: 7, clothes: 'tunic', clothHex: '#7cc95a', acc: 'wide' }, talk: ['“Step on a carrot and I’ll plant you next to it.”'] },
    // the hotels
    { id: 'hotel-remy', name: 'Rémy, the doorman', section: 'sab-hotel', x: 81, y: 41, face: 0, look: { skin: 2, hair: 'swept', hairColor: 0, beard: 'mustache', clothes: 'coat', clothHex: '#8a2f4a', trimHex: '#eebd4c', acc: 'none' }, bark: 'Welcome to the Grand Bubble!', talk: ['“Seven hundred windows, and somebody always leaves one open.”', '“Pirates are welcome, sir. We only ask that you be a rich one.”'] },
    { id: 'hotel-ysolde', name: 'Ysolde, head gardener', section: 'sab-hotel', x: 34, y: 29, face: 0, gender: 'fem', look: { skin: 3, hair: 'bun', hairColor: 2, clothes: 'tunic', clothHex: '#7cc95a', acc: 'wide' }, talk: ['“Four hundred roses, and each of them has bitten me.”', '“Walk on the paths. The lawn is older than your grandmother, and it complains more.”'] },
    { id: 'hotel-cass', name: 'Cassandre, dressmaker', section: 'sab-hotel', x: 122, y: 29, face: 0, gender: 'fem', look: { skin: 5, hair: 'curly', hairColor: 0, clothes: 'coat', clothHex: '#cdbdf0', acc: 'scarf' }, talk: ['“That coat has seen six fights and lost eight. Come in, please, before somebody sees you with me.”'] },
    { id: 'hotel-otto', name: 'Otto, bath master', section: 'sab-hotel', x: 26, y: 62, face: 0, body: 'heavy', look: { skin: 1, hair: 'bald', beard: 'full', clothes: 'wrap', clothHex: '#a8e2cf' }, talk: ['“First the warm pool, then the warmer one, then we carry you out.”', '“Who has eaten a Devil Fruit sits at the edge. We lost a duke like that.”'] },
    { id: 'hotel-gaspard', name: 'Gaspard, head waiter', section: 'sab-hotel', x: 83, y: 81, face: 0, age: 'elder', look: { skin: 1, hair: 'swept', hairColor: 7, clothes: 'coat', clothHex: '#22222e', trimHex: '#ffffff' }, talk: ['“A table by the lanterns, for tonight? I have one free. In spring.”'] },
    { id: 'hotel-lady', name: 'Lady Verance, guest', section: 'sab-hotel', x: 120, y: 58, face: 0, gender: 'fem', age: 'elder', look: { skin: 1, hair: 'bun', hairColor: 7, clothes: 'coat', clothHex: '#5b8fe0', acc: 'wide' }, talk: ['“From up here you can see the auction house. I asked for a room with a view, and I got a conscience.”'] },
    { id: 'hotel-bruno', name: 'Bruno, porter', section: 'sab-hotel', x: 90, y: 41, face: 3, age: 'young', look: { skin: 4, hair: 'short', hairColor: 0, clothes: 'vest', clothHex: '#8a2f4a', acc: 'headband' }, talk: ['“Twelve suitcases. TWELVE. One of them was breathing.”'] },
    // the lawless groves: around the auction house
    { id: 'law-usher', name: 'the usher in black', section: 'sab-auction', x: 64, y: 32, face: 0, look: { skin: 1, hair: 'swept', hairColor: 0, clothes: 'coat', clothHex: '#1c1c28', trimHex: '#eebd4c', acc: 'none' }, talk: ['“Closed today. The house opens when there is something to sell.”', '“You may look at the building. The building does not mind.”'] },
    { id: 'law-wick', name: 'Wick, the locksmith', section: 'sab-auction', x: 25, y: 26, face: 0, gender: 'fem', look: { skin: 4, hair: 'buzz', hairColor: 0, clothes: 'tunic', clothHex: '#8a5aa8', acc: 'goggles' }, talk: ['“By day I make locks for the house up the road. By night I have other hobbies.”', '“If you ever wake up in a cage: third tooth from the left, turn it twice, don’t say who told you.”'] },
    { id: 'law-pim', name: 'Uncle Magpie, dealer', section: 'sab-auction', x: 113, y: 27, face: 3, age: 'elder', look: { skin: 2, hair: 'long', hairColor: 7, beard: 'goatee', clothes: 'coat', clothHex: '#5b8a8a', acc: 'tricorn' }, bark: 'Fresh from somebody else!', talk: ['“Stolen? What an ugly word. Early inheritance.”', '“You’re missing a button. I have one that looks exactly like it. Exactly.”'] },
    { id: 'law-dora', name: 'Dora, who runs the Pit', section: 'sab-auction', x: 30, y: 72, face: 3, gender: 'fem', body: 'broad', look: { skin: 3, hair: 'mohawk', hairColor: 4, scar: 'nose', clothes: 'tunic', clothHex: '#7a2f3a', tattoo: 'bands' }, bark: 'Next! Who’s next?', talk: ['“Two go in, one walks out, one is carried. Everybody gets soup.”', '“You have good shoulders. Come back when they’re angry.”'] },
    { id: 'law-fen', name: 'Fen, ferryman', section: 'sab-auction', x: 126, y: 90, face: 0, look: { skin: 2, hair: 'long', hairColor: 0, clothes: 'coat', clothHex: '#3f5a5a', acc: 'wide' }, talk: ['“I don’t ask where from, you don’t ask how deep.”'] },
    // the middle groves
    { id: 'law-marla', name: 'Marla One-Eye, hunter', section: 'sab-bar', x: 70, y: 52, face: 0, gender: 'fem', look: { skin: 3, hair: 'ponytail', hairColor: 3, clothes: 'coat', clothHex: '#3a3a4a', trimHex: '#c8a05a', acc: 'patch' }, talk: ['“I read these papers like others read the weather. Yours isn’t up yet. It’s coming, I can smell it.”', '“They emptied grove 13 for ONE man. If you see a light that shouldn’t be there, run toward the dark.”'] },
    { id: 'law-brew', name: 'Old Stillwell, distiller', section: 'sab-bar', x: 113, y: 21, face: 0, age: 'elder', body: 'heavy', look: { skin: 1, hair: 'bald', beard: 'full', clothes: 'vest', clothHex: '#a8643e' }, talk: ['“Mangrove sap, sugar, and patience. I ran out of patience, so there’s more sugar.”'] },
    { id: 'law-captain', name: 'Captain Bell, innkeeper', section: 'sab-bar', x: 119, y: 62, face: 0, gender: 'fem', age: 'elder', look: { skin: 5, hair: 'curly', hairColor: 7, clothes: 'coat', clothHex: '#5b7ea8', acc: 'tricorn' }, bark: 'All aboard! Soup’s on!', talk: ['“She ran aground in the great storm, right here. I said: fine, then this is the harbour.”'] },
    { id: 'law-tink', name: 'Tink, of the Heap', section: 'sab-bar', x: 24, y: 61, face: 0, age: 'young', look: { skin: 1, hair: 'spiky', hairColor: 4, clothes: 'vest', clothHex: '#5b8a8a', acc: 'goggles' }, talk: ['“It’s not junk. It’s things that haven’t met each other yet.”'] },
    { id: 'law-keeper', name: 'the keeper of the graves', section: 'sab-bar', x: 32, y: 97, face: 0, age: 'elder', look: { skin: 2, hair: 'long', hairColor: 7, beard: 'full', clothes: 'tunic', clothHex: '#4a4a5e' }, talk: ['“No swords out here, please. They have all had enough of that.”', '“There is one for you too, if you want. No hurry. I only keep the place.”'] },
    { id: 'law-toll', name: 'Grubb, toll keeper', section: 'sab-bar', x: 80, y: 17, face: 3, body: 'heavy', look: { skin: 3, hair: 'buzz', hairColor: 0, scar: 'eye', clothes: 'vest', clothHex: '#6a3a4a' }, bark: 'Toll! That’s ten!', talk: ['“Ten to pass. …All right, five. …All right, just nod like you paid.”'] },
    // the smugglers’ coast
    { id: 'law-harbour', name: 'Silk, who keeps no list', section: 'sab-port', x: 38, y: 49, face: 3, gender: 'fem', look: { skin: 4, hair: 'bob', hairColor: 0, clothes: 'coat', clothHex: '#2f2f3e', trimHex: '#d85f7a', acc: 'earring' }, talk: ['“Name? No, don’t tell me. That’s the service.”', '“The big one at the pier came in without lights and without a crew. We’re all being very polite to it.”'] },
    { id: 'law-cook', name: 'Mother Kettle, cook', section: 'sab-port', x: 106, y: 68, face: 0, gender: 'fem', body: 'heavy', age: 'elder', look: { skin: 2, hair: 'bun', hairColor: 7, clothes: 'tunic', clothHex: '#a8643e', acc: 'headband' }, bark: 'Soup! It’s mostly fish!', talk: ['“You’re too thin. Sit. You’re still too thin. Sit longer.”'] },
    { id: 'law-diver', name: 'Moss, postman', section: 'sab-port', x: 58, y: 80, face: 0, look: { skin: 3, hair: 'curly', hairColor: 3, clothes: 'shirt', acc: 'goggles' }, talk: ['“Letters for the ground floor I deliver holding my breath.”'] },
    { id: 'law-pawn', name: 'Mister Tallow, broker', section: 'sab-port', x: 131, y: 21, face: 0, age: 'elder', look: { skin: 1, hair: 'swept', hairColor: 7, beard: 'sideburns', clothes: 'coat', clothHex: '#6a5a7a', acc: 'none' }, talk: ['“I give you half of what it’s worth, and you tell me the whole of what it cost.”'] },
  ];

  // SHOPS: which houses can be entered. door = the tile in front of the entrance of a building of that section (see HOUSES in sabaody.js), category = what it sells (shops.js), lock as for a door
  // The other houses stay closed. A new shop: choose a house, write a line. refresh: hours changes how often this one restocks
  const SHOPS = [
    { id: 'sab-sword', section: 'sab-tourist', door: [39, 34], category: 'sword', label: 'Enter the sword shop', looks: [[3, 7, 'A straw dummy, cut clean through. The cut is older than the shop.'], [20, 7, 'Blades waiting to be polished. Each has a paper tag with a name on it.']] },
    { id: 'sab-weapon', section: 'sab-tourist', door: [97, 34], category: 'weapon', label: 'Enter the weapon shop', lock: { level: 3, why: 'A voice behind the door: “Come back when you look less like trouble for yourself. Level 3.”' }, looks: [[3, 10, 'A target full of holes. The best shot missed the middle by a hair.']] },
    { id: 'sab-medical', section: 'sab-tourist', door: [15, 34], category: 'medical', label: 'Enter the medical shop', looks: [[3, 10, 'Jars of dried roots. The biggest label says: NOT for tea.']] },
    { id: 'sab-general', section: 'sab-tourist', door: [68, 51], category: 'general', label: 'Enter the general store', looks: [[20, 10, 'Souvenir bubbles in a box. The box is empty: they have all popped.']] },
    { id: 'sab-materials', section: 'sab-tourist', door: [15, 51], category: 'materials', label: 'Enter the materials shop', looks: [[3, 10, 'Planks sorted by the sound they make when you knock on them.']] },
    { id: 'sab-clothing', section: 'sab-tourist', door: [39, 51], category: 'clothing', label: 'Enter the clothing shop', looks: [[20, 10, 'A mirror. You look exactly as dangerous as you feel.']] },
    // the shipyard: Chandlers’ Street
    { id: 'sab-chandler', section: 'sab-yard', door: [36, 49], category: 'chandler', name: 'The Ship Chandler', label: 'Enter the ship chandler', looks: [[3, 10, 'Rope of every thickness. The thinnest is for kites, the thickest for whales.'], [20, 10, 'A barnacle in a jar. The label says: “First customer”.']] },
    { id: 'sab-outfitter', section: 'sab-yard', door: [48, 48], category: 'general', name: 'The Sailor’s Pantry', label: 'Enter the sailor’s pantry', looks: [[3, 10, 'Biscuits, sorted by hardness. The last shelf is sold as ballast.']] },
    // the park: souvenirs at the gate, sweets in Candy Street
    { id: 'sab-souvenir', section: 'sab-park', door: [103, 69], category: 'clothing', name: 'The Lost and Found', label: 'Enter the Lost and Found', looks: [[3, 10, 'Hats, one shoe, a wooden leg. Everything here was once lost by somebody in a hurry.']] },
    { id: 'sab-sweets', section: 'sab-park', door: [93, 91], category: 'general', name: 'The Sugar Anchor', label: 'Enter the Sugar Anchor', looks: [[20, 10, 'An anchor of pure sugar. The label says: “It has never held a ship, and it has never lasted a week.”']] },
    // the waterside: the apothecary under the clock, the bakery on the market
    { id: 'sab-apothecary', section: 'sab-town', door: [84, 18], category: 'medical', name: 'The Six O’Clock Apothecary', label: 'Enter the apothecary', looks: [[3, 10, 'Drops for the heart, drops for the head, drops for husbands. The last bottle is empty.']] },
    { id: 'sab-bakery', section: 'sab-town', door: [63, 43], category: 'general', name: 'The Market Bakery', label: 'Enter the bakery', looks: [[20, 10, 'Bread in the shape of a turtle. It is looking at you.']] },
    // the hotels: a boutique, and a smith who only makes beautiful things
    { id: 'sab-boutique', section: 'sab-hotel', door: [116, 27], category: 'clothing', name: 'Maison Cassandre', label: 'Enter Maison Cassandre', refresh: 4, looks: [[3, 10, 'Silk from an island that sank on purpose. That is what the card says.']] },
    { id: 'sab-jeweller', section: 'sab-hotel', door: [134, 27], category: 'sword', name: 'The Court Bladesmith', label: 'Enter the court bladesmith', refresh: 4, looks: [[20, 7, 'A sword that has never been drawn. The owner pays rent for it.']] },
    // the lawless groves: whatever fell off a ship
    { id: 'sab-crooked', section: 'sab-auction', door: [96, 17], category: 'weapon', name: 'The Crooked Counter', label: 'Enter the Crooked Counter', looks: [[3, 10, 'A cannon used as an umbrella stand. It is loaded.']] },
    { id: 'sab-notch', section: 'sab-bar', door: [92, 84], category: 'sword', name: 'The Ninth Notch', label: 'Enter the Ninth Notch', looks: [[20, 7, 'Blades without names. The names are in a book under the counter.']] },
    { id: 'sab-quack', section: 'sab-bar', door: [125, 21], category: 'medical', name: 'Doctor Maybe', label: 'Enter Doctor Maybe', looks: [[3, 10, 'A diploma. The name on it has been changed four times.']] },
    { id: 'sab-tinker', section: 'sab-bar', door: [17, 52], category: 'black', name: 'The Tinker’s Hoard', label: 'Enter the Tinker’s Hoard', looks: [[20, 10, 'A box of left hands. For statues, you decide.']] },
    { id: 'sab-pawn', section: 'sab-port', door: [127, 19], category: 'clothing', name: 'The Second Coat', label: 'Enter the Second Coat', looks: [[3, 10, 'Forty captain’s hats. Where are the captains?']] },
    { id: 'sab-kettle', section: 'sab-port', door: [99, 60], category: 'general', look: 'tavern', name: 'The Black Kettle', label: 'Enter the Black Kettle', looks: [[4, 10, 'Carved into the table: “Do not ask what the round ones are.”']] },
  ];

  // INNS: houses you can enter that sell nothing: hotels, cafés, taverns. door as for a shop · look = one of ROOMS.LOOKS · host = who stands behind the counter · rest = the words on the counter where you can sleep (as at a campfire) · hall = a place of its own instead of a room (casino.js) · guests = who sits around: [x, y] in tiles of the room
  const INNS = [
    { id: 'sab-casino', section: 'sab-park', door: [74, 26], hall: 'casino', name: 'The Dome Casino', label: 'Enter the casino' },
    { id: 'sab-cafe', section: 'sab-town', door: [101, 85], look: 'cafe', name: 'Café Low Tide', label: 'Enter Café Low Tide', host: { id: 'cafe-odile', name: 'Odile, who runs the café', talk: ['“Coffee, black, no questions. Or coffee, white, and I ask one.”', '“Sit where you like. Not there. That one is waiting for somebody, for eleven years now.”'], sprite: { gender: 'fem', age: 'adult' } }, guests: [[5, 7], [19, 10], [5, 13]], looks: [[20, 13, 'A chair turned toward the window. The cup in front of it is always fresh.']] },
    { id: 'sab-grand', section: 'sab-hotel', door: [85, 39], look: 'grand', name: 'The Grand Bubble, lobby', label: 'Enter the Grand Bubble', rest: 'Take a room and rest', host: { id: 'grand-clerk', name: 'Monsieur Lavell, at the desk', talk: ['“A room with a view of the sea, sir? They all have one. The sea is very obliging.”', '“Breakfast is at eight, the bill is at nine. Many guests prefer to leave at half past eight.”'], sprite: { gender: 'masc', age: 'elder' } }, guests: [[4, 7], [18, 13], [15, 8], [6, 13]], looks: [[4, 10, 'An armchair so deep that somebody has left a shoe in it.'], [20, 13, 'A bubble in a glass case: “The first guest, year one”.']] },
    { id: 'sab-coral', section: 'sab-hotel', door: [25, 87], look: 'coral', name: 'Hotel Coral, lobby', label: 'Enter Hotel Coral', rest: 'Take a room and rest', host: { id: 'coral-clerk', name: 'Pia, at the desk', talk: ['“Towels are by the pool. The pool is by the sea. The sea is by the bar. You’ll manage.”'], sprite: { gender: 'fem', age: 'young' } }, guests: [[4, 13], [19, 7]], looks: [[20, 10, 'Shells in a bowl, one for every guest who promised to come back.']] },
    { id: 'sab-oldinn', section: 'sab-hotel', door: [127, 93], look: 'inn', name: 'The Quiet Inn', label: 'Enter the Quiet Inn', rest: 'Take a room and rest', host: { id: 'inn-hanna', name: 'Hanna, the innkeeper', talk: ['“Three rooms, one soup, no noise. It has worked for sixty years.”', '“The big ones have golden domes. I have a cat. People come back for the cat.”'], sprite: { gender: 'fem', age: 'elder' } }, guests: [[5, 10]], looks: [[4, 13, 'A cat, asleep on the guest book. Nobody has signed in since Tuesday.']] },
    { id: 'sab-leaky', section: 'sab-auction', door: [73, 72], look: 'tavern', name: 'The Leaking Barrel', label: 'Enter the Leaking Barrel', host: { id: 'leaky-gus', name: 'Gus, behind the bar', talk: ['“We have rum, and we have other rum.”', '“That table in the corner isn’t free. It hasn’t been free since the fire.”'], sprite: { gender: 'masc', body: 'heavy' } }, guests: [[5, 7], [19, 7], [18, 10], [5, 13], [16, 13]], looks: [[20, 13, 'Somebody has carved a map into the table. The treasure is another beer.']] },
    { id: 'sab-die', section: 'sab-auction', door: [84, 72], look: 'den', name: 'The Loaded Die', label: 'Enter the Loaded Die', host: { id: 'die-vesper', name: 'Vesper, the dealer', talk: ['“Red, black, or home. Most people choose too late.”', '“The dice are honest. It’s the table that leans.”'], sprite: { gender: 'fem', age: 'adult' } }, guests: [[5, 10], [19, 13], [18, 7], [5, 7], [8, 8], [15, 9]], looks: [[4, 10, 'Five aces on the table, and nobody says a word.']] },
    { id: 'sab-stranded', section: 'sab-bar', door: [124, 61], look: 'tavern', name: 'The Stranded Inn', label: 'Enter the Stranded Inn', rest: 'Hang up a hammock and rest', host: { id: 'stranded-kit', name: 'Kit, first mate and waiter', talk: ['“Hammocks below, soup above. In a storm it’s the other way round.”'], sprite: { gender: 'masc', age: 'young' } }, guests: [[4, 13], [19, 10], [6, 7]], looks: [[20, 13, 'The logbook. Last entry: “Land.” Then, eleven years later: “Still land.”']] },
  ];

  // BOAT: the ship on the shore of Dawn Island that brings you here. false = nobody can reach Sabaody, and Dawn Island has no ship
  const BOAT = true;

  // Positions are always in tiles, inside their section.
  // PEOPLE  { id, name, section, x, y, talk, from, to }       from, to = story step in which they are there (Step 8)
  // FOES    { id, section, kind, x, y, area, from, to }       kind = a key of COMBAT.ENEMIES (Step 9)
  // TRIGGERS{ id, section, x, y, r, when, does }              zones that move a quest forward (Step 10)
  // DOORS   the same fields as PLACES.door in places.js: { id, from, to, at, x, y, w, h, walk, arrive, label, open, lock }   (Step 7)
  const TRIGGERS = [], F = (id, section, kind, x, y) => ({ id, section, kind, x, y });
  // the greybox has only enemies that already existed, to try the streets. The real ones come with Step 9
  const FOES = [F('shore-1', 'sab-shore', 'scamp', 85, 36), F('shore-2', 'sab-shore', 'scamp', 37, 34), F('shore-3', 'sab-shore', 'marine', 16, 23), F('shore-4', 'sab-shore', 'marine', 23, 42),
    F('tour-1', 'sab-tourist', 'scamp', 25, 26), F('tour-2', 'sab-tourist', 'marine', 48, 31), F('tour-3', 'sab-tourist', 'marine', 76, 48), F('tour-4', 'sab-tourist', 'scamp', 104, 48), F('tour-5', 'sab-tourist', 'scamp', 86, 19), F('tour-6', 'sab-tourist', 'marine', 60, 65), F('tour-7', 'sab-tourist', 'marine', 24, 56),
    // the shipyard: thieves among the crates, and worse ones on the breakers’ beach
    F('yard-1', 'sab-yard', 'rogue', 109, 74), F('yard-2', 'sab-yard', 'rogue', 124, 65), F('yard-3', 'sab-yard', 'rogue', 119, 92), F('yard-4', 'sab-yard', 'thug', 126, 93), F('yard-5', 'sab-yard', 'rogue', 112, 97), F('yard-6', 'sab-yard', 'rogue', 40, 38),
    // the park: pickpockets, and hunters who look at faces and not at the rides
    F('park-1', 'sab-park', 'scamp', 14, 23), F('park-2', 'sab-park', 'scamp', 34, 13), F('park-3', 'sab-park', 'hunter', 42, 35), F('park-4', 'sab-park', 'hunter', 34, 98), F('park-5', 'sab-park', 'scamp', 134, 80), F('park-6', 'sab-park', 'scamp', 110, 96), F('park-7', 'sab-park', 'rogue', 12, 86),
    // the waterside: the patrol of the garrison, and a few people who came over the lawless bridge
    F('town-1', 'sab-town', 'marine', 21, 28), F('town-2', 'sab-town', 'marine', 53, 30), F('town-3', 'sab-town', 'scamp', 128, 48), F('town-4', 'sab-town', 'scamp', 129, 63), F('town-5', 'sab-town', 'rogue', 50, 60), F('town-6', 'sab-town', 'scamp', 52, 95),
    // the hotels: nobody makes a noise here. Hunters who follow rich guests, thieves on the quiet paths
    F('hotel-1', 'sab-hotel', 'hunter', 60, 22), F('hotel-2', 'sab-hotel', 'scamp', 16, 40), F('hotel-3', 'sab-hotel', 'hunter', 38, 33), F('hotel-4', 'sab-hotel', 'scamp', 59, 88), F('hotel-5', 'sab-hotel', 'scamp', 106, 94),
    // the lawless groves. Nobody fights in the Quiet Grove
    F('auc-1', 'sab-auction', 'rogue', 14, 29), F('auc-2', 'sab-auction', 'scamp', 117, 29), F('auc-3', 'sab-auction', 'rogue', 127, 36), F('auc-4', 'sab-auction', 'thug', 24, 65), F('auc-5', 'sab-auction', 'rogue', 27, 61), F('auc-6', 'sab-auction', 'rogue', 113, 70), F('auc-7', 'sab-auction', 'hunter', 121, 60), F('auc-8', 'sab-auction', 'rogue', 120, 89), F('auc-9', 'sab-auction', 'thug', 34, 95), F('auc-10', 'sab-auction', 'rogue', 29, 99), F('auc-11', 'sab-auction', 'rogue', 40, 92), F('auc-12', 'sab-auction', 'hunter', 44, 60),
    F('bar-1', 'sab-bar', 'rogue', 64, 21), F('bar-2', 'sab-bar', 'thug', 84, 24), F('bar-3', 'sab-bar', 'rogue', 103, 25), F('bar-4', 'sab-bar', 'rogue', 114, 31), F('bar-5', 'sab-bar', 'hunter', 36, 17), F('bar-6', 'sab-bar', 'rogue', 110, 66), F('bar-7', 'sab-bar', 'rogue', 136, 67), F('bar-8', 'sab-bar', 'rogue', 130, 87), F('bar-9', 'sab-bar', 'thug', 24, 66), F('bar-10', 'sab-bar', 'hunter', 102, 92), F('bar-11', 'sab-bar', 'hunter', 82, 64),
    F('port-1', 'sab-port', 'scamp', 50, 25), F('port-2', 'sab-port', 'hunter', 96, 14), F('port-3', 'sab-port', 'scamp', 119, 28), F('port-4', 'sab-port', 'rogue', 52, 80), F('port-5', 'sab-port', 'thug', 30, 91), F('port-6', 'sab-port', 'rogue', 21, 90), F('port-7', 'sab-port', 'rogue', 124, 64), F('port-8', 'sab-port', 'thug', 131, 58), F('port-9', 'sab-port', 'rogue', 39, 64), F('port-10', 'sab-port', 'rogue', 33, 24), F('port-11', 'sab-port', 'hunter', 122, 92), F('port-12', 'sab-port', 'rogue', 66, 27),
    // Stage E: a rifleman and a medic beside two patrols each, and two elites far off the roads, for whoever goes looking
    F('tour-8', 'sab-tourist', 'gunner', 46, 24), F('tour-9', 'sab-tourist', 'medic', 74, 40), F('town-7', 'sab-town', 'gunner', 28, 28), F('town-8', 'sab-town', 'medic', 50, 24),
    F('hotel-6', 'sab-hotel', 'veteran', 8, 92), F('port-13', 'sab-port', 'enforcer', 92, 50)];
  const W = -Math.PI / 2, E = 0, X = Math.PI;
  // the size of every section, in tiles: its map is drawn on a board of this size, and its bridges leave from the edges of it
  const SIZE = { 'sab-shore': [112, 72], 'sab-tourist': [120, 80], 'sab-road': [84, 58], 'sab-grove13': [124, 112], 'sab-yard': [150, 112], 'sab-park': [150, 104], 'sab-town': [150, 104], 'sab-hotel': [150, 104], 'sab-auction': [150, 108], 'sab-bar': [150, 108], 'sab-port': [150, 108] };
  // one end of a bridge: the last tile of the map on that side is the door, and whoever comes over it stands a few steps inside
  const bridge = (id, from, side, p, at, to, n) => { const [w, h] = SIZE[from], v = side === 'n' || side === 's'; return { id, from, to, at, walk: true, label: '', x: v ? p : side === 'w' ? 0 : w - 1, y: v ? (side === 'n' ? 0 : h - 1) : p, w: v ? n + 1 : 1, h: v ? 1 : n + 1, arrive: { x: v ? p : side === 'w' ? 5 : w - 6, y: v ? (side === 'n' ? 5 : h - 6) : p, face: { n: -W, s: W, w: E, e: X }[side] } }; };
  const DOORS = [
    { id: 'dawn-ship', from: 'dawn', to: 'sab-shore', at: 'shore-ship', x: 14, y: 33.5, arrive: { x: 15.4, y: 33.5, face: E }, label: 'Sail to Sabaody Archipelago', look: 'boat' },
    { id: 'shore-ship', from: 'sab-shore', to: 'dawn', at: 'dawn-ship', x: 75, y: 65, arrive: { x: 75, y: 63.4, face: W }, label: 'Sail back to Dawn Island', look: 'plank' },
    { id: 'shore-tourist', from: 'sab-shore', to: 'sab-tourist', at: 'tourist-shore', x: 0, y: 32, w: 1, h: 6, walk: true, label: '', arrive: { x: 4, y: 32, face: E } },
    { id: 'tourist-shore', from: 'sab-tourist', to: 'sab-shore', at: 'shore-tourist', x: 119, y: 39.5, w: 1, h: 7, walk: true, label: '', arrive: { x: 115, y: 39.5, face: X } },
    // over the southern bridge to grove 50, and from there north into grove 13
    { id: 'tourist-road', from: 'sab-tourist', to: 'sab-road', at: 'road-tourist', x: 59.5, y: 79, w: 7, h: 1, walk: true, label: '', arrive: { x: 59.5, y: 75, face: W } }, { id: 'road-tourist', from: 'sab-road', to: 'sab-tourist', at: 'tourist-road', x: 63.5, y: 0, w: 7, h: 1, walk: true, label: '', arrive: { x: 63.5, y: 4, face: -W } },
    { id: 'road-grove13', from: 'sab-road', to: 'sab-grove13', at: 'grove13-road', x: 19.5, y: 0, w: 7, h: 1, walk: true, label: '', arrive: { x: 19.5, y: 4, face: -W } }, { id: 'grove13-road', from: 'sab-grove13', to: 'sab-road', at: 'road-grove13', x: 61.5, y: 111, w: 7, h: 1, walk: true, label: '', arrive: { x: 61.5, y: 107, face: W } },
    // the bridges of the great expansion: two doors from one line. [id here, section, side, where along that side, id there, section, side, where along that side, width]. The size of each section is in SIZE
    ...[
      ['tourist-park', 'sab-tourist', 'w', 39.5, 'park-tourist', 'sab-park', 'e', 67.5, 6],
      ['road-yard', 'sab-road', 's', 41.5, 'yard-road', 'sab-yard', 'n', 61.5, 6],
      ['yard-town', 'sab-yard', 's', 61.5, 'town-yard', 'sab-town', 'n', 103.5, 6],
      ['town-hotel', 'sab-town', 'w', 66.5, 'hotel-town', 'sab-hotel', 'e', 82.5, 6],
      // into the lawless groves, and out of them
      ['grove13-bar', 'sab-grove13', 'w', 54.5, 'bar-grove13', 'sab-bar', 'e', 44.5, 4], ['park-bar', 'sab-park', 's', 76.5, 'bar-park', 'sab-bar', 'n', 74.5, 5], ['bar-auction', 'sab-bar', 's', 70.5, 'auction-bar', 'sab-auction', 'n', 60.5, 5], ['bar-port', 'sab-bar', 'w', 32.5, 'port-bar', 'sab-port', 'e', 76.5, 5], ['bar-hotel', 'sab-bar', 'w', 76.5, 'hotel-bar', 'sab-hotel', 'e', 26, 5],
      ['yard-auction', 'sab-yard', 'w', 53.5, 'auction-yard', 'sab-auction', 'e', 50.5, 5], ['auction-town', 'sab-auction', 's', 100.5, 'town-auction', 'sab-town', 'n', 37.5, 5], ['auction-hotel', 'sab-auction', 'w', 62.5, 'hotel-auction', 'sab-hotel', 'e', 56, 5],
      ['park-port', 'sab-park', 'w', 54, 'port-park', 'sab-port', 'e', 30.5, 5], ['port-hotel', 'sab-port', 's', 90.5, 'hotel-port', 'sab-hotel', 'n', 50, 5],
    ].flatMap(([a, A, sa, pa, b, B, sb, pb, n]) => [bridge(a, A, sa, pa, b, B, n), bridge(b, B, sb, pb, a, A, n)]),
  ];

  // the 79 groves, built from the tables above: { n, district, section, landmark }
  const inside = (list, n) => list.some(([a, b]) => n >= a && n <= b);
  const GROVES = Array.from({ length: 79 }, (_, i) => {
    const n = i + 1, of = (T, ok) => Object.keys(T).find((k) => ok(T[k])) || null;
    return { n, district: of(DISTRICTS, (d) => n >= d.from && n <= d.to), section: of(SECTIONS, (s) => inside(s.groves, n)), landmark: LANDMARKS[n] || null };
  });
  const grove = (n) => GROVES[n - 1] || null;

  return { SIZE, BOAT, CHART, BRIDGES, rounds, spot, kind, DISTRICTS, LANDMARKS, SECTIONS, PEOPLE, FOES, TRIGGERS, DOORS, SHOPS, INNS, GROVES, grove };
})();
