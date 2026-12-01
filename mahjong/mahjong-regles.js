// ================== MAHJONG SOLITAIRE : MOTEUR ==================
// Version maison du mahjong solitaire (jeu de paires sur une pyramide de tuiles).
// Utilisé par mahjong/index.html ; testable avec Node (module.exports en bas) : node mahjong/mahjong-test.js
//
// Positions en demi-tuiles : une tuile occupe 2 × 2 demi-cases (x, y) sur sa couche z.
// Une tuile est LIBRE si rien n'est posé dessus (même en partie) et si son côté gauche OU son côté droit est dégagé.
// Distribution toujours faisable : on « défait » la pyramide pleine en retirant deux tuiles libres à la fois,
// et chaque paire retirée reçoit deux tuiles assorties ; rejouer ces paires dans le même ordre vide le plateau.

var MJ = (function () {

  // ---------- Les 144 tuiles ----------
  // 3 familles de 1 à 9 (ronds, bambous, caractères), 4 vents, 3 dragons : 4 exemplaires de chaque.
  // 4 fleurs et 4 saisons : une seule de chaque, mais deux fleurs (ou deux saisons) quelconques font une paire.
  var FAMILLES = [{ id: 'r', nom: 'Ronds' }, { id: 'b', nom: 'Bambous' }, { id: 'c', nom: 'Caractères' }];
  var VENTS = ['E', 'S', 'O', 'N'];          // Est, Sud, Ouest, Nord
  var DRAGONS = ['R', 'V', 'B'];             // rouge, vert, blanc
  var GROUPES = [];                          // 36 groupes de 4 tuiles : [types]
  FAMILLES.forEach(function (f) { for (var n = 1; n <= 9; n++) { var t = f.id + n; GROUPES.push([t, t, t, t]); } });
  VENTS.forEach(function (v) { GROUPES.push(['v' + v, 'v' + v, 'v' + v, 'v' + v]); });
  DRAGONS.forEach(function (d) { GROUPES.push(['d' + d, 'd' + d, 'd' + d, 'd' + d]); });
  GROUPES.push(['f1', 'f2', 'f3', 'f4']);
  GROUPES.push(['s1', 's2', 's3', 's4']);

  // Deux tuiles vont ensemble si elles sont identiques, ou toutes deux fleurs, ou toutes deux saisons
  function famille(t) { return t[0] === 'f' || t[0] === 's' ? t[0] : t; }
  function vontEnsemble(a, b) { return famille(a) === famille(b); }

  var NOMS = { r: 'ronds', b: 'bambous', c: 'caractères' };
  var NOMS_VENTS = { E: 'Est', S: 'Sud', O: 'Ouest', N: 'Nord' };
  var NOMS_DRAGONS = { R: 'rouge', V: 'vert', B: 'blanc' };
  var NOMS_FLEURS = ['prunier', 'orchidée', 'chrysanthème', 'bambou'];
  var NOMS_SAISONS = ['printemps', 'été', 'automne', 'hiver'];
  function nomTuile(t) {
    var k = t[0], n = t.slice(1);
    if (NOMS[k]) return n + ' de ' + NOMS[k];
    if (k === 'v') return 'vent ' + NOMS_VENTS[n];
    if (k === 'd') return 'dragon ' + NOMS_DRAGONS[n];
    if (k === 'f') return 'fleur (' + NOMS_FLEURS[+n - 1] + ')';
    return 'saison (' + NOMS_SAISONS[+n - 1] + ')';
  }

  // ---------- Hasard reproductible (même graine = même partie : course à plusieurs, partie du jour) ----------
  function hasard(graine) {
    var a = (graine >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function melangerListe(l, r) { for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var x = l[i]; l[i] = l[j]; l[j] = x; } return l; }

  // ---------- Dispositions ----------
  // Pensées pour un téléphone en portrait : 8 tuiles de large au plus.
  // couches : { dx, dy (en demi-tuiles), rangs ('#' = une tuile, '.' = vide, une colonne = une tuile) } ; plus : tuiles isolées [x, y, z] en demi-tuiles
  var DISPOSITIONS = [
    { id: 'jardin', nom: 'Le jardin', taille: 'Petite', couches: [
      { z: 0, dx: 0, dy: 0, rangs: ['.######.', '########', '########', '########', '########', '########', '########', '.######.'] },
      { z: 1, dx: 2, dy: 2, rangs: ['######', '#....#', '#....#', '#....#', '#....#', '######'] },
      { z: 1, dx: 6, dy: 6, rangs: ['##', '##'] },
      { z: 2, dx: 6, dy: 7, rangs: ['##'] }
    ] },
    { id: 'pagode', nom: 'La pagode', taille: 'Petite', couches: [
      { z: 0, dx: 0, dy: 0, rangs: ['..####..', '.######.', '########', '########', '..####..', '.######.', '########', '########', '..####..'] },
      { z: 1, dx: 4, dy: 0, rangs: ['####', '####', '.##.', '####', '####', '.##.', '####', '####'] },
      { z: 2, dx: 6, dy: 2, rangs: ['##', '..', '..', '##', '##'] }
    ] },
    { id: 'papillon', nom: 'Le papillon', taille: 'Moyenne', couches: [
      { z: 0, dx: 0, dy: 0, rangs: ['###..###', '########', '########', '.######.', '...##...', '...##...', '.######.', '########', '########', '###..###'] },
      { z: 1, dx: 2, dy: 2, rangs: ['##..##', '######', '..##..', '..##..', '..##..', '..##..', '######', '##..##'] },
      { z: 2, dx: 6, dy: 4, rangs: ['##', '##', '##', '##', '##', '##'] },
      { z: 3, dx: 7, dy: 8, rangs: ['#', '#'] }
    ] },
    { id: 'forteresse', nom: 'La forteresse', taille: 'Moyenne', couches: [
      { z: 0, dx: 0, dy: 0, rangs: ['##.##.##', '########', '########', '###..###', '###..###', '###..###', '###..###', '########', '########', '##.##.##'] },
      { z: 0, dx: 6, dy: 8, rangs: ['##', '##'] },
      { z: 1, dx: 0, dy: 0, rangs: ['##....##', '##....##', '........', '........', '........', '........', '........', '........', '##....##', '##....##'] },
      { z: 1, dx: 4, dy: 2, rangs: ['####', '....', '....', '....', '....', '....', '####'] },
      { z: 2, dx: 1, dy: 1, rangs: ['#.....#', '.......', '.......', '.......', '.......', '.......', '.......', '#.....#'] }
    ] },
    { id: 'tortue', nom: 'La tortue', taille: 'Grande', couches: [
      { z: 0, dx: 0, dy: 0, rangs: ['..####..', '.######.', '########', '########', '########', '########', '########', '.######.', '..####..'] },
      { z: 1, dx: 2, dy: 2, rangs: ['.####.', '######', '######', '######', '######', '######', '.####.'] },
      { z: 2, dx: 4, dy: 4, rangs: ['.##.', '####', '####', '####', '.##.'] },
      { z: 3, dx: 6, dy: 6, rangs: ['##', '##', '##'] }
    ], plus: [[7, -2, 0], [7, 18, 0]] },
    { id: 'pyramide', nom: 'La pyramide', taille: 'Grande', couches: [
      { z: 0, dx: 0, dy: 0, rangs: ['########', '########', '########', '########', '########', '########', '########', '########', '########'] },
      { z: 1, dx: 2, dy: 2, rangs: ['######', '######', '######', '######', '######', '######', '######'] },
      { z: 2, dx: 4, dy: 4, rangs: ['####', '####', '####', '####', '####'] },
      { z: 3, dx: 6, dy: 6, rangs: ['##', '##', '##'] }
    ] }
  ];

  // Positions d'une disposition, triées pour le dessin (couche, puis du bas vers le haut, de gauche à droite)
  var _pos = {};
  function positions(id) {
    if (_pos[id]) return _pos[id];
    var d = DISPOSITIONS.find(function (x) { return x.id === id; }) || DISPOSITIONS[0], p = [];
    d.couches.forEach(function (c) {
      c.rangs.forEach(function (r, y) { for (var x = 0; x < r.length; x++) if (r[x] === '#') p.push({ x: c.dx + 2 * x, y: c.dy + 2 * y, z: c.z }); });
    });
    (d.plus || []).forEach(function (t) { p.push({ x: t[0], y: t[1], z: t[2] }); });
    // Une même case ne peut porter deux tuiles
    var vu = {};
    p = p.filter(function (q) { var k = q.x + ',' + q.y + ',' + q.z; if (vu[k]) return false; vu[k] = 1; return true; });
    var minX = Math.min.apply(null, p.map(function (q) { return q.x; })), minY = Math.min.apply(null, p.map(function (q) { return q.y; }));
    p.forEach(function (q) { q.x -= minX; q.y -= minY; });
    p.sort(function (a, b) { return a.z - b.z || b.y - a.y || a.x - b.x; });   // épaisseur dessinée en bas à gauche : on pose de bas en haut, de gauche à droite
    // Voisinages : dessus (tuiles qui la couvrent), gauche et droite (même couche, collées)
    p.forEach(function (a) { a.dessus = []; a.gauche = []; a.droite = []; });
    p.forEach(function (a, i) {
      p.forEach(function (b, j) {
        if (i === j) return;
        if (b.z === a.z + 1 && Math.abs(b.x - a.x) < 2 && Math.abs(b.y - a.y) < 2) a.dessus.push(j);
        if (b.z === a.z && Math.abs(b.y - a.y) < 2) { if (b.x === a.x - 2) a.gauche.push(j); if (b.x === a.x + 2) a.droite.push(j); }
      });
    });
    _pos[id] = p;
    return p;
  }
  function dimensions(id) {
    var p = positions(id);
    return { l: Math.max.apply(null, p.map(function (q) { return q.x; })) + 2, h: Math.max.apply(null, p.map(function (q) { return q.y; })) + 2,
             z: Math.max.apply(null, p.map(function (q) { return q.z; })) + 1, n: p.length };
  }

  // present : tableau de booléens (tuile encore sur le plateau)
  function estLibre(p, present, i) {
    var a = p[i];
    if (!present[i]) return false;
    for (var k = 0; k < a.dessus.length; k++) if (present[a.dessus[k]]) return false;
    var g = a.gauche.some(function (j) { return present[j]; }), d = a.droite.some(function (j) { return present[j]; });
    return !g || !d;
  }
  function libres(p, present) { var l = []; for (var i = 0; i < p.length; i++) if (estLibre(p, present, i)) l.push(i); return l; }
  // Toutes les paires jouables
  function coups(p, tuiles, present) {
    var l = libres(p, present), r = [];
    for (var a = 0; a < l.length; a++) for (var b = a + 1; b < l.length; b++) if (vontEnsemble(tuiles[l[a]], tuiles[l[b]])) r.push([l[a], l[b]]);
    return r;
  }
  function reste(present) { return present.filter(Boolean).length; }

  // Tuiles d'une partie de n tuiles : des groupes de 4 tirés au hasard (un groupe coupé en deux si n n'est pas multiple de 4)
  function lotDeTuiles(n, r) {
    var groupes = melangerListe(GROUPES.slice(), r), paires = [];
    for (var k = 0; paires.length * 2 < n; k++) {
      var g = melangerListe(groupes[k % groupes.length].slice(), r);
      paires.push([g[0], g[1]]);
      if (paires.length * 2 < n) paires.push([g[2], g[3]]);
    }
    return paires;
  }

  // Place les paires sur les cases données en défaisant la pyramide : renvoie { tuiles, ordre } ou null si coincé
  function placer(p, cases, paires, r) {
    var present = p.map(function () { return false; });
    cases.forEach(function (i) { present[i] = true; });
    var tuiles = {}, ordre = [], k = 0;
    while (k < paires.length) {
      var l = libres(p, present);
      if (l.length < 2) return null;
      // On préfère retirer les tuiles hautes : la pyramide se défait plus régulièrement (moins d'impasses)
      l = melangerListe(l, r).sort(function (a, b) { return p[b].z - p[a].z; });
      var haut = l.slice(0, Math.max(2, Math.ceil(l.length * 0.6)));
      melangerListe(haut, r);
      var a = haut[0], b = haut[1];
      tuiles[a] = paires[k][0]; tuiles[b] = paires[k][1];
      present[a] = present[b] = false;
      ordre.push([a, b]);
      k++;
    }
    return { tuiles: tuiles, ordre: ordre };
  }

  // Nouvelle partie : tuiles[i] pour chaque position (toujours faisable)
  function distribuer(id, graine) {
    var p = positions(id), r = hasard(graine), cases = p.map(function (q, i) { return i; });
    for (var essai = 0; essai < 400; essai++) {
      var paires = melangerListe(lotDeTuiles(p.length, r), r), res = placer(p, cases, paires, r);
      if (res) { var t = p.map(function (q, i) { return res.tuiles[i]; }); t.ordre = res.ordre; return t; }
    }
    throw new Error('Disposition impossible : ' + id);
  }

  // Mélange des tuiles restantes (on garde les mêmes tuiles, rangées autrement), faisable si la forme le permet
  function melanger(id, tuiles, present, graine) {
    var p = positions(id), r = hasard(graine), cases = [], parFamille = {};
    present.forEach(function (v, i) { if (v) { cases.push(i); (parFamille[famille(tuiles[i])] = parFamille[famille(tuiles[i])] || []).push(tuiles[i]); } });
    var paires = [];
    Object.keys(parFamille).forEach(function (f) { var l = parFamille[f]; for (var k = 0; k + 1 < l.length; k += 2) paires.push([l[k], l[k + 1]]); });
    for (var essai = 0; essai < 300; essai++) {
      var res = placer(p, cases, melangerListe(paires.slice(), r), r);
      if (res) { var t = tuiles.slice(); cases.forEach(function (i) { t[i] = res.tuiles[i]; }); return { tuiles: t, faisable: true }; }
    }
    // Forme sans issue (tuiles empilées seules) : simple mélange au hasard
    var l = melangerListe(cases.map(function (i) { return tuiles[i]; }), r), t2 = tuiles.slice();
    cases.forEach(function (i, k) { t2[i] = l[k]; });
    return { tuiles: t2, faisable: false };
  }

  // Disposition et graine de la partie du jour (les mêmes pour tout le monde)
  function partieDuJour(date) {
    var d = date || new Date(), j = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    return { id: DISPOSITIONS[j % DISPOSITIONS.length].id, graine: (j * 2654435761) >>> 0, jour: d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() };
  }

  return {
    GROUPES: GROUPES, DISPOSITIONS: DISPOSITIONS, NOMS_FLEURS: NOMS_FLEURS, NOMS_SAISONS: NOMS_SAISONS,
    famille: famille, vontEnsemble: vontEnsemble, nomTuile: nomTuile, hasard: hasard,
    positions: positions, dimensions: dimensions, estLibre: estLibre, libres: libres, coups: coups, reste: reste,
    distribuer: distribuer, melanger: melanger, partieDuJour: partieDuJour
  };
})();

if (typeof module !== 'undefined') module.exports = MJ;
