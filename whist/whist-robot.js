// ================== WHIST : LES ORDINATEURS ==================
// WR.action(vue, j, niveau) : l'action d'un ordinateur, qui ne voit que vuePour (sa main, les cartes tombées, les mains étalées).
// Niveaux : 1 Débutant (au hasard ou presque), 2 Habitué (règles simples, quelques étourderies), 3 Confirmé (compte les cartes).
// Testable avec Node (whist/whist-simulation.js).

var WR = (function () {
  var W = typeof WH !== 'undefined' ? WH : require('./whist-regles.js');
  var NOMS_NIVEAUX = { 1: 'Débutant', 2: 'Habitué', 3: 'Confirmé' };

  function auHasard(l) { return l[Math.floor(Math.random() * l.length)]; }
  function parCouleur(main, s) { return main.filter(function (c) { return W.couleur(c) === s; }); }
  function plusBasse(l) { return l.slice().sort(function (a, b) { return W.valeur(a) - W.valeur(b); })[0]; }
  function plusHaute(l) { return l.slice().sort(function (a, b) { return W.valeur(b) - W.valeur(a); })[0]; }

  // ---------- Estimer sa main ----------
  // Plis attendus avec cet atout (s) : honneurs et longueur à l'atout, as et rois gardés ailleurs
  function plisAttendus(main, s) {
    var t = 0;
    W.COULEURS.forEach(function (x) {
      var l = parCouleur(main, x), n = l.length, v = l.map(W.valeur);
      var a = v.indexOf(14) >= 0, r = v.indexOf(13) >= 0, d = v.indexOf(12) >= 0, va = v.indexOf(11) >= 0;
      if (x === s) {
        t += (a ? 1 : 0) + (r ? (n >= 2 ? 0.9 : 0.3) : 0) + (d ? (n >= 3 ? 0.6 : 0.2) : 0) + (va && n >= 4 ? 0.3 : 0);
        t += Math.max(0, n - 3) * 0.85;
      } else {
        t += (a ? 0.95 : 0) + (r ? (n >= 2 ? (a ? 0.8 : 0.55) : 0.15) : 0) + (d && n >= 3 && (a || r) ? 0.3 : 0);
        if (s && parCouleur(main, s).length >= 4) t += n === 0 ? 0.6 : n === 1 ? 0.3 : 0;
      }
    });
    return t;
  }
  function meilleureCouleur(main) {
    var b = null, bv = -1;
    W.COULEURS.forEach(function (s) { var v = plisAttendus(main, s) + parCouleur(main, s).length * 0.01; if (v > bv) { bv = v; b = s; } });
    return { s: b, v: bv };
  }
  // Cartes dangereuses pour une misère : dans chaque couleur, la i-ème plus basse carte doit rester sous 2i + 5
  function dangers(main) {
    var l = [];
    W.COULEURS.forEach(function (s) {
      parCouleur(main, s).sort(function (a, b) { return W.valeur(a) - W.valeur(b); }).forEach(function (c, i) {
        var exces = W.valeur(c) - (2 * i + 4);
        if (exces > 0) l.push({ c: c, exces: exces });
      });
    });
    return l.sort(function (a, b) { return b.exces - a.exces; });
  }
  function tresBasse(main) {
    return W.COULEURS.every(function (s) {
      return parCouleur(main, s).sort(function (a, b) { return W.valeur(a) - W.valeur(b); }).every(function (c, i) { return W.valeur(c) <= 2 * i + 3; });
    });
  }

  // ---------- Enchères ----------
  // L'annonce la plus forte qui nous va parmi celles permises (WH.annoncesPossibles)
  function encherir(v, j, niveau) {
    var poss = W.annoncesPossibles(v), main = v.mains[j], ok = [];
    var bruit = niveau === 1 ? 1.6 : niveau === 2 ? 0.6 : 0;
    var flou = function (x) { return x + (Math.random() * 2 - 1) * bruit; };
    if (niveau === 1 && Math.random() < 0.3) {
      var simples = poss.filter(function (a) { return ['passe', 'proposer', 'emballer', 'seul'].indexOf(a.c) >= 0; });
      return Object.assign({ type: 'encherir' }, auHasard(simples));
    }
    var dg = dangers(main), nd = dg.length;
    var est = {}; W.COULEURS.forEach(function (s) { est[s] = flou(plisAttendus(main, s)); });
    poss.forEach(function (a) {
      var e = a.s ? est[a.s] : 0, garde = false;
      if (a.c === 'chelem') garde = e >= 12.6;
      else if (a.c === 'ME') garde = nd === 0 && tresBasse(main);
      else if (a.c === 'GM') garde = nd === 0;
      else if (a.c === 'PI') garde = nd === 1 && W.valeur(dg[0].c) >= 13;
      else if (a.c === 'PM') garde = nd <= 1 && (nd === 0 || dg[0].exces <= 9);
      else if (a.c === 'abondance') garde = e >= a.n - 0.9;
      else if (a.c === 'seul') garde = e >= a.n - 0.4;
      else if (a.c === 'monter') garde = e + 5 >= a.n;                 // le proposeur apporte environ 4 plis
      else if (a.c === 'emballer') garde = e >= 2.0 && e + 5.6 >= a.n && (parCouleur(main, a.s).length >= 2 || e >= 3.4);
      else if (a.c === 'proposer') garde = e >= 3.5 && e === Math.max.apply(null, W.COULEURS.map(function (x) { return est[x]; }));
      if (garde) ok.push(a);
    });
    if (!ok.length) return { type: 'encherir', c: 'passe' };
    // Proposition restée sans réponse : on la renouvelle une fois avant de partir seul (sauf très beau jeu)
    var x = v.expiree && v.expiree.j === j ? v.expiree.s : null;
    var renouv = x && ok.filter(function (a) { return a.c === 'proposer' && a.s === x; })[0];
    if (renouv && est[x] < 6) return Object.assign({ type: 'encherir' }, renouv);
    // La plus forte enchère qui nous va (les misères et les contrats seuls d'abord, à rang égal)
    var choix = ok.sort(function (a, b) { return rangAnnonce(v, j, b) - rangAnnonce(v, j, a); })[0];
    return Object.assign({ type: 'encherir' }, choix);
  }
  function rangAnnonce(v, j, a) {
    var t = { emballer: 'E', monter: 'E', seul: 'S', abondance: 'A', chelem: 'GC', proposer: 'E' }[a.c] || a.c;
    return a.c === 'proposer' ? -1 : W.rang({ t: t, n: a.n || 8, s: a.s });
  }
  // Trou : on garde l'atout
  function atoutTrou(v) { return v.atout; }

  // ---------- Petite misère : la carte qu'on écarte ----------
  function ecarter(v, j) {
    var main = v.mains[j];
    if (v.declarants.indexOf(j) >= 0) { var dg = dangers(main); if (dg.length) return dg[0].c; }
    return plusHaute(main);
  }

  // ---------- Jeu de la carte ----------
  function cartesVues(v) {
    var l = [];
    v.plis.forEach(function (p) { p.cartes.forEach(function (x) { l.push(x.c); }); });
    v.pli.forEach(function (x) { l.push(x.c); });
    return l;
  }
  // Carte maîtresse : plus aucune carte plus haute de sa couleur dehors (ni tombée ni dans ma main)
  function maitresse(c, v, main) {
    var vues = cartesVues(v), s = W.couleur(c);
    for (var x = W.valeur(c) + 1; x <= 14; x++) {
      var k = W.RANGS.charAt(x - 2) + s;
      if (vues.indexOf(k) < 0 && main.indexOf(k) < 0) return false;
    }
    return true;
  }
  function bat(c, gagnante, dem, atout) {
    var sc = W.couleur(c), sg = W.couleur(gagnante);
    if (sc === sg) return W.valeur(c) > W.valeur(gagnante);
    return sc === atout;           // couper bat une carte d'une autre couleur (sg n'est pas l'atout ici)
  }
  function jouer(v, j, niveau) {
    var legaux = W.coupsLegaux(v, j), main = v.mains[j];
    if (legaux.length === 1) return legaux[0];
    if (niveau === 1 || (niveau === 2 && Math.random() < 0.15)) return auHasard(legaux);
    var C = W.TYPES[v.contrat];
    return C.negatif ? jouerMisere(v, j, legaux, main, niveau) : jouerPlis(v, j, legaux, main, niveau);
  }
  // Contrat « à plis » : les deux camps veulent des plis
  function jouerPlis(v, j, legaux, main, niveau) {
    var atout = v.atout, monCamp = W.camp(v, j), pli = v.pli;
    var defausse = function (l) {
      var horsAtout = l.filter(function (c) { return W.couleur(c) !== atout; });
      var base = horsAtout.length ? horsAtout : l;
      // La plus basse de la couleur la plus courte (pour pouvoir couper ensuite)
      return base.slice().sort(function (a, b) { return parCouleur(main, W.couleur(a)).length - parCouleur(main, W.couleur(b)).length || W.valeur(a) - W.valeur(b); })[0];
    };
    if (!pli.length) {
      // Entame : une maîtresse ; l'attaque tire les atouts quand elle les tient ; sinon la plus basse de la plus longue couleur
      var maitres = legaux.filter(function (c) { return niveau >= 3 ? maitresse(c, v, main) : W.valeur(c) === 14; });
      var atoutsDehors = niveau >= 3 && atout ? 13 - parCouleur(main, atout).length - cartesVues(v).filter(function (c) { return W.couleur(c) === atout; }).length : 0;
      var mAtout = maitres.filter(function (c) { return W.couleur(c) === atout; });
      if (monCamp === 'attaque' && mAtout.length && atoutsDehors > 0) return mAtout[0];
      var mHors = maitres.filter(function (c) { return W.couleur(c) !== atout; });
      if (mHors.length) return plusHaute(mHors);
      var longue = W.COULEURS.filter(function (s) { return s !== atout && parCouleur(main, s).length; })
        .sort(function (a, b) { return parCouleur(main, b).length - parCouleur(main, a).length; })[0];
      return longue ? plusBasse(parCouleur(main, longue)) : plusBasse(legaux);
    }
    var dem = W.couleur(pli[0].c), k = W.gagnantPli(pli, atout), g = pli[k], dernier = pli.length === 3;
    var ami = W.camp(v, g.j) === monCamp && (monCamp === 'defense' ? v.declarants.indexOf(g.j) < 0 : true);
    if (ami && (dernier || (niveau >= 3 && W.couleur(g.c) === dem && maitresse(g.c, v, main)) || W.couleur(g.c) === atout && dem !== atout)) return defausse(legaux);
    var gagnantes = legaux.filter(function (c) { return bat(c, g.c, dem, atout); });
    if (gagnantes.length) {
      if (dernier) return plusBasse(gagnantes);
      var sures = niveau >= 3 ? gagnantes.filter(function (c) { return W.couleur(c) === atout || maitresse(c, v, main); }) : [];
      if (sures.length) return plusBasse(sures);
      // Couper : le plus petit atout ; en couleur : la plus haute, pour avoir une chance
      var coupes = gagnantes.filter(function (c) { return W.couleur(c) === atout && dem !== atout; });
      return coupes.length ? plusBasse(coupes) : plusHaute(gagnantes);
    }
    return defausse(legaux);
  }
  // Misère et piccolo : les déclarants fuient les plis, les autres essaient de leur en faire prendre
  function jouerMisere(v, j, legaux, main, niveau) {
    var pli = v.pli, decl = v.declarants, moiDecl = decl.indexOf(j) >= 0;
    var veutUnPli = v.contrat === 'piccolo' && moiDecl && W.plisDe(v, j) === 0;
    if (!pli.length) {
      if (veutUnPli) {
        var as = legaux.filter(function (c) { return maitresse(c, v, main); });
        if (as.length && main.length <= 11) return plusHaute(as);
      }
      if (moiDecl) return plusBasse(legaux);
      // Défense : sa plus basse carte dans une couleur où un déclarant étalé est plus haut
      if (niveau >= 3) {
        var cible = null;
        decl.forEach(function (d) {
          var md = (v.mains[d] || []);
          if (!md.length) return;
          W.COULEURS.forEach(function (s) {
            var a = parCouleur(legaux, s), b = parCouleur(md, s);
            if (a.length && b.length && W.valeur(plusBasse(a)) < W.valeur(plusBasse(b))) cible = plusBasse(a);
          });
        });
        if (cible) return cible;
      }
      return plusBasse(legaux);
    }
    var dem = W.couleur(pli[0].c), k = W.gagnantPli(pli, null), g = pli[k];
    var sous = legaux.filter(function (c) { return W.couleur(c) !== dem || W.valeur(c) < W.valeur(g.c); });
    if (moiDecl) {
      if (veutUnPli && pli.length === 3) {
        var gagne = legaux.filter(function (c) { return W.couleur(c) === dem && W.valeur(c) > W.valeur(g.c); });
        if (gagne.length) return plusBasse(gagne);
      }
      // La plus haute qui passe dessous ; sinon on prend avec la plus haute (autant s'en débarrasser)
      if (sous.length) {
        var memes = sous.filter(function (c) { return W.couleur(c) === dem; });
        if (memes.length) return plusHaute(memes);
        // Défausse : la carte la plus dangereuse
        var dg = dangers(main).filter(function (x) { return sous.indexOf(x.c) >= 0; });
        return dg.length ? dg[0].c : plusHaute(sous);
      }
      return plusHaute(legaux);
    }
    // Défense : si un déclarant prend le pli, on reste dessous ; s'il doit encore jouer, on joue bas ; sinon on se débarrasse
    var declGagne = decl.indexOf(g.j) >= 0;
    var declApres = decl.some(function (d) { return d !== j && !pli.some(function (x) { return x.j === d; }); });
    if (declGagne) return sous.length ? plusHaute(sous) : plusBasse(legaux);
    if (declApres) return plusBasse(legaux);
    return plusHaute(legaux);
  }

  function action(v, j, niveau) {
    niveau = niveau || 2;
    if (v.pause) return { type: 'pret' };
    if (v.phase === 'encheres') return encherir(v, j, niveau);
    if (v.phase === 'trouAtout') return { type: 'atout', s: atoutTrou(v) };
    if (v.phase === 'ecart') return { type: 'ecarter', carte: niveau === 1 ? auHasard(v.mains[j]) : ecarter(v, j) };
    return { type: 'jouer', carte: jouer(v, j, niveau) };
  }

  return { NOMS_NIVEAUX: NOMS_NIVEAUX, action: action, plisAttendus: plisAttendus, dangers: dangers };
})();
if (typeof module !== 'undefined') module.exports = WR;
