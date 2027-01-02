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
  // the bag and the gear: cards on the left, the thing itself in the middle, its numbers on the right (ui.css colours it)
  const own = `
  #iv .stg>div{position:absolute}
  #iv .top{left:0;right:0;top:0;height:120px;padding:0;display:block}
  #iv .top h1{position:absolute;left:36px;top:18px}
  #iv .top nav{position:absolute;left:640px;right:250px;top:30px;display:flex;justify-content:center;align-items:center;gap:6px}
  #iv .coin{position:absolute;right:50px;top:36px}
  #iv .L{left:40px;top:132px;width:520px;height:696px;padding:14px;display:flex;flex-direction:column}
  #iv .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:108px;gap:8px;align-content:start;padding:3px}
  #iv .grid.worn{grid-auto-rows:92px;flex:none;margin-bottom:12px}
  #iv .list.grid{flex:1;min-height:0}
  #iv .tile{position:relative;cursor:pointer;overflow:hidden}
  #iv .tile .art{position:absolute;left:8px;right:8px;top:6px;bottom:30px;display:flex;align-items:center;justify-content:center}
  #iv .tile .art img,#iv .tile .art canvas{width:100%;height:100%;min-height:0;object-fit:contain}
  #iv .tile .nm{position:absolute;left:7px;right:7px;bottom:3px;display:flex;justify-content:space-between;align-items:flex-end;gap:4px;font-size:15px;line-height:1.05}
  #iv .tile .nm span{min-width:0;overflow-wrap:anywhere}
  #iv .tile i{position:absolute;left:7px;top:3px;font-style:normal;font-size:13px}
  #iv .tile em{position:absolute;right:3px;top:3px;font-style:normal}
  #iv .empty{grid-column:1/-1}
  #iv .C,#iv.eqm .C{left:580px;top:132px;width:590px;height:696px;padding:0;display:flex;flex-direction:column;align-items:center;gap:8px}
  #iv .Rt,#iv.eqm .Rt{left:1190px;top:132px;width:370px;height:696px;padding:0;display:flex;flex-direction:row;gap:12px}
  #iv.two .C{width:250px}#iv.two .Rt{left:850px;width:710px}
  #iv .show{width:100%;flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
  #iv .show img,#iv .show canvas{width:86%;height:100%;min-height:0;object-fit:contain}
  #iv .say{margin:0;text-align:center;max-width:460px;flex:none}
  #iv .C .big.try{position:absolute;right:0;top:0}
  #iv .C .big.try canvas{width:88px!important;height:136px!important}
  #iv .me{width:100%;max-width:470px;flex:none}
  #iv.eqm .C .ttl{margin:0}#iv.eqm .C .mirror{margin-top:auto}#iv.eqm .C .me{margin-top:auto}
  #iv .C .cap{text-align:center;font-size:18px}#iv .C .cap small{display:block;font-size:14px}
  #iv .card{flex:1;min-width:0;position:relative;display:flex;flex-direction:column;padding:16px 0 4px}
  #iv .card .flag{position:absolute;left:0;right:0;top:-1px;text-align:center;font-size:13px;line-height:17px}
  #iv .card .hd{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:8px 16px 6px}
  #iv .card h2{margin:0;font-size:27px;line-height:1.05}
  #iv .card .k{font-size:15px}
  #iv .card .rar{flex:none;font-size:13px;padding:1px 9px}
  #iv .card .body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:0 16px 10px}
  #iv .card .parch{height:auto;padding:0;overflow:visible}
  #iv .stat{display:grid;grid-template-columns:1fr auto;align-items:end;margin:8px 0;font-size:16px}
  #iv .stat b small{margin-right:7px;font-size:13px}
  #iv .stat u{grid-column:1/-1;position:relative;height:4px;margin-top:3px}
  #iv .stat u i,#iv .stat u s{position:absolute;top:0;bottom:0;left:0}
  #iv .bot{left:40px;right:40px;top:842px;height:46px;justify-content:flex-end;gap:18px;flex-wrap:nowrap}
  #iv .bot .info{order:-1;margin:0 auto 0 0}`;
  const st = el('style', null, css); document.head.appendChild(st);
  document.head.appendChild(el('style', null, own));
  const root = el('div'); root.id = 'iv';
  root.innerHTML = `<div class="stg"><div class="top"></div><div class="L"></div><div class="C"></div><div class="Rt"></div><div class="bot"></div></div>`;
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
    return `<div class="parch"><div class="big"></div>${wearable(d) ? '<div class="big try"></div>' : ''}<div class="k">${esc(catName(d))}</div><h2>${esc(d.name)}</h2><div class="rar" style="color:${shadeR(R.color)}">${R.name}${e && e.qty > 1 ? ` · ×${e.qty}` : ''}${d.weight != null ? ` · weight ${d.weight}` : ''}</div><p>${esc(d.desc)}</p>${facts(e, d)}</div>`;
  }
  // everything known about it, under its name. The cards of the bag have bars for the numbers, so there they are left out of the table (slim)
  function facts(e, d, slim) {
    const g = G(); let h = '';
    if (d.cat === 'weapon') {
      const b = g.weaponBuild(d);
      const scaleTxt = Object.entries(d.scale).map(([k, gr]) => `${GN[k]} (${gr})`).join(', ');
      h += `<p class="eff">Damage grows with: <b>${esc(scaleTxt)}</b>.</p>`;
      if (!b.compat) h += `<p class="warn">Not suited to ${esc(g.styleName)}: −15% damage and +20% stamina per attack. You can still use it.</p>`;
      h += `<table><tr><td>Category</td><td>${esc(d.cls)}</td></tr><tr><td>Base damage</td><td>${d.dmg}${d.upgrade ? ` (+${d.upgrade})` : ''}</td></tr><tr><td>Your attack</td><td>${b.atk}</td></tr><tr><td>Attack speed</td><td>${esc(d.speed)}</td></tr><tr><td>Reach</td><td>${b.range}${b.prof.ranged ? ' · shoots ' + b.prof.ranged.dist : ''}</td></tr><tr><td>Stamina / attack</td><td>${Math.round(d.stam * b.stamMul)}</td></tr><tr><td>Light combo</td><td>${b.prof.light.length} hits</td></tr><tr><td>Upgrade level</td><td>+${d.upgrade || 0}</td></tr><tr><td>Weapon skill</td><td>${esc(b.skill.name)}${d.skill ? ' (unique)' : ''}</td></tr></table>`;
    }
    if (d.cat === 'armor') h += `<table><tr><td>Slot</td><td>${d.part[0].toUpperCase() + d.part.slice(1)}</td></tr><tr><td>Defense</td><td>+${d.def}</td></tr><tr><td>Poise</td><td>+${d.poise}</td></tr><tr><td>Weight</td><td>${d.weight}</td></tr></table>`;
    if (d.forge) h += d.forge.f && window.SWORDS ? `<p class="eff"><b>Moves.</b> ${esc([d.forge.f, d.forge.y].map((m) => (SWORDS.MOVES[m] || {}).name || '?').join(' and '))}</p>` : '<p class="eff"><b>Moves.</b> None chosen yet.</p>';
    if (d.forge) h += d.forge.k ? '<p class="eff"><b>Black blade.</b> +15% damage, for good.</p>' : `<p class="eff"><b>Black blade training.</b> ${((e && e.xp) || 0).toLocaleString('en-US')} of ${FORGE.BLACK.need.toLocaleString('en-US')} hits with Armament Haki on, by a swordsman.</p>`;
    if (d.passive) h += `<p class="eff"><b>Passive.</b> ${esc(d.passive)}</p>`;
    if (d.cat === 'consumable') { h += `<p class="eff"><b>Effect.</b> ${esc(d.effect)}</p>`; const cd = g.player.cds[d.id]; h += `<table><tr><td>Quantity</td><td>${e ? e.qty : 0}${d.refill ? ' (refills at campfires)' : ''}</td></tr><tr><td>Use time</td><td>${d.use.time}s</td></tr>${d.use.cooldown ? `<tr><td>Cooldown</td><td>${d.use.cooldown}s${cd > 0 ? ` (${cd.toFixed(1)} left)` : ''}</td></tr>` : ''}<tr><td>Quick slot</td><td>${quickOf(e) || '—'}</td></tr></table><p style="font-size:15px;color:var(--dim)">Only usable when you are free to act: not mid-attack, mid-roll or staggered.</p>`; }
    { const U = MATERIALS.uses(d.id); if (d.cat === 'material' || U.length) { const from = d.from || []; h += `<table>${d.group ? `<tr><td>Kind</td><td>${esc(MATERIALS.GROUPS[d.group])}</td></tr>` : ''}${MATERIALS.worth(d.id) ? `<tr><td>Worth</td><td>about ${MATERIALS.worth(d.id).toLocaleString('en-US')} Berry</td></tr>` : ''}${U.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table>`; if (d.later) h += `<p class="eff"><b>Not yet.</b> ${esc(d.later)}.</p>`; else if (from.length) h += `<p class="eff"><b>Where to find it.</b> ${from.map(esc).join('. ')}.</p>`; else if (!U.length) h += '<p class="eff">A curiosity. Nobody on your ship knows what to do with it yet.</p>'; } }
    if (d.cat === 'quest') h += `<p class="eff">Quest item. It can't be dropped.</p>`;
    if (S.inspect) h += `<p style="font-size:15px;color:var(--dim);border-top:1px dashed rgba(58,33,14,.4);padding-top:6px">Item id: ${esc(d.id)} · ${g.ITEMS.isStack(d) ? 'stacks up to ' + d.stack : 'does not stack'}${d.noDrop ? ' · cannot be dropped' : ''}${e && g.inv.slotOf(e.uid) ? ' · equipped in ' + g.inv.slotOf(e.uid) : ''}</p>`;
    return slim ? h.replace(/<tr><td>(Base damage|Reach|Stamina \/ attack|Defense|Poise|Weight)<\/td>.*?<\/tr>/g, '') : h;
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
  const COLS = 3, TABS = [['inventory', 'Inventory'], ['equipment', 'Equipment'], ['map', 'Map'], ['quests', 'Journal']];
  const rc = (d) => (d ? G().ITEMS.RARITY[d.rarity].color : '#77747c');
  // one thing as a card: its picture on the colour of its rarity, its name under it
  function tile(d, o = {}) {
    const t = el('div', 'tile' + (o.cur ? ' cur' : '') + (d ? '' : ' bare')); t.style.setProperty('--rc', rc(d));
    const art = el('span', 'art'); if (d) art.appendChild(icon(d, 96)); t.appendChild(art);
    if (o.top) t.appendChild(el('i', null, esc(o.top)));
    if (o.tags) t.appendChild(el('em', null, o.tags));
    t.appendChild(el('div', 'nm', `<span>${d ? esc(d.name) : esc(o.empty || 'Empty')}</span><b>${o.q || ''}</b>`));
    return t;
  }
  let most = null;
  const best = () => most || (most = Object.values(G().DB).filter((w) => w.cat === 'weapon' && !w.hidden).reduce((m, w) => { const b = G().weaponBuild(w); return { dmg: Math.max(m.dmg, w.dmg), range: Math.max(m.range, b.range), stam: Math.max(m.stam, w.stam), weight: Math.max(m.weight, w.weight || 0) }; }, { dmg: 1, range: 1, stam: 1, weight: 1 }));
  // the numbers that can be drawn as a line: [name, value, the other one's value, the full line, more is better]
  function measures(d, o) {
    const g = G(), M = best();
    if (d.cat === 'weapon') { const b = g.weaponBuild(d), c = o && o.cat === 'weapon' ? g.weaponBuild(o) : null; return [['Damage', d.dmg, c && o.dmg, M.dmg, true], ['Reach', b.range, c && c.range, M.range, true], ['Stamina / attack', Math.round(d.stam * b.stamMul), c && Math.round(o.stam * c.stamMul), M.stam * 1.2, false], ['Weight', d.weight, c && o.weight, M.weight, false]]; }
    if (d.cat === 'armor') { const c = o && o.cat === 'armor' ? o : null; return [['Defense', d.def, c && c.def, 40, true], ['Poise', d.poise, c && c.poise, 30, true], ['Weight', d.weight, c && c.weight, 15, false]]; }
    return d.weight != null ? [['Weight', d.weight, null, 15, false]] : [];
  }
  function bars(d, o) {
    return measures(d, o).map(([n, v, w, max, up]) => {
      const pc = (x) => Math.max(2, Math.min(100, (x / max) * 100)), diff = w == null ? 0 : +(v - w).toFixed(1), cls = !diff ? '' : (diff > 0) === up ? 'up' : 'dn';
      return `<div class="stat"><span>${n}</span><b>${diff ? `<small class="${cls}">${diff > 0 ? '+' : ''}${diff}</small>` : ''}${v}</b><u><i style="width:${pc(diff > 0 ? w : v)}%"></i>${diff ? `<s class="${cls}" style="left:${pc(Math.min(v, w))}%;width:${Math.abs(pc(v) - pc(w))}%"></s>` : ''}</u></div>`;
    }).join('');
  }
  function card(e, d, o = {}) {
    const g = G(), R = g.ITEMS.RARITY[d.rarity];
    const c = el('div', 'card' + (o.on ? ' on' : '')); c.style.setProperty('--rc', R.color);
    c.innerHTML = `${o.on ? '<div class="flag">Equipped</div>' : ''}<div class="hd"><div><h2>${esc(d.name)}</h2><div class="k">${esc(catName(d))}${e && e.qty > 1 ? ` · ×${e.qty}` : ''}</div></div><span class="rar" style="color:${shadeR(R.color)}">${R.name}</span></div><div class="body">${bars(d, o.against)}${o.more || ''}<div class="parch">${facts(e, d, true)}</div></div>`;
    return c;
  }
  function header() {
    const g = G(), pad = g.IN.device === 'pad';
    $s('.top').innerHTML = `<h1>${S.mode === 'inventory' ? 'Inventory' : 'Equipment'}</h1><nav>${TABS.map(([id, n]) => `<span class="mode ${S.mode === id ? 'on' : ''}" data-mode="${id}">${n}</span>`).join('')}<span class="pr"><span class="${pad ? 'pad' : 'key'}">${pad ? 'View' : 'Tab'}</span></span></nav><span class="coin"></span>`;
    const ci = $s('.coin'); ci.appendChild(icon({ id: '_coins', icon: ['coins'], cat: 'x' }, 27)); ci.appendChild(el('span', null, `${g.inv.coins} ${g.ITEMS.CURRENCY.name}`));
    root.querySelectorAll('[data-mode]').forEach((m) => (m.onclick = () => go(m.dataset.mode)));
  }
  function go(id) { if (id === 'inventory' || id === 'equipment') { S.mode = id; S.col = 'slots'; return render(); } close(); G().openMenu(id); }
  function render() {
    const g = G(); if (!g) return; header();
    root.classList.toggle('eqm', S.mode === 'equipment'); if (S.mode === 'inventory') renderInv(); else renderEq();
  }
  function art(C, d, text) {
    C.innerHTML = ''; const a = el('div', 'show'); a.style.setProperty('--rc', rc(d)); if (d) a.appendChild(icon(d, 360)); C.appendChild(a);
    C.appendChild(el('p', 'say', text));
  }
  function renderInv() {
    const g = G(), L = $s('.L'), C = $s('.C'), Rt = $s('.Rt');
    const list = itemsInView(); S.cur = Math.max(0, Math.min(S.cur, list.length - 1));
    L.innerHTML = '<div class="sec">Equipped</div>';
    const worn = el('div', 'grid worn');
    g.ITEMS.SLOTS.filter((s) => ['main', 'off', 'third'].includes(s.id)).forEach((s) => {
      const w = g.inv.get(g.inv.equip[s.id]), t = tile(g.inv.def(w), { empty: s.name });
      if (w) t.onclick = () => { S.cat = 0; S.filter = 0; S.cur = Math.max(0, itemsInView().findIndex((x) => x.uid === w.uid)); render(); };
      worn.appendChild(t);
    });
    L.appendChild(worn);
    const cats = el('div', 'cats'); CATS().forEach((c, i) => { const b = el('div', 'cat' + (i === S.cat ? ' on' : '')); b.title = c.name; b.appendChild(icon({ id: '_cat' + c.id, icon: [c.icon] }, 27)); b.onclick = () => { S.cat = i; S.cur = 0; render(); }; cats.appendChild(b); });
    L.appendChild(cats);
    L.appendChild(el('div', 'catname', `<b>${CATS()[S.cat].name}</b><span>Sort: ${SORTS[S.sort]} · ${FILTERS[S.filter]}</span>`));
    const box = el('div', 'list grid');
    if (!list.length) box.appendChild(el('div', 'empty', 'Nothing in this category yet.'));
    list.forEach((e, i) => {
      const d = g.inv.def(e), sl = g.inv.slotOf(e.uid), q = quickOf(e);
      const t = tile(d, { cur: i === S.cur, q: g.ITEMS.isStack(d) || e.qty > 1 ? '×' + e.qty : '', tags: `${sl && !sl.startsWith('q') ? '<span class="tag">E</span>' : ''}${q ? `<span class="tag">Q${q.replace(/\D/g, '')}</span>` : ''}${d.cat === 'weapon' && !g.styleCompat(d) ? '<span class="tag warn">!</span>' : ''}` });
      t.onclick = () => { S.cur = i; render(); }; t.ondblclick = () => { S.cur = i; act('primary'); };
      box.appendChild(t);
    });
    L.appendChild(box);
    const e = list[S.cur], d = e && g.inv.def(e);
    art(C, d, d ? esc(d.desc) : 'Pick up items in the world: enemies, chests and glowing spots on the island.');
    if (wearable(d)) { C.appendChild(el('div', 'big try')); const at = g.inv.slotOf(e.uid); tryOn(C, d, MIRROR.fitted(at && !at.startsWith('q') ? g.inv.equip : MIRROR.tried(g.inv.autoSlot(e), e.uid))); }
    const me = el('div', 'me'); me.innerHTML = charBlock(); C.appendChild(me);
    Rt.innerHTML = ''; root.classList.remove('two');
    if (d) {
      const at = g.inv.slotOf(e.uid), on = !!at && !at.startsWith('q');
      if (wearable(d)) {
        const slot = on ? at : g.inv.autoSlot(e), ce = g.inv.get(g.inv.equip[slot]), cur = g.inv.def(ce);
        const more = `<div class="sec">${on ? 'If you unequip it' : `Compared with your ${esc(slotName(slot))}`}</div>${compareRows(slot, on ? null : e.uid)}`;
        Rt.appendChild(card(e, d, { on, against: on ? null : cur, more }));
        if (!on && cur) { root.classList.add('two'); Rt.appendChild(card(ce, cur, { on: true })); }
      } else {
        const more = d.cat !== 'consumable' ? '' : `<div class="sec">Quick slots</div>` + [1, 2, 3, 4].map((i) => { const qd = g.inv.def(g.inv.get(g.inv.equip['q' + i])); return `<div class="kv2" style="grid-template-columns:1fr"><div><span>Slot ${i}${g.quick() === i - 1 ? ' (active)' : ''}</span><b>${qd ? esc(qd.name) + ' ×' + g.inv.get(g.inv.equip['q' + i]).qty : '—'}</b></div></div>`; }).join('') + `<p class="pas">${g.IN.device === 'pad' ? 'Y' : 'F'} puts this item in the next free slot. In game: ${g.IN.name(g.IN.binds.heal.kb)} uses the active slot, ${g.IN.name(g.IN.binds.quickNext.kb)} switches slot, 1–4 use a slot.</p>`;
        Rt.appendChild(card(e, d, { more }));
      }
    }
    const pl = primaryLabel(e, d);
    const crew = d && d.forge ? g.nearby() : [], to = crew.length ? crew[(S.to || 0) % crew.length] : null; // a forged blade can be handed to a crewmate who is here
    $s('.bot').innerHTML = [pl && prompt(['Enter', 'A'], pl, 'primary'), to && prompt(['H', 'LS'], `Hand to ${esc(to.name)}`, 'hand'), crew.length > 1 && prompt(['J', 'J'], 'Someone else', 'who'), d && d.forge && prompt(['T', 'Y'], 'Choose its moves', 'moves'), d && d.cat === 'consumable' && prompt(['F', 'Y'], 'Quick slot', 'quick'), d && !d.noDrop && prompt(['X', 'X'], 'Drop one', 'drop'), prompt(['Q / E', 'LB / RB'], 'Category'), prompt(['Z', 'LT'], 'Sort', 'sort'), prompt(['G', 'RT'], 'Filter', 'filter'), d && prompt(['V', 'RS'], S.inspect ? 'Hide details' : 'Inspect', 'inspect'), prompt(['Esc', 'B'], 'Close', 'close')].filter(Boolean).join('') + `<span class="info">${g.inv.items.length} items</span>`;
    bindBot();
    const c = box.children[S.cur]; if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' });
  }
  const slotName = (id) => (G().ITEMS.SLOTS.find((s) => s.id === id) || { name: id }).name;
  function candidates(slotId) { const g = G(); return [null, ...g.inv.items.filter((e) => g.inv.canEquip(slotId, e))]; }
  function renderEq() {
    const g = G(), L = $s('.L'), C = $s('.C'), Rt = $s('.Rt'), SL = g.ITEMS.SLOTS, slot = SL[S.slot], choosing = S.col === 'cands';
    const cands = candidates(slot.id); S.cand = Math.max(0, Math.min(S.cand, cands.length - 1));
    L.innerHTML = `<div class="sec">${choosing ? `Swap ${esc(slot.name)}` : 'Slots'}</div>${choosing && slot.note ? `<div class="pas">${esc(slot.note)}</div>` : ''}`;
    const box = el('div', 'list grid');
    if (!choosing) SL.forEach((s, i) => {
      const e = g.inv.get(g.inv.equip[s.id]), d = g.inv.def(e);
      const t = tile(d, { cur: i === S.slot, top: s.name + (s.quick != null && g.quick() === s.quick ? ' · active' : ''), q: d && s.quick != null ? '×' + e.qty : '' });
      t.onclick = () => { S.slot = i; S.col = 'cands'; S.cand = 0; render(); };
      box.appendChild(t);
    });
    else cands.forEach((e, i) => {
      const d = e && g.inv.def(e), on = (e ? e.uid : null) === g.inv.equip[slot.id];
      const other = e && g.inv.slotOf(e.uid) && g.inv.slotOf(e.uid) !== slot.id && !g.inv.slotOf(e.uid).startsWith('q') ? slotName(g.inv.slotOf(e.uid)) : '';
      const t = tile(d, { cur: i === S.cand, empty: 'Unequip', top: other ? 'in ' + other : '', q: d && g.ITEMS.isStack(d) ? '×' + e.qty : d && d.weight != null ? d.weight : '', tags: d ? `${on ? '<span class="tag">E</span>' : ''}${d.cat === 'weapon' && !g.styleCompat(d) ? '<span class="tag warn">unsuited</span>' : ''}` : '' });
      t.onclick = () => { S.cand = i; render(); }; t.ondblclick = () => { S.cand = i; act('primary'); };
      box.appendChild(t);
    });
    L.appendChild(box);
    const sel = choosing ? cands[S.cand] : g.inv.get(g.inv.equip[slot.id]);
    const sd = sel && g.inv.def(sel);
    const trying = choosing && slot.quick == null, worn = sel && g.inv.equip[slot.id] === sel.uid;
    { // the pirate, wearing what is highlighted
      C.innerHTML = `<div class="ttl">${esc(g.PC.name)}</div>`; glass = glass || MIRROR.make({ w: 59, h: 92, z: 5 }); C.appendChild(glass.el); glass.show(MIRROR.fitted(trying ? MIRROR.tried(slot.id, sel ? sel.uid : null) : g.inv.equip));
      C.appendChild(el('div', 'cap', trying && !worn ? (sd ? `${esc(sd.name)}<small>Trying it on</small>` : `Nothing here<small>${esc(slot.name)}</small>`) : 'What you wear now')); C.appendChild(el('div', 'bot2', prompt(['Q / E', 'LB / RB'], 'Turn', 'turn'))); C.querySelector('[data-act]').onclick = () => act('turn');
      const me = el('div', 'me'); me.innerHTML = charBlock(); C.appendChild(me); }
    Rt.innerHTML = ''; root.classList.remove('two');
    const oe = g.inv.get(g.inv.equip[slot.id]), od = g.inv.def(oe);
    if (sd) {
      const more = trying && !worn ? `<div class="sec">If you equip it</div>${compareRows(slot.id, sel.uid, sd.passive ? [sd.passive] : [])}` : '';
      Rt.appendChild(card(sel, sd, { on: worn, against: trying && !worn ? od : null, more }));
      if (trying && !worn && od) { root.classList.add('two'); Rt.appendChild(card(oe, od, { on: true })); }
    } else Rt.appendChild(el('div', 'card', `<div class="body">${trying ? `<div class="sec">If you leave it empty</div>${compareRows(slot.id, null, [])}` : `<div class="pas">${slot.quick != null ? 'Empty. Choose a consumable to use it in combat.' : 'Nothing equipped. Press Enter / A to choose.'}</div>`}</div>`));
    $s('.bot').innerHTML = [prompt(['Enter', 'A'], choosing ? 'Equip' : 'Choose item', 'primary'), !choosing && prompt(['Del', 'X'], 'Unequip slot', 'clear'), prompt(['↑ ↓ ← →', 'D-pad'], 'Move'), prompt(['Esc', 'B'], choosing ? 'Back to slots' : 'Close', 'close')].filter(Boolean).join('');
    bindBot();
    const cc = box.children[choosing ? S.cand : S.slot]; if (cc) cc.scrollIntoView({ block: 'nearest' });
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
      if (a === 'who') { S.to = (S.to || 0) + 1; return render(); }
      if (a === 'moves') { if (!d.forge) return; close(); SHIPUI.open('bladeart', e.uid); return; }
      if (a === 'hand') { const crew = d.forge ? g.nearby() : [], to = crew[(S.to || 0) % (crew.length || 1)]; if (to) g.hand(e.uid, to.id); return render(); }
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
    if (raw('Tab') || raw('Pad8')) return go(TABS[(TABS.findIndex((t) => t[0] === S.mode) + 1) % TABS.length][0]);
    if ((IN.pressed('inventory') && S.mode === 'inventory' && !raw('Pad8')) || (IN.pressed('equipment') && S.mode === 'equipment')) return close();
    if (IN.pressed('inventory') && !raw('Pad8')) { S.mode = 'inventory'; return render(); }
    if (IN.pressed('equipment')) { S.mode = 'equipment'; return render(); }
    if (n.back) return act('close');
    const move = (at, len) => Math.max(0, Math.min(len - 1, at + n.right - n.left + (n.down - n.up) * COLS));
    if (S.mode === 'inventory') {
      if (n.up || n.down || n.left || n.right) { S.cur = move(S.cur, itemsInView().length); render(); }
      const dc = n.tabR - n.tabL; if (dc) { S.cat = (((S.cat + dc) % CATS().length) + CATS().length) % CATS().length; S.cur = 0; render(); }
      if (n.ok) act('primary');
      if (raw('KeyH') || raw('Pad10')) act('hand');
      if (raw('KeyJ')) act('who');
      if (raw('KeyF') || raw('Pad3')) act('quick');
      if (raw('KeyX') || raw('Pad2')) act('drop');
      if (raw('KeyT') || raw('Pad3')) act('moves');
      if (raw('KeyZ') || raw('Pad6')) act('sort');
      if (raw('KeyG') || raw('Pad7')) act('filter');
      if (raw('KeyV') || raw('Pad11')) act('inspect');
    } else {
      const SL = g.ITEMS.SLOTS; if (glass && (n.tabL || n.tabR)) glass.turn(n.tabR ? 1 : -1);
      if (n.up || n.down || n.left || n.right) { if (S.col === 'slots') S.slot = move(S.slot, SL.length); else S.cand = move(S.cand, candidates(SL[S.slot].id).length); render(); }
      if (n.ok) act('primary');
      if (raw('Delete') || raw('Pad2')) act('clear');
    }
  }
  G() && G().IN.onDevice(() => S.isOpen && render());
  return { get isOpen() { return S.isOpen; }, open, close, tick, state: S, render, css, detail, facts, icon, tryOn, get mirror() { return glass; } };
})();
