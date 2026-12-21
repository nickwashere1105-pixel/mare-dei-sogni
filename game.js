// Il Mare dei Sogni — avventura pirata multiplayer (1-5 giocatori)
// Personaggi, luoghi e storia originali.
{
'use strict';
const T = 32;            // tile size
const MW = 500, MH = 380;  // island map size in tiles (whole regions)
const K = 10;  // islands are sketched on a 50x38 grid and scaled up K times
const SPEED = 150;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------------------------------------------------------------- characters
const CHARS = [
  {id:'rio', name:'Rio Brace', role:'Capitano', color:'#d6402b',
    look:{skin:'#f1c08e', hair:'#2a1a0c', shirt:'#d6402b', pants:'#2d4b7a', hat:'tricorn'},
    dream:'Trovare la Bussola dell\'Alba, che indica la strada verso qualsiasi cosa tu desideri.',
    pieces:['Ago della Bussola','Quadrante d\'ottone','Rosa dei Venti'],
    end:'La Bussola dell\'Alba si ricompone tra le tue mani e la lancetta gira... verso la tua ciurma. "Allora è questo che desideravo davvero!"'},
  {id:'kaede', name:'Kaede', role:'Spadaccina', color:'#2f9e57',
    look:{skin:'#f6d2b0', hair:'#1d3b2a', shirt:'#2f9e57', pants:'#1e1e1e', hat:'band'},
    dream:'Riforgiare la Lama del Vento, la spada che taglia le tempeste.',
    pieces:['Frammento di lama','Elsa di corallo','Pietra del Vento'],
    end:'Nella fucina del tesoro i tre pezzi si fondono: la Lama del Vento fischia come una burrasca. Nessuna tempesta ti fermerà più.'},
  {id:'tullio', name:'Tullio', role:'Cuoco', color:'#f2b632',
    look:{skin:'#e0a878', hair:'#d9c9a0', shirt:'#ffffff', pants:'#3a3a3a', hat:'toque'},
    dream:'Cucinare la Zuppa dell\'Oceano, il piatto che fa piangere di gioia anche i mostri marini.',
    pieces:['Fungo Luminoso','Pepe di Fuoco','Sale di Ghiaccio'],
    end:'Accendi il fuoco sul tesoro e cucini la Zuppa dell\'Oceano. Il profumo arriva fino all\'orizzonte e perfino le onde si calmano per assaggiarla.'},
  {id:'mira', name:'Mira', role:'Navigatrice', color:'#2f7fd1',
    look:{skin:'#f3c9a0', hair:'#e0702a', shirt:'#2f7fd1', pants:'#f3e3b5', hat:'cap'},
    dream:'Disegnare la Carta di Tutti i Mari, la prima mappa completa del mondo.',
    pieces:['Mappa: pezzo nord','Mappa: pezzo est','Mappa: pezzo sud'],
    end:'Unisci i pezzi con l\'ultimo, nascosto nel forziere: la Carta di Tutti i Mari è completa. Adesso nessun mare è più un mistero.'},
  {id:'bongo', name:'Bongo', role:'Inventore', color:'#8a52c9',
    look:{skin:'#8d5a3b', hair:'#111', shirt:'#8a52c9', pants:'#6b3f1f', hat:'goggles'},
    dream:'Costruire il Tuonabomba, il cannone che spara fuochi d\'artificio fino alla luna.',
    pieces:['Molla d\'oro','Canna di bronzo','Polvere di stelle'],
    end:'Monti il Tuonabomba sul teschio d\'oro e... BOOM! Un fuoco d\'artificio enorme disegna in cielo la bandiera della vostra ciurma.'},
];
const CH = Object.fromEntries(CHARS.map(c => [c.id, c]));

// ---------------------------------------------------------------- pirate creator data (see data.js)
const CR = window.CREATOR;
const OPT = {
  sk:['#f6d2b0','#f1c08e','#e0a878','#c98a5a','#8d5a3b','#5e3a22','#9ab8c8','#a8a8a8'],
  hc:['#1a1410','#4a2b12','#a0522d','#e0702a','#f2d06b','#e8e8e8','#2f7fd1','#2f9e57','#d6408a','#8a52c9'],
  hs:[['short','Corti'],['long','Lunghi'],['spiky','A punta'],['tail','Coda'],['curly','Ricci'],['bald','Rasati']],
  ht:[['none','Niente'],['tricorn','Tricorno'],['bandana','Bandana'],['band','Fascia'],['cap','Berretto'],['beanie','Cuffia'],['toque','Cappello da cuoco'],['goggles','Occhialoni']],
  hk:['#222222','#d6402b','#2f7fd1','#2f9e57','#f2b632','#ffffff','#8a52c9','#6b3f1f'],
  sh:['#d6402b','#2f7fd1','#2f9e57','#f2b632','#8a52c9','#ffffff','#222222','#e0702a','#3fb8b0','#d6408a'],
  pa:['#2d4b7a','#1e1e1e','#6b3f1f','#f3e3b5','#3a3a55','#2f6a4a','#9a2a2a'],
  sex:[['m','Maschio'],['f','Femmina']],
  size:[['medio','Media'],['alto','Alta'],['basso','Bassa'],['robusto','Robusta']],
  ex:[['none','Niente'],['scar','Cicatrice'],['patch','Benda sull\'occhio'],['beard','Barba'],['earring','Orecchino']],
  bg:['Orfano cresciuto tra le casse del porto','Ex mozzo fuggito dalla Marina Grigia','Figlio di pescatori di un villaggio lontano','Studioso scappato dalla grande biblioteca','Ladro gentiluomo che ruba solo ai prepotenti','Unico superstite di un naufragio'],
};
const RACE = Object.fromEntries(CR.RACES.map(r => [r[0], r]));
const SUB = Object.fromEntries(CR.SUBRACES.map(r => [r[0], r]));
const STYLE = Object.fromEntries(CR.STYLES.map(r => [r[0], r]));
const WPN = Object.fromEntries(CR.WEAPONS.map(w => [w.id, w]));
const FRUIT = Object.fromEntries(CR.FRUITS.map(f => [f[0], f]));
const FCLS = Object.fromEntries(CR.FRUIT_CLASSES);
const STAT = Object.fromEntries(CR.STATS);
// fruits that change gameplay (the others are for show and for the story)
const PW = {tuono:1, radice:1, lume:1, bolla:1, eco:1, fiamma:1, gelo:1, vento:1};
const ROLE_HINT = {Navigatore:'Con un navigatore a bordo la nave arriva in metà tempo.', Vedetta:'La vedetta vede gli oggetti da più lontano.', Timoniere:'Con un timoniere a bordo la nave arriva in metà tempo.'};
const DREAMS = CHARS.map(c => [c.id, c.dream.split(',')[0].replace(/\.$/, ''), c.pieces.join(', ')]);
const HEX = /^#[0-9a-f]{6}$/i;
const ids = a => a.map(x => Array.isArray(x) ? x[0] : x);
function cleanLook(l){
  l = l || {};
  const pickv = (v, arr, d) => ids(arr).includes(v) ? v : d;
  return {sk:HEX.test(l.sk) ? l.sk : OPT.sk[1], hc:HEX.test(l.hc) ? l.hc : '#1a1410', hs:pickv(l.hs, OPT.hs, 'short'), ht:pickv(l.ht, OPT.ht, 'none'),
    hk:HEX.test(l.hk) ? l.hk : '#222222', sh:HEX.test(l.sh) ? l.sh : '#d6402b', pa:HEX.test(l.pa) ? l.pa : '#2d4b7a', ex:pickv(l.ex, OPT.ex, 'none'),
    race:RACE[l.race] ? l.race : 'umano', sub:SUB[l.sub] ? l.sub : '', sex:pickv(l.sex, OPT.sex, 'm'), size:pickv(l.size, OPT.size, 'medio'),
    wk:['blade','gun','other',''].includes(l.wk) ? l.wk : '', ws:clamp(l.ws | 0, 0, 4), bl:clamp(l.bl | 0, 0, 3), fc:HEX.test(l.fc) ? l.fc : ''};
}
// final stats: base (5 + spent points) then race and sub-race modifiers, kept within 5..100
function finalStats(ch){
  const st = {};
  for (const [k] of CR.STATS) st[k] = ch.pts[k] || 5;
  const r = RACE[ch.race]; if (r) { st[r[2]] += 6; st[r[3]] -= 4; }
  const s = SUB[ch.sub]; if (s) { st[s[2]] += 5; st[s[3]] -= 3; }
  for (const k in st) st[k] = clamp(st[k], 5, 100);
  return st;
}
const TYPES = {'str,spd':'Assaltatore','str,vit':'Colosso','str,end':'Lottatore','str,tec':'Spaccapietre','str,wil':'Furia','spd,vit':'Corridore','spd,end':'Maratoneta','spd,tec':'Duellante','spd,wil':'Lampo',
  'vit,end':'Muraglia','vit,tec':'Guaritore','vit,wil':'Inarrestabile','end,tec':'Stratega','end,wil':'Veterano','tec,wil':'Maestro'};
function derived(st){
  const order = CR.STATS.map(s => s[0]);
  const top = Object.entries(st).sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0])).slice(0, 2).map(e => e[0]).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return {type:TYPES[top.join(',')] || 'Equilibrato', hp:50 + st.vit * 10 + st.end * 4, pow:st.str * 3 + st.tec, res:st.end * 3 + st.vit, ini:st.spd * 2 + st.wil};
}
// how the stats and powers change play: m = {cust, lk}
const perk = {
  speed: m => (m.cust.pw === 'tuono' ? 1.3 : 1) * (m.lk.race === 'cielo' ? 1.1 : 1) * (0.9 + (m.cust.stats ? m.cust.stats.spd : 10) / 100),
  solo: m => m.cust.pw === 'radice' || m.lk.race === 'gigante' || m.lk.sub === 'mezzogigante' || (m.cust.stats && m.cust.stats.str >= 25),
  reach: m => Math.max((m.cust.pw === 'lume' || m.cust.pw === 'fiamma') ? 82 : m.lk.race === 'bestia' ? 70 : 54, 50 + (m.cust.stats ? m.cust.stats.tec : 5) * .8) + (m.cust.rl === 'Vedetta' ? 10 : 0),
  water: m => m.cust.pw === 'bolla' || m.cust.pw === 'gelo' || m.lk.race === 'sirena' || m.lk.race === 'squalo' || m.lk.sub === 'mezzosqualo',
};
const WDRAW = l => !l.wk ? '' : l.wk === 'gun' ? 'pistola' : l.wk === 'other' ? (l.ws >= 4 ? 'ancora' : 'bastone') : (l.ws >= 3 ? 'spadone' : 'sciabola');
const toLook = l => ({skin:l.sk, hair:l.hc, shirt:l.sh, pants:l.pa, hat:l.ht === 'none' ? '' : l.ht, style:l.hs, hatc:l.hk, ex:l.ex, race:l.race, sub:l.sub, sex:l.sex, size:l.size, wp:WDRAW(l), bl:l.bl, fc:l.fc});


// ---------------------------------------------------------------- islands
// blobs: [cx, cy, rx, ry] in tiles. pier at (dock.x, dock.y0..dock.y1), ship below.
const ISLANDS = [
  {name:'Porto Ancora', theme:'village', seed:11, pos:[180,330],
    blobs:[[25,17,17,11],[13,14,8,7],[37,13,8,7]], dock:{x:25,y0:27,y1:32},
    bld:[{k:'tavern',x:21,y:6,w:7,h:4,label:'Taverna del Barile'},{k:'hut',x:10,y:9,w:4,h:3},{k:'hut',x:36,y:8,w:4,h:3},{k:'forge',x:32,y:17,w:4,h:3},{k:'hut',x:14,y:19,w:4,h:3}],
    npcs:[{id:'perla',name:'Nonna Perla',x:24.5,y:11.5,look:{skin:'#f1c9a5',hair:'#ddd',shirt:'#a8324a',pants:'#5b2a3a',hat:'bun'}},
          {id:'gufo',name:'Vecchio Gufo',x:19.5,y:24.5,look:{skin:'#d9a982',hair:'#eee',shirt:'#476a6f',pants:'#2b2b2b',hat:'beard'}}],
    spots:{}, cave:null},
  {name:'Bosco Fungoso', theme:'mushroom', seed:23, pos:[420,150],
    blobs:[[25,16,18,11],[12,20,8,7],[38,10,8,6]], dock:{x:25,y0:26,y1:31},
    bld:[{k:'mushhouse',x:11,y:7,w:4,h:4},{k:'cave',x:37,y:5,w:5,h:3}],
    npcs:[{id:'malva',name:'Strega Malva',x:15.5,y:12.5,look:{skin:'#bfe0a0',hair:'#5b2a7a',shirt:'#6b3fa0',pants:'#3a2050',hat:'witch'}},
          {id:'fungolo',name:'Fungolo',x:32.5,y:15.5,look:{skin:'#f5e6d0',hair:'#fff',shirt:'#e8e0d0',pants:'#a07850',hat:'mushroom'}},
          {id:'tasso',name:'Ranger Tasso',x:21.5,y:21.5,look:{skin:'#d8a070',hair:'#555',shirt:'#5d7a3a',pants:'#4a3a20',hat:'ranger'}}],
    spots:{p1:[8,21],p2:[20,7],p3:[39.5,8.5],p4:[41,19],p5:[30,9]}, cave:{x:39.5,y:9.5,spot:'p3'}},
  {name:'Rocca Grigia', theme:'rock', seed:37, pos:[700,200],
    blobs:[[25,16,17,11],[10,12,8,7],[40,17,7,8]], dock:{x:25,y0:26,y1:31},
    bld:[{k:'fort',x:27,y:5,w:7,h:5,label:'Forte della Marina Grigia'},{k:'forge',x:12,y:15,w:4,h:3},{k:'cave',x:7,y:6,w:5,h:3}],
    npcs:[{id:'ferro',name:'Capitana Ferro',x:30.5,y:11.5,look:{skin:'#e8b890',hair:'#888',shirt:'#9aa6b2',pants:'#33404d',hat:'navy'}},
          {id:'orso',name:'Fabbro Orso',x:14.5,y:19.5,look:{skin:'#c98a5a',hair:'#3a2010',shirt:'#7a4a2a',pants:'#2a2a2a',hat:'beard'}},
          {id:'pip',name:'Sentinella Pip',x:36.5,y:21.5,look:{skin:'#f1c9a5',hair:'#c0a060',shirt:'#9aa6b2',pants:'#33404d',hat:'navy'}}],
    spots:{q1:[22,6],q2:[9.5,9.5],q3:[43,14],q4:[17,25],q5:[6,17]}, cave:{x:9.5,y:10.5,spot:'q2'}},
  {name:'Punta Gelo', theme:'snow', seed:41, pos:[640,430],
    blobs:[[25,16,18,11],[11,18,8,8],[40,20,7,8]], dock:{x:25,y0:26,y1:31},
    bld:[{k:'igloo',x:13,y:8,w:4,h:3},{k:'cave',x:40,y:13,w:5,h:3},{k:'hut',x:30,y:19,w:4,h:3}],
    npcs:[{id:'brina',name:'Nonno Brina',x:16.5,y:13.5,look:{skin:'#f1d0b5',hair:'#fff',shirt:'#3a6ea5',pants:'#2b3a55',hat:'beard'}},
          {id:'fiocco',name:'Fiocco lo Yeti',x:33.5,y:9.5,look:{skin:'#dfeaf2',hair:'#fff',shirt:'#f4f8fb',pants:'#dfeaf2',hat:'yeti'}},
          {id:'nora',name:'Pescatrice Nora',x:28.5,y:24.5,look:{skin:'#e0b090',hair:'#7a3a1a',shirt:'#c44a3a',pants:'#3a3a55',hat:'hood'}}],
    spots:{r1:[8,23],r2:[24,7],r3:[42.5,16.5],r4:[44,25],r5:[12,6]}, cave:{x:42.5,y:17.5,spot:'r3'}},
  {name:'Isola del Teschio Dorato', theme:'gold', seed:53, pos:[870,90],
    blobs:[[25,15,16,11],[15,19,7,6],[35,19,7,6]], dock:{x:25,y0:25,y1:30},
    bld:[{k:'skull',x:22,y:4,w:7,h:5},{k:'ruin',x:12,y:12,w:3,h:3},{k:'ruin',x:36,y:12,w:3,h:3}],
    npcs:[{id:'spirito',name:'Spirito Guardiano',x:25.5,y:13.5,look:{skin:'#bfefff',hair:'#e8fbff',shirt:'#9fe3ff',pants:'#9fe3ff',hat:'ghost'}}],
    spots:{}, cave:null, chest:[25.5,10.2]},
  {name:'Il Pilastro Spezzato', theme:'mount', seed:67, pos:[90,150],
    blobs:[[25,17,19,13]], dock:{x:25,y0:29,y1:34},
    bld:[{k:'arch',x:21,y:11,w:9,h:5,label:'La Soglia'}],
    npcs:[{id:'brezza',name:'Vecchia Brezza',x:23.5,y:28.4,look:{skin:'#e0b090',hair:'#ddd',shirt:'#3a6e8a',pants:'#2b3a45',hat:'hood',hatc:'#3a6e8a',sex:'f'},
            lines:['Benvenuti ai piedi del Pilastro Spezzato. Quando il mondo si è frantumato, questa montagna si è crepata... e da allora il mare ci sale sopra.',
              'La Corrente a Spirale gira tre volte intorno al monte e porta le navi fino alla Soglia, l\'arco di pietra sulla cima. Da lì si precipita giù, verso i mari interni.',
              'Il Custode della Soglia veglia sotto l\'arco. Nessuno lo ha mai visto dormire.',
              'Quando la ciurma è pronta, tornate alla nave e scegliete la rotta: la Corrente farà il resto. Tenetevi forte.',
              'Si racconta di un luogo oltre tutti gli orizzonti: il Primo Orizzonte. Forse la Soglia è il primo passo per trovarlo.']},
          {id:'eremita',name:'L\'Eremita della Soglia',x:29,y:16.5,look:{skin:'#c9a27a',hair:'#fff',shirt:'#e8e0d0',pants:'#8a7a5a',hat:'beard'},
            lines:['Hai scalato il Pilastro a piedi? Pochi lo fanno. Le navi salgono con la Corrente, gli uomini con le gambe.',
              'Sull\'arco sono incise parole più antiche della catastrofe. Parlano di cinque Echi e di un mare intero.',
              'Guarda giù: da qui si vedono i cinque mari. Fuori, il Mare Esterno. Oltre la Soglia, la Cintura delle Tempeste.']}],
    spots:{}, cave:null},
  {name:'Capo delle Due Vedette', theme:'cape', seed:79, pos:[262,108], noLobes:true,
    blobs:[[22,19,12,10],[33,8,10,4.6],[33,29.5,10,4.2],[5,5,3.5,2.6]], dock:{x:20,y0:27,y1:32},
    bld:[], npcs:[], spots:{}, cave:null},
];
const MOUNT = 5;
const CAPE = 6;   // Twinwatch Cape: the coast right below the mountain  // the gateway mountain where every voyage begins
const FINAL = 4;
const BOSS_AT = [[40, 14], [33, 9], [40, 17], [34, 13], [25, 18], [25, 19.5], [30, 19]];  // where each island's great enemy waits (sketch grid)

// ---------------------------------------------------------------- quests
// QUESTS[char][k] for islands 1..3: {isl, npc, item, spot, ask, thanks}
const Q = (isl, npc, item, spot, ask, thanks) => ({isl, npc, item, spot, ask, thanks});
const QUESTS = {
  rio:[
    Q(1,'fungolo','il flauto di Fungolo','p4','Ho perso il mio flauto vicino alla spiaggia a est! Senza musica i funghi non crescono. Se me lo riporti ti do una cosa che luccica, trovata dentro un fungo.','Il mio flauto! Tieni: questo ago d\'argento punta sempre verso qualcosa... forse verso di te.'),
    Q(2,'ferro','il cannocchiale della Capitana','q3','Un pirata? Hmpf. La Marina Grigia non aiuta i pirati... però qualcuno mi ha rubato il cannocchiale. Sta sulla scogliera a est. Riportalo e chiuderò un occhio.','Non dirlo a nessuno, ma sei meno peggio degli altri pirati. Prendi questo quadrante d\'ottone, era nel nostro magazzino.'),
    Q(3,'brina','la sciarpa rossa di Nonno Brina','r5','Brrr! Il vento si è portato via la mia sciarpa rossa, è finita tra le rocce a nord-ovest. Me la ritrovi, ragazzo?','Ah, che tepore! Sai, questa rosa dei venti l\'ho trovata da giovane. Penso stia meglio a te.')],
  kaede:[
    Q(1,'tasso','la lanterna del Ranger','p3','Nella grotta a nord-est c\'è la mia lanterna, ma un masso enorme blocca l\'entrata. Da solo non lo sposto: serve una mano dalla tua ciurma.','Ottimo lavoro di squadra! Quando ho perso la lanterna ho trovato questo frammento di lama. Taglia anche le foglie al vento...'),
    Q(2,'orso','il carbone nero','q2','Una spadaccina, eh? Ti forgio un\'elsa degna, ma mi serve il carbone nero della grotta a nord-ovest. C\'è un masso davanti: fatti aiutare.','Questo carbone brucia come un drago! Ecco la tua elsa di corallo, temprata a dovere.'),
    Q(3,'fiocco','il cristallo blu','r2','Grrrao... (Fiocco indica una collina a nord e mima un cristallo luccicante. Sembra molto triste.)','GRAAAH! (Fiocco abbraccia il cristallo e ti dà in cambio una pietra che fischia come il vento.)')],
  tullio:[
    Q(1,'malva','la rugiada viola','p1','Un cuoco! Preparami una pozione... no, scherzo. Portami la rugiada viola dallo stagno a ovest e ti darò il fungo più luminoso del bosco.','Mmh, fresca fresca! Ecco il Fungo Luminoso: fa brillare qualsiasi zuppa.'),
    Q(2,'pip','le uova di gabbiano','q1','Sono di guardia da tre giorni e ho una fame! Sulla collina a nord ci sono uova di gabbiano. Se me le cucini... cioè, me le porti, ti regalo il mio pepe segreto.','Che profumo solo a guardarle! Tieni il Pepe di Fuoco, attento che pizzica.'),
    Q(3,'nora','la rete da pesca','r4','La mareggiata ha portato la mia rete sulla spiaggia a sud-est. Riportala e ti do il sale più raro del mondo, quello che si forma sul ghiaccio.','Grazie, cuoco! Ecco il Sale di Ghiaccio. Un pizzico basta per un oceano di zuppa.')],
  mira:[
    Q(1,'malva','una piuma di gufo','p2','Una navigatrice! Ho un vecchio pezzo di mappa che non so leggere. Te lo scambio con una piuma di gufo: ne trovi nel boschetto a nord.','Splendida piuma! Ecco la mappa. C\'è scritto "Nord" da qualche parte... o forse è una macchia di sugo.'),
    Q(2,'ferro','la lettera sigillata','q4','La Marina ha perso una lettera sigillata vicino alla spiaggia a sud. Riportala intatta e potrai copiare una delle nostre carte.','Sigillo intatto, brava. Ecco: il pezzo est delle nostre carte nautiche. Non perderlo.'),
    Q(3,'fiocco','il pentolino','r1','Grao? (Fiocco si tocca la pancia e indica la costa a sud-ovest. Ha perso il suo pentolino per la zuppa.)','Grao grao! (Fiocco tira fuori da sotto il pelo un pezzo di mappa tutto stropicciato e te lo regala.)')],
  bongo:[
    Q(1,'fungolo','la ghianda gigante','p5','Le ghiande giganti a nord sono perfette per i miei esperimenti, ma sono troppo pesanti per me. Me ne porti una? Ho una molla d\'oro che non mi serve.','Che ghianda! Ecco la molla d\'oro: rimbalza fino al cielo, perfetta per un inventore.'),
    Q(2,'orso','un rottame di bronzo','q5','Cerchi una canna di cannone? Ne ricavo una da qualsiasi rottame di bronzo. Ce n\'è uno tra le rocce a ovest.','Bel bronzo! Clang, clang... ecco una canna di bronzo che regge qualsiasi esplosione.'),
    Q(3,'brina','la stella caduta','r3','Stanotte una stella è caduta nella grotta a est. Brilla ancora, ma un masso blocca l\'entrata. Prendila tu, io sono troppo vecchio.','Allora era vera! Sbriciolata è polvere di stelle: un inventore ne saprà fare buon uso.')],
};

// ---------------------------------------------------------------- utils
function rng(seed){ let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const m = v => clamp(Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f), 0, 255); return `rgb(${m(r)},${m(g)},${m(b)})`; };

// ---------------------------------------------------------------- tilemaps
const THEMES = {
  village:{grass:"#5cb83c", grass2:"#4ca232", sand:"#f0d68a", path:"#b8b0a0", tree:'palm'},
  mushroom:{grass:'#4f9a6a', grass2:'#458c5e', sand:'#e8d49a', path:'#a88a5a', tree:'mush'},
  rock:{grass:'#98a37a', grass2:'#8a956c', sand:'#d9c99a', path:'#9a8a70', tree:'rock'},
  snow:{grass:'#eef5fa', grass2:'#dfeaf3', sand:'#cfdbe4', path:'#b9c8d4', tree:'pine'},
  mount:{grass:'#6f9a5a', grass2:'#5f8a4c', sand:'#b8aa8c', path:'#a8a49a', tree:'rock'},
  cape:{grass:'#5aa860', grass2:'#4a9850', sand:'#ead9a6', path:'#b4ac9c', tree:'palm'},
  gold:{grass:'#d9b85a', grass2:'#cdab4c', sand:'#f6e2a0', path:'#b8904a', tree:'goldpalm'},
};
// tile codes: 0 water,1 sand,2 grass,3 path,4 pier,9 blocked-on-land(tree/building)
// ---------------------------------------------------------------- factions of the Shattered Seas
const FACTIONS = {
  corona:{n:'Corona di Ferro', del:'della Corona di Ferro', c:'#8a9aae', rival:'flotte', d:'Un impero navale che vuole il controllo di tutti i mari. È lei a mettere le taglie sui pirati.'},
  flotte:{n:'Flotte Libere', del:'delle Flotte Libere', c:'#d6402b', rival:'corona', d:'Ciurme indipendenti e vagabondi del mare. Odiano chiunque serva la Corona.'},
  archivio:{n:'Archivio Velato', del:'dell\'Archivio Velato', c:'#8a52c9', rival:'chiesa', d:'Una società segreta che custodisce la storia proibita del mondo, e la verità sull\'antica catastrofe.'},
  chiesa:{n:'Chiesa Sommersa', del:'della Chiesa Sommersa', c:'#2f8f8a', rival:'archivio', d:'Un ordine misterioso che venera qualcosa che dorme sotto l\'oceano. Protegge i morti che camminano.'},
  borsa:{n:'Borsa Dorata', del:'della Borsa Dorata', c:'#f2b632', rival:'legione', d:'Mercanti ricchissimi che controllano le rotte commerciali. Tutto ha un prezzo.'},
  legione:{n:'Legione Cinerea', del:'della Legione Cinerea', c:'#6a6a6a', rival:'borsa', d:'Un esercito che dà la caccia alle armi antiche, costi quel che costi.'},
};
const ISL_FAC = [['borsa', 'flotte', 'corona'], ['archivio', 'chiesa', 'flotte'], ['corona', 'borsa', 'legione'], ['legione', 'flotte', 'archivio'], ['chiesa', 'archivio', 'flotte'], ['archivio', 'legione', 'flotte'], ['flotte', 'borsa', 'archivio']];
// what each kill does to reputation (r) and to your bounty (b)
const KILL_FX = {bandito:{r:{corona:1, borsa:1, flotte:-1}}, mozzo:{r:{corona:-2, flotte:1}, b:300}, fuciliere:{r:{corona:-2, flotte:1}, b:400}, spora:{r:{archivio:1}}, lupo:{r:{legione:1}}, scheletro:{r:{chiesa:-2, archivio:1}, b:100},
  guardiano:{r:{archivio:-1, legione:1}}, custode:{r:{archivio:3}, b:3000}, mercenario:{r:{borsa:1}}, sicario:{r:{borsa:1}}, cappabianca:{r:{corona:-2, flotte:1}, b:350}, capomaschera:{r:{borsa:4, legione:-3}, b:6000}, colosso:{r:{chiesa:3}, b:1000}, giada:{r:{legione:2}, b:9000}, ambra:{r:{legione:2}, b:9000}, cacciatore:{r:{corona:-15, flotte:8}, b:25000}, duellante:{b:15000}, ruggine:{r:{corona:5, borsa:5, flotte:-5}, b:5000}, madre:{r:{archivio:5}, b:8000}, ferraglia:{r:{corona:-15, flotte:10}, b:30000}, zanna:{r:{legione:-10, borsa:5}, b:20000}, barbacenere:{r:{chiesa:-10, flotte:5}, b:50000},
  scogliera:{r:{chiesa:-1}}, anguilla:{r:{}}, lama:{r:{flotte:1, borsa:-1}}, tiratore:{r:{flotte:1, borsa:-1}}, sable:{r:{flotte:4, borsa:-4}, b:8000}, rook:{r:{flotte:8, borsa:-8}, b:15000}};
const WANTS = {corona:['bandito', 'scheletro', 'lupo', 'spora', 'serpentello', 'granchio'], flotte:['mozzo', 'fuciliere', 'lama', 'tiratore'], archivio:['spora', 'scheletro'], chiesa:['bandito', 'mozzo', 'lupo'], borsa:['bandito', 'lupo', 'spora', 'mercenario', 'sicario', 'scogliera'], legione:['mozzo', 'scheletro', 'spora', 'guardiano', 'cappabianca']};
const PLUR = {cache:'bauli recuperati', serpentello:'serpi delle maree', granchio:'bruti guscio-di-roccia', mercenario:'mercenari mascherati', sicario:'sicari del velo', cappabianca:'soldati cappabianca', guardiano:'sentinelle di pietra', bandito:'banditi', mozzo:'mozzi della Marina', fuciliere:'fucilieri', spora:'funghi erranti', lupo:'lupi delle nevi', scheletro:'scheletri maledetti', scogliera:'predatori della scogliera', anguilla:'anguille abissali', lama:'lame dei Coltelli Dorati', tiratore:'tiratori dei Coltelli Dorati'};

const VNAMES = {
  village:['Borgo Salmastro', 'Pescara Vecchia', 'Villa dei Gabbiani', 'Riva Lunga', 'Cala dei Remi', 'Borgo del Vento'],
  mushroom:['Muschiobasso', 'Borgo Spugnola', 'Radura dei Lumi', 'Villa Funghetta', 'Tana del Ghiro', 'Ombrafonda'],
  rock:['Cavaferro', 'Borgo Selce', 'Pietrarossa', 'Rifugio del Corvo', 'Miniera Vecchia', 'Passo Granito'],
  snow:['Fiocconero', 'Borgo Brinato', 'Ghiacciolo', 'Valle del Vento', 'Rifugio dell\'Orso', 'Lago Bianco'],
  mount:['Rifugio delle Funi', 'Borgo della Nebbia', 'Terrazza dei Venti', 'Eremo Alto', 'Cala Ripida', 'Posto dei Cordai'],
  cape:['Approdo delle Reti', 'Borgo Salsedine', 'Casale del Vento', 'Scoglio dei Gabbiani', 'Riva delle Conchiglie', 'Posto del Faro'],
  gold:['Rovine di Auro', 'Accampamento Sabbia', 'Oasi del Teschio', 'Borgo dei Cercatori', 'Tenda del Mercante', 'Duna Lunga'],
};
const VBLD = {village:['hut', 'hut', 'forge', 'hut'], mushroom:['mushhouse', 'hut', 'mushhouse'], rock:['hut', 'forge', 'hut'], snow:['igloo', 'hut', 'igloo'], gold:['ruin', 'hut', 'ruin'], mount:['hut', 'forge', 'hut'], cape:['hut', 'hut', 'forge']};
const VFIRST = ['Lia', 'Tobia', 'Greta', 'Nando', 'Ilde', 'Remo', 'Zelda', 'Pino', 'Ada', 'Bruno', 'Cora', 'Dario', 'Elsa', 'Furio', 'Gemma', 'Ugo', 'Nives', 'Ottone', 'Rina', 'Saverio'];
const VROLE = ['la pescatrice', 'il mercante', 'la guardiana', 'il vecchio marinaio', 'la cuoca', 'il cartografo', 'la tessitrice', 'il boscaiolo', 'la sentinella', 'il bambino curioso'];
const VTHEME = {
  village:'Il mare qui è calmo, ma all\'interno dell\'isola i banditi si fanno sempre più audaci.',
  mushroom:'Non mangiare i funghi viola. Né quelli che camminano, ovviamente.',
  rock:'La Marina Grigia passa di qui ogni settimana. Noi teniamo la testa bassa.',
  snow:'Se senti ululare, cammina in fretta. I lupi delle nevi cacciano in branco.',
  mount:'Di notte senti la Corrente che sale? I vecchi dicono che è il Pilastro che respira.',
  cape:'Quando la riva trema non è il terremoto: è Morrow che si gira nel sonno.',
  gold:'Le ossa di questa sabbia si rialzano quando il sole tramonta. Non fidarti delle dune.',
};
function villagerLines(v, I, th){
  const bx = I.bossAt ? I.bossAt[0] - v.x : 0, by = I.bossAt ? I.bossAt[1] - v.y : 0;
  const dir = Math.abs(bx) > Math.abs(by) ? (bx > 0 ? 'est' : 'ovest') : (by > 0 ? 'sud' : 'nord');
  return [
    'Benvenuto a ' + v.name + '! Siamo gente semplice, ma il nostro faro non si spegne mai.',
    'Riposa al faro della piazza: da lì puoi viaggiare verso ogni faro che hai già acceso su quest\'isola.',
    'Nella natura ci sono bauli dimenticati dai vecchi pirati. Tieni gli occhi aperti!',
    'Se cadi in battaglia perdi i dobloni che porti. Torna a riprenderli dove sei caduto!',
    'Le strade collegano tutti i villaggi. Se ti perdi, apri la mappa con il tasto M.',
    'Dicono che il grande nemico dell\'isola viva a ' + dir + ' di qui. Nessuno è tornato da lì.',
    VTHEME[th],
  ];
}
// put the story sketch (50x38) on the big K-times grid; buildings keep their size, things next to them stay next to them
function scaleIsland(I, i){
  const old = I.bld.map(b => ({...b})), bc = b => [b.x + b.w / 2, b.y + b.h];
  I.blobs = I.blobs.map(([x, y, rx, ry]) => [x * K, y * K, rx * K, ry * K]);
  I.bld = old.map(b => { const [cx, by] = bc(b); return {...b, x:Math.round(cx * K - b.w / 2), y:Math.round(by * K) - b.h}; });
  const anchor = (x, y) => {
    let best = -1, bd = 4.5;
    old.forEach((b, k) => { const d = dist(x, y, ...bc(b)); if (d < bd) { bd = d; best = k; } });
    if (best < 0) return [Math.round(x * K) + (x % 1), Math.round(y * K) + (y % 1)];
    const [cx, by] = bc(old[best]), [nx, ny] = bc(I.bld[best]); return [nx + x - cx, ny + y - by];
  };
  for (const n of I.npcs) [n.x, n.y] = anchor(n.x, n.y);
  for (const k in I.spots) I.spots[k] = anchor(...I.spots[k]);
  if (I.chest) I.chest = anchor(...I.chest);
  if (I.cave) { const b = I.bld.find(b => b.k === 'cave'); I.cave.x = b.x + b.w / 2; I.cave.y = b.y + b.h + 1.5; I.spots[I.cave.spot] = [I.cave.x, b.y + b.h + .5]; }
  I.dock.x = Math.round(I.dock.x * K);
  I.bossAt = BOSS_AT[i].map(v => v * K); I.idx = i;
  if (i === MOUNT) mountainLayout(I);
  if (i === CAPE) capeLayout(I);
}
// The Ascending Divide: six areas laid out by distance from the summit (r) and direction (a)
function mountainLayout(I){
  const [cx, cy, rx, ry] = I.blobs[0], P = (r, a) => [Math.round(cx + Math.cos(a) * r * rx) + .5, Math.round(cy + Math.sin(a) * r * ry) + .5], PI = Math.PI;
  I.villN = 3;
  I.area = (x, y) => { const r = Math.hypot((x - cx) / rx, (y - cy) / ry), a = Math.atan2((y - cy) / ry, (x - cx) / rx);
    if (r < .24) return 'crown'; if (r > .78) return 'tides'; if (Math.abs(a - PI * .35) < .5 && r < .62) return 'beacon';
    if (Math.abs(Math.abs(a) - PI) < .55) return 'hollow'; if (Math.abs(a) < .5 && r < .6) return 'ridge'; return 'cliffs'; };
  I.areaName = {tides:'Le Maree Ascendenti', cliffs:'Le Scogliere Sfregiate', beacon:'L\'Ultimo Faro', hollow:'La Conca Sommersa', ridge:'La Cresta dei Gemelli', crown:'La Corona delle Correnti'};
  const bc = P(.47, PI * .35);
  I.beacon = bc;
  I.bld.push({k:'beacon', x:Math.floor(bc[0]) - 2, y:Math.floor(bc[1]) - 4, w:4, h:4, label:'L\'Ultimo Faro'});
  I.bld.push({k:'wreck', ...rect(P(.5, PI * .95), 7, 3)}, {k:'wreck', ...rect(P(.42, PI * 1.12), 6, 3)}, {k:'cave', ...rect(P(.6, PI * 1.05), 5, 3)}, {k:'cave', ...rect(P(.36, PI * .9), 5, 3)});
  function rect([x, y], w, h){ return {x:Math.floor(x - w / 2), y:Math.floor(y - h / 2), w, h}; }
  const look = (o) => o, np = (id, name, pos, lk, extra) => I.npcs.push({id, name, x:pos[0], y:pos[1], look:lk, mq:true, ...extra});
  np('fanale', 'Nonno Fanale, il Guardiano', [bc[0] + 3, bc[1] + 2], {skin:'#e8b890', hair:'#f4f4f4', shirt:'#2f6a5a', pants:'#4a3a20', hat:'beanie', hatc:'#d6402b', ex:'beard', style:'bald', size:'basso'});
  np('corallina', 'Lady Corallina', [bc[0] - 5, bc[1] + 2.5], {skin:'#f1c9a5', hair:'#d6402b', shirt:'#f4f1ea', pants:'#3a6e8a', sex:'f', hat:'', style:'short', wp:'pistola'});
  np('barone', 'Il Barone Pennacchio', P(.64, -PI * .62), {skin:'#f1d0b5', hair:'#5a3a1a', shirt:'#6b3fa0', pants:'#2a1a3a', hat:'tricorn', hatc:'#6b3fa0', ex:'earring'});
  np('grigio', 'Il Viaggiatore Grigio', P(.9, -PI * .86), {skin:'#c98a5a', hair:'#888', shirt:'#4a4a4a', pants:'#2a2a2a', hat:'cap', hatc:'#4a4a4a', ex:'scar'}, {secret:true,
    lines:['Mi hai trovato. Pochi guardano così lontano dai sentieri.', 'Ho attraversato la Soglia tante volte da perdere il conto. Prendi questo: io non ne ho più bisogno.', 'Il mondo è più vecchio di quanto racconti l\'Archivio. E più giovane di quanto creda la Chiesa.'], gift:'bussola'});
  np('tempesta', 'La Voce della Tempesta', P(.3, -PI * .5), {skin:'#bcd0dc', hair:'#2a3a4a', shirt:'#2f5a3a', pants:'#1a2a1a', hat:'hood', hatc:'#2f5a3a', ex:'scar'}, {secret:true, rare:true,
    lines:['Il vento mi porta dove serve. Oggi, qui.', 'I cinque Echi non sono magia. Sono il ricordo del mondo prima che si spezzasse.', 'Quando il Primo Orizzonte si mostrerà, ogni bandiera dovrà scegliere da che parte stare. Anche la tua.']});
  const S2 = (k, pos) => { I.spots[k] = pos; };
  [-.82, -.5, -.18].forEach((f, k) => S2('chiusa' + (k + 1), P(.66, PI * f)));
  [.88, 1.0, 1.15].forEach((f, k) => S2('conch' + (k + 1), P(.48 + k * .05, PI * f)));
  S2('arpione', P(.62, PI * 1.12)); S2('trofeo', P(.7, -PI * .35)); S2('relitto', P(.5, PI * .95 + .08));
  [[.84, -.65], [.86, .15], [.72, -.08]].forEach(([r, f], k) => S2('lente' + (k + 1), P(r, PI * f)));
  [[.87, .7], [.68, -.9], [.83, -.3]].forEach(([r, f], k) => S2('disperso' + (k + 1), P(r, PI * f)));
  [[.4, .2], [.55, .5], [.33, .7]].forEach(([r, f], k) => S2('rapporto' + (k + 1), P(r, PI * f)));
  I.pools = [[P(.47, PI), 6], [P(.55, PI * 1.08), 5], [P(.4, PI * .92), 4], [P(.62, PI * .97), 4]];
  I.ridge = P(.38, 0);
  I.bossAt = P(.33, PI * .38);
  I.xboss = [{type:'colosso', at:P(.5, PI * 1.03)}, {type:'giada', at:[I.ridge[0] - 8, I.ridge[1]]}, {type:'ambra', at:[I.ridge[0] + 8, I.ridge[1]]}, {type:'capomaschera', at:P(.6, -PI * .4)}, {type:'duellante', at:P(.4, PI * 1.08)}];
  I.soglia = null; // set from the arch once built
}
// Twinwatch Cape: two lighthouse capes, the shore where the old whale Morrow sleeps, and the hollow inside its reef-back
function capeLayout(I){
  const [mx, my, mrx, mry] = I.blobs[0], N = I.blobs[1], So = I.blobs[2], H = I.blobs[3];
  I.villN = 3;
  const wh = {x:Math.round(mx + mrx * .86), y:Math.round(my - 4), w:32, h:8};
  I.whale = wh; I.whaleHead = [wh.x - 2, wh.y + 5];
  I.inHollow = (x, y) => ((x - H[0]) / (H[2] * 1.25)) ** 2 + ((y - H[1]) / (H[3] * 1.25)) ** 2 < 1;
  I.hollowIn = [H[0], H[1] + Math.round(H[3] * .6)];
  I.area = (x, y) => { if (I.inHollow(x, y)) return 'hollow'; if (dist(x, y, I.whaleHead[0], I.whaleHead[1]) < 70) return 'shore';
    if (I.camps.some(([cx, cy]) => dist(x, y, cx, cy) < 34)) return 'camp'; if (y < N[1] + N[3] && x > N[0] - N[2] * .6) return 'north'; if (y > So[1] - So[3] && x > So[0] - So[2] * .6) return 'south'; return 'cape'; };
  I.areaName = {north:'Vedetta Nord', south:'Vedetta Sud', shore:'La Riva di Morrow', hollow:'Il Cavo della Balena', camp:'Accampamento dei Coltelli Dorati', cape:'Capo delle Due Vedette'};
  I.pick = (x, y, q) => { const a = I.area(x, y);
    return a === 'hollow' ? 'anguilla' : a === 'shore' ? (q < .75 ? 'scogliera' : 'anguilla') : a === 'camp' ? (q < .6 ? 'lama' : 'tiratore')
      : a === 'north' || a === 'south' ? (q < .5 ? 'scogliera' : q < .8 ? 'lama' : 'tiratore') : (q < .4 ? 'scogliera' : q < .8 ? 'lama' : 'tiratore'); };
  const nT = [N[0] + N[2] * .72, N[1] - 3], sT = [So[0] + So[2] * .72, So[1]];
  I.camps = [[So[0] - So[2] * .2, So[1] + 2], [mx - mrx * .6, my - mry * .45]];
  I.bld.push({k:'beacon', x:Math.round(nT[0]) - 2, y:Math.round(nT[1]) - 4, w:4, h:4, label:'Vedetta Nord'});
  I.bld.push({k:'hut', x:Math.round(nT[0]) - 11, y:Math.round(nT[1]) - 3, w:5, h:3, label:'Bottega del Custode'});
  I.bld.push({k:'beacon', x:Math.round(sT[0]) - 2, y:Math.round(sT[1]) - 4, w:4, h:4, label:'Vedetta Sud', old:true});
  I.bld.push({k:'whale', ...wh, label:'Morrow', noRoad:true});
  for (const [cx, cy] of I.camps) I.bld.push({k:'tent', x:Math.round(cx) - 3, y:Math.round(cy) - 3, w:5, h:3}, {k:'tent', x:Math.round(cx) + 4, y:Math.round(cy) - 1, w:5, h:3});
  I.bld.push({k:'hollowgate', x:Math.round(H[0]) - 2, y:Math.round(H[1] + H[3] * .6) + 1, w:4, h:2, noRoad:true});
  const np = (id, name, pos, lk, lines) => I.npcs.push({id, name, x:pos[0] + .5, y:pos[1] + .5, look:lk, mq:true, lines});
  np('marrow', 'Il Vecchio Marrow', [nT[0] - 8, nT[1] + 1], {skin:'#d9a982', hair:'#e8e8e8', shirt:'#5a7a8a', pants:'#4a3a2a', hat:'cap', hatc:'#2a4a5a', ex:'beard', style:'bald'},
    ['Le correnti di questo capo cambiano ogni ora. Io le segno tutte da quarant\'anni.', 'Morrow dorme, ma ascolta. Parla piano quando sei sulla sua riva.', 'Il faro del sud è spento da quando i Marinai Perduti sono partiti. Nessuno ha avuto cuore di riaccenderlo.']);
  np('gazza', 'Gazza, l\'informatrice', [I.dock.x - 4, my + mry * .55], {skin:'#f1c9a5', hair:'#2a2a2a', shirt:'#d6402b', pants:'#2a2a33', sex:'f', hat:'bandana', hatc:'#2a2a2a', style:'tail'},
    ['Le Flotte Libere pagano bene per sapere cosa combinano i Coltelli Dorati.', 'Rook Vane colleziona creature rare. Vive o impagliate, a lui non importa.', 'Sable Wren non parla mai. Se la vedi, è già troppo tardi.']);
  const S2 = (k, pos) => { I.spots[k] = [pos[0] + .5, pos[1] + .5]; };
  S2('nord', [nT[0] - 2, nT[1] + 2]); S2('sud', [sT[0] - 2, sT[1] + 2]);
  S2('morrow', [I.whaleHead[0] - 6, I.whaleHead[1] + 4]); S2('fronte', [I.whaleHead[0] - 2, I.whaleHead[1] - 4]); S2('nutri', [I.whaleHead[0] - 4, I.whaleHead[1] + 8]);
  S2('laguna', [H[0], H[1] - H[3] * .55]); S2('murale', [H[0] - H[2] * .7, H[1]]);
  S2('camera1', [H[0] - H[2] * .5, H[1] - H[3] * .5]); S2('camera2', [H[0] + H[2] * .7, H[1] - H[3] * .2]); S2('camera3', [H[0] + H[2] * .5, H[1] + H[3] * .5]);
  S2('rec1', [H[0] + H[2] * .2, H[1] + H[3] * .35]); S2('rec2', [sT[0] - 7, sT[1] + 1]); S2('rec3', [mx - mrx * .3, my + mry * .5]);
  S2('ordini', [I.camps[0][0] + 1, I.camps[0][1] + 3]);
  S2('prova1', [I.camps[1][0] - 2, I.camps[1][1] + 3]); S2('prova2', [I.camps[0][0] + 9, I.camps[0][1] + 3]); S2('prova3', [mx + mrx * .2, my - mry * .7]);
  S2('comp1', [nT[0] - 14, nT[1] + 4]); S2('comp2', [mx - mrx * .1, my + mry * .2]); S2('comp3', [sT[0] - 12, sT[1] - 2]);
  S2('pesce1', [I.dock.x + 8, my + mry * .6]); S2('pesce2', [mx - mrx * .5, my + mry * .1]); S2('pesce3', [N[0] - N[2] * .3, N[1] + 2]);
  I.bossAt = [I.whaleHead[0] - 14, I.whaleHead[1] + 2];
  I.xboss = [{type:'sable', at:[I.camps[0][0] + 2, I.camps[0][1] - 5]}];
}
// tile codes: 0 water,1 sand,2 grass,3 path,4 pier,5 climbing current,9 blocked-on-land(tree/building)
function buildIsland(I){
  const r = rng(I.seed), g = new Uint8Array(MW * MH), deco = [], th = THEMES[I.theme];
  const at = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? 0 : g[y * MW + x];
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < MW && y < MH) g[y * MW + x] = v; };
  // land: the sketch blobs plus extra lobes, with wavy coasts
  const main = I.blobs[0], dx0 = I.dock.x, lobes = [];
  for (let k = 0; k < 60 && lobes.length < 7 && !I.noLobes; k++) {
    const a = r() * Math.PI * 2, rx = 35 + r() * 55, ry = 30 + r() * 40;
    const cx = main[0] + Math.cos(a) * (main[2] + rx * .25), cy = main[1] + Math.sin(a) * (main[3] + ry * .25);
    if (cx - rx < 10 || cx + rx > MW - 10 || cy - ry < 10 || cy + ry > MH - 50) continue;
    if (Math.abs(cx - dx0) < rx + 30 && cy > main[1]) continue; // keep the harbour clear
    lobes.push([cx, cy, rx, ry]);
  }
  const all = [...I.blobs, ...lobes].map(b => [...b, r() * 7, r() * 7, r() * 7]);
  for (const [cx, cy, rx, ry, p1, p2, p3] of all) {
    for (let y = Math.max(0, Math.floor(cy - ry * 1.2)); y < Math.min(MH, cy + ry * 1.2); y++) for (let x = Math.max(0, Math.floor(cx - rx * 1.2)); x < Math.min(MW, cx + rx * 1.2); x++) {
      const a = Math.atan2(y - cy, x - cx), k = 1 + .07 * Math.sin(3 * a + p1) + .05 * Math.sin(7 * a + p2) + .025 * Math.sin(15 * a + p3);
      if (((x - cx) / (rx * k)) ** 2 + ((y - cy) / (ry * k)) ** 2 <= 1) g[y * MW + x] = 2;
    }
  }
  if (I.whale) { // slide Morrow east until its head rests on the real shoreline
    const W2 = I.whale, row = W2.y + 5; let x0 = Math.floor(main[0]); while (x0 < MW - 40 && at(x0, row)) x0++;
    const dx = (x0 - 5) - W2.x; W2.x += dx; I.whaleHead[0] += dx; I.bossAt[0] += dx; I.xboss.forEach(() => {});
    const wb = I.bld.find(b => b.k === 'whale'); wb.x = W2.x;
    for (const k of ['morrow', 'fronte', 'nutri']) I.spots[k][0] += dx;
  }
  // harbour: the pier starts on the south coast below the sketch's dock
  let y = Math.floor(main[1]); while (y < MH - 12 && at(dx0, y + 1) && at(dx0 + 1, y + 1)) y++;
  I.dock.y0 = y; I.dock.y1 = y + 5;
  // the Spiral Current: sea water climbing around the mountain up to the summit (tile 5, flowing, not walkable)
  if (I.theme === 'mount') {
    const [cx, cy, rx, ry] = main, turns = 2.5, a0 = -Math.PI / 2 - turns * Math.PI * 2;
    I.spiral = {cx, cy, rx, ry};
    const bz = I.npcs.find(n => n.id === 'brezza'); if (bz) { bz.x = dx0 - 3.5; bz.y = y - 3.5; }
    for (let k = 0; k <= 9000; k++) {
      const f = k / 9000, a = a0 + f * turns * Math.PI * 2, rr = .2 + f * .88, sx = cx + Math.cos(a) * rr * rx, sy = cy + Math.sin(a) * rr * ry;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 5 && at(Math.round(sx) + dx, Math.round(sy) + dy) === 2) set(Math.round(sx) + dx, Math.round(sy) + dy, 5);
    }
    for (const [[px, py], pr] of I.pools || []) for (let dy = -pr; dy <= pr; dy++) for (let dx = -pr - 2; dx <= pr + 2; dx++) if ((dx / (pr + 2)) ** 2 + (dy / pr) ** 2 <= 1 && at(Math.floor(px) + dx, Math.floor(py) + dy) === 2) set(Math.floor(px) + dx, Math.floor(py) + dy, 5);
    const clear = (x, yy, rad) => { for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) if (at(Math.floor(x) + dx, Math.floor(yy) + dy) === 5) set(Math.floor(x) + dx, Math.floor(yy) + dy, 2); };
    for (const n of I.npcs) clear(n.x, n.y, 2);
    for (const k in I.spots) clear(I.spots[k][0], I.spots[k][1], 2);
    for (const b of I.bld) for (let yy = b.y - 1; yy <= b.y + b.h + 1; yy++) for (let x = b.x - 1; x <= b.x + b.w; x++) if (at(x, yy) === 5) set(x, yy, 2);
    for (const xb of I.xboss || []) clear(xb.at[0], xb.at[1], 4);
    clear(I.bossAt[0], I.bossAt[1], 4);
  }
  // villages
  const story = [[dx0, y], ...I.bld.map(b => [b.x + b.w / 2, b.y + b.h]), ...I.npcs.map(n => [n.x, n.y]), ...Object.values(I.spots), I.bossAt];
  const solid = (x, y, rad) => { for (let dy = -rad; dy <= rad; dy += 3) for (let dx = -rad; dx <= rad; dx += 3) if (at(x + dx, y + dy) !== 2) return false; return true; };
  const names = VNAMES[I.theme].slice(); I.villages = [];
  for (let k = 0; k < 900 && I.villages.length < (I.villN || 6); k++) {
    const x = 20 + Math.floor(r() * (MW - 40)), yy = 20 + Math.floor(r() * (MH - 40));
    if (!solid(x, yy, 14) || (I.inHollow && I.inHollow(x, yy)) || (I.whale && dist(x, yy, I.whale.x, I.whale.y) < 60) || dist(x, yy, dx0, y) < 70 || story.some(([sx, sy]) => dist(x, yy, sx, sy) < 45) || I.villages.some(v => dist(x, yy, v.x, v.y) < 85)) continue;
    I.villages.push({x, y:yy, name:names.splice(Math.floor(r() * names.length), 1)[0], fac:ISL_FAC[I.idx][I.villages.length % 3]});
  }
  const kinds = VBLD[I.theme], SLOTS = [[-11, -8], [4, -9], [-12, 3], [6, 4], [-3, -15]];
  I.villages.forEach((v, vi) => {
    const nb = 3 + Math.floor(r() * 3);
    for (let k = 0; k < nb; k++) {
      const kind = k === 0 && I.theme === 'village' ? 'tavern' : kinds[k % kinds.length], w = kind === 'tavern' ? 7 : 4, h = kind === 'tavern' ? 4 : 3;
      I.bld.push({k:kind, x:v.x + SLOTS[k][0], y:v.y + SLOTS[k][1], w, h, label:k === 0 ? v.name : undefined});
    }
    const nv = 2 + Math.floor(r() * 2);
    for (let k = 0; k < nv; k++) {
      const pick = a => a[Math.floor(r() * a.length)], sex = r() < .5 ? 'f' : 'm';
      const n = {id:'v' + vi + '_' + k, name:pick(VFIRST) + ' ' + pick(VROLE), x:v.x - 4 + k * 5 + .5, y:v.y + 2.5 + (k % 2) * 3,
        look:{skin:pick(['#f1c9a5', '#d9a982', '#c98a5a', '#8a5a3a', '#e8b890']), hair:pick(['#2a1a0c', '#5a3a1a', '#c0a060', '#ddd', '#7a3a1a']), shirt:pick(['#a8324a', '#476a6f', '#5d7a3a', '#3a6ea5', '#c47a2a', '#6b3fa0']), pants:pick(['#2b2b2b', '#4a3a20', '#33404d', '#5b2a3a']), hat:pick(['', 'bandana', 'cap', 'beanie', 'band', '']), hatc:pick(['#9a2a2a', '#2a4a8a', '#3a6a2a']), sex}};
      n.lines = villagerLines(v, I, I.theme); n.fac = v.fac;
      if (k === 0) { n.agent = v.fac; n.name = n.name.split(' ')[0] + ', agente ' + FACTIONS[v.fac].del; n.look.shirt = FACTIONS[v.fac].c; }
      I.npcs.push(n);
    }
    v.faro = [v.x + 2.5, v.y - 1]; v.board = [v.x - 2.5, v.y - .5];
  });
  // roads: connect everything to the harbour, each new point to the nearest connected one
  const pts = [[dx0, y - 1], ...I.bld.filter(b => !b.noRoad).map(b => [Math.floor(b.x + b.w / 2), b.y + b.h]), ...I.npcs.map(n => [Math.floor(n.x), Math.floor(n.y) + 1]), ...Object.values(I.spots).map(([sx, sy]) => [Math.floor(sx), Math.floor(sy)]), ...I.villages.map(v => [v.x, v.y])].filter(([px, py]) => !(I.inHollow && I.inHollow(px, py)));
  const road = ([ox, oy], [px, py]) => {
    let x = ox, yy = oy;
    const step = () => { for (const d of [0, 1]) { if (!at(x + d, yy)) set(x + d, yy, 1); if (at(x + d, yy) !== 9) set(x + d, yy, 3); } };
    const hFirst = Math.abs(px - ox) > Math.abs(py - oy);
    if (hFirst) { while (x !== px) { step(); x += Math.sign(px - x); } while (yy !== py) { step(); yy += Math.sign(py - yy); } }
    else { while (yy !== py) { step(); yy += Math.sign(py - yy); } while (x !== px) { step(); x += Math.sign(px - x); } }
    step();
  };
  const done = [pts[0]], left = pts.slice(1);
  while (left.length) {
    let bi = 0, bj = 0, bd = 1e9;
    left.forEach((p, i) => done.forEach((q, j) => { const d = Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]); if (d < bd) { bd = d; bi = i; bj = j; } }));
    const p = left.splice(bi, 1)[0]; road(done[bj], p); done.push(p);
  }
  // beaches: land within 2 tiles of the sea
  const land = g.slice();
  for (let yy = 0; yy < MH; yy++) for (let x = 0; x < MW; x++) {
    if (land[yy * MW + x] !== 2) continue;
    let near = false;
    for (let dy = -2; dy <= 3 && !near; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = x + dx, ny = yy + dy; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH || !land[ny * MW + nx]) { near = true; break; } }
    if (near) g[yy * MW + x] = 1;
  }
  for (let yy = I.dock.y0; yy <= I.dock.y1; yy++) { set(dx0, yy, 4); set(dx0 + 1, yy, 4); }
  if (I.whale) { // Morrow's Shore: a wide beach where the whale rests; inside its back, a glowing lagoon
    const [hx, hy] = I.whaleHead;
    for (let yy = hy - 30; yy <= hy + 30; yy++) for (let x = hx - 34; x <= hx + 4; x++) if (at(x, yy) === 2 && ((x - hx) / 34) ** 2 + ((yy - hy) / 30) ** 2 < 1) set(x, yy, 1);
    const Hb = I.blobs[3], lx = Hb[0], ly = Hb[1] - 2;
    for (let yy = ly - 8; yy <= ly + 8; yy++) for (let x = lx - 14; x <= lx + 14; x++) if (((x - lx) / 13) ** 2 + ((yy - ly) / 7) ** 2 < 1 && at(x, yy)) set(x, yy, 5);
    for (const k in I.spots) { const [sx, sy] = I.spots[k]; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(Math.floor(sx) + dx, Math.floor(sy) + dy) === 5) set(Math.floor(sx) + dx, Math.floor(sy) + dy, 1); }
  }
  for (const b of I.bld) for (let yy = b.y; yy < b.y + b.h; yy++) for (let x = b.x; x < b.x + b.w; x++) if (b.k !== 'whale' || at(x, yy)) set(x, yy, 9);
  // keep clear: people, quest spots, doors, plazas, harbour
  const reserved = new Uint8Array(MW * MH);
  const res = (x, yy, rad) => { for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const nx = Math.floor(x) + dx, ny = Math.floor(yy) + dy; if (nx >= 0 && ny >= 0 && nx < MW && ny < MH) reserved[ny * MW + nx] = 1; } };
  for (const n of I.npcs) res(n.x, n.y, 2);
  for (const k in I.spots) res(I.spots[k][0], I.spots[k][1], 2);
  for (const b of I.bld) res(b.x + b.w / 2, b.y + b.h, 1);
  for (const v of I.villages) res(v.x, v.y, 16);
  if (I.cave) res(I.cave.x, I.cave.y, 1);
  if (I.chest) res(I.chest[0], I.chest[1], 2);
  for (const v of I.villages) { res(v.board[0], v.board[1], 1); res(v.faro[0], v.faro[1], 1); }
  res(dx0, I.dock.y0, 6); res(I.bossAt[0], I.bossAt[1], 6);
  if (I.ridge) res(I.ridge[0], I.ridge[1], 16);
  if (I.beacon) res(I.beacon[0], I.beacon[1], 9);
  for (const xb of I.xboss || []) res(xb.at[0], xb.at[1], 5);
  // forests and clearings
  const q1 = r() * 7, q2 = r() * 7, q3 = r() * 7;
  for (let yy = 0; yy < MH; yy++) for (let x = 0; x < MW; x++) {
    const t = g[yy * MW + x]; if ((t !== 2 && t !== 1) || reserved[yy * MW + x]) continue;
    const f = Math.sin(x * .035 + q1) * Math.sin(yy * .043 + q2) + .5 * Math.sin(x * .09 + yy * .07 + q3);
    const pr = (f > .45 ? .3 : .022) * (t === 1 ? .25 : 1) * (I.theme === 'mount' ? .3 : 1), v = r();
    if (v < pr) { g[yy * MW + x] = 9; deco.push({k:I.inHollow && I.inHollow(x, yy) ? 'coral' : th.tree, x, y:yy, v:r()}); }
    else if (t === 2 && v < pr + .05) deco.push({k:'flower', x, y:yy, v:r()});
  }
  return {g, deco, at};
}

// ---------------------------------------------------------------- drawing: sprites
const OUT = '#1d120a';
const hex6 = h => (h && h.length === 4) ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : (h || '#888888');
const tone = (h, f) => shade(hex6(h), f);
function drawPirate(c, x, y, look, dir, phase, s = 1, color){
  const big = (look.race === 'gigante' ? 1.3 : look.race === 'folletto' ? .7 : look.sub === 'mezzogigante' ? 1.15 : 1) * (look.race === 'gazzella' ? 1.06 : 1) * (look.size === 'alto' ? 1.1 : look.size === 'basso' ? .88 : 1);
  c.save(); c.translate(x, y); c.scale(s * big * (look.size === 'robusto' ? 1.12 : 1), s * big);
  c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = OUT; c.lineWidth = 1.3;
  const fillStroke = (fill) => { c.fillStyle = fill; c.fill(); c.stroke(); };
  // ground shadow
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 0, 12, 4, 0, 0, 7); c.fill();
  const moving = phase !== 0, walk = moving ? Math.sin(phase) : 0, bob = moving ? -Math.abs(Math.cos(phase)) * 1.6 : Math.sin(performance.now() / 600) * .5;
  if (look.hat === 'ghost') {
    const fl = Math.sin(performance.now() / 400) * 2;
    c.globalAlpha = .85; c.beginPath(); c.moveTo(-12, -6 + fl); c.quadraticCurveTo(-14, -36 + fl, 0, -40 + fl); c.quadraticCurveTo(14, -36 + fl, 12, -6 + fl);
    for (let i = 0; i < 4; i++) { c.quadraticCurveTo(12 - i * 6 - 3, -1 + fl, 12 - (i + 1) * 6, -6 + fl); }
    c.closePath(); const g = c.createLinearGradient(0, -40, 0, 0); g.addColorStop(0, '#e8fbff'); g.addColorStop(1, hex6(look.shirt)); fillStroke(g);
    c.fillStyle = '#1b3b4a'; c.beginPath(); c.ellipse(-4, -28 + fl, 2, 3, 0, 0, 7); c.ellipse(4, -28 + fl, 2, 3, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(0, -21 + fl, 2.5, 1.5, 0, 0, 7); c.fill(); c.restore(); return;
  }
  const side = dir === 1 || dir === -1, back = dir === 2, fs = dir === -1 ? -1 : 1;
  const skin = hex6(look.skin), shirt = hex6(look.shirt), pants = hex6(look.pants), hair = hex6(look.hair);
  const metalArm = look.sub === 'meccanizzato' || look.race === 'automa';
  const hy = -37 + bob;
  // ---- behind the body
  if (look.race === 'cielo') for (const sx of [-1, 1]) {
    const fl = Math.sin(performance.now() / 300) * 3;
    c.beginPath(); c.moveTo(sx * 6, -28 + bob); c.quadraticCurveTo(sx * 28, -44 + bob + fl, sx * 24, -16 + bob); c.quadraticCurveTo(sx * 18, -20 + bob, sx * 14, -15 + bob); c.quadraticCurveTo(sx * 10, -20 + bob, sx * 6, -18 + bob); c.closePath(); fillStroke('#f8f6f0');
    c.strokeStyle = 'rgba(29,18,10,.35)'; c.beginPath(); c.moveTo(sx * 10, -26 + bob); c.lineTo(sx * 20, -32 + bob); c.moveTo(sx * 10, -22 + bob); c.lineTo(sx * 21, -24 + bob); c.stroke(); c.strokeStyle = OUT;
  }
  if (look.race === 'bestia') { c.lineWidth = 6; c.beginPath(); c.moveTo(0, -14 + bob); c.quadraticCurveTo(side ? -fs * 18 : 16, -12, side ? -fs * 16 : 14, -28 + walk * 2); c.stroke(); c.lineWidth = 4; c.strokeStyle = hair; c.stroke(); c.strokeStyle = OUT; c.lineWidth = 1.3; }
  if (look.race === 'squalo' && !side) { c.beginPath(); c.moveTo(-3, -28 + bob); c.lineTo(0, -44 + bob); c.lineTo(5, -28 + bob); c.closePath(); fillStroke('#5a8aa8'); }
  if (look.wp && back) drawWeapon(c, look.wp, 0, -20 + bob, true);
  if ((look.style === 'long' || look.style === 'tail') && !back) {
    c.beginPath();
    if (look.style === 'long') c.roundRect(-12, hy - 6, 24, 24, 8); else c.ellipse(side ? -fs * 11 : 0, hy + 6, 4.5, 11, side ? fs * .4 : 0, 0, 7);
    fillStroke(tone(hair, -.15));
  }
  // ---- legs and boots
  const legs = side ? [[-walk * 4, tone(pants, -.2)], [walk * 4, pants]] : [[-4.5, pants, Math.max(0, walk) * 2.5], [4.5, pants, Math.max(0, -walk) * 2.5]];
  for (const [lx, col, lift = 0] of legs) {
    c.beginPath(); c.roundRect(lx - 3.2, -16 + bob * .5 - lift, 6.4, 12, 2); fillStroke(col);
    c.beginPath(); c.roundRect(lx - 4 + (side ? fs * 1.2 : 0), -5 - lift, 8.5, 5, [2, 2, 1.5, 1.5]); fillStroke('#3a2414');
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(lx - 2.5 + (side ? fs : 0), -4.3 - lift, 4, 1.2);
  }
  // ---- arms behind the torso (side view: far arm)
  const arm = (sx, sy, hx, hy2, sleeve, metal) => {
    c.lineWidth = 6.4; c.strokeStyle = OUT; c.beginPath(); c.moveTo(sx, sy); c.lineTo(hx, hy2); c.stroke();
    c.lineWidth = 4; c.strokeStyle = sleeve; c.stroke();
    c.lineWidth = 1.3; c.strokeStyle = OUT; c.beginPath(); c.arc(hx, hy2 + 1, 2.8, 0, 7); fillStroke(metal ? '#9aa6b2' : skin);
  };
  const by = -29 + bob;
  if (side) arm(0, by + 3, -walk * 7 * fs * -1, by + 14, tone(shirt, -.2), metalArm);
  // ---- torso
  c.beginPath();
  if (look.sex === 'f') { c.moveTo(-7.5, by); c.quadraticCurveTo(0, by - 2, 7.5, by); c.lineTo(6, by + 9); c.lineTo(10, by + 17); c.lineTo(-10, by + 17); c.lineTo(-6, by + 9); c.closePath(); }
  else c.roundRect(side ? -8 : -10, by, side ? 16 : 20, 17, [6, 6, 3, 3]);
  c.fillStyle = shirt; c.fill();
  c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(side ? -fs * 3 - (fs < 0 ? 8 : 0) : 3, by, side ? 10 : 8, 18); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(-10, by, 20, 3);
  if (!back && !side) { c.fillStyle = skin; c.beginPath(); c.moveTo(-3.5, by - 1); c.lineTo(0, by + 5); c.lineTo(3.5, by - 1); c.fill(); }
  c.restore(); c.stroke();
  // belt or sash
  c.fillStyle = color || '#3a2414'; c.fillRect(side ? -8 : -10, by + 11, side ? 16 : 20, 3.2); c.strokeRect(side ? -8 : -10, by + 11, side ? 16 : 20, 3.2);
  if (!back && !color) { c.fillStyle = '#f2b632'; c.fillRect(side ? fs * 3 - 1.5 : -2, by + 11.3, 3.5, 2.6); }
  // ---- near arms
  if (side) arm(0, by + 3, walk * 7 * fs * -1 + fs * 2, by + 14, shirt, metalArm && fs > 0);
  else { const sw = walk * 2; arm(-9, by + 3, -12, by + 15 + sw, shirt, false); arm(9, by + 3, 12, by + 15 - sw, shirt, metalArm); }
  // ---- head
  c.fillStyle = skin; c.fillRect(-2.5, hy + 7, 5, 4);
  if (!back) { c.beginPath(); if (side) c.arc(-fs * 2, hy + 1, 3, 0, 7); else { c.arc(-10, hy + 1, 2.6, 0, 7); c.moveTo(12.6, hy + 1); c.arc(10, hy + 1, 2.6, 0, 7); } fillStroke(skin); }
  c.beginPath(); c.arc(0, hy, 10.5, 0, 7); fillStroke(skin);
  c.save(); c.beginPath(); c.arc(0, hy, 10.5, 0, 7); c.clip(); c.fillStyle = 'rgba(0,0,0,.1)'; c.beginPath(); c.arc(side ? -fs * 5 : 6, hy + 4, 9, 0, 7); c.fill(); c.restore();
  const fx = side ? fs * 3.5 : 0;
  // face
  if (!back) {
    const eyes = side ? [[fx + fs * 1.5, 1]] : [[-3.8, 1], [3.8, 1]];
    for (const [ex, es] of eyes) {
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ex, hy + 1, 2.3 * es, 2.9, 0, 0, 7); c.fill();
      c.fillStyle = look.race === 'cenere' ? '#ff6a1a' : '#1d120a'; c.beginPath(); c.ellipse(ex + (side ? fs * .7 : 0), hy + 1.4, 1.35, 1.9, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.fillRect(ex + (side ? fs * .7 : 0) - .2, hy + .2, .8, .8);
      c.strokeStyle = tone(hair, -.3); c.lineWidth = 1.2; c.beginPath(); c.moveTo(ex - 2.2, hy - 2.8); c.lineTo(ex + 2.2, hy - 3.2 + (look.ex === 'scar' ? .5 : 0)); c.stroke(); c.strokeStyle = OUT;
      if (look.sex === 'f') { c.lineWidth = 1; c.beginPath(); c.moveTo(ex + 2, hy - .6); c.lineTo(ex + 3.3, hy - 1.6); c.stroke(); }
    }
    c.lineWidth = 1.1; c.beginPath();
    if (side) { c.moveTo(fx + fs * 3, hy + 6); c.lineTo(fx + fs * 1, hy + 6.4); c.stroke(); c.beginPath(); c.moveTo(fx + fs * 4.6, hy + 2.5); c.lineTo(fx + fs * 5.6, hy + 4); c.lineTo(fx + fs * 4.4, hy + 4.4); c.stroke(); }
    else { c.arc(0, hy + 4.6, 2.4, .3, Math.PI - .3); c.stroke(); }
    if (look.sex === 'f') { c.fillStyle = 'rgba(255,120,120,.35)'; c.beginPath(); c.arc(side ? fx : -5.5, hy + 4.5, 1.8, 0, 7); if (!side) c.arc(5.5, hy + 4.5, 1.8, 0, 7); c.fill(); }
    c.lineWidth = 1.3;
  }
  // hair
  const st = look.style || 'short';
  c.fillStyle = hair;
  if (back && st !== 'bald') { c.beginPath(); c.arc(0, hy - 1, 11, 0, 7); fillStroke(hair); if (st === 'long') { c.beginPath(); c.roundRect(-11, hy, 22, 18, 6); fillStroke(hair); } if (st === 'tail') { c.beginPath(); c.ellipse(0, hy + 10, 4.5, 9, 0, 0, 7); fillStroke(hair); } }
  else if (st === 'spiky') { c.beginPath(); c.moveTo(-11, hy + 1); for (let i = 0; i < 6; i++) { c.lineTo(-11 + i * 4.4 + 2.2, hy - 15 - (i % 2) * 4); c.lineTo(-11 + (i + 1) * 4.4, hy - 6); } c.lineTo(11, hy + 1); c.quadraticCurveTo(0, hy - 5, -11, hy + 1); fillStroke(hair); }
  else if (st === 'curly') { for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-10 + i * 4, hy - 6 - (i % 2) * 3, 4.6, 0, 7); fillStroke(hair); } }
  else if (st !== 'bald') {
    c.beginPath(); c.moveTo(-11, hy + 2); c.arc(0, hy - .5, 11, Math.PI * 1.02, Math.PI * 1.98);
    if (side) { c.lineTo(fs * 11, hy - 2); c.quadraticCurveTo(fs * 2, hy - 6, -fs * 11, hy + 4); }
    else { c.lineTo(10, hy - 1); c.lineTo(6, hy - 5); c.lineTo(3, hy - 2.5); c.lineTo(-1, hy - 5.5); c.lineTo(-5, hy - 2.5); c.lineTo(-8, hy - 4.5); c.lineTo(-11, hy + 2); }
    c.closePath(); fillStroke(hair);
  }
  if (st !== 'bald') { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, hy - 1, 7.5, Math.PI * 1.2, Math.PI * 1.45); c.stroke(); c.strokeStyle = OUT; c.lineWidth = 1.3; }
  else { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-3, hy - 7, 3, 1.5, -.4, 0, 7); c.fill(); }
  if (look.hat === 'mushroom') { c.beginPath(); c.ellipse(0, hy - 5, 17, 11, 0, Math.PI, 0); c.closePath(); fillStroke('#d63b3b'); c.fillStyle = '#fff'; c.beginPath(); c.arc(-7, hy - 10, 2.8, 0, 7); c.arc(6, hy - 11, 2.2, 0, 7); c.arc(0, hy - 14, 1.8, 0, 7); c.fill(); }
  // extras
  if (!back && look.ex) switch (look.ex) {
    case 'scar': c.strokeStyle = '#9a3a2a'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-6 + fx, hy - 5); c.lineTo(-1.5 + fx, hy + 5); c.moveTo(-5 + fx, hy - 1); c.lineTo(-2.5 + fx, hy - 2); c.stroke(); c.strokeStyle = OUT; break;
    case 'patch': c.fillStyle = '#111'; c.beginPath(); c.ellipse(side ? fx + fs * 1.5 : -3.8, hy + 1, 3.4, 3.2, 0, 0, 7); c.fill(); c.lineWidth = 1.1; c.beginPath(); c.moveTo(-10.5, hy - 4); c.lineTo(10.5, hy - 1); c.stroke(); c.lineWidth = 1.3; break;
    case 'beard': c.beginPath(); c.moveTo(-9, hy + 2); c.quadraticCurveTo(-8, hy + 15, 0, hy + 16); c.quadraticCurveTo(8, hy + 15, 9, hy + 2); c.quadraticCurveTo(0, hy + 7, -9, hy + 2); fillStroke(hair); break;
    case 'skull': c.fillStyle = '#1a1010'; for (const [ex, ey] of (side ? [[fx + fs * 1.5, 1]] : [[-3.8, 1], [3.8, 1]])) { c.beginPath(); c.ellipse(ex, hy + ey, 2.9, 3.3, 0, 0, 7); c.fill(); } c.fillStyle = '#ff5a3a'; for (const ex of (side ? [fx + fs * 1.5] : [-3.8, 3.8])) { c.beginPath(); c.arc(ex, hy + 1.5, 1, 0, 7); c.fill(); } c.fillStyle = '#1a1010'; c.beginPath(); c.moveTo(fx - 1, hy + 5); c.lineTo(fx + 1, hy + 5); c.lineTo(fx, hy + 3.5); c.fill(); c.lineWidth = .9; c.beginPath(); c.moveTo(fx - 4, hy + 8); c.lineTo(fx + 4, hy + 8); for (let k = -3; k <= 3; k += 1.5) { c.moveTo(fx + k, hy + 7); c.lineTo(fx + k, hy + 9); } c.stroke(); c.lineWidth = 1.3; break;
    case 'beak': { const bx = side ? fx + fs * 2 : 0; c.beginPath(); c.moveTo(bx - 7, hy - 3); c.lineTo(bx + 7, hy - 3); c.lineTo(bx + 5, hy + 3); c.lineTo(bx + (side ? fs * 9 : 0), hy + (side ? 4 : 10)); c.lineTo(bx - 5, hy + 3); c.closePath(); fillStroke('#f4f1ea'); c.fillStyle = '#1a1a1a'; c.fillRect(bx - 5, hy - 1.5, 3, 2); if (!side) c.fillRect(bx + 2, hy - 1.5, 3, 2); break; }
    case 'veil': c.beginPath(); c.moveTo(-8, hy + 1); c.lineTo(8, hy + 1); c.lineTo(7, hy + 9); c.lineTo(0, hy + 12); c.lineTo(-7, hy + 9); c.closePath(); fillStroke('#2a2233'); break;
    case 'resp': { const bx = side ? fx + fs * 2 : 0; c.beginPath(); c.roundRect(bx - 5, hy + 2, 10, 8, 3); fillStroke('#3a3e44'); c.fillStyle = '#9a9a9a'; c.beginPath(); c.arc(bx - 2.5, hy + 6, 1.5, 0, 7); c.arc(bx + 2.5, hy + 6, 1.5, 0, 7); c.fill(); c.strokeStyle = '#3a3e44'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx + 5, hy + 7); c.quadraticCurveTo(bx + 11, hy + 12, bx + 8, hy + 18); c.stroke(); c.strokeStyle = OUT; c.lineWidth = 1.3; break; }
    case 'earring': c.strokeStyle = '#f2b632'; c.lineWidth = 1.5; c.beginPath(); c.arc(side ? -fs * 2 : -10, hy + 5, 2.2, 0, 7); c.stroke(); c.strokeStyle = OUT; c.lineWidth = 1.3; break;
  }
  // race features on the head
  if (look.race === 'sirena' || look.sub === 'mezzosqualo') for (const sx of (side ? [-fs] : [-1, 1])) { c.beginPath(); c.moveTo(sx * 9, hy - 2); c.lineTo(sx * 17, hy - 8); c.lineTo(sx * 15, hy + 1); c.lineTo(sx * 17, hy + 6); c.lineTo(sx * 9, hy + 4); c.closePath(); fillStroke('#3fb8b0'); }
  if (look.race === 'squalo' && !back) { c.fillStyle = '#fff'; for (let i = -3; i < 4; i += 2) { c.beginPath(); c.moveTo(i + fx, hy + 5); c.lineTo(i + 1 + fx, hy + 7.5); c.lineTo(i + 2 + fx, hy + 5); c.fill(); } c.strokeStyle = 'rgba(29,18,10,.5)'; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(-8 + i * 2, hy + 3); c.lineTo(-7 + i * 2, hy + 6); } c.stroke(); c.strokeStyle = OUT; }
  if (look.race === 'corallo') { c.fillStyle = 'rgba(255,120,140,.6)'; c.beginPath(); c.arc(-6, hy + 4, 2, 0, 7); c.arc(6, hy - 4, 1.6, 0, 7); c.arc(4, hy + 6, 1.2, 0, 7); c.arc(-3, hy - 6, 1.4, 0, 7); c.fill(); }
  if (look.race === 'veggente' && !back) { c.beginPath(); c.ellipse(fx * .5, hy - 5.5, 1.8, 2.6, 0, 0, 7); fillStroke('#7fd4ff'); }
  if (look.race === 'roccia') { c.fillStyle = 'rgba(90,90,96,.6)'; c.beginPath(); c.moveTo(-8, hy - 2); c.lineTo(-4, hy - 4); c.lineTo(-5, hy + 1); c.closePath(); c.moveTo(4, hy + 4); c.lineTo(8, hy + 3); c.lineTo(7, hy + 7); c.closePath(); c.fill(); }
  if (look.race === 'corno') for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 3.5, hy - 8); c.quadraticCurveTo(sx * 6, hy - 18, sx * 9, hy - 21); c.quadraticCurveTo(sx * 9, hy - 12, sx * 8.5, hy - 7); c.closePath(); fillStroke('#f4ead0'); }
  if (look.race === 'automa') { c.beginPath(); c.roundRect(side ? fx - 3 : 1, hy - 3, 8, 7, 2); fillStroke('#9aa6b2'); c.fillStyle = '#ff3a3a'; c.beginPath(); c.arc(side ? fx + 1 : 5, hy + .5, 1.6, 0, 7); c.fill(); c.beginPath(); c.moveTo(0, hy - 10); c.lineTo(0, hy - 18); c.stroke(); c.beginPath(); c.arc(0, hy - 19, 1.8, 0, 7); fillStroke('#ff3a3a'); }
  if (look.race === 'bestia') for (const sx of (side ? [-fs * .4, fs * .6] : [-1, 1])) { c.beginPath(); c.moveTo(sx * 4, hy - 8); c.lineTo(sx * 10, hy - 20); c.lineTo(sx * 11, hy - 4); c.closePath(); fillStroke(hair); c.fillStyle = 'rgba(255,170,170,.7)'; c.beginPath(); c.moveTo(sx * 6, hy - 8); c.lineTo(sx * 9.6, hy - 16); c.lineTo(sx * 10, hy - 7); c.fill(); }
  // hats
  const hc = hex6(look.hatc);
  switch (look.hat) {
    case 'tricorn': { const h = look.hatc ? hc : '#222222'; c.beginPath(); c.moveTo(-16, hy - 4); c.quadraticCurveTo(-8, hy - 12, -6, hy - 20); c.quadraticCurveTo(0, hy - 24, 6, hy - 20); c.quadraticCurveTo(8, hy - 12, 16, hy - 4); c.quadraticCurveTo(0, hy - 9, -16, hy - 4); fillStroke(h);
      c.fillStyle = tone(h, .25); c.beginPath(); c.moveTo(-14, hy - 5); c.quadraticCurveTo(0, hy - 10, 14, hy - 5); c.lineTo(14, hy - 6.5); c.quadraticCurveTo(0, hy - 11.5, -14, hy - 6.5); c.fill();
      if (!back) { c.beginPath(); c.arc(0, hy - 15, 3, 0, 7); fillStroke('#f4f1ea'); c.fillStyle = '#1d120a'; c.fillRect(-1.5, hy - 15.5, 1, 1); c.fillRect(.5, hy - 15.5, 1, 1); } break; }
    case 'band': c.beginPath(); c.roundRect(-11, hy - 7, 22, 4.5, 1); fillStroke(look.hatc ? hc : '#e8e8e8'); c.beginPath(); c.moveTo(side ? -fs * 10 : 9, hy - 5); c.lineTo(side ? -fs * 17 : 16, hy - 1); c.lineTo(side ? -fs * 15 : 15, hy + 2); c.closePath(); fillStroke(look.hatc ? hc : '#e8e8e8'); break;
    case 'toque': c.beginPath(); c.roundRect(-8, hy - 13, 16, 7, 1); fillStroke('#ffffff'); c.beginPath(); c.arc(-5, hy - 17, 5.5, 0, 7); c.arc(5, hy - 17, 5.5, 0, 7); c.arc(0, hy - 21, 6, 0, 7); fillStroke('#ffffff'); c.fillStyle = '#ffffff'; c.fillRect(-7, hy - 17, 14, 6); break;
    case 'cap': { const h = look.hatc ? hc : '#1f5aa0'; c.beginPath(); c.arc(0, hy - 3, 11, Math.PI, 0); c.closePath(); fillStroke(h); c.beginPath(); c.ellipse(side ? fs * 9 : 0, hy - 3, side ? 8 : 12, 2.5, 0, 0, 7); fillStroke(tone(h, -.2)); c.beginPath(); c.arc(0, hy - 13.5, 1.6, 0, 7); fillStroke(tone(h, .3)); break; }
    case 'bandana': { const h = look.hatc ? hc : '#d6402b'; c.beginPath(); c.arc(0, hy - 2, 11.2, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); fillStroke(h);
      c.fillStyle = 'rgba(255,255,255,.7)'; for (const [dx, dy] of [[-5, -6], [2, -8], [6, -4]]) { c.beginPath(); c.arc(dx, hy + dy, 1, 0, 7); c.fill(); }
      const kx = side ? -fs * 10 : 10; c.beginPath(); c.moveTo(kx, hy - 4); c.lineTo(kx + (side ? -fs : 1) * 8, hy); c.lineTo(kx + (side ? -fs : 1) * 5, hy + 4); c.closePath(); fillStroke(h); break; }
    case 'beanie': { const h = look.hatc ? hc : '#2f7fd1'; c.beginPath(); c.arc(0, hy - 3, 11, Math.PI, 0); c.closePath(); fillStroke(h); c.beginPath(); c.roundRect(-11.5, hy - 6, 23, 5, 2); fillStroke(tone(h, -.2)); c.beginPath(); c.arc(0, hy - 15, 3.4, 0, 7); fillStroke(tone(h, .3)); break; }
    case 'goggles': { const h = look.hatc && look.style ? hc : '#5a3a1a'; c.beginPath(); c.roundRect(-11, hy - 8, 22, 3.5, 1); fillStroke(h); for (const gx of [-4.5, 4.5]) { c.beginPath(); c.arc(gx, hy - 7, 3.6, 0, 7); fillStroke('#b08a3a'); c.beginPath(); c.arc(gx, hy - 7, 2.4, 0, 7); c.fillStyle = '#7fd4ff'; c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(gx - 1.5, hy - 8.5, 1.2, 1.2); } break; }
    case 'bun': c.beginPath(); c.arc(0, hy - 12, 5.5, 0, 7); fillStroke(hair); break;
    case 'beard': c.beginPath(); c.moveTo(-9, hy + 2); c.quadraticCurveTo(-9, hy + 17, 0, hy + 18); c.quadraticCurveTo(9, hy + 17, 9, hy + 2); c.quadraticCurveTo(0, hy + 8, -9, hy + 2); fillStroke(hair); c.beginPath(); c.moveTo(-5, hy + 5); c.quadraticCurveTo(0, hy + 3, 5, hy + 5); c.stroke(); break;
    case 'witch': c.beginPath(); c.ellipse(0, hy - 5, 17, 4, 0, 0, 7); fillStroke('#2a1840'); c.beginPath(); c.moveTo(-9, hy - 6); c.quadraticCurveTo(-2, hy - 20, 6, hy - 32); c.quadraticCurveTo(4, hy - 18, 9, hy - 6); c.closePath(); fillStroke('#2a1840'); c.fillStyle = '#c9a03a'; c.fillRect(-8, hy - 9, 17, 2.5); break;
    case 'ranger': c.beginPath(); c.ellipse(0, hy - 6, 16, 4.5, 0, 0, 7); fillStroke('#7a5a2a'); c.beginPath(); c.roundRect(-8, hy - 15, 16, 9, [4, 4, 0, 0]); fillStroke('#7a5a2a'); c.fillStyle = '#4a3a1a'; c.fillRect(-8, hy - 9, 16, 2.5); break;
    case 'navy': c.beginPath(); c.roundRect(-10, hy - 13, 20, 8, [5, 5, 1, 1]); fillStroke('#ffffff'); c.beginPath(); c.ellipse(0, hy - 5, 12, 2.6, 0, 0, 7); fillStroke('#33404d'); if (!back) { c.fillStyle = '#2f7fd1'; c.beginPath(); c.arc(0, hy - 9.5, 2, 0, 7); c.fill(); } break;
    case 'yeti': c.beginPath(); c.arc(0, hy - 1, 13, 0, 7); fillStroke('#ffffff'); c.fillStyle = '#cfe0ec'; c.beginPath(); c.ellipse(0, hy + 2, 8, 7, 0, 0, 7); c.fill(); c.fillStyle = '#1d3a4a'; c.beginPath(); c.arc(-3.5, hy, 1.8, 0, 7); c.arc(3.5, hy, 1.8, 0, 7); c.fill(); c.beginPath(); c.arc(0, hy + 5, 2.2, 0, Math.PI); c.fill(); break;
    case 'hood': c.beginPath(); c.arc(0, hy, 12.5, Math.PI * .9, Math.PI * 2.1); c.lineTo(10, hy + 8); c.lineTo(-10, hy + 8); c.closePath(); fillStroke('#c44a3a'); c.beginPath(); c.arc(0, hy + 1.5, 7.5, 0, 7); fillStroke(skin);
      c.fillStyle = '#1d120a'; c.beginPath(); c.arc(-2.8, hy + 1, 1.3, 0, 7); c.arc(2.8, hy + 1, 1.3, 0, 7); c.fill(); c.beginPath(); c.arc(0, hy + 4, 1.6, .3, Math.PI - .3); c.stroke(); break;
  }
  if (look.wp && !back) drawWeapon(c, look.wp, side ? fs * 11 : 12, by + 13, false, dir);
  if (look.bl >= 2 && !back) drawWeapon(c, 'sciabola', side ? -fs * 6 : -12, by + 13, false, -(dir || 1));
  if (look.bl >= 3) drawWeapon(c, 'spadone', back ? 6 : -4, by + 6, true);
  c.restore();
}

function drawWeapon(c, w, x, y, back, dir){
  c.save(); c.translate(x, y); if (back) c.rotate(.7); else c.rotate(dir === -1 ? -.35 : .35); if (dir === -1) c.scale(-1, 1);
  switch (w) {
    case 'sciabola': c.fillStyle = '#d9dde2'; c.beginPath(); c.moveTo(-1, -2); c.quadraticCurveTo(8, -14, 2, -28); c.lineTo(1, -27); c.quadraticCurveTo(5, -14, -3, -2); c.fill(); c.fillStyle = '#f2b632'; c.fillRect(-4, -2, 8, 2.5); c.fillStyle = '#4a2b12'; c.fillRect(-1.5, 0, 3, 6); break;
    case 'spadone': c.fillStyle = '#e6eaee'; c.fillRect(-1.5, -32, 3, 30); c.fillStyle = '#333'; c.fillRect(-5, -3, 10, 2.5); c.fillStyle = '#7a1a1a'; c.fillRect(-1.5, -1, 3, 8); break;
    case 'pistola': c.fillStyle = '#4a2b12'; c.fillRect(-2, -2, 4, 7); c.fillStyle = '#555'; c.fillRect(-1.5, -14, 3, 13); c.fillStyle = '#f2b632'; c.fillRect(-2.5, -3, 5, 2); break;
    case 'fionda': c.strokeStyle = '#7a4a22'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -4); c.lineTo(-5, -12); c.moveTo(0, -4); c.lineTo(5, -12); c.stroke(); c.strokeStyle = '#c44'; c.lineWidth = 1; c.beginPath(); c.moveTo(-5, -12); c.lineTo(5, -12); c.stroke(); break;
    case 'bastone': c.fillStyle = '#8a5a2b'; c.fillRect(-1.5, -30, 3, 38); c.fillStyle = '#6b3f1f'; c.fillRect(-2.5, -30, 5, 4); break;
    case 'mestolo': c.fillStyle = '#c0c4c8'; c.fillRect(-1, -18, 2, 22); c.beginPath(); c.ellipse(0, -21, 5, 4, 0, 0, 7); c.fill(); break;
    case 'ancora': c.fillStyle = '#5b6068'; c.fillRect(-1.5, -22, 3, 24); c.beginPath(); c.arc(0, -24, 3, 0, 7); c.fill(); c.strokeStyle = '#5b6068'; c.lineWidth = 3; c.beginPath(); c.arc(0, -2, 7, .2, Math.PI - .2); c.stroke(); break;
    case 'ventaglio': c.fillStyle = '#d6408a'; c.beginPath(); c.moveTo(0, 2); c.arc(0, 2, 14, -Math.PI * .85, -Math.PI * .15); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = .8; for (let i = 0; i < 5; i++) { const a = -Math.PI * .85 + i * Math.PI * .175; c.beginPath(); c.moveTo(0, 2); c.lineTo(Math.cos(a) * 14, 2 + Math.sin(a) * 14); c.stroke(); } break;
  }
  c.restore();
}

// power auras, drawn under the pirate
function drawAura(c, x, y, pw, t, s = 1, moving = true, fc){
  const col = (FRUIT[pw] && FRUIT[pw][4]) || fc;
  if (!col) return;
  if (!PW[pw]) { // show-only fruits: a soft glow in the fruit's colour
    c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = .35 + Math.sin(t / 400) * .1; c.strokeStyle = col; c.lineWidth = 3;
    c.beginPath(); c.ellipse(0, -2, 15, 6, 0, 0, 7); c.stroke(); c.restore(); return;
  }
  c.save(); c.translate(x, y); c.scale(s, s);
  switch (pw) {
    case 'tuono': for (let i = 0; i < 3; i++) { const a = t / 90 + i * 2.1, r = 14 + (i * 5 + t / 40) % 10; c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); c.moveTo(Math.cos(a) * r, -18 + Math.sin(a) * r); c.lineTo(Math.cos(a) * r + 4, -18 + Math.sin(a) * r - 5); c.lineTo(Math.cos(a) * r + 1, -18 + Math.sin(a) * r - 7); c.stroke(); } break;
    case 'radice': c.fillStyle = col; for (let i = 0; i < 3; i++) { const a = t / 700 + i * 2.1; c.beginPath(); c.ellipse(Math.cos(a) * 15, -6 + Math.sin(a) * 4, 4, 2, a, 0, 7); c.fill(); } break;
    case 'lume': { const g = c.createRadialGradient(0, -20, 2, 0, -20, 34); g.addColorStop(0, 'rgba(255,242,160,.55)'); g.addColorStop(1, 'rgba(255,242,160,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -20, 34, 0, 7); c.fill(); break; }
    case 'bolla': c.strokeStyle = 'rgba(138,212,255,.9)'; c.lineWidth = 1.2; for (let i = 0; i < 4; i++) { const k = (t / 1400 + i / 4) % 1; c.beginPath(); c.arc(Math.sin(i * 2 + t / 500) * 12, -4 - k * 40, 2 + k * 3, 0, 7); c.stroke(); } break;
    case 'eco': c.strokeStyle = col; for (let i = 0; i < 2; i++) { const k = (t / 1200 + i / 2) % 1; c.globalAlpha = 1 - k; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, 0, 10 + k * 22, 4 + k * 8, 0, 0, 7); c.stroke(); } break;
    case 'fiamma': for (let i = 0; i < 5; i++) { const k = (t / 600 + i / 5) % 1; c.globalAlpha = 1 - k; c.fillStyle = k < .5 ? '#ffb020' : '#ff5a1f'; c.beginPath(); c.arc(Math.sin(i * 3.1) * 11, -4 - k * 30, 3.5 * (1 - k) + 1, 0, 7); c.fill(); } break;
    case 'gelo': c.fillStyle = '#d8f4ff'; for (let i = 0; i < 4; i++) { const a = t / 1500 + i * 1.57, r = 16; c.save(); c.translate(Math.cos(a) * r, -18 + Math.sin(a) * r * .6); c.rotate(a); c.fillRect(-3, -.6, 6, 1.2); c.fillRect(-.6, -3, 1.2, 6); c.restore(); } break;
    case 'vento': c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const k = (t / 700 + i / 3) % 1; c.beginPath(); c.arc(0, -16, 12 + i * 4, k * 6.28, k * 6.28 + 1.4); c.stroke(); } break;
  }
  c.restore();
}

function portrait(canvas, look){
  const c = canvas.getContext('2d'); c.clearRect(0, 0, canvas.width, canvas.height);
  drawPirate(c, canvas.width / 2, canvas.height * .98, look, 0, 0, canvas.width / 44);
}

// ---------------------------------------------------------------- drawing: island static layer
function oline(c, w = 1.5){ c.strokeStyle = OUT; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; }
let rockRed = false;
function drawTree(c, d, px, py){
  const v = d.v, cx = px + 16, base = py + 28;
  oline(c);
  c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(cx + 3, base, 13, 5, 0, 0, 7); c.fill();
  switch (d.k) {
    case 'palm': case 'goldpalm': {
      const lean = (v - .5) * 14, top = [cx + lean, base - 40];
      c.lineWidth = 8.5; c.strokeStyle = OUT; c.beginPath(); c.moveTo(cx, base); c.quadraticCurveTo(cx + lean * .2, base - 22, top[0], top[1]); c.stroke();
      c.lineWidth = 6; c.strokeStyle = '#9a6a3a'; c.stroke();
      c.strokeStyle = '#6b4520'; c.lineWidth = 1.2; for (let k = 1; k < 6; k++) { const t = k / 6, x = cx + (top[0] - cx) * t * t, y = base - 40 * t; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + 3, y + 1); c.stroke(); }
      const leaf = d.k === 'palm' ? ['#2f8f3a', '#3fae4a'] : ['#c99a2a', '#e8c04a'];
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * .62 + (i > 2 ? .3 : -.3), len = 20 + (i % 2) * 4;
        const ex = top[0] + Math.cos(a) * len, ey = top[1] + Math.sin(a) * len * .7 + 9;
        c.beginPath(); c.moveTo(top[0], top[1]); c.quadraticCurveTo(top[0] + Math.cos(a) * len * .6, top[1] + Math.sin(a) * len * .5 - 7, ex, ey);
        c.quadraticCurveTo(top[0] + Math.cos(a) * len * .5, top[1] + Math.sin(a) * len * .3 + 2, top[0], top[1]);
        c.fillStyle = leaf[i % 2]; c.fill(); oline(c, 1.2); c.stroke();
      }
      c.fillStyle = '#6b3f1f'; for (const [ox, oy] of [[-3, 3], [3, 3], [0, 6]]) { c.beginPath(); c.arc(top[0] + ox, top[1] + oy, 3, 0, 7); c.fill(); c.stroke(); }
      break; }
    case 'mush': {
      const h = 14 + v * 14, col = ['#c24b7a', '#8a52c9', '#d65a3b'][Math.floor(v * 3)];
      c.beginPath(); c.moveTo(cx - 5, base); c.quadraticCurveTo(cx - 3, base - h / 2, cx - 4, base - h); c.lineTo(cx + 4, base - h); c.quadraticCurveTo(cx + 3, base - h / 2, cx + 5, base); c.closePath();
      c.fillStyle = '#efe2c8'; c.fill(); c.stroke();
      c.beginPath(); c.ellipse(cx, base - h, 17, 12, 0, Math.PI, 0); c.quadraticCurveTo(cx, base - h + 5, cx - 17, base - h); c.closePath();
      const g = c.createLinearGradient(0, base - h - 12, 0, base - h); g.addColorStop(0, shade(col, .2)); g.addColorStop(1, shade(col, -.2)); c.fillStyle = g; c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(cx - 7, base - h - 5, 2.8, 0, 7); c.arc(cx + 5, base - h - 8, 2.2, 0, 7); c.arc(cx + 10, base - h - 3, 1.6, 0, 7); c.fill();
      break; }
    case 'pine': {
      c.fillStyle = '#6b4a2a'; c.fillRect(cx - 3, base - 10, 6, 10); c.strokeRect(cx - 3, base - 10, 6, 10);
      for (let i = 0; i < 3; i++) {
        const y0 = base - 42 + i * 10, w = 9 + i * 4;
        c.beginPath(); c.moveTo(cx, y0); c.lineTo(cx - w, y0 + 16); c.quadraticCurveTo(cx, y0 + 19, cx + w, y0 + 16); c.closePath();
        c.fillStyle = i % 2 ? '#2f6a4a' : '#24583c'; c.fill(); c.stroke();
        c.fillStyle = '#f4f8fb'; c.beginPath(); c.moveTo(cx, y0); c.lineTo(cx - w * .55, y0 + 9); c.quadraticCurveTo(cx, y0 + 6, cx + w * .55, y0 + 9); c.closePath(); c.fill();
      }
      break; }
    case 'rock': {
      c.beginPath(); c.moveTo(cx - 14, base); c.lineTo(cx - 12, base - 12); c.lineTo(cx - 4, base - 20); c.lineTo(cx + 8, base - 17); c.lineTo(cx + 14, base - 6); c.lineTo(cx + 12, base); c.closePath();
      c.fillStyle = rockRed ? '#a4505a' : '#7a7f86'; c.fill(); c.stroke();
      c.fillStyle = rockRed ? '#c97a78' : '#9aa0a8'; c.beginPath(); c.moveTo(cx - 10, base - 11); c.lineTo(cx - 4, base - 18); c.lineTo(cx + 6, base - 15); c.lineTo(cx - 1, base - 9); c.closePath(); c.fill();
      c.fillStyle = '#5a7a3a'; c.beginPath(); c.ellipse(cx + 6, base - 3, 5, 2.5, 0, 0, 7); c.fill();
      break; }
    case 'coral': {
      const cols = ['#e8706a', '#f2a03a', '#c48ae0', '#7fe0ff'], col = cols[Math.floor(v * 4)];
      c.strokeStyle = OUT; c.lineWidth = 1.4;
      for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + (k - 1.5) * .45, L2 = 14 + ((v * 7 + k) % 3) * 4; c.strokeStyle = OUT; c.lineWidth = 5; c.beginPath(); c.moveTo(cx, base); c.lineTo(cx + Math.cos(a) * L2, base + Math.sin(a) * L2); c.stroke(); c.strokeStyle = col; c.lineWidth = 3; c.stroke();
        c.fillStyle = col; c.beginPath(); c.arc(cx + Math.cos(a) * L2, base + Math.sin(a) * L2, 3, 0, 7); c.fill(); }
      c.lineWidth = 1.4; break; }
    case 'flower': {
      const col = ['#ff6b8a', '#ffd23f', '#ffffff', '#8ad4ff'][Math.floor(v * 4)];
      for (const [fx, fy] of [[px + 8 + v * 14, py + 10 + v * 12], [px + 20 - v * 8, py + 22 - v * 6]]) {
        c.strokeStyle = '#2f7a2a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy + 5); c.stroke();
        c.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k * 1.256; c.beginPath(); c.arc(fx + Math.cos(a) * 2, fy + Math.sin(a) * 2, 1.6, 0, 7); c.fill(); }
        c.fillStyle = '#f2b632'; c.beginPath(); c.arc(fx, fy, 1.2, 0, 7); c.fill();
      }
      break; }
  }
}

function drawBuilding(c, b, th){
  const x = b.x * T, y = b.y * T, w = b.w * T, h = b.h * T;
  oline(c, 1.8);
  c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x + w / 2 + 6, y + h, w / 2 + 6, 9, 0, 0, 7); c.fill();
  const door = (dx, dw, dh, col = '#4a2b12') => { c.beginPath(); c.roundRect(dx, y + h - dh, dw, dh, [dw / 2, dw / 2, 0, 0]); c.fillStyle = col; c.fill(); c.stroke(); c.fillStyle = '#f2b632'; c.beginPath(); c.arc(dx + dw * .75, y + h - dh * .45, 1.8, 0, 7); c.fill(); };
  const win = (wx, wy, ww, wh) => { c.fillStyle = '#ffe08a'; c.fillRect(wx, wy, ww, wh); c.strokeRect(wx, wy, ww, wh); c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh / 2); c.lineTo(wx + ww, wy + wh / 2); c.stroke(); c.fillStyle = '#6b3f1f'; c.fillRect(wx - 2, wy + wh, ww + 4, 3); };
  switch (b.k) {
    case 'tavern': case 'hut': case 'forge': {
      const wall = b.k === 'forge' ? '#8a7a6a' : '#c9925a', roof = b.k === 'tavern' ? '#a8324a' : b.k === 'forge' ? '#4a4a4a' : '#8a5a2b';
      const wy = y + h * .38;
      c.fillStyle = wall; c.fillRect(x + 4, wy, w - 8, h - h * .38); c.strokeRect(x + 4, wy, w - 8, h - h * .38);
      c.strokeStyle = shade(wall, -.3); c.lineWidth = 1; for (let k = wy + 8; k < y + h; k += 8) { c.beginPath(); c.moveTo(x + 5, k); c.lineTo(x + w - 5, k); c.stroke(); }
      oline(c, 1.8);
      if (b.k === 'forge') { c.fillStyle = '#5a5a5a'; c.fillRect(x + w - 22, y - 6, 12, 22); c.strokeRect(x + w - 22, y - 6, 12, 22); c.fillStyle = '#ff8a2a'; c.beginPath(); c.arc(x + w - 16, y - 10, 5, 0, 7); c.fill(); c.fillStyle = 'rgba(160,160,160,.5)'; c.beginPath(); c.arc(x + w - 12, y - 20, 6, 0, 7); c.arc(x + w - 6, y - 30, 8, 0, 7); c.fill(); }
      else { c.fillStyle = '#7a6a5a'; c.fillRect(x + w * .72, y + 2, 9, 16); c.strokeRect(x + w * .72, y + 2, 9, 16); c.fillStyle = 'rgba(200,200,200,.45)'; c.beginPath(); c.arc(x + w * .72 + 6, y - 6, 5, 0, 7); c.arc(x + w * .72 + 12, y - 16, 7, 0, 7); c.fill(); }
      c.beginPath(); c.moveTo(x - 6, y + h * .46); c.lineTo(x + w / 2, y - 6); c.lineTo(x + w + 6, y + h * .46); c.closePath(); c.fillStyle = roof; c.fill(); c.stroke();
      c.save(); c.clip(); c.strokeStyle = shade(roof, -.3); c.lineWidth = 1.2; for (let k = y; k < y + h * .5; k += 7) { c.beginPath(); c.moveTo(x - 6, k); c.lineTo(x + w + 6, k); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(x - 6, y - 6, w / 2 + 6, h * .5); c.restore();
      door(x + w / 2 - 10, 20, 28);
      win(x + 12, y + h * .55, 14, 12); win(x + w - 26, y + h * .55, 14, 12);
      if (b.k === 'tavern') { c.fillStyle = '#6b3f1f'; c.fillRect(x + w - 10, y + h * .45, 3, 14); c.beginPath(); c.ellipse(x + w - 2, y + h * .45 + 18, 8, 6, 0, 0, 7); c.fillStyle = '#c9925a'; c.fill(); c.stroke(); }
      break; }
    case 'mushhouse': {
      c.beginPath(); c.roundRect(x + 20, y + h * .42, w - 40, h * .58, 6); c.fillStyle = '#efe2c8'; c.fill(); c.stroke();
      c.beginPath(); c.ellipse(x + w / 2, y + h * .48, w / 2 + 8, h * .46, 0, Math.PI, 0); c.quadraticCurveTo(x + w / 2, y + h * .58, x - 8, y + h * .48); c.closePath();
      const g = c.createLinearGradient(0, y, 0, y + h * .5); g.addColorStop(0, '#e06a9a'); g.addColorStop(1, '#a8325a'); c.fillStyle = g; c.fill(); c.stroke();
      c.fillStyle = '#fff'; [[.28, .22, 7], [.58, .12, 6], [.78, .32, 5], [.45, .36, 4]].forEach(([a, bb, r]) => { c.beginPath(); c.arc(x + w * a, y + h * bb, r, 0, 7); c.fill(); });
      door(x + w / 2 - 10, 20, 28); win(x + 26, y + h * .66, 10, 10);
      break; }
    case 'cave': {
      c.beginPath(); c.moveTo(x - 8, y + h); c.lineTo(x - 2, y + h * .3); c.lineTo(x + w * .25, y - 8); c.lineTo(x + w * .6, y - 12); c.lineTo(x + w * .9, y + h * .1); c.lineTo(x + w + 8, y + h); c.closePath();
      c.fillStyle = '#6a6e76'; c.fill(); c.stroke();
      c.fillStyle = '#868b94'; c.beginPath(); c.moveTo(x + 4, y + h * .4); c.lineTo(x + w * .25, y - 4); c.lineTo(x + w * .55, y - 6); c.lineTo(x + w * .3, y + h * .35); c.closePath(); c.fill();
      c.beginPath(); c.ellipse(x + w / 2, y + h, 22, 34, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#121418'; c.fill(); c.stroke();
      c.fillStyle = 'rgba(90,122,58,.8)'; c.beginPath(); c.ellipse(x + w * .8, y + h * .4, 8, 4, .3, 0, 7); c.ellipse(x + w * .2, y + h * .7, 7, 3, -.3, 0, 7); c.fill();
      break; }
    case 'fort': {
      c.fillStyle = '#8c939b'; c.fillRect(x, y + 20, w, h - 20); c.strokeRect(x, y + 20, w, h - 20);
      c.strokeStyle = '#6a7179'; c.lineWidth = 1; for (let k = y + 28; k < y + h; k += 9) for (let j = x + ((k / 9) % 2) * 9; j < x + w; j += 18) c.strokeRect(j, k, 18, 9);
      oline(c, 1.8);
      for (let i = 0; i < w; i += 24) { c.fillStyle = '#9aa1a9'; c.fillRect(x + i, y + 6, 14, 16); c.strokeRect(x + i, y + 6, 14, 16); }
      c.beginPath(); c.roundRect(x + w / 2 - 18, y + h - 42, 36, 42, [18, 18, 0, 0]); c.fillStyle = '#4a3a2a'; c.fill(); c.stroke();
      c.strokeStyle = '#2a2a2a'; c.lineWidth = 1.5; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x + w / 2 - 12 + k * 8, y + h - 38); c.lineTo(x + w / 2 - 12 + k * 8, y + h); c.stroke(); }
      oline(c, 1.8); c.fillStyle = '#33404d'; c.fillRect(x + w - 30, y - 34, 3, 42);
      c.beginPath(); c.moveTo(x + w - 27, y - 34); c.lineTo(x + w - 3, y - 30); c.lineTo(x + w - 27, y - 22); c.closePath(); c.fillStyle = '#9aa6b2'; c.fill(); c.stroke();
      break; }
    case 'igloo': {
      c.beginPath(); c.ellipse(x + w / 2, y + h, w / 2, h, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#f8fcff'; c.fill(); c.stroke();
      c.strokeStyle = '#b6c8d6'; c.lineWidth = 1.5; for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(x + w / 2, y + h, w / 2, h * i / 4, 0, Math.PI, 0); c.stroke(); }
      for (let i = 1; i < 6; i++) { const a = Math.PI + i * Math.PI / 6; c.beginPath(); c.moveTo(x + w / 2 + Math.cos(a) * w / 2 * .75, y + h + Math.sin(a) * h * .75); c.lineTo(x + w / 2 + Math.cos(a) * w / 2, y + h + Math.sin(a) * h); c.stroke(); }
      oline(c, 1.8); c.beginPath(); c.ellipse(x + w / 2, y + h, 15, 22, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#3a5a70'; c.fill(); c.stroke();
      break; }
    case 'skull': {
      const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#f6d26a'); g.addColorStop(1, '#c9921a');
      c.beginPath(); c.ellipse(x + w / 2, y + h * .5, w / 2, h * .58, 0, 0, 7); c.fillStyle = g; c.fill(); c.stroke();
      c.beginPath(); c.roundRect(x + w * .24, y + h * .72, w * .52, h * .34, 8); c.fill(); c.stroke();
      c.fillStyle = '#3a2408'; c.beginPath(); c.ellipse(x + w * .32, y + h * .48, 22, 25, .2, 0, 7); c.ellipse(x + w * .68, y + h * .48, 22, 25, -.2, 0, 7); c.fill();
      c.beginPath(); c.moveTo(x + w / 2, y + h * .62); c.lineTo(x + w / 2 - 8, y + h * .75); c.lineTo(x + w / 2 + 8, y + h * .75); c.closePath(); c.fill();
      for (let i = 0; i < 5; i++) { c.fillStyle = '#fff3c0'; c.fillRect(x + w * .28 + i * w * .09, y + h * .84, w * .07, h * .18); c.strokeRect(x + w * .28 + i * w * .09, y + h * .84, w * .07, h * .18); }
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(x + w * .3, y + h * .15, 30, 10, -.3, 0, 7); c.fill();
      break; }
    case 'beacon': {
      const cx2 = x + w / 2;
      c.fillStyle = '#8a8478'; c.fillRect(x - 6, y + h - 22, w + 12, 22); c.strokeRect(x - 6, y + h - 22, w + 12, 22);
      c.beginPath(); c.moveTo(cx2 - 30, y + h - 22); c.lineTo(cx2 - 18, y - 120); c.lineTo(cx2 + 18, y - 120); c.lineTo(cx2 + 30, y + h - 22); c.closePath();
      const tg = c.createLinearGradient(cx2 - 30, 0, cx2 + 30, 0); tg.addColorStop(0, '#d8d2c6'); tg.addColorStop(.4, '#fbf8f2'); tg.addColorStop(1, '#bdb6a8'); c.fillStyle = tg; c.fill();
      c.save(); c.clip(); c.fillStyle = b.old ? '#7a4a3a' : '#2f6a5a'; for (let k = 0; k < 4; k++) c.fillRect(cx2 - 40, y - 100 + k * 50, 80, 16); if (b.old) { c.fillStyle = 'rgba(60,50,40,.35)'; c.fillRect(cx2 - 40, y - 130, 80, 200); } c.restore(); c.stroke();
      c.fillStyle = '#4a3020'; c.fillRect(cx2 - 26, y - 128, 52, 8); c.strokeRect(cx2 - 26, y - 128, 52, 8);
      c.fillStyle = b.old ? '#6a6050' : '#ffe36a'; c.fillRect(cx2 - 14, y - 156, 28, 28); c.strokeRect(cx2 - 14, y - 156, 28, 28);
      c.fillStyle = '#2f6a5a'; c.beginPath(); c.moveTo(cx2 - 20, y - 156); c.lineTo(cx2, y - 176); c.lineTo(cx2 + 20, y - 156); c.closePath(); c.fill(); c.stroke();
      door(cx2 - 8, 16, 22);
      break; }
    case 'tent': {
      c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w / 2, y - 8); c.lineTo(x + w, y + h); c.closePath(); c.fillStyle = '#5a4a3a'; c.fill(); c.stroke();
      c.fillStyle = '#e8b030'; c.beginPath(); c.moveTo(x + w * .2, y + h * .55); c.lineTo(x + w * .8, y + h * .55); c.lineTo(x + w * .74, y + h * .7); c.lineTo(x + w * .26, y + h * .7); c.closePath(); c.fill();
      c.fillStyle = '#1a1008'; c.beginPath(); c.moveTo(x + w / 2 - 10, y + h); c.lineTo(x + w / 2, y + h * .4); c.lineTo(x + w / 2 + 10, y + h); c.closePath(); c.fill();
      c.fillStyle = '#e8b030'; c.save(); c.translate(x + w / 2, y - 8); c.fillRect(-1, -22, 2, 22); c.beginPath(); c.moveTo(1, -22); c.lineTo(16, -17); c.lineTo(1, -12); c.fill(); c.stroke(); c.restore();
      break; }
    case 'hollowgate': {
      c.fillStyle = '#f2ead8'; for (const sx2 of [0, w - 12]) { c.beginPath(); c.moveTo(x + sx2, y + h); c.quadraticCurveTo(x + sx2 - 6, y - 30, x + w / 2, y - 46); c.lineTo(x + w / 2, y - 38); c.quadraticCurveTo(x + sx2 + 8, y - 26, x + sx2 + 12, y + h); c.closePath(); c.fill(); c.stroke(); }
      c.fillStyle = 'rgba(127,224,255,.5)'; c.beginPath(); c.ellipse(x + w / 2, y + h - 4, w / 2 - 10, 8, 0, 0, 7); c.fill();
      break; }
    case 'whale': {
      // Morrow: an ancient whale whose back has grown into a living reef; asleep, head on the beach
      const cx2 = x + w / 2, cy2 = y + h * .6, Hh = h * .72;
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(cx2 + 40, y + h + 2, w / 2 + 40, 26, 0, 0, 7); c.fill();
      // the fluke, lifted out of the sea at the far end
      c.fillStyle = '#3e5a78'; c.beginPath(); c.moveTo(x + w - 60, cy2 - 10); c.quadraticCurveTo(x + w + 40, cy2 - 30, x + w + 90, cy2 - 120); c.quadraticCurveTo(x + w + 80, cy2 - 60, x + w + 140, cy2 - 70); c.quadraticCurveTo(x + w + 50, cy2 + 10, x + w - 60, cy2 + 40); c.closePath(); c.fill(); c.stroke();
      const bg = c.createLinearGradient(0, cy2 - Hh * 1.8, 0, cy2 + Hh); bg.addColorStop(0, '#7896b2'); bg.addColorStop(.5, '#4a6884'); bg.addColorStop(1, '#2c4256');
      c.fillStyle = bg; c.beginPath(); c.moveTo(x + 8, cy2 + Hh * .3);
      c.bezierCurveTo(x - 24, cy2 - Hh * 1.2, x + w * .3, cy2 - Hh * 2, x + w * .58, cy2 - Hh * 1.55);
      c.bezierCurveTo(x + w * .86, cy2 - Hh * 1.15, x + w + 6, cy2 - Hh * .3, x + w - 40, cy2 + Hh * .45);
      c.quadraticCurveTo(x + w * .45, cy2 + Hh * 1.15, x + 8, cy2 + Hh * .3); c.closePath(); c.fill(); c.stroke();
      // pale throat with long grooves
      c.fillStyle = '#c9d9e2'; c.beginPath(); c.moveTo(x + 12, cy2 + Hh * .22); c.quadraticCurveTo(x + w * .28, cy2 + Hh * 1.0, x + w * .56, cy2 + Hh * .72); c.quadraticCurveTo(x + w * .3, cy2 + Hh * .5, x + 12, cy2 + Hh * .22); c.fill(); c.stroke();
      c.strokeStyle = '#9ab0bc'; c.lineWidth = 2; for (let k = 1; k < 6; k++) { c.beginPath(); c.moveTo(x + 20 + k * 14, cy2 + Hh * (.3 + k * .05)); c.quadraticCurveTo(x + w * .3, cy2 + Hh * (.5 + k * .06), x + w * (.32 + k * .04), cy2 + Hh * (.62 + k * .02)); c.stroke(); }
      oline(c, 1.8);
      // the mouth line and a sleeping eye with an old scar
      c.lineWidth = 3; c.beginPath(); c.moveTo(x + 6, cy2 + Hh * .18); c.bezierCurveTo(x + w * .1, cy2 + Hh * .34, x + w * .2, cy2 + Hh * .3, x + w * .3, cy2 + Hh * .08); c.stroke();
      c.lineWidth = 2.5; c.beginPath(); c.arc(x + w * .2, cy2 - Hh * .2, 12, .2, Math.PI - .2); c.stroke();
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x + w * .2 - 9 + k * 6, cy2 - Hh * .2 + 9); c.lineTo(x + w * .2 - 11 + k * 6, cy2 - Hh * .2 + 15); c.stroke(); }
      c.strokeStyle = '#d8e8f0'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w * .16, cy2 - Hh * .55); c.lineTo(x + w * .26, cy2 - Hh * .05); c.stroke(); oline(c, 1.8);
      // barnacles
      c.fillStyle = '#d8d0c0'; for (let k = 0; k < 26; k++) { const bx = x + w * (.08 + hsh(k, 3, 31) * .8), by = cy2 - Hh * (.2 + hsh(k, 4, 31) * .9); c.beginPath(); c.arc(bx, by, 3 + hsh(k, 5, 31) * 3, 0, 7); c.fill(); c.stroke(); }
      // the reef on its back: corals, sea-grass and two stubborn little trees
      const back = f => [x + w * f, cy2 - Hh * (1.45 + Math.sin(f * Math.PI) * .55 - Math.max(0, f - .6) * 1.1) + 58];
      for (let k = 0; k < 16; k++) { const f = .2 + k * .045, [bx, by] = back(f), col = ['#e8706a', '#f2a03a', '#c48ae0', '#7fe0ff'][k % 4];
        c.fillStyle = col; c.beginPath(); c.ellipse(bx, by, 14 + (k % 3) * 5, 9 + (k % 2) * 4, 0, 0, 7); c.fill(); c.stroke();
        if (k % 3 === 0) { c.strokeStyle = '#3a8a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(bx - 4, by); c.quadraticCurveTo(bx - 10, by - 16, bx - 4, by - 24); c.moveTo(bx + 4, by); c.quadraticCurveTo(bx + 10, by - 14, bx + 6, by - 22); c.stroke(); oline(c, 1.8); } }
      for (const f of [.42, .64]) { const [tx2, ty2] = back(f); c.fillStyle = '#6b3f1f'; c.fillRect(tx2 - 3, ty2 - 40, 6, 36); c.strokeRect(tx2 - 3, ty2 - 40, 6, 36); c.fillStyle = '#3a8a4a'; c.beginPath(); c.arc(tx2, ty2 - 50, 22, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#5aaa5a'; c.beginPath(); c.arc(tx2 - 7, ty2 - 56, 10, 0, 7); c.fill(); }
      // an old mooring chain, still tied to nothing
      c.strokeStyle = '#5a5a60'; c.lineWidth = 3; for (let k = 0; k < 8; k++) { c.beginPath(); c.ellipse(x + w * .48 + k * 4, cy2 - Hh * .3 + k * 12, 4, 7, 0, 0, 7); c.stroke(); } oline(c, 1.8);
      break; }
    case 'wreck': {
      c.save(); c.translate(x + w / 2, y + h * .6); c.rotate(-.18);
      c.beginPath(); c.moveTo(-w / 2, -10); c.lineTo(w / 2 - 10, -14); c.lineTo(w / 2 + 8, -26); c.lineTo(w / 2, 10); c.quadraticCurveTo(0, 24, -w / 2 + 8, 12); c.closePath();
      c.fillStyle = '#5a3a1f'; c.fill(); c.stroke();
      c.strokeStyle = '#3a2410'; c.lineWidth = 1.5; for (let k = -w / 2 + 14; k < w / 2; k += 14) { c.beginPath(); c.moveTo(k, -12); c.lineTo(k - 4, 16); c.stroke(); }
      c.fillStyle = '#1a1008'; c.beginPath(); c.ellipse(-w / 6, 2, 12, 7, 0, 0, 7); c.fill();
      oline(c, 1.8); c.fillStyle = '#6b3f1f'; c.fillRect(-4, -70, 7, 60); c.strokeRect(-4, -70, 7, 60);
      c.fillStyle = 'rgba(230,220,200,.85)'; c.beginPath(); c.moveTo(3, -66); c.lineTo(30, -50); c.lineTo(8, -36); c.closePath(); c.fill(); c.stroke();
      c.restore(); break; }
    case 'arch': {
      const st = '#9a968a', dk = '#6e6a60';
      for (const px of [x, x + w - 40]) { c.fillStyle = st; c.fillRect(px, y - 70, 40, h + 70); c.strokeRect(px, y - 70, 40, h + 70); c.fillStyle = dk; for (let k = 0; k < h + 70; k += 18) c.fillRect(px, y - 70 + k, 40, 2); }
      c.fillStyle = st; c.beginPath(); c.moveTo(x - 8, y - 70); c.lineTo(x + w * .46, y - 120); c.lineTo(x + w * .52, y - 96); c.lineTo(x + w * .6, y - 118); c.lineTo(x + w + 8, y - 70); c.lineTo(x + w - 40, y - 40); c.lineTo(x + 40, y - 40); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#7fe0ff'; for (const [rx2, ry2] of [[.25, -78], [.5, -92], [.75, -78]]) { c.fillRect(x + w * rx2 - 5, y + ry2, 10, 4); c.fillRect(x + w * rx2 - 2, y + ry2 - 4, 4, 12); }
      // water falling through the gate
      const wg = c.createLinearGradient(0, y - 40, 0, y + h); wg.addColorStop(0, 'rgba(127,224,255,.2)'); wg.addColorStop(1, 'rgba(191,243,250,.85)'); c.fillStyle = wg; c.fillRect(x + 40, y - 40, w - 80, h + 40);
      c.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 6; k++) c.fillRect(x + 48 + k * (w - 96) / 5, y - 30 + (k % 3) * 20, 3, 26);
      break; }
    case 'ruin': {
      for (const [cx2, hh] of [[x + 12, h - 6], [x + w - 28, h - 26]]) { c.fillStyle = '#c2a56a'; c.fillRect(cx2, y + h - hh, 16, hh); c.strokeRect(cx2, y + h - hh, 16, hh); c.strokeStyle = '#a88a50'; c.lineWidth = 1; for (let k = 4; k < 16; k += 5) { c.beginPath(); c.moveTo(cx2 + k, y + h - hh + 3); c.lineTo(cx2 + k, y + h - 2); c.stroke(); } oline(c, 1.8); }
      c.fillStyle = '#b09050'; c.fillRect(x + 6, y + 4, w - 24, 10); c.strokeRect(x + 6, y + 4, w - 24, 10);
      c.fillStyle = '#5a8a3a'; c.beginPath(); c.ellipse(x + 18, y + 8, 7, 3, 0, 0, 7); c.fill();
      break; }
  }
  if (b.label) {
    c.font = '17px VT323, monospace'; c.textAlign = 'center'; const tw = c.measureText(b.label).width + 16;
    c.beginPath(); c.roundRect(x + w / 2 - tw / 2, y + h + 4, tw, 21, 4); c.fillStyle = '#6b3f1f'; c.fill(); oline(c, 1.5); c.stroke();
    c.fillStyle = '#f6e7c1'; c.fillText(b.label, x + w / 2, y + h + 19);
  }
}

function drawShip(c, x, y, s = 1, flagColor = '#111'){
  c.save(); c.translate(x, y); c.scale(s, s); oline(c, 1.8);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(0, 22, 82, 8, 0, 0, 7); c.fill();
  // hull
  c.beginPath(); c.moveTo(-78, -14); c.lineTo(78, -14); c.quadraticCurveTo(70, 10, 52, 22); c.lineTo(-52, 22); c.quadraticCurveTo(-72, 10, -78, -14); c.closePath();
  const g = c.createLinearGradient(0, -14, 0, 22); g.addColorStop(0, '#8a5228'); g.addColorStop(1, '#4a2a12'); c.fillStyle = g; c.fill(); c.stroke();
  c.save(); c.clip(); c.strokeStyle = 'rgba(29,18,10,.45)'; c.lineWidth = 1.2; for (let k = -8; k < 22; k += 6) { c.beginPath(); c.moveTo(-80, k); c.lineTo(80, k); c.stroke(); } c.restore();
  c.fillStyle = '#f2b632'; c.fillRect(-74, -16, 148, 4); c.strokeRect(-74, -16, 148, 4);
  for (let i = -48; i <= 48; i += 24) { c.beginPath(); c.arc(i, 2, 4.5, 0, 7); c.fillStyle = '#1d120a'; c.fill(); c.strokeStyle = '#f2b632'; c.lineWidth = 1.5; c.stroke(); }
  oline(c, 1.8);
  // rail
  c.strokeStyle = '#5a3418'; c.lineWidth = 2; for (let i = -70; i <= 70; i += 10) { c.beginPath(); c.moveTo(i, -16); c.lineTo(i, -24); c.stroke(); } c.beginPath(); c.moveTo(-72, -24); c.lineTo(72, -24); c.stroke();
  // masts and sails
  oline(c, 1.8);
  for (const [mx, mh, sw] of [[-18, 100, 34], [34, 76, 26]]) {
    c.fillStyle = '#4a2b12'; c.fillRect(mx - 3, -14 - mh, 6, mh); c.strokeRect(mx - 3, -14 - mh, 6, mh);
    c.strokeStyle = 'rgba(29,18,10,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(mx, -14 - mh); c.lineTo(-76, -16); c.moveTo(mx, -14 - mh); c.lineTo(76, -16); c.stroke(); oline(c, 1.8);
    for (const [sy, sh2] of [[-mh + 4, mh * .38], [-mh * .55, mh * .38]]) {
      c.beginPath(); c.moveTo(mx - sw, sy - 14); c.quadraticCurveTo(mx, sy - 20, mx + sw, sy - 14); c.quadraticCurveTo(mx + sw + 6, sy + sh2 / 2 - 14, mx + sw - 2, sy + sh2 - 14); c.quadraticCurveTo(mx, sy + sh2 - 6, mx - sw + 2, sy + sh2 - 14); c.quadraticCurveTo(mx - sw - 6, sy + sh2 / 2 - 14, mx - sw, sy - 14); c.closePath();
      c.fillStyle = '#f6efe0'; c.fill(); c.stroke();
    }
  }
  // jolly roger on the main sail
  c.fillStyle = '#1d120a'; c.beginPath(); c.arc(-18, -78, 8, 0, 7); c.fill(); c.fillStyle = '#f6efe0'; c.beginPath(); c.arc(-21, -79, 2, 0, 7); c.arc(-15, -79, 2, 0, 7); c.fill();
  c.strokeStyle = '#1d120a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-28, -66); c.lineTo(-8, -58); c.moveTo(-8, -66); c.lineTo(-28, -58); c.stroke();
  oline(c, 1.8); c.beginPath(); c.moveTo(-15, -114); c.lineTo(10, -110); c.lineTo(-15, -104); c.closePath(); c.fillStyle = flagColor; c.fill(); c.stroke();
  // bowsprit
  c.fillStyle = '#4a2b12'; c.beginPath(); c.moveTo(76, -16); c.lineTo(104, -30); c.lineTo(104, -27); c.lineTo(78, -11); c.closePath(); c.fill(); c.stroke();
  c.restore();
}

// The island picture is drawn lazily in square chunks around the camera and kept in a small cache.
const CHK = 512, CHK_MAX = 56;
const hsh = (x, y, k) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(k | 0, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
function renderIsland(i){
  const I = ISLANDS[i]; I.chunks = new Map(); I.decoB = new Map();
  for (const d of I.map.deco) { const k = Math.floor(d.x * T / CHK) + ',' + Math.floor(d.y * T / CHK); if (!I.decoB.has(k)) I.decoB.set(k, []); I.decoB.get(k).push(d); }
}
function islandChunk(I, cx, cy){
  if (I.chunkS !== PIXS) { I.chunks.clear(); I.chunkS = PIXS; }
  const key = cx + ',' + cy; let cv = I.chunks.get(key);
  if (cv) { I.chunks.delete(key); I.chunks.set(key, cv); return cv; }
  const px0 = Math.round(cx * CHK * PIXS), py0 = Math.round(cy * CHK * PIXS);
  cv = document.createElement('canvas'); cv.width = Math.round((cx + 1) * CHK * PIXS) - px0 + 2; cv.height = Math.round((cy + 1) * CHK * PIXS) - py0 + 2;
  const c = cv.getContext('2d'), th = THEMES[I.theme], M = I.map, ox = cx * CHK, oy = cy * CHK, P1 = 1 / PIXS;
  c.imageSmoothingEnabled = false;
  c.translate(1 - px0, 1 - py0); c.scale(PIXS, PIXS);
  // sea: deep far out, turquoise near the coast, with little pixel ripples
  const g = c.createRadialGradient(MW * T / 2, MH * T / 2, 200, MW * T / 2, MH * T / 2, MW * T * .62);
  g.addColorStop(0, '#2ec0d8'); g.addColorStop(.55, '#25a6cf'); g.addColorStop(1, '#1b6fa8'); c.fillStyle = g; c.fillRect(ox - P1 * 2, oy - P1 * 2, CHK + P1 * 4, CHK + P1 * 4);
  c.fillStyle = 'rgba(255,255,255,.18)';
  for (let k = 0; k < 14; k++) { const x = ox + hsh(cx, cy, k + 50) * CHK, y = oy + hsh(cx, cy, k + 90) * CHK; c.fillRect(x, y, P1 * 3, P1); c.fillRect(x + P1 * 3, y - P1, P1 * 2, P1); }
  const tx0 = Math.floor(ox / T) - 3, ty0 = Math.floor(oy / T) - 3, tx1 = Math.ceil((ox + CHK) / T) + 3, ty1 = Math.ceil((oy + CHK) / T) + 3;
  const land = t => t !== 0 && t !== 4;
  const tiles = (pred) => { const o = []; for (let y = ty0; y < ty1; y++) for (let x = tx0; x < tx1; x++) if (pred(M.at(x, y), x, y)) o.push([x * T, y * T, x, y]); return o; };
  const rects = (pts, col, gx, gy, gw, gh) => { c.fillStyle = col; c.beginPath(); for (const [x, y] of pts) c.rect(x - gx, y - gy, T + gx + gw, T + gy + gh); c.fill(); };
  const dot = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x * PIXS) * P1, Math.round(y * PIXS) * P1, w * P1, h * P1); };
  const L = tiles(t => land(t));
  if (L.length) {
    const CL = 16; // cliff height
    rects(L, '#5fd6e4', T, T * .8, T, T * 1.2);              // shallow water
    rects(L, '#8fe6ee', T * .35, T * .3, T * .35, T * .7);
    rects(L, '#f2fdff', P1 * 2, P1 * 2, P1 * 2, CL + P1 * 2); // foam
    rects(L, '#5a2e1a', P1, P1, P1, CL);                      // cliff outline
    rects(L, '#8a4a2a', 0, 0, 0, CL - P1);                    // dirt cliff
    for (const [x, y, tx, ty] of L) if (!land(M.at(tx, ty + 1))) for (let k = 0; k < 5; k++) dot(x + hsh(tx, ty, k) * T, y + T + 2 + hsh(tx, ty, k + 9) * (CL - 6), 2, 1, k % 2 ? '#6a3520' : '#a8603a');
    const SA = tiles(t => t === 1), GR = tiles(t => t === 2 || t === 3 || t === 9);
    rects(SA, th.sand, 0, 0, 0, 0);
    for (const [x, y, tx, ty] of SA) for (let k = 0; k < 2; k++) dot(x + hsh(tx, ty, k) * T, y + hsh(tx, ty, k + 4) * T, 1, 1, shade(th.sand, -.18));
    let ROCK = null;
    if (I.spiral) { // the mountain: mossy shore, then red rock that turns rose and pale towards the misty summit
      const sp = I.spiral, band = (tx, ty) => Math.hypot((tx - sp.cx) / sp.rx, (ty - sp.cy) / sp.ry), cols = [th.grass, '#a9545a', '#c47472', '#ddb0a6'];
      const B = [[], [], [], []]; for (const g of GR) { const r = band(g[2], g[3]) + (hsh(g[2], g[3], 77) - .5) * .02; B[r > .74 ? 0 : r > .48 ? 1 : r > .25 ? 2 : 3].push(g); }
      B.forEach((b, i) => rects(b, cols[i], 0, 0, 0, 0));
      ROCK = new Set(); for (let i = 1; i < 4; i++) for (const g of B[i]) ROCK.add(g[2] + g[3] * MW);
      // lumpy boulders, like stacked red stone
      for (let i = 1; i < 4; i++) { const base = cols[i];
        for (const [x, y, tx, ty] of B[i]) {
          if (hsh(tx, ty, 90) < .3) { const w = 14 + Math.floor(hsh(tx, ty, 91) * 16), h = 10 + Math.floor(hsh(tx, ty, 92) * 10), bx = x + hsh(tx, ty, 93) * (T - w * .5), by = y + hsh(tx, ty, 94) * (T - h * .5), r = P1 * 2;
            const blob = (X, Y, Wd, Hd) => { c.fillRect(X + r, Y, Wd - r * 2, Hd); c.fillRect(X, Y + r, Wd, Hd - r * 2); };
            c.fillStyle = shade(base, -.3); blob(bx - P1, by - P1, w + P1 * 2, h + P1 * 3);
            c.fillStyle = shade(base, .06); blob(bx, by, w, h);
            c.fillStyle = shade(base, .2); blob(bx + P1 * 2, by + P1, w * .55, h * .4);
            c.fillStyle = shade(base, -.12); c.fillRect(bx + r, by + h - P1 * 2, w - r * 2, P1 * 2); }
          if (hsh(tx, ty, 95) < .3) dot(x + hsh(tx, ty, 96) * T, y + hsh(tx, ty, 97) * T, 3, 1, shade(base, -.2));
          if (i === 1 && hsh(tx, ty, 98) < .07) { const mx = x + hsh(tx, ty, 99) * (T - 10), my = y + hsh(tx, ty, 100) * (T - 8); dot(mx, my, 4, 3, '#3a8a3a'); dot(mx + P1 * 2, my - P1, 3, 2, '#5aaa4a'); }
        }
      }
    } else rects(GR, th.grass, 0, 0, 0, 0);
    if (I.inHollow) { // inside Morrow: dark living rock lit by glowing coral
      ROCK = new Set(); const HT = [...GR, ...SA].filter(([, , tx, ty]) => I.inHollow(tx, ty));
      rects(HT, '#4a3446', 0, 0, 0, 0);
      for (const [x, y, tx, ty] of HT) { ROCK.add(tx + ty * MW); if (hsh(tx, ty, 140) < .25) dot(x + hsh(tx, ty, 141) * T, y + hsh(tx, ty, 142) * T, 3, 2, '#5e4258'); if (hsh(tx, ty, 143) < .06) dot(x + hsh(tx, ty, 144) * T, y + hsh(tx, ty, 145) * T, 2, 2, '#7fe0ff'); }
    }
    // darker rim where grass meets sand, like a little ledge
    c.fillStyle = shade(th.grass, -.22);
    for (const [x, y, tx, ty] of GR) { if (M.at(tx, ty + 1) === 1) c.fillRect(x, y + T - P1 * 2, T, P1 * 2); if (M.at(tx - 1, ty) === 1) c.fillRect(x, y, P1, T); if (M.at(tx + 1, ty) === 1) c.fillRect(x + T - P1, y, P1, T); }
    for (const [x, y, tx, ty] of GR) {
      if (ROCK && ROCK.has(tx + ty * MW)) continue;
      if (hsh(tx, ty, 10) < .45) { const w = 4 + Math.floor(hsh(tx, ty, 11) * 5), h = 2 + Math.floor(hsh(tx, ty, 12) * 3); dot(x + hsh(tx, ty, 13) * T * .7, y + hsh(tx, ty, 14) * T * .7, w, h, hsh(tx, ty, 15) < .5 ? th.grass2 : shade(th.grass, .1)); }
      if (hsh(tx, ty, 20) < .5) { const gx = x + hsh(tx, ty, 21) * (T - 8), gy = y + hsh(tx, ty, 22) * (T - 8), d = shade(th.grass, -.28); dot(gx, gy, 1, 2, d); dot(gx + P1 * 2, gy - P1, 1, 3, d); dot(gx + P1 * 4, gy, 1, 2, d); }
    }
    // the Spiral Current
    const CU = tiles(t => t === 5);
    if (CU.length) {
      rects(CU, '#1f6fd0', 0, 0, 0, 0);
      rects(CU.filter(([, , tx, ty]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => M.at(tx + dx, ty + dy) === 5)), '#3a9af0', 0, 0, 0, 0);
      for (const [x, y, tx, ty] of CU) if (hsh(tx, ty, 60) < .45) dot(x + hsh(tx, ty, 61) * T, y + hsh(tx, ty, 62) * T, 3, 1, hsh(tx, ty, 63) < .5 ? '#bfe6ff' : '#ffffff');
      // the channel is cut into the rock: a sheer wall where land sits above the water, thin dark rims on the sides
      for (const [x, y, tx, ty] of CU) {
        const up = M.at(tx, ty - 1), wall = up !== 5 && up !== 0;
        if (wall) { c.fillStyle = '#5a2228'; c.fillRect(x, y, T, 12); c.fillStyle = '#8a3a40'; c.fillRect(x, y, T, 10); c.fillStyle = '#6a2a30'; for (let k = 2; k < T; k += 5) c.fillRect(x + k + Math.floor(hsh(tx, ty, k) * 2), y, P1, 10); c.fillStyle = '#e8f6ff'; c.fillRect(x, y + 12, T, P1); }
        if (M.at(tx - 1, ty) !== 5 && M.at(tx - 1, ty) !== 0) { c.fillStyle = '#5a2228'; c.fillRect(x, y, P1 * 2, T); }
        if (M.at(tx + 1, ty) !== 5 && M.at(tx + 1, ty) !== 0) { c.fillStyle = '#5a2228'; c.fillRect(x + T - P1 * 2, y, P1 * 2, T); }
      }
    }
    // paths: flat stepping stones
    const PA = tiles(t => t === 3);
    rects(PA, shade(th.grass, -.08), 0, 0, 0, 0);
    for (const [x, y, tx, ty] of PA) for (let k = 0; k < 2; k++) {
      const sx = x + 3 + (k ? T / 2 : 0) + hsh(tx, ty, 30 + k) * 4, sy = y + 4 + hsh(tx, ty, 32 + k) * (T - 18), w = 11 + hsh(tx, ty, 34 + k) * 3, h = 8 + hsh(tx, ty, 36 + k) * 4;
      c.fillStyle = shade(th.path, -.35); c.fillRect(sx - P1, sy - P1, w + P1 * 2, h + P1 * 2);
      c.fillStyle = th.path; c.fillRect(sx, sy, w, h);
      c.fillStyle = shade(th.path, .18); c.fillRect(sx, sy, w, P1);
    }
    for (const [x, y, tx, ty] of PA) if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => M.at(tx + dx, ty + dy) === 5)) {
      const vert = M.at(tx - 1, ty) === 5 || M.at(tx + 1, ty) === 5;
      c.fillStyle = '#5a3418'; c.fillRect(x - P1, y - P1, T + P1 * 2, T + P1 * 2); c.fillStyle = '#9a6a3a'; c.fillRect(x, y, T, T);
      c.fillStyle = '#6b3f1f'; for (let k = 6; k < T; k += 8) vert ? c.fillRect(x, y + k, T, P1) : c.fillRect(x + k, y, P1, T);
    }
  }
  const near = (x, y, w, h, m) => x + w > ox - m && x < ox + CHK + m && y + h > oy - m && y < oy + CHK + m;
  const d = I.dock;
  if (near(d.x * T, d.y0 * T, 2 * T, (d.y1 - d.y0 + 6) * T, 200)) {
    oline(c, 1.6);
    c.fillStyle = '#5a3418'; for (let y = d.y0; y <= d.y1; y += 2) { c.fillRect(d.x * T + 2, y * T + 20, 6, 18); c.fillRect((d.x + 2) * T - 8, y * T + 20, 6, 18); }
    c.fillStyle = '#9a6a3a'; c.fillRect(d.x * T, d.y0 * T, 2 * T, (d.y1 - d.y0 + 1) * T); c.strokeRect(d.x * T, d.y0 * T, 2 * T, (d.y1 - d.y0 + 1) * T);
    c.strokeStyle = '#6b3f1f'; c.lineWidth = 1.2; for (let y = d.y0 * T + 8; y < (d.y1 + 1) * T; y += 8) { c.beginPath(); c.moveTo(d.x * T, y); c.lineTo((d.x + 2) * T, y); c.stroke(); }
    drawShip(c, (d.x + 1) * T, (d.y1 + 3.6) * T, 1.1);
  }
  for (const b of I.bld) if (near(b.x * T, b.y * T, b.w * T, b.h * T, b.k === 'whale' ? 420 : 90)) drawBuilding(c, b, th);
  const ds = []; for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) { const a = I.decoB.get(x + ',' + y); if (a) for (const dd of a) if (near(dd.x * T, dd.y * T, T, T, 110)) ds.push(dd); }
  rockRed = !!I.spiral; ds.sort((a, b) => a.y - b.y || a.x - b.x).forEach(dd => drawTree(c, dd, dd.x * T, dd.y * T)); rockRed = false;
  if (I.chest && near(I.chest[0] * T - 20, I.chest[1] * T - 16, 40, 26, 10)) { const [ccx, ccy] = I.chest; oline(c, 1.8); c.beginPath(); c.roundRect(ccx * T - 20, ccy * T - 16, 40, 26, [8, 8, 2, 2]); c.fillStyle = '#7a4a22'; c.fill(); c.stroke(); c.fillStyle = '#f2b632'; c.fillRect(ccx * T - 20, ccy * T - 7, 40, 4); c.strokeRect(ccx * T - 20, ccy * T - 7, 40, 4); c.beginPath(); c.roundRect(ccx * T - 4, ccy * T - 11, 8, 10, 2); c.fill(); c.stroke(); }
  I.chunks.set(key, cv);
  while (I.chunks.size > CHK_MAX) I.chunks.delete(I.chunks.keys().next().value);
  return cv;
}
// small overview map of the island (one pixel per two tiles)
function islandMini(I){
  if (I.mini) return I.mini;
  const th = THEMES[I.theme], cv = document.createElement('canvas'); cv.width = MW / 2; cv.height = MH / 2;
  const c = cv.getContext('2d'), img = c.createImageData(cv.width, cv.height), col = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const C = {0:[20, 90, 140], 5:[58, 154, 240], 1:col(th.sand), 2:col(th.grass), 3:col(th.path), 4:[150, 100, 60], 9:col(th.grass).map(v => v * .65)};
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const t = I.map.at(x * 2, y * 2); let cc = C[t] || C[2]; if (I.spiral && (t === 2 || t === 9)) { const r = Math.hypot((x * 2 - I.spiral.cx) / I.spiral.rx, (y * 2 - I.spiral.cy) / I.spiral.ry); if (r < .74) cc = col(r > .48 ? '#a9545a' : r > .25 ? '#c47472' : '#ddb0a6').map(v => t === 9 ? v * .75 : v); } const o = (y * cv.width + x) * 4; img.data[o] = cc[0]; img.data[o + 1] = cc[1]; img.data[o + 2] = cc[2]; img.data[o + 3] = 255; }
  c.putImageData(img, 0, 0);
  c.fillStyle = '#6b3f1f'; for (const b of I.bld) c.fillRect(b.x / 2, b.y / 2, Math.max(2, b.w / 2), Math.max(2, b.h / 2));
  return (I.mini = cv);
}

ISLANDS.forEach((I, i) => { scaleIsland(I, i); I.map = buildIsland(I); });

// ---------------------------------------------------------------- state
const S = {
  me:{id:'', name:'', char:'rio', isl:0, x:0, y:0, dir:0, moving:false, vote:null, msg:'', msgT:0, n:0, done:false, boulders:[], cust:{bg:'',st:'',pw:'',rl:'Capitano',rl2:'',dr:'',fruit:'',fc:''}, lk:cleanLook({}), pc:{}, comps:[], cid:''},
  prog:null,           // personal progress
  peers:new Map(),     // id -> state
  started:false, code:'', dialog:null, sailing:null, target:null, keys:{}, near:null,
  boulders:{},         // isl -> true when opened (local + merged)
  push:0, endShown:false,
};
const saveKey = () => 'mds:prog:' + S.me.cid + ':' + S.me.char;
function loadProg(){
  let p = null; try { p = JSON.parse(localStorage.getItem(saveKey())); } catch (e) {}
  S.prog = p && p.v === 1 ? p : {v:1, intro:false, q:[0, 0, 0], done:false};
}
function saveProg(){ try { localStorage.setItem(saveKey(), JSON.stringify(S.prog)); } catch (e) {} }
const piecesOf = p => p.q.filter(v => v === 3).length;

// ---------------------------------------------------------------- networking
// Everyone publishes their own state to a public MQTT broker (over secure WebSocket),
// under a topic named after the room code, and listens to everyone else's.
// Three brokers are used at the same time, so the game keeps going if one is down.
// ?local uses BroadcastChannel instead, to test several tabs on one machine.
const PREFIX = 'maresogni26';
const BROKERS = [{url:'wss://public.cloud.shiftr.io', username:'public', password:'public'}, {url:'wss://broker.hivemq.com:8884/mqtt'}, {url:'wss://broker.emqx.io:8084/mqtt'}];
const Net = {
  clients:[], last:new Map(), bc:null, base:'', lastSent:'', lastSentT:0,
  start(mode, code){ return new URLSearchParams(location.search).has('local') ? this.startLocal(code) : this.startMqtt(mode, code); },
  hear(id, s){ if (id === this.myId) return; if (!s) { S.peers.delete(id); this.last.delete(id); return; } S.peers.set(id, sanitize(s)); this.last.set(id, performance.now()); },
  startLocal(code){
    this.bc = new BroadcastChannel(PREFIX + code); this.myId = 'L' + Math.random().toString(36).slice(2, 8);
    this.bc.onmessage = e => { const m = e.data; if (m && m.id && m.s) this.hear(m.id, m.s); };
    return Promise.resolve(this.myId);
  },
  startMqtt(mode, code){
    return new Promise((res, rej) => {
      if (typeof mqtt === 'undefined') return rej(new Error('Libreria di rete non caricata. Ricarica la pagina.'));
      this.myId = Math.random().toString(36).slice(2, 10);
      this.base = PREFIX + '/' + code + '/';
      let ok = false;
      for (const {url, ...auth} of BROKERS) {
        let c;
        try {
          c = mqtt.connect(url, {...auth, clientId:'mds_' + this.myId + '_' + this.clients.length, clean:true, connectTimeout:8000, reconnectPeriod:3000, keepalive:30,
            will:{topic:this.base + this.myId, payload:'', qos:0, retain:false}});
        } catch (e) { continue; }
        this.clients.push(c);
        c.on('connect', () => { c.subscribe(this.base + '+'); if (!ok) { ok = true; res(this.myId); } });
        c.on('message', (topic, buf) => {
          const id = topic.slice(this.base.length); if (!id || id.length > 20) return;
          if (!buf.length) { this.hear(id, null); return; }
          let s; try { s = JSON.parse(new TextDecoder().decode(buf)); } catch (e) { return; }
          if (s && typeof s === 'object') this.hear(id, s);
        });
        c.on('error', () => {});
      }
      setTimeout(() => { if (!ok) { this.stop(); rej(new Error('Non riesco a raggiungere il server del gioco. Controlla la connessione e riprova.')); } }, 12000);
    });
  },
  stop(){ for (const c of this.clients) try { c.end(true); } catch (e) {} this.clients = []; },
  send(st){
    if (this.bc) this.bc.postMessage({id:this.myId, s:st});
    else {
      // send when something changed, and at least once a second as a heartbeat
      const j = JSON.stringify(st), now = performance.now();
      if (j !== this.lastSent || now - this.lastSentT > 1000) {
        this.lastSent = j; this.lastSentT = now;
        for (const c of this.clients) if (c.connected) c.publish(this.base + this.myId, j, {qos:0});
      }
    }
    const now = performance.now();
    for (const [k, t] of this.last) if (now - t > 6000) { this.last.delete(k); S.peers.delete(k); }
  },
};
addEventListener('pagehide', () => { for (const c of Net.clients) try { c.publish(Net.base + Net.myId, '', {qos:0}); } catch (e) {} });
function sanitize(s){
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const num = v => Number.isFinite(v) ? v : 0;
  const pcs = s.pc && typeof s.pc === 'object' ? s.pc : {}, stt = {};
  for (const [k] of CR.STATS) stt[k] = clamp(num(pcs.st && pcs.st[k]) | 0, 0, 100);
  return {name:str(s.name, 60) || 'Pirata', char:CH[s.char] ? s.char : 'rio', isl:clamp(num(s.isl) | 0, 0, ISLANDS.length - 1), x:num(s.x), y:num(s.y), dir:num(s.dir) | 0,
    moving:!!s.moving, vote:(s.vote === null || s.vote === undefined) ? null : clamp(num(s.vote) | 0, 0, ISLANDS.length - 1), msg:str(s.msg, 80), msgT:num(s.msgT), n:clamp(num(s.n) | 0, 0, 3), done:!!s.done,
    pw:PW[s.pw] ? s.pw : '', fruit:FRUIT[s.fruit] || s.fruit === 'custom' ? s.fruit : '', fc:HEX.test(s.fc) ? s.fc : '', rl:str(s.rl, 20), rl2:str(s.rl2, 20),
    pc:{fn:str(pcs.fn, 60), ep:str(pcs.ep, 45), age:clamp(num(pcs.age) | 0, 0, 120), clan:str(pcs.clan, 90), race:str(pcs.race, 80), move:str(pcs.move, 40), roles:str(pcs.roles, 50), style:str(pcs.style, 50), wp:str(pcs.wp, 200), fruit:str(pcs.fruit, 220), type:str(pcs.type, 20), hp:num(pcs.hp) | 0, st:stt},
    bt:clamp(num(s.bt), 0, 1e9), hp:clamp(num(s.hp), 0, 9999), mhp:clamp(num(s.mhp), 0, 9999), dead:!!s.dead,
    ac:Array.isArray(s.ac) && (s.ac.length === 3 || s.ac.length === 4) ? s.ac.map(v => num(v) | 0) : null,
    hits:Array.isArray(s.hits) ? s.hits.slice(-16).filter(h => Array.isArray(h) && h.length === 4).map(h => [num(h[0]) | 0, num(h[1]) | 0, clamp(num(h[2]), 0, 400), h[3] ? 1 : 0]) : [],
    en:s.en && typeof s.en === 'object' && Array.isArray(s.en.e) ? {i:clamp(num(s.en.i) | 0, 0, ISLANDS.length - 1), d:Array.isArray(s.en.d) ? s.en.d.slice(0, 600).map(v => num(v)) : [], e:s.en.e.slice(0, 100).filter(Array.isArray).map(a => a.slice(0, 11).map(v => num(v))), p:Array.isArray(s.en.p) ? s.en.p.slice(0, 60).filter(Array.isArray).map(a => a.slice(0, 7).map(v => num(v))) : []} : null,
    comps:Array.isArray(s.comps) ? s.comps.slice(0, 3).map(c => ({n:str(c && c.n, 30), lk:cleanLook(c && c.lk), f:c && FRUIT[c.f] ? c.f : '', fc:c && HEX.test(c.fc) ? c.fc : ''})) : [], bg:str(s.bg, 90), st:str(s.st, 40), dr:str(s.dr, 70), lk:cleanLook(s.lk), boulders:Array.isArray(s.boulders) ? s.boulders.filter(b => Number.isInteger(b) && b >= 0 && b < 5).slice(0, 5) : [], intro:!!s.intro};
}
function myState(){
  const m = S.me;
  return {name:m.name, char:m.char, isl:S.sailing ? -1 : m.isl, x:Math.round(m.x), y:Math.round(m.y), dir:m.dir, moving:m.moving, vote:m.vote,
    msg:m.msg, msgT:m.msgT, n:piecesOf(S.prog), done:S.prog.done, boulders:Object.keys(S.boulders).map(Number), intro:S.prog.intro, pw:m.cust.pw, fruit:m.cust.fruit, fc:m.cust.fc, rl:m.cust.rl, rl2:m.cust.rl2, bg:m.cust.bg, st:m.cust.st, dr:m.cust.dr, lk:m.lk, pc:m.pc, comps:m.comps, hp:Math.max(0, Math.round(CB.hp)), mhp:cstats().mhp, dead:CB.dead > 0, ac:CB.ac, hits:CB.hitsOut, en:simPacket(), bt:S.prog.bounty || 0};
}
// msgT is sent as "age-adjusted": we send msg with a counter so receivers time it locally
const bubbleSeen = new Map(); // id -> {msg, t}
function bubbleFor(id, st){
  let b = bubbleSeen.get(id);
  if (!st.msg) return null;
  if (!b || b.msg !== st.msg || b.k !== st.msgT) { b = {msg:st.msg, k:st.msgT, t:performance.now()}; bubbleSeen.set(id, b); }
  return performance.now() - b.t < 6000 ? b.msg : null;
}

// ---------------------------------------------------------------- UI helpers
let toastT = 0;
function toast(t){ const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); }

function say(lines, after){
  S.dialog = {lines, i:0, after}; showLine();
}
function showLine(){
  const d = S.dialog, L = d.lines[d.i];
  $('dlg').classList.remove('hide');
  $('dlgn').textContent = L.who; $('dlgt').textContent = L.text;
  portrait($('dlgc'), L.look);
}
function nextLine(){
  const d = S.dialog; if (!d) return;
  if (++d.i >= d.lines.length) { S.dialog = null; $('dlg').classList.add('hide'); d.after && d.after(); }
  else showLine();
}
$('dlg').addEventListener('click', nextLine);

// ---------------------------------------------------------------- title screen (pirate creator)
// A roster of characters is kept in this browser. One is played by you, the "PNG" ones follow you as crewmates.
const C = S.me.cust;
const rnd = a => a[Math.floor(Math.random() * a.length)];
const uid = () => Math.random().toString(36).slice(2, 9);
function newChar(){
  return {id:uid(), name:'', sn:'', ep:'', age:18, ctrl:'player', sex:'m', clan:null, rolls:3, race:'umano', sky:'', sub:'', rl1:'Capitano', rl2:'', style:'spada', blades:1, wp:['', '', ''],
    pts:{str:5, spd:5, vit:5, end:5, tec:5, wil:5}, fruit:'', cf:{n:'', c:'ignoto', d:''}, dream:'rio', dr:'', bgSel:OPT.bg[0], bgx:'',
    lk:cleanLook({})};
}
let roster = [], cur = null;
function loadRoster(){
  try { const r = JSON.parse(localStorage.getItem('mds:roster')); if (Array.isArray(r) && r.length) roster = r.map(c => ({...newChar(), ...c, lk:cleanLook(c.lk), pts:{...newChar().pts, ...(c.pts || {})}})); } catch (e) {}
  if (!roster.length) { roster = [newChar()]; randomChar(roster[0], true); }
  let sel = null; try { sel = localStorage.getItem('mds:sel'); } catch (e) {}
  cur = roster.find(c => c.id === sel) || roster[0];
}
function saveRoster(){ try { localStorage.setItem('mds:roster', JSON.stringify(roster)); localStorage.setItem('mds:sel', cur.id); } catch (e) {} }
const spent = ch => CR.STATS.reduce((s, [k]) => s + (ch.pts[k] - 5), 0);
const clanTier = ch => ch.clan && CR.CLAN_TIERS.find(t => t[0] === ch.clan.t);
function fullName(ch){
  let n = (ch.race === 'automa' ? 'A-' : '') + (ch.name || 'Senza nome');
  if (ch.clan && ch.clan.i) n = (ch.sn ? ch.sn + ' ' : '') + ch.clan.i + '. ' + n;
  else if (ch.clan && ch.clan.h) n = n + ' ' + ch.clan.h;
  return n;
}
function fruitInfo(ch){
  if (ch.fruit === 'custom') return {n:ch.cf.n || 'Frutto misterioso', c:FCLS[ch.cf.c] || 'Non deciso', d:ch.cf.d || '', col:'#d6408a'};
  const f = FRUIT[ch.fruit]; return f ? {n:f[1], c:FCLS[f[2]], d:f[3], col:f[4]} : null;
}
function rollClan(ch){
  if (ch.rolls <= 0) return;
  let x = Math.random() * 100, tier = CR.CLAN_TIERS[CR.CLAN_TIERS.length - 1];
  for (const t of CR.CLAN_TIERS) { if (x < t[2]) { tier = t; break; } x -= t[2]; }
  const cl = rnd(tier[4]), c = {t:tier[0], n:cl.n};
  if (cl.initial) c.i = cl.initial;
  if (cl.houses) c.h = rnd(cl.houses) + ' ' + 'ABCDEFGHILMNOPRSTV'[Math.floor(Math.random() * 18)] + '.';
  ch.clan = tier[0] === 'com' ? {t:'com', n:'Nessun clan'} : c; ch.rolls--;
}
function randomStats(ch){
  for (const [k] of CR.STATS) ch.pts[k] = 5;
  const keys = CR.STATS.map(s => s[0]);
  for (let i = 0; i < 30; i++) ch.pts[rnd(keys)]++;
}
function randomChar(ch, keepName){
  ch.lk = cleanLook({sk:rnd(OPT.sk.slice(0, 6)), hc:rnd(OPT.hc), hs:rnd(ids(OPT.hs)), ht:rnd(ids(OPT.ht)), hk:rnd(OPT.hk), sh:rnd(OPT.sh), pa:rnd(OPT.pa), ex:Math.random() < .5 ? 'none' : rnd(ids(OPT.ex)), size:rnd(ids(OPT.size))});
  ch.sex = rnd(['m', 'f']); ch.race = Math.random() < .4 ? 'umano' : rnd(CR.RACES).at(0); ch.sky = ch.race === 'cielo' ? rnd(RACE.cielo[5]) : '';
  ch.sub = Math.random() < .7 ? '' : rnd(subsFor(ch.race).map(s => s[0]).concat(['']));
  ch.rl1 = rnd(CR.ROLES); ch.rl2 = Math.random() < .5 ? '' : rnd(CR.ROLES.filter(r => r !== ch.rl1));
  ch.style = rnd(CR.STYLES)[0]; ch.blades = ch.style === 'spada' ? 1 + Math.floor(Math.random() * 3) : 1;
  const kind = ch.style === 'spada' ? 'blade' : ch.style === 'mira' ? 'gun' : rnd(['', 'other', 'blade']);
  ch.wp = [0, 1, 2].map(i => i < (ch.style === 'spada' ? ch.blades : 1) && kind ? rnd(CR.WEAPONS.filter(w => w.k === kind)).id : '');
  randomStats(ch); ch.fruit = Math.random() < .25 ? '' : rnd(CR.FRUITS)[0];
  ch.dream = rnd(DREAMS)[0]; ch.bgSel = rnd(OPT.bg); ch.age = 16 + Math.floor(Math.random() * 30);
  if (!keepName) { ch.ep = ''; }
}
const subsFor = race => race === 'automa' ? [] : CR.SUBRACES.filter(s => !s[5].includes(race));

// --- build the static controls
function chipsHTML(list){ return list.map(([v, t]) => `<button type="button" data-v="${esc(v)}">${esc(t)}</button>`).join(''); }
function cardsHTML(list){ return list.map(([v, t, d]) => `<button type="button" data-v="${esc(v)}">${esc(t)}<small>${esc(d)}</small></button>`).join(''); }
const pm = (a, b) => `+${STAT[a]} · −${STAT[b]}`;
for (const k of ['sk','hc','hk','sh','pa']) $('o-' + k).innerHTML = OPT[k].map(v => `<button type="button" style="background:${v}" data-v="${v}" aria-label="${v}"></button>`).join('');
for (const k of ['hs','ht','ex','size']) $('o-' + k).innerHTML = chipsHTML(OPT[k]);
$('o-sex').innerHTML = chipsHTML(OPT.sex);
$('o-race').innerHTML = cardsHTML(CR.RACES.map(r => [r[0], r[1], pm(r[2], r[3]) + '. ' + r[4]]));
$('o-sky').innerHTML = chipsHTML(RACE.cielo[5].map(x => [x, x]));
$('o-style').innerHTML = cardsHTML(CR.STYLES);
$('o-blades').innerHTML = chipsHTML(CR.BLADES);
$('o-dream').innerHTML = cardsHTML(DREAMS.map(([id, t, p]) => [id, t, 'Cerchi: ' + p]));
$('o-fcls').innerHTML = chipsHTML([['all', 'Tutti'], ...CR.FRUIT_CLASSES.filter(c => c[0] !== 'ignoto'), ['custom', 'Inventa il tuo'], ['none', 'Nessun frutto']]);
$('o-cfc').innerHTML = chipsHTML(CR.FRUIT_CLASSES);
$('bg').innerHTML = OPT.bg.map(v => `<option>${esc(v)}</option>`).join('');
$('rl').innerHTML = CR.ROLES.map(v => `<option>${esc(v)}</option>`).join('');
$('rl2').innerHTML = '<option value="">Nessuno</option>' + CR.ROLES.map(v => `<option>${esc(v)}</option>`).join('');
$('statrows').innerHTML = CR.STATS.map(([k, n]) => `<div class="srow" data-k="${k}"><b>${n}</b><button type="button" class="alt" data-d="-1" aria-label="meno ${n}">−</button><div class="bar"><i></i></div><button type="button" data-d="1" aria-label="più ${n}">+</button><span class="val"></span></div>`).join('');
const wopt = kind => '<option value="">Disarmato</option>' + ['blade', 'gun', 'other'].map(k => `<optgroup label="${{blade:'Lame', gun:'Armi da fuoco', other:'Altro'}[k]}">` +
  CR.WEAPONS.filter(w => w.k === k && (!kind || kind === k)).map(w => `<option value="${w.id}">${esc(w.n)} ${'★'.repeat(w.s)}</option>`).join('') + '</optgroup>').join('');
let fcls = 'all';

// --- events
const onPick = (id, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) { fn(b.dataset.v); syncMaker(); } });
for (const k of ['sk','hc','hk','sh','pa','hs','ht','ex','size']) onPick('o-' + k, v => { cur.lk[k] = v; });
onPick('o-sex', v => { cur.sex = v; });
onPick('o-ctrl', v => { cur.ctrl = v; });
onPick('o-race', v => { cur.race = v; if (v === 'cielo' && !cur.sky) cur.sky = RACE.cielo[5][0]; if (!subsFor(v).some(s => s[0] === cur.sub)) cur.sub = ''; });
onPick('o-sky', v => { cur.sky = v; });
onPick('o-sub', v => { cur.sub = v === 'none' ? '' : v; });
onPick('o-style', v => { cur.style = v; if (v !== 'spada') cur.blades = 1; });
onPick('o-blades', v => { cur.blades = +v; });
onPick('o-dream', v => { cur.dream = v; });
onPick('o-fcls', v => { if (v === 'none') { cur.fruit = ''; fcls = 'all'; } else if (v === 'custom') { cur.fruit = 'custom'; fcls = 'custom'; } else fcls = v; });
onPick('o-fruit', v => { cur.fruit = v; });
onPick('o-cfc', v => { cur.cf.c = v; });
$('roster').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) { cur = roster.find(c => c.id === b.dataset.v) || cur; fillInputs(); syncMaker(); } });
$('newch').addEventListener('click', () => { if (roster.length >= 6) { toast('Massimo 6 personaggi.'); return; } const c = newChar(); randomChar(c); c.ctrl = roster.some(r => r.ctrl === 'player') ? 'npc' : 'player'; roster.push(c); cur = c; fillInputs(); syncMaker(); });
$('delch').addEventListener('click', () => { if (roster.length < 2) { toast('Ti serve almeno un personaggio.'); return; } roster = roster.filter(c => c !== cur); cur = roster[0]; fillInputs(); syncMaker(); });
$('roll').addEventListener('click', () => { rollClan(cur); syncMaker(); const t = clanTier(cur); if (t) toast(t[1] + ': ' + cur.clan.n + '!'); });
$('statrows').addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (!b) return; const k = b.closest('.srow').dataset.k, d = +b.dataset.d;
  if (d > 0 && spent(cur) >= 30) return; if (d < 0 && cur.pts[k] <= 5) return; cur.pts[k] = clamp(cur.pts[k] + d, 5, 100); syncMaker(); });
$('randstats').addEventListener('click', () => { randomStats(cur); syncMaker(); });
$('rand').addEventListener('click', () => { randomChar(cur); fillInputs(); syncMaker(); });
$('tabs').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (!b) return;
  $('tabs').querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b)); document.querySelectorAll('.tab').forEach(f => f.classList.toggle('hide', f.id !== b.dataset.t)); });
$('wslots').addEventListener('change', e => { const s = e.target.closest('select[data-i]'); if (s) { cur.wp[+s.dataset.i] = s.value; syncMaker(); } });
for (const id of ['nm','sn','ep','age','bg','bgx','dr','rl','rl2','cfn','cfd']) $(id).addEventListener('input', () => { readInputs(); syncMaker(); });
function fillInputs(){
  $('nm').value = cur.name; $('sn').value = cur.sn; $('ep').value = cur.ep; $('age').value = cur.age; $('bg').value = cur.bgSel; $('bgx').value = cur.bgx; $('dr').value = cur.dr;
  $('rl').value = cur.rl1; $('rl2').value = cur.rl2; $('cfn').value = cur.cf.n; $('cfd').value = cur.cf.d;
  fcls = cur.fruit === 'custom' ? 'custom' : 'all';
}
function readInputs(){
  cur.name = $('nm').value.slice(0, 45); cur.sn = $('sn').value.slice(0, 30); cur.ep = $('ep').value.slice(0, 45);
  cur.age = clamp(parseInt($('age').value, 10) || 1, 1, 120); cur.bgSel = $('bg').value; cur.bgx = $('bgx').value.slice(0, 90); cur.dr = $('dr').value.slice(0, 70);
  cur.rl1 = $('rl').value; cur.rl2 = $('rl2').value; cur.cf.n = $('cfn').value.slice(0, 40); cur.cf.d = $('cfd').value.slice(0, 120);
}
const press = (id, v) => $(id).querySelectorAll('button[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v)));
// the look actually drawn for a character (weapons, blades and fruit colour come from the other tabs)
function charLook(ch){
  const w0 = WPN[ch.wp[0]], fi = fruitInfo(ch);
  return cleanLook({...ch.lk, race:ch.race, sub:ch.sub, sex:ch.sex, wk:w0 ? w0.k : '', ws:w0 ? w0.s : 0, bl:ch.style === 'spada' ? ch.wp.filter(w => w && WPN[w].k === 'blade').length : 0, fc:fi ? fi.col : ''});
}
function syncMaker(){
  const ch = cur;
  $('roster').innerHTML = roster.map(c => `<button type="button" data-v="${c.id}" aria-pressed="${c === cur}">${esc(c.name || 'Senza nome')} · ${c.ctrl === 'player' ? 'tu' : 'PNG'}</button>`).join('');
  for (const k of ['sk','hc','hk','sh','pa','hs','ht','ex','size']) press('o-' + k, ch.lk[k]);
  press('o-sex', ch.sex); press('o-ctrl', ch.ctrl); press('o-race', ch.race); press('o-sky', ch.sky); press('o-style', ch.style); press('o-blades', ch.blades); press('o-dream', ch.dream);
  $('ctrlhint').textContent = ch.ctrl === 'player' ? 'Questo è il pirata che usi tu quando entri in una stanza.' : 'Questo compagno ti seguirà durante l\'avventura (massimo 3 compagni).';
  // clan
  const t = clanTier(ch);
  $('clanbox').style.borderColor = t ? t[3] : '#8a8a8a';
  $('clanbox').innerHTML = t ? `<b style="color:${t[3]}">${esc(t[1])}</b> · ${esc(ch.clan.n)}${ch.clan.h ? ' (' + esc(ch.clan.h) + ')' : ''}<br>${esc((t[4].find(c => c.n === ch.clan.n) || {d:''}).d)}` : 'Nessun tiro ancora.';
  $('roll').textContent = '🎲 Tira (' + ch.rolls + ')'; $('roll').disabled = ch.rolls <= 0;
  $('snwrap').classList.toggle('hide', !(ch.clan && ch.clan.i)); if (ch.clan && ch.clan.i) $('sninit').textContent = ch.clan.i;
  // race
  $('skywrap').classList.toggle('hide', ch.race !== 'cielo');
  const subs = subsFor(ch.race);
  $('o-sub').innerHTML = cardsHTML([['none', 'Nessuna', ch.race === 'automa' ? 'Gli Automi non possono avere sotto-razze.' : 'Solo la tua razza.'], ...subs.map(s => [s[0], s[1], pm(s[2], s[3]) + ' (+5/−3). Mossa: ' + s[4]])]);
  press('o-sub', ch.sub || 'none');
  // role & style
  $('rlhint').textContent = ROLE_HINT[ch.rl1] || ROLE_HINT[ch.rl2] || '';
  $('bladewrap').classList.toggle('hide', ch.style !== 'spada');
  const nslots = ch.style === 'spada' ? ch.blades : 1, kind = ch.style === 'spada' ? 'blade' : '';
  if ($('wslots').dataset.sig !== nslots + kind) {
    $('wslots').dataset.sig = nslots + kind;
    $('wslots').innerHTML = [...Array(nslots)].map((_, i) => `<div class="wslot"><label>${nslots > 1 ? 'Lama ' + (i + 1) : 'Arma'}</label><select data-i="${i}">${wopt(kind)}</select></div>`).join('');
  }
  for (let i = 0; i < 3; i++) { if (i >= nslots || (kind && ch.wp[i] && WPN[ch.wp[i]].k !== kind)) ch.wp[i] = ''; const s = $('wslots').querySelector(`select[data-i="${i}"]`); if (s) s.value = ch.wp[i]; }
  // stats
  const st = finalStats(ch), left = 30 - spent(ch);
  $('ptsleft').textContent = left;
  $('statrows').querySelectorAll('.srow').forEach(r => { const k = r.dataset.k, mod = st[k] - (5 + ch.pts[k] - 5) - 0;
    r.querySelector('.bar i').style.width = st[k] + '%'; r.querySelector('.val').textContent = st[k] + (st[k] !== ch.pts[k] ? ' (' + (st[k] > ch.pts[k] ? '+' : '') + (st[k] - ch.pts[k]) + ')' : ''); });
  // fruit
  press('o-fcls', ch.fruit === '' && fcls === 'all' ? 'none' : fcls);
  $('customfruit').classList.toggle('hide', ch.fruit !== 'custom');
  const flist = CR.FRUITS.filter(f => fcls === 'all' || f[2] === fcls);
  $('o-fruit').innerHTML = fcls === 'custom' ? '' : cardsHTML(flist.map(f => [f[0], f[1] + (PW[f[0]] ? ' ✦' : ''), FCLS[f[2]] + '. ' + f[3]]));
  press('o-fruit', ch.fruit); press('o-cfc', ch.cf.c);
  // preview
  const d = derived(st), fi = fruitInfo(ch), r = RACE[ch.race];
  $('prevname').textContent = fullName(ch);
  $('prevep').textContent = ch.ep ? '"' + ch.ep + '"' : '';
  $('previnfo').textContent = [r[1] + (ch.sky ? ' (' + ch.sky + ')' : '') + (ch.sub ? ' · ' + SUB[ch.sub][1] : ''), ch.age + ' anni', ch.rl1 + (ch.rl2 ? ' / ' + ch.rl2 : ''), STYLE[ch.style][1] + (ch.style === 'spada' ? ' a ' + ch.blades + (ch.blades > 1 ? ' lame' : ' lama') : ''), fi ? fi.n : 'Nessun frutto'].join(' · ');
  drawHex(st);
  $('derived').innerHTML = `<div>Tipo<b>${esc(d.type)}</b></div><div>PV<b>${d.hp}</b></div><div>Potere fisico<b>${d.pow}</b></div><div>Resistenza<b>${d.res}</b></div><div>Iniziativa<b>${d.ini}</b></div>`;
  saveRoster();
}
function drawHex(st){
  const cv = $('hexc'), c = cv.getContext('2d'), cx = 120, cy = 108, R = 72, keys = CR.STATS;
  c.clearRect(0, 0, cv.width, cv.height);
  const pt = (i, r) => [cx + Math.sin(i / 6 * Math.PI * 2) * r, cy - Math.cos(i / 6 * Math.PI * 2) * r];
  c.strokeStyle = 'rgba(107,63,31,.35)'; c.lineWidth = 1;
  for (const f of [.25, .5, .75, 1]) { c.beginPath(); keys.forEach((_, i) => c.lineTo(...pt(i, R * f))); c.closePath(); c.stroke(); }
  const max = Math.max(40, ...Object.values(st));
  c.fillStyle = 'rgba(214,64,43,.45)'; c.strokeStyle = '#d6402b'; c.lineWidth = 2; c.beginPath(); keys.forEach(([k], i) => c.lineTo(...pt(i, R * st[k] / max))); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#2a1a0c'; c.font = '16px VT323, monospace'; c.textAlign = 'center';
  keys.forEach(([k, n], i) => { const [x, y] = pt(i, R + 16); c.fillText(n + ' ' + st[k], x, y + 4); });
}
function drawPreview(t){
  if ($('title').classList.contains('hide')) return;
  const cv = $('prevc'), c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
  const dir = [0, 1, 2, -1][Math.floor(t / 1600) % 4], lk = charLook(cur), fi = fruitInfo(cur);
  const sc = lk.race === 'gigante' ? 3.2 : 4;
  drawAura(c, cv.width / 2, cv.height - 20, cur.fruit, t, 3.4, true, fi && fi.col);
  drawPirate(c, cv.width / 2, cv.height - 20, toLook(lk), dir, t / 120, sc);
  requestAnimationFrame(drawPreview);
}
// what other players see on your pirate card (all plain text)
function pirateCard(ch){
  const st = finalStats(ch), d = derived(st), fi = fruitInfo(ch), t = clanTier(ch);
  return {fn:fullName(ch).slice(0, 60), ep:ch.ep, age:ch.age, clan:t && ch.clan.t !== 'com' ? t[1] + ': ' + ch.clan.n + (ch.clan.h ? ' (' + ch.clan.h + ')' : '') : '',
    race:RACE[ch.race][1] + (ch.sky ? ' (' + ch.sky + ')' : '') + (ch.sub ? ', ' + SUB[ch.sub][1] : ''), move:ch.sub ? SUB[ch.sub][4] : '',
    roles:ch.rl1 + (ch.rl2 ? ' / ' + ch.rl2 : ''), style:STYLE[ch.style][1] + (ch.style === 'spada' ? ' (' + ch.blades + ')' : ''),
    wp:ch.wp.filter(Boolean).map(w => WPN[w].n + ' ' + '★'.repeat(WPN[w].s)).join(', '), fruit:fi ? fi.n + ' (' + fi.c + ')' + (fi.d ? ': ' + fi.d : '') : '',
    st, type:d.type, hp:d.hp};
}
loadRoster(); fillInputs(); syncMaker(); requestAnimationFrame(drawPreview);
const urlRoom = (location.hash.match(/^#([A-Z]{5})$/i) || [])[1];
if (urlRoom) { $('rc').value = urlRoom.toUpperCase(); $('join').focus(); }

const LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode = () => [...Array(5)].map(() => LET[Math.floor(Math.random() * LET.length)]).join('');

async function begin(mode){
  readInputs();
  if (cur.ctrl !== 'player') { $('err').textContent = 'Questo personaggio è un compagno PNG: scegli in alto un personaggio controllato da te, o cambia "Controllato da".'; return; }
  if (!cur.name.trim()) { $('err').textContent = 'Scrivi il nome del tuo pirata.'; $('tabs').querySelector('[data-t=t-id]').click(); $('nm').focus(); return; }
  const name = fullName(cur).slice(0, 60);
  let code = mode === 'create' ? newCode() : $('rc').value.trim().toUpperCase();
  if (mode === 'join' && !/^[A-Z]{5}$/.test(code)) { $('err').textContent = 'Il codice stanza è di 5 lettere.'; return; }
  $('err').textContent = mode === 'create' ? 'Creo la stanza…' : 'Mi collego alla stanza…';
  $('create').disabled = $('join').disabled = true;
  try {
    await Net.start(mode, code);
  } catch (e) {
    $('err').textContent = e.message; $('create').disabled = $('join').disabled = false; Net.stop(); return;
  }
  const st = finalStats(cur);
  S.me.cid = cur.id; S.me.lk = charLook(cur); S.me.pc = pirateCard(cur);
  S.me.cust = {pw:PW[cur.fruit] ? cur.fruit : '', fruit:cur.fruit, fc:(fruitInfo(cur) || {}).col || '', rl:cur.rl1, rl2:cur.rl2, bg:cur.bgx.trim() || cur.bgSel, st:STYLE[cur.style][1], dr:cur.dr.trim(), stats:st};
  S.me.comps = roster.filter(c => c.ctrl === 'npc').slice(0, 3).map(c => ({n:(c.name || 'Compagno').slice(0, 30), lk:charLook(c), f:c.fruit, fc:(fruitInfo(c) || {}).col || ''}));
  S.me.wp = cur.wp.slice(); S.me.style = cur.style; S.me.cfc = cur.cf.c;
  S.me.name = name; S.me.char = cur.dream; S.code = code; S.me.id = Net.myId;
  loadProg(); invInit();
  ISLANDS.forEach((I, i) => renderIsland(i));
  // joining: wait a moment for peers, then land where the crew is
  $('err').textContent = 'Si sbarca…';
  if (mode === 'join') { for (let i = 0; i < 40 && !S.peers.size; i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 400)); }
  if (mode === 'join' && !S.peers.size) { $('err').textContent = 'Nessuno nella stanza ' + code + '. Controlla il codice e che chi l\'ha creata abbia la pagina aperta.'; $('create').disabled = $('join').disabled = false; Net.stop(); S.peers.clear(); return; }
  const crewIsl = [...S.peers.values()].map(p => p.isl).filter(v => v >= 0);
  const isl = crewIsl.length ? mode0(crewIsl) : MOUNT;
  land(isl, true);
  resetCombat(); CB.eproj = [];
  history.replaceState(null, '', '#' + code);
  $('title').classList.add('hide'); $('hud').classList.remove('hide'); $('chatbtn').classList.remove('hide'); $('facbtn').classList.remove('hide'); ['vit', 'lvtop', 'hotbar', 'purse', 'menu', 'portrait'].forEach(id => $(id).classList.remove('hide')); if (TOUCH) $('pad').classList.remove('hide');
  $('codev').textContent = code;
  S.started = true;
  if (!S.prog.intro && S.me.isl === 0) setTimeout(() => toast('Parla con Nonna Perla nella taverna per iniziare!'), 600);
  updateLog();
}
const mode0 = arr => { const c = {}; let best = arr[0]; for (const v of arr) { c[v] = (c[v] || 0) + 1; if (c[v] > c[best]) best = v; } return best; };
$('create').addEventListener('click', () => begin('create'));
$('join').addEventListener('click', () => begin('join'));
$('rc').addEventListener('keydown', e => { if (e.key === 'Enter') begin('join'); });
$('code').addEventListener('click', () => {
  const link = location.href.split('#')[0] + '#' + S.code;
  navigator.clipboard && navigator.clipboard.writeText(link).then(() => toast('Link copiato! Mandalo ai tuoi amici.'), () => toast('Link: ' + link));
});

function land(isl, first){
  const I = ISLANDS[isl];
  S.me.isl = isl;
  const off = (Object.keys(CH).indexOf(S.me.char) - 2) * 14;
  S.me.x = (I.dock.x + 1) * T + off; S.me.y = (I.dock.y0 - 0.5) * T;
  S.me.vote = null; S.target = null;
  EV.clear(); SIM = null; lastPkt = null; CB.proj = []; CB.eproj = []; CB.act = null; CB.kb = null;
  $('isl').textContent = I.name;
  if (!first) toast('Benvenuti a ' + I.name + '!');
  if (isl === CAPE && !mqState('rise')) mqSet('rise', 1);
  updateLog();
}

// ---------------------------------------------------------------- quest logic
function questHere(){ return QUESTS[S.me.char].map((q, k) => ({...q, k})).filter(q => q.isl === S.me.isl); }
function npcLook(I, id){ return I.npcs.find(n => n.id === id).look; }
const meLook = () => toLook(S.me.lk);

// ---------------------------------------------------------------- the Ascending Divide: quests and relics of the mountain
const RELICS = {
  canto:{n:'Conchiglia del Lamento', d:'+12% vita massima'}, arpione:{n:'Arpione del Gigante', d:'+15% danni'}, armatura:{n:'Corazza d\'Ambra', d:'-10% danni subiti, un po\' più lento'},
  pugnali:{n:'Pugnali Silenziosi', d:'+8% danni, +10% stamina'}, filtro:{n:'Filtro di Brace', d:'il fumo ti fa 60% di danni in meno'}, cenere:{n:'Mantello di Cenere', d:'+10% danni, +10% vita'},
  lama:{n:'Lama della Duellante', d:'+20% danni'}, bussola:{n:'Bussola Grigia', d:'una freccia ti indica sempre l\'obiettivo'}, gigante:{n:'Elmo dei Gemelli', d:'+15% vita, +10% danni'},
  lettera:{n:'L\'Ultimo Messaggio', d:'una lettera di un naufrago: parla del Primo Orizzonte'},
  appunti:{n:'Gli Appunti di Marrow', d:'la storia di Morrow e dei Marinai Perduti, e sessant\'anni di correnti'},
  maree:{n:'Bussola delle Maree', d:'registra le correnti tra le isole: apre il Passaggio Esterno'},
};
const hasRelic = k => !!((S.prog && S.prog.relics) || {})[k];
function giveRelic(k){ S.prog.relics = S.prog.relics || {}; if (S.prog.relics[k]) return; S.prog.relics[k] = 1; CB.banner = {t:'RELIQUIA OTTENUTA', sub:RELICS[k].n + ' · ' + RELICS[k].d, at:performance.now()}; saveProg(); }
// quest: giver, objectives in order, then back to the giver (unless back:false)
const MQ = [
  {id:'salita', n:'La Salita', main:true, giver:'fanale', offer:['Un altro pazzo che vuole scalare il Pilastro! Bene, bene. Io sono il Guardiano dell\'Ultimo Faro.', 'La Corrente è impazzita: le tre chiuse sulle Scogliere Sfregiate sono bloccate e il mio faro è al buio. Riaprile e il faro tornerà a vivere.'],
    obj:[{k:'spots', ids:['chiusa1', 'chiusa2', 'chiusa3'], d:'Riapri le tre chiuse sulle Scogliere Sfregiate'}], done:'Senti? La Corrente canta di nuovo! L\'Ultimo Faro è acceso: potrai riposarci e tornarci quando vuoi.', reward:{gold:150}},
  {id:'cacciatore', n:'La Cacciatrice Bianca', main:true, giver:'fanale', need:'salita', offer:['C\'è una cacciatrice della Corona di Ferro che sorveglia la salita verso la vetta. La chiamano la Cacciatrice di Cenere.', 'Respira fumo e combatte dentro le sue nubi. Quando è ferita, la cenere si fa così fitta che non vedi nulla. Fermala, o nessuno passerà.'],
    obj:[{k:'boss', type:'cacciatore', d:'Sconfiggi la Cacciatrice di Cenere sulla via della vetta'}], done:'Ce l\'hai fatta! Tieni il suo mantello: la cenere ora lavora per te.', reward:{relic:'cenere'}},
  {id:'balena', n:'Il Dolore del Colosso', main:true, giver:'fanale', need:'salita', offer:['Di notte, dalla Conca Sommersa sale un lamento. È il Colosso: una tartaruga marina grande come un\'isola, ferita da secoli.', 'Trova le tre conchiglie dell\'eco nella Conca: raccontano la sua storia. Poi... se ti attacca, non cercare di ucciderlo. Resisti finché non si calma.'],
    obj:[{k:'spots', ids:['conch1', 'conch2', 'conch3'], d:'Trova le tre conchiglie dell\'eco nella Conca Sommersa'}, {k:'boss', type:'colosso', d:'Resisti alla furia del Colosso finché non si calma'}], done:'Il canto è cambiato: ora è una ninna nanna. Il Colosso ti ha lasciato questa conchiglia... e laggiù, nella Conca, qualcuno ti aspetta.', reward:{relic:'canto'}},
  {id:'maschere', n:'L\'Organizzazione Mascherata', main:true, giver:'corallina', offer:['Sono Lady Corallina. Do la caccia alla Società delle Maschere: mercenari pagati dalla Borsa Dorata per controllare la salita.', 'Elimina sei dei loro agenti, mercenari o sicari del Velo, poi trova il loro capo sulle Scogliere: il Maestro delle Maschere.'],
    obj:[{k:'kill', types:['mercenario', 'sicario'], n:6, d:'Elimina 6 mercenari mascherati o sicari del Velo'}, {k:'boss', type:'capomaschera', d:'Sconfiggi il Maestro delle Maschere sulle Scogliere'}], done:'La Società è decapitata. La salita è più sicura, grazie a te. Prendi questi dobloni, li ho... recuperati dai loro forzieri.', reward:{gold:400, bounty:2000}},
  {id:'oltre', n:'Oltre le Correnti', main:true, giver:'brezza', offer:['Vuoi lasciare il Pilastro? Allora devi salire a piedi fino alla Soglia, sulla Corona delle Correnti.', 'Lassù il vento spinge, le rocce cadono e la Corrente urla. Raggiungi la Soglia e la Corrente accetterà la tua nave.'],
    obj:[{k:'reach', d:'Raggiungi la Soglia sulla vetta (Corona delle Correnti)'}], back:false, done:'La Soglia ti riconosce. Ora la tua nave potrà salire la Corrente e passare dall\'altra parte.', reward:{crown:true}},
  {id:'arpione', n:'L\'Arpione Perduto', giver:'giada', offer:['Piccolo pirata! Ho perso il mio arpione nella Conca Sommersa, durante l\'ultimo duello con mia sorella. Trovalo e sarà tuo il mio rispetto.'],
    obj:[{k:'spots', ids:['arpione'], d:'Trova l\'arpione del Gigante di Giada nella Conca Sommersa'}], done:'AH-HA! Il mio vecchio arpione! Tienilo tu, a me ne serve uno più grande.', reward:{relic:'arpione'}},
  {id:'trofeo', n:'Il Trofeo della Guerriera', giver:'ambra', offer:['Mio fratello ha nascosto il mio trofeo di battaglia sulle Scogliere, per vincere a tavolino. Riportamelo!'],
    obj:[{k:'spots', ids:['trofeo'], d:'Riporta il trofeo alla Gigantessa d\'Ambra (Scogliere)'}], done:'Ecco! Ora il nostro duello può continuare per altri cento anni. Prendi la mia vecchia corazza.', reward:{relic:'armatura'}},
  {id:'faro', n:'Il Faro Spezzato', giver:'fanale', need:'salita', offer:['Il mio faro funziona, ma la sua lente è rotta in tre pezzi, sparsi lungo la costa e le scogliere. Riportameli e accenderò un faro anche sulla vetta.'],
    obj:[{k:'spots', ids:['lente1', 'lente2', 'lente3'], d:'Ritrova i tre pezzi della lente'}], done:'Perfetta! Ho acceso il Faro della Corona, accanto alla Soglia: potrai riposare anche lassù.', reward:{gold:100}},
  {id:'dispersi', n:'Mercenari Dimenticati', giver:'barone', offer:['Io sono il Barone Pennacchio, e non sono affatto un mercenario. Però tre miei... colleghi sono spariti sul Pilastro. Trova cosa resta di loro.'],
    obj:[{k:'spots', ids:['disperso1', 'disperso2', 'disperso3'], d:'Trova i tre mercenari dispersi'}], done:'Mmh. Peccato per loro. Prendi i loro pugnali, e non dire a nessuno che ci siamo parlati.', reward:{relic:'pugnali'}},
  {id:'messaggio', n:'L\'Ultimo Messaggio', giver:'fanale', need:'salita', offer:['Nel relitto più grande della Conca c\'era una lettera che non ho mai avuto il coraggio di leggere. Me la porti?'],
    obj:[{k:'spots', ids:['relitto'], d:'Trova la lettera nel relitto della Conca Sommersa'}], done:'Grazie. Leggila tu: parla di un posto chiamato Primo Orizzonte. Io sono troppo vecchio per andarci.', reward:{relic:'lettera'}},
  {id:'rapporti', n:'Il Dovere della Cacciatrice', giver:null, offer:[], obj:[{k:'spots', ids:['rapporto1', 'rapporto2', 'rapporto3'], d:'Trova i tre rapporti abbandonati della Cacciatrice'}], back:false, done:'I rapporti parlano di un filtro speciale contro il fumo. Ne hai trovato uno tra le carte!', reward:{relic:'filtro'}},
  // ---- Twinwatch Cape (isl 6)
  {id:'rise', isl:6, n:'La Discesa a Spirale', main:true, giver:null, offer:[], obj:[{k:'spots', ids:['nord', 'sud'], d:'Esplora il capo e trova le due vedette, a nord e a sud'}], back:false, done:'Due fari, uno acceso e uno spento. E sulla riva... qualcosa di enorme che respira.', reward:{gold:40}},
  {id:'gigante', isl:6, n:'Il Gigante Addormentato', main:true, giver:null, offer:[], obj:[{k:'spots', ids:['morrow', 'bocca', 'laguna'], d:'Studia la balena sulla riva, entra dalla sua bocca e trova la laguna interna'}], back:false, done:'Una laguna che brilla dentro una balena! Sulle pareti ci sono segni di attrezzi... qualcuno viene qui spesso. Forse il custode della Vedetta Nord.', reward:{item:'scaglia'}},
  {id:'custode', isl:6, n:'Il Custode del Faro', main:true, giver:'marrow', need:'gigante', offer:['Sei stato dentro Morrow? E ti ha lasciato uscire. Allora gli piaci.', 'Morrow era la balena di una ciurma, i Marinai Perduti. Viaggiavano insieme: lei li portava sulle correnti, loro le cantavano canzoni.', 'Un giorno sono partiti per il Passaggio Esterno e le hanno chiesto di aspettarli qui. Sono passati sessant\'anni.', 'Nel Cavo c\'è un murale che hanno dipinto prima di partire. Vai a guardarlo, poi torna da me.'],
    obj:[{k:'spots', ids:['murale'], d:'Guarda il murale dei Marinai Perduti nel Cavo della Balena'}], done:'Hai visto le loro facce. Morrow le ricorda tutte. Ecco perché aspetta: le hanno fatto una promessa, e lei non sa che le promesse si possono rompere. Prendi i miei appunti.', reward:{relic:'appunti'}},
  {id:'coltelli', isl:6, n:'I Coltelli Dorati', main:true, giver:'marrow', need:'custode', offer:['Brutte notizie. I Coltelli Dorati si sono accampati sul capo. Cacciatori di taglie, mercenari, gente che vende tutto.', 'Il loro capo, Rook Vane, colleziona creature rare. Vuole Morrow. Le sue scaglie valgono una fortuna.', 'Trova i loro ordini negli accampamenti, poi difendi la riva. E non lasciare che Rook arrivi alla bocca di Morrow!'],
    obj:[{k:'spots', ids:['ordini'], d:'Trova gli ordini dei Coltelli Dorati nell\'accampamento a sud'}, {k:'kill', types:['lama', 'tiratore'], n:8, d:'Difendi la riva: sconfiggi 8 Coltelli Dorati'}, {k:'boss', type:'rook', d:'Ferma Rook Vane sulla Riva di Morrow prima che raggiunga la balena'}], done:'Rook è finito. Morrow non si è nemmeno svegliata... ma ha sentito tutto. Credo che ora si fidi di voi.', reward:{gold:200, rep:{flotte:8}}},
  {id:'promessa', isl:6, n:'Una Promessa oltre il Mare', main:true, giver:'marrow', need:'coltelli', offer:['Morrow ha bisogno di un motivo per smettere di soffrire. Non possiamo riportarle i Marinai... ma potete farle una promessa nuova.', 'Lascia un segno sulla sua fronte, il simbolo della tua ciurma. Finché resta lì, saprà che qualcuno tornerà.', 'Prometti di cercare i Marinai Perduti oltre il Passaggio Esterno. E di tornare a raccontarglielo.'],
    obj:[{k:'spots', ids:['fronte'], d:'Lascia il segno della ciurma sulla fronte di Morrow'}], done:'Ha aperto un occhio. Sessant\'anni, e ha aperto un occhio! Tieni la Bussola delle Maree: registra le correnti tra le isole. Il Passaggio Esterno ora è aperto per voi.', reward:{relic:'maree', compass:true}},
  {id:'meccanismo', isl:6, n:'Il Vecchio Custode', giver:'marrow', need:'custode', offer:['Il faro della Vedetta Sud si è spento con la partenza dei Marinai. Il meccanismo è rotto e i pezzi sono sparsi per il capo.', 'Trovami tre componenti e lo riaccendiamo.'],
    obj:[{k:'spots', ids:['comp1', 'comp2', 'comp3'], d:'Trova tre componenti del faro sparsi per il capo'}], done:'Perfetti! Stanotte la Vedetta Sud tornerà a brillare. Potrai riposare anche lì.', reward:{item:'componenti', gold:60}},
  {id:'voci', isl:6, n:'Voci Dimenticate', giver:null, offer:[], obj:[{k:'spots', ids:['rec1', 'rec2', 'rec3'], d:'Trova i tre diari di bordo dei Marinai Perduti'}], back:false, done:'L\'ultima pagina dice: "Se non torniamo, che qualcuno le canti la nostra canzone." L\'Archivio Velato vorrà sapere di questi diari.', reward:{rep:{archivio:10}, gold:50}},
  {id:'abissi', isl:6, n:'Sotto le Onde', giver:null, offer:[], obj:[{k:'spots', ids:['camera1', 'camera2', 'camera3'], d:'Esplora le tre camere nascoste nel Cavo della Balena'}], back:false, done:'Nelle camere hai trovato vecchie scaglie cadute. Brillano ancora.', reward:{item:'scaglia', items:['scaglia']}},
  {id:'affari', isl:6, n:'Affari da Mercenari', giver:'gazza', offer:['Psst. Lavoro per le Flotte Libere. Mi servono prove: chi paga i Coltelli Dorati?', 'Ci sono tre prove sparse tra i loro accampamenti. Portamele e avrai una bella ricompensa.'],
    obj:[{k:'spots', ids:['prova1', 'prova2', 'prova3'], d:'Trova tre prove dei traffici dei Coltelli Dorati'}], done:'La Borsa Dorata! Lo sapevo. Ecco la tua ricompensa, e le Flotte non dimenticano.', reward:{gold:250, rep:{flotte:6, borsa:-4}}},
  {id:'fiducia', isl:6, n:'La Fiducia del Gigante', giver:null, offer:[], obj:[{k:'spots', ids:['pesce1', 'pesce2', 'pesce3'], d:'Raccogli tre ceste di pesce fresco per Morrow'}, {k:'spots', ids:['nutri'], d:'Porta il pesce a Morrow sulla riva'}], back:false, done:'Morrow ha sbuffato uno spruzzo enorme. Tra il pesce è rimasto qualcosa che brilla: un dono per te.', reward:{item:'canto'}}
];
const SPOT_TXT = {bocca:'Entra nella bocca di Morrow', nord:'Guarda la Vedetta Nord', sud:'Guarda la Vedetta Sud', morrow:'Osserva la balena', laguna:'Guarda la laguna', murale:'Guarda il murale', ordini:'Leggi gli ordini', comp:'Raccogli il componente', rec:'Leggi il diario di bordo', camera:'Esplora la camera', prova:'Prendi la prova', pesce:'Prendi la cesta di pesce', nutri:'Dai il pesce a Morrow', fronte:'Lascia il segno della ciurma', chiusa:'Riapri la chiusa', conch:'Ascolta la conchiglia', arpione:'Raccogli l\'arpione', trofeo:'Prendi il trofeo', relitto:'Cerca nel relitto', lente:'Raccogli il pezzo di lente', disperso:'Esamina il mercenario disperso', rapporto:'Leggi il rapporto'};
const mqState = id => ((S.prog && S.prog.mq) || {})[id] || 0;  // 0 not taken, 1..n objective, n+1 return, 99 done
const mqDone = id => mqState(id) === 99;
function mqSet(id, v){ S.prog.mq = S.prog.mq || {}; S.prog.mq[id] = v; saveProg(); updateLog(); }
function mqAdvance(q){
  const st = mqState(q.id);
  if (st < q.obj.length) { mqSet(q.id, st + 1); toast(q.n + ': ' + q.obj[st].d); return; }
  if (q.back === false) mqFinish(q); else { mqSet(q.id, q.obj.length + 1); toast(q.n + ': torna da ' + mqGiverName(q.giver) + '.'); }
}
function mqGiverName(g){ const n = ISLANDS.flatMap(I => I.npcs).find(n => n.id === g); return n ? n.name : g === 'giada' ? ETYPES.giada.n : g === 'ambra' ? ETYPES.ambra.n : 'chi ti ha dato l\'incarico'; }
function mqFinish(q){
  const r = q.reward || {};
  mqSet(q.id, 99);
  if (r.gold) { S.prog.gold = (S.prog.gold || 0) + r.gold; num('+' + r.gold + ' dobloni', S.me.x, S.me.y - 60, '#f2b632'); }
  if (r.bounty) addBounty(r.bounty);
  if (r.crown) S.prog.crown = true;
  if (r.compass) S.prog.compass = true;
  if (r.rep) for (const f in r.rep) addRep(f, r.rep[f]);
  for (const it of [r.item, ...(r.items || [])]) if (it) addItem(it);
  if (r.relic) giveRelic(r.relic); else CB.banner = {t:'MISSIONE COMPIUTA', sub:q.n, at:performance.now()};
  if (q.done && q.back === false) toast(q.done);
  saveProg();
}
function mqObj(q){ const st = mqState(q.id); return st >= 1 && st <= q.obj.length ? q.obj[st - 1] : null; }
// events from the world
function mqEvent(kind, a){
  if (!S.prog) return;
  for (const q of MQ) {
    const o = mqObj(q); if (!o) continue;
    if (kind === 'boss' && o.k === 'boss' && o.type === a) mqAdvance(q);
    if (kind === 'kill' && o.k === 'kill' && o.types.includes(a)) { S.prog.mqk = S.prog.mqk || {}; const c = S.prog.mqk[q.id] = (S.prog.mqk[q.id] || 0) + 1; if (c >= o.n) { S.prog.mqk[q.id] = 0; mqAdvance(q); } else toast(q.n + ': ' + c + '/' + o.n); }
    if (kind === 'reach' && o.k === 'reach') mqAdvance(q);
  }
}
function mqSpot(id){
  S.prog.mqs = S.prog.mqs || {}; S.prog.mqs[id] = 1;
  const q = MQ.find(q => q.obj.some(o => o.k === 'spots' && o.ids.includes(id)));
  if (q && !mqState(q.id) && !q.giver) mqSet(q.id, 1);
  const o = q && mqObj(q); toast((SPOT_TXT[id.replace(/\d+$/, '')] || 'Trovato') + ': fatto!');
  if (o && o.k === 'spots' && o.ids.every(k => S.prog.mqs[k])) mqAdvance(q); else saveProg();
}
// which quest spots I can use right now
function mqSpots(){
  const out = [], I = ISLANDS[S.me.isl], got = S.prog.mqs || {};
  for (const q of MQ) { if ((q.isl == null ? MOUNT : q.isl) !== S.me.isl) continue; const o = mqObj(q); const auto = !q.giver && !mqDone(q.id);
    if ((o && o.k === 'spots') || auto) for (const id of (o || q.obj[0]).ids) if (!got[id] && I.spots[id] && id !== 'bocca') out.push(id); }
  return out;
}
function mqTalk(npc, L){
  const qs = MQ.filter(q => q.giver === npc.id);
  for (const q of qs) { const st = mqState(q.id);
    if (st === q.obj.length + 1) { say([L(q.done)], () => mqFinish(q)); return true; }
    if (st >= 1 && st <= q.obj.length) { say([L('Allora? ' + q.obj[st - 1].d + '.')]); return true; } }
  for (const q of qs) if (!mqState(q.id) && (!q.need || mqDone(q.need))) { say(q.offer.map(t => L(t)), () => { mqSet(q.id, 1); toast('Nuova missione: ' + q.n); }); return true; }
  return false;
}
// the summit: gusts of wind and falling rocks (each player sees their own)
function crownHazards(dt){
  const I = ISLANDS[MOUNT], sp = I.spiral, m = S.me; if (CB.dead > 0) return;
  const r = Math.hypot((m.x / T - sp.cx) / sp.rx, (m.y / T - sp.cy) / sp.ry);
  CB.rocks = (CB.rocks || []).filter(k => k.t > -0.4);
  for (const k of CB.rocks) { const was = k.t; k.t -= dt; if (was > 0 && k.t <= 0) { CB.shake = .2; if (dist(k.x, k.y, m.x, m.y) < 36) hurt(26, k.x, k.y - 40); } }
  if (r > .26) { CB.gust = null; return; }
  CB.rockT = (CB.rockT || 0) - dt;
  if (CB.rockT <= 0) { CB.rockT = 1.6 + Math.random() * 1.4; const a = Math.random() * 7, d = Math.random() * 90; CB.rocks.push({x:m.x + Math.cos(a) * d, y:m.y + Math.sin(a) * d, t:1.1}); }
  CB.gustT = (CB.gustT || 4) - dt;
  if (CB.gustT <= 0) { CB.gustT = 5 + Math.random() * 3; const a = Math.random() * 7; CB.gust = {vx:Math.cos(a) * 150, vy:Math.sin(a) * 150, t:1.3}; toast('Una raffica di vento!'); }
  if (CB.gust) { CB.gust.t -= dt; if (!(CB.act && CB.act.k === 'roll')) { const nx = m.x + CB.gust.vx * dt, ny = m.y + CB.gust.vy * dt; if (walkable(nx, m.y)) m.x = nx; if (walkable(m.x, ny)) m.y = ny; } if (CB.gust.t <= 0) CB.gust = null; }
}
// ---------------------------------------------------------------- reputation and bounties
const repOf = f => ((S.prog && S.prog.rep) || {})[f] || 0;
const standing = v => v <= -40 ? ['Nemico', '#e8452c'] : v <= -10 ? ['Ostile', '#e8842c'] : v < 15 ? ['Neutrale', '#8a7a5a'] : v < 40 ? ['Amico', '#2f9e57'] : ['Alleato', '#2f7fd1'];
const fmtB = n => Math.round(n || 0).toLocaleString('it-IT');
const bountyTitle = b => b >= 50000 ? 'Flagello dei mari' : b >= 20000 ? 'Ricercato speciale' : b >= 5000 ? 'Pirata famigerato' : b >= 1000 ? 'Canaglia' : b > 0 ? 'Teppista di porto' : 'Sconosciuto';
function addRep(f, d){
  if (!d || !FACTIONS[f]) return; S.prog.rep = S.prog.rep || {};
  const o = repOf(f); S.prog.rep[f] = clamp(o + d, -100, 100);
  const a = standing(o)[0], b = standing(S.prog.rep[f])[0]; if (a !== b) toast(FACTIONS[f].n + ': ora ti considera ' + b.toLowerCase() + '.');
}
function addBounty(b){
  if (!b) return; const o = S.prog.bounty || 0; S.prog.bounty = o + b;
  if (bountyTitle(o) !== bountyTitle(S.prog.bounty) || Math.floor(o / 10000) !== Math.floor(S.prog.bounty / 10000)) toast('La Corona di Ferro alza la tua taglia: ' + fmtB(S.prog.bounty) + ' dobloni!');
}
function killEffects(e){
  const fx = KILL_FX[e.type]; if (fx) { for (const f in fx.r) addRep(f, fx.r[f]); addBounty(fx.b); }
  mqEvent('kill', e.type);
  const ct = S.prog.ct;
  if (ct && ct.type === e.type && ct.isl === S.me.isl && ct.got < ct.need) {
    ct.got++; toast(ct.got >= ct.need ? 'Incarico completato! Torna da ' + ct.who + '.' : 'Incarico: ' + ct.got + '/' + ct.need + ' ' + PLUR[ct.type]); updateLog();
  }
}
function agentTalk(npc, L){
  const f = npc.agent, F = FACTIONS[f], P = S.prog, r = repOf(f), ct = P.ct, here = npc.id + ':' + S.me.isl;
  if (r <= -40) { say([L('Tu? Dopo quello che hai fatto ' + F.del + '? Sparisci, prima che chiami i nostri.')]); return; }
  if (ct && ct.npc === here) {
    if (ct.got >= ct.need) {
      say([L('Lavoro pulito. Ecco ' + ct.rew + ' dobloni. ' + F.n + ' non dimentica chi la aiuta.')], () => { P.gold = (P.gold || 0) + ct.rew; addRep(f, 10); addRep(F.rival, -4); P.ct = null; P.cdone = (P.cdone || 0) + 1; saveProg(); updateLog(); num('+' + ct.rew + ' dobloni', S.me.x, S.me.y - 60, '#f2b632'); });
    } else say([L('Mancano ancora ' + (ct.need - ct.got) + ' ' + PLUR[ct.type] + '. Torna quando hai finito.')]);
    return;
  }
  if (ct) { say([L('Hai già un incarico ' + FACTIONS[ct.f].del + ' (' + ct.who + '). Finisci quello, poi parliamo.')]); return; }
  const types = [...new Set(ISLANDS[S.me.isl].spawns.filter(sp => !ETYPES[sp.type].boss).map(sp => sp.type))], opts = WANTS[f].filter(t => types.includes(t)), pool = opts.length ? opts : ['cache'];
  const type = pool[Math.floor(Math.random() * pool.length)], need = type === 'cache' ? 2 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 4), rew = need * (type === 'cache' ? 40 : ETYPES[type].gold * 3) + 20 * S.me.isl + (r >= 15 ? 30 : 0);
  const fx = (KILL_FX[type] || {}).r || {}, hurtF = Object.keys(fx).filter(k => fx[k] < 0 && k !== f);
  say([L('Sono ' + npc.name + '. ' + F.d),
       L((r >= 15 ? 'Per un amico ho sempre lavoro. ' : r <= -10 ? 'Non mi fido di te, ma il lavoro è lavoro. ' : 'Vediamo se sei affidabile. ') + (type === 'cache' ? 'Recupera ' + need + ' bauli dimenticati su quest\'isola' : 'Elimina ' + need + ' ' + PLUR[type] + ' su quest\'isola') + ' e ti pagherò ' + rew + ' dobloni.' + (hurtF.length ? ' Certo, ' + hurtF.map(k => FACTIONS[k].n).join(' e ') + ' non ne sarà contenta...' : ''))],
    () => { P.ct = {f, npc:here, who:npc.name, type, need, got:0, rew, isl:S.me.isl}; saveProg(); updateLog(); toast('Nuovo incarico: ' + need + ' ' + PLUR[type]); });
}
function talkTo(npc){
  const I = ISLANDS[S.me.isl], c = CH[S.me.char], L = (text, who = npc.name, look = npc.look) => ({who, text, look});
  const P = S.prog;
  if (npc.agent) { agentTalk(npc, L); return; }
  if (npc.mq && mqTalk(npc, L)) return;
  if (npc.id === 'brezza' && mqTalk(npc, L)) return;
  if (npc.gift && !hasRelic(npc.gift)) { say(npc.lines.slice(0, 2).map(t => L(t)), () => giveRelic(npc.gift)); return; }
  if (npc.mq && !npc.lines) { say([L(npc.id === 'fanale' ? 'Riposati al faro quando vuoi, ragazzo. La salita è lunga.' : npc.id === 'corallina' ? 'La Borsa Dorata paga bene chi tiene la bocca chiusa. Io no.' : 'Un barone ha sempre degli affari da sbrigare. Sparisci.')]); return; }
  if (npc.fac && repOf(npc.fac) <= -40) { say([L('Non parlo con i nemici ' + FACTIONS[npc.fac].del + '. Vattene.')]); return; }
  if (npc.fac && Math.random() < .3 && (S.prog.bounty || 0) >= 5000) { say([L('Aspetta... tu sei quello del manifesto! ' + fmtB(S.prog.bounty) + ' dobloni di taglia... ' + (repOf('corona') < 0 ? 'Io non ti ho visto, chiaro?' : 'Meglio che la Corona non ti trovi qui.'))]); return; }
  if (npc.lines) { const k = (npc.said = ((npc.said == null ? Math.floor(Math.random() * npc.lines.length) : npc.said) + 1) % npc.lines.length); say([L(npc.lines[k])]); return; }
  if (npc.id === 'perla') {
    if (!P.intro) {
      say([L('Ahoy, giovane ' + S.me.cust.rl.toLowerCase() + '! ' + (S.me.cust.fruit ? 'Hai l\'aria di chi ha mangiato un ' + (S.me.pc.fruit || '').split(' (')[0] + '... ' : '') + 'Siediti, ti racconto una leggenda.'),
           L('Oltre le tre isole, nella nebbia, c\'è l\'Isola del Teschio Dorato. Si dice che lì ogni sogno si possa avverare.'),
           L('Ma il suo forziere si apre solo per una ciurma in cui ognuno ha già fatto la sua parte.'),
           L('Io sono ' + S.me.name + ', ' + S.me.cust.rl.toLowerCase() + '. ' + S.me.cust.bg + '. Il mio sogno: ' + (S.me.cust.dr || c.dream), S.me.name, meLook()),
           L('Allora ti servono tre cose: ' + c.pieces.join(', ') + '. Le troverai a Bosco Fungoso, Rocca Grigia e Punta Gelo.'),
           L('Vai al molo a sud, sali sulla nave e scegli la rotta con la tua ciurma. Buon vento!')],
        () => { P.intro = true; saveProg(); updateLog(); });
    } else say([L(piecesOf(P) === 3 ? 'Hai tutto! Ora la rotta per il Teschio Dorato... quando anche la tua ciurma sarà pronta.' : 'Ti mancano ancora ' + (3 - piecesOf(P)) + ' pezzi. Coraggio!')]);
    return;
  }
  if (npc.id === 'gufo') {
    const tips = ['Il mare premia chi viaggia insieme. Al molo dovete votare tutti la stessa isola.', 'Nelle grotte ci sono massi pesanti: due pirati vicini li spostano subito.', 'Si dice che la Strega Malva scambi mappe con piume di gufo. Io non ne ho, eh!'];
    say([L(tips[Math.floor(Math.random() * tips.length)])]); return;
  }
  if (npc.id === 'spirito') {
    if (P.done) { say([L('Il tuo sogno si è già avverato. Aspetta la tua ciurma vicino al forziere.')]); return; }
    say([L(piecesOf(P) === 3 ? 'Porta i tuoi tre tesori al forziere dentro il teschio. Toccalo e il tuo sogno prenderà forma.' : 'Ti mancano dei pezzi, pirata. Torna quando avrai tutto.')]); return;
  }
  const qs = QUESTS[S.me.char].map((q, k) => ({...q, k})).filter(q => q.isl === S.me.isl && q.npc === npc.id);
  if (!P.intro) { say([L('Prima parla con Nonna Perla, a Porto Ancora. Lei sa tutto delle leggende di questi mari.')]); return; }
  if (!qs.length) {
    const others = ['Bella giornata per navigare, eh?', 'Non ho niente per te, ma forse per qualcuno della tua ciurma sì!', 'Hai visto quanti pirati girano quest\'anno?'];
    say([L(others[(npc.id.length + S.me.char.length) % others.length])]); return;
  }
  const q = qs[0], st = P.q[q.k];
  if (st === 0) say([L(q.ask), L('Va bene, ci penso io!', S.me.name, meLook())], () => { P.q[q.k] = 1; saveProg(); updateLog(); toast('Nuovo compito: trova ' + q.item); });
  else if (st === 1) say([L('Hai trovato ' + q.item + '? Cerca bene!')]);
  else if (st === 2) say([L(q.thanks)], () => { P.q[q.k] = 3; saveProg(); updateLog(); toast('Hai ottenuto: ' + c.pieces[q.k] + '!'); });
  else say([L('Grazie ancora, ' + S.me.name + '!')]);
}

function interactSpot(q){
  const I = ISLANDS[S.me.isl];
  if (I.cave && I.cave.spot === q.spot && !S.boulders[S.me.isl]) { toast('Un masso blocca la grotta: spingetelo in due (stai vicino al masso).'); return; }
  S.prog.q[q.k] = 2; saveProg(); updateLog();
  say([{who:S.me.name, text:'Trovato: ' + q.item + '! Lo riporto subito.', look:meLook()}]);
}

function openChest(){
  const P = S.prog, c = CH[S.me.char];
  if (P.done) { checkEnd(true); return; }
  if (piecesOf(P) < 3) { toast('Ti mancano dei pezzi.'); return; }
  say([{who:S.me.name, text:(S.me.cust.dr ? '"' + S.me.cust.dr + '" ' : '') + c.end, look:meLook()}], () => { P.done = true; saveProg(); updateLog(); checkEnd(true); });
}
function checkEnd(force){
  const all = [S.prog.done, ...[...S.peers.values()].map(p => p.done)];
  if (all.every(Boolean) && (force || !S.endShown)) {
    S.endShown = true;
    const names = [S.me, ...S.peers.values()].map(p => p.name).join(', ');
    $('endt').textContent = 'Tutti i sogni si sono avverati! ' + names + ': la vostra ciurma entra nella leggenda del Mare dei Sogni.';
    $('end').classList.remove('hide'); confetti = 220;
  } else if (force) toast('Il tuo sogno si è avverato! Ora aspettate gli altri al forziere.');
}
$('endok').addEventListener('click', () => $('end').classList.add('hide'));

function updateLog(){
  if (!S.prog) return;
  const P = S.prog, c = CH[S.me.char], qs = QUESTS[S.me.char];
  let goal;
  if (!P.intro) goal = 'Parla con Nonna Perla nella taverna di Porto Ancora.';
  else if (P.done) goal = 'Il tuo sogno si è avverato!';
  else if (piecesOf(P) === 3) goal = 'Raggiungi con la ciurma l\'Isola del Teschio Dorato e apri il forziere.';
  else {
    const q = qs.find(q => P.q[qs.indexOf(q)] === 1 || P.q[qs.indexOf(q)] === 2);
    if (q) { const k = qs.indexOf(q), npc = ISLANDS[q.isl].npcs.find(n => n.id === q.npc).name;
      goal = P.q[k] === 1 ? `Trova ${q.item} (${ISLANDS[q.isl].name}).` : `Riporta ${q.item} a ${npc}.`; }
    else goal = 'Salpa verso un\'isola e cerca chi ha un compito per te (punto esclamativo).';
  }
  if (S.me.isl === MOUNT || S.me.isl === CAPE) {
    const here = q => (q.isl == null ? MOUNT : q.isl) === S.me.isl, II = ISLANDS[S.me.isl];
    const act = MQ.filter(q => here(q) && mqState(q.id) && !mqDone(q.id)), mainQ = act.find(q => q.main) || act[0];
    const area = II.area ? II.areaName[II.area(S.me.x / T, S.me.y / T)] : '';
    const idle = S.me.isl === CAPE ? (P.compass ? 'Hai la Bussola delle Maree: dalla nave puoi salpare oltre il Passaggio Esterno.' : mqDone('rise') && !mqState('custode') ? 'Parla con il Vecchio Marrow alla Vedetta Nord.' : 'Esplora il capo: due fari, e qualcosa di enorme sulla riva.')
      : P.crown ? 'Hai toccato la Soglia: dalla nave puoi salpare.' : 'Parla con Vecchia Brezza al molo e con chi incontri sulla salita.';
    $('goal').textContent = (area ? area + '. ' : '') + (mainQ ? mainQ.n + ': ' + (mqObj(mainQ) ? mqObj(mainQ).d : 'torna da ' + mqGiverName(mainQ.giver)) + '.' : idle);
    $('steps').innerHTML = MQ.filter(q => here(q) && mqState(q.id)).map(q => `<li class="${mqDone(q.id) ? 'ok' : ''}">${q.main ? '★ ' : ''}${esc(q.n)}</li>`).join('') || '<li>Nessuna missione ancora</li>';
    return;
  }
  if (P.ct) goal += ` Incarico ${FACTIONS[P.ct.f].del}: ${Math.min(P.ct.got, P.ct.need)}/${P.ct.need} ${PLUR[P.ct.type]} (${ISLANDS[P.ct.isl].name})${P.ct.got >= P.ct.need ? ', torna da ' + P.ct.who : ''}.`;
  $('goal').textContent = goal;
  $('steps').innerHTML = `<li class="${P.intro ? 'ok' : ''}">Ascolta la leggenda</li>` +
    qs.map((q, k) => `<li class="${P.q[k] === 3 ? 'ok' : ''}">${esc(c.pieces[k])} · ${esc(ISLANDS[q.isl].name)}</li>`).join('') +
    `<li class="${P.done ? 'ok' : ''}">Il sogno: ${esc((S.me.cust.dr || c.dream.split(',')[0]).replace(/\.$/, ''))}</li>`;
}
$('logbtn').addEventListener('click', () => { $('log').classList.toggle('open'); $('logbtn').textContent = $('log').classList.contains('open') ? 'chiudi' : 'apri'; });

// where the current objective is on this island (for the Eco fruit)
function objective(){
  const I = ISLANDS[S.me.isl], P = S.prog, at = id => { const n = I.npcs.find(n => n.id === id); return n && {x:n.x * T, y:n.y * T}; };
  if (!P.intro) return S.me.isl === 0 ? at('perla') : {x:(I.dock.x + 1) * T, y:(I.dock.y1 - .5) * T};
  if (S.me.isl === FINAL) return piecesOf(P) === 3 && !P.done ? {x:I.chest[0] * T, y:(I.chest[1] + 1) * T} : null;
  for (const q of questHere()) {
    if (P.q[q.k] === 1) { const [sx, sy] = I.spots[q.spot]; return {x:sx * T, y:sy * T}; }
    if (P.q[q.k] === 0 || P.q[q.k] === 2) return at(q.npc);
  }
  return {x:(I.dock.x + 1) * T, y:(I.dock.y1 - .5) * T};
}
// ---------------------------------------------------------------- interactables near me
function interactables(){
  const I = ISLANDS[S.me.isl], out = [];
  for (const n of I.npcs) out.push({kind:'npc', x:n.x * T, y:n.y * T, label:'Parla con ' + n.name, go:() => talkTo(n), n});
  if (S.prog.intro) for (const q of questHere()) if (S.prog.q[q.k] === 1) { const [sx, sy] = I.spots[q.spot]; out.push({kind:'spot', x:sx * T, y:sy * T, label:'Raccogli', go:() => interactSpot(q)}); }
  I.faros.forEach((f, i) => out.push({kind:'faro', x:f[0], y:f[1], label:'Riposa al faro', go:() => restAt(i)}));
  for (const id of mqSpots()) { const [x, y] = I.spots[id]; out.push({kind:'spot', x:x * T, y:y * T, label:SPOT_TXT[id.replace(/\d+$/, '')] || 'Esamina', go:() => mqSpot(id)}); }
  if (I.mouth) {
    out.push({kind:'door', x:I.mouth[0], y:I.mouth[1], label:'Entra nella bocca di Morrow', go:() => enterHollow(true)});
    out.push({kind:'door', x:I.hollowOut[0], y:I.hollowOut[1] + 10, label:'Esci dalla bocca di Morrow', go:() => enterHollow(false)});
  }
  if (S.me.isl === MOUNT) {
    if (I.soglia) out.push({kind:'soglia', x:I.soglia[0], y:I.soglia[1], label:'Tocca la Soglia', go:() => { if (!S.prog.crown && !mqState('oltre')) mqSet('oltre', 1); mqEvent('reach'); if (S.prog.crown) toast('La Soglia brilla: la Corrente accetterà la tua nave.'); }});
    for (const v of EV.values()) { const ty = ETYPES[v.type]; if (ty.peace && !v.ang && v.st !== 6) out.push({kind:'npc', x:v.rx, y:v.ry, label:'Parla con ' + ty.n, go:() => giantTalk(v)}); }
  }
  for (const v of I.villages) out.push({kind:'board', x:v.board[0] * T, y:v.board[1] * T + 10, label:'Guarda i manifesti', go:openFactions});
  I.caches.forEach(([x, y], k) => { if (!(S.prog.caches || {})[S.me.isl + ':' + k]) out.push({kind:'cache', x:x * T, y:y * T + 8, label:'Apri il baule', go:() => openCache(k)}); });
  out.push({kind:'ship', x:(I.dock.x + 1) * T, y:(I.dock.y1 - .5) * T, label:'Sali sulla nave', go:openMap});
  if (I.chest) out.push({kind:'chest', x:I.chest[0] * T, y:(I.chest[1] + 1) * T, label:'Apri il forziere', go:openChest});
  return out;
}
function openCache(k){
  const isl = S.me.isl, g = 25 + isl * 20 + Math.floor(hsh(isl, k, 7) * 50);
  S.prog.caches = S.prog.caches || {}; S.prog.caches[isl + ':' + k] = 1;
  S.prog.gold = (S.prog.gold || 0) + g; addRep('borsa', -1); addBounty(50); killEffects({type:'cache'}); saveProg(); lootRoll('cache');
  num('+' + g + ' dobloni', S.me.x, S.me.y - 60, '#f2b632'); toast('Un baule dimenticato: ' + g + ' dobloni! (' + Object.keys(S.prog.caches).filter(c => c.startsWith(isl + ':')).length + '/' + ISLANDS[isl].caches.length + ' su quest\'isola)');
}
function nearest(){
  let best = null, bd = perk.reach(S.me);
  for (const it of interactables()) { const d = dist(it.x, it.y, S.me.x, S.me.y); if (d < bd) { bd = d; best = it; } }
  return best;
}
function interact(){ if (S.dialog) { nextLine(); return; } if (S.near && !S.sailing && $('map').classList.contains('hide')) S.near.go(); }
$('act').addEventListener('click', interact);

// ---------------------------------------------------------------- map / sailing
const mapc = $('mapc'), mctx = mapc.getContext('2d');
function crew(){ return [{id:S.me.id, ...myState(), me:true}, ...[...S.peers.entries()].map(([id, p]) => ({id, ...p}))]; }
function finalOpen(){ return crew().every(p => p.n === 3 || p.done); }
function openMap(){
  if (S.me.isl === MOUNT && !S.prog.crown && !S.prog.intro) { toast('La Corrente non porta su la nave di chi non ha toccato la Soglia. Sali a piedi fino alla vetta!'); return; }
  $('map').classList.remove('hide'); drawMap();
}
function giantTalk(v){
  const ty = ETYPES[v.type], L = t => ({who:ty.n, text:t, look:ty.look});
  if (v.type === 'duellante') { say([L('...'), L('Sei arrivato fin qui. Allora mostrami la tua lama. Non tratterrò la mia.')], () => myHit(v.id, 0, false)); return; }
  if (mqTalk({id:v.type}, L)) return;
  say([L(v.type === 'giada' ? 'Io e mia sorella duelliamo da cento anni. Non ci siamo mai stancati! Se vuoi provare la mia ascia... colpiscimi. Ma attento: se cade uno di noi, l\'altro perde la testa.' : 'Mio fratello è forte, ma io sono più veloce! Vuoi sfidarci? Colpisci e vedremo.')]);
}
$('mapclose').addEventListener('click', () => { S.me.vote = null; $('map').classList.add('hide'); });
mapc.addEventListener('click', e => {
  const r = mapc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 960, y = (e.clientY - r.top) / r.height * 540;
  ISLANDS.forEach((I, i) => {
    if (dist(x, y, I.pos[0], I.pos[1]) < 70) {
      if (i === S.me.isl) { toast('Siete già qui!'); return; }
      if (S.me.isl === MOUNT && i !== CAPE && !S.prog.compass) { toast('Dalla Soglia la Corrente scende in un solo posto: il Capo delle Due Vedette.'); return; }
      if (S.me.isl === CAPE && i !== MOUNT && !S.prog.compass) { toast('Senza la Bussola delle Maree le correnti del Passaggio Esterno vi riporterebbero indietro. Aiuta il Vecchio Marrow.'); return; }
      if (i === FINAL && !finalOpen()) { toast('La nebbia copre l\'isola: serve che tutta la ciurma abbia i suoi 3 pezzi.'); return; }
      S.me.vote = i; drawMap();
    }
  });
});
function drawMap(){
  const c = mctx; c.fillStyle = '#3b8fc2'; c.fillRect(0, 0, 960, 540);
  c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; for (let i = 0; i < 960; i += 60) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 540); c.stroke(); } for (let i = 0; i < 540; i += 60) { c.beginPath(); c.moveTo(0, i); c.lineTo(960, i); c.stroke(); }
  c.setLineDash([8, 8]); c.strokeStyle = 'rgba(246,231,193,.7)'; c.lineWidth = 3; c.beginPath();
  [MOUNT, CAPE, 0, 1, 2, 3, 4].forEach((i, k) => k ? c.lineTo(...ISLANDS[i].pos) : c.moveTo(...ISLANDS[i].pos)); c.stroke(); c.setLineDash([]);
  const cr = crew(), fo = finalOpen();
  ISLANDS.forEach((I, i) => {
    const [x, y] = I.pos, th = THEMES[I.theme];
    c.fillStyle = th.sand; c.beginPath(); c.ellipse(x, y, 62, 40, 0, 0, 7); c.fill();
    c.fillStyle = th.grass; c.beginPath(); c.ellipse(x, y - 4, 48, 28, 0, 0, 7); c.fill();
    if (I.theme === 'mount') { c.fillStyle = '#8a8a82'; c.beginPath(); c.moveTo(x - 42, y + 18); c.lineTo(x, y - 60); c.lineTo(x + 42, y + 18); c.fill(); c.fillStyle = '#eef3f6'; c.beginPath(); c.moveTo(x - 12, y - 38); c.lineTo(x, y - 60); c.lineTo(x + 12, y - 38); c.fill();
      c.strokeStyle = '#5fd6e4'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 38, y + 14); c.lineTo(x + 28, y - 4); c.lineTo(x - 20, y - 22); c.lineTo(x + 10, y - 40); c.lineTo(x, y - 56); c.stroke(); }
    if (I.theme === 'cape') for (const [dx, dy] of [[-26, -6], [26, 4]]) { c.fillStyle = '#f4f1ea'; c.fillRect(x + dx - 5, y + dy - 30, 10, 30); c.fillStyle = '#2f6a5a'; c.fillRect(x + dx - 5, y + dy - 20, 10, 5); c.fillStyle = '#ffe36a'; c.fillRect(x + dx - 4, y + dy - 37, 8, 7); }
    if (i === FINAL && !fo) { c.fillStyle = 'rgba(230,240,250,.85)'; c.beginPath(); c.ellipse(x, y, 80, 52, 0, 0, 7); c.fill(); }
    c.font = '15px "Press Start 2P", monospace'; c.textAlign = 'center'; c.fillStyle = '#08324f'; c.fillText(I.name + (i === FINAL && !fo ? ' (nebbia)' : ''), x, y + 66);
    if (i === S.me.isl) drawShip(c, x + 64, y + 14, .35);
    const voters = cr.filter(p => p.vote === i);
    voters.forEach((p, k) => { c.fillStyle = p.lk.sh; c.beginPath(); c.arc(x - (voters.length - 1) * 11 + k * 22, y - 52, 9, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); });
  });
  const missing = cr.filter(p => p.vote === null || p.vote !== S.me.vote);
  $('mapinfo').textContent = S.me.vote === null ? 'Tocca un\'isola per votarla come meta.' :
    missing.length ? 'Rotta verso ' + ISLANDS[S.me.vote].name + '. Aspettiamo: ' + missing.map(p => p.name).join(', ') + ' (devono salire sulla nave e votare la stessa isola).' : 'Tutti d\'accordo: si salpa!';
}
function checkSail(){
  if (S.me.vote === null || S.sailing) return;
  const cr = crew();
  if (cr.every(p => p.vote === S.me.vote)) {
    const dest = S.me.vote;
    $('map').classList.add('hide');
    S.sailing = {dest, t:0, from:S.me.isl}; $('sail').classList.remove('hide'); $('sailt').textContent = S.me.isl === MOUNT ? 'La Corrente a Spirale vi solleva verso la Soglia...' : 'Rotta verso ' + ISLANDS[dest].name + '!';
  }
}

// ---------------------------------------------------------------- input
const cv = $('c'), mainCtx = cv.getContext('2d');
let ctx = mainCtx;
// pixel-art buffer: the world is drawn small and blown up with hard pixels; text is drawn sharp on top
const pix = document.createElement('canvas'), pctx = pix.getContext('2d'), LBL = [];
let PIXS = .4336;  // world px -> art px
const crisp = f => { if (ctx === pctx) LBL.push(f); else f(); };
let W = 0, H = 0, DPR = 1, zoom = 1;
function resize(){ DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; zoom = W < 700 ? 1 : 1.3; PIXS = Math.round(CHK * zoom / (W < 700 ? 2.5 : 3)) / CHK; }
addEventListener('resize', resize); resize();
const typing = () => document.activeElement && document.activeElement.tagName === 'INPUT';
addEventListener('keydown', e => {
  if (!S.started || typing()) return;
  const k = e.key.toLowerCase();
  if (k === 'enter' || k === 't') { e.preventDefault(); openChat(); return; }
  if (k === 'e') { e.preventDefault(); interact(); return; }
  if (k === ' ' || k === 'l') { e.preventDefault(); if (S.dialog) nextLine(); else doAct('roll'); return; }
  if (k === 'j') { doAct('light'); return; }
  if (k === 'k') { doAct('heavy'); return; }
  if (k === 'q') { doAct('heal'); return; }
  const zi = ['z', 'x', 'c', 'v'].indexOf(k); if (zi >= 0) { doAct('skill', zi); return; }
  if (k === 'f') { if ($('fac').classList.contains('hide')) openFactions(); else $('fac').classList.add('hide'); return; }
  if (k === 'escape') { $('map').classList.add('hide'); S.me.vote = null; closeInv(); $('fac').classList.add('hide'); return; }
  if (k === 'shift') { dash(); return; }
  if (k === 'm') { $('mini').classList.toggle('big'); return; }
  if (k === 'r') { if (invOpen()) closeInv(); else openInv(); return; }
  S.keys[k] = true; S.target = null;
});
addEventListener('keyup', e => { S.keys[e.key.toLowerCase()] = false; });
let cam = {x:0, y:0};
cv.addEventListener('pointerdown', e => {
  if (!S.started || S.sailing) return;
  if (S.dialog) { nextLine(); return; }
  const wx = (e.clientX - W / 2) / zoom + cam.x, wy = (e.clientY - H / 2) / zoom + cam.y;
  // tap on a crewmate: show their pirate card
  for (const [id, p] of S.peers) if (p.isl === S.me.isl) { const sm = smooth.get(id); if (sm && dist(sm.x, sm.y - 22, wx, wy) < 22) { showCard(p); return; } }
  if (dist(S.me.x, S.me.y - 22, wx, wy) < 18) { showCard(myState()); return; }
  // tap on interactable?
  for (const it of interactables()) if (dist(it.x, it.y - 16, wx, wy) < 26) {
    if (dist(it.x, it.y, S.me.x, S.me.y) < 54) { it.go(); return; }
    if (e.pointerType !== 'mouse') { S.target = {x:it.x, y:it.y + 6, then:it}; return; }
  }
  if (e.pointerType === 'mouse') { S.aim = Math.atan2(wy - (S.me.y - 16), wx - S.me.x); doAct(e.button === 2 ? 'heavy' : 'light'); return; }
  S.aim = null;
  S.target = {x:wx, y:wy};
});
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !S.started) return; const wx = (e.clientX - W / 2) / zoom + cam.x, wy = (e.clientY - H / 2) / zoom + cam.y; S.aim = Math.atan2(wy - (S.me.y - 16), wx - S.me.x); });
cv.addEventListener('contextmenu', e => e.preventDefault());
$('pad').addEventListener('pointerdown', e => { const b = e.target.closest('button[data-a]'); if (b) { e.preventDefault(); doAct(b.dataset.a); } });
function dash(){
  if (S.me.cust.pw !== 'vento' || S.dashCd > performance.now()) return;
  S.dash = .22; S.dashCd = performance.now() + 1200;
}
$('dashbtn').addEventListener('click', dash);
function openChat(){ $('chat').classList.remove('hide'); $('chatbtn').classList.add('hide'); $('chatin').focus(); }
$('chatbtn').addEventListener('click', openChat);
$('chat').addEventListener('submit', e => {
  e.preventDefault(); const v = $('chatin').value.trim();
  if (v) { S.me.msg = v.slice(0, 80); S.me.msgT = (S.me.msgT + 1) % 1000; }
  $('chatin').value = ''; $('chatin').blur(); $('chat').classList.add('hide'); $('chatbtn').classList.remove('hide');
});
$('chatin').addEventListener('keydown', e => { if (e.key === 'Escape') { $('chatin').blur(); $('chat').classList.add('hide'); $('chatbtn').classList.remove('hide'); } });

function showCard(p){
  const pc = p.pc || {};
  $('cardn').textContent = pc.fn || p.name;
  const rows = [['Soprannome', pc.ep && '"' + pc.ep + '"'], ['Età', pc.age && pc.age + ' anni'], ['Clan', pc.clan], ['Razza', pc.race], ['Mossa speciale', pc.move], ['Ruoli', pc.roles], ['Stile', pc.style],
    ['Armi', pc.wp || 'Disarmato'], ['Frutto', pc.fruit || 'Nessuno'], ['Tipo', pc.type && pc.type + ' · ' + pc.hp + ' PV'],
    ['Statistiche', pc.st && CR.STATS.map(([k, n]) => n + ' ' + pc.st[k]).join(' · ')], ['Passato', p.bg], ['Sogno', p.dr || (CH[p.char] && CH[p.char].dream)], ['Tesori', p.done ? 'Sogno avverato!' : p.n + ' su 3'], ['Taglia', fmtB(p.bt) + ' dobloni · ' + bountyTitle(p.bt)]];
  $('cardt').innerHTML = rows.filter(r => r[1]).map(([k, v]) => `<p><b>${esc(k)}:</b> ${esc(v)}</p>`).join('');
  const c = $('cardc').getContext('2d'); c.clearRect(0, 0, 110, 130); drawPirate(c, 55, 124, toLook(p.lk), 0, 0, p.lk.race === 'gigante' ? 1.7 : 2.2);
  $('card').classList.remove('hide');
}
$('cardok').addEventListener('click', () => $('card').classList.add('hide'));
// ---------------------------------------------------------------- movement
function walkable(px, py){
  const I = ISLANDS[S.me.isl], tx = Math.floor(px / T), ty = Math.floor(py / T), t = I.map.at(tx, ty);
  if (t === 9 || t === 5) return false;
  if (t === 0) { // shallow water next to land, for water-walking powers
    if (!perk.water(S.me)) return false;
    let near = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = I.map.at(tx + dx, ty + dy); if (n && n !== 4) near = true; }
    if (!near) return false;
  }
  if (I.cave && !S.boulders[S.me.isl] && Math.floor(I.cave.x) === tx && Math.floor(I.cave.y) === ty) return false;
  for (const n of I.npcs) if (dist(n.x * T, n.y * T, px, py) < 12) return false;
  return true;
}
const canStand = (x, y) => walkable(x - 8, y) && walkable(x + 8, y) && walkable(x - 8, y - 6) && walkable(x + 8, y - 6);
function update(dt){
  if (!S.sailing && ISLANDS[S.me.isl].area) { const II = ISLANDS[S.me.isl], ar = II.area(S.me.x / T, S.me.y / T); if (ar !== S.lastArea) { if (S.lastArea) toast(II.areaName[ar]); S.lastArea = ar; updateLog(); } }
  const m = S.me;
  let dx = 0, dy = 0;
  if (!S.dialog && !S.sailing && $('map').classList.contains('hide')) {
    const K = S.keys;
    dx = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0);
    dy = (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0);
    if (!dx && !dy && S.target) {
      const tx = S.target.x - m.x, ty = S.target.y - m.y, d = Math.hypot(tx, ty);
      if (d < 4 || (S.target.then && d < 40)) { const then = S.target.then; S.target = null; then && then.go(); }
      else { dx = tx / d; dy = ty / d; }
    }
  }
  combatStep(dt);
  const amul = actMove();
  if (!amul) { dx = 0; dy = 0; }
  const len = Math.hypot(dx, dy);
  m.moving = len > 0;
  if (CB.act && CB.act.k !== 'roll') { const a = CB.act.ang; m.dir = Math.abs(Math.cos(a)) > .6 ? Math.sign(Math.cos(a)) : Math.sin(a) < 0 ? 2 : 0; }
  if (len) {
    dx /= len; dy /= len;
    if (S.dash > 0) S.dash -= dt;
    const sp = SPEED * perk.speed(m) * amul * (S.dash > 0 ? 3 : 1), nx = m.x + dx * sp * dt, ny = m.y + dy * sp * dt;
    let moved = false;
    if (canStand(nx, m.y)) { m.x = nx; moved = true; }
    if (canStand(m.x, ny)) { m.y = ny; moved = true; }
    if (!moved && S.target) S.target = null;
    if (!CB.act) m.dir = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : dy < 0 ? 2 : 0;
    m.phase = (m.phase || 0) + dt * 12;
  }
  // boulder pushing: open when enough crew stands near it
  const I = ISLANDS[m.isl];
  if (I.cave && !S.boulders[m.isl]) {
    const bx = I.cave.x * T, by = (I.cave.y + .5) * T;
    const here = crew().filter(p => p.isl === m.isl);
    const nearB = here.filter(p => dist(p.x, p.y, bx, by) < 60).length;
    const need = perk.solo(m) ? 1 : Math.min(2, here.length);
    if (nearB >= need && dist(m.x, m.y, bx, by) < 60) { S.push += dt; if (S.push > (need === 1 ? 1.5 : 0.6)) { S.boulders[m.isl] = true; toast('Il masso rotola via! La grotta è aperta.'); } }
    else S.push = Math.max(0, S.push - dt);
    // others opened it
    for (const p of S.peers.values()) if (p.boulders.includes(m.isl)) S.boulders[m.isl] = true;
  }
  // sailing
  if (S.sailing) {
    S.sailing.t += dt;
    if (S.sailing.t > sailDur()) { const d = S.sailing.dest; S.sailing = null; $('sail').classList.add('hide'); land(d); }
  }
  refreshView(dt); peerActions(dt);
  checkSail();
  if (!$('map').classList.contains('hide')) drawMap();
  $('dashbtn').classList.toggle('hide', m.cust.pw !== 'vento');
  S.near = (S.dialog || S.sailing) ? null : nearest();
  const act = $('act');
  if (S.near) { act.classList.remove('hide'); act.textContent = S.near.label + ' (E)'; } else act.classList.add('hide');
  // crew panel
}

// ---------------------------------------------------------------- combat (souls-like)
// One player per island (the lowest id there) simulates that island's enemies and sends their state.
// Each player decides on their own if an enemy strike hits them, and sends the hits they land.
const ETYPES = {
  bandito:{n:'Bandito', hp:34, sp:105, dmg:11, r:13, reach:36, aggro:200, gold:8, look:{skin:'#d9a982', hair:'#2a1a0c', shirt:'#7a4a2a', pants:'#2a2a2a', hat:'bandana', hatc:'#9a2a2a', wp:'sciabola'}},
  mozzo:{n:'Mozzo della Marina', hp:48, sp:72, dmg:14, r:13, reach:40, aggro:210, gold:12, look:{skin:'#f1c9a5', hair:'#5a3a1a', shirt:'#9aa6b2', pants:'#33404d', hat:'navy', wp:'sciabola'}},
  fuciliere:{n:'Fuciliere', hp:36, sp:60, dmg:12, r:13, reach:250, ranged:true, aggro:260, gold:15, look:{skin:'#e8b890', hair:'#2a1a0c', shirt:'#9aa6b2', pants:'#33404d', hat:'navy', wp:'pistola'}},
  spora:{n:'Fungo Errante', hp:42, sp:55, dmg:12, r:14, reach:36, aggro:180, gold:10, beast:'shroom'},
  lupo:{n:'Lupo delle Nevi', hp:50, sp:125, dmg:14, r:14, reach:36, aggro:230, gold:14, beast:'wolf'},
  scheletro:{n:'Scheletro Maledetto', hp:64, sp:78, dmg:18, r:13, reach:42, aggro:220, gold:20, look:{skin:'#ece6d6', hair:'#ece6d6', shirt:'#3a3030', pants:'#2a2222', hat:'tricorn', hatc:'#1a1414', wp:'sciabola', style:'bald', ex:'skull'}},
  // bosses
  serpentello:{n:'Serpe delle Maree', hp:34, sp:135, dmg:10, r:13, reach:34, aggro:220, gold:9, beast:'serpent'},
  leviatano:{n:'Leviatano Abissale', hp:260, sp:70, dmg:26, r:30, reach:70, aggro:240, gold:70, beast:'serpent', scale:2.3, elite:true},
  granchio:{n:'Bruto Guscio-di-Roccia', hp:90, sp:50, dmg:20, r:18, reach:40, aggro:170, gold:18, beast:'crab', armor:.45},
  mercenario:{n:'Mercenario Mascherato', hp:52, sp:88, dmg:14, r:13, reach:40, aggro:230, gold:15, look:{skin:'#e8c8a8', hair:'#2a2a2a', shirt:'#4a4a55', pants:'#2a2a33', hat:'', wp:'sciabola', ex:'beak', style:'short'}},
  sicario:{n:'Sicario del Velo', hp:40, sp:125, dmg:11, r:12, reach:34, aggro:200, gold:16, poison:true, look:{skin:'#d9a982', hair:'#111', shirt:'#2a2233', pants:'#1a1622', hat:'hood', hatc:'#2a2233', wp:'sciabola', ex:'veil'}},
  cappabianca:{n:'Soldato Cappabianca', hp:58, sp:80, dmg:15, r:13, reach:40, aggro:240, gold:17, look:{skin:'#f1c9a5', hair:'#5a3a1a', shirt:'#f4f4f4', pants:'#d8dde4', hat:'navy', wp:'sciabola'}},
  capomaschera:{n:'Il Maestro delle Maschere', boss:true, hp:480, sp:105, dmg:20, r:20, reach:52, aggro:260, gold:250, scale:1.5, moves:['swing', 'charge', 'swing', 'shards'], look:{skin:'#e8c8a8', hair:'#111', shirt:'#3a2a4a', pants:'#1a1622', hat:'tricorn', hatc:'#1a1622', wp:'spadone', ex:'beak'}, fc:'#d8c070'},
  colosso:{n:'Il Colosso del Lamento', boss:true, survive:true, hp:900, sp:40, dmg:22, r:46, reach:90, aggro:300, gold:200, scale:1, beast:'turtle', moves:['slam', 'ring', 'charge', 'shards']},
  giada:{n:'Il Gigante di Giada', boss:true, peace:true, twin:'ambra', hp:900, sp:55, dmg:30, r:28, reach:80, aggro:320, gold:400, scale:2.6, moves:['slam', 'swing', 'slam'], look:{skin:'#c9a27a', hair:'#2f8f5a', shirt:'#3a6a4a', pants:'#2a3a2a', race:'gigante', hat:'band', hatc:'#7fd0a0', wp:'ancora', ex:'beard', style:'tail'}},
  ambra:{n:'La Gigantessa d\'Ambra', boss:true, peace:true, twin:'giada', hp:760, sp:85, dmg:24, r:26, reach:84, aggro:320, gold:400, scale:2.5, moves:['swing', 'charge', 'swing', 'swing'], look:{skin:'#e0b090', hair:'#e8a030', shirt:'#8a4a1a', pants:'#4a2a1a', race:'gigante', sex:'f', hat:'band', hatc:'#f2b632', wp:'spadone', style:'long'}},
  cacciatore:{n:'La Cacciatrice di Cenere', boss:true, hp:1100, sp:95, dmg:24, r:22, reach:60, aggro:320, gold:600, scale:1.8, moves:['smoke', 'swing', 'charge', 'smoke', 'swing'], look:{skin:'#e8c0a0', hair:'#d8d8d8', shirt:'#7a7f86', pants:'#3a3e44', sex:'f', hat:'', wp:'spadone', ex:'resp', style:'long'}, fc:'#9a9a9a'},
  duellante:{n:'La Duellante Senza Nome', boss:true, peace:true, hp:1300, sp:140, dmg:30, r:16, reach:56, aggro:340, gold:1000, scale:1.3, moves:['swing', 'charge', 'swing', 'shards', 'swing'], look:{skin:'#f1d0b5', hair:'#f4f1ea', shirt:'#f4f1ea', pants:'#d8c070', sex:'f', hat:'', wp:'sciabola', ex:'beak', style:'tail'}, fc:'#f2d870'},
  guardiano:{n:'Sentinella di Pietra', hp:70, sp:58, dmg:18, r:15, reach:44, aggro:200, gold:16, look:{skin:'#9a9a90', hair:'#6a6a60', shirt:'#5a5a52', pants:'#4a4a44', race:'roccia', wp:'spadone', style:'bald'}},
  custode:{n:'Il Custode della Soglia', boss:true, hp:520, sp:70, dmg:20, r:26, reach:62, aggro:280, gold:300, scale:2.2, moves:['slam', 'swing', 'ring', 'charge'], look:{skin:'#8a8a82', hair:'#7fe0ff', shirt:'#4a5058', pants:'#3a3e44', race:'roccia', wp:'ancora', hat:'band', hatc:'#7fe0ff', style:'bald'}, fc:'#7fe0ff'},
  ruggine:{n:'Capo Ruggine, re dei banditi', boss:true, hp:320, sp:85, dmg:16, r:20, reach:52, aggro:260, gold:150, scale:1.5, moves:['swing', 'swing', 'charge'], look:{skin:'#c98a5a', hair:'#8a3a1a', shirt:'#5a2a1a', pants:'#2a2a2a', hat:'tricorn', hatc:'#5a3a1a', wp:'spadone', ex:'patch'}},
  madre:{n:'Madre Spora', boss:true, hp:750, sp:45, dmg:20, r:30, reach:70, aggro:300, gold:400, scale:2.4, beast:'shroom', moves:['slam', 'ring', 'swing', 'shards']},
  ferraglia:{n:'Vice-Ammiraglio Ferraglia', boss:true, hp:950, sp:80, dmg:24, r:24, reach:64, aggro:300, gold:600, scale:1.9, moves:['swing', 'charge', 'slam', 'swing'], look:{skin:'#e8b890', hair:'#ddd', shirt:'#f4f4f4', pants:'#33404d', hat:'navy', wp:'spadone', ex:'beard'}},
  zanna:{n:'Re Zanna di Brina, Signore della Guerra', boss:true, hp:1100, sp:95, dmg:24, r:22, reach:60, aggro:300, gold:800, scale:1.8, moves:['shards', 'charge', 'ring', 'swing'], look:{skin:'#cfe3f0', hair:'#ffffff', shirt:'#2f5a8a', pants:'#1e2a3a', hat:'band', hatc:'#9fe3ff', wp:'spadone', ex:'scar'}, fc:'#d8f4ff'},
  barbacenere:{n:'Barbacenere, Imperatore dei Mari', boss:true, hp:1600, sp:90, dmg:28, r:26, reach:70, aggro:320, gold:2000, scale:2.1, moves:['slam', 'charge', 'ring', 'shards', 'swing'], look:{skin:'#b07a50', hair:'#3a3a3a', shirt:'#1a1a1a', pants:'#3a1a1a', hat:'tricorn', hatc:'#111', wp:'ancora', ex:'beard'}, fc:'#ff7a2a'},
};
const SPAWNS = [
  {list:[['bandito', 3]], boss:['ruggine']},
  {list:[['spora', 5], ['bandito', 2]], boss:['madre']},
  {list:[['mozzo', 4], ['fuciliere', 3]], boss:['ferraglia']},
  {list:[['lupo', 5], ['mozzo', 2]], boss:['zanna']},
  {list:[['scheletro', 6]], boss:['barbacenere']},
  {list:[['serpentello', 1]], boss:['cacciatore']},
  {list:[['scogliera', 1]], boss:['rook']},
];
Object.assign(ETYPES, {
  scogliera:{n:'Predatore della Scogliera', hp:40, sp:110, dmg:11, r:15, reach:38, aggro:210, gold:9, beast:'crab', col:['#e8706a', '#8a2a3a', '#f2a03a']},
  anguilla:{n:'Anguilla Abissale', hp:46, sp:150, dmg:13, r:13, reach:36, aggro:190, gold:11, beast:'serpent', col:['#1a3a4a', '#3a8a9a']},
  lama:{n:'Lama dei Coltelli Dorati', hp:46, sp:100, dmg:12, r:13, reach:38, aggro:220, gold:12, look:{skin:'#e0b090', hair:'#3a2a1a', shirt:'#2a2a33', pants:'#5a4a2a', hat:'bandana', hatc:'#e8b030', wp:'sciabola', ex:'scar'}},
  tiratore:{n:'Tiratore dei Coltelli Dorati', hp:38, sp:62, dmg:12, r:13, reach:260, ranged:true, aggro:280, gold:15, look:{skin:'#c98a5a', hair:'#1a1a1a', shirt:'#2a2a33', pants:'#5a4a2a', hat:'tricorn', hatc:'#e8b030', wp:'pistola'}},
  sable:{n:'Sable Wren, la Lama Silenziosa', boss:true, hp:560, sp:165, dmg:19, r:14, reach:48, aggro:260, gold:300, scale:1.25, moves:['swing', 'charge', 'swing', 'charge', 'shards'], look:{skin:'#d8c0a8', hair:'#1a1a22', shirt:'#2a2a3a', pants:'#1a1a22', sex:'f', hat:'hood', hatc:'#1a1a22', wp:'sciabola', style:'long'}, fc:'#e8b030'},
  rook:{n:'Rook Vane, il Collezionista', boss:true, collector:true, hp:950, sp:92, dmg:27, r:22, reach:60, aggro:360, gold:650, scale:1.75, moves:['swing', 'slam', 'charge', 'slam', 'swing'], look:{skin:'#c98a5a', hair:'#7a3a1a', shirt:'#8a5a2a', pants:'#3a2a1a', hat:'tricorn', hatc:'#e8b030', wp:'ancora', ex:'beard'}, fc:'#e8b030'},
});
const MOVES = {
  swing:{wind:.6, act:.15, rec:.6, range:1},
  slam:{wind:1.0, act:.15, rec:.9, range:1.6},
  charge:{wind:.7, act:.45, rec:.8, range:5},
  ring:{wind:.9, act:.1, rec:.9, range:6},
  shards:{wind:.65, act:.1, rec:.7, range:6},
  shot:{wind:.8, act:.1, rec:1.2, range:1},
  smoke:{wind:.9, act:.1, rec:.8, range:5},
};
const MOVE_CODE = Object.keys(MOVES), ST = ['idle', 'chase', 'wind', 'act', 'rec', 'stag', 'dead'];
// reachable tiles from each dock, for spawns, lighthouses, treasure and bosses
ISLANDS.forEach((I, i) => {
  const M = I.map, seen = new Uint8Array(MW * MH), st = [I.dock.y0 * MW + I.dock.x];
  if (I.hollowIn) { const hk = I.hollowIn[1] * MW + I.hollowIn[0]; seen[hk] = 1; st.push(hk); }
  const ok = (x, y) => { const t = M.at(x, y); return t !== 0 && t !== 9 && t !== 5 && !(I.cave && Math.floor(I.cave.x) === x && Math.floor(I.cave.y) === y); };
  seen[st[0]] = 1;
  while (st.length) { const k = st.pop(), x = k % MW, y = (k - x) / MW; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (ok(nx, ny) && !seen[ny * MW + nx]) { seen[ny * MW + nx] = 1; st.push(ny * MW + nx); } } }
  const tiles = []; for (let k = 0; k < MW * MH; k++) if (seen[k] && M.g[k] !== 4) tiles.push([k % MW, Math.floor(k / MW)]);
  const snap = (tx, ty) => { let b = tiles[0], bd = 1e9; for (const t of tiles) { const d = dist(t[0], t[1], tx, ty); if (d < bd) { bd = d; b = t; } } return [(b[0] + .5) * T, (b[1] + .5) * T]; };
  const sp = SPAWNS[i], r = rng(I.seed + 99), dock = [I.dock.x, I.dock.y0];
  if (I.whale) { // quest things must stand on open ground
    const free = (x, y) => { const t = M.at(Math.floor(x), Math.floor(y)); return t === 1 || t === 2 || t === 3; };
    for (const k in I.spots) if (!free(...I.spots[k])) { const [a, b] = snap(...I.spots[k]); I.spots[k] = [a / T, b / T]; }
    for (const n of I.npcs) if (!free(n.x, n.y)) { const [a, b] = snap(n.x, n.y); n.x = a / T; n.y = b / T; }
    I.hollowOut = snap(...I.hollowIn); I.mouth = snap(I.whaleHead[0] - 1, I.whaleHead[1] + 2);
  }
  const boss = snap(...I.bossAt), bt = [boss[0] / T, boss[1] / T];
  I.faros = [[(I.dock.x - 1) * T, (I.dock.y0 - .3) * T], snap(bt[0] + (dock[0] - bt[0]) * .12, bt[1] + (dock[1] - bt[1]) * .12), ...I.villages.map(v => [v.faro[0] * T, v.faro[1] * T])];
  I.faroNames = ['Faro del Molo', 'Faro della Sfida', ...I.villages.map(v => 'Faro di ' + v.name)];
  I.faroLock = {};
  if (I.beacon) { I.faroLock[I.faros.length] = 'salita'; I.faros.push([(I.beacon[0] - 3) * T, (I.beacon[1] + 1) * T]); I.faroNames.push('L\'Ultimo Faro'); }
  if (I.whale) { const nb = I.bld.find(b => b.label === 'Vedetta Nord'), sb = I.bld.find(b => b.label === 'Vedetta Sud');
    I.faros.push(snap(nb.x - 2, nb.y + nb.h + 2)); I.faroNames.push('Faro della Vedetta Nord');
    I.faroLock[I.faros.length] = 'meccanismo'; I.faros.push(snap(sb.x - 2, sb.y + sb.h + 2)); I.faroNames.push('Faro della Vedetta Sud'); }
  if (I.spiral) { const a = I.bld.find(b => b.k === 'arch'); I.soglia = [(a.x + a.w / 2) * T, (a.y + a.h + 1) * T]; I.faroLock[I.faros.length] = 'faro'; I.faros.push(snap(a.x - 3, a.y + a.h + 3)); I.faroNames.push('Faro della Corona'); }
  const safe = [[...dock, 30], ...I.villages.map(v => [v.x, v.y, 22]), ...I.npcs.filter(n => !n.lines).map(n => [n.x, n.y, 8]), [...bt, 14], [I.faros[1][0] / T, I.faros[1][1] / T, 8]];
  if (I.beacon) safe.push([...I.beacon, 16]); if (I.ridge) safe.push([...I.ridge, 20]); for (const xb of I.xboss || []) safe.push([...xb.at, 10]);
  const cand = tiles.filter(([x, y]) => safe.every(([sx, sy, rad]) => Math.abs(x - sx) > rad || Math.abs(y - sy) > rad));
  // enemies: packs spread over the wild, more of them than in a village-sized island
  const bag = []; for (const [type, cnt] of sp.list) for (let k = 0; k < cnt; k++) bag.push(type);
  I.spawns = [];
  const N = Math.min(320, Math.round(cand.length / 420)), taken = new Set();
  let id = i * 1000;
  for (let k = 0; k < N * 3 && I.spawns.length < N; k++) {
    const [x, y] = cand[Math.floor(r() * cand.length)], key = (x >> 3) + ',' + (y >> 3);
    if (taken.has(key)) continue; taken.add(key);
    let type = bag[Math.floor(r() * bag.length)];
    if (I.pick) type = I.pick(x, y, r());
    else if (I.area) { // the mountain: each area has its own enemies
      const ar = I.area(x, y), q = r();
      type = ar === 'tides' ? (q < .07 && Math.hypot((x - I.spiral.cx) / I.spiral.rx, (y - I.spiral.cy) / I.spiral.ry) > .86 ? 'leviatano' : q < .55 ? 'serpentello' : 'granchio')
        : ar === 'cliffs' ? (q < .6 ? 'mercenario' : q < .85 ? 'sicario' : 'granchio') : ar === 'hollow' ? (q < .55 ? 'serpentello' : 'sicario')
        : ar === 'beacon' ? 'cappabianca' : ar === 'ridge' || ar === 'crown' ? null : (q < .5 ? 'mercenario' : 'cappabianca');
      if (!type) continue;
    }
    I.spawns.push({id:id++, type, x:(x + .5) * T, y:(y + .5) * T});
  }
  (I.xboss || []).forEach((xb, k) => { const at = snap(...xb.at); I.spawns.push({id:i * 1000 + 990 + k, type:xb.type, x:at[0], y:at[1]}); });
  I.spawns.push({id:i * 1000 + 999, type:sp.boss[0], x:boss[0], y:boss[1]});
  // forgotten chests full of doubloons
  I.caches = [];
  for (let k = 0; k < 3000 && I.caches.length < 30; k++) {
    const [x, y] = cand[Math.floor(r() * cand.length)];
    if (I.caches.some(([cx, cy]) => dist(cx, cy, x, y) < 30)) continue;
    I.caches.push([x + .5, y + .5]);
  }
});

// --- my combat stats (character stats + levels bought at lighthouses)
function myStats(){ const s = {...S.me.cust.stats}; for (const k in (S.prog.lvl || {})) s[k] = clamp((s[k] || 5) + S.prog.lvl[k], 5, 100); return s; }
function cstats(){
  const s = myStats(), w = WPN[curWpn()], unarmed = !w, E = eqBonus(), guard = CB.guard > performance.now() ? .3 : 0;
  const styleMul = unarmed && ['calci', 'marea', 'artiglio', 'perforante'].includes(S.me.style) ? 1.3 : 1;
  const wMul = w ? 1 + w.s * .12 : 1;
  const buff = S.buff > performance.now() ? 1.35 : 1;
  const R = hasRelic, hpM = 1 + (R('canto') ? .12 : 0) + (R('cenere') ? .1 : 0) + (R('gigante') ? .15 : 0), dM = 1 + (R('arpione') ? .15 : 0) + (R('pugnali') ? .08 : 0) + (R('cenere') ? .1 : 0) + (R('lama') ? .2 : 0) + (R('gigante') ? .1 : 0);
  return {mhp:Math.round((80 + s.vit * 8 + s.end * 2) * hpM + E.hp), msta:Math.round((70 + s.end * 2.5) * (R('pugnali') ? 1.1 : 1) + E.sta), light:(6 + s.str * .6 + s.tec * .25) * styleMul * wMul * buff * dM * (1 + E.dmg),
    red:Math.min(.6 + guard, (s.end * .5 + s.vit * .3) / 100 + (R('armatura') ? .1 : 0) + E.red + guard), heal:.3 + s.wil * .008 + E.heal, ranged:S.me.style === 'mira' && (!w || w.k === 'gun'), s};
}
const CB = {hp:100, sta:100, flasks:3, act:null, staT:0, inv:0, dead:0, kb:null, safe:null, seq:0, hitsOut:[], acSeq:0, ac:null, skillT:0, banner:null, nums:[], shake:0, proj:[], gotHit:new Set(), dmgd:new Map(), prevDead:new Map()};
S.buff = 0;
function resetCombat(){ const c = cstats(); CB.hp = c.mhp; CB.sta = c.msta; CB.flasks = 3; CB.act = null; CB.dead = 0; }

// --- enemy simulation (only on the island's warden)
let SIM = null;
const EV = new Map(); // id -> enemy as everyone sees it
function wardenId(){
  if (S.sailing) return null;
  let best = S.me.id;
  for (const [id, p] of S.peers) if (p.isl === S.me.isl && id < best) best = id;
  return best;
}
function freshEnemy(sp){ const t = ETYPES[sp.type]; return {id:sp.id, type:sp.type, x:sp.x, y:sp.y, hx:sp.x, hy:sp.y, hp:t.hp, st:0, t:0, a:Math.PI / 2, n:0, mv:0, tx:sp.x, ty:sp.y, tgt:null, deadT:0, cd:0, ang:0}; }
function initSim(isl){
  const I = ISLANDS[isl];
  SIM = {isl, en:I.spawns.map(sp => { const e = freshEnemy(sp), v = EV.get(sp.id); if (v && v.isl === isl) { e.x = v.x; e.y = v.y; e.hp = v.hp; e.st = v.st === 6 ? 6 : 0; e.deadT = v.st === 6 ? performance.now() : 0; } return e; }), proj:[], pid:1, seen:new Map()};
  for (const [id, p] of S.peers) SIM.seen.set(id, Math.max(0, ...p.hits.map(h => h[0])));
}
function landOk(I, x, y){ const t = I.map.at(Math.floor(x / T), Math.floor(y / T)); return t !== 0 && t !== 9 && t !== 5; }
function simStep(dt){
  const I = ISLANDS[SIM.isl], now = performance.now();
  const players = [{id:S.me.id, x:S.me.x, y:S.me.y, dead:CB.dead > 0}, ...[...S.peers].filter(([, p]) => p.isl === SIM.isl).map(([id, p]) => ({id, x:p.x, y:p.y, dead:p.dead}))].filter(p => !p.dead);
  // hits from other players
  for (const [id, p] of S.peers) {
    const last = SIM.seen.get(id) || 0; let mx = last;
    for (const [seq, eid, dmg, heavy] of p.hits) if (seq > last) { applyHit(eid, dmg, heavy); mx = Math.max(mx, seq); }
    SIM.seen.set(id, mx);
  }
  for (const e of SIM.en) {
    const ty = ETYPES[e.type], ph2 = ty.boss && e.hp < ty.hp / 2, spd = ph2 ? 1.25 : 1;
    if (e.st === 6) { if (now - e.deadT > (ty.boss ? 300000 : 120000)) Object.assign(e, freshEnemy(I.spawns.find(s => s.id === e.id))); continue; }
    if (ty.peace && !e.ang) { e.st = 0; continue; }
    if (ty.twin) { const tw = SIM.en.find(o => o.type === ty.twin); e.enr = tw && tw.st === 6 && ty.twin ? 1 : 0; }
    const spd2 = spd * (e.enr ? 1.5 : 1);
    e.t -= dt * spd2; e.cd -= dt;
    let tg = null, td = 1e9;
    for (const p of players) { const d = dist(p.x, p.y, e.x, e.y); if (d < td) { td = d; tg = p; } }
    const leash = dist(e.x, e.y, e.hx, e.hy) > (ty.boss ? 380 : 420);
    if (ty.survive && e.st !== 0) { e.hp -= dt * ty.hp / 75; if (e.hp <= 0) { e.hp = 0; e.st = 6; e.deadT = now; continue; } }
    if (e.grabT > 0) e.grabT -= dt;
    if (ty.collector && e.st === 1 && I.mouth && (!tg || td > ty.reach * 2.2)) {
      const wx = I.mouth[0], wy = I.mouth[1], dw = dist(e.x, e.y, wx, wy);
      if (dw < 170) { e.hp = Math.min(ty.hp, e.hp + ty.hp * .25); e.grabT = 1.5; e.x = e.hx; e.y = e.hy; }
      else { e.a = Math.atan2(wy - e.y, wx - e.x); moveE(I, e, Math.cos(e.a), Math.sin(e.a), ty.sp * 1.1 * dt); }
      continue;
    }
    if (e.st === 0 || e.st === 1) {
      if (tg && td < ty.aggro && !leash) {
        e.st = 1; e.a = Math.atan2(tg.y - e.y, tg.x - e.x);
        const mvName = ty.boss ? ty.moves[Math.floor(Math.random() * ty.moves.length)] : ty.ranged ? 'shot' : 'swing';
        const M = MOVES[mvName], rng0 = ty.ranged ? ty.reach : ty.reach * M.range;
        if (td < rng0 && e.cd <= 0) { e.st = 2; e.t = M.wind; e.mv = MOVE_CODE.indexOf(mvName); e.tx = tg.x; e.ty = tg.y; }
        else if (td > ty.r + 14) moveE(I, e, Math.cos(e.a), Math.sin(e.a), ty.sp * spd * dt);
      } else {
        e.st = 0; const dh = dist(e.x, e.y, e.hx, e.hy);
        if (dh > 6) { const a = Math.atan2(e.hy - e.y, e.hx - e.x); moveE(I, e, Math.cos(a), Math.sin(a), ty.sp * .8 * dt); if (leash) e.hp = Math.min(ty.hp, e.hp + ty.hp * dt * .2); }
      }
    } else if (e.st === 2 && e.t <= 0) { // strike
      const mv = MOVE_CODE[e.mv], M = MOVES[mv];
      if (mv !== 'charge' && mv !== 'slam' && tg) { e.tx = tg.x; e.ty = tg.y; }
      e.a = Math.atan2(e.ty - e.y, e.tx - e.x);
      e.st = 3; e.t = M.act; e.n++; e.sx = e.x; e.sy = e.y;
      const dmg = ty.dmg * (ph2 ? 1.2 : 1) * (e.enr ? 1.4 : 1);
      if (mv === 'smoke') for (let k = 0; k < (ph2 ? 7 : 3); k++) { const a = e.a + (k - (ph2 ? 3 : 1)) * .5; SIM.proj.push({id:SIM.pid++, x:e.x, y:e.y - 10, vx:Math.cos(a) * 95, vy:Math.sin(a) * 95, dmg:dmg * .5, life:3.4, c:'#8a8a8a', k:1}); }
      if (mv === 'ring') for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; SIM.proj.push({id:SIM.pid++, x:e.x, y:e.y - 10, vx:Math.cos(a) * 190, vy:Math.sin(a) * 190, dmg, life:2.2, c:ty.fc || '#c24b7a'}); }
      if (mv === 'shards') for (let k = -1; k <= 1; k++) { const a = e.a + k * .22; SIM.proj.push({id:SIM.pid++, x:e.x, y:e.y - 10, vx:Math.cos(a) * 280, vy:Math.sin(a) * 280, dmg, life:2, c:ty.fc || '#9fe3ff'}); }
      if (mv === 'shot') SIM.proj.push({id:SIM.pid++, x:e.x, y:e.y - 14, vx:Math.cos(e.a) * 320, vy:Math.sin(e.a) * 320, dmg, life:1.2, c:'#333'});
    } else if (e.st === 3) {
      if (MOVE_CODE[e.mv] === 'charge') moveE(I, e, Math.cos(e.a), Math.sin(e.a), 430 * dt);
      if (e.t <= 0) { e.st = 4; e.t = MOVES[MOVE_CODE[e.mv]].rec; }
    } else if ((e.st === 4 || e.st === 5) && e.t <= 0) { e.st = 1; e.cd = ty.boss ? .2 : .5; }
  }
  for (const p of SIM.proj) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  SIM.proj = SIM.proj.filter(p => p.life > 0);
}
function moveE(I, e, dx, dy, d){
  const nx = e.x + dx * d, ny = e.y + dy * d;
  if (landOk(I, nx, e.y)) e.x = nx;
  if (landOk(I, e.x, ny)) e.y = ny;
}
function applyHit(eid, dmg, heavy){
  const e = SIM && SIM.en.find(e => e.id === eid); if (!e || e.st === 6) return;
  const ty = ETYPES[e.type];
  if (ty.peace && !e.ang) { e.ang = 1; if (ty.twin) for (const o of SIM.en) if (o.type === ty.twin) o.ang = 1; }
  if (ty.survive) { if (e.st === 0) e.st = 1; return; }
  e.hp -= clamp(dmg, 0, 400) * (1 - (ty.armor && !heavy ? ty.armor : 0));
  if (heavy && !ty.boss && (e.st === 1 || e.st === 0 || e.st === 4)) { e.st = 5; e.t = .45; }
  if (e.st === 0) e.st = 1;
  if (e.hp <= 0) { e.hp = 0; e.st = 6; e.deadT = performance.now(); }
}
// compact form sent over the network
function simPacket(){
  if (!SIM) return null;
  const I = ISLANDS[SIM.isl], act = SIM.en.filter(e => e.st !== 6 && (e.st !== 0 || e.ang || e.hp < ETYPES[e.type].hp || Math.abs(e.x - e.hx) + Math.abs(e.y - e.hy) > 4));
  return {i:SIM.isl, d:SIM.en.filter(e => e.st === 6).map(e => e.id).slice(0, 600), e:act.slice(0, 100).map(e => [e.id, Math.round(e.x), Math.round(e.y), Math.ceil(e.hp), e.st, Math.round(e.a * 100), e.n, e.mv, Math.round(e.tx), Math.round(e.ty), (e.ang ? 1 : 0) + (e.enr ? 2 : 0) + (e.grabT > 0 ? 4 : 0)]),
    p:SIM.proj.slice(0, 60).map(p => [p.id, Math.round(p.x), Math.round(p.y), Math.round(p.vx), Math.round(p.vy), Math.round(p.dmg), p.k || 0])};
}
// what everyone sees: refresh EV from the simulation or from the warden's packet
let lastPkt = null, pktAt = 0;
function refreshView(dt){
  const wid = wardenId(), isl = S.me.isl;
  if (wid === S.me.id) { if (!SIM || SIM.isl !== isl) initSim(isl); simStep(dt); }
  else SIM = null;
  let list = null, proj = null;
  if (SIM) { list = SIM.en.map(e => ({id:e.id, type:e.type, x:e.x, y:e.y, hp:e.hp, st:e.st, a:e.a, n:e.n, mv:e.mv, tx:e.tx, ty:e.ty, ang:e.ang, enr:e.enr})); proj = SIM.proj.map(p => ({...p})); }
  else {
    const w = wid && S.peers.get(wid);
    if (w && w.en && w.en.i === isl) { if (w.en !== lastPkt) { lastPkt = w.en; pktAt = performance.now(); } }
    if (lastPkt && lastPkt.i === isl) {
      const I = ISLANDS[isl], byId = new Map(I.spawns.map(sp => [sp.id, sp])), out = new Map();
      for (const sp of I.spawns) out.set(sp.id, {id:sp.id, type:sp.type, x:sp.x, y:sp.y, hp:ETYPES[sp.type].hp, st:0, ang:0});
      for (const id of lastPkt.d || []) { const e = out.get(id); if (e) { e.st = 6; e.hp = 0; } }
      for (const a of lastPkt.e) { const sp = byId.get(a[0]); if (sp) out.set(a[0], {id:a[0], type:sp.type, x:a[1], y:a[2], hp:a[3], st:a[4], a:a[5] / 100, n:a[6], mv:a[7], tx:a[8], ty:a[9], ang:(a[10] | 0) & 1, enr:(a[10] | 0) & 2 ? 1 : 0, grab:(a[10] | 0) & 4 ? 1 : 0}); }
      list = [...out.values()];
      const age = (performance.now() - pktAt) / 1000;
      proj = lastPkt.p.map(a => ({id:a[0], x:a[1] + a[3] * age, y:a[2] + a[4] * age, vx:a[3], vy:a[4], dmg:a[5], k:a[6] || 0}));
    }
  }
  if (!list) { list = ISLANDS[isl].spawns.map(sp => ({...freshEnemy(sp)})); proj = []; }
  for (const e of list) {
    const v = EV.get(e.id);
    if (!v || v.isl !== isl) { EV.set(e.id, {a:Math.PI / 2, n:0, mv:0, tx:e.x, ty:e.y, ...e, isl, rx:e.x, ry:e.y, flash:0, seenN:e.n}); continue; }
    if (e.n != null && e.n !== v.n) enemyStrike(v, e);
    if (e.st === 6 && v.st !== 6) enemyDied(e);
    Object.assign(v, e);
  }
  for (const [id, v] of EV) if (v.isl !== isl) EV.delete(id);
  CB.eproj = proj || [];
  for (const v of EV.values()) { const k = SIM ? 1 : .25; v.rx += (v.x - v.rx) * k; v.ry += (v.y - v.ry) * k; if (v.flash > 0) v.flash -= dt; }
}
// an enemy has just struck: does it hit me?
function enemyStrike(v, e){
  if (CB.dead || S.sailing) return;
  const ty = ETYPES[e.type], mv = MOVE_CODE[e.mv], m = S.me, ph2 = ty.boss && e.hp < ty.hp / 2, dmg = ty.dmg * (ph2 ? 1.2 : 1) * (e.enr ? 1.4 : 1), hp0 = CB.hp;
  if (mv === 'swing') {
    const d = dist(m.x, m.y, e.x, e.y), a = Math.atan2(m.y - e.y, m.x - e.x), da = Math.abs(((a - e.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (d < ty.reach + 12 && da < 1.2) hurt(dmg, e.x, e.y);
  } else if (mv === 'slam') { if (dist(m.x, m.y, e.x, e.y) < ty.reach * 1.5) hurt(dmg * 1.4, e.x, e.y); }
  else if (mv === 'charge') {
    const ax = v.x, ay = v.y, bx = ax + Math.cos(e.a) * 200, by = ay + Math.sin(e.a) * 200;
    const t = clamp(((m.x - ax) * (bx - ax) + (m.y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1), 0, 1);
    if (dist(m.x, m.y, ax + (bx - ax) * t, ay + (by - ay) * t) < ty.r + 16) hurt(dmg * 1.2, ax, ay);
  }
  if (ty.poison && CB.hp < hp0 && !CB.dead) { CB.poison = 4; num('veleno!', m.x, m.y - 64, '#9adf5a'); }
}
function enemyDied(e){
  const t = CB.dmgd.get(e.id), ty = ETYPES[e.type];
  if ((t && performance.now() - t < 20000) || (ty.survive && dist(e.x, e.y, S.me.x, S.me.y) < 700 && CB.dead <= 0)) {
    S.prog.gold = (S.prog.gold || 0) + ty.gold; num('+' + ty.gold + ' dobloni', S.me.x, S.me.y - 60, '#f2b632'); killEffects(e);
    if (ty.boss && e.id % 1000 === 999) { S.prog.bosses = S.prog.bosses || {}; S.prog.bosses[S.me.isl] = true; }
    if (ty.boss) { mqEvent('boss', e.type); CB.banner = {t:'GRANDE NEMICO ABBATTUTO', sub:ty.n, at:performance.now()}; }
    saveProg(); lootRoll(ty.boss ? 'boss' : 'mob');
  } else if (ty.boss) CB.banner = {t:'GRANDE NEMICO ABBATTUTO', sub:ty.n, at:performance.now()};
}
function num(t, x, y, c){ CB.nums.push({t, x, y, c, at:performance.now()}); }

// --- me getting hurt, dying, drowning
function hurt(dmg, fx, fy){
  if (CB.dead || CB.inv > 0) { if (CB.inv > 0 && CB.act && CB.act.k === 'roll') num('schivato', S.me.x, S.me.y - 50, '#fff'); return; }
  const c = cstats(), d = Math.round(dmg * (1 - c.red));
  CB.hp -= d; CB.shake = .25; num('-' + d, S.me.x, S.me.y - 50, '#ff5a3a');
  const a = Math.atan2(S.me.y - fy, S.me.x - fx); CB.kb = {vx:Math.cos(a) * 260, vy:Math.sin(a) * 260, t:.14};
  if (CB.act && CB.act.k !== 'roll') CB.act = null;
  CB.inv = .35;
  if (CB.hp <= 0) die('Sei affondato');
}
function die(why){
  if (CB.dead) return;
  CB.hp = 0; CB.dead = 3; CB.why = why;
  S.prog.drop = (S.prog.gold || 0) > 0 ? {isl:S.me.isl, x:Math.round(CB.safe ? CB.safe[0] : S.me.x), y:Math.round(CB.safe ? CB.safe[1] : S.me.y), g:S.prog.gold} : null;
  S.prog.gold = 0; saveProg();
}
function respawn(){
  const I = ISLANDS[S.me.isl], f = (S.prog.rest && S.prog.rest.isl === S.me.isl) ? I.faros[S.prog.rest.f] : I.faros[0];
  S.me.x = f[0] + 20; S.me.y = f[1] + 20; resetCombat(); CB.inv = 2;
}
function deepWater(x, y){
  const I = ISLANDS[S.me.isl], tx = Math.floor(x / T), ty = Math.floor(y / T);
  if (I.map.at(tx, ty) !== 0) return false;
  return !walkable(x, y);
}

// --- my actions
const ACT = {light:{dur:.38, hit:.12, sta:14}, heavy:{dur:.75, hit:.38, sta:28}, roll:{dur:.42, sta:20}, heal:{dur:.9, sta:0}, skill:{dur:.5, hit:.2, sta:30}};
function aimAngle(){
  if (S.aim != null) return S.aim;
  const d = S.me.dir; return d === 1 ? 0 : d === -1 ? Math.PI : d === 2 ? -Math.PI / 2 : Math.PI / 2;
}
function doAct(k, slot = 0){
  if (!S.started || CB.dead || S.sailing || S.dialog || !$('map').classList.contains('hide')) return;
  if (CB.act && !(CB.act.k !== 'roll' && CB.act.t > CB.act.dur * .7 && k === 'roll')) return; // roll can cancel the end of an attack
  const A = ACT[k];
  if (k === 'heal' && CB.flasks <= 0) { toast('Niente rum! Riposa a un faro per riempire le borracce.'); return; }
  if (k === 'skill' && !canCast(slot)) return;
  const sta = k === 'skill' ? SLOT.sta[slot] : A.sta;
  if (CB.sta < sta * .5) return;
  CB.sta -= sta; CB.staT = .7;
  const K = S.keys, mx = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0), my = (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0);
  const ang = k === 'roll' ? (mx || my ? Math.atan2(my, mx) : aimAngle()) : aimAngle();
  CB.act = {k, t:0, dur:A.dur, ang, done:false, slot};
  if (k === 'roll') CB.inv = .3;
  if (k === 'skill') CB.cd[slot] = performance.now() + SLOT.cd[slot] * 1000;
  CB.acSeq++; CB.ac = [['light', 'heavy', 'roll', 'heal', 'skill'].indexOf(k), CB.acSeq, Math.round(ang * 100)]; if (k === 'skill') CB.ac.push(slot);
  S.target = null;
}
function myHit(eid, dmg, heavy){
  dmg = Math.round(dmg);
  CB.seq++; CB.hitsOut.push([CB.seq, eid, dmg, heavy ? 1 : 0]); if (CB.hitsOut.length > 14) CB.hitsOut.shift();
  CB.dmgd.set(eid, performance.now());
  if (SIM) applyHit(eid, dmg, heavy);
  const v = EV.get(eid); if (v) { v.flash = .12; num(String(dmg), v.rx, v.ry - 40, heavy ? '#ffd23f' : '#fff'); }
}
function strikeArc(range, arc, dmg, heavy){
  const m = S.me, a0 = CB.act.ang;
  for (const v of EV.values()) {
    if (v.st === 6) continue; const ty = ETYPES[v.type];
    const d = dist(m.x, m.y, v.rx, v.ry), a = Math.atan2(v.ry - m.y, v.rx - m.x), da = Math.abs(((a - a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (d < range + ty.r * (ty.scale || 1) && (da < arc || d < ty.r * (ty.scale || 1) + 8)) myHit(v.id, dmg, heavy);
  }
}
function shoot(dmg, speed, col, size){ CB.proj.push({x:S.me.x, y:S.me.y - 18, vx:Math.cos(CB.act.ang) * speed, vy:Math.sin(CB.act.ang) * speed, dmg, life:1.1, c:col, s:size}); }
function fruitClass(){ const f = S.me.cust.fruit; if (f === 'custom') return S.me.cfc || 'ignoto'; return FRUIT[f] ? FRUIT[f][2] : ''; }
function combatStep(dt){
  const m = S.me, c = cstats();
  if (CB.dead > 0) { CB.dead -= dt; if (CB.dead <= 0) respawn(); return; }
  if (CB.inv > 0) CB.inv -= dt;
  uiStep(dt);
  if (CB.staT > 0) CB.staT -= dt; else CB.sta = Math.min(c.msta, CB.sta + 38 * dt);
  CB.hp = Math.min(CB.hp, c.mhp);
  if (CB.poison > 0) { CB.poison -= dt; CB.hp -= 3 * dt; if (CB.hp <= 0) die('Il veleno del Velo ti ha finito'); }
  if (S.me.isl === MOUNT) crownHazards(dt);
  if (CB.kb) { // knockback can push you into the sea
    const nx = m.x + CB.kb.vx * dt, ny = m.y + CB.kb.vy * dt, I = ISLANDS[m.isl];
    { const tt = I.map.at(Math.floor(nx / T), Math.floor(ny / T)); if (tt !== 9 && tt !== 5) { m.x = nx; m.y = ny; } }
    CB.kb.t -= dt; if (CB.kb.t <= 0) CB.kb = null;
  }
  if (deepWater(m.x, m.y)) {
    CB.wet = (CB.wet || 0) + dt;
    if (S.me.cust.fruit) { if (CB.wet > .6) die('Il mare ti ha preso: chi mangia un Frutto non sa nuotare'); }
    else if (CB.wet > .5 && CB.safe) { m.x = CB.safe[0]; m.y = CB.safe[1]; CB.hp -= Math.round(c.mhp * .1); CB.wet = 0; toast('Nuoti fino a riva.'); if (CB.hp <= 0) die('Sei affondato'); }
  } else { CB.wet = 0; if (canStand(m.x, m.y)) CB.safe = [m.x, m.y]; }
  const A = CB.act;
  if (A) {
    A.t += dt;
    if (A.k === 'roll') { const sp = 360 * (1 - A.t / A.dur * .6), nx = m.x + Math.cos(A.ang) * sp * dt, ny = m.y + Math.sin(A.ang) * sp * dt; if (canStand(nx, m.y)) m.x = nx; if (canStand(m.x, ny)) m.y = ny; }
    if (!A.done && ACT[A.k].hit != null && A.t >= ACT[A.k].hit) {
      A.done = true;
      if (A.k === 'light') { if (c.ranged) shoot(c.light * 1.1, 520, '#333', 3); else strikeArc(46, 1.1, c.light, false); }
      if (A.k === 'heavy') { if (c.ranged) shoot(c.light * 2.4, 620, '#d6402b', 5); else strikeArc(56, 1.4, c.light * 2.2, true); }
      if (A.k === 'skill') castMove(A.slot, A.ang);
    }
    if (A.k === 'heal' && !A.done && A.t > .6) { A.done = true; CB.flasks--; const h = Math.round(c.mhp * c.heal); CB.hp = Math.min(c.mhp, CB.hp + h); num('+' + h, m.x, m.y - 50, '#5adf7a'); }
    if (A.t >= A.dur) CB.act = null;
  }
  // my projectiles
  for (const p of CB.proj) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    for (const v of EV.values()) if (v.st !== 6 && p.life > 0 && dist(p.x, p.y, v.rx, v.ry - 16) < ETYPES[v.type].r * (ETYPES[v.type].scale || 1) + p.s) { myHit(v.id, p.dmg, p.s > 4); p.life = 0; }
  }
  CB.proj = CB.proj.filter(p => p.life > 0);
  // enemy projectiles hitting me
  for (const p of CB.eproj) if (!CB.gotHit.has(p.id) && dist(p.x, p.y, m.x, m.y - 14) < (p.k === 1 ? 34 : 16)) { CB.gotHit.add(p.id); hurt(p.dmg * (p.k === 1 && hasRelic('filtro') ? .4 : 1), p.x - p.vx, p.y - p.vy); }
  if (CB.gotHit.size > 400) CB.gotHit.clear();
  // pick up my wreck
  const D = S.prog.drop;
  if (D && D.isl === m.isl && dist(D.x, D.y, m.x, m.y) < 30) { S.prog.gold = (S.prog.gold || 0) + D.g; num('+' + D.g + ' dobloni recuperati', m.x, m.y - 60, '#f2b632'); S.prog.drop = null; saveProg(); }
  if (CB.shake > 0) CB.shake -= dt;
}
// speed multiplier while acting (attacks slow you down, rolls move on their own)
function actMove(){ const A = CB.act; if (CB.dead > 0) return 0; if (!A) return S.buff > performance.now() ? 1.15 : 1; return A.k === 'roll' ? 0 : A.k === 'heal' ? .35 : .15; }

// --- lighthouses: rest, refill, level up
function restAt(f){
  const I = ISLANDS[S.me.isl];
  if (I.faroLock && I.faroLock[f] && !mqDone(I.faroLock[f])) { toast(I.faroLock[f] === 'salita' ? 'Il faro è spento: le chiuse della Corrente sono bloccate. Parla con il Guardiano.' : 'Questo faro non ha ancora una lente. Forse il Guardiano può aiutarti.'); return; }
  S.prog.rest = {isl:S.me.isl, f}; S.prog.faros = S.prog.faros || {};
  if (!S.prog.faros[S.me.isl + ':' + f]) { S.prog.faros[S.me.isl + ':' + f] = 1; toast('Hai acceso il ' + I.faroNames[f] + '!'); }
  saveProg(); resetCombat();
  openLevel();
}
function lvlCost(){ const n = Object.values(S.prog.lvl || {}).reduce((a, b) => a + b, 0) / 2; return Math.round(40 + n * 25); }
function openLevel(){
  const box = $('lvl'), s = myStats(), cost = lvlCost();
  $('lvlgold').textContent = (S.prog.gold || 0) + ' dobloni · un livello costa ' + cost;
  $('lvlrows').innerHTML = CR.STATS.map(([k, n]) => `<div class="srow" data-k="${k}"><b>${n}</b><span></span><div class="bar"><i style="width:${s[k]}%"></i></div><button type="button" data-k="${k}" ${(S.prog.gold || 0) < cost ? 'disabled' : ''}>+2</button><span class="val">${s[k]}</span></div>`).join('');
  const I = ISLANDS[S.me.isl], lit = I.faros.map((f, i) => i).filter(i => (S.prog.faros || {})[S.me.isl + ':' + i] && !(S.prog.rest && S.prog.rest.isl === S.me.isl && S.prog.rest.f === i));
  $('lvltravel').innerHTML = lit.length ? '<b>Viaggia verso un faro acceso</b><div>' + lit.map(i => `<button type="button" data-f="${i}">${esc(I.faroNames[i])}</button>`).join('') + '</div>' : '<small>Accendi altri fari riposandoci: poi potrai viaggiare tra loro da qui.</small>';
  box.classList.remove('hide');
}
$('lvltravel').addEventListener('click', e => {
  const b = e.target.closest('button[data-f]'); if (!b) return; const f = +b.dataset.f, I = ISLANDS[S.me.isl];
  S.me.x = I.faros[f][0] + 20; S.me.y = I.faros[f][1] + 24; S.target = null; S.prog.rest = {isl:S.me.isl, f}; saveProg();
  $('lvl').classList.add('hide'); toast('Sei arrivato al ' + I.faroNames[f] + '.');
});
$('lvlrows').addEventListener('click', e => {
  const b = e.target.closest('button[data-k]'); if (!b) return; const cost = lvlCost();
  if ((S.prog.gold || 0) < cost) return;
  S.prog.gold -= cost; S.prog.lvl = S.prog.lvl || {}; S.prog.lvl[b.dataset.k] = (S.prog.lvl[b.dataset.k] || 0) + 2; saveProg(); resetCombat(); openLevel();
});
$('lvlok').addEventListener('click', () => $('lvl').classList.add('hide'));

// --- drawing
function drawEnemy(v, t){
  const ty = ETYPES[v.type], sc = ty.scale || 1, x = v.rx, y = v.ry, dead = v.st === 6;
  if (dead) { if (!ty.boss) { ctx.globalAlpha = .35; ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.ellipse(x, y, 12, 4, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } return; }
  // telegraph during wind-up
  if (v.st === 2) {
    const mv = MOVE_CODE[v.mv], k = .25 + Math.sin(t / 60) * .12;
    ctx.fillStyle = `rgba(230,40,30,${k})`; ctx.strokeStyle = 'rgba(230,40,30,.8)'; ctx.lineWidth = 2;
    if (mv === 'slam') { ctx.beginPath(); ctx.arc(x, y, ty.reach * 1.5, 0, 7); ctx.fill(); ctx.stroke(); }
    else if (mv === 'charge') { const a = Math.atan2(v.ty - y, v.tx - x); ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillRect(0, -ty.r, 200, ty.r * 2); ctx.restore(); }
    else if (mv === 'swing') { const a = Math.atan2(v.ty - y, v.tx - x); ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, ty.reach + 12, a - 1.2, a + 1.2); ctx.closePath(); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(x, y - 20 * sc, 10 + Math.sin(t / 50) * 3, 0, 7); ctx.fill(); }
  }
  const dir = Math.abs(Math.cos(v.a)) > .6 ? Math.sign(Math.cos(v.a)) : Math.sin(v.a) < 0 ? 2 : 0;
  const ph = v.st === 1 ? t / 90 : 0;
  ctx.save();
  if (v.flash > 0) ctx.filter = 'brightness(3)';
  if (ty.beast === 'shroom') {
    ctx.translate(x, y); ctx.scale(sc, sc); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 5, 0, 0, 7); ctx.fill();
    const b = Math.sin(ph) * 2, l = Math.sin(ph * 2) * 2;
    // little root feet
    ctx.fillStyle = '#cdbb98'; for (const s2 of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s2 * 5 + (s2 > 0 ? l : -l), -1, 4, 2.6, 0, 0, 7); ctx.fill(); ctx.stroke(); }
    // stem body with gradient
    const sg = ctx.createLinearGradient(-8, 0, 8, 0); sg.addColorStop(0, '#d9c8a6'); sg.addColorStop(.45, '#fbf1dc'); sg.addColorStop(1, '#c8b48e');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(-8, -2); ctx.quadraticCurveTo(-10, -12 + b, -7, -20 + b); ctx.lineTo(7, -20 + b); ctx.quadraticCurveTo(10, -12 + b, 8, -2); ctx.quadraticCurveTo(0, 1, -8, -2); ctx.fill(); ctx.stroke();
    // arms
    ctx.beginPath(); ctx.moveTo(-8, -12 + b); ctx.quadraticCurveTo(-14, -9 + b - l, -13, -4 + b); ctx.moveTo(8, -12 + b); ctx.quadraticCurveTo(14, -9 + b + l, 13, -4 + b); ctx.lineWidth = 3.2; ctx.stroke(); ctx.strokeStyle = '#e8d8b8'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
    // gills under the cap
    ctx.fillStyle = '#7a4a6a'; ctx.beginPath(); ctx.ellipse(0, -20 + b, 17, 4, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
    // cap
    const cg = ctx.createRadialGradient(-6, -32 + b, 2, 0, -24 + b, 22); cg.addColorStop(0, ty.boss ? '#b83a7a' : '#9a4ab8'); cg.addColorStop(1, ty.boss ? '#4a0a2a' : '#3a1450');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(-20, -20 + b); ctx.bezierCurveTo(-21, -36 + b, -8, -40 + b, 0, -40 + b); ctx.bezierCurveTo(8, -40 + b, 21, -36 + b, 20, -20 + b); ctx.quadraticCurveTo(0, -15 + b, -20, -20 + b); ctx.fill(); ctx.stroke();
    // glowing spots
    ctx.shadowColor = '#b8ff6a'; ctx.shadowBlur = 6; ctx.fillStyle = '#c8ff7a';
    for (const [sx, sy, sr] of [[-10, -28, 3], [7, -31, 2.4], [-1, -35, 2], [13, -24, 1.8], [-15, -22, 1.6]]) { ctx.beginPath(); ctx.arc(sx, sy + b, sr, 0, 7); ctx.fill(); }
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-4, -28 + b, 12, Math.PI * 1.1, Math.PI * 1.4); ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
    // angry face
    ctx.fillStyle = '#2a0a2a'; ctx.beginPath(); ctx.moveTo(-6, -15 + b); ctx.lineTo(-1.5, -13 + b); ctx.lineTo(-5.5, -11 + b); ctx.closePath(); ctx.moveTo(6, -15 + b); ctx.lineTo(1.5, -13 + b); ctx.lineTo(5.5, -11 + b); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.shadowColor = '#ff3a3a'; ctx.shadowBlur = 5; ctx.beginPath(); ctx.arc(-4.2, -12.6 + b, 1.1, 0, 7); ctx.arc(4.2, -12.6 + b, 1.1, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#3a0a1a'; ctx.beginPath(); ctx.moveTo(-4.5, -7.5 + b); ctx.quadraticCurveTo(0, -4 + b, 4.5, -7.5 + b); ctx.quadraticCurveTo(0, -6 + b, -4.5, -7.5 + b); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; for (const tx of [-2.5, 0, 2.5]) { ctx.beginPath(); ctx.moveTo(tx - 1, -7 + b); ctx.lineTo(tx + 1, -7 + b); ctx.lineTo(tx, -5.4 + b); ctx.fill(); }
    if (ty.boss) { // crown of smaller mushrooms
      for (const [mx, mc] of [[-9, '#d63b3b'], [0, '#e8b23a'], [9, '#d63b3b']]) { ctx.fillStyle = '#f4ead4'; ctx.fillRect(mx - 1.2, -45 + b, 2.4, 6); ctx.beginPath(); ctx.ellipse(mx, -45 + b, 4, 3, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = mc; ctx.fill(); ctx.stroke(); }
    }
  } else if (ty.beast === 'serpent') {
    const sc2 = sc, dirx = Math.cos(v.a) < 0 ? -1 : 1, body = ty.col || (ty.elite ? ['#2a3a6a', '#4a6aa8'] : ['#2f8f8a', '#6fd0c0']);
    ctx.translate(x, y); ctx.scale(sc2 * dirx, sc2); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(0, 0, 22, 5, 0, 0, 7); ctx.fill();
    const wv = t / 160 + v.id;
    for (let k = 5; k >= 0; k--) { const px = -k * 6, py = -8 + Math.sin(wv - k * .9) * 4 - (k === 0 ? 6 : 0), r = 7 - k * .7;
      ctx.fillStyle = body[0]; ctx.beginPath(); ctx.arc(px, py, r + 1.2, 0, 7); ctx.fill(); ctx.fillStyle = k % 2 ? body[1] : body[0]; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = body[1]; ctx.beginPath(); ctx.moveTo(-2, -18); ctx.lineTo(-8, -26); ctx.lineTo(-10, -16); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(4, -16, 2.6, 0, 7); ctx.fill(); ctx.fillStyle = ty.elite ? '#ff4a2a' : '#1a1a1a'; ctx.beginPath(); ctx.arc(4.8, -16, 1.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(6, -11); ctx.lineTo(7, -9); ctx.moveTo(4, -11); ctx.lineTo(5, -9); ctx.stroke();
  } else if (ty.beast === 'crab') {
    ctx.translate(x, y); ctx.scale(sc, sc); ctx.lineJoin = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.5;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 22, 6, 0, 0, 7); ctx.fill();
    const l = Math.sin(ph * 2) * 2;
    ctx.strokeStyle = '#5a2a1a'; ctx.lineWidth = 3; for (const sx2 of [-1, 1]) for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(sx2 * 10, -8 + k * 3); ctx.lineTo(sx2 * (18 + k), -2 + k * 2 + (k % 2 ? l : -l)); ctx.stroke(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.5;
    const sh = ctx.createLinearGradient(0, -24, 0, -4); sh.addColorStop(0, ty.col ? ty.col[0] : '#9a8a7a'); sh.addColorStop(1, ty.col ? ty.col[1] : '#5a4a3a'); ctx.fillStyle = sh;
    ctx.beginPath(); ctx.ellipse(0, -12, 17, 11, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a6a5a'; for (const [bx, by] of [[-7, -16], [5, -18], [0, -10], [9, -11]]) { ctx.beginPath(); ctx.arc(bx, by, 2.5, 0, 7); ctx.fill(); }
    for (const sx2 of [-1, 1]) { ctx.fillStyle = ty.col ? ty.col[2] : '#c8502a'; ctx.beginPath(); ctx.ellipse(sx2 * 22, -18, 8, 6, sx2 * .4, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(sx2 * 26, -22); ctx.lineTo(sx2 * 32, -27); ctx.lineTo(sx2 * 28, -18); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#111'; ctx.fillRect(-5, -24, 2, 5); ctx.fillRect(3, -24, 2, 5); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(-4, -25, 2, 0, 7); ctx.arc(4, -25, 2, 0, 7); ctx.fill();
  } else if (ty.beast === 'turtle') {
    ctx.translate(x, y); ctx.scale(Math.cos(v.a) < 0 ? -1 : 1, 1); ctx.lineJoin = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    const b = Math.sin(t / 500) * 3;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 80, 18, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#4a7a8a'; for (const [fx2, fy2] of [[-52, -8], [48, -6], [-40, 4], [40, 6]]) { ctx.beginPath(); ctx.ellipse(fx2, fy2 + b * .3, 22, 9, fx2 < 0 ? .3 : -.3, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(70, -30 + b, 20, 16, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(78, -34 + b, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#0a3a5a'; ctx.beginPath(); ctx.arc(80, -34 + b, 2.6, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(160,230,255,.85)'; ctx.beginPath(); ctx.arc(79, -24 + b, 1.8, 0, 7); ctx.fill(); // a tear
    const shg = ctx.createRadialGradient(-10, -60 + b, 10, 0, -40 + b, 80); shg.addColorStop(0, '#7a9a8a'); shg.addColorStop(1, '#3a5a5a'); ctx.fillStyle = shg;
    ctx.beginPath(); ctx.ellipse(0, -38 + b, 66, 42, 0, Math.PI, 0); ctx.lineTo(66, -30 + b); ctx.quadraticCurveTo(0, -18 + b, -66, -30 + b); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#2a4a4a'; ctx.lineWidth = 1.5; for (const [hx, hy2] of [[-30, -52], [0, -64], [30, -52], [-14, -40], [16, -40]]) { ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * 7; ctx.lineTo(hx + Math.cos(a) * 12, hy2 + b + Math.sin(a) * 9); } ctx.closePath(); ctx.stroke(); }
    ctx.strokeStyle = '#c8e8f0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-40, -62 + b); ctx.lineTo(-10, -48 + b); ctx.lineTo(-22, -40 + b); ctx.stroke(); // the old scar
    ctx.fillStyle = '#9fe3ff'; ctx.shadowColor = '#9fe3ff'; ctx.shadowBlur = 8; for (const [gx, gy] of [[-44, -40], [36, -60], [10, -72], [50, -40]]) { ctx.beginPath(); ctx.arc(gx, gy + b, 3, 0, 7); ctx.fill(); } ctx.shadowBlur = 0;
  } else if (ty.beast === 'wolf') {
    ctx.translate(x, y); ctx.scale((Math.cos(v.a) < 0 ? -1 : 1) * sc, sc); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 20, 5, 0, 0, 7); ctx.fill();
    const l = Math.sin(ph) * 4, b = Math.abs(Math.cos(ph)) * -1.5;
    const fur = '#e6eef4', furD = '#a9bccb';
    const leg = (lx, sw, col) => { ctx.beginPath(); ctx.moveTo(lx, -11 + b); ctx.lineTo(lx + sw, -1); ctx.lineWidth = 5.5; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 3.4; ctx.strokeStyle = col; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4; };
    leg(-11, -l, furD); leg(9, l, furD);
    // tail
    ctx.beginPath(); ctx.moveTo(-15, -15 + b); ctx.quadraticCurveTo(-30, -22 + b + l * .5, -27, -9 + b); ctx.quadraticCurveTo(-22, -12 + b, -14, -11 + b); ctx.closePath(); ctx.fillStyle = fur; ctx.fill(); ctx.stroke();
    // body
    const bg = ctx.createLinearGradient(0, -24, 0, -6); bg.addColorStop(0, '#8fa6b8'); bg.addColorStop(.5, fur); bg.addColorStop(1, '#f8fbfd');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(-17, -14 + b); ctx.quadraticCurveTo(-16, -23 + b, -4, -22 + b); ctx.quadraticCurveTo(8, -24 + b, 14, -18 + b); ctx.quadraticCurveTo(16, -9 + b, 8, -7 + b); ctx.lineTo(-12, -7 + b); ctx.quadraticCurveTo(-18, -8 + b, -17, -14 + b); ctx.fill(); ctx.stroke();
    // fur tufts
    ctx.strokeStyle = furD; ctx.lineWidth = 1; ctx.beginPath(); for (let k = -10; k < 10; k += 5) { ctx.moveTo(k, -20 + b); ctx.lineTo(k + 2, -17 + b); } ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
    leg(-6, l, fur); leg(12, -l, fur);
    // head
    ctx.fillStyle = fur; ctx.beginPath(); ctx.moveTo(10, -24 + b); ctx.quadraticCurveTo(14, -31 + b, 21, -27 + b); ctx.lineTo(30, -21 + b); ctx.quadraticCurveTo(31, -17 + b, 26, -16 + b); ctx.lineTo(18, -15 + b); ctx.quadraticCurveTo(10, -16 + b, 10, -24 + b); ctx.fill(); ctx.stroke();
    // ears
    for (const ex of [13, 18]) { ctx.beginPath(); ctx.moveTo(ex, -27 + b); ctx.lineTo(ex + 2, -35 + b); ctx.lineTo(ex + 5, -27 + b); ctx.closePath(); ctx.fillStyle = fur; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#d8a0a8'; ctx.beginPath(); ctx.moveTo(ex + 1.3, -28 + b); ctx.lineTo(ex + 2.2, -32.5 + b); ctx.lineTo(ex + 3.6, -28 + b); ctx.fill(); }
    // nose, eye, mouth
    ctx.fillStyle = '#1a1a22'; ctx.beginPath(); ctx.ellipse(30, -20 + b, 2, 1.6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#6ad8ff'; ctx.shadowColor = '#6ad8ff'; ctx.shadowBlur = 5; ctx.beginPath(); ctx.ellipse(20, -23.5 + b, 2, 1.3, -.3, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.moveTo(17, -26 + b); ctx.lineTo(22.5, -24.5 + b); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(29, -17 + b); ctx.lineTo(21, -16.5 + b); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(25, -16.6 + b); ctx.lineTo(26, -14.5 + b); ctx.lineTo(27, -16.8 + b); ctx.fill();
  } else {
    const L = {...ty.look}; if (ty.boss) L.ex = ty.look.ex;
    drawAura(ctx, x, y, '', t, sc, true, ty.fc);
    drawPirate(ctx, x, y, L, dir, ph, sc);
  }
  ctx.restore();
  // strike flash
  if (v.st === 3) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y - 10, (ty.reach + 6) * (MOVE_CODE[v.mv] === 'slam' ? 1.5 : 1), v.a - 1, v.a + 1); ctx.stroke(); }
  if (!ty.boss) { const w = 30, f = v.hp / ty.hp; if (f < 1) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x - w / 2, y - 44, w, 4); ctx.fillStyle = '#e8452c'; ctx.fillRect(x - w / 2, y - 44, w * f, 4); } }
}
function drawCombatWorld(t){
  const m = S.me, I = ISLANDS[m.isl];
  // lighthouses
  I.faros.forEach(([fx, fy], i) => {
    if (!inView(fx, fy, 60)) return;
    const lit = S.prog.rest && S.prog.rest.isl === m.isl && S.prog.rest.f === i;
    ctx.save(); ctx.lineJoin = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(fx, fy, 13, 4.5, 0, 0, 7); ctx.fill();
    // stone base
    ctx.fillStyle = '#8a8478'; ctx.beginPath(); ctx.moveTo(fx - 11, fy); ctx.lineTo(fx - 9, fy - 7); ctx.lineTo(fx + 9, fy - 7); ctx.lineTo(fx + 11, fy); ctx.closePath(); ctx.fill(); ctx.stroke();
    // tapered tower with stripes, clipped
    ctx.beginPath(); ctx.moveTo(fx - 8, fy - 7); ctx.lineTo(fx - 5, fy - 38); ctx.lineTo(fx + 5, fy - 38); ctx.lineTo(fx + 8, fy - 7); ctx.closePath();
    const tg = ctx.createLinearGradient(fx - 8, 0, fx + 8, 0); tg.addColorStop(0, '#d8d2c6'); tg.addColorStop(.4, '#fbf8f2'); tg.addColorStop(1, '#bdb6a8'); ctx.fillStyle = tg; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#c8362a'; ctx.fillRect(fx - 9, fy - 17, 18, 5); ctx.fillRect(fx - 9, fy - 29, 18, 5); ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(fx + 3, fy - 40, 6, 34); ctx.restore(); ctx.stroke();
    // door
    ctx.fillStyle = '#5a3a1f'; ctx.beginPath(); ctx.moveTo(fx - 2.5, fy - 7); ctx.lineTo(fx - 2.5, fy - 12); ctx.arc(fx, fy - 12, 2.5, Math.PI, 0); ctx.lineTo(fx + 2.5, fy - 7); ctx.fill(); ctx.stroke();
    // gallery
    ctx.fillStyle = '#4a3020'; ctx.fillRect(fx - 9, fy - 41, 18, 3.5); ctx.strokeRect(fx - 9, fy - 41, 18, 3.5);
    // lantern room
    ctx.fillStyle = lit ? '#ffe36a' : '#5a6670'; ctx.fillRect(fx - 5, fy - 50, 10, 9); ctx.strokeRect(fx - 5, fy - 50, 10, 9);
    ctx.beginPath(); ctx.moveTo(fx, fy - 50); ctx.lineTo(fx, fy - 41); ctx.stroke();
    // roof
    ctx.fillStyle = '#c8362a'; ctx.beginPath(); ctx.moveTo(fx - 7, fy - 50); ctx.lineTo(fx, fy - 57); ctx.lineTo(fx + 7, fy - 50); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2b632'; ctx.beginPath(); ctx.arc(fx, fy - 58, 1.6, 0, 7); ctx.fill();
    if (lit) {
      const k = .5 + Math.sin(t / 300) * .15, g = ctx.createRadialGradient(fx, fy - 45, 2, fx, fy - 45, 46); g.addColorStop(0, `rgba(255,227,106,${k})`); g.addColorStop(1, 'rgba(255,227,106,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy - 45, 46, 0, 7); ctx.fill();
      const a = t / 900; ctx.fillStyle = 'rgba(255,240,170,.18)'; for (const o of [0, Math.PI]) { ctx.beginPath(); ctx.moveTo(fx, fy - 45); ctx.arc(fx, fy - 45, 90, a + o - .15, a + o + .15); ctx.closePath(); ctx.fill(); }
    } else { ctx.fillStyle = 'rgba(255,140,60,.8)'; ctx.beginPath(); ctx.arc(fx, fy - 44, 1.6 + Math.sin(t / 200) * .4, 0, 7); ctx.fill(); }
    ctx.restore();
  });
  // wanted boards and faction banners in villages
  for (const v of I.villages) {
    const X = v.board[0] * T, Y = v.board[1] * T + 10; if (!inView(X, Y, 80)) continue;
    ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(X, Y, 18, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#6b3f1f'; ctx.fillRect(X - 15, Y - 30, 4, 30); ctx.strokeRect(X - 15, Y - 30, 4, 30); ctx.fillRect(X + 11, Y - 30, 4, 30); ctx.strokeRect(X + 11, Y - 30, 4, 30);
    ctx.fillStyle = '#9a6a3a'; ctx.fillRect(X - 18, Y - 40, 36, 22); ctx.strokeRect(X - 18, Y - 40, 36, 22);
    ctx.fillStyle = '#f3e2b8'; ctx.fillRect(X - 15, Y - 37, 13, 16); ctx.fillRect(X + 2, Y - 36, 13, 15); ctx.strokeRect(X - 15, Y - 37, 13, 16); ctx.strokeRect(X + 2, Y - 36, 13, 15);
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(X - 12, Y - 34, 7, 6); ctx.fillRect(X + 5, Y - 33, 7, 6); ctx.fillStyle = '#d6402b'; ctx.fillRect(X - 13, Y - 26, 9, 2); ctx.fillRect(X + 4, Y - 25, 9, 2);
    const fx = X + 34, wv = Math.sin(t / 300 + v.x) * 2, F = FACTIONS[v.fac];
    ctx.fillStyle = '#4a3020'; ctx.fillRect(fx - 1.5, Y - 56, 3, 56); ctx.strokeRect(fx - 1.5, Y - 56, 3, 56);
    ctx.fillStyle = F.c; ctx.beginPath(); ctx.moveTo(fx + 1.5, Y - 55); ctx.lineTo(fx + 24, Y - 51 + wv); ctx.lineTo(fx + 22, Y - 41 + wv); ctx.lineTo(fx + 1.5, Y - 39); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(fx + 11, Y - 47 + wv / 2, 3, 0, 7); ctx.fill();
    ctx.restore();
  }
  // forgotten chests
  I.caches.forEach(([x, y], k) => {
    if ((S.prog.caches || {})[m.isl + ':' + k] || !inView(x * T, y * T)) return;
    const X = x * T, Y = y * T + 8;
    ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(X, Y + 2, 15, 4, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.roundRect(X - 13, Y - 18, 26, 18, [6, 6, 2, 2]); ctx.fillStyle = '#7a4a22'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c9a23a'; ctx.fillRect(X - 13, Y - 11, 26, 3); ctx.strokeRect(X - 13, Y - 11, 26, 3); ctx.fillRect(X - 2.5, Y - 13, 5, 6); ctx.strokeRect(X - 2.5, Y - 13, 5, 6);
    ctx.fillStyle = `rgba(255,236,150,${.5 + Math.sin(t / 300 + k) * .4})`; ctx.beginPath(); ctx.arc(X + 9, Y - 20, 1.8, 0, 7); ctx.fill();
    ctx.restore();
  });
  // my wreck with the doubloons
  const D = S.prog.drop;
  if (D && D.isl === m.isl) {
    const k = 1 + Math.sin(t / 250) * .15;
    ctx.fillStyle = `rgba(242,182,50,${.45 * k})`; ctx.beginPath(); ctx.arc(D.x, D.y - 6, 18 * k, 0, 7); ctx.fill();
    ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.3; ctx.lineJoin = 'round';
    ctx.fillStyle = '#7a4a22'; ctx.beginPath(); ctx.moveTo(D.x - 11, D.y + 3); ctx.lineTo(D.x - 13, D.y - 6); ctx.lineTo(D.x + 13, D.y - 6); ctx.lineTo(D.x + 11, D.y + 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2b632'; for (const [cx, cy] of [[-6, -8], [-1, -10], [4, -8], [8, -9], [1, -7]]) { ctx.beginPath(); ctx.ellipse(D.x + cx, D.y + cy, 3, 2, 0, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.globalAlpha = .5 + Math.sin(t / 150) * .5; ctx.beginPath(); ctx.arc(D.x + 5, D.y - 13, 1.5, 0, 7); ctx.fill();
    ctx.restore();
  }
}
function drawProjectiles(){
  for (const p of CB.eproj) if (p.k === 1) { const k = performance.now() / 300 + p.id; ctx.fillStyle = 'rgba(110,110,115,.55)'; for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(p.x + Math.cos(k + j * 1.6) * 12, p.y + Math.sin(k + j * 1.6) * 8, 18 + j * 3, 0, 7); ctx.fill(); } }
  for (const p of CB.eproj) if (p.k !== 1) { ctx.fillStyle = p.c || '#c24b7a'; ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.stroke(); }
  for (const p of CB.proj) { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill(); }
  for (const p of peerShots) { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill(); }
  drawFx();
  if (CB.wave) { const k = (performance.now() - CB.wave.at) / 400; if (k < 1) { ctx.strokeStyle = CB.wave.c; ctx.globalAlpha = 1 - k; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(S.me.x, S.me.y - 10, 20 + k * 80, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; } }
  const now = performance.now();
  CB.nums = CB.nums.filter(n => now - n.at < 1100);
  crisp(() => { for (const n of CB.nums) { const k = (now - n.at) / 1100; ctx.globalAlpha = 1 - k; ctx.font = '21px VT323, monospace'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#2a1a0c'; ctx.strokeText(n.t, n.x, n.y - k * 26); ctx.fillStyle = n.c; ctx.fillText(n.t, n.x, n.y - k * 26); ctx.globalAlpha = 1; } });
}
// swing arcs for actions (mine and other players')
const peerShots = [], peerAc = new Map();
function drawAction(x, y, k, ang, f){
  if (k === 0 || k === 1) { ctx.strokeStyle = k ? 'rgba(255,210,63,.95)' : 'rgba(255,255,255,.9)'; ctx.lineWidth = k ? 6 : 4; const r = k ? 52 : 42, sp = k ? 1.4 : 1.1;
    ctx.beginPath(); ctx.arc(x, y - 12, r, ang - sp + f * sp * 2 - .5, ang - sp + f * sp * 2 + .2); ctx.stroke(); }
  if (k === 3) { ctx.fillStyle = 'rgba(90,223,122,.5)'; ctx.beginPath(); ctx.arc(x, y - 20, 18 + f * 6, 0, 7); ctx.fill(); }
}
function peerActions(dt){
  const now = performance.now();
  for (const [id, p] of S.peers) {
    if (!p.ac || p.isl !== S.me.isl) continue;
    const prev = peerAc.get(id);
    if (!prev || prev.seq !== p.ac[1]) {
      peerAc.set(id, {seq:p.ac[1], k:p.ac[0], ang:p.ac[2] / 100, at:now});
      const sm = smooth.get(id);
      if (sm && prev && p.ac[0] === 4) peerMoveFx(id, p, sm, p.ac[2] / 100);
      else if (sm && prev && (p.ac[0] <= 1 && p.st === 'Tiro di precisione')) peerShots.push({x:sm.x, y:sm.y - 18, vx:Math.cos(p.ac[2] / 100) * 500, vy:Math.sin(p.ac[2] / 100) * 500, life:.9, c:p.fc || '#333', s:p.ac[0] === 4 ? 8 : 3});
    }
  }
  for (const s of peerShots) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
  for (let i = peerShots.length - 1; i >= 0; i--) if (peerShots[i].life <= 0) peerShots.splice(i, 1);
}
function drawHUD(t){
  hudTick(); const c = cstats();
  { const I = ISLANDS[S.me.isl]; if (I.inHollow && I.inHollow(S.me.x / T, S.me.y / T)) { const g2 = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .7); g2.addColorStop(0, 'rgba(20,8,20,0)'); g2.addColorStop(1, 'rgba(20,8,20,.75)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H); } }
  // boss bar
  for (const v of EV.values()) {
    const ty = ETYPES[v.type];
    if (ty.boss && v.st !== 6 && !(ty.peace && !v.ang) && dist(v.rx, v.ry, S.me.x, S.me.y) < 420) {
      const bw = Math.min(560, W - 40), bx = (W - bw) / 2, by = H - (TOUCH ? 250 : 120);
      ctx.fillStyle = '#fff'; ctx.font = '400 14px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#2a1a0c'; const bn = ty.n + (v.enr ? ' (FURIOSO)' : '') + (ty.survive ? ' · resisti!' : ''); ctx.strokeText(bn, W / 2, by - 8); ctx.fillText(bn, W / 2, by - 8);
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(bx, by, bw, 12); ctx.fillStyle = '#b8231a'; ctx.fillRect(bx, by, bw * v.hp / ty.hp, 12);
      break;
    }
  }
  // death / banner
  if (CB.dead > 0) {
    ctx.fillStyle = `rgba(20,0,0,${Math.min(.7, (3 - CB.dead) * .6)})`; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#d6402b'; ctx.font = `400 ${Math.min(40, W / 16)}px "Press Start 2P", monospace`; ctx.textAlign = 'center'; ctx.fillText('SEI AFFONDATO', W / 2, H / 2);
    ctx.fillStyle = '#f6e7c1'; ctx.font = '20px VT323'; ctx.fillText(CB.why === 'Sei affondato' ? 'I tuoi dobloni sono rimasti dove sei caduto.' : CB.why, W / 2, H / 2 + 34);
  }
  if (CB.banner) {
    const k = (performance.now() - CB.banner.at) / 3500;
    if (k > 1) CB.banner = null;
    else { ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, H / 2 - 60, W, 100); ctx.fillStyle = '#f2b632'; ctx.font = `400 ${Math.min(30, W / 22)}px "Press Start 2P", monospace`; ctx.textAlign = 'center'; ctx.fillText(CB.banner.t, W / 2, H / 2); ctx.fillStyle = '#fff'; ctx.font = '20px VT323'; ctx.fillText(CB.banner.sub, W / 2, H / 2 + 26); ctx.globalAlpha = 1; }
  }
  if (CB.shake > 0 || CB.hp < c.mhp * .25) { ctx.fillStyle = `rgba(200,20,10,${CB.shake > 0 ? .25 : .08 + Math.sin(t / 300) * .04})`; ctx.fillRect(0, 0, W, H); }
}
const TOUCH = matchMedia('(pointer: coarse)').matches;

const sailDur = () => S.sailing && S.sailing.from === MOUNT ? 9 : sailTime();
const sailTime = () => crew().some(p => ['Navigatore', 'Timoniere'].includes(p.rl) || ['Navigatore', 'Timoniere'].includes(p.rl2)) ? 1.6 : 2.8;
// ---------------------------------------------------------------- factions and wanted posters panel
function openFactions(){
  const crewList = [[S.me.id, {...myState(), name:S.me.name}], ...[...S.peers]];
  $('facwanted').innerHTML = crewList.map(([id, p], i) => `<div class="poster"><b>RICERCATO</b><canvas width="64" height="72" data-i="${i}"></canvas><span>${esc(p.name)}</span><em>${fmtB(p.bt)} dobloni</em><small>${esc(bountyTitle(p.bt))}</small></div>`).join('');
  $('facwanted').querySelectorAll('canvas').forEach(cv => { const p = crewList[+cv.dataset.i][1], c = cv.getContext('2d'); if (p.lk) drawPirate(c, 32, 68, toLook(p.lk), 0, 0, 1.35); });
  $('faclist').innerHTML = Object.entries(FACTIONS).map(([k, F]) => { const v = repOf(k), [st, col] = standing(v);
    return `<div class="frow"><i style="background:${F.c}"></i><div style="flex:1"><b>${esc(F.n)}</b> <span style="color:${col};font-weight:800">${st} (${v > 0 ? '+' : ''}${v})</span><p>${esc(F.d)}</p><div class="rbar"><u style="left:${50 + Math.min(0, v) / 2}%;width:${Math.abs(v) / 2}%;background:${v < 0 ? '#e8452c' : '#2f9e57'}"></u></div></div></div>`; }).join('');
  const ct = S.prog.ct;
  $('facct').textContent = ct ? `Incarico attivo ${FACTIONS[ct.f].del}: ${Math.min(ct.got, ct.need)}/${ct.need} ${PLUR[ct.type]} a ${ISLANDS[ct.isl].name}, ricompensa ${ct.rew} dobloni (da ${ct.who}).` : 'Nessun incarico. Gli agenti delle fazioni nei villaggi (maglia del colore della bandiera) offrono lavoro.';
  $('fac').classList.remove('hide');
}
$('facbtn').addEventListener('click', openFactions);
$('facok').addEventListener('click', () => $('fac').classList.add('hide'));
// ---------------------------------------------------------------- the gateway mountain: moving water, mist, and the climb
function drawCurrent(I, t){
  const sp = I.spiral, x0 = Math.max(0, Math.floor(VIEW.x0 / T)), x1 = Math.min(MW - 1, Math.ceil(VIEW.x1 / T)), y0 = Math.max(0, Math.floor(VIEW.y0 / T)), y1 = Math.min(MH - 1, Math.ceil(VIEW.y1 / T));
  ctx.fillStyle = 'rgba(235,252,255,.85)';
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (I.map.g[ty * MW + tx] !== 5 || hsh(tx, ty, 70) > .5) continue;
    const dx = (tx - sp.cx) / sp.rx, dy = (ty - sp.cy) / sp.ry, a = Math.atan2(dy, dx), vx = Math.sin(a) * .94 - Math.cos(a) * .35, vy = -Math.cos(a) * .94 - Math.sin(a) * .35;
    const f = (t / 700 + hsh(tx, ty, 71)) % 1, px = tx * T + T / 2 + vx * (f - .5) * T, py = ty * T + T / 2 + vy * (f - .5) * T;
    ctx.globalAlpha = Math.sin(f * Math.PI) * .9; ctx.fillRect(px - 4 + vx * 4, py - 1.5 + vy * 4, 8, 3); ctx.fillRect(px - 2 - vx * 4, py - 1 - vy * 4, 5, 2);
  }
  ctx.globalAlpha = 1;
}
function drawMist(t){
  const w = VIEW.x1 - VIEW.x0, h = VIEW.y1 - VIEW.y0;
  for (let k = 0; k < 9; k++) {
    const x = VIEW.x0 + ((hsh(k, 1, 80) * w + t / (40 + k * 9)) % (w + 400)) - 200, y = VIEW.y0 + hsh(k, 2, 80) * h;
    ctx.fillStyle = k % 2 ? 'rgba(255,240,240,.2)' : 'rgba(245,250,255,.18)'; ctx.beginPath(); ctx.ellipse(x, y, 170 + k * 22, 52 + k * 7, 0, 0, 7); ctx.fill();
  }
}
// cutscene: the ship rides the Spiral Current up the mountain and plunges through the Soglia
function renderClimb(t, p){
  const ps = 3, pw = Math.ceil(W / ps), ph = Math.ceil(H / ps);
  if (pix.width !== pw || pix.height !== ph) { pix.width = pw; pix.height = ph; }
  const c = pctx; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false;
  const sky = c.createLinearGradient(0, 0, 0, ph); sky.addColorStop(0, '#8fb8d8'); sky.addColorStop(.6, '#cfe2ee'); sky.addColorStop(.61, '#2a8fbf'); sky.addColorStop(1, '#14577f'); c.fillStyle = sky; c.fillRect(0, 0, pw, ph);
  const sea = ph * .61, cx = pw / 2, top = ph * .1, base = pw * .42;
  // the mountain, drawn in steps
  for (let yy = Math.floor(top); yy < sea; yy += 2) { const f = (yy - top) / (sea - top), hw = Math.round(base * f / 2 / 2) * 2 + 6; c.fillStyle = f < .18 ? '#e2b8ae' : f < .5 ? '#c47472' : f < .8 ? '#a9545a' : '#6f9a5a'; c.fillRect(Math.round(cx - hw), yy, hw * 2, 2); }
  // spiral current: zig-zag bands across the face
  const path = []; for (let k = 0; k <= 5; k++) { const f = 1 - k / 5 * .86, yy = top + (sea - top) * f, hw = base * f / 2 * .8; path.push([cx + (k % 2 ? -hw : hw), yy]); }
  c.lineWidth = 5; c.strokeStyle = '#1f6fd0'; c.beginPath(); path.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  c.lineWidth = 3; c.strokeStyle = '#3a9af0'; c.stroke();
  c.fillStyle = '#eafcff'; for (let k = 0; k < 40; k++) { const f = ((k / 40) + t / 3000) % 1, seg = Math.min(4, Math.floor(f * 5)), q = f * 5 - seg, [ax, ay] = path[seg], [bx, by] = path[seg + 1]; c.fillRect(Math.round(ax + (bx - ax) * q), Math.round(ay + (by - ay) * q) - 1, 3, 1); }
  // the Soglia on the summit, and the plunge on the far side
  const sx = path[5][0], sy = path[5][1];
  c.fillStyle = '#6e6a60'; c.fillRect(sx - 10, sy - 14, 4, 14); c.fillRect(sx + 6, sy - 14, 4, 14); c.fillRect(sx - 12, sy - 18, 24, 5);
  c.fillStyle = '#7fe0ff'; c.fillRect(sx - 1, sy - 17, 2, 2);
  const ex = cx + base / 2 + 4;
  c.lineWidth = 6; c.strokeStyle = 'rgba(191,243,250,.85)'; c.beginPath(); c.moveTo(sx + 8, sy); c.lineTo(ex, sea); c.stroke();
  c.fillStyle = '#fff'; for (let k = 0; k < 12; k++) { const f = ((k / 12) + t / 900) % 1; c.fillRect(Math.round(sx + 8 + (ex - sx - 8) * f), Math.round(sy + (sea - sy) * f) - 1, 2, 3); }
  c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(ex, sea + 2, 14, 4, 0, 0, 7); c.fill();
  // the ship: climb along the zig-zag, then fall down the waterfall
  let bx, by;
  if (p < .8) { const f = p / .8 * 5, seg = Math.min(4, Math.floor(f)), q = f - seg, [ax, ay] = path[seg], [ex, ey] = path[seg + 1]; bx = ax + (ex - ax) * q; by = ay + (ey - ay) * q; }
  else { const q = ((p - .8) / .2) ** 2; bx = sx + 8 + (ex - sx - 8) * q; by = sy + (sea - sy) * q; }
  drawShip(c, Math.round(bx), Math.round(by) - 1, .1);
  // waves and mist
  c.fillStyle = 'rgba(255,255,255,.6)'; for (let k = 0; k < 24; k++) { const x = (k * 53 + t / 40) % pw, y = sea + 4 + (k * 37) % (ph - sea - 6); c.fillRect(Math.round(x), Math.round(y), 5, 1); }
  for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(245,250,252,.22)'; c.beginPath(); c.ellipse((k * 97 + t / 50) % (pw + 120) - 60, top + (k * 41) % (sea - top), 70, 14, 0, 0, 7); c.fill(); }
  const m = mainCtx; m.setTransform(1, 0, 0, 1, 0, 0); m.imageSmoothingEnabled = false; m.drawImage(pix, 0, 0, pw * ps * DPR, ph * ps * DPR); m.imageSmoothingEnabled = true; m.setTransform(DPR, 0, 0, DPR, 0, 0);
  m.font = `${Math.min(16, W / 64)}px "Press Start 2P", monospace`; m.textAlign = 'center'; m.fillStyle = '#fff'; m.strokeStyle = '#08324f'; m.lineWidth = 5;
  const txt = p < .8 ? 'La Corrente a Spirale vi solleva verso la Soglia...' : 'Giù dalla Soglia! Tenetevi forte!';
  m.strokeText(txt, W / 2, H * .9); m.fillText(txt, W / 2, H * .9);
}
function drawRock(k){
  ctx.save();
  if (k.t > 0) { const f = 1 - k.t / 1.1; ctx.fillStyle = `rgba(30,20,10,${.2 + f * .35})`; ctx.beginPath(); ctx.ellipse(k.x, k.y, 36 * (.4 + f * .6), 14 * (.4 + f * .6), 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(230,60,40,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(k.x, k.y, 36, 14, 0, 0, 7); ctx.stroke();
    const yy = k.y - k.t * 400; ctx.fillStyle = '#7a776e'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(k.x, yy - 14, 16, 13, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  else { ctx.fillStyle = 'rgba(200,190,170,.6)'; ctx.beginPath(); ctx.arc(k.x, k.y, 30 + (-k.t) * 60, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawSpotProp(id, x, y, t){
  const k = id.replace(/\d+$/, ''); ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
  if (k === 'chiusa') { ctx.fillStyle = '#6b6b6b'; ctx.fillRect(x - 14, y - 26, 28, 26); ctx.strokeRect(x - 14, y - 26, 28, 26); ctx.fillStyle = '#9a6a3a'; ctx.beginPath(); ctx.arc(x, y - 14, 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillRect(x - 1, y - 24, 2, 20); }
  else if (k === 'conch') { ctx.fillStyle = '#f4d0c0'; ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.quadraticCurveTo(x, y - 22, x + 10, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (k === 'disperso') { ctx.fillStyle = '#4a4a55'; ctx.fillRect(x - 12, y - 6, 24, 6); ctx.strokeRect(x - 12, y - 6, 24, 6); ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.ellipse(x + 14, y - 4, 5, 4, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  else { ctx.fillStyle = k === 'lente' ? '#bff3fa' : k === 'rapporto' || k === 'relitto' ? '#f3e2b8' : k === 'trofeo' ? '#f2b632' : '#8a8a8a'; ctx.fillRect(x - 7, y - 12, 14, 12); ctx.strokeRect(x - 7, y - 12, 14, 12); }
  ctx.restore(); sparkle(x, y - 20, t);
}
// ---------------------------------------------------------------- island minimap
$('mini').addEventListener('click', () => $('mini').classList.toggle('big'));
let miniAt = 0;
function drawMini(t){
  if (t - miniAt < 150) return; miniAt = t;
  const cv = $('mini'), c = cv.getContext('2d'), I = ISLANDS[S.me.isl], sc = cv.width / (MW * T);
  c.imageSmoothingEnabled = false; c.drawImage(islandMini(I), 0, 0, cv.width, cv.height);
  const P = (x, y, r, col, ring) => { c.beginPath(); c.arc(x * sc, y * sc, r, 0, 7); c.fillStyle = col; c.fill(); if (ring) { c.strokeStyle = ring; c.lineWidth = 1.5; c.stroke(); } };
  c.font = '11px VT323, monospace'; c.textAlign = 'center';
  for (const v of I.villages) { c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(v.name, v.x * T * sc + .5, (v.y - 12) * T * sc + .5); c.fillStyle = FACTIONS[v.fac].c; c.fillText(v.name, v.x * T * sc, (v.y - 12) * T * sc); }
  I.faros.forEach(([x, y], i) => P(x, y, 2.5, (S.prog.faros || {})[S.me.isl + ':' + i] ? '#ffe36a' : '#8a8a8a', '#1d120a'));
  if (!(S.prog.bosses || {})[S.me.isl]) { const b = I.spawns.find(sp => sp.id % 1000 === 999); c.fillStyle = '#e8452c'; c.font = 'bold 11px sans-serif'; c.fillText('☠', b.x * sc, b.y * sc + 4); }
  const o = objective(); if (o) P(o.x, o.y, 3 + Math.sin(t / 200) * 1.2, '#ff4fa0', '#fff');
  for (const p of S.peers.values()) if (p.isl === S.me.isl && !S.sailing) P(p.x, p.y, 3, p.color || '#4fc3f7', '#fff');
  P(S.me.x, S.me.y, 3.5, '#ffffff', '#1d120a');
}
// ---------------------------------------------------------------- render
let confetti = 0; const conf = [];
const VIEW = {x0:0, y0:0, x1:0, y1:0}, inView = (x, y, m = 0) => x > VIEW.x0 - m && x < VIEW.x1 + m && y > VIEW.y0 - m && y < VIEW.y1 + m;
function render(t){
  const m = S.me, I = ISLANDS[m.isl];
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#1a6fa3'; ctx.fillRect(0, 0, W, H);
  if (S.sailing) { renderSailing(t); return; }
  drawMini(t);
  const ps = zoom / PIXS, pw = Math.ceil(W / ps) + 1, ph = Math.ceil(H / ps) + 1;
  if (pix.width !== pw || pix.height !== ph) { pix.width = pw; pix.height = ph; }
  ctx = pctx; LBL.length = 0;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#1f7fb8'; ctx.fillRect(0, 0, pw, ph);
  cam.x = clamp(m.x, W / 2 / zoom - 64, MW * T - W / 2 / zoom + 64); cam.y = clamp(m.y, H / 2 / zoom - 64, MH * T - H / 2 / zoom + 64);
  if (W / zoom > MW * T) cam.x = MW * T / 2; if (H / zoom > MH * T) cam.y = MH * T / 2;
  ctx.save();
  const sh = CB.shake > 0 ? [Math.round((Math.random() - .5) * 4), Math.round((Math.random() - .5) * 4)] : [0, 0];
  ctx.translate(Math.round(pw / 2 - cam.x * PIXS) + sh[0], Math.round(ph / 2 - cam.y * PIXS) + sh[1]);
  const vw = W / zoom, vh = H / zoom;
  VIEW.x0 = cam.x - vw / 2 - 80; VIEW.y0 = cam.y - vh / 2 - 80; VIEW.x1 = cam.x + vw / 2 + 80; VIEW.y1 = cam.y + vh / 2 + 120;
  const cx0 = Math.max(0, Math.floor((cam.x - vw / 2) / CHK)), cx1 = Math.min(Math.ceil(MW * T / CHK) - 1, Math.floor((cam.x + vw / 2) / CHK));
  const cy0 = Math.max(0, Math.floor((cam.y - vh / 2) / CHK)), cy1 = Math.min(Math.ceil(MH * T / CHK) - 1, Math.floor((cam.y + vh / 2) / CHK));
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) ctx.drawImage(islandChunk(I, cx, cy), Math.round(cx * CHK * PIXS) - 1, Math.round(cy * CHK * PIXS) - 1);
  ctx.scale(PIXS, PIXS);
  // warm up one chunk just outside the view each frame
  for (let cy = cy0 - 1, done = false; cy <= cy1 + 1 && !done; cy++) for (let cx = cx0 - 1; cx <= cx1 + 1; cx++) if (cx >= 0 && cy >= 0 && cx * CHK < MW * T && cy * CHK < MH * T && !I.chunks.has(cx + ',' + cy)) { islandChunk(I, cx, cy); done = true; break; }
  drawCombatWorld(t);
  if (I.spiral) drawCurrent(I, t);
  if (I.whale) drawWhaleFx(I, t);
  const wav = t / 1000;
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const x = VIEW.x0 + ((i * 397 + wav * 20) % (VIEW.x1 - VIEW.x0)), y = VIEW.y0 + (i * 211) % (VIEW.y1 - VIEW.y0); if (I.map.at(Math.floor(x / T), Math.floor(y / T)) === 0) { ctx.beginPath(); ctx.arc(x, y + Math.sin(wav + i) * 3, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); } }
  // boulder
  if (I.cave && !S.boulders[m.isl]) {
    const bx = I.cave.x * T, by = (I.cave.y + .7) * T, sh = S.push > 0 ? Math.sin(t / 30) * 2 : 0;
    ctx.fillStyle = '#5b5f66'; ctx.beginPath(); ctx.ellipse(bx + sh, by - 12, 20, 18, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a8089'; ctx.beginPath(); ctx.ellipse(bx - 5 + sh, by - 18, 9, 7, 0, 0, 7); ctx.fill();
  }
  // entities
  const ents = [];
  for (const n of I.npcs) if (inView(n.x * T, n.y * T)) ents.push({y:n.y * T, draw:() => {
    drawPirate(ctx, n.x * T, n.y * T, n.look, 0, t / 600, 1);
    label(n.name, n.x * T, n.y * T + 14, '#f6e7c1', '#6b3f1f');
    if (S.prog.intro || n.id === 'perla') {
      const q = QUESTS[m.char].map((q, k) => ({...q, k})).find(q => q.isl === m.isl && q.npc === n.id);
      const mark = (n.id === 'perla' && !S.prog.intro) || (q && S.prog.q[q.k] === 0) ? '!' : (q && S.prog.q[q.k] === 2) ? '?' : '';
      if (mark) crisp(() => { const yy = n.y * T - 58 + Math.sin(t / 250) * 3; ctx.fillStyle = '#f2b632'; ctx.beginPath(); ctx.arc(n.x * T, yy, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#2a1a0c'; ctx.font = '21px VT323'; ctx.textAlign = 'center'; ctx.fillText(mark, n.x * T, yy + 6); });
    }
  }});
  if (S.prog.intro) for (const q of questHere()) if (S.prog.q[q.k] === 1) {
    const [sx, sy] = I.spots[q.spot]; ents.push({y:sy * T, draw:() => sparkle(sx * T, sy * T - 10, t)});
  }
  if (m.isl === MOUNT) {
    for (const id of mqSpots()) { const [sx, sy] = I.spots[id]; if (inView(sx * T, sy * T)) ents.push({y:sy * T, draw:() => drawSpotProp(id, sx * T, sy * T, t)}); }
    for (const v of EV.values()) { const ty = ETYPES[v.type]; if (ty.peace && !v.ang && v.st !== 6 && inView(v.rx, v.ry)) ents.push({y:v.ry + 1, draw:() => label(ty.n, v.rx, v.ry + 16, '#fff', '#2f6a5a')}); }
    for (const k of CB.rocks || []) ents.push({y:k.y, draw:() => drawRock(k)});
  }
  for (const [id, p] of S.peers) if (p.isl === m.isl) {
    // smooth remote movement
    const sm = smooth.get(id) || {x:p.x, y:p.y, ph:0}; sm.x += (p.x - sm.x) * .2; sm.y += (p.y - sm.y) * .2; if (p.moving) sm.ph += .2; smooth.set(id, sm);
    if (!p.dead) ents.push({y:sm.y, draw:() => drawPlayer(sm.x, sm.y, p, sm.ph, false, id)});
    compEnts(ents, id, sm.x, sm.y, p.comps, sm.ph, t);
  }
  for (const v of EV.values()) if (inView(v.rx, v.ry, 60)) ents.push({y:v.ry, draw:() => drawEnemy(v, t)});
  if (CB.dead <= 0) ents.push({y:m.y, draw:() => { if (CB.inv > 0 && CB.act && CB.act.k === 'roll') ctx.globalAlpha = .6; drawPlayer(m.x, m.y, myState(), m.phase || 0, true, S.me.id); ctx.globalAlpha = 1; if (CB.act) drawAction(m.x, m.y, ['light', 'heavy', 'roll', 'heal', 'skill'].indexOf(CB.act.k), CB.act.ang, CB.act.t / CB.act.dur); }});
  compEnts(ents, 'me', m.x, m.y, S.me.comps, m.phase || 0, t);
  ents.sort((a, b) => a.y - b.y).forEach(e => e.draw());
  drawProjectiles();
  if (m.cust.pw === 'eco' || hasRelic('bussola')) { const o = objective(); if (o) { const a = Math.atan2(o.y - m.y, o.x - m.x), d = dist(o.x, o.y, m.x, m.y);
    if (d > 70) { ctx.save(); ctx.translate(m.x + Math.cos(a) * 34, m.y - 16 + Math.sin(a) * 34); ctx.rotate(a); ctx.fillStyle = 'rgba(208,138,255,.9)'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2, 0); ctx.lineTo(-6, 8); ctx.fill(); ctx.restore(); } } }
  if (I.theme === 'mount') drawMist(t);
  if (CB.gust) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; const a = Math.atan2(CB.gust.vy, CB.gust.vx); for (let k = 0; k < 12; k++) { const ox = m.x + ((hsh(k, 3, 5) - .5) * 700), oy = m.y + ((hsh(k, 4, 5) - .5) * 500), f = (t / 300 + k * .3) % 1 * 80; ctx.beginPath(); ctx.moveTo(ox + Math.cos(a) * f, oy + Math.sin(a) * f); ctx.lineTo(ox + Math.cos(a) * (f + 40), oy + Math.sin(a) * (f + 40)); ctx.stroke(); } }
  { const h = [...EV.values()].find(v => v.type === 'cacciatore' && v.st !== 6 && v.hp < ETYPES.cacciatore.hp / 2 && v.st !== 0 && dist(v.rx, v.ry, m.x, m.y) < 600);
    if (h) { const g = ctx.createRadialGradient(m.x, m.y - 20, 60, m.x, m.y - 20, 260); g.addColorStop(0, 'rgba(70,70,75,0)'); g.addColorStop(1, 'rgba(70,70,75,.85)'); ctx.fillStyle = g; ctx.fillRect(VIEW.x0, VIEW.y0, VIEW.x1 - VIEW.x0, VIEW.y1 - VIEW.y0); } }
  if (S.target && !S.target.then) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(S.target.x, S.target.y, 10, 5, 0, 0, 7); ctx.stroke(); }
  ctx.restore();
  ctx = mainCtx;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(pix, 0, 0, pw * ps * DPR, ph * ps * DPR); ctx.imageSmoothingEnabled = true;
  ctx.setTransform(DPR * zoom, 0, 0, DPR * zoom, DPR * (W / 2 - cam.x * zoom), DPR * (H / 2 - cam.y * zoom));
  for (const f of LBL) f();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawHUD(t);
  drawConfetti();
}
const smooth = new Map();
// NPC crewmates walk along the path their pirate took
const trails = new Map();
function compEnts(ents, id, x, y, comps, ph, t){
  if (!comps || !comps.length) return;
  let tr = trails.get(id);
  if (!tr || dist(tr[0][0], tr[0][1], x, y) > 200) { tr = [[x, y]]; trails.set(id, tr); }
  if (dist(tr[0][0], tr[0][1], x, y) > 3) { tr.unshift([x, y]); if (tr.length > 80) tr.pop(); }
  comps.forEach((c, i) => {
    const k = Math.min(tr.length - 1, (i + 1) * 9), [cx, cy] = tr[k], mv = tr.length > k + 1 && dist(cx, cy, x, y) > 20;
    const dir = Math.abs(x - cx) > Math.abs(y - cy) ? Math.sign(x - cx) : y < cy ? 2 : 0;
    ents.push({y:cy, draw:() => { drawAura(ctx, cx, cy, c.f, t, 1, mv, c.fc); drawPirate(ctx, cx, cy, toLook(c.lk), dir, mv ? ph : 0, 1); label(c.n + ' · PNG', cx, cy + 14, '#fff', '#6b3f1f'); }});
  });
}
function drawPlayer(x, y, p, ph, me, id){
  const col = p.lk.sh === '#ffffff' || p.lk.sh === '#f2b632' ? '#6b3f1f' : p.lk.sh;
  drawAura(ctx, x, y, p.fruit || p.pw, performance.now(), 1, p.moving, p.fc);
  drawPirate(ctx, x, y, toLook(p.lk), p.dir, p.moving ? ph : 0, 1);
  label(p.name + (me ? ' (tu)' : '') + (p.rl ? ' · ' + p.rl : ''), x, y + 14, '#fff', col);
  if (!me && p.mhp) { const f = clamp(p.hp / p.mhp, 0, 1); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x - 15, y - 50, 30, 4); ctx.fillStyle = '#5adf7a'; ctx.fillRect(x - 15, y - 50, 30 * f, 4); }
  if (!me) { const a = peerAc.get(id); if (a) { const f = (performance.now() - a.at) / 400; if (f < 1) drawAction(x, y, a.k, a.ang, f); } }
  const msg = me ? (performance.now() - (S.myMsgAt || 0) < 6000 && S.me.msg) : bubbleFor(id, p);
  if (msg) bubble(msg, x, y - 56);
}
function label(t, x, y, fg, bg){
  if (ctx === pctx) { LBL.push(() => label(t, x, y, fg, bg)); return; }
  ctx.font = '17px VT323, monospace'; ctx.textAlign = 'center'; const w = ctx.measureText(t).width + 10;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 2, w, 16, 6); ctx.fill(); ctx.fillStyle = fg; ctx.fillText(t, x, y + 10);
}
function bubble(t, x, y){
  if (ctx === pctx) { LBL.push(() => bubble(t, x, y)); return; }
  ctx.font = '19px VT323, monospace'; ctx.textAlign = 'center';
  const words = t.split(' '), lines = [''];
  for (const w of words) { const tl = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w; if (ctx.measureText(tl).width > 180 && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = tl; }
  const bw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 18, bh = lines.length * 18 + 10;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a1a0c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x - bw / 2, y - bh, bw, bh, 10); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 6, y - 1); ctx.lineTo(x, y + 8); ctx.lineTo(x + 6, y - 1); ctx.fill();
  ctx.fillStyle = '#2a1a0c'; lines.forEach((l, i) => ctx.fillText(l, x, y - bh + 22 + i * 18));
}
function sparkle(x, y, t){
  const s = 1 + Math.sin(t / 200) * .2;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#fff6a0'; ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 14;
  ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 4 : 12, a = i * Math.PI / 4 + t / 900; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.restore();
}
function renderSailing(t){
  if (S.sailing.from === MOUNT) { renderClimb(t, S.sailing.t / sailDur()); return; }
  const p = S.sailing.t / sailTime();
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f6c27a'); g.addColorStop(.45, '#7ec0e0'); g.addColorStop(.46, '#1a6fa3'); g.addColorStop(1, '#08324f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 3;
  for (let i = 0; i < 30; i++) { const x = (i * 137 - t / 4) % (W + 100); const y = H * .5 + (i * 53) % (H * .5); ctx.beginPath(); ctx.arc(x < 0 ? x + W + 100 : x, y, 12, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  drawShip(ctx, W * (.15 + p * .7), H * .55 + Math.sin(t / 300) * 6, Math.min(1.8, W / 500));
  const cr = crew(); cr.forEach((c, i) => drawPirate(ctx, W * (.15 + p * .7) - 50 + i * 24, H * .55 - 16 + Math.sin(t / 300) * 6, toLook(c.lk), 1, 0, .8));
}
function drawConfetti(){
  if (confetti > 0) { for (let i = 0; i < 4; i++) conf.push({x:Math.random() * W, y:-10, vy:2 + Math.random() * 3, vx:(Math.random() - .5) * 2, c:['#d6402b', '#f2b632', '#2f9e57', '#2f7fd1', '#8a52c9'][i % 5]}); confetti--; }
  for (let i = conf.length - 1; i >= 0; i--) { const c = conf[i]; c.x += c.vx; c.y += c.vy; ctx.fillStyle = c.c; ctx.fillRect(c.x, c.y, 6, 9); if (c.y > H) conf.splice(i, 1); }
}

// ---------------------------------------------------------------- crew panel
function updateCrew(){
  const cr = crew();
  $('crew').innerHTML = cr.map(p => `<span><i style="background:${p.lk.sh}"></i>${esc(p.name)}${p.me ? ' (tu)' : ''} · ${p.isl < 0 ? 'in mare' : esc(ISLANDS[p.isl].name)} · ${p.done ? 'sogno avverato' : p.n + '/3'}</span>`).join('');
}

// ---------------------------------------------------------------- loop
let lastT = performance.now(), sendT = 0, crewT = 0, lastMsg = '';
function loop(t){
  const dt = Math.min(.05, (t - lastT) / 1000); lastT = t;
  if (S.started) {
    update(dt);
    if (S.me.msg !== lastMsg || S.me.msgT !== S.lastMsgT) { lastMsg = S.me.msg; S.lastMsgT = S.me.msgT; S.myMsgAt = performance.now(); }
    render(t);
    sendT += dt; if (sendT > .1) { sendT = 0; Net.send(myState()); }
    crewT += dt; if (crewT > .5) { crewT = 0; updateCrew(); if (!S.endShown && S.prog.done) checkEnd(false); }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// ui.js: fruit moves (Z X C V), items and the backpack (R), and the pixel HUD.
// Loaded after game.js, shares its globals (S, CB, EV, ETYPES, cstats, myHit...).

// ---------------------------------------------------------------- pixel icons
// tiny hand-made sprites: k outline, c/C = tint colour and its shadow
const IPAL = {k:'#1d120a', w:'#ffffff', g:'#c2ccd6', G:'#6a7480', y:'#f2c23a', Y:'#b8801a', b:'#9a6a3a', B:'#5a3a1a', r:'#d6402b', R:'#8a1a10', n:'#4ab85a', N:'#2a7a3a', l:'#8ad4ff'};
const ICONS = {
  sword:['..........kk', '.........kwk', '........kwgk', '.......kwgk.', '......kwgk..', '..k..kwgk...', '..kkkwgk....', '...kyGk.....', '...kYyk.....', '..kbkkyk....', '.kbk..kk....', '.kk.........'],
  gun:['............', '.kkkkkkkkkk.', 'kGggggggggGk', 'kGGGGGGGGkk.', '.kbbbkk.....', '.kbBkk......', 'kbbk........', 'kbBk........', 'kkk.........'],
  hammer:['.kkkkkkk....', 'kGgggggGk...', 'kGgggggGk...', 'kGGGGGGGk...', '.kkkbkkk....', '....kbk.....', '....kbk.....', '....kbk.....', '....kbk.....', '....kBk.....', '....kkk.....'],
  fist:['..kkkkkk....', '.kwkwkwkk...', 'kwwkwwkwwk..', 'kwwwwwwwwk..', 'kwwwwwwwk...', '.kwwwwwwk...', '..kwwwwk....', '..kkkkkk....'],
  armor:['.kk....kk.', 'kCck..kcCk', 'kCcckkccCk', '.kccccccck', '.kcCccCcck', '.kcccccck.', '..kcccccck', '..kcCcCck.', '..kkkkkkk.'],
  hat:['............', '....kkkk....', '...kccccck..', '..kcwwcccck.', '..kccccccck.', 'kkkcccccckkk', 'kCCCCCCCCCCk', '.kkCCCCCCkk.', '...kkkkkk...'],
  amulet:['...k....k...', '...k....k...', '....k..k....', '.....kk.....', '....kyyk....', '...kyccyk...', '...kycCyk...', '....kyyk....', '.....kk.....'],
  rum:['.....kk.....', '.....kbk....', '....kbbk....', '....kggk....', '...kggggk...', '..kgrrrrgk..', '..kgrwwrgk..', '..kgrrrrgk..', '..kggggggk..', '...kkkkkk...'],
  tonic:['.....kk.....', '.....kbk....', '....kbbk....', '....kggk....', '...kggggk...', '..kgnnnngk..', '..kgnwwngk..', '..kgnnnngk..', '..kggggggk..', '...kkkkkk...'],
  meat:['........kk..', '.......kwwk.', '......kwwk..', '..kkkkkwk...', '.krrrrrrk...', 'krRrrrrrk...', 'krrrrRrrk...', 'krrrrrrk....', '.kRRRRk.....', '..kkkk......'],
  bomb:['.......kk.', '......kyk.', '.....kbk..', '...kkkkk..', '..kGGGGGk.', '.kGwGGGGGk', '.kGGGGGGGk', '.kGGGGGGGk', '..kGGGGGk.', '...kkkkk..'],
  grog:['..kkkkkk..', '.kyyyyyykk', '.kbbbbbbkyk', '.kbBbbBbk.k', '.kbbbbbbkyk', '.kbBbbBbkk.', '.kbbbbbbk..', '..kkkkkk...'],
  bag:['....kkkk....', '...kb..bk...', '..kkkkkkkk..', '.kbbbbbbbbk.', 'kbbbyybbbbbk', 'kbbbyybbbbbk', 'kbbbbbbbbbbk', 'kBbbbbbbbbBk', '.kBBBBBBBBk.', '..kkkkkkkk..'],
  flag:['.k.........', '.kkkkkkk...', '.krrrrrrk..', '.krrwwrrrk.', '.krrwwrrk..', '.krrrrrrrk.', '.kkkkkkkk..', '.k.........', '.k.........', '.k.........', 'kkk........'],
  chat:['.kkkkkkkkkk.', 'kwwwwwwwwwwk', 'kwkkwkkwkkwk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', '.kkwkkkkkkk.', '..kwk.......', '..kk........'],
  coin:['...kkkk...', '..kyyyyk..', '.kyyYYyyk.', 'kyyYyyyyyk', 'kyyYyyyyyk', 'kyyYyyyyyk', '.kyyYYyyk.', '..kyyyyk..', '...kkkk...'],
  heart:['.kk...kk.', 'krrk.krrk', 'krwrkrrrk', 'krrrrrrrk', '.krrrrrk.', '..krrrk..', '...krk...', '....k....'],
  boot:['...kkkk...', '...knnk...', '...knnk...', '...knnk...', '...knnkkk.', '..knnnnnnk', '..knnnnnnk', '..kkkkkkkk'],
  fruit:['.....kk.....', '....knk.....', '..kkkkkkk...', '.kcCcccCck..', 'kcccCccCcck.', 'kcCcccCcccck', 'kccCccccCcck', 'kcccCccCcck.', '.kcCcccCck..', '..kkkkkkk...'],
  shell:['....kkkk....', '...kwyywk...', '..kwywywyk..', '.kwyywywyyk.', '.kwywywywyk.', 'kwyywywywyyk', 'kkkkkkkkkkkk'],
  gear:['...kk.kk...', '..kgGkgGk..', '.kkgggggkk.', 'kgggkkkgggk', 'kGgk...kgGk', '.kgk.y.kgk.', 'kGgk...kgGk', 'kgggkkkgggk', '.kkgggggkk.', '..kgGkgGk..', '...kk.kk...'],
  scale:['....kk....', '...kcck...', '..kcwcck..', '.kcwccCck.', '.kccccCck.', 'kccccCCcck', 'kcccCCccck', '.kccCcccCk', '..kkCCcck.', '....kkkk..'],
  lock:['..kkkk..', '.kG..Gk.', '.kG..Gk.', 'kkkkkkkk', 'kyyyyyyk', 'kyyYYyyk', 'kyyYYyyk', 'kkkkkkkk'],
  // fruit move kinds
  bolt:['............', '.......kkk..', '......kcwck.', '..kk.kccccck', '.kCCkcccccck', 'kCC..kccccck', '......kcCck.', '.......kkk..'],
  multi:['.......kk...', '......kcwk..', '..kk..kcck..', '.kCCk..kk.kk', 'kCC..kk..kcwk', '.....kcwk.kk.', '..kk.kcck....', '.kCCk.kk.....'],
  nova:['.....k.....', '..k..c..k..', '...kcccck..', '..kcCkkCck.', 'kccCk..kCcck', '..kcCkkCck.', '...kcccck..', '..k..c..k..', '.....k.....'],
  cone:['..........kk', '.......kkcck', '.....kkcccck', 'kk.kkccCcck.', 'kcCccccCck..', 'kk.kkccCcck.', '.....kkcccck', '.......kkcck', '..........kk'],
  dash:['...k...k....', '...kck.kck..', '....kck.kck.', '.....kck.kck', '....kck.kck.', '...kck.kck..', '...k...k....'],
  zone:['............', '...kkkkkk...', '.kkccCCcckk.', 'kcccCccCccck', 'kccCcwwcCcck', 'kcccCccCccck', '.kkccCCcckk.', '...kkkkkk...'],
  buff:['.kkkkkkkkk.', 'kcccccccCck', 'kcwwcccccCk', 'kcwccccccCk', 'kccccccccCk', '.kcccccccCk', '.kcccccCck.', '..kccccck..', '...kcCck...', '....kkk....'],
  pull:['..kkk..kkk..', '.kcCk..kcCk.', '.kcCk..kcCk.', '.kcCk..kcCk.', '.kcCkkkkcCk.', '.kccCCCCcck.', '..kcccccck..', '...kkkkkk...'],
  beam:['.......kkk.', '......kcwk.', '.....kcwk..', '....kcwkkk.', '...kcwwwck.', '..kkkcwk...', '....kcwk...', '...kcwk....', '..kcwk.....', '..kkk......'],
  heal:['...kkkk...', '...kcck...', '...kcck...', 'kkkkcckkkk', 'kccccccwck', 'kccccccwck', 'kkkkcckkkk', '...kcck...', '...kcck...', '...kkkk...'],
};
const icoCache = new Map();
function icon(name, tint){
  const key = name + (tint || ''); if (icoCache.has(key)) return icoCache.get(key);
  const rows = ICONS[name] || ICONS.bag, w = Math.max(...rows.map(r => r.length)), h = rows.length, n = Math.max(w, h);
  const cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d');
  const t = /^#[0-9a-f]{6}$/i.test(tint || '') ? tint : '#e8e0d0', ox = Math.floor((n - w) / 2), oy = Math.floor((n - h) / 2);
  const pal = {...IPAL, c:t, C:shade(t, -.3)};
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { c.fillStyle = pal[ch]; c.fillRect(ox + x, oy + y, 1, 1); } }));
  const out = {cv, url:cv.toDataURL()}; icoCache.set(key, out); return out;
}
const icoImg = (name, tint, cls = '') => `<img class="pxi ${cls}" alt="" src="${icon(name, tint).url}">`;

// ---------------------------------------------------------------- fruit moves
// four moves for each fruit: Name:kind. The kind decides how it plays.
const FM_RAW = {
  pezzi:'Mano Volante:bolt|Turbine di Pezzi:nova|Corpo Sparso:dash|Festa dei Pezzi:zone',
  scoppio:'Dito Scoppio:bolt|Calcio Esplosivo:cone|Mina Nascosta:zone|Grande Detonazione:nova',
  piuma:'Passo Piuma:dash|Pugno d\'Ancora:cone|Corpo di Piombo:buff|Caduta da Mille Tonnellate:nova',
  fiore:'Braccia in Fiore:cone|Prato di Mani:zone|Abbraccio Stretto:pull|Giardino Gigante:nova',
  calamita:'Chiodi Rapidi:multi|Richiamo del Ferro:pull|Scudo di Rottami:buff|Tempesta Magnetica:zone',
  filo:'Filo Tagliente:beam|Rete d\'Acciaio:zone|Marionetta:pull|Gabbia di Fili:nova',
  palmo:'Spinta:cone|Bolla di Pressione:bolt|Assorbi Dolore:heal|Onda del Palmo:beam',
  stanza:'Taglio a Distanza:beam|Scambio:dash|Stanza Chiusa:zone|Bisturi del Cielo:nova',
  scossa:'Pugno Tremante:cone|Crepa:beam|Passo Sismico:dash|Terremoto:nova',
  radice:'Radice Spinosa:bolt|Intrico:zone|Corteccia:buff|Foresta Furiosa:nova',
  freccia:'Freccia:bolt|Pioggia di Frecce:multi|Freccia Vivente:dash|Arsenale:zone',
  veleno:'Sputo Velenoso:bolt|Nube Tossica:zone|Antidoto Interno:heal|Serpe di Veleno:beam',
  bolla:'Bolla Rimbalzante:bolt|Raffica di Bolle:multi|Bolla Scudo:buff|Bolla Gigante:nova',
  eco:'Grido:cone|Eco Ferita:bolt|Senso dell\'Eco:buff|Boato:nova',
  pasta:'Pugno Molle:cone|Trappola Appiccicosa:zone|Corpo Elastico:buff|Valanga di Pasta:nova',
  fumo:'Mano di Fumo:pull|Nebbia Grigia:zone|Fumo Leggero:dash|Serpente di Fumo:beam',
  sabbia:'Lama di Sabbia:bolt|Sabbie Mobili:zone|Prosciuga:pull|Tempesta del Deserto:nova',
  tuono:'Scintilla:bolt|Fulmine:beam|Passo Lampo:dash|Giudizio del Tuono:zone',
  buio:'Mano Nera:pull|Pozzo Oscuro:zone|Velo d\'Ombra:buff|Eclisse:nova',
  lume:'Raggio:beam|Lampo Accecante:nova|Passo di Luce:dash|Pioggia di Luce:multi',
  lava:'Pugno di Magma:bolt|Pozza di Lava:zone|Pelle di Roccia:buff|Eruzione:nova',
  gelo:'Lancia di Ghiaccio:bolt|Sentiero Gelato:dash|Corazza di Brina:buff|Era Glaciale:nova',
  fiamma:'Palla di Brace:bolt|Lingua di Fuoco:cone|Cerchio di Fiamme:zone|Sole Cadente:nova',
  gas:'Soffio:cone|Nube Pesante:zone|Corpo di Gas:dash|Esalazione:nova',
  bosco:'Ramo Frusta:beam|Radici Prensili:pull|Linfa:heal|Bosco Vivente:zone',
  neve:'Palla di Neve:bolt|Bufera:cone|Pupazzo di Neve:buff|Valanga:nova',
  palude:'Fango:bolt|Pantano:zone|Inghiottire:pull|Marea di Melma:nova',
  cenere:'Brace:bolt|Coltre di Cenere:zone|Corpo di Cenere:dash|Soffocare:nova',
  vento:'Lama di Vento:bolt|Raffica:cone|Scatto:dash|Tornado:zone',
  pantera:'Graffio:cone|Balzo:dash|Ruggito:buff|Furia Felina:nova',
  unicorno:'Carica:dash|Corno Lucente:beam|Benedizione:heal|Spezza-Maledizioni:nova',
  serpente:'Coda di Nuvola:cone|Tuffo dal Cielo:dash|Canto Profondo:heal|Diluvio:zone',
  fenice:'Piume Elettriche:multi|Picchiata:dash|Ali di Tempesta:cone|Temporale:zone',
  statua:'Pugno di Corallo:cone|Scaglie:multi|Barriera di Corallo:buff|Scogliera:nova',
  lupo:'Morso:cone|Corsa Lunare:dash|Ululato:buff|Luna Piena:nova',
  idra:'Sette Morsi:multi|Veleno Antico:zone|Rigenerazione:heal|Assalto delle Teste:nova',
  volpe:'Fuochi Fatui:multi|Illusione:dash|Nove Code:cone|Tempesta di Code:nova',
  cavallo:'Zoccolo:cone|Galoppo Celeste:dash|Vento d\'Ali:bolt|Carica dal Cielo:nova',
  drago:'Guscio Rotante:dash|Morso:cone|Guscio d\'Isola:buff|Maremoto:nova',
};
const FM_CLASS = {
  corpo:'Colpo del Frutto:bolt|Ondata:cone|Scatto:dash|Risveglio:nova',
  elemento:'Proiettile Elementale:bolt|Area Elementale:zone|Forma Elementale:dash|Cataclisma:nova',
  bestia:'Artigli:cone|Balzo:dash|Forma Bestia:buff|Furia:nova',
};
FM_CLASS.corposp = FM_CLASS.ignoto = FM_CLASS.corpo; FM_CLASS.antica = FM_CLASS.mitica = FM_CLASS.bestia;
const KIND = {
  bolt:{d:'Un proiettile in linea retta.', f:1.3}, multi:{d:'Tre colpi a ventaglio.', f:.8}, nova:{d:'Un\'esplosione tutto intorno a te.', f:1.15},
  cone:{d:'Un\'ondata larga davanti a te.', f:1.35}, dash:{d:'Uno scatto in avanti che travolge i nemici. Sei invulnerabile mentre scatti.', f:1.1},
  zone:{d:'Un\'area che ferisce chi ci sta dentro per 4 secondi.', f:.4}, buff:{d:'Per 8 secondi: più danni, meno danni subiti e più velocità.', f:0},
  pull:{d:'Afferra e colpisce tutti i nemici vicini.', f:1}, beam:{d:'Un raggio lungo che trapassa tutti i nemici in fila.', f:1.45}, heal:{d:'Ti cura e toglie il veleno.', f:0},
};
const SLOT = {cd:[3, 6, 10, 22], sta:[12, 18, 24, 32], mul:[1, 1.4, 1.9, 3.2], key:['Z', 'X', 'C', 'V']};
function movesOf(fruit, cfc){
  if (!fruit) return null;
  const raw = FM_RAW[fruit] || FM_CLASS[(FRUIT[fruit] || [])[2] || cfc] || FM_CLASS.corpo;
  return raw.split('|').map((s, i) => { const [n, k] = s.split(':'); return {n, k, i, cd:SLOT.cd[i], sta:SLOT.sta[i], d:KIND[k].d}; });
}
const myMoves = () => movesOf(S.me.cust.fruit, S.me.cfc);
const fruitCol = (p = S.me.cust) => (/^#[0-9a-f]{6}$/i.test(p.fc || '') ? p.fc : (FRUIT[p.fruit] || [])[4]) || '#e8e0d0';
CB.cd = [0, 0, 0, 0]; CB.zones = []; CB.fx = []; CB.dash = null; CB.guard = 0;

function canCast(slot){
  const mv = myMoves(); if (!mv) { toast('Non hai mangiato un Frutto del Mare.'); return false; }
  if (CB.cd[slot] > performance.now()) return false;
  return true;
}
function castMove(slot, ang){
  const mv = (myMoves() || [])[slot]; if (!mv) return;
  const c = cstats(), m = S.me, col = fruitCol(), now = performance.now();
  const pow = c.light * (1.2 + c.s.wil / 80) * SLOT.mul[slot] * KIND[mv.k].f;
  const ca = Math.cos(ang), sa = Math.sin(ang), rad = v => ETYPES[v.type].r * (ETYPES[v.type].scale || 1);
  const hitIf = fn => { for (const v of EV.values()) if (v.st !== 6 && fn(v, rad(v))) myHit(v.id, pow, true); };
  fxSpawn(mv.k, m.x, m.y, ang, col, slot, S.me.id);
  switch (mv.k) {
    case 'bolt': CB.proj.push({x:m.x, y:m.y - 18, vx:ca * 540, vy:sa * 540, dmg:pow, life:1.15, c:col, s:7 + slot * 1.5}); break;
    case 'multi': for (const d of [-.26, 0, .26]) CB.proj.push({x:m.x, y:m.y - 18, vx:Math.cos(ang + d) * 520, vy:Math.sin(ang + d) * 520, dmg:pow, life:1, c:col, s:5}); break;
    case 'nova': { const R = 80 + slot * 22; hitIf((v, r) => dist(m.x, m.y, v.rx, v.ry) < R + r); CB.shake = .15; break; }
    case 'cone': { const R = 84 + slot * 16; hitIf((v, r) => { const d = dist(m.x, m.y, v.rx, v.ry), a = Math.atan2(v.ry - m.y, v.rx - m.x), da = Math.abs(((a - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI); return d < R + r && (da < .95 || d < r + 10); }); break; }
    case 'dash': CB.dash = {ang, t:.26, hit:new Set(), pow}; CB.inv = .32; break;
    case 'zone': CB.zones.push({x:m.x + ca * 100, y:m.y + sa * 100, r:62 + slot * 12, t:4, next:0, pow, c:col, mine:true}); break;
    case 'buff': S.buff = now + 8000; CB.guard = now + 8000; toast(mv.n + '!'); break;
    case 'pull': { const R = 150; hitIf((v, r) => dist(m.x, m.y, v.rx, v.ry) < R + r); break; }
    case 'beam': { const L = 260 + slot * 30; hitIf((v, r) => { const dx = v.rx - m.x, dy = v.ry - 14 - (m.y - 18), along = dx * ca + dy * sa, side = Math.abs(-dx * sa + dy * ca); return along > -10 && along < L + r && side < 18 + r; }); break; }
    case 'heal': { const h = Math.round(c.mhp * (.18 + slot * .06)); CB.hp = Math.min(c.mhp, CB.hp + h); CB.poison = 0; num('+' + h, m.x, m.y - 50, '#5adf7a'); break; }
  }
}
function enterHollow(inside){
  const I = ISLANDS[S.me.isl]; if (!I.mouth) return;
  const [x, y] = inside ? I.hollowOut : I.mouth;
  S.me.x = x; S.me.y = y + (inside ? -10 : 26); S.target = null; CB.kb = null;
  if (inside) { toast('Scivoli lungo la lingua di Morrow... e ti ritrovi in una caverna che respira.'); if (mqSpots && MQ.some(q => { const o = mqObj(q); return o && o.k === 'spots' && o.ids.includes('bocca'); }) && !(S.prog.mqs || {}).bocca) mqSpot('bocca'); }
  else toast('Morrow sbadiglia e ti rimette sulla spiaggia.');
}
const grabSeen = new Set(); let morrowT = 30;
function capeEvents(dt){
  const I = ISLANDS[S.me.isl], m = S.me;
  for (const v of EV.values()) { if (v.grab && !grabSeen.has(v.id)) { grabSeen.add(v.id); toast('Rook Vane ha raggiunto la bocca di Morrow e si è curato col suo sangue! Tenetelo lontano dalla balena!'); CB.shake = .3; } if (!v.grab) grabSeen.delete(v.id); }
  if (!I.whale || S.sailing) return;
  morrowT -= dt;
  const d = dist(m.x, m.y, I.whaleHead[0] * T, I.whaleHead[1] * T);
  if (morrowT <= 0) { morrowT = 40 + Math.random() * 25;
    if (d < 900) { CB.shake = .5; toast(mqDone('promessa') ? 'Morrow si gira nel sonno e sbuffa uno spruzzo: sembra contenta.' : 'Morrow si muove nel sonno: un\'onda si abbatte sulla riva!');
      if (d < 420 && !mqDone('promessa') && CB.dead <= 0) { const a = Math.atan2(m.y - I.whaleHead[1] * T, m.x - I.whaleHead[0] * T); CB.kb = {vx:Math.cos(a) * 260, vy:Math.sin(a) * 260, t:.35}; } } }
}
function drawWhaleFx(I, t){
  const W2 = I.whale, hx = (W2.x + W2.w * .44) * T, hy = (W2.y - 4) * T, k = (t % 9000) / 9000;
  if (k < .18) { const q = k / .18; ctx.fillStyle = `rgba(230,248,255,${.8 * (1 - q)})`; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .18; ctx.beginPath(); ctx.arc(hx + Math.cos(a) * q * 90, hy - 30 + Math.sin(a) * q * 150, 9 - q * 4, 0, 7); ctx.fill(); } }
  if (mqDone('promessa') || (S.prog.mqs || {}).fronte) { // the crew's sign on Morrow's brow, and lanterns
    const fx = (W2.x + W2.w * .12) * T, fy = (W2.y + W2.h * .6) * T - W2.h * T * .72 * .9;
    ctx.strokeStyle = '#fff4c8'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(fx, fy, 22, Math.PI * .1, Math.PI * .9, true); ctx.stroke(); ctx.beginPath(); ctx.moveTo(fx - 22, fy + 8); ctx.quadraticCurveTo(fx, fy + 22, fx + 22, fy + 8); ctx.stroke();
    ctx.fillStyle = `rgba(255,220,120,${.7 + Math.sin(t / 300) * .2})`; for (const dx of [-34, 34]) { ctx.beginPath(); ctx.arc(fx + dx, fy + 14, 6, 0, 7); ctx.fill(); }
  }
}
// called every frame from combatStep
function uiStep(dt){
  const m = S.me, now = performance.now();
  capeEvents(dt);
  if (CB.dash) {
    const D = CB.dash, sp = 720, nx = m.x + Math.cos(D.ang) * sp * dt, ny = m.y + Math.sin(D.ang) * sp * dt;
    if (canStand(nx, m.y)) m.x = nx; if (canStand(m.x, ny)) m.y = ny;
    for (const v of EV.values()) if (v.st !== 6 && !D.hit.has(v.id) && dist(m.x, m.y, v.rx, v.ry) < 34 + ETYPES[v.type].r * (ETYPES[v.type].scale || 1)) { D.hit.add(v.id); myHit(v.id, D.pow, true); }
    D.t -= dt; if (D.t <= 0) CB.dash = null;
  }
  for (const z of CB.zones) {
    z.t -= dt; z.next -= dt;
    if (z.mine && z.next <= 0 && z.t > 0) { z.next = .5; for (const v of EV.values()) if (v.st !== 6 && dist(z.x, z.y, v.rx, v.ry) < z.r + ETYPES[v.type].r) myHit(v.id, z.pow, false); }
  }
  CB.zones = CB.zones.filter(z => z.t > 0);
  CB.fx = CB.fx.filter(f => now - f.at < f.dur);
  const E = eqBonus(); if (E.regen && CB.dead <= 0) CB.hp = Math.min(cstats().mhp, CB.hp + E.regen * dt);
}
// visuals, used for me and for crewmates
function fxSpawn(k, x, y, ang, col, slot, pid){
  const now = performance.now(), dur = {nova:450, cone:350, dash:420, buff:8000, pull:500, beam:320, heal:900}[k] || 0;
  if (dur) CB.fx.push({k, x, y, ang, c:col, slot, at:now, dur, pid});
}
function peerMoveFx(id, p, sm, ang){
  const slot = p.ac[3] | 0, mv = (movesOf(p.fruit, null) || [])[slot]; if (!mv || !sm) return;
  const col = fruitCol(p), ca = Math.cos(ang), sa = Math.sin(ang);
  fxSpawn(mv.k, sm.x, sm.y, ang, col, slot, id);
  if (mv.k === 'bolt') peerShots.push({x:sm.x, y:sm.y - 18, vx:ca * 540, vy:sa * 540, life:1.1, c:col, s:7 + slot * 1.5});
  if (mv.k === 'multi') for (const d of [-.26, 0, .26]) peerShots.push({x:sm.x, y:sm.y - 18, vx:Math.cos(ang + d) * 520, vy:Math.sin(ang + d) * 520, life:1, c:col, s:5});
  if (mv.k === 'zone') CB.zones.push({x:sm.x + ca * 100, y:sm.y + sa * 100, r:62 + slot * 12, t:4, next:0, c:col, mine:false});
}
function fxPos(f){ if (f.pid === S.me.id) return [S.me.x, S.me.y]; const sm = smooth.get(f.pid); return sm ? [sm.x, sm.y] : [f.x, f.y]; }
function drawFx(){
  const now = performance.now(), c = ctx;
  for (const z of CB.zones) {
    const a = Math.min(1, z.t) * .55, pul = Math.sin(now / 120) * 3;
    c.fillStyle = z.c; c.globalAlpha = a * .45; c.beginPath(); c.ellipse(z.x, z.y, z.r + pul, (z.r + pul) * .6, 0, 0, 7); c.fill();
    c.globalAlpha = a; c.strokeStyle = z.c; c.lineWidth = 3; c.stroke();
    for (let k = 0; k < 6; k++) { const q = (now / 900 + k / 6) % 1, aa = k * 1.05 + now / 1400; c.globalAlpha = a * (1 - q); c.fillRect(z.x + Math.cos(aa) * z.r * .6 - 2, z.y + Math.sin(aa) * z.r * .36 - q * 26, 4, 4); }
  }
  for (const f of CB.fx) {
    const k = (now - f.at) / f.dur, [x, y] = fxPos(f);
    c.globalAlpha = 1 - k; c.strokeStyle = f.c; c.fillStyle = f.c;
    if (f.k === 'nova') { const R = (80 + f.slot * 22) * (.3 + k * .7); c.lineWidth = 6; c.beginPath(); c.ellipse(x, y - 8, R, R * .65, 0, 0, 7); c.stroke(); c.globalAlpha = (1 - k) * .3; c.fill(); }
    if (f.k === 'cone') { const R = (84 + f.slot * 16) * (.4 + k * .6); c.globalAlpha = (1 - k) * .55; c.beginPath(); c.moveTo(x, y - 14); c.arc(x, y - 14, R, f.ang - .95, f.ang + .95); c.closePath(); c.fill(); c.globalAlpha = 1 - k; c.lineWidth = 3; c.stroke(); }
    if (f.k === 'dash') { c.lineWidth = 10 * (1 - k); c.beginPath(); c.moveTo(f.x, f.y - 14); c.lineTo(f.x + Math.cos(f.ang) * 190 * Math.min(1, k * 2.5), f.y - 14 + Math.sin(f.ang) * 190 * Math.min(1, k * 2.5)); c.stroke(); }
    if (f.k === 'beam') { const L = 260 + f.slot * 30; c.lineWidth = 16 * (1 - k) + 2; c.beginPath(); c.moveTo(f.x, f.y - 18); c.lineTo(f.x + Math.cos(f.ang) * L, f.y - 18 + Math.sin(f.ang) * L); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 4 * (1 - k); c.stroke(); }
    if (f.k === 'pull') { const R = 150 * (1 - k); c.lineWidth = 4; c.beginPath(); c.ellipse(x, y - 8, R, R * .6, 0, 0, 7); c.stroke(); }
    if (f.k === 'heal') { c.fillStyle = '#5adf7a'; for (let i = 0; i < 6; i++) { const yy = y - 20 - k * 40 - (i % 3) * 10, xx = x + Math.sin(i * 2.4) * 16; c.fillRect(xx - 1.5, yy - 5, 3, 10); c.fillRect(xx - 5, yy - 1.5, 10, 3); } }
    if (f.k === 'buff') { c.globalAlpha = .35 + Math.sin(now / 150) * .15; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y - 20, 22, 30, 0, 0, 7); c.stroke(); }
  }
  c.globalAlpha = 1;
}

// ---------------------------------------------------------------- items
// s = slot: arma, testa, corpo, amuleto, uso (consumable). t = tier 0..3. col tints the icon.
const ITEMS = {
  giubba:{n:'Giubba di Cuoio', s:'corpo', t:0, col:'#9a6a3a', red:.04, hp:10},
  mantello:{n:'Mantello del Navigante', s:'corpo', t:0, col:'#3a6a9a', red:.03, hp:8, sta:12},
  cotta:{n:'Cotta di Maglia', s:'corpo', t:1, col:'#a8b0b8', red:.08, hp:18},
  corazza:{n:'Corazza di Bronzo', s:'corpo', t:2, col:'#c8902a', red:.12, hp:28},
  piastre:{n:'Piastre di Corallo', s:'corpo', t:2, col:'#e8706a', red:.14, hp:34, regen:.6},
  scaglie:{n:'Armatura di Scaglie Abissali', s:'corpo', t:3, col:'#2a8a8a', red:.18, hp:50},
  bandana:{n:'Bandana Rossa', s:'testa', t:0, col:'#c83a2a', dmg:.04},
  tricorno:{n:'Tricorno Logoro', s:'testa', t:1, col:'#4a3a2a', red:.04, hp:10},
  elmo:{n:'Elmo da Palombaro', s:'testa', t:2, col:'#b8902a', red:.07, hp:22},
  corona:{n:'Corona Spezzata', s:'testa', t:3, col:'#f2c23a', dmg:.1, hp:20},
  dente:{n:'Dente di Squalo', s:'amuleto', t:0, col:'#e8e0d0', dmg:.07},
  perla:{n:'Perla Nera', s:'amuleto', t:1, col:'#3a2a4a', heal:.08},
  ciondolo:{n:'Ciondolo del Vento', s:'amuleto', t:1, col:'#8ad4ff', sta:20},
  occhio:{n:'Occhio di Marea', s:'amuleto', t:2, col:'#2a8fbf', dmg:.06, red:.05},
  stella:{n:'Stella Marina Viva', s:'amuleto', t:3, col:'#f2a03a', regen:1.2, hp:10},
  canto:{n:'Canto di Morrow', s:'amuleto', t:3, col:'#7fb0d8', regen:.8, hp:15, red:.03},
  componenti:{n:'Componenti del Faro', s:'mat', t:1, ic:'gear', d:'Materiale: ingranaggi e lenti per riparare strumenti di navigazione.'},
  scaglia:{n:'Scaglia di Balena Antica', s:'mat', t:2, ic:'scale', col:'#7fb0d8', d:'Materiale raro: una scaglia caduta dalla schiena di Morrow. Brilla al buio.'},
  carne:{n:'Carne Secca', s:'uso', t:0, ic:'meat', d:'Ti cura del 40% della vita.'},
  antidoto:{n:'Antidoto', s:'uso', t:0, ic:'tonic', d:'Toglie il veleno e cura un po\'.'},
  grog:{n:'Barile di Grog', s:'uso', t:1, ic:'grog', d:'Riempie una borraccia di rum (massimo 5).'},
  bomba:{n:'Bomba a Mano', s:'uso', t:1, ic:'bomb', d:'Esplode davanti a te e ferisce tutti i nemici intorno.'},
};
for (const w of CR.WEAPONS) ITEMS['w:' + w.id] = {n:w.n, s:'arma', t:Math.max(0, w.s - 1), wid:w.id, st:w.s, ic:w.k === 'gun' ? 'gun' : w.k === 'blade' ? 'sword' : 'hammer'};
const SLOT_N = {arma:'Arma', testa:'Testa', corpo:'Corpo', amuleto:'Amuleto', uso:'Oggetto', mat:'Materiale'};
const itemIcon = (it, cls) => icoImg(it.ic || ({corpo:'armor', testa:'hat', amuleto:'amulet'})[it.s] || 'bag', it.col, cls);
function itemStats(it){
  const o = [];
  if (it.s === 'arma') o.push('Danni +' + Math.round(it.st * 12) + '% · ' + '★'.repeat(it.st));
  if (it.dmg) o.push('Danni +' + Math.round(it.dmg * 100) + '%'); if (it.red) o.push('Difesa +' + Math.round(it.red * 100) + '%');
  if (it.hp) o.push('Vita +' + it.hp); if (it.sta) o.push('Stamina +' + it.sta); if (it.heal) o.push('Cura del rum +' + Math.round(it.heal * 100) + '%');
  if (it.regen) o.push('Rigenera ' + it.regen + ' PV/s'); if (it.d) o.push(it.d);
  return o.join(' · ');
}
const invList = () => S.prog.inv || (S.prog.inv = []);
const curWpn = () => (S.prog && typeof S.prog.wpn === 'string') ? S.prog.wpn : (S.me.wp || [])[0] || '';
function eqBonus(){
  const E = {hp:0, red:0, dmg:0, sta:0, heal:0, regen:0}, eq = (S.prog && S.prog.eq) || {};
  for (const s of ['testa', 'corpo', 'amuleto']) { const it = ITEMS[eq[s]]; if (it) for (const k in E) E[k] += it[k] || 0; }
  return E;
}
function invInit(){
  if (!S.prog.inv) { S.prog.inv = [{id:'carne', n:2}, {id:'antidoto', n:1}]; S.prog.eq = {corpo:'giubba'}; saveProg(); }
  S.prog.eq = S.prog.eq || {};
  applyWeaponLook();
}
function applyWeaponLook(){
  const w = WPN[curWpn()];
  S.me.lk = cleanLook({...S.me.lk, wk:w ? w.k : '', ws:w ? w.s : 0, bl:S.me.style === 'spada' ? Math.max(w && w.k === 'blade' ? 1 : 0, (S.me.wp || []).filter((x, i) => i && x && WPN[x] && WPN[x].k === 'blade').length + (w && w.k === 'blade' ? 1 : 0)) : 0});
}
function addItem(id, n = 1, quiet){
  const it = ITEMS[id], L = invList(); if (!it) return false;
  const st = L.find(e => e.id === id);
  if (st && (it.s === 'uso' || it.s === 'mat')) st.n += n;
  else { if (L.length >= 24) { toast('Lo zaino è pieno: ' + it.n + ' è rimasto a terra.'); return false; } L.push({id, n}); }
  if (!quiet) { num('+ ' + it.n, S.me.x, S.me.y - 78, '#8ad4ff'); toast('Hai trovato: ' + it.n + (it.s !== 'uso' ? ' (apri lo zaino con R)' : '')); }
  saveProg(); invRefresh(); return true;
}
const tierNow = () => S.me.isl === MOUNT ? 0 : S.me.isl === CAPE ? 1 : Math.min(4, S.me.isl + 2);
function lootRoll(kind){
  const r = Math.random(), T = tierNow(), uso = ['carne', 'carne', 'antidoto', 'grog', 'bomba'];
  if (kind === 'mob' && r > .05) return; if (kind === 'cache' && r > .7) return;
  if (kind === 'mob' || (kind === 'cache' && Math.random() < .35)) { addItem(uso[Math.floor(Math.random() * uso.length)]); return; }
  const maxT = Math.min(3, Math.floor(T / 1.5) + (kind === 'boss' ? 1 : 0)), minT = kind === 'boss' ? Math.min(maxT, 1) : 0, wep = Math.random() < .4;
  let pool = Object.keys(ITEMS).filter(k => { const it = ITEMS[k]; return it.s !== 'uso' && it.s !== 'mat' && (it.s === 'arma') === wep && it.t >= minT && it.t <= maxT; });
  if (!pool.length) pool = Object.keys(ITEMS).filter(k => ITEMS[k].s !== 'uso' && ITEMS[k].s !== 'mat' && ITEMS[k].t <= maxT);
  addItem(pool[Math.floor(Math.random() * pool.length)]);
}
function useItem(idx){
  const e = invList()[idx], it = e && ITEMS[e.id]; if (!it) return;
  const c = cstats(), m = S.me;
  if (CB.dead > 0) return;
  if (e.id === 'carne') { const h = Math.round(c.mhp * .4); CB.hp = Math.min(c.mhp, CB.hp + h); num('+' + h, m.x, m.y - 50, '#5adf7a'); }
  if (e.id === 'antidoto') { CB.poison = 0; const h = Math.round(c.mhp * .1); CB.hp = Math.min(c.mhp, CB.hp + h); toast('Il veleno se ne va.'); }
  if (e.id === 'grog') { if (CB.flasks >= 5) { toast('Le borracce sono già piene.'); return; } CB.flasks++; toast('Una borraccia di rum in più.'); }
  if (e.id === 'bomba') { const a = aimAngle(), bx = m.x + Math.cos(a) * 90, by = m.y + Math.sin(a) * 90; for (const v of EV.values()) if (v.st !== 6 && dist(bx, by, v.rx, v.ry) < 90) myHit(v.id, 30 + c.light * 2, true); CB.fx.push({k:'nova', x:bx, y:by, ang:0, c:'#ff7a2a', slot:0, at:performance.now(), dur:450, pid:null}); CB.shake = .25; }
  if (--e.n <= 0) invList().splice(idx, 1);
  saveProg(); invRefresh();
}
function equipItem(idx){
  const L = invList(), e = L[idx], it = e && ITEMS[e.id]; if (!it) return;
  if (it.s === 'uso') { useItem(idx); return; }
  if (it.s === 'mat') return;
  L.splice(idx, 1);
  if (it.s === 'arma') { const old = curWpn(); S.prog.wpn = it.wid; if (old && ITEMS['w:' + old]) L.push({id:'w:' + old, n:1}); applyWeaponLook(); }
  else { const old = S.prog.eq[it.s]; S.prog.eq[it.s] = e.id; if (old) L.push({id:old, n:1}); }
  CB.hp = Math.min(CB.hp, cstats().mhp); CB.sta = Math.min(CB.sta, cstats().msta);
  toast('Equipaggiato: ' + it.n); invSel = null; saveProg(); invRefresh();
}
function unequip(slot){
  const L = invList(); if (L.length >= 24) { toast('Lo zaino è pieno.'); return; }
  if (slot === 'arma') { const old = curWpn(); if (!old) return; S.prog.wpn = ''; L.push({id:'w:' + old, n:1}); applyWeaponLook(); }
  else { const old = S.prog.eq[slot]; if (!old) return; delete S.prog.eq[slot]; L.push({id:old, n:1}); }
  CB.hp = Math.min(CB.hp, cstats().mhp); invSel = null; saveProg(); invRefresh();
}
function dropItem(idx){ const L = invList(), e = L[idx]; if (!e) return; L.splice(idx, 1); invSel = null; saveProg(); invRefresh(); }

// ---------------------------------------------------------------- backpack screen
let invTab = 'tutto', invSel = null; // invSel: {bag:idx} or {eq:slot}
const INV_TABS = [['tutto', 'Tutto'], ['arma', 'Armi'], ['equip', 'Armature'], ['uso', 'Oggetti'], ['frutto', 'Frutto'], ['reliquie', 'Reliquie']];
const invOpen = () => !$('inv').classList.contains('hide');
function openInv(){ if (!S.started) return; $('inv').classList.remove('hide'); invSel = null; renderInv(); }
function closeInv(){ $('inv').classList.add('hide'); }
function invRefresh(){ if (invOpen()) renderInv(); hudDirty = true; }
function renderInv(){
  const c = cstats(), eq = S.prog.eq || {}, w = WPN[curWpn()];
  $('invtabs').innerHTML = INV_TABS.map(([k, n]) => `<button type="button" data-t="${k}" aria-selected="${invTab === k}">${n}</button>`).join('');
  const slot = (s, it, label) => `<button type="button" class="slot eq${invSel && invSel.eq === s ? ' sel' : ''}" data-eq="${s}" title="${esc(label)}">${it ? itemIcon(it) : `<span class="ghost">${icoImg(({arma:'sword', testa:'hat', corpo:'armor', amuleto:'amulet'})[s], '#b8a888')}</span>`}</button>`;
  $('inveq').innerHTML = slot('arma', w && ITEMS['w:' + w.id], 'Arma') + slot('testa', ITEMS[eq.testa], 'Testa') + slot('corpo', ITEMS[eq.corpo], 'Corpo') + slot('amuleto', ITEMS[eq.amuleto], 'Amuleto');
  $('invst').innerHTML = [['PV', c.mhp], ['Danni', Math.round(c.light)], ['Difesa', Math.round(c.red * 100) + '%'], ['Stamina', c.msta], ['Rum', CB.flasks + ' borracce'], ['Dobloni', S.prog.gold || 0]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
  const pc = $('invpc'); portrait(pc, toLook(S.me.lk));
  const grid = $('invgrid'), info = $('invinfo'); info.style.display = ['frutto', 'reliquie'].includes(invTab) ? 'none' : '';
  if (invTab === 'frutto') {
    const mv = myMoves(), f = FRUIT[S.me.cust.fruit];
    grid.innerHTML = mv ? `<div class="fhead">${icoImg('fruit', fruitCol())}<div><b>${esc(f ? f[1] : 'Frutto sconosciuto')}</b><p>${esc(f ? f[3] : '')}</p></div></div>` + mv.map(m => `<div class="mrow">${icoImg(m.k, fruitCol())}<kbd>${SLOT.key[m.i]}</kbd><div><b>${esc(m.n)}</b><p>${m.d} Ricarica ${m.cd}s · stamina ${m.sta}.</p></div></div>`).join('') + '<p class="hint">Chi mangia un Frutto del Mare non sa nuotare.</p>'
      : '<p>Non hai mangiato un Frutto del Mare. I tasti Z, X, C e V restano vuoti.</p>';
    info.innerHTML = ''; return;
  }
  if (invTab === 'reliquie') {
    const rel = Object.keys((S.prog.relics) || {}).filter(k => RELICS[k]);
    grid.innerHTML = rel.length ? rel.map(k => `<div class="mrow">${icoImg('shell')}<div><b>${esc(RELICS[k].n)}</b><p>${esc(RELICS[k].d)}</p></div></div>`).join('') : '<p>Nessuna reliquia. Le reliquie si ottengono completando le missioni: funzionano sempre, senza equipaggiarle.</p>';
    info.innerHTML = ''; return;
  }
  const L = invList(), show = (e) => { const s = ITEMS[e.id].s; return invTab === 'tutto' || s === invTab || (invTab === 'uso' && s === 'mat') || (invTab === 'equip' && ['testa', 'corpo', 'amuleto'].includes(s)); };
  let cells = '';
  for (let i = 0; i < 24; i++) {
    const e = L[i]; if (e && !show(e)) continue;
    cells += e ? `<button type="button" class="slot${invSel && invSel.bag === i ? ' sel' : ''}" data-i="${i}" title="${esc(ITEMS[e.id].n)}">${itemIcon(ITEMS[e.id])}${e.n > 1 ? `<i>${e.n}</i>` : ''}</button>` : (invTab === 'tutto' ? '<span class="slot empty"></span>' : '');
  }
  grid.innerHTML = `<div class="bag">${cells || '<p>Niente qui.</p>'}</div><p class="hint">${L.length}/24 posti · Bauli, nemici e boss lasciano oggetti.</p>`;
  // details of the selected thing
  let it = null, btns = '';
  if (invSel && invSel.bag != null && L[invSel.bag]) { it = ITEMS[L[invSel.bag].id]; btns = (it.s === 'mat' ? '' : `<button type="button" data-do="equip">${it.s === 'uso' ? 'Usa' : 'Equipaggia'}</button>`) + `<button type="button" class="alt" data-do="drop">Getta</button>`; }
  if (invSel && invSel.eq) { it = invSel.eq === 'arma' ? (w && ITEMS['w:' + w.id]) : ITEMS[eq[invSel.eq]]; if (it) btns = `<button type="button" class="alt" data-do="unequip">Togli</button>`; }
  info.innerHTML = it ? `<div class="ihead">${itemIcon(it, 'big')}<div><b>${esc(it.n)}</b><small>${SLOT_N[it.s]}</small><p>${esc(itemStats(it))}</p></div></div><div class="ibtns">${btns}</div>` : '<p class="hint">Scegli un oggetto per vedere cosa fa.</p>';
}
$('invtabs').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (b) { invTab = b.dataset.t; invSel = null; renderInv(); } });
$('inveq').addEventListener('click', e => { const b = e.target.closest('button[data-eq]'); if (b) { invSel = {eq:b.dataset.eq}; if (['frutto', 'reliquie'].includes(invTab)) invTab = 'tutto'; renderInv(); } });
$('invgrid').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) { const i = +b.dataset.i; if (invSel && invSel.bag === i && e.detail > 1) equipItem(i); else { invSel = {bag:i}; renderInv(); } } });
$('invgrid').addEventListener('dblclick', e => { const b = e.target.closest('button[data-i]'); if (b) equipItem(+b.dataset.i); });
$('invinfo').addEventListener('click', e => {
  const b = e.target.closest('button[data-do]'); if (!b || !invSel) return;
  if (b.dataset.do === 'equip') equipItem(invSel.bag); if (b.dataset.do === 'drop') dropItem(invSel.bag); if (b.dataset.do === 'unequip') unequip(invSel.eq);
});
$('invx').addEventListener('click', closeInv);
$('inv').addEventListener('click', e => { if (e.target.id === 'inv') closeInv(); });

// ---------------------------------------------------------------- HUD
let hudDirty = true; const hudLast = {};
function hudSet(id, prop, v){ const k = id + prop; if (hudLast[k] === v) return; hudLast[k] = v; const el = $(id); if (prop === 'html') el.innerHTML = v; else if (prop === 'text') el.textContent = v; else el.style[prop] = v; }
function hudInit(){
  document.querySelectorAll('img[data-ic]').forEach(im => { im.src = icon(im.dataset.ic).url; im.classList.add('pxi'); });
  $('hotbar').addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-s]'); if (!b) return; e.preventDefault();
    const s = b.dataset.s; if (s === 'rum') doAct('heal'); else if (s === 'wpn') openInv(); else doAct('skill', +s);
  });
  $('invbtn').addEventListener('click', () => invOpen() ? closeInv() : openInv());
  $('portrait').addEventListener('click', () => invOpen() ? closeInv() : openInv());
  $('hint').textContent = TOUCH ? '' : 'Clic: colpo · Destro: pesante · Spazio: schiva · E: parla · Z X C V: Frutto · Q: rum · R: zaino · F: fazioni';
}
function hudTick(){
  if (!S.started) return;
  const c = cstats(), now = performance.now();
  hudSet('hpb', 'width', clamp(CB.hp / c.mhp, 0, 1) * 100 + '%');
  hudSet('hpt', 'text', Math.max(0, Math.ceil(CB.hp)) + ' / ' + c.mhp + (CB.poison > 0 ? ' · AVVELENATO' : ''));
  hudSet('stab', 'width', clamp(CB.sta / c.msta, 0, 1) * 100 + '%');
  hudSet('vit', 'className', CB.poison > 0 ? 'pois' : '');
  hudSet('rums', 'html', icoImg('rum').repeat(CB.flasks) + (CB.flasks ? '' : '<small>niente rum</small>'));
  hudSet('gold', 'text', String(S.prog.gold || 0));
  hudSet('bty', 'text', S.prog.bounty ? 'Taglia ' + fmtB(S.prog.bounty) : '');
  const lv = 1 + Object.values(S.prog.lvl || {}).reduce((a, b) => a + b, 0) / 2, cost = lvlCost();
  hudSet('lvn', 'text', 'Livello ' + lv); hudSet('lvf', 'width', clamp((S.prog.gold || 0) / cost, 0, 1) * 100 + '%');
  hudSet('lvtop', 'title', (S.prog.gold || 0) + ' / ' + cost + ' dobloni per il prossimo livello (riposa a un faro)');
  // hotbar
  const mv = myMoves(), w = WPN[curWpn()], fc = fruitCol();
  const key = (mv ? mv.map(m => m.n).join() : '-') + '|' + (w ? w.id : '') + '|' + fc;
  if (hudLast.bar !== key) {
    hudLast.bar = key;
    const wIt = w && ITEMS['w:' + w.id];
    let h = `<button type="button" class="slot" data-s="wpn" title="${esc(w ? w.n : 'A mani nude')}">${wIt ? itemIcon(wIt) : icoImg('fist')}</button>`;
    for (let i = 0; i < 4; i++) h += mv ? `<button type="button" class="slot mv" data-s="${i}" title="${esc(mv[i].n + ': ' + mv[i].d)}">${icoImg(mv[i].k, fc)}<u id="cd${i}"></u><kbd>${SLOT.key[i]}</kbd></button>` : `<span class="slot off" title="Nessun Frutto">${icoImg('lock')}<kbd>${SLOT.key[i]}</kbd></span>`;
    h += `<button type="button" class="slot" data-s="rum" title="Bevi rum">${icoImg('rum')}<i id="rumn"></i><kbd>Q</kbd></button>`;
    $('hotbar').innerHTML = h; for (const k in hudLast) if (k.startsWith('cd') || k.startsWith('rumn')) delete hudLast[k];
  }
  if (mv) for (let i = 0; i < 4; i++) { const left = Math.max(0, CB.cd[i] - now) / (SLOT.cd[i] * 1000); hudSet('cd' + i, 'height', (left * 100).toFixed(1) + '%'); }
  hudSet('rumn', 'text', String(CB.flasks));
  const pk = JSON.stringify(S.me.lk);
  if (hudLast.pk !== pk) { hudLast.pk = pk; portrait($('portraitc'), toLook(S.me.lk)); }
  if (invOpen() && hudDirty) { hudDirty = false; }
}
hudInit();

// test hook
window.__mds = {drawPirate, toLook, cleanLook, ETYPES_LOOK: () => ETYPES, S, ISLANDS, QUESTS, talkTo, interactSpot, land, crew, showCard, CB, EV, doAct, get SIM(){ return SIM; }, ETYPES, land, mqSpot, mqSpots, mqEvent, mqDone, mqTalk, restAt, MQ, mqSet, enterHollow, addItem, curWpn, cstats, ITEMS, myMoves};
}
