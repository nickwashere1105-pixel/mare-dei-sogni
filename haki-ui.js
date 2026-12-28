// Mare dei Sogni — the Haki screen: one root, three coloured branches, each splitting into two paths (haki.js holds the skills).
// Reads the game through window.GAME, changes it only via GAME.hakiLearn and GAME.hakiReset.
'use strict';
window.HAKIUI = (() => {
  const G = () => window.GAME, T = window.HAKITREE;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // one little drawing for every skill, 7×7
  const ICON = {
    sense: '..###.. .#...#. #..#..# #.###.# #..#..# .#...#. ..###..', step: '....##. ...##.. ..##... .#####. ...##.. ..##... .##....', breath: '....... .###..# #...##. ....... .###..# #...##. .......',
    flurry: '#..#..# ##.##.# .##.##. ..#..#. .##.##. ##.##.# #..#..#', counter: '..####. .#....# #..#... #.###.. #..#... .#..... ..####.', future: '####### .#...#. ..#.#.. ...#... ..###.. .#####. #######',
    far: '...#... ..#.#.. .#...#. #..#..# .#...#. ..#.#.. ...#...', gap: '.##.... .###... ..###.. ...#... ..###.. ...###. ....##.', edge: '......# .....## ....##. #..##.. .###... .##.... #..#...',
    vital: '...#... .#####. .#...#. ##.#.## .#...#. .#####. ...#...', truth: '...#... ...#... .#.#.#. ##...## .#.#.#. ...#... ...#...',
    hard: '.#.#.#. .#####. ####### ####### ######. .#####. ..###..', iron: '##..... ###.... .###... ..###.# ...###. ....##. ...#..#', crush: '.#####. .#####. .#####. ...#... ...#... ...#... ..###..',
    emit: '#..#... .#..#.. ..#..#. ...#..# ..#..#. .#..#.. #..#...', flow: '....... .##...# #..#..# #...##. ....... .##...# #...##.', inner: '...#... #..#..# .#.#.#. ..###.. .#.#.#. #..#..# ...#...',
    skin: '####### #.#.#.# ####### #.#.#.# ####### .#.#.#. ..###..', long: '####... .##.... ..#.... ..#.##. ..####. ..###.. .####..', wall: '####### #..#..# #..#..# ####### .#.#.#. .#.#.#. ..###..',
    again: '..###.. .#...#. #....## #...### #...... .#...#. ..###..', body: '..###.. ..###.. .#####. #.###.# #.###.# ..#.#.. .##.##.',
    king: '#..#..# #..#..# ##.#.## ####### ####### ....... #######', wide: '##...## #.....# ....... ...#... ....... #.....# ##...##', dread: '.#####. #.###.# #..#..# ####### .##.##. .#####. .#.#.#.',
    over: '...##.. ..##... .##.... #####.. ...##.. ..##... .##....', will: '....#.. ...##.. ..###.. .####.# #####.# .###### ..####.', hold: '..###.. .#...#. .#...#. ####### ###.### ###.### #######',
    force: '.#...#. ..#.#.. #######  ..###.. #######  ..#.#.. .#...#.', presence: '...#... #.....# ..###.. #.###.# ..###.. #.....# ...#...', shake: '....... #...... .#...#. ..#.#.# ...#... ####### #.#.#.#',
    vigor: '.##.##. ####### ####### ####### .#####. ..###.. ...#...', coat: '...##.. ..##... .##..## .##### ...##.. ..##... .#.....',
  };
  const icon = (id, x, y, px, fill) => { let d = ''; (ICON[id] || '').split(/ +/).forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === '#') d += `M${x + (i - 3.5) * px} ${y + (j - 3.5) * px}h${px}v${px}h${-px}z`; }); return `<path d="${d}" fill="${fill}" shape-rendering="crispEdges"/>`; };

  // where every skill stands on the 1180 × 900 board: the three branches fan out from one trunk, each one in two paths
  const POS = {}, CX = { obs: 275, arm: 590, king: 905 }, LEAN = { obs: -24, arm: 0, king: 24 }, YS = [690, 578, 480, 378, 276, 160];
  for (const n of Object.values(T.NODES)) { const d = n.depth, side = n.path < 0 ? 0 : n.path ? 1 : -1, wide = d === 1 ? 58 : d === 3 ? 66 : d === 5 ? 62 : 82; POS[n.id] = [CX[n.branch] + LEAN[n.branch] * d + side * wide, YS[d]]; }
  const radius = (n) => (n.big ? (n.depth === 0 || n.depth === 5 ? 40 : 33) : 25);

  const css = `
  #hk{position:fixed;inset:0;z-index:21;display:none;background:#1c0f12 url(ui/planks-dark.png);image-rendering:pixelated;color:#fbe9c0;font-family:'Jersey 15',monospace}
  #hk.on{display:block}
  #hk .stg{position:absolute;left:50%;top:50%;width:1600px;height:900px}
  #hk svg{position:absolute;left:0;top:0;width:1180px;height:900px}
  #hk .nd{cursor:pointer}
  #hk h1{position:absolute;left:28px;top:8px;margin:0;font:400 76px 'Jersey 15';letter-spacing:4px;color:#ffd66a;text-shadow:4px 4px 0 #2a181c}
  #hk .hkpts{position:absolute;left:230px;top:26px;font-size:36px;text-shadow:2px 2px 0 #2a181c}#hk .hkpts b{color:#ffd66a;font-weight:400;font-size:40px}
  #hk .side{position:absolute;left:1190px;top:20px;width:390px;height:860px;box-sizing:border-box;border:16px solid transparent;border-image:url(ui/window.png) 48 / 48px / 0 stretch;background:url(ui/paper.png);background-clip:padding-box;color:#4a2a1c;padding:14px 18px;display:flex;flex-direction:column;gap:12px}
  #hk .side h2{margin:0;color:#4a2a1c;text-shadow:none;font:700 40px 'Deck','Jersey 15';line-height:1.05}
  #hk .side .of{font-size:24px;opacity:.75}
  #hk .side p{margin:0;font-size:29px;line-height:1.08}
  #hk .side .rk{font-size:26px}
  #hk .side .why{font-size:26px;color:#9c2c38;min-height:56px}#hk .side .why.ok{color:#2e6a38}
  #hk .side .sum{margin-top:auto;font-size:28px}#hk .side .sum div{display:flex;justify-content:space-between;border-bottom:3px dotted #b08a54;padding:3px 0}
  #hk .btn{display:block;text-align:center;font-size:30px;padding:8px;border:4px solid #2a181c;background:#985c3e;color:#fbe9c0;cursor:pointer;box-shadow:inset 0 0 0 3px #d8a860}
  #hk .btn:hover{background:#b4714a}#hk .btn.off{opacity:.45}
  #hk .keys{font-size:22px;text-align:center;line-height:1.1}
  `;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  const root = document.createElement('div'); root.id = 'hk';
  root.innerHTML = '<div class="stg"><svg viewBox="0 0 1180 900"></svg><h1>HAKI</h1><div class="hkpts"></div><div class="side"></div></div>';
  document.body.appendChild(root);
  const stg = root.querySelector('.stg'), svg = root.querySelector('svg'), side = root.querySelector('.side'), pts = root.querySelector('.hkpts');
  const fit = () => { const s = Math.min(innerWidth / 1600, innerHeight / 900); stg.style.transform = `translate(-50%,-50%) scale(${s})`; };
  addEventListener('resize', fit); fit();

  const S = { isOpen: false, sel: 'sense', sure: false, msg: '' };
  const info = () => { const g = G(), rec = g.haki(), level = g.level(); return { g, rec, level, free: T.pointsAt(level) - T.spentIn(rec) }; };

  // a root that bends from one skill up to the next
  const curve = (a, b) => { const m = (a[1] + b[1]) / 2; return `M${a[0]} ${a[1]}C${a[0]} ${m} ${b[0]} ${m} ${b[0]} ${b[1]}`; };
  function board() {
    const { rec, level } = info(); let lines = '', nodes = '', names = '';
    const line = (d, on, color) => { lines += `<path d="${d}" fill="none" stroke="#120a0c" stroke-width="${on ? 17 : 10}"/><path d="${d}" fill="none" stroke="${on ? color : '#8a7468'}" stroke-width="${on ? 10 : 4}"/>`; };
    for (const b of T.BRANCHES) {
      const root0 = T.TREE[b.id].root, at = POS[root0.id];
      line(`M${590 + LEAN[b.id]} 910C${590 + LEAN[b.id]} 790 ${at[0]} 820 ${at[0]} ${at[1]}`, !!rec[root0.id], b.color);
      names += `<g text-anchor="middle" font-family="Deck,'Jersey 15'" font-weight="700" stroke="#2a181c" stroke-width="6" paint-order="stroke" fill="${b.color}"><text x="${at[0] + LEAN[b.id] * 6}" y="${b.id === 'arm' ? 775 : 765}" font-size="32">${esc(b.name)}</text><text x="${at[0] + LEAN[b.id] * 6}" y="${b.id === 'arm' ? 808 : 798}" font-size="26" fill="#fbe9c0">${T.spentIn(rec, b.id)} points</text></g>`;
      b.paths.forEach((label, k) => { const tip = T.TREE[b.id].paths[k][4], p = POS[tip.id]; names += `<text x="${p[0]}" y="${p[1] - 52}" text-anchor="middle" font-size="24" fill="#d8c090" stroke="#2a181c" stroke-width="5" paint-order="stroke">${esc(label)}</text>`; });
    }
    for (const n of Object.values(T.NODES)) if (n.need) line(curve(POS[n.need], POS[n.id]), !!rec[n.id], T.BRANCHES.find((b) => b.id === n.branch).color);
    for (const n of Object.values(T.NODES)) {
      const [x, y] = POS[n.id], r = radius(n), have = rec[n.id] || 0, color = T.BRANCHES.find((b) => b.id === n.branch).color, why = T.why(rec, level, n.id), open = !why || why === 'Not enough points', locked = !have && !open;
      let s = `<g class="nd" data-id="${n.id}">`;
      if (S.sel === n.id) s += `<circle cx="${x}" cy="${y}" r="${r + 9}" fill="none" stroke="#ffd66a" stroke-width="5"/>`;
      s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${have ? color : '#2b1c22'}" stroke="${have ? '#fbe9c0' : open ? color : '#76646a'}" stroke-width="4"/>`;
      s += icon(n.id, x, y, n.big ? (r > 35 ? 6 : 5) : 4, have ? '#2a181c' : open ? color : '#76646a');
      if (n.ranks > 1) s += `<rect x="${x - 20}" y="${y + r - 8}" width="40" height="22" rx="4" fill="#2a181c" stroke="${have ? color : '#76646a'}" stroke-width="2"/><text x="${x}" y="${y + r + 10}" text-anchor="middle" font-size="22" fill="#fbe9c0">${have}/${n.ranks}</text>`;
      if (locked && n.big) s += `<g transform="translate(${x - r + 4} ${y + r - 6})"><circle r="13" fill="#4a3a40" stroke="#2a181c" stroke-width="3"/><path d="M-4 -1v-3a4 4 0 0 1 8 0v3" fill="none" stroke="#e8d8c0" stroke-width="2"/><rect x="-6" y="-1" width="12" height="8" fill="#e8d8c0"/></g>`;
      nodes += s + '</g>';
    }
    svg.innerHTML = lines + nodes + names;
  }
  function detail() {
    const { g, rec, level, free } = info(), n = T.NODES[S.sel], b = T.BRANCHES.find((x) => x.id === n.branch), have = rec[n.id] || 0, why = T.why(rec, level, n.id), pad = g.IN.device === 'pad';
    pts.innerHTML = `Points to spend <b>${free}</b> · Level ${level}`;
    side.innerHTML = `<div class="of">${esc(b.name)} · ${esc(b.jp)}${n.path >= 0 ? ' · ' + esc(b.paths[n.path]) : ''}</div><h2>${esc(n.name)}</h2><p>${esc(n.text)}</p>
      <div class="rk">${n.ranks > 1 ? `Rank ${have} of ${n.ranks} · ` : ''}${n.cost} point${n.cost > 1 ? 's' : ''}${n.ranks > 1 ? ' a rank' : ''}</div>
      <div class="why${why ? '' : ' ok'}">${esc(S.msg || why || 'Ready to learn')}</div>
      <span class="btn learn${why ? ' off' : ''}">Learn</span>
      <div class="sum">${T.BRANCHES.map((x) => `<div><span>${esc(x.name)}</span><span>${T.spentIn(rec, x.id)}</span></div>`).join('')}<div><span>Unspent</span><span>${free}</span></div></div>
      <span class="btn reset${T.spentIn(rec) ? '' : ' off'}">${S.sure ? 'Sure? Take all back' : 'Take all points back'}</span>
      <span class="btn close">Close</span>
      <div class="keys">${pad ? 'Stick choose · A learn · X take back · B close' : 'Arrows or mouse choose · Enter or click learn<br>R take back · N or Esc close'}</div>`;
    side.querySelector('.learn').onclick = () => learn(); side.querySelector('.reset').onclick = () => reset(); side.querySelector('.close').onclick = () => close();
  }
  function render() {
    if (!S.isOpen) return;
    board(); detail();
  }
  function select(id) { if (S.sel === id) return; S.sel = id; S.msg = ''; S.sure = false; render(); }
  function learn() {
    S.sure = false;
    const r = G().hakiLearn(S.sel); S.msg = r.ok ? '' : r.why;
    if (r.ok) G().blip && G().blip(660, .06);
    render();
  }
  function reset() {
    if (!T.spentIn(G().haki())) return;
    if (!S.sure) { S.sure = true; return render(); }
    S.sure = false; S.msg = ''; G().hakiReset(); render();
  }
  // moving with keys or stick: the nearest skill in that direction
  function move(dx, dy) {
    const [x, y] = POS[S.sel]; let best = null, score = Infinity;
    for (const id in POS) { if (id === S.sel) continue; const ax = (POS[id][0] - x) * dx + (POS[id][1] - y) * dy, off = Math.abs((POS[id][0] - x) * dy) + Math.abs((POS[id][1] - y) * dx); if (ax > 10 && ax + off * 2 < score) { score = ax + off * 2; best = id; } }
    if (best) select(best);
  }
  const hit = (e) => { const q = e.target.closest && e.target.closest('.nd'); return q ? q.getAttribute('data-id') : null; };
  svg.addEventListener('mousemove', (e) => { const id = hit(e); if (id) select(id); });
  svg.addEventListener('click', (e) => { const id = hit(e); if (id) { select(id); learn(); } });

  function open() { if (!G()) return; Object.assign(S, { isOpen: true, sure: false, msg: '' }); root.classList.add('on'); fit(); render(); }
  function close() { S.isOpen = false; root.classList.remove('on'); }
  function tick() {
    const IN = G().IN, n = IN.nav();
    if (n.back || IN.pressed('hakitree')) return close();
    if (n.up) move(0, -1); else if (n.down) move(0, 1); else if (n.left) move(-1, 0); else if (n.right) move(1, 0);
    if (n.ok) learn();
    if (IN.rawPressed('KeyR') || IN.rawPressed('Pad2')) reset();
  }
  const api = { get isOpen() { return S.isOpen; }, open, close, tick, render, state: S, POS };
  if (window.WINDOWS) window.WINDOWS.push(api);
  return api;
})();
