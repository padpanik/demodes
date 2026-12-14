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
  //   5.89 : { t: 'congere', a, b } (mur mou) · { t: 'elastique', a, b } (bande qui renvoie) · { t: 'clapet', a, b, dir } (portillon : on ne passe que vers dir)
  //          { t: 'tourbillon', c, r, f, sens } (force tournante : 1 = sens des aiguilles d'une montre)
  var T = 120, MARGE = 14, EP = 10;
  var FORMES = {
    '#': [[0, 0], [T, 0], [T, T], [0, T]],
    v: [[0, T]].concat(arc(0, T, T, -90, 0, 12)),
    b: [[0, 0], [T / 2, 0], [T, T / 2], [T, T], [0, T]],
    d: [[0, 0], [T, T], [0, T]],
    // 5.63 (demandé par l'utilisateur) : pièces étroites, couloir de 0,36 tuile au milieu (L0 → L1), et deux pièces à effet
    e: [[0, T], [0, 0.55 * T], [0.32 * T, 0], [0.68 * T, 0], [T, 0.55 * T], [T, T]],                                   // entonnoir : large au sud, étroit au nord
    s: [[0, 0], [T, 0], [0.68 * T, 0.4 * T], [0.68 * T, 0.6 * T], [T, T], [0, T], [0.32 * T, 0.6 * T], [0.32 * T, 0.4 * T]],   // sablier : large aux deux bouts
    c: [[0.32 * T, 0], [0.68 * T, 0], [0.68 * T, T], [0.32 * T, T]],                                                  // couloir étroit, nord-sud
    k: arc(0, T, 0.68 * T, -90, 0, 10).concat(arc(0, T, 0.32 * T, 0, -90, 6)),                                         // couloir coudé (ouest et sud, comme v0)
    g: [[0, T], [0, 0.5 * T], [0.32 * T, 0.5 * T], [0.32 * T, 0], [0.68 * T, 0], [0.68 * T, 0.5 * T], [T, 0.5 * T], [T, T]],    // goulot à bords droits
    j: [[0, 0], [T, 0], [T, T], [0, T]],   // tremplin vers le nord : rampe à monter, pas de bordure au bord nord, la balle s'envole
    a: [[0, 0], [T, 0], [T, T], [0, T]],   // accélérateur vers le nord : tapis qui pousse la balle
    // 5.64 : tuyau souterrain (entrée, sortie), tapis roulant, volcan, pont-levis
    r: [[0, 0], [T, 0], [T, T], [0, T]], l: [[0, 0], [T, 0], [T, T], [0, T]], p: [[0, 0], [T, 0], [T, T], [0, T]],
    u: [[0, 0], [T, 0], [T, T], [0, T]], o: [[0, 0], [T, 0], [T, T], [0, T]]
  };
  // Les pièces, dans l'ordre de la palette de l'éditeur (rot : nombre de rotations qui changent la pièce)
  var PIECES = [
    { k: '#', nom: 'Carré', rot: 1 }, { k: 'v', nom: 'Virage', rot: 4 }, { k: 'b', nom: 'Coin coupé', rot: 4 }, { k: 'd', nom: 'Diagonale', rot: 4 },
    { k: 'e', nom: 'Entonnoir', rot: 4 }, { k: 's', nom: 'Sablier', rot: 2 }, { k: 'g', nom: 'Goulot à bords droits', rot: 4 },
    { k: 'c', nom: 'Couloir étroit', rot: 2 }, { k: 'k', nom: 'Couloir coudé', rot: 4 },
    { k: 'j', nom: 'Tremplin (saute le vide)', rot: 4 }, { k: 'a', nom: 'Accélérateur', rot: 4 },
    { k: 'r', nom: 'Tapis roulant', rot: 4 }, { k: 'l', nom: 'Volcan (le trou au sommet ?)', rot: 1 }, { k: 'p', nom: 'Pont-levis', rot: 2 },
    { k: 'u', nom: 'Entrée de tuyau', rot: 1 }, { k: 'o', nom: 'Sortie de tuyau (1re entrée → 1re sortie…)', rot: 4 }
  ];
  var FORCE_TAPIS = 300, VOLCAN = { r: 0.47, f: 420 }, PONT = { periode: 6, ouvert: 0.22 };
  var FORCE_RAMPE_SAUT = 200, FORCE_ACCEL = 760;
  // Direction « nord » d'une pièce tournée r fois (sens des aiguilles d'une montre)
  function dirPiece(r) { return [[0, -1], [1, 0], [0, 1], [-1, 0]][r % 4]; }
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
    var sols = [], cases = [], sauts = [], zonesPieces = [], survoles = [], ravins = [], entrees = [], sorties = [], ponts = [];
    lignes.forEach(function (l, r) {
      l.forEach(function (code, c) {
        if (code === '..') return;
        var f = FORMES[code[0]];
        if (!f) throw new Error('Pièce inconnue « ' + code + ' » (' + h.id + ')');
        var rot = code[0] === '#' || code[0] === 'l' || code[0] === 'u' ? 0 : +code[1];
        var ici = function (p) { var q = tourne(p, rot); return [arrondi(MARGE + c * T + q[0]), arrondi(MARGE + r * T + q[1])]; };
        var poly = f.map(ici);
        if (aire(poly) < 0) poly.reverse();   // tous dans le même sens : leur réunion se remplit sans couture
        sols.push(poly); cases.push([c, r]);
        var n = dirPiece(rot);
        if (code[0] === 'j') {   // tremplin : le bord nord (tourné) est la lèvre, la rampe monte vers elle
          var la = ici([0, 0]), lb = ici([T, 0]);
          sauts.push({ a: la, b: lb, n: n });
          for (var q = 1; q <= 4; q++) survoles.push([c + n[0] * q, r + n[1] * q]);   // pas d'arbre sur le chemin du saut
          for (q = 1; q <= 4; q++) {   // le vide juste devant la lèvre est un ravin
            var cc = c + n[0] * q, rr = r + n[1] * q, lr = lignes[rr];
            if (!lr || cc < 0 || cc >= nc || (lr[cc] && lr[cc] !== '..')) break;
            ravins.push([MARGE + cc * T, MARGE + rr * T, MARGE + (cc + 1) * T, MARGE + (rr + 1) * T]);
          }
          zonesPieces.push({ type: 'pente', poly: poly.slice(), a: [-n[0] * FORCE_RAMPE_SAUT, -n[1] * FORCE_RAMPE_SAUT], saut: true, levre: [la, lb] });
        }
        var centre = ici([T / 2, T / 2]);
        if (code[0] === 'r') zonesPieces.push({ type: 'pente', poly: poly.slice(), a: [n[0] * FORCE_TAPIS, n[1] * FORCE_TAPIS], tapis: true });
        if (code[0] === 'l') zonesPieces.push({ type: 'bosse', c: centre, r: arrondi(VOLCAN.r * T), a: VOLCAN.f, volcan: true });
        if (code[0] === 'u') { entrees.push(centre); zonesPieces.push({ type: 'creux', c: centre, r: arrondi(0.26 * T), a: 150, tuyau: true }); }
        if (code[0] === 'o') sorties.push({ c: centre, d: n });
        if (code[0] === 'p') {   // pont-levis : l'eau de chaque côté du pont, qui se lève de temps en temps
          [[0, 0, 0.32 * T, T], [0.68 * T, 0, T, T]].forEach(function (q) { zonesPieces.push({ type: 'eau', poly: [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]].map(ici) }); });
          ponts.push({ type: 'pont', poly: [[0.32 * T, 0], [0.68 * T, 0], [0.68 * T, T], [0.32 * T, T]].map(ici), n: n, periode: PONT.periode, ouvert: PONT.ouvert, dec: (c * 7 + r * 3) % 6 });   // ponts décalés dans le temps
        }
        if (code[0] === 'a') zonesPieces.push({ type: 'pente', poly: [[0.18 * T, 0.1 * T], [0.82 * T, 0.1 * T], [0.82 * T, 0.9 * T], [0.18 * T, 0.9 * T]].map(ici), a: [n[0] * FORCE_ACCEL, n[1] * FORCE_ACCEL], boost: true });
      });
    });
    // Un morceau de bord posé sur la lèvre d'un tremplin n'a pas de bordure
    var surLevre = function (x, y) {
      return sauts.some(function (s) {
        var ex = s.b[0] - s.a[0], ey = s.b[1] - s.a[1], l2 = ex * ex + ey * ey, u = ((x - s.a[0]) * ex + (y - s.a[1]) * ey) / l2;
        return u >= 0 && u <= 1 && Math.hypot(s.a[0] + u * ex - x, s.a[1] + u * ey - y) < 0.5;
      });
    };
    var dansSol = function (x, y) { for (var i = 0; i < sols.length; i++) if (dansPoly(sols[i], x, y)) return true; return false; };
    // Bordures (5.64, jointures propres) : on garde exactement les morceaux du bord des sols qui ne touchent pas un autre sol
    // (chaque côté coupé aux sommets des autres pièces posés dessus), on les enchaîne en lignes continues, puis on décale chaque ligne
    // vers l'extérieur de la moitié de l'épaisseur, avec des angles en onglet : les bordures se rejoignent sans bosse ni recouvrement.
    var morceaux = [];
    sols.forEach(function (poly, ip) {
      for (var i = 0; i < poly.length; i++) {
        var a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
        if (l < 0.01) continue;
        var nx = dy / l, ny = -dx / l, ts = [0, 1];   // normale extérieure (polygone dans le sens positif, axe y vers le bas)
        sols.forEach(function (q, iq) {
          if (iq === ip) return;
          for (var j = 0; j < q.length; j++) {
            var p = q[j], u = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (l * l);
            if (u > 1e-4 && u < 1 - 1e-4 && Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / l < 0.3) ts.push(u);
            var c = q[(j + 1) % q.length], ex = c[0] - p[0], ey = c[1] - p[1], den = dx * ey - dy * ex;   // un côté qui croise celui-ci
            if (Math.abs(den) > 1e-6) {
              var t1 = ((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / den, t2 = ((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / den;
              if (t1 > 1e-4 && t1 < 1 - 1e-4 && t2 >= -1e-4 && t2 <= 1 + 1e-4) ts.push(t1);
            }
          }
        });
        ts.sort(function (x, y) { return x - y; });
        for (var k = 0; k + 1 < ts.length; k++) {
          if (ts[k + 1] - ts[k] < 1e-4) continue;
          var um = (ts[k] + ts[k + 1]) / 2, mx = a[0] + dx * um, my = a[1] + dy * um;
          if (dansSol(mx + nx * 2, my + ny * 2) || surLevre(mx, my)) continue;
          morceaux.push({ a: [a[0] + dx * ts[k], a[1] + dy * ts[k]], b: [a[0] + dx * ts[k + 1], a[1] + dy * ts[k + 1]], n: [nx, ny] });
        }
      }
    });
    var cle = function (p) { return Math.round(p[0] * 5) + ',' + Math.round(p[1] * 5); }, partants = {};
    morceaux.forEach(function (m) { (partants[cle(m.a)] = partants[cle(m.a)] || []).push(m); });
    var murs = [];
    morceaux.forEach(function (m0) {
      if (m0.pris) return;
      // Remonter au début de la ligne (si elle est ouverte), puis la suivre
      var debut = m0, vus = 0;
      while (vus++ < morceaux.length) {
        var avant = morceaux.find(function (x) { return !x.pris && x !== debut && cle(x.b) === cle(debut.a); });
        if (!avant || avant === m0) break;
        debut = avant;
      }
      var ligne = [], m = debut;
      while (m && !m.pris) {
        m.pris = true; ligne.push(m);
        m = (partants[cle(m.b)] || []).find(function (x) { return !x.pris; });
      }
      var ferme = cle(ligne[ligne.length - 1].b) === cle(ligne[0].a);
      // Points de la ligne, sans les points au milieu d'un trait droit
      var pts = [ligne[0].a].concat(ligne.map(function (x) { return x.b; })), nrm = ligne.map(function (x) { return x.n; });
      if (ferme) pts.pop();
      var P = [], N = [];
      for (var i = 0; i < pts.length; i++) {
        var nIn = i > 0 ? nrm[i - 1] : ferme ? nrm[nrm.length - 1] : null, nOut = i < nrm.length ? nrm[i] : null;
        if (nIn && nOut && nIn[0] * nOut[0] + nIn[1] * nOut[1] > 0.99999 && (i > 0 || ferme)) continue;
        P.push(pts[i]); N.push([nIn, nOut]);
      }
      var d = EP / 2, dec = P.map(function (p, i) {
        var n1 = N[i][0] || N[i][1], n2 = N[i][1] || N[i][0], dot = n1[0] * n2[0] + n1[1] * n2[1];
        var f = d / Math.max(0.35, 1 + dot);   // onglet, borné pour les angles très aigus
        return [arrondi(p[0] + (n1[0] + n2[0]) * f), arrondi(p[1] + (n1[1] + n2[1]) * f)];
      });
      for (var k = 0; k + 1 < dec.length; k++) murs.push({ a: dec[k], b: dec[k + 1], ep: EP, bord: true });
      if (ferme && dec.length > 1) murs.push({ a: dec[dec.length - 1], b: dec[0], ep: EP, bord: true });
    });
    // Objets
    var zones = zonesPieces, poteaux = [], blocs = [], tunnels = [], mobiles = ponts.slice();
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
      // 5.89 : congère (mur de neige mou), bande élastique (renvoie plus fort), portillon à sens unique, tourbillon
      else if (o.t === 'congere') murs.push({ a: P(o.a), b: P(o.b), ep: 14, mat: 'neige' });
      else if (o.t === 'elastique') murs.push({ a: P(o.a), b: P(o.b), ep: 8, mat: 'ressort' });
      else if (o.t === 'clapet') {
        var ca = P(o.a), cb = P(o.b), cl = Math.hypot(cb[0] - ca[0], cb[1] - ca[1]) || 1, cn = [-(cb[1] - ca[1]) / cl, (cb[0] - ca[0]) / cl], cd = DIR[o.dir || 'n'];
        if (cn[0] * cd[0] + cn[1] * cd[1] < 0) cn = [-cn[0], -cn[1]];
        murs.push({ a: ca, b: cb, ep: 6, mat: 'bois', pass: [arrondi(cn[0] * 1000) / 1000, arrondi(cn[1] * 1000) / 1000], clapet: true });
      }
      else if (o.t === 'tourbillon') zones.push({ type: 'tourbillon', c: P(o.c), r: L(o.r || 0.45), a: o.f || 320, sens: o.sens || 1 });
      else if (o.t === 'bloc') blocs.push(forme(o).poly);
      else if (o.t === 'tunnel') tunnels.push(forme(o).poly);
      // Obstacles qui bougent (5.54) : moulin à pales, barrière qui s'ouvre et se ferme, bloc qui coulisse
      else if (o.t === 'moulin') mobiles.push({ type: 'moulin', c: P(o.c), r: L(o.r), n: o.n || 4, periode: o.periode || 6, sens: o.sens || 1 });
      else if (o.t === 'porte') mobiles.push({ type: 'porte', a: P(o.a), b: P(o.b), periode: o.periode || 5, ouvert: o.ouvert || 0.4 });
      else if (o.t === 'navette') mobiles.push({ type: 'navette', de: P(o.de), a: P(o.a), l: L(o.l || 0.35), h: L(o.h || 0.2), periode: o.periode || 4 });
    });
    // L'ordre des zones compte (la dernière l'emporte) : reliefs d'abord, puis sable, glace, eau
    var ordre = { pente: 0, bosse: 0, creux: 0, tourbillon: 0, sable: 1, glace: 2, eau: 3 };
    zones.sort(function (a, b) { return ordre[a.type] - ordre[b.type]; });
    var W = arrondi(2 * MARGE + nc * T), H = arrondi(2 * MARGE + nl * T);
    var trou = {
      id: h.id, nom: h.nom, par: h.par, bord: h.bord || 'bois', taille: [W, H], depart: P(h.depart), trou: P(h.trou),
      sols: sols, murs: murs, sauts: sauts, ravins: ravins,
      tuyaux: entrees.slice(0, sorties.length).map(function (e, i) { return { e: e, s: sorties[i].c, d: sorties[i].d, k: i }; }), blocs: blocs, poteaux: poteaux, zones: zones, tunnels: tunnels, mobiles: mobiles, saison: h.saison, theme: h.theme || 'jardin'
    };
    trou.decor = decorAuto(trou, cases.concat(survoles), nc, nl, dansSol);
    return trou;
  }

  // Décor tiré au hasard (toujours le même pour un trou) dans les tuiles vides, sans jamais déborder sur le parcours
  function decorAuto(trou, cases, nc, nl, dansSol) {
    if (trou.theme === 'plage') return decorPlage(trou, cases, nc, nl, dansSol);
    if (trou.theme === 'automne' || trou.theme === 'neige') return decorTheme(trou, cases, nc, nl, dansSol);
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

  // Décor de la plage (5.57) : palmiers et parasols (au-dessus de la balle), flaques, coquillages, étoiles de mer, oyats, rochers
  function decorPlage(trou, cases, nc, nl, dansSol) {
    var rnd = hasard(graineDe(trou.id)), d = [], pris = {};
    cases.forEach(function (c) { pris[c[0] + ',' + c[1]] = true; });
    var loin = function (x, y, r) {
      for (var a = 0; a < 16; a++) { var t = a * Math.PI / 8; if (dansSol(x + Math.cos(t) * (r + 16), y + Math.sin(t) * (r + 16))) return false; }
      if (dansSol(x, y)) return false;
      for (var i = 0; i < d.length; i++) if (Math.hypot(d[i].c[0] - x, d[i].c[1] - y) < (d[i].r + r) * 0.9) return false;
      return true;
    };
    var poser = function (type, x0, y0, w, h, r0, r1, essais) {
      for (var k = 0; k < essais; k++) {
        var r = r0 + rnd() * (r1 - r0), x = x0 + r * 0.4 + rnd() * (w - r * 0.8), y = y0 + r * 0.4 + rnd() * (h - r * 0.8);
        var tasse = type === 'coquillages' || type === 'oyats';
        if (loin(x, y, tasse ? r * 0.5 : r)) { d.push({ type: type, c: [arrondi(x), arrondi(y)], r: arrondi(r) }); return true; }
      }
      return false;
    };
    for (var r = -1; r <= nl; r++) for (var c = 0; c < nc; c++) {
      if (pris[c + ',' + r]) continue;
      var x0 = MARGE + c * T, y0 = MARGE + r * T, t = rnd();
      if (t < 0.14) { if (poser('flaque', x0 + 6, y0 + 6, T - 12, T - 12, 30, 42, 6)) { var m = d[d.length - 1]; m.r = [m.r, arrondi(m.r * 0.7)]; } }
      else if (t < 0.6) poser('palmier', x0, y0, T, T, 26, 36, 8);
      else if (t < 0.8) poser('parasol', x0, y0, T, T, 17, 22, 8);
      else poser('oyats', x0, y0, T, T, 12, 18, 8);
      poser('coquillages', x0, y0, T, T, 12, 18, 6);
      if (rnd() < 0.55) poser('oyats', x0, y0, T, T, 10, 15, 6);
      if (rnd() < 0.4) poser('rocher', x0, y0, T, T, 6, 11, 6);
      if (rnd() < 0.35) poser('etoile', x0, y0, T, T, 6, 8, 6);
    }
    return d;
  }

  // Décors de la forêt d'automne et de la montagne (5.89), sur le même principe que la plage
  function decorTheme(trou, cases, nc, nl, dansSol) {
    var rnd = hasard(graineDe(trou.id)), d = [], pris = {}, foret = trou.theme === 'automne';
    cases.forEach(function (c) { pris[c[0] + ',' + c[1]] = true; });
    var petits = { champignons: 1, tasFeuilles: 1, fougere: 1, traces: 1 };
    var loin = function (x, y, r) {
      for (var a = 0; a < 16; a++) { var t = a * Math.PI / 8; if (dansSol(x + Math.cos(t) * (r + 16), y + Math.sin(t) * (r + 16))) return false; }
      if (dansSol(x, y)) return false;
      for (var i = 0; i < d.length; i++) if (Math.hypot(d[i].c[0] - x, d[i].c[1] - y) < (d[i].r + r) * 0.9) return false;
      return true;
    };
    var poser = function (type, x0, y0, w, h, r0, r1, essais) {
      for (var k = 0; k < essais; k++) {
        var r = r0 + rnd() * (r1 - r0), x = x0 + r * 0.4 + rnd() * (w - r * 0.8), y = y0 + r * 0.4 + rnd() * (h - r * 0.8);
        if (loin(x, y, petits[type] ? r * 0.5 : r)) { d.push({ type: type, c: [arrondi(x), arrondi(y)], r: arrondi(r) }); return true; }
      }
      return false;
    };
    for (var r = -1; r <= nl; r++) for (var c = 0; c < nc; c++) {
      if (pris[c + ',' + r]) continue;
      var x0 = MARGE + c * T, y0 = MARGE + r * T, t = rnd();
      if (foret) {
        if (t < 0.06) { if (poser('mare', x0 + 6, y0 + 6, T - 12, T - 12, 28, 38, 6)) { var m = d[d.length - 1]; m.r = [m.r, arrondi(m.r * 0.72)]; } }
        else if (t < 0.66) poser('arbreRoux', x0, y0, T, T, 24, 37, 8);
        else if (t < 0.8) poser('souche', x0, y0, T, T, 10, 15, 8);
        else poser('citrouille', x0, y0, T, T, 9, 13, 8);
        poser('tasFeuilles', x0, y0, T, T, 12, 20, 6);
        if (rnd() < 0.5) poser('champignons', x0, y0, T, T, 8, 13, 6);
        if (rnd() < 0.45) poser('fougere', x0, y0, T, T, 11, 16, 6);
        if (rnd() < 0.3) poser('rocher', x0, y0, T, T, 6, 10, 6);
      } else {
        if (t < 0.08) { if (poser('lacGele', x0 + 6, y0 + 6, T - 12, T - 12, 28, 40, 6)) { var lg = d[d.length - 1]; lg.r = [lg.r, arrondi(lg.r * 0.7)]; } }
        else if (t < 0.7) poser('sapin', x0, y0, T, T, 24, 36, 8);
        else if (t < 0.8) poser('bonhomme', x0, y0, T, T, 12, 15, 8);
        else poser('rocherNeige', x0, y0, T, T, 10, 16, 8);
        if (rnd() < 0.6) poser('sapin', x0, y0, T, T, 14, 20, 6);
        if (rnd() < 0.5) poser('traces', x0, y0, T, T, 14, 22, 6);
        if (rnd() < 0.35) poser('rocherNeige', x0, y0, T, T, 6, 10, 6);
      }
    }
    return d;
  }

  // ================== LE JARDIN (refait en profondeur en 5.66) ==================
  // Bordures en bois, un concept par trou, et presque jamais de ligne droite : bandes, choix de route, pièces qui se répondent.
  // Mesure : node minigolf/minigolf-originalite.js jardin (vue directe, virages, détour, trous en un, risque, mécanismes).
  var PARCOURS = [
    { id: 'p01', nom: 'Le premier pas', par: 2, depart: [1.5, 2.62], trou: [2.5, 0.5],
      plan: ['.. ## ##',
             '.. ## ..',
             '.. ## ..'],
      objets: [] },
    { id: 'p02', nom: 'Le sablier géant', par: 3, depart: [0.5, 4.62], trou: [2.5, 0.5],
      plan: ['## ## ##',
             '.. e2 ..',
             '.. c0 ..',
             '.. e0 ..',
             '## ## ##'],
      objets: [{ t: 'sable', c: [1.0, 0.45], r: [0.26, 0.18] }] },
    { id: 'p03', nom: 'La diagonale', par: 2, depart: [0.5, 2.62], trou: [2.5, 0.4],
      plan: ['.. d3 ##',
             'd3 ## d1',
             '## d1 ..'],
      objets: [{ t: 'poteau', c: [1.5, 1.5], r: 0.12 }] },
    { id: 'p04', nom: 'Le raccourci', par: 3, depart: [0.5, 4.62], trou: [2.5, 3.45],
      plan: ['v3 ## v0',
             '## .. ##',
             '## .. ##',
             '## p1 ##',
             '## .. ..'],
      objets: [{ t: 'sable', c: [1.5, 0.5], r: [0.3, 0.2] }] },
    { id: 'p05', nom: 'La toupie', par: 2, depart: [1.5, 3.62], trou: [1.5, 0.35],
      plan: ['v3 ## v0',
             '## ## ##',
             'v2 ## v1',
             '.. ## ..'],
      objets: [{ t: 'moulin', c: [1.5, 1.5], r: 0.5, periode: 5 }] },
    { id: 'p06', nom: 'Le serpent', par: 3, depart: [0.5, 4.62], trou: [0.5, 0.4],
      plan: ['## .. ..',
             'k2 c1 k0',
             '.. .. c0',
             'k3 c1 k1',
             '## .. ..'],
      objets: [] },
    { id: 'p07', nom: 'Le contre-courant', par: 2, depart: [0.5, 3.62], trou: [1.5, 0.45],
      plan: ['v3 ## v0',
             '## r2 ##',
             '## r2 ##',
             '## ## ##'],
      objets: [{ t: 'muret', a: [1, 1], b: [1, 3] }, { t: 'muret', a: [2, 1], b: [2, 3] }, { t: 'sable', c: [0.5, 2.0], r: [0.22, 0.32] }, { t: 'bosse', c: [2.5, 2.0], r: 0.32, f: 300 }] },
    { id: 'p08', nom: 'Les quilles', par: 2, depart: [1.5, 3.62], trou: [1.5, 0.4],
      plan: ['b3 ## b0',
             '## ## ##',
             '## ## ##',
             '## ## ##'],
      objets: [[0.75, 1.1], [1.5, 1.1], [2.25, 1.1], [1.12, 1.7], [1.88, 1.7], [0.75, 2.3], [1.5, 2.3], [2.25, 2.3]].map(function (c) { return { t: 'poteau', c: c, r: 0.08 }; }) },
    { id: 'p09', nom: 'Le volcan', par: 3, depart: [1.5, 3.62], trou: [1.5, 1.5],
      plan: ['## ## ##',
             '## l0 ##',
             '## ## ##',
             '.. ## ..'],
      objets: [{ t: 'muret', a: [0.7, 2.35], b: [2.3, 2.35] }, { t: 'ressort', c: [0.4, 0.4], r: 0.1 }, { t: 'ressort', c: [2.6, 0.4], r: 0.1 }] },
    { id: 'p10', nom: 'Le tuyau malin', par: 2, depart: [2.5, 4.62], trou: [0.5, 0.45],
      plan: ['## o3 ##',
             '.. .. ##',
             'u0 .. ##',
             '## ## ##',
             '.. .. ##'],
      objets: [{ t: 'bosse', c: [2.5, 1.6], r: 0.34, f: 300 }, { t: 'sable', c: [1.75, 0.5], r: [0.22, 0.2] }] },
    { id: 'p11', nom: 'Le tourbillon', par: 2, depart: [1.5, 3.62], trou: [1.5, 1.45],
      plan: ['r1 r1 r2',
             'r0 ## r2',
             'r0 r3 r3',
             '.. ## ..'],
      objets: [{ t: 'muret', a: [1, 1.15], b: [1, 2] }, { t: 'muret', a: [1, 2], b: [2, 2] }, { t: 'muret', a: [2, 2], b: [2, 1.15] }] },
    { id: 'p12', nom: 'Le gué', par: 2, depart: [1.5, 3.62], trou: [0.5, 0.5],
      plan: ['## ## ##',
             '.. .. p0',
             'j0 .. ##',
             '## ## ##'],
      objets: [] },
    { id: 'p13', nom: 'Le flipper', par: 3, depart: [0.5, 4.62], trou: [2.5, 3.45],
      plan: ['v3 ## v0',
             '## ## ##',
             '## ## ##',
             'a0 .. ##',
             '## .. ..'],
      objets: [{ t: 'ressort', c: [1.2, 1.0], r: 0.1 }, { t: 'ressort', c: [2.0, 1.4], r: 0.1 }, { t: 'ressort', c: [1.5, 2.2], r: 0.1 }] },
    { id: 'p14', nom: 'Les deux tuyaux', par: 2, depart: [1.5, 3.62], trou: [2.5, 0.5],
      plan: ['o1 ## ##',
             '.. .. ..',
             'u0 ## u0',
             '.. ## ..',
             '.. o0 ..'],
      objets: [] },
    { id: 'p15', nom: 'Le labyrinthe', par: 3, depart: [0.5, 4.62], trou: [0.5, 0.5], bord: 'pierre',
      plan: ['## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##'],
      objets: [{ t: 'muret', a: [0, 1.6], b: [2.05, 1.6] }, { t: 'muret', a: [0.95, 3.2], b: [3, 3.2] }, { t: 'moulin', c: [2.5, 2.4], r: 0.36, periode: 5, sens: -1 }] },
    { id: 'p16', nom: 'Le grand saut', par: 3, depart: [1.5, 6.62], trou: [1.5, 0.45],
      plan: ['.. ## ..',
             '.. ## ..',
             '.. .. ..',
             '.. .. ..',
             '.. j0 ..',
             '.. a0 ..',
             '.. ## ..'],
      objets: [{ t: 'sable', c: [1.5, 1.55], r: [0.3, 0.22] }] },
    { id: 'p17', nom: 'Le grand détour', par: 4, depart: [0.5, 7.62], trou: [0.5, 0.5],
      plan: ['## ## ##',
             '## ## ##',
             '.. .. ##',
             '.. .. r2',
             'v3 ## v1',
             '## .. ..',
             '## .. ..',
             '## .. ..'],
      objets: [{ t: 'eau', c: [1.45, 1.1], r: [0.42, 0.3] }, { t: 'bosse', c: [0.5, 6.2], r: 0.4, f: 300 }, { t: 'sable', c: [2.5, 0.35], r: [0.3, 0.2] },
               { t: 'porte', a: [3, 4.0], b: [2, 4.0], periode: 6, ouvert: 0.4 }] },
    { id: 'p18', nom: 'La grande finale', par: 5, depart: [0.4, 5.5], trou: [2.5, 0.5],
      plan: ['## c1 l0',
             '## .. ..',
             '## p1 ##',
             '.. .. ..',
             '.. .. j0',
             '## ## v1'],
      objets: [{ t: 'sable', c: [0.5, 1.35], r: [0.22, 0.25] }] }
  ];

  // ================== LA PLAGE (refaite en profondeur en 5.70) ==================
  // Plus coriace que le jardin : bordures de pierre, l'eau tout près du chemin, passages d'une tuile, sauts et ponts à manquer, trajets à plusieurs virages.
  // Mesure : node minigolf/minigolf-originalite.js plage.
  var EAU_SAUF = function (x0, y0, x1, y1, ile) {   // une zone d'eau rectangulaire, sauf une île rectangulaire au milieu
    return [{ t: 'eau', rect: [x0, y0, x1, ile[1]] }, { t: 'eau', rect: [x0, ile[3], x1, y1] }, { t: 'eau', rect: [x0, ile[1], ile[0], ile[3]] }, { t: 'eau', rect: [ile[2], ile[1], x1, ile[3]] }];
  };
  var PLAGE = [
    { id: 'b01', nom: 'Le ponton', par: 2, depart: [1.5, 3.62], trou: [2.5, 0.5],
      plan: ['.. k3 ##',
             '.. c0 ..',
             '.. c0 ..',
             '.. ## ..'],
      objets: [{ t: 'sable', c: [2.72, 0.24], r: [0.16, 0.12] }] },
    { id: 'b02', nom: 'La lagune', par: 3, depart: [0.5, 3.62], trou: [2.5, 0.45], bord: 'pierre',
      plan: ['## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##'],
      objets: [{ t: 'eau', rect: [0, 1.0, 2.25, 1.55] }, { t: 'eau', rect: [0.75, 2.35, 3, 2.9] }, { t: 'sable', c: [0.6, 0.4], r: [0.3, 0.2] }] },
    { id: 'b03', nom: 'Les dunes jumelles', par: 2, depart: [1.5, 3.62], trou: [1.5, 0.45], bord: 'pierre',
      plan: ['## ## ##',
             'l0 .. l0',
             '## ## ##',
             '.. ## ..'],
      objets: [{ t: 'sable', c: [1.5, 0.85], r: [0.3, 0.12] }] },
    { id: 'b04', nom: 'Le courant', par: 2, depart: [1.5, 3.62], trou: [2.5, 0.45], bord: 'pierre',
      plan: ['## ## ##',
             'r3 r3 r3',
             '## ## ##',
             '.. ## ..'],
      objets: [{ t: 'eau', rect: [0, 1.0, 0.5, 2.0] }, { t: 'sable', c: [0.6, 0.4], r: [0.3, 0.2] }, { t: 'bloc', rect: [2.1, 0.72, 2.5, 1.0] }] },
    { id: 'b05', nom: 'Le château', par: 2, depart: [1.5, 3.5], trou: [1.5, 0.6], bord: 'pierre',
      plan: ['b3 ## b0',
             '## ## ##',
             '## ## ##',
             'b2 ## b1'],
      objets: [{ t: 'bloc', rect: [1.15, 1.55, 1.85, 2.25] }, { t: 'eau', c: [0.55, 1.9], r: [0.25, 0.3] }, { t: 'eau', c: [2.45, 1.9], r: [0.25, 0.3] }, { t: 'sable', c: [1.5, 1.2], r: [0.5, 0.18] }, { t: 'ressort', c: [0.55, 0.65], r: 0.1 }, { t: 'ressort', c: [2.45, 0.65], r: 0.1 }] },
    { id: 'b06', nom: 'La grotte marine', par: 3, depart: [0.5, 2.62], trou: [2.5, 2.5], bord: 'pierre',
      plan: ['## c1 ##',
             '## .. ##',
             '## .. ##'],
      objets: [{ t: 'tunnel', rect: [0.9, 0.02, 2.1, 0.98] }, { t: 'eau', c: [2.5, 1.45], r: [0.3, 0.2] }] },
    { id: 'b07', nom: 'Le récif', par: 3, depart: [2.5, 3.62], trou: [0.75, 0.4], bord: 'pierre',
      plan: ['b3 ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##'],
      objets: [{ t: 'bloc', rect: [0.3, 1.2, 0.7, 1.6] }, { t: 'bloc', rect: [1.6, 0.6, 2.0, 1.0] }, { t: 'bloc', rect: [1.1, 2.2, 1.5, 2.6] }, { t: 'bloc', rect: [2.2, 1.7, 2.6, 2.1] },
               { t: 'eau', c: [1.6, 1.55], r: [0.28, 0.22] }, { t: 'eau', c: [0.55, 2.8], r: [0.3, 0.22] }] },
    { id: 'b08', nom: 'Le bac', par: 4, depart: [0.5, 3.62], trou: [2.5, 0.5], bord: 'pierre',
      plan: ['## ## ##',
             '## ## ##',
             '.. ## ..',
             '## ## ##'],
      // 5.80 : le bac traverse le chenal de côté (il le fermait en allant et venant dans le sens du passage : trou impossible)
      // 5.83 : plus de recoins où la balle se faisait coincer ; le bac va d'un bord du chenal à l'autre et laisse passer d'un côté ou de l'autre
      objets: [{ t: 'bloc', rect: [1.0, 2.0, 1.32, 3.0] }, { t: 'bloc', rect: [1.68, 2.0, 2.0, 3.0] },
               { t: 'navette', de: [1.42, 2.5], a: [1.58, 2.5], l: 0.2, h: 0.16, periode: 4 }, { t: 'eau', c: [1.5, 0.95], r: [0.55, 0.25] }, { t: 'sable', c: [2.5, 3.5], r: [0.3, 0.2] }] },
    { id: 'b09', nom: 'Le tapis à bagages', par: 2, depart: [0.5, 3.62], trou: [2.5, 2.5], bord: 'pierre',
      plan: ['r1 r1 r2',
             'r0 .. r2',
             'r0 .. ##',
             '## .. ..'],
      objets: [{ t: 'eau', c: [0.22, 0.22], r: [0.2, 0.2] }, { t: 'eau', c: [2.78, 0.22], r: [0.2, 0.2] }, { t: 'sable', c: [2.5, 2.25], r: [0.3, 0.14] }] },
    { id: 'b10', nom: 'Le port', par: 2, depart: [0.5, 3.62], trou: [2.5, 0.45], bord: 'pierre',
      plan: ['o1 ## ##',
             '.. .. ..',
             '## ## u0',
             '## .. ..'],
      objets: [{ t: 'eau', c: [1.5, 0.2], r: [0.3, 0.13] }, { t: 'eau', c: [1.5, 0.82], r: [0.3, 0.13] }, { t: 'sable', c: [0.5, 2.4], r: [0.25, 0.2] }] },
    { id: 'b11', nom: 'L\'anse', par: 3, depart: [0.5, 3.62], trou: [2.5, 0.45], bord: 'pierre',
      plan: ['.. .. ##',
             'j1 .. ##',
             '## .. ..',
             '## .. ..'],
      objets: [] },
    { id: 'b12', nom: 'La jetée', par: 4, depart: [2.5, 5.62], trou: [0.5, 0.5], bord: 'pierre',
      plan: ['## c1 k0',
             '.. .. c0',
             '.. .. ##',
             '.. .. c0',
             '.. .. ##',
             '.. .. ##'],
      objets: [{ t: 'moulin', c: [2.5, 2.5], r: 0.42, periode: 6 }, { t: 'bosse', c: [2.5, 4.4], r: 0.35, f: 300 }, { t: 'eau', c: [0.74, 0.22], r: [0.16, 0.12] }] },
    { id: 'b13', nom: 'Le phare', par: 3, depart: [0.5, 4.62], trou: [2.5, 0.5], bord: 'pierre',
      plan: ['.. .. l0',
             '.. .. c0',
             '## c1 k1',
             '## .. ..',
             '## .. ..'],
      objets: [{ t: 'porte', a: [2.32, 1.5], b: [2.68, 1.5], periode: 4, ouvert: 0.45 }, { t: 'eau', c: [0.5, 3.3], r: [0.25, 0.2] }] },
    { id: 'b14', nom: 'Les écluses', par: 4, depart: [2.5, 4.62], trou: [2.5, 0.5], bord: 'pierre',
      plan: ['## p1 ##',
             '## .. ..',
             '## p1 ##',
             '.. .. ##',
             '.. .. ##'],
      objets: [{ t: 'sable', c: [0.5, 1.5], r: [0.25, 0.3] }] },
    { id: 'b15', nom: 'Le grand large', par: 3, depart: [1.5, 6.62], trou: [1.5, 0.5], bord: 'pierre',
      plan: ['b3 ## b0',
             '## ## ##',
             '## ## ##',
             '## r3 ##',
             '## ## ##',
             '## ## ##',
             '## ## ##'],
      objets: [{ t: 'eau', c: [0.75, 4.5], r: [0.5, 0.35] }, { t: 'eau', c: [2.3, 2.4], r: [0.55, 0.38] }, { t: 'sable', c: [1.0, 1.6], r: [0.5, 0.25] },
               { t: 'bloc', rect: [1.2, 5.3, 1.8, 5.8] }, { t: 'eau', c: [2.5, 0.7], r: [0.25, 0.2] }] },
    { id: 'b16', nom: 'Le serpent de mer', par: 4, depart: [0.5, 5.62], trou: [0.5, 0.45], bord: 'pierre',
      plan: ['## .. ..',
             'k2 p1 k0',
             '.. .. c0',
             'k3 c1 k1',
             'c0 .. ..',
             '## .. ..'],
      objets: [] },
    { id: 'b17', nom: 'L\'île au trésor', par: 2, depart: [1.5, 4.62], trou: [1.5, 1.5], bord: 'pierre',
      plan: ['## ## ##',
             '## ## ##',
             '## ## ##',
             '.. j0 ..',
             '.. ## ..'],
      objets: EAU_SAUF(0, 0, 3, 3, [1.08, 1.05, 1.92, 1.95]).concat([{ t: 'sable', c: [1.5, 1.5], r: [0.4, 0.4] }]) },
    { id: 'b18', nom: 'La tempête', par: 4, depart: [0.5, 7.62], trou: [0.5, 0.5], bord: 'pierre',
      plan: ['l0 c1 ##',
             '.. .. p0',
             '.. .. ##',
             '.. .. ..',
             '.. .. j0',
             'u0 .. r0',
             '## .. o0',
             '## .. ..'],
      objets: [] }
  ];
  PLAGE.forEach(function (h) { h.theme = 'plage'; });

  // ================== LA FORÊT D'AUTOMNE (5.89) ==================
  // Feuilles mortes (elles freinent comme le sable), souches, rondins, et trois mécanismes nouveaux : tourbillons de vent,
  // portillons à sens unique, bandes élastiques. Mesure : node minigolf/minigolf-originalite.js automne.
  var ANNEAU = function (cx, cy, r, de, a, pas) {   // champignons en cercle, de l'angle « de » à l'angle « a » (degrés, 0 = est, 90 = sud)
    var l = [];
    for (var g = de; g <= a + 1e-9; g += pas) l.push({ t: 'ressort', c: [Math.round((cx + r * Math.cos(g * Math.PI / 180)) * 100) / 100, Math.round((cy + r * Math.sin(g * Math.PI / 180)) * 100) / 100], r: 0.08 });
    return l;
  };
  var AUTOMNE = [
    { id: 'a01', nom: 'L\'orée', par: 2, depart: [1.5, 3.62], trou: [2.55, 0.5],
      plan: ['.. v3 ##',
             '.. ## ..',
             '.. ## ..',
             '.. ## ..'],
      objets: [{ t: 'tourbillon', c: [1.55, 0.6], r: 0.42, f: 380 }] },
    { id: 'a02', nom: 'Le portillon', par: 3, depart: [1.5, 3.62], trou: [1.5, 1.6],
      plan: ['v3 ## v0',
             '## ## ##',
             '## ## ##',
             '.. ## ..'],
      objets: [{ t: 'muret', a: [1, 1.05], b: [1, 2.15] }, { t: 'muret', a: [2, 1.05], b: [2, 2.15] }, { t: 'muret', a: [1, 2.15], b: [2, 2.15] },
               { t: 'clapet', a: [1, 1.05], b: [2, 1.05], dir: 's' }, { t: 'sable', c: [1.5, 0.35], r: [0.32, 0.16] }] },
    { id: 'a03', nom: 'La vieille souche', par: 2, depart: [2.5, 3.62], trou: [1.5, 0.4],
      plan: ['v3 ## v0',
             '## ## ##',
             'v2 ## ##',
             '.. .. ##'],
      objets: [{ t: 'bloc', rect: [1.22, 1.22, 1.78, 1.78] }, { t: 'tourbillon', c: [1.5, 1.5], r: 0.95, f: 360, sens: -1 }] },
    { id: 'a04', nom: 'Les feuilles mortes', par: 3, depart: [2.5, 4.62], trou: [0.5, 0.5],
      plan: ['b3 ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '.. .. ##'],
      objets: [{ t: 'sable', rect: [0, 1.25, 2.1, 1.6] }, { t: 'sable', rect: [0.9, 2.55, 3, 2.9] }, { t: 'bloc', rect: [0.85, 0.2, 1.15, 0.8] }, { t: 'sable', c: [2.5, 0.45], r: [0.3, 0.2] }, { t: 'bloc', rect: [1.05, 1.85, 1.45, 2.15] }] },
    { id: 'a05', nom: 'Le gué', par: 3, depart: [2.5, 3.62], trou: [0.45, 0.45],
      plan: ['## ## ##',
             '## p0 ##',
             '## ## ##',
             '## ## ##'],
      objets: [{ t: 'eau', rect: [0, 1, 1, 2] }, { t: 'eau', rect: [2, 1, 3, 2] }, { t: 'bloc', rect: [0.85, 0, 1.1, 0.72] }] },
    { id: 'a06', nom: 'La bande élastique', par: 2, depart: [2.5, 4.62], trou: [0.4, 0.4],
      plan: ['## ## ..',
             '## ## ..',
             '.. ## ##',
             '.. .. ##',
             '.. .. ##'],
      objets: [{ t: 'elastique', a: [1.35, 0.02], b: [1.98, 0.65] }, { t: 'bloc', rect: [0.25, 0.9, 1.0, 1.18] }] },
    { id: 'a07', nom: 'Le terrier', par: 2, depart: [1.5, 4.62], trou: [1.5, 0.45],
      plan: ['## ## ##',
             'o1 ## o3',
             '.. .. ..',
             'u0 .. u0',
             '## ## ##'],
      objets: [{ t: 'tourbillon', c: [1.5, 1.35], r: 0.45, f: 420 }, { t: 'sable', c: [1.5, 0.75], r: [0.22, 0.12] }] },
    { id: 'a08', nom: 'Les tourbillons', par: 3, depart: [1.5, 4.62], trou: [1.5, 0.4],
      plan: ['v3 ## v0',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '.. ## ..'],
      objets: [{ t: 'tourbillon', c: [0.55, 2.0], r: 0.5, f: 450 }, { t: 'tourbillon', c: [2.45, 2.0], r: 0.5, f: 450, sens: -1 }, { t: 'tourbillon', c: [1.5, 1.15], r: 0.45, f: 450 },
               { t: 'elastique', a: [1.2, 2.75], b: [1.8, 2.75] }] },
    { id: 'a09', nom: 'La ronde des champignons', par: 2, depart: [1.5, 3.62], trou: [1.5, 1.05],
      plan: ['## ## ##',
             '## ## ##',
             '## ## ##',
             '.. ## ..'],
      objets: ANNEAU(1.5, 1.05, 0.42, -50, 230, 20).concat([{ t: 'sable', c: [1.5, 0.22], r: [0.4, 0.14] }]) },
    { id: 'a10', nom: 'Le moulin du ruisseau', par: 3, depart: [2.5, 4.62], trou: [0.5, 0.45],
      plan: ['## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '.. .. ##'],
      objets: [{ t: 'eau', poly: [[0, 2.0], [1.15, 1.86], [1.15, 2.36], [0, 2.5]] }, { t: 'eau', poly: [[1.85, 1.78], [3, 1.65], [3, 2.15], [1.85, 2.28]] },
               { t: 'moulin', c: [1.5, 2.08], r: 0.36, periode: 5 }, { t: 'sable', c: [1.2, 0.5], r: [0.2, 0.3] }, { t: 'bloc', rect: [1.6, 3.05, 2.0, 3.35] }] },
    { id: 'a11', nom: 'Sens interdit', par: 3, depart: [0.5, 3.62], trou: [0.5, 0.5],
      plan: ['## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##'],
      objets: [{ t: 'muret', a: [0.6, 2.0], b: [2.4, 2.0] }, { t: 'clapet', a: [0, 2.0], b: [0.6, 2.0], dir: 's' },
               { t: 'muret', a: [1.5, 0], b: [1.5, 1.45] }, { t: 'clapet', a: [1.5, 1.45], b: [1.5, 2.0], dir: 'o' }] },
    { id: 'a12', nom: 'Le tronc couché', par: 3, depart: [0.5, 4.62], trou: [0.5, 0.45],
      plan: ['## ## ##',
             '.. .. c0',
             '.. .. c0',
             '## j0 k1',
             '## ## ..'],
      objets: [{ t: 'eau', c: [1.5, 0.2], r: [0.3, 0.14] }, { t: 'sable', c: [1.5, 0.75], r: [0.3, 0.15] }] },
    { id: 'a13', nom: 'Le chablis', par: 3, depart: [2.5, 4.62], trou: [0.5, 0.5],
      plan: ['## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##'],
      objets: [{ t: 'muret', a: [0, 3.3], b: [1.8, 2.75] }, { t: 'elastique', a: [3, 2.15], b: [1.5, 1.75] }, { t: 'muret', a: [0, 1.1], b: [1.2, 1.35] },
               { t: 'bloc', rect: [2.1, 0.35, 2.5, 0.75] }, { t: 'sable', c: [0.55, 2.2], r: [0.3, 0.2] }] },
    { id: 'a14', nom: 'Le sous-bois', par: 3, depart: [2.5, 3.62], trou: [2.5, 0.5],
      plan: ['## ## ##',
             '## .. ..',
             '## ## ##',
             '.. .. ##'],
      objets: [{ t: 'tunnel', rect: [0.9, 2.05, 2.1, 2.95] }, { t: 'tourbillon', c: [1.5, 0.5], r: 0.45, f: 420, sens: -1 }, { t: 'sable', c: [0.5, 1.4], r: [0.25, 0.2] }] },
    { id: 'a15', nom: 'La rivière', par: 3, depart: [0.5, 3.62], trou: [2.5, 0.5],
      plan: ['## r2 ##',
             '## r2 ##',
             '## r2 ##',
             '## .. ##'],
      objets: [{ t: 'eau', rect: [1.05, 2.55, 1.95, 3.0] }, { t: 'bloc', rect: [2.05, 0.9, 2.6, 1.15] }, { t: 'sable', c: [0.5, 0.5], r: [0.28, 0.2] }] },
    { id: 'a16', nom: 'La fourmilière', par: 3, depart: [2.5, 3.62], trou: [1.5, 1.5],
      plan: ['## ## ..',
             '## l0 ##',
             '.. ## ##',
             '.. .. ##'],
      objets: [{ t: 'tourbillon', c: [1.5, 1.5], r: 0.9, f: 300 }, { t: 'muret', a: [1.0, 2.3], b: [2.35, 2.3] }] },
    { id: 'a17', nom: 'La grande clairière', par: 4, depart: [0.5, 6.62], trou: [0.5, 0.45],
      plan: ['v3 ## v0',
             '## ## ##',
             '## .. ##',
             '## .. ##',
             '## ## ##',
             '## .. ..',
             '## .. ..'],
      objets: [{ t: 'clapet', a: [0, 2.0], b: [1, 2.0], dir: 's' }, { t: 'moulin', c: [2.5, 2.5], r: 0.34, periode: 6 }, { t: 'tourbillon', c: [1.5, 0.75], r: 0.5, f: 420, sens: -1 },
               { t: 'sable', c: [0.5, 4.5], r: [0.25, 0.2] }] },
    { id: 'a18', nom: 'Le grand chêne', par: 5, depart: [0.5, 6.62], trou: [1.5, 0.5],
      plan: ['## l0 ##',
             '## ## ##',
             '.. .. ..',
             '.. .. j0',
             '## p1 ##',
             '## .. ..',
             '## .. ..'],
      objets: [{ t: 'tourbillon', c: [0.5, 5.5], r: 0.42, f: 380 }, { t: 'sable', c: [2.5, 1.4], r: [0.3, 0.18] }, { t: 'clapet', a: [0, 0.98], b: [0.95, 0.98], dir: 'n' }] }
  ];
  AUTOMNE.forEach(function (h) { h.theme = 'automne'; });

  // ================== LA MONTAGNE (5.89) ==================
  // Le plus coriace : glace partout (la balle file), congères qui amortissent tout (plus de bande), pentes, crevasses d'eau glacée,
  // neige poudreuse qui freine, blocs de glace, blizzards (tourbillons). Mesure : node minigolf/minigolf-originalite.js neige.
  var NEIGE = [
    { id: 'n01', nom: 'La piste verte', par: 2, depart: [0.5, 3.62], trou: [2.55, 0.5], bord: 'pierre',
      plan: ['## ## ##',
             '## .. ..',
             '## .. ..',
             '## .. ..'],
      objets: [{ t: 'glace', rect: [1.0, 0, 3, 1] }, { t: 'congere', a: [2.88, 0.12], b: [2.88, 0.88] }] },
    { id: 'n02', nom: 'La patinoire', par: 2, depart: [1.5, 3.5], trou: [1.5, 0.9], bord: 'neige',
      plan: ['v3 ## v0',
             '## ## ##',
             '## ## ##',
             'v2 ## v1'],
      objets: [{ t: 'glace', rect: [0, 1.45, 3, 4] }, { t: 'glace', rect: [0, 0, 1.0, 1.45] }, { t: 'glace', rect: [2.0, 0, 3, 1.45] },
               { t: 'bloc', rect: [1.2, 1.95, 1.8, 2.25] }, { t: 'poteau', c: [0.6, 1.2], r: 0.08 }, { t: 'poteau', c: [2.4, 1.2], r: 0.08 }] },
    { id: 'n03', nom: 'Le slalom', par: 4, depart: [2.5, 4.62], trou: [0.5, 0.4], bord: 'pierre',
      plan: ['## ## ..',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##'],
      objets: [{ t: 'pente', rect: [0, 0, 3, 5], dir: 's', f: 150 },
               { t: 'congere', a: [0, 1.0], b: [1.45, 1.0] }, { t: 'congere', a: [1.1, 2.2], b: [3, 2.2] }, { t: 'congere', a: [0, 3.4], b: [1.9, 3.4] }] },
    { id: 'n04', nom: 'Le téléski', par: 3, depart: [0.5, 4.62], trou: [0.55, 0.5], bord: 'pierre',
      plan: ['## ## ##',
             '.. .. r0',
             '.. .. r0',
             '.. .. r0',
             '## ## ##'],
      objets: [{ t: 'glace', rect: [0, 0, 2.0, 1] }, { t: 'congere', a: [0.12, 0.1], b: [0.12, 0.9] }, { t: 'bloc', rect: [1.2, 0.0, 1.45, 0.4] }] },
    { id: 'n05', nom: 'Le pont de glace', par: 3, depart: [0.5, 4.62], trou: [2.5, 0.5], bord: 'pierre',
      plan: ['## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##'],
      objets: [{ t: 'eau', rect: [0, 2.0, 1.35, 2.8] }, { t: 'eau', rect: [1.65, 2.0, 3, 2.8] }, { t: 'glace', rect: [1.35, 1.9, 1.65, 2.9] },
               { t: 'sable', c: [1.5, 3.6], r: [0.35, 0.2] }, { t: 'congere', a: [2.0, 0.95], b: [3.0, 0.95] }] },
    { id: 'n06', nom: 'Le blizzard', par: 3, depart: [1.5, 4.62], trou: [0.5, 0.5], bord: 'pierre',
      plan: ['## ## v0',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '.. ## ..'],
      objets: [{ t: 'glace', rect: [0, 1.2, 3, 3.6] }, { t: 'tourbillon', c: [0.9, 2.4], r: 0.6, f: 420 }, { t: 'tourbillon', c: [2.1, 1.7], r: 0.55, f: 420, sens: -1 },
               { t: 'congere', a: [0.0, 1.0], b: [1.2, 1.0] }, { t: 'sable', c: [1.6, 0.5], r: [0.3, 0.2] }] },
    { id: 'n07', nom: 'Le lac gelé', par: 3, depart: [2.5, 4.62], trou: [0.5, 0.45], bord: 'neige',
      plan: ['b3 ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '.. .. ##'],
      objets: [{ t: 'glace', rect: [0, 1.0, 3, 4] }, { t: 'eau', c: [1.45, 2.55], r: [0.3, 0.22] }, { t: 'eau', c: [2.1, 1.9], r: [0.32, 0.22] }, { t: 'eau', c: [0.7, 1.5], r: [0.25, 0.18] }] },
    { id: 'n08', nom: 'Les séracs', par: 3, depart: [0.5, 4.62], trou: [2.5, 0.5], bord: 'pierre',
      plan: ['## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '## .. ..'],
      objets: [{ t: 'glace', rect: [0, 0.9, 3, 4] }, { t: 'bloc', rect: [0.35, 2.6, 0.75, 3.0] }, { t: 'bloc', rect: [1.3, 2.0, 1.7, 2.4] }, { t: 'bloc', rect: [2.2, 2.7, 2.6, 3.1] },
               { t: 'bloc', rect: [0.9, 1.1, 1.3, 1.5] }, { t: 'bloc', rect: [2.0, 1.2, 2.4, 1.6] }, { t: 'congere', a: [1.7, 0.85], b: [3.0, 0.85] }] },
    { id: 'n09', nom: 'Les bosses', par: 3, depart: [1.5, 4.62], trou: [1.5, 0.45], bord: 'pierre',
      plan: ['b3 ## b0',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '.. ## ..'],
      objets: [{ t: 'pente', rect: [0, 0, 3, 4], dir: 's', f: 120 }].concat([[0.6, 1.0], [1.5, 1.4], [2.4, 1.0], [0.9, 2.2], [2.1, 2.2], [1.5, 3.0], [0.5, 3.2], [2.5, 3.2]].map(function (c) { return { t: 'bosse', c: c, r: 0.3, f: 380 }; }))
               .concat([{ t: 'bloc', rect: [1.3, 2.15, 1.7, 2.45] }]) },
    { id: 'n10', nom: 'Le refuge', par: 3, depart: [2.5, 4.62], trou: [0.75, 1.0], bord: 'pierre',
      plan: ['## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '.. .. ##'],
      objets: [{ t: 'bloc', rect: [0.25, 0.45, 1.3, 0.55] }, { t: 'bloc', rect: [0.25, 1.45, 1.3, 1.55] }, { t: 'bloc', rect: [0.2, 0.45, 0.3, 1.55] },
               { t: 'clapet', a: [1.3, 0.55], b: [1.3, 1.45], dir: 'o' }, { t: 'congere', a: [0.2, 2.4], b: [2.2, 2.4] }, { t: 'glace', rect: [1.4, 0, 3, 2.3] }] },
    { id: 'n11', nom: 'L\'avalanche', par: 3, depart: [0.5, 4.62], trou: [2.5, 0.5], bord: 'pierre',
      plan: ['.. ## ##',
             '.. ## ..',
             '## ## ..',
             '## .. ..',
             '## .. ..'],
      objets: [{ t: 'navette', de: [1.2, 1.5], a: [1.8, 1.5], l: 0.3, h: 0.5, periode: 4 }, { t: 'pente', rect: [0, 2, 2, 3], dir: 'o', f: 200 }, { t: 'eau', rect: [0, 2.0, 0.3, 3.0] },
               { t: 'glace', rect: [1, 0, 3, 1] }, { t: 'congere', a: [2.9, 0.1], b: [2.9, 0.9] }] },
    { id: 'n12', nom: 'Le grand tremplin', par: 3, depart: [1.5, 7.62], trou: [0.5, 0.5], bord: 'pierre',
      plan: ['## ## ##',
             '## ## ##',
             '.. .. ..',
             '.. .. ..',
             '.. j0 ..',
             '.. a0 ..',
             '.. ## ..',
             '.. ## ..'],
      objets: [{ t: 'glace', rect: [0, 0, 3, 2] }, { t: 'congere', a: [0.1, 0.08], b: [2.9, 0.08] }, { t: 'eau', c: [2.5, 0.6], r: [0.3, 0.25] }] },
    { id: 'n13', nom: 'Le col', par: 3, depart: [1.5, 4.62], trou: [0.45, 0.45], bord: 'pierre',
      plan: ['## ## ##',
             '.. g2 ..',
             '## ## ##',
             '## ## ##',
             '.. ## ..'],
      objets: [{ t: 'pente', rect: [0, 2, 1.4, 4], dir: 'o', f: 260 }, { t: 'pente', rect: [1.6, 2, 3, 4], dir: 'e', f: 260 },
               { t: 'eau', rect: [0, 2, 0.35, 4] }, { t: 'eau', rect: [2.65, 2, 3, 4] }, { t: 'glace', rect: [0, 0, 3, 1] }] },
    { id: 'n14', nom: 'La piste de luge', par: 4, depart: [2.5, 5.62], trou: [0.5, 0.45], bord: 'neige',
      plan: ['## c1 k0',
             '.. .. c0',
             'k3 c1 k1',
             'c0 .. ..',
             'k2 c1 k0',
             '.. .. ##'],
      objets: [{ t: 'glace', rect: [0, 0, 3, 6] }] },
    { id: 'n15', nom: 'Les télécabines', par: 3, depart: [0.5, 4.62], trou: [2.5, 0.5], bord: 'pierre',
      plan: ['## ## ##',
             'o1 .. ..',
             '.. .. ..',
             '## u0 ..',
             '## ## u0'],
      objets: [{ t: 'glace', rect: [0, 0, 3, 1] }, { t: 'congere', a: [2.9, 0.1], b: [2.9, 0.9] }, { t: 'sable', c: [1.5, 0.5], r: [0.2, 0.3] }] },
    { id: 'n16', nom: 'Le glacier', par: 3, depart: [2.5, 4.62], trou: [1.5, 1.5], bord: 'pierre',
      plan: ['## ## ##',
             '## l0 ##',
             '## ## ##',
             '.. ## ##',
             '.. .. ##'],
      objets: [{ t: 'glace', rect: [0, 0, 3, 3] }, { t: 'muret', a: [0.7, 2.6], b: [2.3, 2.6] }, { t: 'congere', a: [0.1, 0.1], b: [2.9, 0.1] }] },
    { id: 'n17', nom: 'La grande descente', par: 4, depart: [0.5, 0.4], trou: [2.5, 6.55], bord: 'pierre',
      plan: ['## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##',
             '## ## ##'],
      objets: [{ t: 'pente', rect: [0, 0, 3, 7], dir: 's', f: 120 }, { t: 'glace', rect: [0, 1.2, 3, 2.9] }, { t: 'congere', a: [0, 3.0], b: [2.05, 3.0] },
               { t: 'sable', rect: [2.1, 3.1, 3, 3.6] }, { t: 'congere', a: [0.95, 4.6], b: [3, 4.6] }, { t: 'bloc', rect: [1.3, 3.75, 1.7, 4.1] },
               { t: 'congere', a: [1.6, 6.0], b: [3, 6.0] }, { t: 'eau', c: [0.5, 6.55], r: [0.32, 0.25] }, { t: 'glace', rect: [0, 5.0, 1.6, 5.9] }] },
    { id: 'n18', nom: 'Le sommet', par: 5, depart: [2.5, 7.62], trou: [1.5, 0.5], bord: 'pierre',
      plan: ['## l0 ##',
             '## ## ##',
             '.. .. ..',
             'j0 .. ..',
             '## ## ##',
             '.. .. r0',
             '.. .. r0',
             '.. .. ##'],
      objets: [{ t: 'glace', rect: [0, 4, 2, 5] }, { t: 'eau', rect: [0.4, 4.0, 1.4, 4.25] }, { t: 'congere', a: [0.1, 4.25], b: [0.1, 4.9] },
               { t: 'congere', a: [0.1, 0.1], b: [0.9, 0.1] }, { t: 'glace', rect: [0, 0.9, 3, 2] }, { t: 'tourbillon', c: [2.4, 1.4], r: 0.45, f: 420 }] }
  ];
  NEIGE.forEach(function (h) { h.theme = 'neige'; });

  // Les parcours au choix (5.57) : chacun ses 18 trous, ses records et son classement de la semaine
  var LISTE = [
    { id: 'jardin', nom: 'Le jardin', ico: '🌳', texte: '18 trous en douceur : chaque pièce à découvrir, une à une.', theme: 'jardin', trous: PARCOURS },
    { id: 'plage', nom: 'La plage', ico: '🏖️', texte: '18 trous coriaces : passages étroits, bras de mer, ponts-levis et sauts.', theme: 'plage', trous: PLAGE },
    { id: 'automne', nom: 'La forêt d\'automne', ico: '🍂', texte: '18 trous sous les feuilles : tourbillons de vent, portillons à sens unique, bandes élastiques.', theme: 'automne', trous: AUTOMNE },
    { id: 'neige', nom: 'La montagne', ico: '🏔️', texte: '18 trous pour les experts : glace qui file, congères qui amortissent, pentes et crevasses.', theme: 'neige', trous: NEIGE }
  ];
  var CODE = LISTE.slice();   // les parcours écrits ici (5.88 : ceux publiés en ligne les remplacent ou s'y ajoutent, voir minigolf-en-ligne.js)
  function parcours(id) { return LISTE.find(function (p) { return p.id === id; }) || LISTE[0]; }

  var compiles = {};
  // 5.88 : la liste des parcours est remplacée sur place (la page la garde par référence) ; les trous compilés sont oubliés
  function definir(l) { LISTE.splice.apply(LISTE, [0, LISTE.length].concat(l)); compiles = {}; }
  // Un trou compilé : par son objet, ou par son rang dans le jardin (ancien usage)
  function trouCompile(x) { var h = typeof x === 'number' ? PARCOURS[x] : x; return compiles[h.id] || (compiles[h.id] = compiler(h)); }

  return { arc: arc, ESSAI: ESSAI, PARCOURS: PARCOURS, PLAGE: PLAGE, AUTOMNE: AUTOMNE, NEIGE: NEIGE, LISTE: LISTE, CODE: CODE, definir: definir, parcours: parcours, compiler: compiler, trou: trouCompile, T: T, MARGE: MARGE, FORMES: FORMES, tourne: tourne, PIECES: PIECES, dirPiece: dirPiece };
})();

if (typeof module !== 'undefined') module.exports = MGT;
