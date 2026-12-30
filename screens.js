// Mare dei Sogni — what the main menu (start.js) and the crew lobby (lobby.js) share: a screen of 1920x1080 scaled to the window, buttons that work with mouse, keys and controller, and the picture of the sea on whole pixels.
'use strict';
window.SCREENS = (() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  function make(id, full) {
    const el = document.createElement('div'); el.className = 'mds-screen'; el.id = id; el.hidden = true;
    el.innerHTML = `<img class="sea" alt="" src="art/menu/sea.png"><div class="shade${full ? ' full' : ''}"></div><div class="st"></div>`;
    document.body.appendChild(el);
    const img = el.querySelector('.sea'), st = el.querySelector('.st');
    // every pixel of the picture is a whole number of pixels of the screen, so the squares stay square and sharp
    function fit() { const d = window.devicePixelRatio || 1, k = Math.max(1, Math.ceil(Math.max(innerWidth * d / 480, innerHeight * d / 270))); img.style.width = 480 * k / d + 'px'; img.style.height = 270 * k / d + 'px'; st.style.transform = `translate(-50%,-50%) scale(${Math.min(innerWidth / 1920, innerHeight / 1080)})`; }
    addEventListener('resize', fit); fit();
    const S = { el, st, cur: 0, list: [], fit };
    // draw(html): every element with data-b is a button, in reading order; acts = what each name does
    S.draw = (html, acts) => {
      st.innerHTML = html; S.list = [...st.querySelectorAll('[data-b]')];
      S.list.forEach((b, i) => { b.onclick = () => { S.cur = i; S.mark(); if (!b.classList.contains('dis')) acts[b.dataset.b](b.dataset.v); }; b.onmousemove = () => { if (S.cur !== i) { S.cur = i; S.mark(); } }; });
      S.cur = Math.max(0, Math.min(S.cur, S.list.length - 1)); S.mark();
    };
    S.mark = () => S.list.forEach((b, i) => b.classList.toggle('cur', i === S.cur));
    S.move = (d) => { const n = S.list.length; if (!n) return; S.cur = (S.cur + d + n) % n; S.mark(); S.list[S.cur].scrollIntoView({ block: 'nearest' }); };
    S.ok = () => { const b = S.list[S.cur]; if (b) b.click(); };
    return S;
  }
  // a pirate on a canvas, standing, feet near the bottom. big = a titan needs more room
  function figure(cv, sprite, t = 0) {
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, cv.width, cv.height);
    try { window.PX.draw(g, sprite, { dir: 0, pose: 'idle', t, x: Math.round((cv.width - 48) / 2), y: cv.height - 68, s: 1 }); } catch (e) { console.error(e); }
  }
  return { make, figure, esc };
})();
