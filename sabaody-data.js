// Sabaody Archipelago: the planning data of the island. Step 1 of the roadmap: only facts and a proposed division, no scenery.
// game.html does NOT load this file yet, so nothing in the game changes. Check it with: node tools/check_sabaody.js
'use strict';
window.SABAODY = (() => {
  // DISTRICTS: from, to = first and last grove. mood = what the place must say without a label (Step 5)
  const DISTRICTS = {
    lawless: { name: 'Lawless District', from: 1, to: 29, mood: 'dangerous, crowded, unpredictable' },
    amusement: { name: 'Amusement District', from: 30, to: 39, mood: 'colourful, cheerful, with a dangerous reputation behind it' },
    tourist: { name: 'Tourist District', from: 40, to: 49, mood: 'lively, commercial' },
    shipyard: { name: 'Shipping and Shipyard District', from: 50, to: 59, mood: 'busy, industrial' },
    marine: { name: 'Marine District', from: 60, to: 69, mood: 'orderly, fortified, intimidating' },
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

  // SECTIONS (draft, Step 2 decides): the maps you really walk on, one loaded at a time. Every grove belongs to exactly one.
  // links = where its bridges go · first: true = needed by the main route of the roadmap
  // A grove that deserves its own scene later: take it out of its range, give it a new section, and link the two.
  const SECTIONS = {
    'sab-shore': { name: 'Arrival shore', district: 'tourist', groves: [[41, 42]], links: ['sab-tourist'], first: true },
    'sab-tourist': { name: 'Tourist streets', district: 'tourist', groves: [[40, 40], [43, 49]], links: ['sab-shore', 'sab-bar', 'sab-park', 'sab-yard'], first: true },
    'sab-bar': { name: 'Lawless groves: around the bar', district: 'lawless', groves: [[8, 21]], links: ['sab-tourist', 'sab-auction', 'sab-port'], first: true },
    'sab-auction': { name: 'Lawless groves: the auction house', district: 'lawless', groves: [[1, 7]], links: ['sab-bar', 'sab-port'], first: true },
    'sab-port': { name: 'Lawless groves: the port', district: 'lawless', groves: [[22, 29]], links: ['sab-bar', 'sab-auction', 'sab-park'], first: false },
    'sab-park': { name: 'Sabaody Park', district: 'amusement', groves: [[30, 39]], links: ['sab-tourist', 'sab-port', 'sab-hotel'], first: true },
    'sab-yard': { name: 'Shipyard and coating docks', district: 'shipyard', groves: [[50, 59]], links: ['sab-tourist', 'sab-marine'], first: true },
    'sab-marine': { name: 'Marine district', district: 'marine', groves: [[60, 69]], links: ['sab-yard', 'sab-hotel'], first: true },
    'sab-hotel': { name: 'Hotel town', district: 'hotel', groves: [[70, 79]], links: ['sab-park', 'sab-marine'], first: false },
  };

  // Filled in later steps. Positions are always in tiles, inside their section.
  // PEOPLE  { id, name, section, x, y, talk, from, to }       from, to = story step in which they are there (Step 8)
  // FOES    { id, section, kind, x, y, area, from, to }       kind = a key of COMBAT.ENEMIES (Step 9)
  // TRIGGERS{ id, section, x, y, r, when, does }              zones that move a quest forward (Step 10)
  // DOORS   the same fields as PLACES.door in places.js: { id, from, to, at, x, y, w, h, walk, arrive, label, open, lock }   (Step 7)
  const PEOPLE = [], FOES = [], TRIGGERS = [], DOORS = [];

  // the 79 groves, built from the tables above: { n, district, section, landmark }
  const inside = (list, n) => list.some(([a, b]) => n >= a && n <= b);
  const GROVES = Array.from({ length: 79 }, (_, i) => {
    const n = i + 1, of = (T, ok) => Object.keys(T).find((k) => ok(T[k])) || null;
    return { n, district: of(DISTRICTS, (d) => n >= d.from && n <= d.to), section: of(SECTIONS, (s) => inside(s.groves, n)), landmark: LANDMARKS[n] || null };
  });
  const grove = (n) => GROVES[n - 1] || null;

  return { DISTRICTS, LANDMARKS, SECTIONS, PEOPLE, FOES, TRIGGERS, DOORS, GROVES, grove };
})();
