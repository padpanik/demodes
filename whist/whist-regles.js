// ================== WHIST : RÈGLES (whist belge « à la couleur », règles de Whisthub) ==================
// Utilisé par whist/index.html et whist/whist-robot.js ; testable avec Node (module.exports en bas).
//
// 4 joueurs, 52 cartes (de l'as au 2), 13 cartes chacun. Choix de l'utilisateur (14 décembre 2026) : les règles du site
// whisthub.com/fr/rules (paliers d'enchères, ordre et barème du site, tour de passe qui double la donne suivante, trou,
// « attendre », grande misère sans écart, misère étalée visible dès la fin des enchères, grand chelem).
//
// Cartes : rang + couleur, comme au Poker : 'As' (as de pique), 'Th' (10 de cœur), 'Qc', '2d'.
// Couleurs : s pique, h cœur, c trèfle, d carreau ; ordre des couleurs à valeur égale : ♥ > ♦ > ♣ > ♠.

var WH = (function () {
  var COULEURS = ['s', 'h', 'c', 'd'];                                   // noir / rouge alternés pour la main
  var NOMS_COULEURS = { s: 'pique', h: 'cœur', c: 'trèfle', d: 'carreau' };
  var FORCE_COULEUR = { s: 0, c: 1, d: 2, h: 3 };
  var RANGS = '23456789TJQKA';
  var NB_DONNES = [4, 8, 12, 16];                                         // multiples de 4 : chacun donne autant

  // ---------- Les contrats ----------
  // Types : E emballage (à deux, 8 à 13 plis), S seul (5 à 8), A abondance (9 à 12), GC grand chelem, TR trou,
  // PM petite misère, PI piccolo, GM grande misère, ME misère étalée. Les quatre derniers sans atout, à plusieurs possibles.
  var TYPES = {
    E:  { nom: 'Emballage', equipe: true, min: 8, max: 13 },
    S:  { nom: 'Seul', min: 5, max: 8 },
    PM: { nom: 'Petite misère', negatif: true, plis: 0, points: 6 },
    PI: { nom: 'Piccolo', negatif: true, plis: 1, points: 8 },
    A:  { nom: 'Abondance', min: 9, max: 12 },
    TR: { nom: 'Trou', equipe: true },
    GM: { nom: 'Grande misère', negatif: true, plis: 0, points: 12 },
    ME: { nom: 'Misère étalée', negatif: true, plis: 0, points: 24 },
    GC: { nom: 'Grand chelem', points: 60 }
  };
  var ORDRE_TYPES = ['E', 'S', 'PM', 'PI', 'A', 'TR', 'GM', 'ME', 'GC'];
  var NEGATIFS = ['PM', 'PI', 'GM', 'ME'];
  // L'échelle des enchères, du plus bas au plus haut (tableau de Whisthub) ; à égalité, la couleur la plus forte
  var ECHELLE = ['E8', 'S5', 'E9', 'S6', 'E10', 'S7', 'E11', 'PM', 'E12', 'S8', 'PI', 'E13', 'A9', 'TR', 'GM', 'A10', 'A11', 'ME', 'A12', 'GC'];
  // Points (par joueur de l'équipe, ou par adversaire pour qui joue seul)
  var PTS_E = { 8: 8, 9: 11, 10: 14, 11: 17, 12: 20, 13: 30 };           // selon les plis faits
  var PTS_S = { 5: 3, 6: 4, 7: 5, 8: 7 };                                 // selon le palier annoncé, +1 par pli en plus (jusqu'à 8)
  var PTS_A = { 9: 10, 10: 15, 11: 20, 12: 30 };                          // selon les plis faits (12 au plus) ; chute : le palier, sans plus

  // Le descriptif de chaque contrat, pour la fenêtre des enchères et les règles
  var DESCRIPTIFS = {
    E: { but: 'Faire au moins 8 plis à deux (jusqu\'à 13 si l\'on surenchérit).', detail: 'Un joueur propose une couleur, un autre l\'emballe : ils jouent ensemble, cette couleur en atout. Celui qui emballe parle pour l\'équipe et monte d\'un pli quand on enchérit au-dessus.', points: 'Chacun : 8 plis +8, 9 +11, 10 +14, 11 +17, 12 +20, 13 +30. Chute : de 11 (emballage 8) à 26 (emballage 13), +3 par pli manquant en plus.' },
    S: { but: 'Faire au moins 5 plis seul (jusqu\'à 8).', detail: 'Dans une couleur qu\'on a proposée (ou n\'importe laquelle si plus personne ne peut emballer). Après un seul, on reste lié à sa couleur.', points: 'Par adversaire : seul 5 +3, 6 +4, 7 +5, 8 +7, et +1 par pli en plus jusqu\'à 8. Chute : le palier +1, et +1 par pli manquant en plus.' },
    PM: { but: 'Ne faire aucun pli, après avoir écarté une carte.', detail: 'Sans atout. Chaque joueur écarte une carte face cachée, puis on joue 12 plis. Plusieurs joueurs peuvent la jouer en même temps.', points: '6 points par adversaire.' },
    PI: { but: 'Faire exactement 1 pli.', detail: 'Sans atout, seul contre les trois autres. Plusieurs joueurs peuvent le jouer en même temps.', points: '8 points par adversaire.' },
    A: { but: 'Faire au moins 9 plis seul (jusqu\'à 12).', detail: 'Seulement si l\'on n\'a encore rien annoncé. On choisit son atout et l\'on entame.', points: 'Par adversaire : 9 plis +10, 10 +15, 11 +20, 12 et plus +30. Chute : 10, 15, 20 ou 30 selon le palier annoncé.' },
    TR: { but: 'Faire au moins 8 plis à deux.', detail: 'Annoncé d\'office par qui a 3 as : il joue avec celui qui a le 4ᵉ as, dont la couleur est l\'atout (avec les 4 as : le roi de cœur, et cœur atout). Le partenaire peut changer d\'atout : il faut alors 9 plis. Le joueur qui a l\'as d\'atout l\'entame. On peut enchérir au-dessus.', points: 'Chacun : +16, ou +30 avec les 13 plis. Chute : 16.' },
    GM: { but: 'Ne faire aucun pli.', detail: 'Sans atout, sur les 13 plis, sans écart. Plusieurs joueurs peuvent la jouer en même temps.', points: '12 points par adversaire.' },
    ME: { but: 'Ne faire aucun pli, cartes étalées.', detail: 'Comme la grande misère, mais le joueur pose sa main face visible sur la table dès la fin des enchères.', points: '24 points par adversaire.' },
    GC: { but: 'Faire les 13 plis seul.', detail: 'Seulement si l\'on n\'a encore rien annoncé (ou après sa propre abondance). On choisit son atout et l\'on entame.', points: '60 points par adversaire.' }
  };

  // ---------- Cartes ----------
  function paquet() {
    var l = [];
    COULEURS.forEach(function (s) { for (var r = 0; r < 13; r++) l.push(RANGS.charAt(r) + s); });
    return l;
  }
  function couleur(c) { return c.charAt(1); }
  function valeur(c) { return RANGS.indexOf(c.charAt(0)) + 2; }          // 2 à 14 (as)
  function nomValeur(c) {
    var v = valeur(c);
    return v === 14 ? 'l\'as' : v === 13 ? 'le roi' : v === 12 ? 'la dame' : v === 11 ? 'le valet' : 'le ' + v;
  }
  function nomCarte(c) { return nomValeur(c) + ' de ' + NOMS_COULEURS[couleur(c)]; }
  function nomCouleur(s) { return NOMS_COULEURS[s] || ''; }
  // Le nom d'une enchère ou d'un contrat : { t, n } → « Emballage 9 », « Seul 6 », « Petite misère »
  function nomOffre(o) {
    if (!o) return '';
    if (o.t === 'P') return 'Proposition';
    return TYPES[o.t].nom + (o.n && o.t !== 'TR' ? ' ' + o.n : '');
  }
  // Main rangée par couleur (pique, cœur, trèfle, carreau), du 2 à l'as ; l'atout d'abord s'il y en a un
  function trier(l, atout) {
    var ordre = COULEURS.slice();
    if (atout) { ordre.splice(ordre.indexOf(atout), 1); ordre.unshift(atout); }
    return l.slice().sort(function (a, b) { return (ordre.indexOf(couleur(a)) - ordre.indexOf(couleur(b))) * 20 + valeur(a) - valeur(b); });
  }

  function hasard(graine) {
    var s = graine >>> 0 || 1;
    return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function melanger(l, h) { for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(h() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }
  function copie(o) { return JSON.parse(JSON.stringify(o)); }

  function normaliserOptions(o) {
    o = o || {};
    return {
      donnes: NB_DONNES.indexOf(o.donnes) >= 0 ? o.donnes : 8,
      niveau: [1, 2, 3].indexOf(o.niveau) >= 0 ? o.niveau : 2               // niveau des ordinateurs
    };
  }

  // ---------- Partie ----------
  // joueurs : 4 noms ; options : normaliserOptions ; graine facultative (tests) ;
  // humains (facultatif) : les joueurs qui disent « Prêt » après chaque pli
  function nouvellePartie(joueurs, options, graine, humains) {
    if (joueurs.length !== 4) throw new Error('Whist : 4 joueurs');
    var e = { v: 2, opts: normaliserOptions(options), joueurs: joueurs.slice(), n: 4, graine: graine || Math.floor(Math.random() * 1e9),
              donne: 0, essai: 0, donneur: Math.floor(hasard((graine || 7) * 3)() * 4), scores: {}, historique: [], double: false };
    joueurs.forEach(function (j) { e.scores[j] = 0; });
    e.humains = (humains || []).filter(function (h) { return joueurs.indexOf(h) >= 0; });
    e.donneur = (e.donneur + 3) % 4;          // nouvelleDonne le fait tourner
    nouvelleDonne(e, true);
    return e;
  }
  // suivante : nouvelle donne (on change de donneur) ; sinon tour de passe : le même donneur redonne
  function nouvelleDonne(e, suivante) {
    if (suivante) { e.donne++; e.donneur = (e.donneur + 1) % 4; e.redonnes = 0; } else { e.redonnes = (e.redonnes || 0) + 1; e.double = true; }
    e.essai++;
    var h = hasard(e.graine + e.essai * 7919), cartes = melanger(paquet(), h);
    e.mains = {};
    e.joueurs.forEach(function (j, k) { e.mains[j] = trier(cartes.slice(k * 13, (k + 1) * 13)); });
    e.phase = 'encheres';
    e.encheres = [];                    // [{ j, c, s, n }] dans l'ordre
    e.offres = [];                      // propositions et contrats en cours : { t, j: [joueurs], s, n }
    e.passe = {}; e.lie = {}; e.neg = {}; e.aParle = {}; e.attend = {}; e.propos = {};
    e.expiree = null;                   // { j, s } : la proposition de ce joueur n'a pas été emballée avant qu'il reparle
    e.contrat = null; e.niveau = null; e.objectif = null; e.atout = null; e.declarants = []; e.trou = null; e.entameForcee = null;
    e.ecarts = {}; e.plis = []; e.pli = []; e.entameur = null; e.pause = false; e.prets = {}; delete e.aCompter;
    e.resultat = null;
    // Trou : 3 ou 4 as dans une main, annoncé d'office (on peut enchérir au-dessus)
    e.joueurs.forEach(function (j) {
      var as = e.mains[j].filter(function (c) { return valeur(c) === 14; });
      if (as.length < 3 || e.trou) return;
      var carte, s;
      if (as.length === 3) { s = COULEURS.filter(function (x) { return as.indexOf('A' + x) < 0; })[0]; carte = 'A' + s; }
      else { s = 'h'; for (var v = 13; v >= 2; v--) { carte = RANGS.charAt(v - 2) + 'h'; if (e.mains[j].indexOf(carte) < 0) break; } }
      var p = e.joueurs.filter(function (x) { return e.mains[x].indexOf(carte) >= 0; })[0];
      e.trou = { j: j, partenaire: p, carte: carte, as: as.length };
      e.offres.push({ t: 'TR', j: [j, p], s: s });
      e.aParle[j] = e.aParle[p] = true;
    });
    e.tour = idx(e, e.joueurs[e.donneur]);
    avancerParole(e);
  }
  function idx(e, j) { return e.joueurs.indexOf(j); }
  function joueurDuTour(e) { return e.joueurs[e.tour]; }
  function aGauche(e) { return e.joueurs[(e.donneur + 1) % 4]; }

  // ---------- Rang des enchères ----------
  function cle(o) { return o.t === 'E' || o.t === 'S' || o.t === 'A' ? o.t + o.n : o.t; }
  function rang(o) {
    if (!o || o.t === 'P') return -1;
    var k = ECHELLE.indexOf(cle(o));
    return k * 4 + (o.s && (o.t === 'E' || o.t === 'S' || o.t === 'A' || o.t === 'GC') ? FORCE_COULEUR[o.s] : 0);
  }
  function meilleure(e) {
    var b = null;
    e.offres.forEach(function (o) { if (o.t !== 'P' && (!b || rang(o) > rang(b))) b = o; });
    return b;
  }
  function offreDe(e, j) { return e.offres.filter(function (o) { return o.t !== 'P' && o.j.indexOf(j) >= 0; })[0] || null; }
  function propositionDe(e, j) { return e.offres.filter(function (o) { return o.t === 'P' && o.j[0] === j; })[0] || null; }
  // Le plus petit palier de ce type dans cette couleur qui passe au-dessus de la meilleure enchère (ou null)
  function palier(e, t, s) {
    var rb = rang(meilleure(e)), T = TYPES[t];
    for (var n = T.min; n <= T.max; n++) if (rang({ t: t, n: n, s: s }) > rb) return n;
    return null;
  }
  function aLaCouleur(e, j, s) { return e.mains[j].some(function (c) { return couleur(c) === s; }); }

  // ---------- Enchères ----------
  // Peut parler : ni passé, ni tenant de la meilleure enchère, ni proposeur d'une équipe (c'est celui qui emballe qui parle)
  function peutParler(e, j) {
    if (e.passe[j]) return false;
    var o = offreDe(e, j);
    if (o && o === meilleure(e)) return false;
    if (o && (o.t === 'E' || o.t === 'TR') && o.j[0] === j) return false;
    return true;
  }
  function avancerParole(e) {
    for (var k = 1; k <= 4; k++) {
      var t = (e.tour + k) % 4, j = e.joueurs[t];
      if (!peutParler(e, j)) continue;
      e.tour = t;
      // Sa proposition n'a pas été emballée : elle tombe
      var p = propositionDe(e, j);
      e.expiree = null;
      if (p) { e.offres.splice(e.offres.indexOf(p), 1); e.expiree = { j: j, s: p.s }; }
      if (e.attend[j] && !annoncesPossibles(e).some(function (a) { return a.c !== 'passe'; })) { journal(e, j, { c: 'passe' }); e.passe[j] = true; continue; }
      return;
    }
    finEncheres(e);
  }
  function journal(e, j, a) { e.encheres.push({ j: j, c: a.c, s: a.s, n: a.n }); }
  // Les annonces permises au joueur du tour : [{ c, s, n, j }]
  //   c : 'passe', 'attendre', 'proposer' (s), 'emballer' (s, n, j = proposeur), 'monter' (n), 'seul' (s, n), 'abondance' (s, n), 'chelem' (s),
  //   ou un contrat négatif 'PM', 'PI', 'GM', 'ME'
  function annoncesPossibles(e) {
    if (e.phase !== 'encheres') return [];
    var j = joueurDuTour(e), b = meilleure(e), rb = rang(b), l = [{ c: 'passe' }], o = offreDe(e, j);
    var emballer = function () {
      e.offres.forEach(function (p) {
        if (p.t !== 'P' || p.j[0] === j || !aLaCouleur(e, j, p.s)) return;
        var n = palier(e, 'E', p.s);
        if (n) l.push({ c: 'emballer', s: p.s, n: n, j: p.j[0] });
      });
    };
    if (e.attend[j]) { emballer(); return l; }
    // Équipe dépassée : celui qui a emballé monte d'un palier ou passe
    if (o && o.t === 'E') { var m = palier(e, 'E', o.s); if (m) l.push({ c: 'monter', s: o.s, n: m }); return l; }
    if (o && (o.t === 'TR' || o.t === 'GC')) return l;
    // Lié à sa couleur (seul, abondance, ou équipe dont le partenaire a passé)
    if (o && o.t === 'A') {
      var na = palier(e, 'A', o.s); if (na) l.push({ c: 'abondance', s: o.s, n: na });
      if (rang({ t: 'GC', s: o.s }) > rb) l.push({ c: 'chelem', s: o.s });
      return l;
    }
    if (e.lie[j]) { var ns = palier(e, 'S', e.lie[j]); if (ns) l.push({ c: 'seul', s: e.lie[j], n: ns }); return l; }
    if (e.neg[j]) {
      NEGATIFS.forEach(function (t) { if (rang({ t: t }) > rb || (b && b.t === t && b.j.indexOf(j) < 0)) l.push({ c: t }); });
      return l;
    }
    // Joueur libre
    if (j === aGauche(e) && !e.encheres.some(function (x) { return x.j === j; })) l.push({ c: 'attendre' });
    COULEURS.forEach(function (s) {
      var deja = e.offres.some(function (x) { return (x.t === 'P' || x.t === 'E') && x.s === s; });
      if (!deja && ((e.propos[j] || {})[s] || 0) < 2 && aLaCouleur(e, j, s) && palier(e, 'E', s)) l.push({ c: 'proposer', s: s });
    });
    emballer();
    var autresLibres = e.joueurs.some(function (x) { return x !== j && !e.passe[x] && !offreDe(e, x) && !e.lie[x] && !e.neg[x]; });
    COULEURS.forEach(function (s) {
      if (autresLibres && !(e.propos[j] || {})[s]) return;
      var n = palier(e, 'S', s);
      if (n) l.push({ c: 'seul', s: s, n: n });
    });
    if (!e.aParle[j]) {
      COULEURS.forEach(function (s) { var n = palier(e, 'A', s); if (n) l.push({ c: 'abondance', s: s, n: n }); });
      COULEURS.forEach(function (s) { if (rang({ t: 'GC', s: s }) > rb) l.push({ c: 'chelem', s: s }); });
    }
    NEGATIFS.forEach(function (t) { if (rang({ t: t }) > rb || (b && b.t === t)) l.push({ c: t }); });
    return l;
  }
  function memeAnnonce(a, b) { return a.c === b.c && (a.s || null) === (b.s || null) && (a.j || null) === (b.j || null); }
  function encherir(e, j, act) {
    var poss = annoncesPossibles(e).filter(function (a) { return memeAnnonce(a, act); })[0];
    if (!poss) return 'Annonce impossible';
    var o = offreDe(e, j), b = meilleure(e);
    journal(e, j, poss);
    if (poss.c !== 'attendre') e.attend[j] = false;
    switch (poss.c) {
      case 'passe':
        e.passe[j] = true;
        if (o && o.t === 'E') { e.offres.splice(e.offres.indexOf(o), 1); e.lie[o.j[0]] = o.s; }     // le proposeur reste lié à sa couleur
        else if (o && o.j.length > 1 && NEGATIFS.indexOf(o.t) >= 0) o.j.splice(o.j.indexOf(j), 1);
        else if (o) e.offres.splice(e.offres.indexOf(o), 1);
        break;
      case 'attendre': e.attend[j] = true; break;
      case 'proposer':
        e.offres.push({ t: 'P', j: [j], s: poss.s });
        e.propos[j] = e.propos[j] || {}; e.propos[j][poss.s] = (e.propos[j][poss.s] || 0) + 1;
        e.aParle[j] = true;
        break;
      case 'emballer':
        e.offres = e.offres.filter(function (p) { return !(p.t === 'P' && p.j[0] === poss.j); });
        e.offres.push({ t: 'E', j: [poss.j, j], s: poss.s, n: poss.n });
        e.aParle[j] = true;
        break;
      case 'monter': o.n = poss.n; break;
      case 'seul':
        if (o && o.t === 'S') o.n = poss.n;
        else e.offres.push({ t: 'S', j: [j], s: poss.s, n: poss.n });
        e.lie[j] = poss.s; e.aParle[j] = true;
        break;
      case 'abondance':
        if (o && o.t === 'A') o.n = poss.n;
        else e.offres.push({ t: 'A', j: [j], s: poss.s, n: poss.n });
        e.aParle[j] = true;
        break;
      case 'chelem':
        if (o) e.offres.splice(e.offres.indexOf(o), 1);
        e.offres.push({ t: 'GC', j: [j], s: poss.s });
        e.aParle[j] = true;
        break;
      default:            // contrat négatif : on rejoint le même, ou l'on monte
        if (o) { if (o.j.length > 1) o.j.splice(o.j.indexOf(j), 1); else e.offres.splice(e.offres.indexOf(o), 1); }
        if (b && b.t === poss.c && b !== o) b.j.push(j);
        else e.offres.push({ t: poss.c, j: [j] });
        e.neg[j] = true; e.aParle[j] = true;
    }
    avancerParole(e);
    return null;
  }
  function finEncheres(e) {
    var m = meilleure(e);
    e.expiree = null;
    if (!m) {
      // Tour de passe : le même donneur redonne, la donne suivante compte double
      e.resultat = { passe: true, gains: {} };
      e.joueurs.forEach(function (j) { e.resultat.gains[j] = 0; });
      e.phase = 'finDonne';
      return;
    }
    e.contrat = m.t; e.niveau = m.n || null; e.declarants = m.j.slice();
    e.atout = TYPES[m.t].negatif ? null : m.s;
    e.objectif = m.t === 'GC' ? 13 : m.t === 'TR' ? 8 : m.n || null;
    if (m.t === 'TR') { e.phase = 'trouAtout'; e.tour = idx(e, m.j[1]); return; }
    if (m.t === 'PM') { e.phase = 'ecart'; e.tour = (e.donneur + 1) % 4; return; }
    commencerJeu(e);
  }
  function commencerJeu(e) {
    e.phase = 'jeu';
    e.entameForcee = null;
    if (e.contrat === 'A' || e.contrat === 'GC') e.entameur = idx(e, e.declarants[0]);
    else if (e.contrat === 'TR') {
      // L'as d'atout est entamé par qui l'a ; avec 4 as et cœur gardé, le partenaire entame son plus haut cœur
      var as = 'A' + e.atout, qui = e.joueurs.filter(function (j) { return e.mains[j].indexOf(as) >= 0; })[0];
      if (qui) { e.entameur = idx(e, qui); e.entameForcee = as; }
      else {
        var p = e.declarants[1], c = trier(e.mains[p].filter(function (x) { return couleur(x) === e.atout; })).pop();
        e.entameur = idx(e, p); e.entameForcee = c || null;
      }
    } else e.entameur = (e.donneur + 1) % 4;
    e.tour = e.entameur;
    e.pli = [];
    e.joueurs.forEach(function (j) { e.mains[j] = trier(e.mains[j], e.atout); });
  }

  // ---------- Jeu de la carte : on fournit si l'on peut, sinon on joue ce qu'on veut (pas d'obligation de couper) ----------
  function coupsLegaux(e, j) {
    var main = e.mains[j] || [];
    if (e.phase !== 'jeu' || e.pause || joueurDuTour(e) !== j) return [];
    if (!e.pli.length) return !e.plis.length && e.entameForcee && main.indexOf(e.entameForcee) >= 0 ? [e.entameForcee] : main.slice();
    var dem = couleur(e.pli[0].c), memes = main.filter(function (c) { return couleur(c) === dem; });
    return memes.length ? memes : main.slice();
  }
  function gagnantPli(pli, atout) {
    var dem = couleur(pli[0].c), best = 0, bv = -1;
    pli.forEach(function (x, k) {
      var v = couleur(x.c) === atout ? 100 + valeur(x.c) : couleur(x.c) === dem ? valeur(x.c) : -1;
      if (v > bv) { bv = v; best = k; }
    });
    return best;
  }
  function camp(e, j) { return e.declarants.indexOf(j) >= 0 ? 'attaque' : 'defense'; }
  function plisDe(e, j) { return e.plis.filter(function (p) { return p.gagnant === j; }).length; }
  // Misère étalée : les mains des déclarants sont posées sur la table dès la fin des enchères
  function etalees(e) { return e.contrat === 'ME' && e.phase === 'jeu' ? e.declarants.slice() : []; }

  // ---------- Actions ----------
  // { type: 'encherir', c, s, j } | { type: 'atout', s } (trou) | { type: 'ecarter', carte } | { type: 'jouer', carte } | { type: 'pret' }
  function appliquer(e, j, act) {
    if (!act) return 'Action vide';
    if (['encheres', 'trouAtout', 'ecart', 'jeu'].indexOf(e.phase) < 0) return 'La donne est finie';
    if (act.type === 'pret') return pret(e, j, act);
    if (e.pause) return 'On attend que tout le monde soit prêt';
    if (joueurDuTour(e) !== j) return 'Ce n\'est pas ton tour';
    if (act.type === 'encherir') return e.phase === 'encheres' ? encherir(e, j, act) : 'Les enchères sont finies';
    if (act.type === 'atout') {
      // Trou : le partenaire garde l'atout (8 plis) ou en change (9 plis)
      if (e.phase !== 'trouAtout') return 'Pas de choix d\'atout maintenant';
      if (COULEURS.indexOf(act.s) < 0) return 'Couleur inconnue';
      if (act.s !== e.atout) { e.atout = act.s; e.objectif = 9; }
      e.encheres.push({ j: j, c: 'atout', s: act.s });
      commencerJeu(e);
      return null;
    }
    if (act.type === 'ecarter') {
      if (e.phase !== 'ecart') return 'Pas d\'écart maintenant';
      if ((e.mains[j] || []).indexOf(act.carte) < 0) return 'Carte absente';
      e.mains[j] = e.mains[j].filter(function (x) { return x !== act.carte; });
      e.ecarts[j] = act.carte;
      if (Object.keys(e.ecarts).length >= 4) commencerJeu(e);
      else e.tour = (e.tour + 1) % 4;
      return null;
    }
    if (act.type === 'jouer') {
      if (coupsLegaux(e, j).indexOf(act.carte) < 0) return 'Carte impossible à jouer';
      e.mains[j] = e.mains[j].filter(function (c) { return c !== act.carte; });
      e.pli.push({ j: j, c: act.carte });
      if (e.pli.length < 4) { e.tour = (e.tour + 1) % 4; return null; }
      finirPli(e);
      return null;
    }
    return 'Action inconnue';
  }
  // L'issue est-elle connue ? (on arrête alors la donne : inutile de jouer les plis qui restent)
  function issueConnue(e) {
    var T = TYPES[e.contrat], reste = e.mains[e.joueurs[0]].length;
    if (!reste) return true;
    if (T.negatif) return e.declarants.every(function (d) { return plisDe(e, d) > T.plis; });
    var faits = e.declarants.reduce(function (s, j) { return s + plisDe(e, j); }, 0);
    if (e.contrat === 'GC') return faits < e.plis.length;
    if (e.contrat === 'A' || e.contrat === 'TR') return faits + reste < e.objectif;      // chute sans montant variable
    return false;
  }
  function finirPli(e) {
    var pli = e.pli, g = pli[gagnantPli(pli, e.atout)].j;
    e.plis.push({ cartes: pli.slice(), gagnant: g, entameur: pli[0].j });
    e.pli = [];
    e.tour = idx(e, g);
    var fin = issueConnue(e);
    // Pause après chaque pli : le jeu reprend quand chaque joueur humain a dit « Prêt » (comme au Tarot)
    if (e.humains && e.humains.length) { e.pause = true; e.prets = {}; if (fin) e.aCompter = true; return; }
    if (fin) compter(e);
  }
  function pret(e, j, act) {
    if (!e.pause) return 'Pas de pause';
    if (act.tous) e.pause = false;
    else {
      e.prets[j] = true;
      if (e.humains.every(function (h) { return e.prets[h]; })) e.pause = false;
    }
    if (!e.pause) { e.prets = {}; if (e.aCompter) { delete e.aCompter; compter(e); } }
    return null;
  }

  // ---------- Compte (barème de Whisthub, à somme nulle) ----------
  // Valeur pour un joueur de l'équipe, ou par adversaire pour qui joue seul
  function valeurContrat(t, n, objectif, p) {
    if (t === 'E') return p >= n ? PTS_E[p] : -(3 * (2 * n - p) - 16);
    if (t === 'S') return p >= n ? PTS_S[n] + Math.min(p, 8) - n : -(PTS_S[n] + n - p);
    if (t === 'A') return p >= n ? PTS_A[Math.min(p, 12)] : -PTS_A[n];
    if (t === 'GC') return p === 13 ? 60 : -60;
    if (t === 'TR') return p >= objectif ? (p === 13 ? 30 : 16) : -16;
    var T = TYPES[t];
    return p === T.plis ? T.points : -T.points;
  }
  function compter(e) {
    var T = TYPES[e.contrat], gains = {}, plis = {}, d = e.declarants, mult = e.double ? 2 : 1;
    e.joueurs.forEach(function (j) { gains[j] = 0; plis[j] = plisDe(e, j); });
    var r = { contrat: e.contrat, niveau: e.niveau, objectif: e.objectif, atout: e.atout, declarants: d.slice(), plis: plis, details: [], trou: e.trou, double: mult > 1 };
    if (T.negatif) {
      // Chaque déclarant compte pour lui : il reçoit (ou paie) le montant de chacun des trois autres
      d.forEach(function (j) {
        var X = valeurContrat(e.contrat, null, null, plis[j]) * mult;
        e.joueurs.forEach(function (x) { gains[x] += x === j ? 3 * X : -X; });
        r.details.push({ j: j, reussi: X > 0, plis: plis[j], points: X });
      });
      r.reussi = r.details.every(function (x) { return x.reussi; });
    } else {
      var faits = d.reduce(function (s, j) { return s + plis[j]; }, 0), X = valeurContrat(e.contrat, e.niveau, e.objectif, faits) * mult;
      if (T.equipe) e.joueurs.forEach(function (j) { gains[j] = d.indexOf(j) >= 0 ? X : -X; });
      else e.joueurs.forEach(function (j) { gains[j] = j === d[0] ? 3 * X : -X; });
      r.faits = faits; r.reussi = X > 0; r.ecart = Math.abs(faits - e.objectif); r.points = X;
    }
    e.double = false;
    e.joueurs.forEach(function (j) { e.scores[j] += gains[j]; });
    r.gains = gains;
    e.resultat = r;
    e.historique.push({ donne: e.donne, contrat: e.contrat, niveau: e.niveau, atout: e.atout, declarants: d.slice(), reussi: r.reussi, double: r.double, gains: gains });
    e.phase = e.donne >= e.opts.donnes ? 'finPartie' : 'finDonne';
  }
  function donneSuivante(e) {
    if (e.phase !== 'finDonne') return 'La donne n\'est pas finie';
    nouvelleDonne(e, !(e.resultat && e.resultat.passe));
    return null;
  }
  function classement(e) { return e.joueurs.slice().sort(function (a, b) { return e.scores[b] - e.scores[a]; }); }
  function vainqueurs(e) {
    var m = Math.max.apply(null, e.joueurs.map(function (j) { return e.scores[j]; }));
    return e.joueurs.filter(function (j) { return e.scores[j] === m; });
  }

  // ---------- Ce que voit un joueur ----------
  // Sa main ; les mains étalées de la misère étalée ; son écart ; tout à la fin de la donne
  function vuePour(e, j) {
    var v = copie(e), fini = e.phase === 'finDonne' || e.phase === 'finPartie', vues = etalees(e);
    v.nbMains = {};
    e.joueurs.forEach(function (x) { v.nbMains[x] = e.mains[x].length; if (x !== j && !fini && vues.indexOf(x) < 0) v.mains[x] = []; });
    if (!fini) { v.ecarts = {}; if (e.ecarts[j]) v.ecarts[j] = e.ecarts[j]; v.nbEcarts = Object.keys(e.ecarts).length; }
    v.etalees = vues;
    delete v.graine;
    return v;
  }
  // Les fonctions qui lisent les mains (annoncesPossibles) marchent aussi sur une vue : la main du joueur du tour y est

  return {
    COULEURS: COULEURS, NOMS_COULEURS: NOMS_COULEURS, FORCE_COULEUR: FORCE_COULEUR, RANGS: RANGS, NB_DONNES: NB_DONNES, TYPES: TYPES,
    ORDRE_TYPES: ORDRE_TYPES, NEGATIFS: NEGATIFS, ECHELLE: ECHELLE, DESCRIPTIFS: DESCRIPTIFS, PTS_E: PTS_E, PTS_S: PTS_S, PTS_A: PTS_A,
    paquet: paquet, couleur: couleur, valeur: valeur, nomCarte: nomCarte, nomValeur: nomValeur, nomCouleur: nomCouleur, nomOffre: nomOffre, trier: trier,
    hasard: hasard, melanger: melanger, copie: copie, normaliserOptions: normaliserOptions, rang: rang, meilleure: meilleure, offreDe: offreDe,
    nouvellePartie: nouvellePartie, donneSuivante: donneSuivante, annoncesPossibles: annoncesPossibles, coupsLegaux: coupsLegaux, valeurContrat: valeurContrat,
    gagnantPli: gagnantPli, camp: camp, plisDe: plisDe, etalees: etalees, appliquer: appliquer, classement: classement, vainqueurs: vainqueurs,
    vuePour: vuePour, joueurDuTour: joueurDuTour, aGauche: aGauche
  };
})();
if (typeof module !== 'undefined') module.exports = WH;
