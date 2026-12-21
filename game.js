// Il Mare dei Sogni — avventura pirata multiplayer (1-5 giocatori)
// Personaggi, luoghi e storia originali.
{
'use strict';
const T = 32;            // tile size
const MW = 50, MH = 38;  // island map size in tiles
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

// ---------------------------------------------------------------- pirate creator data
const OPT = {
  sk:['#f6d2b0','#f1c08e','#e0a878','#c98a5a','#8d5a3b','#5e3a22'],
  hc:['#1a1410','#4a2b12','#a0522d','#e0702a','#f2d06b','#e8e8e8','#2f7fd1','#2f9e57','#d6408a','#8a52c9'],
  hs:[['short','Corti'],['long','Lunghi'],['spiky','A punta'],['tail','Coda'],['curly','Ricci'],['bald','Rasati']],
  ht:[['none','Niente'],['tricorn','Tricorno'],['bandana','Bandana'],['band','Fascia'],['cap','Berretto'],['beanie','Cuffia'],['toque','Cappello da cuoco'],['goggles','Occhialoni']],
  hk:['#222222','#d6402b','#2f7fd1','#2f9e57','#f2b632','#ffffff','#8a52c9','#6b3f1f'],
  sh:['#d6402b','#2f7fd1','#2f9e57','#f2b632','#8a52c9','#ffffff','#222222','#e0702a','#3fb8b0','#d6408a'],
  pa:['#2d4b7a','#1e1e1e','#6b3f1f','#f3e3b5','#3a3a55','#2f6a4a','#9a2a2a'],
  race:[['umano','Umano','Nessun dono, tanta testardaggine.'],['mare','Popolo del Mare','Pinne alle orecchie: cammini sull\'acqua bassa vicino alla riva.'],['gigante','Mezzo-gigante','Grande e forte: sposti i massi delle grotte da solo.'],['piumato','Popolo Piumato','Piccole ali: sei un po\' più veloce.'],['bestiale','Popolo Bestia','Orecchie e coda: senti gli oggetti da più lontano.']],
  sex:[['m','Maschio'],['f','Femmina']],
  size:[['medio','Media'],['alto','Alta'],['basso','Bassa'],['robusto','Robusta']],
  wp:[['none','Nessuna'],['sciabola','Sciabola'],['spadone','Spada lunga'],['pistola','Pistola a pietra'],['fionda','Fionda'],['bastone','Bastone'],['mestolo','Mestolo'],['ancora','Ancora'],['ventaglio','Ventaglio']],
  ex:[['none','Niente'],['scar','Cicatrice'],['patch','Benda sull\'occhio'],['beard','Barba'],['earring','Orecchino']],
  bg:['Orfano cresciuto tra le casse del porto','Ex mozzo fuggito dalla Marina Grigia','Figlio di pescatori di un villaggio lontano','Studioso scappato dalla grande biblioteca','Ladro gentiluomo che ruba solo ai prepotenti','Unico superstite di un naufragio'],
  st:['Spada e acrobazie','Pugni e coraggio','Calci volanti','Trappole e ingegno','Fionda e mira perfetta','Mestoli e padelle','Musica che stordisce'],
  rl:[['Capitano','Il capitano tiene unita la ciurma: nessun effetto speciale, solo onore.'],['Spadaccino','Il primo a difendere la nave.'],['Cuoco','Nessuno resta a stomaco vuoto.'],['Navigatore','Con un navigatore a bordo la nave arriva in metà tempo.'],['Inventore','Ripara la nave con un cacciavite e tanta fantasia.'],['Medico','Cura i graffi e i cuori spezzati.'],['Musicista','Suona durante le traversate.'],['Vedetta','Avvista le isole da lontano.']],
  pw:[['tuono','Frutto Tuono','Corri veloce come un fulmine e lasci scintille.','#f2d23a'],
      ['radice','Frutto Radice','Le radici spostano i massi delle grotte anche da solo.','#3aa64a'],
      ['lume','Frutto Lume','Brilli al buio: raggiungi persone e oggetti da più lontano.','#fff2a0'],
      ['bolla','Frutto Bolla','Una bolla ti fa camminare sull\'acqua bassa vicino alla riva.','#8ad4ff'],
      ['eco','Frutto Eco','Senti l\'eco dei tesori: una freccia ti indica dove andare.','#d08aff'],
      ['fiamma','Frutto Fiamma','Diventi una torcia vivente: raggiungi le cose da più lontano.','#ff7a2a'],
      ['gelo','Frutto Gelo','Congeli l\'acqua bassa e ci cammini sopra.','#d8f4ff'],
      ['vento','Frutto Vento','Premi Maiusc (o il pulsante Scatto) per uno scatto di vento.','#ffffff']],
};
const PW = Object.fromEntries(OPT.pw.map(p => [p[0], p]));
const DREAMS = CHARS.map(c => [c.id, c.dream.split(',')[0].replace(/\.$/, ''), c.pieces.join(', ')]);
const HEX = /^#[0-9a-f]{6}$/i;
const ids = a => a.map(x => Array.isArray(x) ? x[0] : x);
function cleanLook(l){
  l = l || {};
  const pickv = (v, arr, d) => ids(arr).includes(v) ? v : d;
  return {sk:pickv(l.sk, OPT.sk, OPT.sk[1]), hc:HEX.test(l.hc) ? l.hc : '#1a1410', hs:pickv(l.hs, OPT.hs, 'short'), ht:pickv(l.ht, OPT.ht, 'none'),
    hk:HEX.test(l.hk) ? l.hk : '#222222', sh:HEX.test(l.sh) ? l.sh : '#d6402b', pa:HEX.test(l.pa) ? l.pa : '#2d4b7a', ex:pickv(l.ex, OPT.ex, 'none'),
    race:pickv(l.race, OPT.race, 'umano'), sex:pickv(l.sex, OPT.sex, 'm'), size:pickv(l.size, OPT.size, 'medio'), wp:pickv(l.wp, OPT.wp, 'none')};
}
const perk = {
  speed: m => (m.cust.pw === 'tuono' ? 1.3 : 1) * (m.lk.race === 'piumato' ? 1.12 : 1),
  solo: m => m.cust.pw === 'radice' || m.lk.race === 'gigante',
  reach: m => (m.cust.pw === 'lume' || m.cust.pw === 'fiamma') ? 82 : m.lk.race === 'bestiale' ? 70 : 54,
  water: m => m.cust.pw === 'bolla' || m.cust.pw === 'gelo' || m.lk.race === 'mare',
};
const toLook = l => ({skin:l.sk, hair:l.hc, shirt:l.sh, pants:l.pa, hat:l.ht === 'none' ? '' : l.ht, style:l.hs, hatc:l.hk, ex:l.ex, race:l.race, sex:l.sex, size:l.size, wp:l.wp === 'none' ? '' : l.wp});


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
];
const FINAL = 4;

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
  village:{grass:'#6cbf4a', grass2:'#5eaf3e', sand:'#f3d892', path:'#c9a66b', tree:'palm'},
  mushroom:{grass:'#4f9a6a', grass2:'#458c5e', sand:'#e8d49a', path:'#a88a5a', tree:'mush'},
  rock:{grass:'#98a37a', grass2:'#8a956c', sand:'#d9c99a', path:'#9a8a70', tree:'rock'},
  snow:{grass:'#eef5fa', grass2:'#dfeaf3', sand:'#cfdbe4', path:'#b9c8d4', tree:'pine'},
  gold:{grass:'#d9b85a', grass2:'#cdab4c', sand:'#f6e2a0', path:'#b8904a', tree:'goldpalm'},
};
// tile codes: 0 water,1 sand,2 grass,3 path,4 pier,9 blocked-on-land(tree/building)
function buildIsland(I){
  const r = rng(I.seed), g = new Uint8Array(MW * MH), deco = [];
  const at = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? 0 : g[y * MW + x];
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < MW && y < MH) g[y * MW + x] = v; };
  const noise = [...Array(16)].map(() => r() * 0.18);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    for (const [cx, cy, rx, ry] of I.blobs) {
      const a = Math.atan2(y - cy, x - cx), k = 1 + noise[Math.floor((a + Math.PI) / (2 * Math.PI) * 16) % 16] - 0.09;
      if (((x - cx) / (rx * k)) ** 2 + ((y - cy) / (ry * k)) ** 2 <= 1) { set(x, y, 2); break; }
    }
  }
  const pts = [[I.dock.x, I.dock.y0 - 1]];
  for (const b of I.bld) pts.push([Math.floor(b.x + b.w / 2), b.y + b.h]);
  for (const n of I.npcs) pts.push([Math.floor(n.x), Math.floor(n.y) + 1]);
  // paths from dock to every point (L-shaped), forcing land
  const [ox, oy] = pts[0];
  for (const [px, py] of pts.slice(1)) {
    let x = ox, y = oy;
    const step = () => { for (const d of [0, 1]) { if (!at(x + d, y)) set(x + d, y, 1); if (at(x + d, y) !== 9) set(x + d, y, 3); } };
    while (y !== py) { step(); y += Math.sign(py - y); }
    while (x !== px) { step(); x += Math.sign(px - x); }
    step();
  }
  // sand border: land tiles near water
  const land = g.slice();
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (land[y * MW + x] !== 2) continue;
    let near = false;
    for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (!land[(y + dy) * MW + x + dx] && y + dy >= 0 && y + dy < MH && x + dx >= 0 && x + dx < MW) { near = true; break; }
    if (near || (y > 0 && !land[(y - 2) * MW + x] && land[(y - 1) * MW + x])) set(x, y, 1);
  }
  // pier
  for (let y = I.dock.y0; y <= I.dock.y1; y++) { set(I.dock.x, y, 4); set(I.dock.x + 1, y, 4); }
  // buildings
  for (const b of I.bld) for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) set(x, y, 9);
  // reserved: npc spots, item spots, around buildings fronts
  const reserved = new Set();
  const res = (x, y, rad) => { for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) reserved.add((Math.floor(y) + dy) * MW + Math.floor(x) + dx); };
  for (const n of I.npcs) res(n.x, n.y, 2);
  for (const k in I.spots) res(I.spots[k][0], I.spots[k][1], 1);
  for (const b of I.bld) res(b.x + b.w / 2, b.y + b.h, 1);
  if (I.cave) res(I.cave.x, I.cave.y, 1);
  if (I.chest) res(I.chest[0], I.chest[1], 2);
  res(I.dock.x, I.dock.y0, 2);
  // trees / rocks
  const th = THEMES[I.theme];
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(r() * MW), y = Math.floor(r() * MH), t = at(x, y);
    if ((t === 2 || (t === 1 && r() < .25)) && !reserved.has(y * MW + x)) {
      set(x, y, 9); deco.push({k: th.tree, x, y, v: r()});
    } else if (t === 2 && r() < .5 && !reserved.has(y * MW + x)) deco.push({k:'flower', x, y, v:r()});
  }
  return {g, deco, at};
}

