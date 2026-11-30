// ================== TAROT : LES ORDINATEURS (4 niveaux) ==================
// TR.action(vue, j, niveau) renvoie l'action d'un ordinateur. Il ne reçoit que ce que voit ce joueur (TA.vuePour) :
// sa main, les cartes jouées, le chien s'il a été montré, les poignées, et ce qu'on peut en déduire (couleurs coupées).
//   1 Débutant : joue une carte permise au hasard, enchérit à l'instinct.
//   2 Habitué : règles simples (prendre le pli quand c'est bon marché, sinon se défausser petit, charger son camp).
//   3 Confirmé : compte les atouts tombés, sait qui coupe, protège le Petit, fait couper le preneur, garde l'Excuse.
//   4 Expert : imagine les mains cachées (en respectant ce qu'il sait) et joue chaque carte possible jusqu'au bout.

var TR = (function () {
  var TA_ = typeof TA !== 'undefined' ? TA : require('./tarot-regles.js');
  var NOMS_NIVEAUX = ['', 'Débutant', 'Habitué', 'Confirmé', 'Expert'];
  var est = TA_.estAtout, rang = TA_.rang, coul = TA_.couleur, pts = TA_.demiPoints;

  function hasard() { return Math.random(); }
  function auHasard(l) { return l[Math.floor(hasard() * l.length)]; }
  function moins(l, k) { return l.slice().sort(function (a, b) { return k(a) - k(b); })[0]; }
  function plus(l, k) { return l.slice().sort(function (a, b) { return k(b) - k(a); })[0]; }

  // ---------- Ce que sait le joueur ----------
  function savoir(v, j) {
    var main = v.mains[j], joues = {}, vides = {}, n = v.n;
    v.joueurs.forEach(function (p) { vides[p] = {}; });
    var lire = function (pli) {
      var dem = null;
      pli.forEach(function (x) {
        joues[x.c] = true;
        if (x.c === 'E') return;
        if (!dem) { dem = coul(x.c); return; }
        if (dem !== 'A' && coul(x.c) !== dem) { vides[x.j][dem] = true; if (!est(x.c)) vides[x.j].A = true; }
        if (dem === 'A' && !est(x.c)) vides[x.j].A = true;
      });
    };
    v.plis.forEach(function (p) { lire(p.cartes); });
    lire(v.pli);
    // Atouts encore dehors (ni joués, ni dans ma main, ni montrés à l'écart)
    var connus = {};
    main.forEach(function (c) { connus[c] = true; });
    (v.ecart || []).forEach(function (c) { connus[c] = true; });
    (v.ecartAtouts || []).forEach(function (c) { connus[c] = true; });
    var dehors = [];
    for (var a = 1; a <= 21; a++) if (!joues['A' + a] && !connus['A' + a]) dehors.push(a);
    var monCamp = j === v.preneur || (n === 5 && v.appel && main.indexOf(v.appel) >= 0) || (v.partenaire && v.partenaire === j) ? 'attaque' : 'defense';
    var campDe = function (p) {
      if (p === j) return monCamp;
      if (p === v.preneur) return 'attaque';
      if (v.partenaire && p === v.partenaire) return 'attaque';
      if (n < 5) return 'defense';
      // À 5 : partenaire pas encore révélé
      if (monCamp === 'attaque' && j !== v.preneur) return 'defense';    // je suis le partenaire : les autres défendent
      if (v.partenaireRevele) return 'defense';
      return '?';
    };
    return { main: main, joues: joues, vides: vides, dehors: dehors, monCamp: monCamp, campDe: campDe };
  }
  function ami(S, p) { return S.campDe(p) === S.monCamp; }
  // Cartes d'une couleur encore dehors, plus fortes que r
  function plusFortesDehors(S, s, r) {
    var n = 0;
    for (var x = r + 1; x <= 14; x++) if (!S.joues[s + x] && S.main.indexOf(s + x) < 0) n++;
    return n;
  }
  function resteDehors(S, s) {
    var n = 0;
    for (var x = 1; x <= 14; x++) if (!S.joues[s + x] && S.main.indexOf(s + x) < 0) n++;
    return n;
  }
  // Les joueurs qui jouent encore après moi dans ce pli
  function apres(v, j) {
    var l = [], k = v.joueurs.indexOf(j);
    for (var i = v.pli.length + 1; i < v.n; i++) l.push(v.joueurs[(k + i - v.pli.length) % v.n]);
    return l;
  }
  // La carte qui gagne le pli tiendra-t-elle jusqu'au bout ? (estimation)
  function tiendra(v, S, c, suivants) {
    var dem = TA_.couleurDemandee(v.pli.concat([{ c: c }]));
    return suivants.every(function (p) {
      if (ami(S, p)) return true;
      if (est(c)) {
        if (S.vides[p].A || !S.dehors.some(function (a) { return a > rang(c); })) return true;
        // Couleur demandée : il fournira sans doute s'il en reste assez dehors
        return dem !== 'A' && !S.vides[p][dem] && resteDehors(S, dem) >= 3;
      }
      if (S.vides[p][dem] && !S.vides[p].A && S.dehors.length) return false;     // il coupe
      return S.vides[p][dem] || plusFortesDehors(S, dem, rang(c)) === 0;
    });
  }
  function bat(v, c) {
    var l = v.pli.concat([{ c: c, j: '?' }]);
    return TA_.gagnantPli(l) === l.length - 1;
  }

  // ---------- Enchères ----------
  function force(main, n) {
    var t = main.filter(est).length, f = 0;
    if (main.indexOf('A21') >= 0) f += 10;
    if (main.indexOf('E') >= 0) f += 8;
    if (main.indexOf('A1') >= 0) f += t >= 6 ? 7 : t >= 5 ? 5 : 1;
    main.filter(est).forEach(function (c) { f += 2 + (rang(c) >= 16 ? 1 : 0); });
    TA_.COULEURS.forEach(function (s) {
      var l = main.filter(function (c) { return coul(c) === s; }), r = l.map(rang), roi = r.indexOf(14) >= 0, dame = r.indexOf(13) >= 0;
      if (roi) f += 6;
      if (dame) f += roi ? 4 : 2;
      if (r.indexOf(12) >= 0) f += roi || dame ? 2 : 1;
      if (r.indexOf(11) >= 0) f += 1;
      if (l.length >= 5) f += (l.length - 4) * 2;
      if (t >= 5) f += l.length === 0 ? 6 : l.length === 1 ? 3 : 0;
    });
    return f * (n === 3 ? 0.78 : n === 5 ? 1.18 : 1);
  }
  var SEUILS = { prise: 41, garde: 53, sans: 68, contre: 80 }, SEUILS_FORTS = { prise: 40, garde: 51, sans: 66, contre: 79 };
  function encherir(v, j, niveau) {
    var f = force(v.mains[j], v.n), bruit = [0, 16, 9, 3, 0][niveau];
    f += (hasard() * 2 - 1) * bruit;
    if (niveau >= 4 && v.encheres.length === v.n - 1 && !v.meilleure) f += 3;     // dernier à parler : on tente un peu plus
    var possibles = TA_.encheresPossibles(v), choix = 'passe';
    ['prise', 'garde', 'sans', 'contre'].forEach(function (x) {
      if (niveau === 1 && (x === 'sans' || x === 'contre')) return;
      var sl = (niveau >= 3 ? SEUILS_FORTS : SEUILS)[x];
      if (f >= sl && possibles.indexOf(x) >= 0) choix = x;
    });
    return { type: 'encherir', e: choix };
  }
  function appeler(v, j, niveau) {
    var l = TA_.appelsPossibles(v), main = v.mains[j];
    if (niveau === 1) return { type: 'appeler', carte: auHasard(l) };
    // Le roi d'une couleur où l'on est long (sans le tenir)
    var c = plus(l, function (x) {
      var s = coul(x), n = main.filter(function (y) { return coul(y) === s; }).length;
      return (main.indexOf(x) >= 0 ? -50 : 0) + n * 2 + (main.indexOf(s + (rang(x) - 1)) >= 0 ? 3 : 0) + hasard();
    });
    return { type: 'appeler', carte: c };
  }
  function ecarter(v, j, niveau) {
    var k = TA_.DONNE[v.n].chien, ok = TA_.ecartables(v).slice(), main = v.mains[j].slice(), pris = [];
    if (niveau === 1) return { type: 'ecarter', cartes: TA_.melanger(ok, hasard).slice(0, k), chelem: false };
    var t = main.filter(est).length;
    for (var i = 0; i < k; i++) {
      var c = plus(ok, function (x) {
        if (est(x)) return -100 + (21 - rang(x));
        var s = coul(x), n = main.filter(function (y) { return coul(y) === s; }).length, roi = main.indexOf(s + 14) >= 0;
        var v2 = pts(x) * 2 + (n === 1 ? 8 : n === 2 ? 4 : 0) * (t >= 5 ? 1 : 0.5) - (roi && niveau >= 3 ? 4 : 0);
        return v2 + hasard() * 0.5;
      });
      pris.push(c); ok.splice(ok.indexOf(c), 1); main.splice(main.indexOf(c), 1);
    }
    return { type: 'ecarter', cartes: pris, chelem: niveau >= 3 && v.opts.chelem && force(main, v.n) >= 125 };
  }

  // ---------- Jeu de la carte ----------
  function jouerNiveau1(v, j) { return auHasard(TA_.coupsLegaux(v, j)); }
  function jouerNiveau2(v, j) {
    var l = TA_.coupsLegaux(v, j), main = v.mains[j];
    if (l.length === 1) return l[0];
    if (main.length === 2 && l.indexOf('E') >= 0) return 'E';
    if (hasard() < 0.2) return auHasard(l);                  // l'habitué a ses moments d'inattention
    var sansE = l.filter(function (c) { return c !== 'E'; });
    if (!v.pli.length) {
      // Entame : la plus forte carte de sa plus longue couleur (le preneur), une petite sinon
      var S = savoir(v, j), coulL = sansE.filter(function (c) { return !est(c); });
      if (!coulL.length) return moins(sansE, rang);
      var lon = function (c) { return main.filter(function (y) { return coul(y) === coul(c); }).length; };
      return S.monCamp === 'attaque' ? plus(coulL, function (c) { return lon(c) * 20 + rang(c); }) : plus(coulL, function (c) { return lon(c) * 20 - rang(c); });
    }
    var S2 = savoir(v, j), w = v.pli[TA_.gagnantPli(v.pli)];
    if (w && ami(S2, w.j)) return plus(sansE, function (c) { return est(c) ? -rang(c) : pts(c) * 10 + rang(c); });
    var gagnantes = sansE.filter(function (c) { return bat(v, c); });
    if (gagnantes.length) return moins(gagnantes, function (c) { return (est(c) ? 100 : 0) + rang(c); });
    return moins(sansE.length ? sansE : l, function (c) { return pts(c) * 10 + (est(c) ? 50 + rang(c) : rang(c)); });
  }
  function jouerNiveau3(v, j) {
    var l = TA_.coupsLegaux(v, j), main = v.mains[j];
    if (l.length === 1) return l[0];
    var S = savoir(v, j);
    // L'Excuse ne doit pas rester pour le dernier pli
    if (main.length === 2 && l.indexOf('E') >= 0) return 'E';
    var sansE = l.filter(function (c) { return c !== 'E'; });
    var mesAtouts = main.filter(est), dehors = S.dehors;
    var maitre = function (c) { return est(c) && !dehors.some(function (a) { return a > rang(c); }); };
    // Petit au bout : le garder pour le dernier pli quand plus personne n'a d'atout
    var garderPetit = v.opts.petitBout && main.indexOf('A1') >= 0 && dehors.length === 0 && main.length > 1;
    if (garderPetit && sansE.length > 1) sansE = sansE.filter(function (c) { return c !== 'A1'; });

    if (!v.pli.length) return entame3(v, j, S, sansE.length ? sansE : l, maitre);

    var suivants = apres(v, j), wk = TA_.gagnantPli(v.pli), w = wk >= 0 ? v.pli[wk] : null;
    var amiGagne = w && ami(S, w.j), surAmi = amiGagne && tiendra(v, S, w.c, suivants);
    var dernierAJouer = suivants.length === 0;
    var valeurPli = v.pli.reduce(function (s, x) { return s + pts(x.c); }, 0);
    var atoutsL = sansE.filter(est), couleursL = sansE.filter(function (c) { return !est(c); });

    // Sauver le Petit : le jouer quand mon camp tient le pli, ou quand il gagne en dernier
    if (sansE.indexOf('A1') >= 0 && !garderPetit) {
      if (surAmi && TA_.plusFortAtout(v.pli) > 1) return 'A1';
      if (dernierAJouer && bat(v, 'A1')) return 'A1';
    }
    var petitEnDanger = function (c) { return c === 'A1' && !dernierAJouer && !(bat(v, c) && tiendra(v, S, c, suivants)); };

    if (couleursL.length && !atoutsL.length) {
      var dem = TA_.couleurDemandee(v.pli), fournit = coul(couleursL[0]) === dem;
      if (surAmi) return plus(couleursL, function (c) { return pts(c) * 10 + rang(c); });            // charger
      if (fournit) {
        var gagne = couleursL.filter(function (c) { return bat(v, c) && (dernierAJouer || tiendra(v, S, c, suivants)); });
        if (gagne.length) return plus(gagne, function (c) { return pts(c) * 10 - rang(c) * 0.1; });
        // Perdre le moins possible ; l'Excuse sauve une grosse carte
        var bas = moins(couleursL, function (c) { return pts(c) * 10 + rang(c); });
        if (l.indexOf('E') >= 0 && pts(bas) >= 5) return 'E';
        return bas;
      }
      // Défausse : jamais un roi si possible, dans la couleur la plus courte
      var lon = function (c) { return main.filter(function (y) { return coul(y) === coul(c); }).length; };
      return moins(couleursL, function (c) { return pts(c) * 10 + lon(c) + (rang(c) === 14 ? 100 : 0); });
    }
    if (atoutsL.length) {
      var deTete = atoutsL.filter(function (c) { return bat(v, c); });
      if (surAmi) return moins(atoutsL, function (c) { return c === 'A1' ? 99 : rang(c); });
      if (dernierAJouer) {
        if (deTete.length) return moins(deTete, rang);
        return moins(atoutsL, function (c) { return c === 'A1' ? 99 : rang(c); });
      }
      if (deTete.length) {
        var sures = deTete.filter(function (c) { return tiendra(v, S, c, suivants) && !petitEnDanger(c); });
        if (sures.length) return moins(sures, rang);
        var maitres = deTete.filter(maitre);
        var gros = valeurPli >= 5;
        if (maitres.length && gros) return moins(maitres, rang);
      }
      var petits = atoutsL.filter(function (c) { return !petitEnDanger(c); });
      if (l.indexOf('E') >= 0 && valeurPli >= 9 && !petits.length) return 'E';
      return moins(petits.length ? petits : atoutsL, rang);
    }
    return l[0];
  }
  function entame3(v, j, S, l, maitre) {
    var main = S.main, mesAtouts = main.filter(est), dehors = S.dehors;
    var atouts = l.filter(est), couleurs = l.filter(function (c) { return !est(c) && c !== 'E'; });
    var lon = function (s) { return main.filter(function (y) { return coul(y) === s; }).length; };
    var tours = function (s) { return v.plis.filter(function (p) { var d = TA_.couleurDemandee(p.cartes); return d === s; }).length; };
    if (S.monCamp === 'attaque') {
      // Faire tomber les atouts quand on en a beaucoup
      if (atouts.length && dehors.length && mesAtouts.length >= dehors.length) {
        var m = atouts.filter(maitre);
        if (m.length) return moins(m, rang);
        var mid = atouts.filter(function (c) { return c !== 'A1'; });
        if (mid.length) return moins(mid, rang);
      }
      var rois = couleurs.filter(function (c) { return rang(c) === 14 && tours(coul(c)) === 0; });
      if (rois.length) return rois[0];
      if (couleurs.length) return moins(couleurs, function (c) { return lon(coul(c)) * 20 + rang(c); });     // couper ensuite
    } else {
      // Faire couper le preneur, sinon jouer ses rois tôt, sinon une petite dans sa longue
      var preneurCoupe = couleurs.filter(function (c) { return v.joueurs.some(function (p) { return S.campDe(p) === 'attaque' && S.vides[p][coul(c)] && !S.vides[p].A; }); });
      if (preneurCoupe.length) return moins(preneurCoupe, function (c) { return pts(c) * 10 + rang(c); });
      var rois2 = couleurs.filter(function (c) { return rang(c) === 14 && tours(coul(c)) === 0; });
      if (rois2.length) return rois2[0];
      if (couleurs.length) return plus(couleurs, function (c) { return lon(coul(c)) * 20 - rang(c) - pts(c) * 5; });
    }
    if (atouts.length) {
      var nonPetit = atouts.filter(function (c) { return c !== 'A1' || maitre(c); });
      return moins(nonPetit.length ? nonPetit : atouts, rang);
    }
    return l[0];
  }

  // ---------- Niveau 4 : mains imaginées, chaque carte jouée jusqu'au bout ----------
  function imaginer(v, j, S) {
    var connus = {}, piles = {}, fixes = {};
    S.main.forEach(function (c) { connus[c] = true; });
    Object.keys(S.joues).forEach(function (c) { connus[c] = true; });
    // Cartes de poignée pas encore jouées : chez leur propriétaire
    v.poignees.forEach(function (p) { if (p.j !== j) p.cartes.forEach(function (c) { if (!connus[c]) { connus[c] = true; (fixes[p.j] = fixes[p.j] || []).push(c); } }); });
    var place = {}, k = TA_.DONNE[v.n].chien;
    v.joueurs.forEach(function (p) { if (p !== j) place[p] = v.nbMains[p] - (fixes[p] || []).length; });
    // Le tas caché : l'écart (sauf pour le preneur) ou le chien d'une garde sans / contre
    var tas = 0, tasConnus = [];
    if (v.contrat === 'sans' || v.contrat === 'contre') tas = k;
    else if (j !== v.preneur) { tas = k; tasConnus = v.ecartAtouts || []; }
    tasConnus.forEach(function (c) { connus[c] = true; });
    if (j === v.preneur && v.contrat !== 'sans' && v.contrat !== 'contre') (v.ecart || []).forEach(function (c) { connus[c] = true; });
    place.tas = tas - tasConnus.length;
    var chienVu = v.chienVu && j !== v.preneur ? v.chien : [];
    var inconnus = TA_.paquet().filter(function (c) { return !connus[c]; });
    var detenteurs = function (c) {
      var l = Object.keys(place).filter(function (p) {
        // L'écart : ni atout (ils sont montrés), ni roi, ni bout ; le chien d'une garde sans / contre : tout est possible
        if (p === 'tas') return v.contrat === 'sans' || v.contrat === 'contre' || (!est(c) && c !== 'E' && rang(c) !== 14);
        if (chienVu.indexOf(c) >= 0 && p !== v.preneur) return false;
        var s = c === 'E' ? null : coul(c);
        return !s || !S.vides[p][s];
      });
      if (chienVu.indexOf(c) >= 0) l = l.filter(function (p) { return p === v.preneur || p === 'tas'; });
      return l;
    };
    for (var essai = 0; essai < 30; essai++) {
      var reste = {}, mains = {}, ok = true;
      Object.keys(place).forEach(function (p) { reste[p] = place[p]; mains[p] = (fixes[p] || []).slice(); });
      var l = TA_.melanger(inconnus.slice(), hasard).map(function (c) { return { c: c, d: essai < 25 ? detenteurs(c) : Object.keys(place) }; });
      l.sort(function (a, b) { return a.d.length - b.d.length; });
      for (var i = 0; i < l.length; i++) {
        var d = l[i].d.filter(function (p) { return reste[p] > 0; });
        if (!d.length) { ok = false; break; }
        var tot = d.reduce(function (s, p) { return s + reste[p]; }, 0), r = hasard() * tot, p = d[0];
        for (var q = 0; q < d.length; q++) { r -= reste[d[q]]; if (r < 0) { p = d[q]; break; } }
        mains[p].push(l[i].c); reste[p]--;
      }
      if (ok) return mains;
    }
    return null;
  }
  function etatSimule(v, j, mains) {
    var e = {
      n: v.n, joueurs: v.joueurs, opts: v.opts, phase: 'jeu', tour: v.tour, preneur: v.preneur, contrat: v.contrat, appel: v.appel,
      chien: v.chien, ecart: v.ecart, ecartAtouts: v.ecartAtouts || [], chienVu: v.chienVu, chelem: v.chelem, poignees: v.poignees,
      plis: v.plis.slice(), pli: v.pli.slice(), excuse: v.excuse ? Object.assign({}, v.excuse) : null, partenaireRevele: v.partenaireRevele,
      mains: {}, scores: {}, historique: [], donne: 1, donneur: v.donneur, entameur: v.entameur, encheres: [], journal: []
    };
    e.opts = Object.assign({}, v.opts, { donnes: 99 });
    v.joueurs.forEach(function (p) { e.scores[p] = 0; e.mains[p] = p === j ? v.mains[j].slice() : mains[p]; });
    if (v.n === 5 && v.appel) {
      var part = null;
      v.joueurs.forEach(function (p) { if (e.mains[p].indexOf(v.appel) >= 0) part = p; });
      if (!part) v.plis.concat([{ cartes: v.pli }]).forEach(function (pl) { pl.cartes.forEach(function (x) { if (x.c === v.appel) part = x.j; }); });
      e.partenaire = part && part !== v.preneur ? part : null;
    } else e.partenaire = null;
    // Pour les cartes connues au chien vu (garde sans/contre : le chien imaginé)
    if (v.contrat === 'sans' || v.contrat === 'contre') e.chien = mains.tas;
    else if (j !== v.preneur) e.ecart = (v.ecartAtouts || []).concat(mains.tas);
    return e;
  }
  function jouerNiveau4(v, j) {
    var l = TA_.coupsLegaux(v, j);
    if (l.length === 1) return l[0];
    var S = savoir(v, j), base = jouerNiveau3(v, j), score = {}, nb = 0;
    l.forEach(function (c) { score[c] = 0; });
    var reste = v.mains[j].length * v.n, budget = 9000, tirages = Math.max(8, Math.min(40, Math.floor(budget / (l.length * reste))));
    for (var t = 0; t < tirages; t++) {
      var mains = imaginer(v, j, S);
      if (!mains) break;
      nb++;
      l.forEach(function (c) {
        var e = etatSimule(v, j, mains);
        TA_.appliquer(e, j, { type: 'jouer', carte: c });
        var garde = 0;
        while (e.phase === 'jeu' && garde++ < 100) { var p = TA_.joueurDuTour(e); TA_.appliquer(e, p, { type: 'jouer', carte: jouerNiveau3(e, p) }); }
        if (!e.resultat) return;
        var sens = S.monCamp === 'attaque' ? 1 : -1;
        score[c] += sens * e.resultat.total;
      });
    }
    if (!nb) return base;
    score[base] += 0.5 * nb;              // à égalité, le bon sens du niveau 3
    return plus(l, function (c) { return score[c]; });
  }

  // ---------- Action d'un ordinateur, quelle que soit l'étape ----------
  function action(v, j, niveau) {
    niveau = niveau || 2;
    if (v.phase === 'encheres') return encherir(v, j, niveau);
    if (v.phase === 'appel') return appeler(v, j, niveau);
    if (v.phase === 'ecart') return ecarter(v, j, niveau);
    if (v.phase === 'annonce') return { type: 'annoncer', chelem: niveau >= 3 && force(v.mains[j], v.n) >= 125 };
    if (v.phase !== 'jeu') return null;
    var c = niveau === 1 ? jouerNiveau1(v, j) : niveau === 2 ? jouerNiveau2(v, j) : niveau === 3 ? jouerNiveau3(v, j) : jouerNiveau4(v, j);
    // Poignée : le preneur la montre ; la défense seulement contre une petite prise ; le débutant au hasard
    var np = TA_.niveauPoignee(v, j), poignee = -1;
    if (np >= 0) {
      var S = savoir(v, j);
      if (niveau === 1) poignee = hasard() < 0.5 ? np : -1;
      else if (niveau === 2 || S.monCamp === 'attaque' || v.contrat === 'prise') poignee = np;
    }
    return { type: 'jouer', carte: c, poignee: poignee };
  }

  return { NOMS_NIVEAUX: NOMS_NIVEAUX, action: action, force: force };
})();
if (typeof module !== 'undefined') module.exports = TR;
