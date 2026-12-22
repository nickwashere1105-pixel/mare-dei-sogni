// Sabaody Archipelago: the facts of the island. Its shapes are in sabaody.js. Check it with: node tools/check_sabaody.js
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
    'sab-shore': { name: 'Arrival Shore', district: 'tourist', groves: [[41, 42]], links: ['sab-tourist'], first: true },
    'sab-tourist': { name: 'Tourist District', district: 'tourist', groves: [[40, 40], [43, 49]], links: ['sab-shore', 'sab-bar', 'sab-park', 'sab-yard'], first: true },
    'sab-bar': { name: 'Lawless groves: around the bar', district: 'lawless', groves: [[8, 21]], links: ['sab-tourist', 'sab-auction', 'sab-port'], first: true },
    'sab-auction': { name: 'Lawless groves: the auction house', district: 'lawless', groves: [[1, 7]], links: ['sab-bar', 'sab-port'], first: true },
    'sab-port': { name: 'Lawless groves: the port', district: 'lawless', groves: [[22, 29]], links: ['sab-bar', 'sab-auction', 'sab-park'], first: false },
    'sab-park': { name: 'Sabaody Park', district: 'amusement', groves: [[30, 39]], links: ['sab-tourist', 'sab-port', 'sab-hotel'], first: true },
    'sab-yard': { name: 'Shipyard and coating docks', district: 'shipyard', groves: [[50, 59]], links: ['sab-tourist', 'sab-marine'], first: true },
    'sab-marine': { name: 'Marine district', district: 'marine', groves: [[60, 69]], links: ['sab-yard', 'sab-hotel'], first: true },
    'sab-hotel': { name: 'Hotel town', district: 'hotel', groves: [[70, 79]], links: ['sab-park', 'sab-marine'], first: false },
  };

  // BOAT: the ship on the shore of Dawn Island that brings you here. false = nobody can reach Sabaody, and Dawn Island has no ship
  const BOAT = true;

  // Positions are always in tiles, inside their section.
  // PEOPLE  { id, name, section, x, y, talk, from, to }       from, to = story step in which they are there (Step 8)
  // FOES    { id, section, kind, x, y, area, from, to }       kind = a key of COMBAT.ENEMIES (Step 9)
  // TRIGGERS{ id, section, x, y, r, when, does }              zones that move a quest forward (Step 10)
  // DOORS   the same fields as PLACES.door in places.js: { id, from, to, at, x, y, w, h, walk, arrive, label, open, lock }   (Step 7)
  const PEOPLE = [], TRIGGERS = [], F = (id, section, kind, x, y) => ({ id, section, kind, x, y });
  // the greybox has only enemies that already existed, to try the streets. The real ones come with Step 9
  const FOES = [F('shore-1', 'sab-shore', 'scamp', 26, 36), F('shore-2', 'sab-shore', 'scamp', 74, 34), F('shore-3', 'sab-shore', 'marine', 95, 23), F('shore-4', 'sab-shore', 'marine', 88, 42),
    F('tour-1', 'sab-tourist', 'scamp', 25, 26), F('tour-2', 'sab-tourist', 'marine', 48, 31), F('tour-3', 'sab-tourist', 'marine', 76, 48), F('tour-4', 'sab-tourist', 'scamp', 104, 48), F('tour-5', 'sab-tourist', 'scamp', 86, 19), F('tour-6', 'sab-tourist', 'marine', 60, 65), F('tour-7', 'sab-tourist', 'marine', 24, 56)];
  const W = -Math.PI / 2, E = 0, X = Math.PI, away = (id, to, x, y, w, h, arrive) => ({ id, from: 'sab-tourist', to, at: null, x, y, w, h, walk: true, label: '', open: false, arrive });
  const DOORS = [
    { id: 'dawn-ship', from: 'dawn', to: 'sab-shore', at: 'shore-ship', x: 14, y: 33.5, arrive: { x: 15.4, y: 33.5, face: E }, label: 'Sail to Sabaody Archipelago', look: 'boat' },
    { id: 'shore-ship', from: 'sab-shore', to: 'dawn', at: 'dawn-ship', x: 36, y: 65, arrive: { x: 36, y: 63.4, face: W }, label: 'Sail back to Dawn Island', look: 'plank' },
    { id: 'shore-tourist', from: 'sab-shore', to: 'sab-tourist', at: 'tourist-shore', x: 111, y: 32, w: 1, h: 6, walk: true, label: '', arrive: { x: 107, y: 32, face: X } },
    { id: 'tourist-shore', from: 'sab-tourist', to: 'sab-shore', at: 'shore-tourist', x: 0, y: 39.5, w: 1, h: 7, walk: true, label: '', arrive: { x: 4, y: 39.5, face: E } },
    // the other bridges of the master map. They open when their section exists: write the door on the other side, its id in `at`, and take away `open: false`
    away('tourist-yard', 'sab-yard', 59.5, 0, 7, 1, { x: 59.5, y: 5, face: Math.PI / 2 }), away('tourist-bar', 'sab-bar', 59.5, 79, 7, 1, { x: 59.5, y: 74, face: W }), away('tourist-park', 'sab-park', 119, 39.5, 1, 7, { x: 114, y: 39.5, face: X }),
  ];

  // the 79 groves, built from the tables above: { n, district, section, landmark }
  const inside = (list, n) => list.some(([a, b]) => n >= a && n <= b);
  const GROVES = Array.from({ length: 79 }, (_, i) => {
    const n = i + 1, of = (T, ok) => Object.keys(T).find((k) => ok(T[k])) || null;
    return { n, district: of(DISTRICTS, (d) => n >= d.from && n <= d.to), section: of(SECTIONS, (s) => inside(s.groves, n)), landmark: LANDMARKS[n] || null };
  });
  const grove = (n) => GROVES[n - 1] || null;

  return { BOAT, DISTRICTS, LANDMARKS, SECTIONS, PEOPLE, FOES, TRIGGERS, DOORS, GROVES, grove };
})();
