// Mare dei Sogni: the ship of the crew, in words and numbers. Everything that can be adjusted or added is in this file: upgrades, looks, rooms, furniture, recipes, rules, contracts.
// Nothing here draws or decides: ship-core.js applies the rules, ship-side.js, ship-deck.js, ship-rooms.js and ship-furniture.js paint, ship-ui.js shows, ship.js ties it to the game.
// A cost is written as 'plank 24 nails 20': item ids of materials.js and how many. need = { up: { hull: 1 }, level: 3, flag: 'admiral' }: what must be true first.
'use strict';
window.SHIP = (() => {
  const K = (s) => { const a = String(s || '').trim().split(/\s+/).filter(Boolean), o = {}; for (let i = 0; i < a.length; i += 2) o[a[i]] = +a[i + 1]; return o; };

  // ================= colours =================
  // every paint, cloth and light of the ship comes from here
  const PAINTS = { white: ['White', '#eef2f6'], cream: ['Cream', '#f4e8cf'], sand: ['Sand', '#dcc296'], gold: ['Gold', '#eebd4c'], orange: ['Orange', '#e8904a'], red: ['Red', '#d8484a'], wine: ['Wine', '#8f3450'], pink: ['Pink', '#f0a4ba'], violet: ['Violet', '#8a5aa8'], night: ['Night', '#3a4470'], blue: ['Blue', '#4a7fd0'], sky: ['Sky', '#8ec6ee'], teal: ['Teal', '#3fa8a0'], mint: ['Mint', '#9adcc4'], green: ['Green', '#62ac4c'], forest: ['Forest', '#2f6a4c'], brown: ['Brown', '#7c4c36'], grey: ['Grey', '#8a94a6'], black: ['Black', '#3a3444'] };
  const WOODS = { oak: ['Oak', '#b9804e'], pine: ['Pine', '#dcae70'], cherry: ['Cherry', '#aa5a42'], walnut: ['Walnut', '#80503c'], ash: ['Grey ash', '#b8ac9e'], mangrove: ['Pale mangrove', '#a4cdbc'], ebony: ['Ebony', '#54424c'], adam: ['Adam Wood', '#ecd9b0'] };
  const LIGHTS = { amber: ['Amber', '255,196,110'], white: ['White', '255,244,214'], sea: ['Sea green', '140,240,214'], rose: ['Rose', '255,170,190'], violet: ['Violet', '196,170,255'] };

  // ================= upgrades: what makes the ship better =================
  // tiers[0] is what the ship has from the first day. gives = numbers read by stats() in ship-core.js; does = what the player reads
  const UPGRADES = {
    hull: { name: 'Hull', icon: 'wood', tiers: [
      { name: 'Basic Hull', desc: 'Honest oak on honest ribs.', does: ['Condition up to 100'], gives: { cond: 100, wear: 1 } },
      { name: 'Reinforced Hull', desc: 'Iron straps around the ribs and a second skin of planks at the waterline.', cost: K('driftwood 40 plank 30 ironingot 14 nails 60 pitch 12'), does: ['Condition up to 150', 'The sea wears it down 20% less', 'New: the empty room on the living deck can be built'], gives: { cond: 150, wear: .8 } },
      { name: 'Advanced Hull', desc: 'Steel along the bow and the keel, Abyss Hide between the planks.', cost: K('plank 60 steelplate 24 bronzefit 16 nails 90 pitch 24 skhide 4'), does: ['Condition up to 220', 'The sea wears it down 40% less', 'New: the empty hold on the lower deck can be built'], gives: { cond: 220, wear: .6 } },
      { name: 'Adam-Reinforced Hull', desc: 'A keel beam and ribs of Treasure Tree Adam. It is not indestructible, and whoever sold it to you said so twice.', cost: K('adambeam 1 adamplank 6 steelplate 30 nails 120 pitch 40'), does: ['Condition up to 320', 'The sea wears it down 60% less', 'New: legendary figureheads can be mounted'], gives: { cond: 320, wear: .4 } } ] },
    sails: { name: 'Sails and Rigging', icon: 'm_cloth', tiers: [
      { name: 'Basic Sails', desc: 'Two square sails, patched and proud.', does: ['A crossing takes about 60 seconds'], gives: { knots: 8 } },
      { name: 'Reinforced Sails', desc: 'Double seams, new ropes and a jib at the bow.', cost: K('sailcloth 30 rope 24 plank 12 nails 20'), does: ['Crossings 20% shorter', 'New on the ship: the jib'], gives: { knots: 10 } },
      { name: 'Advanced Sail System', desc: 'Topsails, and blocks of bronze that let two pirates do the work of six.', cost: K('sailcloth 50 rope 40 leather 12 bronzefit 12 copper 8'), does: ['Crossings 35% shorter', 'New on the ship: topsails', 'New: special cuts of sail'], gives: { knots: 12.5 } },
      { name: 'High-Performance Sails', desc: 'Abyss Hide in the seams, yards of Adam Wood. They catch winds that other ships only hear about.', cost: K('sailcloth 80 rope 60 bronzefit 20 skhide 8 adamplank 3'), does: ['Crossings 50% shorter', 'New on the ship: the great sail spreads wider'], gives: { knots: 16 } } ] },
    storage: { name: 'Storage', icon: 'chest', tiers: [
      { name: 'Basic Storage', desc: 'A chest each, and shelves for the crew.', does: ['24 places in every private chest', 'Up to 250 of each thing in the crew hold'], gives: { slots: 24, hold: 250 } },
      { name: 'Expanded Storage', desc: 'Shelves up to the ceiling, and a floor that no longer complains.', cost: K('plank 40 nails 40 ironingot 8 rope 10'), does: ['40 places in every private chest', 'Up to 500 of each thing in the crew hold'], gives: { slots: 40, hold: 500 } },
      { name: 'Advanced Cargo Hold', desc: 'Racks, pulleys and a crane on the deck.', cost: K('plank 70 steelplate 10 bronzefit 10 rope 20'), does: ['60 places in every private chest', 'Up to 999 of each thing in the crew hold', 'New: with the cargo crane, supplies can be handed over at the quay, without going aboard'], gives: { slots: 60, hold: 999, crane: 1 } },
      { name: 'Specialised Material Storage', desc: 'Dry rooms, cold rooms, and a cabinet of Wapometal that closes by itself.', cost: K('plank 60 steelplate 20 glass 12 bronzefit 16 wapometal 1'), does: ['90 places in every private chest', 'Up to 2,500 of each thing in the crew hold', 'New: when you craft, your bag, your chest and the hold count together'], gives: { slots: 90, hold: 2500, crane: 1, join: 1 } } ] },
    infirmary: { name: 'Infirmary', icon: 'medkit', tiers: [
      { name: 'Basic Medical Room', desc: 'A clean bed and a cabinet that locks.', does: ['Rest: health, stamina and healing flasks are full again', 'Poison and other troubles pass'], gives: { flasks: 0 } },
      { name: 'Expanded Medical Room', desc: 'A second bed, a lamp, a sink with real water.', cost: K('plank 16 sailcloth 16 glass 10 copper 6 herbs 10'), does: ['You leave with one healing flask more than you can usually carry', 'New: remedies can be prepared at the cabinet'], gives: { flasks: 1, meds: 1 } },
      { name: 'Advanced Medical Equipment', desc: 'Instruments of Drum Island, and somebody’s signature on every drawer.', cost: K('glass 20 steelplate 8 copper 14 bronzefit 10 herbs 20 skbone 2'), does: ['You leave with two healing flasks more', 'New: “Good hands”, you take 5% less damage for 20 minutes after a rest', 'New: better remedies at the cabinet'], gives: { flasks: 2, meds: 2, care: 1 } } ] },
    workshop: { name: 'Workshop', icon: 'repair', tiers: [
      { name: 'Basic Workshop', desc: 'A bench, a vice, a hammer that somebody will have to find first.', does: ['Refine wood, iron and bronze', 'Simple gear', 'Weapons up to +2'], gives: { work: 0, plus: 2 } },
      { name: 'Improved Workshop', desc: 'A real forge, with a real chimney.', cost: K('ironingot 16 steelplate 6 plank 24 nails 30'), does: ['New: steel', 'Better gear', 'Weapons up to +3'], gives: { work: 1, plus: 3 } },
      { name: 'Advanced Shipwright Workshop', desc: 'Saws for Adam Wood, moulds, a lathe that does not wander off.', cost: K('steelplate 20 bronzefit 14 copper 12 leather 8 skbone 3'), does: ['New: Adam Wood planks and beams', 'New: gear made of Abyss Scales and Fangs', 'Weapons up to +5'], gives: { work: 2, plus: 5 } },
      { name: 'Experimental Engineering Workshop', desc: 'Sparks of the wrong colour, and a note on the door: “Knock, then count to ten”.', cost: K('steelplate 30 copper 30 glass 10 wapometal 2'), does: ['New: Wapometal components for the engine and the guns', 'Weapons up to +6'], gives: { work: 3, plus: 6 } } ] },
    nav: { name: 'Navigation', icon: 'compass', tiers: [
      { name: 'Basic Navigation Equipment', desc: 'A compass, a map and an opinion.', does: ['The chart shows every place your crew has seen, and who is there', 'The ship can sail to the harbours it knows'], gives: { chart: 0 } },
      { name: 'Improved Log Pose Equipment', desc: 'A stand that keeps three needles still, whatever the sea does.', cost: K('glass 8 bronzefit 10 copper 8 plank 8'), does: ['New: the chart marks where each material can be found, and what is ready for you', 'New: cruises in the waters around the archipelago'], gives: { chart: 1 } },
      { name: 'Advanced Navigation Systems', desc: 'Currents, winds and the habits of large animals, all on one table.', cost: K('glass 16 bronzefit 16 copper 16 leather 6 skbone 2'), does: ['New: the chart shows when the shops you know get new goods'], gives: { chart: 2 } },
      { name: 'Dial-Based Navigation', desc: 'Breath, Flash and Tone Dials, set into the table: it feels the wind, lights the reefs and calls them by name.', cost: K('dial_breath 1 dial_flash 1 dial_tone 1 bronzefit 20 glass 20'), need: { sky: 1 }, does: ['It needs Dials, and they only come from Skypiea'], gives: { chart: 3 } } ] },
    weapons: { name: 'Weapon Systems', icon: 'bomb', tiers: [
      { name: 'Basic Cannons', desc: 'Two on each side. Older than most of the crew.', does: ['4 cannons', 'Power 100'], gives: { guns: 2, power: 100 } },
      { name: 'Reinforced Cannons', desc: 'New carriages, new barrels, and cotton for the ears.', cost: K('ironingot 24 steelplate 6 driftwood 10 nails 20'), does: ['6 cannons', 'Power 150'], gives: { guns: 3, power: 150 } },
      { name: 'Advanced Naval Weaponry', desc: 'Rifled barrels, and a harpoon at the bow with a rope as long as a street.', cost: K('steelplate 30 bronzefit 16 rope 16 skbone 2'), does: ['Power 220', 'New: the harpoon at the bow'], gives: { guns: 3, power: 220, harpoon: 1 } },
      { name: 'Specialised Mechanical Weapon Systems', desc: 'Carriages of Wapometal that turn by themselves toward whatever is biggest.', cost: K('steelplate 40 copper 20 wapometal 3 seaprism 1'), does: ['8 cannons', 'Power 320', 'New: the cannons reload in half the time'], gives: { guns: 4, power: 320, harpoon: 1, quick: 1 } } ] },
    engine: { name: 'Mechanical Systems', icon: 'gear', tiers: [
      { name: 'Basic Engine and Equipment', desc: 'A pump, a boiler for hot water, a capstan that four pirates can turn.', does: ['Room for 10 bottles of Cola'], gives: { tank: 10, burn: 0 } },
      { name: 'Improved Mechanical Systems', desc: 'Copper pipes, a steam capstan, light in every corridor.', cost: K('ironingot 14 copper 16 bronzefit 10 nails 20'), does: ['Room for 20 bottles of Cola', 'New: the steam capstan. The ship leaves at once, and wears down 10% less'], gives: { tank: 20, burn: 0, ease: .9 } },
      { name: 'Advanced Cola-Powered Systems', desc: 'Two paddle wheels and an engine that drinks. It burps, too.', cost: K('steelplate 20 copper 30 bronzefit 20 glass 6 stamtonic 10'), does: ['Room for 40 bottles of Cola', 'New: the Cola engine. 4 bottles, and a crossing takes half the time', 'New on the ship: paddle wheels'], gives: { tank: 40, burn: 4, ease: .9, paddle: 1 } },
      { name: 'Specialised Wapometal Components', desc: 'Pistons that bend and come back, paddles that fold away when the wind is good.', cost: K('steelplate 24 copper 20 wapometal 4'), does: ['Room for 60 bottles of Cola', 'The Cola engine needs 2 bottles instead of 4', 'New: the paddles fold into the hull when the engine sleeps'], gives: { tank: 60, burn: 2, ease: .85, paddle: 1, fold: 1 } } ] },
  };

  // ================= the look: every choice you can make outside =================
  // slot → { cat, name, cost: what any new choice costs, opts: { id: [name, extra cost, need] } }. The first one is on the ship from the start. What has been paid once can be put back whenever you like
  const paints = (first, rare = 'bronzefit 10') => Object.fromEntries([first, ...Object.keys(PAINTS).filter((k) => k !== first)].map((k) => [k, [PAINTS[k][0], k === 'gold' ? rare : '']])), woods = (n = 1) => Object.fromEntries(Object.entries(WOODS).map(([k, v]) => [k, [v[0], k === 'adam' ? `adamplank ${n * 2}` : ['ebony', 'mangrove'].includes(k) ? `resin ${2 * n}` : '']])), lights = () => Object.fromEntries(Object.entries(LIGHTS).map(([k, v]) => [k, [v[0]]]));
  const CATS = { hull: 'Hull', sails: 'Sails', emblem: 'Emblem', masts: 'Masts and ropes', figure: 'Figurehead', flag: 'Flag', deck: 'Deck', guns: 'Weapons', extra: 'Extras' };
  const LOOK = {
    frame: { cat: 'hull', short: 'Shape', name: 'Shape of the hull', cost: 'plank 40 nails 40 pitch 8', opts: { caravel: ['Caravel'], galleon: ['Galleon'], longship: ['Longship'], raider: ['Raider'], tub: ['Round belly'] } },
    wood: { cat: 'hull', short: 'Wood', name: 'Wood of the hull', cost: 'plank 24 nails 20', opts: woods(2) },
    paint: { cat: 'hull', short: 'Paint', name: 'Paint of the hull', cost: 'pitch 12', opts: { none: ['Bare wood'], ...paints('blue') } },
    band: { cat: 'hull', short: 'Stripe', name: 'Colour of the long stripe', cost: 'pitch 5', opts: paints('cream', 'bronzefit 6') },
    trim: { cat: 'hull', short: 'Mouldings', name: 'Mouldings', cost: 'bronzefit 6 nails 8', opts: { wood: ['Carved wood'], bronze: ['Polished bronze', 'bronzefit 6'], iron: ['Black iron', 'ironingot 6'], white: ['White paint', 'pitch 4'], gold: ['Gold leaf', 'bronzefit 14 copper 6'], wine: ['Dark red paint', 'pitch 4'] } },
    planks: { cat: 'hull', short: 'Planks', name: 'Planking', cost: 'plank 20 nails 24', opts: { smooth: ['Smooth planks'], lapped: ['Overlapping planks'], short: ['Short planks, like bricks'], riveted: ['Riveted planks', 'nails 30'] } },
    deco: { cat: 'hull', short: 'Carving', name: 'Decoration of the hull', cost: 'plank 6 pitch 4', opts: { none: ['None'], waves: ['Carved waves'], stars: ['A row of stars', 'bronzefit 4'], scales: ['Painted scales'], moons: ['Phases of the moon', 'bronzefit 4'], rope: ['Carved rope', 'rope 6'], vines: ['Climbing leaves'], checks: ['Checks'] } },
    armour: { cat: 'hull', short: 'Armour', name: 'Reinforcement', cost: 'ironingot 8 nails 16', need: { up: { hull: 1 } }, opts: { straps: ['Iron straps'], belt: ['A belt of steel', 'steelplate 6'], studs: ['Bronze studs', 'bronzefit 8'], scale: ['Abyss scales', 'skscale 6'] } },
    special: { cat: 'hull', short: 'Special', name: 'Special component', cost: 'steelplate 4 bronzefit 6', opts: { none: ['None'], fins: ['Side fins', 'skhide 3'], ports: ['Oar ports'], plating: ['Sea-Prism plate at the bow', 'seaprism 1', { up: { hull: 2 } }], keel: ['Glowing keel line', 'resin 8 glass 4'] } },
    windows: { cat: 'hull', short: 'Windows', name: 'Windows', cost: 'glass 6 bronzefit 4', opts: { round: ['Round portholes'], square: ['Square panes'], arch: ['Arched windows'], star: ['Star-shaped portholes', 'bronzefit 4'] } },
    glow: { cat: 'hull', short: 'Glow', name: 'Light in the windows', cost: 'glass 3 copper 2', opts: lights() },
    bow: { cat: 'hull', short: 'Bow', name: 'Bow', cost: 'driftwood 10 nails 12', opts: { plain: ['Plain bow'], ram: ['Iron ram', 'ironingot 12'], prow: ['Steel edge', 'steelplate 8'], fang: ['Abyss fangs', 'skfang 2'] } },
    stern: { cat: 'hull', short: 'Stern', name: 'Stern', cost: 'plank 14 nails 12', opts: { plain: ['Plain stern'], gallery: ['Carved gallery', 'plank 10'], crescent: ['Crescent moon', 'bronzefit 10'], tower: ['Lantern tower', 'glass 6 ironingot 4'], castle: ['Stern castle', 'plank 20 glass 4'], curl: ['Curled tail', 'plank 12'], tail: ['Beast tail', 'plank 12 bronzefit 4'] } },

    shape: { cat: 'sails', short: 'Cut', name: 'Cut of the sails', cost: 'sailcloth 24 rope 8', opts: { square: ['Square'], full: ['Full-bellied'], swallow: ['Swallowtail'], batten: ['Battened, like a fan', 'plank 6', { up: { sails: 2 } }], scallop: ['Scalloped edge', 'sailcloth 6', { up: { sails: 2 } }], billow: ['Great billow'], ragged: ['Ragged'], furled: ['Furled on the yards'] } },
    sail: { cat: 'sails', short: 'Colour', name: 'Colour of the sails', cost: 'sailcloth 10 pitch 2', opts: paints('cream', 'bronzefit 8') },
    sail2: { cat: 'sails', short: '2nd colour', name: 'Second colour', cost: 'sailcloth 5', opts: paints('teal', 'bronzefit 5') },
    pattern: { cat: 'sails', short: 'Pattern', name: 'Pattern of the sails', cost: 'sailcloth 8', opts: { plain: ['Plain'], stripes: ['Vertical stripes'], bands: ['Horizontal bands'], hem: ['A coloured hem'], checks: ['Checks'], rays: ['Rays of the sun'], patches: ['Patches'], stars: ['Small stars'], half: ['Two halves'] } },
    onsail: { cat: 'sails', short: 'Emblem', name: 'Emblem on the sails', cost: 'sailcloth 4', opts: { big: ['On the great sail'], all: ['On every sail'], none: ['None'] } },

    sign: { cat: 'emblem', short: 'Sign', name: 'Emblem of the crew', cost: 'sailcloth 4 pitch 2', opts: { moon: ['Sleeping moon'], skull: ['Skull'], fox: ['Fox'], star: ['North star'], anchor: ['Anchor'], wave: ['Wave'], bubble: ['Bubble'], sun: ['Sun'], fish: ['Fish'], cup: ['Tankard'], gear: ['Cogwheel'], comet: ['Comet', '', { flag: 'admiral' }] } },
    cross: { cat: 'emblem', short: 'Behind it', name: 'Behind the emblem', cost: 'sailcloth 2', opts: { bones: ['Crossed bones'], none: ['Nothing'], swords: ['Crossed swords'], oars: ['Crossed oars'], wings: ['Wings'], ring: ['A ring'] } },
    ink: { cat: 'emblem', short: 'Colour', name: 'Colour of the emblem', cost: 'pitch 2', opts: paints('night', 'bronzefit 3') },

    rig: { cat: 'masts', short: 'Masts', name: 'Masts', cost: 'driftwood 20 rope 10', opts: { two: ['Two masts'], great: ['One great mast'], three: ['Three masts'] } },
    mast: { cat: 'masts', short: 'Wood', name: 'Wood of the masts', cost: 'driftwood 16 nails 8', opts: woods(1) },
    nest: { cat: 'masts', short: 'Crow’s nest', name: 'Crow’s nest', cost: 'plank 8 rope 6', opts: { basket: ['Basket'], barrel: ['Barrel', 'ironingot 2'], cabin: ['Little cabin', 'plank 8 glass 2'], fort: ['Stone fort', 'ironingot 6'], none: ['None'] } },
    top: { cat: 'masts', short: 'Top', name: 'Top of the masts', cost: 'bronzefit 4', opts: { ball: ['Wooden ball'], star: ['Bronze star', 'bronzefit 4'], moon: ['Bronze moon', 'bronzefit 4'], vane: ['Weather vane', 'copper 4'] } },
    rope: { cat: 'masts', short: 'Ropes', name: 'Colour of the ropes', cost: 'rope 20', opts: { natural: ['Natural'], tarred: ['Tarred', 'pitch 6'], white: ['White'], red: ['Red'], blue: ['Blue'], gold: ['Gold thread', 'bronzefit 6'] } },
    rigging: { cat: 'masts', short: 'Hangings', name: 'Along the ropes', cost: 'rope 8 sailcloth 4', opts: { plain: ['Nothing'], bunting: ['Little flags'], lamps: ['A string of lamps', 'glass 4 copper 4'], charms: ['Shells and floats'] } },

    head: { cat: 'figure', short: 'Figure', name: 'Figurehead', cost: 'driftwood 20 nails 10 pitch 4', opts: { fox: ['The Lantern Fox'], none: ['None'], dolphin: ['Dolphin'], owl: ['Owl'], hare: ['Moon Hare'], koi: ['Koi', 'bronzefit 4'], stag: ['Stag', 'bronzefit 6'], octopus: ['Octopus'], seahorse: ['Seahorse'], comet: ['The Comet', 'glass 6 bronzefit 6', { flag: 'admiral' }], king: ['Head of the deep beast', 'skscale 8 skfang 2 skbone 4', { up: { hull: 2 } }], phoenix: ['Firebird of Adam Wood', 'adambeam 1 bronzefit 20', { up: { hull: 3 } }], serpents: ['Twin serpents', 'bronzefit 10 pitch 6'], skull: ['Great skull', 'driftwood 30 pitch 8'], longneck: ['Long-necked beast', 'driftwood 30 bronzefit 6'] } },
    headcol: { cat: 'figure', short: 'Colour', name: 'Colour of the figurehead', cost: 'pitch 3', opts: { own: ['Its own colours'], ...paints('white', 'bronzefit 8') } },
    headcol2: { cat: 'figure', short: '2nd colour', name: 'Second colour', cost: 'pitch 2', opts: { own: ['Its own colours'], ...paints('gold', 'bronzefit 4') } },

    flagcut: { cat: 'flag', short: 'Cut', name: 'Cut of the flag', cost: 'sailcloth 4', opts: { square: ['Rectangle'], swallow: ['Swallowtail'], pennant: ['Long pennant'], torn: ['Torn by the wind'] } },
    flag: { cat: 'flag', short: 'Colour', name: 'Colour of the flag', cost: 'sailcloth 3 pitch 1', opts: paints('black', 'bronzefit 3') },
    flagink: { cat: 'flag', short: 'Drawing', name: 'What is on the flag', cost: 'sailcloth 1', opts: { white: ['Emblem in white'], gold: ['Emblem in gold', 'bronzefit 2'], red: ['Emblem in red'], ink: ['Emblem in its own colour'], none: ['Nothing'], light: ['Emblem in light', 'glass 3', { flag: 'admiral' }] } },

    deck: { cat: 'deck', short: 'Boards', name: 'Boards of the deck', cost: 'plank 40 nails 40 pitch 8', opts: { oak: ['Oak'], pine: ['Pine'], cherry: ['Cherry'], walnut: ['Walnut'], ash: ['Grey ash'], mangrove: ['Pale mangrove', 'resin 4'], ebony: ['Ebony', 'resin 4'], adam: ['Adam Wood', 'adamplank 4'] } },
    boards: { cat: 'deck', short: 'Laying', name: 'How they are laid', cost: 'plank 20 nails 20', opts: { long: ['Long boards'], short: ['Short boards'], herring: ['Herringbone'], frame: ['Framed squares'] } },
    inlay: { cat: 'deck', short: 'Middle', name: 'In the middle of the deck', cost: 'plank 10 pitch 4', opts: { none: ['Nothing'], rose: ['Compass rose'], emblem: ['Emblem of the crew'], star: ['Great star', 'bronzefit 6'], rings: ['Rings of wood'], tide: ['Waves'] } },
    rails: { cat: 'deck', short: 'Railing', name: 'Railings', cost: 'driftwood 14 nails 16', opts: { posts: ['Turned posts'], boards: ['Closed boards'], ropes: ['Posts and ropes', 'rope 10'], iron: ['Wrought iron', 'ironingot 8'], waves: ['Carved waves', 'plank 8'] } },
    railcol: { cat: 'deck', short: 'Rail colour', name: 'Colour of the railings', cost: 'pitch 4', opts: { none: ['Bare wood'], ...paints('white', 'bronzefit 6') } },
    lamp: { cat: 'deck', short: 'Lanterns', name: 'Lanterns', cost: 'glass 4 ironingot 2', opts: { iron: ['Iron lanterns'], brass: ['Brass lanterns', 'bronzefit 4'], paper: ['Paper lanterns', 'sailcloth 3'], shell: ['Shell lanterns'], bubble: ['Bubble lanterns', 'resin 3'] } },
    light: { cat: 'deck', short: 'Light', name: 'Light of the lanterns', cost: 'copper 2', opts: lights() },

    gun: { cat: 'guns', short: 'Cannons', name: 'Cannons', cost: 'ironingot 10', opts: { iron: ['Black iron'], bronze: ['Bronze', 'bronzefit 12'], steel: ['Bright steel', 'steelplate 6'], beast: ['Mouth of a deep beast', 'skscale 4 bronzefit 6'], painted: ['Painted like the hull', 'pitch 4'] } },
    mounts: { cat: 'guns', short: 'Position', name: 'Where the cannons stand', cost: 'driftwood 8 nails 8', opts: { waist: ['Along the deck'], ends: ['Toward bow and stern'], hidden: ['Behind closed ports'] } },
    harpoon: { cat: 'guns', short: 'Harpoon', name: 'Harpoon at the bow', cost: 'steelplate 2 rope 6', need: { up: { weapons: 2 } }, opts: { on: ['Mounted'], off: ['Taken down'] } },

    house: { cat: 'extra', short: 'On deck', name: 'What stands on deck', cost: 'plank 24 nails 20', opts: { none: ['Nothing'], cabin: ['Captain’s cabin'], palace: ['Pavilion palace', 'glass 6 bronzefit 4'], tower: ['Gun tower', 'ironingot 10'] } },
    sides: { cat: 'extra', short: 'Sides', name: 'Along her sides', cost: 'plank 10 nails 12', opts: { none: ['Nothing'], ribs: ['Great ribs', 'driftwood 16'], wheel: ['Paddle wheel', 'ironingot 8'] } },
    anchor: { cat: 'extra', short: 'Anchor', name: 'Anchor', cost: 'ironingot 10', opts: { classic: ['Two arms'], stone: ['Stone in a net', 'rope 4'], grapnel: ['Four hooks'], gold: ['Gilded', 'bronzefit 12'] } },
    boat: { cat: 'extra', short: 'Lifeboat', name: 'Lifeboat', cost: 'plank 14 nails 14 pitch 4', opts: { row: ['Rowing boat'], cover: ['Covered boat', 'sailcloth 6'], sail: ['Little sailing boat', 'sailcloth 8 rope 4'], none: ['None'] } },
    boatcol: { cat: 'extra', short: 'Boat colour', name: 'Colour of the lifeboat', cost: 'pitch 3', opts: paints('red', 'bronzefit 4') },
    cargo: { cat: 'extra', short: 'Outside', name: 'On the outside', cost: 'rope 6 plank 6', opts: { none: ['Nothing'], nets: ['Nets and floats', 'rope 6'], barrels: ['Barrels on hooks', 'ironingot 2'], ladders: ['Rope ladders'], shields: ['A row of round shields', 'ironingot 4'] } },
    strings: { cat: 'extra', short: 'Lights', name: 'Festive lights', cost: 'glass 8 copper 6 rope 4', opts: { none: ['None'], rail: ['Along the railing'], masts: ['From mast to mast'], both: ['Everywhere'] } },
  };
  for (const [k, s] of Object.entries(LOOK)) { s.id = k; const base = K(s.cost); s.opts = Object.fromEntries(Object.entries(s.opts).map(([id, [name, extra = '', need = null]], i) => { const c = { ...base }; for (const [m, n] of Object.entries(K(extra))) c[m] = (c[m] || 0) + n; return [id, { id, name, cost: i ? c : {}, need }]; })); s.first = Object.keys(s.opts)[0]; }

  // ================= inside: floors, walls, light, doors =================
  const FINISH = {
    floor: { name: 'Floor', cost: 'plank 16 nails 12', opts: { oak: ['Oak boards'], pine: ['Pine boards'], cherry: ['Cherry boards'], walnut: ['Walnut boards'], ash: ['Grey ash boards'], ebony: ['Ebony boards', 'resin 2'], herring: ['Herringbone oak', 'plank 6'], darkherring: ['Herringbone walnut', 'plank 6'], check: ['Cream and teal tiles', 'glass 2 pitch 4'], chess: ['Dark and light tiles', 'glass 2 pitch 4'], slate: ['Slate tiles', 'pitch 6'], white: ['White tiles', 'glass 2 pitch 4'], blue: ['Blue painted boards', 'pitch 4'], mats: ['Straw mats', 'sailcloth 4 rope 4'], iron: ['Iron plates', 'ironingot 8'], adam: ['Adam Wood boards', 'adamplank 2'] } },
    wall: { name: 'Walls', cost: 'plank 12 nails 8', opts: { planks: ['Bare planks'], pale: ['Whitewashed planks', 'pitch 2'], cream: ['Cream paper', 'sailcloth 3'], mint: ['Mint paper', 'sailcloth 3'], plum: ['Plum paper', 'sailcloth 3'], sea: ['Sea blue paper', 'sailcloth 3'], rose: ['Rose paper', 'sailcloth 3'], stripes: ['Gold stripes', 'sailcloth 3 bronzefit 4'], stars: ['Paper with stars', 'sailcloth 4'], maps: ['Old charts', 'sailcloth 4'], forest: ['Dark green panels', 'plank 4'], iron: ['Riveted iron', 'ironingot 8'], adam: ['Adam Wood panels', 'adamplank 2'] } },
    lamp: { name: 'Light', cost: 'glass 2 copper 2', opts: lights() },
    glass: { name: 'Windows', cost: 'glass 6 bronzefit 2', opts: { round: ['Round portholes'], lattice: ['Lattice'], arch: ['Arches'], wide: ['One wide pane', 'glass 4'], curtain: ['Curtains', 'sailcloth 4'] } },
    door: { name: 'Doors', cost: 'plank 4 bronzefit 2', opts: { plank: ['Planks'], panel: ['Panels'], painted: ['Painted teal', 'pitch 2'], red: ['Painted red', 'pitch 2'], iron: ['Iron hatch', 'ironingot 4'], curtain: ['Curtain', 'sailcloth 3'] } },
  };
  for (const s of Object.values(FINISH)) { const base = K(s.cost); s.opts = Object.fromEntries(Object.entries(s.opts).map(([id, [name, extra = '']]) => { const c = { ...base }; for (const [m, n] of Object.entries(K(extra))) c[m] = (c[m] || 0) + n; return [id, { id, name, cost: c }]; })); s.first = Object.keys(s.opts)[0]; }

  return { K, PAINTS, WOODS, LIGHTS, UPGRADES, CATS, LOOK, FINISH };
})();
