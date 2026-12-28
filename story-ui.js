// The talking window of the story, in the wood, parchment and brass of the ship. One line at a time; a question is answered with the arrows or the mouse.
// It is one of the game's windows (WINDOWS in game.js): while it is open the pirate stands still.
'use strict';
window.STORYUI = (() => {
  const css = `
#talk{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);width:min(820px,96vw);display:none;z-index:9;pointer-events:auto;cursor:pointer}
#talk.on{display:flex;align-items:flex-end;gap:0}
#talk .face{width:208px;height:248px;flex:none;background:#2a1a1e;border:4px solid #744331;box-shadow:0 0 0 2px #120c06,inset 0 0 0 2px #d2905e;display:grid;place-items:end center;overflow:hidden;z-index:1;margin-right:-6px}
#talk .face canvas{width:200px;height:240px}
#talk .face.no{display:none}
#talk .wood{flex:1;min-width:0;background:repeating-linear-gradient(180deg,#985c3e 0 17px,#744331 17px 19px);border:4px solid #4a2a26;box-shadow:0 0 0 2px #120c06,inset 0 0 0 2px #d2905e;padding:8px}
#talk .who{display:inline-block;margin:0 0 6px 8px;padding:1px 14px;background:#f4cc64;border:3px solid #2a181c;box-shadow:inset 0 -3px 0 #a87a2a;color:#2a181c;font:400 26px/28px 'Bangers',sans-serif;letter-spacing:1px}
#talk .paper{background:#efdfb8;border:3px solid #c8a878;color:#2a181c;padding:10px 14px;min-height:96px;font-size:21px;line-height:1.3}
#talk .paper.act{background:#e4d0a4;font-style:italic;text-align:center}
#talk .paper.board{background:#e4d0a4;text-align:center}
#talk .opt{display:block;width:100%;text-align:left;margin:5px 0 0;padding:5px 10px;background:#c8a878;border:2px solid #80503a;color:#2a181c;font:inherit;font-size:19px}
#talk .opt.cur{background:#f4cc64;border-color:#2a181c}
#talk .next{text-align:right;margin-top:4px;font-size:14px;color:#f8ecd4;text-shadow:0 1px 0 #2a181c}
#sub{position:fixed;left:50%;bottom:19%;transform:translateX(-50%);max-width:min(700px,90vw);display:none;text-align:center;font-size:19px;padding:4px 14px;background:rgba(20,12,16,.82);border:2px solid #744331;color:#f8ecd4;pointer-events:none;z-index:8}
#sub.on{display:block}#sub b{color:#f4cc64;margin-right:8px}
#talk.top{bottom:auto;top:18px;align-items:flex-start}
body.cine #hud,body.scene #hud{display:none}
body.talking #equip,body.talking #fruits,body.talking #wmoves,body.talking #prompts,body.talking #interact,body.talking #flame,body.talking #feed{visibility:hidden}`;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  const root = document.createElement('div'); root.id = 'talk'; root.innerHTML = '<div class="face"><canvas width="400" height="480"></canvas></div><div class="wood"><div class="who"></div><div class="paper"></div><div class="next"></div></div>'; document.body.appendChild(root);
  const sub = document.createElement('div'); sub.id = 'sub'; document.body.appendChild(sub);
  const $ = (s) => root.querySelector(s), face = $('canvas'), fg = face.getContext('2d');
  const T = { open: false, lines: [], i: 0, sel: 0, at: 0, o: null, shown: 0 };
  const line = () => T.lines[T.i];

  // o = { lines, speaker(who) → { name, picture } , said(who, text), choose(key, i), line(i, n), end(finished) }
  function talk(o) { T.o = o; T.lines = o.lines.slice(); T.i = 0; T.open = true; root.classList.add('on'); root.classList.toggle('top', !!o.top); document.body.classList.add('talking'); document.body.classList.toggle('scene', !!o.top); sub.classList.remove('on'); show(); }
  function show() {
    const l = line(); if (!l) return close(true); T.sel = 0; T.at = performance.now();
    if (l.ask) { const me = T.o.speaker('you'); portrait(me.picture); $('.who').textContent = me.name; $('.paper').className = 'paper'; $('.paper').innerHTML = ''; l.say.forEach(([text], k) => { const b = document.createElement('button'); b.className = 'opt' + (k ? '' : ' cur'); b.textContent = text; b.addEventListener('mouseenter', () => pick(k)); b.addEventListener('click', (e) => { e.stopPropagation(); answer(k); }); $('.paper').appendChild(b); }); $('.next').textContent = 'Choose what to say'; }
    else { const [who, text] = l, S = T.o.speaker(who); portrait(S.picture); $('.who').textContent = S.name; $('.who').style.display = S.name ? '' : 'none'; $('.paper').className = 'paper' + (who === 'board' || who === 'act' ? ' ' + who : ''); $('.paper').textContent = text; $('.next').textContent = T.o.hint ? T.o.hint() : 'Next'; if (T.o.said) T.o.said(who, text); }
    if (l.ask) $('.who').style.display = ''; if (T.o.line) T.o.line(T.i, T.lines.length);
  }
  function portrait(pic) { const box = $('.face'); box.classList.toggle('no', !pic); if (!pic) return; const put = () => { const drawing = pic.tagName === 'IMG'; face.style.imageRendering = drawing ? 'auto' : 'pixelated'; fg.imageSmoothingEnabled = drawing; fg.clearRect(0, 0, 400, 480); fg.drawImage(pic, 0, 0, 400, 480); }; if (pic.tagName === 'IMG' && !pic.complete) { fg.clearRect(0, 0, 400, 480); pic.addEventListener('load', put, { once: true }); } else put(); }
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
