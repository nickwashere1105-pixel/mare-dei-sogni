# Mochi Mochi no Mi (Katakuri)

**Files:** `fruit-mochi.js`, `tools/test_mochi.js`. **Register with** `fruit:`. Drops in the normal game, rare (Nick's yes).
**Waits for:** the shared fruit change.

**Identity:** dense, sticky, stretching. Good reach and control of ground, slower than rubber, weak if fought from far.
**To design:** M1 of stretched punches; Z Yaki Mochi (Nick: forearm starts as liquid mochi, hardens under Haki into a single stretching cube when thrown, ordinary-sized Haki hand at the end, straight line, short wind-up); X Yanagi Mochi (Nick, replaces Sticky Mochi; after trying it with legs he asked for the arm of Z on both sides: forearms liquid first, then a Gatling of stretched Haki arms out of two mochi donuts floating behind the pirate, over a fan: only two arms, the same size, with washed-out, see-through afterimages of the whole arm where each has just been, and faint black and red Haki sparks, both fists together to finish; three blows count, the last heavier and knocking regular enemies down); C Zan Giri Mochi (Buzz Cut Mochi), as Katakuri does it: the body becomes a spinning mochi donut that rushes in, then a huge spiked Haki forearm slams down (Nick rejected a first version, a ring of both arms, as a mess); a passive about reach or a short softening of blows.
The stretched arms of Z and X fade from white mochi at the shoulder into Haki toward the hand (Nick).
**Must not be:** rubber or slime. Thick white mochi that drags, sticks and sets hard, with its own sounds.
**Watch:** ground marks end by themselves and on `leave`; a friend sees them through `pack` or `send`.

**Status (2026-12-26):** Nick approves one move at a time. Approved: M1 jab, hook and heavy cross. Built, all four M1 hits (the last is a falling lump with no hand, as he asked). He replaced Z (the donut fist) with Yaki Mochi: approved (260 damage, 26 stamina, 8 s, stagger 80, range 180). X Yanagi Mochi: built, waiting (90, 90 and 162 damage, 32 stamina, 12 s, fan range 135; knockdown 1.3 s on weak enemies only). C Zan Giri Mochi: built, waiting (88 to anyone rolled over on the way, 272 for the slam, 40 stamina, 16 s, rush up to 170, the fist lands 82 ahead, slam radius 72; knockdown 1.3 s on weak enemies only). Passive, body reshaping (Nick's pick): every 8 s a hole opens where the next blow comes and it does half damage and poise; blocked or parried blows leave it for later. Still to do: tools/test_mochi.js, online test.

## Awakening (Mochi mastery max: the form key)

20 s awake, then 60 s of rest, as the Ice. Built one move at a time, each shown to Nick.
Test: `node tools/test_mochi_awake.js` and `... online` (needs `peer`, PEER_DIR).

- Z, Nagare Mochi (Nick's pick "Sticky sea"): the ground turns to mochi and flows 220 forward; ropes wind up whoever it reaches and hold them 2.2 s (captains less, a boss never), then squeeze. 420 damage (quarter on catching, the rest on the squeeze), 40 stamina, 12 s. Approved.
- X, Mochi Ginchaku (Nick's pick "Ring of fists"): five donuts round the nearest enemy (210), Haki fists hammer in, then all five at once (knocks ordinary ones down). 560 damage, 46 stamina, 16 s. Approved.
- C, Island Burial (Nick: "a bunch of arms like the previous move but be gigant and fast as fuck and continuously hit the island", then "i dont want the island to tun into mochi, just the arms and make the arms smaller and make them more"): the camera pulls back, eighteen donuts open in the sky, Haki arms hammer the island without stopping (one every 28 ms), then all eighteen land together. The island keeps its own look; the fists leave dents and cracks. Holds everyone caught (never a boss). 900 damage (tenth on catching, half over ten ticks, the rest at the end), 60 stamina, 60 s; reach 960 on Dawn Island, less elsewhere. Name on screen: シママイソウ (`fx/mochi-burial.png`). Impacts (Nick: "go crazy with it"): a darkened sky, churning Haki fire, pillars of light, shock rings, thrown rock, red lightning and glowing cracks; the last blow has white/black impact stills, fire over the whole island and a wave that bends the screen. About 55 ms a frame at the heaviest in headless Chromium without a graphics card. Film shown, waiting.
