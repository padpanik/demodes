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

  return { arc: arc, ESSAI: ESSAI, LISTE: [ESSAI] };
})();

if (typeof module !== 'undefined') module.exports = MGT;
