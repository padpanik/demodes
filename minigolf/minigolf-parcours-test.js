// Vérifie que chaque trou du parcours se joue dans son par (recherche automatique de coups) : node minigolf/minigolf-parcours-test.js [n° de trou]
// Recherche en faisceau : à chaque coup, des centaines de tirs essayés depuis les meilleures positions (distance à pied jusqu'au trou,
// en contournant l'eau et les blocs), plus une recherche fine visant le trou. Donne le nombre de coups trouvé (une borne haute du meilleur).
var MG = require('./minigolf-moteur.js');
var MGT = require('./minigolf-trous.js');

function carteDistances(t, prep) {
  var pas = 8, nx = Math.ceil(t.taille[0] / pas), ny = Math.ceil(t.taille[1] / pas), D = new Float64Array(nx * ny).fill(Infinity);
  var libre = new Uint8Array(nx * ny);
  // 5.89 : la carte tient compte des murs (sauf les portillons à sens unique, qui ne se passent que dans leur sens)
  // (on ignore les bordures au bord d'un ravin : la balle les survole en sautant)
  var auBordRavin = s => (t.ravins || []).some(q => [[s.ax, s.ay], [s.bx, s.by], [(s.ax + s.bx) / 2, (s.ay + s.by) / 2]].some(p => p[0] >= q[0] - 10 && p[0] <= q[2] + 10 && p[1] >= q[1] - 10 && p[1] <= q[3] + 10));
  var murs = prep.segs.filter(s => !s.pass && !auBordRavin(s)), portillons = prep.segs.filter(s => s.pass);
  var pres = function (x, y) {
    for (var k = 0; k < murs.length; k++) {
      var s = murs[k], ex = s.bx - s.ax, ey = s.by - s.ay, l2 = ex * ex + ey * ey, u = l2 ? Math.max(0, Math.min(1, ((x - s.ax) * ex + (y - s.ay) * ey) / l2)) : 0;
      if (Math.hypot(x - s.ax - u * ex, y - s.ay - u * ey) < 4 + s.r) return true;
    }
    return false;
  };
  for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) {
    var x = (i + 0.5) * pas, y = (j + 0.5) * pas;
    // Le ravin devant un tremplin compte comme passable (on le saute) : sinon l'autre rive paraît injoignable
    var auRavin = (t.ravins || []).some(q => x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3]);
    libre[j * nx + i] = auRavin || (prep.dedans(x, y) && MG.solEn(prep, x, y) !== 'eau' && !(t.blocs || []).some(b => MG.dansPoly(b, x, y)) && !pres(x, y)) ? 1 : 0;
  }
  // Un pas de la balle de (x1, y1) vers (x0, y0) qui traverse un portillon contre son sens est interdit
  var contre = function (x1, y1, x0, y0) {
    for (var k = 0; k < portillons.length; k++) {
      var s = portillons[k], d1 = (x1 - s.ax) * s.pass[0] + (y1 - s.ay) * s.pass[1], d0 = (x0 - s.ax) * s.pass[0] + (y0 - s.ay) * s.pass[1];
      if (!(d1 > 0 && d0 <= 0)) continue;
      var u = d1 / (d1 - d0), px = x1 + (x0 - x1) * u, py = y1 + (y0 - y1) * u, ex = s.bx - s.ax, ey = s.by - s.ay, w = ((px - s.ax) * ex + (py - s.ay) * ey) / (ex * ex + ey * ey);
      if (w >= -0.05 && w <= 1.05) return true;
    }
    return false;
  };
  var file = [], i0 = Math.floor(t.trou[0] / pas), j0 = Math.floor(t.trou[1] / pas);
  D[j0 * nx + i0] = 0; file.push(j0 * nx + i0);
  for (var k = 0; k < file.length; k++) {
    var c = file[k], ci = c % nx, cj = (c - ci) / nx;
    for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
      var ii = ci + di, jj = cj + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
      var n = jj * nx + ii, d = D[c] + (di && dj ? 1.414 : 1) * pas;
      if (libre[n] && d < D[n] && !(portillons.length && contre((ii + 0.5) * pas, (jj + 0.5) * pas, (ci + 0.5) * pas, (cj + 0.5) * pas))) { D[n] = d; file.push(n); }
    }
  }
  return function (x, y) { var i = Math.floor(x / pas), j = Math.floor(y / pas); return i < 0 || j < 0 || i >= nx || j >= ny ? 1e9 : D[j * nx + i]; };
}

function chercher(t) {
  var prep = MG.preparer(t), dist = carteDistances(t, prep), faisceau = [{ x: t.depart[0], y: t.depart[1], n: 0 }];
  for (var coup = 1; coup <= 6; coup++) {
    var suivants = [];
    for (var b = 0; b < faisceau.length; b++) {
      var f = faisceau[b], essais = [];
      for (var a = 0; a < 360; a += 3) for (var p = 0.06; p <= 1.001; p += 0.06) essais.push([a, p]);
      var vise = Math.atan2(t.trou[1] - f.y, t.trou[0] - f.x) * 180 / Math.PI;   // recherche fine vers le trou
      for (var da = -8; da <= 8; da += 0.5) for (var p2 = 0.04; p2 <= 0.7; p2 += 0.015) essais.push([vise + da, p2]);
      var instants = (t.mobiles || []).length ? [0, 1.1, 2.3, 3.4] : [0];   // obstacles qui bougent : plusieurs instants de tir
      for (var e = 0; e < essais.length * instants.length; e++) {
        var es = essais[e % essais.length], tm = instants[Math.floor(e / essais.length)];
        var ang = es[0] * Math.PI / 180, v = MG.vitesse(es[1]);
        var r = MG.simuler(prep, f.x, f.y, Math.cos(ang) * v, Math.sin(ang) * v, tm);
        if (r.issue === 'trou') return { coups: coup, tir: es };
        if (r.issue !== 'arret') continue;
        suivants.push({ x: r.x, y: r.y, d: dist(r.x, r.y) + (MG.solEn(prep, r.x, r.y) === 'sable' ? 60 : 0) });
      }
    }
    suivants.sort((u, w) => u.d - w.d);
    faisceau = [];
    for (var s = 0; s < suivants.length && faisceau.length < 4; s++) {
      if (faisceau.every(q => Math.hypot(q.x - suivants[s].x, q.y - suivants[s].y) > 25)) faisceau.push(suivants[s]);
    }
  }
  return { coups: 99 };
}

// node minigolf/minigolf-parcours-test.js [n° de trou] [parcours : jardin, plage, automne, neige] (5.57)
var LISTE = MGT.parcours(process.argv[3] || 'jardin').trous;
var seul = process.argv[2] && process.argv[2] !== '0' ? [+process.argv[2] - 1] : LISTE.map((_, i) => i), echecs = 0;
seul.forEach(function (i) {
  var t = MGT.trou(LISTE[i]), d = Date.now(), r = chercher(t);
  var ok = r.coups <= t.par;
  if (!ok) echecs++;
  console.log((ok ? '✓ ' : '✗ ') + (i + 1) + '. ' + t.nom + ' : par ' + t.par + ', trouvé en ' + (r.coups === 99 ? '> 6' : r.coups) + ' (' + Math.round((Date.now() - d) / 1000) + ' s)');
});
console.log(echecs ? echecs + ' trou(s) au-dessus du par' : 'Tous les trous se jouent dans leur par.');
process.exit(echecs ? 1 : 0);
