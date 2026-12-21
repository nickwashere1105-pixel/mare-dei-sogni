// Il Mare dei Sogni: creatore di pirati (remake: si riparte da qui)
{
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------------------------------------------------------------- characters
const CHARS = [
  {id:'rio', name:'Rio Brace', role:'Capitano', color:'#d6402b',
    look:{skin:'#f1c08e', hair:'#2a1a0c', shirt:'#d6402b', pants:'#2d4b7a', hat:'tricorn'},
    dream:'Trovare la Bussola dell\'Alba, che indica la strada verso qualsiasi cosa tu desideri.',
    pieces:['Ago della Bussola','Quadrante d\'ottone','Rosa dei Venti'],
    end:'La Bussola dell\'Alba si ricompone tra le tue mani e la lancetta gira... verso la tua ciurma. "Allora è questo che desideravo davvero!"'},
  {id:'kaede', name:'Kaede', role:'Spadaccina', color:'#2f9e57',
    look:{skin:'#f6d2b0', hair:'#1d3b2a', shirt:'#2f9e57', pants:'#1e1e1e', hat:'band'},
    dream:'Riforgiare la Lama del Vento, la spada che taglia le tempeste.',
    pieces:['Frammento di lama','Elsa di corallo','Pietra del Vento'],
    end:'Nella fucina del tesoro i tre pezzi si fondono: la Lama del Vento fischia come una burrasca. Nessuna tempesta ti fermerà più.'},
  {id:'tullio', name:'Tullio', role:'Cuoco', color:'#f2b632',
    look:{skin:'#e0a878', hair:'#d9c9a0', shirt:'#ffffff', pants:'#3a3a3a', hat:'toque'},
    dream:'Cucinare la Zuppa dell\'Oceano, il piatto che fa piangere di gioia anche i mostri marini.',
    pieces:['Fungo Luminoso','Pepe di Fuoco','Sale di Ghiaccio'],
    end:'Accendi il fuoco sul tesoro e cucini la Zuppa dell\'Oceano. Il profumo arriva fino all\'orizzonte e perfino le onde si calmano per assaggiarla.'},
  {id:'mira', name:'Mira', role:'Navigatrice', color:'#2f7fd1',
    look:{skin:'#f3c9a0', hair:'#e0702a', shirt:'#2f7fd1', pants:'#f3e3b5', hat:'cap'},
    dream:'Disegnare la Carta di Tutti i Mari, la prima mappa completa del mondo.',
    pieces:['Mappa: pezzo nord','Mappa: pezzo est','Mappa: pezzo sud'],
    end:'Unisci i pezzi con l\'ultimo, nascosto nel forziere: la Carta di Tutti i Mari è completa. Adesso nessun mare è più un mistero.'},
  {id:'bongo', name:'Bongo', role:'Inventore', color:'#8a52c9',
    look:{skin:'#8d5a3b', hair:'#111', shirt:'#8a52c9', pants:'#6b3f1f', hat:'goggles'},
    dream:'Costruire il Tuonabomba, il cannone che spara fuochi d\'artificio fino alla luna.',
    pieces:['Molla d\'oro','Canna di bronzo','Polvere di stelle'],
    end:'Monti il Tuonabomba sul teschio d\'oro e... BOOM! Un fuoco d\'artificio enorme disegna in cielo la bandiera della vostra ciurma.'},
];
const CH = Object.fromEntries(CHARS.map(c => [c.id, c]));

// ---------------------------------------------------------------- pirate creator data (see data.js)
const CR = window.CREATOR;
const OPT = {
  sk:['#f6d2b0','#f1c08e','#e0a878','#c98a5a','#8d5a3b','#5e3a22','#9ab8c8','#a8a8a8'],
  hc:['#1a1410','#4a2b12','#a0522d','#e0702a','#f2d06b','#e8e8e8','#2f7fd1','#2f9e57','#d6408a','#8a52c9'],
  hs:[['short','Corti'],['long','Lunghi'],['spiky','A punta'],['tail','Coda'],['curly','Ricci'],['bald','Rasati']],
  ht:[['none','Niente'],['tricorn','Tricorno'],['bandana','Bandana'],['band','Fascia'],['cap','Berretto'],['beanie','Cuffia'],['toque','Cappello da cuoco'],['goggles','Occhialoni']],
  hk:['#222222','#d6402b','#2f7fd1','#2f9e57','#f2b632','#ffffff','#8a52c9','#6b3f1f'],
  sh:['#d6402b','#2f7fd1','#2f9e57','#f2b632','#8a52c9','#ffffff','#222222','#e0702a','#3fb8b0','#d6408a'],
  pa:['#2d4b7a','#1e1e1e','#6b3f1f','#f3e3b5','#3a3a55','#2f6a4a','#9a2a2a'],
  sex:[['m','Maschio'],['f','Femmina']],
  size:[['medio','Media'],['alto','Alta'],['basso','Bassa'],['robusto','Robusta']],
  ex:[['none','Niente'],['scar','Cicatrice'],['patch','Benda sull\'occhio'],['beard','Barba'],['earring','Orecchino']],
  bg:['Orfano cresciuto tra le casse del porto','Ex mozzo fuggito dalla Marina Grigia','Figlio di pescatori di un villaggio lontano','Studioso scappato dalla grande biblioteca','Ladro gentiluomo che ruba solo ai prepotenti','Unico superstite di un naufragio'],
};
const RACE = Object.fromEntries(CR.RACES.map(r => [r[0], r]));
const SUB = Object.fromEntries(CR.SUBRACES.map(r => [r[0], r]));
const STYLE = Object.fromEntries(CR.STYLES.map(r => [r[0], r]));
const WPN = Object.fromEntries(CR.WEAPONS.map(w => [w.id, w]));
const FRUIT = Object.fromEntries(CR.FRUITS.map(f => [f[0], f]));
const FCLS = Object.fromEntries(CR.FRUIT_CLASSES);
const STAT = Object.fromEntries(CR.STATS);
// fruits that change gameplay (the others are for show and for the story)
const PW = {tuono:1, radice:1, lume:1, bolla:1, eco:1, fiamma:1, gelo:1, vento:1};
const ROLE_HINT = {Navigatore:'Con un navigatore a bordo la nave arriva in metà tempo.', Vedetta:'La vedetta vede gli oggetti da più lontano.', Timoniere:'Con un timoniere a bordo la nave arriva in metà tempo.'};
const DREAMS = CHARS.map(c => [c.id, c.dream.split(',')[0].replace(/\.$/, ''), c.pieces.join(', ')]);
const HEX = /^#[0-9a-f]{6}$/i;
const ids = a => a.map(x => Array.isArray(x) ? x[0] : x);
function cleanLook(l){
  l = l || {};
  const pickv = (v, arr, d) => ids(arr).includes(v) ? v : d;
  return {sk:HEX.test(l.sk) ? l.sk : OPT.sk[1], hc:HEX.test(l.hc) ? l.hc : '#1a1410', hs:pickv(l.hs, OPT.hs, 'short'), ht:pickv(l.ht, OPT.ht, 'none'),
    hk:HEX.test(l.hk) ? l.hk : '#222222', sh:HEX.test(l.sh) ? l.sh : '#d6402b', pa:HEX.test(l.pa) ? l.pa : '#2d4b7a', ex:pickv(l.ex, OPT.ex, 'none'),
    race:RACE[l.race] ? l.race : 'umano', sub:SUB[l.sub] ? l.sub : '', sex:pickv(l.sex, OPT.sex, 'm'), size:pickv(l.size, OPT.size, 'medio'),
    wk:['blade','gun','other',''].includes(l.wk) ? l.wk : '', ws:clamp(l.ws | 0, 0, 4), bl:clamp(l.bl | 0, 0, 3), fc:HEX.test(l.fc) ? l.fc : ''};
}
// final stats: base (5 + spent points) then race and sub-race modifiers, kept within 5..100
function finalStats(ch){
  const st = {};
  for (const [k] of CR.STATS) st[k] = ch.pts[k] || 5;
  const r = RACE[ch.race]; if (r) { st[r[2]] += 6; st[r[3]] -= 4; }
  const s = SUB[ch.sub]; if (s) { st[s[2]] += 5; st[s[3]] -= 3; }
  for (const k in st) st[k] = clamp(st[k], 5, 100);
  return st;
}
const TYPES = {'str,spd':'Assaltatore','str,vit':'Colosso','str,end':'Lottatore','str,tec':'Spaccapietre','str,wil':'Furia','spd,vit':'Corridore','spd,end':'Maratoneta','spd,tec':'Duellante','spd,wil':'Lampo',
  'vit,end':'Muraglia','vit,tec':'Guaritore','vit,wil':'Inarrestabile','end,tec':'Stratega','end,wil':'Veterano','tec,wil':'Maestro'};
function derived(st){
  const order = CR.STATS.map(s => s[0]);
  const top = Object.entries(st).sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0])).slice(0, 2).map(e => e[0]).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return {type:TYPES[top.join(',')] || 'Equilibrato', hp:50 + st.vit * 10 + st.end * 4, pow:st.str * 3 + st.tec, res:st.end * 3 + st.vit, ini:st.spd * 2 + st.wil};
}
// how the stats and powers change play: m = {cust, lk}
const perk = {
  speed: m => (m.cust.pw === 'tuono' ? 1.3 : 1) * (m.lk.race === 'cielo' ? 1.1 : 1) * (0.9 + (m.cust.stats ? m.cust.stats.spd : 10) / 100),
  solo: m => m.cust.pw === 'radice' || m.lk.race === 'gigante' || m.lk.sub === 'mezzogigante' || (m.cust.stats && m.cust.stats.str >= 25),
  reach: m => Math.max((m.cust.pw === 'lume' || m.cust.pw === 'fiamma') ? 82 : m.lk.race === 'bestia' ? 70 : 54, 50 + (m.cust.stats ? m.cust.stats.tec : 5) * .8) + (m.cust.rl === 'Vedetta' ? 10 : 0),
  water: m => m.cust.pw === 'bolla' || m.cust.pw === 'gelo' || m.lk.race === 'sirena' || m.lk.race === 'squalo' || m.lk.sub === 'mezzosqualo',
};
const WDRAW = l => !l.wk ? '' : l.wk === 'gun' ? 'pistola' : l.wk === 'other' ? (l.ws >= 4 ? 'ancora' : 'bastone') : (l.ws >= 3 ? 'spadone' : 'sciabola');
const toLook = l => ({skin:l.sk, hair:l.hc, shirt:l.sh, pants:l.pa, hat:l.ht === 'none' ? '' : l.ht, style:l.hs, hatc:l.hk, ex:l.ex, race:l.race, sub:l.sub, sex:l.sex, size:l.size, wp:WDRAW(l), bl:l.bl, fc:l.fc});


