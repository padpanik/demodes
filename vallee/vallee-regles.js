// ================== LA VALLÉE DE DÉSDALE : la carte, les déplacements, le brouillard et les quêtes ==================
// Phase 1 (demandée par l'utilisateur le 11 novembre 2026) : le village et la forêt autour, la crypte (entrée du Donjon),
// ma maison (la maison du compagnon), un marchand, un tableau de quêtes, 4 quêtes d'habitants.
// Le monde est le même pour tous (dessiné à la main, petites variations tirées d'une graine fixe) ;
// la progression (position, brouillard, quêtes) est gardée sur le téléphone (`vallee-etat`, dans la sauvegarde).
// Moteur sans écran : testable avec Node (`node vallee/vallee-test.js`).

var VL = (function () {
  // Les données du Donjon (donjon/donjon-donnees.js, chargé avant ce fichier) : lieux, boss, fioles, espèces, souvenirs.
  // Source unique depuis 3.95 : ajouter un lieu ou un boss au Donjon suffit, la Vallée le lit d'ici (plus de listes recopiées).
  var DJ_D = typeof DJD !== 'undefined' ? DJD : require('../donjon/donjon-donnees.js');
  var W = 11, H = 9;               // un écran = 11 × 9 cases, comme une pièce du Donjon
  var EW = 6, EH = 3;              // le cœur du monde, dessiné à la main : 3 × 3 écrans (le village au centre), le quartier, le marais, la montagne
  var LARG = W * EW, HAUT = H * EH; // taille du cœur (le monde entier peut être plus grand : voir `bornes`)
  var GRAINE = 20261111;           // graine fixe : mêmes petites variations (arbres, fleurs) pour tout le monde
  var VISION = 3.6;                // rayon de ce que l'on découvre autour de soi (en cases)

  // ---------- Les écrans (lignes de 11 cases) ----------
  // .  herbe   ,  fleurs   :  chemin   =  pont         (on y marche)
  // T  arbre   S  sapin    b  buisson  h  haie   o  souche   ~  eau   x  bâtiment (dessiné à part)
  // m  étal du marchand    Q  tableau de quêtes   F  fontaine   c  coffre   e  établi (3.50, devant ma maison)
  // j  un carré de mon potager (5.08, au bord du ruisseau, derrière ma maison)
  // r  ronces (🔥)   R  rocher (💪)   v  trou (🦘)   s  passage secret (👃) : le pouvoir du compagnon les ouvre
  // Le marais (3.53) : y  roseaux   -  ponton (on le traverse de gauche à droite)   p  pierres de gué   C  coffre du marais
  //                    P  la passerelle cassée : on y marche une fois réparée par Bruno (quête « La passerelle du marais »)
  // La montagne (3.54) : k  rochers et falaises   G  le col, gardé par le Yéti tant qu'on ne l'a pas battu au Cieljo   B  le belvédère
  // Les Terres de la saison (3.57) : O  l'arche de la Porte des brumes (on fonce dedans pour passer)   Z  coffre de la saison   f  feu de camp
  //                                  N  le sanctuaire (3.71) : le boss de la semaine
  var ECRANS = [
    [ { id: 'sapins', nom: 'Bois des sapins', ico: '🌲', l: [
        'SSSSSSSSSSS',
        'SS..S..SSSS',
        'S..,...S..S',
        'S.S..:....S',
        'S...:::::::',
        'SS..:..S..S',
        'S..S:.,..SS',
        'SS..:..S.SS',
        'SSSSS:SSSSS'] },
      { id: 'crypte', nom: 'La vieille crypte', ico: '🗝️', l: [
        'TTTTxxxTTTT',
        'TS..xxx..ST',
        'T...,:,...T',
        'Tb..:::..bT',
        ':::::::::::',
        'TT...:...TT',
        'TS.,.:..,ST',
        'TTb..:..bTT',
        'TTTTT:TTTTT'] },
      { id: 'ermite', nom: 'La cabane de l\'ermite', ico: '🐢', l: [
        'TTTTTTTTTTT',
        'TT..,.xx.TT',
        'T.....xx..T',
        'T.~~..:...T',
        '::~~:::::::',
        'T...:..,..T',
        'Tb..:...b.T',
        'TT..:..TTTT',
        'TTTTT:TTTTT'] },
      // La montagne (3.54, demandée par l'utilisateur ; le boss du col se bat au Cieljo, une manche) : 3 écrans au nord-est,
      // après la cabane de l'ermite. Le Yéti garde le col ; derrière, les alpages de Gaspard et le sommet enneigé.
      { id: 'montagne1', nom: 'Le col du Yéti', ico: '❄️', zone: 'montagne', sol: 'roche', l: [
        'kkkkkkkkkkk',
        'kkT..kk.Tkk',
        'kT..,.k...k',
        'k.....k.,.k',
        ':G:::::::::',
        'k..,..k...k',
        'kT..kkk.,Tk',
        'kkT..kkTTkk',
        'kkkkkkkkkkk'] },
      { id: 'montagne2', nom: 'Les alpages', ico: '🐐', zone: 'montagne', sol: 'alpage', l: [
        'kkkkkkkkkkk',
        'kT.,.~~~~.k',
        'k..xx~~~~,k',
        'k..xx.~~..k',
        ':::::::::::',
        'k.,......,k',
        'kT...,..T.k',
        'kkT.....Tkk',
        'kkkkkkkkkkk'] },
      { id: 'montagne3', nom: 'Le sommet', ico: '🏔️', zone: 'montagne', sol: 'neige', l: [
        'kkkkkkkkkkk',
        'kkk..B..kkk',
        'kk...:...kk',
        'kT..::..xxk',
        '::::::..xxk',
        'kT...:...Tk',
        'kk..,....kk',
        'kkkT...Tkkk',
        'kkkkkkkkkkk'] } ],
    [ { id: 'ruisseau', nom: 'Le ruisseau', ico: '💧', l: [
        'TTTTT:TTTTT',
        'T..,.:..b.T',
        '~~~~~=~~~~T',
        'T.b..:..,.T',
        'O::::::::::',
        'T.,..:.jjjT',
        'Tb...:.jjjT',
        'T..,.:...bT',
        'TTTTT:TTTTT'] },
      { id: 'village', nom: 'Kergoulou', sous: 'La Lanterne des Égarés', ico: '🏡', l: [   // noms choisis par l'utilisateur (6 décembre 2026) : le village et sa place
        'hhhhh:hhhhh',
        'hxxxe:.mmQh',
        'hxxx.:....h',
        'h.::::::..h',
        ':::::F:::::',
        'h..::::.xxh',
        'hxx..:..xxh',
        'hxx.,:....h',
        'hhhhh:hhhhh'] },
      { id: 'clairiere', nom: 'La clairière', ico: '🍄', l: [
        'TTTTT:TTTTT',
        'TT...:...TT',
        'T..,.:.,..T',
        'T...:::...T',
        ':::::::::::',
        'T..,:::.,.T',
        'T....:..o.T',
        'TT.b.:..TTT',
        'TTTTT:TTTTT'] },
      // Le quartier des amis (3.51, demandé par l'utilisateur) : une rue de 3 écrans qui DÉFILE (la vue suit le compagnon, pas de fondu),
      // 18 parcelles fixes : chaque ami a sa maison, au même endroit (tirée de son identifiant), gardée à vie
      { id: 'quartier', nom: 'Le quartier des amis', ico: '🏘️', defile: true, l: [
        'TTTTTTTTTTT',
        'Txx,xx,xx,,',
        'Txx,xx,xx,,',
        'T::::::::::',
        ':::::::::::',
        'Txx,xx,xx,,',
        'Txx,xx,xx,,',
        'T::::::::::',
        'TTTTTTTTTTT'] },
      { id: 'quartier', nom: 'Le quartier des amis', ico: '🏘️', defile: true, l: [
        'TTTTTTTTTTT',
        ',xx,xx,xx,,',
        ',xx,xx,xx,,',
        ':::::::::::',
        ':::::::::::',
        ',xx,xx,xx,,',
        ',xx,xx,xx,,',
        ':::::::::::',
        'TTTTTTTTTTT'] },
      { id: 'quartier', nom: 'Le quartier des amis', ico: '🏘️', defile: true, l: [
        'TTTTTTTTTTT',
        ',xx,xx,xx,T',
        ',xx,xx,xx,T',
        '::::::::::T',
        '::::::::::T',
        ',xx,xx,xx,T',
        ',xx,xx,xx,T',
        '::::::::::T',
        'TTTTTTTTTTT'] } ],
    [ { id: 'chene', nom: 'Le vieux chêne', ico: '🌳', l: [
        'TTTTT:TTTTT',
        'T,...:...,T',
        'T..xx:....T',
        'T..xx:....T',
        'T....::::::',
        'Tb.,....b.T',
        'T..~~..,..T',
        'TT.~~...TTT',
        'TTTTTTTTTTT'] },
      { id: 'pre', nom: 'Le pré', ico: '🌼', l: [
        'TTTTT:TTTTT',
        'T.,..:..,.T',
        'T..b.:....T',
        'T,...:..,.T',
        ':::::::::::',
        'T.,....,..T',
        'T..o..b...T',
        'TT.,...,.TT',
        'TTTTTTTTTTT'] },
      { id: 'bosquet', nom: 'Le bosquet secret', ico: '✨', l: [
        'TTTTT:TTTTT',
        'T,...:..b.T',
        'T....:....T',
        'T.b.::::::T',
        '::::::TrT::',
        'T,....vcs.T',
        'T..,..TRT.T',
        'T.b.......T',
        'TTTTTTTTTTT'] },
      // Le marais (3.53, demandé par l'utilisateur : « une nouvelle zone, soigne le design ») : 3 écrans au sud-est, après le bosquet,
      // derrière une passerelle cassée que Bruno répare. Eau trouble, roseaux, pontons, lucioles et brume.
      { id: 'marais1', nom: 'L\'orée du marais', ico: '🪵', zone: 'marais', l: [
        'TTTTTTTTTTT',
        'Ty~~~y.,.yT',
        'T~~~~..xx.T',
        'T~~~~..xx.T',
        ':PPPP::::::',
        'T~~~~.....T',
        'Ty~~~y.,o.T',
        'TTy~~yy..TT',
        'TTTTTTTTTTT'] },
      { id: 'marais2', nom: 'Les roselières', ico: '🐸', zone: 'marais', l: [
        'TTTTTTTTTTT',
        'Ty.~~~~y..T',
        'T..~~~~~,.T',
        'T.~~~..~~.T',
        '::---::--::',
        'T~~~~=~~~~T',
        'T~~y...y~~T',
        'Ty~~.,.~~yT',
        'TTTTTTTTTTT'] },
      { id: 'marais3', nom: 'Le vieux saule', ico: '🌿', zone: 'marais', l: [
        'TTTTTTTTTTT',
        'Ty.xx.~~~yT',
        'T..xx.~~~~T',
        'T.,..y~~~~T',
        '::::::pp.CT',
        'T..,.y~~~~T',
        'Ty.o..~~~yT',
        'TTy..,.~yTT',
        'TTTTTTTTTTT'] } ]
  ];

  var MARCHE = { '.': 1, ',': 1, ':': 1, '=': 1, '-': 1, p: 1 };
  var OBSTACLES = { r: 'ronces', R: 'force', v: 'bond', s: 'flair' };
  var POUVOIRS = {
    ronces: { nom: 'Débroussailler', ico: '🔥', obstacle: 'des ronces', fait: 'brûle les ronces' },
    force: { nom: 'Force', ico: '💪', obstacle: 'un gros rocher', fait: 'pousse le rocher' },
    bond: { nom: 'Bond', ico: '🦘', obstacle: 'un trou', fait: 'pose une planche sur le trou' },
    flair: { nom: 'Flair', ico: '👃', obstacle: 'un buisson très épais', fait: 'flaire un passage secret' }
  };
  // Pouvoir de chaque espèce : lu dans les données du Donjon (DJD.ESPECES)
  var POUVOIR_ESPECE = {};
  Object.keys(DJ_D.ESPECES).forEach(k => { POUVOIR_ESPECE[k] = DJ_D.ESPECES[k].pouvoir; });

  function g(ex, ey, x, y) { return { x: ex * W + x, y: ey * H + y }; }

  // ---------- Bâtiments et lieux (dessinés à part, posés sur des cases « x ») ----------
  var BATIMENTS = [
    Object.assign({ type: 'maison', w: 3, h: 2 }, g(1, 1, 1, 1)),
    Object.assign({ type: 'hutte', w: 2, h: 2 }, g(1, 1, 1, 6)),
    Object.assign({ type: 'forge', w: 2, h: 2 }, g(1, 1, 8, 5)),
    Object.assign({ type: 'crypte', w: 3, h: 2 }, g(1, 0, 4, 0)),
    Object.assign({ type: 'cabane', w: 2, h: 2 }, g(2, 0, 6, 1)),
    Object.assign({ type: 'chene', w: 2, h: 2 }, g(0, 2, 3, 2)),
    Object.assign({ type: 'rainette', w: 2, h: 2 }, g(3, 2, 7, 2)),
    Object.assign({ type: 'saule', w: 2, h: 2 }, g(5, 2, 3, 1)),
    Object.assign({ type: 'chalet', w: 2, h: 2 }, g(4, 0, 3, 2)),
    Object.assign({ type: 'refuge', w: 2, h: 2 }, g(5, 0, 8, 3))
  ];
  // Les parcelles du quartier : 3 maisons par écran en haut de la rue, 3 en bas (porte en bas de chaque maison), sur 3 écrans
  var NB_PARCELLES = 18;
  var PARCELLES = [];
  for (var k = 0; k < NB_PARCELLES; k++) {
    var rang = k % 9;
    PARCELLES.push(Object.assign({ p: k }, g(3 + Math.floor(rang / 3), 1, 1 + 3 * (rang % 3), k < 9 ? 1 : 5)));
  }
  PARCELLES.forEach(P => BATIMENTS.push({ type: 'parcelle', p: P.p, x: P.x, y: P.y, w: 2, h: 2 }));
  // Ce qui se passe quand on fonce dans une case
  var ACTIONS = {};
  function action(p, a) { ACTIONS[p.x + ',' + p.y] = a; }
  action(g(1, 1, 2, 2), { id: 'maison' });
  [1, 3].forEach(x => action(g(1, 1, x, 2), { id: 'maison' }));
  action(g(1, 1, 7, 1), { id: 'marchand' }); action(g(1, 1, 8, 1), { id: 'marchand' });
  action(g(1, 1, 9, 1), { id: 'tableau' });
  action(g(1, 1, 5, 4), { id: 'fontaine' });
  [[1, 6], [2, 6], [1, 7], [2, 7]].forEach(c => action(g(1, 1, c[0], c[1]), { id: 'hutte' }));
  [[8, 5], [9, 5], [8, 6], [9, 6]].forEach(c => action(g(1, 1, c[0], c[1]), { id: 'forge' }));
  [4, 5, 6].forEach(x => action(g(1, 0, x, 1), { id: 'crypte' }));
  [[6, 1], [7, 1], [6, 2], [7, 2]].forEach(c => action(g(2, 0, c[0], c[1]), { id: 'cabane' }));
  [[3, 2], [4, 2], [3, 3], [4, 3]].forEach(c => action(g(0, 2, c[0], c[1]), { id: 'chene' }));
  action(g(2, 2, 7, 5), { id: 'coffre' });
  action(g(1, 1, 4, 1), { id: 'etabli' });
  [7, 8].forEach(x => action(g(3, 2, x, 3), { id: 'rainette' }));
  [3, 4].forEach(x => action(g(5, 2, x, 2), { id: 'saule' }));
  action(g(5, 2, 9, 4), { id: 'coffreM' });
  [3, 4].forEach(x => action(g(4, 0, x, 3), { id: 'chalet' }));
  [8, 9].forEach(x => action(g(5, 0, x, 4), { id: 'refuge' }));
  action(g(5, 0, 5, 1), { id: 'belvedere' });
  // Mon potager (5.08) : 6 carrés au bord du ruisseau, juste derrière ma maison (2 rangées de 3)
  var CARRES = [[7, 5], [8, 5], [9, 5], [7, 6], [8, 6], [9, 6]].map((c, k) => Object.assign({ k: k }, g(0, 1, c[0], c[1])));
  CARRES.forEach(C => action(C, { id: 'potager', p: C.k }));
  PARCELLES.forEach(P => { action({ x: P.x, y: P.y + 1 }, { id: 'parcelle', p: P.p }); action({ x: P.x + 1, y: P.y + 1 }, { id: 'parcelle', p: P.p }); });

  // ---------- Les habitants ----------
  var HABITANTS = {
    bubo: Object.assign({ nom: 'M. Bubo', titre: 'le maire', espece: 'hibou', ico: '🦉' }, g(1, 1, 8, 3)),
    sauge: Object.assign({ nom: 'Mme Sauge', titre: 'l\'herboriste', espece: 'herisson', ico: '🦔' }, g(1, 1, 3, 6)),
    bruno: Object.assign({ nom: 'Bruno', titre: 'le forgeron', espece: 'ours', ico: '🐻' }, g(1, 1, 7, 6)),
    tortue: Object.assign({ nom: 'Papi Tortue', titre: 'l\'ermite', espece: 'tortue', ico: '🐢' }, g(2, 0, 8, 2)),
    pipa: Object.assign({ nom: 'Pipa', titre: 'la marchande', espece: 'chat', ico: '🐱', etal: true }, g(1, 1, 7, 1)),
    rainette: Object.assign({ nom: 'Rainette', titre: 'la passeuse du marais', espece: 'grenouille', ico: '🐸' }, g(3, 2, 6, 3)),
    yeti: Object.assign({ nom: 'Le Yéti', titre: 'gardien du col', espece: 'yeti', ico: '❄️' }, g(3, 0, 1, 3)),
    gaspard: Object.assign({ nom: 'Gaspard', titre: 'le guide de montagne', espece: 'bouquetin', ico: '🐐' }, g(4, 0, 2, 3)),
    // Le hameau des Terres (3.58) : leur place change à chaque saison (posée par genererTerres)
    colporteur: { nom: 'Barnabé', titre: 'le colporteur', espece: 'blaireau', ico: '🦡', x: -999, y: -999 },
    cartographe: { nom: 'Mlle Taupinette', titre: 'la cartographe', espece: 'taupe', ico: '🗺️', x: -999, y: -999 }
  };
  // Les champignons de Mme Sauge (on en garde 5 ; ils n'apparaissent que pendant la quête)
  var CHAMPIGNONS = [
    g(0, 0, 2, 2), g(0, 0, 8, 6), g(0, 1, 8, 3), g(0, 1, 2, 6), g(2, 1, 2, 2), g(2, 1, 7, 6), g(2, 1, 2, 5), g(0, 2, 6, 2), g(1, 2, 8, 6)
  ].map((p, k) => Object.assign({ id: 'ch' + k }, p));
  // Les lucioles du marais, pour la lanterne de Rainette (on en attrape 5 ; elles ne brillent que pendant la quête)
  var LUCIOLES = [
    g(3, 2, 6, 6), g(3, 2, 9, 2), g(4, 2, 2, 1), g(4, 2, 6, 7), g(4, 2, 9, 3), g(5, 2, 2, 1), g(5, 2, 4, 6), g(5, 2, 8, 4)
  ].map((p, k) => Object.assign({ id: 'lu' + k }, p));
  // Les jumelles de Gaspard, tombées dans la neige du sommet (visibles pendant sa quête)
  var JUMELLES = Object.assign({ id: 'ju' }, g(5, 0, 2, 6));

  // ---------- Les quêtes ----------
  var QUETES = {
    herbes: { nom: 'La soupe de Mme Sauge', ico: '🍄', qui: 'sauge', but: 5, recompense: { etoiles: 5 },
              resume: 'Rapporter 5 champignons de la forêt à Mme Sauge.' },
    lettre: { nom: 'Une lettre pour l\'ermite', ico: '✉️', qui: 'bubo', recompense: { deco: 'val-lanterne' },
              resume: 'Porter la lettre du maire à Papi Tortue, au nord-est, puis rapporter sa réponse.' },
    cle: { nom: 'La clé du forgeron', ico: '🔑', qui: 'bruno', recompense: { etoiles: 8 },
           resume: 'Retrouver la clé de Bruno, perdue dans le bosquet du sud-est.' },
    gardien: { nom: 'Le gardien du Donjon', ico: '⚔️', qui: 'tableau', recompense: { deco: 'val-banniere' },
               resume: 'Entrer au Donjon (depuis l\'accueil) et vaincre le boss du premier étage.' },
    atelier: { nom: 'L\'établi de Bruno', ico: '🪵', qui: 'bruno', recompense: { etoiles: 3, atelier: true }, but: { bois: 3, pierre: 3 },
               resume: 'Rapporter 3 bois et 3 pierres à Bruno, le forgeron.' },
    // Le marais (3.53) : la passerelle ouvre la zone, puis Rainette, la passeuse, a besoin de lucioles
    passerelle: { nom: 'La passerelle du marais', ico: '🛶', qui: 'bruno', apres: 'atelier', recompense: { etoiles: 3, passerelle: true }, but: { bois: 8, pierre: 4 },
                  resume: 'Rapporter 8 bois et 4 pierres à Bruno pour réparer la passerelle du marais, à l\'est du bosquet.' },
    lucioles: { nom: 'La lanterne de Rainette', ico: '✨', qui: 'rainette', apres: 'passerelle', but: 5, recompense: { deco: 'val-lucioles', etoiles: 3 },
                resume: 'Attraper 5 lucioles dans le marais pour rallumer la lanterne de Rainette.' },
    // La montagne (3.54) : le Yéti garde le col et défie au Cieljo (une manche, sur la page du jeu), puis Gaspard a perdu ses jumelles
    yeti: { nom: 'Le défi du Yéti', ico: '❄️', qui: 'yeti', recompense: { etoiles: 8, col: true },
            resume: 'Battre le Yéti au Cieljo, en une manche, pour ouvrir le col de la montagne (au-delà de la cabane de l\'ermite).' },
    jumelles: { nom: 'Les jumelles de Gaspard', ico: '🔭', qui: 'gaspard', apres: 'yeti', recompense: { deco: 'val-edelweiss', etoiles: 3 },
                resume: 'Retrouver dans la neige du sommet les jumelles de Gaspard, le guide de montagne.' }
  };
  var ORDRE_QUETES = ['lettre', 'atelier', 'herbes', 'cle', 'passerelle', 'lucioles', 'yeti', 'jumelles', 'gardien'];
  // Déco de la Vallée (articles « souvenir: 'vallee' » de compagnon-commun.js) : vendue par Pipa, ou offerte par une quête
  var VENTE = [{ id: 'val-champi', prix: 15 }, { id: 'val-hibou', prix: 20 }, { id: 'val-carte', prix: 25 }];

  // ---------- Récolte et fabrication (phase 2, 3.50, demandée par l'utilisateur) ----------
  // On fonce dans un point de récolte (on marche dessus) : il disparaît jusqu'au lendemain (repousse une fois par jour, choix de l'utilisateur).
  // Les points sont les mêmes pour tous ; ce qu'on a ramassé est propre à chaque téléphone. Sac limité : SAC_MAX de chaque ressource.
  var RESSOURCES = {
    bois: { nom: 'Bois', ico: '🪵', base: 2, pouvoir: 'ronces', outil: 'hache' },
    pierre: { nom: 'Pierre', ico: '🪨', base: 2, pouvoir: 'force', outil: 'pioche' },
    plante: { nom: 'Plantes', ico: '🌿', base: 2, pouvoir: 'bond', outil: 'faucille' },
    cristal: { nom: 'Cristaux', ico: '💎', base: 1 },          // le Flair 👃 les fait scintiller sur la carte, même sous le brouillard
    // Composants rares des Terres (3.71) : seulement dans les Terres de la saison (ou rapportés d'une faille), pour les fioles des Terres
    brumelle: { nom: 'Brumelle', ico: '🪻', base: 1, rare: true, texte: 'Fleur pâle de la forêt brumeuse' },
    ambre: { nom: 'Ambre', ico: '🟠', base: 1, rare: true, texte: 'Résine dorée, dans les rochers des collines' },
    ecaille: { nom: 'Écaille d\'argent', ico: '🐚', base: 1, rare: true, texte: 'Sur les berges de la rivière' },
    coeur: { nom: 'Cœur de faille', ico: '💠', base: 1, rare: true, texte: 'Rapporté de chaque faille refermée' }
  };
  var ORDRE_RES = ['bois', 'pierre', 'plante', 'cristal', 'brumelle', 'ambre', 'ecaille', 'coeur'];
  var SAC_MAX = 20;
  // Points de récolte : [écran x, écran y, case x, case y, ressource, filon (il faut la pioche)]
  var RECOLTE = [
    [0, 0, 2, 1, 'bois'], [0, 0, 8, 2, 'bois'], [0, 0, 5, 6, 'bois'], [2, 1, 2, 1, 'bois'], [2, 1, 8, 5, 'bois'], [0, 2, 7, 3, 'bois'], [0, 2, 7, 7, 'bois'], [2, 0, 2, 6, 'bois'],
    [0, 1, 1, 1, 'pierre'], [0, 1, 7, 3, 'pierre'], [0, 1, 3, 5, 'pierre'], [1, 0, 2, 2, 'pierre'], [1, 0, 7, 5, 'pierre'], [1, 0, 8, 2, 'pierre'], [2, 0, 8, 5, 'pierre'],
    [1, 2, 1, 1, 'plante'], [1, 2, 7, 3, 'plante'], [1, 2, 4, 5, 'plante'], [1, 2, 9, 5, 'plante'], [2, 1, 2, 3, 'plante'], [0, 2, 2, 5, 'plante'], [0, 1, 7, 7, 'plante'],   // (0, 1, 8, 5) avant le potager (5.08) [2, 2, 2, 2, 'plante'],
    [2, 0, 9, 3, 'cristal'], [2, 2, 1, 7, 'cristal'], [1, 0, 1, 2, 'cristal', true], [2, 2, 9, 2, 'cristal', true],
    // Le marais (3.53) : bois flotté, joncs, galets et un cristal sur la berge du vieux saule
    [3, 2, 8, 1, 'bois'], [3, 2, 9, 6, 'plante'], [4, 2, 9, 1, 'plante'], [4, 2, 4, 6, 'bois'], [5, 2, 4, 5, 'pierre'], [5, 2, 5, 7, 'plante'], [5, 2, 1, 3, 'cristal'],
    // La montagne (3.54) : surtout de la pierre et des cristaux (un filon de plus), un edelweiss, du bois de sapin
    [3, 0, 8, 2, 'pierre'], [3, 0, 2, 5, 'cristal', true], [4, 0, 2, 6, 'plante'], [4, 0, 9, 6, 'bois'], [5, 0, 7, 6, 'cristal'], [5, 0, 6, 2, 'pierre'],
    // Plus de récolte (4.53, demandé par l'utilisateur : « augmenter la récolte un peu », avec plus de points) : un de plus presque partout
    [0, 0, 8, 5, 'bois'], [1, 0, 2, 6, 'pierre'], [2, 0, 1, 2, 'bois'], [0, 1, 2, 7, 'pierre'], [2, 1, 6, 6, 'plante'], [0, 2, 3, 1, 'bois'],
    [1, 2, 5, 6, 'plante'], [2, 2, 9, 1, 'plante'], [3, 0, 4, 3, 'pierre'], [4, 0, 6, 5, 'plante'], [5, 0, 3, 5, 'cristal']
  ].map((r, k) => Object.assign({ id: 'r' + k, res: r[4], filon: !!r[5] }, g(r[0], r[1], r[2], r[3])));
  var OUTILS = {
    hache: { nom: 'Hache', ico: '🪓', texte: '+1 bois à chaque récolte' },
    faucille: { nom: 'Faucille', ico: '🌾', texte: '+1 plante à chaque récolte' },
    pioche: { nom: 'Pioche', ico: '⛏️', texte: '+1 pierre, et les filons de cristal' }
  };
  // Fioles de la Vallée : mêmes identifiants que les fioles du Donjon (DJD.FIOLES). On en emporte DONJON_MAX au plus par donjon.
  // Les fioles de base qu'on fabrique, puis celles des Terres (`vallee: true` dans DJD.FIOLES) ; noms, icônes et textes lus dans le Donjon
  var FIOLES = {};
  ['soin', 'garde', 'force'].concat(Object.keys(DJ_D.FIOLES).filter(k => DJ_D.FIOLES[k].vallee)).forEach(k => {
    var F = DJ_D.FIOLES[k]; FIOLES[k] = { nom: F.nom, ico: F.ico, texte: F.texte };
    if (F.vallee) FIOLES[k].terres = true;
  });
  var BESACE_MAX = 6, DONJON_MAX = 2;
  // Recettes : où (établi devant ma maison, hutte de Mme Sauge, forge de Bruno), quoi, et ce que ça coûte
  var LIEUX_FAB = {
    etabli: { nom: 'L\'établi', ico: '🪚', qui: null, texte: 'La déco de la maison, faite de tes mains. On ne la trouve nulle part ailleurs.' },
    hutte: { nom: 'La hutte de Mme Sauge', ico: '🌿', qui: 'sauge', texte: 'Des fioles pour le Donjon, gardées dans ta besace (' + BESACE_MAX + ' au plus). Tu en emportes ' + DONJON_MAX + ' par donjon.' },
    forge: { nom: 'La forge de Bruno', ico: '⚒️', qui: 'bruno', texte: 'Des outils pour mieux récolter. Une fois forgés, ils sont à toi pour toujours.' }
  };
  var RECETTES = [
    { id: 'fab-tabouret', ou: 'etabli', type: 'deco', cout: { bois: 3 } },
    { id: 'fab-bouquet', ou: 'etabli', type: 'deco', cout: { plante: 4 } },
    { id: 'fab-nichoir', ou: 'etabli', type: 'deco', cout: { bois: 4, plante: 1 } },
    { id: 'fab-statuette', ou: 'etabli', type: 'deco', cout: { pierre: 5 } },
    { id: 'fab-muret', ou: 'etabli', type: 'deco', cout: { pierre: 3, plante: 2 } },
    { id: 'fab-lampe', ou: 'etabli', type: 'deco', cout: { bois: 2, cristal: 1 } },
    { id: 'fab-vitrine', ou: 'etabli', type: 'deco', cout: { bois: 3, cristal: 2 } },
    { id: 'fab-bassin', ou: 'etabli', type: 'deco', cout: { pierre: 4, plante: 2, cristal: 1 } },
    { id: 'soin', ou: 'hutte', type: 'fiole', cout: { plante: 3 } },
    { id: 'garde', ou: 'hutte', type: 'fiole', cout: { plante: 2, pierre: 2 } },
    { id: 'force', ou: 'hutte', type: 'fiole', cout: { plante: 2, cristal: 1 } },
    { id: 'voile', ou: 'hutte', type: 'fiole', cout: { brumelle: 2, plante: 2 } },
    { id: 'orage', ou: 'hutte', type: 'fiole', cout: { ambre: 2, cristal: 1 } },
    { id: 'renouveau', ou: 'hutte', type: 'fiole', cout: { ecaille: 1, brumelle: 1, plante: 2 } },
    { id: 'essence', ou: 'hutte', type: 'fiole', cout: { coeur: 1, cristal: 1 } },
    { id: 'hache', ou: 'forge', type: 'outil', cout: { bois: 4, pierre: 3 } },
    { id: 'faucille', ou: 'forge', type: 'outil', cout: { bois: 2, pierre: 4 } },
    { id: 'pioche', ou: 'forge', type: 'outil', cout: { bois: 3, pierre: 5 } }
  ];

  // ---------- Hasard fixe (variations du dessin) ----------
  function hash(x, y, k) {
    var h = (GRAINE ^ (x * 374761393) ^ (y * 668265263) ^ ((k || 0) * 2147483647)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // ---------- Le monde, écran par écran (3.55) ----------
  // Chaque écran est rangé à ses coordonnées « ex,ey », qui peuvent sortir du cœur (même négatives) :
  // c'est là que viendront s'accrocher les terres générées. Le cœur (`ECRANS`) y est recopié au chargement.
  var MONDE = {}, BORNES = null;
  function cleE(ex, ey) { return ex + ',' + ey; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function ajouterEcran(ex, ey, E) { MONDE[cleE(ex, ey)] = E; BORNES = null; return E; }
  function retirerEcran(ex, ey) { delete MONDE[cleE(ex, ey)]; BORNES = null; }
  ECRANS.forEach((ligne, ey) => ligne.forEach((E, ex) => { if (E) ajouterEcran(ex, ey, E); }));
  function ecranA(ex, ey) { return MONDE[cleE(ex, ey)] || null; }
  // Tous les écrans : [{ ex, ey, E }]
  function ecrans() { return Object.keys(MONDE).map(k => { var c = k.split(',').map(Number); return { ex: c[0], ey: c[1], E: MONDE[k] }; }); }
  // Le rectangle qui contient tout le monde, en écrans (ex0..ex1 compris) et en cases (x0..x1 exclu)
  function bornes() {
    if (BORNES) return BORNES;
    var b = { ex0: Infinity, ey0: Infinity, ex1: -Infinity, ey1: -Infinity };
    ecrans().forEach(c => { b.ex0 = Math.min(b.ex0, c.ex); b.ey0 = Math.min(b.ey0, c.ey); b.ex1 = Math.max(b.ex1, c.ex); b.ey1 = Math.max(b.ey1, c.ey); });
    b.x0 = b.ex0 * W; b.y0 = b.ey0 * H; b.x1 = (b.ex1 + 1) * W; b.y1 = (b.ey1 + 1) * H;
    return BORNES = b;
  }

  // ---------- Lecture de la carte ----------
  function tuile(x, y) {
    var E = MONDE[cleE(Math.floor(x / W), Math.floor(y / H))];
    return E ? E.l[mod(y, H)][mod(x, W)] : null;   // pas d'écran à cet endroit (hors du monde)
  }
  function ecranDe(x, y) { return { ex: Math.floor(x / W), ey: Math.floor(y / H) }; }
  function ecran(x, y) { var c = ecranDe(x, y); return ecranA(c.ex, c.ey); }
  // Un habitant qui ne se promène pas (5.08) : le hameau, Pipa, le Yéti… et chacun à sa place de départ s'il n'a pas d'horaire
  function habitantFixeEn(x, y) {
    for (var id in HABITANTS) { var h = HABITANTS[id]; if (!HORAIRES[id] && !h.flane && h.x === x && h.y === y && !h.etal) return id; }
    return null;
  }
  function habitantEn(x, y) {
    for (var id in HABITANTS) { var h = HABITANTS[id]; if (h.x === x && h.y === y && !h.etal) return id; }
    return null;
  }
  function ouvert(e, x, y) { return !!(e.ouverts && e.ouverts[x + ',' + y]); }
  function passerelleOk(e) { return !!(e.quetes && e.quetes.passerelle && e.quetes.passerelle.etat === 'finie'); }
  function colOuvert(e) { return !!(e.quetes && e.quetes.yeti && e.quetes.yeti.etat === 'finie'); }
  // Une zone fermée par un passage : le marais (passerelle), la montagne (le col du Yéti)
  function zoneOuverte(e, E) { return !E || !E.zone || (E.zone === 'marais' ? passerelleOk(e) : E.zone === 'montagne' ? colOuvert(e) : true); }
  // Une case où l'on peut marcher (obstacle déjà ouvert compris)
  function libre(e, x, y) {
    var t = tuile(x, y);
    if (t === null) return false;
    if (habitantEn(x, y)) return false;
    if (t === 'P') return passerelleOk(e);
    if (t === 'G') return colOuvert(e);
    if (OBSTACLES[t]) return ouvert(e, x, y);
    return !!MARCHE[t];
  }

  // ---------- État d'un joueur ----------
  function nouvelEtat() {
    var p = g(1, 1, 2, 3);
    var e = { v: 1, x: p.x, y: p.y, dir: 'b', brume: {}, ouverts: {}, pris: {}, quetes: {}, coffre: false, coffreM: false, cle: false, pas: 0,
              sac: ORDRE_RES.reduce((o, k) => { o[k] = 0; return o; }, {}), recolte: { j: '', pris: {} }, outils: {}, besace: {}, terres: { s: saisonDe(), ouv: {}, feux: {}, tour: false, carto: false, troc: { j: '', n: 0 }, rum: 0, failles: {} },
              rumeurs: { w: semaineDe(), ok: {} }, carnet: { saisons: [], total: 0 }, sanct: { w: semaineDe(), ok: false },
              fj: { j: '', l: [], ok: {} }, reliquaire: [], pot: { c: CARRES.map(() => null), pan: {}, cmd: { j: '', ok: {} } } };
    reveler(e);
    return e;
  }
  // Une sauvegarde vient du téléphone (ou d'un fichier) : on la vérifie
  function charger(s) {
    var e = nouvelEtat();
    if (!s || typeof s !== 'object' || s.v !== 1) { majFaillesJour(e); return e; }
    ['ouverts', 'pris'].forEach(k => { if (s[k] && typeof s[k] === 'object') e[k] = Object.assign({}, s[k]); });
    if (s.quetes && typeof s.quetes === 'object') Object.keys(QUETES).forEach(id => { if (s.quetes[id] && typeof s.quetes[id] === 'object') e.quetes[id] = Object.assign({}, s.quetes[id]); });
    e.dir = ['h', 'b', 'g', 'd'].indexOf(s.dir) >= 0 ? s.dir : 'b';
    if (s.brume && typeof s.brume === 'object') Object.keys(s.brume).forEach(k => {
      if (/^-?\d+,-?\d+$/.test(k) && typeof s.brume[k] === 'string' && /^[0-9a-f]{1,25}$/.test(s.brume[k])) e.brume[k] = s.brume[k];
    });
    else if (typeof s.vu === 'string' && /^[0-9a-f]*$/.test(s.vu)) depuisVu(e, s.vu, s.lv | 0 || 33);   // sauvegarde d'avant 3.55 (une seule bande)
    // Les Terres de la saison (3.57) : ce qu'on y a ouvert ne vaut que pour sa saison
    if (s.terres && typeof s.terres === 'object' && typeof s.terres.s === 'number') {
      e.terres.s = s.terres.s;
      Object.keys(s.terres.ouv || {}).forEach(k => { if (/^-?\d+,-?\d+$/.test(k)) e.terres.ouv[k] = 1; });
      Object.keys(s.terres.feux || {}).forEach(k => { if (/^f\d$/.test(k)) e.terres.feux[k] = 1; });
      e.terres.tour = !!s.terres.tour; e.terres.carto = !!s.terres.carto; e.terres.rum = Math.max(0, s.terres.rum | 0);
      Object.keys(s.terres.failles || {}).forEach(k => { if (/^[01]$/.test(k)) e.terres.failles[k] = 1; });
      if (s.terres.troc && typeof s.terres.troc.j === 'string') e.terres.troc = { j: s.terres.troc.j, n: Math.max(0, s.terres.troc.n | 0) };
    } else e.terres.s = null;   // sauvegarde d'avant 3.57 : rien dans les Terres
    var au = ecran(s.x | 0, s.y | 0), audela = au && au.zone && au.zone !== 'terres' && mod(s.x | 0, W) > 0;   // au-delà de la passerelle ou du col
    if (libre(e, s.x | 0, s.y | 0) && (!audela || zoneOuverte(e, au))) { e.x = s.x | 0; e.y = s.y | 0; }
    // Le carnet de voyage et les rumeurs de la semaine (3.59)
    if (s.carnet && typeof s.carnet === 'object') {
      e.carnet.total = Math.max(0, s.carnet.total | 0);
      if (Array.isArray(s.carnet.saisons)) e.carnet.saisons = s.carnet.saisons.filter(a => a && typeof a === 'object' && typeof a.n === 'number').slice(-12)
        .map(a => ({ n: a.n | 0, ecrans: a.ecrans | 0, feux: a.feux | 0, coffres: a.coffres | 0, rum: a.rum | 0, tour: !!a.tour, carto: !!a.carto, failles: a.failles | 0 }));
    }
    if (s.sanct && typeof s.sanct === 'object' && s.sanct.w === semaineDe()) e.sanct.ok = !!s.sanct.ok;   // le boss de la semaine (3.71)
    if (s.rumeurs && typeof s.rumeurs === 'object' && s.rumeurs.w === semaineDe()) Object.keys(s.rumeurs.ok || {}).forEach(k => { if (/^[0-2]$/.test(k)) e.rumeurs.ok[k] = 1; });
    if (e.terres.s !== saisonDe() && changerSaison(e)) e.nouvelleSaison = true;   // la page l'annonce (et l'efface)
    e.coffre = !!s.coffre; e.coffreM = !!s.coffreM; e.cle = !!s.cle; e.pas = s.pas | 0;
    if (s.sac && typeof s.sac === 'object') ORDRE_RES.forEach(r => { e.sac[r] = Math.max(0, Math.min(SAC_MAX, s.sac[r] | 0)); });
    if (s.recolte && typeof s.recolte === 'object' && typeof s.recolte.j === 'string') {
      e.recolte.j = s.recolte.j;
      Object.keys(s.recolte.pris || {}).forEach(id => { if (points().some(r => r.id === id)) e.recolte.pris[id] = 1; });
    }
    if (s.outils && typeof s.outils === 'object') Object.keys(OUTILS).forEach(o => { if (s.outils[o]) e.outils[o] = 1; });
    // Les trouvailles du compagnon (5.07) : seulement celles de la saison en cours
    if (s.trouv && typeof s.trouv === 'object' && s.trouv.k === saisonCal().k && Array.isArray(s.trouv.vus)) {
      var ids = TROUVAILLES[saisonCal().s].map(o => o.id);
      e.trouv = { k: s.trouv.k, vus: s.trouv.vus.filter((id, i, l) => ids.indexOf(id) >= 0 && l.indexOf(id) === i), j: typeof s.trouv.j === 'string' ? s.trouv.j : '', n: Math.max(0, Math.min(TROUV_JOUR, s.trouv.n | 0)) };
    }
    if (s.pot && typeof s.pot === 'object') chargerPotager(e, s.pot);   // le potager et les commandes du jour (5.08)
    // Les failles du jour et le reliquaire (4.53)
    if (s.fj && typeof s.fj === 'object' && typeof s.fj.j === 'string' && Array.isArray(s.fj.l)) {
      e.fj.j = s.fj.j;
      e.fj.l = s.fj.l.filter(F => F && typeof F === 'object' && (F.k === 0 || F.k === 1) && LIEUX_FAILLE[F.etage] && LIEUX_FAILLE[F.etage].some(L => L.id === F.lieu) && tuile(F.x | 0, F.y | 0) !== null)
        .slice(0, NB_FAILLES_JOUR).map(F => failleJour(F.k, F.etage, F.lieu, F.x | 0, F.y | 0, e.fj.j));
      Object.keys(s.fj.ok || {}).forEach(k => { if (/^[01]$/.test(k)) e.fj.ok[k] = 1; });
    }
    if (Array.isArray(s.reliquaire)) e.reliquaire = s.reliquaire.filter(id => DJ_D.RELIQUES[id]).slice(0, RELIQUAIRE_MAX);
    if (s.besace && typeof s.besace === 'object') {
      var n = 0;
      Object.keys(FIOLES).forEach(f => { var k = Math.max(0, Math.min(BESACE_MAX - n, s.besace[f] | 0)); if (k) { e.besace[f] = k; n += k; } });
    }
    reveler(e);
    majFaillesJour(e);
    return e;
  }

  // ---------- Brouillard : un paquet de bits par écran (3.55), en hexadécimal ----------
  // e.brume = { 'ex,ey': 25 signes } (11 × 9 = 99 cases). Un écran jamais vu n'a pas d'entrée : le monde peut grandir sans fin.
  var NB = Math.ceil(W * H / 4);
  // Lecture rapide : `b` garde les écrans déjà décodés (on le passe d'un appel à l'autre pendant un dessin)
  function bits(e) { return { e: e, m: {} }; }
  function paquet(b, k, creer) {
    if (b.m[k]) return b.m[k];
    var s = b.e.brume[k];
    if (!s && !creer) return null;
    var t = new Uint8Array(NB);
    for (var i = 0; s && i < NB && i < s.length; i++) t[i] = parseInt(s[i], 16) || 0;
    return b.m[k] = t;
  }
  function ecrirePaquet(b, k) { b.e.brume[k] = Array.from(b.m[k], v => v.toString(16)).join(''); }
  function estVu(e, x, y, b) {
    b = b || bits(e);
    var t = paquet(b, cleE(Math.floor(x / W), Math.floor(y / H)));
    if (!t) return false;
    var i = mod(y, H) * W + mod(x, W);
    return !!(t[i >> 2] & (1 << (i & 3)));
  }
  // Dévoile une case (seulement si elle fait partie du monde) ; vrai si elle était encore cachée
  function voir(b, x, y, aEcrire) {
    if (tuile(x, y) === null) return false;
    var k = cleE(Math.floor(x / W), Math.floor(y / H)), t = paquet(b, k, true), i = mod(y, H) * W + mod(x, W);
    if (t[i >> 2] & (1 << (i & 3))) return false;
    t[i >> 2] |= 1 << (i & 3); aEcrire[k] = 1;
    return true;
  }
  // L'ancien brouillard (une bande de `larg` cases sur toute la carte, avant 3.55) rangé écran par écran
  function depuisVu(e, vu, larg) {
    var b = bits(e), aEcrire = {}, n = vu.length * 4;
    for (var i = 0; i < n; i++) {
      if (!((parseInt(vu[i >> 2], 16) || 0) & (1 << (i & 3)))) continue;
      voir(b, i % larg, Math.floor(i / larg), aEcrire);
    }
    Object.keys(aEcrire).forEach(k => ecrirePaquet(b, k));
  }
  function reveler(e) {
    var b = bits(e), r = Math.ceil(VISION), aEcrire = {};
    for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      if (Math.hypot(dx, dy) > VISION) continue;
      voir(b, e.x + dx, e.y + dy, aEcrire);
    }
    Object.keys(aEcrire).forEach(k => ecrirePaquet(b, k));
    return Object.keys(aEcrire).length > 0;
  }
  // Dévoile tout un rectangle de cases (le belvédère)
  function devoiler(e, x0, y0, x1, y1) {
    var b = bits(e), aEcrire = {}, n = 0;
    for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) if (voir(b, x, y, aEcrire)) n++;
    Object.keys(aEcrire).forEach(k => ecrirePaquet(b, k));
    return n;
  }
  // La part explorée : le cœur du monde (les terres générées ne comptent pas, elles changent)
  function partVue(e) {
    var b = bits(e), n = 0, t = 0;
    for (var y = 0; y < HAUT; y++) for (var x = 0; x < LARG; x++) { if (tuile(x, y) === null) continue; t++; if (estVu(e, x, y, b)) n++; }
    return n / t;
  }

  // ---------- Quêtes ----------
  function etatQuete(e, id) { var q = e.quetes[id]; return q ? q.etat : 'dispo'; }
  function champignonVisible(e, c) { return etatQuete(e, 'herbes') === 'cours' && !e.pris[c.id]; }
  function lucioleVisible(e, c) { return etatQuete(e, 'lucioles') === 'cours' && !e.pris[c.id]; }
  function jumellesVisibles(e) { return etatQuete(e, 'jumelles') === 'cours' && !e.pris.ju; }
  // Une quête qu'on peut déjà prendre (certaines viennent après une autre)
  function prenable(e, id) { var Q = QUETES[id]; return !!Q && etatQuete(e, id) === 'dispo' && (!Q.apres || etatQuete(e, Q.apres) === 'finie'); }
  // ctx.bossTotal : nombre de boss du Donjon vaincus jusqu'ici (donjon-stats.boss)
  function verifier(e, ctx) {
    var q = e.quetes, change = false;
    if (q.herbes && q.herbes.etat === 'cours' && (q.herbes.n | 0) >= QUETES.herbes.but) { q.herbes.etat = 'rendre'; change = true; }
    if (q.cle && q.cle.etat === 'cours' && e.cle) { q.cle.etat = 'rendre'; change = true; }
    if (q.gardien && q.gardien.etat === 'cours' && ctx && (ctx.bossTotal | 0) > (q.gardien.boss | 0)) { q.gardien.etat = 'rendre'; change = true; }
    if (q.lucioles && q.lucioles.etat === 'cours' && (q.lucioles.n | 0) >= QUETES.lucioles.but) { q.lucioles.etat = 'rendre'; change = true; }
    ['atelier', 'passerelle'].forEach(id => {
      if (!q[id] || (q[id].etat !== 'cours' && q[id].etat !== 'rendre')) return;
      var voulu = assezPour(e, QUETES[id].but) ? 'rendre' : 'cours';
      if (q[id].etat !== voulu) { q[id].etat = voulu; change = true; }
    });
    return change;
  }
  function accepter(e, id, ctx) {
    if (!prenable(e, id)) return false;
    var q = { etat: 'cours', t: Date.now() };
    if (id === 'herbes' || id === 'lucioles') q.n = 0;
    if (id === 'lettre') q.etape = 'porter';
    if (id === 'gardien') q.boss = ctx && ctx.bossTotal | 0;
    e.quetes[id] = q;
    verifier(e, ctx);
    return true;
  }
  function rendre(e, id) {
    if (etatQuete(e, id) !== 'rendre') return null;
    if (id === 'atelier' || id === 'passerelle') payer(e, QUETES[id].but);
    e.quetes[id].etat = 'finie'; e.quetes[id].fin = Date.now();
    return Object.assign({ quete: id }, QUETES[id].recompense);
  }
  // Quête dont un habitant attend quelque chose : « ! » (à prendre) ou « ? » (à rendre) au-dessus de sa tête
  function marque(e, qui, ctx) {
    var m = '';
    Object.keys(QUETES).forEach(id => {
      var Q = QUETES[id], s = etatQuete(e, id);
      if (Q.qui === qui && s === 'rendre') m = '?';
      else if (Q.qui === qui && prenable(e, id) && !m) m = '!';
    });
    if (qui === 'tortue' && e.quetes.lettre && e.quetes.lettre.etat === 'cours' && e.quetes.lettre.etape === 'porter') m = '?';
    if (qui === 'yeti' && etatQuete(e, 'yeti') === 'cours') m = '!';   // il attend sa revanche
    if (qui === 'bubo' && e.quetes.lettre && e.quetes.lettre.etape === 'reponse' && e.quetes.lettre.etat === 'rendre') m = '?';
    var C = !m && e.pot && commandeDe(e, qui);
    if (C && !C.faite && C.possible) m = '?';   // une commande du jour qu'on peut livrer
    return m;
  }
  // Quête à suivre : celle qu'on peut rendre d'abord, sinon la plus ancienne en cours
  function queteSuivie(e) {
    var l = ORDRE_QUETES.filter(id => etatQuete(e, id) === 'rendre');
    if (!l.length) l = ORDRE_QUETES.filter(id => etatQuete(e, id) === 'cours').sort((a, b) => e.quetes[a].t - e.quetes[b].t);
    return l[0] || null;
  }
  // Ce qu'il reste à faire, en une ligne
  function consigne(e, id) {
    var q = e.quetes[id], s = etatQuete(e, id);
    if (s === 'rendre') return id === 'gardien' ? 'Retourne au tableau de quêtes' : 'Retourne voir ' + HABITANTS[QUETES[id].qui].nom;
    if (s === 'dispo' && !prenable(e, id)) return 'Après « ' + QUETES[QUETES[id].apres].nom + ' »';
    if (s !== 'cours') return QUETES[id].resume;
    if (id === 'herbes') return 'Champignons : ' + (q.n | 0) + ' / ' + QUETES.herbes.but;
    if (id === 'lettre') return 'Porte la lettre à Papi Tortue (nord-est)';
    if (id === 'cle') return 'Cherche la clé dans le bosquet (sud-est)';
    if (id === 'gardien') return 'Bats le boss du 1er étage du Donjon (accueil)';
    if (id === 'atelier') return 'Pour Bruno : bois ' + Math.min(3, e.sac.bois) + '/3, pierres ' + Math.min(3, e.sac.pierre) + '/3';
    if (id === 'passerelle') return 'Pour la passerelle : bois ' + Math.min(8, e.sac.bois) + '/8, pierres ' + Math.min(4, e.sac.pierre) + '/4';
    if (id === 'lucioles') return 'Lucioles : ' + (q.n | 0) + ' / ' + QUETES.lucioles.but;
    if (id === 'yeti') return 'Bats le Yéti au Cieljo, au col';
    if (id === 'jumelles') return 'Cherche les jumelles au sommet';
    return '';
  }
  // Où aller pour la quête suivie (une case), pour la flèche sur la carte
  function cible(e, id, ctx) {
    if (!id) return null;
    var s = etatQuete(e, id), q = e.quetes[id];
    if (s === 'rendre') return id === 'gardien' ? g(1, 1, 9, 1) : HABITANTS[QUETES[id].qui];
    if (id === 'lettre') return HABITANTS.tortue;
    if (id === 'cle') return ctx && !ctx.pouvoir ? g(0, 2, 4, 3) : g(2, 2, 7, 5);
    if (id === 'gardien') return g(1, 0, 5, 1);
    if (id === 'atelier' || id === 'passerelle') {
      var but = QUETES[id].but, res = e.sac.bois < but.bois ? 'bois' : 'pierre', jour = (ctx && ctx.jour) || jourDe();
      var p = RECOLTE.filter(k => k.res === res && !k.filon && !prisAujourdhui(e, k, jour) && pointOuvert(e, k)).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
      return p || HABITANTS.bruno;
    }
    if (id === 'herbes') {
      var c = CHAMPIGNONS.filter(k => !e.pris[k.id]).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
      return c || null;
    }
    if (id === 'lucioles') return LUCIOLES.filter(k => !e.pris[k.id]).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0] || null;
    if (id === 'yeti') return HABITANTS.yeti;
    if (id === 'jumelles') return JUMELLES;
    return null;
  }

  // ---------- Un pas dans une direction ----------
  // ctx = { pouvoir: 'ronces' | 'force' | 'bond' | 'flair' | null, bossTotal }
  // Renvoie ce qui s'est passé : { bouge, ecran (on a changé d'écran), ramasse, parler, action, obstacle, ouvre, bord }
  var DIRS = { h: [0, -1], b: [0, 1], g: [-1, 0], d: [1, 0] };
  function pas(e, d, ctx) {
    var v = DIRS[d]; if (!v) return {};
    e.dir = d;
    var nx = e.x + v[0], ny = e.y + v[1], t = tuile(nx, ny), k = nx + ',' + ny;
    if (t === null) return { bord: true };
    var hab = habitantEn(nx, ny);
    if (hab) return { parler: hab };
    if (ACTIONS[k]) return { action: ACTIONS[k].id, x: nx, y: ny, p: ACTIONS[k].p };
    if (t === 'O') return { action: dansTerres(nx, ny) ? 'arche' : 'porte', x: nx, y: ny };
    if (t === 'Z') return { action: 'coffreT', x: nx, y: ny };
    if (t === 'f') return { action: 'feu', x: nx, y: ny };
    if (t === 'W') return { action: 'tour', x: nx, y: ny };
    if (t === 'Y') return { action: 'faille', x: nx, y: ny };
    if (t === 'X') return { action: 'expedition', x: nx, y: ny };
    if (t === 'N') return { action: 'sanctuaire', x: nx, y: ny };
    if (TERRES.actions[k]) return { action: TERRES.actions[k].id, x: nx, y: ny, p: TERRES.actions[k].n };
    if (t === 'P' && !passerelleOk(e)) return { action: 'passerelle', x: nx, y: ny };
    if (t === 'G' && !colOuvert(e)) return { action: 'yeti', x: nx, y: ny };
    if (OBSTACLES[t] && !ouvert(e, nx, ny)) {
      var besoin = OBSTACLES[t];
      if (ctx && ctx.pouvoir === besoin) { e.ouverts[k] = 1; return { ouvre: besoin, x: nx, y: ny }; }
      return { obstacle: besoin, x: nx, y: ny };
    }
    if (!libre(e, nx, ny)) return { mur: t };
    var avant = ecranDe(e.x, e.y);
    e.x = nx; e.y = ny; e.pas++;
    var r = { bouge: true, decouvre: reveler(e) };
    if (majFaillesJour(e)) r.nouvellesFailles = true;
    var fjr = failleJourEn(e, nx, ny);
    if (fjr && !failleJourFermee(e, fjr)) r.failleJour = fjr;
    var apres = ecranDe(e.x, e.y);
    if (avant.ex !== apres.ex || avant.ey !== apres.ey) r.ecran = true;
    var c = CHAMPIGNONS.find(c => c.x === nx && c.y === ny && champignonVisible(e, c));
    if (c) {
      e.pris[c.id] = 1; e.quetes.herbes.n = (e.quetes.herbes.n | 0) + 1;
      r.ramasse = 'champignon'; r.n = e.quetes.herbes.n;
      verifier(e, ctx);
    }
    if (JUMELLES.x === nx && JUMELLES.y === ny && jumellesVisibles(e)) {
      e.pris.ju = 1; e.quetes.jumelles.etat = 'rendre';
      r.ramasse = 'jumelles';
    }
    var lu = LUCIOLES.find(c => c.x === nx && c.y === ny && lucioleVisible(e, c));
    if (lu) {
      e.pris[lu.id] = 1; e.quetes.lucioles.n = (e.quetes.lucioles.n | 0) + 1;
      r.ramasse = 'luciole'; r.n = e.quetes.lucioles.n;
      verifier(e, ctx);
    }
    var pt = pointEn(nx, ny);
    if (pt) Object.assign(r, recolter(e, pt, ctx));
    if (dansTerres(nx, ny)) { var ru = trouverRumeur(e, nx, ny); if (ru) r.rumeur = ru; }
    return r;
  }

  // ---------- Conversations ----------
  // Renvoie { qui, texte, boutons: [{ t, a, principal }] } ; a = action passée à agir()
  function parler(e, qui, ctx) {
    var d = parlerQuete(e, qui, ctx);
    if (!d) return d;
    var o = occupation(qui, ctx && ctx.heure);
    if (o) d.occupe = HABITANTS[qui].nom + ' ' + o + '.';
    var C = commandeDe(e, qui);
    if (C && !C.faite) {
      d.commande = C;
      if (C.possible) d.boutons = [{ t: '🧺 Donner ' + C.texteCourt, a: 'commande:' + C.k, principal: true }].concat(d.boutons.map(b => Object.assign({}, b, { principal: false })));
    }
    return d;
  }
  function parlerQuete(e, qui, ctx) {
    var pt = parlerTerres(e, qui); if (pt) return pt;
    var H = HABITANTS[qui], q = e.quetes, s, nom = ctx && ctx.nom;
    var tu = nom ? nom : 'ton compagnon';
    var plusTard = { t: 'Plus tard', a: 'fermer' }, ok = { t: 'Au revoir !', a: 'fermer' };
    if (qui === 'sauge') {
      s = etatQuete(e, 'herbes');
      if (s === 'dispo') return { qui: qui, texte: 'Bonjour, mon petit ! Je prépare ma fameuse soupe aux champignons, mais mes vieilles pattes ne vont plus jusqu\'aux bois. Tu m\'en rapporterais 5 ? On en trouve un peu partout dans la forêt, autour du village.',
                                  boutons: [{ t: '🍄 J\'y vais !', a: 'accepter:herbes', principal: true }, plusTard] };
      if (s === 'cours') return { qui: qui, texte: 'Alors, ces champignons ? Il m\'en faut encore ' + (QUETES.herbes.but - (q.herbes.n | 0)) + '. Regarde au pied des arbres, dans tous les bois autour du village.', boutons: [ok] };
      if (s === 'rendre') return { qui: qui, texte: 'Oh ! Cinq beaux champignons, et ils sentent si bon… Merci, mon petit. Tiens, pour ta peine.',
                                   boutons: [{ t: '🍄 Donner les champignons', a: 'rendre:herbes', principal: true }] };
      return { qui: qui, texte: 'La soupe mijote ! Reviens la goûter quand tu veux. ' + (nom ? nom + ' aussi, bien sûr.' : ''), boutons: [ok] };
    }
    if (qui === 'bubo') {
      s = etatQuete(e, 'lettre');
      if (s === 'dispo') return { qui: qui, texte: 'Hou hou ! Bienvenue dans la Vallée. Dis-moi, tu as l\'air d\'aimer marcher : pourrais-tu porter cette lettre à Papi Tortue, l\'ermite ? Il vit au nord-est, au bout de la forêt.',
                                  boutons: [{ t: '✉️ Prendre la lettre', a: 'accepter:lettre', principal: true }, plusTard] };
      if (s === 'cours') return { qui: qui, texte: 'Papi Tortue vit au nord-est. Sors du village par le haut, puis prends à droite. Il ne va pas bien vite, tu le trouveras devant sa cabane !', boutons: [ok] };
      if (s === 'rendre') return { qui: qui, texte: 'Une réponse de Papi Tortue ? Il ne m\'écrit jamais ! Voyons… « Viens donc boire une tisane, vieux hibou. » Hou hou hou ! Merci ! Tiens, prends cette lanterne : elle éclairera la maison de ' + tu + '.',
                                   boutons: [{ t: '🏮 Merci !', a: 'rendre:lettre', principal: true }] };
      return { qui: qui, texte: 'Grâce à toi, je vais rendre visite à Papi Tortue. Ça faisait des années ! Hou hou.', boutons: [ok] };
    }
    if (qui === 'tortue') {
      if (q.lettre && q.lettre.etat === 'cours' && q.lettre.etape === 'porter')
        return { qui: qui, texte: 'Une lettre ? Pour moi ? … Ce vieux Bubo ! Attends, je lui réponds… (il écrit très, très lentement) … Voilà. Porte-lui ma réponse, veux-tu ?',
                 boutons: [{ t: '✉️ Prendre la réponse', a: 'reponse', principal: true }] };
      if (etatQuete(e, 'cle') === 'cours' && !e.cle)
        return { qui: qui, texte: ctx && ctx.pouvoir ? 'La clé de Bruno ? Les écureuils m\'ont parlé d\'un coffre au fond du bosquet, au sud-est. Ronces, rochers, trous… seul un compagnon sait passer par là. Fonce dans l\'obstacle qui va avec ton pouvoir !'
                                                     : 'La clé de Bruno ? Les écureuils cachent tout ce qui brille dans le creux du vieux chêne, au sud-ouest. Va voir !', boutons: [ok] };
      return { qui: qui, texte: [
        'Bonjour, petit. Ici, on prend le temps. Écoute le vent dans les sapins…',
        'On dit qu\'un coffre dort au fond du bosquet, au sud-est. Seul un compagnon sait l\'ouvrir.',
        'Quand j\'étais jeune, la crypte n\'avait qu\'un étage. Enfin… je crois.',
        'Au bout du bosquet commence le marais. Brumeux, mais si joli quand les lucioles s\'allument.',
        'Derrière ma cabane, le chemin monte au col. Le Yéti y garde le passage… il adore les cartes, ce grand sentimental.'][e.pas % 5], boutons: [ok] };
    }
    if (qui === 'bruno') {
      s = etatQuete(e, 'cle');
      var sa = etatQuete(e, 'atelier'), sp = etatQuete(e, 'passerelle');
      var manque = but => [e.sac.bois < but.bois ? (but.bois - e.sac.bois) + ' bois' : '', e.sac.pierre < but.pierre ? (but.pierre - e.sac.pierre) + ' pierre' + (but.pierre - e.sac.pierre > 1 ? 's' : '') : ''].filter(Boolean).join(' et ');
      // D'abord ce qu'on lui rapporte, puis ce qu'il demande, puis où l'on en est
      if (s === 'rendre') return { qui: qui, texte: 'Ma clé ! Grrr… de joie ! Je vais pouvoir rallumer la forge.' + (sa === 'finie' ? ' Reviens m\'y voir : je te forgerai des outils.' : '') + ' Voilà pour toi.', boutons: [{ t: '🔑 Rendre la clé', a: 'rendre:cle', principal: true }] };
      if (sa === 'rendre') return { qui: qui, texte: 'Trois bûches, trois pierres… Parfait ! Grrr, voilà du solide. Je t\'ai remis en état le vieil établi, devant ta maison : tu pourras y fabriquer de la déco. Et Mme Sauge t\'apprendra ses fioles, j\'en suis sûr.',
                                   boutons: [{ t: '🪵 Donner le bois et les pierres', a: 'rendre:atelier', principal: true }] };
      if (sp === 'rendre') return { qui: qui, texte: 'Huit bûches, quatre pierres… Grrr, du costaud ! Je file au marais avec mon marteau. (Bang ! Bang ! Bang !) Voilà : la passerelle tiendrait sous un ours. Rainette t\'attend de l\'autre côté.',
                                    boutons: [{ t: '🛶 Donner le bois et les pierres', a: 'rendre:passerelle', principal: true }] };
      if (sa === 'dispo') return { qui: qui, texte: 'Grrr… Bonjour. Tu vois le vieil établi devant ta maison ? Il ne tient plus debout. Rapporte-moi 3 bois et 3 pierres, je te le répare. Du bois mort dans les forêts, des pierres près du ruisseau et de la crypte. Tout repousse chaque jour !',
                                   boutons: [{ t: '🪵 Je m\'en occupe', a: 'accepter:atelier', principal: true }, plusTard] };
      if (s === 'dispo') return { qui: qui, texte: 'Grrr… Bonjour. J\'ai perdu la clé de mon atelier en cueillant des mûres dans le bosquet, au sud-est. Depuis, les ronces et les rochers ont tout recouvert… ' + (ctx && ctx.pouvoir ? 'Ton compagnon saurait passer, lui ?' : 'Tu veux bien chercher ?'),
                                  boutons: [{ t: '🔑 Je la cherche', a: 'accepter:cle', principal: true }, plusTard] };
      if (prenable(e, 'passerelle')) return { qui: qui, texte: 'Grrr… Tu as vu la vieille passerelle du marais, au bout du bosquet ? L\'orage l\'a mise en miettes, et Rainette, la passeuse, est coincée de l\'autre côté. Rapporte-moi 8 bois et 4 pierres, et je te la remets d\'aplomb.',
                                              boutons: [{ t: '🛶 Je rapporte tout ça', a: 'accepter:passerelle', principal: true }, plusTard] };
      if (s === 'cours') return { qui: qui, texte: ctx && ctx.pouvoir ? 'Le bosquet est au sud-est du village. Pour passer un obstacle, fonce dedans : ' + tu + ' s\'en sert de son pouvoir (' + POUVOIRS[ctx.pouvoir].ico + ' ' + POUVOIRS[ctx.pouvoir].nom + ').'
                                                         : 'Papi Tortue sait tout ce qui se passe dans la forêt. Demande-lui !', boutons: [ok] };
      if (sa === 'cours') return { qui: qui, texte: 'Il me faut encore ' + manque(QUETES.atelier.but) + ' pour l\'établi. Fonce dans le bois mort et les cailloux pour les ramasser.', boutons: [ok] };
      if (sp === 'cours') return { qui: qui, texte: 'Pour la passerelle, il me faut encore ' + manque(QUETES.passerelle.but) + '. Ton sac en garde ' + SAC_MAX + ' de chaque, et tout repousse demain si tu manques de bois.', boutons: [ok] };
      return { qui: qui, texte: 'Ding ! Dong ! La forge tourne à nouveau. Fonce dans l\'enclume si tu veux un outil, l\'ami !', boutons: [ok] };
    }
    if (qui === 'yeti') {
      s = etatQuete(e, 'yeti');
      if (s === 'dispo') return { qui: qui, texte: 'GRRROUH ! Halte, petit voyageur. Ce col est à moi. Qui veut passer doit me battre au Cieljo : une seule manche, le plus petit total gagne. Tu oses ?',
                                  boutons: [{ t: '❄️ Relever le défi', a: 'defi:yeti', principal: true }, plusTard] };
      if (s === 'cours') return { qui: qui, texte: 'Encore toi ? Hou hou ! J\'adore les revanches. Une manche, comme la dernière fois ?',
                                  boutons: [{ t: '❄️ Revanche !', a: 'defi:yeti', principal: true }, plusTard] };
      return { qui: qui, texte: [
        'Le col est à toi, champion. Mais un jour, je veux ma revanche !',
        'Tu sais pourquoi je garde ce col ? Pour avoir de la visite. Personne ne monte jamais jouer aux cartes…',
        'Brrr… non, je n\'ai pas froid. C\'est mon rire.'][e.pas % 3], boutons: [ok] };
    }
    if (qui === 'gaspard') {
      s = etatQuete(e, 'jumelles');
      if (s === 'dispo') return { qui: qui, texte: 'Bêêh, bonjour ! Gaspard, guide de montagne. Tu as battu le Yéti ? Chapeau ! Dis, le vent du sommet m\'a arraché mes jumelles hier. Sans elles, le belvédère ne sert à rien. Tu me les retrouves ? Elles sont quelque part dans la neige, là-haut.',
                                  boutons: [{ t: '🔭 Je monte les chercher', a: 'accepter:jumelles', principal: true }, plusTard] };
      if (s === 'cours') return { qui: qui, texte: 'Elles ont dû glisser du côté ouest du sommet, en contrebas du belvédère. Regarde bien dans la neige !', boutons: [ok] };
      if (s === 'rendre') return { qui: qui, texte: 'Mes jumelles ! Bêêh, merci ! Tiens, un edelweiss de mon jardin, pour ta maison. Et garde les jumelles un moment : file au belvédère, la vue est à couper le souffle.',
                                   boutons: [{ t: '🔭 Rendre les jumelles', a: 'rendre:jumelles', principal: true }] };
      return { qui: qui, texte: [
        'Le lac est si clair qu\'on y voit les nuages deux fois.',
        'Mes chèvres connaissent chaque caillou de ces pentes. Moi aussi, presque.',
        'Au belvédère, cherche la crypte : par beau temps, on voit même fumer la forge de Bruno.'][e.pas % 3], boutons: [ok] };
    }
    if (qui === 'rainette') {
      s = etatQuete(e, 'lucioles');
      if (!passerelleOk(e)) {   // on lui parle par-dessus l'eau, depuis la passerelle cassée
        var sp2 = etatQuete(e, 'passerelle');
        return { qui: qui, texte: sp2 === 'rendre' ? 'Coâ ! Tu as tout le bois qu\'il faut ? Vite, porte-le à Bruno, au village !'
          : sp2 === 'cours' ? 'Coâ ! Bruno va la réparer ? Rapporte-lui son bois et ses pierres, je t\'attends de ce côté-ci, promis !'
          : 'Coâ ! Ohé, de l\'autre côté ! Ma passerelle s\'est effondrée pendant l\'orage, et me voilà coincée… Bruno, le forgeron du village, saurait la réparer.' + (etatQuete(e, 'atelier') !== 'finie' ? ' Mais il a d\'abord son vieil établi à remettre debout.' : ''), boutons: [ok] };
      }
      if (s === 'dispo') return { qui: qui, texte: 'Coâ ! Merci, merci ! Je suis Rainette, la passeuse du marais. Dis, ma lanterne s\'est éteinte pendant l\'orage… Sans elle, les voyageurs se perdent dans la brume. Les lucioles des roseaux la rallumeraient ! Tu m\'en attrapes 5 ?',
                                  boutons: [{ t: '✨ J\'y vais !', a: 'accepter:lucioles', principal: true }, plusTard] };
      if (s === 'cours') return { qui: qui, texte: 'Encore ' + (QUETES.lucioles.but - (e.quetes.lucioles.n | 0)) + ' luciole' + (QUETES.lucioles.but - (e.quetes.lucioles.n | 0) > 1 ? 's' : '') + ' ! Elles dansent dans les trois coins du marais : près des roseaux, sur les îlots, et jusqu\'au vieux saule.', boutons: [ok] };
      if (s === 'rendre') return { qui: qui, texte: 'Oh ! Cinq lucioles… Regarde comme elles brillent dans la lanterne ! Tiens, garde ce petit bocal : quelques-unes ont voulu te suivre.' + (nom ? ' Elles éclaireront la maison de ' + nom + '.' : ''),
                                   boutons: [{ t: '✨ Donner les lucioles', a: 'rendre:lucioles', principal: true }] };
      return { qui: qui, texte: [
        'Coâ ! Ma lanterne brille de nouveau. Plus personne ne se perd dans la brume.',
        'Tu as vu le vieux saule, tout à l\'est ? On dit qu\'il pleure parce qu\'il se souvient de tout.',
        'Il y a un coffre sur l\'îlot, au bout du gué de pierres. Personne n\'ose y aller, à cause des grenouilles taquines… dont moi !'][e.pas % 3], boutons: [ok] };
    }
    return { qui: qui, texte: '…', boutons: [ok] };
  }
  // Le tableau de quêtes : l'avis de la garde, et ce qu'il reste à faire
  function tableau(e) {
    var s = etatQuete(e, 'gardien');
    var t = { qui: 'tableau', titre: 'Tableau de quêtes', avis: '', boutons: [] };
    if (s === 'dispo') { t.avis = 'AVIS À LA POPULATION : le gardien du premier étage du Donjon fait trembler la Vallée ! Récompense à qui le vaincra. Signé : la garde.';
                         t.boutons = [{ t: '⚔️ Accepter', a: 'accepter:gardien', principal: true }]; }
    else if (s === 'cours') t.avis = 'Avis de la garde : entre au Donjon des compagnons, depuis l\'accueil, et bats le boss du premier étage.';
    else if (s === 'rendre') { t.avis = 'Victoire ! La garde t\'offre sa bannière du héros, pour la maison.'; t.boutons = [{ t: '🚩 Recevoir la bannière', a: 'rendre:gardien', principal: true }]; }
    else t.avis = 'Le gardien est vaincu. La Vallée te dit merci !';
    t.quetes = ORDRE_QUETES.map(id => ({ id: id, nom: QUETES[id].nom, ico: QUETES[id].ico, etat: etatQuete(e, id), consigne: consigne(e, id),
                                         prendre: etatQuete(e, id) === 'dispo' && !prenable(e, id) ? 'Après « ' + QUETES[QUETES[id].apres].nom + ' »'
                                           : QUETES[id].qui === 'tableau' ? 'Sur le tableau de quêtes, au village' : 'Demande à ' + HABITANTS[QUETES[id].qui].nom + ', ' + HABITANTS[QUETES[id].qui].titre }));
    if (e.pot) t.commandes = commandes(e);   // les commandes du jour (5.08)
    return t;
  }
  // Une action choisie dans une conversation. Renvoie { recompense } quand il y en a une.
  function agir(e, a, ctx) {
    var m = /^(accepter|rendre):(\w+)$/.exec(a || '');
    if (m && m[1] === 'accepter') return { accepte: accepter(e, m[2], ctx), quete: m[2] };
    if (m && m[1] === 'rendre') return { recompense: rendre(e, m[2]) };
    if (a === 'defi:yeti' && !colOuvert(e)) { if (etatQuete(e, 'yeti') === 'dispo') accepter(e, 'yeti', ctx); return { defi: 'yeti' }; }
    var tr = /^troc:(\w+)$/.exec(a || '');
    if (tr) return troquer(e, tr[1]);
    if (a === 'carte') return acheterCarte(e);
    var cm = /^commande:(\d)$/.exec(a || '');
    if (cm) return livrer(e, +cm[1]);
    if (a === 'reponse' && e.quetes.lettre && e.quetes.lettre.etape === 'porter') { e.quetes.lettre.etape = 'reponse'; e.quetes.lettre.etat = 'rendre'; return { reponse: true }; }
    return {};
  }
  // Le défi d'un boss gagné sur la page du jeu (le Yéti, au Cieljo) : la quête est finie, le passage s'ouvre
  function gagnerDefi(e, id) {
    if (id !== 'yeti' || colOuvert(e)) return null;
    e.quetes.yeti = { etat: 'finie', t: (e.quetes.yeti && e.quetes.yeti.t) || Date.now(), fin: Date.now() };
    return Object.assign({ quete: id }, QUETES.yeti.recompense);
  }
  // Le belvédère du sommet : avec les jumelles de Gaspard, on voit la montagne et tout le nord de la Vallée
  function belvedere(e) {
    if (etatQuete(e, 'jumelles') !== 'finie') return { texte: 'Quelle vue… mais tout est si loin. Avec des jumelles, on verrait toute la Vallée. Gaspard en avait, je crois.' };
    var n = devoiler(e, 2 * W, 0, LARG, 2 * H);
    return { panorama: n, texte: n ? 'Tu règles les jumelles de Gaspard… La crypte, le quartier, les alpages, le col : tout le nord de la Vallée se dessine sur ta carte !'
                                   : 'Tu règles les jumelles : le village fume au loin, et les amis bavardent dans le quartier.' };
  }
  // On fonce dans le coffre du bosquet, ou dans le vieux chêne (sans compagnon, la clé y est cachée)
  function fouiller(e, ou, ctx) {
    var sansPouvoir = !(ctx && ctx.pouvoir);
    if (ou === 'coffre') {
      if (e.coffre) return { texte: 'Le coffre est vide. Il ne reste qu\'une odeur de mûres.' };
      e.coffre = true;
      var r = { etoiles: 3, texte: 'Le coffre grince… 3 ⭐ brillent au fond' };
      if (!e.cle) { e.cle = true; r.cle = true; r.texte += ', et une grosse clé en fer forgé !' + (etatQuete(e, 'cle') === 'dispo' ? ' Elle doit appartenir à quelqu\'un du village…' : ''); }
      else r.texte += ' !';
      verifier(e, ctx);
      return r;
    }
    if (ou === 'coffreM') {   // le coffre de l'îlot du marais, au bout du gué de pierres
      if (e.coffreM) return { texte: 'Le coffre est vide. Une grenouille y a laissé un nénuphar.' };
      e.coffreM = true;
      var k = Math.min(SAC_MAX - e.sac.cristal, 2);
      e.sac.cristal += k;
      return { etoiles: 4, cristal: k, texte: 'Le coffre est couvert de mousse… Dedans : 4 ⭐' + (k ? ' et ' + k + (k > 1 ? ' cristaux' : ' cristal') + ' 💎 pour ton sac' : '') + ' !' };
    }
    if (ou === 'chene') {
      if (sansPouvoir && !e.cle && etatQuete(e, 'cle') === 'cours') { e.cle = true; verifier(e, ctx); return { cle: true, texte: 'Dans le creux du vieux chêne, entre des noisettes et un bouton doré : une grosse clé en fer forgé !' }; }
      return { texte: 'Un chêne immense, plus vieux que le village. On dit qu\'il a vu naître la Vallée.' };
    }
    return {};
  }

  // ---------- Le quartier des amis (3.51) ----------
  // La parcelle « naturelle » d'un ami : tirée de son identifiant de personne (Joueur.id), donc la même sur tous les téléphones
  function parcelleDe(j) {
    var h = 2166136261;
    for (var i = 0; i < String(j).length; i++) { h ^= String(j).charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h % NB_PARCELLES;
  }
  // Le quartier défile : est-on dedans ?
  function defile(x, y) { var E = ecran(x, y); return !!(E && E.defile); }
  // voisins = { idDeLaPersonne: { p: parcelle, nom, couleur, cp, vu } }, propre à ce téléphone (`vallee-voisins`, dans la sauvegarde).
  // Un ami connecté qui a un compagnon reçoit une parcelle libre et la garde ; quand tout est pris, l'ami absent depuis le plus longtemps
  // laisse sa place. presents = [{ j, pseudo, couleur, cp, vu }] : les amis connectés (vu absent = maintenant)
  // et, depuis 4.26, ceux du registre des joueurs (vu = dernière fiche publiée), même s'ils ne sont pas connectés.
  function placerVoisins(voisins, presents, t) {
    var v = Object.assign({}, voisins || {}), change = false, ici = {};
    (presents || []).forEach(m => {
      if (!m || !m.j || !m.cp) return;
      ici[m.j] = 1;
      var a = v[m.j];
      if (a) {
        if (a.nom !== m.pseudo || a.couleur !== m.couleur || JSON.stringify(a.cp) !== JSON.stringify(m.cp)) change = true;
        v[m.j] = Object.assign({}, a, { nom: m.pseudo, couleur: m.couleur, cp: m.cp, vu: Math.max(a.vu || 0, m.vu || t) });
        return;
      }
      var prises = {}; Object.keys(v).forEach(j => { prises[v[j].p] = j; });
      // Sa parcelle se tire de son identifiant : la même chez tous les amis (sauf si deux identifiants tombent au même endroit)
      var p = -1, depart = parcelleDe(m.j);
      for (var k = 0; k < NB_PARCELLES; k++) { var q = (depart + k) % NB_PARCELLES; if (!(q in prises)) { p = q; break; } }
      if (p < 0) {   // tout est pris : l'absent le plus ancien déménage
        var vieux = Object.keys(v).filter(j => !ici[j] && !(presents || []).some(x => x && x.j === j)).sort((a, b) => (v[a].vu || 0) - (v[b].vu || 0))[0];
        if (!vieux) return;
        p = v[vieux].p; delete v[vieux];
      }
      v[m.j] = { p: p, nom: m.pseudo, couleur: m.couleur, cp: m.cp, vu: m.vu || t };
      change = true;
    });
    return { voisins: v, change: change };
  }
  // Une sauvegarde de voisins vient du téléphone : on la vérifie
  function nettoyerVoisins(v) {
    var r = {}, prises = {};
    Object.keys(v && typeof v === 'object' ? v : {}).forEach(j => {
      var a = v[j], p = a && a.p | 0;
      if (!a || !/^[a-z0-9]{4,40}$/i.test(j) || p < 0 || p >= NB_PARCELLES || prises[p]) return;
      prises[p] = 1;
      r[j] = { p: p, nom: String(a.nom || '').slice(0, 20), couleur: /^#[0-9a-f]{6}$/i.test(a.couleur) ? a.couleur : '#8d6e63', cp: a.cp && typeof a.cp === 'object' ? a.cp : null, vu: +a.vu || 0 };
    });
    return r;
  }
  // Ce qu'il y a sur chaque parcelle : [{ j, nom, couleur, cp, present }] ou null (libre)
  function parcelles(voisins, presentsJ) {
    var l = []; for (var k = 0; k < NB_PARCELLES; k++) l.push(null);
    Object.keys(voisins || {}).forEach(j => { var a = voisins[j]; if (a.p >= 0 && a.p < NB_PARCELLES) l[a.p] = { j: j, nom: a.nom, couleur: a.couleur, cp: a.cp, vu: a.vu || 0, present: !!(presentsJ && presentsJ[j]) }; });
    return l;
  }

  // ---------- Récolte ----------
  // Le jour (heure du téléphone) : les points repoussent au changement de jour
  function jourDe(t) {
    var d = new Date(t || Date.now());
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  // Tous les points de récolte : ceux de la Vallée, et ceux des Terres de la saison (composants rares, 3.71)
  function points() { return TERRES.recolte.length ? RECOLTE.concat(TERRES.recolte) : RECOLTE; }
  function pointEn(x, y) { return points().find(p => p.x === x && p.y === y) || null; }
  function prisAujourdhui(e, p, jour) { return e.recolte.j === (jour || jourDe()) && !!e.recolte.pris[p.id]; }
  function pointVisible(e, p, ctx) { return !prisAujourdhui(e, p, ctx && ctx.jour); }
  // Un point qu'on peut atteindre (ceux du marais attendent la passerelle)
  function pointOuvert(e, p) { return zoneOuverte(e, ecran(p.x, p.y)); }
  // Combien un point donne : la base, ×2 avec le pouvoir qui va avec, +1 avec l'outil
  function gain(e, res, ctx) {
    var R = RESSOURCES[res], n = R.base;
    if (R.pouvoir && ctx && ctx.pouvoir === R.pouvoir) n *= 2;
    if (R.outil && e.outils[R.outil]) n += 1;
    return n;
  }
  function recolter(e, p, ctx) {
    var jour = (ctx && ctx.jour) || jourDe();
    if (e.recolte.j !== jour) e.recolte = { j: jour, pris: {} };
    if (e.recolte.pris[p.id]) return {};
    if (p.filon && !e.outils.pioche) return { filon: p.id };
    if (e.sac[p.res] >= SAC_MAX) return { sacPlein: p.res };
    var n = Math.min(SAC_MAX - e.sac[p.res], gain(e, p.res, ctx)), r = { recolte: p.res, n: n };
    e.sac[p.res] += n; e.recolte.pris[p.id] = 1;
    if (p.filon) { var k = Math.min(SAC_MAX - e.sac.pierre, 1); e.sac.pierre += k; r.pierre = k; }
    verifier(e, ctx);
    return r;
  }
  function assezPour(e, cout) { return Object.keys(cout).every(r => (e.sac[r] | 0) >= cout[r]); }
  function payer(e, cout) { Object.keys(cout).forEach(r => { e.sac[r] = Math.max(0, (e.sac[r] | 0) - cout[r]); }); }
  function besaceTotal(e) { return Object.keys(e.besace).reduce((s, f) => s + (e.besace[f] | 0), 0); }

  // ---------- Fabrication ----------
  // ctx = { compagnon: true/false, possede: { idDeco: 1 } (les objets de la maison) }
  function ouvertFab(e, ou) {
    if (etatQuete(e, 'atelier') !== 'finie') return false;
    if (ou === 'forge') return etatQuete(e, 'cle') === 'finie';
    return true;
  }
  function recette(id) { return RECETTES.find(r => r.id === id) || null; }
  // Peut-on la fabriquer ? { ok, raison, fait (déjà fait : déco ou outil) }
  function etatRecette(e, r, ctx) {
    if (!ouvertFab(e, r.ou)) return { ok: false, raison: 'Pas encore ouvert' };
    if (r.type === 'deco') {
      if (ctx && ctx.possede && ctx.possede[r.id]) return { ok: false, fait: true, raison: 'Dans la maison' };
      if (!(ctx && ctx.compagnon)) return { ok: false, raison: 'Pour la maison d\'un compagnon' };
    }
    if (r.type === 'outil' && e.outils[r.id]) return { ok: false, fait: true, raison: 'Déjà forgé' };
    if (r.type === 'fiole' && besaceTotal(e) >= BESACE_MAX) return { ok: false, raison: 'Besace pleine (' + BESACE_MAX + ')' };
    if (!assezPour(e, r.cout)) return { ok: false, raison: 'Il manque ' + ORDRE_RES.filter(k => (r.cout[k] | 0) > e.sac[k]).map(k => (r.cout[k] - e.sac[k]) + '\u00a0' + RESSOURCES[k].ico).join(' ') };
    return { ok: true };
  }
  function fabriquer(e, id, ctx) {
    var r = recette(id);
    if (!r) return { erreur: 'Recette inconnue' };
    var s = etatRecette(e, r, ctx);
    if (!s.ok) return { erreur: s.raison };
    payer(e, r.cout);
    if (r.type === 'outil') e.outils[r.id] = 1;
    if (r.type === 'fiole') e.besace[r.id] = (e.besace[r.id] | 0) + 1;
    verifier(e, ctx);
    return { ok: true, type: r.type, id: r.id, deco: r.type === 'deco' ? r.id : null };
  }
  // Le Donjon a mis ces fioles dans le sac du héros : on les retire de la besace
  function prendreFioles(e, ids) {
    var l = [];
    (ids || []).forEach(f => { if ((e.besace[f] | 0) > 0) { e.besace[f]--; if (!e.besace[f]) delete e.besace[f]; l.push(f); } });
    return l;
  }

  // ================== Les Terres de la saison (3.57) ==================
  // Au bord ouest de la Vallée, la Porte des brumes mène à un monde GÉNÉRÉ qui change à chaque saison (4 semaines) :
  // le même pour tous les amis (graine = numéro de la saison), rangé loin du cœur dans les coordonnées.
  // 8 × 8 écrans, forêt brumeuse et collines, une rivière, des coffres ; depuis 3.58, des feux de camp (voyage), une tour de guet et un hameau.
  var TX = 0, TY = 10, TW = 8, TH = 8;   // en écrans : les Terres vont de (0, 10) à (7, 17)
  var DUREE_SAISON = 28;                  // en jours
  var DEBUT_SAISONS = new Date(2026, 10, 9).getTime();   // lundi 9 novembre 2026, heure du téléphone : la saison 1 commence
  var PORTE = g(0, 1, 0, 4);              // l'arche dans la Vallée, au bord ouest du ruisseau
  var NB_COFFRES = 6;
  var TERRES = { saison: null, camp: null, coffres: [], ecrans: [], riviere: -1, feux: [], tour: null, hameau: null, actions: {}, failles: [], expeditions: [], recolte: [], sanct: null };
  var NB_FEUX = 3, TROC_JOUR = 3, PRIX_CARTE = 3, NB_FAILLES = 2;
  // Les lieux d'expédition prêts (3.61 : on n'y part plus que depuis les Terres). Identifiants, noms et couleurs recopiés
  // d'expedition/expedition-regles.js (EX.LIEUX, ceux qui ont `pret: true`) : à tenir ensemble.
  var LIEUX_EXPEDITION = [
    { id: 'cinema', nom: 'Studio de cinéma', ico: '🎬', pic: 'clap', theme: 'Cinéma', boss: 'le Fantôme du studio', jeu: 'au Quatre en ligne', c1: '#c92a2a', c2: '#f4c430' },
    { id: 'sciences', nom: 'Laboratoire', ico: '🔬', pic: 'microscope', theme: 'Sciences', boss: 'le Savant fou', jeu: 'à la Bataille navale', c1: '#1c7ed6', c2: '#66d9e8' },
    { id: 'histoire', nom: 'Château fort', ico: '🏰', pic: 'chateau', theme: 'Histoire', boss: 'le Chevalier noir', jeu: 'à l\'Assaut', c1: '#8b1e24', c2: '#e0b13f' },
    { id: 'geo', nom: 'Île aux trésors', ico: '🏝️', pic: 'ile', theme: 'Géographie', boss: 'le Capitaine Barbe-Sel', jeu: 'aux Dominos', c1: '#2b8a9e', c2: '#ffe08a' }
  ];
  // Les lieux du Donjon qu'une faille peut ouvrir, par étage (profondeur 1 = étage 1, profondeur 2 = étage 2) : lus dans DJD.ETAGES,
  // dans le même ordre (le tirage d'une saison ne change donc pas). Un lieu ajouté au Donjon devient une faille possible tout seul.
  function deLieu(nom) {   // « Les Caves » → « des Caves », « La Grotte » → « de la Grotte », « Le Puits » → « du Puits », « L'Abîme » → « de l'Abîme »
    return /^Les /.test(nom) ? 'des ' + nom.slice(4) : /^Le /.test(nom) ? 'du ' + nom.slice(3) : /^La /.test(nom) ? 'de la ' + nom.slice(3) : /^L'/.test(nom) ? 'de l\'' + nom.slice(2) : 'de ' + nom;
  }
  var LIEUX_FAILLE = {};
  [1, 2].forEach(et => {
    LIEUX_FAILLE[et] = DJ_D.ETAGES[et - 1].lieux.map(id => {
      var L = DJ_D.LIEUX[id], R = L.regle && DJ_D.REGLES_LIEU[L.regle], o = { id: id, nom: L.nom, de: deLieu(L.nom), ico: L.ico };
      if (R) o.regle = R.nom;
      return o;
    });
  });
  function saisonDe(t) {
    var d = new Date(t == null ? Date.now() : t); d.setHours(0, 0, 0, 0);
    return Math.floor(Math.round((d.getTime() - DEBUT_SAISONS) / 864e5) / DUREE_SAISON);
  }
  // La semaine (du lundi, 3.59) : les rumeurs changent chaque lundi ; 4 semaines font une saison
  function semaineDe(t) {
    var d = new Date(t == null ? Date.now() : t); d.setHours(0, 0, 0, 0);
    return Math.floor(Math.round((d.getTime() - DEBUT_SAISONS) / 864e5) / 7);
  }
  function debutSemaine(w) { var d = new Date(DEBUT_SAISONS); d.setDate(d.getDate() + w * 7); return d; }
  // La date de fin de la saison (le dernier jour), pour l'annoncer
  function finSaison(n) { var d = new Date(DEBUT_SAISONS); d.setDate(d.getDate() + (n + 1) * DUREE_SAISON - 1); return d; }
  function dansTerres(x, y) { var c = ecranDe(x, y); return c.ex >= TX && c.ex < TX + TW && c.ey >= TY && c.ey < TY + TH; }
  // Un tirage reproductible (mulberry32)
  function alea(graine) {
    var a = graine >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // Petits motifs dessinés à la main, posés au hasard dans les écrans (« . » = on ne touche pas la case)
  var MORCEAUX = {
    foret: [['TT', 'TT'], ['.T.', 'TTT'], ['SS', 'S.'], ['~~', '~~'], ['b.b', '.o.'], ['TS', '.T'], ['T.T'], ['bb'], ['.~', '~~'], ['S', 'S']],
    collines: [['kk', 'k.'], ['k.k'], ['.k', 'kk'], ['bb', '.b'], ['~~'], ['T.', 'Tk'], ['k'], ['b.k'], [',,,', ',,,'], ['T', 'T']],
    // Les paysages de saison (5.91) : un par saison du calendrier, à côté de la forêt et des collines
    prairie: [['T.T'], [',,,', ',,,'], ['b.b'], ['.T.', 'T.T'], [',,', ',,'], ['~~', '~.'], ['bb'], ['T', '.'], [',b,']],
    cote: [['~~~', '~~~'], ['~~', '~.'], ['k.k'], ['.T.', 'T.T'], ['kk'], ['b.b'], [',,', ',,'], ['T.k'], ['~~~']],
    rousse: [['TT', 'TT'], ['.T.', 'TTT'], ['TS', '.T'], ['b.b', '.o.'], ['T.T'], ['~~'], ['bb'], ['T', 'T'], ['TT', '.T']],
    sommets: [['kk', 'k.'], ['SS', 'S.'], ['.k', 'kk'], ['S.S'], ['k.S'], ['~~'], ['kS'], [',,,'], ['S', 'S']]
  };
  var BIOMES = {
    foret: { nom: 'La forêt brumeuse', ico: '🌫️' },
    collines: { nom: 'Les collines', ico: '⛰️', feu: 'des collines' },
    // sol : le sol de l'écran ; saison : le style des arbres et de l'herbe, quel que soit le jour
    prairie: { nom: 'Les prés fleuris', ico: '🌼', feu: 'des prés', saison: 'printemps' },
    cote: { nom: 'La côte', ico: '🏖️', feu: 'de la plage', saison: 'ete', sol: 'sable' },
    rousse: { nom: 'Le bois roux', ico: '🍂', feu: 'du bois roux', saison: 'automne' },
    sommets: { nom: 'Les sommets enneigés', ico: '🏔️', feu: 'des sommets', saison: 'hiver', sol: 'neige' }
  };
  BIOMES.foret.feu = 'de la forêt';
  // Le paysage de saison des Terres n (5.91, souhait des testeurs, choix de l'utilisateur : les Terres suivent le calendrier) :
  // la saison du calendrier au milieu de ses 4 semaines (le même pour tous)
  var BIOME_SAISON = { printemps: 'prairie', ete: 'cote', automne: 'rousse', hiver: 'sommets' };
  function biomeSaison(n) {
    var d = new Date(DEBUT_SAISONS); d.setDate(d.getDate() + n * DUREE_SAISON + Math.floor(DUREE_SAISON / 2));
    return BIOME_SAISON[saisonCal(d.getTime()).s];
  }
  // Le monde de la saison : plan d'ensemble (biomes, liens entre écrans, rivière), puis chaque écran, puis les coffres
  function genererTerres(saison) {
    TERRES.ecrans.forEach(c => retirerEcran(c.ex, c.ey));
    var r = alea(Math.imul(GRAINE ^ 0x5bd1e995, 2654435761) ^ Math.imul(saison + 1, 0x9e3779b1)), ri = n => Math.floor(r() * n);
    var campY = 2 + ri(TH - 4);
    // Les liens entre écrans : un arbre qui passe partout (Prim au hasard), plus quelques boucles
    var lien = {}, dans = {}, front = [];
    var cle = (x, y) => x + ',' + y, lier = (a, b, c, d) => { lien[cle(a, b) + '>' + cle(c, d)] = 1; lien[cle(c, d) + '>' + cle(a, b)] = 1; };
    var lie = (a, b, c, d) => !!lien[cle(a, b) + '>' + cle(c, d)];
    function ajouter(x, y) {
      dans[cle(x, y)] = 1;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(v => { var nx = x + v[0], ny = y + v[1]; if (nx >= 0 && ny >= 0 && nx < TW && ny < TH && !dans[cle(nx, ny)]) front.push([x, y, nx, ny]); });
    }
    ajouter(0, campY);
    while (front.length) {
      var f = front.splice(ri(front.length), 1)[0];
      if (dans[cle(f[2], f[3])]) continue;
      lier(f[0], f[1], f[2], f[3]); ajouter(f[2], f[3]);
    }
    for (var y = 0; y < TH; y++) for (var x = 0; x < TW; x++) {
      if (x + 1 < TW && !lie(x, y, x + 1, y) && r() < 0.14) lier(x, y, x + 1, y);
      if (y + 1 < TH && !lie(x, y, x, y + 1) && r() < 0.14) lier(x, y, x, y + 1);
    }
    // Les biomes : quelques centres, chaque écran prend celui du centre le plus proche (au moins une forêt et des collines)
    // (5.91) : la forêt et les collines gardent leur centre (leurs composants rares), les deux autres prennent le paysage de la saison
    var bs = biomeSaison(saison);
    var centres = [0, 1, 2, 3].map(i => ({ x: ri(TW), y: ri(TH), b: i === 0 ? 'foret' : i === 1 ? 'collines' : (r(), bs) }));
    var biome = (x, y) => centres.reduce((m, c) => { var d = Math.abs(c.x - x) + Math.abs(c.y - y) + c.x * 0.001; return d < m.d ? { d: d, b: c.b } : m; }, { d: 1e9 }).b;
    var riviere = 1 + ri(TH - 2);   // une rivière d'ouest en est, sur une ligne d'écrans
    // Les lieux de la saison (3.58) : le hameau (à 3 ou 4 écrans du camp), la tour de guet (vers le milieu), 3 feux de camp aussi loin que possible
    var dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y), tous = [];
    for (var yy0 = 0; yy0 < TH; yy0++) for (var xx0 = 0; xx0 < TW; xx0++) tous.push({ x: xx0, y: yy0 });
    var campE = { x: 0, y: campY }, pris = [campE], libres = () => tous.filter(c => !pris.some(p => p.x === c.x && p.y === c.y));
    var choisir = l => (l.length ? l : libres())[ri(l.length || libres().length)];
    var hameau = choisir(libres().filter(c => dist(c, campE) >= 3 && dist(c, campE) <= 4 && c.y > 0 && c.y < TH - 1)); pris.push(hameau);
    var tour = choisir(libres().filter(c => c.x >= 3 && c.x <= 5 && c.y >= 2 && c.y <= 5 && dist(c, hameau) >= 2)); pris.push(tour);
    var feux = [];
    for (var nf = 0; nf < NB_FEUX; nf++) {
      var cands = libres().map(c => ({ c: c, d: Math.min.apply(null, pris.map(p => dist(p, c))) + r() * 0.5 }));
      var mx = cands.reduce((m, q) => q.d > m.d ? q : m, { d: -1 }).c;
      feux.push(mx); pris.push(mx);
    }
    // Les failles du Donjon (3.60) : deux, aussi loin que possible ; la plus lointaine descend plus profond.
    // Leur propre tirage (r2) : le reste des Terres d'une saison ne change pas.
    var r2 = alea(Math.imul(saison + 101, 0x5f356495) ^ GRAINE), failles = [];
    for (var nk = 0; nk < NB_FAILLES; nk++) {
      var cfa = libres().map(c => ({ c: c, d: Math.min.apply(null, pris.map(p => dist(p, c))) + r2() * 0.5 }));
      var fx = cfa.reduce((m, q) => q.d > m.d ? q : m, { d: -1 }).c;
      failles.push(fx); pris.push(fx);
    }
    failles.sort((a, b) => dist(a, campE) - dist(b, campE));
    // Les lieux d'expédition (3.61) : un campement par lieu prêt, aussi loin que possible ; leur propre tirage (r3), comme les failles
    var r3 = alea(Math.imul(saison + 211, 0x2c1b3c6d) ^ GRAINE), expes = [];
    for (var ne = 0; ne < LIEUX_EXPEDITION.length; ne++) {
      var cex = libres().map(c => ({ c: c, d: Math.min.apply(null, pris.map(p => dist(p, c))) + r3() * 0.5 }));
      var ec = cex.reduce((m, q) => q.d > m.d ? q : m, { d: -1 }).c;
      expes.push(ec); pris.push(ec);
    }
    // Le sanctuaire (3.71) : le boss de la semaine, aussi loin que possible ; son propre tirage (r4)
    var r4 = alea(Math.imul(saison + 307, 0x1b873593) ^ GRAINE);
    var csa = libres().map(c => ({ c: c, d: Math.min.apply(null, pris.map(p => dist(p, c))) + r4() * 0.5 })), sanct = csa.reduce((m, q) => q.d > m.d ? q : m, { d: -1 }).c;
    pris.push(sanct);
    var special = (cx, cy) => sanct.x === cx && sanct.y === cy ? 'sanct' : expes.some(c => c.x === cx && c.y === cy) ? 'expedition' : failles.some(c => c.x === cx && c.y === cy) ? 'faille' : (hameau.x === cx && hameau.y === cy) ? 'hameau' : (tour.x === cx && tour.y === cy) ? 'tour' : feux.findIndex(c => c.x === cx && c.y === cy);
    // On retire ce que la saison d'avant avait posé (maisons, habitants)
    for (var ib = BATIMENTS.length - 1; ib >= 0; ib--) if (BATIMENTS[ib].terres) BATIMENTS.splice(ib, 1);
    TERRES.actions = {}; TERRES.feux = [];
    TERRES.saison = saison; TERRES.riviere = riviere; TERRES.ecrans = []; TERRES.coffres = [];
    TERRES.camp = { x: TX * W, y: (TY + campY) * H + 4 };
    TERRES.plan = { lie: lie, biome: biome, campY: campY };
    var places = [];   // pour les coffres : cases possibles par écran
    for (var cy = 0; cy < TH; cy++) for (var cx = 0; cx < TW; cx++) {
      var bi = biome(cx, cy), camp = cx === 0 && cy === campY;
      var bordure = () => bi === 'foret' || bi === 'rousse' ? (r() < (bi === 'rousse' ? 0.15 : 0.35) ? 'S' : 'T')
        : bi === 'prairie' ? (r() < 0.6 ? 'T' : 'b')
        : bi === 'cote' ? (r() < 0.2 ? '~' : r() < 0.5 ? 'k' : r() < 0.7 ? 'T' : 'b')
        : bi === 'sommets' ? (r() < 0.55 ? 'k' : 'S')
        : (r() < 0.55 ? 'k' : r() < 0.6 ? 'T' : 'b');
      var l = [];
      for (var yy = 0; yy < H; yy++) { l.push([]); for (var xx = 0; xx < W; xx++) l[yy].push(xx === 0 || yy === 0 || xx === W - 1 || yy === H - 1 ? bordure() : r() < 0.1 ? ',' : '.'); }
      // Lisière irrégulière
      for (yy = 1; yy < H - 1; yy++) for (xx = 1; xx < W - 1; xx++) if ((xx === 1 || yy === 1 || xx === W - 2 || yy === H - 2) && r() < 0.28) l[yy][xx] = bordure();
      // Les petits motifs
      var nm = camp ? 1 : 2 + ri(3), lm = MORCEAUX[bi];
      for (var m = 0; m < nm; m++) {
        var mo = lm[ri(lm.length)], mh = mo.length, mw = mo[0].length, px = 1 + ri(W - 2 - mw), py = 1 + ri(H - 2 - mh);
        for (yy = 0; yy < mh; yy++) for (xx = 0; xx < mw; xx++) if (mo[yy][xx] !== '.') l[py + yy][px + xx] = mo[yy][xx];
      }
      // Les lieux de la saison : une clairière autour (le chemin passe ensuite)
      var sp = special(cx, cy), vider = (x0, y0, x1, y1, rr) => { for (yy = y0; yy <= y1; yy++) for (xx = x0; xx <= x1; xx++) l[yy][xx] = (rr || r)() < 0.15 ? ',' : '.'; };
      if (sp === 'hameau') {
        vider(1, 1, 9, 5);
        [[1, 1], [2, 1], [1, 2], [2, 2], [8, 1], [9, 1], [8, 2], [9, 2]].forEach(c => { l[c[1]][c[0]] = 'x'; });
        l[5][1] = 'o'; l[5][9] = 'b';
      }
      if (sp === 'tour') { vider(5, 2, 8, 4); l[2][7] = 'W'; }
      if (typeof sp === 'number' && sp >= 0) { vider(2, 2, 5, 4); l[2][3] = 'f'; }
      if (sp === 'faille') { vider(5, 2, 8, 4, r2); l[2][7] = 'Y'; }
      if (sp === 'expedition') { vider(2, 2, 5, 3, r3); l[2][3] = 'X'; }
      if (sp === 'sanct') { vider(6, 1, 9, 4, r4); l[2][7] = 'N'; }
      // Les chemins : du centre vers chaque sortie
      var sorties = { h: cy > 0 && lie(cx, cy, cx, cy - 1), b: cy < TH - 1 && lie(cx, cy, cx, cy + 1), g: cx > 0 && lie(cx, cy, cx - 1, cy), d: cx < TW - 1 && lie(cx, cy, cx + 1, cy) };
      l[4][5] = ':';
      if (sorties.h) for (yy = 0; yy <= 4; yy++) l[yy][5] = ':';
      if (sorties.b) for (yy = 4; yy < H; yy++) l[yy][5] = ':';
      if (sorties.g) for (xx = 0; xx <= 5; xx++) l[4][xx] = ':';
      if (sorties.d) for (xx = 5; xx < W; xx++) l[4][xx] = ':';
      // La côte (5.91) : la mer sur chaque bord sans passage (le bord des Terres compris)
      if (bi === 'cote' && !camp) {
        if (!sorties.h) for (xx = 0; xx < W; xx++) l[0][xx] = '~';
        if (!sorties.b) for (xx = 0; xx < W; xx++) l[H - 1][xx] = '~';
        if (!sorties.g) for (yy = 0; yy < H; yy++) l[yy][0] = '~';
        if (!sorties.d) for (yy = 0; yy < H; yy++) l[yy][W - 1] = '~';
      }
      // Le camp : l'arche au bord ouest, le chemin jusqu'à elle, un feu de camp au calme
      if (camp) {
        for (xx = 1; xx <= 5; xx++) l[4][xx] = ':';
        l[4][0] = 'O';
        [[2, 2], [3, 2], [4, 2], [5, 2], [2, 3], [3, 3], [4, 3], [5, 3]].forEach(c => { if (l[c[1]][c[0]] !== ':') l[c[1]][c[0]] = '.'; });
        l[2][3] = 'f';
      }
      // La rivière, avec un pont là où passe le chemin du sud
      if (cy === riviere) for (xx = 0; xx < W; xx++) l[6][xx] = xx === 5 && sorties.b ? '=' : '~';
      var E = { id: camp ? 't-camp' : 't-' + bi, nom: camp ? 'Le camp des brumes' : BIOMES[bi].nom, ico: camp ? '⛺' : BIOMES[bi].ico, zone: 'terres', biome: bi,
                sol: bi === 'collines' ? 'colline' : BIOMES[bi].sol, saison: BIOMES[bi].saison, brume: bi === 'foret', l: l.map(rg => rg.join('')) };
      ajouterEcran(TX + cx, TY + cy, E);
      TERRES.ecrans.push({ ex: TX + cx, ey: TY + cy });
      // Cases où l'on pourra poser un coffre : de l'herbe qu'on atteint depuis le centre, loin du chemin
      if (!camp && (sp === -1 || sp === 'faille' || sp === 'expedition' || sp === 'sanct')) {   // un coffre peut tomber près d'une faille (hors de sa clairière) : les coffres d'une saison ne bougent pas
        var vu = {}, file = [[5, 4]]; vu['5,4'] = 1;
        while (file.length) {
          var q = file.shift();
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(v => {
            var nx = q[0] + v[0], ny = q[1] + v[1];
            if (nx < 1 || ny < 1 || nx > W - 2 || ny > H - 2 || vu[nx + ',' + ny] || !(MARCHE[l[ny][nx]] || l[ny][nx] === '=')) return;
            vu[nx + ',' + ny] = 1; file.push([nx, ny]);
          });
        }
        var cand = Object.keys(vu).map(k => k.split(',').map(Number)).filter(c => (l[c[1]][c[0]] === '.' || l[c[1]][c[0]] === ',') && c[0] !== 5 && c[1] !== 4 && Math.abs(c[0] - 5) + Math.abs(c[1] - 4) >= 3 && !(sp === 'faille' && c[0] >= 4 && c[0] <= 9 && c[1] >= 1 && c[1] <= 5) && !(sp === 'expedition' && c[0] >= 1 && c[0] <= 6 && c[1] >= 1 && c[1] <= 4) && !(sp === 'sanct' && c[0] >= 5 && c[1] <= 5));
        if (cand.length) places.push({ ex: TX + cx, ey: TY + cy, cand: cand, biome: bi, riv: cy === riviere ? cand.filter(q => q[1] === 5 || q[1] === 7) : [] });
      }
    }
    // Les lieux posés : le hameau (deux chaumières, le colporteur et la cartographe), la tour, les feux
    var H0 = { x: (TX + hameau.x) * W, y: (TY + hameau.y) * H };
    [0, 1].forEach(n => {
      var B = { type: 'chaumiere', n: n, terres: true, x: H0.x + (n ? 8 : 1), y: H0.y + 1, w: 2, h: 2 };
      BATIMENTS.push(B);
      [0, 1].forEach(dx => { TERRES.actions[(B.x + dx) + ',' + (B.y + 1)] = { id: 'chaumiere', n: n }; });
    });
    HABITANTS.colporteur.x = H0.x + 3; HABITANTS.colporteur.y = H0.y + 3;
    HABITANTS.cartographe.x = H0.x + 7; HABITANTS.cartographe.y = H0.y + 3;
    TERRES.hameau = { ex: TX + hameau.x, ey: TY + hameau.y, x: H0.x + 5, y: H0.y + 2 };
    TERRES.tour = { ex: TX + tour.x, ey: TY + tour.y, x: (TX + tour.x) * W + 7, y: (TY + tour.y) * H + 2 };
    // Les feux : celui du camp (toujours allumé), puis les 3 de la saison, nommés d'après le paysage et la direction
    var direction = c => ((c.y <= 2 ? 'nord' : c.y >= 5 ? 'sud' : '') + (c.x >= 5 ? (c.y <= 2 || c.y >= 5 ? '-est' : 'est') : c.x <= 2 ? (c.y <= 2 || c.y >= 5 ? '-ouest' : 'ouest') : '')) || 'centre';
    TERRES.feux.push({ id: 'camp', nom: 'Feu du camp', x: TX * W + 3, y: (TY + campY) * H + 2, ex: TX, ey: TY + campY });
    feux.forEach((c, k) => TERRES.feux.push({ id: 'f' + (k + 1), nom: 'Feu ' + BIOMES[biome(c.x, c.y)].feu + ' (' + direction(c) + ')',
                                              x: (TX + c.x) * W + 3, y: (TY + c.y) * H + 2, ex: TX + c.x, ey: TY + c.y }));
    // Les failles : profondeur 1 (la plus proche du camp) et 2, lieu du Donjon tiré parmi ceux de cet étage
    TERRES.failles = failles.map((c, k) => {
      var et = k + 1, L = LIEUX_FAILLE[et][Math.floor(r2() * LIEUX_FAILLE[et].length)];
      return { k: k, id: saison + ':' + k, etage: et, lieu: L.id, nomLieu: L.nom, ico: L.ico, regle: L.regle || '', nom: 'La faille ' + L.de,
               x: (TX + c.x) * W + 7, y: (TY + c.y) * H + 2, ex: TX + c.x, ey: TY + c.y, etoiles: et === 1 ? 6 : 10, cristaux: et };
    });
    // Les campements d'expédition : un lieu (Studio de cinéma, Laboratoire…) chacun, ordre tiré au hasard
    var ordreE = LIEUX_EXPEDITION.map((L, i) => ({ L: L, t: r3() })).sort((a, b) => a.t - b.t).map(o => o.L);
    TERRES.expeditions = expes.map((c, k) => Object.assign({ k: k }, ordreE[k], { x: (TX + c.x) * W + 3, y: (TY + c.y) * H + 2, ex: TX + c.x, ey: TY + c.y }));
    TERRES.sanct = { x: (TX + sanct.x) * W + 7, y: (TY + sanct.y) * H + 2, ex: TX + sanct.x, ey: TY + sanct.y };
    var toutes = places.slice();   // pour les points rares, après les coffres
    // Les coffres de la saison, dans des écrans différents
    for (var n = 0; n < NB_COFFRES && places.length; n++) {
      var P = places.splice(ri(places.length), 1)[0], c = P.cand[ri(P.cand.length)], Ec = ecranA(P.ex, P.ey);
      var rows = Ec.l.map(rg => rg.split(''));
      rows[c[1]][c[0]] = 'Z'; Ec.l = rows.map(rg => rg.join(''));
      TERRES.coffres.push({ x: P.ex * W + c[0], y: P.ey * H + c[1] });
    }
    // Les composants rares (3.71) : brumelle dans la forêt brumeuse, ambre dans les collines, écailles au bord de la rivière ;
    // un écran chacun, jamais sur un coffre ; ils repoussent chaque jour comme les autres points. Leur propre tirage (r5).
    var r5 = alea(Math.imul(saison + 409, 0x7feb352d) ^ GRAINE), occ = {};
    TERRES.coffres.forEach(q => { occ[q.x + ',' + q.y] = 1; });
    TERRES.recolte = [];
    // Cases encore atteintes depuis le centre de l'écran, une fois les coffres posés (un coffre peut boucher un recoin)
    var atteint = P => {
      if (P.at) return P.at;
      var L = ecranA(P.ex, P.ey).l, vu = { '5,4': 1 }, file = [[5, 4]];
      while (file.length) {
        var q = file.shift();
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(v => {
          var nx = q[0] + v[0], ny = q[1] + v[1], t = L[ny] && L[ny][nx];
          if (nx < 1 || ny < 1 || nx > W - 2 || ny > H - 2 || vu[nx + ',' + ny] || !(MARCHE[t] || t === '=')) return;
          vu[nx + ',' + ny] = 1; file.push([nx, ny]);
        });
      }
      return (P.at = vu);
    };
    var poserRare = (res, l, nb, cases) => {
      l = l.slice();
      if (!l.length) l = toutes.slice();   // une saison sans forêt (ou sans collines) : n'importe où
      for (var k = 0; k < nb && l.length; k++) {
        var P = l.splice(Math.floor(r5() * l.length), 1)[0], cs = (cases ? P.riv : P.cand).filter(q => !occ[(P.ex * W + q[0]) + ',' + (P.ey * H + q[1])] && atteint(P)[q[0] + ',' + q[1]]);
        if (!cs.length) { k--; continue; }
        var q = cs[Math.floor(r5() * cs.length)], x = P.ex * W + q[0], y = P.ey * H + q[1];
        occ[x + ',' + y] = 1;
        TERRES.recolte.push({ id: 't' + saison + '-' + TERRES.recolte.length, res: res, filon: false, x: x, y: y, terres: true });
      }
    };
    poserRare('brumelle', toutes.filter(P => P.biome === 'foret'), 3);
    poserRare('ambre', toutes.filter(P => P.biome === 'collines'), 3);
    poserRare('ecaille', toutes.filter(P => P.riv.length), 2, true);
  }
  // Un petit nom pour les Terres de chaque saison (le même pour tous ; 24 noms, pas de redite avant 24 saisons)
  var NOMS_TERRES = ['Le Val des Brumes', 'Les Landes d\'Ambre', 'Le Bois-Murmure', 'Les Hauts-Chardons', 'La Combe aux Lucioles', 'Les Prés-Lanternes',
    'Le Vallon des Hiboux', 'La Forêt d\'Argent', 'Les Collines Rousses', 'Le Pays des Fougères', 'La Lande aux Loups', 'Les Terres Moussues',
    'Le Bocage des Fées', 'Les Coteaux du Vent', 'La Vallée Perdue', 'Le Bois-Dormant', 'Les Marches de Brume', 'La Combe des Échos',
    'Les Hautes-Bruyères', 'Le Val des Songes', 'Les Prés de Lune', 'Le Bois des Mille Pas', 'Les Landes Grises', 'Le Pays des Sources'];
  // n = numéro interne de la saison (0 = la première)
  function nomTerres(n) { n = Math.max(0, n | 0); return NOMS_TERRES[(n * 7) % NOMS_TERRES.length]; }
  function terresPretes(t) { var n = saisonDe(t); if (TERRES.saison !== n) genererTerres(n); return n; }
  terresPretes();
  // Une nouvelle saison : on oublie ce qu'on avait vu et ouvert dans les Terres ; si l'on y était, on se retrouve au camp
  function changerSaison(e, t) {
    var n = terresPretes(t);
    if (e.terres && e.terres.s === n) return false;
    // La saison qui s'achève part dans le carnet de voyage
    if (e.terres && e.terres.s != null && e.carnet) {
      var vus = Object.keys(e.brume).filter(k => { var c = k.split(',').map(Number); return c[0] >= TX && c[0] < TX + TW && c[1] >= TY && c[1] < TY + TH; }).length;
      if (vus) {
        e.carnet.saisons.push({ n: e.terres.s + 1, ecrans: vus, feux: Object.keys(e.terres.feux || {}).length, coffres: Object.keys(e.terres.ouv || {}).length, rum: e.terres.rum | 0, tour: !!e.terres.tour, carto: !!e.terres.carto,
                                failles: Object.keys(e.terres.failles || {}).length });
        e.carnet.saisons = e.carnet.saisons.slice(-12);
      }
    }
    Object.keys(e.brume).forEach(k => { var c = k.split(',').map(Number); if (c[0] >= TX && c[0] < TX + TW && c[1] >= TY && c[1] < TY + TH) delete e.brume[k]; });
    var avant = e.terres && e.terres.s;
    e.terres = { s: n, ouv: {}, feux: {}, tour: false, carto: false, troc: { j: '', n: 0 }, rum: 0, failles: {} };
    if (dansTerres(e.x, e.y)) { e.x = TERRES.camp.x + 2; e.y = TERRES.camp.y; e.dir = 'd'; }
    reveler(e);
    return avant != null;   // vrai s'il y avait une saison avant (on l'annonce)
  }
  // Passer la Porte des brumes (aller) ou l'arche du camp (retour)
  function traverser(e, sens) {
    // On arrive deux cases devant l'arche, pour la voir en entier
    if (sens === 'aller') { changerSaison(e); e.x = TERRES.camp.x + 2; e.y = TERRES.camp.y; e.dir = 'd'; }
    else { e.x = PORTE.x + 2; e.y = PORTE.y; e.dir = 'd'; }
    reveler(e);
    return { ecran: true };
  }
  // Un coffre de la saison : son contenu est tiré de la saison et de sa place (le même pour tous)
  function ouvrirCoffreT(e, x, y) {
    var k = x + ',' + y;
    if (!TERRES.coffres.some(c => c.x === x && c.y === y)) return {};
    if (e.terres.ouv[k]) return { texte: 'Le coffre est vide. Quelqu\'un est passé par là… toi !' };
    e.terres.ouv[k] = 1;
    var r = alea(Math.imul(TERRES.saison + 7, 73856093) ^ Math.imul(x, 19349663) ^ Math.imul(y, 83492791)), tir = r();
    if (tir < 0.4) { var et = r() < 0.4 ? 2 : 1; return { etoiles: et, texte: 'Le coffre s\'ouvre en grinçant : ' + et + ' ⭐ !' }; }
    var res = tir < 0.55 ? 'cristal' : ['bois', 'pierre', 'plante'][Math.floor(r() * 3)], nb = res === 'cristal' ? 1 : 2 + Math.floor(r() * 2);
    var place = Math.min(SAC_MAX - (e.sac[res] | 0), nb);
    e.sac[res] = (e.sac[res] | 0) + place;
    var mot = { bois: ['bûche', 'bûches'], pierre: ['pierre', 'pierres'], plante: ['brin de plantes', 'brins de plantes'], cristal: ['cristal', 'cristaux'] }[res];
    return { res: res, n: place, texte: place ? 'Dans le coffre : ' + place + ' ' + mot[place > 1 ? 1 : 0] + ' ' + RESSOURCES[res].ico + ' pour ton sac !' : 'Dans le coffre : des ' + mot[1] + ' ' + RESSOURCES[res].ico + '… mais ton sac en est plein.' };
  }
  // ---------- Feux de camp, tour de guet, hameau (3.58) ----------
  function feuEn(x, y) { return TERRES.feux.find(F => F.x === x && F.y === y) || null; }
  function feuAllume(e, F) { return !!F && (F.id === 'camp' || !!(e.terres && e.terres.feux[F.id])); }
  // Allumer un feu : une bûche du sac
  function allumer(e, id) {
    var F = TERRES.feux.find(q => q.id === id);
    if (!F || feuAllume(e, F)) return {};
    if ((e.sac.bois | 0) < 1) return { erreur: 'Il faut une bûche 🪵 pour l\'allumer.' };
    e.sac.bois--; e.terres.feux[id] = 1;
    return { allume: id, nom: F.nom };
  }
  // Où peut-on aller depuis ici (un feu allumé, ou 'vallee' depuis la Porte des brumes) ?
  function destinations(e, depuis) {
    var l = [];
    if (depuis !== 'vallee') l.push({ id: 'vallee', nom: 'La Vallée (Porte des brumes)', ico: '🏡' });
    TERRES.feux.forEach(F => { if (F.id !== depuis && feuAllume(e, F)) l.push({ id: F.id, nom: F.id === 'camp' ? 'Le camp des brumes' : F.nom, ico: F.id === 'camp' ? '⛺' : '🔥' }); });
    return l;
  }
  // Voyager d'un coup : on arrive devant le feu (ou devant la Porte des brumes, dans la Vallée)
  function voyager(e, dest) {
    if (dest === 'vallee') { e.x = PORTE.x + 2; e.y = PORTE.y; e.dir = 'd'; reveler(e); return { ecran: true }; }
    changerSaison(e);
    var F = TERRES.feux.find(q => q.id === dest);
    if (!F || !feuAllume(e, F)) return {};
    e.x = F.x + 2; e.y = F.y + 1; e.dir = 'g';   // à côté du feu, pour le voir
    reveler(e);
    return { ecran: true };
  }
  // La tour de guet : du haut, on voit les écrans autour (5 × 5)
  function monterTour(e) {
    var T = TERRES.tour, x0 = Math.max(TX, T.ex - 2) * W, y0 = Math.max(TY, T.ey - 2) * H, x1 = Math.min(TX + TW, T.ex + 3) * W, y1 = Math.min(TY + TH, T.ey + 3) * H;
    var n = devoiler(e, x0, y0, x1, y1), premiere = !e.terres.tour;
    e.terres.tour = true;
    return { n: n, premiere: premiere };
  }
  // Le troc du colporteur : 3 par jour
  var TROCS = { bois: { donne: 3, ico: '🪵' }, pierre: { donne: 3, ico: '🪨' }, plante: { donne: 4, ico: '🌿' } };
  function trocsRestants(e) { return e.terres.troc.j === jourDe() ? Math.max(0, TROC_JOUR - e.terres.troc.n) : TROC_JOUR; }
  function troquer(e, res) {
    var T = TROCS[res];
    if (!T) return {};
    if (!trocsRestants(e)) return { erreur: 'Barnabé a vidé sa hotte pour aujourd\'hui. Reviens demain !' };
    if ((e.sac[res] | 0) < T.donne) return { erreur: 'Il te faut ' + T.donne + ' ' + T.ico + '.' };
    if (e.sac.cristal >= SAC_MAX) return { erreur: 'Ton sac est plein de cristaux.' };
    if (e.terres.troc.j !== jourDe()) e.terres.troc = { j: jourDe(), n: 0 };
    e.sac[res] -= T.donne; e.sac.cristal++; e.terres.troc.n++;
    return { troc: res, texte: 'Marché conclu : ' + T.donne + ' ' + T.ico + ' contre 1 💎. Bonne route !' };
  }
  // La carte de la cartographe : toutes les Terres de la saison, pour quelques cristaux
  function acheterCarte(e) {
    if (e.terres.carto) return {};
    if ((e.sac.cristal | 0) < PRIX_CARTE) return { erreur: 'Il faut ' + PRIX_CARTE + ' cristaux 💎.' };
    e.sac.cristal -= PRIX_CARTE; e.terres.carto = true;
    return { carte: devoiler(e, TX * W, TY * H, (TX + TW) * W, (TY + TH) * H) };
  }
  function parlerTerres(e, qui) {
    var ok = { t: 'Au revoir !', a: 'fermer' };
    if (qui === 'colporteur') {
      var n = trocsRestants(e);
      if (!n) return { qui: qui, texte: 'Hmpf… Ma hotte est vide pour aujourd\'hui. Reviens demain, j\'aurai d\'autres cristaux. En attendant, va donc voir les feux : on dit qu\'il y en a ' + NB_FEUX + ' dans les Terres.', boutons: [ok] };
      return { qui: qui, texte: 'Bien le bonjour ! Barnabé, colporteur. Je ramasse des cristaux dans les grottes, et je les échange contre ce qui me manque. Il me reste ' + n + ' cristau' + (n > 1 ? 'x' : '') + ' pour aujourd\'hui. Ça te dit ?',
               boutons: Object.keys(TROCS).map(r => ({ t: TROCS[r].donne + ' ' + TROCS[r].ico + ' → 1 💎', a: 'troc:' + r, principal: (e.sac[r] | 0) >= TROCS[r].donne, off: (e.sac[r] | 0) < TROCS[r].donne })).concat([ok]) };
    }
    if (qui === 'cartographe') {
      if (e.terres.carto) return { qui: qui, texte: ['Ma carte te plaît ? Je l\'ai dessinée à la lueur des feux, mon nez dans la boue.',
        'Les Terres changent à chaque saison. Moi, je redessine tout. C\'est mon métier !',
        'Tu as vu la tour de guet ? Du haut, même une taupe y voit quelque chose.',
        'Les rumeurs du tableau du village ? Un pas, c\'est une case. Trouve le repère, puis compte bien.'][e.pas % 4], boutons: [ok] };
      return { qui: qui, texte: 'Oh ! Un visiteur ! Je suis Mlle Taupinette, cartographe. J\'ai fouillé toutes les Terres de cette saison, galerie par galerie. Pour ' + PRIX_CARTE + ' cristaux, je te recopie ma carte : tu verras tout, les feux, la tour, les coffres…',
               boutons: [{ t: '🗺️ Ma carte pour ' + PRIX_CARTE + ' 💎', a: 'carte', principal: (e.sac.cristal | 0) >= PRIX_CARTE, off: (e.sac.cristal | 0) < PRIX_CARTE }, ok] };
    }
    return null;
  }

  // ---------- Les failles du Donjon (3.60) ----------
  // On fonce dans une faille : on descend (page du Donjon, un seul étage, au lieu de la faille). Le boss vaincu, elle se referme pour la saison.
  // ---------- Les campements d'expédition (3.61) ----------
  function expeditionEn(x, y) { return TERRES.expeditions.find(X => X.x === x && X.y === y) || null; }
  function failleEn(x, y) { return TERRES.failles.find(F => F.x === x && F.y === y) || null; }
  function failleFermee(e, F) { return !!(F && e.terres && e.terres.failles[F.k]); }
  // Ce que la page du Donjon reçoit (`vallee-faille`)
  // Une faille de profondeur 2 rapporte aussi une carte rare pour le Grimoire (3.71) : `carte`
  function defiFaille(F) { return { id: F.id, saison: TERRES.saison, k: F.k, nom: F.nom, lieu: F.lieu, etage: F.etage, ico: F.ico, carte: F.etage === 2 }; }
  // Le résultat rapporté par le Donjon (`vallee-faille-resultat` = { id, gagne }) : la récompense, une fois par faille et par saison
  function resultatFaille(e, r) {
    if (!r || typeof r.id !== 'string') return null;
    if (r.id.indexOf('sanct:') === 0) return resultatSanct(e, r);
    if (r.id.indexOf('j:') === 0) return resultatFailleJour(e, r);
    var F = TERRES.failles.find(q => q.id === r.id);
    if (!F) return { perime: true };
    if (!r.gagne) return { perdu: true, faille: F };
    if (failleFermee(e, F)) return { deja: true, faille: F };
    e.terres.failles[F.k] = 1;
    var c = Math.min(SAC_MAX - (e.sac.cristal | 0), F.cristaux);
    e.sac.cristal = (e.sac.cristal | 0) + c;
    var co = Math.min(SAC_MAX - (e.sac.coeur | 0), 1);   // un cœur de faille (3.71), pour l'Essence de faille
    e.sac.coeur = (e.sac.coeur | 0) + co;
    return { gagne: true, faille: F, etoiles: F.etoiles, cristaux: c, coeur: co, carte: F.etage === 2 };
  }

  // ---------- Les failles du jour (4.53) ----------
  // Demandé par l'utilisateur : « des choses à faire un peu tous les jours ». Deux failles s'ouvrent chaque jour (heure du téléphone)
  // à des endroits tirés au hasard : la première dans la Vallée, la seconde dans la Vallée ou dans un écran des Terres déjà vu.
  // On marche dessus pour y descendre ; on choisit la difficulté parmi celles que le Donjon a ouvertes cette semaine.
  // Refermée (boss vaincu) : quelques étoiles et une RELIQUE tirée au hasard, plus rare selon la difficulté, rangée dans le reliquaire ;
  // on en emporte une à l'entrée d'un donjon (« Que veux-tu emporter ? »). Une faille du jour ne se referme qu'une fois.
  // Chiffres choisis par Claude : étoiles 2 / 4 / 6 (+2 en profondeur 2) ; rareté ci-dessous ; reliquaire de 6.
  var NB_FAILLES_JOUR = 2, RELIQUAIRE_MAX = 6;
  var FJ_ETOILES = { normal: 2, heroique: 4, mythique: 6 }, FJ_PROFONDE = 2;
  var FJ_RARETE = { normal: [['c', 0.7], ['u', 0.3]], heroique: [['u', 0.65], ['r', 0.35]], mythique: [['r', 0.7], ['boss', 0.3]] };
  var ECRANS_SANS_FAILLE = { village: 1, quartier: 1 };
  function failleJour(k, etage, lieu, x, y, j) {
    var L = LIEUX_FAILLE[etage].find(q => q.id === lieu) || LIEUX_FAILLE[etage][0];
    return { k: k, id: 'j:' + j + ':' + k, jour: true, etage: etage, lieu: L.id, nomLieu: L.nom, ico: L.ico, regle: L.regle || '',
             nom: 'La faille ' + L.de, x: x, y: y, terres: dansTerres(x, y) };
  }
  // Les cases où une faille peut s'ouvrir : herbe libre d'un écran ouvert (la Vallée sauf le village et le quartier, les Terres déjà vues),
  // loin des bords, sans point de récolte, coffre, habitant, champignon, luciole ni action
  function casesFaille(e, terres) {
    var b = bits(e), l = [];
    ecrans().forEach(c => {
      var E = c.E, enT = c.ex >= TX && c.ex < TX + TW && c.ey >= TY && c.ey < TY + TH;
      if (enT !== !!terres || ECRANS_SANS_FAILLE[E.id] || !zoneOuverte(e, E)) return;
      if (enT && (TERRES.saison !== saisonDe() || !b.e.brume[cleE(c.ex, c.ey)])) return;
      var cases = [];
      for (var y = 1; y < H - 1; y++) for (var x = 1; x < W - 1; x++) {
        var gx = c.ex * W + x, gy = c.ey * H + y, t = E.l[y][x], k = gx + ',' + gy;
        if ((t !== '.' && t !== ',') || habitantFixeEn(gx, gy) || ANCRES[k] || pointEn(gx, gy) || ACTIONS[k] || TERRES.actions[k]) continue;   // (les habitants qui se promènent n'y comptent pas : mêmes failles pour tous)
        if (CHAMPIGNONS.some(q => q.x === gx && q.y === gy) || LUCIOLES.some(q => q.x === gx && q.y === gy) || (JUMELLES.x === gx && JUMELLES.y === gy)) continue;
        if (TERRES.camp && Math.abs(gx - TERRES.camp.x) + Math.abs(gy - TERRES.camp.y) < 4) continue;
        cases.push({ x: gx, y: gy });
      }
      if (cases.length) l.push({ ex: c.ex, ey: c.ey, cases: cases });
    });
    return l;
  }
  // Tire les failles du jour si le jour a changé (au chargement, et à chaque pas : minuit peut passer en jouant)
  function majFaillesJour(e, j) {
    j = j || jourDe();
    if (e.fj && e.fj.j === j) return false;
    var h = 0; for (var i = 0; i < j.length; i++) h = Math.imul(h ^ j.charCodeAt(i), 0x9e3779b1);
    var r = alea(h ^ GRAINE ^ Math.floor(Math.random() * 1e9)), l = [];
    var ici = ecranDe(e.x, e.y), valle = casesFaille(e, false), terres = casesFaille(e, true);
    var pioche = (liste, sauf) => {
      var ok = liste.filter(c => !(c.ex === ici.ex && c.ey === ici.ey) && !(sauf && c.ex === sauf.ex && c.ey === sauf.ey));
      if (!ok.length) ok = liste.filter(c => !(sauf && c.ex === sauf.ex && c.ey === sauf.ey));
      if (!ok.length) return null;
      var E = ok[Math.floor(r() * ok.length)], C = E.cases[Math.floor(r() * E.cases.length)];
      return { ex: E.ex, ey: E.ey, x: C.x, y: C.y };
    };
    var a = pioche(valle), bb = a && pioche(terres.length && r() < 0.5 ? terres : valle.concat(terres), a);
    [a, bb].forEach((c, k) => {
      if (!c) return;
      var et = k + 1, L = LIEUX_FAILLE[et][Math.floor(r() * LIEUX_FAILLE[et].length)];
      l.push(failleJour(k, et, L.id, c.x, c.y, j));
    });
    e.fj = { j: j, l: l, ok: {} };
    return true;
  }
  function failleJourEn(e, x, y) { return (e.fj && e.fj.l || []).find(F => F.x === x && F.y === y) || null; }
  function failleJourFermee(e, F) { return !!(F && e.fj && e.fj.j === F.id.split(':')[1] && e.fj.ok[F.k]); }
  // Ce que la page du Donjon reçoit : la difficulté choisie (normal, heroique, mythique)
  function defiFailleJour(F, dif) {
    return { id: F.id, jour: true, k: F.k, nom: F.nom, lieu: F.lieu, etage: F.etage, ico: F.ico, carte: false, difficulte: FJ_ETOILES[dif] != null ? dif : 'normal' };
  }
  function etoilesFailleJour(F, dif) { return (FJ_ETOILES[dif] || FJ_ETOILES.normal) + (F.etage > 1 ? FJ_PROFONDE : 0); }
  // Une relique au hasard selon la difficulté (jamais deux fois la même dans le reliquaire)
  function tirerRelique(dif, l, rnd) {
    rnd = rnd || Math.random;
    var tab = FJ_RARETE[dif] || FJ_RARETE.normal, x = rnd(), rar = tab[tab.length - 1][0];
    for (var i = 0, s = 0; i < tab.length; i++) { s += tab[i][1]; if (x < s) { rar = tab[i][0]; break; } }
    var ok = Object.keys(DJ_D.RELIQUES).filter(id => DJ_D.RELIQUES[id].rar === rar && !DJ_D.RELIQUES[id].lieu && (l || []).indexOf(id) < 0);
    if (!ok.length) ok = Object.keys(DJ_D.RELIQUES).filter(id => DJ_D.RELIQUES[id].rar !== 'boss' && !DJ_D.RELIQUES[id].lieu && (l || []).indexOf(id) < 0);
    return ok.length ? ok[Math.floor(rnd() * ok.length)] : null;
  }
  function resultatFailleJour(e, r) {
    var p = r.id.split(':'), F = (e.fj && e.fj.l || []).find(q => q.id === r.id);
    if (!F || e.fj.j !== p[1]) return { perime: true, jour: true };
    if (!r.gagne) return { perdu: true, faille: F, jour: true };
    if (failleJourFermee(e, F)) return { deja: true, faille: F, jour: true };
    var dif = FJ_ETOILES[r.difficulte] != null ? r.difficulte : 'normal';
    e.fj.ok[F.k] = 1;
    var rel = e.reliquaire.length < RELIQUAIRE_MAX ? tirerRelique(dif, e.reliquaire) : null;
    if (rel) e.reliquaire.push(rel);
    return { gagne: true, faille: F, jour: true, difficulte: dif, etoiles: etoilesFailleJour(F, dif), relique: rel, plein: !rel };
  }
  // Les difficultés ouvertes cette semaine dans le Donjon (`donjon-semaine` : lundi, difficulté ouverte) ; lundi seul Normal
  function lundiDe(t) {
    var d = new Date(t || Date.now()); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function difficultesOuvertes(sem, t) {
    var o = DJ_D.ORDRE_DIFFICULTES, ouv = sem && sem.s === lundiDe(t) && o.indexOf(sem.ouvert) >= 0 ? sem.ouvert : 'normal';
    return o.slice(0, o.indexOf(ouv) + 1);
  }
  // Le Donjon a pris une relique du reliquaire (une seule fois par donjon)
  function prendreRelique(e, id) { var i = e.reliquaire.indexOf(id); if (i < 0) return false; e.reliquaire.splice(i, 1); return true; }

  // ---------- Le sanctuaire (3.71) ----------
  // Une place fixe par saison ; le boss y change chaque lundi (le même pour tous). On le combat dans le Donjon, seul,
  // comme une faille (`vallee-faille`, `donjon/?faille` avec `sanct: true`). Gagné : 5 ⭐ (une fois par semaine) et,
  // côté Donjon, une carte rare au choix parmi 3 pour le Grimoire.
  // Boss, lieu et étage lus dans DJD.BOSS_SANCTUAIRE (même ordre) : un boss ajouté là entre dans le roulement tout seul.
  var BOSS_SANCTUAIRE = DJ_D.BOSS_SANCTUAIRE.map(b => {
    var M = DJ_D.MONSTRES[b[0]], L = DJ_D.LIEUX[b[1]];
    return { boss: b[0], nom: M.nom, lieu: b[1], etage: L.etage, ico: M.ico || '👑' };
  });
  var SANCT_ETOILES = 5;
  function bossSemaine(w) { if (w == null) w = semaineDe(); var n = BOSS_SANCTUAIRE.length; return BOSS_SANCTUAIRE[((w % n) + n) % n]; }
  function majSanct(e) { var w = semaineDe(); if (!e.sanct || e.sanct.w !== w) e.sanct = { w: w, ok: false }; return e.sanct; }
  function sanctVaincu(e) { return !!majSanct(e).ok; }
  function defiSanct() {
    var w = semaineDe(), B = bossSemaine(w);
    return { id: 'sanct:' + w, nom: 'Le sanctuaire : ' + B.nom, lieu: B.lieu, etage: B.etage, ico: B.ico, sanct: true, boss: B.boss, carte: true };
  }
  function resultatSanct(e, r) {
    var w = parseInt(r.id.slice(6), 10), B = bossSemaine(w);
    if (w !== semaineDe()) return { perime: true, sanct: true };
    if (!r.gagne) return { perdu: true, sanct: true, boss: B };
    if (sanctVaincu(e)) return { deja: true, sanct: true, boss: B };
    e.sanct.ok = true;
    return { gagne: true, sanct: true, boss: B, etoiles: SANCT_ETOILES };
  }

  // ---------- Rumeurs du lundi et carnet de voyage (3.59) ----------
  // Chaque lundi, 3 rumeurs (les mêmes pour tous) : un objet caché à quelques pas d'un repère des Terres (feu, tour, hameau, pont).
  // On ne suit pas de flèche : on lit la rumeur, on trouve le repère, on compte ses pas. Rien n'est dessiné : on le trouve en marchant dessus.
  var OBJETS_RUMEUR = [
    { nom: 'une bourse oubliée', ico: '👛', etoiles: 3 },
    { nom: 'un éclat de cristal', ico: '💎', etoiles: 1, res: 'cristal', n: 2 },
    { nom: 'une vieille boîte à musique', ico: '🎶', etoiles: 3 },
    { nom: 'un sac de graines rares', ico: '🌱', etoiles: 2, res: 'plante', n: 4 },
    { nom: 'une pierre qui chante', ico: '🪨', etoiles: 2, res: 'pierre', n: 4 },
    { nom: 'une flûte de berger', ico: '🪈', etoiles: 3 },
    { nom: 'un fagot de bois d\'if', ico: '🪵', etoiles: 2, res: 'bois', n: 4 },
    { nom: 'une lettre d\'amour jamais envoyée', ico: '💌', etoiles: 3 }
  ];
  var VOIX_RUMEUR = ['Un voyageur jure qu\'on a caché', 'On murmure au village qu\'on a enterré', 'Le vent du lundi raconte qu\'on a perdu', 'Un corbeau bavard prétend qu\'on a laissé tomber', 'Une vieille chouette hulule qu\'on a oublié'];
  var RUMEURS = { w: null, l: [] };
  // Cases où l'on marche dans un écran, atteintes depuis son centre
  function casesDe(ex, ey) {
    var x0 = ex * W, y0 = ey * H, vu = {}, file = [[5, 4]], l = [];
    vu['5,4'] = 1;
    while (file.length) {
      var q = file.shift(); l.push(q);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(v => {
        var nx = q[0] + v[0], ny = q[1] + v[1], t = tuile(x0 + nx, y0 + ny);
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || vu[nx + ',' + ny] || !MARCHE[t] || habitantEn(x0 + nx, y0 + ny)) return;
        vu[nx + ',' + ny] = 1; file.push([nx, ny]);
      });
    }
    return l.map(c => ({ x: x0 + c[0], y: y0 + c[1] }));
  }
  function pasEnMots(dx, dy) {
    var m = n => n + ' pas';
    var l = [];
    if (dy) l.push(m(Math.abs(dy)) + ' au ' + (dy < 0 ? 'nord' : 'sud'));
    if (dx) l.push(m(Math.abs(dx)) + (dx < 0 ? ' à l\'ouest' : ' à l\'est'));
    return l.join(' et ');
  }
  function rumeursDe(w) {
    var sw = Math.floor(w / 4);   // 4 semaines par saison (les deux commencent le lundi 9 novembre 2026)
    if (TERRES.saison !== sw) genererTerres(sw);
    if (RUMEURS.w === w && RUMEURS.s === TERRES.saison) return RUMEURS.l;
    var r = alea(Math.imul(w + 13, 0x2c1b3c6d) ^ Math.imul(GRAINE, 0x297a2d39)), ri = n => Math.floor(r() * n);
    // Les repères de la saison
    var reperes = [];
    TERRES.feux.forEach(F => { if (F.id !== 'camp') reperes.push({ de: 'du ' + F.nom.charAt(0).toLowerCase() + F.nom.slice(1), x: F.x, y: F.y, evite: [[F.x + 2, F.y + 1]] }); });
    reperes.push({ de: 'de la tour de guet', x: TERRES.tour.x, y: TERRES.tour.y });
    // Les habitants du hameau ne bougent pas : on compte ses pas depuis eux
    reperes.push({ de: 'de Barnabé, le colporteur du hameau', x: HABITANTS.colporteur.x, y: HABITANTS.colporteur.y });
    reperes.push({ de: 'de Mlle Taupinette, la cartographe du hameau', x: HABITANTS.cartographe.x, y: HABITANTS.cartographe.y });
    var ponts = [];
    TERRES.ecrans.forEach(c => { var E = ecranA(c.ex, c.ey); E.l.forEach((rg, y) => rg.split('').forEach((t, x) => { if (t === '=') ponts.push({ x: c.ex * W + x, y: c.ey * H + y }); })); });
    ponts.sort((a, b) => a.x - b.x);
    if (ponts.length > 1) { reperes.push(Object.assign({ de: 'du pont le plus à l\'ouest de la rivière' }, ponts[0])); reperes.push(Object.assign({ de: 'du pont le plus à l\'est de la rivière' }, ponts[ponts.length - 1])); }
    else if (ponts.length) reperes.push(Object.assign({ de: 'du pont de la rivière' }, ponts[0]));
    var l = [], objets = OBJETS_RUMEUR.slice(), voix = VOIX_RUMEUR.slice(), pris = {};
    TERRES.coffres.forEach(c => { pris[c.x + ',' + c.y] = 1; });
    for (var k = 0; k < 3 && reperes.length; k++) {
      var R = reperes.splice(ri(reperes.length), 1)[0], c0 = ecranDe(R.x, R.y);
      var cand = casesDe(c0.ex, c0.ey).filter(c => { var d = Math.abs(c.x - R.x) + Math.abs(c.y - R.y); return d >= 2 && d <= 4 && !pris[c.x + ',' + c.y] && !(R.evite || []).some(v => v[0] === c.x && v[1] === c.y); });
      if (!cand.length) { k--; continue; }
      var C = cand[ri(cand.length)], O = objets.splice(ri(objets.length), 1)[0], V = voix.splice(ri(voix.length), 1)[0];
      pris[C.x + ',' + C.y] = 1;
      l.push({ id: k, x: C.x, y: C.y, objet: O, texte: V + ' ' + O.nom + ' ' + pasEnMots(C.x - R.x, C.y - R.y) + ' ' + R.de + '.' });
    }
    RUMEURS.w = w; RUMEURS.s = TERRES.saison; RUMEURS.l = l;
    return l;
  }
  function majRumeurs(e) { var w = semaineDe(); if (!e.rumeurs || e.rumeurs.w !== w) e.rumeurs = { w: w, ok: {} }; return w; }
  // On marche sur la case d'une rumeur de la semaine : la récompense
  function trouverRumeur(e, x, y) {
    var w = majRumeurs(e), R = rumeursDe(w).find(q => q.x === x && q.y === y);
    if (!R || e.rumeurs.ok[R.id]) return null;
    e.rumeurs.ok[R.id] = 1; e.terres.rum = (e.terres.rum | 0) + 1; e.carnet.total = (e.carnet.total | 0) + 1;
    var O = R.objet, res = 0;
    if (O.res) { res = Math.min(SAC_MAX - (e.sac[O.res] | 0), O.n); e.sac[O.res] = (e.sac[O.res] | 0) + res; }
    var toutes = rumeursDe(w).every(q => e.rumeurs.ok[q.id]);
    return { id: R.id, objet: O, etoiles: O.etoiles + (toutes ? 5 : 0), bonus: toutes, res: O.res, n: res,
             texte: 'La rumeur disait vrai ! ' + O.nom.charAt(0).toUpperCase() + O.nom.slice(1) + ', juste là' + (res ? ', et ' + res + ' ' + RESSOURCES[O.res].ico + ' pour ton sac' : '') + '. +' + O.etoiles + ' ⭐' +
                    (toutes ? ' Et voilà les trois rumeurs de la semaine résolues : +5 ⭐ de plus !' : '') };
  }
  // Ce que montre le carnet de voyage
  function carnet(e) {
    var w = majRumeurs(e), it = infoTerres();
    var vus = Object.keys(e.brume).filter(k => { var c = k.split(',').map(Number); return c[0] >= TX && c[0] < TX + TW && c[1] >= TY && c[1] < TY + TH; }).length;
    return {
      semaine: { w: w, debut: debutSemaine(w), fin: debutSemaine(w + 1), rumeurs: rumeursDe(w).map(R => ({ id: R.id, texte: R.texte, trouve: !!e.rumeurs.ok[R.id], ico: R.objet.ico, objet: R.objet.nom })) },
      saison: { numero: it.numero, nom: it.nom, fin: it.fin, ecrans: vus, total: TW * TH, feux: Object.keys(e.terres.feux).length, nbFeux: NB_FEUX, coffres: Object.keys(e.terres.ouv).length, nbCoffres: NB_COFFRES,
                tour: !!e.terres.tour, carto: !!e.terres.carto, rum: e.terres.rum | 0, failles: Object.keys(e.terres.failles).length, nbFailles: NB_FAILLES },
      passees: e.carnet.saisons.slice().reverse(), total: e.carnet.total | 0
    };
  }

  function infoTerres() {
    return { saison: TERRES.saison, numero: TERRES.saison + 1, nom: nomTerres(TERRES.saison), fin: finSaison(TERRES.saison), camp: Object.assign({}, TERRES.camp), coffres: TERRES.coffres.slice(),
             feux: TERRES.feux.map(F => Object.assign({}, F)), failles: TERRES.failles.map(F => Object.assign({}, F)), expeditions: TERRES.expeditions.map(X => Object.assign({}, X)), tour: Object.assign({}, TERRES.tour), hameau: Object.assign({}, TERRES.hameau),
             riviere: TERRES.riviere, sanct: TERRES.sanct ? Object.assign({}, TERRES.sanct) : null, recolte: TERRES.recolte.map(p => Object.assign({}, p)), x0: TX * W, y0: TY * H, x1: (TX + TW) * W, y1: (TY + TH) * H, ex0: TX, ey0: TY, ex1: TX + TW - 1, ey1: TY + TH - 1 };
  }
  // Les régions de la carte du monde (le cœur, les Terres), en cases
  function regions() { return [{ id: 'coeur', x0: 0, y0: 0, x1: LARG, y1: HAUT }, Object.assign({ id: 'terres' }, (function () { var i = infoTerres(); return { x0: i.x0, y0: i.y0, x1: i.x1, y1: i.y1 }; })())]; }
  function regionDe(x, y) { return dansTerres(x, y) ? 'terres' : 'coeur'; }
  function partVueTerres(e) {
    var b = bits(e), n = 0, t = 0, i = infoTerres();
    for (var y = i.y0; y < i.y1; y++) for (var x = i.x0; x < i.x1; x++) { if (tuile(x, y) === null) continue; t++; if (estVu(e, x, y, b)) n++; }
    return n / t;
  }

  // ---------- Le livre des trésors (3.66, demandé par l'utilisateur : « un livre des trésors trouvés et à trouver ») ----------
  // Tous les souvenirs qu'on peut rapporter à la maison : expéditions, Donjon, Vallée. Trouvé = dans animal.possede.
  // articles = CP.ARTICLES (compagnon-commun.js), passé par la page.
  var SOUVENIRS_DONJON = DJ_D.SOUVENIRS;   // les trésors d'un donjon gagné, lus dans DJD.SOUVENIRS
  var PIC_TRESOR = { clap: 'clap', popcorn: 'popcorn', bobine: 'bobine', projecteur: 'projecteur', microscope: 'microscope', eprouvettes: 'fiole', telescope: 'longuevue', aimant: 'aimant',
    blason: 'bouclier', etendard: 'drapeau', chandelier: 'chandelier', heaume: 'heaume', mappemonde: 'mappemonde', boussole: 'boussole', coquillage: 'coquillage', ancre: 'ancre',
    'cle-donjon': 'cle', 'coffre-tresor': 'coffre', bouclier: 'bouclier', 'couronne-gluant': 'couronne',
    'val-lanterne': 'lanterne', 'val-banniere': 'drapeau', 'val-champi': 'champignon', 'val-hibou': 'hibou', 'val-lucioles': 'luciole', 'val-edelweiss': 'fleur', 'val-carte': 'carte',
    'fab-tabouret': 'tabouret', 'fab-bouquet': 'bouquet', 'fab-nichoir': 'nichoir', 'fab-statuette': 'statue', 'fab-muret': 'pierre', 'fab-lampe': 'cristal', 'fab-vitrine': 'cristal', 'fab-bassin': 'fontaine' };
  function coutEnMots(cout) {
    return Object.keys(cout).map(k => cout[k] + ' ' + RESSOURCES[k].ico).join(' + ');
  }
  function livreTresors(possede, articles) {
    possede = possede || {}; articles = articles || [];
    var art = id => articles.find(a => a.id === id);
    var item = (id, indice) => { var a = art(id); return a ? { id: id, nom: a.nom, ico: a.ico, pic: PIC_TRESOR[id] || null, trouve: !!possede[id], indice: indice, phrase: a.phrase || '' } : null; };
    var chap = [];
    LIEUX_EXPEDITION.forEach(L => {
      var l = articles.filter(a => a.souvenir === L.id).map(a => item(a.id, 'Dans un coffre de l\'expédition « ' + L.nom + ' » (son campement est dans les Terres).'));
      if (l.length) chap.push({ id: 'exp-' + L.id, titre: L.nom, pic: L.pic, sous: 'Expédition : ' + L.theme.toLowerCase(), items: l });
    });
    chap.push({ id: 'donjon', titre: 'Le Donjon', pic: 'crypte', sous: 'Un trésor par donjon gagné',
      items: SOUVENIRS_DONJON.map(id => item(id, 'Gagne un donjon entier (bats la Liche, ou le boss du dernier étage) : un trésor par victoire.')).filter(x => x) });
    var vallee = [];
    ORDRE_QUETES.forEach(id => { var Q = QUETES[id]; if (Q.recompense && Q.recompense.deco) vallee.push(item(Q.recompense.deco, 'Récompense de la quête « ' + Q.nom + ' ».')); });
    VENTE.forEach(v => vallee.push(item(v.id, 'À l\'étal de Pipa, au village : ' + v.prix + ' ⭐.')));
    chap.push({ id: 'vallee', titre: 'La Vallée', pic: 'maison', sous: 'Quêtes et étal de Pipa', items: vallee.filter(x => x) });
    chap.push({ id: 'etabli', titre: 'L\'établi', pic: 'scie', sous: 'À fabriquer devant ta maison',
      items: RECETTES.filter(R => R.type === 'deco').map(R => item(R.id, 'À fabriquer à l\'établi, devant ta maison : ' + coutEnMots(R.cout) + '.')).filter(x => x) });
    chap.forEach(C => { C.n = C.items.filter(x => x.trouve).length; });
    var tous = [].concat.apply([], chap.map(C => C.items));
    return { chapitres: chap, n: tous.filter(x => x.trouve).length, total: tous.length };
  }

  // ---------- Les trouvailles du compagnon (5.07, demandé par l'utilisateur : rendre la balade agréable) ----------
  // En changeant d'écran, le compagnon trouve parfois une petite chose de la saison (vraie saison du calendrier) : 12 par saison,
  // dont certaines seulement la nuit, sous la pluie (ou la neige) ou le matin. Collection finie, remise à zéro à chaque saison.
  // c : 'nuit' | 'pluie' | 'matin' (avant 10 h) | absent = n'importe quand. Récompense : 1 ⭐ par nouvelle trouvaille, 10 ⭐ la collection complète.
  var TROUVAILLES = {
    hiver: [
      { id: 'pommepin', ico: '🌲', nom: 'Pomme de pin', texte: 'Bien sèche, elle sent la résine.' },
      { id: 'geai', ico: '🪶', nom: 'Plume de geai', texte: 'Rayée de bleu vif, comme un bout de ciel.' },
      { id: 'houx', ico: '🔴', nom: 'Brin de houx', texte: 'Trois baies rouges et des feuilles qui piquent.' },
      { id: 'gui', ico: '🌿', nom: 'Branche de gui', texte: 'Tombée d\'un vieux pommier. Ça porte bonheur !' },
      { id: 'glacon', ico: '❄️', nom: 'Glaçon en étoile', texte: 'Il fond déjà dans la patte.', c: 'matin' },
      { id: 'noisette', ico: '🌰', nom: 'Noisette oubliée', texte: 'Un écureuil l\'a cachée là et ne s\'en souvient plus.' },
      { id: 'rougegorge', ico: '🐦', nom: 'Un rouge-gorge', texte: 'Il te suit de branche en branche.' },
      { id: 'bouleau', ico: '🪵', nom: 'Écorce de bouleau', texte: 'Blanche et fine comme du papier.' },
      { id: 'genievre', ico: '🫐', nom: 'Baies de genièvre', texte: 'Bleu sombre, au parfum poivré.' },
      { id: 'laine', ico: '🧶', nom: 'Touffe de laine', texte: 'Accrochée à une ronce, toute douce.' },
      { id: 'flocon', ico: '🌨️', nom: 'Un flocon parfait', texte: 'Six branches, et il ne fond pas tout de suite.', c: 'pluie' },
      { id: 'chouette', ico: '🦉', nom: 'Une chouette hulotte', texte: '« Hou-hou » dans le noir, puis deux yeux ronds.', c: 'nuit' }
    ],
    printemps: [
      { id: 'perceneige', ico: '🌼', nom: 'Perce-neige', texte: 'La première fleur de l\'année.' },
      { id: 'oeuf', ico: '🥚', nom: 'Coquille d\'œuf bleu', texte: 'Un petit merle est né ici.' },
      { id: 'trefle', ico: '🍀', nom: 'Trèfle à quatre feuilles', texte: 'Il fallait bien regarder !' },
      { id: 'violette', ico: '💜', nom: 'Violette', texte: 'Cachée au pied d\'une haie.' },
      { id: 'jonquille', ico: '🌻', nom: 'Jonquille', texte: 'Jaune comme un rayon de soleil.' },
      { id: 'pie', ico: '🪶', nom: 'Plume de pie', texte: 'Noire aux reflets verts.' },
      { id: 'coccinelle', ico: '🐞', nom: 'Une coccinelle', texte: 'Sept points. Elle s\'envole de ta patte.' },
      { id: 'chaton', ico: '🌾', nom: 'Chaton de saule', texte: 'Doux comme une petite souris.' },
      { id: 'escargot', ico: '🐌', nom: 'Un escargot', texte: 'Il sort ses cornes après l\'averse.', c: 'pluie' },
      { id: 'muguet', ico: '🌸', nom: 'Brin de muguet', texte: 'Des clochettes blanches qui sentent bon.' },
      { id: 'rosee', ico: '💧', nom: 'Perle de rosée', texte: 'Sur une toile d\'araignée, au petit jour.', c: 'matin' },
      { id: 'grenouille', ico: '🐸', nom: 'Le chant des grenouilles', texte: 'Tout un concert, quelque part dans le noir.', c: 'nuit' }
    ],
    ete: [
      { id: 'coquelicot', ico: '🌺', nom: 'Coquelicot', texte: 'Rouge vif au bord du chemin.' },
      { id: 'fraise', ico: '🍓', nom: 'Fraise des bois', texte: 'Minuscule et très sucrée.' },
      { id: 'buse', ico: '🪶', nom: 'Plume de buse', texte: 'Grande, brune et rayée.' },
      { id: 'cigale', ico: '🦗', nom: 'Mue de cigale', texte: 'Accrochée à un tronc, vide et dorée.' },
      { id: 'lavande', ico: '💐', nom: 'Brin de lavande', texte: 'Les abeilles en raffolent.' },
      { id: 'galet', ico: '🪨', nom: 'Galet tout lisse', texte: 'Poli par l\'eau du ruisseau.' },
      { id: 'mures', ico: '🫐', nom: 'Mûres', texte: 'Les doigts tout violets !' },
      { id: 'coquillage', ico: '🐚', nom: 'Coquillage d\'eau douce', texte: 'On entend presque le ruisseau dedans.' },
      { id: 'ble', ico: '🌾', nom: 'Épi de blé', texte: 'Tombé d\'une charrette.' },
      { id: 'abeille', ico: '🐝', nom: 'Une abeille', texte: 'Elle butine sans se soucier de toi.', c: 'matin' },
      { id: 'arcenciel', ico: '🌈', nom: 'Un arc-en-ciel', texte: 'Juste après l\'orage d\'été.', c: 'pluie' },
      { id: 'etoilefilante', ico: '🌠', nom: 'Une étoile filante', texte: 'Vite, un vœu !', c: 'nuit' }
    ],
    automne: [
      { id: 'chataigne', ico: '🌰', nom: 'Châtaigne', texte: 'Sortie de sa bogue qui pique.' },
      { id: 'erable', ico: '🍁', nom: 'Feuille d\'érable', texte: 'Rouge comme une braise.' },
      { id: 'cepe', ico: '🍄', nom: 'Un cèpe', texte: 'Un beau, au pied d\'un chêne.' },
      { id: 'pomme', ico: '🍎', nom: 'Pomme tombée', texte: 'Un peu cabossée, mais croquante.' },
      { id: 'noix', ico: '🥜', nom: 'Noix', texte: 'Elle se casse d\'un coup de patte.' },
      { id: 'faisan', ico: '🪶', nom: 'Plume de faisan', texte: 'Longue et cuivrée.' },
      { id: 'herisson', ico: '🦔', nom: 'Un hérisson', texte: 'Il ramasse des feuilles pour son nid d\'hiver.' },
      { id: 'raisin', ico: '🍇', nom: 'Raisin sauvage', texte: 'Acide, mais bon !' },
      { id: 'courge', ico: '🎃', nom: 'Petite courge', texte: 'Échappée d\'un potager.' },
      { id: 'toile', ico: '🕸️', nom: 'Toile perlée', texte: 'Couverte de gouttes de brume.', c: 'matin' },
      { id: 'flaque', ico: '🍂', nom: 'Feuille dans une flaque', texte: 'Elle flotte comme un petit bateau.', c: 'pluie' },
      { id: 'cerf', ico: '🦌', nom: 'Le brame du cerf', texte: 'Un long appel qui résonne dans la forêt.', c: 'nuit' }
    ]
  };
  var TROUV_JOUR = 3, TROUV_CHANCE = 0.3, TROUV_COMPLET = 10;
  // La saison du calendrier (même découpage que meteo.js) et sa clé (l'hiver qui commence en décembre 2026 = « hiver-2026 »)
  function saisonCal(t) {
    var d = new Date(t || Date.now()), j = (d.getMonth() + 1) * 100 + d.getDate();
    var s = j >= 1221 || j < 320 ? 'hiver' : j < 621 ? 'printemps' : j < 922 ? 'ete' : 'automne';
    return { s: s, k: s + '-' + (s === 'hiver' && j < 320 ? d.getFullYear() - 1 : d.getFullYear()) };
  }
  function majTrouv(e, t) {
    var S = saisonCal(t), j = jourDe(t);
    if (!e.trouv || e.trouv.k !== S.k) e.trouv = { k: S.k, vus: [], j: j, n: 0 };
    if (e.trouv.j !== j) { e.trouv.j = j; e.trouv.n = 0; }
    return S;
  }
  // ctx = { nuit, pluie (pluie ou neige), heure (0-23) } ; h = hasard. Rend { objet, nouveau, complet, etoiles } ou null
  function trouvaille(e, ctx, t, h) {
    ctx = ctx || {}; h = h || Math.random;
    var S = majTrouv(e, t), L = TROUVAILLES[S.s];
    if (e.trouv.n >= TROUV_JOUR || h() >= TROUV_CHANCE) return null;
    var ok = o => !o.c || (o.c === 'nuit' && ctx.nuit) || (o.c === 'pluie' && ctx.pluie) || (o.c === 'matin' && !ctx.nuit && ctx.heure != null && ctx.heure < 10);
    var l = L.filter(o => e.trouv.vus.indexOf(o.id) < 0 && ok(o));
    if (!l.length) return null;
    // une trouvaille rare (nuit, pluie, matin) passe d'abord quand son moment est là
    var rares = l.filter(o => o.c), pool = rares.length && h() < 0.6 ? rares : l, o = pool[Math.floor(h() * pool.length)] || l[0];
    e.trouv.vus.push(o.id); e.trouv.n++;
    var complet = e.trouv.vus.length >= L.length;
    return { objet: o, saison: S.s, nb: e.trouv.vus.length, total: L.length, complet: complet, etoiles: 1 + (complet ? TROUV_COMPLET : 0) };
  }
  // Pour le carnet : la collection de la saison (trouvées ou non, avec le moment des rares)
  function trouvailles(e, t) {
    var S = majTrouv(e, t);
    return { saison: S.s, liste: TROUVAILLES[S.s].map(o => ({ id: o.id, ico: o.ico, nom: o.nom, texte: o.texte, c: o.c || '', vu: e.trouv.vus.indexOf(o.id) >= 0 })), nb: e.trouv.vus.length, total: TROUVAILLES[S.s].length, aujourdhui: e.trouv.n, max: TROUV_JOUR };
  }


  // ================== La vie du village selon l'heure (5.08) ==================
  // Les habitants du village ont leurs habitudes : un lieu par moment de la journée (heure du téléphone : les mêmes pour tous).
  // Ils y vont à pied, puis flânent à une case près. Papi Tortue, Rainette et Gaspard flânent autour de chez eux.
  // Le hameau des Terres (repères des rumeurs), Pipa (son étal) et le Yéti (le col) ne bougent pas.
  // HORAIRES[id] = [[heure de début, écran x, écran y, case x, case y, ce qu'il fait], …] ; une ligne vaut jusqu'à l'heure de la suivante.
  var HORAIRES = {
    bubo: [[0, 1, 1, 8, 3, 'somnole sur la place, hou hou'], [7, 1, 1, 9, 3, 'lit les annonces du tableau'], [11, 1, 1, 6, 2, 'bavarde avec Pipa'],
           [14, 1, 2, 6, 2, 'fait sa promenade au pré'], [18, 1, 1, 4, 7, 'prend le frais sur la place'], [22, 1, 1, 8, 3, 'somnole sur la place, hou hou']],
    sauge: [[0, 1, 1, 3, 6, 'ferme sa hutte pour la nuit'], [7, 2, 1, 7, 2, 'cueille des herbes à la clairière'], [12, 1, 1, 3, 6, 'trie ses herbes devant sa hutte'],
            [18, 1, 1, 4, 6, 'bavarde sur la place'], [22, 1, 1, 3, 6, 'ferme sa hutte pour la nuit']],
    bruno: [[0, 1, 1, 7, 6, 'ronfle devant sa forge'], [7, 0, 1, 3, 3, 'ramasse des pierres au ruisseau'], [11, 1, 1, 7, 6, 'tape sur son enclume'],
            [19, 1, 1, 6, 7, 'se repose sur la place'], [22, 1, 1, 7, 6, 'ronfle devant sa forge']]
  };
  var NUIT_DE = 22, NUIT_A = 7;   // de 22 h à 7 h, les habitants du village dorment à moitié (« z » au-dessus d'eux)
  ['tortue', 'rainette', 'gaspard'].forEach(id => { HABITANTS[id].flane = true; HABITANTS[id].depart = { x: HABITANTS[id].x, y: HABITANTS[id].y }; });
  var V4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function heureDe(t) { var d = new Date(t || Date.now()); return d.getHours() + d.getMinutes() / 60; }
  function mobile(id) { return !!(HORAIRES[id] || HABITANTS[id].flane); }
  function momentDe(id, h) { var m = HORAIRES[id][0]; HORAIRES[id].forEach(r => { if (h >= r[0]) m = r; }); return m; }
  // Où l'habitant veut être à cette heure
  function ancre(id, h) {
    if (HORAIRES[id]) { var m = momentDe(id, h == null ? heureDe() : h); return g(m[1], m[2], m[3], m[4]); }
    var H = HABITANTS[id]; return H.depart ? { x: H.depart.x, y: H.depart.y } : { x: H.x, y: H.y };
  }
  function occupation(id, h) { return HORAIRES[id] ? momentDe(id, h == null ? heureDe() : h)[5] : ''; }
  function dortIl(id, h) { h = h == null ? heureDe() : h; return !!HORAIRES[id] && (h >= NUIT_DE || h < NUIT_A); }
  // Les cases que les habitants occupent ou entourent dans la journée : les failles du jour n'y tombent pas
  var ANCRES = {};
  Object.keys(HORAIRES).forEach(id => HORAIRES[id].forEach(r => { var p = g(r[1], r[2], r[3], r[4]); ANCRES[p.x + ',' + p.y] = 1; V4.forEach(v => { ANCRES[(p.x + v[0]) + ',' + (p.y + v[1])] = 1; }); }));
  Object.keys(HABITANTS).forEach(id => { var H = HABITANTS[id]; if (H.flane) { ANCRES[H.x + ',' + H.y] = 1; V4.forEach(v => { ANCRES[(H.x + v[0]) + ',' + (H.y + v[1])] = 1; }); } });
  // Une case tranquille où flâner : de l'herbe libre, loin des bords, sans rien dessus, pas devant une porte ni un étal
  function calme(e, x, y) {
    var t = tuile(x, y), k = x + ',' + y, lx = mod(x, W), ly = mod(y, H);
    if ((t !== '.' && t !== ',') || !libre(e, x, y) || pointEn(x, y) || ACTIONS[k]) return false;
    if (lx === 0 || ly === 0 || lx === W - 1 || ly === H - 1) return false;
    if (V4.some(v => ACTIONS[(x + v[0]) + ',' + (y + v[1])])) return false;
    if (CHAMPIGNONS.some(q => q.x === x && q.y === y) || LUCIOLES.some(q => q.x === x && q.y === y) || (JUMELLES.x === x && JUMELLES.y === y)) return false;
    if (e && e.fj && failleJourEn(e, x, y)) return false;
    return true;
  }
  var dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  // La case où se poser : le lieu voulu s'il est libre, sinon la case tranquille la plus proche (jamais sur moi ni juste à côté)
  function placeLibre(e, A) {
    var moi = { x: e.x, y: e.y };
    if (libre(e, A.x, A.y) && dist(A, moi) > 1) return A;
    for (var r = 1; r <= 3; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      var c = { x: A.x + dx, y: A.y + dy };
      if (Math.abs(dx) + Math.abs(dy) === r && calme(e, c.x, c.y) && dist(c, moi) > 1) return c;
    }
    return null;
  }
  function poser(H, c) { if (c.x !== H.x) H.dir = c.x < H.x ? 'g' : 'd'; H.x = c.x; H.y = c.y; }
  // Au chargement : chacun directement à sa place de l'heure
  function placerHabitants(e, h) {
    Object.keys(HABITANTS).forEach(id => {
      if (!mobile(id)) return;
      var H = HABITANTS[id]; H.x = -999; H.y = -999; H.bloque = 0;
      var c = placeLibre(e, ancre(id, h)); if (c) poser(H, c);
    });
  }
  // Le premier pas d'un chemin (en largeur, dans le cœur du monde) vers la case B, sans marcher sur moi ni juste à côté
  function premierPas(e, A, B) {
    var vu = {}, file = [[A.x, A.y, null]], k0 = A.x + ',' + A.y, n = 0;
    vu[k0] = 1;
    while (file.length && n++ < 2500) {
      var c = file.shift();
      for (var i = 0; i < 4; i++) {
        var nx = c[0] + V4[i][0], ny = c[1] + V4[i][1], k = nx + ',' + ny;
        if (vu[k] || nx < 0 || ny < 0 || nx >= LARG || ny >= HAUT) continue;
        vu[k] = 1;
        var premier = c[2] || { x: nx, y: ny };
        if (nx === B.x && ny === B.y) return premier;
        if (!libre(e, nx, ny) || Math.abs(nx - e.x) + Math.abs(ny - e.y) <= 1) continue;
        file.push([nx, ny, premier]);
      }
    }
    return null;
  }
  // Un battement de la vie du village (la page l'appelle toutes les 0,8 s). Renvoie true si quelqu'un a bougé.
  function vieHabitants(e, h, rnd) {
    rnd = rnd || Math.random; h = h == null ? heureDe() : h;
    var bouge = false, moi = ecranDe(e.x, e.y), memeEcran = p => { var c = ecranDe(p.x, p.y); return c.ex === moi.ex && c.ey === moi.ey; };
    Object.keys(HABITANTS).forEach(id => {
      if (!mobile(id)) return;
      var H = HABITANTS[id];
      if (H.x < -900) { var c0 = placeLibre(e, ancre(id, h)); if (c0) { poser(H, c0); bouge = true; } return; }
      var A = ancre(id, h), vu = memeEcran(H);
      if (dist(H, A) <= 1) {   // arrivé : il flâne un peu, seulement sous nos yeux (et pas quand on est tout près : on vient peut-être lui parler)
        if (!vu || dist(H, e) <= 2 || rnd() > 0.16) return;
        var l = V4.map(v => ({ x: H.x + v[0], y: H.y + v[1] })).filter(c => dist(c, A) <= 1 && dist(c, e) > 2 && (c.x === A.x && c.y === A.y ? libre(e, c.x, c.y) : calme(e, c.x, c.y)));
        if (l.length) { poser(H, l[Math.floor(rnd() * l.length)]); bouge = true; }
        return;
      }
      var B = placeLibre(e, A); if (!B) return;
      if (!vu && !memeEcran(B)) { poser(H, B); H.bloque = 0; bouge = true; return; }   // loin de nous : il y est déjà
      var p = premierPas(e, H, B);
      if (p) { poser(H, p); H.bloque = 0; bouge = true; return; }
      if (++H.bloque >= 10) { poser(H, B); H.bloque = 0; bouge = true; }   // coincé trop longtemps : il fait le tour
    });
    return bouge;
  }

  // ================== Mon potager (5.08) ==================
  // 6 carrés au bord du ruisseau, derrière ma maison. On plante (graines gratuites), on arrose une fois par jour (la pluie arrose aussi),
  // et la plante grandit d'un cran par jour arrosé : prête le lendemain du dernier arrosage dont elle avait besoin. Sans eau, elle attend (elle ne meurt pas).
  // La récolte va dans le panier, pour les commandes du jour des habitants.
  var LEGUMES = {
    salade: { nom: 'Salade', un: 'salade', des: 'salades', ico: '🥬', jours: 1, recolte: 2 },
    carotte: { nom: 'Carottes', un: 'carotte', des: 'carottes', ico: '🥕', jours: 2, recolte: 3 },
    patate: { nom: 'Pommes de terre', un: 'pomme de terre', des: 'pommes de terre', ico: '🥔', jours: 2, recolte: 3 },
    fraise: { nom: 'Fraises', un: 'fraise', des: 'fraises', ico: '🍓', jours: 3, recolte: 3 },
    tomate: { nom: 'Tomates', un: 'tomate', des: 'tomates', ico: '🍅', jours: 3, recolte: 3 },
    tournesol: { nom: 'Tournesol', un: 'tournesol', des: 'tournesols', ico: '🌻', jours: 3, recolte: 1, fleur: true },
    potiron: { nom: 'Potiron', un: 'potiron', des: 'potirons', ico: '🎃', jours: 4, recolte: 1 }
  };
  var ORDRE_LEG = ['salade', 'carotte', 'patate', 'fraise', 'tomate', 'tournesol', 'potiron'];
  var PANIER_MAX = 20;
  function carreEn(x, y) { var C = CARRES.find(c => c.x === x && c.y === y); return C ? C.k : -1; }
  // L'état d'un carré : { k, vide } ou { k, l, nom, ico, a, jours, pret, arrose, soif, stade (0 graine, 1 pousse, 2 grande, 3 prête), dans (jours avant d'être prête) }
  function carre(e, k, j) {
    j = j || jourDe(); var c = e.pot.c[k];
    if (!c) return { k: k, vide: true };
    var L = LEGUMES[c.l], arrose = c.d === j, pret = c.a >= L.jours && !arrose;
    return { k: k, l: c.l, nom: L.nom, ico: L.ico, a: c.a, jours: L.jours, pret: pret, arrose: arrose, soif: !pret && !arrose,
             stade: pret ? 3 : c.a === 0 ? 0 : c.a * 2 >= L.jours ? 2 : 1, dans: pret ? 0 : L.jours - c.a + (arrose ? 1 : 0) };
  }
  function potager(e, j) { return CARRES.map(C => carre(e, C.k, j)); }
  function planter(e, k, l) {
    if (!(k >= 0 && k < CARRES.length) || e.pot.c[k] || !LEGUMES[l]) return false;
    e.pot.c[k] = { l: l, a: 0, d: '' };
    return true;
  }
  // Arrose tout ce qui a soif (le bouton de l'arrosoir, ou la pluie). Renvoie le nombre de carrés arrosés.
  function arroser(e, j) {
    j = j || jourDe(); var n = 0;
    e.pot.c.forEach((c, k) => { if (c && carre(e, k, j).soif) { c.a++; c.d = j; n++; } });
    return n;
  }
  // Ramasse tout ce qui est prêt : { l: { carotte: 3 }, perdu (panier plein) }
  function cueillir(e, j) {
    j = j || jourDe(); var r = { l: {}, n: 0, perdu: 0 };
    e.pot.c.forEach((c, k) => {
      if (!c || !carre(e, k, j).pret) return;
      var L = LEGUMES[c.l], avant = e.pot.pan[c.l] | 0, apres = Math.min(PANIER_MAX, avant + L.recolte);
      e.pot.pan[c.l] = apres; r.l[c.l] = (r.l[c.l] | 0) + L.recolte; r.n++; r.perdu += avant + L.recolte - apres;
      e.pot.c[k] = null;
    });
    return r;
  }
  function chargerPotager(e, s) {
    if (Array.isArray(s.c)) CARRES.forEach((C, k) => {
      var c = s.c[k];
      if (c && typeof c === 'object' && LEGUMES[c.l]) e.pot.c[k] = { l: c.l, a: Math.max(0, Math.min(LEGUMES[c.l].jours, c.a | 0)), d: typeof c.d === 'string' ? c.d.slice(0, 12) : '' };
    });
    if (s.pan && typeof s.pan === 'object') ORDRE_LEG.forEach(l => { var n = Math.max(0, Math.min(PANIER_MAX, s.pan[l] | 0)); if (n) e.pot.pan[l] = n; });
    if (s.vu) e.pot.vu = 1;   // on a déjà ouvert son potager (plus d'annonce)
    if (s.cmd && typeof s.cmd === 'object' && s.cmd.j === jourDe()) { e.pot.cmd.j = s.cmd.j; Object.keys(s.cmd.ok || {}).forEach(k => { if (/^[0-2]$/.test(k)) e.pot.cmd.ok[k] = 1; }); }
  }

  // ================== Les commandes du jour (5.08) ==================
  // Chaque jour, trois habitants passent commande (les mêmes pour tous, tirées du jour) : une petite, une moyenne, une grosse.
  // On livre en parlant à l'habitant, avec ce qu'on a dans le panier. Récompense en étoiles (hors plafond), la grosse ajoute un petit cadeau.
  var DEMANDEURS = { bubo: 'pour le banquet du village', sauge: 'pour sa soupe du soir', bruno: 'pour reprendre des forces à la forge', tortue: 'pour son dîner (il mange lentement)' };
  var CMD_ETOILES = [3, 5, 8], NB_CMD = 3;
  var CMD_CADEAUX = [{ res: 'cristal', n: 1 }, { res: 'plante', n: 3 }, { res: 'pierre', n: 3 }, { res: 'bois', n: 3 }];
  function commandesDuJour(j) {
    j = j || jourDe();
    var gr = (Math.floor(hash(parseInt(String(j).replace(/\D/g, ''), 10) % 1000003, 77, 5) * 4294967296) >>> 0) || 1;
    var rnd = () => { gr = (Math.imul(gr, 1103515245) + 12345) >>> 0; return (gr >>> 8) / 16777216; };
    var tire = l => l[Math.floor(rnd() * l.length)];
    var qui = Object.keys(DEMANDEURS), l = [];
    for (var k = 0; k < NB_CMD; k++) {
      var q = qui.splice(Math.floor(rnd() * qui.length), 1)[0], b = {};
      if (k === 0) b[tire(['salade', 'carotte', 'patate'])] = 2;
      else if (k === 1) { var a1 = tire(['salade', 'carotte', 'patate']), a2 = tire(['fraise', 'tomate', 'carotte', 'patate', 'salade'].filter(x => x !== a1)); b[a1] = 2; b[a2] = 1 + Math.floor(rnd() * 2); }
      else { var gros = tire(['fraise', 'tomate', 'tournesol', 'potiron']), petit = tire(['salade', 'carotte', 'patate']); b[gros] = LEGUMES[gros].recolte > 1 ? 2 : 1; b[petit] = 2; }
      l.push({ k: k, qui: q, b: b, etoiles: CMD_ETOILES[k], cadeau: k === 2 ? tire(CMD_CADEAUX) : null });
    }
    return l;
  }
  function enMots(b, court) {
    var l = ORDRE_LEG.filter(x => b[x]).map(x => court ? b[x] + ' ' + LEGUMES[x].ico : b[x] + ' ' + (b[x] > 1 ? LEGUMES[x].des : LEGUMES[x].un));
    return l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0] || '';
  }
  function majCommandes(e, j) { j = j || jourDe(); if (e.pot.cmd.j !== j) e.pot.cmd = { j: j, ok: {} }; }
  // Les commandes du jour, avec où on en est : { k, qui, nom, b, texte, texteCourt, etoiles, cadeau, faite, possible, manque }
  function commandes(e, j) {
    j = j || jourDe(); majCommandes(e, j);
    return commandesDuJour(j).map(C => {
      var H = HABITANTS[C.qui], fleur = Object.keys(C.b).some(x => LEGUMES[x].fleur);
      var manque = ORDRE_LEG.filter(x => (C.b[x] | 0) > (e.pot.pan[x] | 0)).reduce((o, x) => { o[x] = C.b[x] - (e.pot.pan[x] | 0); return o; }, {});
      return Object.assign({}, C, { nom: H.nom, ico: H.ico, faite: !!e.pot.cmd.ok[C.k], possible: !Object.keys(manque).length, manque: manque,
        texte: H.nom + ' voudrait ' + enMots(C.b) + ' ' + (fleur ? 'pour fleurir sa table' : DEMANDEURS[C.qui]) + '.', texteCourt: enMots(C.b, true) });
    });
  }
  function commandeDe(e, qui, j) { return commandes(e, j).find(C => C.qui === qui) || null; }
  // On livre une commande : le panier se vide d'autant. Renvoie { livre: commande, etoiles, cadeau } ou { erreur }
  function livrer(e, k, j) {
    var C = commandes(e, j)[k];
    if (!C) return { erreur: 'Pas de commande.' };
    if (C.faite) return { erreur: 'Déjà livrée aujourd\'hui.' };
    if (!C.possible) return { erreur: '🧺 Il te manque ' + enMots(C.manque) + '.' };
    Object.keys(C.b).forEach(x => { e.pot.pan[x] -= C.b[x]; if (!e.pot.pan[x]) delete e.pot.pan[x]; });
    e.pot.cmd.ok[k] = 1;
    if (C.cadeau) e.sac[C.cadeau.res] = Math.min(SAC_MAX, (e.sac[C.cadeau.res] | 0) + C.cadeau.n);
    return { livre: C, etoiles: C.etoiles, cadeau: C.cadeau };
  }

  return {
    HORAIRES: HORAIRES, heureDe: heureDe, ancre: ancre, occupation: occupation, dortIl: dortIl, mobile: mobile, placerHabitants: placerHabitants, vieHabitants: vieHabitants, calme: calme, habitantFixeEn: habitantFixeEn, ANCRES: ANCRES,
    CARRES: CARRES, LEGUMES: LEGUMES, ORDRE_LEG: ORDRE_LEG, PANIER_MAX: PANIER_MAX, carreEn: carreEn, carre: carre, potager: potager, planter: planter, arroser: arroser, cueillir: cueillir,
    commandesDuJour: commandesDuJour, commandes: commandes, commandeDe: commandeDe, livrer: livrer, enMots: enMots, CMD_ETOILES: CMD_ETOILES,
    TROUVAILLES: TROUVAILLES, trouvaille: trouvaille, trouvailles: trouvailles, saisonCal: saisonCal,
    RESSOURCES: RESSOURCES, ORDRE_RES: ORDRE_RES, SAC_MAX: SAC_MAX, RECOLTE: RECOLTE, OUTILS: OUTILS, FIOLES: FIOLES, BESACE_MAX: BESACE_MAX, DONJON_MAX: DONJON_MAX,
    LIEUX_FAB: LIEUX_FAB, RECETTES: RECETTES, livreTresors: livreTresors, PIC_TRESOR: PIC_TRESOR,
    jourDe: jourDe, pointEn: pointEn, pointOuvert: pointOuvert, pointVisible: pointVisible, prisAujourdhui: prisAujourdhui, gain: gain, recolter: recolter, assezPour: assezPour, besaceTotal: besaceTotal,
    ouvertFab: ouvertFab, recette: recette, etatRecette: etatRecette, fabriquer: fabriquer, prendreFioles: prendreFioles,
    BIOMES: BIOMES, biomeSaison: biomeSaison,
    NB_PARCELLES: NB_PARCELLES, PARCELLES: PARCELLES, placerVoisins: placerVoisins, parcelleDe: parcelleDe, defile: defile, nettoyerVoisins: nettoyerVoisins, parcelles: parcelles,
    W: W, H: H, EW: EW, EH: EH, LARG: LARG, HAUT: HAUT, GRAINE: GRAINE, VISION: VISION,
    ECRANS: ECRANS, BATIMENTS: BATIMENTS, ACTIONS: ACTIONS, HABITANTS: HABITANTS, CHAMPIGNONS: CHAMPIGNONS, LUCIOLES: LUCIOLES, JUMELLES: JUMELLES, QUETES: QUETES, ORDRE_QUETES: ORDRE_QUETES,
    colOuvert: colOuvert, zoneOuverte: zoneOuverte, jumellesVisibles: jumellesVisibles, gagnerDefi: gagnerDefi, belvedere: belvedere,
    prenable: prenable, lucioleVisible: lucioleVisible, passerelleOk: passerelleOk,
    OBSTACLES: OBSTACLES, POUVOIRS: POUVOIRS, POUVOIR_ESPECE: POUVOIR_ESPECE, VENTE: VENTE,
    ajouterEcran: ajouterEcran, retirerEcran: retirerEcran, ecranA: ecranA, ecrans: ecrans, bornes: bornes,
    hash: hash, tuile: tuile, ecran: ecran, ecranDe: ecranDe, habitantEn: habitantEn, libre: libre, ouvert: ouvert,
    nouvelEtat: nouvelEtat, charger: charger, bits: bits, estVu: estVu, reveler: reveler, devoiler: devoiler, partVue: partVue,
    etatQuete: etatQuete, champignonVisible: champignonVisible, verifier: verifier, accepter: accepter, rendre: rendre, marque: marque,
    queteSuivie: queteSuivie, consigne: consigne, cible: cible, pas: pas, parler: parler, tableau: tableau, agir: agir, fouiller: fouiller,
    PORTE: PORTE, nomTerres: nomTerres, saisonDe: saisonDe, genererTerres: genererTerres, terresPretes: terresPretes, changerSaison: changerSaison, traverser: traverser,
    semaineDe: semaineDe, rumeursDe: rumeursDe, trouverRumeur: trouverRumeur, carnet: carnet, majRumeurs: majRumeurs,
    expeditionEn: expeditionEn, LIEUX_EXPEDITION: LIEUX_EXPEDITION, failleEn: failleEn, failleFermee: failleFermee, defiFaille: defiFaille, resultatFaille: resultatFaille, NB_FAILLES: NB_FAILLES, points: points, BOSS_SANCTUAIRE: BOSS_SANCTUAIRE, bossSemaine: bossSemaine, sanctVaincu: sanctVaincu, defiSanct: defiSanct, majSanct: majSanct, SANCT_ETOILES: SANCT_ETOILES,
    NB_FAILLES_JOUR: NB_FAILLES_JOUR, RELIQUAIRE_MAX: RELIQUAIRE_MAX, FJ_ETOILES: FJ_ETOILES, FJ_RARETE: FJ_RARETE, majFaillesJour: majFaillesJour, failleJourEn: failleJourEn,
    failleJourFermee: failleJourFermee, defiFailleJour: defiFailleJour, etoilesFailleJour: etoilesFailleJour, tirerRelique: tirerRelique, prendreRelique: prendreRelique, difficultesOuvertes: difficultesOuvertes, casesFaille: casesFaille,
    feuEn: feuEn, feuAllume: feuAllume, allumer: allumer, destinations: destinations, voyager: voyager, monterTour: monterTour, trocsRestants: trocsRestants, PRIX_CARTE: PRIX_CARTE,
    ouvrirCoffreT: ouvrirCoffreT, infoTerres: infoTerres, dansTerres: dansTerres, regions: regions, regionDe: regionDe, partVueTerres: partVueTerres
  };
})();
if (typeof module !== 'undefined') module.exports = VL;
