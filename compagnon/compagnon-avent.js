// ================== MON COMPAGNON : LE CALENDRIER DE L'AVENT (4.94) ==================
// Demandé par l'utilisateur : un calendrier de l'Avent pas trop cher dans la boutique de Noël, avec des surprises
// (étoiles, friandises, décos, une carte de fête pour le Donjon), ouvert dans une fenêtre à lui, qui ressemble
// à celui de sa photo : un grand Père Noël en toile de jute rouge, bonnet vert sapin, barbe blanche, nez de bois,
// longs bras à pois, mitaines vertes, 24 poches de tissu (écossais, vichy, feutrine, cœurs, étoile, flocons)
// en pyramide (1, 2, 3-4, 5-6, 7-9, 10-12, 13-16, 17-20, 21-24), ourlet vert, jambes rayées et bottines lacées.
//   CPA.SURPRISES[j]       : ce que cache la poche j (les mêmes pour tous)
//   CPA.dispo(j, date)     : la poche j peut-elle s'ouvrir ce jour-là (en décembre, à partir du j ; on rattrape les jours manqués)
//   CPA.etat(avent, date)  : l'état de l'année ({ a: année, o: { j: code } }), remis à neuf chaque année
//   CPA.dessin(o, date)    : le Père Noël et ses poches en SVG (chaque poche : <g data-j="…">)
// Le cadeau lui-même est donné par la page (compagnon/index.html, ouvrirPoche) : étoiles, articles, Grimoire du Donjon.