// ---------------------------------------------------------------- utils
function rng(seed){ let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const m = v => clamp(Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f), 0, 255); return `rgb(${m(r)},${m(g)},${m(b)})`; };

// ---------------------------------------------------------------- drawing: sprites
const OUT = '#1d120a';
const hex6 = h => (h && h.length === 4) ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : (h || '#888888');
const tone = (h, f) => shade(hex6(h), f);
function drawPirate(c, x, y, look, dir, phase, s = 1, color){
  const big = (look.race === 'gigante' ? 1.3 : look.race === 'folletto' ? .7 : look.sub === 'mezzogigante' ? 1.15 : 1) * (look.race === 'gazzella' ? 1.06 : 1) * (look.size === 'alto' ? 1.1 : look.size === 'basso' ? .88 : 1);
  c.save(); c.translate(x, y); c.scale(s * big * (look.size === 'robusto' ? 1.12 : 1), s * big);
  c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = OUT; c.lineWidth = 1.3;
  const fillStroke = (fill) => { c.fillStyle = fill; c.fill(); c.stroke(); };
  // ground shadow
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 0, 12, 4, 0, 0, 7); c.fill();
  const moving = phase !== 0, walk = moving ? Math.sin(phase) : 0, bob = moving ? -Math.abs(Math.cos(phase)) * 1.6 : Math.sin(performance.now() / 600) * .5;
  if (look.hat === 'ghost') {
    const fl = Math.sin(performance.now() / 400) * 2;
    c.globalAlpha = .85; c.beginPath(); c.moveTo(-12, -6 + fl); c.quadraticCurveTo(-14, -36 + fl, 0, -40 + fl); c.quadraticCurveTo(14, -36 + fl, 12, -6 + fl);
    for (let i = 0; i < 4; i++) { c.quadraticCurveTo(12 - i * 6 - 3, -1 + fl, 12 - (i + 1) * 6, -6 + fl); }
    c.closePath(); const g = c.createLinearGradient(0, -40, 0, 0); g.addColorStop(0, '#e8fbff'); g.addColorStop(1, hex6(look.shirt)); fillStroke(g);
    c.fillStyle = '#1b3b4a'; c.beginPath(); c.ellipse(-4, -28 + fl, 2, 3, 0, 0, 7); c.ellipse(4, -28 + fl, 2, 3, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(0, -21 + fl, 2.5, 1.5, 0, 0, 7); c.fill(); c.restore(); return;
  }
  const side = dir === 1 || dir === -1, back = dir === 2, fs = dir === -1 ? -1 : 1;
  const skin = hex6(look.skin), shirt = hex6(look.shirt), pants = hex6(look.pants), hair = hex6(look.hair);
  const metalArm = look.sub === 'meccanizzato' || look.race === 'automa';
  const hy = -37 + bob;
  // ---- behind the body
  if (look.race === 'cielo') for (const sx of [-1, 1]) {
    const fl = Math.sin(performance.now() / 300) * 3;
    c.beginPath(); c.moveTo(sx * 6, -28 + bob); c.quadraticCurveTo(sx * 28, -44 + bob + fl, sx * 24, -16 + bob); c.quadraticCurveTo(sx * 18, -20 + bob, sx * 14, -15 + bob); c.quadraticCurveTo(sx * 10, -20 + bob, sx * 6, -18 + bob); c.closePath(); fillStroke('#f8f6f0');
    c.strokeStyle = 'rgba(29,18,10,.35)'; c.beginPath(); c.moveTo(sx * 10, -26 + bob); c.lineTo(sx * 20, -32 + bob); c.moveTo(sx * 10, -22 + bob); c.lineTo(sx * 21, -24 + bob); c.stroke(); c.strokeStyle = OUT;
  }
  if (look.race === 'bestia') { c.lineWidth = 6; c.beginPath(); c.moveTo(0, -14 + bob); c.quadraticCurveTo(side ? -fs * 18 : 16, -12, side ? -fs * 16 : 14, -28 + walk * 2); c.stroke(); c.lineWidth = 4; c.strokeStyle = hair; c.stroke(); c.strokeStyle = OUT; c.lineWidth = 1.3; }
  if (look.race === 'squalo' && !side) { c.beginPath(); c.moveTo(-3, -28 + bob); c.lineTo(0, -44 + bob); c.lineTo(5, -28 + bob); c.closePath(); fillStroke('#5a8aa8'); }
  if (look.wp && back) drawWeapon(c, look.wp, 0, -20 + bob, true);
  if ((look.style === 'long' || look.style === 'tail') && !back) {
    c.beginPath();
    if (look.style === 'long') c.roundRect(-12, hy - 6, 24, 24, 8); else c.ellipse(side ? -fs * 11 : 0, hy + 6, 4.5, 11, side ? fs * .4 : 0, 0, 7);
    fillStroke(tone(hair, -.15));
  }
  // ---- legs and boots
  const legs = side ? [[-walk * 4, tone(pants, -.2)], [walk * 4, pants]] : [[-4.5, pants, Math.max(0, walk) * 2.5], [4.5, pants, Math.max(0, -walk) * 2.5]];
  for (const [lx, col, lift = 0] of legs) {
    c.beginPath(); c.roundRect(lx - 3.2, -16 + bob * .5 - lift, 6.4, 12, 2); fillStroke(col);
    c.beginPath(); c.roundRect(lx - 4 + (side ? fs * 1.2 : 0), -5 - lift, 8.5, 5, [2, 2, 1.5, 1.5]); fillStroke('#3a2414');
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(lx - 2.5 + (side ? fs : 0), -4.3 - lift, 4, 1.2);
  }
  // ---- arms behind the torso (side view: far arm)
  const arm = (sx, sy, hx, hy2, sleeve, metal) => {
    c.lineWidth = 6.4; c.strokeStyle = OUT; c.beginPath(); c.moveTo(sx, sy); c.lineTo(hx, hy2); c.stroke();
    c.lineWidth = 4; c.strokeStyle = sleeve; c.stroke();
    c.lineWidth = 1.3; c.strokeStyle = OUT; c.beginPath(); c.arc(hx, hy2 + 1, 2.8, 0, 7); fillStroke(metal ? '#9aa6b2' : skin);
  };
  const by = -29 + bob;
  if (side) arm(0, by + 3, -walk * 7 * fs * -1, by + 14, tone(shirt, -.2), metalArm);
  // ---- torso
  c.beginPath();
  if (look.sex === 'f') { c.moveTo(-7.5, by); c.quadraticCurveTo(0, by - 2, 7.5, by); c.lineTo(6, by + 9); c.lineTo(10, by + 17); c.lineTo(-10, by + 17); c.lineTo(-6, by + 9); c.closePath(); }
  else c.roundRect(side ? -8 : -10, by, side ? 16 : 20, 17, [6, 6, 3, 3]);
  c.fillStyle = shirt; c.fill();
  c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(side ? -fs * 3 - (fs < 0 ? 8 : 0) : 3, by, side ? 10 : 8, 18); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(-10, by, 20, 3);
  if (!back && !side) { c.fillStyle = skin; c.beginPath(); c.moveTo(-3.5, by - 1); c.lineTo(0, by + 5); c.lineTo(3.5, by - 1); c.fill(); }
  c.restore(); c.stroke();
  // belt or sash
  c.fillStyle = color || '#3a2414'; c.fillRect(side ? -8 : -10, by + 11, side ? 16 : 20, 3.2); c.strokeRect(side ? -8 : -10, by + 11, side ? 16 : 20, 3.2);
  if (!back && !color) { c.fillStyle = '#f2b632'; c.fillRect(side ? fs * 3 - 1.5 : -2, by + 11.3, 3.5, 2.6); }
  // ---- near arms
  if (side) arm(0, by + 3, walk * 7 * fs * -1 + fs * 2, by + 14, shirt, metalArm && fs > 0);
  else { const sw = walk * 2; arm(-9, by + 3, -12, by + 15 + sw, shirt, false); arm(9, by + 3, 12, by + 15 - sw, shirt, metalArm); }
  // ---- head
  c.fillStyle = skin; c.fillRect(-2.5, hy + 7, 5, 4);
  if (!back) { c.beginPath(); if (side) c.arc(-fs * 2, hy + 1, 3, 0, 7); else { c.arc(-10, hy + 1, 2.6, 0, 7); c.moveTo(12.6, hy + 1); c.arc(10, hy + 1, 2.6, 0, 7); } fillStroke(skin); }
  c.beginPath(); c.arc(0, hy, 10.5, 0, 7); fillStroke(skin);
  c.save(); c.beginPath(); c.arc(0, hy, 10.5, 0, 7); c.clip(); c.fillStyle = 'rgba(0,0,0,.1)'; c.beginPath(); c.arc(side ? -fs * 5 : 6, hy + 4, 9, 0, 7); c.fill(); c.restore();
  const fx = side ? fs * 3.5 : 0;
  // face
  if (!back) {
    const eyes = side ? [[fx + fs * 1.5, 1]] : [[-3.8, 1], [3.8, 1]];
    for (const [ex, es] of eyes) {
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ex, hy + 1, 2.3 * es, 2.9, 0, 0, 7); c.fill();
      c.fillStyle = look.race === 'cenere' ? '#ff6a1a' : '#1d120a'; c.beginPath(); c.ellipse(ex + (side ? fs * .7 : 0), hy + 1.4, 1.35, 1.9, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.fillRect(ex + (side ? fs * .7 : 0) - .2, hy + .2, .8, .8);
      c.strokeStyle = tone(hair, -.3); c.lineWidth = 1.2; c.beginPath(); c.moveTo(ex - 2.2, hy - 2.8); c.lineTo(ex + 2.2, hy - 3.2 + (look.ex === 'scar' ? .5 : 0)); c.stroke(); c.strokeStyle = OUT;
      if (look.sex === 'f') { c.lineWidth = 1; c.beginPath(); c.moveTo(ex + 2, hy - .6); c.lineTo(ex + 3.3, hy - 1.6); c.stroke(); }
    }
    c.lineWidth = 1.1; c.beginPath();
    if (side) { c.moveTo(fx + fs * 3, hy + 6); c.lineTo(fx + fs * 1, hy + 6.4); c.stroke(); c.beginPath(); c.moveTo(fx + fs * 4.6, hy + 2.5); c.lineTo(fx + fs * 5.6, hy + 4); c.lineTo(fx + fs * 4.4, hy + 4.4); c.stroke(); }
    else { c.arc(0, hy + 4.6, 2.4, .3, Math.PI - .3); c.stroke(); }
    if (look.sex === 'f') { c.fillStyle = 'rgba(255,120,120,.35)'; c.beginPath(); c.arc(side ? fx : -5.5, hy + 4.5, 1.8, 0, 7); if (!side) c.arc(5.5, hy + 4.5, 1.8, 0, 7); c.fill(); }
    c.lineWidth = 1.3;
  }
  // hair
  const st = look.style || 'short';
  c.fillStyle = hair;
  if (back && st !== 'bald') { c.beginPath(); c.arc(0, hy - 1, 11, 0, 7); fillStroke(hair); if (st === 'long') { c.beginPath(); c.roundRect(-11, hy, 22, 18, 6); fillStroke(hair); } if (st === 'tail') { c.beginPath(); c.ellipse(0, hy + 10, 4.5, 9, 0, 0, 7); fillStroke(hair); } }
  else if (st === 'spiky') { c.beginPath(); c.moveTo(-11, hy + 1); for (let i = 0; i < 6; i++) { c.lineTo(-11 + i * 4.4 + 2.2, hy - 15 - (i % 2) * 4); c.lineTo(-11 + (i + 1) * 4.4, hy - 6); } c.lineTo(11, hy + 1); c.quadraticCurveTo(0, hy - 5, -11, hy + 1); fillStroke(hair); }
  else if (st === 'curly') { for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-10 + i * 4, hy - 6 - (i % 2) * 3, 4.6, 0, 7); fillStroke(hair); } }
  else if (st !== 'bald') {
    c.beginPath(); c.moveTo(-11, hy + 2); c.arc(0, hy - .5, 11, Math.PI * 1.02, Math.PI * 1.98);
    if (side) { c.lineTo(fs * 11, hy - 2); c.quadraticCurveTo(fs * 2, hy - 6, -fs * 11, hy + 4); }
    else { c.lineTo(10, hy - 1); c.lineTo(6, hy - 5); c.lineTo(3, hy - 2.5); c.lineTo(-1, hy - 5.5); c.lineTo(-5, hy - 2.5); c.lineTo(-8, hy - 4.5); c.lineTo(-11, hy + 2); }
    c.closePath(); fillStroke(hair);
  }
  if (st !== 'bald') { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, hy - 1, 7.5, Math.PI * 1.2, Math.PI * 1.45); c.stroke(); c.strokeStyle = OUT; c.lineWidth = 1.3; }
  else { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-3, hy - 7, 3, 1.5, -.4, 0, 7); c.fill(); }
  if (look.hat === 'mushroom') { c.beginPath(); c.ellipse(0, hy - 5, 17, 11, 0, Math.PI, 0); c.closePath(); fillStroke('#d63b3b'); c.fillStyle = '#fff'; c.beginPath(); c.arc(-7, hy - 10, 2.8, 0, 7); c.arc(6, hy - 11, 2.2, 0, 7); c.arc(0, hy - 14, 1.8, 0, 7); c.fill(); }
  // extras
  if (!back && look.ex) switch (look.ex) {
    case 'scar': c.strokeStyle = '#9a3a2a'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-6 + fx, hy - 5); c.lineTo(-1.5 + fx, hy + 5); c.moveTo(-5 + fx, hy - 1); c.lineTo(-2.5 + fx, hy - 2); c.stroke(); c.strokeStyle = OUT; break;
    case 'patch': c.fillStyle = '#111'; c.beginPath(); c.ellipse(side ? fx + fs * 1.5 : -3.8, hy + 1, 3.4, 3.2, 0, 0, 7); c.fill(); c.lineWidth = 1.1; c.beginPath(); c.moveTo(-10.5, hy - 4); c.lineTo(10.5, hy - 1); c.stroke(); c.lineWidth = 1.3; break;
    case 'beard': c.beginPath(); c.moveTo(-9, hy + 2); c.quadraticCurveTo(-8, hy + 15, 0, hy + 16); c.quadraticCurveTo(8, hy + 15, 9, hy + 2); c.quadraticCurveTo(0, hy + 7, -9, hy + 2); fillStroke(hair); break;
    case 'skull': c.fillStyle = '#1a1010'; for (const [ex, ey] of (side ? [[fx + fs * 1.5, 1]] : [[-3.8, 1], [3.8, 1]])) { c.beginPath(); c.ellipse(ex, hy + ey, 2.9, 3.3, 0, 0, 7); c.fill(); } c.fillStyle = '#ff5a3a'; for (const ex of (side ? [fx + fs * 1.5] : [-3.8, 3.8])) { c.beginPath(); c.arc(ex, hy + 1.5, 1, 0, 7); c.fill(); } c.fillStyle = '#1a1010'; c.beginPath(); c.moveTo(fx - 1, hy + 5); c.lineTo(fx + 1, hy + 5); c.lineTo(fx, hy + 3.5); c.fill(); c.lineWidth = .9; c.beginPath(); c.moveTo(fx - 4, hy + 8); c.lineTo(fx + 4, hy + 8); for (let k = -3; k <= 3; k += 1.5) { c.moveTo(fx + k, hy + 7); c.lineTo(fx + k, hy + 9); } c.stroke(); c.lineWidth = 1.3; break;
    case 'beak': { const bx = side ? fx + fs * 2 : 0; c.beginPath(); c.moveTo(bx - 7, hy - 3); c.lineTo(bx + 7, hy - 3); c.lineTo(bx + 5, hy + 3); c.lineTo(bx + (side ? fs * 9 : 0), hy + (side ? 4 : 10)); c.lineTo(bx - 5, hy + 3); c.closePath(); fillStroke('#f4f1ea'); c.fillStyle = '#1a1a1a'; c.fillRect(bx - 5, hy - 1.5, 3, 2); if (!side) c.fillRect(bx + 2, hy - 1.5, 3, 2); break; }
    case 'veil': c.beginPath(); c.moveTo(-8, hy + 1); c.lineTo(8, hy + 1); c.lineTo(7, hy + 9); c.lineTo(0, hy + 12); c.lineTo(-7, hy + 9); c.closePath(); fillStroke('#2a2233'); break;
    case 'resp': { const bx = side ? fx + fs * 2 : 0; c.beginPath(); c.roundRect(bx - 5, hy + 2, 10, 8, 3); fillStroke('#3a3e44'); c.fillStyle = '#9a9a9a'; c.beginPath(); c.arc(bx - 2.5, hy + 6, 1.5, 0, 7); c.arc(bx + 2.5, hy + 6, 1.5, 0, 7); c.fill(); c.strokeStyle = '#3a3e44'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx + 5, hy + 7); c.quadraticCurveTo(bx + 11, hy + 12, bx + 8, hy + 18); c.stroke(); c.strokeStyle = OUT; c.lineWidth = 1.3; break; }
    case 'earring': c.strokeStyle = '#f2b632'; c.lineWidth = 1.5; c.beginPath(); c.arc(side ? -fs * 2 : -10, hy + 5, 2.2, 0, 7); c.stroke(); c.strokeStyle = OUT; c.lineWidth = 1.3; break;
  }
  // race features on the head
  if (look.race === 'sirena' || look.sub === 'mezzosqualo') for (const sx of (side ? [-fs] : [-1, 1])) { c.beginPath(); c.moveTo(sx * 9, hy - 2); c.lineTo(sx * 17, hy - 8); c.lineTo(sx * 15, hy + 1); c.lineTo(sx * 17, hy + 6); c.lineTo(sx * 9, hy + 4); c.closePath(); fillStroke('#3fb8b0'); }
  if (look.race === 'squalo' && !back) { c.fillStyle = '#fff'; for (let i = -3; i < 4; i += 2) { c.beginPath(); c.moveTo(i + fx, hy + 5); c.lineTo(i + 1 + fx, hy + 7.5); c.lineTo(i + 2 + fx, hy + 5); c.fill(); } c.strokeStyle = 'rgba(29,18,10,.5)'; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(-8 + i * 2, hy + 3); c.lineTo(-7 + i * 2, hy + 6); } c.stroke(); c.strokeStyle = OUT; }
  if (look.race === 'corallo') { c.fillStyle = 'rgba(255,120,140,.6)'; c.beginPath(); c.arc(-6, hy + 4, 2, 0, 7); c.arc(6, hy - 4, 1.6, 0, 7); c.arc(4, hy + 6, 1.2, 0, 7); c.arc(-3, hy - 6, 1.4, 0, 7); c.fill(); }
  if (look.race === 'veggente' && !back) { c.beginPath(); c.ellipse(fx * .5, hy - 5.5, 1.8, 2.6, 0, 0, 7); fillStroke('#7fd4ff'); }
  if (look.race === 'roccia') { c.fillStyle = 'rgba(90,90,96,.6)'; c.beginPath(); c.moveTo(-8, hy - 2); c.lineTo(-4, hy - 4); c.lineTo(-5, hy + 1); c.closePath(); c.moveTo(4, hy + 4); c.lineTo(8, hy + 3); c.lineTo(7, hy + 7); c.closePath(); c.fill(); }
  if (look.race === 'corno') for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 3.5, hy - 8); c.quadraticCurveTo(sx * 6, hy - 18, sx * 9, hy - 21); c.quadraticCurveTo(sx * 9, hy - 12, sx * 8.5, hy - 7); c.closePath(); fillStroke('#f4ead0'); }
  if (look.race === 'automa') { c.beginPath(); c.roundRect(side ? fx - 3 : 1, hy - 3, 8, 7, 2); fillStroke('#9aa6b2'); c.fillStyle = '#ff3a3a'; c.beginPath(); c.arc(side ? fx + 1 : 5, hy + .5, 1.6, 0, 7); c.fill(); c.beginPath(); c.moveTo(0, hy - 10); c.lineTo(0, hy - 18); c.stroke(); c.beginPath(); c.arc(0, hy - 19, 1.8, 0, 7); fillStroke('#ff3a3a'); }
  if (look.race === 'bestia') for (const sx of (side ? [-fs * .4, fs * .6] : [-1, 1])) { c.beginPath(); c.moveTo(sx * 4, hy - 8); c.lineTo(sx * 10, hy - 20); c.lineTo(sx * 11, hy - 4); c.closePath(); fillStroke(hair); c.fillStyle = 'rgba(255,170,170,.7)'; c.beginPath(); c.moveTo(sx * 6, hy - 8); c.lineTo(sx * 9.6, hy - 16); c.lineTo(sx * 10, hy - 7); c.fill(); }
  // hats
  const hc = hex6(look.hatc);
  switch (look.hat) {
    case 'tricorn': { const h = look.hatc ? hc : '#222222'; c.beginPath(); c.moveTo(-16, hy - 4); c.quadraticCurveTo(-8, hy - 12, -6, hy - 20); c.quadraticCurveTo(0, hy - 24, 6, hy - 20); c.quadraticCurveTo(8, hy - 12, 16, hy - 4); c.quadraticCurveTo(0, hy - 9, -16, hy - 4); fillStroke(h);
      c.fillStyle = tone(h, .25); c.beginPath(); c.moveTo(-14, hy - 5); c.quadraticCurveTo(0, hy - 10, 14, hy - 5); c.lineTo(14, hy - 6.5); c.quadraticCurveTo(0, hy - 11.5, -14, hy - 6.5); c.fill();
      if (!back) { c.beginPath(); c.arc(0, hy - 15, 3, 0, 7); fillStroke('#f4f1ea'); c.fillStyle = '#1d120a'; c.fillRect(-1.5, hy - 15.5, 1, 1); c.fillRect(.5, hy - 15.5, 1, 1); } break; }
    case 'band': c.beginPath(); c.roundRect(-11, hy - 7, 22, 4.5, 1); fillStroke(look.hatc ? hc : '#e8e8e8'); c.beginPath(); c.moveTo(side ? -fs * 10 : 9, hy - 5); c.lineTo(side ? -fs * 17 : 16, hy - 1); c.lineTo(side ? -fs * 15 : 15, hy + 2); c.closePath(); fillStroke(look.hatc ? hc : '#e8e8e8'); break;
    case 'toque': c.beginPath(); c.roundRect(-8, hy - 13, 16, 7, 1); fillStroke('#ffffff'); c.beginPath(); c.arc(-5, hy - 17, 5.5, 0, 7); c.arc(5, hy - 17, 5.5, 0, 7); c.arc(0, hy - 21, 6, 0, 7); fillStroke('#ffffff'); c.fillStyle = '#ffffff'; c.fillRect(-7, hy - 17, 14, 6); break;
    case 'cap': { const h = look.hatc ? hc : '#1f5aa0'; c.beginPath(); c.arc(0, hy - 3, 11, Math.PI, 0); c.closePath(); fillStroke(h); c.beginPath(); c.ellipse(side ? fs * 9 : 0, hy - 3, side ? 8 : 12, 2.5, 0, 0, 7); fillStroke(tone(h, -.2)); c.beginPath(); c.arc(0, hy - 13.5, 1.6, 0, 7); fillStroke(tone(h, .3)); break; }
    case 'bandana': { const h = look.hatc ? hc : '#d6402b'; c.beginPath(); c.arc(0, hy - 2, 11.2, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); fillStroke(h);
      c.fillStyle = 'rgba(255,255,255,.7)'; for (const [dx, dy] of [[-5, -6], [2, -8], [6, -4]]) { c.beginPath(); c.arc(dx, hy + dy, 1, 0, 7); c.fill(); }
      const kx = side ? -fs * 10 : 10; c.beginPath(); c.moveTo(kx, hy - 4); c.lineTo(kx + (side ? -fs : 1) * 8, hy); c.lineTo(kx + (side ? -fs : 1) * 5, hy + 4); c.closePath(); fillStroke(h); break; }
    case 'beanie': { const h = look.hatc ? hc : '#2f7fd1'; c.beginPath(); c.arc(0, hy - 3, 11, Math.PI, 0); c.closePath(); fillStroke(h); c.beginPath(); c.roundRect(-11.5, hy - 6, 23, 5, 2); fillStroke(tone(h, -.2)); c.beginPath(); c.arc(0, hy - 15, 3.4, 0, 7); fillStroke(tone(h, .3)); break; }
    case 'goggles': { const h = look.hatc && look.style ? hc : '#5a3a1a'; c.beginPath(); c.roundRect(-11, hy - 8, 22, 3.5, 1); fillStroke(h); for (const gx of [-4.5, 4.5]) { c.beginPath(); c.arc(gx, hy - 7, 3.6, 0, 7); fillStroke('#b08a3a'); c.beginPath(); c.arc(gx, hy - 7, 2.4, 0, 7); c.fillStyle = '#7fd4ff'; c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(gx - 1.5, hy - 8.5, 1.2, 1.2); } break; }
    case 'bun': c.beginPath(); c.arc(0, hy - 12, 5.5, 0, 7); fillStroke(hair); break;
    case 'beard': c.beginPath(); c.moveTo(-9, hy + 2); c.quadraticCurveTo(-9, hy + 17, 0, hy + 18); c.quadraticCurveTo(9, hy + 17, 9, hy + 2); c.quadraticCurveTo(0, hy + 8, -9, hy + 2); fillStroke(hair); c.beginPath(); c.moveTo(-5, hy + 5); c.quadraticCurveTo(0, hy + 3, 5, hy + 5); c.stroke(); break;
    case 'witch': c.beginPath(); c.ellipse(0, hy - 5, 17, 4, 0, 0, 7); fillStroke('#2a1840'); c.beginPath(); c.moveTo(-9, hy - 6); c.quadraticCurveTo(-2, hy - 20, 6, hy - 32); c.quadraticCurveTo(4, hy - 18, 9, hy - 6); c.closePath(); fillStroke('#2a1840'); c.fillStyle = '#c9a03a'; c.fillRect(-8, hy - 9, 17, 2.5); break;
    case 'ranger': c.beginPath(); c.ellipse(0, hy - 6, 16, 4.5, 0, 0, 7); fillStroke('#7a5a2a'); c.beginPath(); c.roundRect(-8, hy - 15, 16, 9, [4, 4, 0, 0]); fillStroke('#7a5a2a'); c.fillStyle = '#4a3a1a'; c.fillRect(-8, hy - 9, 16, 2.5); break;
    case 'navy': c.beginPath(); c.roundRect(-10, hy - 13, 20, 8, [5, 5, 1, 1]); fillStroke('#ffffff'); c.beginPath(); c.ellipse(0, hy - 5, 12, 2.6, 0, 0, 7); fillStroke('#33404d'); if (!back) { c.fillStyle = '#2f7fd1'; c.beginPath(); c.arc(0, hy - 9.5, 2, 0, 7); c.fill(); } break;
    case 'yeti': c.beginPath(); c.arc(0, hy - 1, 13, 0, 7); fillStroke('#ffffff'); c.fillStyle = '#cfe0ec'; c.beginPath(); c.ellipse(0, hy + 2, 8, 7, 0, 0, 7); c.fill(); c.fillStyle = '#1d3a4a'; c.beginPath(); c.arc(-3.5, hy, 1.8, 0, 7); c.arc(3.5, hy, 1.8, 0, 7); c.fill(); c.beginPath(); c.arc(0, hy + 5, 2.2, 0, Math.PI); c.fill(); break;
    case 'hood': c.beginPath(); c.arc(0, hy, 12.5, Math.PI * .9, Math.PI * 2.1); c.lineTo(10, hy + 8); c.lineTo(-10, hy + 8); c.closePath(); fillStroke('#c44a3a'); c.beginPath(); c.arc(0, hy + 1.5, 7.5, 0, 7); fillStroke(skin);
      c.fillStyle = '#1d120a'; c.beginPath(); c.arc(-2.8, hy + 1, 1.3, 0, 7); c.arc(2.8, hy + 1, 1.3, 0, 7); c.fill(); c.beginPath(); c.arc(0, hy + 4, 1.6, .3, Math.PI - .3); c.stroke(); break;
  }
  if (look.wp && !back) drawWeapon(c, look.wp, side ? fs * 11 : 12, by + 13, false, dir);
  if (look.bl >= 2 && !back) drawWeapon(c, 'sciabola', side ? -fs * 6 : -12, by + 13, false, -(dir || 1));
  if (look.bl >= 3) drawWeapon(c, 'spadone', back ? 6 : -4, by + 6, true);
  c.restore();
}

