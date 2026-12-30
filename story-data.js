// Quest 01, "The Ship That Returned Empty": every word of it, and where everything stands. The text is Nick's script, used as written.
// story-core.js holds the rules, story.js plays it, story-art.js draws it, story-fights.js runs the salvage crew. Positions are in tiles.
'use strict';
(() => {
  const say = (who, ...lines) => lines.map((t) => [who, t]);
  // the steps, in order. do = use these (any order) · fight = beat them · scene = a talk that starts by itself (near = only close to [x, y, tiles]) · go = step into that place · valves
  const STEPS = [
    { id: 'meet', do: ['den'], obj: 'Speak to Den.' },
    { id: 'clues', do: ['rope', 'log', 'snail'], obj: 'Examine the ship.' },
    { id: 'report', do: ['den'], obj: 'Report your findings to Den.' },
    { id: 'valves', valves: true, obj: 'Find the three pressure valves and activate them in the recorded order.' },
    { id: 'enter', go: 'q1-hold', obj: 'Enter the concealed compartment beneath the ship.' },
    { id: 'confront', scene: 'crew', place: 'q1-hold', near: [38, 14, 9], obj: 'Look for the signal mechanism.' },
    { id: 'crew', fight: 'crew', obj: 'Defeat the salvage crew.' },
    { id: 'arrive', scene: 'boss', place: 'q1-hold', obj: 'Something heavy is coming.' },
    { id: 'boss', fight: 'boss', obj: 'Defeat the Salvage Enforcer.' },
    { id: 'fallen', scene: 'fallen', place: 'q1-hold', obj: 'The Enforcer is down.' },
    { id: 'recover', do: ['pin', 'frag'], obj: 'Recover the signal pin and the route fragment.' },
    { id: 'return', do: ['den'], obj: 'Return to Den.' },
  ];
  const QUEST = { title: 'The Ship That Returned Empty', desc: 'A missing ship has appeared back at its Sabaody berth with no crew aboard. Den is examining its strange coating. Find out what happened.', done: 'You recovered the three-groove signal pin and uncovered a hidden route beneath Sabaody. The number 13 is the next lead.', next: 'Investigate the meaning of the number 13.' };
  // what has happened that is not a step
  const FLAGS = ['ALARM_OFF', 'ALARM_RUNG', 'ANIMAL', 'FALSEBOTTOM', 'PAPER', 'DESK_TWICE', 'SNAIL_PETTED'];
  const CLUES = { rope: 'The Rope Was Cut From Aboard.', log: 'The Bell Beneath The Hull.', snail: 'A Signal Recorded In Three Parts.' };
  // the recording: how many knocks, when (seconds)
  const KNOCKS = [[0.2], [1.6, 1.95], [3.4, 3.7, 4.0]];

  // ---------- Den ----------
  const HELLO = say('den', 'Ah! Careful there. Don’t put your hand on the hull just yet.', 'The coating is still holding, but it is behaving in a very peculiar way. See those little bubbles? They should have thinned out by now.', 'A ship is a wonderful thing. Wood, rope, iron, a little patience… and the sea does the rest. Usually.', 'This one is refusing to tell me where it has been.');
  const ASKS = [
    ['What happened to the ship?', 'It was reported missing three days ago. No distress call, no wreckage, no sighting. Then this morning, here it was, sitting in its own berth as neatly as you please.'],
    ['Why are you inspecting it?', 'I was asked to look at a coating fault in the area. This ship caught my eye because its coating has been altered. I thought I would take a closer look. Now I have rather more to look at than I expected.'],
    ['Did the crew survive?', 'I cannot say. There is no sign of them aboard, and I would rather not guess. We should find out what happened before we decide what it means.'],
    ['You look like you’ve seen something strange.', 'I have seen a great many strange things in the sea. That is why I try not to call something impossible too quickly. This ship, though… it has earned a closer inspection.'],
  ];
  const OFFER = [['den', 'Would you help me examine it? I know ships. You look capable of getting into places where a sensible shipwright would prefer not to go.'],
    { ask: '_offer', say: [['I’ll help you examine it.', [['den', 'Splendid! Look around the deck and the cabin. Don’t force anything. The ship has already had enough rough handling.']], 'accept'], ['Not right now.', [['den', 'Of course. Take your time. I’ll be here, trying to persuade this stubborn hull to explain itself.']]]] }];
  const FIRST = [...HELLO, { ask: '_q', say: ASKS.map(([q, a]) => [q, [['den', a], ...OFFER]]) }];
  const AFTER = { // said when you talk to him again, by how far things are
    meet: say('den', 'That ship is a puzzle wrapped in a hull. I could use another pair of eyes.'),
    clues: say('den', 'Have a good look around. Start with the rope, the captain’s cabin and that little Den Den Mushi tucked near the storage boards. Something about this ship is out of place.'),
    rope: say('den', 'From aboard, you say? Hm. That suggests the crew had time to prepare. It does not look like a panicked escape.', 'A ship can tell you a lot if you let it. People are much better at hiding what they have done.'),
    log: say('den', 'A bell below the ship? That is an odd thing to put in a logbook.', 'And one, two, three… not a random clatter, then. Someone was listening for a particular signal.', 'I would very much like to know what they were signalling. Preferably from a safe distance.'),
    snail: say('den', 'A recording snail used as a vibration receiver… now that is clever. A little cruel, perhaps, but clever.', 'The knocks are measured. One, then two, then three. That sounds like a sequence, not a warning made in a hurry.', 'Show me the plate when you have a moment. I think it may tell us more than the recording can.'),
    some: say('den', 'Have a look at the rope, the cabin and the recording snail. Each one may tell us something different.'),
    ready: say('den', 'Have you found the three clues? Bring them together and we may start to understand what the ship was doing.'),
    valves: say('den', 'Look for the three valves. One groove, two grooves, three. The recording gave us the sequence.'),
    enter: say('den', 'The hatch has opened. Take care down there. I would rather not explain to Tom’s ghost why I let a shipwright’s work collapse on someone.'),
    combat: say('den', 'You’re back! Are you hurt? Tell me what you saw when you catch your breath.'),
    recover: say('den', 'The salvage crew has gone quiet. Search the mechanism carefully. There should be something that fits the three grooves.'),
    done1: say('den', 'I have been comparing the resin samples. The second layer was applied after the ordinary coating had cured. Whoever did it knew exactly how much pressure the hull could take.'),
    done2: say('den', 'Thirteen is still our best lead. I don’t like guessing, but I like standing still even less. Ask around the groves and see what turns up.'),
  };
  AFTER.havepin = say('den', 'You have the marker? Good. Bring it here before anyone else comes looking for it.');
  const FINAL_INSTRUCTION = 'Find three pressure valves around the ship. Don’t force them. Look for small markings: one groove, two grooves and three. If the recording is a sequence, the ship may be waiting for the same sequence.';
  const REPORT = [
    ['den', 'Ah, there you are! Did the ship give up any of its secrets?'],
    ['you', 'The rope was cut from the deck. The captain heard a bell below the ship. And the Den Den Mushi recorded a sequence of knocks.'],
    ['den', 'One, two, three?'], ['you', 'Exactly.'],
    ['den', 'Then I don’t think those knocks were made to frighten the crew. They were meant to be answered.'],
    ['den', 'Look here. This outer layer is ordinary coating resin. Under it, someone applied a second, much thinner layer. It is arranged in bands around the keel.'],
    ['you', 'What does it do?'],
    ['den', 'I don’t know yet. But it changes how pressure moves along the hull. Think of a ship’s hull as a great big instrument. Tap it in the right place and the whole thing carries the vibration.'],
    ['den', 'If someone built a mechanism to send a signal through the hull, those knocks could travel a very long way without a Den Den Mushi ever making a call.'],
    ['you', 'A bell beneath the ship.'],
    ['den', 'Perhaps. Or a bell that tells something else when to move.'],
    ['den', 'There is a maintenance seam here, hidden beneath the coating. I can feel a hollow space behind it. I don’t want to cut into the hull until we know how it opens.'],
    ['den', 'The three knocks may be the key. We should look for a mechanism that answers them.'],
    { ask: '_report', say: [
      ['So the ship was moved underneath the island?', say('den', 'That is one possibility. Sabaody is full of roots, water and strange currents. A clever shipwright could make use of all three. But I would like proof before I start declaring that a ship travelled through the floor.', FINAL_INSTRUCTION)],
      ['Can you open the hatch?', say('den', 'Not safely. If I cut the wrong seam, the pressure could tear the coating away. Let us see if the ship has a proper release mechanism.', FINAL_INSTRUCTION)],
      ['Who built this?', say('den', 'I cannot tell. The work is careful, but the materials are ordinary. Whoever did it knew enough about coating to hide their work. That narrows nothing down yet.', FINAL_INSTRUCTION)],
      ['Let’s find the mechanism.', say('den', 'That’s the spirit! Look around the lower hull. If the signal was one, two, three, there may be three controls hidden nearby.', FINAL_INSTRUCTION)],
    ] },
  ];
  const OPENED = say('den', 'There! Did you feel that? It travelled through the whole hull!', 'Wonderful craftsmanship. Terrible secrecy. I do wish whoever built it had left a proper service diagram.', 'The panel is open. Carefully now. We don’t know what is on the other side.');
  const HINT3 = say('den', 'Listen to the recording again! One knock, then two, then three. Match the grooves to the sound.');
  const RETURN = [
    ['den', 'There you are! I was beginning to wonder whether the ship had decided to keep you.'],
    ['den', 'And you’ve brought something back. May I?'],
    ['act', 'You hand Den the signal pin and the route fragment.'],
    ['den', 'Oh! Three grooves. Just like the valves.'],
    ['den', 'This isn’t a normal mooring pin. It is a guide marker. The grooves are cut to fit the vibration contacts in the mechanism.'],
    ['you', 'What does it guide?'],
    ['den', 'I think it tells the route where to open. Imagine a ship entering a narrow passage in the dark. It cannot rely on a lantern, and it cannot afford to scrape its hull against the roots. This pin gives the mechanism a signal it can recognise.'],
    ['you', 'So they brought the ship in underneath the island.'],
    ['den', 'That is what the evidence suggests. They didn’t sail this ship into the harbour. They brought it underneath us.'],
    ['den', 'Look at the map. Most of the route has been washed away, but this mark remains. Thirteen.'],
    ['you', 'Grove Thirteen?'],
    ['den', 'Perhaps. But I would not stake a ship on that guess. It might be a relay number, a gate, or a place on the route. We need another piece before we can be sure.'],
    ['you', 'The salvage crew wanted the pin.'],
    ['den', 'Then they knew the mechanism was still useful. And they knew someone might find it.'],
    ['den', 'That is the part I dislike. Whoever arranged this did not abandon the ship by accident. They left a system behind, and someone came to retrieve its key.'],
    { ask: '_return', say: [
      ['Who do you think is behind this?', say('den', 'I have suspicions, but no proof. A good shipwright learns not to blame the first person whose name comes to mind. The workmanship tells us more than a rumour does.')],
      ['Can you follow the route?', say('den', 'Not from this fragment. I could trace the resin channels, but the passage itself is sealed. We need to learn what the number thirteen refers to before we go poking around beneath the roots again.')],
      ['What happened to the crew?', say('den', 'I still don’t know. The ship gives us no sign of a struggle, and the salvage crew was interested in the marker, not the people. I hope the crew are alive. We should not mistake a lack of evidence for an answer.')],
      ['We should investigate the number.', say('den', 'Agreed. I’ll compare the pin with the coating marks. You should ask around the groves. Someone may have heard that bell, or seen a ship where no ship ought to be.')],
    ] },
    ['act', 'On the workbench, the damaged Den Den Mushi stirs. Its eyes open. The shell clicks softly: a weak signal is coming through the contact plate.'],
    ['den', 'Wait. I didn’t touch that.'],
    ['voice', 'The vessel has been recovered.'],
    ['act', 'A burst of static.'],
    ['voice', 'But the marker is missing.'],
    ['act', 'A longer pause. A faint metallic knock.'],
    ['voice', 'Find whoever took it.'],
    ['act', 'The connection dies. The Den Den Mushi lowers its head.'],
    ['you', 'They know the marker is gone.'],
    ['den', 'Yes. And they may know who took it.'],
    ['act', 'Den looks at the ship, then at the number on the map.'],
    ['den', 'I would rather this were an ordinary coating job. Ordinary ships are much easier to understand.'],
    ['den', 'Keep the pin safe. I’ll study the coating marks. You find out what thirteen means.'],
    ['den', 'And be careful. Whoever built that route has already sent people to recover it. They may send more.'],
  ];
  const BARKS_DOCK = [['A', 'That ship came back? I thought it was gone for good.'], ['B', 'Nobody saw it come in. I was on the pier all night.'], ['A', 'Then how’s it tied up at its own berth?'], ['B', 'Ask the ship. I’m not getting underneath it.'], ['A', 'There weren’t even gulls following it. Not one.'], ['A', 'Ships don’t just appear.'], ['B', 'This one seems to have missed that rule.']];

  // ---------- the clues ----------
  const ROPE = [...say('act', 'The mooring rope is cut, but the damage is on the ship-facing side. The fibres are bent outward, as if someone cut it while standing aboard.', 'The knot is still tied to the dock. Whoever left this ship did not simply untie it.')];
  const ROPE2 = say('act', 'There are no scrape marks on the dock post. The rope was not dragged loose. Someone deliberately severed it from the deck.');
  const ROPE3 = say('act', 'The cut still points inward. Whoever severed it was aboard the ship.');
  const LOG = [...say('act', 'The last pages have been torn out. The page beneath them still carries the pressure of the writing above.', 'A faint rubbing reveals this message:'),
    ['log', 'Third night. The bell sounded again after the lamps were lowered. One knock. Then two. Then three.'], ['log', 'The crew wants to answer it. I told them not to. If the sound comes from below again, nobody opens the hatch.'], ['act', 'The final line is smudged beyond recognition.']];
  const LOG2 = say('act', 'The ink has dried normally. The pages were removed carefully, not torn away in a struggle. Whoever took them knew which pages they wanted.');
  const LOG3 = say('act', 'The writing still reads one knock, two knocks, three. The rest of the pages are missing.');
  const DESK = say('act', 'There is a clean rectangular space in the dust where a small object used to sit. Something was removed from the desk recently.');
  const SNAIL = say('act', 'The Den Den Mushi is alive. Its shell is cracked, and a thin wire runs from its base to a small metal contact plate.', 'It reacts when you touch the plate. A recording starts.').concat([['voice', 'Keep the bell silent. They are listening.']]);
  const SNAIL_REPEAT = say('act', 'The recording repeats: one knock, two knocks, three. The voice remains too distorted to identify.');
  const LOCKED = 'The valves have locked in place. The concealed hatch is open.';
  const SNAIL_AFTER = { ask: '_snail', say: [
    ['Can it play that again?', say('act', 'The Den Den Mushi gives a tired little squeak. The recording repeats: one knock, two knocks, three knocks.'), 'play'],
    ['Who was speaking?', say('act', 'The voice is too distorted to identify. There is no name, accent or other clear detail you can trust.')],
    ['What is the metal plate for?', say('act', 'The plate is connected to the ship’s hull by a thin wire. It seems to carry vibration rather than an ordinary telephone signal.')],
  ] };
  const PET = say('act', 'The little creature curls up around the wire. It looks exhausted, but it is no longer trying to pull away.');
  const VALVE = [
    { first: 'A small pressure valve is set into the lower hull. Its metal ring has one groove. It gives a faint vibration when touched.', turn: 'The valve turns with a soft click. Somewhere inside the hull, a single note rings out.', wrong: 'The valve turns, but the vibration dies immediately. The mechanism does not answer.' },
    { first: 'This valve has two grooves cut into its ring. The metal is worn around the handle, as if it has been used many times.', turn: 'The valve turns. Two quick notes pass through the hull.', wrong: 'The valve clicks, but the ship remains still. The sequence is wrong.' },
    { first: 'The third valve has three grooves. A little bubble escapes from its casing and trembles against the hull.', turn: 'The valve turns. Three quick notes ring through the ship. The lower hull shudders.', wrong: 'The valve clicks, but the mechanism does not respond.' },
  ];

  // ---------- below ----------
  const CREW = [['g1', 'There! The hatch is open!'], ['rifle', 'Someone’s already inside.'], ['g2', 'Where’s the marker?'], ['bruiser', 'Doesn’t matter. Take it and leave.'], ['g1', 'You heard him. Drop whatever you found.'], ['you', 'Who are you?'], ['g1', 'Nobody you need to know. Put the marker down.'], ['you', 'What marker?'], ['rifle', 'The metal pin. Don’t play stupid.'], ['g2', 'We don’t have time for this.'], ['bruiser', 'Last chance.'], ['g1', 'Fine. Take it off them.']];
  const BOSS = [['act', 'Iron scrapes along the floor in the far passage.'], ['boss', 'Move away from the plate.'], ['you', 'You came all this way for a piece of metal?'], ['boss', 'You don’t know what you’re holding.'], ['you', 'Then explain it.'], ['boss', 'Not my job.'], ['act', 'He raises both axes.'], ['boss', 'Last warning.']];
  const FALLEN = [['act', 'The Enforcer drops to one knee. His axes fall and slide across the floor.'], ['boss', 'No… the marker…'], ['you', 'Who sent you?'], ['boss', 'You think I’m paid to know names?'], ['you', 'Then tell me what the marker does.'], ['boss', 'It tells the route where to open. That’s all I know.'], ['act', 'He reaches for the chain, then stops.'], ['boss', 'You should have left it alone.']];
  const LOOKS = {
    prints: say('act', 'The dust has been disturbed recently. Several people came through here after the ship returned.'),
    frames: say('act', 'These frames are shaped to hold cargo containers, but they are empty. The bolts are still tight. Whatever they carried was removed carefully.'),
    bell: say('act', 'The warning bell has been silenced. Its clapper was removed and left beside the mounting bracket. Someone did not want this compartment to make a sound.'),
    bell2: say('act', 'The missing bell clapper fits the empty mounting bracket. Someone silenced the compartment’s warning signal before the ship was moved.'),
    pulley: say('act', 'A heavy cable runs away into the roots. It is under tension, but it is not moving now.'),
    anchor: say('act', 'The axes are heavy and worn. Their handles have been polished by repeated use. They were not made to be weapons originally; they look like salvage tools adapted for fighting.'),
    beam: say('act', 'The support beam was already cracked. The Enforcer’s swing finished the job.'),
    passage: say('act', 'The passage continues into the mangrove roots, but the way ahead is blocked by a sealed pressure door. The mechanism beside it is missing a component.'),
    mech: say('act', 'The mechanism is connected to the ship’s modified coating through a network of thin resin channels. It seems to transmit vibrations to the passage beneath the roots.', 'A small metal pin sits in the centre. It has three grooves cut into it, matching the marks on the pressure valves.'),
    mechDone: say('act', 'The central slot is empty. The mechanism is no longer vibrating.'),
    frag: say('act', 'The drawing appears to follow the roots beneath Sabaody. Most of it is incomplete. The number 13 has been marked beside a circular symbol. It could be a location, a relay number or a sequence reference.', 'The ink around the number is darker than the rest. The number was added after the original map was drawn. Someone wanted it to be noticed.'),
  };
  const ITEMS_TEXT = {
    q1_pin: { name: 'Three-Groove Signal Pin', desc: 'A small metal pin recovered from the hidden mechanism beneath the ship. Its three grooves match the pressure valves. It appears to be used to identify or open a section of the concealed route. Its full purpose is unknown.' },
    q1_frag: { name: 'Water-Stained Route Fragment', desc: 'A fragment of a larger route diagram. Most of the markings have been rubbed away by water. One number remains clearly visible: 13.' },
  };
  // shouted while fighting, now and then
  const SHOUTS = {
    g1: ['Keep them away from the mechanism!', 'Get behind them!', 'They’re still standing!', 'Watch the weapon!', 'Back off! Regroup!'],
    g2: ['The pin is ours!', 'Don’t let them reach the tunnel!', 'Move, move!', 'I said cover me!'],
    rifle: ['Hold still!', 'Line up the shot…', 'They’re moving again!', 'Keep them out of the doorway!'],
    bruiser: ['Come closer!', 'Let’s see you block this!', 'Out of my way!'],
    signal: ['The signal went through! Get the marker!', 'We have company coming. Finish this!'], beam: 'Get out of my way!',
    hurt: ['Gah!', 'Stay down!', 'You little…!', 'That was a lucky hit!', 'I won’t lose this!'],
  };
  // ---------- secrets ----------
  const ANIMAL = say('act', 'A little glass animal is wedged between two boards. Its surface has been polished smooth by the tide.');
  const FALSE1 = say('act', 'One floorboard sits slightly higher than the others. When pressed, it gives a hollow click.', 'A thin false-bottom compartment slides out from beneath the desk. It contains a small pouch and wrapped ship-repair materials.', 'There is no letter and no name. Whoever hid this wanted the contents to be found only by someone who knew where to look.');
  const PAPER = [['act', 'A newspaper has been folded beneath a crate to keep it from blowing into the sea. The ink is smudged, but the headline is readable.'], ['paper', 'THE FOUR EMPERORS — THE BALANCE OF THE SEA REMAINS UNSTABLE'], ['paper', 'Kaido remains one of the Four Emperors, two years after his defeat of Monkey D. Luffy. Red-Haired Shanks and Marshall D. Teach continue to hold their territories. Buggy the Star Clown now stands among the Emperors following Big Mom’s defeat.'], ['paper', 'Marine headquarters has issued no comment on the latest movements of the Four Emperors. Fleet Admiral Sakazuki has ordered all regional commands to report unusual pirate activity.'], ['you', 'The world has not become quieter. It has only found new ways to make noise.']];
  const JOURNAL = { title: 'The Bell Beneath The Bubbles', text: ['A ship returned to its Sabaody berth without its crew. Its coating had been modified with a second resin layer, and a damaged Den Den Mushi carried a sequence of metallic knocks: one, two, three.', 'The sequence opened a hidden compartment beneath the vessel. Inside was a mechanism connected to a concealed route through the mangrove roots. A salvage crew tried to recover a three-groove signal pin, but the player took it first.', 'A damaged transmission confirmed that someone is searching for the missing marker. The only surviving clue on the route fragment is the number 13.', 'The ship was not lost at sea. It was brought back unseen.'] };
  const REWARD = { pay: 2500, mats: [['plank', 8], ['nails', 10], ['pitch', 4]], stash: { pay: 800, mats: [['rope', 6], ['resin', 3]] }, alarm: 400 };

  // ---------- where everything stands ----------
  // The dock: the Old Berth, off the Warehouse Quay (sab-yard.js). The cabin and the compartment are places of their own (story-places.js)
  const SHIP = { x: 168 * 16, y: 50 * 16 - 4 };
  const SPOTS = {
    den: { place: 'sab-yard', x: 166.8, y: 50.6 },
    // the two dockworkers talking about the returned ship, by the crew's own berth: background only, nothing to press
    dockA: { place: 'sab-yard', x: 40.4, y: 108.7 }, dockB: { place: 'sab-yard', x: 41.9, y: 108.7 },
    // the dock
    rope: { place: 'sab-yard', x: 156.8, y: 50.4, label: 'Examine the mooring rope' },
    plank: { place: 'sab-yard', x: 174, y: 50.2, label: 'Board the ship' },
    valve1: { place: 'sab-yard', x: 178.5, y: 50.4, label: 'Turn the valve: one groove', valve: 0 },
    valve2: { place: 'sab-yard', x: 160, y: 50.4, label: 'Turn the valve: two grooves', valve: 1 },
    valve3: { place: 'sab-yard', x: 163.4, y: 50.4, label: 'Turn the valve: three grooves', valve: 2 },
    hatch: { place: 'sab-yard', x: 170, y: 50.4, label: 'Climb down through the hatch' },
    bench: { place: 'sab-yard', x: 164.6, y: 52.4, label: 'Look at Den’s tools' },
    animal: { place: 'sab-yard', x: 151.6, y: 52.4, label: 'Look between the boards' },
    paper: { place: 'sab-yard', x: 148, y: 50.6, label: 'Look under the crate' },
    // the cabin
    exit: { place: 'q1-cabin', x: 20, y: 21, label: 'Go back to the dock' },
    log: { place: 'q1-cabin', x: 18, y: 10.4, label: 'Read the logbook' },
    desk: { place: 'q1-cabin', x: 21.5, y: 10.4, label: 'Look over the desk' },
    snail: { place: 'q1-cabin', x: 33, y: 9.6, label: 'Look at the Den Den Mushi' },
    // the compartment
    ladder: { place: 'q1-hold', x: 4, y: 7, label: 'Climb back up' },
    prints: { place: 'q1-hold', x: 11, y: 17, label: 'Look at the boot prints' },
    frames: { place: 'q1-hold', x: 16, y: 8, label: 'Look at the empty frames' },
    bell: { place: 'q1-hold', x: 28, y: 6, label: 'Look at the warning bell' },
    pulley: { place: 'q1-hold', x: 46, y: 7, label: 'Look at the cable' },
    mech: { place: 'q1-hold', x: 39, y: 8, label: 'Look at the mechanism' },
    frag: { place: 'q1-hold', x: 41.5, y: 8, label: 'Look at the paper under the clamp' },
    alarm: { place: 'q1-hold', x: 51, y: 18, label: 'Warning line — disable?' },
    anchor: { place: 'q1-hold', x: 34, y: 23, label: 'Look at the axes' },
    beam: { place: 'q1-hold', x: 12.5, y: 26, label: 'Look at the broken support' },
    passage: { place: 'q1-hold', x: 52, y: 9, label: 'Look into the service passage' },
  };
  const FIGHT = { place: 'q1-hold', at: [38, 16], from: [52, 9] };

  const D = { STEPS, QUEST, FLAGS, CLUES, KNOCKS, FIRST, ASKS, OFFER, AFTER, REPORT, OPENED, HINT3, RETURN, BARKS_DOCK, ROPE, ROPE2, ROPE3, LOG, LOG2, LOG3, DESK, SNAIL, SNAIL_AFTER, SNAIL_REPEAT, LOCKED, SHOUTS, PET, VALVE, CREW, BOSS, FALLEN, LOOKS, ITEMS_TEXT, ANIMAL, FALSE1, PAPER, JOURNAL, REWARD, SHIP, SPOTS, FIGHT,
    CAST: { den: 'Den', dockA: 'Dockworker A', dockB: 'Dockworker B', g1: 'Salvage Grunt', g2: 'Salvage Grunt', rifle: 'Salvage Rifleman', bruiser: 'Salvage Bruiser', boss: 'Salvage Enforcer', voice: 'Den Den Mushi', log: 'Captain’s logbook', paper: 'The newspaper' } };
  if (typeof window !== 'undefined') window.STORY_DATA = D; else module.exports = D;
})();
