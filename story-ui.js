// The talking window of the quest, in the night look of the menus, the speaker cut out above it. One line at a time; a question is answered with the arrows or the mouse.
// It is one of the game's windows (WINDOWS in game.js): while it is open the pirate stands still.
'use strict';
window.STORYUI = (() => {
  const css = `
#talk{position:fixed;left:50%;bottom:18px;transform:translateX(-62%);width:min(820px,64vw);display:none;z-index:9;pointer-events:auto;cursor:pointer}
#talk.on{display:block}
#talk .face{position:absolute;left:calc(100% - 76px);bottom:-12px;z-index:0;pointer-events:none;line-height:0}
#talk .face canvas{height:min(78vh,570px);width:auto;max-width:34vw;object-fit:contain;object-position:bottom;image-rendering:pixelated}
#talk .face.no{display:none}
/* people who do not matter to the story: a small picture in a square beside the box, not a figure standing over it */
#talk .face.sq{left:calc(100% + 10px);bottom:0;width:min(190px,17vw);height:min(190px,17vw);box-sizing:border-box;padding:6px;background:rgba(14,14,17,.94);border:1px solid rgba(255,255,255,.22);box-shadow:0 18px 40px rgba(0,0,0,.6)}
#talk .face.sq canvas{width:100%;height:100%;max-width:none;object-position:center bottom}
#talk .box{position:relative;z-index:1;background:rgba(14,14,17,.94);border:1px solid rgba(255,255,255,.22);box-shadow:0 18px 40px rgba(0,0,0,.6);padding:26px 24px 10px}
#talk .who{position:absolute;top:-19px;left:14px;padding:2px 20px 4px;background:#000;border:1px solid rgba(255,255,255,.22);color:#f0d488;font:400 23px/28px 'Sticker','Card',sans-serif}
#talk .paper{color:#ecebef;min-height:88px;font:400 23px/1.45 'Card','Jersey 15',sans-serif}
#talk .paper.act,#talk .paper.board{text-align:center}
#talk .paper.act{font-style:italic;color:#cfcdd6}
#talk .opt{display:block;width:100%;text-align:left;margin:0 0 6px;padding:5px 12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.28);color:#ecebef;font:inherit;font-size:20px;cursor:pointer}
#talk .opt.cur{background:#fff;border-color:#fff;color:#000}
#talk .next{text-align:right;margin-top:4px;font:400 14px 'Card','Jersey 15',sans-serif;color:#9c9aa3}
#talk.top .face{bottom:auto;top:-22px}
#sub{position:fixed;left:50%;bottom:19%;transform:translateX(-50%);max-width:min(700px,90vw);display:none;text-align:center;font:400 19px/1.4 'Card','Jersey 15',sans-serif;padding:4px 16px;background:rgba(14,14,17,.94);border:1px solid rgba(255,255,255,.22);color:#ecebef;pointer-events:none;z-index:8}
#sub.on{display:block}#sub b{color:#f0d488;margin-right:8px}
#talk.top{bottom:auto;top:40px}
body.cine #hud,body.scene #hud{display:none}
body.talking #equip,body.talking #fruits,body.talking #wmoves,body.talking #prompts,body.talking #interact,body.talking #flame,body.talking #feed{visibility:hidden}`;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  const root = document.createElement('div'); root.id = 'talk'; root.innerHTML = '<div class="face"><canvas width="1" height="1"></canvas></div><div class="box"><div class="who"></div><div class="paper"></div><div class="next"></div></div>'; document.body.appendChild(root);
  const sub = document.createElement('div'); sub.id = 'sub'; document.body.appendChild(sub);
  const $ = (s) => root.querySelector(s), face = $('canvas'), fg = face.getContext('2d');
  const T = { open: false, lines: [], i: 0, sel: 0, at: 0, o: null, shown: 0 };
  const line = () => T.lines[T.i];

  // o = { lines, speaker(who) → { name, picture } , said(who, text), choose(key, i), line(i, n), end(finished) }
  function talk(o) { T.o = o; T.lines = o.lines.slice(); T.i = 0; T.open = true; root.classList.add('on'); root.classList.toggle('top', !!o.top); document.body.classList.add('talking'); document.body.classList.toggle('scene', !!o.top); sub.classList.remove('on'); show(); }
  function show() {
    const l = line(); if (!l) return close(true); T.sel = 0; T.at = performance.now();
    if (l.ask) { const me = T.o.speaker('you'); portrait(me.picture); $('.who').textContent = me.name; $('.paper').className = 'paper'; $('.paper').innerHTML = ''; l.say.forEach(([text], k) => { const b = document.createElement('button'); b.className = 'opt' + (k ? '' : ' cur'); b.textContent = text; b.addEventListener('mouseenter', () => pick(k)); b.addEventListener('click', (e) => { e.stopPropagation(); answer(k); }); $('.paper').appendChild(b); }); $('.next').textContent = 'Choose what to say'; }
    else { const [who, text] = l, S = T.o.speaker(who); portrait(S.picture, S.square); $('.who').textContent = S.name; $('.who').style.display = S.name ? '' : 'none'; $('.paper').className = 'paper' + (who === 'act' ? ' act' : who === 'paper' || who === 'log' ? ' board' : ''); $('.paper').textContent = text; $('.next').textContent = T.o.hint ? T.o.hint() : 'Next'; if (T.o.said) T.o.said(who, text); }
    if (l.ask) $('.who').style.display = ''; if (T.o.line) T.o.line(T.i, T.lines.length);
  }
  // the speaker stands over the box, cut out with a dark line and a white one round them
  const mask = document.createElement('canvas');
  function portrait(pic, square) {
    const box = $('.face'); box.classList.toggle('no', !pic); box.classList.toggle('sq', !!square); if (!pic) return;
    const put = () => {
      const w = pic.naturalWidth || pic.width, h = pic.naturalHeight || pic.height; face.width = w + 8; face.height = h + 4; mask.width = w; mask.height = h; fg.imageSmoothingEnabled = false;
      const m = mask.getContext('2d');
      for (const [color, r] of [['#ffffff', 3], ['#120c14', 1]]) { m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, w, h); m.drawImage(pic, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = color; m.fillRect(0, 0, w, h); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.abs(x) + Math.abs(y) <= r + 1) fg.drawImage(mask, 4 + x, 4 + y); }
      fg.drawImage(pic, 4, 4);
    };
    if (pic.tagName === 'IMG' && !pic.complete) { fg.clearRect(0, 0, face.width, face.height); pic.addEventListener('load', put, { once: true }); } else put();
  }
  function pick(k) { T.sel = k; [...$('.paper').children].forEach((b, i) => b.classList.toggle('cur', i === k)); }
  function answer(k) { const l = line(); if (!l || !l.ask || !l.say[k] || performance.now() - T.at < 200) return; const [text, reply, deed] = l.say[k], then = T.o.choose(l.ask, k, deed) || reply; T.lines.splice(T.i, 1, ['you', text.replace(/^“|”$/g, '')], ...then); show(); }
  function next() { const l = line(); if (!l || l.ask || performance.now() - T.at < 160) return; T.i++; show(); }
  function close(done = false) { if (!T.open) return; T.open = false; root.classList.remove('on'); document.body.classList.remove('talking', 'scene'); const o = T.o; T.o = null; if (o && o.end) o.end(done); }
  root.addEventListener('click', () => next());
  function tick() {
    const IN = window.GAME.IN, n = IN.nav(), l = line(); if (!l) return;
    if (n.back) return close(false);
    if (l.ask) { if (n.up || n.down) pick((T.sel + (n.down ? 1 : l.say.length - 1)) % l.say.length); if (n.ok || IN.pressed('interact')) answer(T.sel); }
    else if (n.ok || IN.pressed('interact') || IN.pressed('light')) next();
  }
  // what a friend near you is hearing: a line at the foot of the screen, nothing to press
  let subT = null;
  function overhear(name, text) { if (T.open) return; sub.innerHTML = ''; const b = document.createElement('b'); b.textContent = name; sub.append(b, document.createTextNode(text)); sub.classList.add('on'); clearTimeout(subT); subT = setTimeout(() => sub.classList.remove('on'), 2200 + text.length * 45); }

  const api = { get isOpen() { return T.open; }, open() {}, talk, close: () => close(false), tick, overhear, state: T };
  if (window.WINDOWS) window.WINDOWS.push(api);
  return api;
})();