function drawWeapon(c, w, x, y, back, dir){
  c.save(); c.translate(x, y); if (back) c.rotate(.7); else c.rotate(dir === -1 ? -.35 : .35); if (dir === -1) c.scale(-1, 1);
  switch (w) {
    case 'sciabola': c.fillStyle = '#d9dde2'; c.beginPath(); c.moveTo(-1, -2); c.quadraticCurveTo(8, -14, 2, -28); c.lineTo(1, -27); c.quadraticCurveTo(5, -14, -3, -2); c.fill(); c.fillStyle = '#f2b632'; c.fillRect(-4, -2, 8, 2.5); c.fillStyle = '#4a2b12'; c.fillRect(-1.5, 0, 3, 6); break;
    case 'spadone': c.fillStyle = '#e6eaee'; c.fillRect(-1.5, -32, 3, 30); c.fillStyle = '#333'; c.fillRect(-5, -3, 10, 2.5); c.fillStyle = '#7a1a1a'; c.fillRect(-1.5, -1, 3, 8); break;
    case 'pistola': c.fillStyle = '#4a2b12'; c.fillRect(-2, -2, 4, 7); c.fillStyle = '#555'; c.fillRect(-1.5, -14, 3, 13); c.fillStyle = '#f2b632'; c.fillRect(-2.5, -3, 5, 2); break;
    case 'fionda': c.strokeStyle = '#7a4a22'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -4); c.lineTo(-5, -12); c.moveTo(0, -4); c.lineTo(5, -12); c.stroke(); c.strokeStyle = '#c44'; c.lineWidth = 1; c.beginPath(); c.moveTo(-5, -12); c.lineTo(5, -12); c.stroke(); break;
    case 'bastone': c.fillStyle = '#8a5a2b'; c.fillRect(-1.5, -30, 3, 38); c.fillStyle = '#6b3f1f'; c.fillRect(-2.5, -30, 5, 4); break;
    case 'mestolo': c.fillStyle = '#c0c4c8'; c.fillRect(-1, -18, 2, 22); c.beginPath(); c.ellipse(0, -21, 5, 4, 0, 0, 7); c.fill(); break;
    case 'ancora': c.fillStyle = '#5b6068'; c.fillRect(-1.5, -22, 3, 24); c.beginPath(); c.arc(0, -24, 3, 0, 7); c.fill(); c.strokeStyle = '#5b6068'; c.lineWidth = 3; c.beginPath(); c.arc(0, -2, 7, .2, Math.PI - .2); c.stroke(); break;
    case 'ventaglio': c.fillStyle = '#d6408a'; c.beginPath(); c.moveTo(0, 2); c.arc(0, 2, 14, -Math.PI * .85, -Math.PI * .15); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = .8; for (let i = 0; i < 5; i++) { const a = -Math.PI * .85 + i * Math.PI * .175; c.beginPath(); c.moveTo(0, 2); c.lineTo(Math.cos(a) * 14, 2 + Math.sin(a) * 14); c.stroke(); } break;
  }
  c.restore();
}

