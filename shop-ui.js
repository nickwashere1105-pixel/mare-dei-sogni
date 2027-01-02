// Mare dei Sogni: the window of a shop. It shows what is on the counter and asks game.js to buy; it never touches money, bag or stock by itself.
// What is on the counter stands on the left as cards, the one you look at is big in the middle, and everything about it is on the right.
'use strict';
window.SHOPUI = (() => {
  const G = () => window.GAME, I = window.INVUI, esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), B = (n) => Math.round(n).toLocaleString('en-US');
  const COLS = 3, el = document.createElement('style'); el.textContent = `
  #sv{position:fixed;inset:0;z-index:20;display:none;background:var(--back);font-family:var(--body),'Jersey 15',sans-serif;color:#eeedf5}#sv.on{display:block;animation:ivf .2s}
  #sv .stg{position:absolute;left:50%;top:50%;width:1600px;height:900px;transform-origin:center;font-size:19px;line-height:1.2}
  #sv .sign{position:absolute;left:20px;top:14px;width:450px;transform:rotate(-9deg);transform-origin:left bottom;pointer-events:none;z-index:2;padding:6px}
  #sv .sign h1{margin:0;font:400 68px/.95 var(--script);color:#d6d4dc}#sv .sign small{display:block;font-size:19px;color:var(--dim);margin:8px 0 0 70px}
  #sv .wallet{position:absolute;right:42px;top:36px;display:flex;align-items:center;gap:10px;font-size:24px;color:var(--gold)}
  #sv .view:empty,#sv .info:empty{display:none}
  #sv .box{position:absolute;box-sizing:border-box;background:rgba(14,14,17,.94);border:1px solid var(--frame)}
  #sv .shelf{left:40px;top:200px;width:520px;height:640px;padding:16px;display:flex;flex-direction:column;gap:10px}
  #sv .tab{font:400 22px var(--head);color:#fff;text-align:center;padding:7px;border:1px solid var(--line2);background:rgba(255,255,255,.08)}
  #sv .news{border:1px solid var(--rc);padding:6px 10px;font-size:15px;background:rgba(255,255,255,.05)}#sv .news b{display:block;font:400 20px var(--head);color:#fff}
  #sv .grid{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:max-content;gap:12px;padding:2px 4px 2px 2px;align-content:start}
  #sv .good{position:relative;min-height:172px;display:flex;flex-direction:column;padding:8px 10px;cursor:pointer;background:radial-gradient(ellipse at 50% 35%,color-mix(in srgb,var(--rc) 34%,#101014),#0a0a0c 78%);border:1px solid rgba(255,255,255,.14)}
  #sv .good:hover{border-color:rgba(255,255,255,.5)}#sv .good.cur{border-color:#fff}#sv .good.cur::after{content:"";position:absolute;inset:-4px;background:var(--ticks);pointer-events:none}
  #sv .good .ic{height:88px;display:flex;align-items:center;justify-content:center}#sv .good .ic canvas,#sv .good .ic img{max-width:80px;max-height:80px}
  #sv .good b{font-weight:600;font-size:15px;line-height:1.2;margin-top:auto}#sv .good span{font-size:14px;color:var(--gold)}#sv .good.poor span{color:var(--bad)}#sv .good.out{opacity:.4}
  #sv .good.star{border-color:var(--rc)}#sv .good.star b::before{content:"★ ";color:var(--rc)}
  #sv .view{position:absolute;left:600px;top:150px;width:520px;height:520px;box-sizing:border-box;border:1px solid var(--frame);display:flex;align-items:center;justify-content:center;background:radial-gradient(closest-side,color-mix(in srgb,var(--rc,#888) 24%,transparent),transparent)}
  #sv .view>canvas,#sv .view>img{width:330px;height:330px;object-fit:contain}#sv .view .big.try{position:absolute;right:12px;bottom:12px;border:1px solid var(--frame);background:rgba(0,0,0,.6)}
  #sv .story{position:absolute;left:600px;top:694px;width:520px;text-align:center;font-style:italic;font-size:18px;line-height:1.45;color:#c9c7cf}
  #sv .info{left:1160px;top:150px;width:400px;height:690px;padding:22px 24px;display:flex;flex-direction:column}
  #sv .info .body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;font-size:16px}
  #sv .info h2{margin:0;font:400 29px/1.1 var(--head);color:#fff}#sv .info .rar{display:inline-block;margin:8px 0;padding:1px 8px;border:1px solid currentColor;font-size:13px;font-weight:600;text-transform:uppercase}
  #sv .info .k{color:var(--dim);font-size:14px;margin-top:8px}#sv .info .v{font-size:19px;font-weight:600;padding-bottom:10px;border-bottom:1px solid var(--line)}
  #sv .info table{width:100%;border-collapse:collapse;margin:8px 0}#sv .info td{padding:5px 2px;border-bottom:1px solid var(--line);vertical-align:top}#sv .info td+td{text-align:right}
  #sv .info .sec{margin-top:12px;color:var(--dim);font-size:14px}#sv .info .up{color:var(--good)}#sv .info .dn,#sv .info .warn{color:var(--bad)}#sv .info .eff{border-left:2px solid var(--line2);padding:2px 8px;margin:8px 0;background:rgba(255,255,255,.04)}
  #sv .price{font:600 30px var(--body);color:var(--gold)}#sv .stock{font-size:14px;color:var(--dim)}
  html body #sv .buy{display:block;width:100%;padding:11px;margin-top:10px;font:600 21px var(--body);cursor:pointer}html body #sv .buy[disabled]{opacity:.4;cursor:default}
  #sv .why{font-size:15px;color:var(--bad);min-height:20px;margin-top:6px}#sv .why.good{color:var(--good)}
  #sv .clock{font-size:14px;color:var(--dim);border-top:1px solid var(--line);padding-top:8px;margin-top:6px}#sv .clock b{color:var(--parch);font-size:16px;margin-left:8px}
  #sv .keys{position:absolute;right:40px;bottom:14px;display:flex;gap:24px;align-items:center;font-size:15px}#sv .keys span{display:flex;gap:8px;align-items:center;cursor:pointer}#sv .keys kbd{font-size:13px;padding:1px 7px}
  #sv .note{position:absolute;left:40px;bottom:16px;font-size:14px;color:var(--dim)}`;
  document.head.appendChild(el);
  const root = document.createElement('div'); root.id = 'sv'; root.innerHTML = '<div class="stg"><div class="sign"></div><div class="wallet"></div><div class="box shelf"></div><div class="view"></div><div class="story"></div><div class="box info"></div><div class="keys"></div><div class="note"></div></div>'; document.body.appendChild(root);
  const $ = (q) => root.querySelector(q), fit = () => { $('.stg').style.transform = `translate(-50%,-50%) scale(${Math.min(innerWidth / 1600, innerHeight / 900)})`; }; addEventListener('resize', fit); fit();
  const S = { isOpen: false, id: null, cur: 0, msg: '', good: false, news: new Set(), key: '', at: 0, last: 0 };
  const stock = () => G().shop(S.id), R = (d) => G().ITEMS.RARITY[d.rarity];
  const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${String(m).padStart(2, '0')} min` : m ? `${m} min ${String(s % 60).padStart(2, '0')} s` : `${s} s`; };
  const STYLES = (d) => { const L = []; for (const g of window.CC.STYLE_GROUPS || window.CC.STYLES || []) for (const s of g.styles || [g]) if ((s.weapons || []).includes(d.base)) L.push(s.name); return L; };

  // what changes if you use it: against what you wear or hold now
  function versus(d) {
    const g = G(), inv = g.inv, line = (n, a, b, up = true) => { const k = +(b - a).toFixed(1); return `<tr><td>${n}</td><td>${a}</td><td>${b}</td><td class="${!k ? 'eq' : (k > 0) === up ? 'up' : 'dn'}">${!k ? '=' : (k > 0 ? '+' : '') + k}</td></tr>`; }, head = '<tr><td></td><td style="color:var(--dim)">Now</td><td style="color:var(--dim)">This</td><td></td></tr>';
    if (d.cat === 'weapon') { const c = inv.def(inv.get(inv.equip.main)) || g.DB.unarmed, a = g.weaponBuild(c), b = g.weaponBuild(d); return `<div class="sec">Against your ${esc(c.name)}</div><table class="cmp">${head}${line('Attack', a.atk, b.atk)}${line('Stamina / attack', Math.round(c.stam * a.stamMul), Math.round(d.stam * b.stamMul), false)}${line('Reach', a.range, b.range)}${line('Weight', c.weight, d.weight, false)}</table>`; }
    if (d.cat === 'armor') { const c = inv.def(inv.get(inv.equip[d.part])) || { name: 'nothing', def: 0, poise: 0, weight: 0 }; return `<div class="sec">Against ${c.name === 'nothing' ? 'nothing worn' : 'your ' + esc(c.name)}</div><table class="cmp">${head}${line('Defense', c.def, d.def)}${line('Poise', c.poise, d.poise)}${line('Weight', c.weight, d.weight, false)}</table>`; } return '';
  }
  // everything known about it (the same words as the bag), and what only matters before buying
  function facts(d) {
    const more = []; if (d.cat === 'weapon') { const st = STYLES(d); more.push(['Made for', st.length ? st.join(', ') : 'any style']); more.push(['Requirements', d.kind === 'katana' ? 'none. Can also be the second or third sword' : 'none']); }
    const h = I.facts(null, d).replace(/<tr><td>Quantity<\/td>.*?<\/tr>/, '').replace(/<tr><td>Quick slot<\/td>.*?<\/tr>/, ''); return h + (more.length ? `<table>${more.map(([a, b]) => `<tr><td>${a}</td><td>${esc(b)}</td></tr>`).join('')}</table>` : '');
  }
  const kind = (d) => (d.cat === 'weapon' ? d.cls : d.cat === 'armor' ? d.part[0].toUpperCase() + d.part.slice(1) : d.cat[0].toUpperCase() + d.cat.slice(1));
  const own = (v, d) => { const n = G().inv.count(v.id); return G().ITEMS.isStack(d) ? `you have ${n} of ${d.stack}` : n ? `you already own ${n > 1 ? n : 'one'}` : 'you do not own one'; };
  function render() {
    if (!S.isOpen) return; const g = G(), s = window.SHOPS.get(S.id), C = window.SHOPS.CATEGORIES[s.category], T = stock(), pad = g.IN.device === 'pad';
    $('.sign').innerHTML = `<h1>${esc(s.name)}</h1><small>${esc(C.sells)}</small>`; $('.wallet').innerHTML = ''; $('.wallet').append(PX.icon('coins', 3), ` ${B(g.inv.coins)} ${g.ITEMS.CURRENCY.name}`);
    $('.keys').innerHTML = [[pad ? 'A' : 'Enter', 'Purchase', 'buy'], [pad ? 'B' : 'Esc', 'Back', 'close']].map(([k, t, a]) => `<span data-act="${a}"><kbd class="key">${k}</kbd>${t}</span>`).join(''); $('.note').textContent = g.ONLINE ? 'Everybody in the room buys from the same counter' : pad ? 'D-pad to choose' : 'Arrows or W A S D to choose';
    if (!T) { S.key = ''; $('.shelf').innerHTML = '<div class="tab">Buy</div><p>The shopkeeper is counting the stock…</p>'; $('.view').innerHTML = $('.story').innerHTML = $('.info').innerHTML = ''; return wire(); }
    S.cur = Math.max(0, Math.min(T.L.length - 1, S.cur)); const star = T.L.find((v) => v.star && v.qty > 0), sd = star && g.DB[star.id], big = sd && R(sd).order >= 3;
    const shelf = $('.shelf'), top = shelf.querySelector('.grid') ? shelf.querySelector('.grid').scrollTop : 0; shelf.innerHTML = '<div class="tab">Buy</div>' + (big ? `<div class="news" style="--rc:${R(sd).color}"><b>${R(sd).order >= 4 ? 'A blade with a name is on the counter' : 'Something exceptional is on the counter'}</b>${R(sd).order >= 4 ? 'The shopkeeper lowers their voice when you look at it.' : 'It came in with this stock. It may not be here after the next one.'}</div>` : '') + '<div class="grid"></div>'; const grid = shelf.querySelector('.grid');
    if (!T.L.length) grid.innerHTML = '<p>Nothing to sell yet.</p>'; T.L.forEach((v, i) => { const d = g.DB[v.id], r = R(d), q = document.createElement('div'); q.className = `good${i === S.cur ? ' cur' : ''}${v.qty < 1 ? ' out' : g.inv.canAfford(v.price) ? '' : ' poor'}${v.star ? ' star' : ''}`; q.style.setProperty('--rc', r.color); q.innerHTML = `<div class="ic"></div><b>${esc(d.name)}</b><span>${v.qty < 1 ? 'Sold out' : `${B(v.price)} Berry · ${v.qty} left`}</span>`; q.querySelector('.ic').append(I.icon(d, 80)); q.onclick = () => { S.cur = i; S.msg = ''; render(); }; q.ondblclick = () => act('buy'); grid.append(q); });
    grid.onwheel = (e) => { grid.scrollTop += e.deltaY; }; grid.scrollTop = top; const cur = grid.children[S.cur]; if (cur) cur.scrollIntoView({ block: 'nearest' });
    const v = T.L[S.cur], d = v && g.DB[v.id], view = $('.view'); if (!v) { view.innerHTML = $('.story').innerHTML = $('.info').innerHTML = ''; return wire(); }
    view.style.setProperty('--rc', R(d).color); view.innerHTML = ''; view.append(I.icon(d, 330)); if (d.cat === 'armor' || d.cat === 'accessory') { const t = document.createElement('div'); t.className = 'big try'; view.append(t); I.tryOn(view, d); } $('.story').textContent = d.desc;
    const why = window.SHOPS.refuse(g.inv, v), wait = g.waiting; $('.info').innerHTML = `<div class="body"><h2>${esc(d.name)}</h2><span class="rar" style="color:${ITEMS.ink(R(d).color)}">${R(d).name}</span><div class="k">Type</div><div class="v">${esc(kind(d))}${d.weight != null ? ` · weight ${d.weight}` : ''}</div>${versus(d)}${facts(d)}</div><div class="k">Cost</div><div class="price">${B(v.price)} Berry</div><div class="stock">${v.qty < 1 ? 'Sold out until the next restock' : v.legend ? 'One piece. There is no other.' : `${v.qty} on the counter`} · ${own(v, d)}</div><button class="buy" data-act="buy"${why || wait ? ' disabled' : ''}>${wait ? 'Asking…' : v.qty < 1 ? 'Sold out' : 'Buy one'}</button><div class="why${S.good ? ' good' : ''}">${esc(S.msg || why || '')}</div><div class="clock">Next restock in<b></b></div>`;
    S.key = JSON.stringify([T.w, T.L]); tock(T); wire(); if (big && !S.news.has(S.id + T.w)) { S.news.add(S.id + T.w); [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => G().blip(f, .35), i * 130)); }
  }
  const tock = (T) => { const b = $('.clock b'); if (b && T) b.textContent = clock(T.until - Date.now()); };
  const wire = () => root.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => act(b.dataset.act)));
  function act(a) {
    if (a === 'close') return close(); if (a !== 'buy') return; const now = performance.now(); if (now - S.last < 220) return; S.last = now; // a double click is one purchase
    const T = stock(), v = T && T.L[S.cur]; if (!v) return; said(G().buy(S.id, v.id));
  }
  function said(e) { S.good = !!e.ok; S.msg = e.ok ? 'It is yours.' : e.wait ? '' : e.why || ''; render(); }
  function open(id) { if (!window.SHOPS.get(id)) return; Object.assign(S, { isOpen: true, id, cur: 0, msg: '', good: false }); root.classList.add('on'); fit(); render(); }
  function close() { S.isOpen = false; root.classList.remove('on'); }
  function tick() {
    const IN = G().IN, n = IN.nav(); if (n.back) return close(); const T = stock(); if (n.up || n.down || n.left || n.right) { const L = T ? T.L.length : 1, was = S.cur, to = was + (n.right - n.left) + (n.down - n.up) * COLS; S.cur = n.left || n.right ? (to + L) % L : Math.max(0, Math.min(L - 1, to)); if (S.cur !== was) { S.msg = ''; render(); } } if (n.ok) act('buy');
    const now = performance.now(); if (now - S.at > 250) { S.at = now; if (T && S.key !== JSON.stringify([T.w, T.L])) render(); else tock(T); } // the restock can happen while you are looking
  }
  G() && G().IN.onDevice(() => S.isOpen && render());
  return { get isOpen() { return S.isOpen; }, open, close, tick, said, render, state: S };
})();
