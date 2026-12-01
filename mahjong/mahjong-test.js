// Tests du moteur : node mahjong/mahjong-test.js
var MJ = require('./mahjong-regles.js');
var ok = true;
function verif(c, m) { if (!c) { ok = false; console.log('ÉCHEC : ' + m); } }
// Joue une partie en suivant un ordre trouvé par recherche simple (pour vérifier qu'elle est faisable)
function resoudre(p, t, present, budget) {
  if (MJ.reste(present) === 0) return true;
  if (budget.n-- <= 0) return false;
  var cs = MJ.coups(p, t, present);
  for (var k = 0; k < cs.length; k++) {
    present[cs[k][0]] = present[cs[k][1]] = false;
    if (resoudre(p, t, present, budget)) return true;
    present[cs[k][0]] = present[cs[k][1]] = true;
  }
  return false;
}
MJ.DISPOSITIONS.forEach(function (d) {
  var p = MJ.positions(d.id), dim = MJ.dimensions(d.id);
  verif(p.length % 2 === 0, d.id + ' : nombre impair ' + p.length);
  var t0 = Date.now(), resolues = 0, N = 30;
  for (var g = 1; g <= N; g++) {
    var t = MJ.distribuer(d.id, g * 7919);
    // Assortiment : chaque famille en nombre pair
    var f = {}; t.forEach(x => { f[MJ.famille(x)] = (f[MJ.famille(x)] || 0) + 1; });
    verif(Object.values(f).every(n => n % 2 === 0), d.id + ' : famille impaire');
    var pr0 = p.map(() => true), bon = true;
    t.ordre.forEach(c => { if (!MJ.estLibre(p, pr0, c[0]) || !MJ.estLibre(p, pr0, c[1]) || !MJ.vontEnsemble(t[c[0]], t[c[1]])) bon = false; pr0[c[0]] = pr0[c[1]] = false; });
    if (bon && MJ.reste(pr0) === 0) resolues++;
    if (p.length > 4 && t.filter(x => x === t[0]).length > 4) verif(false, d.id + ' : plus de 4 tuiles identiques');
  }
  var t = MJ.distribuer(d.id, 42), pr = p.map(() => true);
  var c0 = MJ.coups(p, t, pr)[0]; pr[c0[0]] = pr[c0[1]] = false;
  var m = MJ.melanger(d.id, t, pr, 5);
  verif(m.tuiles.filter((x, i) => pr[i]).sort().join() === t.filter((x, i) => pr[i]).sort().join(), d.id + ' : le mélange change les tuiles');
  console.log(d.nom.padEnd(16), String(p.length).padStart(3), 'tuiles', dim.l / 2 + '×' + dim.h / 2, 'couches', dim.z, '· libres au départ', MJ.libres(p, p.map(() => true)).length, '· résolues', resolues + '/' + N, (Date.now() - t0) + ' ms');
  verif(resolues === N, d.id + ' : partie non résolue');
});
// Même graine = même partie
verif(MJ.distribuer('pyramide', 123).join() === MJ.distribuer('pyramide', 123).join(), 'graine non reproductible');
verif(MJ.vontEnsemble('f1', 'f3') && !MJ.vontEnsemble('f1', 's1') && !MJ.vontEnsemble('r1', 'r2'), 'paires');
console.log(ok ? 'Tout est bon.' : 'Des tests échouent.');
process.exit(ok ? 0 : 1);
