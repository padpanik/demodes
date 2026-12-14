// Mesure l'originalité et la difficulté des trous d'un parcours (5.66) : node minigolf/minigolf-originalite.js [jardin|plage|automne|neige]
// Pour chaque trou :
//   vue    : le trou se voit-il depuis le départ (ligne droite sur le sol, sans mur ni eau) ? Oui = trajet trivial.
//   virages : changements de direction du chemin à pied (de plus de 35°), sans compter les sauts et les tuyaux.
//   détour : longueur du chemin à pied (en contournant murs, eau et blocs) / distance à vol d'oiseau.
//   en 1   : part des tirs essayés depuis le départ (120 directions × 17 forces) qui finissent au trou du premier coup.
//   risque : part de ces tirs qui finissent à l'eau ou hors du parcours.
//   méca   : mécanismes du trou (pièces spéciales et objets).
// Pour le parcours : trous à vue directe, moyenne « en 1 », nombre de mécanismes différents, trous qui se ressemblent (mêmes mécanismes et même forme).
var MG = require('./minigolf-moteur.js');
var MGT = require('./minigolf-trous.js');

var NOMS = { '#': '', v: 'virage', b: 'coin', d: 'diagonale', e: 'entonnoir', s: 'sablier', g: 'goulot', c: 'couloir', k: 'couloir', j: 'tremplin', a: 'accélérateur',
             r: 'tapis', l: 'volcan', p: 'pont-levis', u: 'tuyau', o: '' };
