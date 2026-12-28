// Mare dei Sogni: the window of a shop. It shows what is on the counter and asks game.js to buy; it never touches money, bag or stock by itself.
// It wears the clothes of the inventory (same frames, same parchment): its CSS and its item card come from inventory-ui.js.
'use strict';
window.SHOPUI = (() => {
  const G = () => window.GAME, I = window.INVUI, esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), B = (n) => Math.round(n).toLocaleString('en-US');
  const el = document.createElement('style'); el.textContent = I.css.replaceAll('#iv', '#sv') + `
  html body #sv .L{width:640px}html body #sv .C{left:676px;width:480px}html body #sv .Rt{left:1172px;width:408px}
  html body #sv .top small{font-size:20px;color:var(--dim)}
  html body #sv .row{padding:4px 8px;gap:12px}html body #sv .row .ic{width:52px;height:52px}html body #sv .row .ic canvas{width:40px;height:40px}
  html body #sv .row .nm{font-size:21px}html body #sv .row .nm small{font-size:15px}
  html body #sv .row .pc{min-width:104px;text-align:right;font-size:21px;color:var(--gold)}html body #sv .row .pc small{display:block;font-size:14px;color:var(--dim)}
  html body #sv .row.poor .pc{color:var(--bad)}html body #sv .row.out{opacity:.42}html body #sv .row.out .pc{color:var(--dim)}
  html body #sv .row.star{background:linear-gradient(90deg,color-mix(in srgb,var(--rc) 40%,#fbf0d0),var(--sel) 80%);padding:9px 8px;margin:0 0 9px;box-shadow:inset 0 0 0 2px var(--rc)}
  html body #sv .row.star .nm{font-size:25px}html body #sv .row.star .nm::before{content:"★ ";color:var(--rc)}
  html body #sv .row.star.top2::after{content:"";position:absolute;inset:3px;border:1px solid var(--rc);opacity:.6;pointer-events:none}
  html body #sv .news{border:2px solid var(--rc,var(--gold));padding:8px 12px;margin:0 0 8px;font-size:18px;background:var(--sel)}
  html body #sv .news b{font-family:var(--head);font-weight:400;font-size:30px;color:color-mix(in srgb,var(--rc,#a05020) 55%,#3a1410);display:block;line-height:1.1}
  html body #sv .price{font-family:var(--head);font-size:50px;color:var(--gold);line-height:1}
  html body #sv .buy{display:block;width:100%;padding:12px;font:inherit;font-size:26px;color:#fff0cc;text-shadow:0 2px 0 #4a2a26;background:#985c3e;border:0 solid;border-width:9px;border-image:url(ui/thin-on.png) 15 / 15px / 0 stretch;cursor:pointer}
  html body #sv .buy:hover:not([disabled]){background:#b2724c}html body #sv .buy[disabled]{filter:grayscale(1);opacity:.5;cursor:default}
  html body #sv .why{font-size:18px;color:var(--bad);min-height:46px}html body #sv .why.good{color:var(--good)}
  html body #sv .clock{margin-top:auto;font-size:18px;color:var(--dim);border-top:2px solid var(--hair);padding-top:8px}html body #sv .clock b{color:var(--parch);font-size:24px;display:block}
  @media (prefers-reduced-motion:no-preference){html body #sv .row.star .ic{animation:svg 3.4s ease-in-out infinite}@keyframes svg{50%{box-shadow:0 0 14px var(--rc)}}}`;
  document.head.appendChild(el);
  const root = document.createElement('div'); root.id = 'sv'; root.innerHTML = '<div class="stg"><div class="fr top"></div><div class="fr L"></div><div class="fr C"></div><div class="fr Rt"></div><div class="fr bot"></div></div>'; document.body.appendChild(root);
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
  // the same card as the inventory, plus what only matters before buying
  function card(v, d) {
    let h = I.detail(null, d); const more = []; if (d.cat === 'weapon') { const st = STYLES(d); more.push(['Made for', st.length ? st.join(', ') : 'any style']); more.push(['Requirements', d.kind === 'katana' ? 'none. Can also be the second or third sword' : 'none']); }
    const T = `<table>${more.map(([a, b]) => `<tr><td>${a}</td><td>${esc(b)}</td></tr>`).join('')}</table>`; h = h.replace(/<tr><td>Quantity<\/td>.*?<\/tr>/, '').replace(/<tr><td>Quick slot<\/td>.*?<\/tr>/, ''); return h.replace(/<\/div>$/, T + '</div>');
  }
  const own = (v, d) => { const n = G().inv.count(v.id); return G().ITEMS.isStack(d) ? `you have ${n} of ${d.stack}` : n ? `you already own ${n > 1 ? n : 'one'}` : 'you do not own one'; };
  function render() {
    if (!S.isOpen) return; const g = G(), s = window.SHOPS.get(S.id), C = window.SHOPS.CATEGORIES[s.category], T = stock(), P = (k, t, a) => { const [kb, pad] = k; const q = g.IN.device === 'pad' ? pad : kb; return `<span class="pr" data-act="${a}"><span class="${g.IN.device === 'pad' ? 'pad pad-' + pad.replace(/[^A-Za-z]/g, '') : 'key'}">${q}</span>${t}</span>`; };
    $('.top').innerHTML = `<h1>${esc(s.name)}</h1><small>${esc(C.sells)}</small><span class="coin"></span>`; const coin = PX.icon('coins', 3); $('.coin').append(coin, ` ${B(g.inv.coins)} ${g.ITEMS.CURRENCY.name}`);
    $('.bot').innerHTML = P(['W S', 'D-pad'], 'Choose', '') + P(['Enter', 'A'], 'Buy one', 'buy') + P(['Esc', 'B'], 'Leave', 'close') + (g.ONLINE ? '<span class="info">Everybody in the room buys from the same counter</span>' : '');
    if (!T) { S.key = ''; $('.L').innerHTML = '<div class="empty">The shopkeeper is counting the stock…</div>'; $('.C').innerHTML = $('.Rt').innerHTML = ''; return wire(); }
    S.cur = Math.max(0, Math.min(T.L.length - 1, S.cur)); const star = T.L.find((v) => v.star && v.qty > 0), sd = star && g.DB[star.id], big = sd && R(sd).order >= 3;
    const L = $('.L'), top = L.querySelector('.list') ? L.querySelector('.list').scrollTop : 0; L.innerHTML = (big ? `<div class="news" style="--rc:${R(sd).color}"><b>${R(sd).order >= 4 ? 'A blade with a name is on the counter' : 'Something exceptional is on the counter'}</b>${R(sd).order >= 4 ? 'The shopkeeper lowers their voice when you look at it.' : 'It came in with this stock. It may not be here after the next one.'}</div>` : '') + '<div class="list"></div>'; const list = L.querySelector('.list');
    if (!T.L.length) list.innerHTML = '<div class="empty">Nothing to sell yet.</div>'; T.L.forEach((v, i) => { const d = g.DB[v.id], r = R(d), q = document.createElement('div'); q.className = `row${i === S.cur ? ' cur' : ''}${v.qty < 1 ? ' out' : g.inv.canAfford(v.price) ? '' : ' poor'}${v.star ? ' star' : ''}${v.star && r.order >= 4 ? ' top2' : ''}`; q.style.setProperty('--rc', r.color); q.innerHTML = `<div class="ic"></div><div class="nm">${esc(d.name)}<small><span style="color:${ITEMS.ink(r.color)}">${r.name}</span> · ${esc(d.cat === 'weapon' ? d.cls : d.cat === 'armor' ? d.part[0].toUpperCase() + d.part.slice(1) : d.cat[0].toUpperCase() + d.cat.slice(1))}${g.inv.count(v.id) ? ' · you own ' + g.inv.count(v.id) : ''}</small></div><div class="pc">${v.qty < 1 ? 'Sold out' : B(v.price) + ' B'}<small>${v.qty < 1 ? '' : v.qty + ' left'}</small></div>`; q.querySelector('.ic').append(I.icon(d, 40)); q.onclick = () => { S.cur = i; S.msg = ''; render(); }; q.ondblclick = () => act('buy'); list.append(q); });
    list.scrollTop = top; const cur = list.children[S.cur]; if (cur) cur.scrollIntoView({ block: 'nearest' });
    const v = T.L[S.cur], d = v && g.DB[v.id]; if (!v) return wire(); $('.C').innerHTML = card(v, d); const bg = $('.C .big'); if (bg) bg.append(I.icon(d, 96)); I.tryOn($('.C'), d);
    const why = window.SHOPS.refuse(g.inv, v), wait = g.waiting; $('.Rt').innerHTML = `<div class="sec">Price</div><div class="price">${B(v.price)} <span style="font-size:26px">Berry</span></div><div style="font-size:18px;color:var(--dim)">${v.qty < 1 ? 'Sold out until the next restock' : v.legend ? 'One piece. There is no other.' : `${v.qty} on the counter`} · ${own(v, d)}</div><button class="buy" data-act="buy"${why || wait ? ' disabled' : ''}>${wait ? 'Asking…' : v.qty < 1 ? 'Sold out' : 'Buy one'}</button><div class="why${S.good ? ' good' : ''}">${esc(S.msg || why || '')}</div>${versus(d)}<div class="clock">Next restock in<b></b></div>`;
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
    const IN = G().IN, n = IN.nav(); if (n.back) return close(); const T = stock(); if (n.up || n.down) { const L = T ? T.L.length : 1; S.cur = (S.cur + n.down - n.up + L) % L; S.msg = ''; render(); } if (n.ok) act('buy');
    const now = performance.now(); if (now - S.at > 250) { S.at = now; if (T && S.key !== JSON.stringify([T.w, T.L])) render(); else tock(T); } // the restock can happen while you are looking
  }
  G() && G().IN.onDevice(() => S.isOpen && render());
  return { get isOpen() { return S.isOpen; }, open, close, tick, said, render, state: S };
})();
