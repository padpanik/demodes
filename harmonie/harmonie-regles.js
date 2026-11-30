// ================== HARMONIE : MOTEUR (version maison d'un jeu de rangement, 1 à 4 joueurs et plus) ==================
// Chacun a un plateau de 8 colonnes × 4 lignes, 32 jetons : 8 familles × valeurs 1 à 4, mélangés au départ (le même départ pour tous).
// Une carte Famille est révélée : chaque joueur échange un jeton de cette famille avec n'importe quel autre jeton de son plateau, en même temps.
// Colonne d'une seule famille : 1 cube et elle est verrouillée (ses jetons n'en sortent plus) ; rangée 1 à 4 de haut en bas : 1 cube de plus.
// Le premier à réunir une famille prend son cube doré (égalité au même tour : chacun le sien).
// Famille d'une colonne verrouillée pas encore rangée : on doit la ranger (échange dans la colonne) ; déjà rangée : joker (deux jetons au choix, ou passer).
// 24 cartes (3 par famille) : 18 à plusieurs, 24 seul ; seul, un plateau tout rangé avant la fin rapporte 1 point par carte restante.
// Chaque cube vaut un point. Règles du jeu d'origine relevées par Claude (30 novembre 2026) ; choix maison : même départ pour tous.
var HM = (function () {
  var COLS = 8, LIGNES = 4, NB = COLS * LIGNES;
  var FAMILLES = [
    { id: 'feu', nom: 'Feu', c: '#e8590c', c2: '#ffd8a8' },
    { id: 'flocon', nom: 'Flocon', c: '#339af0', c2: '#d0ebff' },
    { id: 'lune', nom: 'Lune', c: '#7048e8', c2: '#e5dbff' },
    { id: 'feuille', nom: 'Feuille', c: '#66a80f', c2: '#e9fac8' },
    { id: 'goutte', nom: 'Goutte', c: '#0c8599', c2: '#c5f6fa' },
    { id: 'etoile', nom: 'Étoile', c: '#e8a400', c2: '#fff3bf' },
    { id: 'fleur', nom: 'Fleur', c: '#d6336c', c2: '#ffdeeb' },
    { id: 'montagne', nom: 'Montagne', c: '#5f6b7a', c2: '#e9ecef' }
  ];
  var CARTES_PAR_FAMILLE = 3, CARTES_SALON = 18;

  function hasard(graine) {
    var a = graine >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function melanger(l, h) { for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(h() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  function colonne(k) { return k % COLS; }
  function casesColonne(c) { var l = []; for (var y = 0; y < LIGNES; y++) l.push(y * COLS + c); return l; }
  // Une colonne d'une seule famille : son numéro de famille, sinon -1 ; rangée = 1, 2, 3, 4 de haut en bas
  function familleColonne(p, c) { var f = p[c].f; return casesColonne(c).every(k => p[k].f === f) ? f : -1; }
  function rangee(p, c) { return casesColonne(c).every((k, y) => p[k].v === y + 1); }

  // Plateau de départ : aucune colonne déjà réunie
  function plateauDepart(h) {
    for (var essai = 0; essai < 100; essai++) {
      var l = [];
      FAMILLES.forEach((F, f) => { for (var v = 1; v <= 4; v++) l.push({ f: f, v: v }); });
      melanger(l, h);
      var ok = true;
      for (var c = 0; c < COLS; c++) if (familleColonne(l, c) >= 0) ok = false;
      if (ok) return l;
    }
    return l;
  }

  // joueurs : noms ; options : { graine, solo }
  function nouvellePartie(joueurs, options) {
    options = options || {};
    var graine = options.graine != null ? options.graine : Math.floor(Math.random() * 1e9), h = hasard(graine);
    var depart = plateauDepart(h), cartes = [];
    FAMILLES.forEach((F, f) => { for (var i = 0; i < CARTES_PAR_FAMILLE; i++) cartes.push(f); });
    melanger(cartes, h);
    var solo = !!options.solo || joueurs.length === 1;
    var e = { v: 1, graine: graine, solo: solo, joueurs: joueurs.slice(), plateaux: {}, cols: {}, dores: {}, joues: {}, dernier: {},
              pioche: solo ? cartes : cartes.slice(0, CARTES_SALON), total: solo ? cartes.length : CARTES_SALON, tour: 0, carte: null, phase: 'jeu', resultat: null };
    joueurs.forEach(j => { e.plateaux[j] = depart.map(x => ({ f: x.f, v: x.v })); e.cols[j] = new Array(COLS).fill(null); });
    retournerCarte(e);
    return e;
  }
  function retournerCarte(e) {
    e.carte = e.pioche.shift();
    e.tour++;
    e.joues = {};
    e.dernier = {};
  }

  // Ce que doit faire ce joueur avec la carte du tour : 'normal' (un jeton de la famille avec n'importe quel autre),
  // 'ranger' (sa colonne de cette famille, verrouillée mais pas rangée : échange dans la colonne), 'joker' (colonne rangée : deux jetons au choix, ou passer)
  function contrainte(e, j) {
    var cs = e.cols[j], c = cs.findIndex(x => x && x.f === e.carte);
    if (c < 0) return { mode: 'normal' };
    return { mode: cs[c].n >= 2 ? 'joker' : 'ranger', col: c };
  }
  function verrouillee(e, j, k) { return !!e.cols[j][colonne(k)]; }
  // Les cases qu'on peut toucher en premier, puis en second (après a)
  function premiers(e, j) {
    if (e.phase !== 'jeu' || e.joues[j] || e.joueurs.indexOf(j) < 0) return [];
    var C = contrainte(e, j), p = e.plateaux[j], l = [];
    for (var k = 0; k < NB; k++) {
      if (C.mode === 'ranger' ? colonne(k) === C.col : C.mode === 'joker' ? !verrouillee(e, j, k) : (p[k].f === e.carte && !verrouillee(e, j, k))) l.push(k);
    }
    return l;
  }
  function seconds(e, j, a) {
    if (premiers(e, j).indexOf(a) < 0) return [];
    var C = contrainte(e, j), l = [];
    for (var k = 0; k < NB; k++) {
      if (k === a) continue;
      if (C.mode === 'ranger' ? colonne(k) === C.col : !verrouillee(e, j, k)) l.push(k);
    }
    return l;
  }
  // Action d'un joueur : { type: 'echanger', a, b } ou { type: 'passer' } (joker seulement, ou rien de possible). Renvoie un message d'erreur ou null.
  function appliquer(e, j, act) {
    if (!act || e.phase !== 'jeu') return 'La partie est finie';
    if (e.joueurs.indexOf(j) < 0) return 'Tu ne joues pas';
    if (e.joues[j]) return 'Tu as déjà joué cette carte';
    var C = contrainte(e, j);
    if (act.type === 'passer') {
      if (C.mode !== 'joker' && premiers(e, j).length) return 'Il faut échanger un jeton';
      e.joues[j] = true; e.dernier[j] = { passe: true };
      return finTourSiPret(e);
    }
    if (act.type !== 'echanger') return 'Action inconnue';
    var a = act.a | 0, b = act.b | 0;
    if (seconds(e, j, a).indexOf(b) < 0) return 'Échange impossible';
    var p = e.plateaux[j], t = p[a]; p[a] = p[b]; p[b] = t;
    e.joues[j] = true;
    var d = e.dernier[j] = { a: a, b: b, cubes: [], cols0: JSON.parse(JSON.stringify(e.cols[j])) };
    verifierColonnes(e, j, d);
    return finTourSiPret(e);
  }
  // Colonnes réunies ou rangées par cet échange : cubes, verrou ; le cube doré se règle à la fin du tour (égalités)
  function verifierColonnes(e, j, d) {
    var p = e.plateaux[j], cs = e.cols[j];
    for (var c = 0; c < COLS; c++) {
      var x = cs[c];
      if (!x) {
        var f = familleColonne(p, c);
        if (f < 0) continue;
        cs[c] = x = { f: f, n: 1, t: e.tour };
        d.cubes.push({ c: c, f: f, reunie: true });
      }
      if (x.n < 2 && rangee(p, c)) { x.n = 2; d.cubes.push({ c: c, f: x.f, rangee: true }); }
    }
  }
  function plateauRange(e, j) { return e.cols[j].every(x => x && x.n >= 2); }
  function finTourSiPret(e) {
    if (e.joueurs.some(j => !e.joues[j])) return null;
    // Cubes dorés : les familles réunies ce tour-ci, que personne n'avait encore
    FAMILLES.forEach((F, f) => {
      if (e.dores[f]) return;
      var l = e.joueurs.filter(j => e.cols[j].some(x => x && x.f === f && x.t === e.tour));
      if (l.length) e.dores[f] = l;
    });
    var tousRanges = e.joueurs.every(j => plateauRange(e, j));
    if (!e.pioche.length || tousRanges) return finir(e);
    retournerCarte(e);
    return null;
  }
  function points(e, j) {
    var gris = e.cols[j].reduce((s, x) => s + (x ? x.n : 0), 0);
    var dores = Object.keys(e.dores).filter(f => e.dores[f].indexOf(j) >= 0).length;
    var bonus = e.solo && plateauRange(e, j) ? e.pioche.length : 0;
    return { gris: gris, dores: dores, bonus: bonus, total: gris + dores + bonus };
  }
  function finir(e) {
    e.phase = 'fin'; e.carte = null;
    var sc = {};
    e.joueurs.forEach(j => { sc[j] = points(e, j); });
    var max = Math.max.apply(null, e.joueurs.map(j => sc[j].total));
    e.resultat = { scores: sc, vainqueurs: e.joueurs.filter(j => sc[j].total === max), restantes: e.pioche.length };
    return null;
  }
  // Ce que voient les téléphones : tout sauf l'ordre de la pioche
  function vuePour(e) {
    var v = JSON.parse(JSON.stringify(e));
    v.nbPioche = e.pioche.length; delete v.pioche;
    return v;
  }
  // Annuler son coup tant que la carte n'est pas finie (à plusieurs : tant que tout le monde n'a pas joué)
  function annuler(e, j) {
    if (e.phase !== 'jeu' || !e.joues[j] || e.joueurs.indexOf(j) < 0) return 'Rien à annuler';
    var d = e.dernier[j];
    if (d && d.cols0) { var p = e.plateaux[j], t = p[d.a]; p[d.a] = p[d.b]; p[d.b] = t; e.cols[j] = d.cols0; }
    delete e.joues[j]; delete e.dernier[j];
    return null;
  }
  // Un absent : l'hôte le fait passer pour ce tour (il ne bouge rien)
  function passerPour(e, j) {
    if (e.phase !== 'jeu' || e.joues[j] || e.joueurs.indexOf(j) < 0) return 'Rien à passer';
    e.joues[j] = true; e.dernier[j] = { passe: true, absent: true };
    return finTourSiPret(e);
  }

  return { COLS: COLS, LIGNES: LIGNES, NB: NB, FAMILLES: FAMILLES, CARTES_SALON: CARTES_SALON, nouvellePartie: nouvellePartie, contrainte: contrainte,
           premiers: premiers, seconds: seconds, appliquer: appliquer, annuler: annuler, passerPour: passerPour, points: points, vuePour: vuePour, plateauRange: plateauRange,
           colonne: colonne, casesColonne: casesColonne, familleColonne: familleColonne, rangee: rangee, hasard: hasard };
})();
if (typeof module !== 'undefined') module.exports = HM;