// ---------------------------------------------------------------- drawing: sprites
function drawPirate(c, x, y, look, dir, phase, s = 1, color){
  const big = (look.race === 'gigante' ? 1.22 : 1) * (look.size === 'alto' ? 1.1 : look.size === 'basso' ? .88 : 1);
  c.save(); c.translate(x, y); c.scale(s * big * (look.size === 'robusto' ? 1.12 : 1), s * big);
  const bob = Math.sin(phase) * 1.5, leg = Math.sin(phase) * 3;
  c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, 0, 11, 4, 0, 0, 7); c.fill();
  if (look.hat === 'ghost') {
    c.globalAlpha = .85; c.fillStyle = look.shirt; c.beginPath(); c.moveTo(-11, -4); c.quadraticCurveTo(-13, -30, 0, -34); c.quadraticCurveTo(13, -30, 11, -4);
    for (let i = 0; i < 4; i++) c.lineTo(11 - i * 7.3 - 3.6, -8 + (i % 2) * 4), c.lineTo(11 - (i + 1) * 7.3, -4);
    c.fill(); c.fillStyle = '#1b3b4a'; c.fillRect(-5, -25, 3, 4); c.fillRect(3, -25, 3, 4); c.restore(); return;
  }
  const bob0 = Math.sin(phase) * 1.5;
  // behind the body: wings, tail, weapon on the back when facing away
  if (look.race === 'piumato') { c.fillStyle = '#f4f1ea'; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 6, -22 + bob0); c.quadraticCurveTo(sx * 24, -34 + bob0 + Math.sin(phase * 1.3) * 3, sx * 20, -12 + bob0); c.quadraticCurveTo(sx * 12, -14 + bob0, sx * 6, -14 + bob0); c.fill(); } }
  if (look.race === 'bestiale') { c.strokeStyle = look.hair; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -12 + bob0); c.quadraticCurveTo(dir === 1 ? -16 : 16, -10, dir === 1 ? -14 : 14, -24 + Math.sin(phase) * 2); c.stroke(); c.lineCap = 'butt'; }
  if (look.wp && dir === 2) drawWeapon(c, look.wp, 0, -16 + bob0, true);
  // legs
  c.fillStyle = look.pants; c.fillRect(-6, -10 + bob, 5, 9 + (dir ? leg : 0) * .3); c.fillRect(1, -10 + bob, 5, 9 - (dir ? leg : 0) * .3);
  c.fillStyle = '#2a1a0c'; c.fillRect(-7, -2, 6, 2.5); c.fillRect(1, -2, 6, 2.5);
  // body
  c.fillStyle = look.shirt;
  if (look.sex === 'f') { c.beginPath(); c.moveTo(-7, -24 + bob); c.lineTo(7, -24 + bob); c.lineTo(10, -8 + bob); c.lineTo(-10, -8 + bob); c.closePath(); c.fill(); c.beginPath(); c.roundRect(-8, -25 + bob, 16, 8, 4); c.fill(); }
  else { c.beginPath(); c.roundRect(-9, -24 + bob, 18, 15, 5); c.fill(); }
  if (color) { c.fillStyle = color; c.fillRect(-9, -13 + bob, 18, 3); }
  c.fillStyle = look.skin; c.fillRect(-12, -22 + bob, 3, 9); c.fillRect(9, -22 + bob, 3, 9);
  // head
  const hy = -32 + bob;
  const st = look.style || 'short';
  if (st === 'long') { c.fillStyle = look.hair; c.fillRect(-10, hy - 4, 20, 18); }
  if (st === 'tail') { c.fillStyle = look.hair; c.beginPath(); c.ellipse(dir === 1 ? -9 : 9, hy + 4, 4, 9, 0, 0, 7); c.fill(); }
  c.fillStyle = look.skin; c.beginPath(); c.arc(0, hy, 9, 0, 7); c.fill();
  c.fillStyle = look.hair;
  if (st === 'spiky') { c.beginPath(); c.moveTo(-10, hy - 1); for (let i = 0; i < 5; i++) { c.lineTo(-10 + i * 5 + 2.5, hy - 15 - (i % 2) * 3); c.lineTo(-10 + (i + 1) * 5, hy - 5); } c.lineTo(10, hy - 1); c.fill(); }
  else if (st === 'curly') { for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-8 + i * 4, hy - 7 - (i % 2) * 2, 4.5, 0, 7); c.fill(); } }
  else if (st !== 'bald') { c.beginPath(); c.arc(0, hy - 2, 9, Math.PI, 0); c.fill(); }
  if (look.hat === 'mushroom') { c.fillStyle = '#d63b3b'; c.beginPath(); c.ellipse(0, hy - 6, 15, 9, 0, Math.PI, 0); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-6, hy - 10, 2.5, 0, 7); c.arc(5, hy - 9, 2, 0, 7); c.fill(); }
  // face
  const fx = dir === 1 ? 2 : dir === -1 ? -2 : 0;
  if (dir !== 2) { c.fillStyle = '#1a1a1a'; c.fillRect(-4 + fx, hy - 1, 2.5, 3); c.fillRect(2 + fx, hy - 1, 2.5, 3); }
  if (dir !== 2 && look.ex) switch (look.ex) {
    case 'scar': c.strokeStyle = '#9a3a2a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-6 + fx, hy - 4); c.lineTo(-2 + fx, hy + 4); c.stroke(); break;
    case 'patch': c.fillStyle = '#111'; c.beginPath(); c.arc(-2.7 + fx, hy + .5, 3.3, 0, 7); c.fill(); c.fillRect(-9, hy - 4, 18, 1.5); break;
    case 'beard': c.fillStyle = look.hair; c.beginPath(); c.moveTo(-8, hy + 2); c.quadraticCurveTo(0, hy + 14, 8, hy + 2); c.fill(); break;
    case 'earring': c.strokeStyle = '#f2b632'; c.lineWidth = 1.5; c.beginPath(); c.arc(dir === -1 ? 8 : -8, hy + 5, 2.2, 0, 7); c.stroke(); break;
  }
  if (look.sex === 'f' && dir !== 2) { c.fillStyle = '#1a1a1a'; c.fillRect(-5 + fx, hy - 2, 1.5, 1.5); c.fillRect(4.5 + fx, hy - 2, 1.5, 1.5); }
  if (look.race === 'mare') { c.fillStyle = '#3fb8b0'; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 8, hy - 2); c.lineTo(sx * 15, hy - 6); c.lineTo(sx * 13, hy + 2); c.lineTo(sx * 8, hy + 3); c.fill(); } c.fillStyle = 'rgba(63,184,176,.5)'; c.fillRect(-5, hy + 3, 2, 2); c.fillRect(4, hy + 4, 2, 2); }
  if (look.race === 'bestiale') { c.fillStyle = look.hair; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 3, hy - 7); c.lineTo(sx * 9, hy - 17); c.lineTo(sx * 10, hy - 4); c.fill(); } }
  // hats
  switch (look.hat) {
    case 'tricorn': c.fillStyle = look.hatc || '#222'; c.beginPath(); c.moveTo(-14, hy - 5); c.quadraticCurveTo(0, hy - 22, 14, hy - 5); c.quadraticCurveTo(0, hy - 9, -14, hy - 5); c.fill(); c.fillStyle = '#f2b632'; c.fillRect(-2, hy - 14, 4, 4); break;
    case 'band': c.fillStyle = look.hatc || '#e8e8e8'; c.fillRect(-9, hy - 6, 18, 4); c.fillRect(7, hy - 5, 7, 2.5); break;
    case 'toque': c.fillStyle = '#fff'; c.fillRect(-7, hy - 12, 14, 6); c.beginPath(); c.arc(-4, hy - 15, 5, 0, 7); c.arc(4, hy - 15, 5, 0, 7); c.arc(0, hy - 18, 5, 0, 7); c.fill(); break;
    case 'cap': c.fillStyle = look.hatc || '#1f5aa0'; c.beginPath(); c.arc(0, hy - 4, 9, Math.PI, 0); c.fill(); c.fillRect(dir === -1 ? -14 : 0, hy - 5, 14, 3); if (!look.style) { c.fillStyle = look.hair; c.fillRect(-11, hy - 3, 4, 10); c.fillRect(7, hy - 3, 4, 10); } break;
    case 'bandana': c.fillStyle = look.hatc || '#d6402b'; c.beginPath(); c.arc(0, hy - 3, 9.5, Math.PI, 0); c.fill(); c.beginPath(); c.moveTo(dir === 1 ? -8 : 8, hy - 4); c.lineTo(dir === 1 ? -15 : 15, hy); c.lineTo(dir === 1 ? -12 : 12, hy - 6); c.fill(); break;
    case 'beanie': c.fillStyle = look.hatc || '#2f7fd1'; c.beginPath(); c.arc(0, hy - 4, 10, Math.PI, 0); c.fill(); c.fillRect(-10, hy - 6, 20, 4); c.beginPath(); c.arc(0, hy - 15, 3, 0, 7); c.fill(); break;
    case 'goggles': c.fillStyle = look.hatc && look.style ? look.hatc : '#5a3a1a'; c.fillRect(-9, hy - 7, 18, 3); c.fillStyle = '#7fd4ff'; c.beginPath(); c.arc(-4, hy - 6, 3, 0, 7); c.arc(4, hy - 6, 3, 0, 7); c.fill(); break;
    case 'bun': c.fillStyle = look.hair; c.beginPath(); c.arc(0, hy - 10, 5, 0, 7); c.fill(); break;
    case 'beard': c.fillStyle = look.hair; c.beginPath(); c.moveTo(-8, hy + 2); c.quadraticCurveTo(0, hy + 16, 8, hy + 2); c.fill(); break;
    case 'witch': c.fillStyle = '#2a1840'; c.beginPath(); c.moveTo(-14, hy - 5); c.lineTo(14, hy - 5); c.lineTo(3, hy - 28); c.fill(); break;
    case 'ranger': c.fillStyle = '#7a5a2a'; c.beginPath(); c.ellipse(0, hy - 6, 14, 4, 0, 0, 7); c.fill(); c.fillRect(-7, hy - 13, 14, 7); break;
    case 'navy': c.fillStyle = '#fff'; c.fillRect(-9, hy - 10, 18, 5); c.fillStyle = '#33404d'; c.fillRect(-10, hy - 6, 20, 2.5); break;
    case 'yeti': c.fillStyle = '#fff'; c.beginPath(); c.arc(0, hy - 2, 11, 0, 7); c.fill(); c.fillStyle = '#7aa0b8'; c.fillRect(-4, hy - 1, 2.5, 3); c.fillRect(2, hy - 1, 2.5, 3); break;
    case 'hood': c.fillStyle = '#c44a3a'; c.beginPath(); c.arc(0, hy - 1, 11, Math.PI * 1.05, Math.PI * 1.95); c.lineTo(9, hy + 4); c.lineTo(-9, hy + 4); c.fill(); c.fillStyle = look.skin; c.beginPath(); c.arc(0, hy + 1, 6.5, 0, 7); c.fill(); c.fillStyle = '#1a1a1a'; c.fillRect(-3, hy, 2, 2.5); c.fillRect(2, hy, 2, 2.5); break;
  }
  if (look.wp && dir !== 2) drawWeapon(c, look.wp, dir === -1 ? -12 : 12, -15 + bob, false, dir);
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
function drawAura(c, x, y, pw, t, s = 1, moving = true){
  if (!PW[pw]) return;
  const col = PW[pw][3];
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
function drawTree(c, d, px, py){
  const v = d.v;
  switch (d.k) {
    case 'palm': case 'goldpalm': {
      c.fillStyle = '#8a5a2b'; c.save(); c.translate(px + 16, py + 28); c.rotate((v - .5) * .3);
      c.fillRect(-3, -30, 6, 30); c.fillStyle = d.k === 'palm' ? '#2f8f3a' : '#c99a2a';
      for (let i = 0; i < 5; i++) { c.save(); c.translate(0, -30); c.rotate(-2.6 + i * 1.3); c.beginPath(); c.ellipse(11, 0, 13, 4.5, 0, 0, 7); c.fill(); c.restore(); }
      c.restore(); break; }
    case 'mush': {
      const h = 12 + v * 12, col = ['#c24b7a', '#8a52c9', '#d65a3b'][Math.floor(v * 3)];
      c.fillStyle = '#efe2c8'; c.fillRect(px + 12, py + 28 - h, 8, h);
      c.fillStyle = col; c.beginPath(); c.ellipse(px + 16, py + 28 - h, 15, 10, 0, Math.PI, 0); c.fill();
      c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(px + 10, py + 22 - h, 2.5, 0, 7); c.arc(px + 20, py + 20 - h, 2, 0, 7); c.fill(); break; }
    case 'pine': {
      c.fillStyle = '#6b4a2a'; c.fillRect(px + 13, py + 20, 6, 10);
      for (let i = 0; i < 3; i++) { c.fillStyle = i % 2 ? '#2f6a4a' : '#24583c'; c.beginPath(); c.moveTo(px + 16, py - 6 + i * 8); c.lineTo(px + 3 + i, py + 14 + i * 4); c.lineTo(px + 29 - i, py + 14 + i * 4); c.fill(); }
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(px + 16, py - 6); c.lineTo(px + 11, py + 2); c.lineTo(px + 21, py + 2); c.fill(); break; }
    case 'rock': {
      c.fillStyle = '#6f747a'; c.beginPath(); c.ellipse(px + 16, py + 20, 14, 11, 0, 0, 7); c.fill();
      c.fillStyle = '#8c9298'; c.beginPath(); c.ellipse(px + 13, py + 16, 8, 6, 0, 0, 7); c.fill(); break; }
    case 'flower': {
      c.fillStyle = ['#ff6b8a', '#ffd23f', '#ffffff', '#8ad4ff'][Math.floor(v * 4)];
      c.beginPath(); c.arc(px + 8 + v * 16, py + 10 + v * 12, 2.5, 0, 7); c.arc(px + 20 - v * 8, py + 22 - v * 6, 2, 0, 7); c.fill(); break; }
  }
}

function drawBuilding(c, b, th){
  const x = b.x * T, y = b.y * T, w = b.w * T, h = b.h * T;
  c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x + 4, y + h - 6, w, 10);
  switch (b.k) {
    case 'tavern': case 'hut': case 'forge': {
      const wall = b.k === 'forge' ? '#7a6a5a' : '#c9925a', roof = b.k === 'tavern' ? '#a8324a' : b.k === 'forge' ? '#4a4a4a' : '#8a5a2b';
      c.fillStyle = wall; c.fillRect(x + 4, y + h * .38, w - 8, h * .62);
      c.fillStyle = shade(wall, -.25); for (let i = 1; i < 4; i++) c.fillRect(x + 4, y + h * .38 + i * h * .155, w - 8, 2);
      c.fillStyle = roof; c.beginPath(); c.moveTo(x - 4, y + h * .45); c.lineTo(x + w / 2, y - 4); c.lineTo(x + w + 4, y + h * .45); c.fill();
      c.fillStyle = '#4a2b12'; c.fillRect(x + w / 2 - 10, y + h - 26, 20, 26);
      c.fillStyle = '#ffe08a'; c.fillRect(x + 12, y + h * .55, 14, 12); c.fillRect(x + w - 26, y + h * .55, 14, 12);
      if (b.k === 'forge') { c.fillStyle = '#ff8a2a'; c.beginPath(); c.arc(x + w - 14, y + 6, 6, 0, 7); c.fill(); }
      break; }
    case 'mushhouse': {
      c.fillStyle = '#efe2c8'; c.fillRect(x + 22, y + h * .45, w - 44, h * .55);
      c.fillStyle = '#c24b7a'; c.beginPath(); c.ellipse(x + w / 2, y + h * .48, w / 2 + 6, h * .45, 0, Math.PI, 0); c.fill();
      c.fillStyle = '#fff'; [[.3, .25], [.6, .15], [.75, .35]].forEach(([a, bb]) => { c.beginPath(); c.arc(x + w * a, y + h * bb, 6, 0, 7); c.fill(); });
      c.fillStyle = '#4a2b12'; c.beginPath(); c.roundRect(x + w / 2 - 10, y + h - 30, 20, 30, [10, 10, 0, 0]); c.fill(); break; }
    case 'cave': {
      c.fillStyle = '#5d6168'; c.beginPath(); c.ellipse(x + w / 2, y + h, w / 2 + 8, h + 10, 0, Math.PI, 0); c.fill();
      c.fillStyle = '#767b83'; c.beginPath(); c.ellipse(x + w / 2 - 14, y + h * .5, w / 4, h * .45, 0, 0, 7); c.fill();
      c.fillStyle = '#16181c'; c.beginPath(); c.ellipse(x + w / 2, y + h, 22, 34, 0, Math.PI, 0); c.fill(); break; }
    case 'fort': {
      c.fillStyle = '#8c939b'; c.fillRect(x, y + 20, w, h - 20);
      for (let i = 0; i < w; i += 24) c.fillRect(x + i, y + 8, 14, 14);
      c.fillStyle = '#6a7179'; c.fillRect(x + w / 2 - 18, y + h - 40, 36, 40);
      c.fillStyle = '#33404d'; c.fillRect(x + w - 30, y - 30, 3, 40); c.fillStyle = '#9aa6b2'; c.fillRect(x + w - 27, y - 30, 22, 14);
      break; }
    case 'igloo': {
      c.fillStyle = '#f8fcff'; c.beginPath(); c.ellipse(x + w / 2, y + h, w / 2, h, 0, Math.PI, 0); c.fill();
      c.strokeStyle = '#c6d6e2'; c.lineWidth = 2; for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(x + w / 2, y + h, w / 2, h * i / 4, 0, Math.PI, 0); c.stroke(); }
      c.fillStyle = '#5a7a90'; c.beginPath(); c.ellipse(x + w / 2, y + h, 14, 20, 0, Math.PI, 0); c.fill(); break; }
    case 'skull': {
      c.fillStyle = '#e6b83a'; c.beginPath(); c.ellipse(x + w / 2, y + h * .55, w / 2, h * .6, 0, 0, 7); c.fill();
      c.fillRect(x + w * .25, y + h * .7, w * .5, h * .35);
      c.fillStyle = '#5a3a0a'; c.beginPath(); c.ellipse(x + w * .32, y + h * .5, 22, 26, 0, 0, 7); c.ellipse(x + w * .68, y + h * .5, 22, 26, 0, 0, 7); c.fill();
      for (let i = 0; i < 4; i++) c.fillRect(x + w * .3 + i * w * .11, y + h * .82, w * .06, h * .2);
      break; }
    case 'ruin': {
      c.fillStyle = '#c2a56a'; c.fillRect(x + 10, y + 10, 18, h - 10); c.fillRect(x + w - 28, y + 30, 18, h - 30);
      c.fillStyle = '#a88a50'; c.fillRect(x + 4, y + 4, w - 20, 10); break; }
  }
  if (b.label) {
    c.font = '700 13px Nunito, sans-serif'; const tw = c.measureText(b.label).width + 14;
    c.fillStyle = '#6b3f1f'; c.fillRect(x + w / 2 - tw / 2, y + h + 4, tw, 20); c.fillStyle = '#f6e7c1'; c.textAlign = 'center'; c.fillText(b.label, x + w / 2, y + h + 18);
  }
}

