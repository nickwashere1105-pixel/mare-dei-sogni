// loads the game's data and places the way game.html does, without a browser: for the check_*.js tools
'use strict';
global.window = global; for (const f of ['combat-data', 'fruits', ...require('fs').readdirSync(__dirname + '/..').filter((f) => /^fruit-[\w-]+\.js$/.test(f)).map((f) => f.slice(0, -3)).sort(), 'places']) require(`../${f}.js`); global.PLACES = window.PLACES; global.COMBAT = window.COMBAT; const { T } = PLACES;
// a stand-in for Dawn Island, whose real map is built inside game.js: here only its doors matter
PLACES.add({ id: 'dawn', name: 'Dawn Island', make: () => ({ w: 90, h: 60, tiles: new Uint8Array(5400).fill(T.GRASS), spawn: { x: 480, y: 496 } }) });
const get = (f, k) => { require(`../${f}.js`); if (k) global[k] = window[k]; };
get('places-test'); get('nav', 'NAV'); get('sabaody-data', 'SABAODY'); get('items', 'ITEMS'); get('shops', 'SHOPS'); get('sabaody-art', 'SABAODYART'); get('sabaody-parts', 'SABPARTS'); get('quest2-art');
// the ship of the crew: its plan, its record as on the first day, its places
global.PX = global.PX || { ICONS: {} }; global.NET = { isHost: false }; global.addEventListener = global.addEventListener || (() => {});
for (const f of ['materials', 'kitchen', 'ship-data', 'ship-furniture', 'ship-pieces', 'ship-plan', 'ship-core', 'ship', 'ship-side', 'ship-rooms', 'ship-deck', 'ship-berth', 'ship-voyage']) get(f); CREWSHIP.begin({ pid: 'aaaaaaaaaa', name: 'Ada' });
// the treasures put their chests, crates and hidden doors into every place
for (const f of ['treasure-data', 'treasure-core', 'treasure', 'treasure-art', 'treasure-maps']) get(f); TREASURE.begin({ pid: 'aaaaaaaaaa', name: 'Ada' });
get('rooms', 'ROOMS'); get('casino-rules'); get('casino'); get('sabaody', 'SABAODYMAP'); get('arena', 'ENCOUNTER'); for (const f of ['port', 'grove13', 'cove']) get(f); get('sabaody-kit', 'SABKIT');
for (const f of ['sab-yard', 'sab-park', 'sab-town', 'sab-hotel', 'sab-lawless']) get(f); get('treasure-dens'); get('story-data'); get('story-places'); get('quest2-interior'); get('quest2-places'); get('quest2-under'); // the sections of the great expansion, one file each; the rooms of the two quests
