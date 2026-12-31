// Mare dei Sogni — combat tuning. Every gameplay number lives here so balancing never touches the systems.
'use strict';
window.COMBAT = (() => {
  const CONFIG = {
    // movement (pixels per second; the character is ~45px tall)
    walkSpeed: 42, runSpeed: 78, sprintSpeed: 118, accel: 620, decel: 900, blockSpeedMul: 0.4, healSpeedMul: 0.35,
    // stamina
    sprintCost: 14, regenDelay: 0.65, exhaustedRecover: 0.2, // fraction of max needed before sprinting again after hitting 0
    // dodge
    dodgeCost: 20, dodgeTime: 0.42, dodgeDist: 64, iframeStart: 0.04, iframeEnd: 0.30, dodgeRecovery: 0.16,
    // block / parry
    blockArc: 110, blockReduce: 0.8, blockStaminaPerDmg: 0.55, guardBreakStun: 1.1,
    parryWindow: 0.18, parryWhiffLag: 0.38, parryStun: 1.6, riposteMul: 2.5, tapTime: 0.22,
    // the small step of a light attack (M1): k = share of the move's `lunge` that is walked · near = what is left of that when a target is closer than `gap` of your reach · sure, max = just out of reach, the step brings the target to this share of the reach, and is never longer than this share of the lunge
    lightStep: { k: .4, near: .3, gap: .62, sure: .82, max: 1 },
    // hits
    hitStop: 0.06, hurtTime: 0.32, staggerTime: 0.75, invulnAfterHit: 0.35, comboReset: 0.7, inputBuffer: 0.3,
    // healing
    healTime: 0.95, healFrac: 0.4, flasks: 3,
    // lock-on
    lockRange: 230, lockBreak: 300,
    // death
    respawnTime: 3,
  };

  // Step 4 combat rules. They are off while the Admiral's encounter runs: his fight keeps the player rules it was made with (see now4() in game.js).
  const RULES = {
    // the weapon damage system (Nick, 2026-12-29). balance.on false = the old damage and the old enemy health, all at once
    balance: { on: true, attr: 0.03, sword: 0.06, fist: 0.75,
      base: { unarmed: 36, katana: 92, katana2: 89, katana3: 88, cutlass: 98, greatsword: 150, daggers: 95, knuckles: 70, staff: 110, spear: 126, pistol: 125, rifle: 150, slingshot: 85 },
      typical: { katana: 150, cutlass: 158, greatsword: 168, daggers: 150, knuckles: 110, staff: 115, spear: 126, pistol: 104, rifle: 128, slingshot: 112 },
      hp: { marine: 200, scamp: 220, rogue: 240 }, grow: 0.02,
      stam: { katana3: 1.12 } }, // three swords cost more breath than one or two
    // the most one blow may take from a healthy ordinary enemy. plain blows: `share` up to level `until`, then up to `top` at level `full` and after.
    // special weapon moves (all their hits together): up to `special` of the enemy's health in full, and of whatever goes past that only a part, which is nothing up to level `until` and grows (power `curve`) to all of it at level `specialFull`.
    // So the strongest moves start to fell a healthy Marine first and the lighter ones later. A riposte has no limit: one parry earns it
    cap: { share: 0.65, top: 0.85, special: 0.9, until: 10, full: 25, specialFull: 60, curve: 2.5 },
    // an ordinary enemy is not kept from fighting: its first stagger is short, it strikes as soon as it is out of it, its ordinary swing comes a little quicker, and light blows do not break a blow it has already started
    brace: { on: true, stun: 0.55, windup: 0.8 }, // windup = the wind-up of its ordinary swing, as a share of the listed one
    // after a stagger the body is steady again: no posture damage for this many seconds past the stagger, so nobody can be kept down forever
    steady: { weak: 1.6, strong: 2.6, chief: 3.6 },
    // one parry, one riposte: the first blow that lands on a parried enemy is critical, then it only reels for this long
    riposteReel: 0.7,
    // an empty stamina bar: no roll, heavy blow or weapon skill until exhaustedRecover is back, and recovery waits this long
    exhaustedDelay: 1.1, guardLow: 0.3,
    // hold the heavy button at the top of the wind-up: at = share of the wind-up where the blow is held · time = seconds to full · m, stag, stam = what a full charge adds
    charge: { at: 0.85, time: 0.6, m: 0.6, stag: 0.8, stam: 0.5, by: {
      greatsword: { time: .85, m: .75, stag: 1.1 }, katana3: { time: .7 }, spear: { m: .55 }, daggers: { time: .35, m: .4, stag: .4 }, knuckles: { time: .45, m: .5 }, unarmed: { time: .45, m: .5 } } },
    // light attack out of a sprint (ordinary weapons and fighting styles). wu / rec = wind-up and recovery seconds; `by` = what a weapon family does differently
    run: { m: 1.3, stam: 16, stag: 26, lunge: 40, wu: .18, rec: .34, by: {
      katana: { wu: .16, rec: .32, lunge: 44 }, katana2: { m: 1.25, wu: .15, rec: .3, stam: 18, stag: 24, lunge: 44 }, katana3: { m: 1.35, wu: .2, rec: .4, stam: 22, stag: 34 }, cutlass: { m: 1.35, stam: 17, stag: 30 },
      greatsword: { m: 1.5, wu: .28, rec: .5, stam: 24, stag: 46, lunge: 34 }, daggers: { m: 1.15, wu: .11, rec: .22, stam: 11, stag: 14, lunge: 56 }, staff: { m: 1.25, stam: 17, stag: 34 }, spear: { m: 1.35, wu: .2, rec: .38, stam: 18, stag: 30, lunge: 68 },
      knuckles: { m: 1.2, wu: .12, rec: .26, stam: 13, stag: 24, lunge: 44 }, unarmed: { m: 1.2, wu: .12, rec: .26, stam: 12, stag: 22, lunge: 44 } } },
    // blocking. stability = share of the stamina a guarded blow costs, by what you hold (lower is steadier) · heavy = a heavy blow (two marks) costs the guard this many times more
    // recover = after a broken guard you stand again with at least this share of your stamina, and are not exhausted
    guard: { heavy: 1.4, recover: 0.25, stability: { greatsword: .75, staff: .85, spear: .9, katana3: .95, katana: 1, cutlass: 1, katana2: 1.15, knuckles: 1.15, unarmed: 1.2, daggers: 1.2, pistol: 1.25, rifle: 1.2, slingshot: 1.25 } },
    // a captain who was parried is back sooner than others (seconds)
    parriedChief: 1.15,
    // the blow no guard and no parry stops: share = of the heavy blows of those who have it, onGuard = the same while you hide behind your guard
    crush: { share: 0.35, onGuard: 0.75, wu: 1.75, dmg: 1.5, stag: 70, reach: 4, lunge: 30 },
  };

  // a move: m = damage multiplier, wu/act/rec = wind-up / active / recovery seconds, stam, stag = poise damage, lunge = px moved forward
  const mv = (m, wu, act, rec, stam, stag, lunge = 0, extra = {}) => ({ m, wu, act, rec, stam, stag, lunge, ...extra });
  const WEAPONS = {
    katana:     { range: 32, arc: 110, light: [mv(1, .11, .08, .22, 13, 12, 14), mv(1.05, .1, .08, .24, 13, 12, 14), mv(1.3, .15, .1, .32, 16, 20, 22)], heavy: mv(2.1, .42, .12, .42, 28, 38, 34), knock: 26 },
    katana2:    { range: 31, arc: 120, light: [mv(.92, .1, .08, .16, 12, 10, 14), mv(.95, .09, .08, .16, 12, 10, 14), mv(1, .1, .08, .18, 13, 12, 14), mv(1.25, .12, .12, .2, 15, 14, 16), mv(1.75, .18, .12, .36, 20, 30, 22)], heavy: mv(2.3, .4, .14, .44, 32, 40, 32), knock: 22 },
    katana3:    { range: 35, arc: 140, light: [mv(1.25, .16, .1, .26, 20, 20, 16), mv(1.3, .15, .1, .28, 20, 20, 16), mv(1.7, .2, .22, .32, 25, 26, 12), mv(2.3, .26, .16, .5, 31, 46, 28)], heavy: mv(3.1, .54, .18, .62, 42, 74, 40), knock: 34 },
    cutlass:    { range: 30, arc: 120, light: [mv(1, .13, .09, .24, 14, 14, 12), mv(1.15, .14, .09, .3, 16, 18, 16)], heavy: mv(2.2, .46, .12, .45, 30, 42, 30), knock: 30 },
    greatsword: { range: 38, arc: 140, light: [mv(1, .24, .12, .4, 22, 28, 10), mv(1.2, .26, .12, .46, 24, 32, 12)], heavy: mv(2.4, .62, .16, .6, 36, 70, 26, { armor: true }), knock: 46 },
    daggers:    { range: 22, arc: 90, light: [mv(1, .07, .06, .14, 9, 6, 10), mv(1, .07, .06, .14, 9, 6, 10), mv(1, .07, .06, .16, 9, 7, 12), mv(1.4, .1, .08, .26, 12, 14, 20)], heavy: mv(1.9, .3, .1, .34, 22, 22, 46), knock: 14 },
    staff:      { range: 42, arc: 150, light: [mv(1, .14, .1, .26, 14, 14, 6), mv(1.1, .14, .1, .28, 14, 16, 6)], heavy: mv(2, .44, .14, .44, 28, 40, 10), knock: 34 },
    spear:      { range: 50, arc: 50, light: [mv(1, .13, .09, .26, 14, 12, 12), mv(1.1, .13, .09, .28, 14, 14, 14)], heavy: mv(2.2, .46, .12, .46, 30, 34, 30), knock: 28 },
    pistol:     { range: 22, arc: 90, ranged: { speed: 420, dist: 240, reload: 1.0 }, light: [mv(1, .16, .04, .3, 10, 18, 0)], heavy: mv(1.2, .22, .08, .34, 16, 30, 16, { melee: true }), knock: 24 },
    rifle:      { range: 24, arc: 90, ranged: { speed: 520, dist: 320, reload: 1.7 }, light: [mv(1, .3, .04, .4, 12, 26, 0)], heavy: mv(1.3, .26, .1, .4, 18, 34, 14, { melee: true }), knock: 30 },
    slingshot:  { range: 20, arc: 90, ranged: { speed: 330, dist: 210, reload: 0.4 }, light: [mv(1, .1, .04, .2, 7, 6, 0)], heavy: mv(1.1, .2, .08, .3, 12, 18, 10, { melee: true }), knock: 12 },
    knuckles:   { range: 22, arc: 100, light: [mv(1, .08, .07, .16, 9, 9, 10), mv(1, .08, .07, .16, 9, 9, 10), mv(1.2, .1, .08, .2, 10, 12, 12), mv(1.5, .14, .09, .3, 14, 20, 18)], heavy: mv(2.1, .36, .1, .4, 24, 40, 24), knock: 22 },
    unarmed:    { range: 20, arc: 100, light: [mv(1, .08, .07, .16, 8, 8, 10), mv(1, .08, .07, .16, 8, 8, 10), mv(1.3, .12, .08, .24, 10, 14, 14)], heavy: mv(2, .36, .1, .4, 22, 36, 24), knock: 20 },
  };

  // fighting style groups: modifiers + weapon skill. Add a group here to add a style family.
  const STYLES = {
    swords:  { skill: { name: 'Shishi Sonson', kind: 'lunge', m: 2.6, wu: .3, act: .14, rec: .42, stam: 32, stag: 50, lunge: 70 }, mods: { parry: 0.03 } },
    brawl:   { skill: { name: 'Bull Charge', kind: 'lunge', m: 2.0, wu: .28, act: .2, rec: .45, stam: 28, stag: 70, lunge: 80 }, mods: { stagger: 1.25 } },
    martial: { skill: { name: 'Dragon Claw', kind: 'burst', m: 2.2, wu: .26, act: .12, rec: .4, stam: 26, stag: 60, lunge: 10, radius: 34 }, mods: { stamina: 0.85, parry: 0.04 } },
    kick:    { skill: { name: 'Party Table Kick', kind: 'spin', m: 1.9, wu: .2, act: .22, rec: .4, stam: 28, stag: 40, lunge: 0, radius: 36 }, mods: { range: 8, speed: 1.06 } },
    pole:    { skill: { name: 'Bisento Sweep', kind: 'spin', m: 2.0, wu: .3, act: .2, rec: .44, stam: 30, stag: 44, lunge: 0, radius: 48 }, mods: { range: 4 } },
    ranged:  { skill: { name: 'Piercing Star', kind: 'shot', m: 3.0, wu: .5, act: .04, rec: .5, stam: 26, stag: 60, lunge: 0 }, mods: {} },
  };
  // one weapon skill per fighting style (missing ones use the family skill above)
  const SK = (name, m, wu, act, rec, stam, stag, lunge, x = {}) => ({ name, kind: x.radius ? 'spin' : 'lunge', m, wu, act, rec, stam, stag, lunge, ...x });
  const STYLE_SKILLS = {
    twin: SK('Taka Nami', 2.7, .28, .16, .4, 32, 44, 60), santoryu: SK('Tatsu Maki', 3.5, .42, .5, .6, 44, 80, 0, { radius: 48 }), heavy: SK('Ship Splitter', 2.9, .5, .4, .55, 38, 90, 0, { radius: 48 }), katana: SK('Death Lion Song', 3.1, .5, .1, .6, 34, 50, 92),
    boxer: SK('Dempsey Rush', 2.2, .2, .3, .36, 26, 40, 24), bruiser: SK('Bull Charge', 2.2, .34, .24, .5, 30, 90, 96, { armor: true }), counter: SK('Shigan: Spots', 2.3, .16, .4, .34, 26, 40, 20), guardd: SK('Tekkai: Goho', 2.1, .3, .12, .4, 24, 80, 16, { armor: true }), tidefist: SK('Karakusagawara Seiken', 2.4, .36, .14, .46, 30, 70, 0, { radius: 42 }),
    windstep: { name: 'Rankyaku', kind: 'shot', m: 2, wu: .24, act: .05, rec: .36, stam: 26, stag: 36, lunge: 0, wave: true }, aerial: SK('Sky Wheel', 2.5, .34, .3, .5, 32, 60, 60), thrust: SK('Hakoku Thrust', 2.7, .36, .26, .44, 32, 44, 40), space: SK('Thunder Tempo', 2, .34, .3, .4, 28, 50, 0, { radius: 52 }),
    flint: { name: 'Fire Star', kind: 'shot', m: 3, wu: .44, act: .04, rec: .5, stam: 26, stag: 60, lunge: 0 }, sling: { name: 'Special: Lead Star', kind: 'shot', m: 3.2, wu: .34, act: .04, rec: .34, stam: 22, stag: 40, lunge: 0 }, deadeye: { name: 'Weak Point', kind: 'shot', m: 3.6, wu: .75, act: .04, rec: .55, stam: 30, stag: 80, lunge: 0 },
  };
  // attack from a roll and counterattack after a parry or a perfect dodge
  const EXTRA = { dodge: mv(1.15, .1, .1, .3, 13, 18, 18), counter: mv(1.5, .1, .1, .34, 12, 40, 16), counterTime: 0.9 };
  // light/heavy animation per weapon kind (sprite.js anim names)
  const ANIM = { katana: ['slash', 'heavy'], cutlass: ['slash', 'heavy'], greatsword: ['heavy', 'heavy'], daggers: ['flurry', 'flurry'], staff: ['sweep', 'thrust'], spear: ['thrust', 'sweep'], pistol: ['shoot', 'punch'], rifle: ['shoot', 'punch'], slingshot: ['shoot', 'punch'], knuckles: ['jab', 'slam'], unarmed: ['punch', 'slam'] };

  // ordinary enemies grow with the average level of the pirates who face them (bosses have their own numbers): share added per level above 1
  // sheet = the drawings Nick sent for the fodder pirates and the Marines (mobs.js); a list = a different one from body to body
  const PIRATES = ['cutlass', 'knife', 'cutlass-yellow', 'cutlass-pink', 'knife-blue', 'cutlass-black'];
  const FOE = { hp: 0.03, dmg: 0.01, kinds: ['brute', 'marine', 'scamp', 'rogue', 'thug', 'hunter'] };
  const BOSS_FLASKS = 2; // healing flasks given back when a phase of a quest boss begins (the Admiral's number is in admiral-data.js)
  const ENEMIES = {
    brute: {
      loot: 'brute', name: 'Marine Captain', bounty: 3000000, hp: 600, dmg: 70, poise: 40, poiseRegen: 2.2, speed: 46, detect: 170, attackRange: 30, windup: 0.65, active: 0.14, recover: 0.7, cooldown: 1.1, defense: 30, reach: 34, arc: 120,
      sprite: { gender: 'masc', body: 'heavy', age: 'seasoned', race: 'human', weapon: 'greatsword', anim: 'heavy',
        look: { skin: 3, hair: 'swept', hairColor: 0, eye: 7, face: 'stern', scar: 'cheek', tattoo: 'none', beard: 'sideburns', clothes: 'coat', clothColor: 5, clothHex: '#eef1f4', trimHex: '#2f5fae', pantsHex: '#e2e6ea', acc: 'none' } },
    },
    scamp: {
      loot: 'scamp', name: 'Baroque Works Agent', bounty: 400000, weak: true, hp: 170, dmg: 26, poison: 12, poise: 14, poiseRegen: 1.5, speed: 64, detect: 140, attackRange: 22, windup: 0.42, active: 0.1, recover: 0.5, cooldown: 0.9, defense: 10, reach: 24, arc: 110, r: 6, noHeavy: true,
      sprite: { gender: 'andro', body: 'slim', age: 'young', race: 'human', weapon: 'daggers', anim: 'flurry',
        look: { skin: 2, hair: 'short', hairColor: 0, eye: 5, face: 'sharp', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'coat', clothColor: 4, clothHex: '#5a4632', acc: 'wide' } },
    },
    marine: {
      loot: 'marine', name: 'Marine', bounty: 250000, weak: true, hp: 140, dmg: 30, poise: 16, poiseRegen: 1.6, speed: 52, detect: 130, attackRange: 26, windup: 0.5, active: 0.12, recover: 0.6, cooldown: 1.1, defense: 12, reach: 29, arc: 110, r: 7, noHeavy: true,
      sprite: { sheet: 'marine', gender: 'masc', body: 'avg', age: 'adult', race: 'human', weapon: 'cutlass', anim: 'slash',
        look: { skin: 1, hair: 'short', hairColor: 1, eye: 3, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'jacket', clothColor: 5, clothHex: '#f0f3f6', trimHex: '#2f5fae', pantsHex: '#2f4f8e', acc: 'scarf' } },
    },
    // the outlaws of Sabaody: a pirate without a ship, a big one who breaks things for money, a hunter who sells whoever has a price
    rogue: {
      loot: 'rogue', name: 'Rogue Pirate', bounty: 600000, weak: true, hp: 190, dmg: 34, poise: 18, poiseRegen: 1.6, speed: 60, detect: 135, attackRange: 26, windup: 0.48, active: 0.12, recover: 0.58, cooldown: 1, defense: 14, reach: 29, arc: 110, r: 7, noHeavy: true,
      sprite: { sheet: PIRATES, gender: 'masc', body: 'avg', age: 'adult', race: 'human', weapon: 'cutlass', anim: 'slash',
        look: { skin: 2, hair: 'spiky', hairColor: 0, eye: 1, face: 'sharp', scar: 'cheek', tattoo: 'none', beard: 'none', clothes: 'vest', clothColor: 0, clothHex: '#7a2f3a', pantsHex: '#2f2f3e', acc: 'bandana' } },
    },
    thug: {
      loot: 'thug', name: 'Lawless Bruiser', bounty: 1200000, hp: 420, dmg: 56, poise: 34, poiseRegen: 2, speed: 44, detect: 145, attackRange: 28, windup: 0.66, active: 0.14, recover: 0.75, cooldown: 1.2, defense: 22, reach: 32, arc: 120,
      sprite: { gender: 'masc', body: 'heavy', age: 'seasoned', race: 'human', weapon: 'greatsword', anim: 'heavy',
        look: { skin: 3, hair: 'bald', hairColor: 0, eye: 2, face: 'stern', scar: 'eye', tattoo: 'bands', beard: 'full', clothes: 'vest', clothColor: 0, clothHex: '#3f3a4e', pantsHex: '#4a3a32', acc: 'none' } },
    },
    hunter: {
      loot: 'hunter', name: 'Bounty Hunter', bounty: 900000, hp: 260, dmg: 40, poise: 24, poiseRegen: 1.8, speed: 70, detect: 160, attackRange: 30, windup: 0.46, active: 0.11, recover: 0.52, cooldown: 0.9, defense: 16, reach: 33, arc: 100, r: 7, noHeavy: true,
      sprite: { gender: 'fem', body: 'slim', age: 'adult', race: 'human', weapon: 'katana', anim: 'slash',
        look: { skin: 1, hair: 'ponytail', hairColor: 5, eye: 4, face: 'sharp', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'coat', clothColor: 0, clothHex: '#3a3a4a', trimHex: '#c8a05a', pantsHex: '#22222e', acc: 'wide' } },
    },
    // the heavyweight trial of Old Morrow. guard = share of the damage that gets through while he is on his guard; mass = how hard he is to push
    // enemies that read your attacks. evade: every cd seconds at most, when a fist comes closer than see, they dash sideways (v) and cannot be touched for t seconds. chain = dodges in a row before they need to rest, again = how often they manage the next one
    swift: {
      loot: 'scamp', name: 'Swift', bounty: 0, weak: true, hp: 4000, dmg: 14, poise: 60, poiseRegen: 1, speed: 88, detect: 600, attackRange: 24, windup: 0.6, active: 0.1, recover: 0.5, cooldown: 2.2, defense: 10, reach: 24, arc: 90, r: 6, noHeavy: true, keep: 150, evade: { cd: 1.3, see: 62, v: 620, t: 0.16 },
      sprite: { gender: 'andro', body: 'slim', age: 'young', race: 'human', weapon: 'staff', anim: 'sweep', look: { skin: 2, hair: 'buzz', hairColor: 3, eye: 1, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'wrap', clothColor: 0, clothHex: '#c8b890', pantsHex: '#6a5a3a', acc: 'headband' } },
    },
    sable: {
      loot: 'brute', chief: true, name: 'Sable, the Uncatchable', bounty: 0, hp: 1500, dmg: 44, poise: 90, poiseRegen: 2, speed: 98, detect: 600, attackRange: 26, windup: 0.34, active: 0.1, recover: 0.62, cooldown: 0.8, defense: 14, reach: 30, arc: 110, r: 7, noHeavy: true, evade: { cd: 1.5, see: 78, v: 760, t: 0.2, chain: 2, again: 0.5, counter: 1 },
      sprite: { gender: 'fem', body: 'slim', age: 'adult', race: 'human', weapon: 'daggers', anim: 'flurry', look: { skin: 3, hair: 'bob', hairColor: 0, eye: 5, face: 'sharp', scar: 'nose', tattoo: 'none', beard: 'none', clothes: 'leather', clothColor: 0, clothHex: '#2a2a38', pantsHex: '#1c1c28', acc: 'scarf' } },
    },
    // the quest of Gear 5. faces = only this Gear hurts it, one for every quarter of its health · phases = share of health where it changes: fast = steps, quick = length of its wind-up, evade = it starts to dodge · seen = it remembers your last ability
    quadra: {
      loot: 'brute', chief: true, name: 'Quadra of the Four Faces', bounty: 0, hp: 2400, dmg: 58, poise: 120, poiseRegen: 3, speed: 66, detect: 600, attackRange: 32, windup: 0.62, active: 0.14, recover: 0.75, cooldown: 1.1, defense: 16, reach: 38, arc: 120, r: 9, mass: 1.6, scale: 1.4, faces: ['gear2', 'gear3', 'bounceman', 'snakeman'],
      sprite: { gender: 'andro', body: 'broad', age: 'adult', race: 'titan', weapon: 'staff', anim: 'sweep', look: { skin: 5, hair: 'mohawk', hairColor: 6, eye: 5, face: 'sharp', scar: 'none', tattoo: 'face', beard: 'none', clothes: 'tunic', clothColor: 0, clothHex: '#ff5a48', pantsHex: '#2a2430', acc: 'none' } },
    },
    varga: {
      loot: 'brute', chief: true, name: 'Varga, who broke the Drum', bounty: 0, hp: 2900, dmg: 74, poise: 170, poiseRegen: 3, speed: 60, detect: 600, attackRange: 38, windup: 0.7, active: 0.15, recover: 0.8, cooldown: 0.95, defense: 30, reach: 46, arc: 130, r: 10, mass: 2.4, scale: 1.4, seen: true, evade: { cd: 2.4, see: 70, v: 640, t: 0.18 }, phases: [{ at: 0.66, fast: 1.25, quick: 0.82 }, { at: 0.33, fast: 1.45, quick: 0.66, evade: 1 }],
      sprite: { gender: 'masc', body: 'heavy', age: 'seasoned', race: 'titan', weapon: 'greatsword', anim: 'heavy', look: { skin: 3, hair: 'long', hairColor: 0, eye: 5, face: 'stern', scar: 'eye', tattoo: 'bands', beard: 'goatee', clothes: 'coat', clothColor: 0, clothHex: '#20242c', trimHex: '#8a1a2a', pantsHex: '#16181e', acc: 'none' } },
    },
    drum: { loot: 'scamp', name: 'Hanging Drum', bounty: 0, weak: true, hp: 9999, dmg: 0, poise: 9999, poiseRegen: 1, speed: 0, detect: 0, attackRange: 0, windup: 9, active: 0.1, recover: 9, cooldown: 99, defense: 0, reach: 0, arc: 1, r: 9, still: true, sprite: { gender: 'masc', body: 'slim', age: 'adult', race: 'human', weapon: 'unarmed', anim: 'punch', look: { skin: 1, hair: 'bald', hairColor: 0, eye: 0, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'wrap', clothColor: 0, acc: 'none' } } },
    tumbler: {
      loot: 'scamp', name: 'Pip, the last student', bounty: 0, hp: 700, dmg: 34, poise: 60, poiseRegen: 2, speed: 82, detect: 600, attackRange: 25, windup: 0.42, active: 0.1, recover: 0.5, cooldown: 0.9, defense: 10, reach: 28, arc: 110, r: 7, noHeavy: true, lesson: true,
      sprite: { gender: 'fem', body: 'slim', age: 'young', race: 'pelt', weapon: 'staff', anim: 'sweep', look: { skin: 2, hair: 'curly', hairColor: 4, eye: 3, face: 'bright', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'vest', clothColor: 0, clothHex: '#d8a03a', pantsHex: '#7a3a2a', acc: 'headband' } },
    },
    gorm: {
      loot: 'brute', chief: true, name: 'Gorm, the Anchor', bounty: 0, hp: 1900, dmg: 78, poise: 150, poiseRegen: 3, speed: 38, detect: 600, attackRange: 40, windup: 0.85, active: 0.16, recover: 1.05, cooldown: 1.3, defense: 34, reach: 48, arc: 130, r: 11, guard: 0.35, mass: 3, scale: 1.4,
      sprite: { gender: 'masc', body: 'heavy', age: 'seasoned', race: 'titan', weapon: 'greatsword', anim: 'heavy',
        look: { skin: 4, hair: 'mohawk', hairColor: 3, eye: 5, face: 'stern', scar: 'cross', tattoo: 'bands', beard: 'full', clothes: 'vest', clothColor: 0, clothHex: '#3f5a4a', pantsHex: '#3a3228', acc: 'none' } },
    },
  };
  // ENEMY ROLES (Stage E). The brain is foe-ai.js; who fights how, and every number of it, is here. An enemy kind with no role fights as it always did (quest fighters).
  // gun = shoots a line it aims where you can see it · elite = an optional hard fight
  const look = (base, sprite, o) => ({ ...ENEMIES[base].sprite, ...sprite, look: { ...ENEMIES[base].sprite.look, ...o } });
  Object.assign(ENEMIES, {
    gunner: { loot: 'marine', name: 'Marine Rifleman', bounty: 300000, weak: true, hp: 120, dmg: 30, poise: 12, poiseRegen: 1.5, speed: 50, detect: 200, attackRange: 170, windup: 0.95, active: 0.1, recover: 0.8, cooldown: 2.4, defense: 8, reach: 24, arc: 100, r: 7, noHeavy: true, gun: 190,
      sprite: look('marine', { sheet: 'marine-gun', weapon: 'rifle', anim: 'shoot' }, { hair: 'buzz', hairColor: 0 }) },
    medic: { loot: 'marine', name: 'Marine Medic', bounty: 300000, weak: true, hp: 130, dmg: 20, poise: 10, poiseRegen: 1.6, speed: 54, detect: 150, attackRange: 24, windup: 0.6, active: 0.12, recover: 0.65, cooldown: 1.6, defense: 8, reach: 26, arc: 110, r: 7, noHeavy: true,
      sprite: look('marine', { sheet: null, gender: 'fem', weapon: 'unarmed', anim: 'punch' }, { hair: 'bob', hairColor: 5, clothHex: '#f6f6f2', trimHex: '#c03a3a', acc: 'headband' }) },
    veteran: { loot: 'veteran', name: 'Veteran Bounty Hunter', elite: true, bounty: 3500000, hp: 620, dmg: 52, poise: 55, poiseRegen: 2, speed: 68, detect: 170, attackRange: 32, windup: 0.5, active: 0.11, recover: 0.6, cooldown: 0.9, defense: 24, reach: 36, arc: 110, r: 8, noHeavy: true,
      sprite: look('hunter', {}, { hair: 'long', hairColor: 3, clothHex: '#5a1f2a', trimHex: '#e0c070', scar: 'eye' }) },
    enforcer: { loot: 'enforcer', name: 'Lawless Enforcer', elite: true, bounty: 4000000, hp: 760, dmg: 64, poise: 60, poiseRegen: 2.2, speed: 48, detect: 170, attackRange: 32, windup: 0.7, active: 0.15, recover: 0.8, cooldown: 1.1, defense: 26, reach: 36, arc: 130, r: 9, mass: 1.6, scale: 1.25,
      sprite: look('thug', {}, { hair: 'mohawk', hairColor: 0, clothHex: '#6a2a20', pantsHex: '#26222a' }) },
  });
  FOE.kinds.push('gunner', 'medic');
  const FOE_AI = {
    kinds: { marine: 'grunt', rogue: 'brawler', scamp: 'assassin', thug: 'heavy', hunter: 'duelist', gunner: 'gunner', medic: 'medic', brute: 'captain', veteran: 'veteran', enforcer: 'enforcer' },
    // how much of the brain an area uses: 0 teaches, 3 uses everything. An area that is not listed is 1
    tier: { dawn: 0, 'sab-shore': 1, 'sab-tourist': 1, 'sab-road': 1, 'sab-yard': 2, 'sab-park': 2, 'sab-town': 2, 'sab-hotel': 2, 'sab-auction': 3, 'sab-bar': 3, 'sab-port': 3 },
    tokens: [1, 2, 2, 3], // how many may be striking at one pirate at the same moment, by tier
    wait: 16, // pixels beyond its reach where one that has to wait circles
    alarm: { r: 90, delay: 0.8 }, // from tier 1: whoever stands near one who sees you has seen you too, and waits this long before the first blow
    heal: { see: 0.3, range: 150, speed: 1.35 }, // seconds before a drinking pirate is noticed, how far, and how much quicker they come
    mash: { hits: 3, within: 2.4, cd: 4.5 }, // that many blows in that time and they step back or raise their guard
    step: 420, // speed of the step back (about 40 px)
    link: 0.34, // the least wind-up between two blows of a chain: there is always time to see it
    rush: { wu: 0.72, act: 0.22, rec: 1.35, lunge: 62, from: 46, to: 96, cd: 5 }, // the charge from a distance
    guard: { time: 1.0, cd: 3.5, turn: 2.2, arc: 1.1, takes: 0.15, counter: 0.4, near: 62 }, // turn = how fast a guard turns, radians a second: go around it
    delayed: 1.35, // a wind-up held longer, against whoever rolls early (tier 2 and up)
    gun: { keep: 96, shove: 36, arc: 9 },
    medic: { heal: 0.2, uses: 2, range: 140, cd: 7, wu: 1.25, below: 0.7 },
    sweep: { wu: 1.0, reach: 10, dmg: 1.2, near: 16, cd: 6 }, // the blow all around, when two stand close or one stands behind
    call: 230, // the captain under half health calls whoever is this near
  };

  // DEVIL FRUITS: four with three abilities each (Z, X, C), and the Ope Ope no Mi, that for now has only its ROOM (G). Bara, Suna, Hie, Mera, Goro, Ope and Tori were taken out on 2026-12-24 to be remade later: their old data is in git (commit a976371). Everything is data: change a number and the game follows.
  // timing wu/act/rec, stam = stamina, stag = poise damage, cd = cooldown (s), cast = pose from anims.js, look = visual effect
  // reach: range+arc (in front) · radius (all around) · hits = how many times during the active frames
  // shot {speed, dist, size, n, spread, gap, back, pierce, boom} · lunge = rush forward · blink = teleport · zone {r, dur, every, m, ahead, v, delay, n, scatter}
  // st = effect on enemies {stun, slow, burn (damage per second), pull, time} · buff {id, dur, atk, speed, take, slip, regen} · heal {frac, dur, allies}
  // take = share of damage taken, slip = chance that a hit passes through you
  const F = (id, name, type, rarity, color, dark, role, passive, desc, moves, fx = {}) => ({ id, name, type, rarity, color, dark, role, passive, desc, moves, awakening: null, ...fx });
  const M = (name, info, cast, look, dmg, [wu, act, rec], stam, stag, cd, x = {}) => ({ name, info, cast, look, dmg, wu, act, rec, stam, stag, cd, ...x });
  const TEST_CHEST = true; // the chest near the start with every Devil Fruit, to try them. false = gone
  const FRUITS = Object.fromEntries([
    F('gomu', 'Gomu Gomu no Mi', 'Paramecia', 'epic', '#8a4ac8', '#5a2a92', 'Long melee', 'Rubber body: you take 12% less damage.', 'A purple, lumpy fruit. It tastes horrible. It makes your body stretch like rubber.', [
      // base form (rubber.js). rig: speed, dist, back = the flying fist, stop = pause on the hit; last, lastStag, lastKnock = final punch of the Gatling. Reach and rhythm: RUBBER.GAT, RUBBER.BAZ
      M('Gomu Gomu no Pistol', 'You pull your arm back and let go: a stretched punch that hits the first enemy it meets.', 'gumpistol', 'parts2', 140, [.3, 2, .26], 18, 38, 4.2, { parts: 'pistol', short: 'Pistol', icon: 'gum_pistol', knock: 75, rig: { speed: 760, dist: 122, back: 520, stop: .08, size: 9 } }),
      M('Gomu Gomu no Gatling', 'Twelve punches from every side, too fast to count, then one with all your weight.', 'gumgatling', 'parts2', 25, [.4, 1.32, .52], 34, 9, 14, { parts: 'gatling', short: 'Gatling', icon: 'gum_gatling', knock: 4, hits: 13, rig: { last: 2.8, lastStag: 60, lastKnock: 85 } }),
      M('Gomu Gomu no Bazooka', 'Both arms stretch far behind you, then two open palms send everyone in front flying.', 'gumbazooka', 'parts2', 300, [.66, .3, .7], 42, 140, 20, { parts: 'bazooka', short: 'Bazooka', icon: 'gum_bazooka', knock: 170 })], { take: 0.88, gears: true, secret: 'Hito Hito no Mi, Model: Nika' }),
// Normal form of the Tremor fruit. Poses, hitboxes of the fists, pictures and rules are in quake.js. lv = mastery level that opens it
    F('gura', 'Gura Gura no Mi', 'Paramecia', 'legendary', '#bfe0ff', '#7c9ab8', 'Impact and control', 'Tremor Resonance: heavier heavy blows, more stagger, more damage on armour.', 'A white fruit with a crack that never closes, heavy as an anvil. They say its power can destroy the world.', [
      // rig: pane = where the air breaks, range, half (radians) and speed = the wave that leaves from there
      M('Air Crack', 'You hit the air, and the air breaks like glass. The wave that comes out runs forward, pushes everybody back and stops enemies that are about to strike. Rocks stop it.', 'quakeair', 'parts2', 235, [.46, .22, .56], 26, 74, 8, { parts: 'qair', short: 'Air Crack', icon: 'q_air', knock: 200, breaks: 1, pierce: .35, lv: 2, armorT: [.2, .6], rig: { pane: 42, range: 158, half: .56, speed: 430 } }),
      M('Quake Punch', 'The whole tremor in one fist, one step, one enemy. Armour and guards count for little. Weak enemies fly, captains stagger.', 'quakepunch', 'parts2', 540, [.52, .16, .74], 34, 150, 12, { parts: 'qpunch', short: 'Quake Punch', icon: 'q_punch', knock: 340, breaks: 1, pierce: .75, lv: 3, armorT: [.26, .66], rig: { step: 40, reach: 36, half: .6 } }),
      M('Earthquake Slam', 'Both fists into the ground. The earth rises in a circle and runs outward: whoever it reaches loses the ground under the feet.', 'quakeslam', 'parts2', 320, [.68, .34, .84], 48, 96, 18, { parts: 'qslam', short: 'Quake Slam', icon: 'q_slam', knock: 170, pierce: .35, lv: 4, armorT: [.34, .84], rig: { radius: 112, speed: 250 } })], { melee: 1, quake: true,
      mast: { title: 'Tremor', xp: [0, 20, 50, 95, 155, 230, 320, 430, 560, 720], dmg: .018, cd: .012, says: ['Tremor Resonance', 'Air Crack', 'Quake Punch', 'Earthquake Slam', 'Quake Charge', 'Shockwaves reach a quarter farther', 'Stagger control: 12% more stagger', 'Shockwaves break weak walls, and rubble falls from the rocks', 'Efficiency: 12% cheaper, charge grows faster, you recover sooner', 'Normal form mastered: a full charge is spent only by half'] },
      // Tremor Resonance, always on. heavy, stagger = multipliers · speed, accel = it is a heavy fruit · atk = fists compared to your bare hands · leap = the heavy jump · guard = Tremor Guard
      resonance: { heavy: 1.1, stagger: 1.15, speed: .97, accel: .85, atk: 1.24, leap: { gravity: 560, up: 166, bounces: 0, refill: .1, cost: 12, push: 1.12, over: 20 }, guard: { cd: 4, stag: 60, knock: 150, m: .4 } },
      // Quake Charge (0-100, three levels). hit, heavy, air, punch, slam, thing, stop = what fills it · spend = what each ability takes · idle = seconds before it falls, fall = per second, hurt = after a heavy blow
      charge: { at: [40, 80], hit: 6, heavy: 11, air: 9, punch: 14, slam: 5, thing: 6, stop: 12, spend: [18, 24, 36], idle: 5, fall: 9, hurt: 30, hurtAt: .12, names: ['Stable', 'Resonating', 'Maximum'], power: [1, 1.06, 1.18], stagger: [1, 1.12, 1.25] } }),
// Normal form of the Azure Dragon: the pirate stays human. Poses, blows, pictures, sounds and rules are in seiryu.js. Hybrid Form, Full Dragon and Awakening do not exist yet
    F('seiryu', 'Uo Uo no Mi, Model: Seiryu', 'Mythical Zoan', 'legendary', '#4aa6f0', '#1a4a90', 'Strength and pressure', 'Mythical Constitution: more health, harder blows, and you are difficult to move.', 'A deep blue fruit covered in swirls that look like scales. It is much heavier than it should be. They say whoever ate the last one could not be killed.', [
      // rig: speed, dist = the dash (straight, never longer), stop = how close it stops, reach, half (radians) = the blow, whiff = recovery when it finds nobody
      M('Raimei Hakke', 'You drop low, and you are already there, a line of lightning behind you. One straight dash and one strike on one enemy. Walls and enemies stop you. If you miss you stay open.', 'seibagua', 'parts2', 350, [.4, .5, .58], 26, 112, 9, { parts: 'szbagua', short: 'Raimei Hakke', icon: 'sz_bagua', knock: 400, pierce: .3, armorT: [.2, .5], rig: { speed: 560, dist: 124, stop: 13, reach: 27, half: 1, whiff: 1.35 } }),
      // weak = damage on somebody who has lost the balance or is still recovering from an attack
      M('Kongo Kabura', 'Feet down, the arm goes back, and all your strength goes into one swing that bursts with black Haki. Short and slow, but guards count for little, and an enemy caught off balance takes 30% more.', 'seidemolition', 'parts2', 620, [.62, .12, .84], 36, 165, 15, { parts: 'szcrush', short: 'Kongo Kabura', icon: 'sz_crush', knock: 260, breaks: 1, pierce: .5, armorT: [.24, .7], rig: { reach: 31, half: .62, whiff: 1.2, weak: 1.3 } }),
      // weakStag, stun = posture and seconds taken from weak enemies · shake = seconds for the others, most = share of a captain's posture it can take: alone it never knocks one down
      M('Horai Hakke', 'You leap high and come down as a bolt of thunder that runs out over the ground all around you. Weak enemies freeze, and captains lose the blow they were preparing.', 'seipressure', 'parts2', 185, [.56, .14, .6], 38, 48, 18, { parts: 'szwave', short: 'Horai Hakke', icon: 'sz_wave', knock: 80, armorT: [.2, .7], rig: { radius: 88, speed: 230, weakStag: 70, stun: .95, shake: .5, most: .6 } })], { azure: true, melee: 1.05, take: .94, hp: 1.08,
      mast: { title: 'Azure Dragon', xp: [0, 20, 50, 95, 155, 230, 320, 430, 560, 720], dmg: .016, cd: .01, says: ['Normal form: every technique is yours', 'Constitution: 2% more health', 'Thunder Bagua: 15% cheaper, you recover sooner', 'Demolition Fist: you recover 15% sooner', 'Dragon’s Intimidation reaches farther', 'Mythical Resolve grows 20% faster', 'Predator’s Momentum lasts longer', 'Constitution: 2% more health, 3% less damage taken', 'Dragon’s Intimidation holds weak enemies longer and shakes captains more', 'Normal form mastered: Demolition Fist hits 8% harder, and techniques take a third less Resolve'] },
      // Mythical Zoan Constitution, always on (hp, melee and take are just above; hpLv, takeLv = what levels 2 and 8 add). raceHp = share of the extra health for races that already have a lot. push, stun = how far and how long a blow moves you · heavy = stamina of heavy attacks · atk = fists compared to your bare hands
      body: { hpLv: .02, takeLv: .97, raceHp: .5, atk: 1.26, heavy: .92, push: .66, stun: .8, accel: .9, dodge: 1.06, dodgeTime: .86, recover: 1.12, leap: { gravity: 540, up: 164, bounces: 0, refill: .1, cost: 12, push: 1.14, over: 20 } },
      // Mythical Resolve (0-100): the only meter that techniques spend. at = the two steps. hit, last, heavy, skill, stop, parry, dodge, block = what fills it · rate, pool = how much blows can give per second and at once
      // hurt = points for each 1% of health lost in one blow, from hurtMin% up, never more than hurtMax, not more often than hurtGap · fall = lost when you are staggered · idle, fade = seconds before it goes down, points per second · spend = what Z X C take (0 = nothing), only when it is at least Awakened
      // power, far = damage and reach that each step gives to the technique that spends it · armor = [flat, share of your poise]: the hardest blow Stable Stance can take, for each step · armorCost = what holding one costs
      resolve: { at: [40, 80], hit: 4, last: 7, heavy: 9, skill: 9, stop: 10, parry: 12, dodge: 6, block: 3, rate: 9, pool: 16, hurt: 1, hurtMin: 4, hurtMax: 15, hurtGap: 1.2, fall: 30, idle: 6, fade: 7, spend: [0, 30, 26], power: [1, 1.1, 1.2], far: [0, 8, 16], armor: [[36, 1.1], [50, 1.6], [64, 2]], armorCost: 8, names: ['Dormant', 'Awakened', 'Resonating'] },
      // Predator's Momentum (0-100): only fists that land. tempo, atk = for each of its three steps · hurt, fall = lost to a blow and to a stagger · idle, fade as above, late = seconds that level 7 adds
      hunt: { at: [30, 60, 90], hit: 9, last: 14, hurt: 22, fall: 60, idle: 3, late: 1.5, fade: 18, tempo: .035, atk: .015 },
      stages: [{ id: 'human', name: 'Normal form', ready: true }, { id: 'hybrid', name: 'Hybrid Form', ready: true }, { id: 'dragon', name: 'Full Dragon', ready: true }],
      // Stage 2: the Hybrid Form (dragon.js). need = level of the normal form that opens it · on, off = seconds of the transformation (start, middle, end), fast = share of that time from level 2 on · cost = stamina, cd = seconds before you can transform again, lvCost, lvCd = what level 2 leaves of both
      // key, tf = where its mastery and its test tick are kept. Its ten levels are separate from the ten of the normal form
      hybrid: { name: 'Hybrid Form', short: 'Hybrid', color: '#5ac0ff', icon: 'dragon', key: 'seiryuH', tf: 'dragon', needs: 'Azure Dragon', clip: ['cast:drgon', 'cast:drgoff'], parts: ['dzon', 'dzoff'], need: 10, on: [.6, .7, .6], off: [.3, .4, .3], fast: .72, cost: 26, cd: 5, lvCost: .7, lvCd: .6,
        moves: [
          // rig: as in the normal form (speed, dist, stop, reach, half, whiff). The road is straight and never longer than dist
          M('Daiitoku Raimei Hakke', 'Blue lightning gathers into you, then the whole weight of the dragon arrives behind its claws. A straight dash and one blow on one enemy. Walls and enemies stop you. If you miss you stay open.', 'drgbagua', 'parts2', 500, [.46, .5, .62], 32, 145, 11, { parts: 'dzbagua', short: 'Daiitoku Raimei Hakke', icon: 'dz_bagua', knock: 460, pierce: .35, armorT: [.18, .7], hlv: 1, rig: { speed: 640, dist: 146, stop: 15, reach: 34, half: 1.05, whiff: 1.35 } }),
          // passes = five, their rhythm is in DRAGON.TW · pull = how strongly light enemies are drawn in (never captains or bosses) · last… = the final sweep
          M('Gundari Ryuseigun', 'A storm of claw strikes inside a whirl of slashes all round you: five passes, and a last sweep that throws weak enemies away. Light enemies are drawn in a little.', 'drgtwister', 'parts2', 62, [.36, 1.24, .56], 40, 12, 14, { parts: 'dztwist', short: 'Gundari Ryuseigun', icon: 'dz_twist', knock: 1, hits: 5, hlv: 1, armorT: [.2, 1.5], rig: { radius: 52, passes: 5, pull: 26, stag: 12, last: 3.1, lastStag: 66, lastKnock: 190 } }),
          // range, speed = the stream (px, px/s) · every = seconds between two burns, max = burns for each enemy · push = how far each one moves it · burn, time = the fire that stays · far = extra range for each step of Resolve
          M('Kosanze Ragnaraku', 'You leap, turn over in the air and drive both claws into the ground. It splits straight ahead, crackling. It goes through enemies and stops at walls and rocks.', 'drgbreath', 'parts2', 104, [.66, .84, .74], 44, 18, 16, { parts: 'dzbreath', short: 'Kosanze Ragnaraku', icon: 'dz_breath', knock: 1, hits: 4, hlv: 1, rig: { range: 205, speed: 360, every: .17, max: 4, push: 12, burn: 22, time: 3, far: [0, 14, 26] } })],
        // Enhanced Mythical Constitution. These numbers take the place of those of the normal form, they are never added to them. hp, melee, take = as above · push, stun = how far and how long a blow moves you · armor = Stable Stance, [flat, share of poise] for each step of Resolve · regen = stamina that comes back
        body: { hp: 1.16, melee: 1.1, take: .9, atk: 1.38, heavy: .94, push: .46, stun: .66, accel: .84, speed: 1.02, dodge: 1.04, dodgeTime: .9, recover: 1.1, regen: .86, armor: [[46, 1.4], [62, 1.9], [78, 2.4]], leap: { gravity: 580, up: 168, bounces: 0, refill: .1, cost: 14, push: 1.16, over: 20 } },
        scales: { take: .94, hold: .7 }, // Dragon Scales: a second reduction, only for blows that do not make you stagger · hold = share of stagger that ordinary blows still do
        // Dragon's Ferocity (0-100): it takes the place of Predator's Momentum, on the same meter. Fields as in hunt · lv = levels of mastery that make it last longer
        ferocity: { at: [25, 55, 85], hit: 9, last: 16, skill: 12, hurt: 12, fall: 70, idle: 3.6, late: 1.6, fade: 16, tempo: .03, atk: .02, name: 'Ferocity', full: 'FEROCIOUS' },
        recover: { stam: 14 }, // Predatory Recovery: stamina for a whole combo that landed, once for each combo
        // Mythical Resolve in this form: rate = how much faster it grows · spend = what Z X C take, only when it is at least Awakened · level 9 takes a third less
        resolve: { rate: 1.15, spend: [18, 24, 28], power: [1, 1.08, 1.16], save: .67 },
        dash: { cd: 1.6 }, // Dragon Dash: the skill key with free hands
        mast: { title: 'Dragon Hybrid', xp: [0, 25, 60, 115, 190, 285, 400, 540, 700, 900], dmg: .014, cd: .01, says: ['Hybrid Form, with all its techniques', 'You transform faster, cheaper and more often', 'Claws and tail hit 4% harder', 'Daiitoku Raimei Hakke costs 15% less, you recover sooner', 'Gundari Ryuseigun draws light enemies in more strongly', 'Dragon’s Ferocity lasts longer', 'Kosanze Ragnaraku reaches 20 steps farther', 'Predatory Recovery gives half as much again', 'Techniques take a third less Resolve', 'Hybrid Form mastered: Azure Devastation and Dragon Mauler hit 8% harder'] } },
      // Stage 3: the Full Dragon (azure.js). after = the form you must have mastered, need = up to which level. The other fields are the same as in the hybrid
      full: { flame: { name: 'Flame Dragon', need: 10, time: 20, cd: 60, damage: 1.15, burn: 30, burnTime: 3 }, /* hold the form key: the same fire as Kaen */ name: 'Full Dragon', short: 'Dragon', color: '#7ad4ff', icon: 'azure', key: 'seiryuD', tf: 'azure', needs: 'Dragon Hybrid', after: 'hybrid', clip: ['cast:azon', 'cast:azoff'], parts: ['azon', 'azoff'], need: 10, on: [1, 1.1, .8], off: [.5, .7, .4], fast: .8, cost: 40, cd: 12, lvCost: .75, lvCd: .6,
        moves: [
          // range, speed (AZURE.BO) = the beam · every = seconds between two wounds, max = wounds for each enemy · steer = how fast it can turn while it burns (rad/s) · burn, time = the fire that stays · far = extra range for each step of Resolve
          M('Boro Breath', 'You draw your neck back and the light grows between your teeth: everybody can see it coming. Then a river of fire with a white heart runs across the field. It goes through enemies, never through walls. When it ends you are empty for a moment.', 'azboro', 'parts2', 205, [1.15, 1.25, 1.1], 58, 26, 26, { parts: 'azboro', short: 'Boro Breath', icon: 'az_boro', knock: 1, hits: 6, hlv: 1, armorT: [.9, 2.3], rig: { range: 330, back: 62, every: .2, max: 6, push: 9, steer: .55, burn: 40, time: 4, far: [0, 20, 40] } }),
          // five blades; each one wounds the first enemy it meets and is gone. Their roads are in AZURE.KA
          M('Kaifu', 'You roar a storm of thin razors of air out of your jaws. They spray straight ahead in a wide cone; one cast lands at most five cuts.', 'azkaifu', 'parts2', 158, [.46, .42, .5], 38, 30, 11, { parts: 'azkaifu', short: 'Kaifu', icon: 'az_kaifu', knock: 60, hits: 5, hlv: 1, rig: { range: 330 } }),
          // seven turns and the release. pull = only light enemies · last… = the release
          M('Shoryu Kaen Hakke', 'You become a dragon of flame, climb out of sight and dive on the nearest enemy ahead. The blast leaves the ground burning.', 'aztatsu', 'parts2', 96, [.6, 1.9, .9], 60, 12, 28, { parts: 'aztatsu', short: 'Kaen', icon: 'az_tatsu', knock: 1, hits: 7, hlv: 1, armorT: [.4, 2.4], rig: { radius: 96, pull: 34, stag: 14, last: 4.2, lastStag: 90, lastKnock: 260 } })],
        // Mythical Dragon Physique: these numbers take the place of those of the other forms. reach = how much wider than a person you are to hit
        body: { hp: 1.5, melee: 1.15, take: .8, atk: 1.8, heavy: 1, push: .3, stun: .55, accel: 1, speed: 1, dodge: 1.5, dodgeTime: 1.15, recover: 1.2, regen: .84, reach: 11, armor: [[60, 1.7], [78, 2.3], [96, 2.8]], leap: { gravity: 560, up: 0, bounces: 0, refill: .1, cost: 0, over: 14 } },
        scales: { take: .9, hold: .55 }, // Azure Scales: only for blows that do not make you stagger
        // Flame Clouds. Speeds in px/s, turns in rad/s. hover, move, fast, rise, sky = flight energy (0-100) each second: staying up, moving, flying fast, climbing, being above `high` · back = what comes back on the ground, again = how much you need before you can take off after running out · low = when it warns you
        // max = the highest you can go, arena = the same during the fight with the Admiral, start = height after the transformation, fall = how fast you come down when it is over
        fly: { v: 128, slow: 66, fastV: 215, walk: 62, acc: 260, dec: 190, ground: 420, turn: 5.4, turnFast: 2.3, turnGround: 6, up: 66, down: 84, vacc: 210, fall: 34, max: 78, arena: 26, start: 28, high: 34, hover: 2.2, move: 1.6, fast: 6, rise: 5, sky: 2.4, back: 24, again: 30, low: 25, dodge: 5, wrath: 6, storm: 10 },
        presence: { r: 150, cd: 16, stun: .55 }, // Dragon's Presence: weaker enemies who come to fight you hesitate once
        resolve: { rate: 1.1, spend: [40, 22, 36], power: [1, 1.08, 1.18], save: .7 },
        mast: { title: 'Full Dragon', xp: [0, 30, 75, 140, 230, 345, 480, 640, 820, 1050], dmg: .014, cd: .01, says: ['The Full Dragon, with the whole sky', 'You transform faster, cheaper and more often', 'Sky Sovereignty: you turn 15% quicker in the air', 'Claws, jaws and tail hit 5% harder', 'Flight costs 15% less energy', 'Kaifu: the blades cut 10% deeper', 'Boro Breath reaches 30 steps farther', 'Tatsumaki draws light enemies in more strongly', 'Techniques take less Resolve', 'Full Dragon mastered: Boro Breath and Dragon’s Wrath hit 10% harder'] } } }),
// Stage 1 of the Leopard: the human form. Poses, hitboxes and rules are in neko.js. lv = mastery level that opens it (10 levels, see mast)
    F('neko', 'Neko Neko no Mi, Model: Leopard', 'Zoan', 'epic', '#ffc83a', '#a87018', 'Speed and pressure', 'Feline Instinct: quicker steps, dodges and recovery.', 'A golden fruit with dark spots that seem to watch you. Killers are very fond of it.', [
      // rig: range = where it looks for a target, speed, dist = the flight, steer = how much you can turn (rad/s), reach, half = the blow at the end, mom = momentum, chain = recovery after a hit
      M('Ferocious Pounce', 'You crouch on your hands, then you are already in the air. Only the claw at the end hurts: the flight does not. After a hit you can go on with your combo at once.', 'nekopounce', 'parts2', 215, [.3, .6, .46], 18, 44, 5.5, { parts: 'npounce', short: 'Pounce', icon: 'nk_pounce', knock: 85, lv: 2, rig: { range: 175, speed: 430, dist: 135, steer: 1.6, reach: 26, half: 1.05, mom: 14, chain: .2 } }),
      // lunge = first step, last… = the crossed claws at the end. Rhythm: NEKO.BA
      M('Leopard Claw Barrage', 'Ten claws, left and right, each one its own blow, then both arms cross. Enemies can stop you.', 'nekobarrage', 'parts2', 30, [.26, 1.34, .42], 34, 8, 11, { parts: 'nbarrage', short: 'Claw Barrage', icon: 'nk_barrage', knock: 3, hits: 11, lv: 3, rig: { range: 90, lunge: 34, steer: 2.6, reach: 27, half: .85, last: 4.6, lastStag: 60, lastKnock: 110 } }),
      // first, firstStag = the body blow, weak = damage on a staggered enemy
      M('Predator’s Bite', 'Low, close, a shoulder in the ribs, and both hands close like a jaw. One target only. Much stronger on an enemy that has lost its balance.', 'nekobite', 'parts2', 400, [.36, .62, .66], 42, 130, 20, { parts: 'nbite', short: 'Predator’s Bite', icon: 'nk_bite', knock: 330, breaks: 1, lv: 4, rig: { range: 100, dash: 66, reach: 26, first: .3, firstStag: 50, weak: 1.5 } })], { melee: 1.05, feline: true, special: .85,
      // the ten levels of the human form. Later stages (Hybrid Form, Full Leopard, Awakening) will start from the last one
      mast: { xp: [0, 20, 50, 95, 155, 230, 320, 430, 560, 720], dmg: .022, cd: .012, says: ['Feline Instinct', 'Ferocious Pounce', 'Leopard Claw Barrage', 'Predator’s Bite', 'Predator Momentum', 'Enhanced movement: faster sprint, higher leap', 'Combo transitions: attacks follow each other sooner', 'Efficiency: everything costs 10% less', 'Attack control: you can turn while you strike', 'Human form mastered: claws hit 5% harder'] },
      stages: [{ id: 'human', name: 'Human form', ready: true }, { id: 'hybrid', name: 'Hybrid Form', ready: true }, { id: 'leopard', name: 'Full Leopard Form', ready: true }, { id: 'awakening', name: 'Awakening', ready: false }],
      // Feline Instinct, always on. m6, m7 = what levels 6 and 7 add. atk = claws compared to your bare hands, leap = jump
      instinct: { speed: 1.05, accel: 1.5, tempo: .96, dodge: 1.05, dodgeTime: .88, recover: .5, atk: 1.12, turn: 5, m6: { speed: 1.04, dodge: 1.06 }, m7: { tempo: .93 }, leap: { gravity: 470, up: 142, up6: 162, bounces: 0, refill: .1, cost: 9, over: 20 } },
      // Predator Momentum (0-100, four levels). hit, combo, dodge = what fills it · hurt, stop, miss = what empties it (hurt = after losing this share of health at once) · idle = seconds without a blow before it falls, fall = points per second
      // for each level: tempo, accel, cd = attacks, steps and cooldowns
      momentum: { at: [25, 55, 85], hit: 5, combo: 9, dodge: 13, hurt: 40, hurtAt: .12, stop: 22, miss: 14, idle: 3.2, fall: 15, tempo: .035, accel: .16, cd: .07, names: ['Calm', 'Alert', 'Hunting', 'Relentless'] },
      // Stage 2: the Hybrid Form (leopard.js). Opens when the human form is mastered. It has its own ten levels; the three abilities replace the human ones on the same keys and share their cooldowns
      // on, off = the transformation [wind-up, active, recovery], fast = how much shorter from level 2, cost, cd = seconds before you can change again
      // Stage 3 of the Leopard (leopard-full.js). Only out of the hybrid, at hybrid mastery `need`. damage, speed and stamina multiply what the hybrid has
      leopard: { name: 'Full Leopard', short: 'Leopard', color: '#8046be', needs: 'Hybrid Form', need: 10, cost: 35, cd: 10, on: [.45, .35, .45], off: [.2, .25, .2], clip: ['cast:leoon', 'cast:leooff'], parts: ['leoon', 'leooff'], damage: 1.1, speed: 1.15, stamina: 1.25,
        // its own moves take the place of the hybrid's, key by key (Z first). rig: range = where it looks for a target, dist = the furthest leap, time = seconds in the air, high = how high, reach = the circle it hits where he lands
        moves: [M('Comet Pounce', 'You coil and leap high over the ground, black fire trailing behind you like a comet. Everything where you land is hit.', 'lcomet', 'parts2', 265, [.32, .62, .45], 24, 90, 6, { parts: 'lcomet', short: 'Comet', icon: 'nk_pounce', knock: 170, hlv: 1, rig: { range: 210, dist: 175, time: .55, high: 66, reach: 44 } }),
          // at = seconds into the spin when the claws come round · last = the final sweep, and what it does
          M('Black Whirlwind', 'You spin on the spot, tail and claws out, while black fire winds up round you. Everything around you is cut four times; the last sweep throws them out.', 'lspin', 'parts2', 140, [.3, 1.1, .45], 42, 18, 12, { parts: 'lspin', short: 'Whirlwind', icon: 'nk_barrage', knock: 8, hlv: 1, rig: { reach: 84, at: [.1, .36, .62, .92], last: 1.6, lastStag: 60, lastKnock: 190, walk: 34 } }),
          // grab, bite, pillar = what each of the three blows is worth · biteAt, fireAt = seconds after the lunge. Weak enemies are pinned; captains cannot be held and only take the blows
          M('Black Pillar', 'You lunge, pin one enemy under your jaws, and a pillar of black fire roars up through it. Weak enemies cannot get away; captains only take the blows.', 'ljaw', 'parts2', 380, [.3, 1.15, .5], 55, 60, 24, { parts: 'ljaw', short: 'Black Pillar', icon: 'nk_bite', knock: 40, breaks: 1, hlv: 1, rig: { range: 150, dash: 110, reach: 46, grab: .35, bite: .6, pillar: 1, biteAt: .4, fireAt: .72, whiff: .6 } })] },
      hybrid: { name: 'Hybrid Form', short: 'Hybrid', color: '#ff9a2a', icon: 'hybrid', key: 'nekoH', tf: 'hybrid', needs: 'Leopard', clip: ['cast:hybridon', 'cast:hybridoff'], parts: ['hybon', 'hyboff'], lvCost: 1, lvCd: .5, need: 10, on: [.5, .5, .5], off: [.25, .3, .25], fast: .7, cost: 20, cd: 4,
        mast: { xp: [0, 25, 60, 110, 180, 265, 365, 490, 640, 820], dmg: .015, cd: .01, says: ['Hybrid Form', 'Quick transformation: a third faster, half the wait', 'Enhanced claw combos: attacks follow each other sooner', 'Improved Ferocious Pounce: farther and stronger', 'Improved Leopard Claw Barrage: harder crossings, harder end', 'Savage Predator', 'Apex Instinct at full strength', 'Predator Dash (weapon skill key, with your claws out)', 'Enhanced aerial combat: better control in the air, stronger dives', 'Hybrid Form mastered: claws hit 5% harder'] },
        moves: [
          M('Ferocious Pounce', 'You fold up like a spring, tail straight behind you, and both claws arrive together. The flight does not hurt, the landing does. Weak enemies fall down.', 'hybpounce', 'parts2', 265, [.26, .6, .5], 22, 90, 6, { parts: 'hpounce', short: 'Pounce', icon: 'nk_pounce', knock: 140, hlv: 1, rig: { range: 200, speed: 520, dist: 165, steer: 1.9, reach: 32, half: 1.15, mom: 16, chain: .2 }, rough: { range: 175, dist: 140, reach: 29 },
            // hold = what the same key does when you keep it pressed (it shares the key's cooldown)
            hold: M('Shigan', 'Hold the key. You vanish, come out behind the enemy and drive one finger through them. One target only.', 'hybshigan', 'parts2', 310, [.2, .3, .42], 28, 80, 9, { parts: 'hshigan', short: 'Shigan', icon: 'nk_pounce', knock: 60, hlv: 1, rig: { range: 175, behind: 16, miss: 70, reach: 40, jab: .09 } }) }),
          M('Leopard Claw Barrage', 'Twelve claws from above and from below while you keep walking into the enemy, two crossings, then both arms at once. You can be stopped.', 'hybbarrage', 'parts2', 34, [.24, 1.74, .5], 42, 9, 12, { parts: 'hbarrage', short: 'Claw Barrage', icon: 'nk_barrage', knock: 3, hits: 15, hlv: 1, rig: { range: 110, lunge: 44, walk: 46, steer: 2.6, reach: 32, half: .9, cross: 1.7, crossStag: 14, last: 5.2, lastStag: 80, lastKnock: 160 }, rough: { cross: 1, last: 4.2 },
            hold: M('Rankyaku: Gaicho', 'Hold the key. One great kick cuts the air into a huge bird that flies straight on through every enemy. Walls and rocks stop it.', 'hybgaicho', 'parts2', 340, [.36, .16, .5], 36, 100, 12, { parts: 'hgaicho', short: 'Gaicho', icon: 'nk_barrage', knock: 150, hlv: 1, rig: { range: 230, speed: 340, dist: 270, size: 26 } }) }),
          // first = both claws, weak = the bite on somebody who lost the balance, toss = the throw, whiff = recovery when it finds nobody
          M('Savage Predator', 'Both claws, then the teeth, then the enemy flies. Weak enemies are caught and held; captains cannot be held and only take the blows. Devastating on an enemy that has lost its balance.', 'hybsavage', 'parts2', 380, [.34, .9, .66], 55, 60, 24, { parts: 'hsavage', short: 'Savage Predator', icon: 'nk_bite', knock: 40, breaks: 1, hlv: 6, rig: { range: 115, dash: 84, reach: 31, first: .4, firstStag: 40, weak: 1.6, toss: .55, throw: 300, whiff: .75 },
            hold: M('Rokuogan', 'Hold the key. Both fists together, a long breath, and one shockwave through everything in front of you. Very slow to start, very costly, and your strongest blow.', 'hybroku', 'parts2', 620, [.7, .24, .72], 55, 170, 30, { parts: 'hroku', short: 'Rokuogan', icon: 'nk_bite', knock: 300, breaks: 1, hlv: 6, rig: { range: 130, reach: 112, half: .7 } }) })],
        // Apex Instinct, instead of Feline Instinct (never both). early = the share of it you have before level 7. regen = the price: stamina comes back slower
        instinct: { speed: 1.18, accel: 1.8, tempo: .93, dodge: 1.12, dodgeTime: .84, recover: .4, atk: 1.42, weapon: 1.08, regen: .8, early: .6, quickTempo: .96, turn: 6, leap: { gravity: 470, up: 186, bounces: 0, refill: .1, cost: 11, push: 1.42, over: 20 }, air: .5, air9: .8, dive9: 1.15 },
        // Predator Momentum is the same bar; in this form each level is worth more
        momentum: { tempo: .045, accel: .2, cd: .08 }, dash: { cd: 2.2 } } }),
// A fruit that is being made one piece at a time. room = the space on G (numbers, drawings and sounds: room.js): it stays open until its owner closes it, it costs nothing and by itself it hurts nobody. off = it is not among the prizes of the chests yet (treasure-core.js): it is in the test chest
    F('ope', 'Ope Ope no Mi', 'Paramecia', 'legendary', '#e0384a', '#8e1634', 'Control of space', 'ROOM: a space of your own, open for as long as you want.', 'A fruit in the shape of a heart, sewn down the middle by somebody with a steady hand. They say whoever eats it can open the world like a patient on a table.', [
      M('Shambles', 'Two fingers up, and you change places with somebody, or with a crate, a barrel or a stack of them. Only inside your ROOM: small blue corners show who it would be. Enemies need a moment to understand where they are.', 'shambles', 'parts2', 0, [.24, .08, .2], 18, 0, 8, { parts: 'shambles', short: 'Shambles', icon: 'shambles', swap: true })], { room: { title: 'ROOM' } }),
  ].map((f) => [f.id, f]));
  // using abilities trains the fruit: each level = +6% damage and -4% cooldown. Awakening will start from the last level (not in the game yet).
  const MASTERY = { xp: [40, 120, 260, 480], dmg: 0.06, cd: 0.04 };
  // Shambles (game.js, pictures in shambles.js). things = what can be exchanged besides enemies · cone, coneThing = how far from where you look (radians) · slack = how far from the exact spot a body may be put, when it does not fit there · stun, bossStun = seconds the other one needs · lag = pixels a friend may be away from where the others see them
  const SHAMBLES = { things: ['crate', 'barrel', 'stack'], cone: .95, coneThing: .7, slack: 26, stun: .55, bossStun: .35, lag: 60, safe: .2 };
  // THE GEARS of the Gomu Gomu no Mi. tier = mastery level that opens them; ready: false = not playable yet (they show as "in development").
  // look = what the player asked for; every Gear brings its own three moves, body and movement. Gear 4 also needs Armament Haki, Gear 5 the awakening.
  const GEARS = [
    { id: 'gear2', name: 'Gear 2', tier: 1, ready: true, look: 'Redder skin and smoke coming out of the whole body. Speed form. Jet Pistol, Jet Gatling, Jet Bazooka.', color: '#ff5a48',
      info: 'Your blood runs faster. Quicker steps, dashes and attacks for a while, but everything costs more stamina, blows hurt more, and running out of breath ends it badly.',
      cost: 22, dur: 32, cd: 12, warn: 6, // stamina to enter, seconds it lasts, seconds before you can do it again, when the bar starts blinking
      heat: { stun: 1.1, cd: 20 }, // out of stamina while it is on: you stop, breathless, and it takes longer to come back
      // speed = running, accel = how fast you start and turn, tempo = length of normal attacks, dodge/dodgeTime = dash, iframes = share of the invulnerable time kept, recover = after a dash
      // stamCost = every cost, regen = stamina recovery, take = damage taken
      mods: { speed: 1.3, accel: 2.2, tempo: 0.8, dodge: 1.28, dodgeTime: 0.68, iframes: 0.82, recover: 0.55, stamCost: 1.2, regen: 0.8, take: 1.1 },
      on: { wu: 1.08, act: .12, rec: .3 }, off: { wu: .12, act: .1, rec: .2 },
      moves: [
        M('Gomu Gomu no Jet Pistol', 'Too fast to see: the arm is already there. Stops at the first enemy or wall.', 'jetpistol', 'parts2', 165, [.13, 2, .15], 15, 34, 2.8, { parts: 'pistol', short: 'Jet Pistol', icon: 'jet_pistol', knock: 60, rig: { speed: 2300, dist: 132, back: 1050, stop: .06, size: 9 } }),
        M('Gomu Gomu no Jet Gatling', 'Twenty-two punches, each quicker than the last, then both fists at once.', 'jetgatling', 'parts2', 15, [.44, 1.4, .5], 36, 6, 13, { parts: 'gatling', short: 'Jet Gatling', icon: 'jet_gatling', knock: 3, hits: 23, rig: { last: 6, lastStag: 80, lastKnock: 120 } }),
        M('Gomu Gomu no Jet Bazooka', 'Your feet stay planted. Both arms fly back, then two open palms land, too fast to see. Everyone hit flies away.', 'jetbazooka', 'parts2', 275, [.48, .2, .6], 30, 120, 10, { parts: 'jetbazooka', short: 'Jet Bazooka', icon: 'jet_bazooka', knock: 220 })] },
    { id: 'gear3', name: 'Gear 3', tier: 2, ready: true, look: 'You look the same as always: only the blows are gigantic. Elephant Gun, Grizzly Magnum, Red Roc.', color: '#f0a860',
      info: 'You bite your thumb and blow: the air fills one limb and makes it gigantic, for the time of one blow. You move and fight like always; the three moves send everyone flying, but every miss leaves you open.',
      cost: 28, dur: 30, cd: 15, warn: 6, heat: { stun: 1.3, cd: 22 },
      mods: {}, // between one blow and the next Gear 3 is the base form
      on: { wu: .56, act: .1, rec: .24 }, off: { wu: .1, act: .06, rec: .2 },
      moves: [
        // rig: speed, dist, back = the fist; lead, size = where its centre is and how big it is; wide = everyone this close to the blow is hit too
        // slow but strong. cry = he shouts the name himself, half of it while he coils and half with the blow. rig: see = how far he looks for an enemy, size = the ball. The seconds and the longest way are in GRAND.GUN
        M('Gomu Gomu no Elephant Gun', 'You fill your body with air and blow it down your arm, until your fist is a huge ball far behind you. Haki turns it black, and it flies straight at the enemy. Very slow, very strong. It hits everyone on its way and stops at walls.', 'elephantgun', 'parts2', 560, [2.38, 4, .5], 32, 250, 8, { parts: 'elephant', short: 'Elephant Gun', icon: 'g3_gun', knock: 330, armor: true, cry: true, rig: { see: 190, size: 36 } }),
        // rig: see = how far he looks for an enemy; far = how much room he wants before the run, hop = the longest leap away; speed, run (longest way), turn = the run; leap = its longest way; size = a fist, wide and wave = the circle around the blow and its share of the damage. The seconds are in GRAND.GRIZ
        M('Gomu Gomu no Grizzly Magnum', 'You leap away and blow into both arms at once. You run at the enemy with two giant fists behind you, leap, harden them with Haki in the air, and both land together. Full damage under the fists, half all around.', 'grizzlymagnum', 'parts2', 500, [.96, 4, .6], 40, 190, 13, { parts: 'grizzly', short: 'Grizzly Magnum', icon: 'g3_grizzly', knock: 260, armor: true, rig: { see: 322, far: 312, hop: 257, speed: 200, run: 300, turn: 3.4, leap: 106, size: 37, wide: 108, wave: .5, slow: { slow: .6, time: 1.4 } } }),
// the Elephant Gun in flames. rig: wide, wave = the fire around the blow and its share of the damage; burn = what it leaves on everybody it touches. The seconds are in GRAND.ROC
        M('Gomu Gomu no Red Roc', 'An Elephant Gun in flames. Haki turns the giant fist black, black and red lightning runs over it, and it catches fire. It flies straight at the enemy and explodes: half damage all around, and everyone it touches keeps burning.', 'redroc', 'parts2', 640, [2.78, 4, .5], 52, 300, 18, { parts: 'elephant', short: 'Red Roc', icon: 'g3_roc', knock: 360, armor: true, cry: true, rig: { see: 190, size: 36, wide: 92, wave: .5, burn: { burn: 40, time: 4 } } })] },
    // Gear 4 has several forms: each one is a Gear of its own on the wheel (gear: 4), with its own body, movement, moves and way to unlock it. A new form = a new entry here
    { id: 'bounceman', gear: 4, name: 'Gear 4: Bounceman', short: 'Bounceman', role: 'Power and rebounds', tier: 3, haki: true, ready: true, quest: 'bounceman', color: '#e0405c',
      look: 'A round body full of air, huge arms, small legs. Haki covers arms, shoulders, back, chest and shins black and deep crimson. Never stops bouncing: it moves by bouncing, and its sprint is a jet flight. Kong Gun, Kong Organ, King Kong Gun.',
      info: 'Haki, then air in the muscles. You become a huge spring: every blow is loaded and let go, light hits do not stop your attacks, and sprinting makes you fly, kicking the air up to three times before you land. When it ends you are worn out for a while.',
      cost: 40, dur: 28, cd: 26, warn: 6, heat: { stun: 1.1, cd: 36 },
      // steady = how much of a blow your attacks ignore (× poise), push = how far hits throw you, stun = how long they stop you, block = stamina lost when blocking
      mods: { speed: 0.95, accel: 0.7, tempo: 1.12, atk: 1.15, dodge: 1.05, dodgeTime: 1.12, recover: 1.3, stamCost: 1.15, regen: 0.8, take: 0.82, block: 0.75, steady: 1.4, push: 0.55, stun: 0.75 },
      // flight: rebounds before you must land, gravity and push (px/s), speed in the air (× sprint), speed of a rebound with Dodge, seconds on the ground to get the rebounds back, stamina of each one
      air: { bounces: 3, gravity: 430, up: 130, fly: 1.22, dash: 250, refill: 0.6, cost: 4 },
      // after it runs out (full) or when you stop it yourself (early): slower and weaker, but you can still fight
      spent: { full: 8, early: 3, speed: 0.85, atk: 0.88, stRegen: 0.55 },
      on: { wu: 1.42, act: .1, rec: .5 }, off: { wu: .18, act: .1, rec: .5 },
      moves: [
        // rig: see = how far he looks for an enemy; speed and dist = the flight; fire = from how close he shoots; size = the fist; blast, share = the air behind the fist and its share of the damage. breaks = goes through a raised guard. The seconds are in KONG.T
        M('Gomu Gomu no Kong Gun', 'Your forearm swells and the fist goes back inside it, pressed like a spring. You fly straight at the enemy and it shoots out like from a cannon. Breaks guards, throws everyone it hits very far, and the blast goes on behind them.', 'konggun', 'parts2', 460, [.66, 3, .3], 30, 190, 7, { parts: 'kong', short: 'Kong Gun', icon: 'bm_kong', knock: 500, breaks: 1, cry: true, rig: { see: 250, speed: 560, dist: 190, fire: 74, size: 20, blast: 74, share: .4 } }),
        // the power is of one shot. rig: see = how far he looks for an enemy; size = a fist; last, lastStag, lastKnock = all six together at the end (last = times one shot). The seconds, the number of shots and the reach are in ORGAN.T
        M('Gomu Gomu no Kong Organ', 'Both fists go back inside the arms, then you fire Kong Guns without a pause over a wide front. You are so fast that you seem to have six arms, three on each side. At the end all six fire together.', 'kongorgan', 'parts2', 26, [.6, 4, .3], 40, 5, 12, { parts: 'organ', short: 'Kong Organ', icon: 'bm_organ', knock: 2, breaks: 1, cry: true, hits: 16, rig: { see: 190, size: 13, last: 6, lastStag: 120, lastKnock: 380 } }),
        // the numbers of Kong Gun (king = the bigger version, KT in kong.js). rig: wave = radius of the shockwave, share = its damage compared to the fist
        M('Gomu Gomu no King Kong Gun', 'Kong Gun with all the air in one arm: the forearm grows bigger than you are, you fly at the enemy and the fist shoots out. Very slow, very expensive, and nothing you have hits harder. If you miss, you are open.', 'kingkong', 'parts2', 760, [1.35, 2, 1.15], 62, 300, 34, { parts: 'king', short: 'King Kong Gun', icon: 'bm_king', knock: 200, breaks: 1, cry: true, cam: 26, rig: { king: 1, see: 250, speed: 560, dist: 170, fire: 118, size: 30, wave: 92, share: .3 } })] },
    { id: 'snakeman', gear: 4, name: 'Gear 4: Snakeman', short: 'Snakeman', role: 'Speed and pursuit', tier: 3, haki: true, ready: true, quest: 'snakeman', color: '#c050e8',
      look: 'Lean body, hair standing up in spikes, Haki on the arms and legs. Punches that turn in the air. Jet Culverin, Black Mamba, King Cobra.',
      info: 'Python: your fists look for the enemy by themselves, turn at sharp angles in the air and get faster at every corner. You are the quickest you can be, but blows hurt more and nothing protects you while an attack is in the air. When it ends you are worn out for a while.',
      cost: 40, dur: 28, cd: 26, warn: 6, heat: { stun: 1.1, cd: 36 },
      mods: { speed: 1.42, accel: 2.8, tempo: 0.74, dodge: 1.5, dodgeTime: 0.6, iframes: 0.8, recover: 0.45, stamCost: 1.15, regen: 0.85, take: 1.12 },
      spent: { full: 8, early: 3, speed: 0.85, atk: 0.88, stRegen: 0.55 },
      on: { wu: 1.0, act: .1, rec: .32 }, off: { wu: .14, act: .08, rec: .42 },
      // mastery of the form: hits needed for rank 1-5. 2: shorter lines, so it turns more often · 3: reads movement better · 4: more speed per corner (same top speed) · 5: one more correction for King Cobra
      ranks: [15, 40, 80, 140, 220],
      // PYTHON settings of each move. range = how far it looks for a target · v0, gain, vmax = first speed, multiplier at every corner, top speed (px/s) · leg, min = longest and shortest straight line · turns = corners at most · dist, life = path and time at most
      // zig = angle of the corners, bend = sharpest turn allowed (degrees) · predict = how much it aims ahead of a moving enemy (0-1) · close = from here it goes straight for the target · reacq = it gives up beyond this distance · back = speed of the return · stop = pause on the hit · max = safety limit of the whole attack
      moves: [
        M('Gomu Gomu no Jet Culverin', 'You vanish, appear at the right distance and throw one fist. It turns at sharp corners, faster at each one, goes around the enemy and hits from behind. Then it jumps to a second enemy close by, for part of the damage.', 'jetculverin', 'parts2', 214, [.36, 2, .28], 20, 60, 4.5, { parts: 'culverin', short: 'Jet Culverin', icon: 'sn_culverin', knock: 90, cam: 10, rig: { size: 15, near: 130, dash: { time: .09, from: 88, min: 34, max: 74 } }, python: { mode: 'predictive', range: 310, second: .6, v0: 560, gain: 1.28, vmax: 1500, leg: 74, min: 34, turns: 6, dist: 900, life: 1.8, zig: 46, bend: 145, predict: .6, close: 62, reacq: 340, back: 1900, stop: .1, max: 3 } }),
        // rig: n = punches, gap → gap2 = time between them, last… = the two final fists together
        M('Gomu Gomu no Black Mamba', 'Your arms zigzag around up to three enemies and hit from every side, so fast that crimson lines stay in the air. Then both fists at once.', 'blackmamba', 'parts2', 33, [.42, 2, .5], 42, 10, 14, { parts: 'mamba', short: 'Black Mamba', icon: 'sn_mamba', knock: 5, hits: 16, rig: { n: 14, gap: .11, gap2: .07, reach: .12, throw: 1.56, land: .1, hold: .16, size: 18, last: 3.4, lastStag: 60, lastKnock: 90 }, python: { mode: 'assisted', range: 220, v0: 620, gain: 1.36, vmax: 1500, leg: 54, min: 26, turns: 4, dist: 430, life: .6, zig: 54, bend: 150, predict: .35, close: 46, reacq: 250, back: 2600, stop: .03, max: 3.4 } }),
        M('Gomu Gomu no King Cobra', 'A stronger Jet Culverin. The compressed arm slashes across the whole fight, over itself, on a new path every time and faster at every corner. At the end the forearm swells, the fist goes back inside it like in Kong Gun, and it shoots out with all that speed. If it misses, you are open.', 'kingcobra', 'parts2', 600, [.6, 1.75, .95], 58, 200, 30, { parts: 'cobra', short: 'King Cobra', icon: 'sn_cobra', knock: 150, breaks: 1, cam: 20, rig: { size: 18, loop: .56, strike: .88, land: .97, home: 1.4, back: .3, reach: 38 }, python: { mode: 'loop', range: 270, v0: 460, gain: 1.24, vmax: 1800, leg: 90, min: 40, turns: 8, dist: 1700, life: 2.6, zig: 40, bend: 170, predict: .8, close: 90, reacq: 420, back: 1700, stop: .2, max: 3.8 } })] },
    // later: Tankman (enormous round body, defence and counterattacks: Belly Guard, Cannonball, Full Tank Slam)
// THE AWAKENING. It does many things and none of them best: Bounceman hits harder with one blow and takes more, Snakeman is faster. Nine techniques in three sets, a rubber world, a jump
    { id: 'gear5', name: 'Gear 5', short: 'Gear 5', role: 'Freedom', tier: 4, awakening: true, haki: true, ready: true, quest: 'gear5', color: '#fff0c0', title: 'SUN GOD NIKA',
      look: 'Clothes and hair turn white, accessories purple, a ring of cloud around shoulders and head. Cartoon physics, rubber ground. Dawn Rocket, Dawn Gatling, Bajrang Gun.',
      info: 'The true shape of the fruit. The body does whatever you can imagine and the island becomes rubber with it: dodge to turn the ground under you into a trampoline, sprint and dodge to jump. It burns through your strength faster than any other Gear, blades still cut you, and when it ends you are an empty balloon.',
      cost: 50, dur: 32, cd: 60, warn: 7, heat: { stun: 1.7, cd: 80 },
      // reach = longer normal attacks. push > 1: you fly further when hit, stun < 1: and you come back sooner
      mods: { speed: 1.26, accel: 3, tempo: 0.9, atk: 1.12, dodge: 1.32, dodgeTime: 0.95, recover: 0.5, stamCost: 1.12, regen: 0.7, take: 1, push: 1.35, stun: 0.65, reach: 1.45 },
      // jump: up = push (px/s), cost = stamina, bounces = rebounds on rubber in a row, refill = seconds on the ground before they come back
      air: { bounces: 3, gravity: 470, up: 172, cost: 4, jump: 10, refill: 0.5, over: 22 },
      // the rubber world: dur = seconds, max = patches at once, rocks = rubber rocks at once, r = size of a patch, cost = stamina for the one under a dodge, slow = enemies walking on it, back = share of stamina spent when a blow rebounds on you
      env: { dur: 9, max: 5, rocks: 4, r: 46, cost: 3, slow: 0.68, back: 0.7, throwR: 26 },
      // how strongly enemies are deformed (only what you see): weak ones, strong ones, bosses
      toon: { weak: 1, strong: 0.55, boss: 0.35 },
      gigant: { drain: 0.8, regen: 0, r: 1.8, reach: 1.7, atk: 1.35, speed: 0.85, take: 0.8 }, // while you are a giant: drain = extra seconds of Gear 5 burned every second
      spent: { full: 14, early: 5, speed: 0.78, atk: 0.82, stRegen: 0.5 },
      on: { wu: 2.3, act: .1, rec: .72 }, off: { wu: .3, act: .1, rec: .5 },
      // mastery points for rank 1-5. 2: one more rebound, Dawn Whip and Dawn Stamp · 3: rubber lasts 40% longer, Dawn Cymbal and Mole Pistol · 4: everything costs 10% less, Lightning · 5: Gigant
      ranks: [0, 40, 100, 200, 340], sets: ['Dawn', 'Body', 'World'],
      moves: [
        // rig: range = where it looks for a target, speed, dist, steer = how fast it can turn (rad/s), turn = how much in all, walls = rebounds on rocks, miss = recovery when it hits nothing · pull = steps back before it, max = enemies in a row, hop = longest jump to the next one, chain = damage on the second and third
        M('Gomu Gomu no Dawn Rocket', 'You are the slingshot: your hands hold the ground, your legs run backwards, and you fly off head first. You bounce like a pinball between up to three enemies, and every rebound on a rock makes it stronger.', 'dawnrocket', 'parts2', 330, [.52, .8, .34], 24, 130, 6, { parts: 'rocket', short: 'Dawn Rocket', icon: 'n_rocket', knock: 170, cam: 16, rig: { range: 260, speed: 560, dist: 334, steer: 3.4, turn: 1.5, walls: 2, miss: .75, pull: 34, max: 3, hop: 190, chain: .75 } }),
        // rig: walk = you can move while you punch, last… = the final blow. Rhythm and sizes: NIKA.GAT
        M('Gomu Gomu no Dawn Gatling', 'You grab whoever is near and jump in: a ball of dust that rolls where you steer it, with fists and shoes flying out of it. One uppercut throws everybody out.', 'dawngatling', 'parts2', 20, [.55, 2.55, .85], 44, 7, 17, { parts: 'gatling5', short: 'Dawn Gatling', icon: 'n_gatling', knock: 3, hits: 27, rig: { range: 125, walk: 46, dive: 420, ball: 62, last: 7, lastStag: 120, lastKnock: 190 } }),
        // rig: full = radius of the fist, wave = radius of the shockwave, share = its damage. The clock of the fist is NIKA.BJ
        M('Gomu Gomu no Bajrang Gun', 'You blow into one arm until the fist is bigger than the sky and leaves the picture. For a moment there is only silence and a shadow. Then it lands, and whoever stood there is as flat as paper. You are open before, and completely empty after.', 'bajrang', 'parts2', 1500, [2.45, .86, 2.1], 84, 500, 60, { parts: 'bajrang', short: 'Bajrang Gun', icon: 'n_bajrang', knock: 200, breaks: 1, up: 74, rig: { range: 230, full: 150, wave: 230, share: .3 } }),
        M('Gomu Gomu no Dawn Whip', 'One leg coils like a spring, goes all the way around you and throws the ordinary enemies it catches far away.', 'dawnwhip', 'parts2', 270, [.34, .42, .5], 26, 90, 8, { parts: 'whip5', short: 'Dawn Whip', icon: 'n_whip', knock: 160, rank: 2, rig: { range: 120 } }),
        M('Gomu Gomu no Dawn Stamp', 'You run up steps of cloud, look down and stamp: small, bigger, then a foot as big as a boat. The ground stays rubber.', 'dawnstamp', 'parts2', 400, [.72, .24, .6], 30, 170, 11, { parts: 'stamp5', short: 'Dawn Stamp', icon: 'n_stamp', knock: 80, rank: 2, breaks: 1, rig: { range: 105, full: 34, wave: 78, share: .4 } }),
        M('Gomu Gomu no Dawn Cymbal', 'A golden cymbal in each hand, and somebody in the middle. Ordinary enemies scatter like pancakes. You will feel it too.', 'dawncymbal', 'parts2', 460, [.8, .16, .8], 38, 190, 15, { parts: 'cymbal5', short: 'Dawn Cymbal', icon: 'n_cymbal', knock: 6, rank: 3, rig: { range: 130, full: 26, wave: 58, share: .35 } }),
        // steer = how well it follows under the ground. It cannot cross the water
        M('Gomu Gomu no Mole Pistol', 'You punch the ground and fists march out of it, each bigger, the last one a giant uppercut under somebody’s feet.', 'molepistol', 'parts2', 340, [.42, 1.6, .4], 26, 140, 9, { parts: 'mole', short: 'Mole Pistol', icon: 'n_mole', knock: 40, rank: 3, rig: { range: 260, speed: 330, steer: 5, dist: 300, full: 18 } }),
        // wide = half width of the bolt. Rocks stop it
        M('Gomu Gomu no Lightning', 'You leap up and the sky answers. Rubber does not mind: you catch the bolt and throw it, and it jumps from enemy to enemy.', 'gumlightning', 'parts2', 430, [.95, .18, .55], 40, 120, 19, { parts: 'bolt', short: 'Lightning', icon: 'n_bolt', knock: 90, rank: 4, cam: 14, rig: { range: 270, wide: 11, wave: 48, share: .4 } }),
        M('Gomu Gomu no Gigant', 'You stretch yourself sky high and land a giant for ten seconds: long arms, heavy blows, slower steps that shake the ground. Gear 5 burns almost twice as fast.', 'gigant', 'parts2', 0, [.9, .1, .4], 36, 0, 40, { parts: 'gigant', short: 'Gigant', icon: 'n_gigant', rank: 5, rig: { dur: 10 } })] },
  ];
  // HOW TO UNLOCK BOUNCEMAN: the quest "The Weight of Haki", given by Old Morrow. Every number can be changed here.
  // level = character level · mastery = share of the full Gomu mastery · gear3 = hits landed in Gear 3 (rank 5 = the last number) · wil = Willpower for Armament Haki, level 2
  // the blows of Gear 3 are few and huge (Elephant Gun, Grizzly Magnum, Red Roc), so few hits are asked
  // newWorld: the New World is not in the game yet, so for now this step is skipped
  const UNLOCK = { bounceman: { level: 40, mastery: 0.6, gear3: [3, 8, 14, 22, 30], wil: 18, newWorld: false, trial: { armed: 3, hits: 4, time: 60, timing: 3 }, ring: 130 },
    // Snakeman has its own road: the quest "The Uncatchable", given by Sister Wren. obs = Willpower for Observation Haki, level 3 (less than the Supreme King's, which is never needed)
    snakeman: { level: 45, mastery: 0.75, wil: 20, newWorld: false, watch: { dodges: 5, hits: 8 }, python: { redirect: 5, fast: 3, clean: 4 }, ring: 130 },
    // Gear 5: the quest "The Rhythm of Liberation", given by Mama Dunbo. wil = Willpower for advanced Armament Haki (less than the Supreme King's, which is never needed)
    // faces = share of damage that a Gear does to the wrong face · seen = share of damage of an ability used twice in a row · trial: far = how far a drum must be hit from, bounces in a row, stars in how many seconds · wake = share of health at which it happens
    gear5: { level: 60, mastery: 1, wil: 21, faces: 0.1, seen: 0.4, trial: { far: 70, bounces: 5, stars: 5, time: 40 }, wake: 0.35, ring: 130 } };
  // damage of an ability = dmg × (base + Willpower·wil + level·lv)
  const FRUIT_SCALE = { base: 0.72, wil: 0.022, lv: 0.006 };

  // RACES: bodies and flames. take = damage taken, drain/rest = flame spent and regained per second (100 = full)
  const RACE_BODY = { titan: { scale: 1.4, r: 8, reach: 1.25, speed: 0.9, dodgeCost: 1.15, load: 8 }, oni: { melee: 1.08, dodge: 0.88 } };
  const RACE_FLAME = {
    lunarian: { name: 'Lunarian Flame', cd: 2.5, drain: 5, rest: 8, on: { take: 0.72, speed: 0.92, burn: 8 }, off: { take: 1.1, speed: 1.07, atk: 1.08 }, fire: 1.1 },
    seraphim: { name: 'Flame Defense', cd: 3.5, drain: 9, rest: 7, on: { take: 0.62, speed: 0.86 }, off: {}, burst: { dur: 4, atk: 1.18, speed: 1.16 } },
  };
  // Haki is learned on the skill tree (haki.js). These are the base numbers: how long, how often, how strong before any skill.
  // What can break and what never will. need = strength of the tremor (1 any heavy blow or wave, 2 only the strongest), coins = what falls out, back = seconds before it is there again.
  // Everything that is not in this list (quest stones, people, campfire, chests, the ground itself) cannot be touched: a new object is safe until somebody writes it here.
  const OBJECTS = { crate: { need: 1, r: 7, coins: [1, 4], back: 100 }, barrel: { need: 1, r: 6, coins: [1, 5], back: 100 }, stack: { need: 2, r: 11, coins: [4, 10], back: 160 }, ruin: { need: 2, r: 10, coins: [6, 14], back: 200 }, rock: { react: 'crack' }, palm: { react: 'sway' } };
  const HAKI = { armament: 15, dur: 10, cd: 30, dmg: 1.25, kingRadius: 135, kingDmg: 90, kingLv: 0.01, sight: 190 };
  const POSTERS = [1e6, 3e6, 1e7, 3e7, 1e8, 3e8, 1e9]; // a new wanted poster is printed at each of these bounties

  // online rooms: pirates per room, extra enemy health per extra pirate, updates per second, how often enemies reconsider their target
  const ONLINE = { maxPirates: 5, hpPerPirate: 0.6, sendRate: 20, retarget: 1.6, aggroOnHit: 0.25, maxHit: 20000 }; // maxHit = the most a guest's one blow may do. Above the greatest real one (Bajrang Gun at level 100 with Willpower and Haki, about 8,000)
  if (RULES.balance.on) { FOE.hp = RULES.balance.grow; for (const [k, v] of Object.entries(RULES.balance.hp)) ENEMIES[k].hp = v; }

  return { SHAMBLES, UNLOCK, TEST_CHEST, GEARS, MASTERY, FRUIT_SCALE, RULES, RACE_BODY, RACE_FLAME, STYLE_SKILLS, EXTRA, FRUITS, OBJECTS, HAKI, POSTERS, ONLINE, CONFIG, WEAPONS, STYLES, ANIM, ENEMIES, FOE_AI, FOE, BOSS_FLASKS };
})();