// power auras, drawn under the pirate
function drawAura(c, x, y, pw, t, s = 1, moving = true, fc){
  const col = (FRUIT[pw] && FRUIT[pw][4]) || fc;
  if (!col) return;
  if (!PW[pw]) { // show-only fruits: a soft glow in the fruit's colour
    c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = .35 + Math.sin(t / 400) * .1; c.strokeStyle = col; c.lineWidth = 3;
    c.beginPath(); c.ellipse(0, -2, 15, 6, 0, 0, 7); c.stroke(); c.restore(); return;
  }
  c.save(); c.translate(x, y); c.scale(s, s);
  switch (pw) {
    case 'tuono': for (let i = 0; i < 3; i++) { const a = t / 90 + i * 2.1, r = 14 + (i * 5 + t / 40) % 10; c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); c.moveTo(Math.cos(a) * r, -18 + Math.sin(a) * r); c.lineTo(Math.cos(a) * r + 4, -18 + Math.sin(a) * r - 5); c.lineTo(Math.cos(a) * r + 1, -18 + Math.sin(a) * r - 7); c.stroke(); } break;
    case 'radice': c.fillStyle = col; for (let i = 0; i < 3; i++) { const a = t / 700 + i * 2.1; c.beginPath(); c.ellipse(Math.cos(a) * 15, -6 + Math.sin(a) * 4, 4, 2, a, 0, 7); c.fill(); } break;
    case 'lume': { const g = c.createRadialGradient(0, -20, 2, 0, -20, 34); g.addColorStop(0, 'rgba(255,242,160,.55)'); g.addColorStop(1, 'rgba(255,242,160,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -20, 34, 0, 7); c.fill(); break; }
    case 'bolla': c.strokeStyle = 'rgba(138,212,255,.9)'; c.lineWidth = 1.2; for (let i = 0; i < 4; i++) { const k = (t / 1400 + i / 4) % 1; c.beginPath(); c.arc(Math.sin(i * 2 + t / 500) * 12, -4 - k * 40, 2 + k * 3, 0, 7); c.stroke(); } break;
    case 'eco': c.strokeStyle = col; for (let i = 0; i < 2; i++) { const k = (t / 1200 + i / 2) % 1; c.globalAlpha = 1 - k; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, 0, 10 + k * 22, 4 + k * 8, 0, 0, 7); c.stroke(); } break;
    case 'fiamma': for (let i = 0; i < 5; i++) { const k = (t / 600 + i / 5) % 1; c.globalAlpha = 1 - k; c.fillStyle = k < .5 ? '#ffb020' : '#ff5a1f'; c.beginPath(); c.arc(Math.sin(i * 3.1) * 11, -4 - k * 30, 3.5 * (1 - k) + 1, 0, 7); c.fill(); } break;
    case 'gelo': c.fillStyle = '#d8f4ff'; for (let i = 0; i < 4; i++) { const a = t / 1500 + i * 1.57, r = 16; c.save(); c.translate(Math.cos(a) * r, -18 + Math.sin(a) * r * .6); c.rotate(a); c.fillRect(-3, -.6, 6, 1.2); c.fillRect(-.6, -3, 1.2, 6); c.restore(); } break;
    case 'vento': c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const k = (t / 700 + i / 3) % 1; c.beginPath(); c.arc(0, -16, 12 + i * 4, k * 6.28, k * 6.28 + 1.4); c.stroke(); } break;
  }
  c.restore();
}

