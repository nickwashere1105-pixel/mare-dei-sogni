// The Admiral of Light: every number, every ability and every word of the fight. How it works is in admiral.js, how it looks in admiral-view.js, how it sounds in admiral-sound.js.
// Canon names kept on purpose: Pika Pika no Mi, Yata no Kagami, Ama no Murakumo, Yasakani no Magatama. All the other names (Light Bullet, Three-Cut Sword, Heavenly Thrust, Accelerated Kick, Clone Sword Assault, Golden Flash, Eightfold Light Execution …) are names of this game, not of the manga.
'use strict';
window.ADMIRAL_DATA = (() => {
  const CFG = {
    hp: 10500, hpLevel: .035, dmgLevel: .011, levels: 45,   // health and damage grow with the average level of the crew, up to this many levels
    gates: [.70, .35, .18, 0],                             // shares of health where she stops, whatever hits her: phase 2, phase 3, the last technique, the end
    body: .15,                                             // share of a blow without Haki that reaches a body of light
    prof: .015, profMax: .25,                              // more damage for each point of Willpower above Armament Haki
    poise: 150, poiseBack: 14, rest: 7, stun: 1.7, parried: 1.7, // posture; seconds after a stagger in which posture falls three times slower; how long she stays open
    grace: .42,                                            // after one of her blows nothing of hers hits you for this long: no chain can hold you
    near: 46, keep: [0, 170, 60, 110],                     // how far she likes to be, by phase
    gap: [0, [1, 1.7], [.55, 1.05], [.4, .8]],             // seconds between two techniques, by phase
    speed: [0, 40, 66, 92], accel: { time: 100, wu: .8, gap: .6 }, // phase 3: after this many seconds her warnings and pauses are this much shorter, never less
    sea: .06, crash: 14, respawn: 9, respawnAlone: 4,                     // share of health lost when a kick throws you into the sea (it never kills); damage against a container; seconds before a fallen friend is back in the fight
    falls: 3,                                              // how many times the crew can fall, all together, in one fight: at the last one the fight is lost
    step: { t: .14, d: [0, 56, 56, 64], cd: [0, 3, 2.2, 1.4] }, // the short step of light, by phase: how far, and the pause between two
    flasks: 2,                                             // healing flasks given back to each pirate when a phase begins (never above what a pirate can carry)
    parry: .012, clone: .004,                              // what a parry and a broken clone are worth in the count of who did what, as a share of her health
    reward: { coins: 4000, bounty: 30e6 /* for whoever did the most: the others get their share of it */, items: [['lightinsignia', 1], ['lightdossier', 1], ['bigmedkit', 2]] },
  };
  const PHASES = [null, { name: 'The Yellow Monkey', mood: 'Relaxed' }, { name: 'The Light Blade', mood: 'Focused' }, { name: 'The Speed of Light', mood: 'Serious' }];

  // cd = seconds before she can use it again · area = it takes a lot of ground: never more than two of these in a row · warn = the words on the screen
  // stop = an armed blow (Armament Haki) that breaks her posture stops it halfway · what each one does is written in SCRIPT, admiral.js
  const MOVES = {
    bullet:   { name: 'Light Bullet', phase: [1, 2, 3], cd: 1.6, warn: 'Laser' },
    rkick:    { name: 'Rising Kick', phase: [1, 2, 3], cd: 4, warn: 'Too close: roll away', stop: 1 },
    chain:    { name: 'Three Kicks', phase: [1, 2, 3], cd: 7, warn: 'Only the last kick can be parried', stop: 1 },
    ring:     { name: 'Ring of Light', phase: [1, 2], cd: 8, warn: 'Roll through the ring' },
    kick:     { name: 'Light-Speed Kick', phase: [1, 2], cd: 7, warn: 'Kick', stop: 1 },
    yata:     { name: 'Yata no Kagami', phase: [1, 2], cd: 11, warn: 'Reflected light', canon: 1 },
    flash:    { name: 'Blinding Flash', phase: [1, 2], cd: 15, warn: 'Look away: take cover', area: 1, stop: 1 },
    slash:    { name: 'Light Sword Slash', phase: [2, 3], cd: 2.2, warn: 'Sword', stop: 1 },
    triple:   { name: 'Three-Cut Sword', phase: [2, 3], cd: 6, warn: 'Three cuts, the last one is the worst', stop: 1 },
    fall:     { name: 'Falling Sword', phase: [2, 3], cd: 9, warn: 'From above: leave the circle' },
    thrust:   { name: 'Heavenly Thrust', phase: [2, 3], cd: 7, warn: 'Thrust, then the ground bursts', stop: 1 },
    akick:    { name: 'Accelerated Kick', phase: [2, 3], cd: 13, warn: 'He comes back from afar' },
    yasakani: { name: 'Yasakani no Magatama', phase: [2], cd: 15, warn: 'Find the gaps', area: 1, canon: 1 },
    clones:   { name: 'Light Clones', phase: [2], cd: 24, warn: 'Which one is real?' },
    assault:  { name: 'Clone Sword Assault', phase: [2], cd: 20, warn: 'Three cuts, then hers', stop: 1 },
    yata2:    { name: 'Advanced Yata no Kagami', phase: [3], cd: 12, warn: 'Reflected light', canon: 1 },
    grand:    { name: 'Grand Yasakani no Magatama', phase: [3], cd: 22, warn: 'Three waves: move to the gaps', area: 1 },
    army:     { name: 'Light Clone Army', phase: [3], cd: 28, warn: 'Which one is real?' },
    execution:{ name: 'Clone Execution', phase: [3], cd: 24, warn: 'Five cuts, then he is behind you', stop: 1 },
    rush:     { name: 'Light-Speed Assault', phase: [3], cd: 15, warn: 'Six kicks: keep moving' },
    heel:     { name: 'Heel Drop', phase: [3], cd: 10, warn: 'Roll away, then strike back' },
    rain:     { name: 'Explosive Light Rain', phase: [3], cd: 18, warn: 'Leave this side of the port', area: 1 },
    gflash:   { name: 'Golden Flash', phase: [3], cd: 20, warn: 'Get out, or take cover', area: 1 },
    eightfold:{ name: 'Eightfold Light Execution', phase: [], cd: 1e9, warn: 'Eight cuts, then the sky falls' },
  };
  // chains she likes. She starts one only when its first technique makes sense
  const COMBOS = [
    { name: 'The Execution', phase: [2, 3], L: ['yata', 'slash', 'thrust'] },
    { name: 'The Crossfire', phase: [2], L: ['clones', 'assault', 'yasakani'] },
    { name: 'The Punishment', phase: [2, 3], L: ['bullet', 'akick', 'slash'] },
    { name: 'The Net', phase: [3], L: ['army', 'rush'] },
    { name: 'The Closing Hand', phase: [3], L: ['rain', 'yata2', 'triple'] },
  ];

  // what she says. Never more than one line every few seconds
  const LINES = {
    intro: ['Well… aren’t you a troublesome bunch?', 'Oh, don’t worry. I’ll try not to damage the port too much.'], again: ['You came back? How diligent.', 'Oh my… again? I was about to go home.'],
    arrival: ['Oh my… So you’re the ones everyone’s been talking about?', 'How troublesome. I was hoping to have a quiet day.', 'Well… I suppose I’ll have to take care of this.'],
    start: ['Oh my… you’re the ones causing all this trouble?'],
    1: { miss: ['That was close. Well… not really.', 'Were you aiming at me?'], dodge: ['Scary.', 'Oh dear, how scary.'], laser: ['Please don’t move.', 'This will only take a moment.'], haki: ['Oh? You can touch me. How troublesome.'], hold: ['Well, aren’t you persistent?'], hurt: ['That’s quite unexpected.'], heal: ['Take your time. I have all day.'], idle: ['Is it lunch time yet?', 'They told me this would be paperwork.'], light: ['You are hitting sunshine, dear.'] },
    2: { miss: ['Over here.', 'You blinked.'], dodge: ['Almost.', 'Scary.'], laser: ['Stand still, please.'], haki: ['That one stung a little.'], hold: ['Still standing? My, my.'], hurt: ['This uniform was new.'], heal: ['No, no. Not now.'], clones: ['Which of me would you like?', 'Do pick one.'], idle: ['Mind the edge.'], light: ['Light has no bones to break.'] },
    3: { miss: ['Too slow.', 'I left a while ago.'], dodge: ['No.'], laser: ['Don’t move.'], haki: ['You have learned something today.'], hold: ['Persistent to the end.'], hurt: ['Oh dear. That one counted.'], heal: ['Not at this speed.'], clones: ['All of me, then.'], idle: ['Have you ever been kicked at the speed of light?'], light: ['You cannot cut the morning.'], low: ['My, my… you’ve actually made me work.'] },
    two: ['Oh? You’ve actually managed to touch me.', 'I suppose a little exercise wouldn’t hurt.'], three: ['Oh dear… I suppose I should stop playing around.', 'I was hoping to finish this without making a mess.'], ult: ['Let’s finish this, shall we?'], ultEnd: ['Still there? How very troublesome.'], end: ['Well… that became rather troublesome.', 'Enjoy your little victory. Next time I may not be quite so patient.'], lost: ['Three times, now. I think that will do.', 'Do rest. All of you. Good night.'], down: ['Good night.', 'That is one less on my desk.'],
  };
  return { CFG, PHASES, MOVES, COMBOS, LINES };
})();