function mecanismes(h) {
  var m = {};
  h.plan.join(' ').split(/\s+/).forEach(function (c) { var n = NOMS[c[0]]; if (n) m[n] = 1; });
  (h.objets || []).forEach(function (o) { m[o.t] = 1; });
  return Object.keys(m).sort();
}
function carte(t, prep) {
  var pas = 8, nx = Math.ceil(t.taille[0] / pas), ny = Math.ceil(t.taille[1] / pas), D = new Float64Array(nx * ny).fill(Infinity), libre = new Uint8Array(nx * ny);
  for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) {
    var x = (i + 0.5) * pas, y = (j + 0.5) * pas;
    var auRavin = (t.ravins || []).some(function (q) { return x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3]; });   // le ravin d'un tremplin se saute
    libre[j * nx + i] = auRavin || (prep.dedans(x, y) && MG.solEn(prep, x, y) !== 'eau' && !(t.blocs || []).some(function (b) { return MG.dansPoly(b, x, y); }) && !pres(prep, x, y, 7)) ? 1 : 0;
  }
  // 5.89 : un pas de la balle de (x1, y1) vers (x0, y0) qui traverse un portillon contre son sens est interdit
  var portillons = prep.segs.filter(function (s) { return s.pass; });
  var contre = function (x1, y1, x0, y0) {
    for (var k = 0; k < portillons.length; k++) {
      var s = portillons[k], d1 = (x1 - s.ax) * s.pass[0] + (y1 - s.ay) * s.pass[1], d0 = (x0 - s.ax) * s.pass[0] + (y0 - s.ay) * s.pass[1];
      if (!(d1 > 0 && d0 <= 0)) continue;
      var u = d1 / (d1 - d0), px = x1 + (x0 - x1) * u, py = y1 + (y0 - y1) * u, ex = s.bx - s.ax, ey = s.by - s.ay, w = ((px - s.ax) * ex + (py - s.ay) * ey) / (ex * ex + ey * ey);
      if (w >= -0.05 && w <= 1.05) return true;
    }
    return false;
  };
  var i0 = Math.floor(t.trou[0] / pas), j0 = Math.floor(t.trou[1] / pas), file = [j0 * nx + i0]; D[file[0]] = 0;
  for (var k = 0; k < file.length; k++) {
    var c = file[k], ci = c % nx, cj = (c - ci) / nx;
    for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
      var ii = ci + di, jj = cj + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
      var n = jj * nx + ii, d = D[c] + (di && dj ? 1.414 : 1) * pas;
      if (libre[n] && d < D[n] && !contre((ii + 0.5) * pas, (jj + 0.5) * pas, (ci + 0.5) * pas, (cj + 0.5) * pas)) { D[n] = d; file.push(n); }
    }
  }
  var f = function (x, y) { var i = Math.floor(x / pas), j = Math.floor(y / pas); return i < 0 || j < 0 || i >= nx || j >= ny ? Infinity : D[j * nx + i]; };
  // Virages du chemin : descente de la carte depuis le départ, direction lissée sur 5 pas
  f.virages = function (x, y) {
    var i = Math.floor(x / pas), j = Math.floor(y / pas), pts = [[i, j]], n = 0;
    if (!isFinite(D[j * nx + i])) return null;
    while (D[j * nx + i] > 0 && n++ < 2000) {
      var best = null;
      for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
        var ii = i + di, jj = j + dj; if ((!di && !dj) || ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
        if (D[jj * nx + ii] < D[j * nx + i] && (!best || D[jj * nx + ii] < D[best[1] * nx + best[0]])) best = [ii, jj];
      }
      if (!best) break; i = best[0]; j = best[1]; pts.push(best);
    }
    var caps = [];
    for (var k = 5; k < pts.length; k += 5) caps.push(Math.atan2(pts[k][1] - pts[k - 5][1], pts[k][0] - pts[k - 5][0]));
    var v = 0, ref = caps[0];
    for (k = 1; k < caps.length; k++) { var d = Math.abs(caps[k] - ref); d = Math.min(d, 2 * Math.PI - d); if (d > 35 * Math.PI / 180) { v++; ref = caps[k]; } }
    return v;
  };
  return f;
}
// Un mur ou un poteau à moins de r du point ?
function pres(prep, x, y, r) {
  for (var k = 0; k < prep.segs.length; k++) {
    var s = prep.segs[k], ex = s.bx - s.ax, ey = s.by - s.ay, l2 = ex * ex + ey * ey, u = l2 ? ((x - s.ax) * ex + (y - s.ay) * ey) / l2 : 0;
    if (s.pass && !pres.strict) continue;   // 5.89 : un portillon à sens unique se passe (dans un sens)
    u = Math.max(0, Math.min(1, u));
    if (Math.hypot(x - s.ax - u * ex, y - s.ay - u * ey) < r + s.r) return true;
  }
  return prep.poteaux.some(function (o) { return Math.hypot(x - o.x, y - o.y) < r + o.r; });
}
function vueDirecte(t, prep) {
  pres.strict = true;
  var a = t.depart, b = t.trou, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4);
  for (var i = 0; i <= n; i++) {
    var x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n;
    if (!prep.dedans(x, y) || MG.solEn(prep, x, y) === 'eau' || pres(prep, x, y, MG.R_BALLE)) { pres.strict = false; return false; }
    if ((t.tunnels || []).length && false) return false;
  }
  pres.strict = false;
  if ((t.sauts || []).length || (t.tuyaux || []).length) return false;   // un saut ou un tuyau sur la ligne n'est pas « direct » au sens simple
  return true;
}
function mesurer(h) {
  var t = MGT.compiler(h), prep = MG.preparer(t), dist = carte(t, prep);
  var vol = Math.hypot(t.trou[0] - t.depart[0], t.trou[1] - t.depart[1]), pied = dist(t.depart[0], t.depart[1]);
  var n = 0, un = 0, risque = 0;
  for (var a = 0; a < 360; a += 3) for (var p = 0.06; p <= 1.001; p += 0.06) {
    var ang = a * Math.PI / 180, v = MG.vitesse(p), r = MG.simuler(prep, t.depart[0], t.depart[1], Math.cos(ang) * v, Math.sin(ang) * v, 0);
    n++; if (r.issue === 'trou') un++; if (r.issue === 'eau' || r.issue === 'hors') risque++;
  }
  return { id: h.id, nom: h.nom, par: h.par, vue: vueDirecte(t, prep), detour: isFinite(pied) ? pied / vol : null, virages: dist.virages(t.depart[0], t.depart[1]), enUn: un / n, risque: risque / n, meca: mecanismes(h),
           forme: h.plan.map(function (l) { return l.replace(/[0-9]/g, '').replace(/[^. ]/g, '#'); }).join('/') };
}
function pc(x) { return (100 * x).toFixed(1) + ' %'; }
var id = process.argv[2] || 'jardin', L = MGT.parcours(id), res = L.trous.map(mesurer);
console.log('Parcours : ' + L.nom + ' (par ' + L.trous.reduce(function (s, h) { return s + h.par; }, 0) + ')\n');
res.forEach(function (r, i) {
  console.log(String(i + 1).padStart(2) + '. ' + (r.nom + ' (par ' + r.par + ')').padEnd(30) + (r.vue ? ' VUE DIRECTE' : ' sans vue   ') + '  virages ' + (r.virages == null ? '?' : r.virages) + '  détour ' + (r.detour ? r.detour.toFixed(2) : ' ?  ') +
              '  en 1 : ' + pc(r.enUn).padStart(6) + '  risque : ' + pc(r.risque).padStart(6) + '  ' + (r.meca.join(', ') || '(rien)'));
});
var tous = {}; res.forEach(function (r) { r.meca.forEach(function (m) { tous[m] = (tous[m] || 0) + 1; }); });
var pareils = [];
for (var i = 0; i < res.length; i++) for (var j = i + 1; j < res.length; j++) {
  var A = res[i].meca, B = res[j].meca, inter = A.filter(function (x) { return B.indexOf(x) >= 0; }).length, union = A.length + B.length - inter;
  var sim = union ? inter / union : 1;
  if (res[i].forme === res[j].forme || sim >= 0.99) pareils.push((i + 1) + ' et ' + (j + 1) + (res[i].forme === res[j].forme ? ' (même forme)' : ' (mêmes mécanismes)'));
}
var moy = function (k) { var l = res.filter(function (r) { return r[k] != null; }); return l.reduce(function (s, r) { return s + r[k]; }, 0) / l.length; };
console.log('\nTrous à vue directe : ' + res.filter(function (r) { return r.vue; }).length + ' / ' + res.length);
console.log('Trous sans virage (chemin à pied tout droit) : ' + res.filter(function (r) { return r.virages === 0; }).length + '  ·  virages moyens : ' + moy('virages').toFixed(1));
console.log('Détour moyen : ' + moy('detour').toFixed(2) + '  ·  « en 1 » moyen : ' + pc(moy('enUn')) + '  ·  trous où plus de 2 % des tirs vont au trou : ' + res.filter(function (r) { return r.enUn > 0.02; }).length);
console.log('Mécanismes différents : ' + Object.keys(tous).length + ' (' + Object.keys(tous).map(function (k) { return k + ' ×' + tous[k]; }).join(', ') + ')');
console.log('Trous qui se ressemblent : ' + (pareils.length ? pareils.join(' ; ') : 'aucun'));
