// Mare dei Sogni — Level Up, Respec and Character screens. Reads the game through window.GAME, changes it only via GAME.levelUp and GAME.respec.
// alloc = in Level Up the points being bought, in Respec the whole hand of bought points. pin = a build kept aside to compare with (not saved).
'use strict';
window.LVUI = (() => {
  const G = () => window.GAME;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const css = `
  #lv{position:fixed;inset:0;z-index:21;display:none;background:radial-gradient(ellipse at 30% 40%,rgba(20,26,40,.93),rgba(4,6,10,.97))}
  #lv.on{display:block;animation:lvf .2s}@keyframes lvf{from{opacity:0}}
  #lv .stg{position:absolute;left:50%;top:50%;width:1600px;height:900px;font-size:20px}
  #lv .fr{position:absolute;background:linear-gradient(180deg,rgba(20,52,92,.95),rgba(10,28,54,.96));border:4px solid var(--brown2);box-shadow:0 0 0 3px #120c06,inset 0 0 0 2px rgba(210,169,78,.22)}
  #lv .top{left:20px;right:20px;top:14px;height:70px;display:flex;align-items:center;gap:14px;padding:0 18px}
  #lv .top h1{font-family:'Bangers',sans-serif;font-weight:400;font-size:52px;color:var(--gold);margin:0 18px 0 0;line-height:1}
  #lv .mode{padding:6px 16px;border:2px solid #3a3226;background:rgba(0,0,0,.3);font-size:19px;cursor:pointer}
  #lv .mode.on{border-color:var(--gold);color:var(--gold);background:rgba(210,169,78,.12)}
  #lv .coin{margin-left:auto;font-size:22px;color:var(--gold);display:flex;align-items:center;gap:8px}
  #lv .L{left:20px;top:98px;width:400px;height:700px;padding:16px;display:flex;flex-direction:column;align-items:center}
  #lv .C{left:436px;top:98px;width:560px;height:700px;padding:16px;display:flex;flex-direction:column}
  #lv .Rt{left:1012px;top:98px;width:568px;height:700px;padding:14px;display:flex;flex-direction:column;gap:6px;overflow-y:auto}#lv .Rt>*{flex:none}
  #lv .bot{left:20px;right:20px;top:812px;height:72px;display:flex;align-items:center;gap:12px;padding:0 16px}
  #lv .stage{width:250px;height:300px;position:relative;background:radial-gradient(ellipse at 50% 80%,rgba(210,169,78,.18),transparent 60%),linear-gradient(#0d1220,#151c2c);border:3px solid #2e2618;display:grid;place-items:end center;overflow:hidden}
  #lv .stage::after{content:"";position:absolute;left:30px;right:30px;bottom:22px;height:14px;border-radius:50%;background:rgba(0,0,0,.45)}
  #lv .stage canvas{width:240px;height:320px;image-rendering:pixelated;margin-bottom:-6px;position:relative;z-index:1}
  #lv .who{font-family:'Bangers',sans-serif;font-size:44px;color:var(--parch);margin:10px 0 0;line-height:1}
  #lv .sub{font-size:16px;color:var(--dim);text-align:center}
  #lv .lkv{width:100%;margin-top:12px;font-size:19px}
  #lv .lkv div{display:flex;justify-content:space-between;align-items:center;padding:5px 6px;border-bottom:1px solid #2a2418}
  #lv .lkv span{color:var(--dim)}#lv .lkv b{font-weight:600}
  #lv .arr{color:var(--gold2);margin:0 6px}
  #lv .up{color:var(--good)}#lv .dn{color:var(--bad)}#lv .eqv{color:#5a5242}
  #lv .ttl{font-family:'Bangers',sans-serif;font-size:34px;color:var(--gold);margin:0 0 6px}
  #lv .at{display:grid;grid-template-columns:44px 1fr 56px 22px 56px 92px;align-items:center;gap:6px;padding:8px 8px;margin:3px 0;border:2px solid transparent;border-left:4px solid #3a3226;background:rgba(0,0,0,.22);cursor:pointer}
  #lv .at.cur{border-color:var(--gold);border-left-color:var(--gold);background:linear-gradient(90deg,rgba(210,169,78,.25),rgba(210,169,78,.02) 90%)}
  #lv .at canvas{width:36px;height:36px;image-rendering:pixelated;background:#0b0e15;border:2px solid #2e2618;padding:2px}
  #lv .at .nm{font-size:21px}#lv .at .nm small{display:block;font-size:13px;color:var(--dim);letter-spacing:2px}
  #lv .at .v{text-align:right;font-size:24px}#lv .at .v.n{color:var(--good)}
  #lv .at .ctr{display:flex;gap:4px;justify-content:flex-end}
  #lv .btn{width:40px;height:36px;display:grid;place-items:center;border:2px solid #5a4a2e;background:#1a1610;color:var(--parch);font-size:24px;cursor:pointer;user-select:none}
  #lv .btn:hover{border-color:var(--gold)}#lv .btn.off{opacity:.3;pointer-events:none}
  #lv .at.cap .v{color:var(--gold)}
  #lv .sumbox{margin-top:auto;border:2px solid #3a3226;background:rgba(0,0,0,.3);padding:12px 14px;font-size:19px}
  #lv .sumbox div{display:flex;justify-content:space-between;padding:2px 0}
  #lv .warn{color:var(--bad);font-size:16px;min-height:22px;margin-top:6px}
  #lv .parch{background:linear-gradient(180deg,var(--parch),#c9b07a);color:#2a1c10;border:3px solid #5a3e1e;box-shadow:inset 0 0 30px rgba(90,60,20,.45),0 0 0 2px #120c06;padding:14px 18px;position:relative}
  #lv .parch h2{font-family:'Bangers',sans-serif;font-weight:400;font-size:40px;margin:0;line-height:1;color:#3a210e}
  #lv .parch p{font-size:17px;line-height:1.3;margin:6px 0}
  #lv .parch ul{margin:4px 0 0 18px;padding:0;font-size:15px;line-height:1.25;columns:2;column-gap:28px}
  #lv .cmp{width:100%;border-collapse:collapse;font-size:15px}
  #lv .cmp td{padding:0 6px;line-height:15px;border-bottom:1px solid #2a2418}
  #lv .cmp td:nth-child(2),#lv .cmp td:nth-child(4){text-align:right}
  #lv .cmp td:nth-child(3){text-align:center;color:var(--gold2);width:30px}
  #lv .cmp td:nth-child(5){text-align:right;width:70px;font-weight:700}
  #lv .cmp th{font-weight:400;color:var(--dim);font-size:13px;text-align:right}
  #lv .cmp.two{font-size:14px}#lv .cmp td.pin{text-align:right;color:var(--gold);width:70px}
  #lv .pinline{font-size:14px;color:var(--dim)}
  #lv .cmp tr.hl td{background:rgba(127,196,106,.08)}
  #lv .sec{font-size:15px;letter-spacing:3px;text-transform:uppercase;color:var(--gold2);display:flex;align-items:center;gap:8px;margin-top:2px}
  #lv .sec::after{content:"";flex:1;height:2px;background:linear-gradient(90deg,var(--gold2),transparent)}
  #lv .bk{width:100%;border-collapse:collapse;font-size:17px}
  #lv .bk th{font-weight:400;color:var(--dim);font-size:13px;letter-spacing:1px;padding:4px 3px;text-align:right}
  #lv .bk td{padding:5px 3px;border-bottom:1px solid #2a2418;text-align:right}
  #lv .bk td:first-child,#lv .bk th:first-child{text-align:left}
  #lv .bk td.t{color:var(--gold);font-size:21px}
  #lv .bk .z{color:#4a4436}
  #lv .eql div{display:flex;justify-content:space-between;padding:3px 4px;border-bottom:1px solid #2a2418;font-size:17px}
  #lv .eql span{color:var(--dim)}
  #lv .bot .pr{font-size:16px;cursor:pointer}
  #lv .bot .info{margin-left:auto;font-size:15px;color:var(--dim)}
  #lv .dlg{position:absolute;inset:0;background:rgba(0,0,0,.6);display:none;place-items:center;z-index:5}
  #lv .dlg.on{display:grid}
  #lv .dlg .box{width:620px;padding:24px 28px;text-align:center}
  #lv .dlg h3{font-family:'Bangers',sans-serif;font-weight:400;font-size:46px;color:var(--gold);margin:0 0 8px}
  #lv .dlg p{font-size:20px;margin:8px 0 16px}
  #lv .dlg .row{display:flex;gap:14px;justify-content:center}
  #lv .dlg .b{padding:8px 20px;border:2px solid #5a4a2e;background:#1a1610;cursor:pointer;font-size:19px}
  #lv .dlg .b.cur{border-color:var(--gold);color:var(--gold);background:rgba(210,169,78,.15)}
  #lv .pulse{animation:lvp .5s}@keyframes lvp{0%{text-shadow:0 0 0 var(--gold)}40%{text-shadow:0 0 12px var(--gold);transform:scale(1.15)}100%{}}
  #lv .pass{display:grid;grid-template-columns:76px 44px 1fr;align-items:center;gap:8px;padding:5px 8px;margin-top:3px;background:rgba(0,0,0,.22);font-size:19px}
  #lv .pass .ic{display:grid;place-items:center;height:38px}#lv .pass .ic>*{width:36px;height:36px;object-fit:contain;image-rendering:pixelated}
  `;
  document.head.appendChild(el('style', null, css));
  const root = el('div'); root.id = 'lv';
  root.innerHTML = `<div class="stg"><div class="fr top"></div><div class="fr L"></div><div class="fr C"></div><div class="fr Rt"></div><div class="fr bot"></div><div class="dlg"><div class="fr box" style="position:relative"></div></div></div>`;
  document.body.appendChild(root);
  const $s = (q) => root.querySelector(q), stg = $s('.stg');
  function fit() { const s = Math.min(innerWidth / 1600, innerHeight / 900); stg.style.transform = `translate(-50%,-50%) scale(${s})`; }
  addEventListener('resize', fit); fit();

  const S = { isOpen: false, mode: 'level', sel: 0, alloc: {}, confirm: false, dlgSel: 1, msg: '', got: '', atPost: false, pin: null };
  const ATTRS = () => G().PROG.ATTRS;
  const zero = () => Object.fromEntries(ATTRS().map((a) => [a.id, 0]));
  const count = () => Object.values(S.alloc).reduce((a, b) => a + b, 0);
  const re = () => S.mode === 'respec', editing = () => S.mode === 'level' || re();
  const bought = () => ({ ...G().prog.bought });
  const unspent = () => (re() ? G().level() - 1 - count() : 0);
  const total = () => (re() ? 0 : G().PROG.costRange(G().level(), count()));
  const preview = () => { const g = G(), o = {}; for (const a of ATTRS()) o[a.id] = (re() ? g.CREATION[a.id].total : g.A[a.id]) + (S.alloc[a.id] || 0); return o; };
  const changed = () => ATTRS().some((a) => preview()[a.id] !== G().A[a.id]);
  const cur = () => G().inv.coins;
  const prompt = (k, txt, act) => { const pad = G().IN.device === 'pad', key = pad ? k[1] : k[0]; return key ? `<span class="pr" data-act="${act || ''}"><span class="${pad ? 'pad' : 'key'}">${key}</span>${txt}</span>` : ''; };
  const D = (a, b, good = true, fmt = (v) => v) => { const d = +(b - a).toFixed(2); return `<td>${fmt(a)}</td><td>${d ? '→' : ''}</td><td class="${d ? (d > 0) === good ? 'up' : 'dn' : ''}">${d ? fmt(b) : ''}</td><td class="${!d ? 'eqv' : (d > 0) === good ? 'up' : 'dn'}">${!d ? '' : (d > 0 ? '+' : '') + (Number.isInteger(d) ? d : d.toFixed(1))}</td>`; };

  // ---------- sprite (idle animation while open) ----------
  const spr = document.createElement('canvas'); spr.width = 48; spr.height = 64; const sctx = spr.getContext('2d');
  let raf = 0;
  function anim(t) { if (!S.isOpen) return; const g = G(); sctx.clearRect(0, 0, 48, 64); try { PX.draw(sctx, g.look(), { dir: 0, pose: 'idle', t, flat: true, x: 0, y: 0 }); } catch (e) {} raf = requestAnimationFrame(anim); }

  function topBar(title) {
    const g = G();
    $s('.top').innerHTML = `<h1>${title}</h1><span class="mode ${S.mode === 'level' ? 'on' : ''}" data-mode="level">Level Up</span><span class="mode ${re() ? 'on' : ''}" data-mode="respec">Respec</span><span class="mode ${S.mode === 'sheet' ? 'on' : ''}" data-mode="sheet">Character</span><span class="mode ${S.mode === 'pass' ? 'on' : ''}" data-mode="pass">Level pass</span><span class="mode" data-haki="1">Haki</span><span class="pr" style="font-size:15px"><span class="${g.IN.device === 'pad' ? 'pad' : 'key'}">${g.IN.device === 'pad' ? 'View' : 'Tab'}</span>switch</span><span class="coin"></span>`;
    const ci = $s('.coin'); ci.appendChild(PX.icon('coins', 3)); ci.appendChild(el('span', null, `${cur()} ${g.ITEMS.CURRENCY.name}`));
    root.querySelectorAll('[data-mode]').forEach((m) => (m.onclick = () => setMode(m.dataset.mode)));
    $s('[data-haki]').onclick = () => { close(); window.HAKIUI.open(); };
  }
  function leftPanel(showPreview) {
    const g = G(), L = $s('.L'), lvl = g.level(), n = showPreview && !re() ? count() : 0, cost = total();
    L.innerHTML = '';
    const st = el('div', 'stage'); st.appendChild(spr); L.appendChild(st);
    L.appendChild(el('div', 'who', esc(g.PC.name)));
    const race = (window.CC.RACES.find((r) => r.id === g.PC.race) || {}).name;
    L.appendChild(el('div', 'sub', `${esc(race || '')} · ${esc(g.styleDef.name)} · ${esc(g.PROG.buildLabel(showPreview ? preview() : g.A))}`));
    L.appendChild(el('div', 'lkv', `
      <div><span>Level</span><b>${lvl}${n ? `<span class="arr">→</span><span class="up">${lvl + n}</span>` : ''}</b></div>
      <div><span>${g.ITEMS.CURRENCY.name}</span><b>${cur()}${n ? `<span class="arr">→</span><span class="${cur() - cost < 0 ? 'dn' : ''}">${cur() - cost}</span>` : ''}</b></div>
      <div><span>Next level costs</span><b style="color:var(--gold)">${lvl + n >= g.PROG.CONFIG.levelMax ? 'Max level' : g.PROG.costFor(lvl + n)}</b></div>
      ${showPreview ? '' : `<div><span>HP</span><b>${Math.ceil(g.player.hp)} / ${g.stats.maxHp}</b></div><div><span>Stamina</span><b>${Math.ceil(g.player.st)} / ${g.stats.maxSt}</b></div>`}`));
  }

  // ---------- LEVEL UP ----------
  // the second job of each attribute, as rows of the stat table: [name, value from the stats, attributes that feed it]
  const pct = (v) => Math.round(v * 100);
  const SECOND = [['Stagger dealt bonus %', (q) => pct(q.stagMul - 1), 'str'], ['Recovery faster %', (q) => pct(1 - q.recMul), 'dex'], ['Fruit cooldowns shorter %', (q) => pct(1 - q.fruitCdMul), 'tec'], ["Conqueror's burst bonus %", (q) => pct(q.kingMul - 1), 'wil'], ['Hardening extra seconds', (q) => +q.hardAdd.toFixed(2), 'wil']];
  function renderLevel() {
    const g = G(), PROG = g.PROG, A = g.A, P = preview(), n = count(), cost = total(), lvl = g.level();
    topBar(re() ? 'Respec' : 'Level Up'); leftPanel(true);
    const C = $s('.C'); C.innerHTML = '<div class="ttl">Attributes</div>';
    const moved = changed();
    ATTRS().forEach((a, i) => {
      const have = S.alloc[a.id] || 0, add = P[a.id] - A[a.id], atCap = P[a.id] >= PROG.CONFIG.attrMax;
      const r = el('div', 'at' + (i === S.sel ? ' cur' : '') + (atCap ? ' cap' : ''));
      r.appendChild(PX.icon(a.icon, 4));
      r.appendChild(el('div', 'nm', `${a.name}<small>${a.short}${atCap ? ' · MAX' : ''}</small>`));
      r.appendChild(el('span', 'v', A[a.id]));
      r.appendChild(el('span', 'arr', add ? '→' : ''));
      r.appendChild(el('span', 'v' + (add > 0 ? ' n' : add < 0 ? ' dn' : ''), add ? P[a.id] : ''));
      const ctr = el('div', 'ctr'); const mi = el('span', 'btn' + (have ? '' : ' off'), '−'), pl = el('span', 'btn' + (atCap || (re() && !unspent()) ? ' off' : ''), '+');
      mi.onclick = (e) => { e.stopPropagation(); S.sel = i; adj(-1); }; pl.onclick = (e) => { e.stopPropagation(); S.sel = i; adj(1); };
      ctr.appendChild(mi); ctr.appendChild(pl); r.appendChild(ctr);
      r.onclick = () => { S.sel = i; render(); };
      r.onmousemove = () => { if (S.sel !== i) { S.sel = i; render(); } };
      C.appendChild(r);
    });
    const afford = cur() >= cost;
    if (re()) C.appendChild(el('div', 'sumbox', `<div><span style="color:var(--dim)">Points to place</span><b class="${unspent() ? 'up' : ''}">${unspent()}</b></div><div><span style="color:var(--dim)">Level</span><b>${lvl} (stays)</b></div><div><span style="color:var(--dim)">Price</span><b>Free while testing</b></div><div class="warn">${esc(S.msg || g.respecWhy())}</div>`));
    else C.appendChild(el('div', 'sumbox', `<div><span style="color:var(--dim)">Upgrades selected</span><b>${n}</b></div><div><span style="color:var(--dim)">Levels</span><b>${lvl}${n ? ' → ' + (lvl + n) : ''}</b></div><div><span style="color:var(--dim)">Total cost</span><b style="color:${n && !afford ? 'var(--bad)' : 'var(--gold)'}">${cost} ${g.ITEMS.CURRENCY.name}</b></div>${S.got && !n ? `<div class="up" style="font-size:16px">Level pass: ${esc(S.got)}</div>` : ''}<div class="warn">${S.msg || (n && !afford ? `You need ${cost - cur()} more ${g.ITEMS.CURRENCY.name}.` : !n ? 'Pick an attribute and press → or + to add a point.' : '')}</div>`));
    // right: attribute info + full stat preview
    const a = ATTRS()[S.sel], info = PROG.INFO[a.id], Rt = $s('.Rt');
    Rt.innerHTML = `<div class="parch"><h2>${a.name}</h2><p>${esc(info.long)}</p><ul>${info.effects.map((e) => `<li>${esc(e)}</li>`).join('')}</ul><p style="font-size:14px;color:var(--dim);margin-bottom:0">${a.short} ${A[a.id]} / ${PROG.CONFIG.attrMax} max. Points past 20 and 40 give less.</p></div>`;
    const now = g.stats, nx = g.computeStats(g.inv.equip, P), id = a.id;
    const rows = [
      ['Level', lvl, re() ? lvl : lvl + n, true, null],
      ['Max HP', now.maxHp, nx.maxHp, true, 'vit'], ['Max stamina', now.maxSt, nx.maxSt, true, 'end'], ['Stamina recovery /s', now.regen, nx.regen, true, 'end tec'],
      [`Attack · ${now.mb.w.name}`, now.mb.atk, nx.mb.atk, true, 'str dex tec'], now.ob && [`Attack · ${now.ob.w.name}`, now.ob.atk, nx.ob.atk, true, 'str dex tec'],
      ['Defense', now.def, nx.def, true, 'vit str end'], ['Poise', now.poise, nx.poise, true, 'str end wil'], ['Max equip load', now.maxLoad, nx.maxLoad, true, 'end str'],
      ['Heavy attack bonus %', Math.round((now.heavyMul - 1) * 100), Math.round((nx.heavyMul - 1) * 100), true, 'str'],
      ['Light attack stamina %', Math.round(now.lightStamMul * 100), Math.round(nx.lightStamMul * 100), false, 'dex'],
      ['Skill damage bonus %', Math.round((now.skillMul - 1) * 100), Math.round((nx.skillMul - 1) * 100), true, 'tec'],
      ['Critical damage ×', +now.critMul.toFixed(2), +nx.critMul.toFixed(2), true, 'tec'],
      ['Poison resistance %', Math.round(now.poisonRes * 100), Math.round(nx.poisonRes * 100), true, 'wil'],
      ['Stagger threshold ×', +now.staggerTh.toFixed(2), +nx.staggerTh.toFixed(2), true, 'wil'],
      ...SECOND.map(([l, f, by]) => [l, f(now), f(nx), true, by]),
      ['Devil Fruit damage ×', +g.fruitPower(A.wil, lvl).toFixed(2), +g.fruitPower(P.wil, re() ? lvl : lvl + n).toFixed(2), true, 'wil'],
    ].filter(Boolean);
    Rt.appendChild(el('div', 'sec', (re() ? moved : n) ? (re() ? 'Now → after respec' : 'Now → after upgrade') : 'Your stats'));
    // a pinned build stands in its own column, beside the one being made
    const pinned = S.pin && { stats: g.computeStats(g.inv.equip, S.pin.attrs), fruit: +g.fruitPower(S.pin.attrs.wil, S.pin.level).toFixed(2) };
    const pinOf = pinned ? [S.pin.level, ...[pinned.stats].flatMap((q) => [q.maxHp, q.maxSt, q.regen, q.mb.atk, ...(now.ob ? [q.ob.atk] : []), q.def, q.poise, q.maxLoad, Math.round((q.heavyMul - 1) * 100), Math.round(q.lightStamMul * 100), Math.round((q.skillMul - 1) * 100), +q.critMul.toFixed(2), Math.round(q.poisonRes * 100), +q.staggerTh.toFixed(2), ...SECOND.map(([, f]) => f(q))]), pinned.fruit] : null;
    Rt.appendChild(el('table', 'cmp' + (pinned ? ' two' : ''), (pinned ? '<tr><th></th><th>Now</th><th></th><th>This</th><th></th><th>Pinned</th></tr>' : '') + rows.map(([l, x, y, good, by], i) => `<tr class="${by && by.includes(id) ? 'hl' : ''}"><td>${esc(l)}</td>${D(x, y, good)}${pinOf ? `<td class="pin">${pinOf[i]}</td>` : ''}</tr>`).join('')));
    if (pinned) Rt.appendChild(el('div', 'pinline', `Pinned: ${ATTRS().map((q) => `${q.short} ${S.pin.attrs[q.id]}`).join(' · ')}`));
    $s('.bot').innerHTML = [prompt(['↑ ↓', 'D-pad ↑↓'], 'Attribute'), prompt(['← →', 'D-pad ←→'], 'Remove / add'), prompt(['Enter', 'A'], 'Confirm', 'confirm'), prompt(['R', 'X'], 'Reset', 'reset'), prompt(['C', 'Y'], S.pin ? 'Unpin' : 'Pin to compare', 'pin'), prompt(['Esc', 'B'], (re() ? moved : n) ? 'Cancel (free)' : 'Close', 'close')].join('') + `<span class="info">${re() ? 'Take points back with −, then place them again.' : 'Berry are only spent when you confirm.'}</span>`;
    bindBot();
  }
  function adj(d) {
    const g = G(), a = ATTRS()[S.sel], P = preview(); S.msg = '';
    if (d > 0 && re()) { if (!unspent()) { S.msg = 'Take a point back from another attribute first.'; return render(); } if (P[a.id] >= g.PROG.CONFIG.attrMax) { S.msg = `${a.name} is at its maximum (${g.PROG.CONFIG.attrMax}).`; return render(); } S.alloc[a.id] = (S.alloc[a.id] || 0) + 1; }
    else if (d > 0) { if (g.level() + count() >= g.PROG.CONFIG.levelMax) { S.msg = `Level ${g.PROG.CONFIG.levelMax} is the highest.`; return render(); } if (P[a.id] >= g.PROG.CONFIG.attrMax) { S.msg = `${a.name} is at its maximum (${g.PROG.CONFIG.attrMax}).`; return render(); } S.alloc[a.id] = (S.alloc[a.id] || 0) + 1; }
    else if (S.alloc[a.id] > 0) S.alloc[a.id]--;
    render();
  }
  function askConfirm() {
    const g = G(), n = count(), cost = total();
    if (re()) { const why = g.respecWhy() || (unspent() ? `Place ${unspent()} more point${unspent() > 1 ? 's' : ''} first.` : !changed() ? 'Nothing has moved yet.' : ''); if (why) { S.msg = why; return render(); } S.confirm = true; S.dlgSel = 1; return renderDlg(); }
    if (!n) { S.msg = 'Nothing selected yet.'; return render(); }
    if (cur() < cost) { S.msg = `Not enough ${g.ITEMS.CURRENCY.name}: you need ${cost}, you have ${cur()}.`; return render(); }
    S.confirm = true; S.dlgSel = 1; renderDlg();
  }
  function renderDlg() {
    const g = G(), d = $s('.dlg'), n = count(), cost = total(), lvl = g.level();
    d.classList.toggle('on', S.confirm); if (!S.confirm) return;
    if (re()) { const P = preview(); d.firstChild.innerHTML = `<h3>Respec?</h3><p>Your level stays at <b>${lvl}</b> and nothing is paid.<br><span style="color:var(--dim);font-size:17px">${ATTRS().filter((a) => P[a.id] !== g.A[a.id]).map((a) => `${a.short} ${g.A[a.id]} → ${P[a.id]}`).join(' · ')}</span></p><div class="row"><span class="b ${S.dlgSel === 0 ? 'cur' : ''}" data-d="0">Back</span><span class="b ${S.dlgSel === 1 ? 'cur' : ''}" data-d="1">Respec</span></div>`; d.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { S.dlgSel = +b.dataset.d; dlgOk(); })); return; }
    const list = ATTRS().filter((a) => S.alloc[a.id]).map((a) => `${a.short} +${S.alloc[a.id]}`).join(' · ');
    d.firstChild.innerHTML = `<h3>Train?</h3><p>Spend <b style="color:var(--gold)">${cost} ${g.ITEMS.CURRENCY.name}</b> to go from level ${lvl} to <b>${lvl + n}</b>.<br><span style="color:var(--dim);font-size:17px">${list}</span></p><div class="row"><span class="b ${S.dlgSel === 0 ? 'cur' : ''}" data-d="0">Not yet</span><span class="b ${S.dlgSel === 1 ? 'cur' : ''}" data-d="1">Train</span></div>`;
    d.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { S.dlgSel = +b.dataset.d; dlgOk(); }));
  }
  function dlgOk() {
    const g = G(); S.confirm = false; renderDlg();
    if (S.dlgSel !== 1) return render();
    if (re()) { const q = g.respec(S.alloc); if (q.ok) { S.alloc = bought(); S.msg = ''; g.toast('Your points are placed anew.'); } else S.msg = q.why; return render(); }
    const r = g.levelUp(S.alloc);
    if (r.ok) { S.alloc = zero(); S.msg = ''; S.got = r.reward; g.toast(`Level ${r.level}! Spent ${r.cost} ${g.ITEMS.CURRENCY.name}. Haki points +${r.levels}.${r.reward ? ` Level pass: ${r.reward}.` : ''}`, r.reward ? 6000 : 2400); render(); const lv = $s('.L .lkv b'); if (lv) lv.classList.add('pulse'); }
    else { S.msg = r.why; render(); }
  }

  // ---------- CHARACTER SHEET ----------
  function renderSheet() {
    const g = G(), PROG = g.PROG, PC = g.PC, s = g.stats, live = g.live(), CR = g.CREATION, CC = window.CC, by = (l, id) => (l.find((x) => x.id === id) || {}).name || '—';
    topBar('Character'); leftPanel(false);
    const L = $s('.L .lkv'); L.insertAdjacentHTML('beforeend', `<div><span>Race</span><b>${esc(by(CC.RACES, PC.race))}</b></div>${PC.dream ? `<div><span>Dream</span><b style="text-align:right">${esc(by(CC.DREAMS, PC.dream))}</b></div>` : ''}<div><span>Origin</span><b>${esc(by(CC.ORIGINS, PC.origin))}</b></div><div><span>Background</span><b>${esc(by(CC.BACKGROUNDS, PC.background))}</b></div><div><span>Profession</span><b>${esc(by(CC.PROFESSIONS, PC.profession))}</b></div>`);
    const C = $s('.C');
    C.innerHTML = `<div class="ttl">Attributes</div><table class="bk"><tr><th></th><th>Base</th><th>Race</th><th>Origin</th><th>Backgr.</th><th>Style</th><th>Created</th><th>Trained</th><th>Total</th></tr>${ATTRS().map((a) => { const c = CR[a.id], b = g.prog.bought[a.id]; const f = (v) => `<td class="${v ? '' : 'z'}">${v > 0 ? '+' + v : v || '·'}</td>`; return `<tr><td>${a.name}</td><td>${c.base}</td>${f(c.race)}${f(c.origin)}${f(c.background)}${f(c.style)}${f(c.points)}${f(b)}<td class="t">${g.A[a.id]}</td></tr>`; }).join('')}</table>
      <p style="font-size:15px;color:var(--dim);margin:8px 2px">Race, origin, background and style bonuses were set when you created your pirate. They are counted once and never added again. "Trained" is what you bought with ${g.ITEMS.CURRENCY.name}.</p>
      <div class="sec">Hidden potential</div><div class="eql"><div><span>Devil Fruit</span><b>${esc(g.fruitName())}</b></div><div><span>Haki</span><b>${esc(g.hakiName())}</b></div><div><span>Bounty</span><b>฿${g.bounty().toLocaleString('en')}</b></div><div><span>Build</span><b>${esc(PROG.buildLabel(g.A))}</b></div></div>
      <div class="sec" style="margin-top:8px">Weapon mastery</div><div class="eql">${g.weaponMastery().map((w) => `<div><span>${esc(w.name)}</span><b>Rank ${w.rank}${w.next ? ` · ${w.xp} / ${w.next}` : ''}</b></div>${w.gives ? `<div><span style="color:var(--dim)">Rank ${w.rank + 1}: ${esc(w.gives)}</span></div>` : ''}`).join('')}</div>
      <div class="sec" style="margin-top:8px">Active effects</div><div class="eql">${live.buffs.length ? live.buffs.map((b) => `<div><b>${esc(b)}</b></div>`).join('') : '<div><span>None</span></div>'}</div>`;
    const name = (slot) => { const e = g.inv.get(g.inv.equip[slot]); const d = g.inv.def(e); return d ? esc(d.name) : '<span class="eqv">—</span>'; };
    $s('.Rt').innerHTML = `<div class="sec">Equipment</div><div class="eql">${g.ITEMS.SLOTS.filter((x) => x.quick == null).map((x) => `<div><span>${esc(x.name)}</span><b>${name(x.id)}</b></div>`).join('')}</div>
      <div class="sec">Statistics</div><div class="eql">
      <div><span>Level</span><b>${g.level()}</b></div>
      <div><span>HP</span><b>${Math.ceil(g.player.hp)} / ${s.maxHp}</b></div><div><span>Stamina</span><b>${Math.ceil(g.player.st)} / ${s.maxSt}</b></div>
      <div><span>Stamina recovery</span><b>${live.regen}/s${live.regen !== s.regen ? ' <span class="up">(buff)</span>' : ''}</b></div>
      <div><span>Attack · ${esc(s.mb.w.name)}</span><b>${live.atk}${live.atk !== s.mb.atk ? ' <span class="up">(buff)</span>' : ''}${s.mb.compat ? '' : ' <span class="dn">unsuited</span>'}</b></div>
      <div><span>Weapon skill</span><b>${esc(s.mb.skill.name)} (+${Math.round((s.skillMul - 1) * 100)}%)</b></div>
      <div><span>Critical damage</span><b>×${s.critMul.toFixed(2)}</b></div>
      <div><span>Defense</span><b>${s.def}</b></div><div><span>Poise</span><b>${s.poise}</b></div>
      <div><span>Poison resistance</span><b>${Math.round(s.poisonRes * 100)}%</b></div>
      <div><span>Equip load</span><b style="color:${ITEMS.ink(s.band.color)}">${s.load} / ${s.maxLoad} · ${s.band.name}</b></div></div>`;
    $s('.bot').innerHTML = [prompt(['Tab', 'View'], 'Level Up', 'mode'), prompt(['Esc', 'B'], 'Close', 'close')].join('') + `<span class="info">${g.PROG.CONFIG.levelAnywhere ? 'You can level up from here. Later only at Training Posts and rest points.' : 'Level up at a Training Post.'}</span>`;
    bindBot();
  }

  // ---------- LEVEL PASS ----------
  function rewardRows(level) { // one row for each thing the level gives: icon and name
    const g = G();
    return LEVELPASS.at(level, g.passWho).map((r) => {
      const coins = typeof r === 'number', d = coins ? null : g.DB[r[0]], row = el('div', 'pass', `<b>Lv ${level}</b><span class="ic"></span><span>${coins ? `${r} ${g.ITEMS.CURRENCY.name}` : esc(d.name) + (r[1] > 1 ? ' ×' + r[1] : '')}</span>`);
      let icon = coins ? PX.icon('coins', 3) : g.ITEMS.picture(d);
      if (!icon) { const c = g.itemIcon(d, 36); icon = document.createElement('canvas'); icon.width = c.width; icon.height = c.height; icon.getContext('2d').drawImage(c, 0, 0); } // itemIcon keeps one canvas: show a copy
      row.querySelector('.ic').appendChild(icon); return row;
    });
  }
  function renderPass() {
    const g = G(), lvl = g.level(), max = g.PROG.CONFIG.levelMax, next = Math.floor(lvl / 10) * 10 + 10;
    topBar('Level pass'); leftPanel(false);
    const C = $s('.C'); C.innerHTML = `<div class="ttl">Next rewards</div><div class="sub">You are level ${lvl}. Even levels follow your fighting style, odd levels your profession.</div>`;
    for (let l = lvl + 1; l <= Math.min(max, lvl + 10); l++) C.append(...rewardRows(l));
    if (lvl >= max) C.append(el('div', 'sub', 'Every reward is yours.'));
    const Rt = $s('.Rt'); Rt.innerHTML = '<div class="sec">Next milestone</div>';
    if (next <= max) Rt.append(...rewardRows(next));
    $s('.bot').innerHTML = [prompt(['Tab', 'View'], 'Level Up', 'mode'), prompt(['Esc', 'B'], 'Close', 'close')].join('');
    bindBot();
  }

  function bindBot() { root.querySelectorAll('.bot [data-act]').forEach((b) => { if (b.dataset.act) b.onclick = () => act(b.dataset.act); }); }
  function act(a) {
    if (a === 'close') return close();
    if (a === 'mode') return setMode(S.mode === 'level' ? 'respec' : S.mode === 'respec' ? 'sheet' : S.mode === 'sheet' ? 'pass' : 'level');
    if (a === 'pin') { if (!editing()) return; S.pin = S.pin ? null : { attrs: preview(), level: G().level() + (re() ? 0 : count()) }; return render(); }
    if (a === 'confirm') return askConfirm();
    if (a === 'reset') { S.alloc = re() ? bought() : zero(); S.msg = ''; return render(); }
  }
  function setMode(m) {
    if (m === 'level' && !S.atPost && !G().PROG.CONFIG.levelAnywhere) { G().toast('Find a Training Post to level up.'); return; }
    if (m !== S.mode) S.alloc = m === 'respec' ? bought() : zero();
    S.mode = m; S.msg = ''; render();
  }
  function render() { if (!S.isOpen) return; if (editing()) renderLevel(); else if (S.mode === 'pass') renderPass(); else renderSheet(); renderDlg(); }
  function open(mode = 'sheet', atPost = false) {
    S.isOpen = true; S.atPost = atPost; S.alloc = zero(); S.sel = 0; S.msg = ''; S.got = ''; S.confirm = false; S.mode = mode;
    if (mode === 'level' && !atPost && !G().PROG.CONFIG.levelAnywhere) S.mode = 'sheet';
    root.classList.add('on'); fit(); render(); cancelAnimationFrame(raf); raf = requestAnimationFrame(anim);
  }
  function close() { S.isOpen = false; S.alloc = zero(); S.confirm = false; root.classList.remove('on'); cancelAnimationFrame(raf); }
  function tick() {
    const g = G(), IN = g.IN, n = IN.nav(), raw = (c) => IN.rawPressed(c);
    if (S.confirm) {
      if (n.left || n.right) { S.dlgSel = (S.dlgSel + n.left + n.right) % 2; renderDlg(); }
      if (n.ok) dlgOk(); else if (n.back) { S.confirm = false; renderDlg(); }
      return;
    }
    if (raw('Tab') || raw('Pad8')) return act('mode');
    if (IN.pressed('character') && !raw('Pad8')) return close();
    if (n.back) return close();
    if (editing()) {
      if (raw('KeyC') || raw('Pad3')) act('pin');
      if (n.up || n.down) { const L = ATTRS().length; S.sel = (((S.sel + n.down - n.up) % L) + L) % L; render(); }
      for (let i = 0; i < n.right; i++) adj(1);
      for (let i = 0; i < n.left; i++) adj(-1);
      if (raw('Equal') || raw('NumpadAdd')) adj(1);
      if (raw('Minus') || raw('NumpadSubtract')) adj(-1);
      if (n.ok) askConfirm();
      if (raw('KeyR') || raw('Pad2')) act('reset');
    }
  }
  return { get isOpen() { return S.isOpen; }, open, close, tick, state: S, render };
})();
