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
    // hits
    hitStop: 0.06, hurtTime: 0.32, staggerTime: 0.75, invulnAfterHit: 0.35, comboReset: 0.7, inputBuffer: 0.3,
    // healing
    healTime: 0.95, healFrac: 0.4, flasks: 3,
    // lock-on
    lockRange: 230, lockBreak: 300,
    // death
    respawnTime: 3,
  };

  // a move: m = damage multiplier, wu/act/rec = wind-up / active / recovery seconds, stam, stag = poise damage, lunge = px moved forward
  const mv = (m, wu, act, rec, stam, stag, lunge = 0, extra = {}) => ({ m, wu, act, rec, stam, stag, lunge, ...extra });
  const WEAPONS = {
    katana:     { range: 32, arc: 110, light: [mv(1, .11, .08, .22, 13, 12, 14), mv(1.05, .1, .08, .24, 13, 12, 14), mv(1.3, .15, .1, .32, 16, 20, 22)], heavy: mv(2.1, .42, .12, .42, 28, 38, 34), knock: 26 },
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
  // light/heavy animation per weapon kind (sprite.js anim names)
  const ANIM = { katana: ['slash', 'heavy'], cutlass: ['slash', 'heavy'], greatsword: ['heavy', 'heavy'], daggers: ['flurry', 'flurry'], staff: ['sweep', 'thrust'], spear: ['thrust', 'sweep'], pistol: ['shoot', 'punch'], rifle: ['shoot', 'punch'], slingshot: ['shoot', 'punch'], knuckles: ['jab', 'slam'], unarmed: ['punch', 'slam'] };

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
      sprite: { gender: 'masc', body: 'avg', age: 'adult', race: 'human', weapon: 'cutlass', anim: 'slash',
        look: { skin: 1, hair: 'short', hairColor: 1, eye: 3, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'jacket', clothColor: 5, clothHex: '#f0f3f6', trimHex: '#2f5fae', pantsHex: '#2f4f8e', acc: 'scarf' } },
    },
  };
  // Devil Fruits: eaten once, for life. dmg grows with Willpower and level. shot = projectile, radius = all around, range/arc = in front.
  // take = share of damage taken, slip = chance that a hit passes through (Logia bodies)
  const F = (id, name, type, rarity, color, dark, power, info, passive, desc, move, fx = {}) => ({ id, name, type, rarity, color, dark, power, info, passive, desc, move, ...fx });
  const FRUITS = Object.fromEntries([
    F('bara', 'Bara Bara no Mi', 'Paramecia', 'rare', '#e0562a', '#a8301a', 'Bara Bara Ho', 'your fist flies off and comes from far away.', 'Your body splits apart: blades hurt you 25% less.', 'An orange fruit covered in swirls. Whoever eats it can be cut into pieces and feel nothing.', { dmg: 150, wu: .22, act: .05, rec: .3, stam: 20, stag: 34, cd: 4, shot: { speed: 380, dist: 170, size: 5 } }, { take: 0.75 }),
    F('gomu', 'Gomu Gomu no Mi', 'Paramecia', 'epic', '#8a4ac8', '#5a2a92', 'Gomu Gomu no Pistol', 'a stretched punch that hits everything in a long line.', 'Rubber body: you take 12% less damage.', 'A purple fruit covered in swirls. It tastes horrible. It makes your body stretch like rubber.', { dmg: 200, wu: .3, act: .12, rec: .34, stam: 24, stag: 55, cd: 5, range: 112, arc: 30, knock: 60 }, { take: 0.88 }),
    F('suna', 'Suna Suna no Mi', 'Logia', 'epic', '#d8b05a', '#9a7428', 'Desert Spada', 'a blade of sand that cuts through a whole line of enemies.', 'Body of sand: 15% of hits pass through you.', 'A dry, heavy fruit. Sand runs out of it when you shake it.', { dmg: 190, wu: .34, act: .05, rec: .4, stam: 26, stag: 40, cd: 6, shot: { speed: 340, dist: 230, size: 8 }, pierce: true }, { slip: 0.15 }),
    F('hie', 'Hie Hie no Mi', 'Logia', 'epic', '#8ad8f0', '#3a92c0', 'Ice Age', 'everything around you freezes and stops.', 'Body of ice: 15% of hits pass through you.', 'A pale blue fruit, so cold that it burns your fingers.', { dmg: 140, wu: .4, act: .14, rec: .42, stam: 30, stag: 200, cd: 10, radius: 78 }, { slip: 0.15 }),
    F('mera', 'Mera Mera no Mi', 'Logia', 'epic', '#f07a2a', '#c0301a', 'Hiken', 'a fist of fire as big as a boat.', 'Body of flame: 15% of hits pass through you.', 'A fruit shaped like a flame. It is warm, and it never cools down.', { dmg: 240, wu: .42, act: .05, rec: .44, stam: 32, stag: 60, cd: 8, shot: { speed: 300, dist: 240, size: 13 }, pierce: true }, { slip: 0.15 }),
    F('goro', 'Goro Goro no Mi', 'Logia', 'epic', '#f2dc4a', '#b08a1a', 'El Thor', 'lightning falls on everything around you.', 'Body of lightning: 15% of hits pass through you.', 'A yellow fruit that crackles in your hand. The people of the sky called its owner a god.', { dmg: 260, wu: .55, act: .12, rec: .5, stam: 36, stag: 70, cd: 10, radius: 66 }, { slip: 0.15 }),
    F('gura', 'Gura Gura no Mi', 'Paramecia', 'legendary', '#e8e8f0', '#8a92a8', 'Kaishin', 'you punch the air, and the air breaks.', 'Quake body: nothing staggers you while you use it.', 'A white fruit, heavy as an anvil. They say its power can destroy the world.', { dmg: 380, wu: .7, act: .16, rec: .6, stam: 45, stag: 140, cd: 16, radius: 104, armor: true }),
  ].map((f) => [f.id, f]));
  // Haki awakens with Willpower. Observation always works; Armament is switched on; the Supreme King's is released while Armament is on.
  const HAKI = { observation: 12, armament: 15, conqueror: 22, dur: 10, cd: 30, dmg: 1.25, kingRadius: 135, kingDmg: 90, sight: 190 };
  const POSTERS = [1e6, 3e6, 1e7, 3e7, 1e8, 3e8, 1e9]; // a new wanted poster is printed at each of these bounties

  // online rooms: pirates per room, extra enemy health per extra pirate, updates per second, how often enemies reconsider their target
  const ONLINE = { maxPirates: 4, hpPerPirate: 0.6, sendRate: 20, retarget: 1.6, aggroOnHit: 0.25, maxHit: 5000 };
  return { FRUITS, HAKI, POSTERS, ONLINE, CONFIG, WEAPONS, STYLES, ANIM, ENEMIES };
})();