function portrait(canvas, look){
  const c = canvas.getContext('2d'); c.clearRect(0, 0, canvas.width, canvas.height);
  drawPirate(c, canvas.width / 2, canvas.height * .98, look, 0, 0, canvas.width / 44);
}

let toastT = 0;
function toast(t){ const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); }
// ---------------------------------------------------------------- title screen (pirate creator)
// A roster of characters is kept in this browser. One is played by you, the "PNG" ones follow you as crewmates.
const rnd = a => a[Math.floor(Math.random() * a.length)];
const uid = () => Math.random().toString(36).slice(2, 9);
function newChar(){
  return {id:uid(), name:'', sn:'', ep:'', age:18, ctrl:'player', sex:'m', clan:null, rolls:3, race:'umano', sky:'', sub:'', rl1:'Capitano', rl2:'', style:'spada', blades:1, wp:['', '', ''],
    pts:{str:5, spd:5, vit:5, end:5, tec:5, wil:5}, fruit:'', cf:{n:'', c:'ignoto', d:''}, dream:'rio', dr:'', bgSel:OPT.bg[0], bgx:'',
    lk:cleanLook({})};
}
let roster = [], cur = null;
function loadRoster(){
  try { const r = JSON.parse(localStorage.getItem('mds:roster')); if (Array.isArray(r) && r.length) roster = r.map(c => ({...newChar(), ...c, lk:cleanLook(c.lk), pts:{...newChar().pts, ...(c.pts || {})}})); } catch (e) {}
  if (!roster.length) { roster = [newChar()]; randomChar(roster[0], true); }
  let sel = null; try { sel = localStorage.getItem('mds:sel'); } catch (e) {}
  cur = roster.find(c => c.id === sel) || roster[0];
}
function saveRoster(){ try { localStorage.setItem('mds:roster', JSON.stringify(roster)); localStorage.setItem('mds:sel', cur.id); } catch (e) {} }
const spent = ch => CR.STATS.reduce((s, [k]) => s + (ch.pts[k] - 5), 0);
const clanTier = ch => ch.clan && CR.CLAN_TIERS.find(t => t[0] === ch.clan.t);
function fullName(ch){
  let n = (ch.race === 'automa' ? 'A-' : '') + (ch.name || 'Senza nome');
  if (ch.clan && ch.clan.i) n = (ch.sn ? ch.sn + ' ' : '') + ch.clan.i + '. ' + n;
  else if (ch.clan && ch.clan.h) n = n + ' ' + ch.clan.h;
  return n;
}
function fruitInfo(ch){
  if (ch.fruit === 'custom') return {n:ch.cf.n || 'Frutto misterioso', c:FCLS[ch.cf.c] || 'Non deciso', d:ch.cf.d || '', col:'#d6408a'};
  const f = FRUIT[ch.fruit]; return f ? {n:f[1], c:FCLS[f[2]], d:f[3], col:f[4]} : null;
}
function rollClan(ch){
  if (ch.rolls <= 0) return;
  let x = Math.random() * 100, tier = CR.CLAN_TIERS[CR.CLAN_TIERS.length - 1];
  for (const t of CR.CLAN_TIERS) { if (x < t[2]) { tier = t; break; } x -= t[2]; }
  const cl = rnd(tier[4]), c = {t:tier[0], n:cl.n};
  if (cl.initial) c.i = cl.initial;
  if (cl.houses) c.h = rnd(cl.houses) + ' ' + 'ABCDEFGHILMNOPRSTV'[Math.floor(Math.random() * 18)] + '.';
  ch.clan = tier[0] === 'com' ? {t:'com', n:'Nessun clan'} : c; ch.rolls--;
}
function randomStats(ch){
  for (const [k] of CR.STATS) ch.pts[k] = 5;
  const keys = CR.STATS.map(s => s[0]);
  for (let i = 0; i < 30; i++) ch.pts[rnd(keys)]++;
}
function randomChar(ch, keepName){
  ch.lk = cleanLook({sk:rnd(OPT.sk.slice(0, 6)), hc:rnd(OPT.hc), hs:rnd(ids(OPT.hs)), ht:rnd(ids(OPT.ht)), hk:rnd(OPT.hk), sh:rnd(OPT.sh), pa:rnd(OPT.pa), ex:Math.random() < .5 ? 'none' : rnd(ids(OPT.ex)), size:rnd(ids(OPT.size))});
  ch.sex = rnd(['m', 'f']); ch.race = Math.random() < .4 ? 'umano' : rnd(CR.RACES).at(0); ch.sky = ch.race === 'cielo' ? rnd(RACE.cielo[5]) : '';
  ch.sub = Math.random() < .7 ? '' : rnd(subsFor(ch.race).map(s => s[0]).concat(['']));
  ch.rl1 = rnd(CR.ROLES); ch.rl2 = Math.random() < .5 ? '' : rnd(CR.ROLES.filter(r => r !== ch.rl1));
  ch.style = rnd(CR.STYLES)[0]; ch.blades = ch.style === 'spada' ? 1 + Math.floor(Math.random() * 3) : 1;
  const kind = ch.style === 'spada' ? 'blade' : ch.style === 'mira' ? 'gun' : rnd(['', 'other', 'blade']);
  ch.wp = [0, 1, 2].map(i => i < (ch.style === 'spada' ? ch.blades : 1) && kind ? rnd(CR.WEAPONS.filter(w => w.k === kind)).id : '');
  randomStats(ch); ch.fruit = Math.random() < .25 ? '' : rnd(CR.FRUITS)[0];
  ch.dream = rnd(DREAMS)[0]; ch.bgSel = rnd(OPT.bg); ch.age = 16 + Math.floor(Math.random() * 30);
  if (!keepName) { ch.ep = ''; }
}
const subsFor = race => race === 'automa' ? [] : CR.SUBRACES.filter(s => !s[5].includes(race));