function drawShip(c, x, y, s = 1, flagColor = '#111'){
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#5a3418'; c.beginPath(); c.moveTo(-70, -10); c.lineTo(70, -10); c.lineTo(52, 22); c.lineTo(-56, 22); c.closePath(); c.fill();
  c.fillStyle = '#7a4a22'; c.fillRect(-66, -14, 132, 8);
  c.fillStyle = '#f2b632'; for (let i = -45; i <= 45; i += 22) { c.beginPath(); c.arc(i, 4, 4, 0, 7); c.fill(); }
  c.fillStyle = '#4a2b12'; c.fillRect(-3, -90, 6, 80);
  c.fillStyle = '#f6efe0'; c.beginPath(); c.moveTo(4, -84); c.quadraticCurveTo(46, -56, 4, -24); c.fill(); c.beginPath(); c.moveTo(-4, -84); c.quadraticCurveTo(-40, -56, -4, -24); c.fill();
  c.fillStyle = flagColor; c.fillRect(3, -100, 24, 14); c.fillStyle = '#fff'; c.beginPath(); c.arc(15, -94, 3.5, 0, 7); c.fill();
  c.restore();
}

function renderIsland(i){
  const I = ISLANDS[i], th = THEMES[I.theme], M = I.map;
  const cv = document.createElement('canvas'); cv.width = MW * T; cv.height = MH * T;
  const c = cv.getContext('2d');
  c.fillStyle = '#1a6fa3'; c.fillRect(0, 0, cv.width, cv.height);
  const r = rng(I.seed + 5);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const t = M.g[y * MW + x];
    const base = t === 0 ? null : t === 1 ? th.sand : t === 3 ? th.path : (t === 4) ? null : ((x + y) % 2 ? th.grass : th.grass2);
    if (t === 9) { // what's under: guess grass
      c.fillStyle = (x + y) % 2 ? th.grass : th.grass2; c.fillRect(x * T, y * T, T, T);
    } else if (base) { c.fillStyle = base; c.fillRect(x * T, y * T, T, T); }
    if (t === 0) { // shallow ring near land
      let near = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = M.at(x + dx, y + dy); if (n && n !== 4) near = true; }
      if (near) { c.fillStyle = '#3fa3c9'; c.fillRect(x * T, y * T, T, T); }
      else if (r() < .06) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(x * T + 16, y * T + 18, 7, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    }
  }
  // pier
  const d = I.dock;
  c.fillStyle = '#8a5a2b'; c.fillRect(d.x * T, d.y0 * T, 2 * T, (d.y1 - d.y0 + 1) * T);
  c.fillStyle = '#6b3f1f'; for (let y = d.y0 * T; y < (d.y1 + 1) * T; y += 10) c.fillRect(d.x * T, y, 2 * T, 2);
  drawShip(c, (d.x + 1) * T, (d.y1 + 3.6) * T, 1.1);
  for (const b of I.bld) drawBuilding(c, b, th);
  // sort deco by y
  [...M.deco].sort((a, b) => a.y - b.y).forEach(dd => drawTree(c, dd, dd.x * T, dd.y * T));
  if (I.chest) { const [cx, cy] = I.chest; c.fillStyle = '#7a4a22'; c.fillRect(cx * T - 18, cy * T - 14, 36, 24); c.fillStyle = '#f2b632'; c.fillRect(cx * T - 18, cy * T - 6, 36, 4); c.fillRect(cx * T - 3, cy * T - 10, 6, 8); }
  I.layer = cv;
}

