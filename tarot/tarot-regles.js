// ================== TAROT : RÈGLES (version maison du tarot français, règles officielles) ==================
// Utilisé par tarot/index.html et tarot/tarot-robot.js ; testable avec Node (module.exports en bas).
//
// 78 cartes : 4 couleurs de 14 cartes (1 à 10, valet, cavalier, dame, roi), 21 atouts et l'Excuse.
// 3, 4 ou 5 joueurs. Enchères (prise, garde, garde sans, garde contre), chien et écart, appel d'un roi à 5,
// poignées, petit au bout, chelem (chaque prime désactivable en option). Partie en un nombre de donnes choisi.
//
// Cartes : 'P7' (pique), 'C14' (roi de cœur), 'T' trèfle, 'K' carreau ; 'A1' à 'A21' les atouts ; 'E' l'Excuse.
// Les points se comptent en demi-points (×2) pour rester entiers : 91 points = 182 demi-points.

var TA = (function () {
  var COULEURS = ['P', 'C', 'T', 'K'];                                   // alternance noir / rouge pour la main
  var NOMS_COULEURS = { P: 'pique', C: 'cœur', T: 'trèfle', K: 'carreau' };
  var NOMS_HONNEURS = { 11: 'Valet', 12: 'Cavalier', 13: 'Dame', 14: 'Roi' };
  var ENCHERES = ['passe', 'prise', 'garde', 'sans', 'contre'];
  var NOMS_ENCHERES = { passe: 'Passe', prise: 'Prise', garde: 'Garde', sans: 'Garde sans', contre: 'Garde contre' };
  var MULT = { prise: 1, garde: 2, sans: 4, contre: 6 };
  var CONTRAT = [56, 51, 41, 36];                                          // selon le nombre de bouts du preneur
  var POIGNEES = { 3: [13, 15, 18], 4: [10, 13, 15], 5: [8, 10, 13] };     // simple, double, triple
  var PRIMES_POIGNEE = [20, 30, 40];
  var NOMS_POIGNEE = ['Poignée', 'Double poignée', 'Triple poignée'];
  var DONNE = { 3: { main: 24, chien: 6 }, 4: { main: 18, chien: 6 }, 5: { main: 15, chien: 3 } };
  var NB_DONNES = [5, 10, 15, 20];

  // ---------- Cartes ----------
  function paquet() {
    var l = [];
    COULEURS.forEach(function (s) { for (var r = 1; r <= 14; r++) l.push(s + r); });
    for (var a = 1; a <= 21; a++) l.push('A' + a);
    l.push('E');
    return l;
  }
  function estAtout(c) { return c.charAt(0) === 'A'; }
  function couleur(c) { return c === 'E' ? 'E' : c.charAt(0); }        // 'A' pour les atouts
  function rang(c) { return c === 'E' ? 0 : parseInt(c.slice(1), 10); }
  function estBout(c) { return c === 'A1' || c === 'A21' || c === 'E'; }
  function demiPoints(c) {
    if (estBout(c)) return 9;
    if (estAtout(c)) return 1;
    var r = rang(c);
    return r === 14 ? 9 : r === 13 ? 7 : r === 12 ? 5 : r === 11 ? 3 : 1;
  }
  function nomCarte(c) {
    if (c === 'E') return 'l\'Excuse';
    if (estAtout(c)) return c === 'A1' ? 'le Petit' : 'le ' + rang(c) + ' d\'atout';
    var r = rang(c);
    return (NOMS_HONNEURS[r] ? (r === 13 ? 'la Dame' : 'le ' + NOMS_HONNEURS[r]) : 'le ' + (r === 1 ? 'as' : r)) + ' de ' + NOMS_COULEURS[couleur(c)];
  }
  // Ordre de rangement d'une main : couleurs (noir / rouge alternés) puis atouts, l'Excuse au bout
  function cleTri(c) { return c === 'E' ? 999 : estAtout(c) ? 500 + rang(c) : COULEURS.indexOf(couleur(c)) * 20 + rang(c); }
  function trier(l) { return l.slice().sort(function (a, b) { return cleTri(a) - cleTri(b); }); }

  function hasard(graine) {
    var s = graine >>> 0 || 1;
    return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function melanger(l, h) { for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(h() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }
  function copie(o) { return JSON.parse(JSON.stringify(o)); }

  function normaliserOptions(o) {
    o = o || {};
    return {
      donnes: NB_DONNES.indexOf(o.donnes) >= 0 ? o.donnes : 10,
      poignees: o.poignees !== false, petitBout: o.petitBout !== false, chelem: o.chelem !== false,
      niveau: [1, 2, 3, 4].indexOf(o.niveau) >= 0 ? o.niveau : 2            // niveau des ordinateurs
    };
  }

  // ---------- Partie ----------
  // joueurs : 3 à 5 noms ; options : normaliserOptions ; graine facultative (tests)
  // humains (facultatif) : les joueurs qui doivent dire « Prêt » après chaque pli
  function nouvellePartie(joueurs, options, graine, humains) {
    var n = joueurs.length;
    if (n < 3 || n > 5) throw new Error('Tarot : 3 à 5 joueurs');
    var e = { v: 1, opts: normaliserOptions(options), joueurs: joueurs.slice(), n: n, graine: graine || Math.floor(Math.random() * 1e9),
              donne: 0, donneur: Math.floor(hasard((graine || 7) * 3)() * n), scores: {}, historique: [], journal: [] };
    joueurs.forEach(function (j) { e.scores[j] = 0; });
    e.humains = (humains || []).filter(function (h) { return joueurs.indexOf(h) >= 0; });
    e.donneur = (e.donneur + n - 1) % n;          // nouvelleDonne le fait tourner
    nouvelleDonne(e);
    return e;
  }
  function nouvelleDonne(e) {
    e.donne++;
    e.donneur = (e.donneur + 1) % e.n;
    var D = DONNE[e.n], essai = 0, h, cartes;
    // Petit sec (le Petit seul, sans autre atout ni l'Excuse) : on redonne
    do {
      h = hasard(e.graine + e.donne * 7919 + essai * 104729);
      cartes = melanger(paquet(), h);
      e.mains = {};
      e.joueurs.forEach(function (j, k) { e.mains[j] = trier(cartes.slice(k * D.main, (k + 1) * D.main)); });
      e.chien = cartes.slice(e.n * D.main);
      essai++;
    } while (essai < 20 && e.joueurs.some(function (j) { return petitSec(e.mains[j]); }));
    e.petitSecRedonne = essai > 1;
    e.phase = 'encheres';
    e.tour = (e.donneur + 1) % e.n;
    e.encheres = [];                   // [{ j, e }]
    e.meilleure = null;                // { j, e }
    e.preneur = null; e.contrat = null; e.appel = null; e.partenaire = null; e.partenaireRevele = false;
    e.chienVu = false; e.ecart = []; e.ecartAtouts = [];
    e.plis = []; e.pli = []; e.entameur = null;
    e.excuse = null; e.poignees = []; e.chelem = null; e.pause = false; e.prets = {}; delete e.aCompter;
    e.resultat = null;
    e.journal = [];
  }
  function petitSec(main) {
    return main.indexOf('A1') >= 0 && main.indexOf('E') < 0 && main.filter(estAtout).length === 1;
  }
  function idx(e, j) { return e.joueurs.indexOf(j); }
  function joueurDuTour(e) { return e.joueurs[e.tour]; }

  // ---------- Enchères ----------
  function encheresPossibles(e) {
    var m = e.meilleure ? ENCHERES.indexOf(e.meilleure.e) : 0;
    return ENCHERES.filter(function (x, k) { return x === 'passe' || k > m; });
  }
  // Cartes qu'on peut appeler à 5 : un roi, ou une dame si on a les 4 rois, etc.
  function appelsPossibles(e) {
    var main = e.mains[e.preneur] || [];
    for (var r = 14; r >= 11; r--) {
      var l = COULEURS.map(function (s) { return s + r; });
      if (l.some(function (c) { return main.indexOf(c) < 0; }) || r === 11) return l;
    }
    return [];
  }
  function apresEncheres(e) {
    var m = e.meilleure;
    if (!m) {
      // Tout le monde passe : la donne est rejouée par le donneur suivant (elle compte dans la partie)
      e.journal.push('Tout le monde passe.');
      e.resultat = { passe: true, gains: {} };
      e.joueurs.forEach(function (j) { e.resultat.gains[j] = 0; });
      e.historique.push({ donne: e.donne, passe: true, gains: e.resultat.gains });
      e.phase = e.donne >= e.opts.donnes ? 'finPartie' : 'finDonne';
      return;
    }
    e.preneur = m.j; e.contrat = m.e;
    e.journal.push(m.j + ' : ' + NOMS_ENCHERES[m.e].toLowerCase() + '.');
    if (e.n === 5) { e.phase = 'appel'; e.tour = idx(e, m.j); return; }
    apresAppel(e);
  }
  function apresAppel(e) {
    if (e.contrat === 'prise' || e.contrat === 'garde') {
      // Le chien est montré à tous, le preneur le prend et écarte autant de cartes
      e.chienVu = true;
      e.mains[e.preneur] = trier(e.mains[e.preneur].concat(e.chien));
      e.phase = 'ecart'; e.tour = idx(e, e.preneur);
      // Le temps de regarder le chien (4.71, demandé par l'utilisateur) : chacun dit « Prêt » avant l'écart
      if (e.humains && e.humains.length) { e.pause = true; e.prets = {}; }
    } else if (e.opts.chelem) {
      e.phase = 'annonce'; e.tour = idx(e, e.preneur);
    } else commencerJeu(e);
    trouverPartenaire(e);
  }
  function trouverPartenaire(e) {
    if (e.n !== 5 || !e.appel) return;
    var p = null;
    e.joueurs.forEach(function (j) { if (e.mains[j].indexOf(e.appel) >= 0) p = j; });
    e.partenaire = p && p !== e.preneur ? p : null;        // roi au chien ou dans sa main : le preneur joue seul
  }
  // Cartes qu'on a le droit d'écarter : ni roi ni bout ; un atout seulement s'il ne reste pas assez d'autres cartes
  function ecartables(e) {
    var main = e.mains[e.preneur], k = DONNE[e.n].chien;
    var simples = main.filter(function (c) { return !estAtout(c) && c !== 'E' && rang(c) !== 14; });
    if (simples.length >= k) return simples;
    return simples.concat(main.filter(function (c) { return estAtout(c) && !estBout(c); }));
  }
  function commencerJeu(e) {
    e.phase = 'jeu';
    e.entameur = e.chelem ? idx(e, e.preneur) : (e.donneur + 1) % e.n;
    e.tour = e.entameur;
    e.pli = [];
  }

  // ---------- Jeu de la carte ----------
  function couleurDemandee(pli) {
    for (var i = 0; i < pli.length; i++) if (pli[i].c !== 'E') return couleur(pli[i].c);
    return null;
  }
  function plusFortAtout(pli) {
    var m = 0;
    pli.forEach(function (x) { if (estAtout(x.c)) m = Math.max(m, rang(x.c)); });
    return m;
  }
  function coupsLegaux(e, j) {
    var main = e.mains[j] || [];
    if (e.phase !== 'jeu' || e.pause || joueurDuTour(e) !== j) return [];
    var dem = couleurDemandee(e.pli);
    if (!dem) {
      // Entame : à 5, au premier pli, pas dans la couleur du roi appelé (sauf le roi lui-même)
      if (e.n === 5 && e.appel && e.plis.length === 0) {
        var s = couleur(e.appel), l = main.filter(function (c) { return couleur(c) !== s || c === e.appel; });
        if (l.length) return l;
      }
      return main.slice();
    }
    var ex = main.indexOf('E') >= 0 ? ['E'] : [];
    if (dem !== 'A') {
      var memes = main.filter(function (c) { return couleur(c) === dem; });
      if (memes.length) return memes.concat(ex);
    }
    var atouts = main.filter(estAtout);
    if (atouts.length) {
      var m = plusFortAtout(e.pli), dessus = atouts.filter(function (c) { return rang(c) > m; });
      return (dessus.length ? dessus : atouts).concat(ex);
    }
    return main.slice();
  }
  // Qui remporte le pli (indice dans le pli). L'Excuse ne gagne pas, sauf au dernier pli d'un chelem.
  function gagnantPli(pli) {
    var dem = couleurDemandee(pli), best = -1, bv = -1;
    pli.forEach(function (x, k) {
      if (x.c === 'E') return;
      var v = estAtout(x.c) ? 100 + rang(x.c) : couleur(x.c) === dem ? rang(x.c) : -1;
      if (v > bv) { bv = v; best = k; }
    });
    return best;
  }
  function camp(e, j) { return j === e.preneur || (e.partenaire && j === e.partenaire) ? 'attaque' : 'defense'; }
  // Poignée possible pour ce joueur (au moment de jouer sa première carte) : niveau 0, 1, 2 ou -1
  function niveauPoignee(e, j) {
    if (!e.opts.poignees || e.plis.length || e.phase !== 'jeu') return -1;
    if (e.poignees.some(function (p) { return p.j === j; })) return -1;
    var main = e.mains[j], at = main.filter(estAtout).length + (main.indexOf('E') >= 0 ? 1 : 0), s = POIGNEES[e.n], niv = -1;
    s.forEach(function (x, k) { if (at >= x) niv = k; });
    return niv;
  }
  // Les atouts montrés : les plus petits ; l'Excuse seulement s'il manque des atouts
  function cartesPoignee(e, j, niv) {
    var main = e.mains[j], k = POIGNEES[e.n][niv], at = main.filter(estAtout).sort(function (a, b) { return rang(a) - rang(b); });
    var l = at.slice(0, k);
    if (l.length < k) l.push('E');
    return l;
  }

  // ---------- Actions ----------
  // { type: 'encherir', e } | { type: 'appeler', carte } | { type: 'ecarter', cartes, chelem } | { type: 'annoncer', chelem }
  // | { type: 'jouer', carte, poignee (niveau ou -1) } ; renvoie un message d'erreur ou null
  function appliquer(e, j, act) {
    if (!act) return 'Action vide';
    if (['encheres', 'appel', 'ecart', 'annonce', 'jeu'].indexOf(e.phase) < 0) return 'La donne est finie';
    if (act.type === 'pret') return pret(e, j, act);
    if (e.pause) return 'On attend que tout le monde soit prêt';
    if (joueurDuTour(e) !== j) return 'Ce n\'est pas ton tour';
    if (act.type === 'encherir') {
      if (e.phase !== 'encheres') return 'Les enchères sont finies';
      if (encheresPossibles(e).indexOf(act.e) < 0) return 'Enchère impossible';
      e.encheres.push({ j: j, e: act.e });
      if (act.e !== 'passe') e.meilleure = { j: j, e: act.e };
      // Fin : tout le monde a parlé, ou garde contre (plus rien au-dessus)
      if (e.encheres.length >= e.n || act.e === 'contre') return apresEncheres(e), null;
      e.tour = (e.tour + 1) % e.n;
      return null;
    }
    if (act.type === 'appeler') {
      if (e.phase !== 'appel') return 'Pas d\'appel maintenant';
      if (appelsPossibles(e).indexOf(act.carte) < 0) return 'Carte impossible à appeler';
      e.appel = act.carte;
      e.journal.push(j + ' appelle ' + nomCarte(act.carte) + '.');
      apresAppel(e);
      return null;
    }
    if (act.type === 'ecarter') {
      if (e.phase !== 'ecart') return 'Pas d\'écart maintenant';
      var k = DONNE[e.n].chien, l = act.cartes || [], ok = ecartables(e);
      if (l.length !== k || l.some(function (c, i) { return ok.indexOf(c) < 0 || l.indexOf(c) !== i; })) return 'Écart impossible';
      e.mains[j] = e.mains[j].filter(function (c) { return l.indexOf(c) < 0; });
      e.ecart = l.slice();
      e.ecartAtouts = l.filter(estAtout);           // les atouts écartés sont montrés
      if (e.opts.chelem && act.chelem) e.chelem = j;
      commencerJeu(e);
      trouverPartenaire(e);
      return null;
    }
    if (act.type === 'annoncer') {
      if (e.phase !== 'annonce') return 'Pas d\'annonce maintenant';
      if (act.chelem) e.chelem = j;
      commencerJeu(e);
      return null;
    }
    if (act.type === 'jouer') {
      if (coupsLegaux(e, j).indexOf(act.carte) < 0) return 'Carte impossible à jouer';
      var niv = act.poignee | 0, max = niveauPoignee(e, j);
      if (act.poignee !== undefined && act.poignee !== null && act.poignee >= 0) {
        if (max < 0 || niv > max) return 'Poignée impossible';
        e.poignees.push({ j: j, niveau: niv, cartes: cartesPoignee(e, j, niv) });
      }
      e.mains[j] = e.mains[j].filter(function (c) { return c !== act.carte; });
      e.pli.push({ j: j, c: act.carte });
      if (act.carte === e.appel) e.partenaireRevele = true;
      if (e.pli.length < e.n) { e.tour = (e.tour + 1) % e.n; return null; }
      finirPli(e);
      return null;
    }
    return 'Action inconnue';
  }
  function finirPli(e) {
    var pli = e.pli, k = gagnantPli(pli), dernier = e.mains[e.joueurs[0]].length === 0;
    var ex = pli.filter(function (x) { return x.c === 'E'; })[0];
    // Chelem : l'Excuse jouée en dernier par le camp qui a fait tous les plis remporte le pli
    if (dernier && ex) {
      var c = camp(e, ex.j);
      if (e.plis.every(function (p) { return camp(e, p.gagnant) === c; })) k = pli.indexOf(ex);
    }
    var g = pli[k].j;
    if (ex && pli[k] !== ex) e.excuse = { j: ex.j, gagnant: g, dernier: dernier };
    e.plis.push({ cartes: pli.slice(), gagnant: g, entameur: pli[0].j });
    e.pli = [];
    e.tour = idx(e, g);
    // Pause après chaque pli (demandé par l'utilisateur) : le jeu reprend quand chaque joueur humain a dit « Prêt ».
    // 4.97 : aussi après le dernier pli, le compte attend que chacun l'ait vu (e.aCompter)
    if (e.humains && e.humains.length) { e.pause = true; e.prets = {}; if (dernier) e.aCompter = true; return; }
    if (dernier) return compter(e);
  }
  // Prêt : { type: 'pret' } d'un joueur ; { type: 'pret', tous: true } pour reprendre sans attendre (absents)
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

  // ---------- Compte ----------
  function compter(e) {
    var att = 0, bouts = 0, n = e.n, mult = MULT[e.contrat], r = { preneur: e.preneur, partenaire: e.partenaire, appel: e.appel, contrat: e.contrat };
    var ajouter = function (c, campAtt) { if (campAtt) { att += demiPoints(c); if (estBout(c)) bouts++; } };
    e.plis.forEach(function (p) {
      var ca = camp(e, p.gagnant) === 'attaque';
      p.cartes.forEach(function (x) { if (x.c !== 'E' || !e.excuse || e.excuse.dernier) ajouter(x.c, ca); });
    });
    // L'Excuse revient à son camp, qui donne une petite carte (un demi-point) en échange ; jouée au dernier pli, elle est perdue
    if (e.excuse && !e.excuse.dernier) {
      var co = camp(e, e.excuse.j) === 'attaque', cg = camp(e, e.excuse.gagnant) === 'attaque';
      ajouter('E', co);
      if (co !== cg) att += co ? -1 : 1;
    }
    // Le chien : au preneur (écart, garde sans) ou à la défense (garde contre)
    (e.contrat === 'contre' ? [] : e.contrat === 'sans' ? e.chien : e.ecart).forEach(function (c) { ajouter(c, true); });
    var objectif = CONTRAT[bouts] * 2, diff = att - objectif, reussi = diff >= 0, ecart = Math.ceil(Math.abs(diff) / 2);
    r.bouts = bouts; r.points = att / 2; r.objectif = CONTRAT[bouts]; r.reussi = reussi; r.ecart = ecart;
    // Petit au bout : dans le dernier pli (l'avant-dernier si l'Excuse a fini un chelem)
    var pab = 0;
    if (e.opts.petitBout) {
      var dern = e.plis[e.plis.length - 1], av = e.plis[e.plis.length - 2];
      var dernierExcuse = dern.cartes[0] && dern.cartes.some(function (x) { return x.c === 'E' && x.j === dern.gagnant; });
      var p = dernierExcuse && av ? av : dern;
      if (p.cartes.some(function (x) { return x.c === 'A1'; })) { r.petitBout = camp(e, p.gagnant); pab = r.petitBout === 'attaque' ? 10 : -10; }
    }
    // Poignées : la prime va au camp qui gagne le contrat
    var prime = 0;
    e.poignees.forEach(function (x) { prime += PRIMES_POIGNEE[x.niveau]; });
    r.poignees = e.poignees.map(function (x) { return { j: x.j, niveau: x.niveau }; });
    var poignee = reussi ? prime : -prime;
    // Chelem
    var tousAtt = e.plis.every(function (p) { return camp(e, p.gagnant) === 'attaque'; });
    var tousDef = e.plis.every(function (p) { return camp(e, p.gagnant) === 'defense'; });
    var chelem = 0;
    if (e.chelem) { chelem = tousAtt ? 400 : -200; r.chelem = tousAtt ? 'annonceReussi' : 'annonceChute'; }
    else if (e.opts.chelem && tousAtt) { chelem = 200; r.chelem = 'reussi'; }
    else if (e.opts.chelem && tousDef) { chelem = -200; r.chelem = 'defense'; }
    var base = 25 + ecart, T = mult * ((reussi ? base : -base) + pab) + poignee + chelem;
    r.base = base; r.mult = mult; r.pab = pab * mult; r.poignee = poignee; r.primeChelem = chelem; r.total = T;
    // Partage : zéro au total ; à 5 avec un partenaire, 2 parts au preneur et 1 au partenaire
    var gains = {};
    e.joueurs.forEach(function (j) { gains[j] = -T; });
    if (n === 5 && e.partenaire) { gains[e.preneur] = 2 * T; gains[e.partenaire] = T; }
    else gains[e.preneur] = (n - 1) * T;
    e.joueurs.forEach(function (j) { e.scores[j] += gains[j]; });
    r.gains = gains;
    e.resultat = r;
    e.partenaireRevele = true;
    e.historique.push({ donne: e.donne, preneur: e.preneur, contrat: e.contrat, reussi: reussi, gains: gains });
    e.phase = e.donne >= e.opts.donnes ? 'finPartie' : 'finDonne';
  }
  function donneSuivante(e) {
    if (e.phase !== 'finDonne') return 'La donne n\'est pas finie';
    nouvelleDonne(e);
    return null;
  }
  function classement(e) {
    return e.joueurs.slice().sort(function (a, b) { return e.scores[b] - e.scores[a]; });
  }
  function vainqueurs(e) {
    var m = Math.max.apply(null, e.joueurs.map(function (j) { return e.scores[j]; }));
    return e.joueurs.filter(function (j) { return e.scores[j] === m; });
  }

  // ---------- Ce que voit un joueur ----------
  // Sa main ; le chien quand il est montré ; l'écart s'il est le preneur ; le partenaire une fois révélé
  function vuePour(e, j) {
    var v = copie(e), fini = e.phase === 'finDonne' || e.phase === 'finPartie';
    v.nbMains = {};
    e.joueurs.forEach(function (x) { v.nbMains[x] = e.mains[x].length; if (x !== j && !fini) v.mains[x] = []; });
    if (!fini && !e.chienVu) v.chien = [];             // montré à tous en prise et en garde
    if (!fini && j !== e.preneur) v.ecart = [];
    if (!fini && !e.partenaireRevele && j !== e.partenaire) v.partenaire = null;
    delete v.graine;
    return v;
  }

  return {
    COULEURS: COULEURS, NOMS_COULEURS: NOMS_COULEURS, ENCHERES: ENCHERES, NOMS_ENCHERES: NOMS_ENCHERES, MULT: MULT, CONTRAT: CONTRAT,
    POIGNEES: POIGNEES, PRIMES_POIGNEE: PRIMES_POIGNEE, NOMS_POIGNEE: NOMS_POIGNEE, DONNE: DONNE, NB_DONNES: NB_DONNES,
    paquet: paquet, estAtout: estAtout, couleur: couleur, rang: rang, estBout: estBout, demiPoints: demiPoints, nomCarte: nomCarte, trier: trier,
    hasard: hasard, melanger: melanger, copie: copie, normaliserOptions: normaliserOptions,
    nouvellePartie: nouvellePartie, donneSuivante: donneSuivante, encheresPossibles: encheresPossibles, appelsPossibles: appelsPossibles,
    ecartables: ecartables, coupsLegaux: coupsLegaux, gagnantPli: gagnantPli, couleurDemandee: couleurDemandee, plusFortAtout: plusFortAtout,
    camp: camp, niveauPoignee: niveauPoignee, cartesPoignee: cartesPoignee, appliquer: appliquer, classement: classement, vainqueurs: vainqueurs,
    vuePour: vuePour, joueurDuTour: joueurDuTour
  };
})();
if (typeof module !== 'undefined') module.exports = TA;
