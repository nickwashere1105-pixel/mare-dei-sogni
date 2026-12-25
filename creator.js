// Mare dei Sogni — character creation menu.
'use strict';
{
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const byId = (list, id) => list.find((x) => x.id === id);
  const STYLES = CC.STYLE_GROUPS.flatMap((g) => g.styles.map((s) => ({ ...s, group: g.name })));
  const styleOf = (id) => STYLES.find((s) => s.id === id);
  const weaponOf = (id) => byId(CC.WEAPONS, id);
  const lookOpt = (cat, id) => CC.LOOK[cat].find((o) => o[0] === id);
  const DRAFT = 'mds.draft.v2', ROSTER = 'mds.pirates.v2';

  // ---------------- state ----------------
  const DEFAULT = () => ({
    name: '', epithet: '', dream: 'king', gender: 'masc', body: 'avg', age: 'adult', race: 'human', origin: 'dawn', bg: 'wander', prof: 'sword',
    style: 'oneblade', weapon: 'katana', gift: 'none', alloc: { vit: 0, end: 0, str: 0, dex: 0, tec: 0, wil: 0 },
    look: { skin: 1, hair: 'short', hairColor: 1, eye: 0, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'shirt', clothColor: 0, acc: 'none' },
  });
  let S = DEFAULT();
  try { const d = JSON.parse(localStorage.getItem(DRAFT)); if (d && d.look && d.alloc) S = Object.assign(DEFAULT(), d, { look: Object.assign(DEFAULT().look, d.look), alloc: Object.assign(DEFAULT().alloc, d.alloc) }); } catch (e) {}
  const saveDraft = () => { try { localStorage.setItem(DRAFT, JSON.stringify(S)); } catch (e) {} };

  let section = 0, lookTab = 'hair', view = { dir: 0, pose: 'idle', attackUntil: 0 };
  const POSES = ['idle', 'walk', 'attack', 'guard'];

  // ---------------- rules ----------------
  const styleAllowed = (st) => !st.req || st.req.races.includes(S.race) || st.req.backgrounds.includes(S.bg);
  const budget = () => CC.POINT_BUDGET + (byId(CC.RACES, S.race).bonusPoints || 0);
  const spent = () => Object.values(S.alloc).reduce((a, b) => a + b, 0);
  function baseAttrs() {
    const out = {}; const srcs = [byId(CC.RACES, S.race).mods, byId(CC.ORIGINS, S.origin).mods, byId(CC.BACKGROUNDS, S.bg).mods, styleOf(S.style).mods];
    for (const a of CC.ATTRS) { out[a.id] = CC.BASE_ATTR; for (const m of srcs) out[a.id] += m[a.id] || 0; }
    return out;
  }
  const attrs = () => { const b = baseAttrs(), o = {}; for (const a of CC.ATTRS) o[a.id] = b[a.id] + S.alloc[a.id]; return o; };
  // skin numbers: 0-6 human tones, then Fish-Man (7-10), then Oni (11-14)
  const ALL_SKIN = CC.LOOK.skin.concat(CC.LOOK.skinTide, CC.LOOK.skinOni), nS = CC.LOOK.skin.length, nT = CC.LOOK.skinTide.length, upTo = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
  const skinsOf = (race) => (race === 'oni' ? [...upTo(nS + nT, ALL_SKIN.length), ...upTo(0, nS)] : race === 'lunarian' || race === 'seraphim' ? [5, 4, 6, 3] : race === 'tide' ? [...upTo(nS, nS + nT), ...upTo(0, nS)] : upTo(0, nS));
  // locked races: the counters are written by the game (see countFor in game.js)
  const unlocks = () => { try { return JSON.parse(localStorage.getItem('mds.unlocks')) || {}; } catch (e) { return {}; } };
  const locked = (r) => !!r.unlock && !(unlocks().open || {})[r.unlock];
  const lockText = (r) => { const U = CC.UNLOCKS[r.unlock], n = Math.min(U.need, ((unlocks().counts || {})[U.counter]) || 0); return `${U.text} (${n} / ${U.need})`; };
  // the pirate as they will stand on the first island: wearing the very things they start with (wear.js). PX draws nothing else, so this picture and the game are the same
  const DRESSED = new WeakMap(), worn = (s) => { const b = bladesOf(styleOf(s.style), weaponOf(s.weapon)), k = [s.weapon, b, JSON.stringify(s.look)].join(); let q = DRESSED.get(s.look); if (!q || q.k !== k) DRESSED.set(s.look, q = { k, look: WEAR.dress(s.look, WEAR.first(s.look, s.weapon === 'unarmed' ? null : s.weapon, b), null) }); return q.look; };
  const bladesOf = (st, w) => (w.id === 'katana' ? st.blades || 1 : 1), kindOf = (style, weapon) => { const n = bladesOf(styleOf(style), weaponOf(weapon)); return weaponOf(weapon).kind + (n > 1 ? n : ''); };
  function enforce() {
    // fighting style requirements
    if (!styleAllowed(styleOf(S.style))) { toast(`${styleOf(S.style).name} needs Fish-Man blood or dojo training. Switched to Pirate Brawler.`); S.style = 'bare'; }
    // weapon compatibility
    const st = styleOf(S.style);
    if (!st.weapons.includes(S.weapon)) { const w = weaponOf(st.weapons[0]); toast(`${weaponOf(S.weapon).name} doesn't fit ${st.name}. Equipped ${w.name}.`); S.weapon = w.id; }
    // every race has its own skin tones
    if (locked(byId(CC.RACES, S.race))) S.race = 'human';
    if (!skinsOf(S.race).includes(S.look.skin)) S.look.skin = skinsOf(S.race)[0];
    // point budget and caps
    const b = baseAttrs();
    for (const a of CC.ATTRS) { S.alloc[a.id] = Math.max(0, Math.min(S.alloc[a.id], CC.ATTR_CAP - b[a.id])); }
    while (spent() > budget()) { const k = Object.keys(S.alloc).sort((x, y) => S.alloc[y] - S.alloc[x])[0]; S.alloc[k]--; }
  }

  const GRADE = { S: 1.2, A: 1, B: 0.8, C: 0.6, D: 0.4, E: 0.2 };
  const PROG_RACE = { seer: { hp: 0.95 }, titan: { hp: 1.1, poise: 1.25 }, oni: { poise: 1.2 }, seraphim: { hp: 0.92 } }; // same numbers as raceMul in progression.js
  function derived() {
    const A = attrs(), w = weaponOf(S.weapon), cl = lookOpt('clothes', S.look.clothes), g = byId(CC.GIFTS, S.gift), st = styleOf(S.style);
    const rm = PROG_RACE[S.race] || {}, hpMul = rm.hp || 1, nb = bladesOf(st, w);
    const hp = Math.round((300 + A.vit * 24) * hpMul);
    const stamina = 70 + A.end * 4;
    const maxLoad = +(20 + A.end * 1.5 + A.str * 0.6 + (S.race === 'titan' ? 8 : 0)).toFixed(1);
    const load = +(w.weight * nb + cl[2] + g.weight + 1).toFixed(1);
    let sc = 0; for (const [k, gr] of Object.entries(w.scale)) sc += GRADE[gr] * A[k] * 1.6;
    const atk = Math.round(w.dmg * (1 + 0.18 * (nb - 1)) + sc);
    const def = Math.round(30 + A.vit * 1.5 + A.str + A.end * 0.5 + cl[3]);
    let poise = 5 + A.str * 0.6 + A.end * 0.4 + cl[4] + (S.style === 'heavy' ? 6 : 0) + (S.style === 'guardd' ? 4 : 0);
    if (S.race === 'cloud') poise *= 0.9; poise *= rm.poise || 1;
    const pct = Math.round((load / maxLoad) * 100);
    const roll = pct < 30 ? 'Light' : pct < 70 ? 'Medium' : pct <= 100 ? 'Heavy' : 'Overloaded';
    let pot = A.wil <= 8 ? 1 : A.wil <= 10 ? 2 : A.wil <= 12 ? 3 : A.wil <= 15 ? 4 : 5; if (S.race === 'seer') pot = Math.min(5, pot + 1);
    return { hp, stamina, maxLoad, load, pct, roll, atk, def, poise: Math.round(poise), regen: Math.round(30 + A.end * 1.2), cost: Math.round((st.stam + w.stam) / 2), pot, scale: w.scale };
  }

  // ---------------- background animation ----------------
  const bg = $('#bg'), bgx = bg.getContext('2d');
  const parts = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), v: 0.2 + Math.random() * 0.6, e: Math.random() < 0.35, p: Math.random() * 6 }));
  function drawBg(t) {
    const w = bg.width = Math.ceil(innerWidth / 4), h = bg.height = Math.ceil(innerHeight / 4);
    const gr = bgx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1f78c4'); gr.addColorStop(0.55, '#7cc8ec'); gr.addColorStop(0.56, '#1f7fbe'); gr.addColorStop(1, '#0d4a80');
    bgx.fillStyle = gr; bgx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { bgx.fillStyle = `rgba(255,255,255,${0.07 + i * 0.02})`; const y = h * (0.35 + i * 0.16) + Math.sin(t / 4000 + i) * 6; bgx.fillRect(0, Math.round(y), w, 6 + i * 3); }
    for (const p of parts) {
      p.y -= p.v * 0.0006 * (p.e ? 1.6 : 0.7); p.x += Math.sin(t / 1500 + p.p) * 0.0003; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      const a = 0.4 + 0.4 * Math.sin(t / 300 + p.p);
      bgx.fillStyle = p.e ? `rgba(255,${140 + Math.round(a * 60)},60,${a})` : `rgba(200,210,230,${a * 0.35})`;
      bgx.fillRect(Math.round(p.x * w), Math.round(p.y * h), 1, 1);
    }
  }

  // ---------------- preview scene ----------------
  const scene = $('#scene'), sx = scene.getContext('2d');
  sx.imageSmoothingEnabled = false;
  const SW = 60, SH = 72;
  const dust = Array.from({ length: 14 }, () => ({ x: Math.random() * SW, y: Math.random() * 48 + 4, p: Math.random() * 6 }));
  function drawScene(t) {
    // wall
    sx.fillStyle = '#6a4426'; sx.fillRect(0, 0, SW, SH);
    for (let y = 0; y < 54; y += 4) for (let x = (y / 4) % 2 ? -3 : 0; x < SW; x += 8) { sx.fillStyle = (x * 7 + y * 3) % 5 ? '#7c5230' : '#84592f'; sx.fillRect(x + 1, y + 1, 6, 2); }
    // porthole
    const pcx = 30, pcy = 13, r = 9;
    sx.fillStyle = '#6b4e2c'; circle(pcx, pcy, r + 2); sx.fillStyle = '#d2a94e'; circle(pcx, pcy, r + 1);
    sx.save(); sx.beginPath(); sx.arc(pcx, pcy, r, 0, Math.PI * 2); sx.clip();
    sx.fillStyle = '#3aa4d4'; sx.fillRect(pcx - r, pcy - r, r * 2, r * 2); sx.fillStyle = '#8fd4f2'; sx.fillRect(pcx - r, pcy - r, r * 2, r);
    sx.fillStyle = '#e8e4c8'; circle(pcx + 4, pcy - 4, 2); 
    for (let i = 0; i < 4; i++) { sx.fillStyle = i % 2 ? '#2a8ac4' : '#1f74b0'; const wy = pcy + 1 + i * 2; for (let x = pcx - r; x < pcx + r; x += 3) sx.fillRect(Math.round(x + ((t / 260 + i * 2) % 3)), Math.round(wy), 1, 1); }
    sx.restore();
    sx.fillStyle = '#4a3420'; sx.fillRect(pcx, pcy - r, 1, r * 2); sx.fillRect(pcx - r, pcy, r * 2, 1);
    // floor
    sx.fillStyle = '#2a1d12'; sx.fillRect(0, 54, SW, 18);
    for (let y = 54; y < SH; y += 4) { sx.fillStyle = '#20160d'; sx.fillRect(0, y, SW, 1); for (let x = (y / 4) % 2 ? 5 : 15; x < SW; x += 20) sx.fillRect(x, y, 1, 4); }
    // pedestal
    sx.fillStyle = '#3a2a1a'; ellipse(30, 66, 16, 4); sx.fillStyle = '#8f6d2e'; ellipse(30, 64, 16, 4); sx.fillStyle = '#d2a94e'; ellipse(30, 63, 15, 3.4); sx.fillStyle = '#4a3a2a'; ellipse(30, 62.5, 13.5, 2.8);
    // candles
    for (const cxp of [5, 55]) {
      sx.fillStyle = '#3a2a1a'; sx.fillRect(cxp - 2, 60, 5, 2); sx.fillRect(cxp, 44, 1, 17); sx.fillStyle = '#d2a94e'; sx.fillRect(cxp - 2, 43, 5, 1);
      sx.fillStyle = '#e8dcc0'; sx.fillRect(cxp - 1, 38, 3, 5);
      const fl = Math.sin(t / 90 + cxp) + Math.sin(t / 37 + cxp * 2) * 0.5;
      const g = sx.createRadialGradient(cxp, 35, 1, cxp, 35, 14 + fl); g.addColorStop(0, 'rgba(255,190,90,.35)'); g.addColorStop(1, 'rgba(255,150,60,0)');
      sx.fillStyle = g; sx.fillRect(cxp - 16, 18, 32, 36);
      sx.fillStyle = '#ffd36a'; sx.fillRect(cxp, 35 - (fl > 0.6 ? 1 : 0), 1, 3); sx.fillStyle = '#fff4c8'; sx.fillRect(cxp, 37, 1, 1);
    }
    // shadow + character
    sx.fillStyle = 'rgba(0,0,0,.45)'; ellipse(30, 63, 9, 2);
    let pose = view.pose; let clip, u; if (t < view.attackUntil) pose = 'attack';
    if (pose === 'attack') { const set = ANIMS.setOf(S.style, kindOf(S.style, S.weapon)), list = [...set.light.map((_, i) => 'light' + i), 'heavy', 'skill'], q = t / 620; clip = list[Math.floor(q) % list.length]; u = Math.min(3, (q % 1) * 3.2); }
    const fs = { ...S, look: worn(S), weapon: kindOf(S.style, S.weapon), anim: styleOf(S.style).anim, flat: true };
    PX.draw(sx, fs, { dir: view.dir, pose, t, clip, u, x: 6, y: 63 - 61 });
    // dust motes
    for (const d of dust) { d.y -= 0.02; if (d.y < 3) d.y = 52; const a = 0.25 + 0.25 * Math.sin(t / 500 + d.p); sx.fillStyle = `rgba(255,230,180,${a})`; sx.fillRect(Math.round(d.x + Math.sin(t / 2000 + d.p) * 2), Math.round(d.y), 1, 1); }
    const v = sx.createRadialGradient(30, 38, 18, 30, 38, 48); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.3)'); sx.fillStyle = v; sx.fillRect(0, 0, SW, SH);
  }
  function circle(x, y, r) { sx.beginPath(); sx.arc(x, y, r, 0, Math.PI * 2); sx.fill(); }
  function ellipse(x, y, rx, ry) { sx.beginPath(); sx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); sx.fill(); }
  const showAttack = () => { view.attackUntil = performance.now() + 2000; };

  // ---------------- nav ----------------
  const nav = $('#nav');
  function navValue(id) {
    switch (id) {
      case 'identity': return S.name || 'Unnamed';
      case 'race': return byId(CC.RACES, S.race).name;
      case 'origin': return byId(CC.ORIGINS, S.origin).name + ' · ' + byId(CC.BACKGROUNDS, S.bg).name;
      case 'profession': return byId(CC.PROFESSIONS, S.prof).name;
      case 'style': return styleOf(S.style).name;
      case 'weapon': return weaponOf(S.weapon).name;
      case 'attributes': { const l = budget() - spent(); return l ? `${l} point${l > 1 ? 's' : ''} left` : 'All points spent'; }
      case 'appearance': return lookOpt('hair', S.look.hair)[1] + ' · ' + lookOpt('clothes', S.look.clothes)[1];
      case 'gift': return byId(CC.GIFTS, S.gift).name;
      case 'finalize': return S.name.trim() ? 'Ready to sail' : 'Name needed';
    }
  }
  function renderNav() {
    nav.innerHTML = '';
    CC.SECTIONS.forEach((sec, i) => {
      const b = el('button', 'nav' + (i === section ? ' on' : '') + ((sec.id === 'finalize' || sec.id === 'identity') && !S.name.trim() ? ' warn' : '') + (sec.id === 'attributes' && budget() - spent() > 0 ? ' warn' : ''));
      b.appendChild(el('span', 'num', i + 1)); b.appendChild(PX.icon(sec.icon, 3));
      const t = el('div'); t.appendChild(el('div', 'lbl', esc(sec.name))); t.appendChild(el('div', 'val', esc(navValue(sec.id)))); b.appendChild(t);
      b.tabIndex = -1; b.onclick = () => go(i); nav.appendChild(b);
    });
  }

  // ---------------- options ----------------
  const body = $('#optbody');
  let focusKey = null;
  function opt(key, html, { sel, off, onPick, info, tip, cls = '' } = {}) {
    const b = el('button', 'opt ' + cls + (sel ? ' sel' : '') + (off ? ' off' : ''));
    b.dataset.key = key; if (tip) b.dataset.tip = tip;
    if (typeof html === 'string') b.innerHTML = html; else b.appendChild(html);
    b.onclick = () => { focusKey = key; onPick && onPick(); };
    const show = () => info && showInfo(info);
    b.addEventListener('mouseenter', show); b.addEventListener('focus', () => { focusKey = key; show(); });
    return b;
  }
  const grp = (t) => el('div', 'grp', esc(t));
  const modsText = (m) => Object.entries(m || {}).filter(([, v]) => v).map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${k.toUpperCase()}`).join(' · ');
  const stars = (n) => '★'.repeat(n) + `<i>${'★'.repeat(5 - n)}</i>`;
  const set = (fn, after) => () => { fn(); enforce(); saveDraft(); refresh(); after && after(); };
  const look = (s = S) => ({ gender: s.gender, body: s.body, age: s.age, race: s.race, look: worn(s), weapon: kindOf(s.style, s.weapon), style: s.style, anim: styleOf(s.style).anim });

  const R = {
    identity() {
      const f = el('div');
      f.appendChild(grp('Name'));
      const inp = el('input', 'field opt'); inp.id = 'nameIn'; inp.maxLength = 18; inp.placeholder = 'Type your pirate\'s name'; inp.value = S.name; inp.dataset.key = 'name';
      inp.addEventListener('input', () => { S.name = inp.value.replace(/[<>]/g, ''); saveDraft(); renderNav(); renderCenter(); });
      inp.addEventListener('focus', () => { focusKey = 'name'; showInfo({ kind: 'Identity', title: 'Name', body: '<p>The name crews, rivals and bounty posters will know you by. You can type up to 18 characters.</p>' }); });
      f.appendChild(inp);
      f.appendChild(grp('Epithet (optional)'));
      const ep = el('input', 'field opt'); ep.id = 'epIn'; ep.maxLength = 22; ep.placeholder = 'e.g. Red Tide, Iron Heel'; ep.value = S.epithet; ep.dataset.key = 'epithet';
      ep.addEventListener('input', () => { S.epithet = ep.value.replace(/[<>"]/g, ''); saveDraft(); renderCenter(); });
      ep.addEventListener('focus', () => { focusKey = 'epithet'; showInfo({ kind: 'Identity', title: 'Epithet', body: '<p>The nickname the newspapers give you. It goes on your wanted poster, in front of your name.</p>' }); });
      f.appendChild(ep);
      for (const [k, label] of [['gender', 'Gender presentation'], ['body', 'Body type'], ['age', 'Age appearance']]) {
        f.appendChild(grp(label)); const row = el('div', 'chips');
        for (const o of CC.IDENTITY[k]) row.appendChild(opt(k + ':' + o.id, `<span class="nm">${esc(o.name)}</span>`, { sel: S[k] === o.id, onPick: set(() => (S[k] = o.id)), info: { kind: 'Identity', title: `${label}: ${o.name}`, body: '<p>This changes how your pirate looks and how some people talk to you. It gives no combat advantage.</p>' } }));
        f.appendChild(row);
      }
      f.appendChild(grp('Dream'));
      for (const d of CC.DREAMS) f.appendChild(opt('dream:' + d.id, `<div><div class="nm">${esc(d.name)}</div></div>`, { sel: S.dream === d.id, onPick: set(() => (S.dream = d.id)), info: { kind: 'Dream', title: d.name, body: `<p>${esc(d.desc)}</p><p>A dream gives no stats. It is the reason you leave port.</p>` } }));
      f.appendChild(el('div', 'note', 'Identity is about who you are, not how strong you are. Stats come from race, origin, style and your attribute points.'));
      return f;
    },
    race() {
      const f = el('div');
      for (const r of CC.RACES) {
        const no = locked(r), sk = skinsOf(r.id), c = el('div'), ic = el('span', 'ic'), th = PX.thumb({ ...look(), race: r.id, weapon: 'unarmed', look: worn({ ...S, look: sk.includes(S.look.skin) && (S.race === r.id || sk[0] < nS && !['lunarian', 'seraphim'].includes(r.id)) ? S.look : { ...S.look, skin: sk[0] } }) }, 'body', 48); if (no) th.style.filter = 'brightness(.25)'; ic.appendChild(th); c.style.display = 'contents';
        c.appendChild(ic); c.appendChild(el('div', null, `<div class="nm">${no ? '🔒 ' : ''}${esc(r.name)}</div><div class="sub">${no ? esc(lockText(r)) : esc(modsText(r.mods) || 'Balanced · +2 free points')}</div>`));
        f.appendChild(opt('race:' + r.id, c, { sel: S.race === r.id, off: no, info: { type: 'race', id: r.id },
          onPick: no ? () => { showInfo({ type: 'race', id: r.id }); toast(`${r.name} is locked. ${lockText(r)}`); } : set(() => { if (S.race !== r.id) { const own = skinsOf(r.id); if (own[0] >= nS || ['lunarian', 'seraphim'].includes(r.id) || S.look.skin >= nS) S.look.skin = own[0] >= nS || own[0] === 5 ? own[0] : 1; } S.race = r.id; }) }));
      }
      return f;
    },
    origin() {
      const f = el('div'); f.appendChild(grp('Homeland'));
      for (const o of CC.ORIGINS) f.appendChild(opt('origin:' + o.id, `<div><div class="nm">${esc(o.name)}</div><div class="sub">${esc(modsText(o.mods))}</div></div>`, { sel: S.origin === o.id, onPick: set(() => (S.origin = o.id)), info: { type: 'origin', id: o.id } }));
      f.appendChild(grp('Background'));
      for (const o of CC.BACKGROUNDS) f.appendChild(opt('bg:' + o.id, `<div><div class="nm">${esc(o.name)}</div><div class="sub">${esc(modsText(o.mods))} · ${esc(o.items.join(', '))}</div></div>`, { sel: S.bg === o.id, onPick: set(() => (S.bg = o.id)), info: { type: 'bg', id: o.id } }));
      return f;
    },
    profession() {
      const f = el('div');
      for (const o of CC.PROFESSIONS) f.appendChild(opt('prof:' + o.id, `<div><div class="nm">${esc(o.name)}</div><div class="sub">${esc(o.passive.split(':')[0])} · ${esc(o.item)}</div></div>`, { sel: S.prof === o.id, onPick: set(() => (S.prof = o.id)), info: { type: 'prof', id: o.id } }));
      f.appendChild(el('div', 'note', 'Professions give utility and story options. They never lock your fighting style.'));
      return f;
    },
    style() {
      const f = el('div');
      for (const g of CC.STYLE_GROUPS) {
        f.appendChild(grp(g.name));
        for (const st of g.styles) {
          const ok = styleAllowed(st);
          f.appendChild(opt('style:' + st.id, `<div style="flex:1"><div class="nm">${esc(st.name)}</div><div class="sub">${ok ? esc(st.weapons.map((w) => weaponOf(w).name).join(' / ')) : '🔒 ' + esc(st.req.text)}</div></div><span class="stars" title="Difficulty">${stars(st.diff)}</span>`,
            { sel: S.style === st.id, off: !ok, info: { type: 'style', id: st.id }, onPick: ok ? set(() => (S.style = st.id), showAttack) : () => toast(st.req.text) }));
        }
      }
      return f;
    },
    weapon() {
      const f = el('div'); const st = styleOf(S.style);
      f.appendChild(el('div', 'note', `Your style <b style="color:var(--gold)">${esc(st.name)}</b> can start with: ${esc(st.weapons.map((w) => weaponOf(w).name).join(', '))}.`));
      for (const w of CC.WEAPONS) {
        const ok = st.weapons.includes(w.id);
        const c = el('div'); c.style.display = 'contents'; const ic = el('span', 'ic'); ic.appendChild(PX.weaponIcon(w.kind, 2)); c.appendChild(ic);
        c.appendChild(el('div', null, `<div class="nm">${esc(w.name)}</div><div class="sub">${ok ? `${esc(w.type)} · ${w.dmg} dmg · ${esc(w.speed)}` : '✕ Needs ' + esc(stylesFor(w.id))}</div>`));
        f.appendChild(opt('weapon:' + w.id, c, { sel: S.weapon === w.id, off: !ok, info: { type: 'weapon', id: w.id }, onPick: ok ? set(() => (S.weapon = w.id), showAttack) : () => toast(`${w.name} needs a different fighting style: ${stylesFor(w.id)}.`) }));
      }
      return f;
    },
    attributes() {
      const f = el('div'), b = baseAttrs(), A = attrs(), left = budget() - spent();
      f.appendChild(el('div', 'pts', `<span>Level <b>1</b></span><span>Points left <b>${left}</b> / ${budget()}</span>`));
      for (const a of CC.ATTRS) {
        const row = el('div', 'arow'); row.style.width = '100%';
        row.appendChild(PX.icon(a.icon, 4));
        row.appendChild(el('div', null, `<div class="nm">${a.name}</div><div class="sub">base ${b[a.id]}${S.alloc[a.id] ? ` + ${S.alloc[a.id]}` : ''}</div>`));
        const minus = el('button', 'pm', '−'), plus = el('button', 'pm', '+');
        minus.tabIndex = -1; plus.tabIndex = -1;
        minus.disabled = S.alloc[a.id] <= 0; plus.disabled = left <= 0 || A[a.id] >= CC.ATTR_CAP;
        minus.onclick = (e) => { e.stopPropagation(); adjust(a.id, -1); }; plus.onclick = (e) => { e.stopPropagation(); adjust(a.id, 1); };
        row.appendChild(minus); row.appendChild(el('div', 'v', A[a.id])); row.appendChild(plus);
        const o = opt('attr:' + a.id, row, { info: { type: 'attr', id: a.id }, tip: a.tip, onPick: () => adjust(a.id, 1) });
        o.dataset.attr = a.id; f.appendChild(o);
      }
      const row = el('div', 'chips'); row.style.marginTop = '10px';
      row.appendChild(opt('attr:clear', '<span class="nm">Clear points</span>', { onPick: set(() => { for (const k in S.alloc) S.alloc[k] = 0; }), info: { kind: 'Attributes', title: 'Clear points', body: '<p>Take back every point you placed.</p>' } }));
      row.appendChild(opt('attr:auto', '<span class="nm">Suggest for my weapon</span>', { onPick: set(autoAssign), info: { kind: 'Attributes', title: 'Suggest', body: '<p>Spends your free points on the attributes your weapon scales with, plus Vitality and Endurance.</p>' } }));
      f.appendChild(row);
      f.appendChild(el('div', 'note', '←/→ on a row (or the − / + buttons) moves points. Race, homeland, background and fighting style set your base values.'));
      return f;
    },
    appearance() {
      const f = el('div');
      const tabs = [['skin', 'Skin'], ['hair', 'Hairstyle'], ['hairColor', 'Hair Color'], ['eye', 'Eyes'], ['face', 'Face'], ['scar', 'Scars'], ['tattoo', 'Tattoos'], ['beard', 'Facial Hair'], ['clothes', 'Clothing'], ['clothColor', 'Cloth Color'], ['acc', 'Accessory']];
      const row = el('div', 'chips');
      for (const [k, n] of tabs) row.appendChild(opt('lt:' + k, `<span class="nm" style="font-size:17px">${n}</span>`, { sel: lookTab === k, onPick: () => { lookTab = k; focusKey = 'lt:' + k; renderOpts(false); }, info: { kind: 'Appearance', title: n, body: '<p>Appearance only: no effect on stats. Pick a category, then a style below.</p>' } }));
      f.appendChild(row);
      f.appendChild(grp(tabs.find((x) => x[0] === lookTab)[1]));
      const colorCats = { skin: ALL_SKIN, hairColor: CC.LOOK.hairColor, eye: CC.LOOK.eyeColor, clothColor: CC.LOOK.clothColor };
      if (colorCats[lookTab]) {
        const sw = el('div', 'sw');
        colorCats[lookTab].forEach((c, i) => { if (lookTab === 'skin' && !skinsOf(S.race).includes(i)) return; const o = opt('lk:' + lookTab + ':' + i, '', { sel: S.look[lookTab] === i, onPick: set(() => (S.look[lookTab] = i)), info: { kind: 'Appearance', title: 'Color ' + (i + 1), body: i >= 7 && lookTab === 'skin' ? `<p>${i >= nS + nT ? 'Oni' : 'Fish-Man'} tones.</p>` : '<p>Appearance only.</p>' } }); o.style.background = c; sw.appendChild(o); });
        f.appendChild(sw);
        // live preview strip
        const g = el('div', 'grid'); g.style.marginTop = '12px';
        for (const crop of ['head', 'body']) { const c = el('div', 'opt'); c.style.pointerEvents = 'none'; c.appendChild(PX.thumb(look(), crop, 80)); g.appendChild(c); }
        f.appendChild(g);
      } else {
        const g = el('div', 'grid');
        const headCats = ['hair', 'face', 'scar', 'beard', 'acc'];
        for (const o of CC.LOOK[lookTab]) {
          const lk = { ...S.look, [lookTab]: o[0] };
          const c = el('div'); c.style.display = 'contents';
          c.appendChild(PX.thumb({ ...look(), look: worn({ ...S, look: lk }) }, headCats.includes(lookTab) || (lookTab === 'tattoo' && o[0] === 'face') ? 'head' : 'body', 80));
          c.appendChild(el('div', 'nm', esc(o[1])));
          g.appendChild(opt('lk:' + lookTab + ':' + o[0], c, { sel: S.look[lookTab] === o[0], onPick: set(() => (S.look[lookTab] = o[0])),
            info: lookTab === 'clothes' ? { kind: 'Clothing', title: o[1], body: `<p>Your starting clothes. Light protection only.</p><table><tr><td>Weight</td><td>${o[2]}</td></tr><tr><td>Defense</td><td>+${o[3]}</td></tr><tr><td>Poise</td><td>+${o[4]}</td></tr></table>` } : { kind: 'Appearance', title: o[1], body: '<p>Appearance only: no effect on stats.</p>' } }));
        }
        f.appendChild(g);
      }
      const br = el('div', 'chips'); br.style.marginTop = '14px';
      br.appendChild(opt('lk:rand', '<span class="nm">🎲 Randomize look</span>', { onPick: set(randomLook), info: { kind: 'Appearance', title: 'Randomize look', body: '<p>Rolls a random appearance. Your stats and choices stay the same.</p>' } }));
      br.appendChild(opt('lk:reset', '<span class="nm">Reset look</span>', { onPick: set(() => (S.look = DEFAULT().look)), info: { kind: 'Appearance', title: 'Reset look', body: '<p>Back to the default appearance.</p>' } }));
      f.appendChild(br);
      return f;
    },
    gift() {
      const f = el('div');
      for (const g of CC.GIFTS) {
        const c = el('div'); c.style.display = 'contents'; const ic = el('span', 'ic'); ic.appendChild(PX.icon(g.icon, 4)); c.appendChild(ic);
        c.appendChild(el('div', null, `<div class="nm">${esc(g.name)}</div><div class="sub">${esc(g.effect)}</div>`));
        f.appendChild(opt('gift:' + g.id, c, { sel: S.gift === g.id, onPick: set(() => (S.gift = g.id)), info: { type: 'gift', id: g.id } }));
      }
      return f;
    },
    finalize() {
      const f = el('div'), A = attrs();
      const row = (k, v, cls = '') => el('div', 'sumrow ' + cls, `<span>${k}</span><b>${v}</b>`);
      f.appendChild(row('Name', S.name.trim() ? esc(S.name) : '<span style="color:var(--bad)">Missing</span>'));
      if (S.epithet.trim()) f.appendChild(row('Epithet', '“' + esc(S.epithet.trim()) + '”'));
      f.appendChild(row('Dream', esc((byId(CC.DREAMS, S.dream) || CC.DREAMS[0]).name)));
      f.appendChild(row('Look', esc([byId(CC.IDENTITY.gender, S.gender).name, byId(CC.IDENTITY.body, S.body).name, byId(CC.IDENTITY.age, S.age).name].join(' · '))));
      f.appendChild(row('Species', esc(byId(CC.RACES, S.race).name)));
      f.appendChild(row('Origin', esc(byId(CC.ORIGINS, S.origin).name)));
      f.appendChild(row('Background', esc(byId(CC.BACKGROUNDS, S.bg).name)));
      f.appendChild(row('Profession', esc(byId(CC.PROFESSIONS, S.prof).name)));
      f.appendChild(row('Fighting style', esc(styleOf(S.style).name)));
      f.appendChild(row('Starting weapon', esc(weaponOf(S.weapon).name)));
      f.appendChild(row('Attributes', CC.ATTRS.map((a) => `${a.short} ${A[a.id]}`).join(' · ')));
      f.appendChild(row('Equipment', esc(startingItems().slice(0, 4).join(', ') + (startingItems().length > 4 ? '…' : ''))));
      f.appendChild(row('Starting gift', esc(byId(CC.GIFTS, S.gift).name)));
      f.appendChild(row('Devil Fruit', 'None yet', 'na'));
      f.appendChild(row('Haki', A.wil >= 15 ? 'Observation · Armament' : A.wil >= 12 ? 'Observation' : 'Not awakened', 'na'));
      if (budget() - spent() > 0) f.appendChild(el('div', 'note', `<span style="color:var(--bad)">You still have ${budget() - spent()} attribute point(s) to spend.</span> You can begin anyway.`));
      const b = opt('begin', 'Begin your journey', { cls: 'btn gold bigbegin', onPick: beginAsk, info: { kind: 'Finalize', title: 'Begin your journey', body: '<p>Locks in your pirate and sets sail. You can\'t change these choices afterwards.</p>' } });
      b.style.justifyContent = 'center'; f.appendChild(b);
      return f;
    },
  };
  function stylesFor(wid) { return STYLES.filter((s) => s.weapons.includes(wid)).map((s) => s.name).join(', '); }

  function renderOpts(anim = true) {
    const sec = CC.SECTIONS[section];
    $('#sectitle').textContent = sec.name;
    const top = body.scrollTop;
    body.innerHTML = ''; body.appendChild(R[sec.id]());
    if (anim) { body.classList.remove('enter'); void body.offsetWidth; body.classList.add('enter'); body.scrollTop = 0; } else body.scrollTop = top;
    // restore focus
    let f = focusKey && [...body.querySelectorAll('.opt')].find((e) => e.dataset.key === focusKey);
    if (!f) f = body.querySelector('.opt.sel') || body.querySelector('.opt');
    if (f) { f.focus({ preventScroll: !anim }); if (anim) f.scrollIntoView({ block: 'nearest' }); }
    if (!f || !focusKey) defaultInfo();
  }

  // ---------------- info panel ----------------
  const info = $('#info');
  function defaultInfo() {
    const id = CC.SECTIONS[section].id;
    const m = { race: { type: 'race', id: S.race }, origin: { type: 'bg', id: S.bg }, profession: { type: 'prof', id: S.prof }, style: { type: 'style', id: S.style }, weapon: { type: 'weapon', id: S.weapon }, gift: { type: 'gift', id: S.gift }, attributes: { type: 'attr', id: 'vit' } }[id];
    showInfo(m || { kind: CC.SECTIONS[section].name, title: CC.SECTIONS[section].name, body: '<p>Make your choices on the left. Everything updates instantly.</p>' });
  }
  function pc(pros = [], cons = []) { return `<div class="pc"><div>${pros.map((p) => `<div class="pro">${esc(p)}</div>`).join('')}</div><div>${cons.map((p) => `<div class="con">${esc(p)}</div>`).join('')}</div></div>`; }
  function chips(m) { const e = Object.entries(m || {}).filter(([, v]) => v); return e.length ? `<div class="chipz">${e.map(([k, v]) => `<span class="${v > 0 ? 'up' : 'dn'}">${v > 0 ? '+' : ''}${v} ${k.toUpperCase()}</span>`).join('')}</div>` : ''; }
  function showInfo(x) {
    let kind = x.kind, title = x.title, h = x.body || '', icon = null;
    if (x.type === 'race') { const r = byId(CC.RACES, x.id); kind = 'Race'; title = r.name; h = `<p>${esc(r.desc)}</p>${chips(r.mods)}${r.bonusPoints ? `<div class="chipz"><span class="up">+${r.bonusPoints} free points</span></div>` : ''}<p><b>Trait.</b> ${esc(r.trait)}</p>${pc(r.pros, r.cons)}${r.unlock ? `<p style="color:${locked(r) ? '#8a2a1a' : '#2a6a2a'}"><b>${locked(r) ? 'Locked.' : 'Unlocked.'}</b> ${esc(lockText(r))}</p>` : ''}`; icon = PX.thumb({ ...look(), race: r.id, look: worn({ ...S, look: { ...S.look, skin: S.race === r.id ? S.look.skin : skinsOf(r.id)[0] === 0 ? Math.min(S.look.skin, nS - 1) : skinsOf(r.id)[0] } }) }, 'body', 96); }
    if (x.type === 'origin') { const o = byId(CC.ORIGINS, x.id); kind = 'Homeland'; title = o.name; h = `<p>${esc(o.desc)}</p>${chips(o.mods)}<p><b>Perk.</b> ${esc(o.perk)}</p>`; }
    if (x.type === 'bg') { const o = byId(CC.BACKGROUNDS, x.id); kind = 'Background'; title = o.name; h = `<p>${esc(o.desc)}</p>${chips(o.mods)}<p><b>Starts with.</b> ${esc(o.items.join(', '))}</p><p><b>In the world.</b> ${esc(o.note)}</p>`; }
    if (x.type === 'prof') { const o = byId(CC.PROFESSIONS, x.id); kind = 'Profession'; title = o.name; h = `<p>${esc(o.desc)}</p><p><b>Passive.</b> ${esc(o.passive)}</p><p><b>Starts with.</b> ${esc(o.item)}</p>`; }
    if (x.type === 'style') {
      const s = styleOf(x.id); kind = s.group; title = s.name;
      h = `<p>${esc(s.desc)}</p><table><tr><td>Difficulty</td><td class="stars" style="color:#7a5a1a">${stars(s.diff)}</td></tr><tr><td>Stamina use</td><td>${s.stam < 15 ? 'Low' : s.stam < 21 ? 'Medium' : s.stam < 27 ? 'High' : 'Very high'} (${s.stam})</td></tr><tr><td>Weapons</td><td>${esc(s.weapons.map((w) => weaponOf(w).name).join(', '))}</td></tr><tr><td>Techniques</td><td>${esc(s.skills.join(', '))}</td></tr></table>${chips(s.mods)}${pc(s.pros, s.cons)}${s.req ? `<p style="color:#8a2a1a">${esc(s.req.text)}</p>` : ''}`;
    }
    if (x.type === 'weapon') {
      const w = weaponOf(x.id); kind = 'Starting weapon'; title = w.name; icon = PX.weaponIcon(w.kind, 4); const ok = styleOf(S.style).weapons.includes(w.id);
      h = `<p>${esc(w.desc)}</p><table><tr><td>Attack type</td><td>${esc(w.type)}</td></tr><tr><td>Damage</td><td>${w.dmg}${w.id === 'daggers' ? ' ×2' : ''}</td></tr><tr><td>Attack speed</td><td>${esc(w.speed)}</td></tr><tr><td>Stamina per attack</td><td>${w.stam}</td></tr><tr><td>Weight</td><td>${w.weight}</td></tr><tr><td>Scaling</td><td>${Object.entries(w.scale).map(([k, g]) => `${k.toUpperCase()} ${g}`).join(' · ')}</td></tr></table>${ok ? '' : `<p style="color:#8a2a1a">Not usable with ${esc(styleOf(S.style).name)}. Fits: ${esc(stylesFor(w.id))}.</p>`}`;
    }
    if (x.type === 'attr') { const a = CC.ATTRS.find((q) => q.id === x.id); kind = 'Attribute'; title = a.name; icon = PX.icon(a.icon, 6); h = `<p>${esc(a.tip)}</p><table><tr><td>Base</td><td>${baseAttrs()[a.id]}</td></tr><tr><td>Your points</td><td>+${S.alloc[a.id]}</td></tr><tr><td>Total</td><td>${attrs()[a.id]}</td></tr><tr><td>Cap at creation</td><td>${CC.ATTR_CAP}</td></tr></table>`; }
    if (x.type === 'gift') { const g = byId(CC.GIFTS, x.id); kind = 'Starting gift'; title = g.name; icon = PX.icon(g.icon, 6); h = `<p>${esc(g.desc)}</p><p><b>Effect.</b> ${esc(g.effect)}</p><p style="font-size:16px;color:#6a4a2a">A small help, nothing more. Weight ${g.weight}.</p>`; }
    info.innerHTML = `<div class="kind">${esc(kind)}</div><h3>${esc(title)}</h3>${h}`;
    if (icon) { icon.classList.add('wicon'); info.insertBefore(icon, info.children[1]); }
  }

  // ---------------- stats panel ----------------
  const stats = $('#stats'); let prev = null;
  function renderStats() {
    const A = attrs(), d = derived();
    const now = { ...A, hp: d.hp, stamina: d.stamina, atk: d.atk, def: d.def, poise: d.poise, load: d.load };
    const cell = (k, label, v, tip) => `<div data-s="${k}" data-tip="${esc(tip)}"><span>${label}</span><b>${v}</b></div>`;
    stats.innerHTML = `<div class="lvl"><span>Level <b>1</b></span><span style="color:var(--dim);font-size:17px">${esc(byId(CC.RACES, S.race).name)} · ${esc(styleOf(S.style).name)}</span></div>
      <div class="attrs">${CC.ATTRS.map((a) => `<div data-s="${a.id}" data-tip="${esc(a.name + ': ' + a.tip)}"><span class="ic-${a.icon}"></span><b>${A[a.id]}</b><small>${a.short}</small></div>`).join('')}</div>
      <div class="statgrid">
        ${cell('hp', 'HP', d.hp, 'Health. Grows with Vitality.')}
        ${cell('stamina', 'Stamina', d.stamina, 'Spent on attacks, dodges and blocks. Grows with Endurance.')}
        ${cell('atk', 'Phys. Attack', d.atk + (S.weapon === 'daggers' ? ' ×2' : ''), 'Weapon damage plus attribute scaling.')}
        ${cell('def', 'Defense', d.def, 'Reduces physical damage. Vitality, Strength, clothing.')}
        ${cell('poise', 'Poise', d.poise, 'How hard it is to stagger you mid-attack.')}
        ${cell('cost', 'Stamina / hit', d.cost, 'Average stamina per attack for your style and weapon.')}
        ${cell('regen', 'Stamina regen', d.regen + '/s', 'Stamina recovered per second. Endurance.')}
        ${cell('scale', 'Scaling', Object.entries(d.scale).map(([k, g]) => k.toUpperCase() + ' ' + g).join(' '), 'Which attributes boost your weapon. S best, E worst.')}
        <div data-s="load" style="grid-column:1/3;flex-direction:column" data-tip="Total gear weight. Above 70% you roll slower, above 100% you can barely move."><div style="display:flex;justify-content:space-between"><span>Equip load (${d.roll})</span><b>${d.load} / ${d.maxLoad}</b></div><div class="loadbar"><i style="width:${Math.min(100, d.pct)}%;background:${d.pct < 30 ? 'var(--good)' : d.pct < 70 ? 'var(--gold)' : 'var(--bad)'}"></i></div></div>
      </div>
      <div class="locked"><div data-tip="Devil Fruits are found, not chosen. One is hidden on the island. Eat it to gain its power — and never swim again."><b>Devil Fruit</b>None yet</div><div data-tip="Haki awakens with Willpower: Observation at 12, Armament at 15, the Haki of the Supreme King at 22. Your potential: ${'★'.repeat(d.pot)}${'☆'.repeat(5 - d.pot)}"><b>Haki</b>${A.wil >= 15 ? 'Armament' : A.wil >= 12 ? 'Observation' : 'Not awakened'}</div></div>`;
    stats.querySelectorAll('.attrs [data-s]').forEach((e, i) => e.prepend(PX.icon(CC.ATTRS[i].icon, 3)));
    if (prev) for (const k in now) {
      const a = parseFloat(now[k]), b = parseFloat(prev[k]);
      if (a !== b) { const e = stats.querySelector(`[data-s="${k}"]`); if (e) { e.classList.add(a > b ? 'flashup' : 'flashdn'); setTimeout(() => e.classList.remove('flashup', 'flashdn'), 700); } }
    }
    prev = now;
  }

  function renderCenter() {
    const n = $('#pname'); n.textContent = S.name.trim() || 'Unknown Pirate'; n.classList.toggle('empty', !S.name.trim());
    $('#ptitle').textContent = `${styleOf(S.style).name} · ${weaponOf(S.weapon).name}`;
    $('#poseB').textContent = 'Pose: ' + view.pose[0].toUpperCase() + view.pose.slice(1);
  }
  function refresh() { renderNav(); renderOpts(false); renderStats(); renderCenter(); }

  // ---------------- actions ----------------
  function go(i) { section = (i + CC.SECTIONS.length) % CC.SECTIONS.length; focusKey = null; renderNav(); renderOpts(true); defaultInfo(); }
  function adjust(id, d) {
    const A = attrs(), left = budget() - spent();
    if (d > 0 && (left <= 0 || A[id] >= CC.ATTR_CAP)) return toast(left <= 0 ? 'No points left.' : 'That attribute is at its creation cap.');
    if (d < 0 && S.alloc[id] <= 0) return;
    S.alloc[id] += d; focusKey = 'attr:' + id; saveDraft(); refresh(); showInfo({ type: 'attr', id });
  }
  function autoAssign() {
    for (const k in S.alloc) S.alloc[k] = 0;
    const w = weaponOf(S.weapon); const order = Object.entries(w.scale).sort((a, b) => GRADE[b[1]] - GRADE[a[1]]).map((x) => x[0]);
    const plan = [...order, 'vit', ...order, 'end', 'vit', ...order, 'end', 'vit', 'wil'];
    const b = baseAttrs(); let i = 0;
    while (spent() < budget() && i < 200) { const k = plan[i % plan.length]; if (b[k] + S.alloc[k] < CC.ATTR_CAP) S.alloc[k]++; i++; }
  }
  function randomLook() {
    const L = CC.LOOK;
    S.look = { skin: pick(skinsOf(S.race)), hair: pick(L.hair)[0], hairColor: Math.floor(Math.random() * L.hairColor.length), eye: Math.floor(Math.random() * L.eyeColor.length),
      face: pick(L.face)[0], scar: Math.random() < 0.5 ? 'none' : pick(L.scar)[0], tattoo: Math.random() < 0.6 ? 'none' : pick(L.tattoo)[0], beard: S.gender === 'fem' || S.age === 'young' ? 'none' : pick(L.beard)[0], clothes: pick(L.clothes)[0], clothColor: Math.floor(Math.random() * L.clothColor.length), acc: pick(L.acc)[0] };
  }
  function randomize() {
    const keepName = S.name.trim();
    S.name = keepName || pick(CC.NAMES);
    S.dream = pick(CC.DREAMS).id; S.gender = pick(CC.IDENTITY.gender).id; S.body = pick(CC.IDENTITY.body).id; S.age = pick(CC.IDENTITY.age).id;
    S.race = pick(CC.RACES.filter((r) => !locked(r))).id; S.origin = pick(CC.ORIGINS).id; S.bg = pick(CC.BACKGROUNDS).id; S.prof = pick(CC.PROFESSIONS).id;
    S.style = pick(STYLES.filter(styleAllowed)).id; S.weapon = pick(styleOf(S.style).weapons); S.gift = pick(CC.GIFTS).id;
    randomLook(); enforce(); autoAssign(); saveDraft(); refresh(); showAttack(); toast('A new stranger washes ashore.');
  }
  function resetAll() { S = DEFAULT(); saveDraft(); section = 0; focusKey = null; prev = null; refresh(); renderOpts(true); defaultInfo(); toast('Everything reset.'); }

  function startingItems() {
    const it = [...Array(bladesOf(styleOf(S.style), weaponOf(S.weapon))).fill(weaponOf(S.weapon).name), lookOpt('clothes', S.look.clothes)[1], ...byId(CC.BACKGROUNDS, S.bg).items, byId(CC.PROFESSIONS, S.prof).item];
    if (S.gift !== 'none') it.push(byId(CC.GIFTS, S.gift).name);
    return it.filter((x) => x !== 'Unarmed');
  }

  // ---------------- modal / toast / tooltip ----------------
  const modal = $('#modal');
  let modalKeys = null;
  function ask(title, text, buttons) {
    $('#mt').textContent = title; $('#mp').innerHTML = text; const r = $('#mr'); r.innerHTML = '';
    buttons.forEach(([label, fn, gold]) => { const b = el('button', 'btn' + (gold ? ' gold' : ''), esc(label)); b.onclick = () => { closeModal(); fn && fn(); }; r.appendChild(b); });
    modal.classList.add('on'); modalKeys = buttons; setTimeout(() => r.lastChild.focus(), 30);
  }
  function closeModal() { modal.classList.remove('on'); modalKeys = null; }
  let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }

  const tip = $('#tip'), stage = $('#stage');
  let scale = 1;
  document.addEventListener('mouseover', (e) => {
    const t = e.target.closest('[data-tip]'); if (!t) { tip.classList.remove('on'); return; }
    placeTip(t);
  });
  document.addEventListener('focusin', (e) => { const t = e.target.closest('[data-tip]'); if (t) placeTip(t); else tip.classList.remove('on'); });
  function placeTip(t) {
    tip.textContent = t.dataset.tip;
    const sr = stage.getBoundingClientRect(), r = t.getBoundingClientRect();
    let x = (r.left - sr.left) / scale, y = (r.bottom - sr.top) / scale + 8;
    if (t.closest('#opts')) { x = 690; y = (r.top - sr.top) / scale; }
    tip.classList.add('on');
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    if (x + tw > 1900) x = 1900 - tw; if (y + th > 1070) y = (r.top - sr.top) / scale - th - 8;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }

  // ---------------- begin ----------------
  function beginAsk() {
    if (!S.name.trim()) { toast('Your pirate needs a name first.'); go(0); setTimeout(() => $('#nameIn') && $('#nameIn').focus(), 50); return; }
    const left = budget() - spent();
    let other = false; try { other = !!localStorage.getItem('mds.player'); } catch (e) {}
    ask('Set sail?', `<b>${esc(S.name)}</b>, ${esc(byId(CC.RACES, S.race).name)} ${esc(styleOf(S.style).name)} from the ${esc(byId(CC.ORIGINS, S.origin).name)}.<br>Once you leave port these choices are <b>permanent</b>.${left ? `<br><span style="color:var(--bad)">${left} attribute point(s) are still unspent and will be lost.</span>` : ''}${other ? '<br>Your earlier pirate\'s progress is kept in this browser, but there is no way to switch back to them yet.' : ''}`,
      [['Not yet', null], ['Begin your journey', begin, true]]);
  }
  function buildPlayer() {
    const A = attrs(), d = derived(), st = styleOf(S.style), r = byId(CC.RACES, S.race), pr = byId(CC.PROFESSIONS, S.prof);
    return {
      version: 2, created: new Date().toISOString(), name: S.name.trim(), epithet: S.epithet.trim(), dream: S.dream,
      identity: { gender: S.gender, body: S.body, age: S.age }, race: S.race, origin: S.origin, background: S.bg, profession: S.prof,
      style: S.style, look: { ...S.look }, level: 1, xp: 0, bounty: 0,
      coin: CC.START_COIN + (S.bg === 'merch' ? 300 : 0),
      attributes: A, derived: { hp: d.hp, maxHp: d.hp, stamina: d.stamina, maxStamina: d.stamina, attack: d.atk, defense: d.def, poise: d.poise, maxLoad: d.maxLoad, regen: d.regen },
      equipment: { weapon: S.weapon, body: S.look.clothes, gift: S.gift === 'none' ? null : S.gift },
      inventory: startingItems(),
      abilities: [...st.skills.map((n) => ({ type: 'technique', name: n, style: st.id })), { type: 'trait', name: r.trait.split(':')[0], text: r.trait }, { type: 'passive', name: pr.passive.split(':')[0], text: pr.passive }],
      animations: st.anim, seaFruit: null, willAura: { awakened: false, potential: d.pot },
    };
  }
  function begin() {
    const p = buildPlayer();
    try {
      localStorage.setItem('mds.player', JSON.stringify(p));
      const ros = JSON.parse(localStorage.getItem(ROSTER) || '[]'); ros.push(p); localStorage.setItem(ROSTER, JSON.stringify(ros.slice(-12)));
      localStorage.removeItem(DRAFT);
    } catch (e) {}
    window.__player = p;
    const j = $('#journey'); j.innerHTML = '';
    j.appendChild(el('h1', null, (p.epithet ? '“' + esc(p.epithet) + '” ' : '') + esc(p.name)));
    j.appendChild(el('p', null, `<b style="color:var(--gold)">Dream: ${esc(byId(CC.DREAMS, p.dream).name)}</b>`));
    j.appendChild(el('p', null, `A ${esc(byId(CC.RACES, p.race).name.toLowerCase())} ${esc(byId(CC.PROFESSIONS, p.profession).name.toLowerCase())} from the ${esc(byId(CC.ORIGINS, p.origin).name)}, carrying ${p.equipment.weapon === 'unarmed' ? 'nothing but their fists' : bladesOf(styleOf(p.style), weaponOf(p.equipment.weapon)) > 1 ? ['', '', 'two katanas', 'three katanas'][styleOf(p.style).blades] : 'a ' + esc(weaponOf(p.equipment.weapon).name)} and little else.`));
    const cv = el('canvas'); cv.width = 140; cv.height = 92; j.appendChild(cv);
    j.appendChild(el('p', null, 'Bounty: ฿0. Not for long.<br><span style="color:var(--dim)">Your pirate is saved in this browser. Your first stop is Dawn Island: the Marines are there, and so is a Devil Fruit.</span>'));
    const row = el('div', 'row');
    const again = el('button', 'btn', 'Create another pirate'); again.onclick = () => { j.classList.remove('on'); journeyAnim = null; resetAll(); };
    const play = el('button', 'btn gold', 'Land on Dawn Island ▶'); play.onclick = () => { location.href = 'game.html'; };
    row.appendChild(play); row.appendChild(again); j.appendChild(row);
    j.classList.add('on'); setTimeout(() => play.focus(), 50);
    const jx = cv.getContext('2d'); jx.imageSmoothingEnabled = false;
    const fs = { ...p, look: worn({ style: p.style, weapon: p.equipment.weapon, look: p.look }), gender: p.identity.gender, body: p.identity.body, age: p.identity.age, weapon: kindOf(p.style, p.equipment.weapon), anim: p.animations };
    journeyAnim = (t) => {
      jx.fillStyle = '#7cc8ec'; jx.fillRect(0, 0, 140, 92); jx.fillStyle = '#e8e4c8'; jx.fillRect(90, 8, 4, 4);
      jx.fillStyle = '#1f7fbe'; jx.fillRect(0, 78, 140, 14);
      for (let i = 0; i < 30; i++) { jx.fillStyle = i % 2 ? '#54b8e2' : '#1c6fb0'; jx.fillRect(((i * 13 + t / 40) % 148) - 4, 80 + (i % 4) * 3, 3, 1); }
      const x = ((t / 30) % 180) - 40;
      jx.fillStyle = '#4a3420'; jx.fillRect(0, 76, 140, 3);
      PX.draw(jx, fs, { dir: 1, pose: 'walk', t, x: Math.round(x), y: 76 - 61, s: 1 });
    };
    renderSaved();
  }
  let journeyAnim = null;
  function renderSaved() {
    try { const ros = JSON.parse(localStorage.getItem(ROSTER) || '[]'); $('#saved').innerHTML = ros.length ? `Saved: ${esc(ros.map((r) => r.name).slice(-3).join(', '))} · <a href="game.html" style="color:var(--gold)">Dawn Island ▶</a>` : ''; } catch (e) {}
  }

  // ---------------- input: keyboard + controller ----------------
  function focusables() { return [...body.querySelectorAll('.opt')].filter((e) => e.offsetParent); }
  function moveFocus(dx, dy) {
    const list = focusables(); if (!list.length) return;
    const cur = document.activeElement && list.includes(document.activeElement) ? document.activeElement : null;
    if (!cur) { (body.querySelector('.opt.sel') || list[0]).focus(); return; }
    const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let best = null, bd = Infinity;
    for (const e of list) {
      if (e === cur) continue; const q = e.getBoundingClientRect(), ex = q.left + q.width / 2, ey = q.top + q.height / 2;
      const px = (ex - cx) * dx + (ey - cy) * dy; if (px <= 2) continue;
      const perp = Math.abs(dx ? ey - cy : ex - cx); const dd = px + perp * 2.5;
      if (dd < bd) { bd = dd; best = e; }
    }
    if (!best && dy) { best = dy > 0 ? list[0] : list[list.length - 1]; }
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); }
  }
  function onAction(a) {
    if (journeyAnim) { if (a === 'ok') document.activeElement && document.activeElement.click(); return; }
    if (modalKeys) {
      if (a === 'back') closeModal();
      else if (a === 'left' || a === 'right') { const bs = [...$('#mr').children]; const i = bs.indexOf(document.activeElement); bs[(i + (a === 'right' ? 1 : bs.length - 1)) % bs.length].focus(); }
      else if (a === 'ok') document.activeElement && document.activeElement.click();
      return;
    }
    const act = document.activeElement;
    switch (a) {
      case 'up': moveFocus(0, -1); break;
      case 'down': moveFocus(0, 1); break;
      case 'left': case 'right': {
        if (act && act.dataset && act.dataset.attr) { adjust(act.dataset.attr, a === 'right' ? 1 : -1); break; }
        moveFocus(a === 'right' ? 1 : -1, 0); break;
      }
      case 'ok': if (act && act.classList.contains('opt')) act.click(); else moveFocus(0, 1); break;
      case 'back': if (section > 0) go(section - 1); break;
      case 'prev': go(section - 1); break;
      case 'next': go(section + 1); break;
      case 'rand': randomize(); break;
      case 'rotate': view.dir = (view.dir + 1) % 4; break;
      case 'pose': view.pose = POSES[(POSES.indexOf(view.pose) + 1) % POSES.length]; renderCenter(); break;
      case 'begin': if (CC.SECTIONS[section].id === 'finalize') beginAsk(); else go(CC.SECTIONS.length - 1); break;
      case 'reset': ask('Reset everything?', 'All choices, points and appearance go back to the start.', [['Cancel', null], ['Reset', resetAll, true]]); break;
    }
  }
  document.addEventListener('keydown', (e) => {
    const typing = e.target && e.target.tagName === 'INPUT';
    const k = e.key;
    if (typing) {
      if (k === 'Enter' || k === 'ArrowDown') { e.preventDefault(); moveFocus(0, 1); }
      else if (k === 'Escape') e.target.blur();
      return;
    }
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', ' ': 'ok', Escape: 'back', Backspace: 'back', q: 'prev', Q: 'prev', PageUp: 'prev', e: 'next', E: 'next', PageDown: 'next', Tab: e.shiftKey ? 'prev' : 'next', r: 'rand', R: 'rand', x: 'rotate', X: 'rotate', p: 'pose', P: 'pose', f: 'begin', F: 'begin', Delete: 'reset' };
    const a = map[k]; if (!a) return;
    e.preventDefault(); onAction(a);
  });
  // gamepad
  const padPrev = {}; let stickT = 0, stickDir = null;
  function pollPad(t) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; const p = pads && [...pads].find(Boolean); if (!p) return;
    const B = { 0: 'ok', 1: 'back', 2: 'rotate', 3: 'rand', 4: 'prev', 5: 'next', 9: 'begin', 8: 'reset', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
    for (const [i, a] of Object.entries(B)) { const pr = p.buttons[i] && p.buttons[i].pressed; if (pr && !padPrev[i]) onAction(a); padPrev[i] = pr; }
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0; let d = null;
    if (Math.abs(ay) > 0.6) d = ay > 0 ? 'down' : 'up'; else if (Math.abs(ax) > 0.6) d = ax > 0 ? 'right' : 'left';
    if (d && (d !== stickDir || t > stickT)) { onAction(d); stickT = t + (d !== stickDir ? 320 : 130); }
    stickDir = d;
  }

  // ---------------- wiring ----------------
  $('#backB').onclick = () => onAction('back');
  $('#randB').onclick = () => onAction('rand');
  $('#resetB').onclick = () => onAction('reset');
  $('#begin').onclick = () => onAction('begin');
  $('#rotL').onclick = () => { view.dir = (view.dir + 3) % 4; };
  $('#rotR').onclick = () => { view.dir = (view.dir + 1) % 4; };
  $('#poseB').onclick = () => onAction('pose');
  [...document.querySelectorAll('#bottom .btn, #pvctl .btn')].forEach((b) => (b.tabIndex = -1));

  function fit() {
    scale = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `translate(-50%,-50%) scale(${scale})`;
  }
  addEventListener('resize', fit); fit();

  function loop(t) {
    drawBg(t); drawScene(t); pollPad(t);
    if (journeyAnim) journeyAnim(t);
    requestAnimationFrame(loop);
  }
  enforce(); renderNav(); renderOpts(true); renderStats(); renderCenter(); renderSaved();
  requestAnimationFrame(loop);
  document.fonts && document.fonts.ready.then(() => renderOpts(false));

  window.__cc = { get state() { return S; }, attrs, derived, go, randomize, buildPlayer, onAction, view };
}