// --- build the static controls
function chipsHTML(list){ return list.map(([v, t]) => `<button type="button" data-v="${esc(v)}">${esc(t)}</button>`).join(''); }
function cardsHTML(list){ return list.map(([v, t, d]) => `<button type="button" data-v="${esc(v)}">${esc(t)}<small>${esc(d)}</small></button>`).join(''); }
const pm = (a, b) => `+${STAT[a]} · −${STAT[b]}`;
for (const k of ['sk','hc','hk','sh','pa']) $('o-' + k).innerHTML = OPT[k].map(v => `<button type="button" style="background:${v}" data-v="${v}" aria-label="${v}"></button>`).join('');
for (const k of ['hs','ht','ex','size']) $('o-' + k).innerHTML = chipsHTML(OPT[k]);
$('o-sex').innerHTML = chipsHTML(OPT.sex);
$('o-race').innerHTML = cardsHTML(CR.RACES.map(r => [r[0], r[1], pm(r[2], r[3]) + '. ' + r[4]]));
$('o-sky').innerHTML = chipsHTML(RACE.cielo[5].map(x => [x, x]));
$('o-style').innerHTML = cardsHTML(CR.STYLES);
$('o-blades').innerHTML = chipsHTML(CR.BLADES);
$('o-dream').innerHTML = cardsHTML(DREAMS.map(([id, t, p]) => [id, t, 'Cerchi: ' + p]));
$('o-fcls').innerHTML = chipsHTML([['all', 'Tutti'], ...CR.FRUIT_CLASSES.filter(c => c[0] !== 'ignoto'), ['custom', 'Inventa il tuo'], ['none', 'Nessun frutto']]);
$('o-cfc').innerHTML = chipsHTML(CR.FRUIT_CLASSES);
$('bg').innerHTML = OPT.bg.map(v => `<option>${esc(v)}</option>`).join('');
$('rl').innerHTML = CR.ROLES.map(v => `<option>${esc(v)}</option>`).join('');
$('rl2').innerHTML = '<option value="">Nessuno</option>' + CR.ROLES.map(v => `<option>${esc(v)}</option>`).join('');
$('statrows').innerHTML = CR.STATS.map(([k, n]) => `<div class="srow" data-k="${k}"><b>${n}</b><button type="button" class="alt" data-d="-1" aria-label="meno ${n}">−</button><div class="bar"><i></i></div><button type="button" data-d="1" aria-label="più ${n}">+</button><span class="val"></span></div>`).join('');
const wopt = kind => '<option value="">Disarmato</option>' + ['blade', 'gun', 'other'].map(k => `<optgroup label="${{blade:'Lame', gun:'Armi da fuoco', other:'Altro'}[k]}">` +
  CR.WEAPONS.filter(w => w.k === k && (!kind || kind === k)).map(w => `<option value="${w.id}">${esc(w.n)} ${'★'.repeat(w.s)}</option>`).join('') + '</optgroup>').join('');
