// ================== DONJON : HABILLAGE DES PIÈCES SELON LE LIEU (5.29) ==================
// Demandé par l'utilisateur : « améliorer le look du donjon pour rendre les pièces plus en rapport avec leur environnement ».
// Chaque lieu a son sol (plus de damier commun), ses murs (roche pour les grottes, maçonnerie ailleurs), son éclairage,
// ses piliers, ses obstacles habillés (la règle ne change pas : un rocher reste un rocher), deux objets dans les coins du bas.
// L'ambiance animée (spores, flocons, braises…) est dans la page (.poussiere-dj, classe amb-<décor>), pour ne pas repartir à chaque pas.
// DJP.* rend des morceaux de SVG (cases de 32) pour dessinerSalle (donjon/index.html) ; null = dessin d'origine.

var DJP = (function () {
  var O = '#241812';
  // Hasard fixe par case : la même pièce se dessine toujours pareil
  function hh(x, y, n) { var v = Math.imul(x + 11, 73856093) ^ Math.imul(y + 7, 19349663) ^ Math.imul(n + 3, 83492791); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) % 1000 / 1000; }
  function el(cx, cy, rx, ry, f, extra) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (extra || '') + '/>'; }
  function re(x, y, w, h, f, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (extra || '') + '/>'; }
  function pa(d, f, extra) { return '<path d="' + d + '" fill="' + f + '"' + (extra || '') + '/>'; }
  function tr(d, coul, ep, op) { return '<path d="' + d + '" fill="none" stroke="' + coul + '" stroke-width="' + ep + '"' + (op ? ' opacity="' + op + '"' : '') + ' stroke-linecap="round" stroke-linejoin="round"/>'; }
  function ct(ep) { return ' stroke="' + O + '" stroke-width="' + (ep || 1.3) + '"'; }

  var GROTTES = { caves: 1, champignonniere: 1, riviere: 1, glace: 1 };

  // ---------- Sol : un motif par lieu (remplace le damier) ----------
  function sol(deco, so, mu) {
    var a = so[0], b = so[1], c = so[2], s = '', N = 96;
    switch (deco) {
      case 'champignonniere':   // mousse : plaques plus claires, points lumineux
        s = re(0, 0, N, N, a) + el(20, 24, 22, 13, '#4c6a40', ' opacity=".55"') + el(70, 66, 26, 15, '#4c6a40', ' opacity=".5"') + el(78, 14, 14, 8, b) + el(26, 78, 16, 9, b) +
          el(50, 44, 9, 5, c) + [[12, 50], [40, 12], [64, 34], [88, 86], [34, 64], [58, 90]].map(q => '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="1.3" fill="#96f2d7" opacity=".55"/>').join('');
        break;
      case 'riviere':   // dalles mouillées irrégulières et flaques
        s = re(0, 0, N, N, a) + pa('M0 0 L44 0 L40 30 L0 36 Z', b) + pa('M52 40 L96 34 L96 76 L58 80 Z', b) + pa('M6 50 L44 46 L48 90 L4 96 Z', a) +
          tr('M0 36 L40 30 L44 0 M40 30 L52 40 L58 80 L48 90 M52 40 L96 34 M44 46 L6 50 M58 80 L96 76 M48 90 L50 96', c, 2) +
          el(70, 18, 13, 5, '#74c0fc', ' opacity=".18"') + el(26, 70, 10, 4, '#74c0fc', ' opacity=".2"') + el(80, 58, 5, 2, '#d0ebff', ' opacity=".25"');
        break;
      case 'glace':   // glace lisse : reflets en biais et craquelures
        N = 128;
        s = re(0, 0, N, N, b) + pa('M0 40 L40 0 L60 0 L0 60 Z', '#fff', ' opacity=".1"') + pa('M60 128 L128 60 L128 72 L72 128 Z', '#fff', ' opacity=".08"') +
          el(90, 30, 22, 10, a, ' opacity=".55"') + el(30, 96, 24, 11, a, ' opacity=".5"') +
          tr('M14 20 l10 8 l-4 10 l12 6 M98 84 l-8 10 l6 8 M70 52 l12 -4', '#e7f5ff', 1.2, '.6') + tr('M84 110 l14 -6', c, 1.4, '.6');
        break;
      case 'catacombes':   // dalles taillées en quinconce
        N = 128;
        s = re(0, 0, N, 64, a) + re(0, 0, 64, 32, b) + re(96, 32, 32, 32, b) + re(32, 32, 32, 32, b, ' opacity=".6"') +
          tr('M0 0 H128 M0 32 H128 M0 64 H128 M64 0 V32 M0 0 V32 M32 32 V64 M96 32 V64', c, 2) + tr('M80 8 l6 6 l-2 6', c, 1.2) + tr('M12 44 l8 4', c, 1.2);
        return '<pattern id="dj-sol" width="128" height="64" patternUnits="userSpaceOnUse">' + s + '</pattern>';
      case 'bibliotheque':   // parquet à lames décalées
        N = 128;
        s = re(0, 0, N, 64, a) + [0, 1, 2, 3].map(r => { var d = r % 2 ? 40 : 0; return re(0, r * 16, N, 16, r % 2 ? b : a) + tr('M0 ' + (r * 16) + ' H128 M' + (d + 20) + ' ' + (r * 16) + ' v16 M' + (d + 84) + ' ' + (r * 16) + ' v16', c, 1.6) +
          tr('M' + (d + 30) + ' ' + (r * 16 + 8) + ' h22', '#000', 0.8, '.12'); }).join('');
        return '<pattern id="dj-sol" width="128" height="64" patternUnits="userSpaceOnUse">' + s + '</pattern>';
      case 'tripot':   // grosses planches en long, clous
        s = re(0, 0, 64, 64, a) + re(16, 0, 16, 64, b) + re(48, 0, 16, 64, b) + tr('M0 0 V64 M16 0 V64 M32 0 V64 M48 0 V64 M16 40 h16 M0 18 h16 M48 22 h16 M32 52 h16', c, 1.6) +
          [[8, 4], [24, 44], [40, 6], [56, 26], [8, 22]].map(q => '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="1.2" fill="#1d1410" opacity=".7"/>').join('');
        return '<pattern id="dj-sol" width="64" height="64" patternUnits="userSpaceOnUse">' + s + '</pattern>';
      case 'forteresse':   // grandes dalles en relief
        s = re(0, 0, 64, 64, a) + tr('M1 63 V1 H63', b, 2.5) + tr('M1 63 H63 V1', c, 2.5) + tr('M20 18 l8 6 l-3 7', c, 1.2, '.8');
        return '<pattern id="dj-sol" width="64" height="64" patternUnits="userSpaceOnUse">' + s + '</pattern>';
      case 'forges':   // dalles noircies veinées de lave
        N = 128;
        s = re(0, 0, N, N, a) + re(0, 0, 64, 64, b, ' opacity=".5"') + re(64, 64, 64, 64, b, ' opacity=".5"') + tr('M0 64 H128 M64 0 V128', c, 2.4) +
          tr('M8 100 l14 -6 l8 8 l16 -4', '#ff6b00', 2, '.55') + tr('M8 100 l14 -6 l8 8 l16 -4', '#ffd43b', 0.7, '.6') + tr('M84 22 l10 8 l14 -2', '#ff6b00', 1.8, '.45') +
          el(100, 90, 8, 4, '#2b1b14', ' opacity=".6"');
        break;
      case 'horloge':   // carreaux en losange et rivets
        s = re(0, 0, 64, 64, a) + pa('M32 0 L64 32 L32 64 L0 32 Z', b) + tr('M32 0 L64 32 L32 64 L0 32 Z', c, 1.6) +
          ['32 4', '60 32', '32 60', '4 32'].map(q => '<circle cx="' + q.split(' ')[0] + '" cy="' + q.split(' ')[1] + '" r="1.6" fill="#c9a227" opacity=".7"/>').join('');
        return '<pattern id="dj-sol" width="64" height="64" patternUnits="userSpaceOnUse">' + s + '</pattern>';
      default:   // les Caves : terre battue et cailloux
        s = re(0, 0, N, N, a) + el(24, 20, 20, 11, b) + el(74, 70, 24, 12, b) + el(70, 18, 12, 6, c) + el(22, 74, 14, 7, c, ' opacity=".8"') +
          [[48, 46, 3], [86, 40, 2.2], [10, 48, 2], [56, 88, 2.4], [38, 8, 1.8]].map(q => el(q[0], q[1], q[2], q[2] * 0.7, mu[1])).join('');
    }
    return '<pattern id="dj-sol" width="' + N + '" height="' + N + '" patternUnits="userSpaceOnUse">' + s + '</pattern>';
  }

  // ---------- Murs (aussi les murs secrets : ils ne doivent pas se distinguer) ----------
  function mur(deco, X, Y, mu, x, y, haut) {
    var a = mu[0], b = mu[1], c = mu[2], s = re(X, Y, 32, 32, a), r1 = hh(x, y, 1), r2 = hh(x, y, 2), r3 = hh(x, y, 3);
    if (GROTTES[deco]) {
      // roche : deux ou trois blocs arrondis, reflet en haut
      var tons = deco === 'glace' ? ['#3d5a78', '#a5d8ff'] : deco === 'champignonniere' ? [b, '#6741d9'] : deco === 'riviere' ? [b, '#4dabf7'] : [b, '#8d7b68'];
      s += el(X + 9 + r1 * 6, Y + 11 + r2 * 4, 11 + r3 * 3, 9 + r1 * 2, tons[0], ' stroke="' + c + '" stroke-width="1.4"') +
           el(X + 22 - r2 * 4, Y + 22 - r1 * 3, 10 + r2 * 3, 8 + r3 * 2, tons[0], ' stroke="' + c + '" stroke-width="1.4"') +
           el(X + 8 + r1 * 6, Y + 7 + r2 * 4, 5, 2.2, tons[1], ' opacity="' + (deco === 'glace' ? '.55' : '.22') + '"') +
           el(X + 21 - r2 * 4, Y + 18 - r1 * 3, 4, 1.8, tons[1], ' opacity="' + (deco === 'glace' ? '.45' : '.18') + '"');
      if (r3 < 0.3) s += el(X + 16, Y + 28, 4 + r1 * 3, 2.4, c);
      if (deco === 'champignonniere' && r3 > 0.82) s += champi(X + 6 + r1 * 18, Y + 26, 3.2, '#da77f2');
      if (deco === 'riviere' && r3 > 0.75) s += el(X + 10 + r2 * 12, Y + 26, 5, 2, '#74c0fc', ' opacity=".35"');
      if (deco === 'glace' && r3 > 0.7) s += pa('M' + (X + 8 + r1 * 14) + ' ' + (Y + 30) + ' l3 -9 l3 9 Z', '#e7f5ff', ' opacity=".8"');
      return s;
    }
    switch (deco) {
      case 'catacombes':
        s += re(X, Y, 32, 7, b) + tr('M' + X + ' ' + (Y + 18) + ' H' + (X + 32) + ' M' + (X + (y % 2 ? 10 : 22)) + ' ' + (Y + 7) + ' V' + (Y + 18) + ' M' + (X + (y % 2 ? 22 : 10)) + ' ' + (Y + 18) + ' V' + (Y + 32), c, 1.5);
        if (haut && r1 < 0.28) s += pa('M' + (X + 8) + ' ' + (Y + 30) + ' V' + (Y + 18) + ' Q' + (X + 16) + ' ' + (Y + 9) + ' ' + (X + 24) + ' ' + (Y + 18) + ' V' + (Y + 30) + ' Z', '#15151b') + crane(X + 16, Y + 25, 4.2);
        return s;
      case 'forteresse':
        return s + re(X, Y, 32, 7, b) + re(X + 2, Y + 9, 28, 10, b, ' opacity=".45"') + tr('M' + X + ' ' + (Y + 20) + ' H' + (X + 32) + ' M' + (X + (x % 2 ? 8 : 24)) + ' ' + (Y + 7) + ' V' + (Y + 20), c, 1.6) +
          tr('M' + (X + 2) + ' ' + (Y + 9) + ' h28', '#fff', 0.8, '.08');
      case 'bibliotheque':   // boiseries sombres
        return s + re(X, Y, 32, 6, b) + tr('M' + (X + 8) + ' ' + (Y + 6) + ' V' + (Y + 32) + ' M' + (X + 24) + ' ' + (Y + 6) + ' V' + (Y + 32), c, 1.4) +
          re(X + 10, Y + 12, 12, 14, 'none', ' stroke="' + b + '" stroke-width="1.4" rx="1.5"');
      case 'tripot':   // planches clouées
        return s + re(X, Y, 32, 10, b) + re(X, Y + 21, 32, 11, b, ' opacity=".6"') + tr('M' + X + ' ' + (Y + 10) + ' H' + (X + 32) + ' M' + X + ' ' + (Y + 21) + ' H' + (X + 32), c, 1.6) +
          '<circle cx="' + (X + 4) + '" cy="' + (Y + 5) + '" r="1.2" fill="#b8a07a"/><circle cx="' + (X + 28) + '" cy="' + (Y + 15.5) + '" r="1.2" fill="#b8a07a"/>';
      case 'forges':   // briques de suie, fentes rougeoyantes
        s += re(X, Y, 32, 7, b) + tr('M' + X + ' ' + (Y + 15) + ' H' + (X + 32) + ' M' + X + ' ' + (Y + 24) + ' H' + (X + 32) + ' M' + (X + (x % 2 ? 9 : 21)) + ' ' + (Y + 7) + ' V' + (Y + 15) + ' M' + (X + (x % 2 ? 21 : 9)) + ' ' + (Y + 15) + ' V' + (Y + 24), c, 1.4);
        if (r1 < 0.3) s += tr('M' + (X + 6) + ' ' + (Y + 28) + ' l6 -4 l5 3 l7 -5', '#ff6b00', 1.6, '.75');
        return s;
      case 'horloge':   // panneaux d'ardoise rivetés, parfois un tuyau
        s += re(X, Y, 32, 6, b) + re(X + 3, Y + 9, 26, 19, 'none', ' stroke="' + c + '" stroke-width="1.4" rx="2"') +
          [[6, 12], [26, 12], [6, 25], [26, 25]].map(q => '<circle cx="' + (X + q[0]) + '" cy="' + (Y + q[1]) + '" r="1.2" fill="#c9a227" opacity=".8"/>').join('');
        if (r1 < 0.22) s += re(X, Y + 16, 32, 4, '#a07c2c', ct(1));
        return s;
    }
    return null;
  }

  // ---------- Petits dessins réutilisés ----------
  function champi(x, y, r, coul) {
    return re(x - r * 0.3, y - r * 0.4, r * 0.6, r * 1.1, '#f3f0ff') + pa('M' + (x - r) + ' ' + (y - r * 0.3) + ' Q' + (x - r) + ' ' + (y - r * 1.4) + ' ' + x + ' ' + (y - r * 1.4) + ' Q' + (x + r) + ' ' + (y - r * 1.4) + ' ' + (x + r) + ' ' + (y - r * 0.3) + ' Z', coul, ct(0.9)) +
      '<circle cx="' + x + '" cy="' + (y - r * 0.6) + '" r="' + (r * 2.4) + '" fill="' + coul + '" opacity=".14"/>';
  }
  function crane(x, y, r) {
    return el(x, y - r * 0.2, r, r * 0.9, '#e9e2d0', ct(0.9)) + re(x - r * 0.55, y + r * 0.4, r * 1.1, r * 0.6, '#e9e2d0', ct(0.8)) +
      '<circle cx="' + (x - r * 0.38) + '" cy="' + (y - r * 0.1) + '" r="' + (r * 0.27) + '" fill="' + O + '"/><circle cx="' + (x + r * 0.38) + '" cy="' + (y - r * 0.1) + '" r="' + (r * 0.27) + '" fill="' + O + '"/>';
  }
  function flamme(x, y, h, c1, c2) {
    return '<path class="flamme" d="M' + x + ' ' + (y - h) + ' C' + (x + h * 0.5) + ' ' + (y - h * 0.55) + ' ' + (x + h * 0.42) + ' ' + y + ' ' + x + ' ' + y + ' C' + (x - h * 0.42) + ' ' + y + ' ' + (x - h * 0.5) + ' ' + (y - h * 0.55) + ' ' + x + ' ' + (y - h) + ' Z" fill="' + c1 + '"/>' +
      '<path class="flamme" d="M' + x + ' ' + (y - h * 0.6) + ' C' + (x + h * 0.25) + ' ' + (y - h * 0.35) + ' ' + (x + h * 0.25) + ' ' + (y - h * 0.04) + ' ' + x + ' ' + y + ' C' + (x - h * 0.25) + ' ' + (y - h * 0.04) + ' ' + (x - h * 0.25) + ' ' + (y - h * 0.35) + ' ' + x + ' ' + (y - h * 0.6) + ' Z" fill="' + c2 + '"/>';
  }
  function halo(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#dj-lueur-l)"/>'; }

  // ---------- Éclairage du mur du haut (à la place des torches) ; null = la torche d'origine ----------
  var LUEURS = { champignonniere: '#63e6be', riviere: '#66d9e8', glace: '#74c0fc', catacombes: '#8ce99a', bibliotheque: '#ffd8a8', forges: '#ff8787', horloge: '#ffe066' };
  function lueur(deco) { var c = LUEURS[deco] || '#ffb347'; return '<radialGradient id="dj-lueur-l"><stop offset="0%" stop-color="' + c + '" stop-opacity="0.45"/><stop offset="100%" stop-color="' + c + '" stop-opacity="0"/></radialGradient>'; }
  function lumiere(deco, cx) {
    switch (deco) {
      case 'champignonniere':   // grappe de champignons lumineux
        return halo(cx, 20, 46) + champi(cx - 6, 26, 4.5, '#63e6be') + champi(cx + 5, 24, 5.5, '#da77f2') + champi(cx, 29, 3.4, '#63e6be');
      case 'riviere':   // lanterne verdâtre suspendue
        return halo(cx, 18, 44) + tr('M' + cx + ' 0 V8', '#120c09', 1.4) + re(cx - 5, 8, 10, 13, '#3bc9db', ct(1.2) + ' rx="2" opacity=".9"') + re(cx - 6, 6, 12, 3, '#495057', ct(1)) +
          re(cx - 6, 20, 12, 3, '#495057', ct(1)) + '<circle cx="' + cx + '" cy="14.5" r="2.6" fill="#e3fafc" class="scintille"/>';
      case 'glace':   // bloc de glace à flamme bleue
        return halo(cx, 18, 46) + pa('M' + (cx - 8) + ' 28 L' + (cx - 9) + ' 16 L' + cx + ' 12 L' + (cx + 9) + ' 16 L' + (cx + 8) + ' 28 Z', '#d0ebff', ct(1.2) + ' opacity=".9"') + flamme(cx, 17, 13, '#4dabf7', '#e7f5ff');
      case 'catacombes':   // bougie sur un crâne, flamme verte
        return halo(cx, 18, 42) + crane(cx, 25, 5.5) + re(cx - 2, 12, 4, 8, '#f1e7cf', ct(0.8)) + flamme(cx, 12, 9, '#69db7c', '#ebfbee');
      case 'bibliotheque':   // bougeoir à trois branches
        return halo(cx, 14, 44) + tr('M' + (cx - 8) + ' 18 Q' + cx + ' 28 ' + (cx + 8) + ' 18 M' + cx + ' 18 V28', '#c9a227', 2) +
          [-8, 0, 8].map(d => re(cx + d - 1.6, 12, 3.2, 6, '#fff9db', ct(0.6)) + flamme(cx + d, 12, 7, '#ff922b', '#ffe066')).join('');
      case 'forges':   // brasero
        return halo(cx, 16, 50) + pa('M' + (cx - 10) + ' 18 Q' + cx + ' 30 ' + (cx + 10) + ' 18 Z', '#495057', ct(1.3)) + tr('M' + (cx - 6) + ' 24 l-3 6 M' + (cx + 6) + ' 24 l3 6', '#343a40', 2) +
          flamme(cx, 18, 16, '#fa5252', '#ffd43b');
      case 'horloge':   // lampe à gaz en laiton
        return halo(cx, 14, 42) + tr('M' + cx + ' 28 V20 M' + (cx - 6) + ' 28 h12', '#a07c2c', 2.2) + el(cx, 13, 6, 7, '#fff3bf', ct(1.1) + ' opacity=".9"') + re(cx - 5, 4, 10, 3, '#a07c2c', ct(1)) +
          '<circle cx="' + cx + '" cy="13" r="2.4" fill="#ffd43b" class="scintille"/>';
    }
    return null;
  }

  // ---------- Pilier 'O' (purement décoratif) ----------
  function pilier(deco, X, Y) {
    var cx = X + 16, om = el(cx, Y + 29, 12, 3.5, 'rgba(0,0,0,.4)');
    switch (deco) {
      case 'caves': case 'riviere':   // stalagmite
        return om + pa('M' + (X + 5) + ' ' + (Y + 30) + ' Q' + (X + 9) + ' ' + (Y + 14) + ' ' + (cx - 1) + ' ' + (Y - 2) + ' Q' + (cx + 3) + ' ' + (Y + 12) + ' ' + (X + 27) + ' ' + (Y + 30) + ' Z', deco === 'riviere' ? '#5c7c85' : '#8d7b68', ct(1.4)) +
          tr('M' + (cx - 2) + ' ' + (Y + 6) + ' Q' + (cx - 5) + ' ' + (Y + 16) + ' ' + (X + 10) + ' ' + (Y + 26), '#fff', 1.5, '.18');
      case 'champignonniere':   // champignon géant
        return om + re(cx - 4, Y + 12, 8, 18, '#f3f0ff', ct(1.2)) + pa('M' + (X + 1) + ' ' + (Y + 14) + ' Q' + (X + 1) + ' ' + (Y - 4) + ' ' + cx + ' ' + (Y - 4) + ' Q' + (X + 31) + ' ' + (Y - 4) + ' ' + (X + 31) + ' ' + (Y + 14) + ' Z', '#ae3ec9', ct(1.4)) +
          '<circle cx="' + (cx - 7) + '" cy="' + (Y + 6) + '" r="2.4" fill="#f3d9fa"/><circle cx="' + (cx + 5) + '" cy="' + (Y + 2) + '" r="2" fill="#f3d9fa"/><circle cx="' + (cx + 8) + '" cy="' + (Y + 9) + '" r="1.6" fill="#f3d9fa"/>';
      case 'glace':   // pilier de glace
        return om + pa('M' + (X + 6) + ' ' + (Y + 30) + ' L' + (X + 4) + ' ' + (Y + 8) + ' L' + (cx - 2) + ' ' + (Y - 3) + ' L' + (X + 27) + ' ' + (Y + 5) + ' L' + (X + 26) + ' ' + (Y + 30) + ' Z', '#a5d8ff', ct(1.4) + ' opacity=".95"') +
          tr('M' + (X + 9) + ' ' + (Y + 8) + ' L' + (X + 10) + ' ' + (Y + 26), '#fff', 2.2, '.6') + tr('M' + (cx + 3) + ' ' + (Y + 4) + ' l3 8', '#e7f5ff', 1.2, '.8');
      case 'catacombes': case 'forteresse':   // colonne
        var pc = deco === 'catacombes' ? ['#8e8e9a', '#a9a9b5'] : ['#8a6d6d', '#a58585'];
        return om + re(X + 3, Y + 24, 26, 6, pc[0], ct(1.2) + ' rx="1.5"') + re(X + 7, Y + 2, 18, 23, pc[1], ct(1.2)) + re(X + 3, Y - 2, 26, 6, pc[0], ct(1.2) + ' rx="1.5"') +
          tr('M' + (X + 12) + ' ' + (Y + 5) + ' V' + (Y + 22) + ' M' + (X + 20) + ' ' + (Y + 5) + ' V' + (Y + 22), '#000', 1, '.2');
      case 'bibliotheque':   // pile de livres
        return om + [['#c92a2a', 0, 0], ['#1864ab', 2, 7], ['#2b8a3e', -1, 14], ['#e67700', 1, 21]].map(q => re(X + 5 + q[1], Y + 23 - q[2], 22 - Math.abs(q[1]), 7, q[0], ct(1.1) + ' rx="1"') +
          re(X + 7 + q[1], Y + 25 - q[2], 16 - Math.abs(q[1]), 1.6, '#fff', ' opacity=".5"')).join('');
      case 'tripot':   // tonneau
        return om + tonneau(X + 4, Y + 2);
      case 'forges':   // enclume sur son billot
        return om + re(X + 9, Y + 16, 14, 14, '#7a4a1f', ct(1.2)) + pa('M' + (X + 2) + ' ' + (Y + 6) + ' H' + (X + 26) + ' Q' + (X + 32) + ' ' + (Y + 6) + ' ' + (X + 31) + ' ' + (Y + 10) + ' L' + (X + 24) + ' ' + (Y + 12) + ' V' + (Y + 16) + ' H' + (X + 8) + ' V' + (Y + 12) + ' Q' + (X + 2) + ' ' + (Y + 11) + ' ' + (X + 2) + ' ' + (Y + 6) + ' Z', '#495057', ct(1.3)) +
          tr('M' + (X + 4) + ' ' + (Y + 7.5) + ' H' + (X + 24), '#adb5bd', 1.2);
      case 'horloge':   // engrenage sur socle
        return om + re(X + 6, Y + 22, 20, 8, '#5c5f66', ct(1.2) + ' rx="1.5"') + roue(cx, Y + 9, 11, '#c9a227');
    }
    return null;
  }
  function tonneau(x, y) {
    return pa('M' + x + ' ' + (y + 4) + ' Q' + (x - 2) + ' ' + (y + 14) + ' ' + x + ' ' + (y + 26) + ' H' + (x + 24) + ' Q' + (x + 26) + ' ' + (y + 14) + ' ' + (x + 24) + ' ' + (y + 4) + ' Z', '#9c6b3c', ct(1.3)) +
      el(x + 12, y + 4, 12, 3, '#b5824f', ct(1.1)) + tr('M' + (x - 0.5) + ' ' + (y + 10) + ' H' + (x + 24.5) + ' M' + (x - 0.5) + ' ' + (y + 20) + ' H' + (x + 24.5), '#495057', 2);
  }
  function roue(cx, cy, r, coul) {
    var d = '';
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; d += re(cx - 2.5, cy - r - 3, 5, 5, coul, ct(1) + ' transform="rotate(' + (a * 180 / Math.PI) + ' ' + cx + ' ' + cy + ')"'); }
    return d + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + coul + '"' + ct(1.2) + '/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.35) + '" fill="#5c5f66"' + ct(1) + '/>';
  }

  // ---------- Obstacles habillés (même forme, même sens : seul l'aspect suit le lieu) ----------
  function rocher(deco, X, Y) {
    var base = '<path d="M' + (X + 3) + ' ' + (Y + 28) + ' L' + (X + 6) + ' ' + (Y + 10) + ' L' + (X + 15) + ' ' + (Y + 4) + ' L' + (X + 26) + ' ' + (Y + 8) + ' L' + (X + 30) + ' ' + (Y + 27) + ' Z"';
    switch (deco) {
      case 'glace': return base + ' fill="#9fb3c8" stroke="#4b5f71" stroke-width="1.5"/>' + pa('M' + (X + 6) + ' ' + (Y + 11) + ' L' + (X + 15) + ' ' + (Y + 4) + ' L' + (X + 26) + ' ' + (Y + 8) + ' L' + (X + 27) + ' ' + (Y + 13) + ' Q' + (X + 16) + ' ' + (Y + 9) + ' ' + (X + 6) + ' ' + (Y + 14) + ' Z', '#f8f9fa') +
        tr('M' + (X + 15) + ' ' + (Y + 12) + ' l-2 7 l5 4', '#4b5f71', 1.4);
      case 'champignonniere': return base + ' fill="#7b8a72" stroke="#3a4536" stroke-width="1.5"/>' + el(X + 16, Y + 9, 10, 4, '#4c6a40') + champi(X + 24, Y + 27, 3.4, '#e599f7');
      case 'forges': return base + ' fill="#3b2e28" stroke="#140d0a" stroke-width="1.5"/>' + tr('M' + (X + 15) + ' ' + (Y + 6) + ' l-2 9 l5 5 l-3 8', '#ff6b00', 1.8, '.85');
      case 'riviere': return base + ' fill="#6f8a91" stroke="#2c444b" stroke-width="1.5"/>' + el(X + 12, Y + 13, 5, 2, '#d0ebff', ' opacity=".35"') + el(X + 16, Y + 28, 13, 2.4, '#4dabf7', ' opacity=".25"');
    }
    return null;
  }
  function ronces(deco, X, Y) {
    var f = deco === 'glace' ? ['#8fb8c9', '#a5c9d6', '#c5dfe8', '#4b6d7c', '#e7f5ff'] : deco === 'forges' ? ['#3d3a2c', '#4a4634', '#575240', '#1c1a12', '#ff6b00'] : deco === 'catacombes' ? ['#6b5a3a', '#7a6843', '#8a764c', '#3d321e', '#e9e2d0'] : null;
    if (!f) return null;
    return '<circle cx="' + (X + 10) + '" cy="' + (Y + 19) + '" r="9" fill="' + f[0] + '"/><circle cx="' + (X + 22) + '" cy="' + (Y + 18) + '" r="9" fill="' + f[1] + '"/><circle cx="' + (X + 16) + '" cy="' + (Y + 11) + '" r="9" fill="' + f[2] + '"/>' +
      tr('M' + (X + 4) + ' ' + (Y + 12) + ' l-3 -3 M' + (X + 28) + ' ' + (Y + 12) + ' l3 -3 M' + (X + 16) + ' ' + (Y + 2) + ' v-3 M' + (X + 8) + ' ' + (Y + 28) + ' l-3 3 M' + (X + 25) + ' ' + (Y + 28) + ' l3 3', f[3], 2) +
      '<circle cx="' + (X + 12) + '" cy="' + (Y + 14) + '" r="2" fill="' + f[4] + '"/><circle cx="' + (X + 21) + '" cy="' + (Y + 20) + '" r="2" fill="' + f[4] + '"/>';
  }
  // Fond d'un trou (et sous une planche)
  function trou(deco, X, Y) {
    switch (deco) {
      case 'riviere': return re(X, Y, 32, 32, '#0b2a36') + el(X + 16, Y + 18, 13, 10, '#0c3b4d') + tr('M' + (X + 8) + ' ' + (Y + 15) + ' q4 -3 8 0 q4 3 8 0', '#66d9e8', 1.2, '.5') + tr('M' + (X + 11) + ' ' + (Y + 22) + ' q3 -2 6 0', '#66d9e8', 1, '.4');
      case 'glace': return re(X, Y, 32, 32, '#1d2a3a') + pa('M' + (X + 3) + ' ' + (Y + 16) + ' L' + (X + 12) + ' ' + (Y + 6) + ' L' + (X + 24) + ' ' + (Y + 8) + ' L' + (X + 29) + ' ' + (Y + 20) + ' L' + (X + 18) + ' ' + (Y + 28) + ' L' + (X + 7) + ' ' + (Y + 26) + ' Z', '#0b1724', ' stroke="#a5d8ff" stroke-width="1.6"');
      case 'forges': return re(X, Y, 32, 32, '#120806') + el(X + 16, Y + 18, 13, 10, '#000') + el(X + 16, Y + 22, 8, 4, '#c92a2a', ' opacity=".35"');
      case 'champignonniere': return re(X, Y, 32, 32, '#0f130f') + el(X + 16, Y + 18, 13, 10, '#000') + '<circle cx="' + (X + 9) + '" cy="' + (Y + 9) + '" r="1.4" fill="#96f2d7" opacity=".7"/><circle cx="' + (X + 24) + '" cy="' + (Y + 26) + '" r="1.2" fill="#96f2d7" opacity=".6"/>';
    }
    return null;
  }

  // ---------- Objets dans les deux coins du bas (sur les murs, ne gênent jamais) ----------
  function coins(deco, W, H, T) {
    var g = 0 + 4, gx = 4, dx = (W - 1) * T - 2, y = (H - 1) * T - 10;
    var P = {
      caves: [tonneau(gx, y), caisse(dx, y + 4)],
      champignonniere: [champi(gx + 8, y + 24, 7, '#ae3ec9') + champi(gx + 20, y + 26, 5, '#63e6be') + champi(gx + 14, y + 29, 3.5, '#e599f7'), souche(dx, y + 8)],
      riviere: [roseaux(gx + 4, y + 28), roseaux(dx + 6, y + 28) + el(dx + 14, y + 28, 12, 3, '#4dabf7', ' opacity=".3"')],
      glace: [pa('M' + gx + ' ' + (y + 30) + ' L' + (gx + 7) + ' ' + (y + 2) + ' L' + (gx + 13) + ' ' + (y + 30) + ' Z M' + (gx + 11) + ' ' + (y + 30) + ' L' + (gx + 19) + ' ' + (y + 10) + ' L' + (gx + 26) + ' ' + (y + 30) + ' Z', '#a5d8ff', ct(1.2)),
        el(dx + 14, y + 26, 16, 7, '#f1f3f5', ct(1.1)) + el(dx + 8, y + 22, 8, 5, '#fff', ct(1))],
      catacombes: [crane(gx + 8, y + 25, 5) + crane(gx + 19, y + 25, 5) + crane(gx + 13.5, y + 17, 5), urne(dx + 4, y + 4)],
      bibliotheque: [livres(gx, y + 8), livres(dx, y + 12) + re(dx + 9, y + 2, 3.5, 10, '#fff9db', ct(0.7)) + flamme(dx + 10.7, y + 2, 7, '#ff922b', '#ffe066')],
      tripot: [tonneau(gx, y), caisse(dx, y + 4) + [6, 12, 18].map(k => re(dx + k, y - 2, 3.5, 9, '#2b8a3e', ct(0.7) + ' rx="1"')).join('')],
      forteresse: [ratelier(gx, y), bouclier(dx + 6, y + 4)],
      forges: [pilier('forges', gx - 2, y + 2), el(dx + 14, y + 27, 13, 5, '#212529', ct(1.1)) + el(dx + 10, y + 24, 6, 3.4, '#343a40') + el(dx + 18, y + 23, 5, 3, '#343a40') + '<circle cx="' + (dx + 14) + '" cy="' + (y + 25) + '" r="2" fill="#ff6b00" class="scintille"/>'],
      horloge: [roue(gx + 14, y + 18, 11, '#c9a227'), sablier(dx + 6, y + 4)]
    }[deco];
    return P ? P.join('') : '';
  }
  function caisse(x, y) { return re(x, y, 26, 22, '#a0703f', ct(1.3) + ' rx="1.5"') + tr('M' + x + ' ' + y + ' L' + (x + 26) + ' ' + (y + 22) + ' M' + (x + 26) + ' ' + y + ' L' + x + ' ' + (y + 22), '#6d4a26', 1.6); }
  function souche(x, y) { return pa('M' + (x + 2) + ' ' + (y + 22) + ' L' + (x + 4) + ' ' + (y + 4) + ' H' + (x + 22) + ' L' + (x + 24) + ' ' + (y + 22) + ' Z', '#7a4a1f', ct(1.3)) + el(x + 13, y + 4, 9, 3, '#c9a66b', ct(1)) + champi(x + 21, y + 22, 3.4, '#da77f2'); }
  function roseaux(x, y) { return [0, 5, 10, 15].map(k => tr('M' + (x + k) + ' ' + y + ' Q' + (x + k - 2) + ' ' + (y - 14) + ' ' + (x + k + 1) + ' ' + (y - 24 + k % 2 * 5), '#5c940d', 2) + el(x + k + 1, y - 20 + k % 2 * 5, 1.8, 4, '#7a4a1f')).join(''); }
  function urne(x, y) { return pa('M' + (x + 6) + ' ' + y + ' H' + (x + 18) + ' L' + (x + 16) + ' ' + (y + 5) + ' Q' + (x + 26) + ' ' + (y + 12) + ' ' + (x + 18) + ' ' + (y + 24) + ' H' + (x + 6) + ' Q' + (x - 2) + ' ' + (y + 12) + ' ' + (x + 8) + ' ' + (y + 5) + ' Z', '#8e8e9a', ct(1.2)) + tr('M' + (x + 3) + ' ' + (y + 12) + ' H' + (x + 21), '#5f5f6b', 1.5); }
  function livres(x, y) { return [['#5f3dc4', 0], ['#c92a2a', 6], ['#1864ab', 12]].map(q => re(x + 2 + (q[1] % 4), y + 14 - q[1], 22, 6, q[0], ct(1) + ' rx="1"')).join(''); }
  function ratelier(x, y) { return re(x, y + 6, 26, 4, '#7a4a1f', ct(1)) + re(x, y + 24, 26, 4, '#7a4a1f', ct(1)) + [5, 13, 21].map(k => tr('M' + (x + k) + ' ' + (y + 28) + ' V' + (y - 4), '#adb5bd', 2) + pa('M' + (x + k - 2.5) + ' ' + (y - 2) + ' L' + (x + k) + ' ' + (y - 8) + ' L' + (x + k + 2.5) + ' ' + (y - 2) + ' Z', '#dee2e6', ct(0.7))).join(''); }
  function bouclier(x, y) { return pa('M' + x + ' ' + y + ' H' + (x + 20) + ' V' + (y + 10) + ' Q' + (x + 20) + ' ' + (y + 20) + ' ' + (x + 10) + ' ' + (y + 25) + ' Q' + x + ' ' + (y + 20) + ' ' + x + ' ' + (y + 10) + ' Z', '#a61e1e', ct(1.3)) + tr('M' + (x + 10) + ' ' + (y + 2) + ' V' + (y + 22) + ' M' + (x + 2) + ' ' + (y + 9) + ' H' + (x + 18), '#fab005', 2.2); }
  function sablier(x, y) { return re(x, y, 20, 3, '#7a4a1f', ct(1)) + re(x, y + 23, 20, 3, '#7a4a1f', ct(1)) + pa('M' + (x + 3) + ' ' + (y + 3) + ' H' + (x + 17) + ' L' + (x + 11) + ' ' + (y + 13) + ' L' + (x + 17) + ' ' + (y + 23) + ' H' + (x + 3) + ' L' + (x + 9) + ' ' + (y + 13) + ' Z', '#e7f5ff', ct(1) + ' opacity=".9"') + pa('M' + (x + 5) + ' ' + (y + 23) + ' L' + (x + 10) + ' ' + (y + 17) + ' L' + (x + 15) + ' ' + (y + 23) + ' Z', '#fab005'); }

  // ---------- Tapis au centre (Bibliothèque, Forteresse, Tripot) : sous tout le reste ----------
  function tapis(deco, W, H, T) {
    var c = { bibliotheque: ['#7a1f2b', '#c9a227'], forteresse: ['#8b1e1e', '#fab005'], tripot: ['#2b6a3e', '#c9a227'] }[deco];
    if (!c) return '';
    var x = 2 * T + 6, y = 3 * T + 6, w = (W - 4) * T - 12, h = 3 * T - 12;
    return re(x, y, w, h, c[0], ' rx="4" opacity=".85"') + re(x + 5, y + 5, w - 10, h - 10, 'none', ' stroke="' + c[1] + '" stroke-width="1.6" rx="3" opacity=".8"') +
      pa('M' + (x + w / 2) + ' ' + (y + 14) + ' L' + (x + w / 2 + 16) + ' ' + (y + h / 2) + ' L' + (x + w / 2) + ' ' + (y + h - 14) + ' L' + (x + w / 2 - 16) + ' ' + (y + h / 2) + ' Z', 'none', ' stroke="' + c[1] + '" stroke-width="1.4" opacity=".7"');
  }

  return { sol: sol, mur: mur, lumiere: lumiere, lueur: lueur, pilier: pilier, rocher: rocher, ronces: ronces, trou: trou, coins: coins, tapis: tapis, GROTTES: GROTTES };
})();
if (typeof module !== 'undefined') module.exports = DJP;
