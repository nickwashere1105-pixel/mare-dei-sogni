// Il Mare dei Sogni: data for the pirate creator. Every name here is original.
window.CREATOR = (() => {
  const STATS = [['str', 'Forza'], ['spd', 'Velocità'], ['vit', 'Vitalità'], ['end', 'Resistenza'], ['tec', 'Tecnica'], ['wil', 'Volontà']];

  // clan tiers: [tier id, label, chance %, colour, clans]
  // a clan may carry {initial:'E'} (surname goes before the initial) or {houses:[...]} (pick a house + an initial)
  const CLAN_TIERS = [
    ['myth', 'Mitico', 0.5, '#e8452c', [
      {n:'Stirpe dell\'Eco', initial:'E', d:'Il cognome va prima della E. Si dice che il mare li ricordi.'},
      {n:'Casata Nottefonda', d:'Antica casata che nessuno ha mai visto di giorno.'}]],
    ['leg', 'Leggendario', 2.5, '#f2b632', [
      {n:'Casata Solegrande', d:'Discendenti dei primi re delle isole.'},
      {n:'Lignaggio dei Cinque Fari', houses:['Faronord', 'Farosud', 'Faroest', 'Faroovest', 'Farocentro'], d:'Una delle cinque famiglie che accendono i fari del mondo.'},
      {n:'Dinastia delle Sabbie', d:'Regnanti di un regno nel deserto.'}]],
    ['epic', 'Epico', 10, '#8a52c9', [
      {n:'Famiglia Quattrolune', d:'Navigatori delle rotte del nord.'},
      {n:'Clan Ventodoro', d:'Antichi signori di un\'isola di montagna.'},
      {n:'Casa Maraschino', d:'Mercanti senza scrupoli e mille cugini.'},
      {n:'Famiglia Zuccherata', d:'Pasticceri famosi in tutti i porti.'}]],
    ['rare', 'Raro', 25, '#2f7fd1', [
      {n:'Clan Brinalama', d:'Gente del ghiaccio, temprata dal freddo.'},
      {n:'Casata Fumonero', d:'Famiglia caduta in disgrazia.'},
      {n:'Casa dei Signori del Cielo', houses:['Altavetta', 'Nuvolagrigia', 'Pennadoro'], d:'Nobili che vivono sopra le nuvole.'},
      {n:'Clan Serpedoro', d:'Cacciatori delle isole del sud.'}]],
    ['unc', 'Non comune', 30, '#2f9e57', [
      {n:'Famiglia Rocca', d:'Gente dura come la pietra.'},
      {n:'Famiglia Caporale', d:'Contrabbandieri del porto.'},
      {n:'Clan Tamburo', d:'Suonatori di tamburi di guerra.'},
      {n:'Famiglia Lettori', d:'Bibliotecari erranti.'},
      {n:'Clan Tregatti', d:'Allevatori di gatti selvatici.'}]],
    ['com', 'Comune', 32, '#8a8a8a', [{n:'Nessun clan', d:'Nessun nome famoso: farai la storia da solo.'}]],
  ];

  // races: [id, name, up, down, note, look tweaks]
  const RACES = [
    ['umano', 'Umano', 'wil', 'vit', 'Testardi e ovunque.'],
    ['squalo', 'Popolo Squalo', 'str', 'spd', 'Pelle blu e denti affilati, respirano sott\'acqua.'],
    ['sirena', 'Popolo Sirena', 'spd', 'str', 'Velocissimi in acqua, camminano sull\'acqua bassa.'],
    ['bestia', 'Popolo Bestia', 'spd', 'end', 'Orecchie e coda di animale, fiutano gli oggetti da lontano.'],
    ['cielo', 'Popolo del Cielo', 'tec', 'vit', 'Piccole ali sulla schiena.', ['Piumati', 'Nuvolani', 'Tempestosi']],
    ['gigante', 'Gigante', 'vit', 'spd', 'Altissimi: spostano i massi da soli.'],
    ['corallo', 'Popolo Corallo', 'tec', 'spd', 'Corpo screziato come una barriera corallina.'],
    ['gazzella', 'Popolo Gazzella', 'spd', 'str', 'Gambe snelle e salti lunghissimi.'],
    ['veggente', 'Popolo Veggente', 'tec', 'end', 'Leggono il futuro nelle stelle.'],
    ['folletto', 'Folletti', 'str', 'vit', 'Piccolissimi e fortissimi.'],
    ['roccia', 'Popolo Roccia', 'end', 'spd', 'Pelle di pietra, lenti ma instancabili.'],
    ['cenere', 'Popolo delle Ceneri', 'vit', 'spd', 'Pelle grigia e occhi color brace.'],
    ['corno', 'Popolo Corno', 'str', 'tec', 'Due corna e un carattere esplosivo.'],
    ['automa', 'Automa', 'str', 'wil', 'Costruiti da scienziati: il nome prende "A-" davanti. Niente sotto-razza.'],
  ];
  const SUBRACES = [
    ['meccanizzato', 'Meccanizzato', 'end', 'spd', 'Raffica a Vapore', []],
    ['potenziato', 'Potenziato', 'str', 'wil', 'Corazza d\'Osso', []],
    ['nonmorto', 'Non-morto', 'vit', 'tec', 'Presa del Sepolcro', []],
    ['mezzogigante', 'Mezzo-gigante', 'vit', 'spd', 'Schianto del Colosso', ['gigante', 'folletto', 'roccia', 'automa']],
    ['mezzosqualo', 'Mezzo-squalo', 'str', 'end', 'Colpo d\'Acqua', ['squalo', 'sirena', 'automa']],
  ];

  const ROLES = ['Capitano', 'Spadaccino', 'Combattente', 'Cecchino', 'Navigatore', 'Medico', 'Cuoco', 'Carpentiere', 'Archeologo', 'Musicista',
    'Timoniere', 'Esploratore', 'Vedetta', 'Quartiermastro', 'Cannoniere', 'Diplomatico', 'Altro'];

  const STYLES = [
    ['spada', 'Scherma', 'Spade a una, due o tre lame.'],
    ['calci', 'Calci Volanti', 'Tutta la forza nelle gambe.'],
    ['marea', 'Lotta delle Maree', 'Prese e proiezioni da lottatore di porto.'],
    ['artiglio', 'Pugno della Tigre', 'Colpi rapidi a mano aperta.'],
    ['perforante', 'Pugno di Ferro', 'Colpi pesanti e diretti.'],
    ['mira', 'Tiro di precisione', 'Fionde, fucili e un occhio da falco.'],
    ['meteo', 'Ventaglio e Trucchi', 'Inganni, acrobazie e polvere negli occhi.'],
    ['sei', 'Arte della Marina', 'Tecniche da soldato imparate in caserma.'],
  ];
  const BLADES = [['1', 'Una lama'], ['2', 'Due lame'], ['3', 'Tre lame']];

  // weapons: [id, name, stars, kind]  kind: blade | gun | other
  const W = (id, n, s, k) => ({id, n, s, k});
  const WEAPONS = [
    W('nera', 'Lama del Corvo', 4, 'blade'), W('nubetaglio', 'Tagliatempesta', 4, 'blade'), W('primolama', 'Spina di Rovo', 4, 'blade'),
    W('fiammella', 'Fiammella', 3, 'blade'), W('fiordiferro', 'Fior di Ferro', 3, 'blade'), W('grifo', 'Artiglio di Grifo', 3, 'blade'), W('treteste', 'Treteste', 3, 'blade'),
    W('bianca', 'Lama del Faro', 4, 'blade'), W('inferno', 'Morso di Brace', 4, 'blade'), W('cielodritto', 'Taglia-Cielo', 3, 'blade'),
    W('ombranera', 'Lama di Ossidiana', 4, 'blade'), W('secondalama', 'Dente di Lupo', 3, 'blade'), W('fulmine', 'Fulmine Svelto', 2, 'blade'),
    W('montagna', 'Vento di Montagna', 3, 'blade'), W('terzalama', 'Ago di Marea', 2, 'blade'), W('pioggia', 'Pioggia d\'Autunno', 2, 'blade'),
    W('fucilefaro', 'Fucile Lungo del Nord', 4, 'gun'), W('fuciledicasa', 'Fucile della Brughiera', 4, 'gun'), W('millemiglia', 'Millemiglia', 3, 'gun'),
    W('calibro36', 'Carabina Corta', 3, 'gun'), W('bazooka', 'Fucile-Cannone', 3, 'gun'), W('pistolasette', 'Pistola a Doppia Canna', 2, 'gun'),
    W('pistolafesta', 'Pistola a Tamburo', 2, 'gun'), W('lampo', 'Pistola Lampo', 2, 'gun'), W('calibro44', 'Revolver cal. 44', 1, 'gun'), W('moschetto', 'Moschetto comune', 1, 'gun'),
    W('mazza', 'Mazza Chiodata', 4, 'other'), W('ascia', 'Martello da Guerra', 4, 'other'), W('jitte', 'Tridente', 3, 'other'),
    W('bastonesacro', 'Remo da Battaglia', 3, 'other'), W('uncino', 'Catena d\'Ancora', 2, 'other'),
  ];

  // fruit classes: id, label
  const FRUIT_CLASSES = [['corpo', 'Corpo'], ['corposp', 'Corpo speciale'], ['elemento', 'Elemento'], ['bestia', 'Bestia'], ['antica', 'Bestia antica'], ['mitica', 'Bestia mitica'], ['ignoto', 'Non deciso']];
  // fruits: [id, name, class, description, colour]
  const FRUITS = [
    ['pezzi', 'Frutto Pezzi', 'corpo', 'Ti smonti a pezzi e ti rimonti.', '#c0c4c8'],
    ['scoppio', 'Frutto Scoppio', 'corpo', 'Fai esplodere tutto ciò che tocchi.', '#ff7a2a'],
    ['piuma', 'Frutto Peso', 'corpo', 'Diventi leggero come una piuma o pesante come un\'ancora.', '#d9c9a0'],
    ['fiore', 'Frutto Fiore', 'corpo', 'Fai sbocciare braccia e occhi ovunque.', '#ff8ab0'],
    ['calamita', 'Frutto Calamita', 'corpo', 'Attiri e respingi il metallo.', '#9aa6b2'],
    ['filo', 'Frutto Filo', 'corpo', 'Tessi fili più duri dell\'acciaio.', '#ffffff'],
    ['palmo', 'Frutto Palmo', 'corpo', 'Respingi qualsiasi cosa con le mani, anche il dolore.', '#f2b6c8'],
    ['stanza', 'Frutto Stanza', 'corpo', 'Crei una stanza dove tutto si sposta a tuo piacere.', '#7fd4ff'],
    ['scossa', 'Frutto Scossa', 'corpo', 'Fai tremare terra e mare.', '#e8e0d0'],
    ['radice', 'Frutto Radice', 'corpo', 'Le radici spostano i massi delle grotte anche da solo.', '#3aa64a'],
    ['freccia', 'Frutto Freccia', 'corpo', 'Trasformi ciò che tocchi in frecce.', '#d6402b'],
    ['veleno', 'Frutto Veleno', 'corpo', 'Produci veleno di ogni tipo.', '#8a52c9'],
    ['bolla', 'Frutto Bolla', 'corpo', 'Una bolla ti fa camminare sull\'acqua bassa vicino alla riva.', '#8ad4ff'],
    ['eco', 'Frutto Eco', 'corpo', 'Senti l\'eco dei tesori: una freccia ti indica dove andare.', '#d08aff'],
    ['pasta', 'Frutto Pasta', 'corposp', 'Il tuo corpo è un impasto morbido e appiccicoso.', '#f6efe0'],
    ['fumo', 'Frutto Fumo', 'elemento', 'Diventi fumo.', '#bfbfbf'],
    ['sabbia', 'Frutto Sabbia', 'elemento', 'Diventi sabbia e prosciughi l\'acqua.', '#e8d49a'],
    ['tuono', 'Frutto Tuono', 'elemento', 'Corri veloce come un fulmine e lasci scintille.', '#f2d23a'],
    ['buio', 'Frutto Buio', 'elemento', 'Inghiotti la luce.', '#3a2a4a'],
    ['lume', 'Frutto Lume', 'elemento', 'Brilli al buio: raggiungi persone e oggetti da più lontano.', '#fff2a0'],
    ['lava', 'Frutto Lava', 'elemento', 'Diventi lava incandescente.', '#d6402b'],
    ['gelo', 'Frutto Gelo', 'elemento', 'Congeli l\'acqua bassa e ci cammini sopra.', '#d8f4ff'],
    ['fiamma', 'Frutto Fiamma', 'elemento', 'Diventi una torcia vivente: raggiungi le cose da più lontano.', '#ff7a2a'],
    ['gas', 'Frutto Gas', 'elemento', 'Diventi un gas che si infila ovunque.', '#b0d080'],
    ['bosco', 'Frutto Bosco', 'elemento', 'Diventi una foresta intera.', '#2f6a4a'],
    ['neve', 'Frutto Neve', 'elemento', 'Fai nevicare dove vuoi.', '#ffffff'],
    ['palude', 'Frutto Palude', 'elemento', 'Il tuo corpo è una palude senza fondo.', '#6a5a3a'],
    ['cenere', 'Frutto Cenere', 'elemento', 'Diventi cenere che soffoca.', '#7a7a7a'],
    ['vento', 'Frutto Vento', 'elemento', 'Premi Maiusc (o il pulsante Scatto) per uno scatto di vento.', '#ffffff'],
    ['pantera', 'Frutto Bestia, forma Pantera', 'bestia', 'Diventi una pantera agile e veloce.', '#c9a03a'],
    ['unicorno', 'Frutto Bestia, forma Unicorno', 'mitica', 'Un corno che spezza ogni maledizione.', '#ffffff'],
    ['serpente', 'Frutto Bestia, forma Balena dei Cieli', 'mitica', 'Nuoti tra le nuvole come una balena.', '#3fb8b0'],
    ['fenice', 'Frutto Bestia, forma Uccello del Tuono', 'mitica', 'Ali che scatenano temporali.', '#4fa0ff'],
    ['statua', 'Frutto Bestia, forma Golem di Corallo', 'mitica', 'Diventi un gigante di corallo vivo.', '#f2b632'],
    ['lupo', 'Frutto Bestia, forma Lupo Lunare', 'mitica', 'Il tuo ululato illumina la notte.', '#d8f4ff'],
    ['idra', 'Frutto Bestia, forma Idra', 'mitica', 'Ti crescono sette teste.', '#2f9e57'],
    ['volpe', 'Frutto Bestia, forma Volpe a Nove Code', 'mitica', 'Nove code e mille illusioni.', '#f2a03a'],
    ['cavallo', 'Frutto Bestia, forma Cavallo Alato', 'mitica', 'Galoppi nel cielo.', '#f4f8fb'],
    ['drago', 'Frutto Bestia, forma Tartaruga-Isola', 'mitica', 'Il tuo guscio è grande come un\'isola.', '#e8c03a'],
  ];

  return {STATS, CLAN_TIERS, RACES, SUBRACES, ROLES, STYLES, BLADES, WEAPONS, FRUIT_CLASSES, FRUITS};
})();