let fcls = 'all';

// --- events
const onPick = (id, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) { fn(b.dataset.v); syncMaker(); } });
for (const k of ['sk','hc','hk','sh','pa','hs','ht','ex','size']) onPick('o-' + k, v => { cur.lk[k] = v; });
onPick('o-sex', v => { cur.sex = v; });
onPick('o-ctrl', v => { cur.ctrl = v; });
onPick('o-race', v => { cur.race = v; if (v === 'cielo' && !cur.sky) cur.sky = RACE.cielo[5][0]; if (!subsFor(v).some(s => s[0] === cur.sub)) cur.sub = ''; });
onPick('o-sky', v => { cur.sky = v; });
onPick('o-sub', v => { cur.sub = v === 'none' ? '' : v; });
onPick('o-style', v => { cur.style = v; if (v !== 'spada') cur.blades = 1; });
onPick('o-blades', v => { cur.blades = +v; });
onPick('o-dream', v => { cur.dream = v; });
onPick('o-fcls', v => { if (v === 'none') { cur.fruit = ''; fcls = 'all'; } else if (v === 'custom') { cur.fruit = 'custom'; fcls = 'custom'; } else fcls = v; });
onPick('o-fruit', v => { cur.fruit = v; });
onPick('o-cfc', v => { cur.cf.c = v; });
$('roster').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) { cur = roster.find(c => c.id === b.dataset.v) || cur; fillInputs(); syncMaker(); } });
$('newch').addEventListener('click', () => { if (roster.length >= 6) { toast('Massimo 6 personaggi.'); return; } const c = newChar(); randomChar(c); c.ctrl = roster.some(r => r.ctrl === 'player') ? 'npc' : 'player'; roster.push(c); cur = c; fillInputs(); syncMaker(); });
$('delch').addEventListener('click', () => { if (roster.length < 2) { toast('Ti serve almeno un personaggio.'); return; } roster = roster.filter(c => c !== cur); cur = roster[0]; fillInputs(); syncMaker(); });
$('roll').addEventListener('click', () => { rollClan(cur); syncMaker(); const t = clanTier(cur); if (t) toast(t[1] + ': ' + cur.clan.n + '!'); });
$('statrows').addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (!b) return; const k = b.closest('.srow').dataset.k, d = +b.dataset.d;
  if (d > 0 && spent(cur) >= 30) return; if (d < 0 && cur.pts[k] <= 5) return; cur.pts[k] = clamp(cur.pts[k] + d, 5, 100); syncMaker(); });
$('randstats').addEventListener('click', () => { randomStats(cur); syncMaker(); });
$('rand').addEventListener('click', () => { randomChar(cur); fillInputs(); syncMaker(); });
$('tabs').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (!b) return;
  $('tabs').querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b)); document.querySelectorAll('.tab').forEach(f => f.classList.toggle('hide', f.id !== b.dataset.t)); });