var CPA = (function () {
  // t : 'e' étoiles (n), 'a' article de la boutique (id), 'c' carte de Donjon (plus : améliorée)
  var S = [null,
    { t: 'e', n: 3 }, { t: 'a', id: 'clementine' }, { t: 'a', id: 'chaussette' }, { t: 'e', n: 3 },
    { t: 'a', id: 'chocolat-chaud' }, { t: 'a', id: 'pain-epices' }, { t: 'e', n: 4 }, { t: 'a', id: 'papillote' },
    { t: 'a', id: 'couronne-avent' }, { t: 'e', n: 4 }, { t: 'e', n: 5 }, { t: 'a', id: 'sucre-orge' },
    { t: 'c' }, { t: 'a', id: 'clementine' }, { t: 'e', n: 4 }, { t: 'a', id: 'chocolat-chaud' },
    { t: 'a', id: 'boule-neige' }, { t: 'a', id: 'buche' }, { t: 'e', n: 5 }, { t: 'a', id: 'papillote' },
    { t: 'a', id: 'pain-epices' }, { t: 'e', n: 5 }, { t: 'a', id: 'sucre-orge' }, { t: 'c', plus: true, n: 5 }];
  var CARTE = 'etoilenoel';
  // Ce qui remplace une surprise déjà reçue (une déco déjà à soi l'an d'après, la carte déjà au Grimoire)
  var REMPLACE = 4;

  function dispo(j, date) { var d = new Date(date); return d.getMonth() === 11 && d.getDate() >= j; }
  function etat(avent, date) {
    var a = new Date(date).getFullYear();
    return avent && avent.a === a && avent.o && typeof avent.o === 'object' ? avent : { a: a, o: {} };
  }
  function nbOuvertes(o) { return Object.keys(o || {}).length; }

  // ---------- Le dessin ----------
  var W = 300, H = 692, CX = 150, O = '#3b2417';
  var RANGS = [[1], [2], [3, 4], [5, 6], [7, 8, 9], [10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20], [21, 22, 23, 24]];
  var PW = 42, PH = 40, PG = 6, PY = 171, PS = 45;
  // Le tissu de chaque poche (comme sur la photo)
  var TISSU = { 1: 'tartanR', 2: 'feutre', 3: 'tartanV', 4: 'vichy', 5: 'coeur', 6: 'flocons', 7: 'beige', 8: 'ecossais', 9: 'feutre', 10: 'vichy',
    11: 'etoile', 12: 'tartanR', 13: 'feutre', 14: 'flocons', 15: 'ecossais', 16: 'sauge', 17: 'gris', 18: 'coeur', 19: 'tartanV', 20: 'feutre',
    21: 'ecossais', 22: 'vichyfin', 23: 'vichy', 24: 'tartanV' };
  var PAPIERS = ['#f08c00', '#fcc419', '#f1f3f5', '#e64980', '#4dabf7', '#82c91e'];
  function n1(v) { return Math.round(v * 10) / 10; }

  function motif(id, w, h, corps) { return '<pattern id="av-' + id + '" width="' + w + '" height="' + h + '" patternUnits="userSpaceOnUse">' + corps + '</pattern>'; }
  function bande(x, y, w, h, c, op) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"' + (op != null ? ' opacity="' + op + '"' : '') + '/>'; }
  // Un écossais : fond, puis chaque bande en long et en travers
  function ecossais(id, t, fond, bandes) {
    var s = bande(0, 0, t, t, fond);
    bandes.forEach(function (b) { s += bande(b[0], 0, b[1], t, b[2], b[3]) + bande(0, b[0], t, b[1], b[2], b[3]); });
    return motif(id, t, t, s);
  }
  function defs() {
    var flocon = function (x, y) { return '<path d="M' + x + ' ' + (y - 2.6) + 'v5.2M' + (x - 2.3) + ' ' + (y - 1.3) + 'l4.6 2.6M' + (x - 2.3) + ' ' + (y + 1.3) + 'l4.6 -2.6" stroke="#fdf3f0" stroke-width="0.8" stroke-linecap="round"/>'; };
    return '<defs>' +
      // la toile de jute du corps
      motif('toile', 5, 5, bande(0, 0, 5, 5, '#a52f2c') + bande(0, 2, 5, 1, '#8e2422', 0.7) + bande(2, 0, 1, 5, '#b83a35', 0.6) + bande(4, 4, 1, 1, '#c24a42', 0.5)) +
      '<linearGradient id="av-ombre" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0.28"/><stop offset="0.22" stop-color="#000" stop-opacity="0"/><stop offset="0.78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.3"/></linearGradient>' +
      '<radialGradient id="av-joue"><stop offset="0" stop-color="#ef8f8f" stop-opacity="0.8"/><stop offset="1" stop-color="#ef8f8f" stop-opacity="0"/></radialGradient>' +
      motif('pois', 6, 6, bande(0, 0, 6, 6, '#a3302d') + '<circle cx="1.5" cy="1.5" r="0.8" fill="#e8c9a0"/><circle cx="4.5" cy="4.5" r="0.8" fill="#e8c9a0"/>') +
      motif('rayures', 10, 10, bande(0, 0, 10, 5, '#b03535') + bande(0, 5, 10, 5, '#3f5d55')) +
      motif('vichy', 8, 8, bande(0, 0, 8, 8, '#faf3ec') + bande(0, 0, 4, 8, '#c8302c', 0.5) + bande(0, 0, 8, 4, '#c8302c', 0.5)) +
      motif('vichyfin', 5, 5, bande(0, 0, 5, 5, '#faf3ec') + bande(0, 0, 2.5, 5, '#c8302c', 0.55) + bande(0, 0, 5, 2.5, '#c8302c', 0.55)) +
      ecossais('tartanR', 14, '#efe3cf', [[0, 5, '#b8322c', 0.75], [9, 1, '#3b3b3b', 0.5], [11, 1, '#b8322c', 0.6]]) +
      ecossais('tartanV', 14, '#3f6b3a', [[0, 4, '#b8322c', 0.8], [6, 1, '#e9c46a', 0.8], [9, 3, '#1f3b2a', 0.7]]) +
      ecossais('ecossais', 14, '#f4efe6', [[0, 4, '#c0392b', 0.75], [7, 3, '#2c3e50', 0.6], [12, 1, '#c0392b', 0.6]]) +
      ecossais('beige', 12, '#e9dcc3', [[1, 3, '#6b4f3a', 0.55], [8, 1, '#3c2f28', 0.6]]) +
      ecossais('gris', 12, '#c1c5b0', [[0, 4, '#8b917a', 0.6], [7, 1, '#f3efe2', 0.8]]) +
      motif('sauge', 7, 7, bande(0, 0, 7, 7, '#a9b88f') + bande(0, 0, 3, 7, '#7d8f66', 0.85) + bande(5, 0, 1, 7, '#eee8d6', 0.8)) +
      motif('flocons', 16, 16, bande(0, 0, 16, 16, '#b52b2b') + flocon(4, 4) + flocon(12, 12)) +
      motif('lin', 4, 4, bande(0, 0, 4, 4, '#e8dcc4') + bande(0, 1, 4, 0.6, '#d6c7a9', 0.7) + bande(2, 0, 0.6, 4, '#f3ead8', 0.7)) +
      '</defs>';
  }
  var FOND = { tartanR: 'url(#av-tartanR)', feutre: '#26443e', tartanV: 'url(#av-tartanV)', vichy: 'url(#av-vichy)', vichyfin: 'url(#av-vichyfin)', coeur: 'url(#av-lin)',
    etoile: 'url(#av-lin)', flocons: 'url(#av-flocons)', beige: 'url(#av-beige)', ecossais: 'url(#av-ecossais)', sauge: 'url(#av-sauge)', gris: 'url(#av-gris)' };

  // Bord gauche du corps à la hauteur y (le corps s'évase comme une robe, symétrique)
  function bord(y) {
    var P = [[150, 112], [250, 97], [340, 76], [430, 52], [520, 43], [604, 34]];
    if (y <= P[0][0]) return P[0][1];
    for (var i = 1; i < P.length; i++) if (y <= P[i][0]) { var a = P[i - 1], b = P[i], t = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; }
    return P[P.length - 1][1];
  }
  function places() {
    var l = {};
    RANGS.forEach(function (r, k) {
      var tot = r.length * PW + (r.length - 1) * PG, x0 = CX - tot / 2;
      r.forEach(function (j, i) { l[j] = { x: x0 + i * (PW + PG), y: PY + k * PS }; });
    });
    return l;
  }
  var PLACES = places();

  function coeur(cx, cy, r) {
    return 'M' + n1(cx) + ' ' + n1(cy + r) + 'C' + n1(cx - r * 1.6) + ' ' + n1(cy) + ' ' + n1(cx - r * 1.1) + ' ' + n1(cy - r * 1.15) + ' ' + n1(cx) + ' ' + n1(cy - r * 0.45) +
      'C' + n1(cx + r * 1.1) + ' ' + n1(cy - r * 1.15) + ' ' + n1(cx + r * 1.6) + ' ' + n1(cy) + ' ' + n1(cx) + ' ' + n1(cy + r) + 'Z';
  }
  function etoile(cx, cy, R, r) {
    var p = [];
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; p.push(n1(cx + q * Math.cos(a)) + ' ' + n1(cy + q * Math.sin(a))); }
    return 'M' + p.join('L') + 'Z';
  }
  // Petite icône de ce qu'on a trouvé (poche ouverte)
  function badge(code, cx, cy, t) {
    var nom = null, ico = '';
    if (!code) return '';
    if (code[0] === 'e') nom = 'etoile';
    else if (code[0] === 'c') nom = 'etoile';
    else if (code.indexOf('a:') === 0 && typeof CP !== 'undefined' && CP.art) {
      var a = CP.art(code.slice(2)); ico = a.ico || ''; nom = a.pic || (typeof VLP !== 'undefined' ? VLP.nom(ico) : null);
    }
    var fond = '<circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(t * 0.62) + '" fill="#fff8e6" stroke="#c9a227" stroke-width="1.2"/>';
    if (nom && typeof VLP !== 'undefined') return fond + VLP.g(nom, cx, cy, t);
    return ico ? fond + '<text x="' + n1(cx) + '" y="' + n1(cy + t * 0.34) + '" font-size="' + n1(t * 0.85) + '" text-anchor="middle">' + ico + '</text>' : '';
  }

  function poche(j, code, date) {
    var P = PLACES[j], x = P.x, y = P.y, tissu = TISSU[j], cx = x + PW / 2, cy = y + PH / 2;
    var ouverte = !!code, peut = !ouverte && dispo(j, date), jour = new Date(date).getMonth() === 11 && new Date(date).getDate() === j;
    var rot = ((j * 37) % 7 - 3) * 0.7, s = '<g class="poche-a' + (peut ? ' prete' : '') + (ouverte ? ' ouverte' : '') + '" data-j="' + j + '" transform="rotate(' + n1(rot) + ' ' + n1(cx) + ' ' + n1(cy) + ')">';
    // zone à toucher un peu plus grande que la poche
    s += '<rect x="' + n1(x - 3) + '" y="' + n1(y - 6) + '" width="' + (PW + 6) + '" height="' + (PH + 9) + '" fill="#000" opacity="0"/>';
    if (jour && !ouverte) s += '<rect class="halo-a" x="' + n1(x - 4) + '" y="' + n1(y - 4) + '" width="' + (PW + 8) + '" height="' + (PH + 8) + '" rx="6" fill="none" stroke="#ffd43b" stroke-width="3.5"/>';
    // une papillote qui dépasse : il y a quelque chose à prendre
    if (peut) {
      var pc = PAPIERS[j % PAPIERS.length], px = x + 11 + (j * 7) % 9;
      s += '<path d="M' + n1(px) + ' ' + n1(y + 6) + 'l1 -15 4 8 3 -13 3 11 4 -10 2 17z" fill="' + pc + '" stroke="' + O + '" stroke-width="0.9" stroke-linejoin="round"/>' +
        '<path d="M' + n1(px + 4) + ' ' + n1(y + 2) + 'l1.5 -5M' + n1(px + 9) + ' ' + n1(y + 2) + 'l1 -6" stroke="#fff" stroke-width="0.9" opacity="0.7" stroke-linecap="round"/>';
    }
    // la poche : ombre, tissu, ourlet du haut, coutures
    s += '<rect x="' + n1(x + 1.6) + '" y="' + n1(y + 2.2) + '" width="' + PW + '" height="' + PH + '" rx="2" fill="#000" opacity="0.28"/>';
    s += '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + PW + '" height="' + PH + '" rx="2" fill="' + FOND[tissu] + '" stroke="#5a1d1a" stroke-width="0.9"/>';
    s += '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + PW + '" height="4" fill="#000" opacity="0.14"/>';
    s += '<rect x="' + n1(x + 2.5) + '" y="' + n1(y + 2.5) + '" width="' + (PW - 5) + '" height="' + (PH - 5) + '" rx="1" fill="none" stroke="' + (tissu === 'feutre' ? '#9fb7ae' : '#fff') + '" stroke-width="0.7" stroke-dasharray="2 1.6" opacity="0.65"/>';
    var tx = cx, ty = cy + 7, fs = 19;
    if (tissu === 'coeur') { s += '<path d="' + coeur(cx, cy + 1, 13) + '" fill="#c92a2a" stroke="#7a1414" stroke-width="0.9"/>'; fs = 16; ty = cy + 6; }
    if (tissu === 'etoile') { s += '<path d="' + etoile(cx, cy + 2, 20, 9) + '" fill="#d0312d" stroke="#7a1414" stroke-width="0.9" stroke-linejoin="round"/>'; fs = 15; ty = cy + 7; }
    // le chiffre en feutrine blanche
    var txt = function (dx, dy, fill, extra) { return '<text x="' + n1(tx + dx) + '" y="' + n1(ty + dy) + '" font-size="' + fs + '" font-weight="800" text-anchor="middle" font-family="\'Trebuchet MS\', Verdana, sans-serif" fill="' + fill + '"' + (extra || '') + '>' + j + '</text>'; };
    s += '<g' + (ouverte ? ' opacity="0.5"' : '') + '>' + txt(0.8, 1.2, '#000', ' opacity="0.35"') + txt(0, 0, '#fbf3e4', ' stroke="#4a1a16" stroke-width="2.4" paint-order="stroke" stroke-linejoin="round"') + '</g>';
    if (ouverte) s += badge(code, x + PW - 6, y + PH - 6, 15);
    return s + '</g>';
  }

  function dessin(o, date) {
    o = o || {};
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" class="avent-svg">' + defs();
    // le crochet et la ficelle
    s += '<path d="M168 0 Q166 6 163 10" stroke="#7a5a3a" stroke-width="1.6" fill="none"/>';
    // les jambes rayées et les bottines (derrière la robe)
    [[118, -1], [168, 1]].forEach(function (g) {
      var x = g[0], d = g[1];
      s += '<path d="M' + x + ' 596 C' + (x - 2 + d * 3) + ' 630 ' + (x + d * 4) + ' 650 ' + (x + d * 5) + ' 664 L' + (x + 14 + d * 5) + ' 664 C' + (x + 14 + d * 4) + ' 650 ' + (x + 16 + d * 3) + ' 630 ' + (x + 14) + ' 596Z" fill="url(#av-rayures)" stroke="' + O + '" stroke-width="1.2"/>';
      var bx = x + 7 + d * 5, X = function (v) { return n1(bx + d * v); };
      s += '<path d="M' + X(-8) + ' 657 L' + X(-8) + ' 676 Q' + X(-8) + ' 686 ' + X(3) + ' 686 L' + X(15) + ' 686 Q' + X(23) + ' 685 ' + X(21) + ' 677 Q' + X(18) + ' 669 ' + X(8) + ' 668 L' + X(8) + ' 657Z" fill="#26443e" stroke="' + O + '" stroke-width="1.3" stroke-linejoin="round"/>';
      s += '<path d="M' + X(-8) + ' 681 Q' + X(6) + ' 684 ' + X(21) + ' 680" stroke="#7a5a3a" stroke-width="2" fill="none"/>';
      s += '<path d="M' + X(-3) + ' 661 l6 4 M' + X(3) + ' 661 l-6 4 M' + X(-3) + ' 666 l6 4 M' + X(3) + ' 666 l-6 4 M' + X(0) + ' 670 q-6 3 -4 9 M' + X(0) + ' 670 q6 2 5 8" stroke="#e8916a" stroke-width="1.1" fill="none" stroke-linecap="round"/>';
      s += '<path d="M' + X(-7) + ' 660 h14" stroke="#4d6d66" stroke-width="1.4" fill="none" stroke-linecap="round"/>';
    });
    // la robe en toile de jute, qui s'évase
    var gauche = [], droite = [];
    for (var y = 146; y <= 604; y += 8) { var b = bord(y); gauche.push(n1(b) + ' ' + y); droite.unshift(n1(W - b) + ' ' + y); }
    var corps = 'M' + gauche.join('L') + 'L' + droite.join('L') + 'Z';
    s += '<path d="' + corps + '" fill="url(#av-toile)" stroke="' + O + '" stroke-width="1.6" stroke-linejoin="round"/>';
    s += '<path d="' + corps + '" fill="url(#av-ombre)"/>';
    // la fente du milieu (comme un pantalon) et l'ourlet vert sapin, en deux morceaux
    s += '<path d="M150 412 L150 604" stroke="#5e1715" stroke-width="2"/>';
    var bh = bord(584), bb = bord(604);
    s += '<path d="M' + n1(bh) + ' 584 L148 584 L148 606 L' + n1(bb - 1) + ' 606Z" fill="#26443e" stroke="' + O + '" stroke-width="1.3" stroke-linejoin="round"/>';
    s += '<path d="M152 584 L' + n1(W - bh) + ' 584 L' + n1(W - bb + 1) + ' 606 L152 606Z" fill="#26443e" stroke="' + O + '" stroke-width="1.3" stroke-linejoin="round"/>';
    s += '<path d="M' + n1(bh + 3) + ' 588 H146 M154 588 H' + n1(W - bh - 3) + '" stroke="#7fa197" stroke-width="0.7" stroke-dasharray="2 1.6"/>';
    // les poches
    for (var j = 1; j <= 24; j++) s += poche(j, o[j], date);
    // les longs bras à pois, poignets de fourrure et mitaines
    [-1, 1].forEach(function (d) {
      var X = function (v) { return n1(CX + d * (v - CX)); };
      s += '<path d="M' + X(116) + ' 150 C' + X(84) + ' 160 ' + X(70) + ' 200 ' + X(64) + ' 262 L' + X(86) + ' 266 C' + X(90) + ' 222 ' + X(100) + ' 192 ' + X(120) + ' 174Z" fill="url(#av-pois)" stroke="' + O + '" stroke-width="1.4" stroke-linejoin="round"/>';
      s += '<path d="M' + X(60) + ' 258 Q' + X(75) + ' 254 ' + X(90) + ' 262 L' + X(89) + ' 275 Q' + X(74) + ' 268 ' + X(59) + ' 272Z" fill="#f8f4ec" stroke="' + O + '" stroke-width="1.3" stroke-linejoin="round"/>';
      s += '<path d="M' + X(63) + ' 272 Q' + X(60) + ' 290 ' + X(72) + ' 298 Q' + X(86) + ' 302 ' + X(87) + ' 287 L' + X(86) + ' 275Z" fill="#26443e" stroke="' + O + '" stroke-width="1.3" stroke-linejoin="round"/>';
      s += '<path d="M' + X(85) + ' 280 Q' + X(93) + ' 284 ' + X(88) + ' 291" fill="#26443e" stroke="' + O + '" stroke-width="1.2"/>';
    });
    // le bonnet vert sapin, pointu, qui retombe un peu, avec son pompon
    s += '<path d="M118 82 C122 50 140 22 160 10 C166 8 170 12 168 18 C164 40 178 62 186 82Z" fill="#26443e" stroke="' + O + '" stroke-width="1.6" stroke-linejoin="round"/>';
    s += '<path d="M150 70 C150 48 156 30 162 18" stroke="#3e6a61" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.7"/>';
    s += '<circle cx="165" cy="11" r="6" fill="#f8f4ec" stroke="' + O + '" stroke-width="1.2"/>';
    // la barbe et la capuche de fourrure blanche
    s += '<path d="M112 84 C104 112 116 148 136 162 C144 168 156 168 164 162 C184 148 196 112 188 84 C178 76 122 76 112 84Z" fill="#f8f4ec" stroke="' + O + '" stroke-width="1.6" stroke-linejoin="round"/>';
    [[120, 118, 9], [132, 140, 9], [150, 150, 10], [168, 140, 9], [180, 118, 9], [126, 98, 7], [174, 98, 7]].forEach(function (c) {
      s += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="#ffffff" opacity="0.55"/>';
    });
    s += '<path d="M118 82 Q150 72 184 82 Q188 90 182 92 Q150 84 120 92 Q113 89 118 82Z" fill="#fbf8f2" stroke="' + O + '" stroke-width="1.4" stroke-linejoin="round"/>';
    // le visage, les joues, les yeux fermés, la moustache et le nez de bois
    s += '<path d="M135 92 Q150 88 165 92 Q166 108 150 110 Q134 108 135 92Z" fill="#f2cfae" stroke="' + O + '" stroke-width="1.1"/>';
    s += '<circle cx="139" cy="102" r="5" fill="url(#av-joue)"/><circle cx="161" cy="102" r="5" fill="url(#av-joue)"/>';
    s += '<path d="M140 97 q3 2.4 6 0 M154 97 q3 2.4 6 0" stroke="' + O + '" stroke-width="1.2" fill="none" stroke-linecap="round"/>';
    s += '<path d="M150 108 C142 104 130 108 128 116 C136 113 144 114 150 112 C156 114 164 113 172 116 C170 108 158 104 150 108Z" fill="#ffffff" stroke="' + O + '" stroke-width="1.1" stroke-linejoin="round"/>';
    s += '<circle cx="150" cy="106" r="6.5" fill="#d9a066" stroke="' + O + '" stroke-width="1.2"/><circle cx="148" cy="104" r="2" fill="#f0c896"/>';
    return s + '</svg>';
  }

  // Petit carillon de grelots (Sons de commun.js)
  if (typeof Sons !== 'undefined') Sons.grelots = function (ctx, dest, t0) {
    [1568, 1318.5, 1760, 2093, 1568, 2637].forEach((f, i) => { this.note(ctx, dest, t0 + i * 0.09, f, 0.4, 0.16, 'triangle'); this.note(ctx, dest, t0 + i * 0.09, f * 2.01, 0.18, 0.05, 'sine'); });
  };
  // 5.67 : de vrais grelots (sons/grelots.mp3, fourni par l'utilisateur) ; le carillon ci-dessus reste en secours
  if (typeof Sons !== 'undefined' && Sons.ajouter) Sons.ajouter({ grelots: { f: ['grelots'], v: 0.6 } });

  return { SURPRISES: S, CARTE: CARTE, REMPLACE: REMPLACE, dispo: dispo, etat: etat, nbOuvertes: nbOuvertes, dessin: dessin, PLACES: PLACES, TISSU: TISSU };
})();
if (typeof module !== 'undefined') module.exports = CPA;
