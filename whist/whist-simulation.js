// Simulation du whist : node whist/whist-simulation.js <donnes> <niveauA> <niveauB>
// Les places 1 et 3 ont le niveau A, les places 2 et 4 le niveau B. Vérifie aussi les règles (somme nulle, cartes, pas d'erreur).
var WH = require('./whist-regles.js');
global.WH = WH;
var WR = require('./whist-robot.js');

var N = parseInt(process.argv[2], 10) || 400, A = parseInt(process.argv[3], 10) || 3, B = parseInt(process.argv[4], 10) || 2;
var joueurs = ['A1', 'B1', 'A2', 'B2'], niv = { A1: A, A2: A, B1: B, B2: B };
var totaux = { A: 0, B: 0 }, contrats = {}, reussis = {}, passes = 0, donnes = 0, erreurs = 0;

function verifier(e) {
  var s = 0; e.joueurs.forEach(function (j) { s += e.scores[j]; });
  if (s !== 0) throw new Error('Scores pas à somme nulle');
}
var e = WH.nouvellePartie(joueurs, { donnes: 16 }, 12345);
while (donnes < N) {
  var garde = 0;
  while (['encheres', 'trouAtout', 'ecart', 'jeu'].indexOf(e.phase) >= 0) {
    if (++garde > 500) throw new Error('Boucle');
    var j = WH.joueurDuTour(e), act = WR.action(WH.vuePour(e, j), j, niv[j]);
    var err = WH.appliquer(e, j, act);
    if (err) { erreurs++; console.log('Erreur', err, JSON.stringify(act), e.phase); break; }
  }
  verifier(e);
  if (e.resultat.passe) passes++;
  else {
    donnes++;
    var c = e.resultat.contrat;
    contrats[c] = (contrats[c] || 0) + 1;
    if (e.resultat.reussi) reussis[c] = (reussis[c] || 0) + 1;
    e.joueurs.forEach(function (x) { totaux[x.charAt(0)] += e.resultat.gains[x]; });
    if (!WH.TYPES[c].negatif && e.resultat.faits === undefined) throw new Error('Compte');
  }
  if (e.phase === 'finPartie') e = WH.nouvellePartie(joueurs, { donnes: 16 }, Math.floor(Math.random() * 1e9));
  else WH.donneSuivante(e);
}
console.log(N + ' donnes jouées, ' + passes + ' redonnes (tout le monde passe), ' + erreurs + ' erreurs');
console.log('Contrats :', WH.ORDRE_TYPES.map(function (c) { return c + ' ' + (contrats[c] || 0) + ' (' + (reussis[c] || 0) + ' réussis)'; }).join(', '));
console.log('Niveau ' + A + ' : ' + (totaux.A / N / 2).toFixed(2) + ' point par joueur et par donne ; niveau ' + B + ' : ' + (totaux.B / N / 2).toFixed(2));
