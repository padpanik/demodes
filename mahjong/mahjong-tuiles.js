// ================== MAHJONG : DESSIN DES TUILES ==================
// Faces dessinées en SVG maison (aucune image officielle), dans un cadre de 60 × 80.
// Deux styles : « classique » (dessins traditionnels) et « lisible » (gros chiffre ou grosse lettre en tête, pour bien voir de loin).
//   MJT.face('r5', 'classique')  → chaîne <svg>…</svg>

var MJT = (function () {
  var BLEU = '#1f5f9e', VERT = '#2b8a3e', ROUGE = '#c92a2a', NOIR = '#22303a';
  var CJK = 'font-family="\'Noto Serif CJK SC\',\'Noto Sans CJK SC\',\'Songti SC\',\'SimSun\',\'Microsoft YaHei\',serif"';
  var LAT = 'font-family="Georgia,\'Times New Roman\',serif"';
  var CHIFFRES_CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  var VENTS_CN = { E: '東', S: '南', O: '西', N: '北' };

  function svg(corps) { return '<svg viewBox="0 0 60 80" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + corps + '</svg>'; }
  function texte(x, y, t, taille, couleur, police, gras) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + taille + '" fill="' + couleur + '" text-anchor="middle" dominant-baseline="central" ' + police + (gras ? ' font-weight="700"' : '') + '>' + t + '</text>';
  }

  // ---------- Ronds ----------
  function rond(cx, cy, r, c) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + c + '"/>' +
           '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.68) + '" fill="#fbf6e9"/>' +
           '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.42) + '" fill="' + c + '"/>';
  }
  var PLACES_RONDS = {
    1: [[30, 40, 0]],
    2: [[30, 22, 0], [30, 58, 1]],
    3: [[15, 17, 0], [30, 40, 2], [45, 63, 1]],
    4: [[17, 24, 0], [43, 24, 1], [17, 56, 1], [43, 56, 0]],
    5: [[16, 20, 0], [44, 20, 1], [30, 40, 2], [16, 60, 1], [44, 60, 0]],
    6: [[18, 16, 1], [42, 16, 1], [18, 40, 2], [42, 40, 2], [18, 64, 2], [42, 64, 2]],
    7: [[14, 12, 1], [30, 21, 1], [46, 30, 1], [18, 48, 2], [42, 48, 2], [18, 67, 2], [42, 67, 2]],
    8: [[18, 11, 0], [42, 11, 0], [18, 30, 0], [42, 30, 0], [18, 50, 0], [42, 50, 0], [18, 69, 0], [42, 69, 0]],
    9: [[13, 16, 1], [30, 16, 1], [47, 16, 1], [13, 40, 2], [30, 40, 2], [47, 40, 2], [13, 64, 0], [30, 64, 0], [47, 64, 0]]
  };
  var COUL_RONDS = [BLEU, VERT, ROUGE];
  function ronds(n) {
    var r = { 1: 20, 2: 13, 3: 10, 4: 11, 5: 10, 6: 9.5, 7: 7.8, 8: 8, 9: 7.8 }[n], s = '';
    if (n === 1) return '<circle cx="30" cy="40" r="24" fill="none" stroke="' + VERT + '" stroke-width="2.5"/>' + rond(30, 40, 19, ROUGE) +
      '<circle cx="30" cy="40" r="4" fill="#fbf6e9"/>';
    PLACES_RONDS[n].forEach(function (p) { s += rond(p[0], p[1], r, COUL_RONDS[p[2]]); });
    return s;
  }

  // ---------- Bambous ----------
  function tige(x, y, h, c) {
    var w = 6.4;
    return '<rect x="' + (x - w / 2) + '" y="' + (y - h / 2) + '" width="' + w + '" height="' + h + '" rx="3" fill="' + c + '"/>' +
           '<rect x="' + (x - w / 2 - 0.8) + '" y="' + (y - 1.1) + '" width="' + (w + 1.6) + '" height="2.2" rx="1" fill="' + c + '"/>' +
           '<line x1="' + x + '" y1="' + (y - h / 2 + 3) + '" x2="' + x + '" y2="' + (y + h / 2 - 3) + '" stroke="#fbf6e9" stroke-width="1.2" opacity="0.7"/>';
  }
  var PLACES_BAMBOUS = {
    2: [[30, 23, 0], [30, 57, 0]],
    3: [[30, 23, 0], [18, 57, 0], [42, 57, 0]],
    4: [[19, 23, 0], [41, 23, 0], [19, 57, 0], [41, 57, 0]],
    5: [[16, 23, 0], [44, 23, 0], [30, 40, 1], [16, 57, 0], [44, 57, 0]],
    6: [[15, 23, 0], [30, 23, 0], [45, 23, 0], [15, 57, 0], [30, 57, 0], [45, 57, 0]],
    7: [[30, 14, 1], [15, 40, 0], [30, 40, 0], [45, 40, 0], [15, 65, 0], [30, 65, 0], [45, 65, 0]],
    8: [[12, 23, 0], [24, 23, 0], [36, 23, 0], [48, 23, 0], [12, 57, 0], [24, 57, 0], [36, 57, 0], [48, 57, 0]],
    9: [[15, 14, 0], [30, 14, 1], [45, 14, 0], [15, 40, 0], [30, 40, 1], [45, 40, 0], [15, 66, 0], [30, 66, 1], [45, 66, 0]]
  };
  function bambous(n) {
    if (n === 1) {
      // Une grande pousse de bambou avec ses feuilles (dessin maison)
      return tige(30, 46, 52, VERT) +
        '<path d="M31 26 C40 18 48 18 54 20 C47 25 40 28 31 28 Z" fill="' + VERT + '"/>' +
        '<path d="M29 36 C20 30 12 31 6 34 C13 38 21 39 29 38 Z" fill="#40a35a"/>' +
        '<path d="M31 50 C39 46 46 47 51 50 C45 53 38 54 31 52 Z" fill="#40a35a"/>' +
        '<circle cx="30" cy="12" r="5" fill="' + ROUGE + '"/>';
    }
    var h = n >= 7 ? 20 : 27, s = '';
    PLACES_BAMBOUS[n].forEach(function (p) { s += tige(p[0], p[1], h, p[2] ? ROUGE : VERT); });
    return s;
  }

  // ---------- Caractères ----------
  function caracteres(n) { return texte(30, 23, CHIFFRES_CN[n], 27, BLEU, CJK, true) + texte(30, 57, '萬', 29, ROUGE, CJK, true); }

  // ---------- Vents et dragons ----------
  function vent(v, lisible) {
    if (lisible) return texte(30, 30, v, 38, NOIR, LAT, true) + texte(30, 64, VENTS_CN[v], 20, BLEU, CJK, true);
    return texte(30, 42, VENTS_CN[v], 40, NOIR, CJK, true) + texte(50, 10, v, 11, BLEU, LAT, true);
  }
  function dragon(d) {
    if (d === 'R') return texte(30, 41, '中', 44, ROUGE, CJK, true);
    if (d === 'V') return texte(30, 41, '發', 42, VERT, CJK, true);
    return '<rect x="11" y="13" width="38" height="54" rx="3" fill="none" stroke="' + BLEU + '" stroke-width="3.2"/>' +
           '<rect x="17" y="19" width="26" height="42" rx="2" fill="none" stroke="' + BLEU + '" stroke-width="1.8" stroke-dasharray="4 3"/>';
  }

  // ---------- Fleurs et saisons ----------
  var COUL_FLEURS = ['#e64980', '#9c36b5', '#f08c00', '#2b8a3e'];
  function fleur(n) {
    var c = COUL_FLEURS[n - 1], s = '<path d="M30 70 C30 58 28 52 30 44" stroke="' + VERT + '" stroke-width="2.4" fill="none"/>' +
            '<path d="M30 60 C36 54 42 55 45 57 C41 61 35 62 30 61 Z" fill="' + VERT + '"/>';
    for (var k = 0; k < 5; k++) s += '<ellipse cx="30" cy="22" rx="6.5" ry="11" fill="' + c + '" transform="rotate(' + (k * 72) + ' 30 33)"/>';
    return s + '<circle cx="30" cy="33" r="5" fill="#ffd43b"/>' + texte(9, 9, n, 11, c, LAT, true);
  }
  function saison(n) {
    var s;
    if (n === 1) s = '<path d="M30 70 V40" stroke="' + VERT + '" stroke-width="2.6"/><path d="M30 52 C22 48 18 42 18 36 C25 38 29 44 30 52 Z" fill="' + VERT + '"/>' +
                     '<path d="M21 22 C21 34 39 34 39 22 L35 27 L30 18 L25 27 Z" fill="#f06595"/>';
    else if (n === 2) { s = '<circle cx="30" cy="38" r="11" fill="#fab005"/>'; for (var k = 0; k < 8; k++) s += '<rect x="28.6" y="13" width="2.8" height="8" rx="1.4" fill="#f08c00" transform="rotate(' + (k * 45) + ' 30 38)"/>'; }
    else if (n === 3) s = '<path d="M30 14 L34 26 L46 22 L40 33 L50 40 L38 43 L40 56 L30 49 L20 56 L22 43 L10 40 L20 33 L14 22 L26 26 Z" fill="#e8590c"/><path d="M30 49 V68" stroke="#a8590f" stroke-width="2.4"/>';
    else { s = ''; for (var j = 0; j < 3; j++) s += '<g transform="rotate(' + (j * 60) + ' 30 39)"><path d="M30 19 V59 M25 24 L30 29 L35 24 M25 54 L30 49 L35 54" stroke="#1c7ed6" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>'; }
    return s + texte(9, 9, n, 11, '#5f3dc4', LAT, true);
  }

  // ---------- Style lisible : gros chiffre de la couleur de la famille, petit dessin dessous ----------
  function lisibleFamille(k, n) {
    var c = k === 'r' ? BLEU : k === 'b' ? VERT : ROUGE, bas;
    if (k === 'r') bas = rond(30, 60, 11, BLEU);
    else if (k === 'b') bas = tige(30, 60, 24, VERT);
    else bas = texte(30, 60, '萬', 22, ROUGE, CJK, true);
    return texte(30, 24, n, 40, c, LAT, true) + bas;
  }

  var cache = {};
  function face(t, style) {
    var cle = t + style;
    if (cache[cle]) return cache[cle];
    var k = t[0], n = t.slice(1), lisible = style === 'lisible', corps;
    if (k === 'r' || k === 'b' || k === 'c') corps = lisible ? lisibleFamille(k, +n) : k === 'r' ? ronds(+n) : k === 'b' ? bambous(+n) : caracteres(+n);
    else if (k === 'v') corps = vent(n, lisible);
    else if (k === 'd') corps = dragon(n);
    else if (k === 'f') corps = fleur(+n);
    else corps = saison(+n);
    return (cache[cle] = svg(corps));
  }
  return { face: face };
})();
