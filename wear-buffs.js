// Mare dei Sogni — what every piece of clothing gives. One scale for all of them: the stronger the character it belongs to, the bigger the bonus.
// Only bonuses the game already counts (game.js computeStats): max HP, defence, poise, speed, sprinting and rolling costs, healing, block cost, Berry, lock-on range, light damage. Loaded after every wear-*.js.
'use strict';
(() => {
  // strength: S = the very top of the world, A = admirals and the great captains, B = strong fighters and officers, C = everyone else
  const SCALE = {
    hp: ['hpAdd', { S: 40, A: 30, B: 20, C: 12 }, (v) => `+${v} max HP.`],
    def: ['defAdd', { S: 6, A: 4, B: 3, C: 2 }, (v) => `+${v} defense.`],
    poise: ['poiseAdd', { S: 4, A: 3, B: 2, C: 1 }, (v) => `+${v} poise.`],
    speed: ['speedMul', { S: 1.04, A: 1.03, B: 1.02, C: 1.01 }, (v) => `Move ${pct(v)}% faster.`],
    sprint: ['sprintMul', { S: .92, A: .93, B: .95, C: .97 }, (v) => `Sprinting costs ${pct(v)}% less stamina.`],
    roll: ['dodgeCostMul', { S: .92, A: .94, B: .95, C: .97 }, (v) => `Rolling costs ${pct(v)}% less stamina.`],
    heal: ['healMul', { S: 1.12, A: 1.09, B: 1.06, C: 1.04 }, (v) => `Healing restores ${pct(v)}% more.`],
    block: ['blockMul', { S: .9, A: .92, B: .94, C: .96 }, (v) => `Blocking costs ${pct(v)}% less stamina.`],
    coin: ['coinMul', { S: 1.12, A: 1.09, B: 1.07, C: 1.05 }, (v) => `+${pct(v)}% Berry found.`],
    lock: ['lockMul', { S: 1.12, A: 1.1, B: 1.08, C: 1.06 }, (v) => `Lock-on range +${pct(v)}%.`],
    light: ['lightMul', { S: .92, A: .94, B: .96, C: .97 }, (v) => `Light hurts you ${pct(v)}% less.`],
  };
  const pct = (v) => Math.round(Math.abs(v - 1) * 100);

  // the piece: whose it is (the letter), and what that character is known for
  const PIECES = {
    // ---------- the whole sets ----------
    imu_crown: 'S lock poise', imu_cape: 'S hp def def', imu_skirt: 'S block', imu_tail: 'S roll',
    rocks_earring: 'S poise', rocks_coat: 'S hp def', rocks_trousers: 'S speed block', rocks_cuffs: 'S def',
    roger_coat: 'S hp poise', roger_trousers: 'S speed', roger_shirt: 'S heal', roger_sash: 'S roll',
    garp_coat: 'S hp def', garp_trousers: 'S speed', garp_jacket: 'S poise', garp_shirt: 'S heal',
    wb_hat: 'S poise coin', wb_coat: 'S hp def', wb_shirt: 'S block', wb_trousers: 'S speed',
    harald_cape: 'S hp def', harald_armor: 'S def poise', harald_trousers: 'S speed', harald_gauntlets: 'S block',
    loki_helm: 'S poise lock', loki_coat: 'S hp def', loki_trousers: 'S speed', loki_gloves: 'S def',
    kaido_coat: 'S hp def', kaido_trousers: 'S poise speed', kaido_bands: 'S hp',
    dragon_cloak: 'S hp speed', dragon_jacket: 'S def poise', dragon_trousers: 'S speed', dragon_scarf: 'S roll sprint',
    mihawk_hat: 'S lock speed', mihawk_coat: 'S hp def', mihawk_trousers: 'S speed', mihawk_cross: 'S block',
    shanks_cape: 'S hp poise', shanks_shirt: 'S roll', shanks_trousers: 'S speed', shanks_sash: 'S sprint',
    luffy_shirt: 'S hp', luffy_shorts: 'S speed', luffy_sash: 'S sprint',
    sengoku_glasses: 'S lock', sengoku_coat: 'S hp def', sengoku_shirt: 'S heal', sengoku_shorts: 'S speed', sengoku_tie: 'S poise',
    bigmom_hat: 'S poise coin', bigmom_coat: 'S hp def', bigmom_blouse: 'S hp', bigmom_trousers: 'S block', bigmom_sash: 'S heal',
    kizaru_glasses: 'A lock', kizaru_coat: 'A hp def', kizaru_jacket: 'A light', kizaru_trousers: 'A speed speed', kizaru_tie: 'A roll',
    akainu_cap: 'A def', akainu_coat: 'A hp def', akainu_jacket: 'A hp poise', akainu_trousers: 'A poise', akainu_gloves: 'A def block',
    aokiji_mask: 'A heal', aokiji_coat: 'A hp def', aokiji_vest: 'A def block', aokiji_trousers: 'A speed', aokiji_tie: 'A sprint',
    teach_hat: 'S coin poise', teach_coat: 'S hp def', teach_trousers: 'S block', teach_belt: 'S def poise',
    shiki_mantle: 'S hp def', shiki_kimono: 'S poise', shiki_hakama: 'S speed', shiki_sash: 'S roll sprint',
    shamrock_cloak: 'S hp def', shamrock_jacket: 'S poise', shamrock_breeches: 'S speed', shamrock_gloves: 'S block',
    gunko_cap: 'A lock', gunko_cape: 'A hp def', gunko_jacket: 'A poise', gunko_boots: 'A speed', gunko_wrap: 'A light',
    // ---------- hats and masks ----------
    strawhat: 'S heal roll', rogerhat: 'S hp coin', captainbandana: 'S hp poise', doghood: 'S poise hp', gullcap: 'S def lock', hawkhat: 'S lock speed',
    acehat: 'B hp', sabohat: 'A poise', lawcap: 'A heal', zorobandana: 'A poise', killermask: 'B def', yamatohorns: 'B hp', kidgoggles: 'A block', sleepmask: 'A light',
    choppercap: 'C heal', buggyhat: 'C coin', brookhat: 'C sprint', luccihat: 'B roll', kakucap: 'C speed', bonneycap: 'C hp', marinecap: 'C def', sogemask: 'C lock', kobyband: 'C lock',
    pinkshades: 'A coin', wideshades: 'B block',
    // ---------- coats and outfits ----------
    op_whitebeard: 'S hp poise', op_shanks: 'S poise roll', op_mihawk: 'S lock speed', op_roger: 'S hp heal', op_blackbeard: 'S hp def', op_dragon: 'S roll speed', op_akainu: 'S def poise',
    op_doflamingo: 'A speed coin', op_crocodile: 'B def coin', op_law: 'A heal lock', op_sabo: 'A hp roll', op_corazon: 'B hp heal', op_kizaru: 'A speed light', op_aokiji: 'A block def', op_fujitora: 'A poise block',
    op_luffyvest: 'A hp roll', op_wanokimono: 'C hp sprint', op_zororobe: 'A def poise', op_sanjisuit: 'A speed sprint', op_marco: 'A heal hp', op_jinbe: 'A block hp', op_yamato: 'A hp poise',
    op_buggy: 'C coin def', op_franky: 'B def block', op_marine: 'C def sprint',
    // ---------- trousers ----------
    op_luffyshorts: 'A speed', op_suittrousers: 'A sprint', op_stripetrousers: 'B sprint', op_redhakama: 'B roll', op_darkhakama: 'A roll', op_aceshorts: 'B speed', op_doftrousers: 'A roll', op_officertrousers: 'C sprint',
    // ---------- accessories ----------
    zoroearrings: 'A poise', lawhoops: 'A lock', snakeearrings: 'B heal', acebeads: 'B hp', urougebeads: 'B def', sabocravat: 'A sprint', haramaki: 'A def', luffysash: 'A roll', shankssash: 'S block', marcosash: 'A heal',
    acebelt: 'B speed', kaidorope: 'S hp', sabogloves: 'A block', buggygloves: 'C coin', crochook: 'B poise', zorocloth: 'A hp', logpose: 'C sprint', namibangle: 'C coin',
  };

  const list = Array.isArray(window.ITEMS.DB) ? window.ITEMS.DB : Object.values(window.ITEMS.DB);
  for (const d of list) {
    const code = PIECES[d.id]; if (!code) continue;
    const [tier, ...keys] = code.split(' ');
    for (const k of Object.values(SCALE)) delete d[k[0]];
    // the same bonus named twice (two things sewn into one piece) is added up
    d.passive = [...new Set(keys)].map((key) => { const [stat, by, say] = SCALE[key], n = keys.filter((k) => k === key).length, v = /Mul$/.test(stat) ? by[tier] ** n : by[tier] * n; d[stat] = v; return say(v); }).join(' ');
  }
  window.WEARBUFFS = { PIECES, SCALE };
})();