ISLANDS.forEach((I, i) => { I.map = buildIsland(I); });

// ---------------------------------------------------------------- state
const S = {
  me:{id:'', name:'', char:'rio', isl:0, x:0, y:0, dir:0, moving:false, vote:null, msg:'', msgT:0, n:0, done:false, boulders:[], cust:{bg:'',st:'',pw:'tuono',rl:'Capitano',dr:''}, lk:cleanLook({})},
  prog:null,           // personal progress
  peers:new Map(),     // id -> state
  started:false, code:'', dialog:null, sailing:null, target:null, keys:{}, near:null,
  boulders:{},         // isl -> true when opened (local + merged)
  push:0, endShown:false,
};
const saveKey = () => 'mds:' + S.me.name.toLowerCase() + ':' + S.me.char;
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
  return {name:str(s.name, 14) || 'Pirata', char:CH[s.char] ? s.char : 'rio', isl:clamp(num(s.isl) | 0, 0, 4), x:num(s.x), y:num(s.y), dir:num(s.dir) | 0,
    moving:!!s.moving, vote:(s.vote === null || s.vote === undefined) ? null : clamp(num(s.vote) | 0, 0, 4), msg:str(s.msg, 80), msgT:num(s.msgT), n:clamp(num(s.n) | 0, 0, 3), done:!!s.done,
    pw:PW[s.pw] ? s.pw : 'tuono', rl:str(s.rl, 16), bg:str(s.bg, 90), st:str(s.st, 40), dr:str(s.dr, 70), lk:cleanLook(s.lk), boulders:Array.isArray(s.boulders) ? s.boulders.filter(b => Number.isInteger(b) && b >= 0 && b < 5).slice(0, 5) : [], intro:!!s.intro};
}
function myState(){
  const m = S.me;
  return {name:m.name, char:m.char, isl:S.sailing ? -1 : m.isl, x:Math.round(m.x), y:Math.round(m.y), dir:m.dir, moving:m.moving, vote:m.vote,
    msg:m.msg, msgT:m.msgT, n:piecesOf(S.prog), done:S.prog.done, boulders:Object.keys(S.boulders).map(Number), intro:S.prog.intro, pw:m.cust.pw, rl:m.cust.rl, bg:m.cust.bg, st:m.cust.st, dr:m.cust.dr, lk:m.lk};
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
let pick = 'rio';
const C = S.me.cust;
function swatches(key){
  const el = $('o-' + key);
  el.innerHTML = OPT[key].map(v => `<button type="button" style="background:${v}" data-v="${v}" aria-label="${v}"></button>`).join('');
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.me.lk[key] = b.dataset.v; syncMaker(); } });
}
function chips(key){
  const el = $('o-' + key);
  el.innerHTML = OPT[key].map(([v, t]) => `<button type="button" data-v="${v}">${esc(t)}</button>`).join('');
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.me.lk[key] = b.dataset.v; syncMaker(); } });
}
['sk','hc','hk','sh','pa'].forEach(swatches); ['hs','ht','ex','sex','size','wp'].forEach(chips);
$('o-race').innerHTML = OPT.race.map(([id, t, d]) => `<button type="button" data-v="${id}">${esc(t)}<small>${esc(d)}</small></button>`).join('');
$('o-race').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.me.lk.race = b.dataset.v; syncMaker(); } });
$('o-dream').innerHTML = DREAMS.map(([id, t, p]) => `<button type="button" data-v="${id}">${esc(t)}<small>Cerchi: ${esc(p)}</small></button>`).join('');
$('o-dream').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { pick = b.dataset.v; syncMaker(); } });
$('o-pw').innerHTML = OPT.pw.map(([id, t, d]) => `<button type="button" data-v="${id}">${esc(t)}<small>${esc(d)}</small></button>`).join('');
$('o-pw').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { C.pw = b.dataset.v; syncMaker(); } });
$('bg').innerHTML = OPT.bg.map(v => `<option>${esc(v)}</option>`).join('');
$('st').innerHTML = OPT.st.map(v => `<option>${esc(v)}</option>`).join('');
$('rl').innerHTML = OPT.rl.map(([v]) => `<option>${esc(v)}</option>`).join('');
for (const id of ['nm','bg','bgx','dr','st','rl']) $(id).addEventListener('input', syncMaker);
function readMaker(){
  C.bg = $('bgx').value.trim().slice(0, 90) || $('bg').value; C.bgSel = $('bg').value; C.bgx = $('bgx').value.trim().slice(0, 90);
  C.dr = $('dr').value.trim().slice(0, 70); C.st = $('st').value; C.rl = $('rl').value;
}
function syncMaker(){
  readMaker();
  const L = S.me.lk;
  for (const k of ['sk','hc','hk','sh','pa','hs','ht','ex','sex','size','wp','race']) $('o-' + k).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === L[k]));
  $('o-dream').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === pick));
  $('o-pw').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === C.pw));
  $('prevname').textContent = $('nm').value.trim() || 'Il tuo pirata';
  $('previnfo').textContent = (OPT.race.find(r => r[0] === S.me.lk.race) || [0, ''])[1] + ' · ' + C.rl + ' · ' + PW[C.pw][1] + ' · ' + C.st + (S.me.lk.wp !== 'none' ? ' · ' + OPT.wp.find(w => w[0] === S.me.lk.wp)[1] : '');
  $('rlhint').textContent = (OPT.rl.find(r => r[0] === C.rl) || ['', ''])[1];
  try { localStorage.setItem('mds:maker', JSON.stringify({lk:L, c:C, pick})); } catch (e) {}
}
let prevT = 0;
function drawPreview(t){
  if ($('title').classList.contains('hide')) return;
  const cv = $('prevc'), c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
  const dir = [0, 1, 2, -1][Math.floor(t / 1600) % 4];
  drawAura(c, cv.width / 2, cv.height - 30, C.pw, t, 3.6);
  drawPirate(c, cv.width / 2, cv.height - 30, toLook(S.me.lk), dir, t / 120, 4.2);
  requestAnimationFrame(drawPreview);
}
function randomPirate(){
  const r = a => a[Math.floor(Math.random() * a.length)];
  S.me.lk = cleanLook({sk:r(OPT.sk), hc:r(OPT.hc), hs:r(ids(OPT.hs)), ht:r(ids(OPT.ht)), hk:r(OPT.hk), sh:r(OPT.sh), pa:r(OPT.pa), ex:Math.random() < .5 ? 'none' : r(ids(OPT.ex)), race:Math.random() < .5 ? 'umano' : r(ids(OPT.race)), sex:r(ids(OPT.sex)), size:r(ids(OPT.size)), wp:r(ids(OPT.wp))});
  pick = r(ids(DREAMS)); C.pw = r(ids(OPT.pw)); $('bg').value = r(OPT.bg); $('st').value = r(OPT.st); $('rl').value = r(ids(OPT.rl));
  syncMaker();
}
$('rand').addEventListener('click', randomPirate);
try {
  $('nm').value = localStorage.getItem('mds:name') || '';
  const m = JSON.parse(localStorage.getItem('mds:maker'));
  if (m) {
    S.me.lk = cleanLook(m.lk); if (CH[m.pick]) pick = m.pick;
    if (m.c) { if (PW[m.c.pw]) C.pw = m.c.pw; if (OPT.bg.includes(m.c.bgSel)) $('bg').value = m.c.bgSel; $('bgx').value = m.c.bgx || ''; $('dr').value = m.c.dr || '';
      if (OPT.st.includes(m.c.st)) $('st').value = m.c.st; if (ids(OPT.rl).includes(m.c.rl)) $('rl').value = m.c.rl; }
  } else randomPirate();
} catch (e) { randomPirate(); }
syncMaker(); requestAnimationFrame(drawPreview);
const urlRoom = (location.hash.match(/^#([A-Z]{5})$/i) || [])[1];
if (urlRoom) { $('rc').value = urlRoom.toUpperCase(); $('join').focus(); }

const LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode = () => [...Array(5)].map(() => LET[Math.floor(Math.random() * LET.length)]).join('');

async function begin(mode){
  const name = $('nm').value.trim().slice(0, 14);
  if (!name) { $('err').textContent = 'Scrivi il tuo nome da pirata.'; $('nm').focus(); return; }
  let code = mode === 'create' ? newCode() : $('rc').value.trim().toUpperCase();
  if (mode === 'join' && !/^[A-Z]{5}$/.test(code)) { $('err').textContent = 'Il codice stanza è di 5 lettere.'; return; }
  try { localStorage.setItem('mds:name', name); localStorage.setItem('mds:char', pick); } catch (e) {}
  $('err').textContent = mode === 'create' ? 'Creo la stanza…' : 'Mi collego alla stanza…';
  $('create').disabled = $('join').disabled = true;
  try {
    await Net.start(mode, code);
  } catch (e) {
    $('err').textContent = e.message; $('create').disabled = $('join').disabled = false; Net.stop(); return;
  }
  readMaker();
  S.me.name = name; S.me.char = pick; S.code = code; S.me.id = Net.myId;
  loadProg();
  ISLANDS.forEach((I, i) => renderIsland(i));
  // joining: wait a moment for peers, then land where the crew is
  $('err').textContent = 'Si sbarca…';
  if (mode === 'join') { for (let i = 0; i < 40 && !S.peers.size; i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 400)); }
  if (mode === 'join' && !S.peers.size) { $('err').textContent = 'Nessuno nella stanza ' + code + '. Controlla il codice e che chi l\'ha creata abbia la pagina aperta.'; $('create').disabled = $('join').disabled = false; Net.stop(); S.peers.clear(); return; }
  const crewIsl = [...S.peers.values()].map(p => p.isl).filter(v => v >= 0);
  const isl = crewIsl.length ? mode0(crewIsl) : 0;
  land(isl, true);
  history.replaceState(null, '', '#' + code);
  $('title').classList.add('hide'); $('hud').classList.remove('hide'); $('chatbtn').classList.remove('hide');
  $('codev').textContent = code;
  S.started = true;
  if (!S.prog.intro) setTimeout(() => toast('Parla con Nonna Perla nella taverna per iniziare!'), 600);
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
  $('isl').textContent = I.name;
  if (!first) toast('Benvenuti a ' + I.name + '!');
  updateLog();
}

// ---------------------------------------------------------------- quest logic
function questHere(){ return QUESTS[S.me.char].map((q, k) => ({...q, k})).filter(q => q.isl === S.me.isl); }
function npcLook(I, id){ return I.npcs.find(n => n.id === id).look; }
const meLook = () => toLook(S.me.lk);

function talkTo(npc){
  const I = ISLANDS[S.me.isl], c = CH[S.me.char], L = (text, who = npc.name, look = npc.look) => ({who, text, look});
  const P = S.prog;
  if (npc.id === 'perla') {
    if (!P.intro) {
      say([L('Ahoy, giovane ' + S.me.cust.rl.toLowerCase() + '! Hai l\'aria di chi ha mangiato un ' + PW[S.me.cust.pw][1] + '... Siediti, ti racconto una leggenda.'),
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
  $('goal').textContent = goal;
  $('steps').innerHTML = `<li class="${P.intro ? 'ok' : ''}">Ascolta la leggenda</li>` +
    qs.map((q, k) => `<li class="${P.q[k] === 3 ? 'ok' : ''}">${esc(c.pieces[k])} · ${esc(ISLANDS[q.isl].name)}</li>`).join('') +
    `<li class="${P.done ? 'ok' : ''}">Il sogno: ${esc((S.me.cust.dr || c.dream.split(',')[0]).replace(/\.$/, ''))}</li>`;
}
$('logbtn').addEventListener('click', () => { $('log').classList.toggle('open'); $('logbtn').textContent = $('log').classList.contains('open') ? 'chiudi' : 'apri'; });

// where the current objective is on this island (for the Eco fruit)
function objective(){
  const I = ISLANDS[S.me.isl], P = S.prog, at = id => { const n = I.npcs.find(n => n.id === id); return n && {x:n.x * T, y:n.y * T}; };
  if (!P.intro) return S.me.isl === 0 ? at('perla') : null;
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
  out.push({kind:'ship', x:(I.dock.x + 1) * T, y:(I.dock.y1 - .5) * T, label:'Sali sulla nave', go:openMap});
  if (I.chest) out.push({kind:'chest', x:I.chest[0] * T, y:(I.chest[1] + 1) * T, label:'Apri il forziere', go:openChest});
  return out;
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
function openMap(){ $('map').classList.remove('hide'); drawMap(); }
$('mapclose').addEventListener('click', () => { S.me.vote = null; $('map').classList.add('hide'); });
mapc.addEventListener('click', e => {
  const r = mapc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 960, y = (e.clientY - r.top) / r.height * 540;
  ISLANDS.forEach((I, i) => {
    if (dist(x, y, I.pos[0], I.pos[1]) < 70) {
      if (i === S.me.isl) { toast('Siete già qui!'); return; }
      if (i === FINAL && !finalOpen()) { toast('La nebbia copre l\'isola: serve che tutta la ciurma abbia i suoi 3 pezzi.'); return; }
      S.me.vote = i; drawMap();
    }
  });
});
function drawMap(){
  const c = mctx; c.fillStyle = '#3b8fc2'; c.fillRect(0, 0, 960, 540);
  c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; for (let i = 0; i < 960; i += 60) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 540); c.stroke(); } for (let i = 0; i < 540; i += 60) { c.beginPath(); c.moveTo(0, i); c.lineTo(960, i); c.stroke(); }
  c.setLineDash([8, 8]); c.strokeStyle = 'rgba(246,231,193,.7)'; c.lineWidth = 3; c.beginPath();
  ISLANDS.forEach((I, i) => i ? c.lineTo(...I.pos) : c.moveTo(...I.pos)); c.stroke(); c.setLineDash([]);
  const cr = crew(), fo = finalOpen();
  ISLANDS.forEach((I, i) => {
    const [x, y] = I.pos, th = THEMES[I.theme];
    c.fillStyle = th.sand; c.beginPath(); c.ellipse(x, y, 62, 40, 0, 0, 7); c.fill();
    c.fillStyle = th.grass; c.beginPath(); c.ellipse(x, y - 4, 48, 28, 0, 0, 7); c.fill();
    if (i === FINAL && !fo) { c.fillStyle = 'rgba(230,240,250,.85)'; c.beginPath(); c.ellipse(x, y, 80, 52, 0, 0, 7); c.fill(); }
    c.font = '26px "Pirata One", serif'; c.textAlign = 'center'; c.fillStyle = '#08324f'; c.fillText(I.name + (i === FINAL && !fo ? ' (nebbia)' : ''), x, y + 66);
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
    S.sailing = {dest, t:0}; $('sail').classList.remove('hide'); $('sailt').textContent = 'Rotta verso ' + ISLANDS[dest].name + '!';
  }
}

// ---------------------------------------------------------------- input
const cv = $('c'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, zoom = 1;
function resize(){ DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; zoom = W < 700 ? 1 : 1.3; }
addEventListener('resize', resize); resize();
const typing = () => document.activeElement && document.activeElement.tagName === 'INPUT';
addEventListener('keydown', e => {
  if (!S.started || typing()) return;
  const k = e.key.toLowerCase();
  if (k === 'enter' || k === 't') { e.preventDefault(); openChat(); return; }
  if (k === 'e' || k === ' ') { e.preventDefault(); interact(); return; }
  if (k === 'escape') { $('map').classList.add('hide'); S.me.vote = null; return; }
  if (k === 'shift') { dash(); return; }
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
    S.target = {x:it.x, y:it.y + 6, then:it}; return;
  }
  S.target = {x:wx, y:wy};
});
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
  const race = OPT.race.find(r => r[0] === p.lk.race), wp = OPT.wp.find(w => w[0] === p.lk.wp), pw = PW[p.pw];
  $('cardn').textContent = p.name;
  const rows = [['Ruolo', p.rl], ['Razza', race && race[1]], ['Frutto', pw && pw[1] + ': ' + pw[2]], ['Stile', p.st], ['Arma', wp && wp[0] !== 'none' ? wp[1] : 'Nessuna'],
    ['Passato', p.bg], ['Sogno', p.dr || (CH[p.char] && CH[p.char].dream)], ['Tesori', p.done ? 'Sogno avverato!' : p.n + ' su 3']];
  $('cardt').innerHTML = rows.filter(r => r[1]).map(([k, v]) => `<p><b>${esc(k)}:</b> ${esc(v)}</p>`).join('');
  const c = $('cardc').getContext('2d'); c.clearRect(0, 0, 110, 130); drawPirate(c, 55, 122, toLook(p.lk), 0, 0, 2.2);
  $('card').classList.remove('hide');
}
$('cardok').addEventListener('click', () => $('card').classList.add('hide'));
// ---------------------------------------------------------------- movement
function walkable(px, py){
  const I = ISLANDS[S.me.isl], tx = Math.floor(px / T), ty = Math.floor(py / T), t = I.map.at(tx, ty);
  if (t === 9) return false;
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
  const len = Math.hypot(dx, dy);
  m.moving = len > 0;
  if (len) {
    dx /= len; dy /= len;
    if (S.dash > 0) S.dash -= dt;
    const sp = SPEED * perk.speed(m) * (S.dash > 0 ? 3 : 1), nx = m.x + dx * sp * dt, ny = m.y + dy * sp * dt;
    let moved = false;
    if (canStand(nx, m.y)) { m.x = nx; moved = true; }
    if (canStand(m.x, ny)) { m.y = ny; moved = true; }
    if (!moved && S.target) S.target = null;
    m.dir = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : dy < 0 ? 2 : 0;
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
    if (S.sailing.t > sailTime()) { const d = S.sailing.dest; S.sailing = null; $('sail').classList.add('hide'); land(d); }
  }
  checkSail();
  if (!$('map').classList.contains('hide')) drawMap();
  $('dashbtn').classList.toggle('hide', m.cust.pw !== 'vento');
  S.near = (S.dialog || S.sailing) ? null : nearest();
  const act = $('act');
  if (S.near) { act.classList.remove('hide'); act.textContent = S.near.label + ' (E)'; } else act.classList.add('hide');
  // crew panel
}

const sailTime = () => crew().some(p => p.rl === 'Navigatore') ? 1.6 : 2.8;
// ---------------------------------------------------------------- render
let confetti = 0; const conf = [];
function render(t){
  const m = S.me, I = ISLANDS[m.isl];
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#1a6fa3'; ctx.fillRect(0, 0, W, H);
  if (S.sailing) { renderSailing(t); return; }
  cam.x = clamp(m.x, W / 2 / zoom - 64, MW * T - W / 2 / zoom + 64); cam.y = clamp(m.y, H / 2 / zoom - 64, MH * T - H / 2 / zoom + 64);
  if (W / zoom > MW * T) cam.x = MW * T / 2; if (H / zoom > MH * T) cam.y = MH * T / 2;
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  // animated water sparkles behind layer edges
  ctx.drawImage(I.layer, 0, 0);
  const wav = t / 1000;
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const x = ((i * 397 + wav * 20) % (MW * T)), y = (i * 211) % (MH * T); if (I.map.at(Math.floor(x / T), Math.floor(y / T)) === 0) { ctx.beginPath(); ctx.arc(x, y + Math.sin(wav + i) * 3, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); } }
  // boulder
  if (I.cave && !S.boulders[m.isl]) {
    const bx = I.cave.x * T, by = (I.cave.y + .7) * T, sh = S.push > 0 ? Math.sin(t / 30) * 2 : 0;
    ctx.fillStyle = '#5b5f66'; ctx.beginPath(); ctx.ellipse(bx + sh, by - 12, 20, 18, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a8089'; ctx.beginPath(); ctx.ellipse(bx - 5 + sh, by - 18, 9, 7, 0, 0, 7); ctx.fill();
  }
  // entities
  const ents = [];
  for (const n of I.npcs) ents.push({y:n.y * T, draw:() => {
    drawPirate(ctx, n.x * T, n.y * T, n.look, 0, t / 600, 1);
    label(n.name, n.x * T, n.y * T + 14, '#f6e7c1', '#6b3f1f');
    if (S.prog.intro || n.id === 'perla') {
      const q = QUESTS[m.char].map((q, k) => ({...q, k})).find(q => q.isl === m.isl && q.npc === n.id);
      const mark = (n.id === 'perla' && !S.prog.intro) || (q && S.prog.q[q.k] === 0) ? '!' : (q && S.prog.q[q.k] === 2) ? '?' : '';
      if (mark) { const yy = n.y * T - 58 + Math.sin(t / 250) * 3; ctx.fillStyle = '#f2b632'; ctx.beginPath(); ctx.arc(n.x * T, yy, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#2a1a0c'; ctx.font = '800 16px Nunito'; ctx.textAlign = 'center'; ctx.fillText(mark, n.x * T, yy + 6); }
    }
  }});
  if (S.prog.intro) for (const q of questHere()) if (S.prog.q[q.k] === 1) {
    const [sx, sy] = I.spots[q.spot]; ents.push({y:sy * T, draw:() => sparkle(sx * T, sy * T - 10, t)});
  }
  for (const [id, p] of S.peers) if (p.isl === m.isl) {
    // smooth remote movement
    const sm = smooth.get(id) || {x:p.x, y:p.y, ph:0}; sm.x += (p.x - sm.x) * .2; sm.y += (p.y - sm.y) * .2; if (p.moving) sm.ph += .2; smooth.set(id, sm);
    ents.push({y:sm.y, draw:() => drawPlayer(sm.x, sm.y, p, sm.ph, false, id)});
  }
  ents.push({y:m.y, draw:() => drawPlayer(m.x, m.y, myState(), m.phase || 0, true, S.me.id)});
  ents.sort((a, b) => a.y - b.y).forEach(e => e.draw());
  if (m.cust.pw === 'eco') { const o = objective(); if (o) { const a = Math.atan2(o.y - m.y, o.x - m.x), d = dist(o.x, o.y, m.x, m.y);
    if (d > 70) { ctx.save(); ctx.translate(m.x + Math.cos(a) * 34, m.y - 16 + Math.sin(a) * 34); ctx.rotate(a); ctx.fillStyle = 'rgba(208,138,255,.9)'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2, 0); ctx.lineTo(-6, 8); ctx.fill(); ctx.restore(); } } }
  if (S.target && !S.target.then) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(S.target.x, S.target.y, 10, 5, 0, 0, 7); ctx.stroke(); }
  ctx.restore();
  drawConfetti();
}
const smooth = new Map();
function drawPlayer(x, y, p, ph, me, id){
  const col = p.lk.sh === '#ffffff' || p.lk.sh === '#f2b632' ? '#6b3f1f' : p.lk.sh;
  drawAura(ctx, x, y, p.pw, performance.now(), 1, p.moving);
  drawPirate(ctx, x, y, toLook(p.lk), p.dir, p.moving ? ph : 0, 1);
  label(p.name + (me ? ' (tu)' : '') + (p.rl ? ' · ' + p.rl : ''), x, y + 14, '#fff', col);
  const msg = me ? (performance.now() - (S.myMsgAt || 0) < 6000 && S.me.msg) : bubbleFor(id, p);
  if (msg) bubble(msg, x, y - 56);
}
function label(t, x, y, fg, bg){
  ctx.font = '800 12px Nunito, sans-serif'; ctx.textAlign = 'center'; const w = ctx.measureText(t).width + 10;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 2, w, 16, 6); ctx.fill(); ctx.fillStyle = fg; ctx.fillText(t, x, y + 10);
}
function bubble(t, x, y){
  ctx.font = '700 14px Nunito, sans-serif'; ctx.textAlign = 'center';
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

// test hook
window.__mds = {S, ISLANDS, QUESTS, talkTo, interactSpot, land, crew};
}
