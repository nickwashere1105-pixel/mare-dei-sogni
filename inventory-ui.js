// Mare dei Sogni — Inventory and Equipment screens. Reads and changes the game only through window.GAME.
'use strict';
window.INVUI = (() => {
  const G = () => window.GAME;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const GN = { str: 'Strength', dex: 'Dexterity', tec: 'Technique', end: 'Endurance', vit: 'Vitality', wil: 'Willpower' };

  const css = `
  #iv{position:fixed;inset:0;z-index:20;display:none;background:radial-gradient(ellipse at center,rgba(14,20,32,.92),rgba(4,6,10,.97))}
  #iv.on{display:block;animation:ivf .2s}
  @keyframes ivf{from{opacity:0}}
  #iv .stg{position:absolute;left:50%;top:50%;width:1600px;height:900px;transform-origin:center;font-size:20px}
  #iv .fr{position:absolute;background:linear-gradient(180deg,rgba(20,52,92,.95),rgba(10,28,54,.96));border:4px solid var(--brown2);box-shadow:0 0 0 3px #120c06,inset 0 0 0 2px rgba(210,169,78,.22)}
  #iv .top{left:20px;right:20px;top:14px;height:70px;display:flex;align-items:center;gap:14px;padding:0 18px}
  #iv .top h1{font-family:'Bangers',sans-serif;font-weight:400;font-size:52px;color:var(--gold);margin:0 18px 0 0;line-height:1}
  #iv .mode{padding:6px 16px;border:2px solid #3a3226;background:rgba(0,0,0,.3);font-size:19px;cursor:pointer}
  #iv .mode.on{border-color:var(--gold);color:var(--gold);background:rgba(210,169,78,.12)}
  #iv .coin{margin-left:auto;font-size:22px;color:var(--gold);display:flex;align-items:center;gap:8px}
  #iv .L{left:20px;top:98px;width:520px;height:700px;padding:12px;display:flex;flex-direction:column}
  #iv .C{left:556px;top:98px;width:500px;height:700px;padding:16px}
  #iv .Rt{left:1072px;top:98px;width:508px;height:700px;padding:14px;display:flex;flex-direction:column;gap:10px}
  #iv .P{display:none;left:804px;top:98px;width:340px;height:700px;padding:14px;flex-direction:column;align-items:center;gap:8px}
  #iv.eqm .L{width:372px}#iv.eqm .C{left:408px;width:380px}#iv.eqm .P{display:flex;padding:14px 6px}#iv.eqm .Rt{left:1160px;width:420px}
  #iv .mirror{image-rendering:pixelated;cursor:pointer;flex:none}
  #iv .P .cap{font-size:19px;line-height:1.2;text-align:center;min-height:46px}#iv .P .cap small{display:block;font-size:16px;color:var(--dim)}
  #iv .P .pr{font-size:17px}
  #iv .it{display:flex;gap:12px;align-items:flex-start}#iv .it .ic{width:76px;height:76px;flex:none;display:grid;place-items:center;background:#171517;box-shadow:inset 0 0 0 3px #2f2826}#iv .it .ic canvas{width:60px;height:60px;image-rendering:pixelated}
  #iv .it .nm{font-size:25px;line-height:1.05;color:var(--parch)}#iv .it .rar{font-size:18px}#iv .it .st{font-size:17px;color:var(--dim)}#iv .it .st b{color:var(--good)}
  #iv .bot{left:20px;right:20px;top:812px;height:72px;display:flex;align-items:center;gap:12px;padding:0 16px;flex-wrap:wrap}
  #iv .cats{display:flex;gap:4px;margin-bottom:8px}
  #iv .cat{flex:1;height:52px;display:grid;place-items:center;border:2px solid #2a2216;background:rgba(0,0,0,.3);cursor:pointer;position:relative}
  #iv .cat.on{border-color:var(--gold);background:rgba(210,169,78,.18)}
  #iv .cat.on::after{content:"";position:absolute;bottom:-7px;left:50%;width:8px;height:8px;background:var(--gold);transform:translateX(-50%) rotate(45deg)}
  #iv .catname{display:flex;justify-content:space-between;font-size:17px;color:var(--dim);margin:4px 2px 6px}
  #iv .catname b{color:var(--parch);font-weight:600;font-size:20px}
  #iv .list{flex:1;overflow-y:auto;padding-right:4px;scrollbar-width:thin;scrollbar-color:var(--gold2) transparent}
  #iv .row{display:flex;align-items:center;gap:10px;padding:5px 8px;margin:2px 0;border:2px solid transparent;border-left:4px solid var(--rc,#555);background:rgba(0,0,0,.22);cursor:pointer;position:relative}
  #iv .row.cur{border-color:var(--gold);border-left-color:var(--rc,#555);background:linear-gradient(90deg,rgba(210,169,78,.25),rgba(210,169,78,.02) 85%)}
  #iv .row .ic{width:40px;height:40px;display:grid;place-items:center;background:#0b0e15;border:2px solid #2e2618;flex:none}
  #iv .row .ic canvas{width:32px;height:32px;image-rendering:pixelated}
  #iv .row .nm{flex:1;font-size:19px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #iv .row .nm small{display:block;font-size:13px;color:var(--dim)}
  #iv .row .q{font-size:18px;color:var(--parch);min-width:40px;text-align:right}
  #iv .tag{font-size:12px;padding:1px 5px;border:1px solid var(--gold2);color:var(--gold);margin-left:4px}
  #iv .tag.warn{border-color:var(--bad);color:var(--bad)}
  #iv .empty{color:var(--dim);padding:20px;text-align:center;font-size:18px}
  #iv .parch{background:linear-gradient(180deg,var(--parch),#c9b07a);color:#2a1c10;border:3px solid #5a3e1e;box-shadow:inset 0 0 30px rgba(90,60,20,.45),0 0 0 2px #120c06;height:100%;padding:18px 20px;overflow-y:auto;position:relative}
  #iv .parch .big{float:right;margin:0 0 8px 12px;width:110px;height:110px;display:grid;place-items:center;background:#1a1410;border:3px solid #5a3e1e}
  #iv .parch .big canvas{width:96px;height:96px;image-rendering:pixelated}
  .parch .big.try{clear:right;height:auto!important;width:auto!important;padding:0!important}.parch .big.try canvas{width:132px!important;height:204px!important;image-rendering:pixelated;cursor:pointer;display:block}
  #iv .parch .k{font-size:14px;letter-spacing:3px;text-transform:uppercase;color:#7a5a2a}
  #iv .parch h2{font-family:'Bangers',sans-serif;font-weight:400;font-size:46px;margin:2px 0 4px;line-height:1;color:#3a210e}
  #iv .parch .rar{font-size:16px;font-weight:700}
  #iv .parch p{font-size:18px;line-height:1.35;margin:8px 0}
  #iv .parch .eff{background:rgba(58,33,14,.1);border-left:4px solid #8a6a32;padding:6px 10px}
  #iv .parch .warn{color:#8a2a1a}
  #iv .parch table{width:100%;border-collapse:collapse;font-size:17px;margin-top:6px}
  #iv .parch td{padding:3px 4px;border-bottom:1px dashed rgba(58,33,14,.3)}#iv .parch td:last-child{text-align:right;font-weight:600}
  #iv .sec{font-size:15px;letter-spacing:3px;text-transform:uppercase;color:var(--gold2);display:flex;align-items:center;gap:8px}
  #iv .sec::after{content:"";flex:1;height:2px;background:linear-gradient(90deg,var(--gold2),transparent)}
  #iv .cmp{width:100%;border-collapse:collapse;font-size:18px}
  #iv .cmp td{padding:4px 6px;border-bottom:1px solid #2a2418}
  #iv .cmp td:nth-child(2),#iv .cmp td:nth-child(3){text-align:right;color:var(--parch)}
  #iv .cmp td:nth-child(4){text-align:right;width:70px;font-weight:700}
  #iv .up{color:var(--good)}#iv .dn{color:var(--bad)}#iv .eq{color:#5a5242}
  #iv .loadb{height:14px;background:#0b0e15;border:2px solid #2a2418;position:relative;margin-top:4px}
  #iv .loadb i{position:absolute;left:0;top:0;bottom:0}
  #iv .loadb s{position:absolute;top:-3px;bottom:-3px;width:2px;background:#6b5a3a}
  #iv .loadb u{position:absolute;top:0;bottom:0;background:rgba(255,255,255,.25)}
  #iv .kv2{display:grid;grid-template-columns:1fr 1fr;gap:2px 16px;font-size:17px}
  #iv .kv2 div{display:flex;justify-content:space-between;border-bottom:1px solid #2a2418;padding:2px 4px}#iv .kv2 span{color:var(--dim)}
  #iv .pas{font-size:15px;color:#b8a888;line-height:1.35}
  #iv .slotrow .nm b{display:block;font-size:13px;color:var(--dim);font-weight:400;letter-spacing:2px;text-transform:uppercase}
  #iv .col-off{opacity:.55}
  #iv .bot .pr{font-size:16px;cursor:pointer}
  #iv .bot .info{margin-left:auto;font-size:15px;color:var(--dim)}
  #iv .ttl{font-family:'Bangers',sans-serif;font-size:34px;color:var(--gold);margin:0 0 6px}
  `;
  const st = el('style', null, css); document.head.appendChild(st);
  const root = el('div'); root.id = 'iv';
  root.innerHTML = `<div class="stg"><div class="fr top"></div><div class="fr L"></div><div class="fr C"></div><div class="fr P"></div><div class="fr Rt"></div><div class="fr bot"></div></div>`;
  document.body.appendChild(root);
  const $s = (q) => root.querySelector(q);
  const stg = $s('.stg');
  function fit() { const s = Math.min(innerWidth / 1600, innerHeight / 900); stg.style.transform = `translate(-50%,-50%) scale(${s})`; }
  addEventListener('resize', fit); fit();

  const S = { isOpen: false, mode: 'inventory', cat: 0, cur: 0, sort: 0, filter: 0, inspect: false, slot: 0, col: 'slots', cand: 0 };
  const SORTS = ['Category', 'Name', 'Rarity', 'Weight'], FILTERS = ['All rarities', 'Uncommon+', 'Rare+', 'Epic+'];
  const CATS = () => G().ITEMS.CATEGORIES;
  const catOrder = { weapon: 0, armor: 1, accessory: 2, consumable: 3, material: 4, quest: 5, misc: 6 };

  function itemsInView() {
    const g = G(), cat = CATS()[S.cat].id, minR = S.filter;
    let list = g.inv.items.filter((e) => { const d = g.inv.def(e); return d && (cat === 'all' || d.cat === cat) && g.ITEMS.RARITY[d.rarity].order >= minR; });
    const key = [(e) => [catOrder[g.inv.def(e).cat], g.inv.def(e).name], (e) => [g.inv.def(e).name], (e) => [-g.ITEMS.RARITY[g.inv.def(e).rarity].order, g.inv.def(e).name], (e) => [-(g.inv.def(e).weight || 0), g.inv.def(e).name]][S.sort];
    list.sort((a, b) => { const A = key(a), B = key(b); for (let i = 0; i < A.length; i++) { if (A[i] < B[i]) return -1; if (A[i] > B[i]) return 1; } return 0; });
    return list;
  }
  function icon(d, px = 32) { const p = ITEMS.picture(d); if (p) return p; const c = G().itemIcon(d, px); const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); k.className = 'pxi'; return k; }
  const prompt = (id, txt, act) => { const g = G(), pad = g.IN.device === 'pad'; const k = pad ? id[1] : id[0]; if (!k) return ''; return `<span class="pr" data-act="${act || ''}"><span class="${pad ? 'pad pad-' + k.replace(/[^A-Za-z]/g, '') : 'key'}">${k}</span>${txt}</span>`; };

  // ---------- comparison (uses the game's real stat calculation) ----------
  function compareRows(slot, uid, only) {
    const g = G(), now = g.stats, eq = MIRROR.tried(slot, uid);
    const nx = g.computeStats(eq);
    const isW = slot === 'main' || slot === 'off';
    const wa = slot === 'off' ? now.ob : now.mb, wb = slot === 'off' ? nx.ob : nx.mb;
    const rows = [];
    const row = (label, a, b, goodUp = true, fmt = (v) => v) => { const d = (typeof a === 'number' && typeof b === 'number') ? +(b - a).toFixed(1) : null; rows.push(`<tr><td>${label}</td><td>${a == null ? '—' : fmt(a)}</td><td>${b == null ? '—' : fmt(b)}</td><td class="${d == null || d === 0 ? 'eq' : (d > 0) === goodUp ? 'up' : 'dn'}">${d == null ? '' : d === 0 ? '=' : (d > 0 ? '+' : '') + d}</td></tr>`); };
    if (isW) {
      row('Attack damage', wa ? wa.atk : null, wb ? wb.atk : null);
      row('Stamina / attack', wa ? Math.round(wa.w.stam * wa.stamMul) : null, wb ? Math.round(wb.w.stam * wb.stamMul) : null, false);
      row('Reach', wa ? wa.range : null, wb ? wb.range : null);
      rows.push(`<tr><td>Scaling</td><td>${wa ? scal(wa.w) : '—'}</td><td>${wb ? scal(wb.w) : '—'}</td><td></td></tr>`);
    }
    row('Defense', now.def, nx.def); row('Poise', now.poise, nx.poise); row('Max HP', now.maxHp, nx.maxHp);
    row('Equip load', now.load, nx.load, false);
    rows.push(`<tr><td>Load band</td><td style="color:${ITEMS.ink(now.band.color)}">${now.band.name}</td><td style="color:${ITEMS.ink(nx.band.color)}">${nx.band.name}</td><td></td></tr>`);
    const pasB = only || nx.passives;
    return `<table class="cmp"><tr><td></td><td style="color:var(--dim)">Now</td><td style="color:var(--dim)">After</td><td></td></tr>${rows.join('')}</table>${pasB.length ? `<div class="pas">${pasB.map(esc).join('<br>')}</div>` : ''}`;
  }
  const scal = (w) => Object.entries(w.scale || {}).map(([k, g]) => k.toUpperCase() + ' ' + g).join(' ') || '—';
  function loadBar(s) {
    const pct = Math.min(1, s.load / s.maxLoad) * 100;
    return `<div style="display:flex;justify-content:space-between;font-size:18px"><span style="color:var(--dim)">Equip load</span><b style="color:${ITEMS.ink(s.band.color)}">${s.load.toFixed(1)} / ${s.maxLoad.toFixed(1)} · ${s.band.name}</b></div>
      <div class="loadb"><i style="width:${pct}%;background:${s.band.color}"></i>${G().ITEMS.LOAD.slice(0, 3).map((b) => `<s style="left:${b.max * 100}%"></s>`).join('')}</div>
      <div style="display:flex;justify-content:space-between;font-size:13px;color:var(--dim);margin-top:2px"><span>Light: faster, longer roll</span><span>30%</span><span>70%</span><span>100%: overloaded</span></div>`;
  }
  function charBlock() {
    const g = G(), s = g.stats, p = g.player;
    return `<div class="sec">${esc(g.PC.name)}</div><div class="kv2"><div><span>HP</span><b>${Math.ceil(p.hp)} / ${s.maxHp}</b></div><div><span>Stamina</span><b>${s.maxSt}</b></div><div><span>Attack</span><b>${s.mb.atk}</b></div><div><span>Defense</span><b>${s.def}</b></div><div><span>Poise</span><b>${s.poise}</b></div><div><span>Style</span><b>${esc(g.styleName)}</b></div></div>${loadBar(s)}`;
  }

  // ---------- the mirror: your pirate wearing what is highlighted (wear-view.js) ----------
  const wearable = (d) => !!d && ['weapon', 'armor', 'accessory'].includes(d.cat); let glass = null, small = null;
  function tryOn(box, d, look) { const T = box.querySelector('.big.try'); if (!T) return null; small = small || MIRROR.make({ w: 44, h: 68, z: 3 }); T.appendChild(small.el); return small.show(look || MIRROR.trying(d)); }
  // the thing itself: icon, name, rarity, what it is worth, and whether you are wearing it
  function itemHead(e, d, slot) {
    const g = G(), R = g.ITEMS.RARITY[d.rarity], at = e && g.inv.slotOf(e.uid), on = at && !at.startsWith('q'), b = d.cat === 'weapon' ? g.weaponBuild(d) : null, st = d.cat === 'weapon' ? [`Damage ${d.dmg}`, d.speed, `Reach ${b.range}`] : d.cat === 'armor' ? [`Defense +${d.def}`, `Poise +${d.poise}`] : [];
    const q = el('div', 'it', `<span class="ic"></span><div><div class="nm">${esc(d.name)}</div><div class="rar" style="color:${shadeR(R.color)}">${R.name} · ${esc(catName(d))}</div><div class="st">${[...st, d.weight != null && `Weight ${d.weight}`].filter(Boolean).join(' · ')}</div><div class="st">${on ? `<b>Equipped</b>${at !== slot ? ' · ' + esc(slotName(at)) : ''}` : 'In your bag'}</div></div>`); q.querySelector('.ic').appendChild(icon(d, 60)); return q; }

  // ---------- detail panel ----------
  function detail(e, d) {
    const g = G();
    if (!d) return `<div class="parch"><div class="k">Nothing here</div><p>Pick up items in the world: enemies, chests and glowing spots on the island.</p></div>`;
    const R = g.ITEMS.RARITY[d.rarity];
    let h = `<div class="parch"><div class="big"></div>${wearable(d) ? '<div class="big try"></div>' : ''}<div class="k">${esc(catName(d))}</div><h2>${esc(d.name)}</h2><div class="rar" style="color:${shadeR(R.color)}">${R.name}${e && e.qty > 1 ? ` · ×${e.qty}` : ''}${d.weight != null ? ` · weight ${d.weight}` : ''}</div><p>${esc(d.desc)}</p>`;
    if (d.cat === 'weapon') {
      const b = g.weaponBuild(d);
      const scaleTxt = Object.entries(d.scale).map(([k, gr]) => `${GN[k]} (${gr})`).join(', ');
      h += `<p class="eff">Damage grows with: <b>${esc(scaleTxt)}</b>.</p>`;
      if (!b.compat) h += `<p class="warn">Not suited to ${esc(g.styleName)}: −15% damage and +20% stamina per attack. You can still use it.</p>`;
      h += `<table><tr><td>Category</td><td>${esc(d.cls)}</td></tr><tr><td>Base damage</td><td>${d.dmg}${d.upgrade ? ` (+${d.upgrade})` : ''}</td></tr><tr><td>Your attack</td><td>${b.atk}</td></tr><tr><td>Attack speed</td><td>${esc(d.speed)}</td></tr><tr><td>Reach</td><td>${b.range}${b.prof.ranged ? ' · shoots ' + b.prof.ranged.dist : ''}</td></tr><tr><td>Stamina / attack</td><td>${Math.round(d.stam * b.stamMul)}</td></tr><tr><td>Light combo</td><td>${b.prof.light.length} hits</td></tr><tr><td>Upgrade level</td><td>+${d.upgrade || 0}</td></tr><tr><td>Weapon skill</td><td>${esc(b.skill.name)}${d.skill ? ' (unique)' : ''}</td></tr></table>`;
    }
    if (d.cat === 'armor') h += `<table><tr><td>Slot</td><td>${d.part[0].toUpperCase() + d.part.slice(1)}</td></tr><tr><td>Defense</td><td>+${d.def}</td></tr><tr><td>Poise</td><td>+${d.poise}</td></tr><tr><td>Weight</td><td>${d.weight}</td></tr></table>`;
    if (d.passive) h += `<p class="eff"><b>Passive.</b> ${esc(d.passive)}</p>`;
    if (d.cat === 'consumable') { h += `<p class="eff"><b>Effect.</b> ${esc(d.effect)}</p>`; const cd = g.player.cds[d.id]; h += `<table><tr><td>Quantity</td><td>${e ? e.qty : 0}${d.refill ? ' (refills at campfires)' : ''}</td></tr><tr><td>Use time</td><td>${d.use.time}s</td></tr>${d.use.cooldown ? `<tr><td>Cooldown</td><td>${d.use.cooldown}s${cd > 0 ? ` (${cd.toFixed(1)} left)` : ''}</td></tr>` : ''}<tr><td>Quick slot</td><td>${quickOf(e) || '—'}</td></tr></table><p style="font-size:15px;color:var(--dim)">Only usable when you are free to act: not mid-attack, mid-roll or staggered.</p>`; }
    { const U = MATERIALS.uses(d.id); if (d.cat === 'material' || U.length) { const from = d.from || []; h += `<table>${d.group ? `<tr><td>Kind</td><td>${esc(MATERIALS.GROUPS[d.group])}</td></tr>` : ''}${MATERIALS.worth(d.id) ? `<tr><td>Worth</td><td>about ${MATERIALS.worth(d.id).toLocaleString('en-US')} Berry</td></tr>` : ''}${U.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table>`; if (d.later) h += `<p class="eff"><b>Not yet.</b> ${esc(d.later)}.</p>`; else if (from.length) h += `<p class="eff"><b>Where to find it.</b> ${from.map(esc).join('. ')}.</p>`; else if (!U.length) h += '<p class="eff">A curiosity. Nobody on your ship knows what to do with it yet.</p>'; } }
    if (d.cat === 'quest') h += `<p class="eff">Quest item. It can't be dropped.</p>`;
    if (S.inspect) h += `<p style="font-size:15px;color:var(--dim);border-top:1px dashed rgba(58,33,14,.4);padding-top:6px">Item id: ${esc(d.id)} · ${g.ITEMS.isStack(d) ? 'stacks up to ' + d.stack : 'does not stack'}${d.noDrop ? ' · cannot be dropped' : ''}${e && g.inv.slotOf(e.uid) ? ' · equipped in ' + g.inv.slotOf(e.uid) : ''}</p>`;
    return h + '</div>';
  }
  const shadeR = ITEMS.ink; // readable on the dark page
  const catName = (d) => ({ weapon: 'Weapon · ' + (d.cls || ''), armor: 'Armor · ' + (d.part || ''), accessory: 'Accessory', consumable: 'Consumable', material: 'Material', quest: 'Quest item', misc: 'Miscellaneous' }[d.cat]);
  function quickOf(e) { if (!e) return ''; const g = G(); return ['q1', 'q2', 'q3', 'q4'].filter((s) => g.inv.equip[s] === e.uid).map((s) => 'Slot ' + s[1]).join(', '); }
  function primaryLabel(e, d) {
    const g = G(); if (!d) return null;
    if (d.cat === 'consumable') return 'Use'; if (d.doc) return 'Read'; if (d.dig || d.glass) return 'Look at it';
    if (['weapon', 'armor', 'accessory'].includes(d.cat)) { const sl = g.inv.slotOf(e.uid); return sl && !sl.startsWith('q') ? 'Unequip' : 'Equip'; }
    return null;
  }

  // ---------- render ----------
  function render() {
    const g = G(); if (!g) return;
    $s('.top').innerHTML = `<h1>${S.mode === 'inventory' ? 'Inventory' : 'Equipment'}</h1><span class="mode ${S.mode === 'inventory' ? 'on' : ''}" data-mode="inventory">Inventory</span><span class="mode ${S.mode === 'equipment' ? 'on' : ''}" data-mode="equipment">Equipment</span>
      <span class="pr" style="font-size:15px"><span class="${g.IN.device === 'pad' ? 'pad' : 'key'}">${g.IN.device === 'pad' ? 'View' : 'Tab'}</span>switch</span><span class="coin"></span>`;
    const ci = $s('.coin'); ci.appendChild(icon({ id: '_coins', icon: ['coins'], cat: 'x' }, 27)); ci.appendChild(el('span', null, `${g.inv.coins} ${g.ITEMS.CURRENCY.name}`));
    root.querySelectorAll('[data-mode]').forEach((m) => (m.onclick = () => { S.mode = m.dataset.mode; render(); }));
    root.classList.toggle('eqm', S.mode === 'equipment'); if (S.mode === 'inventory') renderInv(); else renderEq();
  }
  function renderInv() {
    const g = G(), L = $s('.L'), C = $s('.C'), Rt = $s('.Rt');
    const list = itemsInView(); S.cur = Math.max(0, Math.min(S.cur, list.length - 1));
    L.innerHTML = '';
    const cats = el('div', 'cats'); CATS().forEach((c, i) => { const b = el('div', 'cat' + (i === S.cat ? ' on' : '')); b.title = c.name; b.appendChild(icon({ id: '_cat' + c.id, icon: [c.icon] }, 27)); b.onclick = () => { S.cat = i; S.cur = 0; render(); }; cats.appendChild(b); });
    L.appendChild(cats);
    L.appendChild(el('div', 'catname', `<b>${CATS()[S.cat].name}</b><span>Sort: ${SORTS[S.sort]} · ${FILTERS[S.filter]}</span>`));
    const box = el('div', 'list');
    if (!list.length) box.appendChild(el('div', 'empty', 'Nothing in this category yet.'));
    list.forEach((e, i) => {
      const d = g.inv.def(e), r = el('div', 'row' + (i === S.cur ? ' cur' : '')); r.style.setProperty('--rc', g.ITEMS.RARITY[d.rarity].color);
      const ic = el('span', 'ic'); ic.appendChild(icon(d)); r.appendChild(ic);
      const sl = g.inv.slotOf(e.uid), q = quickOf(e);
      const compatWarn = d.cat === 'weapon' && !g.styleCompat(d);
      r.appendChild(el('div', 'nm', `${esc(d.name)}${sl && !sl.startsWith('q') ? '<span class="tag">E</span>' : ''}${q ? `<span class="tag">Q${q.replace(/\D/g, '')}</span>` : ''}${compatWarn ? '<span class="tag warn">!</span>' : ''}<small>${esc(catName(d))}</small>`));
      r.appendChild(el('span', 'q', g.ITEMS.isStack(d) || e.qty > 1 ? '×' + e.qty : ''));
      r.onclick = () => { S.cur = i; render(); }; r.ondblclick = () => { S.cur = i; act('primary'); };
      box.appendChild(r);
    });
    L.appendChild(box);
    const e = list[S.cur], d = e && g.inv.def(e);
    C.innerHTML = detail(e, d); if (d) { const big = C.querySelector('.big'); big.appendChild(icon(d, 96)); if (wearable(d)) { const at = g.inv.slotOf(e.uid); tryOn(C, d, MIRROR.fitted(at && !at.startsWith('q') ? g.inv.equip : MIRROR.tried(g.inv.autoSlot(e), e.uid))); } }
    Rt.innerHTML = '';
    if (d && ['weapon', 'armor', 'accessory'].includes(d.cat)) {
      const slot = g.inv.slotOf(e.uid) && !g.inv.slotOf(e.uid).startsWith('q') ? g.inv.slotOf(e.uid) : g.inv.autoSlot(e);
      const equipped = g.inv.slotOf(e.uid) === slot;
      Rt.appendChild(el('div', 'sec', equipped ? 'If you unequip it' : `Compared with your ${esc(slotName(slot))}`));
      const cur = g.inv.def(g.inv.get(g.inv.equip[slot]));
      Rt.appendChild(el('div', null, `<div style="font-size:16px;color:var(--dim);margin-bottom:4px">Now: ${cur ? esc(cur.name) : 'nothing'}</div>` + compareRows(slot, equipped ? null : e.uid)));
    } else if (d && d.cat === 'consumable') {
      Rt.appendChild(el('div', 'sec', 'Quick slots'));
      Rt.appendChild(el('div', null, [1, 2, 3, 4].map((i) => { const qd = g.inv.def(g.inv.get(g.inv.equip['q' + i])); return `<div class="kv2" style="grid-template-columns:1fr"><div><span>Slot ${i}${g.quick() === i - 1 ? ' (active)' : ''}</span><b>${qd ? esc(qd.name) + ' ×' + g.inv.get(g.inv.equip['q' + i]).qty : '—'}</b></div></div>`; }).join('') + `<p style="font-size:15px;color:var(--dim)">${g.IN.device === 'pad' ? 'Y' : 'F'} puts this item in the next free slot. In game: ${g.IN.name(g.IN.binds.heal.kb)} uses the active slot, ${g.IN.name(g.IN.binds.quickNext.kb)} switches slot, 1–4 use a slot directly.</p>`));
    }
    const cb = el('div'); cb.style.marginTop = 'auto'; cb.innerHTML = charBlock(); Rt.appendChild(cb);
    const pl = primaryLabel(e, d);
    $s('.bot').innerHTML = [pl && prompt(['Enter', 'A'], pl, 'primary'), d && d.cat === 'consumable' && prompt(['F', 'Y'], 'Quick slot', 'quick'), d && !d.noDrop && prompt(['X', 'X'], 'Drop one', 'drop'), prompt(['Q / E', 'LB / RB'], 'Category'), prompt(['Z', 'LT'], 'Sort', 'sort'), prompt(['G', 'RT'], 'Filter', 'filter'), d && prompt(['V', 'RS'], S.inspect ? 'Hide details' : 'Inspect', 'inspect'), prompt(['Esc', 'B'], 'Close', 'close')].filter(Boolean).join('') + `<span class="info">${g.inv.items.length} items</span>`;
    bindBot();
    const c = box.children[S.cur]; if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' });
  }
  const slotName = (id) => (G().ITEMS.SLOTS.find((s) => s.id === id) || { name: id }).name;
  function candidates(slotId) { const g = G(); return [null, ...g.inv.items.filter((e) => g.inv.canEquip(slotId, e))]; }
  function renderEq() {
    const g = G(), L = $s('.L'), C = $s('.C'), Rt = $s('.Rt'), SL = g.ITEMS.SLOTS;
    L.innerHTML = '<div class="ttl">Slots</div>'; const box = el('div', 'list' + (S.col === 'cands' ? ' col-off' : ''));
    SL.forEach((s, i) => {
      const e = g.inv.get(g.inv.equip[s.id]), d = g.inv.def(e);
      const r = el('div', 'row slotrow' + (i === S.slot ? ' cur' : '')); r.style.setProperty('--rc', d ? g.ITEMS.RARITY[d.rarity].color : '#333');
      const ic = el('span', 'ic'); if (d) ic.appendChild(icon(d)); r.appendChild(ic);
      r.appendChild(el('div', 'nm', `<b>${esc(s.name)}${s.quick != null && g.quick() === s.quick ? ' · active' : ''}</b>${d ? esc(d.name) : '<span style="color:var(--off)">— empty —</span>'}`));
      r.appendChild(el('span', 'q', d && (s.quick != null) ? '×' + e.qty : ''));
      r.onclick = () => { S.slot = i; S.col = 'cands'; S.cand = 0; render(); };
      box.appendChild(r);
    });
    L.appendChild(box);
    const slot = SL[S.slot], cands = candidates(slot.id); S.cand = Math.max(0, Math.min(S.cand, cands.length - 1));
    C.innerHTML = `<div class="ttl">${esc(slot.name)}</div>${slot.note ? `<div style="font-size:15px;color:var(--dim);margin:-4px 0 6px">${esc(slot.note)}</div>` : ''}`;
    const cl = el('div', 'list' + (S.col === 'slots' ? ' col-off' : '')); cl.style.height = '610px';
    cands.forEach((e, i) => {
      const d = e && g.inv.def(e), on = (e ? e.uid : null) === g.inv.equip[slot.id];
      const r = el('div', 'row' + (S.col === 'cands' && i === S.cand ? ' cur' : '')); r.style.setProperty('--rc', d ? g.ITEMS.RARITY[d.rarity].color : '#333');
      const ic = el('span', 'ic'); if (d) ic.appendChild(icon(d)); r.appendChild(ic);
      const other = e && g.inv.slotOf(e.uid) && g.inv.slotOf(e.uid) !== slot.id && !g.inv.slotOf(e.uid).startsWith('q') ? slotName(g.inv.slotOf(e.uid)) : '';
      r.appendChild(el('div', 'nm', d ? `${esc(d.name)}${on ? '<span class="tag">E</span>' : ''}${d.cat === 'weapon' && !g.styleCompat(d) ? '<span class="tag warn">unsuited</span>' : ''}<small>${other ? 'in ' + esc(other) : esc(catName(d))}</small>` : '<span style="color:var(--dim)">— Unequip —</span>'));
      r.appendChild(el('span', 'q', d && g.ITEMS.isStack(d) ? '×' + e.qty : d && d.weight != null ? d.weight : ''));
      r.onclick = () => { S.col = 'cands'; S.cand = i; render(); }; r.ondblclick = () => { S.cand = i; act('primary'); };
      cl.appendChild(r);
    });
    C.appendChild(cl);
    Rt.innerHTML = '';
    const sel = S.col === 'cands' ? cands[S.cand] : g.inv.get(g.inv.equip[slot.id]);
    const sd = sel && g.inv.def(sel);
    const trying = S.col === 'cands' && slot.quick == null, worn = sel && g.inv.equip[slot.id] === sel.uid;
    if (slot.quick == null) {
      if (sd) Rt.appendChild(itemHead(sel, sd, slot.id));
      if (trying && !worn) { Rt.appendChild(el('div', 'sec', sd ? 'If you equip it' : 'If you leave it empty')); Rt.appendChild(el('div', null, compareRows(slot.id, sel ? sel.uid : null, sd && sd.passive ? [sd.passive] : []))); }
      else Rt.appendChild(el('div', 'pas', sd ? `${esc(sd.desc)}${sd.passive ? '<br><b>Passive.</b> ' + esc(sd.passive) : ''}` : 'Nothing equipped. Press Enter / A to choose.'));
    }
    else { Rt.appendChild(el('div', 'sec', 'Quick item')); Rt.appendChild(el('div', null, sd ? `<div style="font-size:18px">${esc(sd.name)}</div><div class="pas">${esc(sd.effect || sd.desc)}</div>` : '<div class="pas">Empty. Choose a consumable to use it in combat.</div>')); }
    { // the pirate, wearing what is highlighted
      const P = $s('.P'); P.innerHTML = `<div class="ttl">${esc(g.PC.name)}</div>`; glass = glass || MIRROR.make({ w: 59, h: 92, z: 5 }); P.appendChild(glass.el); glass.show(MIRROR.fitted(trying ? MIRROR.tried(slot.id, sel ? sel.uid : null) : g.inv.equip));
      P.appendChild(el('div', 'cap', trying && !worn ? (sd ? `${esc(sd.name)}<small>Trying it on</small>` : `Nothing here<small>${esc(slot.name)}</small>`) : 'What you wear now')); P.appendChild(el('div', 'bot2', prompt(['Q / E', 'LB / RB'], 'Turn', 'turn'))); P.querySelector('[data-act]').onclick = () => act('turn'); }
    const cb = el('div'); cb.style.marginTop = 'auto'; cb.innerHTML = charBlock(); Rt.appendChild(cb);
    $s('.bot').innerHTML = [prompt(['Enter', 'A'], S.col === 'slots' ? 'Choose item' : 'Equip', 'primary'), S.col === 'slots' && prompt(['Del', 'X'], 'Unequip slot', 'clear'), prompt(['↑ ↓', 'D-pad'], 'Move'), prompt(['Esc', 'B'], S.col === 'cands' ? 'Back to slots' : 'Close', 'close')].filter(Boolean).join('');
    bindBot();
    const cc = (S.col === 'cands' ? cl : box).children[S.col === 'cands' ? S.cand : S.slot]; if (cc) cc.scrollIntoView({ block: 'nearest' });
  }
  function bindBot() { root.querySelectorAll('.bot [data-act]').forEach((b) => { if (b.dataset.act) b.onclick = () => act(b.dataset.act); }); }

  // ---------- actions ----------
  function act(a) {
    const g = G(); if (a === 'turn') return glass && glass.turn(1);
    if (a === 'close') { if (S.mode === 'equipment' && S.col === 'cands') { S.col = 'slots'; return render(); } return close(); }
    if (S.mode === 'inventory') {
      const list = itemsInView(), e = list[S.cur], d = e && g.inv.def(e);
      if (a === 'sort') { S.sort = (S.sort + 1) % SORTS.length; return render(); }
      if (a === 'filter') { S.filter = (S.filter + 1) % FILTERS.length; S.cur = 0; return render(); }
      if (a === 'inspect') { S.inspect = !S.inspect; return render(); }
      if (!d) return;
      if (a === 'primary') {
        if (d.cat === 'consumable') { if (g.canUseNow()) { close(); g.useItem(e.uid); } else g.toast('You can only use items when free to act.'); return; }
        if (['weapon', 'armor', 'accessory'].includes(d.cat)) { const sl = g.inv.slotOf(e.uid); if (sl && !sl.startsWith('q')) g.equipSlot(sl, null); else g.equipSlot(g.inv.autoSlot(e), e.uid); }
        else if (d.doc || d.dig || d.glass) { close(); SHIPUI.open('journal', d.id); return; } else S.inspect = !S.inspect;
      }
      if (a === 'quick' && d.cat === 'consumable') {
        const cur = ['q1', 'q2', 'q3', 'q4'].find((s) => g.inv.equip[s] === e.uid);
        let target;
        if (cur) { const i = +cur[1]; target = i < 4 ? 'q' + (i + 1) : null; g.inv.setSlot(cur, null); }
        else target = ['q1', 'q2', 'q3', 'q4'].find((s) => !g.inv.equip[s]) || 'q' + (g.quick() + 1);
        if (target) { g.equipSlot(target, e.uid); g.toast(`${d.name} → Quick Slot ${target[1]}`); } else g.toast(`${d.name} removed from quick slots`);
      }
      if (a === 'drop') { if (g.dropItem(e.uid, 1)) g.toast(`Dropped: ${d.name}`); }
      return render();
    }
    // equipment mode
    const SL = g.ITEMS.SLOTS, slot = SL[S.slot];
    if (a === 'primary') { if (S.col === 'slots') { S.col = 'cands'; const cands = candidates(slot.id); S.cand = Math.max(0, cands.findIndex((c) => (c ? c.uid : null) === g.inv.equip[slot.id])); } else { const c = candidates(slot.id)[S.cand]; g.equipSlot(slot.id, c ? c.uid : null); S.col = 'slots'; } }
    if (a === 'clear' && S.col === 'slots') g.equipSlot(slot.id, null);
    render();
  }

  function open(mode) { const g = G(); if (!g) return; S.isOpen = true; S.mode = mode || 'inventory'; S.col = 'slots'; root.classList.add('on'); fit(); render(); }
  function close() { S.isOpen = false; root.classList.remove('on'); G().save(); }
  function tick() {
    const g = G(), IN = g.IN, n = IN.nav();
    const raw = (c) => IN.rawPressed(c);
    if (raw('Tab') || raw('Pad8')) { S.mode = S.mode === 'inventory' ? 'equipment' : 'inventory'; return render(); }
    if ((IN.pressed('inventory') && S.mode === 'inventory' && !raw('Pad8')) || (IN.pressed('equipment') && S.mode === 'equipment')) return close();
    if (IN.pressed('inventory') && !raw('Pad8')) { S.mode = 'inventory'; return render(); }
    if (IN.pressed('equipment')) { S.mode = 'equipment'; return render(); }
    if (n.back) return act('close');
    if (S.mode === 'inventory') {
      const len = itemsInView().length;
      if (n.up || n.down) { S.cur = Math.max(0, Math.min(len - 1, S.cur + n.down - n.up)); render(); }
      const dc = n.right + n.tabR - n.left - n.tabL; if (dc) { S.cat = (((S.cat + dc) % CATS().length) + CATS().length) % CATS().length; S.cur = 0; render(); }
      if (n.ok) act('primary');
      if (raw('KeyF') || raw('Pad3')) act('quick');
      if (raw('KeyX') || raw('Pad2')) act('drop');
      if (raw('KeyZ') || raw('Pad6')) act('sort');
      if (raw('KeyG') || raw('Pad7')) act('filter');
      if (raw('KeyV') || raw('Pad11')) act('inspect');
    } else {
      const SL = g.ITEMS.SLOTS; if (glass && (n.tabL || n.tabR)) glass.turn(n.tabR ? 1 : -1);
      if (S.col === 'slots') { if (n.up || n.down) { S.slot = (((S.slot + n.down - n.up) % SL.length) + SL.length) % SL.length; render(); } if (n.right) act('primary'); }
      else { const len = candidates(SL[S.slot].id).length; if (n.up || n.down) { S.cand = (((S.cand + n.down - n.up) % len) + len) % len; render(); } if (n.left) { S.col = 'slots'; render(); } }
      if (n.ok) act('primary');
      if (raw('Delete') || raw('Pad2')) act('clear');
    }
  }
  G() && G().IN.onDevice(() => S.isOpen && render());
  return { get isOpen() { return S.isOpen; }, open, close, tick, state: S, render, css, detail, icon, tryOn, get mirror() { return glass; } };
})();
