// node tools/test_ace.js — Ace, the sword of Roger, and its two moves
const R = require('path').join(__dirname, '..');
const { start } = require(R+'/tools/test_ope.js');
(async()=>{ const T=await start(), {page,run}=T, ev=(f,a)=>page.evaluate(f,a); let fail=0;
 const check=(n,ok,x='')=>{if(!ok)fail++;console.log((ok?'ok   ':'FAIL ')+n+(ok?'':' '+x))};
 await ev(()=>{window.__game.player.fruit=null}); await T.hold('ace'); await run(1500);
 const st=()=>ev(()=>{const p=window.__game.player;return{clip:p.state==='attack'&&p.move.clip,st:p.st,x:p.x,w:p.wb.w.id,wcd:{...(p.wcd||{})},hp:window.__game.enemies.map(e=>e.hp)}});
 const ready=()=>ev(()=>{const p=window.__game.player;p.wcd={};p.st=p.maxSt;p.state='move';p.move=null;p.face=0;p.lock=null});
 check('Ace in hand',(await st()).w==='ace');
 await T.foes([['brute',150,0],['marine',260,20],['marine',-90,0],['marine',430,0]]); await ready(); await T.key('KeyF',50); await run(2200); let s=await st();
 check(`Kamusari hits both once (${9000-s.hp[0]}, ${9000-s.hp[1]})`,s.hp[0]<9000&&s.hp[1]<9000&&9000-s.hp[0]<1200,JSON.stringify(s));
 check('not behind or past range; cooldown; ends',s.hp[2]===9000&&s.hp[3]===9000&&s.wcd.ace1>8&&!s.clip,JSON.stringify(s));
 await T.foes([['brute',100,0],['marine',150,50],['marine',-110,0],['marine',300,0]]); await ready(); const x0=(await st()).x; await T.key('KeyY',50); await run(500);
 check('Clash lunges first',(await st()).x>x0+20&&(await st()).hp[0]===9000,JSON.stringify(await st())); await run(2000); s=await st();
 check(`Clash hits the spot (${9000-s.hp[0]}, ${9000-s.hp[1]})`,s.hp[0]<9000&&s.hp[1]<9000,JSON.stringify(s));
 check('not behind or far; cooldown; ends',s.hp[2]===9000&&s.hp[3]===9000&&s.wcd.ace2>15&&!s.clip,JSON.stringify(s));
 await ev(()=>{window.GAME.equipSlot('main',null);window.__game.openMenu('weaponchest')}); await run(300);
 await ev(()=>[...document.querySelectorAll('.mi')].find(b=>/^Ace/.test(b.textContent.trim())).click()); await run(300); check('weapon chest hands it over',(await st()).w==='ace');
 check('no errors',!T.errors.length,T.errors.slice(0,4).join('|')); await T.close(); process.exit(fail?1:0); })();
