// ================== WHIST : RÈGLES (version maison du whist belge « à la couleur ») ==================
// Utilisé par whist/index.html et whist/whist-robot.js ; testable avec Node (module.exports en bas).
//
// 4 joueurs, 52 cartes (de l'as au 2), 13 cartes chacun. Choix de l'utilisateur (14 décembre 2026) :
// atout choisi par celui qui demande ; contrats : emballage, seul, petite misère, piccolo, abondance, misère, trou,
// grande misère (cartes étalées), solo slim ; barème classique belge ; si tout le monde passe, on redonne.
//
// Cartes : rang + couleur, comme au Poker : 'As' (as de pique), 'Th' (10 de cœur), 'Qc', '2d'.
// Couleurs : s pique, h cœur, c trèfle, d carreau.

var WH = (function () {
  var COULEURS = ['s', 'h', 'c', 'd'];                                   // noir / rouge alternés pour la main
  var NOMS_COULEURS = { s: 'pique', h: 'cœur', c: 'trèfle', d: 'carreau' };
  var RANGS = '23456789TJQKA';
  var NB_DONNES = [4, 8, 12, 16];                                         // multiples de 4 : chacun donne autant

  // ---------- Les contrats (du plus petit au plus fort) ----------
  // equipe : à deux ; negatif : ne pas faire de pli (chacun pour soi, plusieurs peuvent jouer le même) ;
  // objectif : plis à faire ; base : points payés par chaque adversaire ; plus : par pli au-dessus de l'objectif
  var CONTRATS = {
    emballage:    { rang: 1, nom: 'Emballage', equipe: true, objectif: 8, base: 2, plus: 1, atout: 'demande' },
    seul:         { rang: 2, nom: 'Seul', objectif: 5, base: 3, plus: 1, atout: 'demande' },
    petiteMisere: { rang: 3, nom: 'Petite misère', negatif: true, plis: 0, base: 5 },
    piccolo:      { rang: 4, nom: 'Piccolo', negatif: true, plis: 1, base: 10 },
    abondance:    { rang: 5, nom: 'Abondance', objectif: 9, base: 5, plus: 1, atout: 'choisi', entame: 'declarant' },
    misere:       { rang: 6, nom: 'Misère', negatif: true, plis: 0, base: 15 },
    trou:         { rang: 7, nom: 'Trou', equipe: true, objectif: 8, base: 4, plus: 2, atout: 'trou', entame: 'partenaire' },
    grandeMisere: { rang: 8, nom: 'Grande misère', negatif: true, plis: 0, base: 30, etalee: true },
    soloSlim:     { rang: 9, nom: 'Solo slim', objectif: 13, base: 50, plus: 0, atout: 'choisi', entame: 'declarant' }
  };
  var ORDRE = ['emballage', 'seul', 'petiteMisere', 'piccolo', 'abondance', 'misere', 'trou', 'grandeMisere', 'soloSlim'];
  // Ce qu'on peut annoncer « au-dessus » (le trou s'annonce tout seul, le seul seulement après une demande restée sans réponse)
  var ANNONCES = ['petiteMisere', 'piccolo', 'abondance', 'misere', 'grandeMisere', 'soloSlim'];
  var AVEC_COULEUR = { demande: true, abondance: true, soloSlim: true };

  // Le descriptif de chaque contrat, pour la fenêtre des enchères et les règles
  var DESCRIPTIFS = {
    emballage: { but: 'Faire au moins 8 plis à deux.', detail: 'Un joueur demande une couleur, un autre accepte (il « emballe ») : ils jouent ensemble, la couleur demandée est l\'atout.', points: '2 points chacun, +1 par pli en plus ; les 13 plis : doublé. Chute : 2 + 1 par pli manquant.' },
    seul: { but: 'Faire au moins 5 plis seul.', detail: 'Seulement pour celui dont la demande n\'a pas été acceptée : il joue seul contre les trois autres, dans sa couleur.', points: '3 points par adversaire, +1 par pli en plus. Chute : 3 + 1 par pli manquant.' },
    petiteMisere: { but: 'Ne faire aucun pli, après avoir écarté une carte.', detail: 'Sans atout. Chaque joueur écarte une carte face cachée, puis on joue les 12 plis. Plusieurs joueurs peuvent la jouer en même temps.', points: '5 points par adversaire.' },
    piccolo: { but: 'Faire exactement 1 pli.', detail: 'Sans atout, seul contre les trois autres. Plusieurs joueurs peuvent le jouer en même temps.', points: '10 points par adversaire.' },
    abondance: { but: 'Faire au moins 9 plis seul.', detail: 'On choisit sa couleur d\'atout en l\'annonçant, et l\'on entame.', points: '5 points par adversaire, +1 par pli en plus. Chute : 5 + 1 par pli manquant.' },
    misere: { but: 'Ne faire aucun pli.', detail: 'Sans atout, sur les 13 plis. Plusieurs joueurs peuvent la jouer en même temps.', points: '15 points par adversaire.' },
    trou: { but: 'Faire au moins 8 plis à deux.', detail: 'Annoncé d\'office par qui a 3 as : il joue avec celui qui a le 4ᵉ as, dont la couleur est l\'atout. Avec les 4 as, le partenaire est celui qui a le plus haut cœur qui lui manque, et l\'atout est cœur. Le partenaire entame.', points: '4 points chacun, +2 par pli en plus ; les 13 plis : doublé.' },
    grandeMisere: { but: 'Ne faire aucun pli, cartes étalées.', detail: 'Comme la misère, mais après le premier pli le joueur pose sa main face visible sur la table.', points: '30 points par adversaire.' },
    soloSlim: { but: 'Faire les 13 plis seul.', detail: 'On choisit sa couleur d\'atout en l\'annonçant, et l\'on entame.', points: '50 points par adversaire.' }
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
  function nomContrat(k, s) {
    var c = CONTRATS[k];
    if (k === 'demande') return 'Demande' + (s ? ' en ' + NOMS_COULEURS[s] : '');
    if (!c) return '';
    return c.nom + (s && (k === 'emballage' || k === 'seul' || k === 'abondance' || k === 'soloSlim' || k === 'trou') ? ' en ' + NOMS_COULEURS[s] : '');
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
    var e = { v: 1, opts: normaliserOptions(options), joueurs: joueurs.slice(), n: 4, graine: graine || Math.floor(Math.random() * 1e9),
              donne: 0, essai: 0, donneur: Math.floor(hasard((graine || 7) * 3)() * 4), scores: {}, historique: [] };
    joueurs.forEach(function (j) { e.scores[j] = 0; });
    e.humains = (humains || []).filter(function (h) { return joueurs.indexOf(h) >= 0; });
    e.donneur = (e.donneur + 3) % 4;          // nouvelleDonne le fait tourner
    nouvelleDonne(e, true);
    return e;
  }
  // suivante : nouvelle donne (on change de donneur) ; sinon on redonne (tout le monde a passé), même donneur
  function nouvelleDonne(e, suivante) {
    if (suivante) { e.donne++; e.donneur = (e.donneur + 1) % 4; e.redonnes = 0; } else e.redonnes = (e.redonnes || 0) + 1;
    e.essai++;
    var h = hasard(e.graine + e.essai * 7919), cartes = melanger(paquet(), h);
    e.mains = {};
    e.joueurs.forEach(function (j, k) { e.mains[j] = trier(cartes.slice(k * 13, (k + 1) * 13)); });
    e.phase = 'encheres';
    e.encheres = [];                    // [{ j, c, s }] dans l'ordre
    e.passe = {};                       // les joueurs qui ont passé (ils ne parlent plus)
    e.meilleur = null;                  // { c, j: [déclarants], s }
    e.dernierMot = false;               // la demande n'a pas trouvé preneur : son auteur choisit (seul, plus fort, ou passer)
    e.contrat = null; e.atout = null; e.declarants = []; e.trou = null;
    e.ecarts = {}; e.plis = []; e.pli = []; e.entameur = null; e.pause = false; e.prets = {}; delete e.aCompter;
    e.resultat = null;
    // Trou : 3 ou 4 as dans une main, annoncé d'office
    e.joueurs.forEach(function (j) {
      var as = e.mains[j].filter(function (c) { return valeur(c) === 14; });
      if (as.length < 3 || e.trou) return;
      var carte, s;
      if (as.length === 3) {
        s = COULEURS.filter(function (x) { return as.indexOf('A' + x) < 0; })[0];
        carte = 'A' + s;
      } else {
        s = 'h';
        for (var v = 13; v >= 2; v--) { carte = RANGS.charAt(v - 2) + 'h'; if (e.mains[j].indexOf(carte) < 0) break; }
      }
      var p = e.joueurs.filter(function (x) { return e.mains[x].indexOf(carte) >= 0; })[0];
      e.trou = { j: j, partenaire: p, carte: carte, as: as.length };
      e.meilleur = { c: 'trou', j: [j, p], s: s };
    });
    e.tour = idx(e, e.joueurs[e.donneur]);
    avancerParole(e);
  }
  function idx(e, j) { return e.joueurs.indexOf(j); }
  function joueurDuTour(e) { return e.joueurs[e.tour]; }
  function rangDe(c) { return c === 'demande' ? 1 : c && CONTRATS[c] ? CONTRATS[c].rang : 0; }

  // ---------- Enchères ----------
  // Le prochain à parler : ni ceux qui ont passé, ni ceux qui tiennent l'enchère la plus forte
  function prochainParleur(e, depuis) {
    for (var k = 1; k <= 4; k++) {
      var j = e.joueurs[(depuis + k) % 4];
      if (!e.passe[j] && !(e.meilleur && e.meilleur.j.indexOf(j) >= 0)) return (depuis + k) % 4;
    }
    return -1;
  }
  function avancerParole(e) {
    var k = prochainParleur(e, e.tour);
    if (k >= 0) { e.tour = k; return; }
    var m = e.meilleur;
    if (m && m.c === 'demande' && !e.dernierMot) { e.dernierMot = true; e.tour = idx(e, m.j[0]); return; }
    finEncheres(e);
  }
  // Les annonces permises au joueur du tour : [{ c }] ('passe', 'demande', 'accepte', 'seul' ou un contrat de ANNONCES)
  function annoncesPossibles(e) {
    if (e.phase !== 'encheres') return [];
    var j = joueurDuTour(e), m = e.meilleur, r = rangDe(m && m.c), l = ['passe'];
    if (e.dernierMot) l.push('seul');
    else {
      if (!m) l.push('demande');
      if (m && m.c === 'demande' && m.j[0] !== j) l.push('accepte');
    }
    ANNONCES.forEach(function (c) {
      if (CONTRATS[c].rang > r || (CONTRATS[c].negatif && m && m.c === c && m.j.indexOf(j) < 0)) l.push(c);
    });
    return l;
  }
  function finEncheres(e) {
    var m = e.meilleur;
    if (!m) {
      // Tout le monde passe : on redonne (même donneur), la donne ne compte pas
      e.resultat = { passe: true, gains: {} };
      e.joueurs.forEach(function (j) { e.resultat.gains[j] = 0; });
      e.phase = 'finDonne';
      return;
    }
    e.contrat = m.c; e.declarants = m.j.slice();
    var C = CONTRATS[m.c];
    e.atout = C.negatif ? null : m.s;
    if (m.c === 'petiteMisere') { e.phase = 'ecart'; e.tour = (e.donneur + 1) % 4; return; }
    commencerJeu(e);
  }
  function commencerJeu(e) {
    var C = CONTRATS[e.contrat];
    e.phase = 'jeu';
    e.entameur = C.entame === 'declarant' ? idx(e, e.declarants[0]) : C.entame === 'partenaire' ? idx(e, e.declarants[1]) : (e.donneur + 1) % 4;
    e.tour = e.entameur;
    e.pli = [];
    e.joueurs.forEach(function (j) { e.mains[j] = trier(e.mains[j], e.atout); });
  }

  // ---------- Jeu de la carte : on fournit si l'on peut, sinon on joue ce qu'on veut (pas d'obligation de couper) ----------
  function coupsLegaux(e, j) {
    var main = e.mains[j] || [];
    if (e.phase !== 'jeu' || e.pause || joueurDuTour(e) !== j) return [];
    if (!e.pli.length) return main.slice();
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
  // Le camp d'un joueur : 'attaque' (déclarants) ou 'defense'
  function camp(e, j) { return e.declarants.indexOf(j) >= 0 ? 'attaque' : 'defense'; }
  function plisDe(e, j) { return e.plis.filter(function (p) { return p.gagnant === j; }).length; }
  // Les mains étalées (grande misère) : après le premier pli
  function etalees(e) {
    return e.contrat === 'grandeMisere' && e.phase === 'jeu' && (e.plis.length >= 1) ? e.declarants.slice() : [];
  }

  // ---------- Actions ----------
  // { type: 'encherir', c, s } | { type: 'ecarter', carte } | { type: 'jouer', carte } | { type: 'pret' } ; renvoie une erreur ou null
  function appliquer(e, j, act) {
    if (!act) return 'Action vide';
    if (['encheres', 'ecart', 'jeu'].indexOf(e.phase) < 0) return 'La donne est finie';
    if (act.type === 'pret') return pret(e, j, act);
    if (e.pause) return 'On attend que tout le monde soit prêt';
    if (joueurDuTour(e) !== j) return 'Ce n\'est pas ton tour';
    if (act.type === 'encherir') {
      if (e.phase !== 'encheres') return 'Les enchères sont finies';
      var c = act.c, m = e.meilleur;
      if (annoncesPossibles(e).indexOf(c) < 0) return 'Annonce impossible';
      if (AVEC_COULEUR[c] && COULEURS.indexOf(act.s) < 0) return 'Choisis une couleur';
      e.encheres.push({ j: j, c: c, s: AVEC_COULEUR[c] ? act.s : c === 'accepte' ? m.s : undefined });
      if (c === 'passe') {
        e.passe[j] = true;
        if (e.dernierMot) e.meilleur = null;                       // la demande tombe : on redonnera
      } else if (c === 'demande') e.meilleur = { c: 'demande', j: [j], s: act.s };
      else if (c === 'accepte') e.meilleur = { c: 'emballage', j: [m.j[0], j], s: m.s };
      else if (c === 'seul') e.meilleur = { c: 'seul', j: [j], s: m.s };
      else if (m && m.c === c && CONTRATS[c].negatif) m.j.push(j);   // « moi aussi » : plusieurs misères en même temps
      else e.meilleur = { c: c, j: [j], s: AVEC_COULEUR[c] ? act.s : null };
      if (e.dernierMot) return finEncheres(e), null;
      avancerParole(e);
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
  // Le sort de chaque déclarant est-il déjà joué ? (on arrête alors la donne : inutile de jouer les plis qui restent)
  function issueConnue(e) {
    var C = CONTRATS[e.contrat], reste = e.mains[e.joueurs[0]].length;
    if (!reste) return true;
    if (C.negatif) return e.declarants.every(function (d) { return plisDe(e, d) > C.plis; });
    if (e.contrat === 'soloSlim') return e.plis.some(function (p) { return p.gagnant !== e.declarants[0]; });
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

  // ---------- Compte (barème classique belge, à somme nulle) ----------
  function compter(e) {
    var C = CONTRATS[e.contrat], gains = {}, plis = {}, d = e.declarants;
    e.joueurs.forEach(function (j) { gains[j] = 0; plis[j] = plisDe(e, j); });
    var r = { contrat: e.contrat, atout: e.atout, declarants: d.slice(), plis: plis, details: [], trou: e.trou };
    if (C.negatif) {
      // Chaque déclarant compte pour lui : il reçoit (ou paie) la base de chacun des trois autres
      d.forEach(function (j) {
        var ok = plis[j] === C.plis, X = ok ? C.base : -C.base;
        e.joueurs.forEach(function (x) { gains[x] += x === j ? 3 * X : -X; });
        r.details.push({ j: j, reussi: ok, plis: plis[j], points: X });
      });
      r.reussi = r.details.every(function (x) { return x.reussi; });
    } else {
      var faits = d.reduce(function (s, j) { return s + plis[j]; }, 0), ecart = faits - C.objectif, X;
      if (ecart >= 0) { X = C.base + C.plus * ecart; if (C.equipe && faits === 13) X *= 2; }
      else X = -(C.base + (C.plus || 1) * -ecart);
      if (e.contrat === 'soloSlim') X = ecart >= 0 ? C.base : -C.base;
      if (C.equipe) e.joueurs.forEach(function (j) { gains[j] = d.indexOf(j) >= 0 ? X : -X; });
      else e.joueurs.forEach(function (j) { gains[j] = j === d[0] ? 3 * X : -X; });
      r.faits = faits; r.objectif = C.objectif; r.reussi = ecart >= 0; r.ecart = Math.abs(ecart); r.points = X;
    }
    e.joueurs.forEach(function (j) { e.scores[j] += gains[j]; });
    r.gains = gains;
    e.resultat = r;
    e.historique.push({ donne: e.donne, contrat: e.contrat, atout: e.atout, declarants: d.slice(), reussi: r.reussi, gains: gains });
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
  // Sa main ; les mains étalées de la grande misère ; son écart ; tout à la fin de la donne
  function vuePour(e, j) {
    var v = copie(e), fini = e.phase === 'finDonne' || e.phase === 'finPartie', vues = etalees(e);
    v.nbMains = {};
    e.joueurs.forEach(function (x) { v.nbMains[x] = e.mains[x].length; if (x !== j && !fini && vues.indexOf(x) < 0) v.mains[x] = []; });
    if (!fini) { v.ecarts = {}; if (e.ecarts[j]) v.ecarts[j] = e.ecarts[j]; v.nbEcarts = Object.keys(e.ecarts).length; }
    v.etalees = vues;
    delete v.graine;
    return v;
  }

  return {
    COULEURS: COULEURS, NOMS_COULEURS: NOMS_COULEURS, RANGS: RANGS, NB_DONNES: NB_DONNES, CONTRATS: CONTRATS, ORDRE: ORDRE, ANNONCES: ANNONCES,
    AVEC_COULEUR: AVEC_COULEUR, DESCRIPTIFS: DESCRIPTIFS,
    paquet: paquet, couleur: couleur, valeur: valeur, nomCarte: nomCarte, nomValeur: nomValeur, nomCouleur: nomCouleur, nomContrat: nomContrat, trier: trier,
    hasard: hasard, melanger: melanger, copie: copie, normaliserOptions: normaliserOptions, rangDe: rangDe,
    nouvellePartie: nouvellePartie, donneSuivante: donneSuivante, annoncesPossibles: annoncesPossibles, coupsLegaux: coupsLegaux,
    gagnantPli: gagnantPli, camp: camp, plisDe: plisDe, etalees: etalees, appliquer: appliquer, classement: classement, vainqueurs: vainqueurs,
    vuePour: vuePour, joueurDuTour: joueurDuTour
  };
})();
if (typeof module !== 'undefined') module.exports = WH;