$('wslots').addEventListener('change', e => { const s = e.target.closest('select[data-i]'); if (s) { cur.wp[+s.dataset.i] = s.value; syncMaker(); } });
for (const id of ['nm','sn','ep','age','bg','bgx','dr','rl','rl2','cfn','cfd']) $(id).addEventListener('input', () => { readInputs(); syncMaker(); });
function fillInputs(){
  $('nm').value = cur.name; $('sn').value = cur.sn; $('ep').value = cur.ep; $('age').value = cur.age; $('bg').value = cur.bgSel; $('bgx').value = cur.bgx; $('dr').value = cur.dr;
  $('rl').value = cur.rl1; $('rl2').value = cur.rl2; $('cfn').value = cur.cf.n; $('cfd').value = cur.cf.d;
  fcls = cur.fruit === 'custom' ? 'custom' : 'all';
}
function readInputs(){
  cur.name = $('nm').value.slice(0, 45); cur.sn = $('sn').value.slice(0, 30); cur.ep = $('ep').value.slice(0, 45);
  cur.age = clamp(parseInt($('age').value, 10) || 1, 1, 120); cur.bgSel = $('bg').value; cur.bgx = $('bgx').value.slice(0, 90); cur.dr = $('dr').value.slice(0, 70);
  cur.rl1 = $('rl').value; cur.rl2 = $('rl2').value; cur.cf.n = $('cfn').value.slice(0, 40); cur.cf.d = $('cfd').value.slice(0, 120);
}
const press = (id, v) => $(id).querySelectorAll('button[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v)));
// the look actually drawn for a character (weapons, blades and fruit colour come from the other tabs)
function charLook(ch){
  const w0 = WPN[ch.wp[0]], fi = fruitInfo(ch);
  return cleanLook({...ch.lk, race:ch.race, sub:ch.sub, sex:ch.sex, wk:w0 ? w0.k : '', ws:w0 ? w0.s : 0, bl:ch.style === 'spada' ? ch.wp.filter(w => w && WPN[w].k === 'blade').length : 0, fc:fi ? fi.col : ''});
}
function syncMaker(){
  const ch = cur;
  $('roster').innerHTML = roster.map(c => `<button type="button" data-v="${c.id}" aria-pressed="${c === cur}">${esc(c.name || 'Senza nome')} · ${c.ctrl === 'player' ? 'tu' : 'PNG'}</button>`).join('');
  for (const k of ['sk','hc','hk','sh','pa','hs','ht','ex','size']) press('o-' + k, ch.lk[k]);
  press('o-sex', ch.sex); press('o-ctrl', ch.ctrl); press('o-race', ch.race); press('o-sky', ch.sky); press('o-style', ch.style); press('o-blades', ch.blades); press('o-dream', ch.dream);
  $('ctrlhint').textContent = ch.ctrl === 'player' ? 'Questo è il pirata che usi tu quando entri in una stanza.' : 'Questo compagno ti seguirà durante l\'avventura (massimo 3 compagni).';
  // clan
  const t = clanTier(ch);
  $('clanbox').style.borderColor = t ? t[3] : '#8a8a8a';
  $('clanbox').innerHTML = t ? `<b style="color:${t[3]}">${esc(t[1])}</b> · ${esc(ch.clan.n)}${ch.clan.h ? ' (' + esc(ch.clan.h) + ')' : ''}<br>${esc((t[4].find(c => c.n === ch.clan.n) || {d:''}).d)}` : 'Nessun tiro ancora.';
  $('roll').textContent = '🎲 Tira (' + ch.rolls + ')'; $('roll').disabled = ch.rolls <= 0;
  $('snwrap').classList.toggle('hide', !(ch.clan && ch.clan.i)); if (ch.clan && ch.clan.i) $('sninit').textContent = ch.clan.i;
  // race
  $('skywrap').classList.toggle('hide', ch.race !== 'cielo');
  const subs = subsFor(ch.race);
  $('o-sub').innerHTML = cardsHTML([['none', 'Nessuna', ch.race === 'automa' ? 'Gli Automi non possono avere sotto-razze.' : 'Solo la tua razza.'], ...subs.map(s => [s[0], s[1], pm(s[2], s[3]) + ' (+5/−3). Mossa: ' + s[4]])]);
  press('o-sub', ch.sub || 'none');
  // role & style
  $('rlhint').textContent = ROLE_HINT[ch.rl1] || ROLE_HINT[ch.rl2] || '';
  $('bladewrap').classList.toggle('hide', ch.style !== 'spada');
  const nslots = ch.style === 'spada' ? ch.blades : 1, kind = ch.style === 'spada' ? 'blade' : '';
  if ($('wslots').dataset.sig !== nslots + kind) {
    $('wslots').dataset.sig = nslots + kind;
    $('wslots').innerHTML = [...Array(nslots)].map((_, i) => `<div class="wslot"><label>${nslots > 1 ? 'Lama ' + (i + 1) : 'Arma'}</label><select data-i="${i}">${wopt(kind)}</select></div>`).join('');
  }
  for (let i = 0; i < 3; i++) { if (i >= nslots || (kind && ch.wp[i] && WPN[ch.wp[i]].k !== kind)) ch.wp[i] = ''; const s = $('wslots').querySelector(`select[data-i="${i}"]`); if (s) s.value = ch.wp[i]; }
  // stats
  const st = finalStats(ch), left = 30 - spent(ch);
  $('ptsleft').textContent = left;
  $('statrows').querySelectorAll('.srow').forEach(r => { const k = r.dataset.k, mod = st[k] - (5 + ch.pts[k] - 5) - 0;
    r.querySelector('.bar i').style.width = st[k] + '%'; r.querySelector('.val').textContent = st[k] + (st[k] !== ch.pts[k] ? ' (' + (st[k] > ch.pts[k] ? '+' : '') + (st[k] - ch.pts[k]) + ')' : ''); });
  // fruit
  press('o-fcls', ch.fruit === '' && fcls === 'all' ? 'none' : fcls);
  $('customfruit').classList.toggle('hide', ch.fruit !== 'custom');
  const flist = CR.FRUITS.filter(f => fcls === 'all' || f[2] === fcls);
  $('o-fruit').innerHTML = fcls === 'custom' ? '' : cardsHTML(flist.map(f => [f[0], f[1] + (PW[f[0]] ? ' ✦' : ''), FCLS[f[2]] + '. ' + f[3]]));
  press('o-fruit', ch.fruit); press('o-cfc', ch.cf.c);
  // preview
  const d = derived(st), fi = fruitInfo(ch), r = RACE[ch.race];
  $('prevname').textContent = fullName(ch);
  $('prevep').textContent = ch.ep ? '"' + ch.ep + '"' : '';
  $('previnfo').textContent = [r[1] + (ch.sky ? ' (' + ch.sky + ')' : '') + (ch.sub ? ' · ' + SUB[ch.sub][1] : ''), ch.age + ' anni', ch.rl1 + (ch.rl2 ? ' / ' + ch.rl2 : ''), STYLE[ch.style][1] + (ch.style === 'spada' ? ' a ' + ch.blades + (ch.blades > 1 ? ' lame' : ' lama') : ''), fi ? fi.n : 'Nessun frutto'].join(' · ');
  drawHex(st);
  $('derived').innerHTML = `<div>Tipo<b>${esc(d.type)}</b></div><div>PV<b>${d.hp}</b></div><div>Potere fisico<b>${d.pow}</b></div><div>Resistenza<b>${d.res}</b></div><div>Iniziativa<b>${d.ini}</b></div>`;
  saveRoster();
}
function drawHex(st){
  const cv = $('hexc'), c = cv.getContext('2d'), cx = 120, cy = 108, R = 72, keys = CR.STATS;
  c.clearRect(0, 0, cv.width, cv.height);
  const pt = (i, r) => [cx + Math.sin(i / 6 * Math.PI * 2) * r, cy - Math.cos(i / 6 * Math.PI * 2) * r];
  c.strokeStyle = 'rgba(107,63,31,.35)'; c.lineWidth = 1;
  for (const f of [.25, .5, .75, 1]) { c.beginPath(); keys.forEach((_, i) => c.lineTo(...pt(i, R * f))); c.closePath(); c.stroke(); }
  const max = Math.max(40, ...Object.values(st));
  c.fillStyle = 'rgba(214,64,43,.45)'; c.strokeStyle = '#d6402b'; c.lineWidth = 2; c.beginPath(); keys.forEach(([k], i) => c.lineTo(...pt(i, R * st[k] / max))); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#2a1a0c'; c.font = '16px VT323, monospace'; c.textAlign = 'center';
  keys.forEach(([k, n], i) => { const [x, y] = pt(i, R + 16); c.fillText(n + ' ' + st[k], x, y + 4); });
}
const pv = document.createElement('canvas');
function drawPreview(t){
  if ($('title').classList.contains('hide')) return;
  // drawn small, then blown up with hard pixels: 8-bit look
  const cv = $('prevc'), out = cv.getContext('2d'), P = 3, pw = Math.ceil(cv.width / P), ph = Math.ceil(cv.height / P);
  if (pv.width !== pw) { pv.width = pw; pv.height = ph; }
  const c = pv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, pw, ph);
  const dir = [0, 1, 2, -1][Math.floor(t / 1600) % 4], lk = charLook(cur), fi = fruitInfo(cur);
  const sc = (lk.race === 'gigante' ? 3.2 : 4) / P;
  drawAura(c, pw / 2, ph - 20 / P, cur.fruit, t, 3.4 / P, true, fi && fi.col);
  drawPirate(c, pw / 2, ph - 20 / P, toLook(lk), dir, t / 120, sc);
  out.clearRect(0, 0, cv.width, cv.height); out.imageSmoothingEnabled = false; out.drawImage(pv, 0, 0, pw * P, ph * P);
  requestAnimationFrame(drawPreview);
}
// what other players see on your pirate card (all plain text)
function pirateCard(ch){
  const st = finalStats(ch), d = derived(st), fi = fruitInfo(ch), t = clanTier(ch);
  return {fn:fullName(ch).slice(0, 60), ep:ch.ep, age:ch.age, clan:t && ch.clan.t !== 'com' ? t[1] + ': ' + ch.clan.n + (ch.clan.h ? ' (' + ch.clan.h + ')' : '') : '',
    race:RACE[ch.race][1] + (ch.sky ? ' (' + ch.sky + ')' : '') + (ch.sub ? ', ' + SUB[ch.sub][1] : ''), move:ch.sub ? SUB[ch.sub][4] : '',
    roles:ch.rl1 + (ch.rl2 ? ' / ' + ch.rl2 : ''), style:STYLE[ch.style][1] + (ch.style === 'spada' ? ' (' + ch.blades + ')' : ''),
    wp:ch.wp.filter(Boolean).map(w => WPN[w].n + ' ' + '★'.repeat(WPN[w].s)).join(', '), fruit:fi ? fi.n + ' (' + fi.c + ')' + (fi.d ? ': ' + fi.d : '') : '',
    st, type:d.type, hp:d.hp};
}
loadRoster(); fillInputs(); syncMaker(); requestAnimationFrame(drawPreview);

// ---------------------------------------------------------------- save and pirate sheet
function pixPortrait(cv, lk, P = 3){
  const pw = Math.ceil(cv.width / P), ph = Math.ceil(cv.height / P), off = document.createElement('canvas'); off.width = pw; off.height = ph;
  drawPirate(off.getContext('2d'), pw / 2, ph - 4, toLook(lk), 0, 0, (lk.race === 'gigante' ? 3 : 3.8) / P);
  const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.imageSmoothingEnabled = false; c.drawImage(off, 0, 0, pw * P, ph * P);
}
function showSheet(){
  const p = pirateCard(cur), rows = [['Nome', p.fn], ['Soprannome', p.ep], ['Età', p.age], ['Clan', p.clan || 'Nessuno'], ['Razza', p.race], ['Mossa di razza', p.move], ['Ruoli', p.roles], ['Stile', p.style], ['Armi', p.wp || 'Disarmato'], ['Frutto', p.fruit || 'Nessuno'], ['Tipo', p.type + ' · ' + p.hp + ' PV']].filter(r => r[1]);
  $('sheetrows').innerHTML = rows.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(String(b))}</b></div>`).join('') + '<div class="stl">' + CR.STATS.map(([k, n]) => `<span>${esc(n)} <b>${p.st[k]}</b></span>`).join('') + '</div>';
  pixPortrait($('sheetc'), charLook(cur));
  $('sheet').classList.remove('hide');
}
$('save').addEventListener('click', () => {
  readInputs();
  if (!$('nm').value.trim()) { $('err').textContent = 'Scrivi un nome per il tuo pirata.'; $('nm').focus(); return; }
  $('err').textContent = ''; saveRoster(); syncMaker(); showSheet(); toast('Pirata salvato in questo browser!');
});
$('sheetok').addEventListener('click', () => $('sheet').classList.add('hide'));
$('sheet').addEventListener('click', e => { if (e.target.id === 'sheet') $('sheet').classList.add('hide'); });
window.__mc = {get cur(){ return cur; }, roster:() => roster, pirateCard, showSheet};
}
