// ================== TAROT : LES CARTES (SVG faits par le code, dessins maison) ==================
// Couleurs au dessin classique du tarot français, honneurs en médaillon, atouts illustrés de scènes de Désdale.
// TC.svg(id) : la face d'une carte (viewBox 54 × 100) ; TC.DOS : le dos ; TC.nomScene(id) : le nom d'un atout.

var TC = (function () {
  var ROUGE = '#b3261e', NOIR = '#1f1a17', OR = '#c79a3a', SEPIA = '#5e3a1f', BLEU = '#3f5f86', CREME = '#fbf6e9';
  var teinte = function (s) { return s === 'C' || s === 'K' ? ROUGE : NOIR; };

  // Symboles des couleurs, centrés sur (0, 0), environ 16 de large
  var SYMB = {
    C: '<path d="M0 7.5C-9.5 .5-9.5-7-4.6-7-2-7 0-5 0-3.4 0-5 2-7 4.6-7 9.5-7 9.5.5 0 7.5z"/>',
    K: '<path d="M0-8.5 6.2 0 0 8.5-6.2 0z"/>',
    P: '<path d="M0-8.5C3-4.3 8.2-1.2 8.2 2.4c0 3.1-3.1 4.2-5.6 2.6-.8-.5-1.3-1-1.6-1.6L2.2 8.5h-4.4L-1 3.4c-.3.6-.8 1.1-1.6 1.6-2.5 1.6-5.6.5-5.6-2.6 0-3.6 5.2-6.7 8.2-10.9z"/>',
    T: '<circle cx="0" cy="-4" r="3.6"/><circle cx="-4.1" cy="1.4" r="3.6"/><circle cx="4.1" cy="1.4" r="3.6"/><circle cx="0" cy="0" r="1.8"/><path d="M-.9 1-2.2 8.5h4.4L.9 1z"/>'
  };
  function symbole(s, x, y, t, rot) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + t + ')' + (rot ? ' rotate(180)' : '') + '" fill="' + teinte(s) + '">' + SYMB[s] + '</g>';
  }
  // Emplacement des points, de 1 à 10
  var G = 19, D = 35, M = 27;
  var POINTS = {
    1: [[M, 50]], 2: [[M, 31], [M, 69]], 3: [[M, 29], [M, 50], [M, 71]],
    4: [[G, 31], [D, 31], [G, 69], [D, 69]], 5: [[G, 31], [D, 31], [M, 50], [G, 69], [D, 69]],
    6: [[G, 29], [D, 29], [G, 50], [D, 50], [G, 71], [D, 71]],
    7: [[G, 29], [D, 29], [M, 39.5], [G, 50], [D, 50], [G, 71], [D, 71]],
    8: [[G, 29], [D, 29], [M, 39.5], [G, 50], [D, 50], [M, 60.5], [G, 71], [D, 71]],
    9: [[G, 27], [D, 27], [G, 42], [D, 42], [M, 50], [G, 58], [D, 58], [G, 73], [D, 73]],
    10: [[G, 26], [D, 26], [M, 34], [G, 42], [D, 42], [G, 58], [D, 58], [M, 66], [G, 74], [D, 74]]
  };
  var LETTRES = { 11: 'V', 12: 'C', 13: 'D', 14: 'R' }, NOMS = { 11: 'VALET', 12: 'CAVALIER', 13: 'DAME', 14: 'ROI' };
  var SERIF = 'font-family="Iowan Old Style,Palatino Linotype,Palatino,Georgia,serif"';

  function cadre(fond) {
    return '<rect x=".7" y=".7" width="52.6" height="98.6" rx="4.5" fill="' + fond + '" stroke="#6b5a3e" stroke-width="1.1"/>' +
      '<rect x="3" y="3" width="48" height="94" rx="3" fill="none" stroke="' + OR + '" stroke-width=".6"/>';
  }
  function indice(texte, couleur, s) {
    var t = '<text x="7.4" y="14" text-anchor="middle" font-size="11.5" font-weight="700" fill="' + couleur + '" ' + SERIF + '>' + texte + '</text>';
    if (s) t += symbole(s, 7.6, 23, 0.62);              // assez grand pour distinguer pique / trèfle et cœur / carreau dans la main
    // Le même, retourné, en bas à droite
    return t + '<g transform="rotate(180 27 50)">' + t + '</g>';
  }

  // ---------- Les honneurs : un médaillon et son emblème ----------
  var EMBLEMES = {
    14: '<path d="M-11 5-12-7.5-5.5-1.5 0-10l5.5 8.5L12-7.5 11 5z" fill="' + OR + '" stroke="#6b4a12" stroke-width=".9" stroke-linejoin="round"/>' +
        '<rect x="-11.5" y="5" width="23" height="4" rx="1" fill="' + OR + '" stroke="#6b4a12" stroke-width=".9"/>' +
        '<circle cx="0" cy="-10.5" r="1.6" fill="#fff6d8" stroke="#6b4a12" stroke-width=".6"/><circle cx="-12" cy="-8" r="1.3" fill="#fff6d8" stroke="#6b4a12" stroke-width=".6"/><circle cx="12" cy="-8" r="1.3" fill="#fff6d8" stroke="#6b4a12" stroke-width=".6"/>',
    13: '<path d="M-11 4Q-7-3 0-9q7 6 11 13z" fill="' + OR + '" stroke="#6b4a12" stroke-width=".9" stroke-linejoin="round"/>' +
        '<path d="M-11 4h22v3.2h-22z" fill="' + OR + '" stroke="#6b4a12" stroke-width=".9"/>' +
        '<circle cx="0" cy="-3" r="2.4" fill="#fff6d8" stroke="#6b4a12" stroke-width=".7"/><circle cx="-5.5" cy="0" r="1.4" fill="#fff6d8" stroke="#6b4a12" stroke-width=".6"/><circle cx="5.5" cy="0" r="1.4" fill="#fff6d8" stroke="#6b4a12" stroke-width=".6"/>' +
        '<circle cx="0" cy="-10" r="1.5" fill="#fff6d8" stroke="#6b4a12" stroke-width=".6"/>',
    12: '<path d="M-7 11-4.5 1C-7-2-7.5-6.5-3.5-9.5L-1.5-13 0-9.6c4.5.2 9.5 4 10.6 8.6L8.3 1.5 4.2-.3 2.4 3.4 4.6 11z" fill="' + OR + '" stroke="#6b4a12" stroke-width=".9" stroke-linejoin="round"/>' +
        '<circle cx="1.8" cy="-4.6" r="1" fill="#3a2410"/><path d="M-4 -8.6c-1.5 2-2 5-.6 8" fill="none" stroke="#6b4a12" stroke-width=".8"/>',
    11: '<path d="M-11 3q1-9.5 11-9.5T11 3z" fill="' + OR + '" stroke="#6b4a12" stroke-width=".9" stroke-linejoin="round"/>' +
        '<path d="M-12.5 3h25v3h-25z" fill="' + OR + '" stroke="#6b4a12" stroke-width=".9"/>' +
        '<path d="M4-6Q9-15 15-13.5 10-11.5 6.5-5" fill="#fff6d8" stroke="#6b4a12" stroke-width=".8" stroke-linejoin="round"/>'
  };
  function honneur(s, r) {
    var c = teinte(s);
    // Médaillon à double filet, emblème doré, la couleur en dessous, et le nom sur un ruban
    return '<circle cx="27" cy="47" r="19" fill="#fffaf0" stroke="' + c + '" stroke-width="1.7"/><circle cx="27" cy="47" r="16.6" fill="none" stroke="' + OR + '" stroke-width=".7"/>' +
      '<g transform="translate(27 41) scale(1.05)">' + EMBLEMES[r] + '</g>' + symbole(s, 27, 57.8, 0.88) +
      '<path d="M12 68h30l-2.6 3.4 2.6 3.4H12l2.6-3.4z" fill="' + c + '"/><text x="27" y="73.2" text-anchor="middle" font-size="' + (r === 12 ? 4.4 : 5.2) + '" font-weight="700" fill="#fffaf0" letter-spacing=".3" ' + SERIF + '>' + NOMS[r] + '</text>';
  }

  // ---------- Les atouts : des scènes de Désdale (cadre 40 × 40) ----------
  var S = 'stroke="' + SEPIA + '" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"';
  var CL = '#f1dfb4', CB = '#cfe0ef';
  var SCENES = {
    1: ['Le Petit', '<path d="M8 14 13 5.5l4 7.5q3-1 6 0l4-7.5 5 8.5q1 10.5-12 18.5Q7 24.5 8 14z" fill="#f0b46a" ' + S + '/><path d="M14 23q6 6 12 0" fill="#fff6e6" ' + S + '/><circle cx="15.5" cy="18.5" r="1.4" fill="' + SEPIA + '"/><circle cx="24.5" cy="18.5" r="1.4" fill="' + SEPIA + '"/><circle cx="20" cy="25.5" r="1.6" fill="' + SEPIA + '"/>'],
    2: ['La Plume', '<path d="M31 5Q13 10 12 30l2 2Q18 15 31 5z" fill="#fff6e6" ' + S + '/><path d="M12 30 31 5" fill="none" ' + S + '/><path d="M6 28h11l-1 8H7z" fill="' + BLEU + '" ' + S + '/><path d="M8 28v-2h7v2" fill="none" ' + S + '/>'],
    3: ['Le Dé', '<path d="M20 6l12 6-12 6-12-6z" fill="#fff6e6" ' + S + '/><path d="M8 12l12 6v14L8 26z" fill="' + CL + '" ' + S + '/><path d="M32 12 20 18v14l12-6z" fill="#e6cf9c" ' + S + '/><circle cx="20" cy="12" r="1.5" fill="' + SEPIA + '"/><circle cx="12" cy="18" r="1.3" fill="' + SEPIA + '"/><circle cx="16" cy="25" r="1.3" fill="' + SEPIA + '"/><circle cx="24" cy="21" r="1.3" fill="' + SEPIA + '"/><circle cx="28" cy="27" r="1.3" fill="' + SEPIA + '"/>'],
    4: ['La Lanterne', '<path d="M17 6a3 3 0 0 1 6 0" fill="none" ' + S + '/><path d="M13 9h14l-2 3H15z" fill="' + OR + '" ' + S + '/><rect x="14" y="12" width="12" height="17" rx="1.5" fill="#ffe8a3" ' + S + '/><path d="M20 15q3 4 0 8-3-4 0-8z" fill="#f08c00"/><path d="M13 29h14l-1.5 4h-11z" fill="' + OR + '" ' + S + '/>'],
    5: ['La Clé', '<circle cx="12" cy="13" r="6" fill="' + OR + '" ' + S + '/><circle cx="12" cy="13" r="2.2" fill="#fff6e6" ' + S + '/><path d="M16.5 17.5 32 33" fill="none" stroke="' + SEPIA + '" stroke-width="3" stroke-linecap="round"/><path d="M27 28l-3 3M30 31l-3 3" fill="none" stroke="' + SEPIA + '" stroke-width="2.5" stroke-linecap="round"/>'],
    6: ['La Boussole', '<circle cx="20" cy="20" r="13" fill="#fff6e6" ' + S + '/><circle cx="20" cy="20" r="10" fill="none" stroke="' + OR + '" stroke-width="1"/><path d="M20 8l3 12h-6z" fill="' + ROUGE + '" ' + S + '/><path d="M20 32l3-12h-6z" fill="' + CB + '" ' + S + '/><circle cx="20" cy="20" r="1.6" fill="' + SEPIA + '"/>'],
    7: ['Le Pont', '<path d="M3 24Q20 4 37 24" fill="none" stroke="' + SEPIA + '" stroke-width="4" stroke-linecap="round"/><path d="M3 17h34" ' + S + '/><path d="M9 17v5M15 13v4M25 13v4M31 17v5" ' + S + '/><path d="M3 30q4-3 8 0t8 0 8 0 8 0" fill="none" stroke="' + BLEU + '" stroke-width="1.5" stroke-linecap="round"/><path d="M6 35q4-3 8 0t8 0 8 0" fill="none" stroke="' + BLEU + '" stroke-width="1.5" stroke-linecap="round"/>'],
    8: ['La Maison', '<path d="M7 18 20 7l13 11" fill="#c0553b" ' + S + '/><rect x="9" y="18" width="22" height="15" fill="' + CL + '" ' + S + '/><rect x="17" y="24" width="6" height="9" fill="#8a5a33" ' + S + '/><rect x="11.5" y="21" width="4" height="4" fill="#ffe8a3" ' + S + '/><rect x="24.5" y="21" width="4" height="4" fill="#ffe8a3" ' + S + '/><path d="M26 11V6h3v8" fill="' + CL + '" ' + S + '/><path d="M28 4q2-2 0-4" fill="none" stroke="#9a8a7a" stroke-width="1.2" stroke-linecap="round"/>'],
    9: ['L\'Arbre', '<path d="M18 34l1-12h2l1 12z" fill="#8a5a33" ' + S + '/><circle cx="20" cy="14" r="8" fill="#7cb069" ' + S + '/><circle cx="12" cy="19" r="5.5" fill="#6aa257" ' + S + '/><circle cx="28" cy="19" r="5.5" fill="#6aa257" ' + S + '/><path d="M8 34h24" ' + S + '/>'],
    10: ['La Faille', '<ellipse cx="20" cy="20" rx="9" ry="14" fill="#e5dbff" ' + S + '/><path d="M20 20m-1.5 0a1.5 1.5 0 1 1 3 0 4 4 0 1 1-7.5-1 7 7 0 1 1 11.5 6" fill="none" stroke="#7048e8" stroke-width="1.5" stroke-linecap="round"/><path d="M33 8l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM7 29l.8 1.6 1.6.8-1.6.8L7 34l-.8-1.6-1.6-.8 1.6-.8z" fill="' + OR + '"/>'],
    11: ['Le Coffre', '<path d="M7 18q0-9 13-9t13 9z" fill="#a8693a" ' + S + '/><rect x="7" y="18" width="26" height="14" fill="#b97843" ' + S + '/><path d="M7 18h26M13 9.8V32M27 9.8V32" fill="none" stroke="' + OR + '" stroke-width="1.6"/><rect x="17.5" y="16" width="5" height="6" rx="1" fill="' + OR + '" ' + S + '/>'],
    12: ['L\'Épée', '<path d="M20 4l3 4v18h-6V8z" fill="#e9eef3" ' + S + '/><path d="M11 26h18v3H11z" fill="' + OR + '" ' + S + '/><path d="M18.5 29h3v6h-3z" fill="#8a5a33" ' + S + '/><circle cx="20" cy="36.5" r="2" fill="' + OR + '" ' + S + '/>'],
    13: ['La Lune', '<path d="M24 6a14 14 0 1 0 8 24A11 11 0 0 1 24 6z" fill="#ffe8a3" ' + S + '/><path d="M31 9l.8 1.8 1.8.8-1.8.8L31 14l-.8-1.8-1.8-.8 1.8-.8zM34 19l.6 1.3 1.3.6-1.3.6L34 23l-.6-1.3-1.3-.6 1.3-.6z" fill="' + OR + '"/>'],
    14: ['Le Moulin', '<path d="M15 35l2-17h6l2 17z" fill="' + CL + '" ' + S + '/><path d="M17 18l3-4 3 4" fill="#c0553b" ' + S + '/><g transform="rotate(20 20 14)"><path d="M20 14V2M20 14h12M20 14v12M20 14H8" ' + S + '/><path d="M20 2h3v10M32 14v3H22M20 26h-3V16M8 14v-3h10" fill="#fff6e6" ' + S + '/></g><circle cx="20" cy="14" r="1.6" fill="' + SEPIA + '"/>'],
    15: ['Le Dragon', '<path d="M5 27q2-11 14-13l6-7-1 7q8 1 10 7l-6 2 4 4q-8 3-14 0z" fill="#8fc27a" ' + S + '/><circle cx="24" cy="18" r="1.4" fill="' + SEPIA + '"/><path d="M14 18l-3-5 6 2" fill="#6aa257" ' + S + '/><path d="M34 25q3-1 4-3M33 27q4 0 5 2" fill="none" stroke="#f08c00" stroke-width="1.6" stroke-linecap="round"/>'],
    16: ['La Tour', '<path d="M12 35V11h16v24z" fill="' + CL + '" ' + S + '/><path d="M10 11V5h4v3h3V5h6v3h3V5h4v6z" fill="#e6cf9c" ' + S + '/><path d="M17 35v-7a3 3 0 0 1 6 0v7z" fill="#8a5a33" ' + S + '/><path d="M19 15h2v5h-2z" fill="#ffe8a3" ' + S + '/>'],
    17: ['L\'Étoile', '<path d="M20 5l3 10 10-1-8 6 5 10-10-6-10 6 5-10-8-6 10 1z" fill="#ffe08a" ' + S + '/><path d="M8 6l.7 1.6 1.6.7-1.6.7L8 10.6l-.7-1.6L5.7 8.3l1.6-.7zM33 30l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" fill="' + OR + '"/>'],
    18: ['Le Navire', '<path d="M5 25h30l-4 8H9z" fill="#a8693a" ' + S + '/><path d="M20 25V4" ' + S + '/><path d="M20 6l10 16H20z" fill="#fff6e6" ' + S + '/><path d="M19 9 11 22h8z" fill="#fff6e6" ' + S + '/><path d="M20 4l5 2-5 2" fill="' + ROUGE + '" ' + S + '/><path d="M2 36q4-3 8 0t8 0 8 0 8 0" fill="none" stroke="' + BLEU + '" stroke-width="1.5" stroke-linecap="round"/>'],
    19: ['Le Soleil', '<circle cx="20" cy="20" r="8" fill="#ffd43b" ' + S + '/><g stroke="' + OR + '" stroke-width="1.8" stroke-linecap="round"><path d="M20 4v5M20 31v5M4 20h5M31 20h5M8.7 8.7l3.5 3.5M27.8 27.8l3.5 3.5M8.7 31.3l3.5-3.5M27.8 12.2l3.5-3.5"/></g><path d="M17 21q3 3 6 0" fill="none" ' + S + '/>'],
    20: ['La Couronne', '<path d="M7 28 5 11l8 7 7-11 7 11 8-7-2 17z" fill="' + OR + '" ' + S + '/><rect x="7" y="28" width="26" height="5" rx="1" fill="' + OR + '" ' + S + '/><circle cx="20" cy="23" r="2.2" fill="' + ROUGE + '" ' + S + '/><circle cx="13" cy="24" r="1.5" fill="' + BLEU + '"/><circle cx="27" cy="24" r="1.5" fill="' + BLEU + '"/>'],
    21: ['Le Monde', '<circle cx="20" cy="20" r="14" fill="' + CB + '" ' + S + '/><path d="M7 24q5-8 10-3 4-7 9-2 4-3 7 3a14 14 0 0 1-26 2z" fill="#7cb069" ' + S + '/><circle cx="26" cy="12" r="3" fill="#ffd43b"/><path d="M4 30q-3-10 3-20M36 30q3-10-3-20" fill="none" stroke="#6aa257" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="2 1.5"/>'],
    E: ['Le Vagabond', '<circle cx="18" cy="9" r="3.5" fill="#f3d2b3" ' + S + '/><path d="M14 7q4-6 9-1z" fill="' + ROUGE + '" ' + S + '/><path d="M18 13l-1 10-4 11M17 23l5 11M17.5 15l-6 6M18 15l6 3" fill="none" ' + S + '/><path d="M22 20 33 8" ' + S + '/><circle cx="33.5" cy="8" r="3.5" fill="' + BLEU + '" ' + S + '/><path d="M6 36h28" ' + S + '/>']
  };
  function nomScene(c) { var k = c === 'E' ? 'E' : parseInt(c.slice(1), 10); return SCENES[k] ? SCENES[k][0] : ''; }
  function atout(c) {
    var k = c === 'E' ? 'E' : parseInt(c.slice(1), 10), sc = SCENES[k];
    // Atouts bien à part (4.66, demandé par l'utilisateur) : fond bleu nuit dégradé, filet doré, chiffres dorés
    // (pas de dégradé à identifiant : une carte cachée ailleurs dans la page peut le rendre invisible)
    var t = '<rect x=".7" y=".7" width="52.6" height="98.6" rx="4.5" fill="#22386e" stroke="#0e1a38" stroke-width="1.1"/>' +
      '<rect x=".7" y="50" width="52.6" height="49.3" rx="4.5" fill="#1a2b57"/>' +
      '<rect x="3" y="3" width="48" height="94" rx="3" fill="none" stroke="' + OR + '" stroke-width=".9"/>';
    // L'arche de la scène
    t += '<path d="M8.5 85V34Q27 14 45.5 34V85z" fill="#fbf6ea" stroke="' + OR + '" stroke-width="1"/><path d="M8.9 50V34Q27 14.6 45.1 34V50z" fill="#e6eef6"/><path d="M10.7 83V35q16.3-17.3 32.6 0v48z" fill="none" stroke="' + SEPIA + '" stroke-width=".35"/>';
    t += '<g transform="translate(9.5 40) scale(.875)">' + sc[1] + '</g>';
    t += '<path d="M12 89.5h30M20 92h14" stroke="' + OR + '" stroke-width=".6"/><circle cx="27" cy="21" r="1.1" fill="' + OR + '"/>';
    t += indice(k === 'E' ? '&#9733;' : String(k), '#ffd978');
    return t;
  }

  var CACHE = {};
  function svg(c) {
    if (CACHE[c]) return CACHE[c];
    var t;
    if (c === 'E' || c.charAt(0) === 'A') t = atout(c);
    else {
      var s = c.charAt(0), r = parseInt(c.slice(1), 10);
      t = cadre(CREME) + indice(LETTRES[r] || String(r), teinte(s), s);
      if (r >= 11) t += honneur(s, r);
      else POINTS[r].forEach(function (p) { t += symbole(s, p[0], p[1], r === 1 ? 1.3 : 0.62, p[1] > 52); });
    }
    return (CACHE[c] = '<svg viewBox="0 0 54 100" xmlns="http://www.w3.org/2000/svg">' + t + '</svg>');
  }
  // Le dos : bleu nuit, treillis doré et médaillon
  var DOS = '<svg viewBox="0 0 54 100" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="tcd" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
    '<path d="M0 4h8M4 0v8" stroke="' + OR + '" stroke-width=".5" opacity=".55"/></pattern></defs>' +
    '<rect x=".7" y=".7" width="52.6" height="98.6" rx="4.5" fill="#1d2b4a" stroke="#0f1830" stroke-width="1.1"/><rect x="3.5" y="3.5" width="47" height="93" rx="3" fill="url(#tcd)" stroke="' + OR + '" stroke-width=".8"/>' +
    '<circle cx="27" cy="50" r="11" fill="#1d2b4a" stroke="' + OR + '" stroke-width="1"/><path d="M27 42l2.2 5.8 6 .4-4.7 3.8 1.6 5.9-5.1-3.3-5.1 3.3 1.6-5.9-4.7-3.8 6-.4z" fill="' + OR + '"/></svg>';

  return { svg: svg, DOS: DOS, nomScene: nomScene, SYMB: SYMB, teinte: teinte, symbole: symbole };
})();
if (typeof module !== 'undefined') module.exports = TC;
