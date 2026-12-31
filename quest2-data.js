// Quest 02, "A Beautiful Disaster": Nick's script, used as written, and the order of its steps. Rules: quest2-core.js (tools/check_quest2.js).
// Not loaded by the game yet: the places and the character pictures are still Nick's to choose.
'use strict';
(() => {
  const say = (who, ...lines) => lines.map((t) => [who, t]);
  // do = use these (any order) · order = use these one after the other · scene = a talk · go = step into that place · fight = beat them
  // puzzle = see PUZZLES
  const STEPS = [
    { id: 'meet', do: ['cav'], obj: 'Speak to Cavendish.' },
    { id: 'witnesses', do: ['fountain', 'roof', 'diner'], obj: 'Find the three witnesses.' },
    { id: 'theatre', do: ['cav'], obj: 'Return to Cavendish.' },
    { id: 'reflections', order: ['glass1', 'glass2', 'glass3'], obj: 'Follow the reflections around the theatre.' },
    { id: 'lock', do: ['lock'], obj: 'Open the theatre’s three-groove lock.' },
    { id: 'stage', do: ['schedule', 'propmirror', 'recording'], obj: 'Search the closed theatre.' },
    { id: 'backstage', do: ['mirror'], obj: 'Look behind the mirror.' },
    { id: 'plates', puzzle: 'plates', obj: 'Work the three plates of the trapdoor.' },
    { id: 'descend', go: 'q2-house', obj: 'Go down beneath the theatre.' },
    { id: 'operators', fight: 'operators', obj: 'Deal with the masked operators.' },
    { id: 'gallery', puzzle: 'mirrors', obj: 'Find the true passage through the Mirror Gallery.' },
    { id: 'weights', puzzle: 'weights', obj: 'Lower the counterweights.' },
    { id: 'rootstage', go: 'q2-root', obj: 'Enter the Rootstage.' },
    { id: 'bell', puzzle: 'bell', obj: 'Wake the Bell Chamber.' },
    { id: 'rehearsal', scene: 'rehearsal', obj: 'Enter the rehearsal room.' },
    { id: 'hakuba', fight: 'hakuba', obj: 'Stop Hakuba.' },
    { id: 'after', scene: 'after', obj: 'Speak to Cavendish.' },
    { id: 'plate', do: ['measure'], obj: 'Recover the measurement plate.' },
    { id: 'farewell', do: ['cav'], obj: 'Speak to Cavendish.' },
  ];
  // order = what to do, in turn · gap = the pause in seconds allowed before each one [least, most] · turns = how every panel must stand
  const PUZZLES = {
    plates: { order: [0, 1, 2], gap: [null, [0.9, 4], [0, 0.8]] }, // alone, after a pause, at once
    mirrors: { turns: [1, 3, 2] },
    weights: { order: ['jam', 'one', 'two', 'three'] },
    bell: { order: ['pin', 'counterweight', 'striker'] },
  };
  const FLAGS = ['DEN_AFTER', 'STINGER', 'BALCONY', 'SWORDMASTER', 'ROOM_MIRROR', 'ROOM_CHAIR', 'ROOM_SNAIL', 'SHORTCUT_GATE', 'SHORTCUT_WEIGHTS', 'POSTER', 'COSTUME', 'DRESSING', 'COAT', 'SLATE', 'BEAM_WARNED'];
  const QUEST = { title: 'A Beautiful Disaster', requires: 'The Ship That Returned Empty' };
  const CAST = { cav: 'Cavendish', civ1: 'Civilian 1', civ2: 'Civilian 2', fountain: 'Fountain Witness', roof: 'Rooftop Witness', diner: 'Restaurant Worker', op1: 'Masked Operator', op2: 'Masked Operator', voice: 'Unidentified Voice', voice2: 'Second Voice', den: 'Den' };

  const WHISPERS = [['civ1', 'That’s him. The one from the reports.'], ['civ2', 'Don’t stare. He’ll hear you.']];
  const TROUBLE = [['cav', 'Three people claim they saw me in three different places. At the same time. One says I attacked a man. Another says I cut a door apart. The third insists I walked through a locked room. I was nowhere near any of them.'], ['act', 'He shows a torn strip of white fabric.'], ['cav', 'My coat. Found at a place I have never visited. And there is something else. I have been waking with my sword drawn. My hands ache. My memory has holes in it.'], ['cav', 'Do not mistake this for a request for sympathy. I want to know who is wearing my face.']];
  const WHY = [['cav', 'Because someone is using my name to frighten this island. And because I heard you recently found a ship that travelled where ships should not travel.'], ['act', 'He notices the three-groove signal pin.'], ['cav', 'Three grooves. The marks in the reports are arranged in threes as well.']];
  const FORGOT = say('cav', 'I have considered that possibility more times than you can imagine. That is precisely why I need the truth.');
  // the spec gives the two questions "why help" and "did you forget" no wording for the player; these two are mine
  const HELP = { ask: '_help', say: [['Why should I help you?', [...WHY]], ['Maybe you did it and forgot.', [...FORGOT]], ['I’ll find the witnesses.', []]] };
  const MEET = [...WHISPERS, ['cav', 'I heard that. Honestly. A man cannot even admire his own reflection without becoming the subject of some miserable little rumour.'],
    { ask: '_meet', say: ['People say you’ve been attacking them.', 'You look troubled.', 'You always make this much of an entrance?'].map((q) => [q, [...TROUBLE, HELP]]) }];

  const WITNESS = {
    fountain: { say: say('fountain', 'I didn’t see his face properly. I saw it in the water. The reflection was smiling before I did.'), note: 'Three cuts on the stone rim; a metal shaving lodged in the middle.' },
    roof: { say: say('roof', 'I heard something cross the roof. Three steps. I looked up. The sheet split into three strips. I never saw a blade.'), note: 'The cuts angle downward and were made by something moving extremely fast.' },
    diner: { say: say('diner', 'He came in. Didn’t order. Didn’t speak. Just looked at the mirror behind the counter. Then the chair broke. The door was locked from the inside.'), note: 'Three shallow grooves scratched into the mirror’s backing, pointing toward the old theatre.' },
  };
  const THEATRE = say('cav', 'The theatre? I performed there once, years ago. A dreadful room. Terrible acoustics. The audience had no appreciation for beauty.', 'I have not been back. And yet… I remember the smell of the curtains.');
  const GLASS = {
    glass1: say('cav', 'That is a poor reflection. It has made my hair look ordinary.'),
    glass2: [['act', 'For a moment, Cavendish’s reflection is gone.'], ['you', 'You saw that.'], ['cav', 'I saw nothing.'], { ask: '_saw', say: [['You did see it.', say('cav', 'I said I saw nothing.')], ['If you say so.', []]] }],
    glass3: [['act', 'A white-haired silhouette stands behind your reflection. Then it is gone.'], ['act', 'Three metallic knocks sound from behind a sealed wall.'], ['cav', 'There. Again. I know that sound.']],
  };
  const LOCK = say('act', 'The signal pin fits the old theatre’s three-groove lock. Three knocks, and it opens.');
  const ENTER = say('cav', 'I remember the stage being larger. Or perhaps I was simply more magnificent.');
  const CLICK = [['act', 'A metallic click comes from backstage.'], ['cav', 'I performed here once. The crowd was small. The applause was adequate. I remember the final bow. I do not remember leaving.']];
  const STAGE = {
    schedule: say('act', 'An old schedule. A three-notch symbol is marked on it.'),
    propmirror: say('act', 'A prop mirror. Its backing panel was replaced recently.'),
    recording: [['act', 'The damaged Den Den Mushi plays: three knocks, then footsteps.'], ['voice', 'The second pass was faster. Repeat the measurement.']],
  };
  const MIRROR = say('cav', 'I woke up here once. The theatre was empty. My sword was in my hand. I found no one. No blood. No damage. Only the curtain moving. I told myself I had been sleepwalking.');
  const PLATE_HINT = say('cav', 'The first sound is alone. The second waits. The third is impatient.');
  const DESCENT = [['cav', 'These are not stage mirrors. They are angled.'], ['you', 'For what?'], ['cav', 'For watching something without standing in front of it.']];
  const BARKS = { operators: ['Movement confirmed!', 'Keep the corridor clear!', 'The subject isn’t here!'] };
  const SLATE = { say: say('act', 'A dropped slate shows three movement intervals and their measurements.'), note: 'Someone is studying a swordsman’s speed and direction.' };
  const GALLERY = [['cav', 'They built a room to imitate movement. How flattering.'], ['you', 'You don’t sound flattered.'], ['cav', 'I am deciding whether to be insulted or concerned.']];
  const COSTUME = say('act', 'Old clothing, a cracked hand mirror and an unsigned note:', '“The first observation was useless. The subject moved before the mechanism completed its cycle. The second observation was closer. The third confirmed that the interval can be measured, but not controlled.”');
  const WEIGHTS = [['cav', 'A lock that expects a particular rhythm. Whoever built this place was obsessed with timing.'], ['you', 'You know something about that?'], ['cav', 'I know that the thing inside me does not wait for doors to open.'], ['act', 'A distant knock answers.'], ['cav', 'It heard us.']];
  const DRESSING = say('act', 'A broken chair with a clean cut. A costume rack missing a white coat. A mirror turned toward the wall. A notebook:', '“No entry was recorded. No exit was recorded. The cut appeared between observations. The room was locked from the inside.”');
  const COAT = [['cav', 'That is mine.'], ['you', 'You are sure?'], ['cav', 'I know every seam. Every stitch. Every ridiculous little ornament. I did not put it here.']];
  const OVERLOOK = [['cav', 'This is not a theatre. The theatre above was a mask.'], ['you', 'What is this place?'], ['cav', 'A measuring room.']];
  const BELL = [['act', 'Three knocks open a hidden door. A chart shows route tests and the number 13. Beside it is a second symbol, like a narrow stage.'], ['cav', 'They were not calling something. They were checking whether it had passed.']];
  const REHEARSAL = [
    ['act', 'Three knocks. Footsteps. A sudden movement. An impact. Silence.'], ['voice', 'The interval is consistent. The subject cannot be made to repeat it on command.'], ['voice2', 'Then use the next observation window.'],
    ['cav', 'I remember standing there. I remember the sound of my sword. I remember waking up with my hands shaking.'], ['you', 'You think Hakuba did this?'],
    ['cav', 'I have spent years pretending that the name belongs to someone else. It is easier that way. But there is no one else. It is my body. My blade. My strength. And I do not remember what he does with them.'],
    // the spec asks for answers in each tone that end at the same place; the three replies are mine
    { ask: '_face', say: [['You are not responsible for someone exploiting you.', say('cav', 'Perhaps not. I would still like to be the one who answers for my own sword.')], ['You still need to face it.', say('cav', 'Blunt. Unflattering. Correct.')], ['Then let’s stop whoever is doing this.', say('cav', 'Yes. Them first. My feelings can wait for a better audience.')]] },
    ['act', 'The three knocks play again. Cavendish freezes. His posture changes.'], ['cav', 'Turn it off.'], ['act', 'You stop the recording.'], ['cav', 'Thank you.'], ['act', 'The far shutter opens.'], ['cav', 'Whatever is behind that door has been waiting for me.'],
  ];
  const AFTER = [['act', 'Hakuba drops to one knee. His sword falls. The knocks stop.'], ['cav', 'Did I… Did I hurt you?'],
    { ask: '_hurt', say: [['I’m fine.', say('cav', 'Do not lie to spare my pride.')], ['You nearly did.', say('cav', 'Then I owe you more than an apology.')], ['You stopped.', say('cav', 'No. You stopped me.')]] },
    ['cav', 'I remember the sound. I remember wanting it to stop. For once, I remember.']];
  const MEASURE = { say: say('act', 'A metal measurement plate remains: the three-groove pattern on one side, a narrow-stage symbol on the other.'), note: 'The plate is not a key. It is a measurement marker. Its grooves match the old signal system, but the reverse side carries a new symbol.' };
  const FAREWELL = [['cav', 'I thought the truth would be uglier.'], ['you', 'It still might be.'], ['cav', 'Yes. I suppose it might.'], ['cav', 'I cannot promise that it will never happen again. But I will not pretend it belongs to someone else. I am Cavendish. The beautiful pirate. And whatever else I may be… I will decide what that means.'], ['act', 'He bows.'], ['cav', 'You have my gratitude. Do not make me repeat it.']];
  const DEN_AFTER = [['den', 'So the signal pin wasn’t just used to guide ships. Someone has been using the same system to measure movement through the old passages. Three knocks. Three grooves. A route checked from below.'], ['act', 'He examines the new symbol.'], ['den', 'This mark isn’t a ship’s mark. Looks more like a layout. A room, maybe. A stage. Whatever they’re building down there, it isn’t finished.']];
  const STINGER = [['act', 'Far below, a masked operator picks up a damaged slate.'], ['op1', 'The observation is complete.'], ['voice2', 'And the subject?'], ['op1', 'Unreliable.'], ['voice2', 'Then move to the next one.']];
  const SIDE = {
    balcony: [['act', 'A hidden ladder behind the curtain. An old programme and a mirror.'], ['act', 'Cavendish remembers the applause, but not what happened afterwards.']],
    rooms: say('act', 'The room was never meant to hold a person. It was meant to hold a record of what a person could do.'),
    poster: 'The man on the poster is all smiles and roses. The man who asked for help was afraid of his own hands.',
  };

  const D = { STEPS, PUZZLES, FLAGS, QUEST, CAST, MEET, WITNESS, THEATRE, GLASS, LOCK, ENTER, CLICK, STAGE, MIRROR, PLATE_HINT, DESCENT, BARKS, SLATE, GALLERY, COSTUME, WEIGHTS, DRESSING, COAT, OVERLOOK, BELL, REHEARSAL, AFTER, MEASURE, FAREWELL, DEN_AFTER, STINGER, SIDE };
  if (typeof window !== 'undefined') window.QUEST2_DATA = D; else module.exports = D;
})();
