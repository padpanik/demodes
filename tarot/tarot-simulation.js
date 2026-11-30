// Simulation des ordinateurs : node tarot/tarot-simulation.js <donnes> <niveauA> <niveauB> [joueurs]
// Les sièges alternent les niveaux A et B ; affiche le gain moyen par donne de chaque niveau.
var TA = require('./tarot-regles.js'), TR = require('./tarot-robot.js');
var DEC = +process.argv[6] || 0, N = +process.argv[2] || 200, A = +process.argv[3] || 3, B = +process.argv[4] || 2, n = +process.argv[5] || 4;
var noms = ['a', 'b', 'c', 'd', 'e'].slice(0, n), niv = {}, tot = { A: 0, B: 0 }, nb = { A: 0, B: 0 }, stats = {}, t0 = Date.now(), lent = 0;
for (var g = 0; g < N; g++) {
  noms.forEach(function (p, k) { niv[p] = (k + g) % 2 ? B : A; });
  var e = TA.nouvellePartie(noms, { donnes: 5 }, g + 1 + DEC);
  e.opts.donnes = 1;
  while (e.phase !== 'finDonne' && e.phase !== 'finPartie') {
    var j = TA.joueurDuTour(e), t1 = Date.now(), a = TR.action(TA.vuePour(e, j), j, niv[j]);
    lent = Math.max(lent, Date.now() - t1);
    var r = TA.appliquer(e, j, a);
    if (r) { console.log('ERREUR', g, e.phase, r, JSON.stringify(a)); process.exit(1); }
  }
  noms.forEach(function (p) { var c = niv[p] === A ? 'A' : 'B'; tot[c] += e.scores[p]; nb[c]++; });
  var r2 = e.resultat;
  if (!r2.passe) { var k = r2.contrat + ' niv' + niv[r2.preneur]; stats[k] = stats[k] || [0, 0]; stats[k][0]++; if (r2.reussi) stats[k][1]++; }
  else stats.passe = (stats.passe || 0) + 1;
}
console.log('niveau ' + A + ' : ' + (tot.A / nb.A).toFixed(1) + ' / donne ; niveau ' + B + ' : ' + (tot.B / nb.B).toFixed(1) + ' / donne');
console.log(JSON.stringify(stats));
console.log('durée ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s, coup le plus lent ' + lent + ' ms');
