// ================== MINI-GOLF : TROUS ==================
// Un trou est décrit en données (lu par le moteur MG et par le dessin MGD) :
//   taille: [largeur, hauteur] du terrain (décor compris), depart: [x, y], trou: [x, y], par,
//   contour: polygone du parcours (ses côtés sont les bordures), bord: matière des bordures ('bois', 'pierre'),
//   zones: sols (sable, glace, eau) et reliefs (pente, bosse, creux), murs, poteaux, decor (arbres, buissons, fleurs, rochers…).
// Étape 2 du chantier : les trous seront assemblés à partir de pièces (droit, virage, rampe…) posées sur une grille de cases de 40 unités,
// et ces pièces produiront exactement ce format.

var MGT = (function () {

  // Points d'un arc de cercle (angles en degrés, sens des aiguilles d'une montre à l'écran quand a1 > a0)
  function arc(cx, cy, r, a0, a1, n) {
    var l = [];
    for (var k = 0; k <= n; k++) {
      var a = (a0 + (a1 - a0) * k / n) * Math.PI / 180;
      l.push([Math.round((cx + r * Math.cos(a)) * 10) / 10, Math.round((cy + r * Math.sin(a)) * 10) / 10]);
    }
    return l;
  }

  // Trou d'essai (étape 1) : un coude vers la droite, avec une bosse, une rampe à monter, un bunker, une mare et une plaque de glace devant le drapeau
  var ESSAI = {
    id: 'essai', nom: 'Trou d\'essai', par: 3,
    taille: [360, 640],
    depart: [110, 580],
    trou: [282, 104],
    bord: 'bois',
    contour: [].concat(
      [[30, 620], [190, 620], [190, 312], [242, 260], [330, 260]],
      arc(298, 72, 32, 0, -90, 6),
      arc(124, 136, 94, -90, -180, 12),
      [[30, 620]]
    ).filter(function (p, i, l) { return i === 0 || p[0] !== l[i - 1][0] || p[1] !== l[i - 1][1]; }).slice(0, -1),
    zones: [
      { type: 'bosse', c: [110, 452], r: 46, a: 330 },
      { type: 'pente', poly: [[30, 300], [190, 300], [190, 372], [30, 372]], a: [0, 240] },
      { type: 'sable', c: [78, 104], r: [36, 25] },
      { type: 'glace', poly: [[226, 176], [330, 176], [330, 260], [242, 260], [226, 244]] },
      { type: 'eau', c: [200, 128], r: [34, 25] }
    ],
    poteaux: [],
    murs: [],
    decor: [
      { type: 'mare', c: [282, 430], r: [52, 36] },
      { type: 'arbre', c: [300, 330], r: 34 },
      { type: 'arbre', c: [248, 560], r: 30 },
      { type: 'arbre', c: [338, 610], r: 26 },
      { type: 'buisson', c: [232, 372], r: 16 },
      { type: 'buisson', c: [342, 500], r: 14 },
      { type: 'buisson', c: [12, 300], r: 15 },
      { type: 'buisson', c: [14, 520], r: 13 },
      { type: 'fleurs', c: [226, 468], r: 22 },
      { type: 'fleurs', c: [318, 236], r: 14 },
      { type: 'fleurs', c: [348, 140], r: 14 },
      { type: 'fleurs', c: [12, 410], r: 12 },
      { type: 'rocher', c: [334, 466], r: 9 },
      { type: 'rocher', c: [226, 610], r: 7 },
      { type: 'rocher', c: [16, 30], r: 10 },
      { type: 'buisson', c: [24, 20], r: 13 },
      { type: 'fleurs', c: [210, 24], r: 13 },
      { type: 'nenuphar', c: [270, 422], r: 8 },
      { type: 'nenuphar', c: [298, 444], r: 6 }
    ]
  };

  // ================== BOÎTE DE PIÈCES (étape 2, 5.45) ==================
  // Un trou en pièces est un PLAN : une grille de tuiles de 120 unités (3 cases de 40), écrite en texte, deux signes par tuile :
  //   '..' vide · '##' carré plein · 'v0'…'v3' virage (quart de disque) · 'b0'…'b3' coin coupé à 45° · 'd0'…'d3' demi-tuile en diagonale.
  //   Le chiffre est la rotation, par quarts de tour dans le sens des aiguilles d'une montre :
  //   v0 s'ouvre au sud et à l'ouest (coin intérieur en bas à gauche) ; b0 a son coin nord-est coupé ; d0 garde la moitié sud-ouest.
  // Les bordures se posent toutes seules sur chaque bord de sol qui ne touche pas un autre sol.
  // Positions des objets en tuiles (x = colonne + fraction, y = ligne + fraction) ; tailles aussi en tuiles (0,1 = 12 unités).
  //   { t: 'sable' | 'glace' | 'eau', c: [x, y], r: r | [rx, ry] } ou { t: …, rect: [x0, y0, x1, y1] } ou { t: …, poly: [[x, y], …] }
  //   { t: 'pente', rect: [...], dir: 'n' | 's' | 'e' | 'o' (sens de la descente), f: force } · { t: 'bosse' | 'creux', c, r, f }
  //   { t: 'poteau' | 'ressort', c, r } · { t: 'muret', a: [x, y], b: [x, y] } · { t: 'bloc', rect } · { t: 'tunnel', rect }
  //   Qui bougent : { t: 'moulin', c, r, n, periode, sens } · { t: 'porte', a, b, periode, ouvert } · { t: 'navette', de, a, l, h, periode }
  var T = 120, MARGE = 14, EP = 10;
  var FORMES = {
    '#': [[0, 0], [T, 0], [T, T], [0, T]],
    v: [[0, T]].concat(arc(0, T, T, -90, 0, 12)),
    b: [[0, 0], [T / 2, 0], [T, T / 2], [T, T], [0, T]],
    d: [[0, 0], [T, T], [0, T]]
  };
  function tourne(p, r) { var x = p[0], y = p[1]; for (var k = 0; k < r; k++) { var nx = T - y; y = x; x = nx; } return [x, y]; }
  function aire(poly) { var a = 0; for (var i = 0; i < poly.length; i++) { var p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
  function dansPoly(poly, x, y) {
    var d = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d = !d;
    }
    return d;
  }
  function hasard(graine) {
    var a = graine >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function graineDe(txt) { var h = 2166136261; for (var i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  var arrondi = function (v) { return Math.round(v * 10) / 10; };

  // Plan → trou prêt pour le moteur (MG.preparer) et le dessin (MGD)
  function compiler(h) {
    var lignes = h.plan.map(function (l) { return l.trim().split(/\s+/); });
    var nl = lignes.length, nc = Math.max.apply(null, lignes.map(function (l) { return l.length; }));
    var X = function (u) { return arrondi(MARGE + u * T); }, Y = function (u) { return arrondi(MARGE + u * T); }, L = function (u) { return arrondi(u * T); };
    var P = function (p) { return [X(p[0]), Y(p[1])]; };
    var sols = [], cases = [];
    lignes.forEach(function (l, r) {
      l.forEach(function (code, c) {
        if (code === '..') return;
        var f = FORMES[code[0]];
        if (!f) throw new Error('Pièce inconnue « ' + code + ' » (' + h.id + ')');
        var rot = code[0] === '#' ? 0 : +code[1];
        var poly = f.map(function (p) { var q = tourne(p, rot); return [arrondi(MARGE + c * T + q[0]), arrondi(MARGE + r * T + q[1])]; });
        if (aire(poly) < 0) poly.reverse();   // tous dans le même sens : leur réunion se remplit sans couture
        sols.push(poly); cases.push([c, r]);
      });
    });
    var dansSol = function (x, y) { for (var i = 0; i < sols.length; i++) if (dansPoly(sols[i], x, y)) return true; return false; };
    // Bordures : chaque bord de sol découpé en petits morceaux ; un morceau dont l'extérieur n'est pas du sol reçoit une bordure,
    // décalée vers l'extérieur de la moitié de son épaisseur (sa face intérieure suit exactement le bord du sol)
    var murs = [];
    sols.forEach(function (poly) {
      for (var i = 0; i < poly.length; i++) {
        var a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
        if (l < 0.01) continue;
        var nx = dy / l, ny = -dx / l;   // normale extérieure (polygone dans le sens positif, axe y vers le bas)
        var n = Math.max(1, Math.ceil(l / 8)), debut = -1;
        for (var k = 0; k <= n; k++) {
          var mur = false;
          if (k < n) { var u = (k + 0.5) / n, mx = a[0] + dx * u, my = a[1] + dy * u; mur = !dansSol(mx + nx * 2, my + ny * 2); }
          if (mur && debut < 0) debut = k;
          if (!mur && debut >= 0) {
            var u0 = debut / n, u1 = k / n;
            murs.push({ a: [arrondi(a[0] + dx * u0 + nx * EP / 2), arrondi(a[1] + dy * u0 + ny * EP / 2)], b: [arrondi(a[0] + dx * u1 + nx * EP / 2), arrondi(a[1] + dy * u1 + ny * EP / 2)], ep: EP, bord: true });
            debut = -1;
          }
        }
      }
    });
    // Objets
    var zones = [], poteaux = [], blocs = [], tunnels = [], mobiles = [];
    var forme = function (o) {
      if (o.poly) return { poly: o.poly.map(P) };
      if (o.rect) { var q = o.rect; return { poly: [[X(q[0]), Y(q[1])], [X(q[2]), Y(q[1])], [X(q[2]), Y(q[3])], [X(q[0]), Y(q[3])]] }; }
      return { c: P(o.c), r: typeof o.r === 'number' ? L(o.r) : [L(o.r[0]), L(o.r[1])] };
    };
    var DIR = { n: [0, -1], s: [0, 1], e: [1, 0], o: [-1, 0] };
    (h.objets || []).forEach(function (o) {
      if (o.t === 'sable' || o.t === 'glace' || o.t === 'eau') zones.push(Object.assign({ type: o.t }, forme(o)));
      else if (o.t === 'pente') zones.push(Object.assign({ type: 'pente', a: [DIR[o.dir][0] * (o.f || 240), DIR[o.dir][1] * (o.f || 240)] }, forme(o)));
      else if (o.t === 'bosse' || o.t === 'creux') zones.push({ type: o.t, c: P(o.c), r: L(o.r), a: o.f || 300 });
      else if (o.t === 'poteau' || o.t === 'ressort') poteaux.push({ c: P(o.c), r: L(o.r || 0.08), mat: o.t === 'ressort' ? 'ressort' : 'pierre' });
      else if (o.t === 'muret') murs.push({ a: P(o.a), b: P(o.b), ep: EP, mat: o.mat || h.bord || 'bois' });
      else if (o.t === 'bloc') blocs.push(forme(o).poly);
      else if (o.t === 'tunnel') tunnels.push(forme(o).poly);
      // Obstacles qui bougent (5.54) : moulin à pales, barrière qui s'ouvre et se ferme, bloc qui coulisse
      else if (o.t === 'moulin') mobiles.push({ type: 'moulin', c: P(o.c), r: L(o.r), n: o.n || 4, periode: o.periode || 6, sens: o.sens || 1 });
      else if (o.t === 'porte') mobiles.push({ type: 'porte', a: P(o.a), b: P(o.b), periode: o.periode || 5, ouvert: o.ouvert || 0.4 });
      else if (o.t === 'navette') mobiles.push({ type: 'navette', de: P(o.de), a: P(o.a), l: L(o.l || 0.35), h: L(o.h || 0.2), periode: o.periode || 4 });
    });
    // L'ordre des zones compte (la dernière l'emporte) : reliefs d'abord, puis sable, glace, eau
    var ordre = { pente: 0, bosse: 0, creux: 0, sable: 1, glace: 2, eau: 3 };
    zones.sort(function (a, b) { return ordre[a.type] - ordre[b.type]; });
    var W = arrondi(2 * MARGE + nc * T), H = arrondi(2 * MARGE + nl * T);
    var trou = {
      id: h.id, nom: h.nom, par: h.par, bord: h.bord || 'bois', taille: [W, H], depart: P(h.depart), trou: P(h.trou),
      sols: sols, murs: murs, blocs: blocs, poteaux: poteaux, zones: zones, tunnels: tunnels, mobiles: mobiles, saison: h.saison
    };
    trou.decor = decorAuto(trou, cases, nc, nl, dansSol);
    return trou;
  }

  // Décor tiré au hasard (toujours le même pour un trou) dans les tuiles vides, sans jamais déborder sur le parcours
  function decorAuto(trou, cases, nc, nl, dansSol) {
    var rnd = hasard(graineDe(trou.id)), d = [], pris = {};
    cases.forEach(function (c) { pris[c[0] + ',' + c[1]] = true; });
    var loin = function (x, y, r) {   // assez loin du sol et des autres éléments du décor
      for (var a = 0; a < 16; a++) { var t = a * Math.PI / 8; if (dansSol(x + Math.cos(t) * (r + 16), y + Math.sin(t) * (r + 16))) return false; }
      if (dansSol(x, y)) return false;
      for (var i = 0; i < d.length; i++) if (Math.hypot(d[i].c[0] - x, d[i].c[1] - y) < (d[i].r + r) * 0.9) return false;
      return true;
    };
    var poser = function (type, x0, y0, w, h, r0, r1, essais) {
      for (var k = 0; k < essais; k++) {
        var r = r0 + rnd() * (r1 - r0), x = x0 + r * 0.4 + rnd() * (w - r * 0.8), y = y0 + r * 0.4 + rnd() * (h - r * 0.8);
        if (loin(x, y, type === 'fleurs' ? r * 0.5 : r)) { d.push({ type: type, c: [arrondi(x), arrondi(y)], r: arrondi(r) }); return true; }
      }
      return false;
    };
    // Une rangée de tuiles en plus au-dessus et au-dessous : visible quand le trou est moins haut que l'écran
    for (var r = -1; r <= nl; r++) for (var c = 0; c < nc; c++) {
      if (pris[c + ',' + r]) continue;
      var x0 = MARGE + c * T, y0 = MARGE + r * T, t = rnd();
      if (t < 0.07) { if (poser('mare', x0 + 6, y0 + 6, T - 12, T - 12, 30, 42, 6)) { var m = d[d.length - 1]; m.r = [m.r, arrondi(m.r * 0.72)]; d.push({ type: 'nenuphar', c: [m.c[0] - 8, m.c[1] - 4], r: 8 }); } }
      else if (t < 0.62) poser('arbre', x0, y0, T, T, 24, 36, 8);
      else poser('buisson', x0, y0, T, T, 13, 18, 8);
      poser('fleurs', x0, y0, T, T, 12, 20, 6);
      if (rnd() < 0.6) poser('buisson', x0, y0, T, T, 11, 16, 6);
      if (rnd() < 0.45) poser('rocher', x0, y0, T, T, 6, 10, 6);
    }
    return d;
  }

  // ================== LE PARCOURS DE 18 TROUS ==================
  // De plus en plus riche : on découvre une pièce ou un obstacle à la fois, puis on les combine.
  var PARCOURS = [
    { id: 'p01', nom: 'Tout droit', par: 2, depart: [1.5, 3.62], trou: [1.5, 0.5],
      plan: ['.. ## ..',
             '.. ## ..',
             '.. ## ..',
             '.. ## ..'] },
    { id: 'p02', nom: 'Le coude', par: 2, depart: [0.5, 3.62], trou: [2.5, 0.5],
      plan: ['v3 ## ##',
             '## .. ..',
             '## .. ..',
             '## .. ..'] },
    { id: 'p03', nom: 'La bosse', par: 2, depart: [2.3, 3.62], trou: [0.62, 0.55],
      plan: ['b3 ## b0',
             '## ## ##',
             '## ## ##',
             '## ## ##'],
      objets: [{ t: 'bosse', c: [1.5, 1.9], r: 0.72, f: 330 }] },
    { id: 'p04', nom: 'Le bunker', par: 3, depart: [0.5, 3.62], trou: [2.05, 0.45],
      plan: ['b3 ## b0',
             '## ## ##',
             '## .. ..',
             '## .. ..'],
      objets: [{ t: 'sable', c: [1.75, 1.05], r: [0.62, 0.2] }, { t: 'sable', c: [0.42, 0.62], r: [0.26, 0.2] }] },
    { id: 'p05', nom: 'La rampe', par: 2, depart: [1.5, 4.62], trou: [1.5, 0.55],
      plan: ['.. ## ..',
             '.. ## ..',
             '.. ## ..',
             '.. ## ..',
             '.. ## ..'],
      objets: [{ t: 'pente', rect: [1, 1.7, 2, 2.7], dir: 's', f: 260 }, { t: 'sable', c: [1.5, 0.14], r: [0.4, 0.1] }] },
    { id: 'p06', nom: 'Par la bande', par: 2, depart: [0.5, 2.62], trou: [2.5, 2.5],
      plan: ['b3 ## b0',
             '## .. ##',
             '## .. ##'] },
    { id: 'p07', nom: 'La patinoire', par: 3, depart: [1.5, 4.62], trou: [0.5, 0.5],
      plan: ['## ## ##',
             '## ## ##',
             '.. ## ..',
             '.. ## ..',
             '.. ## ..'],
      objets: [{ t: 'glace', rect: [0, 0, 3, 1.75] }, { t: 'sable', c: [2.45, 0.5], r: [0.4, 0.34] }] },
    { id: 'p08', nom: 'La passerelle', par: 3, depart: [0.6, 3.62], trou: [2.4, 0.5],
      plan: ['## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##'],
      objets: [{ t: 'eau', rect: [0, 1.62, 1.28, 2.3] }, { t: 'eau', rect: [1.72, 1.62, 3, 2.3] }] },
    { id: 'p09', nom: 'La cuvette', par: 2, depart: [1.5, 3.62], trou: [1.5, 1.0],
      plan: ['b3 ## b0',
             '## ## ##',
             '## ## ##',
             'b2 ## b1'],
      objets: [{ t: 'creux', c: [1.5, 1.0], r: 0.78, f: 260 }, { t: 'poteau', c: [1.0, 2.15], r: 0.08 }, { t: 'poteau', c: [2.0, 2.15], r: 0.08 }, { t: 'poteau', c: [1.5, 2.55], r: 0.08 }] },
    { id: 'p10', nom: 'Le serpent', par: 3, depart: [2.5, 6.62], trou: [2.55, 0.5],
      plan: ['v3 ## ##',
             '## .. ..',
             '## .. ..',
             'v2 ## v0',
             '.. .. ##',
             '.. .. ##',
             '.. .. ##'],
      objets: [{ t: 'moulin', c: [1.5, 3.5], r: 0.42, periode: 6 }] },
    { id: 'p11', nom: 'Les champignons', par: 3, depart: [1.5, 4.62], trou: [1.5, 0.42],
      plan: ['b3 ## b0',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '.. ## ..'],
      objets: [{ t: 'ressort', c: [1.5, 1.05], r: 0.11 }, { t: 'ressort', c: [0.75, 1.75], r: 0.1 }, { t: 'ressort', c: [2.25, 1.75], r: 0.1 }, { t: 'ressort', c: [1.5, 2.45], r: 0.1 }] },
    { id: 'p12', nom: 'Le tunnel', par: 2, depart: [0.5, 3.62], trou: [2.5, 0.5],
      plan: ['## ## ##',
             '## .. ..',
             '## .. ..',
             '## .. ..'],
      objets: [{ t: 'tunnel', rect: [0.92, 0.02, 2.0, 0.98] }, { t: 'sable', c: [0.5, 0.3], r: [0.3, 0.2] },
               { t: 'porte', a: [0, 2.0], b: [1, 2.0], periode: 5, ouvert: 0.45 }] },
    { id: 'p13', nom: 'Les deux rampes', par: 3, depart: [1.5, 5.62], trou: [0.45, 0.45],
      plan: ['## ## ##',
             '## ## ##',
             '.. ## ..',
             '.. ## ..',
             '.. ## ..',
             '.. ## ..'],
      objets: [{ t: 'pente', rect: [1, 4.1, 2, 5], dir: 's', f: 230 }, { t: 'pente', rect: [1, 2.2, 2, 3.1], dir: 's', f: 270 }, { t: 'bloc', rect: [1.2, 0.55, 1.8, 1.45] },
               { t: 'navette', de: [1.22, 3.6], a: [1.78, 3.6], l: 0.38, h: 0.2, periode: 4 }] },
    { id: 'p14', nom: 'L\'îlot', par: 3, depart: [1.5, 4.62], trou: [1.5, 1.3], bord: 'pierre',
      plan: ['## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##'],
      objets: [{ t: 'eau', poly: [[0.55, 2.33], [0.55, 0.45], [2.45, 0.45], [2.45, 2.33], [1.67, 2.33], [1.67, 2.0], [2.12, 2.0], [2.12, 0.78],
                                  [0.88, 0.78], [0.88, 2.0], [1.33, 2.0], [1.33, 2.33]] }] },
    { id: 'p15', nom: 'Le labyrinthe', par: 3, depart: [0.5, 4.62], trou: [0.5, 0.5], bord: 'pierre',
      plan: ['## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##'],
      objets: [{ t: 'muret', a: [0, 1.6], b: [2.05, 1.6] }, { t: 'muret', a: [0.95, 3.2], b: [3, 3.2] }, { t: 'moulin', c: [2.5, 2.4], r: 0.36, periode: 5, sens: -1 }] },
    { id: 'p16', nom: 'Glace et sable', par: 3, depart: [0.5, 4.62], trou: [2.1, 0.45],
      plan: ['v3 ## ##',
             '## ## ##',
             '## .. ..',
             '## .. ..',
             '## .. ..'],
      objets: [{ t: 'glace', rect: [0, 0, 2.35, 2.0] }, { t: 'sable', c: [2.68, 1.0], r: [0.3, 0.9] }, { t: 'pente', rect: [0, 2.3, 1, 3.3], dir: 's', f: 200 }] },
    { id: 'p17', nom: 'Le grand détour', par: 4, depart: [0.5, 7.62], trou: [0.5, 0.5],
      plan: ['## ## ##',
             '## ## ##',
             '.. .. ##',
             '.. .. ##',
             'v3 ## v1',
             '## .. ..',
             '## .. ..',
             '## .. ..'],
      objets: [{ t: 'pente', rect: [2, 2.1, 3, 3.1], dir: 's', f: 230 }, { t: 'eau', c: [1.45, 1.1], r: [0.42, 0.3] }, { t: 'bosse', c: [0.5, 6.2], r: 0.4, f: 300 }, { t: 'sable', c: [2.5, 0.35], r: [0.3, 0.2] },
               { t: 'porte', a: [3, 4.0], b: [2, 4.0], periode: 6, ouvert: 0.4 }] },
    { id: 'p18', nom: 'La grande finale', par: 4, depart: [1.5, 7.62], trou: [1.5, 0.55], bord: 'pierre',
      plan: ['b3 ## b0',
             '## ## ##',
             '## .. ##',
             '## .. ##',
             '## ## ##',
             '.. ## ..',
             '.. ## ..',
             '.. ## ..'],
      objets: [{ t: 'pente', rect: [1, 5.2, 2, 6.3], dir: 's', f: 250 }, { t: 'moulin', c: [1.5, 4.45], r: 0.44, periode: 6 },
               { t: 'sable', c: [0.5, 2.7], r: [0.32, 0.34] }, { t: 'glace', rect: [2, 2, 3, 4] }, { t: 'tunnel', rect: [0.02, 2.2, 0.98, 3.4] },
               { t: 'eau', c: [1.5, 1.42], r: [0.4, 0.17] }, { t: 'creux', c: [1.5, 0.55], r: 0.42, f: 200 }] }
  ];

  var compiles = {};
  function trouCompile(i) { var h = PARCOURS[i]; return compiles[h.id] || (compiles[h.id] = compiler(h)); }

  return { arc: arc, ESSAI: ESSAI, PARCOURS: PARCOURS, compiler: compiler, trou: trouCompile, T: T, MARGE: MARGE };
})();

if (typeof module !== 'undefined') module.exports = MGT;
