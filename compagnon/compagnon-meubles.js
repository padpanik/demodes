// ================== MON COMPAGNON : KIT DE MEUBLES ET PIÈCE ISOMÉTRIQUE (CP.MEUBLES) ==================
// Maquette de la refonte de la maison (étape 1) : la pièce en vue isométrique, dans le trait du Donjon
// (contour sombre, formes arrondies, ombres en aplat ; pas de dégradé, pas de pixel art).
// Tout se calcule d'après la taille de la pièce (piece.l × piece.p cases) : rien n'est écrit en dur pour 6 × 6.
// Les objets sont placés en cases (i, j) et ont deux orientations (o = 0, ou o = 1 = le miroir) ;
// les objets marqués « quatre » (les sièges) pivotent sur quatre côtés : o = 2 et 3 les montrent de dos.
// La « caméra » est le viewBox du SVG : zoomer ou se déplacer ne change que lui.
//
// Repère : origine (0, 0) au coin du fond ; i va vers la droite et l'avant, j vers la gauche et l'avant, z vers le haut.
// Mur droit = plan j = 0 (le long de i) ; mur gauche = plan i = 0 (le long de j).
// Objet au sol : (i, j) = coin du fond de son emprise ; o = 1 échange la largeur et la profondeur (miroir) ;
// o = 2 = o = 0 tourné d'un demi-tour, o = 3 = o = 1 tourné d'un demi-tour (l'objet regarde vers le fond de la pièce).
// Objet au mur : o = 0 sur le mur droit (i = position le long du mur), o = 1 sur le mur gauche (j = position) ; z = hauteur du bas.
// Objet au plafond : (i, j) comme au sol.

var CPM = (function () {
  var TW = 32, TH = 16, ZU = 34;        // demi-largeur et demi-hauteur d'une case à l'écran, hauteur d'une unité verticale
  var O = '#2b1d14', EP = 1.5;           // contour (comme le Donjon) et son épaisseur
  var U = 40;                            // dessins à plat (murs, sol, faces) : 40 unités locales par case
  var HAUTEUR = 2.6;                     // hauteur des murs (en cases)
  var CIEL = 2.85;                       // dehors : hauteur du ciel au-dessus de la haie
  var BORD = 10;                         // épaisseur du plancher vu de face (px)
  var BOIS = '#a8693a', BOIS_C = '#c98d55', BOIS_S = '#6b4423';   // changées le temps d'un dessin quand l'objet a une teinte de bois (t2, 5.77)

  // ---------- Couleurs ----------
  function hex(c) { c = c.replace('#', ''); return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; }
  function nuance(c, f) {
    var r = hex(c), cible = f > 0 ? 255 : 0, k = Math.abs(f);
    var res = '#' + r.map(function (v) { var n = Math.round(v + (cible - v) * k); return (n < 16 ? '0' : '') + n.toString(16); }).join('');
    if (SUIVI && SUIVI[String(c).toLowerCase()]) SUIVI[res] = SUIVI[String(c).toLowerCase()];   // nuance d'une teinte brillante : brillante aussi
    return res;
  }
  // Nuancier commun : des teintes choisies pour aller ensemble (murs, sols, meubles), rangées par couleur.
  // 4.50 : douze teintes de plus (demande d'une joueuse : plus de choix de couleurs).
  var NUANCIER = [
    { id: 'blanc', nom: 'Blanc cassé', c: '#f6f1e7' }, { id: 'creme', nom: 'Crème', c: '#efe2c8' }, { id: 'sable', nom: 'Sable', c: '#d9bb8c' },
    { id: 'citron', nom: 'Citron', c: '#ecd26a' }, { id: 'moutarde', nom: 'Moutarde', c: '#d8a73a' }, { id: 'miel', nom: 'Miel', c: '#c08a52' },
    { id: 'peche', nom: 'Pêche', c: '#eeb08c' }, { id: 'terracotta', nom: 'Terracotta', c: '#c9733f' }, { id: 'corail', nom: 'Corail', c: '#de7a6a' },
    { id: 'brique', nom: 'Brique', c: '#a8483a' }, { id: 'rose', nom: 'Rose poudré', c: '#e3b3b8' }, { id: 'framboise', nom: 'Framboise', c: '#b84a6a' },
    { id: 'prune', nom: 'Prune', c: '#7d4a6b' }, { id: 'lavande', nom: 'Lavande', c: '#a99ac8' }, { id: 'ciel', nom: 'Bleu ciel', c: '#a7c8de' },
    { id: 'ardoise', nom: 'Bleu gris', c: '#7f9bb0' }, { id: 'nuit', nom: 'Bleu nuit', c: '#3d5378' }, { id: 'canard', nom: 'Bleu canard', c: '#3f7b80' },
    { id: 'menthe', nom: 'Menthe', c: '#a9d3bd' }, { id: 'sauge', nom: 'Sauge', c: '#8faa86' },
    { id: 'foret', nom: 'Forêt', c: '#4f6e4a' }, { id: 'gris', nom: 'Gris perle', c: '#b5b0a8' }, { id: 'anthracite', nom: 'Anthracite', c: '#4a4846' },
    { id: 'chocolat', nom: 'Chocolat', c: '#6b4a35' },
    // 4.93 : douze teintes mates de plus (demande de l'utilisateur), mises après les autres
    { id: 'abricot', nom: 'Abricot', c: '#f2a65a' }, { id: 'orange', nom: 'Orange', c: '#e07b2e' }, { id: 'rouge', nom: 'Rouge', c: '#c8372d' },
    { id: 'bordeaux', nom: 'Bordeaux', c: '#7a2a35' }, { id: 'fuchsia', nom: 'Fuchsia', c: '#cf4f8e' }, { id: 'violet', nom: 'Violet', c: '#5e4a8a' },
    { id: 'bleuroi', nom: 'Bleu roi', c: '#3a62b5' }, { id: 'turquoise', nom: 'Turquoise', c: '#4fb3b0' }, { id: 'pistache', nom: 'Pistache', c: '#b9cc7a' },
    { id: 'olive', nom: 'Olive', c: '#8a8a3e' }, { id: 'taupe', nom: 'Taupe', c: '#8c7b6b' }, { id: 'noir', nom: 'Noir', c: '#2e2b2a' },
    // 4.93 : teintes brillantes (b : 'metal' ou 'laque') : reflets en bandes obliques sur les parties teintes (voir reflets)
    { id: 'or', nom: 'Or', c: '#d6a92c', b: 'metal' }, { id: 'argent', nom: 'Argent', c: '#b8c0c7', b: 'metal' }, { id: 'cuivre', nom: 'Cuivre', c: '#c46c3c', b: 'metal' },
    { id: 'bronze', nom: 'Bronze', c: '#9a6a32', b: 'metal' }, { id: 'orrose', nom: 'Or rose', c: '#d9998a', b: 'metal' }, { id: 'nacre', nom: 'Nacre', c: '#e3dbe4', b: 'laque' },
    { id: 'laquerouge', nom: 'Laque rouge', c: '#b3212c', b: 'laque' }, { id: 'laquenoire', nom: 'Laque noire', c: '#2a2629', b: 'laque' }, { id: 'emeraude', nom: 'Émeraude', c: '#1f8a5b', b: 'laque' },
    { id: 'saphir', nom: 'Saphir', c: '#2a5fae', b: 'laque' }, { id: 'amethyste', nom: 'Améthyste', c: '#7b4bb0', b: 'laque' }, { id: 'lagon', nom: 'Lagon', c: '#22a3a0', b: 'laque' }
  ];
  var TEINTES = {}, BRILLANTES = {}; NUANCIER.forEach(function (t) { TEINTES[t.id] = t.c; if (t.b) BRILLANTES[t.c] = t.b; });
  var NUANCIER_MAT = NUANCIER.filter(function (t) { return !t.b; });
  function teinte(t) { return TEINTES[t] || t || '#c08a52'; }
  function estBrillant(t) { return !!(t && BRILLANTES[teinte(t)]); }
  // ---------- Reflets des teintes brillantes (4.93) ----------
  // Pendant un dessin, SUIVI garde les couleurs tirées d'une teinte brillante (la teinte et toutes ses nuances) ;
  // ensuite, chaque fill="<couleur suivie>" devient un motif à bandes claires obliques, posé dans le repère de la scène
  // (les reflets vont dans le même sens sur tous les objets). Le reste de l'objet (bois, autre couleur) reste mat.
  var SUIVI = null;
  function motifReflet(c, genre) {
    var s = '<pattern id="rf-' + c.slice(1) + '" width="38" height="38" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="38" height="38" fill="' + c + '"/>' +
      '<rect x="5" width="6" height="38" fill="' + nuance(c, 0.42) + '"/><rect x="14" width="1.8" height="38" fill="' + nuance(c, 0.62) + '"/>';
    if (genre === 'metal') s += '<rect x="22" width="9" height="38" fill="' + nuance(c, -0.16) + '"/>';
    return s + '</pattern>';
  }
  function reflets(teintes, dessin) {
    var br = (teintes || []).filter(estBrillant);
    if (!br.length) return dessin();
    var avant = SUIVI, vus = Object.assign({}, avant || {}), s;
    br.forEach(function (t) { vus[teinte(t).toLowerCase()] = BRILLANTES[teinte(t)]; });
    SUIVI = vus;
    try { s = dessin(); } finally { SUIVI = avant; }
    if (avant) { Object.assign(avant, vus); return s; }   // dessin imbriqué : le dessin englobant pose les reflets
    function poser(x) {
      var defs = {};
      var r = x.replace(/fill="(#[0-9a-fA-F]{6})"/g, function (m, c) {
        c = c.toLowerCase(); if (!vus[c]) return m;
        defs[c] = defs[c] || motifReflet(c, vus[c]);
        return 'fill="url(#rf-' + c.slice(1) + ')"';
      });
      var d = Object.keys(defs).map(function (c) { return defs[c]; }).join('');
      return (d ? '<defs>' + d + '</defs>' : '') + r;
    }
    if (Array.isArray(s)) return s.map(function (e) { if (e && typeof e.s === 'string') e.s = poser(e.s); return e; });
    return poser(s);
  }
  // Murs et sol brillants (dessinés par motifs) : un voile de reflets clairs par-dessus, dans le repère à plat de la face
  function lustre(id) {
    return '<pattern id="' + id + '" width="64" height="64" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">' +
      '<rect x="8" width="11" height="64" fill="#fff" opacity="0.26"/><rect x="24" width="2.5" height="64" fill="#fff" opacity="0.38"/></pattern>';
  }

  // ---------- Projection et calcul inverse ----------
  function proj(i, j, z) { return [(i - j) * TW, (i + j) * TH - (z || 0) * ZU]; }
  // Point de l'écran (coordonnées du SVG) → position au sol, en cases (non arrondie)
  function versSol(x, y) { return { i: (x / TW + y / TH) / 2, j: (y / TH - x / TW) / 2 }; }
  // Point de l'écran → position sur un mur (o = 0 : mur droit, o = 1 : mur gauche) : { k (le long du mur), z }
  function versMur(x, y, o) {
    if (o) { var j = -x / TW; return { k: j, z: (j * TH - y) / ZU }; }
    var i = x / TW; return { k: i, z: (i * TH - y) / ZU };
  }

  // ---------- Petits outils de dessin ----------
  function n1(v) { return Math.round(v * 10) / 10; }
  function pt(p) { return n1(p[0]) + ' ' + n1(p[1]); }
  // Polygone aux coins arrondis (r en px)
  function chemin(ps, r) {
    if (!r) return 'M' + ps.map(pt).join(' L') + 'Z';
    var n = ps.length, d = '';
    for (var k = 0; k < n; k++) {
      var a = ps[(k + n - 1) % n], b = ps[k], c = ps[(k + 1) % n];
      var la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
      var ra = Math.min(r, la / 2) / (la || 1), rc = Math.min(r, lc / 2) / (lc || 1);
      var p1 = [b[0] + (a[0] - b[0]) * ra, b[1] + (a[1] - b[1]) * ra], p2 = [b[0] + (c[0] - b[0]) * rc, b[1] + (c[1] - b[1]) * rc];
      d += (k ? ' L' : 'M') + pt(p1) + ' Q' + pt(b) + ' ' + pt(p2);
    }
    return d + 'Z';
  }
  function poly(ps, fill, r, ep, extra) {
    return '<path d="' + chemin(ps, r) + '" fill="' + fill + '" stroke="' + O + '" stroke-width="' + (ep == null ? EP : ep) + '" stroke-linejoin="round"' + (extra || '') + '/>';
  }
  function ligne(ps, coul, ep, extra) {
    return '<path d="M' + ps.map(pt).join(' L') + '" fill="none" stroke="' + (coul || O) + '" stroke-width="' + (ep || 1.2) + '" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '/>';
  }
  function matrice(o, ax, ay) {
    return 'matrix(' + [n1((ax[0] - o[0]) / U * 1000) / 1000, n1((ax[1] - o[1]) / U * 1000) / 1000, n1((ay[0] - o[0]) / U * 1000) / 1000, n1((ay[1] - o[1]) / U * 1000) / 1000, n1(o[0]), n1(o[1])].join(' ') + ')';
  }

  // Contexte de dessin d'un objet : P(u, v, z) en coordonnées propres de l'objet (u le long de sa largeur, v de sa profondeur)
  // o = 2 ou 3 (objet vu de dos) : il faut sa largeur w et sa profondeur d ; les faces visibles sont alors celles du côté
  // u = 0 et v = 0, et les morceaux du dessin sont remis dans l'ordre de profondeur (tri, voir morceau et trier).
  function contexte(i, j, o, z, H, env, w, d) {
    o = o || 0; var W = w || 1, D = d || 1;
    return {
      o: o, inv: o >= 2, tri: o >= 2, z: z || 0, H: H || HAUTEUR, env: env || {},
      P: function (u, v, h) {
        if (o === 1) return proj(i + v, j + u, h);
        if (o === 2) return proj(i + W - u, j + D - v, h);
        if (o === 3) return proj(i + D - v, j + W - u, h);
        return proj(i + u, j + v, h);
      },
      // Couleur d'une face selon sa direction dans la pièce : face « u » ou « v » (celle qu'on voit)
      faceU: function (c) { return o % 2 ? nuance(c, -0.2) : c; },
      faceV: function (c) { return o % 2 ? c : nuance(c, -0.2); }
    };
  }
  // Un morceau du dessin, avec la boîte (u0, v0, z0, u1, v1, z1) qu'il occupe : sert à le remettre à sa place quand l'objet est vu de dos
  function morceau(k, b, s) { return k.tri ? '\u0001' + b.map(function (x) { return Math.round(x * 1000) / 1000; }).join(',') + '\u0002' + s + '\u0003' : s; }
  // Ordre de profondeur des morceaux d'un objet vu de dos (de face, l'ordre écrit dans le dessin est déjà le bon).
  // Vu de dos, le fond de l'objet est du côté des u et des v grands : on dessine d'abord ce qui est loin et ce qui est bas.
  // Ce qui n'est pas dans un morceau reste collé au morceau d'avant (l'ombre au sol, écrite en premier, reste dessous).
  function trier(s) {
    if (s.indexOf('\u0001') < 0) return s;
    var tete = '', l = [], re = /\u0001([^\u0002]*)\u0002([\s\S]*?)\u0003/g, m, fin = 0;
    while ((m = re.exec(s))) {
      var avant = s.slice(fin, m.index);
      if (l.length) l[l.length - 1].s += avant; else tete += avant;
      l.push({ b: m[1].split(',').map(Number), s: m[2] });
      fin = re.lastIndex;
    }
    if (l.length) l[l.length - 1].s += s.slice(fin); else tete += s.slice(fin);
    var e = 0.002;
    function avantB(a, b) { a = a.b; b = b.b; return a[0] >= b[3] - e || a[1] >= b[4] - e || a[5] <= b[2] + e; }   // a se dessine avant b
    function doit(a, b) { return avantB(a, b) && !avantB(b, a); }
    var sortie = tete;
    while (l.length) {
      var k = 0;
      for (var x = 0; x < l.length; x++) {
        if (!l.some(function (y, n) { return n !== x && doit(y, l[x]); })) { k = x; break; }
      }
      sortie += l.splice(k, 1)[0].s;
    }
    return sortie;
  }
  // Repère à plat sur une face : origine (u, v, z), axe x et axe y (vecteurs d'une case), en unités locales (40 par case)
  // Vu de dos (k.inv), un dessin posé sur une face tournée vers le fond (tiroirs, livres, ornement…) est caché : scale(0).
  function plan(k, o3, ax3, ay3) {
    var o = k.P(o3[0], o3[1], o3[2]), a = k.P(o3[0] + ax3[0], o3[1] + ax3[1], o3[2] + ax3[2]), b = k.P(o3[0] + ay3[0], o3[1] + ay3[1], o3[2] + ay3[2]);
    if (k.inv && ((a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])) * (k.o % 2 ? -1 : 1) < 0) return 'scale(0)';
    return matrice(o, a, b);
  }
  // Pavé aux coins adoucis : dessus clair, deux faces visibles
  // (vu de dos, les faces visibles sont celles du côté u et du côté v, pas u + du et v + dv)
  function boite(k, u, v, z, du, dv, dz, c, r) {
    var P = k.P, rr = r == null ? 1.6 : r, fu = k.inv ? u : u + du, fv = k.inv ? v : v + dv;
    return morceau(k, [u, v, z, u + du, v + dv, z + dz],
      poly([P(fu, v, z), P(fu, v + dv, z), P(fu, v + dv, z + dz), P(fu, v, z + dz)], k.faceU(c), rr) +
      poly([P(u, fv, z), P(u + du, fv, z), P(u + du, fv, z + dz), P(u, fv, z + dz)], k.faceV(c), rr) +
      poly([P(u, v, z + dz), P(u + du, v, z + dz), P(u + du, v + dv, z + dz), P(u, v + dv, z + dz)], nuance(c, 0.16), rr));
  }
  // Coussin : un pavé très arrondi, avec une couture
  function coussin(k, u, v, z, du, dv, dz, c) {
    var P = k.P, tri = k.tri; k.tri = false;
    var s = boite(k, u, v, z, du, dv, dz, c, 4.5) +
      ligne([P(u + 0.12, v + dv * 0.5, z + dz), P(u + du - 0.12, v + dv * 0.5, z + dz)], nuance(c, -0.18), 1, ' opacity="0.6"');
    k.tri = tri;
    return morceau(k, [u, v, z, u + du, v + dv, z + dz], s);
  }
  // Cylindre (r en cases) ; r2 = rayon du haut (tronc de cône) ; dessus visible
  function cylindre(k, u, v, z, r, h, c, r2, dessus) {
    var b = k.P(u, v, z), t = k.P(u, v, z + h), rh = r2 == null ? r : r2;
    var rx = r * TW * 1.414, ry = r * TH * 1.414, rx2 = rh * TW * 1.414, ry2 = rh * TH * 1.414;
    var cote = '<path d="M' + n1(t[0] - rx2) + ' ' + n1(t[1]) + ' L' + n1(b[0] - rx) + ' ' + n1(b[1]) + ' A' + n1(rx) + ' ' + n1(ry) + ' 0 0 0 ' + n1(b[0] + rx) + ' ' + n1(b[1]) +
      ' L' + n1(t[0] + rx2) + ' ' + n1(t[1]) + ' Z" fill="' + c + '" stroke="' + O + '" stroke-width="' + EP + '" stroke-linejoin="round"/>';
    // ombre en aplat sur la moitié droite
    var ombre = '<path d="M' + n1(t[0] + rx2 * 0.35) + ' ' + n1(t[1] + ry2 * 0.94) + ' L' + n1(b[0] + rx * 0.35) + ' ' + n1(b[1] + ry * 0.94) + ' A' + n1(rx) + ' ' + n1(ry) + ' 0 0 0 ' + n1(b[0] + rx) + ' ' + n1(b[1]) +
      ' L' + n1(t[0] + rx2) + ' ' + n1(t[1]) + ' Z" fill="#000" opacity="0.16"/>';
    var haut = dessus === false ? '' : '<ellipse cx="' + n1(t[0]) + '" cy="' + n1(t[1]) + '" rx="' + n1(rx2) + '" ry="' + n1(ry2) + '" fill="' + nuance(c, 0.18) + '" stroke="' + O + '" stroke-width="' + EP + '"/>';
    return cote + ombre + haut;
  }
  function ombreSol(k, u, v, du, dv) {
    var P = k.P, m = 0.06;
    return '<path d="' + chemin([P(u - m, v - m, 0), P(u + du + m, v - m, 0), P(u + du + m, v + dv + m, 0), P(u - m, v + dv + m, 0)], 6) + '" fill="#000" opacity="0.18"/>';
  }

  // ---------- Vues de la fenêtre (dessinées dans la vitre : x 8,5 à 31,5, y 7,5 à 42,5) ----------
  // lieux : écrans de la Vallée qui la débloquent (vide = toujours là)
  var VUES = [
    { id: 'pre', nom: 'Le pré', lieux: [] },
    { id: 'village', nom: 'Le village', lieux: [] },
    { id: 'foret', nom: 'La forêt', lieux: ['sapins', 'chene', 'bosquet', 'clairiere'] },
    { id: 'ruisseau', nom: 'Le ruisseau', lieux: ['ruisseau'] },
    { id: 'marais', nom: 'Le marais', lieux: ['marais1', 'marais2', 'marais3'] },
    { id: 'montagne', nom: 'La montagne', lieux: ['montagne1', 'montagne2', 'montagne3'] },
    { id: 'terres', nom: 'Les Terres', lieux: ['t-'] }
  ];
  function vueOuverte(v, vus) {
    if (!v.lieux.length) return true;
    return (vus || []).some(function (id) { return v.lieux.some(function (l) { return l === 't-' ? String(id).indexOf('t-') === 0 : id === l; }); });
  }
  function vueFenetre(vue, nuit, meteo) {
    var ciel = { pre: '#9fd0ee', village: '#a9d6f0', foret: '#a7d3e6', ruisseau: '#9fd0ee', marais: '#c4d8cc', montagne: '#8fc4ea', terres: '#cdbfe0' }[vue] || '#9fd0ee';
    var s = '<rect x="8.5" y="7.5" width="23" height="35" fill="' + (nuit ? '#1c2547' : ciel) + '"/>';
    if (!nuit) s += '<path d="M12 15 q2 -3 5 -1 q3 -2 4 1 q2 0 1 2 h-10 q-1 -2 0 -2z" fill="#fff" opacity="0.9"/>';
    if (vue === 'village') {
      s += '<path d="M8.5 34 H31.5 V42.5 H8.5Z" fill="#8bc47a"/>';
      s += '<rect x="10.5" y="27" width="8" height="8" fill="#efe2c8" stroke="' + O + '" stroke-width="0.7"/><path d="M9.5 27.5 L14.5 22 L19.5 27.5Z" fill="#b5462f" stroke="' + O + '" stroke-width="0.7"/>';
      s += '<rect x="21" y="29" width="8" height="6" fill="#e6d3b0" stroke="' + O + '" stroke-width="0.7"/><path d="M20 29.5 L25 24.5 L30 29.5Z" fill="#7a4b3a" stroke="' + O + '" stroke-width="0.7"/>';
      s += '<rect x="13.3" y="29.5" width="2.4" height="2.4" fill="' + (nuit ? '#ffd43b' : '#5c7a96') + '"/><rect x="24" y="30.5" width="2" height="2" fill="' + (nuit ? '#ffd43b' : '#5c7a96') + '"/>';
      s += '<path d="M8.5 38 Q20 35 31.5 38 V42.5 H8.5Z" fill="#6aa35c"/>';
    } else if (vue === 'foret') {
      s += '<path d="M8.5 32 H31.5 V42.5 H8.5Z" fill="#4f7a3f"/>';
      [[11, 20, 7], [17, 17, 8], [23, 21, 7], [29, 18, 8], [14, 26, 6], [26, 27, 6]].forEach(function (a) {
        s += '<path d="M' + a[0] + ' ' + a[1] + ' L' + (a[0] + a[2] / 2) + ' ' + (a[1] + a[2] * 1.8) + ' H' + (a[0] - a[2] / 2) + 'Z" fill="' + (a[1] > 24 ? '#2f5a2c' : '#3f6b3a') + '" stroke="' + O + '" stroke-width="0.5"/>';
      });
    } else if (vue === 'ruisseau') {
      s += '<path d="M8.5 29 Q20 26 31.5 29 V42.5 H8.5Z" fill="#8bc47a"/><path d="M8.5 34 Q16 32 22 35 Q27 37 31.5 35 V40 Q24 42 18 39 Q13 37 8.5 39Z" fill="#5aa0d0" stroke="' + O + '" stroke-width="0.5"/>';
      s += '<path d="M12 36 h4 M20 37.5 h5" stroke="#d6efff" stroke-width="0.8"/><circle cx="27" cy="31" r="1.2" fill="#e8590c"/>';
    } else if (vue === 'marais') {
      s += '<path d="M8.5 30 H31.5 V42.5 H8.5Z" fill="#6f8f7a"/><path d="M8.5 30 Q20 28 31.5 30" stroke="#9fb8a6" stroke-width="1" fill="none"/>';
      s += '<path d="M24 31 Q24 20 28 18 Q33 19 31.5 31Z" fill="#5f7d4e" stroke="' + O + '" stroke-width="0.5"/><path d="M26 22 q-1 6 0 9 M29 21 q1 5 0 9" stroke="#4a6340" stroke-width="0.6" fill="none"/>';
      for (var r = 0; r < 5; r++) s += '<path d="M' + (10 + r * 2.2) + ' 42.5 V' + (33 + (r % 2) * 2) + '" stroke="#4a6340" stroke-width="0.7"/><ellipse cx="' + (10 + r * 2.2) + '" cy="' + (33 + (r % 2) * 2) + '" rx="0.6" ry="1.4" fill="#6b4a35"/>';
      s += '<rect x="8.5" y="26" width="23" height="4" fill="#fff" opacity="' + (nuit ? 0.12 : 0.3) + '"/>';
    } else if (vue === 'montagne') {
      s += '<path d="M8.5 32 L15 18 L19 24 L24 14 L31.5 28 V42.5 H8.5Z" fill="#8a94a6" stroke="' + O + '" stroke-width="0.6"/>';
      s += '<path d="M13.2 21.8 L15 18 L16.8 21.8 L15.5 21 L14.5 22.2Z M21.6 18.8 L24 14 L26.6 19 L25 18.2 L23.4 19.4Z" fill="#fff"/>';
      s += '<path d="M8.5 36 Q20 32 31.5 35 V42.5 H8.5Z" fill="#7cb46a"/>';
    } else if (vue === 'terres') {
      s += '<path d="M8.5 30 Q14 24 20 28 Q26 23 31.5 27 V42.5 H8.5Z" fill="#8b7fa6"/><path d="M8.5 36 Q18 31 31.5 35 V42.5 H8.5Z" fill="#6f6590"/>';
      s += '<rect x="8.5" y="29" width="23" height="2.5" fill="#fff" opacity="0.35"/><rect x="8.5" y="35" width="23" height="2" fill="#fff" opacity="0.25"/>';
    } else {
      s += '<path d="M8.5 33 Q16 27 22 31 Q27 28 31.5 30 V42.5 H8.5Z" fill="#8bc47a"/><path d="M8.5 38 Q20 33 31.5 37 V42.5 H8.5Z" fill="#6aa35c"/>';
      s += '<circle cx="13" cy="39" r="0.8" fill="#ffd43b"/><circle cx="18" cy="40.5" r="0.8" fill="#fff"/><circle cx="25" cy="39.5" r="0.8" fill="#e8590c"/>';
    }
    if (nuit) {
      s += '<rect x="8.5" y="7.5" width="23" height="35" fill="#0d1330" opacity="0.45"/>';
      if (vue === 'village') s += '<rect x="13.3" y="29.5" width="2.4" height="2.4" fill="#ffd43b"/><rect x="24" y="30.5" width="2" height="2" fill="#ffd43b"/>';
      s += '<circle cx="26" cy="12" r="2.4" fill="#fff3bf"/><circle cx="27.2" cy="11.2" r="2" fill="#1c2547"/>';
      [[11, 10], [15, 13], [19, 9], [22, 15], [13, 17]].forEach(function (p) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="0.45" fill="#fff"/>'; });
    }
    // Le temps qu'il fait dehors (4.33, Meteo.fenetre) : ciel gris, pluie, neige, brume
    if (meteo) {
      if (meteo.gris > 0.3) s += '<rect x="8.5" y="7.5" width="23" height="18" fill="#6b7785" opacity="' + (meteo.gris * 0.35).toFixed(2) + '"/>';
      if (meteo.sol) s += '<path d="M8.5 36 Q20 33 31.5 36 V42.5 H8.5Z" fill="#f8fbff" opacity="0.95"/>';
      if (meteo.pluie) for (var q = 0; q < 9; q++) { var x = 10 + (q * 2.6) % 21, y = 9 + (q * 7.3) % 26; s += '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + ' l-1 4" stroke="#b8d4ec" stroke-width="0.7" opacity="0.9"/>'; }
      if (meteo.neige) for (var q2 = 0; q2 < 10; q2++) s += '<circle cx="' + (10 + (q2 * 2.3) % 21).toFixed(1) + '" cy="' + (9 + (q2 * 6.7) % 27).toFixed(1) + '" r="0.75" fill="#fff"/>';
      if (meteo.brume) s += '<rect x="8.5" y="7.5" width="23" height="35" fill="#eef2f5" opacity="' + (meteo.brume * 0.55).toFixed(2) + '"/>';
      if (meteo.orage) s += '<path d="M22 9 l-3 6 h3 l-3 6" stroke="#ffe066" stroke-width="0.9" fill="none"/>';
    }
    return s;
  }

  // ---------- Les meubles ----------
  // plan : sol, mur, plafond ; w × d : emprise en cases (orientation 0) ; h : hauteur ; plat : se glisse sous les meubles (tapis)
  // rayon : meubles ou deco (onglets du mode Arranger) ; t : teinte par défaut (nuancier ou couleur) ; z : hauteur du bas (mur)
  // usage : ce que le compagnon y fait (pour plus tard) ; dessin(k, t) en coordonnées propres de l'objet
  var MEUBLES = {
    canape: { nom: 'Canapé', rayon: 'meubles', plan: 'sol', w: 2, d: 1, h: 1.05, t: 'sauge', usage: 'sieste', quatre: true,
      dessin: function (k, t) {
        var s = '', pied = BOIS_S;
        [[0.1, 0.12], [1.78, 0.12], [0.1, 0.78], [1.78, 0.78]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.12, 0.1, 0.14, pied, 1); });
        s += boite(k, 0, 0, 0.14, 2, 1, 0.26, nuance(t, -0.06), 2.5);
        s += boite(k, 0, 0, 0.4, 2, 0.3, 0.62, t, 4);
        s += coussin(k, 0.3, 0.3, 0.6, 0.68, 0.16, 0.34, nuance(t, 0.1));
        s += coussin(k, 1.02, 0.3, 0.6, 0.68, 0.16, 0.34, nuance(t, 0.1));
        s += boite(k, 0, 0.3, 0.4, 0.26, 0.7, 0.34, t, 4);
        s += coussin(k, 0.26, 0.3, 0.4, 0.74, 0.68, 0.18, nuance(t, 0.06));
        s += coussin(k, 1.0, 0.3, 0.4, 0.74, 0.68, 0.18, nuance(t, 0.06));
        s += boite(k, 1.74, 0.3, 0.4, 0.26, 0.7, 0.34, t, 4);
        // un petit coussin de couleur
        var c = k.P(0.5, 0.45, 0.8);
        s += morceau(k, [0.3, 0.46, 0.6, 0.7, 0.56, 1], '<path d="M' + n1(c[0] - 9) + ' ' + n1(c[1] + 6) + ' Q' + n1(c[0] - 11) + ' ' + n1(c[1] - 8) + ' ' + n1(c[0] - 1) + ' ' + n1(c[1] - 11) + ' Q' + n1(c[0] + 9) + ' ' + n1(c[1] - 8) + ' ' + n1(c[0] + 8) + ' ' + n1(c[1] + 4) +
          ' Q' + n1(c[0]) + ' ' + n1(c[1] + 10) + ' ' + n1(c[0] - 9) + ' ' + n1(c[1] + 6) + 'Z" fill="#d8a73a" stroke="' + O + '" stroke-width="' + EP + '"/>');
        return ombreSol(k, 0, 0, 2, 1) + s;
      } },
    fauteuil: { nom: 'Fauteuil', rayon: 'meubles', plan: 'sol', w: 1, d: 1, h: 1.05, t: 'terracotta', usage: 'sieste', quatre: true,
      dessin: function (k, t) {
        var s = '';
        [[0.12, 0.14], [0.78, 0.14], [0.12, 0.78], [0.78, 0.78]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.1, 0.1, 0.14, BOIS_S, 1); });
        s += boite(k, 0.04, 0.04, 0.14, 0.92, 0.92, 0.26, nuance(t, -0.06), 2.5);
        s += boite(k, 0.04, 0.04, 0.4, 0.92, 0.28, 0.64, t, 5);
        s += boite(k, 0.04, 0.32, 0.4, 0.22, 0.64, 0.36, t, 4);
        s += coussin(k, 0.26, 0.32, 0.4, 0.48, 0.62, 0.18, nuance(t, 0.08));
        s += boite(k, 0.74, 0.32, 0.4, 0.22, 0.64, 0.36, t, 4);
        return ombreSol(k, 0.04, 0.04, 0.92, 0.92) + s;
      } },
    tableBasse: { nom: 'Table basse', rayon: 'meubles', plan: 'sol', quatre: true, w: 2, d: 1, h: 0.62, t: 'miel', usage: 'jouer',
      dessin: function (k, t) {
        var s = '', bois = t;
        [[0.14, 0.18], [1.74, 0.18], [0.14, 0.7], [1.74, 0.7]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.12, 0.12, 0.36, nuance(bois, -0.15), 1); });
        s += boite(k, 0.06, 0.1, 0.36, 1.88, 0.8, 0.09, bois, 3);
        if (!k.vide) s += boite(k, 0.3, 0.3, 0.45, 0.42, 0.3, 0.07, '#4f6e9a', 1.5) + boite(k, 0.33, 0.33, 0.52, 0.36, 0.26, 0.06, '#c25b4a', 1.5) +
          cylindre(k, 1.45, 0.52, 0.45, 0.09, 0.15, '#efe2c8') + '<ellipse cx="' + n1(k.P(1.45, 0.52, 0.6)[0]) + '" cy="' + n1(k.P(1.45, 0.52, 0.6)[1]) + '" rx="3.2" ry="1.6" fill="#6b4a35"/>';
        return ombreSol(k, 0.06, 0.1, 1.88, 0.8) + s;
      } },
    tapis: { nom: 'Tapis', rayon: 'deco', plan: 'sol', w: 2, d: 2, h: 0, plat: true, t: 'brique',
      dessin: function (k, t) {
        var c2 = '#efe2c8', s = '<g transform="' + plan(k, [0, 0, 0], [1, 0, 0], [0, 1, 0]) + '">';
        s += '<rect x="4" y="4" width="72" height="72" rx="7" fill="' + t + '" stroke="' + O + '" stroke-width="' + EP * 1.6 + '"/>';
        s += '<rect x="10" y="10" width="60" height="60" rx="4" fill="none" stroke="' + c2 + '" stroke-width="2.4"/>';
        s += '<rect x="15" y="15" width="50" height="50" rx="3" fill="none" stroke="' + nuance(t, -0.25) + '" stroke-width="1.4"/>';
        s += '<path d="M40 22 L58 40 L40 58 L22 40 Z" fill="' + nuance(t, 0.25) + '" stroke="' + c2 + '" stroke-width="2"/>';
        s += '<path d="M40 31 L49 40 L40 49 L31 40 Z" fill="#d8a73a" stroke="' + nuance(t, -0.25) + '" stroke-width="1.2"/>';
        [[22, 22], [58, 22], [22, 58], [58, 58]].forEach(function (p) { s += '<path d="M' + p[0] + ' ' + (p[1] - 4) + ' l4 4 l-4 4 l-4 -4 Z" fill="' + c2 + '"/>'; });
        for (var x = 9; x <= 71; x += 4) s += '<path d="M' + x + ' 4 v-3 M' + x + ' 76 v3" stroke="' + c2 + '" stroke-width="1.2"/>';
        return s + '</g>';
      } },
    bibliotheque: { nom: 'Bibliothèque', rayon: 'meubles', plan: 'sol', quatre: true, w: 2, d: 1, h: 2.1, t: 'chocolat', usage: 'lire',
      dessin: function (k, t) {
        var s = ombreSol(k, 0, 0, 2, 0.55) + boite(k, 0, 0, 0, 2, 0.55, 2.1, t, 2);
        s += '<g transform="' + plan(k, [0, 0.55, 2.1], [1, 0, 0], [0, 0, -1]) + '">';
        var rangs = [[6, 26], [36, 26], [66, 14]], couleurs = ['#a8483a', '#3d5378', '#d8a73a', '#4f6e4a', '#7d4a6b', '#c9733f', '#efe2c8', '#7f9bb0'], n = 0;
        [[5, 37], [43, 75]].forEach(function (col) {
          rangs.forEach(function (r) {
            s += '<rect x="' + col[0] + '" y="' + r[0] + '" width="' + (col[1] - col[0]) + '" height="' + r[1] + '" fill="' + nuance(t, -0.45) + '" stroke="' + O + '" stroke-width="1.2"/>';
            if (r[1] < 20) {   // rangée basse : un pot et une boîte
              s += '<rect x="' + (col[0] + 4) + '" y="' + (r[0] + 4) + '" width="12" height="' + (r[1] - 4) + '" rx="2" fill="#c9733f" stroke="' + O + '" stroke-width="1"/>';
              s += '<rect x="' + (col[0] + 19) + '" y="' + (r[0] + 6) + '" width="11" height="' + (r[1] - 6) + '" rx="1.5" fill="#efe2c8" stroke="' + O + '" stroke-width="1"/>';
              return;
            }
            var x = col[0] + 1.5;
            while (x < col[1] - 4) {
              var l = 3 + (n * 7 % 4), hh = r[1] - 3 - (n * 5 % 6), c = couleurs[n % couleurs.length]; n++;
              if (x + l > col[1] - 1) break;
              if (n % 7 === 3) {   // un livre penché
                s += '<rect x="' + n1(x + 2) + '" y="' + n1(r[0] + r[1] - hh) + '" width="' + l + '" height="' + hh + '" fill="' + c + '" stroke="' + O + '" stroke-width="0.9" transform="rotate(14 ' + n1(x + 2) + ' ' + (r[0] + r[1]) + ')"/>';
                x += l + 6; continue;
              }
              s += '<rect x="' + n1(x) + '" y="' + n1(r[0] + r[1] - hh) + '" width="' + l + '" height="' + hh + '" fill="' + c + '" stroke="' + O + '" stroke-width="0.9"/>';
              s += '<path d="M' + n1(x + 0.6) + ' ' + n1(r[0] + r[1] - hh + 3) + ' h' + (l - 1.2) + '" stroke="#fff" stroke-opacity="0.45" stroke-width="0.9"/>';
              x += l + 0.6;
            }
          });
        });
        return s + '</g>';
      } },
    commode: { nom: 'Commode', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 1.2, t: 'miel', usage: '',
      dessin: function (k, t) {
        var s = ombreSol(k, 0.04, 0.06, 0.92, 0.7);
        [[0.08, 0.1], [0.8, 0.1], [0.08, 0.66], [0.8, 0.66]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.1, 0.08, 0.12, BOIS_S, 1); });
        s += boite(k, 0.04, 0.06, 0.12, 0.92, 0.7, 0.78, t, 2) + boite(k, 0, 0.02, 0.9, 1, 0.78, 0.07, nuance(t, -0.1), 2);
        s += '<g transform="' + plan(k, [0.04, 0.76, 0.9], [1, 0, 0], [0, 0, -1]) + '">';
        [[3, 9], [13.5, 9], [24, 7]].forEach(function (r) {
          s += '<rect x="3" y="' + r[0] + '" width="31" height="' + r[1] + '" rx="1.5" fill="' + nuance(t, 0.1) + '" stroke="' + O + '" stroke-width="1"/>';
          s += '<circle cx="18.4" cy="' + (r[0] + r[1] / 2) + '" r="1.6" fill="#e9b949" stroke="' + O + '" stroke-width="0.8"/>';
        });
        s += '</g>';
        if (!k.vide) {   // sa déco d'origine, tant qu'on n'a rien choisi de poser dessus (5.78)
        // un vase et une fleur sur le dessus
        s += cylindre(k, 0.6, 0.4, 0.97, 0.1, 0.22, '#7f9bb0', 0.07);
        var f = k.P(0.6, 0.4, 1.19);
        s += ligne([f, [f[0] + 2, f[1] - 12]], '#4f6e4a', 1.4) + '<circle cx="' + n1(f[0] + 2) + '" cy="' + n1(f[1] - 14) + '" r="3.2" fill="#e8590c" stroke="' + O + '" stroke-width="1"/>';
        }
        return s;
      } },
    lampadaire: { nom: 'Lampadaire', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 2.1, t: 'creme', usage: '', lumiere: { u: 0.5, v: 0.5, z: 1.72, r: 2.4 },
      dessin: function (k, t) {
        var s = '<ellipse cx="' + n1(k.P(0.5, 0.5, 0)[0]) + '" cy="' + n1(k.P(0.5, 0.5, 0)[1]) + '" rx="16" ry="8" fill="#000" opacity="0.16"/>';
        s += cylindre(k, 0.5, 0.5, 0, 0.2, 0.06, '#3a2c22');
        var a = k.P(0.5, 0.5, 0.06), b = k.P(0.5, 0.5, 1.6);
        s += ligne([a, b], O, 4.4) + ligne([a, b], '#8d6a3f', 2.2);
        var c = k.P(0.5, 0.5, 1.75);
        s += '<circle cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" r="20" fill="#ffd43b" opacity="0.14"/>';
        s += cylindre(k, 0.5, 0.5, 1.5, 0.3, 0.42, t, 0.18);
        return s;
      } },
    plante: { nom: 'Grande plante', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 1.5, t: 'terracotta', usage: 'renifler',
      dessin: function (k, t) {
        var s = '<ellipse cx="' + n1(k.P(0.5, 0.5, 0)[0]) + '" cy="' + n1(k.P(0.5, 0.5, 0)[1]) + '" rx="15" ry="7.5" fill="#000" opacity="0.18"/>';
        s += cylindre(k, 0.5, 0.5, 0, 0.2, 0.42, t, 0.26);
        var h = k.P(0.5, 0.5, 0.42);
        s += '<ellipse cx="' + n1(h[0]) + '" cy="' + n1(h[1]) + '" rx="11" ry="5.5" fill="#4a3426"/>';
        // feuilles : celles du fond d'abord
        var feuilles = [[-150, 34, '#3f6b3a'], [150, 36, '#3f6b3a'], [-115, 42, '#4f8a46'], [115, 40, '#4f8a46'], [-170, 30, '#5a9a4f'], [175, 32, '#5a9a4f'], [-70, 34, '#6cae5c'], [70, 33, '#6cae5c'], [-30, 26, '#7cc06a'], [25, 28, '#7cc06a']];
        feuilles.forEach(function (f) {
          var a = f[0] * Math.PI / 180, L = f[1], bx = h[0], by = h[1] - 2;
          var tx = bx + Math.sin(a) * L * 0.8, ty = by - Math.cos(a) * L * 0.7 - L * 0.35;
          var nx = -(ty - by), ny = tx - bx, nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
          var mx = (bx + tx) / 2, my = (by + ty) / 2, lg = L * 0.3;
          s += '<path d="M' + n1(bx) + ' ' + n1(by) + ' Q' + n1(mx + nx * lg) + ' ' + n1(my + ny * lg) + ' ' + n1(tx) + ' ' + n1(ty) + ' Q' + n1(mx - nx * lg) + ' ' + n1(my - ny * lg) + ' ' + n1(bx) + ' ' + n1(by) + 'Z" fill="' + f[2] + '" stroke="' + O + '" stroke-width="1.3" stroke-linejoin="round"/>';
          s += ligne([[bx, by], [mx + nx * 2, my + ny * 2], [tx, ty]], nuance(f[2], -0.3), 0.9, ' opacity="0.8"');
        });
        return s;
      } },
    pouf: { nom: 'Pouf', rayon: 'meubles', plan: 'sol', w: 1, d: 1, h: 0.45, t: 'moutarde', usage: 'sieste',
      dessin: function (k, t) {
        var c = k.P(0.5, 0.5, 0), s = '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="18" ry="9" fill="#000" opacity="0.18"/>';
        s += cylindre(k, 0.5, 0.5, 0, 0.32, 0.36, t, 0.3);
        var h = k.P(0.5, 0.5, 0.36);
        for (var a = 0; a < 6; a++) {
          var ang = a * Math.PI / 3;
          s += ligne([[h[0], h[1]], [h[0] + Math.cos(ang) * 12, h[1] + Math.sin(ang) * 6]], nuance(t, -0.2), 1, ' opacity="0.7"');
        }
        s += '<circle cx="' + n1(h[0]) + '" cy="' + n1(h[1]) + '" r="2" fill="' + nuance(t, -0.3) + '" stroke="' + O + '" stroke-width="0.8"/>';
        return s;
      } },
    malle: { nom: 'Malle', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 0.75, t: 'chocolat', usage: 'jouer',
      dessin: function (k, t) {
        var s = ombreSol(k, 0.06, 0.18, 0.88, 0.64);
        s += boite(k, 0.06, 0.18, 0, 0.88, 0.64, 0.44, t, 2) + boite(k, 0.03, 0.15, 0.44, 0.94, 0.7, 0.2, nuance(t, 0.08), 4);
        s += '<g transform="' + plan(k, [0.06, 0.82, 0.44], [1, 0, 0], [0, 0, -1]) + '">';
        s += '<rect x="5" y="-0.5" width="4" height="18" fill="#c9a66b" stroke="' + O + '" stroke-width="0.9"/><rect x="26" y="-0.5" width="4" height="18" fill="#c9a66b" stroke="' + O + '" stroke-width="0.9"/>';
        s += '<rect x="14" y="0" width="7" height="7" rx="1" fill="#e9b949" stroke="' + O + '" stroke-width="0.9"/><circle cx="17.5" cy="3.6" r="1" fill="' + O + '"/>';
        s += '</g>';
        return s;
      } },
    poele: { nom: 'Poêle à bois', rayon: 'meubles', plan: 'sol', w: 1, d: 1, h: 2.6, t: '#3d3f45', usage: 'chaleur', lumiere: { u: 0.71, v: 0.71, z: 0.42, r: 1.7, c: '#ff8a2a' },
      dessin: function (k, t) {
        var c = k.P(0.5, 0.5, 0), s = '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="22" ry="11" fill="#000" opacity="0.18"/>';
        s += boite(k, 0.08, 0.08, 0, 0.84, 0.84, 0.05, '#7a6f66', 2);
        [[0.26, 0.26], [0.66, 0.26], [0.26, 0.66], [0.66, 0.66]].forEach(function (p) { s += boite(k, p[0], p[1], 0.05, 0.08, 0.08, 0.12, '#2a2b30', 1); });
        s += cylindre(k, 0.5, 0.5, 0.17, 0.3, 0.78, t);
        // porte vitrée et le feu
        var f = k.P(0.5, 0.5, 0.42), dx = 0, dy = 0;
        var fr = k.P(0.5 + 0.21, 0.5 + 0.21, 0.42); dx = fr[0] - f[0]; dy = fr[1] - f[1];
        s += '<ellipse cx="' + n1(f[0] + dx) + '" cy="' + n1(f[1] + dy) + '" rx="8.5" ry="10" fill="#1d1a18" stroke="' + O + '" stroke-width="1.2"/>';
        s += '<path d="M' + n1(f[0] + dx - 5) + ' ' + n1(f[1] + dy + 7) + ' Q' + n1(f[0] + dx - 6) + ' ' + n1(f[1] + dy - 2) + ' ' + n1(f[0] + dx - 1) + ' ' + n1(f[1] + dy - 6) + ' Q' + n1(f[0] + dx) + ' ' + n1(f[1] + dy - 1) + ' ' + n1(f[0] + dx + 2) + ' ' + n1(f[1] + dy - 3) +
          ' Q' + n1(f[0] + dx + 6) + ' ' + n1(f[1] + dy + 2) + ' ' + n1(f[0] + dx + 5) + ' ' + n1(f[1] + dy + 7) + 'Z" fill="#ff922b"/>';
        s += '<path d="M' + n1(f[0] + dx - 2) + ' ' + n1(f[1] + dy + 7) + ' Q' + n1(f[0] + dx - 2) + ' ' + n1(f[1] + dy + 2) + ' ' + n1(f[0] + dx + 1) + ' ' + n1(f[1] + dy) + ' Q' + n1(f[0] + dx + 3) + ' ' + n1(f[1] + dy + 4) + ' ' + n1(f[0] + dx + 2) + ' ' + n1(f[1] + dy + 7) + 'Z" fill="#ffe066"/>';
        s += '<circle cx="' + n1(f[0] + dx) + '" cy="' + n1(f[1] + dy + 2) + '" r="22" fill="#ff922b" opacity="0.12"/>';
        // tuyau jusqu'au plafond
        s += cylindre(k, 0.5, 0.5, 0.95, 0.09, 0.08, '#2a2b30') + cylindre(k, 0.5, 0.5, 1.03, 0.065, k.H - 1.03, t, null, false);
        return s;
      } },
    // ----- au mur -----
    fenetre: { nom: 'Fenêtre', rayon: 'deco', plan: 'mur', w: 1, h: 1.25, z: 0.85, t: 'brique',
      dessin: function (k, t) {
        var z = k.z, cadre = k.env.cadre ? teinte(k.env.cadre) : BOIS_C, s = '<g transform="' + plan(k, [0, 0, z + 1.25], [1, 0, 0], [0, 0, -1]) + '">';
        s += '<rect x="5" y="4" width="30" height="42" rx="2" fill="' + cadre + '" stroke="' + O + '" stroke-width="1.6"/>';
        s += vueFenetre(k.env.vue || 'pre', k.env.nuit, k.env.meteo);
        s += '<rect x="8.5" y="7.5" width="23" height="35" fill="none" stroke="' + O + '" stroke-width="1.1"/>';
        s += '<path d="M20 7.5 V42.5 M8.5 25 H31.5" stroke="' + cadre + '" stroke-width="2.2"/><path d="M20 7.5 V42.5 M8.5 25 H31.5" stroke="' + O + '" stroke-width="0.6" opacity="0.5"/>';
        s += '<path d="M10 10 l6 -2 M10 13 l3 -1" stroke="#fff" stroke-width="1" opacity="' + (k.env.nuit ? 0.25 : 0.7) + '"/>';
        // tringle et rideaux
        s += '<path d="M0 3 H40" stroke="' + O + '" stroke-width="2.6" stroke-linecap="round"/><path d="M0 3 H40" stroke="#c9a66b" stroke-width="1.2" stroke-linecap="round"/>';
        s += '<path d="M0.5 3 H11 Q9 18 12.5 26 Q8 36 9 48 H1.5 Q-0.5 30 0.5 3Z" fill="' + t + '" stroke="' + O + '" stroke-width="1.3" stroke-linejoin="round"/>';
        s += '<path d="M39.5 3 H29 Q31 18 27.5 26 Q32 36 31 48 H38.5 Q40.5 30 39.5 3Z" fill="' + t + '" stroke="' + O + '" stroke-width="1.3" stroke-linejoin="round"/>';
        s += '<path d="M4 6 Q3 25 4 44 M36 6 Q37 25 36 44" stroke="' + nuance(t, -0.25) + '" stroke-width="1" fill="none"/>';
        s += '<path d="M8 25.5 l5 1 M32 25.5 l-5 1" stroke="#d8a73a" stroke-width="2" stroke-linecap="round"/>';
        s += '</g>';
        s += boite(k, 0.08, 0, z - 0.1, 0.84, 0.14, 0.07, cadre, 1.5);
        return s;
      } },
    tableau: { nom: 'Tableau', rayon: 'deco', plan: 'mur', w: 1, h: 0.85, z: 1.25, t: 'miel',
      dessin: function (k, t) {
        var z = k.z, s = '<g transform="' + plan(k, [0, 0, z + 0.85], [1, 0, 0], [0, 0, -1]) + '">';
        s += '<rect x="3" y="2" width="34" height="30" rx="1.5" fill="' + t + '" stroke="' + O + '" stroke-width="1.6"/>';
        s += '<rect x="7" y="6" width="26" height="22" fill="#f3d9a4" stroke="' + O + '" stroke-width="1"/>';
        s += '<circle cx="26" cy="12" r="3.4" fill="#ff922b"/>';
        s += '<path d="M7 22 L14 14 L19 19 L23 15 L33 24 V28 H7Z" fill="#7d4a6b" stroke="' + O + '" stroke-width="0.8" stroke-linejoin="round"/>';
        s += '<path d="M7 25 Q18 20 33 26 V28 H7Z" fill="#4f6e4a"/>';
        s += '<path d="M3 2 L7 6 M37 2 L33 6 M3 32 L7 28 M37 32 L33 28" stroke="' + O + '" stroke-width="0.7" opacity="0.5"/>';
        return s + '</g>';
      } },
    etagere: { nom: 'Étagère murale', rayon: 'deco', plan: 'mur', w: 1, h: 0.6, z: 1.35, t: 'miel',
      dessin: function (k, t) {
        var z = k.z, s = '<g transform="' + plan(k, [0, 0, z], [1, 0, 0], [0, 0, -1]) + '">';
        s += '<path d="M6 0 v8 l6 -6 M34 0 v8 l-6 -6" stroke="' + O + '" stroke-width="2.6" fill="none" stroke-linejoin="round"/><path d="M6 0 v8 l6 -6 M34 0 v8 l-6 -6" stroke="#5c4532" stroke-width="1.2" fill="none"/>';
        s += '</g>';
        s += boite(k, 0.02, 0, z, 0.96, 0.3, 0.07, t, 1.5);
        var ex = k.env.etagere;
        if (ex && ex.length) { ex.slice(0, 3).forEach(function (c, q) { var b = k.P(0.2 + q * 0.3, 0.15, z + 0.07); s += coupe(b[0], b[1], 1.05, c); }); return s; }
        s += cylindre(k, 0.2, 0.15, z + 0.07, 0.08, 0.26, '#7f9bb0', 0.07) + cylindre(k, 0.2, 0.15, z + 0.33, 0.085, 0.04, '#c9733f');
        s += boite(k, 0.42, 0.04, z + 0.07, 0.12, 0.22, 0.34, '#a8483a', 1) + boite(k, 0.54, 0.04, z + 0.07, 0.1, 0.22, 0.3, '#3d5378', 1) + boite(k, 0.64, 0.04, z + 0.07, 0.13, 0.22, 0.36, '#d8a73a', 1);
        var p = k.P(0.86, 0.15, z + 0.07);
        s += '<path d="M' + n1(p[0] - 4) + ' ' + n1(p[1]) + ' L' + n1(p[0] - 3) + ' ' + n1(p[1] - 6) + ' H' + n1(p[0] + 3) + ' L' + n1(p[0] + 4) + ' ' + n1(p[1]) + 'Z" fill="#efe2c8" stroke="' + O + '" stroke-width="1"/>';
        s += '<path d="M' + n1(p[0]) + ' ' + n1(p[1] - 6) + ' q-6 -4 -5 -10 q4 2 5 10 q1 -8 6 -9 q0 6 -6 9" fill="#6cae5c" stroke="' + O + '" stroke-width="0.9"/>';
        return s;
      } },
    horloge: { nom: 'Horloge', rayon: 'deco', plan: 'mur', w: 1, h: 1, z: 1.45, t: 'chocolat',
      dessin: function (k, t) {
        var z = k.z, s = '<g transform="' + plan(k, [0, 0, z + 1], [1, 0, 0], [0, 0, -1]) + '">';
        s += '<path d="M12 18 V38 Q20 42 28 38 V18Z" fill="' + t + '" stroke="' + O + '" stroke-width="1.4" stroke-linejoin="round"/>';
        s += '<path d="M20 20 V32" stroke="#c9a66b" stroke-width="1.4"/><circle cx="20" cy="33.5" r="3" fill="#e9b949" stroke="' + O + '" stroke-width="1"/>';
        s += '<circle cx="20" cy="13" r="11" fill="' + nuance(t, 0.15) + '" stroke="' + O + '" stroke-width="1.6"/>';
        s += '<circle cx="20" cy="13" r="8.2" fill="#fbf3e6" stroke="' + O + '" stroke-width="1"/>';
        for (var a = 0; a < 12; a++) { var an = a * Math.PI / 6; s += '<circle cx="' + n1(20 + Math.sin(an) * 6.6) + '" cy="' + n1(13 - Math.cos(an) * 6.6) + '" r="' + (a % 3 ? 0.45 : 0.85) + '" fill="' + O + '"/>'; }
        s += '<path d="M20 13 L20 8 M20 13 L24 14.5" stroke="' + O + '" stroke-width="1.3" stroke-linecap="round"/>';
        return s + '</g>';
      } },
    // ----- au plafond -----
    suspension: { nom: 'Suspension', rayon: 'deco', plan: 'plafond', w: 1, d: 1, h: 0.9, t: 'foret', lumiere: { u: 0.5, v: 0.5, zH: -0.88, r: 2.8 },
      dessin: function (k, t) {
        var H = k.H, a = k.P(0.5, 0.5, H), b = k.P(0.5, 0.5, H - 0.55), s = '';
        var sol = k.P(0.5, 0.5, 0);
        s += '<ellipse cx="' + n1(sol[0]) + '" cy="' + n1(sol[1]) + '" rx="46" ry="23" fill="#ffd43b" opacity="0.12"/>';
        s += ligne([a, b], O, 1.4);
        var c = k.P(0.5, 0.5, H - 0.85);
        s += '<circle cx="' + n1(c[0]) + '" cy="' + n1(c[1] + 4) + '" r="16" fill="#ffd43b" opacity="0.16"/>';
        s += '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1] + 1) + '" rx="5" ry="3.5" fill="#fff3bf" stroke="' + O + '" stroke-width="1"/>';
        s += '<path d="M' + n1(c[0] - 15) + ' ' + n1(c[1]) + ' Q' + n1(c[0] - 14) + ' ' + n1(b[1] - 1) + ' ' + n1(c[0]) + ' ' + n1(b[1] - 1) + ' Q' + n1(c[0] + 14) + ' ' + n1(b[1] - 1) + ' ' + n1(c[0] + 15) + ' ' + n1(c[1]) +
          ' Q' + n1(c[0]) + ' ' + n1(c[1] + 5) + ' ' + n1(c[0] - 15) + ' ' + n1(c[1]) + 'Z" fill="' + t + '" stroke="' + O + '" stroke-width="' + EP + '" stroke-linejoin="round"/>';
        s += '<path d="M' + n1(c[0] + 4) + ' ' + n1(b[1] + 1) + ' Q' + n1(c[0] + 12) + ' ' + n1(b[1] + 2) + ' ' + n1(c[0] + 13) + ' ' + n1(c[1] - 1) + ' Q' + n1(c[0] + 8) + ' ' + n1(c[1] + 1) + ' ' + n1(c[0] + 4) + ' ' + n1(c[1] + 1) + 'Z" fill="#000" opacity="0.16"/>';
        return s;
      } }
  };

  // ---------- Les meubles des autres pièces (étape 3) ----------
  // chez : la pièce où on le trouve d'abord ; lieu : 'dehors' (seulement au jardin), 'partout', ou rien (dedans seulement)
  // Façade « +v » d'un objet : repère à plat (x le long de u, y vers le bas depuis le haut)
  function face(k, u, v, z) { return plan(k, [u, v, z], [1, 0, 0], [0, 0, -1]); }
  // Une coupe dessinée à l'écran : x, y = bas du pied
  function coupe(x, y, s, c) {
    var e = ' stroke="' + O + '" stroke-width="' + n1(Math.max(0.8, s * 0.9)) + '" stroke-linejoin="round"';
    var A = function (dx, dy) { return n1(x + dx * s) + ' ' + n1(y + dy * s); };
    return '<path d="M' + A(-6, -13) + ' C' + A(-10.5, -13) + ' ' + A(-10.5, -8) + ' ' + A(-4.5, -8.5) + ' M' + A(6, -13) + ' C' + A(10.5, -13) + ' ' + A(10.5, -8) + ' ' + A(4.5, -8.5) + '" fill="none"' + e + '/>' +
      '<path d="M' + A(-5, 0) + ' L' + A(5, 0) + ' L' + A(4, -2.2) + ' L' + A(-4, -2.2) + 'Z" fill="' + nuance(c, -0.2) + '"' + e + '/>' +
      '<path d="M' + A(-1.3, -2.2) + ' L' + A(1.3, -2.2) + ' L' + A(1.3, -6.8) + ' L' + A(-1.3, -6.8) + 'Z" fill="' + c + '"' + e + '/>' +
      '<path d="M' + A(-6.5, -15) + ' L' + A(6.5, -15) + ' Q' + A(6.5, -6.5) + ' ' + A(0, -6.5) + ' Q' + A(-6.5, -6.5) + ' ' + A(-6.5, -15) + 'Z" fill="' + c + '"' + e + '/>' +
      '<path d="M' + A(-3.6, -13.4) + ' Q' + A(-3.6, -9.6) + ' ' + A(-1, -8.6) + '" stroke="#fff" stroke-opacity="0.65" stroke-width="' + n1(Math.max(0.7, s * 0.9)) + '" fill="none" stroke-linecap="round"/>';
  }
  function rond(x, y, r, c, ep) { return '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + n1(r) + '" fill="' + c + '" stroke="' + O + '" stroke-width="' + (ep || 1) + '"/>'; }

  Object.assign(MEUBLES, {
    // ----- cuisine -----
    planTravail: { nom: 'Plan de travail', rayon: 'meubles', plan: 'sol', quatre: true, w: 2, d: 1, h: 1.3, t: 'sauge', chez: 'cuisine',
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.02, 0.05, 1.96, 0.85);
        s += boite(k, 0.06, 0.08, 0, 1.88, 0.78, 0.08, '#3a2c22', 1) + boite(k, 0.02, 0.05, 0.08, 1.96, 0.85, 0.8, t, 1.5);
        s += '<g transform="' + face(k, 0.02, 0.9, 0.88) + '">';
        [[3, 36], [41, 36]].forEach(function (d) {
          s += '<rect x="' + d[0] + '" y="2.5" width="' + d[1] + '" height="6" rx="1.2" fill="' + nuance(t, 0.12) + '" stroke="' + O + '" stroke-width="1"/>' +
            '<rect x="' + d[0] + '" y="10.5" width="' + d[1] + '" height="19" rx="1.5" fill="' + nuance(t, 0.08) + '" stroke="' + O + '" stroke-width="1"/>' +
            '<rect x="' + (d[0] + 4) + '" y="13.5" width="' + (d[1] - 8) + '" height="13" rx="1" fill="none" stroke="' + nuance(t, -0.18) + '" stroke-width="0.9"/>' +
            '<rect x="' + (d[0] + d[1] / 2 - 4) + '" y="4.6" width="8" height="1.8" rx="0.9" fill="#c9a66b" stroke="' + O + '" stroke-width="0.6"/>';
        });
        s += '</g>' + boite(k, 0, 0.02, 0.88, 2, 0.92, 0.08, '#e9dcc4', 1.5);
        // évier et robinet
        s += poly([P(1.08, 0.22, 0.96), P(1.72, 0.22, 0.96), P(1.72, 0.7, 0.96), P(1.08, 0.7, 0.96)], '#9fb3c2', 3, 1.2);
        s += poly([P(1.15, 0.29, 0.96), P(1.65, 0.29, 0.96), P(1.65, 0.63, 0.96), P(1.15, 0.63, 0.96)], '#c9d8e2', 2, 0.8);
        var r0 = P(1.4, 0.1, 0.96), r1 = P(1.4, 0.1, 1.24), r2 = P(1.4, 0.36, 1.18), d = 'M' + pt(r0) + ' L' + pt(r1) + ' Q' + n1(r1[0] + 4) + ' ' + n1(r1[1] - 4) + ' ' + pt(r2);
        s += '<path d="' + d + '" fill="none" stroke="' + O + '" stroke-width="4.2" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#c7d0d6" stroke-width="2" stroke-linecap="round"/>';
        if (!k.vide) {   // sa déco d'origine, tant qu'on n'a rien choisi de poser dessus (5.78)
        // une planche, du pain et un pot d'herbes
        s += boite(k, 0.18, 0.3, 0.96, 0.52, 0.38, 0.04, '#c98d55', 1.5);
        var pn = P(0.44, 0.49, 1.0);
        s += '<path d="M' + n1(pn[0] - 11) + ' ' + n1(pn[1]) + ' Q' + n1(pn[0] - 11) + ' ' + n1(pn[1] - 9) + ' ' + n1(pn[0]) + ' ' + n1(pn[1] - 9) + ' Q' + n1(pn[0] + 11) + ' ' + n1(pn[1] - 9) + ' ' + n1(pn[0] + 11) + ' ' + n1(pn[1]) + 'Z" fill="#d9a35b" stroke="' + O + '" stroke-width="1.2"/>' +
          '<path d="M' + n1(pn[0] - 5) + ' ' + n1(pn[1] - 8) + ' l3 3 M' + n1(pn[0]) + ' ' + n1(pn[1] - 9) + ' l3 3 M' + n1(pn[0] + 5) + ' ' + n1(pn[1] - 8) + ' l3 3" stroke="#a8692f" stroke-width="1.1"/>';
        s += cylindre(k, 0.86, 0.26, 0.96, 0.09, 0.14, '#c9733f', 0.11);
        var h = P(0.86, 0.26, 1.1);
        s += '<path d="M' + n1(h[0] - 7) + ' ' + n1(h[1] + 1) + ' Q' + n1(h[0] - 9) + ' ' + n1(h[1] - 9) + ' ' + n1(h[0] - 2) + ' ' + n1(h[1] - 11) + ' Q' + n1(h[0]) + ' ' + n1(h[1] - 4) + ' ' + n1(h[0] + 3) + ' ' + n1(h[1] - 12) +
          ' Q' + n1(h[0] + 9) + ' ' + n1(h[1] - 7) + ' ' + n1(h[0] + 7) + ' ' + n1(h[1] + 1) + 'Z" fill="#6cae5c" stroke="' + O + '" stroke-width="1"/>';
        }
        return s;
      } },
    cuisiniere: { nom: 'Cuisinière', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 1.35, t: 'creme', chez: 'cuisine',
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.04, 0.05, 0.92, 0.86);
        s += boite(k, 0.04, 0.05, 0, 0.92, 0.86, 0.92, t, 2);
        s += '<g transform="' + face(k, 0.04, 0.91, 0.92) + '">';
        [8, 15, 22, 29].forEach(function (x) { s += '<circle cx="' + x + '" cy="3.4" r="1.6" fill="#3d3f45" stroke="' + O + '" stroke-width="0.6"/>'; });
        s += '<rect x="4" y="7" width="29" height="26" rx="2" fill="' + nuance(t, -0.08) + '" stroke="' + O + '" stroke-width="1.1"/>' +
          '<rect x="6" y="8.6" width="25" height="2" rx="1" fill="#c9a66b" stroke="' + O + '" stroke-width="0.6"/>' +
          '<rect x="8" y="14" width="21" height="13" rx="1.5" fill="#2a2b30" stroke="' + O + '" stroke-width="0.9"/>' +
          '<rect x="10" y="21.5" width="17" height="4" rx="1" fill="#ff922b" opacity="0.6"/><path d="M10 16.5 l4 -1" stroke="#fff" stroke-opacity="0.4" stroke-width="0.9"/></g>';
        s += boite(k, 0.02, 0.03, 0.92, 0.96, 0.9, 0.06, '#3d3f45', 1.5);
        [[0.28, 0.28], [0.72, 0.28], [0.28, 0.7]].forEach(function (b) { var c = P(b[0], b[1], 0.98); s += '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="7" ry="3.5" fill="#22232a" stroke="#6b6f78" stroke-width="1"/>'; });
        var a = P(0.72, 0.7, 1.12);
        s += ligne([a, [a[0] + 15, a[1] - 3]], O, 4.4) + ligne([a, [a[0] + 15, a[1] - 3]], '#3a2c22', 2);
        s += cylindre(k, 0.72, 0.7, 0.98, 0.17, 0.18, '#c25b4a');
        var v = P(0.72, 0.7, 1.22);
        s += '<path d="M' + n1(v[0] - 3) + ' ' + n1(v[1]) + ' q-3 -5 0 -9 q3 -4 0 -9 M' + n1(v[0] + 3) + ' ' + n1(v[1] - 2) + ' q-3 -5 0 -8" stroke="#fff" stroke-opacity="0.6" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
        return s;
      } },
    frigo: { nom: 'Réfrigérateur', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 2.05, t: 'creme', chez: 'cuisine',
      dessin: function (k, t) {
        var s = ombreSol(k, 0.06, 0.06, 0.88, 0.84) + boite(k, 0.06, 0.06, 0, 0.88, 0.84, 2.0, t, 4);
        s += '<g transform="' + face(k, 0.06, 0.9, 2.0) + '"><path d="M1 27 H34.2" stroke="' + O + '" stroke-width="1.3"/>' +
          '<rect x="28" y="9" width="2.6" height="13" rx="1.3" fill="#b8c4cc" stroke="' + O + '" stroke-width="0.8"/><rect x="28" y="32" width="2.6" height="20" rx="1.3" fill="#b8c4cc" stroke="' + O + '" stroke-width="0.8"/>' +
          '<g transform="rotate(-6 12 43)"><rect x="6" y="36" width="12" height="14" fill="#fbf3e6" stroke="' + O + '" stroke-width="0.8"/><path d="M8 47 l3 -5 l3 3 l2 -3" stroke="#e8590c" stroke-width="0.9" fill="none"/><circle cx="15" cy="39.5" r="1.4" fill="#f5c542"/></g>' +
          rond(12, 36, 1.6, '#c25b4a', 0.6) + rond(21, 41, 1.6, '#4f6e9a', 0.6) + rond(9, 14, 1.6, '#d8a73a', 0.6) + rond(15, 12, 1.6, '#4f8a46', 0.6) + '</g>';
        return s;
      } },
    tableRonde: { nom: 'Table ronde', rayon: 'meubles', plan: 'sol', w: 1, d: 1, h: 1.0, t: 'miel', chez: 'cuisine', usage: 'manger',
      dessin: function (k, t) {
        var c = k.P(0.5, 0.5, 0), s = '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="22" ry="11" fill="#000" opacity="0.18"/>';
        s += cylindre(k, 0.5, 0.5, 0, 0.22, 0.05, nuance(t, -0.2)) + cylindre(k, 0.5, 0.5, 0.05, 0.06, 0.67, nuance(t, -0.15), null, false);
        s += cylindre(k, 0.5, 0.5, 0.72, 0.46, 0.07, t);
        if (k.vide) return s;
        s += cylindre(k, 0.5, 0.5, 0.79, 0.14, 0.06, '#efe2c8', 0.2);
        var f = k.P(0.5, 0.5, 0.86);
        [[-5, -2, '#c25b4a'], [4, -3, '#e8a33a'], [0, -6.5, '#6cae5c']].forEach(function (a) { s += rond(f[0] + a[0], f[1] + a[1], 3.6, a[2]); });
        return s;
      } },
    chaise: { nom: 'Chaise', rayon: 'meubles', plan: 'sol', w: 1, d: 1, h: 1.1, t: 'miel', chez: 'cuisine', usage: 'sieste', quatre: true,
      dessin: function (k, t) {
        var s = ombreSol(k, 0.2, 0.2, 0.6, 0.6), b = nuance(t, -0.15);
        [[0.22, 0.22], [0.7, 0.22], [0.22, 0.7], [0.7, 0.7]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.08, 0.08, 0.45, b, 1); });
        s += boite(k, 0.22, 0.2, 0.52, 0.08, 0.08, 0.51, b, 1) + boite(k, 0.7, 0.2, 0.52, 0.08, 0.08, 0.51, b, 1);
        s += boite(k, 0.2, 0.18, 0.66, 0.6, 0.08, 0.07, t, 1.5) + boite(k, 0.2, 0.18, 0.88, 0.6, 0.1, 0.16, t, 2);
        s += boite(k, 0.18, 0.18, 0.45, 0.64, 0.64, 0.07, t, 2) + coussin(k, 0.24, 0.3, 0.52, 0.52, 0.46, 0.07, k.t2 || '#c25b4a');
        return s;
      } },
    // 4.50 : une table de cuisine plus grande, avec de la place pour quatre chaises autour (toujours en vente chez Pipa)
    grandeTable: { nom: 'Grande table', rayon: 'meubles', plan: 'sol', quatre: true, w: 2, d: 1, h: 1.0, t: 'miel', chez: 'cuisine', usage: 'manger', horsVitrine: true,
      dessin: function (k, t) {
        var s = ombreSol(k, 0.08, 0.1, 1.84, 0.8), b = nuance(t, -0.15), P = k.P;
        [[0.14, 0.16], [1.74, 0.16], [0.14, 0.72], [1.74, 0.72]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.12, 0.12, 0.66, b, 1); });
        s += boite(k, 0.16, 0.18, 0.56, 1.68, 0.64, 0.08, nuance(t, -0.08), 1);
        s += boite(k, 0.04, 0.06, 0.66, 1.92, 0.88, 0.08, t, 2.5);
        if (!k.vide) {   // sa déco d'origine, tant qu'on n'a rien choisi de poser dessus (5.78)
        // un chemin de table, une corbeille de fruits et une carafe
        s += poly([P(0.5, 0.06, 0.745), P(1.5, 0.06, 0.745), P(1.5, 0.94, 0.745), P(0.5, 0.94, 0.745)], '#efe2c8', 1, 0.9);
        s += ligne([P(0.56, 0.06, 0.745), P(0.56, 0.94, 0.745)], '#c25b4a', 1.2) + ligne([P(1.44, 0.06, 0.745), P(1.44, 0.94, 0.745)], '#c25b4a', 1.2);
        s += cylindre(k, 0.95, 0.5, 0.745, 0.2, 0.07, '#c98d55', 0.26);
        var f = k.P(0.95, 0.5, 0.86);
        [[-5, -1, '#c25b4a'], [4, -2, '#e8a33a'], [0, -5.5, '#6cae5c'], [-1, 1.5, '#d8a73a']].forEach(function (a) { s += rond(f[0] + a[0], f[1] + a[1], 3.4, a[2]); });
        s += cylindre(k, 1.42, 0.42, 0.745, 0.07, 0.22, '#c9d8e2', 0.05);
        }
        return s;
      } },
    gamelle: { nom: 'Gamelles', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 0.3, t: 'brique', chez: 'cuisine', usage: 'manger',
      dessin: function (k, t) {
        var P = k.P, s = '<path d="' + chemin([P(0.08, 0.22, 0), P(0.92, 0.22, 0), P(0.92, 0.82, 0), P(0.08, 0.82, 0)], 5) + '" fill="' + t + '" stroke="' + O + '" stroke-width="' + EP + '"/>';
        s += cylindre(k, 0.3, 0.52, 0, 0.15, 0.1, '#4f6e9a', 0.18) + cylindre(k, 0.7, 0.52, 0, 0.15, 0.1, '#c9733f', 0.18);
        var a = P(0.3, 0.52, 0.1), b = P(0.7, 0.52, 0.1);
        s += '<ellipse cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" rx="6" ry="3" fill="#7cc4ef"/><ellipse cx="' + n1(b[0]) + '" cy="' + n1(b[1]) + '" rx="6" ry="3" fill="#8a5a32"/>' +
          '<circle cx="' + n1(b[0] - 2) + '" cy="' + n1(b[1] - 0.5) + '" r="1.3" fill="#b5793f"/><circle cx="' + n1(b[0] + 2) + '" cy="' + n1(b[1] + 0.3) + '" r="1.3" fill="#b5793f"/>';
        return s;
      } },
    ustensiles: { nom: 'Ustensiles', rayon: 'deco', plan: 'mur', w: 1, h: 0.75, z: 1.4, t: '#b8c4cc', chez: 'cuisine',
      dessin: function (k, t) {
        var s = '<g transform="' + plan(k, [0, 0, k.z + 0.75], [1, 0, 0], [0, 0, -1]) + '">';
        s += '<rect x="3" y="2" width="34" height="2.6" rx="1.3" fill="' + t + '" stroke="' + O + '" stroke-width="1"/>';
        s += '<path d="M8 4.6 V18" stroke="' + O + '" stroke-width="2.6"/><path d="M8 4.6 V18" stroke="#8a5a32" stroke-width="1.2"/><rect x="5.5" y="17" width="5" height="9" rx="1.5" fill="#c98d55" stroke="' + O + '" stroke-width="1"/>';
        s += '<path d="M17 4.6 V20" stroke="' + O + '" stroke-width="2.4"/><path d="M17 4.6 V20" stroke="' + t + '" stroke-width="1.1"/>' + rond(17, 23, 4, t);
        s += '<path d="M25 4.6 V13" stroke="' + O + '" stroke-width="2.2"/><path d="M25 13 q-4 6 0 13 q4 -7 0 -13 M25 13 q-1.6 7 0 13 M25 13 q1.6 7 0 13" fill="none" stroke="' + O + '" stroke-width="0.9"/>';
        s += '<path d="M32.5 4.6 V10" stroke="' + O + '" stroke-width="1.6"/>' + rond(32.5, 16, 5.5, '#3d3f45') + '<circle cx="32.5" cy="16" r="3.8" fill="#55575e"/>';
        return s + '</g>';
      } },
    // ----- chambre -----
    lit: { nom: 'Lit', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 2, h: 1.0, t: 'nuit', chez: 'chambre', usage: 'dormir',
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.02, 0.02, 0.96, 1.96);
        [[0.04, 0.04], [0.86, 0.04], [0.04, 1.86], [0.86, 1.86]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.1, 0.1, 0.12, BOIS_S, 1); });
        s += boite(k, 0, 0, 0.12, 1, 0.14, 0.88, BOIS, 3);
        s += '<g transform="' + face(k, 0, 0.14, 1.0) + '"><path d="M7 24 Q20 4 33 24" fill="none" stroke="' + BOIS_C + '" stroke-width="2.4"/>' + rond(20, 13, 2.6, '#d8a73a', 0.8) + '</g>';
        s += boite(k, 0.02, 0.14, 0.12, 0.96, 1.84, 0.2, BOIS, 2) + boite(k, 0.06, 0.16, 0.32, 0.88, 1.76, 0.14, '#f3eadb', 3);
        s += coussin(k, 0.14, 0.2, 0.46, 0.72, 0.34, 0.13, '#fbf3e6');
        s += boite(k, 0.04, 0.66, 0.36, 0.92, 1.3, 0.16, t, 5);
        [1.05, 1.45].forEach(function (v) { s += ligne([P(0.1, v, 0.52), P(0.9, v, 0.52)], nuance(t, 0.3), 2); });
        s += boite(k, 0.04, 0.66, 0.52, 0.92, 0.2, 0.03, '#fbf3e6', 2);
        s += boite(k, 0, 1.86, 0.12, 1, 0.12, 0.44, BOIS, 2.5);
        return s;
      } },
    chevet: { nom: 'Chevet et lampe', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 1.05, t: 'miel', chez: 'chambre', lumiere: { u: 0.5, v: 0.42, z: 0.9, r: 1.9 },
      dessin: function (k, t) {
        var s = ombreSol(k, 0.15, 0.15, 0.7, 0.62);
        s += boite(k, 0.15, 0.15, 0, 0.7, 0.62, 0.55, t, 2) + boite(k, 0.12, 0.12, 0.55, 0.76, 0.68, 0.05, nuance(t, -0.1), 1.5);
        s += '<g transform="' + face(k, 0.15, 0.77, 0.55) + '">';
        [3, 12].forEach(function (y) { s += '<rect x="3" y="' + y + '" width="22" height="7" rx="1.2" fill="' + nuance(t, 0.1) + '" stroke="' + O + '" stroke-width="0.9"/>' + rond(14, y + 3.5, 1.3, '#e9b949', 0.6); });
        s += '</g>' + (k.vide ? '' : boite(k, 0.2, 0.58, 0.6, 0.3, 0.2, 0.05, '#4f6e9a', 1));
        s += cylindre(k, 0.5, 0.42, 0.6, 0.09, 0.04, '#7a6f66');
        var a = k.P(0.5, 0.42, 0.64), b = k.P(0.5, 0.42, 0.8);
        s += ligne([a, b], O, 3.4) + ligne([a, b], '#c9a66b', 1.6) + cylindre(k, 0.5, 0.42, 0.78, 0.17, 0.22, '#f3d9a4', 0.1);
        return s;
      } },
    armoire: { nom: 'Armoire', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 2.25, t: 'chocolat', chez: 'chambre',
      dessin: function (k, t) {
        var s = ombreSol(k, 0.04, 0.08, 0.92, 0.84);
        [[0.08, 0.12], [0.84, 0.12], [0.08, 0.82], [0.84, 0.82]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.08, 0.08, 0.08, BOIS_S, 1); });
        s += boite(k, 0.04, 0.08, 0.08, 0.92, 0.84, 2.02, t, 2) + '<g transform="' + face(k, 0.04, 0.92, 2.1) + '">';
        [2, 18.4].forEach(function (x) {
          s += '<rect x="' + x + '" y="3" width="16.4" height="74" rx="1.5" fill="' + nuance(t, 0.08) + '" stroke="' + O + '" stroke-width="1"/>' +
            '<rect x="' + (x + 3) + '" y="7" width="10.4" height="30" rx="1" fill="none" stroke="' + nuance(t, -0.2) + '" stroke-width="0.9"/>' +
            '<rect x="' + (x + 3) + '" y="42" width="10.4" height="31" rx="1" fill="none" stroke="' + nuance(t, -0.2) + '" stroke-width="0.9"/>';
        });
        s += rond(15.6, 40, 1.4, '#e9b949', 0.6) + rond(21.2, 40, 1.4, '#e9b949', 0.6) + '</g>';
        s += boite(k, 0, 0.04, 2.1, 1, 0.92, 0.12, nuance(t, -0.12), 2);
        return s;
      } },
    nounours: { nom: 'Nounours', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 0.8, t: 'miel', chez: 'chambre', usage: 'calin',
      dessin: function (k, t) {
        var c = k.P(0.5, 0.5, 0), x = c[0], y = c[1], f = nuance(t, -0.22), cl = nuance(t, 0.32);
        var E = function (dx, dy, rx, ry, col) { return '<ellipse cx="' + n1(x + dx) + '" cy="' + n1(y + dy) + '" rx="' + rx + '" ry="' + ry + '" fill="' + col + '" stroke="' + O + '" stroke-width="1.3"/>'; };
        var s = '<ellipse cx="' + n1(x) + '" cy="' + n1(y) + '" rx="15" ry="6" fill="#000" opacity="0.18"/>';
        s += E(-7, -3, 5, 4, t) + E(7, -3, 5, 4, t) + E(0, -11, 9, 10, t) + '<ellipse cx="' + n1(x) + '" cy="' + n1(y - 9) + '" rx="5" ry="6" fill="' + cl + '"/>';
        s += E(-9, -13, 3.5, 5, f) + E(9, -13, 3.5, 5, f) + rond(x - 6, y - 29, 3.6, t, 1.3) + rond(x + 6, y - 29, 3.6, t, 1.3) + rond(x, y - 23, 8, t, 1.3);
        s += '<ellipse cx="' + n1(x) + '" cy="' + n1(y - 20.5) + '" rx="3.6" ry="2.8" fill="' + cl + '"/><circle cx="' + n1(x) + '" cy="' + n1(y - 21.5) + '" r="1.2" fill="' + O + '"/>' +
          '<circle cx="' + n1(x - 3) + '" cy="' + n1(y - 25) + '" r="1.1" fill="' + O + '"/><circle cx="' + n1(x + 3) + '" cy="' + n1(y - 25) + '" r="1.1" fill="' + O + '"/>' +
          '<path d="M' + n1(x - 4.5) + ' ' + n1(y - 17) + ' l4.5 2.5 l4.5 -2.5 v4 l-4.5 -1.5 l-4.5 1.5z" fill="#c25b4a" stroke="' + O + '" stroke-width="0.8"/>';
        return s;
      } },
    miroir: { nom: 'Miroir', rayon: 'deco', plan: 'mur', w: 1, h: 1.1, z: 1.05, t: 'moutarde', chez: 'chambre',
      dessin: function (k, t) {
        var s = '<g transform="' + plan(k, [0, 0, k.z + 1.1], [1, 0, 0], [0, 0, -1]) + '">';
        s += '<ellipse cx="20" cy="23" rx="14" ry="19.5" fill="' + t + '" stroke="' + O + '" stroke-width="1.6"/><ellipse cx="20" cy="23" rx="10.5" ry="16" fill="#cfe3ec" stroke="' + O + '" stroke-width="1"/>' +
          '<path d="M14 15 l7 -5 M14 21 l10 -8 M24 33 l4 -3" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity="0.85"/>' + rond(20, 3.2, 2, nuance(t, 0.2), 0.8);
        return s + '</g>';
      } },
    // ----- salle de jeux -----
    tableJeu: { nom: 'Table de jeu', rayon: 'meubles', plan: 'sol', quatre: true, w: 2, d: 1, h: 0.95, t: 'foret', chez: 'jeux', usage: 'jouer',
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.06, 0.08, 1.88, 0.84);
        [[0.14, 0.16], [1.74, 0.16], [0.14, 0.72], [1.74, 0.72]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.12, 0.12, 0.66, BOIS_S, 1); });
        s += boite(k, 0.06, 0.08, 0.66, 1.88, 0.84, 0.09, BOIS, 2.5);
        s += poly([P(0.16, 0.18, 0.75), P(1.84, 0.18, 0.75), P(1.84, 0.82, 0.75), P(0.16, 0.82, 0.75)], t, 3, 1.1);
        s += '<g transform="' + plan(k, [0.32, 0.22, 0.755], [1, 0, 0], [0, 1, 0]) + '"><rect width="23" height="23" rx="1.5" fill="#f3e3c3" stroke="' + O + '" stroke-width="1.2"/>';
        var cs = ['#c25b4a', '#4f6e9a', '#d8a73a', '#4f8a46'];
        for (var q = 0; q < 16; q++) {
          var xx = q < 5 ? q * 4.5 : q < 9 ? 18 : q < 13 ? 18 - (q - 8) * 4.5 : 0, yy = q < 5 ? 0 : q < 9 ? (q - 4) * 4.5 : q < 13 ? 18 : 18 - (q - 12) * 4.5;
          s += '<rect x="' + n1(xx + 0.6) + '" y="' + n1(yy + 0.6) + '" width="3.8" height="3.8" fill="' + cs[q % 4] + '"/>';
        }
        s += '<rect x="7.5" y="7.5" width="8" height="8" fill="none" stroke="' + O + '" stroke-width="0.8"/></g>';
        s += cylindre(k, 0.5, 0.36, 0.755, 0.045, 0.11, '#c25b4a') + cylindre(k, 0.76, 0.6, 0.755, 0.045, 0.11, '#4f6e9a');
        s += boite(k, 1.28, 0.3, 0.755, 0.11, 0.11, 0.11, '#fbf3e6', 1) + boite(k, 1.46, 0.44, 0.755, 0.11, 0.11, 0.11, '#fbf3e6', 1);
        [P(1.335, 0.355, 0.865), P(1.515, 0.495, 0.865)].forEach(function (d) { s += '<circle cx="' + n1(d[0]) + '" cy="' + n1(d[1]) + '" r="1" fill="' + O + '"/>'; });
        s += boite(k, 1.34, 0.6, 0.755, 0.26, 0.17, 0.05, '#c25b4a', 1) + boite(k, 1.36, 0.6, 0.805, 0.26, 0.17, 0.02, '#fbf3e6', 1);
        return s;
      } },
    arcade: { nom: 'Borne d\'arcade', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 2.1, t: 'prune', chez: 'jeux', usage: 'jouer', lumiere: { u: 0.5, v: 0.75, z: 1.45, r: 1.5, c: '#7ad3ff' },
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.1, 0.1, 0.8, 0.8);
        s += boite(k, 0.1, 0.1, 0, 0.8, 0.8, 0.95, t, 2);
        s += '<g transform="' + face(k, 0.1, 0.9, 0.95) + '"><rect x="13" y="12" width="6" height="9" rx="1" fill="#2a2b30" stroke="' + O + '" stroke-width="0.8"/><path d="M16 14 v5" stroke="#ffd43b" stroke-width="1.2"/>' +
          '<path d="M3 6 H29" stroke="' + nuance(t, 0.3) + '" stroke-width="1.6"/></g>';
        s += boite(k, 0.1, 0.1, 0.95, 0.8, 0.45, 1.15, t, 2);
        s += '<g transform="' + face(k, 0.1, 0.55, 2.1) + '"><rect x="2" y="2" width="28" height="7" rx="1" fill="#ffd43b" stroke="' + O + '" stroke-width="0.9"/><path d="M6 5.5 h5 M13 5.5 h4 M19 5.5 h7" stroke="#c2410c" stroke-width="1.4"/>' +
          '<rect x="3.5" y="12" width="25" height="20" rx="2" fill="#16213d" stroke="' + O + '" stroke-width="1.1"/>' +
          '<rect x="8" y="24" width="3" height="3" fill="#ffd43b"/><rect x="11" y="24" width="3" height="3" fill="#ffd43b"/><rect x="18" y="17" width="3" height="3" fill="#ff6b6b"/><rect x="21" y="20" width="3" height="3" fill="#ff6b6b"/><rect x="15" y="20" width="3" height="3" fill="#ff6b6b"/>' +
          '<path d="M5 29 h22" stroke="#69db7c" stroke-width="1.2"/><path d="M5 14.5 l5 3" stroke="#fff" stroke-opacity="0.35" stroke-width="1.2"/></g>';
        s += boite(k, 0.1, 0.55, 0.95, 0.8, 0.35, 0.1, nuance(t, 0.12), 1.5);
        var j = P(0.3, 0.72, 1.05);
        s += ligne([j, [j[0], j[1] - 8]], O, 2.6) + rond(j[0], j[1] - 9, 3, '#e03131');
        [[0.58, 0.66, '#ffd43b'], [0.74, 0.7, '#4dabf7'], [0.66, 0.8, '#69db7c']].forEach(function (b) { var q = P(b[0], b[1], 1.05); s += '<ellipse cx="' + n1(q[0]) + '" cy="' + n1(q[1]) + '" rx="2.6" ry="1.4" fill="' + b[2] + '" stroke="' + O + '" stroke-width="0.8"/>'; });
        return s;
      } },
    coffreJouets: { nom: 'Coffre à jouets', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 1.0, t: 'brique', chez: 'jeux', usage: 'jouer',
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.08, 0.15, 0.84, 0.7);
        s += poly([P(0.08, 0.15, 0.5), P(0.92, 0.15, 0.5), P(0.92, 0.03, 0.98), P(0.08, 0.03, 0.98)], nuance(t, 0.06), 2);
        s += boite(k, 0.08, 0.15, 0, 0.84, 0.7, 0.5, t, 2);
        s += '<g transform="' + face(k, 0.08, 0.85, 0.5) + '"><path d="M16.8 4 l2 4.4 4.8 .6 -3.5 3.3 .9 4.7 -4.2 -2.3 -4.2 2.3 .9 -4.7 -3.5 -3.3 4.8 -.6z" fill="#ffd43b" stroke="' + O + '" stroke-width="0.8"/></g>';
        s += boite(k, 0.16, 0.24, 0.5, 0.2, 0.2, 0.2, '#4f6e9a', 1.5) + boite(k, 0.48, 0.26, 0.5, 0.06, 0.06, 0.34, '#d8a73a', 1);
        var b = P(0.66, 0.5, 0.62);
        s += rond(b[0], b[1], 8, '#e03131', 1.2) + '<path d="M' + n1(b[0] - 8) + ' ' + n1(b[1]) + ' Q' + n1(b[0]) + ' ' + n1(b[1] + 5) + ' ' + n1(b[0] + 8) + ' ' + n1(b[1]) + '" fill="none" stroke="#fff" stroke-width="1.6"/>';
        return s;
      } },
    ballon: { nom: 'Ballon', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 0.5, t: 'brique', chez: 'jeux', lieu: 'partout', usage: 'jouer',
      dessin: function (k, t) {
        var c = k.P(0.5, 0.5, 0), x = c[0], y = c[1];
        return '<ellipse cx="' + n1(x) + '" cy="' + n1(y) + '" rx="11" ry="5" fill="#000" opacity="0.2"/>' + rond(x, y - 10, 10, t, 1.4) +
          '<path d="M' + n1(x - 10) + ' ' + n1(y - 10) + ' Q' + n1(x) + ' ' + n1(y - 4) + ' ' + n1(x + 10) + ' ' + n1(y - 10) + ' M' + n1(x) + ' ' + n1(y - 20) + ' Q' + n1(x - 6) + ' ' + n1(y - 10) + ' ' + n1(x) + ' ' + n1(y) + '" fill="none" stroke="#fbf3e6" stroke-width="2"/>' +
          '<path d="M' + n1(x - 5) + ' ' + n1(y - 15) + ' q2 -2 5 -2" stroke="#fff" stroke-opacity="0.7" stroke-width="1.4" fill="none" stroke-linecap="round"/>';
      } },
    cible: { nom: 'Cible', rayon: 'deco', plan: 'mur', w: 1, h: 0.95, z: 1.35, t: 'brique', chez: 'jeux',
      dessin: function (k, t) {
        var s = '<g transform="' + plan(k, [0, 0, k.z + 0.95], [1, 0, 0], [0, 0, -1]) + '">';
        [[17, '#3a2c22'], [15, '#fbf3e6'], [11.5, t], [8, '#fbf3e6'], [4.5, t], [1.6, '#ffd43b']].forEach(function (r) { s += rond(20, 19, r[0], r[1], 0.9); });
        s += '<path d="M22 17 l9 -6 M14 22 l-9 3" stroke="' + O + '" stroke-width="1.4"/><path d="M31 11 l2 -3 M31 11 l3 0 M5 25 l-2 -2 M5 25 l-1 3" stroke="#4f6e9a" stroke-width="1.4"/>';
        return s + '</g>';
      } },
    // ----- salle des trophées -----
    vitrine: { nom: 'Vitrine', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 2.15, t: 'chocolat', chez: 'trophees', usage: 'admirer',
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.06, 0.1, 0.88, 0.75);
        s += boite(k, 0.06, 0.1, 0, 0.88, 0.75, 0.32, t, 2) + boite(k, 0.1, 0.12, 0.32, 0.8, 0.7, 1.55, '#2b211b', 1);
        [0.84, 1.36].forEach(function (z) { s += boite(k, 0.1, 0.12, z, 0.8, 0.7, 0.04, nuance(t, 0.15), 1); });
        var cs = ['#e9b949', '#c0c6cc', '#c98d55'], vraies = k.env.coupes;
        [0.32, 0.88, 1.4].forEach(function (z, r) { [0.34, 0.68].forEach(function (u, q) {
          var c = vraies ? vraies[k.env.cv++] : cs[(r + q) % 3], b = P(u, 0.48, z);
          if (c) s += coupe(b[0], b[1], 1.05, c);
        }); });
        s += poly([P(0.06, 0.85, 0.32), P(0.94, 0.85, 0.32), P(0.94, 0.85, 1.87), P(0.06, 0.85, 1.87)], '#cfe8f5', 1, 0, ' fill-opacity="0.16"');
        s += poly([P(0.94, 0.1, 0.32), P(0.94, 0.85, 0.32), P(0.94, 0.85, 1.87), P(0.94, 0.1, 1.87)], '#cfe8f5', 1, 0, ' fill-opacity="0.12"');
        s += ligne([P(0.2, 0.85, 1.5), P(0.45, 0.85, 1.8)], '#fff', 1.6, ' opacity="0.55"') + ligne([P(0.25, 0.85, 1.2), P(0.4, 0.85, 1.38)], '#fff', 1.2, ' opacity="0.45"');
        [[0.06, 0.81], [0.88, 0.81], [0.88, 0.1]].forEach(function (p) { s += boite(k, p[0], p[1], 0.32, 0.06, 0.04, 1.55, t, 0.5); });
        s += boite(k, 0.04, 0.08, 1.87, 0.92, 0.79, 0.22, t, 2);
        s += '<g transform="' + face(k, 0.04, 0.87, 2.09) + '"><path d="M14 4 h9 M18.5 1.5 v5" stroke="#e9b949" stroke-width="1.4"/></g>';
        return s;
      } },
    piedestal: { nom: 'Piédestal', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 1.6, t: 'creme', chez: 'trophees', usage: 'admirer',
      dessin: function (k, t) {
        var s = ombreSol(k, 0.16, 0.16, 0.68, 0.68);
        s += boite(k, 0.16, 0.16, 0, 0.68, 0.68, 0.12, nuance(t, -0.1), 2) + boite(k, 0.24, 0.24, 0.12, 0.52, 0.52, 0.72, t, 1.5);
        s += '<g transform="' + face(k, 0.24, 0.76, 0.84) + '"><path d="M5 2 V27 M10.4 2 V27 M15.8 2 V27" stroke="' + nuance(t, -0.18) + '" stroke-width="1"/><rect x="3" y="11" width="15" height="6" rx="1" fill="#d8a73a" stroke="' + O + '" stroke-width="0.7"/></g>';
        s += boite(k, 0.16, 0.16, 0.84, 0.68, 0.68, 0.1, nuance(t, -0.1), 2);
        var b = k.P(0.5, 0.5, 0.94);
        var cp = k.env.coupes ? k.env.coupes.filter(function (c) { return c === '#e9b949'; })[0] || k.env.coupes[0] : '#e9b949';
        if (cp) s += '<circle cx="' + n1(b[0]) + '" cy="' + n1(b[1] - 15) + '" r="22" fill="#ffd43b" opacity="0.13"/>' + coupe(b[0], b[1], 1.9, cp);
        return s;
      } },
    ecu: { nom: 'Écu', rayon: 'deco', plan: 'mur', w: 1, h: 1.05, z: 1.3, t: 'brique', chez: 'trophees',
      dessin: function (k, t) {
        var s = '<g transform="' + plan(k, [0, 0, k.z + 1.05], [1, 0, 0], [0, 0, -1]) + '">';
        s += '<path d="M4 4 L36 40 M36 4 L4 40" stroke="' + O + '" stroke-width="3.6" stroke-linecap="round"/><path d="M4 4 L36 40 M36 4 L4 40" stroke="#c0c6cc" stroke-width="1.8" stroke-linecap="round"/>';
        s += '<path d="M8 4 H32 V20 Q32 34 20 41 Q8 34 8 20Z" fill="' + t + '" stroke="' + O + '" stroke-width="1.6"/>' +
          '<path d="M8 15 L20 25 L32 15 V20 L20 30 L8 20Z" fill="#e9b949" stroke="' + O + '" stroke-width="0.9"/>' +
          '<path d="M20 6.5 l1.5 3 3.3 .4 -2.4 2.3 .6 3.2 -3 -1.6 -3 1.6 .6 -3.2 -2.4 -2.3 3.3 -.4z" fill="#ffd43b" stroke="' + O + '" stroke-width="0.7"/>';
        return s + '</g>';
      } },
    // ----- jardin -----
    arbre: { nom: 'Arbre', rayon: 'meubles', plan: 'sol', w: 1, d: 1, h: 2.85, t: 'foret', chez: 'jardin', lieu: 'dehors', usage: 'sieste',
      dessin: function (k, t) {
        var c = k.P(0.5, 0.5, 0), s = '<ellipse cx="' + n1(c[0] + 6) + '" cy="' + n1(c[1] + 2) + '" rx="34" ry="15" fill="#000" opacity="0.18"/>';
        s += cylindre(k, 0.5, 0.5, 0, 0.16, 1.25, '#7a5232', 0.1, false);
        var f = k.P(0.5, 0.5, 1.85), x = f[0], y = f[1], cf = nuance(t, -0.18), cc = nuance(t, 0.18);
        var B = [[-17, 8, 15, cf], [17, 7, 15, cf], [0, -16, 18, t], [-14, -4, 16, t], [15, -5, 16, t], [0, 6, 17, t]];
        B.forEach(function (b) { s += '<circle cx="' + n1(x + b[0]) + '" cy="' + n1(y + b[1]) + '" r="' + n1(b[2] + 1.6) + '" fill="' + O + '"/>'; });
        B.forEach(function (b) { s += '<circle cx="' + n1(x + b[0]) + '" cy="' + n1(y + b[1]) + '" r="' + b[2] + '" fill="' + b[3] + '"/>'; });
        s += '<circle cx="' + n1(x - 6) + '" cy="' + n1(y - 14) + '" r="8" fill="' + cc + '"/><circle cx="' + n1(x + 9) + '" cy="' + n1(y - 9) + '" r="6" fill="' + cc + '"/>';
        [[-10, 2], [9, 1], [2, 13], [-3, -21], [17, -10]].forEach(function (p) { s += rond(x + p[0], y + p[1], 2.6, '#e03131', 0.8); });
        return s;
      } },
    banc: { nom: 'Banc', rayon: 'meubles', plan: 'sol', w: 2, d: 1, h: 1.05, t: 'miel', chez: 'jardin', lieu: 'partout', usage: 'sieste', quatre: true,
      dessin: function (k, t) {
        var s = ombreSol(k, 0.1, 0.2, 1.8, 0.65), fer = '#3a3b40';
        [[0.18, 0.28], [1.72, 0.28], [0.18, 0.74], [1.72, 0.74]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.1, 0.08, 0.45, fer, 1); });
        s += boite(k, 0.18, 0.2, 0.45, 0.1, 0.08, 0.55, fer, 1) + boite(k, 1.72, 0.2, 0.45, 0.1, 0.08, 0.55, fer, 1);
        [0.62, 0.82].forEach(function (z) { s += boite(k, 0.1, 0.22, z, 1.8, 0.05, 0.13, t, 1.5); });
        [0.28, 0.48, 0.68].forEach(function (v) { s += boite(k, 0.1, v, 0.45, 1.8, 0.17, 0.06, t, 1.5); });
        return s;
      } },
    massif: { nom: 'Massif de fleurs', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 0.75, t: 'brique', chez: 'jardin', lieu: 'dehors', usage: 'renifler',
      dessin: function (k, t) {
        var P = k.P, s = boite(k, 0.06, 0.06, 0, 0.88, 0.88, 0.18, '#a8a29a', 2.5);
        s += poly([P(0.14, 0.14, 0.18), P(0.86, 0.14, 0.18), P(0.86, 0.86, 0.18), P(0.14, 0.86, 0.18)], '#5c3d28', 3, 1);
        [[0.3, 0.3], [0.7, 0.28], [0.28, 0.7], [0.5, 0.5], [0.5, 0.8], [0.74, 0.7]].forEach(function (q, n) {
          var b = P(q[0], q[1], 0.18), hg = 12 + (n % 3) * 3, cf = n % 2 ? t : '#f5c542';
          s += '<path d="M' + n1(b[0]) + ' ' + n1(b[1]) + ' V' + n1(b[1] - hg) + '" stroke="#3f6b3a" stroke-width="1.6"/>' +
            '<path d="M' + n1(b[0]) + ' ' + n1(b[1] - 4) + ' q-5 -2 -6 -6 q5 0 6 4" fill="#5a9a4f" stroke="' + O + '" stroke-width="0.7"/>';
          for (var a = 0; a < 5; a++) { var an = a * 1.2566; s += rond(b[0] + Math.cos(an) * 3, b[1] - hg + Math.sin(an) * 3, 2.4, cf, 0.6); }
          s += '<circle cx="' + n1(b[0]) + '" cy="' + n1(b[1] - hg) + '" r="1.5" fill="' + (n % 2 ? '#ffe066' : '#c2410c') + '"/>';
        });
        return s;
      } },
    bassin: { nom: 'Bassin', rayon: 'meubles', plan: 'sol', w: 2, d: 2, h: 0.3, t: '#5aa0d0', chez: 'jardin', lieu: 'dehors', usage: 'renifler',
      dessin: function (k, t) {
        var P = k.P, s = boite(k, 0.08, 0.08, 0, 1.84, 1.84, 0.2, '#a8a29a', 8);
        s += poly([P(0.26, 0.26, 0.2), P(1.74, 0.26, 0.2), P(1.74, 1.74, 0.2), P(0.26, 1.74, 0.2)], t, 10, 1.2);
        s += '<g transform="' + plan(k, [0.26, 0.26, 0.2], [1, 0, 0], [0, 1, 0]) + '">' +
          '<path d="M8 14 h14 M30 42 h16 M12 50 h10" stroke="#d6efff" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>' +
          '<ellipse cx="44" cy="16" rx="8" ry="7" fill="#5a9a4f" stroke="' + O + '" stroke-width="1"/><path d="M44 16 L52 13" stroke="#3f6b3a" stroke-width="1.2"/>' +
          '<ellipse cx="18" cy="38" rx="6" ry="5.5" fill="#6cae5c" stroke="' + O + '" stroke-width="1"/>' + rond(18, 37, 2.2, '#f7a8c4', 0.6) +
          '<path d="M33 28 q4 -3 8 0 q-4 3 -8 0z M33 28 l-3 -2 v4z" fill="#ff922b" stroke="' + O + '" stroke-width="0.7"/></g>';
        return s;
      } },
    lanterne: { nom: 'Lanterne', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 1.75, t: '#3a3b40', chez: 'jardin', lieu: 'partout', lumiere: { u: 0.5, v: 0.5, z: 1.3, r: 2.2 },
      dessin: function (k, t) {
        var P = k.P, c = P(0.5, 0.5, 0), s = '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="12" ry="6" fill="#000" opacity="0.2"/>';
        s += cylindre(k, 0.5, 0.5, 0, 0.14, 0.08, t) + cylindre(k, 0.5, 0.5, 0.08, 0.04, 1.02, t, null, false);
        s += boite(k, 0.33, 0.33, 1.07, 0.34, 0.34, 0.04, t, 1) + boite(k, 0.36, 0.36, 1.11, 0.28, 0.28, 0.36, '#ffe9a8', 1);
        var l = P(0.5, 0.5, 1.28);
        s += '<circle cx="' + n1(l[0]) + '" cy="' + n1(l[1]) + '" r="15" fill="#ffd43b" opacity="0.18"/><ellipse cx="' + n1(l[0]) + '" cy="' + n1(l[1] + 2) + '" rx="2.4" ry="4" fill="#ff922b"/>';
        [[0.64, 0.36], [0.64, 0.64], [0.36, 0.64]].forEach(function (q) { s += ligne([P(q[0], q[1], 1.11), P(q[0], q[1], 1.47)], t, 1.6); });
        var p1 = P(0.68, 0.32, 1.5), p2 = P(0.68, 0.68, 1.5), p3 = P(0.32, 0.68, 1.5), sm = P(0.5, 0.5, 1.7);
        s += boite(k, 0.32, 0.32, 1.47, 0.36, 0.36, 0.03, t, 1) + poly([p1, p2, sm], nuance(t, -0.1), 1) + poly([p2, p3, sm], nuance(t, 0.15), 1) + rond(sm[0], sm[1] - 2, 2.2, t);
        return s;
      } }
  });
  // ---------- Salle de bain et entrée (5.73, demandé par l'utilisateur) ----------
  Object.assign(MEUBLES, {
    // ----- salle de bain -----
    baignoire: { nom: 'Baignoire', rayon: 'meubles', plan: 'sol', quatre: true, w: 2, d: 1, h: 0.85, t: 'blanc', chez: 'sdb', usage: 'bain',
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.04, 0.06, 1.92, 0.88), or = '#d8a73a';
        [[0.14, 0.14], [1.74, 0.14], [0.14, 0.74], [1.74, 0.74]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.12, 0.12, 0.14, or, 1); });
        s += boite(k, 0.04, 0.06, 0.14, 1.92, 0.88, 0.62, t, 6);
        // l'eau et la mousse dans la cuve
        s += poly([P(0.18, 0.2, 0.76), P(1.82, 0.2, 0.76), P(1.82, 0.8, 0.76), P(0.18, 0.8, 0.76)], '#a9d8f0', 7, 1);
        [[0.5, 0.45, 5], [0.72, 0.62, 3.6], [1.1, 0.4, 4.4], [1.35, 0.6, 3], [0.9, 0.55, 2.6]].forEach(function (b) {
          var c = P(b[0], b[1], 0.78); s += '<circle cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" r="' + b[2] + '" fill="#fff" stroke="#9cc6dc" stroke-width="0.8"/>';
        });
        // le robinet au bout
        s += cylindre(k, 1.8, 0.5, 0.76, 0.05, 0.26, '#b8c4cc', null, false) + boite(k, 1.62, 0.46, 0.98, 0.2, 0.08, 0.05, '#b8c4cc', 1);
        var r = P(1.8, 0.5, 1.02); s += rond(r[0] - 6, r[1] - 1, 2, '#e5533d', 0.7) + rond(r[0] + 6, r[1] + 1, 2, '#4dabf7', 0.7);
        return s;
      } },
    lavabo: { nom: 'Lavabo', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 1.0, t: 'blanc', chez: 'sdb', usage: 'boire',
      dessin: function (k, t) {
        var P = k.P, c0 = P(0.5, 0.4, 0), s = '<ellipse cx="' + n1(c0[0]) + '" cy="' + n1(c0[1]) + '" rx="14" ry="7" fill="#000" opacity="0.16"/>';
        s += cylindre(k, 0.5, 0.4, 0, 0.13, 0.72, t, 0.09, false);
        s += boite(k, 0.08, 0.06, 0.72, 0.84, 0.66, 0.16, t, 5);
        var c = P(0.5, 0.42, 0.88);
        s += '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="15" ry="7.5" fill="#a9d8f0" stroke="' + O + '" stroke-width="1"/><circle cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" r="1.3" fill="#6b7785"/>';
        s += cylindre(k, 0.5, 0.14, 0.88, 0.04, 0.18, '#b8c4cc', null, false);
        var r = P(0.5, 0.2, 1.04); s += ligne([P(0.5, 0.14, 1.04), r], '#b8c4cc', 3) + ligne([P(0.5, 0.14, 1.04), r], O, 0.6);
        s += boite(k, 0.72, 0.12, 0.88, 0.14, 0.1, 0.07, '#f4a6c0', 1);
        return s;
      } },
    serviettes: { nom: 'Porte-serviettes', rayon: 'deco', plan: 'mur', w: 1, h: 0.9, z: 1.0, t: 'sauge', chez: 'sdb',
      dessin: function (k, t) {
        var s = '<g transform="' + plan(k, [0, 0, k.z + 0.9], [1, 0, 0], [0, 0, -1]) + '">';
        s += '<rect x="5" y="2" width="3" height="6" rx="1" fill="#9aa6b0" stroke="' + O + '" stroke-width="0.8"/><rect x="32" y="2" width="3" height="6" rx="1" fill="#9aa6b0" stroke="' + O + '" stroke-width="0.8"/>';
        s += '<rect x="3" y="5" width="34" height="3" rx="1.5" fill="#b8c4cc" stroke="' + O + '" stroke-width="1"/>';
        s += '<path d="M8 7 H32 V30 Q32 33 29 33 H11 Q8 33 8 30Z" fill="' + t + '" stroke="' + O + '" stroke-width="1.3"/>';
        s += '<path d="M8 25 H32 M8 28 H32" stroke="' + nuance(t, 0.3) + '" stroke-width="1.4"/><path d="M10 9 V23" stroke="' + nuance(t, -0.15) + '" stroke-width="1"/>';
        s += '<path d="M18 7 H28 V20 Q28 22 26 22 H20 Q18 22 18 20Z" fill="' + nuance(t, 0.35) + '" stroke="' + O + '" stroke-width="1"/>';
        return s + '</g>';
      } },
    panierLinge: { nom: 'Panier à linge', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 0.85, t: 'sable', chez: 'sdb',
      dessin: function (k, t) {
        var P = k.P, c = P(0.5, 0.5, 0), s = '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="16" ry="8" fill="#000" opacity="0.18"/>';
        s += cylindre(k, 0.5, 0.5, 0, 0.27, 0.62, t, 0.31, false);
        for (var z = 0.12; z < 0.6; z += 0.14) { var a = P(0.5, 0.5, z); s += '<path d="M' + n1(a[0] - 11) + ' ' + n1(a[1] + 4) + ' Q' + n1(a[0]) + ' ' + n1(a[1] + 9) + ' ' + n1(a[0] + 11) + ' ' + n1(a[1] + 4) + '" stroke="' + nuance(t, -0.25) + '" stroke-width="1" fill="none"/>'; }
        var h = P(0.5, 0.5, 0.62);
        s += '<ellipse cx="' + n1(h[0]) + '" cy="' + n1(h[1]) + '" rx="14" ry="7" fill="' + nuance(t, -0.3) + '" stroke="' + O + '" stroke-width="' + EP + '"/>';
        s += '<path d="M' + n1(h[0] - 10) + ' ' + n1(h[1]) + ' q4 -9 10 -5 q5 -5 9 2 q-8 6 -19 3z" fill="#7f9bb0" stroke="' + O + '" stroke-width="1"/>' +
          '<path d="M' + n1(h[0] + 2) + ' ' + n1(h[1] - 3) + ' q3 -8 8 -6 l1 6z" fill="#e3b3b8" stroke="' + O + '" stroke-width="1"/>';
        return s;
      } },
    canard: { nom: 'Canard en plastique', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 0.45, t: 'citron', chez: 'sdb', lieu: 'partout', usage: 'jouer',
      dessin: function (k, t) {
        var c = k.P(0.5, 0.5, 0), x = c[0], y = c[1], f = nuance(t, -0.2);
        var s = '<ellipse cx="' + n1(x) + '" cy="' + n1(y) + '" rx="12" ry="5" fill="#000" opacity="0.18"/>';
        s += '<path d="M' + n1(x - 11) + ' ' + n1(y - 8) + ' Q' + n1(x - 12) + ' ' + n1(y) + ' ' + n1(x) + ' ' + n1(y) + ' Q' + n1(x + 11) + ' ' + n1(y) + ' ' + n1(x + 10) + ' ' + n1(y - 8) + ' Q' + n1(x + 4) + ' ' + n1(y - 11) + ' ' + n1(x - 3) + ' ' + n1(y - 9) + ' Q' + n1(x - 8) + ' ' + n1(y - 13) + ' ' + n1(x - 11) + ' ' + n1(y - 8) + 'Z" fill="' + t + '" stroke="' + O + '" stroke-width="1.3"/>';
        s += '<path d="M' + n1(x + 1) + ' ' + n1(y - 6) + ' q4 3 7 -1" stroke="' + f + '" stroke-width="1.2" fill="none"/>';
        s += rond(x + 4, y - 15, 6.5, t, 1.3) + '<path d="M' + n1(x + 9.5) + ' ' + n1(y - 15.5) + ' l5 1 l-5 2.2z" fill="#f08c00" stroke="' + O + '" stroke-width="0.9"/>' +
          '<circle cx="' + n1(x + 6) + '" cy="' + n1(y - 17) + '" r="1.2" fill="' + O + '"/>';
        return s;
      } },
    // ----- entrée -----
    porte: { nom: 'Porte d\'entrée', rayon: 'deco', plan: 'mur', w: 1, h: 2.1, z: 0.15, t: 'canard', chez: 'entree', usage: 'sortir',
      dessin: function (k, t) {
        var s = '<g transform="' + plan(k, [0, 0, k.z + 2.1], [1, 0, 0], [0, 0, -1]) + '">';
        s += '<rect x="1.5" y="0" width="37" height="90" fill="' + nuance(t, -0.25) + '" stroke="' + O + '" stroke-width="1.5"/>';
        s += '<rect x="5" y="3.5" width="30" height="86.5" rx="1" fill="' + t + '" stroke="' + O + '" stroke-width="1.3"/>';
        s += '<path d="M13 12 a7 7 0 0 1 14 0 v4 h-14z" fill="#cfe3ec" stroke="' + O + '" stroke-width="1"/><path d="M20 5 v11 M13 12 h14" stroke="' + O + '" stroke-width="0.8"/>';
        s += '<rect x="9" y="24" width="22" height="24" rx="1.5" fill="none" stroke="' + nuance(t, -0.2) + '" stroke-width="1.2"/><rect x="9" y="54" width="22" height="30" rx="1.5" fill="none" stroke="' + nuance(t, -0.2) + '" stroke-width="1.2"/>';
        s += rond(30.5, 50, 2, '#e9b949', 0.8) + '<rect x="16" y="50" width="8" height="2" rx="0.8" fill="#e9b949" stroke="' + O + '" stroke-width="0.6"/>';
        return s + '</g>';
      } },
    porteManteau: { nom: 'Porte-manteau', rayon: 'meubles', plan: 'sol', w: 1, d: 1, h: 2.1, t: 'chocolat', chez: 'entree', usage: 'sortir',
      dessin: function (k, t) {
        var P = k.P, c = P(0.5, 0.5, 0), s = '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="15" ry="7.5" fill="#000" opacity="0.16"/>';
        s += cylindre(k, 0.5, 0.5, 0, 0.22, 0.06, nuance(t, -0.1));
        var a = P(0.5, 0.5, 0.06), b = P(0.5, 0.5, 1.95);
        s += ligne([a, b], O, 5) + ligne([a, b], t, 3);
        var h = P(0.5, 0.5, 1.78);
        s += ligne([[h[0] - 9, h[1] - 6], [h[0], h[1]], [h[0] + 9, h[1] - 6]], O, 3.4) + ligne([[h[0] - 9, h[1] - 6], [h[0], h[1]], [h[0] + 9, h[1] - 6]], t, 1.6);
        // un manteau et une écharpe
        var m = P(0.5, 0.5, 1.72);
        s += '<path d="M' + n1(m[0] - 7) + ' ' + n1(m[1] + 2) + ' Q' + n1(m[0]) + ' ' + n1(m[1] - 4) + ' ' + n1(m[0] + 7) + ' ' + n1(m[1] + 2) + ' L' + n1(m[0] + 12) + ' ' + n1(m[1] + 38) + ' Q' + n1(m[0]) + ' ' + n1(m[1] + 42) + ' ' + n1(m[0] - 12) + ' ' + n1(m[1] + 38) + 'Z" fill="#a8483a" stroke="' + O + '" stroke-width="1.4" stroke-linejoin="round"/>';
        s += '<path d="M' + n1(m[0]) + ' ' + n1(m[1] - 1) + ' V' + n1(m[1] + 40) + '" stroke="' + O + '" stroke-width="0.8"/>' + [10, 20, 30].map(function (d) { return rond(m[0] + 2.5, m[1] + d, 1.2, '#e9b949', 0.5); }).join('');
        s += '<path d="M' + n1(m[0] - 8) + ' ' + n1(m[1] + 3) + ' Q' + n1(m[0]) + ' ' + n1(m[1] + 9) + ' ' + n1(m[0] + 8) + ' ' + n1(m[1] + 3) + ' l1 4 Q' + n1(m[0]) + ' ' + n1(m[1] + 13) + ' ' + n1(m[0] - 9) + ' ' + n1(m[1] + 7) + 'Z M' + n1(m[0] - 6) + ' ' + n1(m[1] + 8) + ' l-2 16 h5 l1 -15z" fill="#e9b949" stroke="' + O + '" stroke-width="1"/>';
        // un chapeau sur le dessus
        var c2 = P(0.5, 0.5, 1.98);
        s += '<ellipse cx="' + n1(c2[0]) + '" cy="' + n1(c2[1]) + '" rx="11" ry="4" fill="#3d5378" stroke="' + O + '" stroke-width="1.2"/>' +
          '<path d="M' + n1(c2[0] - 6) + ' ' + n1(c2[1]) + ' V' + n1(c2[1] - 9) + ' Q' + n1(c2[0]) + ' ' + n1(c2[1] - 12) + ' ' + n1(c2[0] + 6) + ' ' + n1(c2[1] - 9) + ' V' + n1(c2[1]) + 'Z" fill="#3d5378" stroke="' + O + '" stroke-width="1.2"/>' +
          '<rect x="' + n1(c2[0] - 6) + '" y="' + n1(c2[1] - 3.5) + '" width="12" height="2.4" fill="#c25b4a"/>';
        return s;
      } },
    banquette: { nom: 'Banquette à chaussures', rayon: 'meubles', plan: 'sol', quatre: true, w: 2, d: 1, h: 0.75, t: 'miel', chez: 'entree', usage: 'sieste',
      dessin: function (k, t) {
        var s = ombreSol(k, 0.04, 0.08, 1.92, 0.84), b = nuance(t, -0.15);
        [[0.06, 0.1], [1.84, 0.1]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.1, 0.1, 0.45, b, 1); });
        s += boite(k, 0.06, 0.1, 0.08, 1.88, 0.8, 0.05, b, 1.5);
        // des chaussures sur l'étagère du bas
        [[0.25, '#5c3a26'], [0.7, '#c25b4a'], [1.2, '#3d5378'], [1.55, '#4f8a46']].forEach(function (c) {
          s += boite(k, c[0], 0.3, 0.13, 0.12, 0.42, 0.1, c[1], 2) + boite(k, c[0] + 0.14, 0.3, 0.13, 0.12, 0.42, 0.1, c[1], 2);
        });
        [[0.06, 0.8], [1.84, 0.8]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.1, 0.1, 0.45, b, 1); });
        s += boite(k, 0.02, 0.06, 0.45, 1.96, 0.88, 0.1, t, 2) + coussin(k, 0.1, 0.14, 0.55, 1.8, 0.72, 0.12, k.t2 || '#7f9bb0');
        return s;
      } },
    parapluies: { nom: 'Porte-parapluies', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 1.2, t: 'ardoise', chez: 'entree',
      dessin: function (k, t) {
        var P = k.P, c = P(0.5, 0.5, 0), s = '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="12" ry="6" fill="#000" opacity="0.18"/>';
        var h = P(0.5, 0.5, 0.6);
        // les parapluies, derrière le bord du pot
        [[-6, -30, '#c25b4a'], [2, -36, '#e9b949'], [8, -27, '#4f8a46']].forEach(function (u) {
          var x = h[0] + u[0], y = h[1] + u[1], x0 = h[0] + u[0] * 0.5;
          s += '<path d="M' + n1(x0 - 2) + ' ' + n1(h[1] + 2) + ' Q' + n1(x - 7) + ' ' + n1(y + 14) + ' ' + n1(x - 1) + ' ' + n1(y + 3) + ' L' + n1(x + 1) + ' ' + n1(y + 3) +
            ' Q' + n1(x + 6) + ' ' + n1(y + 14) + ' ' + n1(x0 + 2) + ' ' + n1(h[1] + 2) + 'Z" fill="' + u[2] + '" stroke="' + O + '" stroke-width="1.2" stroke-linejoin="round"/>';
          s += '<path d="M' + n1(x0) + ' ' + n1(h[1]) + ' L' + n1(x - 1.5) + ' ' + n1(y + 8) + '" stroke="' + nuance(u[2], -0.25) + '" stroke-width="0.8"/>';
          s += '<path d="M' + n1(x) + ' ' + n1(y + 3) + ' V' + n1(y - 2) + ' a3 3 0 0 1 6 0" stroke="#5c3a26" stroke-width="2" fill="none" stroke-linecap="round"/>';
        });
        s += cylindre(k, 0.5, 0.5, 0, 0.2, 0.62, t, 0.23);
        var m = P(0.5, 0.5, 0.31); s += '<path d="M' + n1(m[0] - 11) + ' ' + n1(m[1]) + ' Q' + n1(m[0]) + ' ' + n1(m[1] + 5) + ' ' + n1(m[0] + 11) + ' ' + n1(m[1]) + '" stroke="' + nuance(t, 0.3) + '" stroke-width="1.6" fill="none"/>';
        return s;
      } },
    paillasson: { nom: 'Paillasson', rayon: 'deco', plan: 'sol', w: 2, d: 1, h: 0, plat: true, t: 'sable', chez: 'entree',
      dessin: function (k, t) {
        var s = '<g transform="' + plan(k, [0, 0, 0], [1, 0, 0], [0, 1, 0]) + '">';
        s += '<rect x="6" y="5" width="68" height="30" rx="4" fill="' + t + '" stroke="' + O + '" stroke-width="' + EP * 1.4 + '"/>';
        for (var x = 10; x < 72; x += 3) s += '<path d="M' + x + ' 8 v24" stroke="' + nuance(t, -0.12) + '" stroke-width="0.8"/>';
        s += '<rect x="10" y="9" width="60" height="22" rx="2" fill="none" stroke="' + nuance(t, -0.35) + '" stroke-width="1.6"/>';
        s += '<path d="M33 20 c-3 -4 -8 -1 -5 3 l5 4 l5 -4 c3 -4 -2 -7 -5 -3z" fill="#a8483a" stroke="' + O + '" stroke-width="0.8"/>' +
          [17, 23, 57, 63].map(function (px, n) { return rond(px, n % 2 ? 18 : 22, 2.2, nuance(t, -0.4), 0.6); }).join('');
        return s + '</g>';
      } }
  });
  // ---------- Première fournée des souhaits des testeurs (5.74, notes/souhaits-testeurs.md) ----------
  // Applique murale : un bras qui sort du mur et un abat-jour (modèle : globe, tulipe, bougeoir)
  function applique(k, t, modele) {
    var z = k.z, P = k.P, s = '<g transform="' + plan(k, [0.5, 0, z + 0.5], [1, 0, 0], [0, 0, -1]) + '"><ellipse cx="0" cy="12" rx="4.5" ry="6" fill="' + nuance(t, -0.2) + '" stroke="' + O + '" stroke-width="1.1"/></g>';
    var a = P(0.5, 0, z + 0.2), b = P(0.5, 0.28, z + 0.22), c = P(0.5, 0.28, z + 0.32);
    s += ligne([a, [b[0], b[1] + 2], b], O, 3.4) + ligne([a, [b[0], b[1] + 2], b], modele === 'bougeoir' ? '#d8a73a' : '#3a2c22', 1.6);
    var halo = k.env.nuit ? '<circle cx="' + n1(c[0]) + '" cy="' + n1(c[1] - 3) + '" r="12" fill="#ffd43b" opacity="0.18"/>' : '';
    if (modele === 'globe') {
      s += halo + '<circle cx="' + n1(c[0]) + '" cy="' + n1(c[1] - 3) + '" r="7.5" fill="' + (k.env.nuit ? '#fff3bf' : t) + '" stroke="' + O + '" stroke-width="' + EP + '"/>' +
        '<path d="M' + n1(c[0] - 4) + ' ' + n1(c[1] - 6) + ' q2 -3 5 -3" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity="0.8"/>';
    } else if (modele === 'tulipe') {
      s += halo + '<path d="M' + n1(c[0] - 8) + ' ' + n1(c[1] - 10) + ' Q' + n1(c[0] - 7) + ' ' + n1(c[1] + 1) + ' ' + n1(c[0]) + ' ' + n1(c[1] + 1) + ' Q' + n1(c[0] + 7) + ' ' + n1(c[1] + 1) + ' ' + n1(c[0] + 8) + ' ' + n1(c[1] - 10) +
        ' Q' + n1(c[0] + 4) + ' ' + n1(c[1] - 7) + ' ' + n1(c[0]) + ' ' + n1(c[1] - 10) + ' Q' + n1(c[0] - 4) + ' ' + n1(c[1] - 7) + ' ' + n1(c[0] - 8) + ' ' + n1(c[1] - 10) + 'Z" fill="' + t + '" stroke="' + O + '" stroke-width="' + EP + '" stroke-linejoin="round"/>' +
        '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1] + 2) + '" rx="2.2" ry="1.6" fill="#fff3bf" stroke="' + O + '" stroke-width="0.7"/>';
    } else {
      s += '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1] + 2) + '" rx="6" ry="2.4" fill="#d8a73a" stroke="' + O + '" stroke-width="1"/>' +
        '<rect x="' + n1(c[0] - 2.4) + '" y="' + n1(c[1] - 9) + '" width="4.8" height="11" rx="1" fill="' + t + '" stroke="' + O + '" stroke-width="1"/>' + halo +
        '<path d="M' + n1(c[0]) + ' ' + n1(c[1] - 16) + ' q3.5 4 0 6.5 q-3.5 -2.5 0 -6.5z" fill="#ffb02e" stroke="#c2410c" stroke-width="0.6"/>';
    }
    return s;
  }
  Object.assign(MEUBLES, {
    // ----- appliques (toutes les pièces) -----
    appliqueGlobe: { nom: 'Applique globe', rayon: 'deco', plan: 'mur', w: 1, h: 0.6, z: 1.55, t: 'creme', lumiere: { u: 0.5, v: 0.28, zO: 0.3, r: 2.2 },
      dessin: function (k, t) { return applique(k, t, 'globe'); } },
    appliqueTulipe: { nom: 'Applique tulipe', rayon: 'deco', plan: 'mur', w: 1, h: 0.6, z: 1.55, t: 'sauge', lumiere: { u: 0.5, v: 0.28, zO: 0.3, r: 2.2 },
      dessin: function (k, t) { return applique(k, t, 'tulipe'); } },
    appliqueBougeoir: { nom: 'Applique bougeoir', rayon: 'deco', plan: 'mur', w: 1, h: 0.6, z: 1.55, t: 'blanc', lumiere: { u: 0.5, v: 0.28, zO: 0.4, r: 1.8, c: '#ffb45c' },
      dessin: function (k, t) { return applique(k, t, 'bougeoir'); } },
    // ----- cuisine -----
    hautCuisine: { nom: 'Meuble haut', rayon: 'meubles', plan: 'mur', w: 2, h: 0.75, z: 1.55, t: 'sauge', chez: 'cuisine',
      dessin: function (k, t) {
        var z = k.z, s = boite(k, 0.02, 0, z, 1.96, 0.42, 0.75, t, 2);
        s += '<g transform="' + face(k, 0.02, 0.42, z + 0.75) + '">';
        [2, 21.6, 41.2, 60.8].forEach(function (x) {
          s += '<rect x="' + x + '" y="2.5" width="17.6" height="25" rx="1.5" fill="' + nuance(t, 0.08) + '" stroke="' + O + '" stroke-width="1"/>' +
            '<rect x="' + (x + 3) + '" y="6" width="11.6" height="18" rx="1" fill="none" stroke="' + nuance(t, -0.18) + '" stroke-width="0.9"/>';
        });
        s += rond(17, 15, 1.3, '#e9b949', 0.6) + rond(25, 15, 1.3, '#e9b949', 0.6) + rond(56, 15, 1.3, '#e9b949', 0.6) + rond(64.4, 15, 1.3, '#e9b949', 0.6) + '</g>';
        return s;
      } },
    casseroles: { nom: 'Casseroles suspendues', rayon: 'deco', plan: 'mur', w: 1, h: 0.8, z: 1.35, t: '#c9733f', chez: 'cuisine',
      dessin: function (k, t) {
        var s = '<g transform="' + plan(k, [0, 0, k.z + 0.8], [1, 0, 0], [0, 0, -1]) + '">';
        s += '<rect x="2" y="2" width="36" height="3" rx="1.5" fill="#9aa6b0" stroke="' + O + '" stroke-width="1"/>' + rond(3.5, 3.5, 1.4, '#6b7785', 0.6) + rond(36.5, 3.5, 1.4, '#6b7785', 0.6);
        [[9, 8, 12], [21, 10, 15], [32, 6.5, 10]].forEach(function (c) {
          var x = c[0], r = c[1], y = c[2] + r;
          s += '<path d="M' + x + ' 5 v' + (c[2] - 3) + '" stroke="' + O + '" stroke-width="1"/><rect x="' + (x - 1.4) + '" y="' + (c[2] - 2) + '" width="2.8" height="' + (r * 0.9) + '" rx="1" fill="#3a2c22" stroke="' + O + '" stroke-width="0.6"/>';
          s += '<circle cx="' + x + '" cy="' + (y + r * 0.6) + '" r="' + r + '" fill="' + t + '" stroke="' + O + '" stroke-width="1.2"/><circle cx="' + x + '" cy="' + (y + r * 0.6) + '" r="' + (r * 0.68) + '" fill="' + nuance(t, -0.2) + '"/>' +
            '<path d="M' + (x - r * 0.45) + ' ' + (y + r * 0.2) + ' q' + (r * 0.3) + ' ' + (-r * 0.3) + ' ' + (r * 0.6) + ' ' + (-r * 0.25) + '" stroke="#fff" stroke-width="0.9" fill="none" opacity="0.6"/>';
        });
        return s + '</g>';
      } },
    vaisselier: { nom: 'Étagère à assiettes', rayon: 'deco', plan: 'mur', w: 1, h: 0.85, z: 1.35, t: 'miel', chez: 'cuisine',
      dessin: function (k, t) {
        var z = k.z, s = boite(k, 0.04, 0, z, 0.92, 0.26, 0.06, t, 1.2) + boite(k, 0.04, 0, z + 0.42, 0.92, 0.26, 0.06, t, 1.2);
        s += '<g transform="' + face(k, 0.04, 0.2, z + 0.88) + '">';
        [5, 13, 21, 29].forEach(function (x, n) { var c = ['#f6f1e7', '#a7c8de', '#f6f1e7', '#eeb08c'][n]; s += '<ellipse cx="' + (x + 1) + '" cy="9" rx="4" ry="7.5" fill="' + c + '" stroke="' + O + '" stroke-width="0.9"/><ellipse cx="' + (x + 1) + '" cy="9" rx="2.2" ry="4.4" fill="none" stroke="' + nuance(c, -0.2) + '" stroke-width="0.7"/>'; });
        [7, 19, 30].forEach(function (x, n) {
          var c = ['#c25b4a', '#4f8a46', '#3d5378'][n];
          s += '<path d="M' + x + ' 24 h7 v4.5 q0 3 -3.5 3 q-3.5 0 -3.5 -3z" fill="' + c + '" stroke="' + O + '" stroke-width="0.9"/><path d="M' + (x + 7) + ' 25.5 a2 2 0 0 1 0 3.5" stroke="' + O + '" stroke-width="0.9" fill="none"/>';
        });
        return s + '</g>';
      } },
    // ----- chambre -----
    litDouble: { nom: 'Grand lit', rayon: 'meubles', plan: 'sol', quatre: true, w: 2, d: 2, h: 1.0, t: 'framboise', chez: 'chambre', usage: 'dormir',
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.02, 0.02, 1.96, 1.96);
        [[0.04, 0.04], [1.86, 0.04], [0.04, 1.86], [1.86, 1.86]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.1, 0.1, 0.12, BOIS_S, 1); });
        s += boite(k, 0, 0, 0.12, 2, 0.14, 0.92, BOIS, 3);
        s += '<g transform="' + face(k, 0, 0.14, 1.04) + '"><path d="M10 26 Q40 2 70 26" fill="none" stroke="' + BOIS_C + '" stroke-width="2.6"/>' + rond(40, 12, 3, '#d8a73a', 0.8) + '</g>';
        s += boite(k, 0.02, 0.14, 0.12, 1.96, 1.84, 0.2, BOIS, 2) + boite(k, 0.06, 0.16, 0.32, 1.88, 1.76, 0.14, '#f3eadb', 3);
        s += coussin(k, 0.14, 0.2, 0.46, 0.8, 0.34, 0.13, '#fbf3e6') + coussin(k, 1.06, 0.2, 0.46, 0.8, 0.34, 0.13, '#fbf3e6');
        s += boite(k, 0.04, 0.66, 0.36, 1.92, 1.3, 0.16, t, 5);
        [1.05, 1.45].forEach(function (v) { s += ligne([P(0.1, v, 0.52), P(1.9, v, 0.52)], nuance(t, 0.3), 2); });
        s += boite(k, 0.04, 0.66, 0.52, 1.92, 0.2, 0.03, '#fbf3e6', 2);
        s += boite(k, 0, 1.86, 0.12, 2, 0.12, 0.44, BOIS, 2.5);
        return s;
      } },
    coiffeuse: { nom: 'Coiffeuse', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 1.95, t: 'creme', chez: 'chambre',
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.04, 0.1, 0.92, 0.7);
        [[0.06, 0.12], [0.84, 0.12], [0.06, 0.7], [0.84, 0.7]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.08, 0.08, 0.62, nuance(t, -0.15), 1); });
        s += boite(k, 0.04, 0.1, 0.62, 0.92, 0.7, 0.16, t, 2);
        s += '<g transform="' + face(k, 0.04, 0.8, 0.78) + '"><rect x="4" y="1.5" width="28.8" height="4" rx="1" fill="' + nuance(t, 0.08) + '" stroke="' + O + '" stroke-width="0.8"/>' + rond(18.4, 3.5, 1.2, '#e9b949', 0.5) + '</g>';
        // le miroir debout au fond, dans son cadre
        s += boite(k, 0.14, 0.12, 0.78, 0.72, 0.06, 1.12, t, 3);
        s += '<g transform="' + face(k, 0.14, 0.18, 1.88) + '"><ellipse cx="14.4" cy="21" rx="11.5" ry="18" fill="#cfe3ec" stroke="' + O + '" stroke-width="1"/>' +
          '<path d="M8 14 l7 -6 M8 20 l10 -9" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity="0.85"/></g>';
        if (!k.vide) {   // sa déco d'origine, tant qu'on n'a rien choisi de poser dessus (5.78)
        // flacons et houppette sur le plateau
        s += cylindre(k, 0.3, 0.55, 0.78, 0.06, 0.14, '#e3b3b8', 0.05) + cylindre(k, 0.45, 0.6, 0.78, 0.05, 0.1, '#a99ac8') + cylindre(k, 0.72, 0.55, 0.78, 0.09, 0.04, '#f6f1e7');
        }
        return s;
      } },
    valet: { nom: 'Valet de chambre', rayon: 'meubles', plan: 'sol', w: 1, d: 1, h: 1.65, t: 'miel', chez: 'chambre',
      dessin: function (k, t) {
        var P = k.P, c = P(0.5, 0.5, 0), s = '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="16" ry="8" fill="#000" opacity="0.16"/>';
        s += boite(k, 0.2, 0.3, 0, 0.6, 0.4, 0.08, nuance(t, -0.15), 1.5);
        var a = P(0.5, 0.5, 0.08), b = P(0.5, 0.5, 1.45);
        s += ligne([a, b], O, 5) + ligne([a, b], t, 3);
        // la barre à pantalon, puis la veste sur ses épaules
        var p = P(0.5, 0.5, 0.75);
        s += '<path d="M' + n1(p[0] - 12) + ' ' + n1(p[1]) + ' h24" stroke="' + O + '" stroke-width="3.4"/><path d="M' + n1(p[0] - 12) + ' ' + n1(p[1]) + ' h24" stroke="' + t + '" stroke-width="1.6"/>';
        s += '<path d="M' + n1(p[0] - 9) + ' ' + n1(p[1] + 1) + ' h18 l-1 13 h-16z" fill="#3d5378" stroke="' + O + '" stroke-width="1.1"/>';
        var e = P(0.5, 0.5, 1.4);
        s += '<path d="M' + n1(e[0] - 14) + ' ' + n1(e[1] + 3) + ' Q' + n1(e[0]) + ' ' + n1(e[1] - 6) + ' ' + n1(e[0] + 14) + ' ' + n1(e[1] + 3) + ' L' + n1(e[0] + 12) + ' ' + n1(e[1] + 30) + ' H' + n1(e[0] - 12) + 'Z" fill="#4a5568" stroke="' + O + '" stroke-width="1.3" stroke-linejoin="round"/>';
        s += '<path d="M' + n1(e[0] - 4) + ' ' + n1(e[1] - 1) + ' L' + n1(e[0]) + ' ' + n1(e[1] + 12) + ' L' + n1(e[0] + 4) + ' ' + n1(e[1] - 1) + '" fill="#f6f1e7" stroke="' + O + '" stroke-width="0.9"/>' +
          '<path d="M' + n1(e[0] - 1.5) + ' ' + n1(e[1] + 2) + ' h3 l-0.8 7 h-1.4z" fill="#c25b4a"/>' + rond(e[0] + 2, e[1] + 18, 1.1, '#e9b949', 0.5) + rond(e[0] + 2, e[1] + 24, 1.1, '#e9b949', 0.5);
        var h = P(0.5, 0.5, 1.5); s += rond(h[0], h[1], 2.6, t, 1);
        return s;
      } },
    psyche: { nom: 'Grand miroir', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 2.05, t: 'moutarde', chez: 'chambre',
      dessin: function (k, t) {
        var s = ombreSol(k, 0.1, 0.35, 0.8, 0.3);
        s += boite(k, 0.12, 0.3, 0, 0.12, 0.36, 0.08, nuance(t, -0.2), 1) + boite(k, 0.76, 0.3, 0, 0.12, 0.36, 0.08, nuance(t, -0.2), 1);
        s += boite(k, 0.14, 0.44, 0.08, 0.08, 0.08, 1.85, t, 1) + boite(k, 0.78, 0.44, 0.08, 0.08, 0.08, 1.85, t, 1);
        s += boite(k, 0.22, 0.45, 0.2, 0.56, 0.06, 1.72, nuance(t, -0.1), 2);
        s += '<g transform="' + face(k, 0.22, 0.51, 1.92) + '"><rect x="2" y="2" width="18.4" height="64.8" rx="9" fill="#cfe3ec" stroke="' + O + '" stroke-width="1"/>' +
          '<path d="M6 16 l9 -8 M6 26 l11 -10 M10 56 l7 -6" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity="0.85"/></g>';
        return s;
      } },
    chevalBois: { nom: 'Cheval à bascule', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 1.1, t: 'brique', chez: 'chambre', lieu: 'partout', usage: 'jouer',
      dessin: function (k, t) {
        var c = k.P(0.5, 0.5, 0), s = '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="18" ry="7" fill="#000" opacity="0.18"/>';
        // profil du cheval, découpé dans le bois, posé sur ses deux patins
        var cote = function (v, sombre) {
          var col = sombre ? nuance(t, -0.25) : t, bois = sombre ? BOIS_S : BOIS;
          return '<g transform="' + plan(k, [0, v, 1.1], [1, 0, 0], [0, 0, -1]) + '">' +
            '<path d="M2 36 Q20 46 38 36" fill="none" stroke="' + O + '" stroke-width="4.6" stroke-linecap="round"/><path d="M2 36 Q20 46 38 36" fill="none" stroke="' + bois + '" stroke-width="2.6" stroke-linecap="round"/>' +
            '<path d="M11 38 L13 26 M27 38 L25 26" stroke="' + O + '" stroke-width="3.6"/><path d="M11 38 L13 26 M27 38 L25 26" stroke="' + bois + '" stroke-width="1.8"/>' +
            '<path d="M8 26 Q8 18 15 18 H25 L28 8 Q30 3 35 5 L38 11 L33 12 L31 19 Q31 27 24 27 H12 Q8 27 8 26Z" fill="' + col + '" stroke="' + O + '" stroke-width="1.2" stroke-linejoin="round"/>' +
            (sombre ? '' : '<path d="M28 7 Q25 9 26 15 M30 6 Q27 10 28 16" stroke="#f6f1e7" stroke-width="1.6" fill="none"/><circle cx="33" cy="8" r="1" fill="' + O + '"/>' +
              '<path d="M8 22 Q3 22 4 30" stroke="#f6f1e7" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="15" y="16" width="8" height="3" rx="1" fill="#d8a73a" stroke="' + O + '" stroke-width="0.6"/>') + '</g>';
        };
        return s + cote(0.38, true) + cote(0.6, false);
      } },
    tele: { nom: 'Télévision murale', rayon: 'deco', plan: 'mur', w: 1, h: 0.65, z: 1.2, t: '#2a2b30', usage: 'regarder', lumiere: { u: 0.5, v: 0.3, zO: 0.32, r: 1.4, c: '#9ad0ff' },
      dessin: function (k, t) {
        var s = boite(k, 0.03, 0, k.z, 0.94, 0.07, 0.62, t, 1.5) + '<g transform="' + plan(k, [0.03, 0.07, k.z + 0.62], [1, 0, 0], [0, 0, -1]) + '">';
        s += ecran(2.5, 2.5, 32.6, 19.8, k.env.nuit) + '<circle cx="33" cy="23.6" r="0.9" fill="#e5533d"/>';
        return s + '</g>';
      } },
    meubleTele: { nom: 'Meuble télé', rayon: 'meubles', plan: 'sol', quatre: true, w: 2, d: 1, h: 1.45, t: 'miel', usage: 'regarder', lumiere: { u: 1, v: 0.55, z: 1.0, r: 1.5, c: '#9ad0ff' },
      dessin: function (k, t) {
        var s = ombreSol(k, 0.04, 0.12, 1.92, 0.76);
        [[0.08, 0.16], [1.82, 0.16], [0.08, 0.76], [1.82, 0.76]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.1, 0.08, 0.1, BOIS_S, 1); });
        s += boite(k, 0.04, 0.12, 0.1, 1.92, 0.76, 0.48, t, 2);
        s += '<g transform="' + face(k, 0.04, 0.88, 0.58) + '"><rect x="3" y="3" width="34" height="13" rx="1.5" fill="' + nuance(t, 0.08) + '" stroke="' + O + '" stroke-width="0.9"/>' +
          '<rect x="40" y="3" width="34" height="13" rx="1.5" fill="' + nuance(t, 0.08) + '" stroke="' + O + '" stroke-width="0.9"/>' + rond(34, 9.5, 1.2, '#e9b949', 0.5) + rond(43, 9.5, 1.2, '#e9b949', 0.5) + '</g>';
        s += boite(k, 0.85, 0.4, 0.58, 0.3, 0.2, 0.05, '#3a3b40', 1) + boite(k, 0.96, 0.46, 0.63, 0.08, 0.06, 0.12, '#3a3b40', 1);
        s += boite(k, 0.3, 0.44, 0.74, 1.4, 0.08, 0.66, '#2a2b30', 2);
        s += '<g transform="' + face(k, 0.3, 0.52, 1.4) + '">' + ecran(2.5, 2.5, 51, 21.4, k.env.nuit) + '</g>';
        return s;
      } }
  });
  // Écran de télé allumé : un petit paysage (plus lumineux la nuit)
  function ecran(x, y, w, h, nuit) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="1" fill="' + (nuit ? '#bfe3ff' : '#8fc4ea') + '" stroke="' + O + '" stroke-width="0.8"/>' +
      '<path d="M' + x + ' ' + n1(y + h * 0.72) + ' Q' + n1(x + w * 0.3) + ' ' + n1(y + h * 0.5) + ' ' + n1(x + w * 0.55) + ' ' + n1(y + h * 0.66) + ' Q' + n1(x + w * 0.8) + ' ' + n1(y + h * 0.55) + ' ' + (x + w) + ' ' + n1(y + h * 0.62) +
      ' V' + (y + h) + ' H' + x + 'Z" fill="#6aa35c"/>' + '<circle cx="' + n1(x + w * 0.78) + '" cy="' + n1(y + h * 0.28) + '" r="' + n1(h * 0.13) + '" fill="#ffd43b"/>' +
      '<path d="M' + n1(x + 2) + ' ' + n1(y + 2) + ' l' + n1(w * 0.18) + ' 0" stroke="#fff" stroke-width="1" opacity="0.6"/>';
  }
  // ---------- Jardin : souhaits des testeurs (5.75) ----------
  // Une jardinière en pierre et ses fleurs (forme : rose, lavande, tulipe)
  function jardiniere(k, t, forme) {
    var P = k.P, s = boite(k, 0.06, 0.06, 0, 0.88, 0.88, 0.18, '#a8a29a', 2.5);
    s += poly([P(0.14, 0.14, 0.18), P(0.86, 0.14, 0.18), P(0.86, 0.86, 0.18), P(0.14, 0.86, 0.18)], '#5c3d28', 3, 1);
    var pts = forme === 'lavande' ? [[0.25, 0.25], [0.5, 0.22], [0.75, 0.25], [0.25, 0.5], [0.5, 0.5], [0.75, 0.5], [0.25, 0.76], [0.5, 0.78], [0.75, 0.76]]
      : [[0.3, 0.3], [0.7, 0.28], [0.28, 0.7], [0.5, 0.5], [0.5, 0.8], [0.74, 0.7]];
    pts.forEach(function (q, n) {
      var b = P(q[0], q[1], 0.18), hg = (forme === 'lavande' ? 14 : 11) + (n % 3) * 3;
      if (forme === 'lavande') {
        s += '<path d="M' + n1(b[0]) + ' ' + n1(b[1]) + ' V' + n1(b[1] - hg + 4) + '" stroke="#7c9a6a" stroke-width="1.2"/>';
        for (var g = 0; g < 4; g++) s += '<ellipse cx="' + n1(b[0] + (g % 2 ? 0.8 : -0.8)) + '" cy="' + n1(b[1] - hg + 5 - g * 2.6) + '" rx="1.6" ry="2" fill="' + (g % 2 ? t : nuance(t, -0.12)) + '" stroke="' + O + '" stroke-width="0.4"/>';
        return;
      }
      s += '<path d="M' + n1(b[0]) + ' ' + n1(b[1]) + ' V' + n1(b[1] - hg) + '" stroke="#3f6b3a" stroke-width="1.6"/>' +
        '<path d="M' + n1(b[0]) + ' ' + n1(b[1] - 3) + ' q-6 -2 -6 -8 q5 1 6 6" fill="#5a9a4f" stroke="' + O + '" stroke-width="0.7"/>';
      var c = n % 3 === 1 ? '#f6f1e7' : t, y = b[1] - hg;
      if (forme === 'tulipe') s += '<path d="M' + n1(b[0] - 3.4) + ' ' + n1(y - 5) + ' L' + n1(b[0] - 1.7) + ' ' + n1(y - 2.5) + ' L' + n1(b[0]) + ' ' + n1(y - 5.5) + ' L' + n1(b[0] + 1.7) + ' ' + n1(y - 2.5) + ' L' + n1(b[0] + 3.4) + ' ' + n1(y - 5) +
        ' Q' + n1(b[0] + 3.6) + ' ' + n1(y + 1) + ' ' + n1(b[0]) + ' ' + n1(y + 1) + ' Q' + n1(b[0] - 3.6) + ' ' + n1(y + 1) + ' ' + n1(b[0] - 3.4) + ' ' + n1(y - 5) + 'Z" fill="' + c + '" stroke="' + O + '" stroke-width="0.8" stroke-linejoin="round"/>';
      else s += rond(b[0], y, 3.6, c, 0.8) + '<path d="M' + n1(b[0] - 2) + ' ' + n1(y) + ' q2 -3 4 0 q-2 2.5 -4 0z M' + n1(b[0] - 1) + ' ' + n1(y - 1.6) + ' q1.5 -1 2.5 0.5" fill="none" stroke="' + nuance(c, -0.3) + '" stroke-width="0.7"/>';
    });
    return s;
  }
  Object.assign(MEUBLES, {
    rosier: { nom: 'Rosier', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 0.75, t: 'framboise', chez: 'jardin', lieu: 'dehors', usage: 'renifler',
      dessin: function (k, t) { return jardiniere(k, t, 'rose'); } },
    lavande: { nom: 'Lavande', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 0.75, t: 'lavande', chez: 'jardin', lieu: 'dehors', usage: 'renifler',
      dessin: function (k, t) { return jardiniere(k, t, 'lavande'); } },
    tulipes: { nom: 'Tulipes', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 0.75, t: 'corail', chez: 'jardin', lieu: 'dehors', usage: 'renifler',
      dessin: function (k, t) { return jardiniere(k, t, 'tulipe'); } },
    transat: { nom: 'Transat', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 2, h: 0.9, t: 'canard', chez: 'jardin', lieu: 'partout', usage: 'sieste',
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.12, 0.1, 0.76, 1.8), b = BOIS;
        // le dossier incliné vers le fond, l'assise jusqu'au pied
        [0.12, 0.8].forEach(function (u) {
          s += ligne([P(u + 0.04, 1.85, 0), P(u + 0.04, 0.75, 0.32), P(u + 0.04, 0.15, 0.85)], O, 4) + ligne([P(u + 0.04, 1.85, 0), P(u + 0.04, 0.75, 0.32), P(u + 0.04, 0.15, 0.85)], b, 2.2);
          s += ligne([P(u + 0.04, 0.45, 0), P(u + 0.04, 0.75, 0.32)], O, 3.4) + ligne([P(u + 0.04, 0.45, 0), P(u + 0.04, 0.75, 0.32)], b, 1.6);
        });
        s += poly([P(0.16, 0.2, 0.8), P(0.84, 0.2, 0.8), P(0.84, 0.75, 0.33), P(0.84, 1.8, 0.06), P(0.16, 1.8, 0.06), P(0.16, 0.75, 0.33)], t, 3, 1.3);
        [0.4, 0.62].forEach(function (u) { s += ligne([P(u, 0.25, 0.77), P(u, 0.75, 0.34), P(u, 1.75, 0.08)], '#f6f1e7', 2.2); });
        return s;
      } },
    tableJardin: { nom: 'Table de jardin', rayon: 'meubles', plan: 'sol', w: 1, d: 1, h: 2.2, t: 'moutarde', chez: 'jardin', lieu: 'partout', usage: 'manger',
      dessin: function (k, t) {
        var P = k.P, c = P(0.5, 0.5, 0), fer = '#3a3b40', s = '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="24" ry="12" fill="#000" opacity="0.16"/>';
        [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]].forEach(function (q) { s += ligne([P(q[0], q[1], 0), P(0.5 + (q[0] - 0.5) * 0.7, 0.5 + (q[1] - 0.5) * 0.7, 0.68)], fer, 2); });
        s += cylindre(k, 0.5, 0.5, 0.68, 0.44, 0.05, '#efe9df');
        var m1 = P(0.5, 0.5, 0.73), m2 = P(0.5, 0.5, 1.95);
        s += ligne([m1, m2], O, 3.4) + ligne([m1, m2], '#e9e2d4', 1.8);
        // le parasol, à rayures
        var h = P(0.5, 0.5, 2.0), r = 44, y = h[1] + 14;
        s += '<path d="M' + n1(h[0] - r) + ' ' + n1(y) + ' Q' + n1(h[0] - r * 0.6) + ' ' + n1(h[1] - 2) + ' ' + n1(h[0]) + ' ' + n1(h[1] - 8) + ' Q' + n1(h[0] + r * 0.6) + ' ' + n1(h[1] - 2) + ' ' + n1(h[0] + r) + ' ' + n1(y) +
          ' Q' + n1(h[0]) + ' ' + n1(y + 8) + ' ' + n1(h[0] - r) + ' ' + n1(y) + 'Z" fill="' + t + '" stroke="' + O + '" stroke-width="' + EP + '" stroke-linejoin="round"/>';
        [-0.55, 0, 0.55].forEach(function (f) { s += '<path d="M' + n1(h[0]) + ' ' + n1(h[1] - 8) + ' Q' + n1(h[0] + r * f * 0.7) + ' ' + n1(h[1]) + ' ' + n1(h[0] + r * f * 1.2) + ' ' + n1(y + 4 - Math.abs(f) * 3) + '" stroke="#f6f1e7" stroke-width="5" fill="none" opacity="0.85"/>'; });
        s += rond(h[0], h[1] - 9, 2.2, '#e9e2d4', 0.8);
        return s;
      } },
    pingPong: { nom: 'Table de ping-pong', rayon: 'meubles', plan: 'sol', quatre: true, w: 2, d: 1, h: 0.95, t: 'canard', chez: 'jardin', lieu: 'partout', usage: 'jouer',
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.04, 0.06, 1.92, 0.88), fer = '#3a3b40';
        [[0.2, 0.2], [1.72, 0.2], [0.2, 0.72], [1.72, 0.72]].forEach(function (q) { s += boite(k, q[0], q[1], 0, 0.06, 0.06, 0.66, fer, 0.8); });
        s += boite(k, 0.02, 0.04, 0.66, 1.96, 0.92, 0.05, t, 1.5);
        s += ligne([P(0.06, 0.08, 0.71), P(1.94, 0.08, 0.71), P(1.94, 0.92, 0.71), P(0.06, 0.92, 0.71), P(0.06, 0.08, 0.71)], '#f6f1e7', 1.2) + ligne([P(0.06, 0.5, 0.71), P(1.94, 0.5, 0.71)], '#f6f1e7', 0.9);
        s += poly([P(1, 0.0, 0.71), P(1, 1.0, 0.71), P(1, 1.0, 0.86), P(1, 0.0, 0.86)], '#f6f1e7', 1, 1, ' fill-opacity="0.75"');
        var b = P(1.5, 0.35, 0.73); s += rond(b[0], b[1] - 1, 2, '#ff922b', 0.6);
        var r1 = P(0.45, 0.6, 0.71); s += '<ellipse cx="' + n1(r1[0]) + '" cy="' + n1(r1[1]) + '" rx="5" ry="3" fill="#c25b4a" stroke="' + O + '" stroke-width="0.8"/><path d="M' + n1(r1[0] + 4) + ' ' + n1(r1[1] + 1) + ' l5 2" stroke="' + BOIS + '" stroke-width="2"/>';
        return s;
      } },
    tonnelle: { nom: 'Tonnelle fleurie', rayon: 'meubles', plan: 'sol', w: 2, d: 1, h: 2.4, t: 'blanc', chez: 'jardin', lieu: 'dehors', usage: 'sieste',
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.04, 0.04, 1.92, 0.92);
        [[0.06, 0.06], [1.86, 0.06]].forEach(function (q) { s += boite(k, q[0], q[1], 0, 0.08, 0.08, 2.2, t, 1); });
        // le banc dessous
        s += boite(k, 0.2, 0.1, 0.42, 1.6, 0.4, 0.06, BOIS, 1.5) + boite(k, 0.24, 0.12, 0, 0.08, 0.36, 0.42, BOIS_S, 1) + boite(k, 1.68, 0.12, 0, 0.08, 0.36, 0.42, BOIS_S, 1);
        [[0.06, 0.86], [1.86, 0.86]].forEach(function (q) { s += boite(k, q[0], q[1], 0, 0.08, 0.08, 2.2, t, 1); });
        // l'arche et la glycine
        [0.1, 0.9].forEach(function (v) { s += ligne([P(0.1, v, 2.2), P(0.5, v, 2.42), P(1.5, v, 2.42), P(1.9, v, 2.2)], O, 4) + ligne([P(0.1, v, 2.2), P(0.5, v, 2.42), P(1.5, v, 2.42), P(1.9, v, 2.2)], t, 2.2); });
        [0.3, 0.7, 1.1, 1.5].forEach(function (u) { s += ligne([P(u, 0.1, 2.4), P(u, 0.9, 2.4)], t, 1.6); });
        [[0.2, 0.9, 2.3], [0.55, 0.5, 2.44], [1.0, 0.9, 2.44], [1.4, 0.3, 2.44], [1.8, 0.9, 2.3], [0.1, 0.9, 1.6], [1.9, 0.9, 1.7], [0.1, 0.9, 1.0]].forEach(function (q, n) {
          var c = P(q[0], q[1], q[2]);
          s += '<circle cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" r="6" fill="#5a9a4f" stroke="' + O + '" stroke-width="0.8"/>';
          if (n % 2 === 0) for (var g = 0; g < 3; g++) s += rond(c[0] - 2 + g * 2, c[1] + 3 + g * 2.5, 1.8, g % 2 ? '#c5b3e6' : '#a99ac8', 0.4);
        });
        return s;
      } }
  });
  MEUBLES.plante.lieu = 'partout'; MEUBLES.pouf.lieu = 'partout';
  // ---------- Troisième fournée des souhaits des testeurs (5.76) ----------
  // Un tableau : cadre de teinte t, sujet dessiné dans la toile (x 7 à 33, y 6 à 28)
  function toile(k, t, sujet, ovale) {
    var s = '<g transform="' + plan(k, [0, 0, k.z + 0.85], [1, 0, 0], [0, 0, -1]) + '">';
    var clip = ovale ? 'toile-o' : 'toile-r';   // même forme partout (le découpage suit le repère de la toile)
    if (ovale) s += '<ellipse cx="20" cy="17" rx="16" ry="15.5" fill="' + t + '" stroke="' + O + '" stroke-width="1.6"/><clipPath id="' + clip + '"><ellipse cx="20" cy="17" rx="12" ry="11.5"/></clipPath>';
    else s += '<rect x="3" y="2" width="34" height="30" rx="1.5" fill="' + t + '" stroke="' + O + '" stroke-width="1.6"/><clipPath id="' + clip + '"><rect x="7" y="6" width="26" height="22"/></clipPath>';
    s += '<g clip-path="url(#' + clip + ')">' + sujet + '</g>';
    s += ovale ? '<ellipse cx="20" cy="17" rx="12" ry="11.5" fill="none" stroke="' + O + '" stroke-width="1"/>' : '<rect x="7" y="6" width="26" height="22" fill="none" stroke="' + O + '" stroke-width="1"/>';
    return s + '</g>';
  }
  // Rail de patères au mur, avec ce qui y pend (manteaux, sèche-cheveux…)
  function rail(t) { return '<rect x="2" y="2" width="36" height="4.5" rx="1.2" fill="' + t + '" stroke="' + O + '" stroke-width="1.1"/>'; }
  Object.assign(MEUBLES, {
    // ----- tableaux et cadres -----
    tableauMarine: { nom: 'Tableau marine', rayon: 'deco', plan: 'mur', w: 1, h: 0.85, z: 1.25, t: 'chocolat',
      dessin: function (k, t) {
        return toile(k, t, '<rect x="0" y="0" width="40" height="34" fill="#bfe0f2"/><circle cx="12" cy="12" r="3" fill="#ffd43b"/><path d="M7 20 Q13 18 20 20 T33 20 V28 H7Z" fill="#3f7b80"/>' +
          '<path d="M7 23 q4 -1.5 8 0 t8 0 t8 0" stroke="#d6efff" stroke-width="0.8" fill="none"/><path d="M19 19 h9 l-1.5 2.5 h-6z" fill="#a8483a" stroke="' + O + '" stroke-width="0.6"/><path d="M23 19 V10 L28 18Z" fill="#f6f1e7" stroke="' + O + '" stroke-width="0.6"/>');
      } },
    tableauFleurs: { nom: 'Tableau bouquet', rayon: 'deco', plan: 'mur', w: 1, h: 0.85, z: 1.25, t: 'moutarde',
      dessin: function (k, t) {
        var f = '';
        [[16, 13, '#e8590c'], [22, 11, '#f783ac'], [26, 15, '#ffd43b'], [19, 17, '#a99ac8'], [13, 18, '#f6f1e7']].forEach(function (q) { f += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="3" fill="' + q[2] + '" stroke="' + O + '" stroke-width="0.5"/>'; });
        return toile(k, t, '<rect x="0" y="0" width="40" height="34" fill="#3d5378"/><path d="M15 21 L20 28 L25 21" fill="none" stroke="#4f8a46" stroke-width="1.2"/><path d="M16 22 h8 l-1 6 h-6z" fill="#efe2c8" stroke="' + O + '" stroke-width="0.6"/>' + f);
      } },
    tableauPortrait: { nom: 'Portrait ovale', rayon: 'deco', plan: 'mur', w: 1, h: 0.85, z: 1.25, t: 'moutarde',
      dessin: function (k, t) {
        return toile(k, t, '<rect x="0" y="0" width="40" height="34" fill="#c9a66b"/><path d="M12 30 Q12 21 20 21 Q28 21 28 30Z" fill="#7d4a6b" stroke="' + O + '" stroke-width="0.6"/>' +
          '<circle cx="20" cy="15" r="5" fill="#eeb08c" stroke="' + O + '" stroke-width="0.6"/><path d="M15 14 q1 -6 5 -6 q4 0 5 6 q-2 -3 -5 -3 q-3 0 -5 3z" fill="#5c3a26"/><path d="M18.5 15 h0.1 M21.5 15 h0.1" stroke="' + O + '" stroke-width="1" stroke-linecap="round"/>', true);
      } },
    tableauAbstrait: { nom: 'Tableau moderne', rayon: 'deco', plan: 'mur', w: 1, h: 0.85, z: 1.25, t: 'blanc',
      dessin: function (k, t) {
        return toile(k, t, '<rect x="0" y="0" width="40" height="34" fill="#f6f1e7"/><rect x="7" y="6" width="11" height="12" fill="#e5533d"/><rect x="18" y="18" width="15" height="10" fill="#3d5378"/><rect x="24" y="6" width="9" height="7" fill="#ffd43b"/>' +
          '<path d="M18 6 V28 M7 18 H33 M24 6 V18 M24 13 H33" stroke="' + O + '" stroke-width="1.4"/>');
      } },
    // ----- entrée -----
    pateres: { nom: 'Porte-manteau mural', rayon: 'deco', plan: 'mur', w: 1, h: 1.1, z: 1.2, t: 'miel', chez: 'entree',
      dessin: function (k, t) {
        var s = '<g transform="' + plan(k, [0, 0, k.z + 1.1], [1, 0, 0], [0, 0, -1]) + '">' + rail(t);
        [8, 20, 32].forEach(function (x) { s += '<path d="M' + x + ' 5 v3 q0 2 2 2" stroke="#6b7785" stroke-width="1.4" fill="none" stroke-linecap="round"/>'; });
        s += '<path d="M5 8 Q8 6 11 8 L13 36 Q8 38 3 36Z" fill="#3f7b80" stroke="' + O + '" stroke-width="1.1" stroke-linejoin="round"/><path d="M8 8 V36" stroke="' + O + '" stroke-width="0.6"/>';
        s += '<path d="M18 8 h4 l1 16 h-6z" fill="#e9b949" stroke="' + O + '" stroke-width="0.9"/><path d="M17 24 h7 M17.5 26 v2 M20.5 26 v2 M23 26 v2" stroke="#c2410c" stroke-width="0.9"/>';
        s += '<path d="M28 9 q4 -3 8 0 l1 8 q-5 3 -10 0z" fill="#a8483a" stroke="' + O + '" stroke-width="0.9"/><path d="M29 13 q3 2 7 0" stroke="#f6f1e7" stroke-width="0.8" fill="none"/>';
        return s + '</g>';
      } },
    commodeLongue: { nom: 'Commode longue', rayon: 'meubles', plan: 'sol', quatre: true, w: 2, d: 1, h: 1.35, t: 'chocolat', chez: 'entree',
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.04, 0.14, 1.92, 0.7);
        [[0.08, 0.18], [1.82, 0.18], [0.08, 0.74], [1.82, 0.74]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.1, 0.08, 0.12, BOIS_S, 1); });
        s += boite(k, 0.04, 0.14, 0.12, 1.92, 0.7, 0.72, t, 2) + boite(k, 0, 0.1, 0.84, 2, 0.78, 0.06, nuance(t, -0.1), 2);
        s += '<g transform="' + face(k, 0.04, 0.84, 0.84) + '">';
        [[3, 3], [40, 3], [3, 15.5], [40, 15.5]].forEach(function (r) { s += '<rect x="' + r[0] + '" y="' + r[1] + '" width="34" height="10.5" rx="1.5" fill="' + nuance(t, 0.1) + '" stroke="' + O + '" stroke-width="0.9"/>' + rond(r[0] + 17, r[1] + 5.2, 1.4, '#e9b949', 0.6); });
        s += '</g>';
        if (!k.vide) {   // sa déco d'origine, tant qu'on n'a rien choisi de poser dessus (5.78)
        // un vide-poche avec des clés, un vase et un petit cadre
        var c = P(0.45, 0.5, 0.9);
        s += '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="8" ry="3.6" fill="#c9733f" stroke="' + O + '" stroke-width="0.9"/><path d="M' + n1(c[0] - 3) + ' ' + n1(c[1] - 1) + ' l4 1 M' + n1(c[0] + 1) + ' ' + n1(c[1]) + ' l2 -2" stroke="#e9b949" stroke-width="1.3" stroke-linecap="round"/>' + rond(c[0] - 4, c[1] - 1, 1.3, 'none', 0.8);
        s += cylindre(k, 1.1, 0.45, 0.9, 0.1, 0.3, '#7f9bb0', 0.06);
        var v = P(1.1, 0.45, 1.2);
        [[-4, -10, '#f783ac'], [2, -13, '#ffd43b'], [5, -8, '#e8590c']].forEach(function (f) { s += ligne([v, [v[0] + f[0], v[1] + f[1]]], '#4f6e4a', 1.2) + rond(v[0] + f[0], v[1] + f[1], 2.6, f[2], 0.6); });
        s += boite(k, 1.55, 0.35, 0.9, 0.28, 0.06, 0.34, '#e9b949', 1) + '<g transform="' + face(k, 1.55, 0.41, 1.24) + '"><rect x="2" y="2" width="7.2" height="9.6" fill="#a7c8de" stroke="' + O + '" stroke-width="0.6"/></g>';
        }
        return s;
      } },
    grandTapis: { nom: 'Grand tapis', rayon: 'deco', plan: 'sol', w: 3, d: 2, h: 0, plat: true, t: 'canard', lieu: 'partout',
      dessin: function (k, t) {
        var c2 = '#efe2c8', s = '<g transform="' + plan(k, [0, 0, 0], [1, 0, 0], [0, 1, 0]) + '">';
        s += '<rect x="4" y="4" width="112" height="72" rx="6" fill="' + t + '" stroke="' + O + '" stroke-width="' + EP * 1.6 + '"/>';
        s += '<rect x="10" y="10" width="100" height="60" rx="4" fill="none" stroke="' + c2 + '" stroke-width="2.4"/><rect x="16" y="16" width="88" height="48" rx="3" fill="none" stroke="' + nuance(t, -0.25) + '" stroke-width="1.4"/>';
        [30, 60, 90].forEach(function (x) { s += '<path d="M' + x + ' 24 L' + (x + 12) + ' 40 L' + x + ' 56 L' + (x - 12) + ' 40Z" fill="' + nuance(t, 0.25) + '" stroke="' + c2 + '" stroke-width="1.6"/><circle cx="' + x + '" cy="40" r="3.4" fill="#d8a73a"/>'; });
        for (var x = 9; x <= 111; x += 4) s += '<path d="M' + x + ' 4 v-3 M' + x + ' 76 v3" stroke="' + c2 + '" stroke-width="1.2"/>';
        return s + '</g>';
      } },
    // ----- salle de bain -----
    douche: { nom: 'Douche', rayon: 'meubles', plan: 'sol', w: 1, d: 1, h: 2.3, t: 'blanc', chez: 'sdb', usage: 'bain',
      dessin: function (k, t) {
        var P = k.P, s = boite(k, 0.02, 0.02, 0, 0.96, 0.96, 0.12, t, 3);
        s += poly([P(0.12, 0.12, 0.12), P(0.88, 0.12, 0.12), P(0.88, 0.88, 0.12), P(0.12, 0.88, 0.12)], '#a7c8de', 3, 1);
        var b = P(0.5, 0.5, 0.12); s += '<circle cx="' + n1(b[0]) + '" cy="' + n1(b[1]) + '" r="2" fill="#6b7785"/>';
        // le pommeau contre le mur du fond, puis la paroi vitrée devant
        var t1 = P(0.15, 0.08, 0.5), t2 = P(0.15, 0.08, 2.05), t3 = P(0.4, 0.2, 2.05);
        s += ligne([t1, t2, t3], O, 3.2) + ligne([t1, t2, t3], '#b8c4cc', 1.6);
        s += '<ellipse cx="' + n1(t3[0]) + '" cy="' + n1(t3[1] + 2) + '" rx="6" ry="2.8" fill="#b8c4cc" stroke="' + O + '" stroke-width="1"/>';
        [[-3, 6], [0, 9], [3, 6], [-1.5, 15], [2, 18]].forEach(function (g) { s += '<path d="M' + n1(t3[0] + g[0]) + ' ' + n1(t3[1] + 4 + g[1]) + ' v3" stroke="#74c0fc" stroke-width="1.1" stroke-linecap="round"/>'; });
        s += poly([P(0.06, 0.94, 0.12), P(0.94, 0.94, 0.12), P(0.94, 0.94, 2.1), P(0.06, 0.94, 2.1)], '#d6efff', 2, 1.2, ' fill-opacity="0.35"');
        s += poly([P(0.94, 0.06, 0.12), P(0.94, 0.94, 0.12), P(0.94, 0.94, 2.1), P(0.94, 0.06, 2.1)], '#d6efff', 2, 1.2, ' fill-opacity="0.3"');
        s += ligne([P(0.3, 0.94, 1.5), P(0.5, 0.94, 1.8)], '#fff', 1.6, ' opacity="0.8"') + ligne([P(0.94, 0.35, 1.3), P(0.94, 0.6, 1.65)], '#fff', 1.6, ' opacity="0.7"');
        return s;
      } },
    colonne: { nom: 'Meuble colonne', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 2.2, t: 'blanc', chez: 'sdb',
      dessin: function (k, t) {
        var s = ombreSol(k, 0.14, 0.14, 0.72, 0.62) + boite(k, 0.14, 0.14, 0, 0.72, 0.62, 2.15, t, 2);
        s += '<g transform="' + face(k, 0.14, 0.76, 2.15) + '"><rect x="2" y="2.5" width="24.8" height="36" rx="1.5" fill="' + nuance(t, 0.05) + '" stroke="' + O + '" stroke-width="0.9"/>' +
          '<rect x="2" y="42" width="24.8" height="15" rx="1.5" fill="' + nuance(t, 0.05) + '" stroke="' + O + '" stroke-width="0.9"/><rect x="2" y="60" width="24.8" height="23" rx="1.5" fill="' + nuance(t, 0.05) + '" stroke="' + O + '" stroke-width="0.9"/>' +
          '<rect x="12" y="20" width="5" height="1.6" rx="0.8" fill="#9aa6b0"/><rect x="12" y="48.5" width="5" height="1.6" rx="0.8" fill="#9aa6b0"/><rect x="12" y="70" width="5" height="1.6" rx="0.8" fill="#9aa6b0"/></g>';
        s += cylindre(k, 0.35, 0.4, 2.15, 0.06, 0.14, '#f4a6c0', 0.05) + cylindre(k, 0.6, 0.45, 2.15, 0.07, 0.1, '#a99ac8');
        return s;
      } },
    secheServiettes: { nom: 'Sèche-serviettes', rayon: 'deco', plan: 'mur', w: 1, h: 1.2, z: 0.6, t: 'blanc', chez: 'sdb',
      dessin: function (k, t) {
        var s = '<g transform="' + plan(k, [0, 0, k.z + 1.2], [1, 0, 0], [0, 0, -1]) + '">';
        s += '<rect x="6" y="1" width="3" height="46" rx="1.5" fill="' + t + '" stroke="' + O + '" stroke-width="1"/><rect x="31" y="1" width="3" height="46" rx="1.5" fill="' + t + '" stroke="' + O + '" stroke-width="1"/>';
        for (var y = 4; y < 46; y += 4.5) s += '<rect x="7" y="' + y + '" width="26" height="2.2" rx="1.1" fill="' + nuance(t, -0.05) + '" stroke="' + O + '" stroke-width="0.7"/>';
        s += '<path d="M10 12 H30 V30 Q30 32 28 32 H12 Q10 32 10 30Z" fill="#e3b3b8" stroke="' + O + '" stroke-width="1"/><path d="M10 27 H30" stroke="#f6f1e7" stroke-width="1.2"/>';
        return s + '</g>';
      } },
    secheCheveux: { nom: 'Sèche-cheveux', rayon: 'deco', plan: 'mur', w: 1, h: 0.7, z: 1.3, t: 'framboise', chez: 'sdb', usage: 'regarder',
      dessin: function (k, t) {
        var s = '<g transform="' + plan(k, [0, 0, k.z + 0.7], [1, 0, 0], [0, 0, -1]) + '">';
        s += '<rect x="13" y="2" width="14" height="5" rx="1.5" fill="#b8c4cc" stroke="' + O + '" stroke-width="0.9"/><path d="M16 7 q-2 4 0 6 M24 7 q2 4 0 6" stroke="#6b7785" stroke-width="1.4" fill="none"/>';
        s += '<path d="M10 13 H26 Q32 13 32 18 Q32 23 26 23 H10Z" fill="' + t + '" stroke="' + O + '" stroke-width="1.1"/><rect x="5" y="14.5" width="5" height="7" rx="1" fill="' + nuance(t, -0.2) + '" stroke="' + O + '" stroke-width="0.9"/>';
        s += '<path d="M19 23 l-1 10 q0 1.5 1.5 1.5 h2 q1.5 0 1.5 -1.5 l-1 -10" fill="' + nuance(t, -0.1) + '" stroke="' + O + '" stroke-width="1"/><path d="M21 34 q-4 3 -2 6" stroke="' + O + '" stroke-width="0.9" fill="none"/>';
        s += '<path d="M2 16 l-1 -1 M2 18 h-1.5 M2 20 l-1 1" stroke="#74c0fc" stroke-width="0.8"/>';
        return s + '</g>';
      } },
    // ----- cuisine -----
    bancCuisine: { nom: 'Banc de cuisine', rayon: 'meubles', plan: 'sol', quatre: true, w: 2, d: 1, h: 0.55, t: 'miel', chez: 'cuisine', usage: 'sieste',
      dessin: function (k, t) {
        var s = ombreSol(k, 0.06, 0.3, 1.88, 0.4), b = nuance(t, -0.15);
        [[0.14, 0.32], [1.76, 0.32]].forEach(function (p) { s += boite(k, p[0], p[1], 0, 0.1, 0.36, 0.44, b, 1); });
        s += boite(k, 0.18, 0.46, 0.18, 1.64, 0.08, 0.08, b, 1);
        s += boite(k, 0.04, 0.28, 0.44, 1.92, 0.44, 0.08, t, 2) + coussin(k, 0.14, 0.32, 0.52, 0.8, 0.36, 0.06, k.t2 || '#c25b4a') + coussin(k, 1.06, 0.32, 0.52, 0.8, 0.36, 0.06, k.t2 || '#c25b4a');
        return s;
      } }
  });
  // Où il s'installe sur un siège ou un lit : hauteur de l'assise (5.76)
  var ASSISES = { canape: 0.42, fauteuil: 0.42, pouf: 0.45, chaise: 0.52, banc: 0.5, banquette: 0.66, transat: 0.3, fauteuilBascule: 0.48, bancCuisine: 0.58, lit: 0.5, litDouble: 0.5 };
  // Un meuble va-t-il dans cette pièce ? (le jardin n'a ni mur ni plafond)
  // aid : l'article d'une déco (bibelot) ; le bonhomme de neige ne va que dehors (4.82, demandé par l'utilisateur)
  var DEHORS_SEUL = { bonhomme: true };
  function vaDans(mid, piece, aid) {
    var m = MEUBLES[mid]; if (!m || m.plan === 'dessus') return false;   // un petit objet va sur un meuble, pas dans la pièce
    if (aid && DEHORS_SEUL[aid]) return !!(piece && piece.exterieur);
    if (piece && piece.exterieur) return m.plan === 'sol' && (m.lieu === 'dehors' || m.lieu === 'partout');
    return m.lieu !== 'dehors';
  }

  // ---------- Les pièces de la maison et leur aménagement de départ ----------
  var PIECES = [
    { id: 'salon', nom: 'Salon', phrase: 'Il fait bon près du poêle.' },
    { id: 'cuisine', nom: 'Cuisine', phrase: 'Ça sent bon… c\'est pour moi ?', cp: { i: 4, j: 4 } },
    { id: 'chambre', nom: 'Chambre', phrase: 'Un petit somme me ferait du bien.' },
    { id: 'jeux', nom: 'Salle de jeux', phrase: 'On fait une partie ?' },
    { id: 'trophees', nom: 'Salle des trophées', phrase: 'Regarde toutes nos coupes !', cp: { i: 4, j: 3 } },
    { id: 'jardin', nom: 'Jardin', phrase: 'Quel bon air !', exterieur: true },
    { id: 'sdb', nom: 'Salle de bain', phrase: 'Plouf ! Qui veut des bulles ?', cp: { i: 3, j: 3 } },
    { id: 'entree', nom: 'Entrée', phrase: 'On sort se promener ?', cp: { i: 3, j: 3 } }
  ];
  function pieceDepart(id) {
    var base = { l: 6, p: 6, h: HAUTEUR, murD: null, plinthe: { type: 'simple', teinte: null }, corniche: false, fenetre: { vue: 'pre', cadre: null }, lumiere: { ambiance: 'chaude' } };
    var d = {
      salon: { murs: { motif: 'rayures', teinte: 'sauge' }, sol: { type: 'parquet', teinte: 'miel' }, objets: [
        { m: 'fenetre', i: 1.5, j: 0, o: 0, z: 1.05 }, { m: 'etagere', i: 4, j: 0, o: 0, z: 1.55 }, { m: 'tableau', i: 0, j: 1.5, o: 1, z: 1.3 }, { m: 'horloge', i: 0, j: 3, o: 1, z: 1.35 },
        { m: 'tapis', i: 1, j: 1, o: 0 }, { m: 'plante', i: 0, j: 0, o: 0 }, { m: 'canape', i: 1, j: 0, o: 0 }, { m: 'commode', i: 4, j: 0, o: 0 }, { m: 'poele', i: 5, j: 0, o: 0 },
        { m: 'lampadaire', i: 0, j: 1, o: 0 }, { m: 'fauteuil', i: 0, j: 2, o: 1 }, { m: 'tableBasse', i: 1, j: 2, o: 0 }, { m: 'bibliotheque', i: 0, j: 4, o: 1 },
        { m: 'malle', i: 5, j: 5, o: 0 }, { m: 'suspension', i: 2, j: 3, o: 0 }] },
      cuisine: { murs: { motif: 'faience', teinte: 'creme' }, sol: { type: 'tomettes', teinte: 'terracotta' }, plinthe: { type: 'aucune', teinte: null }, fenetre: { vue: 'village', cadre: 'sauge' }, objets: [
        { m: 'fenetre', i: 0.5, j: 0, o: 0, z: 1.1 }, { m: 'ustensiles', i: 2, j: 0, o: 0, z: 1.45 }, { m: 'etagere', i: 0, j: 3.5, o: 1, z: 1.5 },
        { m: 'planTravail', i: 0, j: 0, o: 0 }, { m: 'cuisiniere', i: 2, j: 0, o: 0 }, { m: 'frigo', i: 0, j: 2, o: 1 }, { m: 'plante', i: 5, j: 0, o: 0 },
        { m: 'tableRonde', i: 3, j: 3, o: 0 }, { m: 'chaise', i: 3, j: 2, o: 0 }, { m: 'chaise', i: 2, j: 3, o: 1 }, { m: 'gamelle', i: 0, j: 4, o: 1 }, { m: 'suspension', i: 3, j: 3, o: 0 }] },
      chambre: { murs: { motif: 'fleurs', teinte: 'sable' }, sol: { type: 'moquette', teinte: 'sauge' }, fenetre: { vue: 'foret', cadre: null }, lumiere: { ambiance: 'chaude' }, objets: [
        { m: 'fenetre', i: 2.5, j: 0, o: 0, z: 1.05 }, { m: 'miroir', i: 0, j: 4, o: 1, z: 1.05 }, { m: 'tableau', i: 0, j: 1.5, o: 1, z: 1.45 },
        { m: 'lit', i: 0, j: 1, o: 1 }, { m: 'chevet', i: 0, j: 0, o: 0 }, { m: 'armoire', i: 5, j: 0, o: 0 }, { m: 'commode', i: 4, j: 0, o: 0 },
        { m: 'tapis', i: 2, j: 2, o: 0, t: 'prune' }, { m: 'nounours', i: 4, j: 4, o: 0 }, { m: 'pouf', i: 0, j: 5, o: 0, t: 'prune' }] },
      jeux: { murs: { motif: 'losanges', teinte: 'moutarde' }, sol: { type: 'damier', teinte: 'ardoise' }, plinthe: { type: 'haute', teinte: 'nuit' }, objets: [
        { m: 'fenetre', i: 1, j: 0, o: 0, z: 1.05 }, { m: 'cible', i: 3, j: 0, o: 0, z: 1.35 }, { m: 'etagere', i: 0, j: 2, o: 1, z: 1.5 },
        { m: 'arcade', i: 5, j: 0, o: 0 }, { m: 'arcade', i: 4, j: 0, o: 0, t: 'brique' }, { m: 'tableJeu', i: 2, j: 2, o: 0 },
        { m: 'pouf', i: 2, j: 3, o: 0 }, { m: 'pouf', i: 3, j: 3, o: 0, t: 'ardoise' }, { m: 'coffreJouets', i: 0, j: 4, o: 1 }, { m: 'ballon', i: 5, j: 4, o: 0 }, { m: 'suspension', i: 3, j: 2, o: 0 }] },
      trophees: { murs: { motif: 'rayures', teinte: 'prune' }, sol: { type: 'chevrons', teinte: 'miel' }, plinthe: { type: 'lambris', teinte: 'chocolat' }, corniche: true, objets: [
        { m: 'ecu', i: 2.5, j: 0, o: 0, z: 1.3 }, { m: 'fenetre', i: 0, j: 2, o: 1, z: 1.05 }, { m: 'tableau', i: 0, j: 4, o: 1, z: 1.3 },
        { m: 'vitrine', i: 1, j: 0, o: 0 }, { m: 'vitrine', i: 4, j: 0, o: 0 }, { m: 'tapis', i: 2, j: 2, o: 0, t: 'brique' }, { m: 'piedestal', i: 2, j: 2, o: 0 },
        { m: 'lampadaire', i: 0, j: 0, o: 0 }, { m: 'plante', i: 5, j: 5, o: 0 }] },
      jardin: { exterieur: true, h: 1.05, murs: { motif: 'haie', teinte: 'foret' }, sol: { type: 'herbe', teinte: 'sauge' }, plinthe: { type: 'aucune', teinte: null }, lumiere: { ambiance: 'neutre' }, objets: [
        { m: 'arbre', i: 0, j: 0, o: 0 }, { m: 'banc', i: 2, j: 0, o: 0 }, { m: 'massif', i: 5, j: 0, o: 0 }, { m: 'massif', i: 0, j: 4, o: 0, t: 'prune' },
        { m: 'bassin', i: 3, j: 3, o: 0 }, { m: 'lanterne', i: 1, j: 2, o: 0 }, { m: 'plante', i: 5, j: 2, o: 0 }, { m: 'ballon', i: 1, j: 5, o: 0 }] },
      sdb: { murs: { motif: 'faience', teinte: 'ciel' }, sol: { type: 'damier', teinte: 'ardoise' }, plinthe: { type: 'aucune', teinte: null }, fenetre: { vue: 'pre', cadre: 'blanc' }, lumiere: { ambiance: 'neutre' }, objets: [
        { m: 'fenetre', i: 0, j: 2.5, o: 1, z: 1.15 }, { m: 'miroir', i: 3, j: 0, o: 0, z: 1.25, t: 'blanc' }, { m: 'serviettes', i: 4.5, j: 0, o: 0, z: 1.0 },
        { m: 'baignoire', i: 0, j: 0, o: 0 }, { m: 'lavabo', i: 3, j: 0, o: 0 }, { m: 'panierLinge', i: 5, j: 0, o: 0 }, { m: 'tapis', i: 1, j: 1, o: 0, t: 'sauge' },
        { m: 'canard', i: 2, j: 1, o: 0 }, { m: 'plante', i: 0, j: 5, o: 0 }, { m: 'suspension', i: 2, j: 3, o: 0 }] },
      entree: { murs: { motif: 'rayures', teinte: 'moutarde' }, sol: { type: 'tomettes', teinte: 'terracotta' }, plinthe: { type: 'haute', teinte: 'chocolat' }, fenetre: { vue: 'village', cadre: null }, objets: [
        { m: 'porte', i: 1.5, j: 0, o: 0, z: 0.15 }, { m: 'horloge', i: 3, j: 0, o: 0, z: 1.45 }, { m: 'miroir', i: 0, j: 4, o: 1, z: 1.05 }, { m: 'fenetre', i: 0, j: 0.5, o: 1, z: 1.05 },
        { m: 'paillasson', i: 1, j: 1, o: 0 }, { m: 'porteManteau', i: 4, j: 0, o: 0 }, { m: 'parapluies', i: 5, j: 0, o: 0 },
        { m: 'banquette', i: 0, j: 2, o: 1 }, { m: 'plante', i: 0, j: 5, o: 0 }, { m: 'suspension', i: 3, j: 3, o: 0 }] }
    }[id] || {};
    var p = JSON.parse(JSON.stringify(base));
    Object.keys(d).forEach(function (cle) { p[cle] = JSON.parse(JSON.stringify(d[cle])); });
    return p;
  }

  // ---------- Habillage : motifs des murs et types de sol (dessinés d'après une teinte) ----------
  var MOTIFS_MUR = [
    { id: 'uni', nom: 'Uni' }, { id: 'rayures', nom: 'Rayures' }, { id: 'faience', nom: 'Faïence' }, { id: 'fleurs', nom: 'Petites fleurs' },
    { id: 'losanges', nom: 'Losanges' }, { id: 'lambris', nom: 'Lambris', prix: 15 }, { id: 'briques', nom: 'Briques', prix: 20 },
    { id: 'pierre', nom: 'Pierre', prix: 25 }, { id: 'saison', nom: 'De saison', prix: 15 }
  ];
  var SOLS = [
    { id: 'parquet', nom: 'Parquet' }, { id: 'chevrons', nom: 'Chevrons', prix: 20 }, { id: 'tomettes', nom: 'Tomettes' },
    { id: 'damier', nom: 'Damier' }, { id: 'moquette', nom: 'Moquette' }, { id: 'dalles', nom: 'Dalles', prix: 15 },
    { id: 'herbe', nom: 'Herbe' }
  ];
  // Finitions : plinthes (bas des murs) et corniche (haut des murs)
  var PLINTHES = [
    { id: 'aucune', nom: 'Aucune' }, { id: 'simple', nom: 'Simple' }, { id: 'haute', nom: 'Haute' }, { id: 'lambris', nom: 'Lambris', prix: 10 }
  ];
  var AMBIANCES = [
    { id: 'chaude', nom: 'Chaude', c: '#ffb15c', lampe: '#ffc777' }, { id: 'neutre', nom: 'Neutre', c: null, lampe: '#fff0c4' }, { id: 'froide', nom: 'Froide', c: '#8fb8ff', lampe: '#dbe8ff' }
  ];
  // Motif de saison : flocons l'hiver, fleurs au printemps, soleils l'été, feuilles à l'automne
  function saisonDe(t) { var m = new Date(t || Date.now()).getMonth(); return m === 11 || m < 2 ? 'hiver' : m < 5 ? 'printemps' : m < 8 ? 'ete' : 'automne'; }
  function motifMur(id, motif, t) {
    var f = nuance(t, -0.12), c = nuance(t, 0.3), s;
    switch (motif) {
      case 'rayures': s = '<pattern id="' + id + '" width="16" height="40" patternUnits="userSpaceOnUse"><rect width="16" height="40" fill="' + t + '"/><rect width="6" height="40" fill="' + f + '"/><rect x="7.5" width="1" height="40" fill="' + c + '"/></pattern>'; break;
      case 'fleurs': s = '<pattern id="' + id + '" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="' + t + '"/>' +
        [[5, 5], [15, 15]].map(function (p) { return [0, 1, 2, 3].map(function (a) { return '<circle cx="' + (p[0] + [1.5, 0, -1.5, 0][a]) + '" cy="' + (p[1] + [0, 1.5, 0, -1.5][a]) + '" r="1.3" fill="' + c + '"/>'; }).join('') + '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="0.9" fill="#d8a73a"/>'; }).join('') +
        '<path d="M15 5 l1 1 M5 15 l-1 1" stroke="' + f + '" stroke-width="0.9"/></pattern>'; break;
      case 'losanges': s = '<pattern id="' + id + '" width="16" height="20" patternUnits="userSpaceOnUse"><rect width="16" height="20" fill="' + t + '"/><path d="M8 0 L16 10 L8 20 L0 10Z" fill="none" stroke="' + f + '" stroke-width="1.1"/><circle cx="8" cy="10" r="1.2" fill="' + c + '"/></pattern>'; break;
      case 'lambris': s = '<pattern id="' + id + '" width="10" height="40" patternUnits="userSpaceOnUse"><rect width="10" height="40" fill="' + t + '"/><rect width="1.4" height="40" fill="' + f + '"/><rect x="1.4" width="1" height="40" fill="' + c + '" opacity="0.6"/></pattern>'; break;
      case 'briques': s = '<pattern id="' + id + '" width="20" height="10" patternUnits="userSpaceOnUse"><rect width="20" height="10" fill="' + c + '"/>' +
        '<rect x="0.6" y="0.6" width="18.8" height="3.8" rx="0.8" fill="' + t + '"/><rect x="-9.4" y="5.6" width="18.8" height="3.8" rx="0.8" fill="' + f + '"/><rect x="10.6" y="5.6" width="18.8" height="3.8" rx="0.8" fill="' + f + '"/></pattern>'; break;
      case 'pierre': s = '<pattern id="' + id + '" width="40" height="20" patternUnits="userSpaceOnUse"><rect width="40" height="20" fill="' + nuance(t, -0.3) + '"/>' +
        '<rect x="1" y="1" width="15" height="8" rx="2.5" fill="' + t + '"/><rect x="17" y="1" width="22" height="8" rx="2.5" fill="' + nuance(t, 0.08) + '"/>' +
        '<rect x="-6" y="11" width="18" height="8" rx="2.5" fill="' + nuance(t, 0.05) + '"/><rect x="13" y="11" width="13" height="8" rx="2.5" fill="' + t + '"/><rect x="27" y="11" width="18" height="8" rx="2.5" fill="' + nuance(t, -0.06) + '"/>' +
        '<path d="M3 3 h5 M20 3 h6 M16 13 h4" stroke="' + c + '" stroke-width="0.8" opacity="0.6"/></pattern>'; break;
      case 'saison':
        var sa = saisonDe(), dessinS = {
          hiver: function (x, y) { return '<path d="M' + x + ' ' + (y - 2.5) + ' v5 M' + (x - 2.2) + ' ' + (y - 1.2) + ' l4.4 2.4 M' + (x - 2.2) + ' ' + (y + 1.2) + ' l4.4 -2.4" stroke="' + c + '" stroke-width="0.9" stroke-linecap="round"/>'; },
          printemps: function (x, y) { return [0, 1, 2, 3, 4].map(function (a) { var an = a * 1.2566; return '<circle cx="' + n1(x + Math.cos(an) * 1.5) + '" cy="' + n1(y + Math.sin(an) * 1.5) + '" r="1.1" fill="#e8a0b4"/>'; }).join('') + '<circle cx="' + x + '" cy="' + y + '" r="0.8" fill="#d8a73a"/>'; },
          ete: function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="1.6" fill="#f5c542"/><path d="M' + (x - 3) + ' ' + y + ' h1 M' + (x + 2) + ' ' + y + ' h1 M' + x + ' ' + (y - 3) + ' v1 M' + x + ' ' + (y + 2) + ' v1" stroke="#f5c542" stroke-width="0.7"/>'; },
          automne: function (x, y) { return '<path d="M' + x + ' ' + (y - 2.5) + ' Q' + (x + 2.5) + ' ' + y + ' ' + x + ' ' + (y + 2.5) + ' Q' + (x - 2.5) + ' ' + y + ' ' + x + ' ' + (y - 2.5) + 'Z" fill="#c9733f"/><path d="M' + x + ' ' + (y - 2) + ' V' + (y + 3) + '" stroke="' + f + '" stroke-width="0.5"/>'; }
        }[sa];
        s = '<pattern id="' + id + '" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="' + t + '"/>' + dessinS(6, 6) + dessinS(18, 18) + '</pattern>'; break;
      case 'faience': s = '<pattern id="' + id + '" width="13.333" height="13.333" patternUnits="userSpaceOnUse"><rect width="13.333" height="13.333" fill="' + nuance(t, -0.18) + '"/>' +
        '<rect x="0.7" y="0.7" width="11.9" height="11.9" rx="1" fill="' + t + '"/><path d="M2.2 3.2 l3 -1" stroke="#fff" stroke-opacity="0.6" stroke-width="0.8" stroke-linecap="round"/></pattern>'; break;
      // la haie du jardin (à la place des murs)
      case 'haie': s = '<pattern id="' + id + '" width="24" height="20" patternUnits="userSpaceOnUse"><rect width="24" height="20" fill="' + nuance(t, -0.22) + '"/>' +
        [[6, 6, 5.5], [17, 5, 5.5], [11, 15, 5.5], [23, 15, 4.5], [0, 15, 4.5]].map(function (b) { return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '" fill="' + t + '"/><circle cx="' + (b[0] - 1.5) + '" cy="' + (b[1] - 2) + '" r="1.8" fill="' + c + '" opacity="0.7"/>'; }).join('') + '</pattern>'; break;
      default: s = '<pattern id="' + id + '" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="' + t + '"/></pattern>';
    }
    return s;
  }
  function motifSol(id, type, t) {
    var f = nuance(t, -0.18), c = nuance(t, 0.15), s;
    switch (type) {
      case 'chevrons': s = '<pattern id="' + id + '" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="' + t + '"/>' +
        '<path d="M0 10 L10 0 L20 10 M0 20 L10 10 L20 20" fill="none" stroke="' + f + '" stroke-width="1.1"/><path d="M5 5 L10 10 M15 5 L10 10 M5 15 L10 20 M15 15 L10 20" stroke="' + f + '" stroke-width="0.8"/>' +
        '<path d="M0 10 L5 5 L10 10 L5 15Z" fill="' + c + '" opacity="0.5"/></pattern>'; break;
      case 'tomettes': s = '<pattern id="' + id + '" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="' + nuance(t, 0.35) + '"/>' +
        '<path d="M5 1 H15 L19 5 V15 L15 19 H5 L1 15 V5Z" fill="' + t + '"/><path d="M-1 -1 h2 v2 h-2z M19 -1 h2 v2 h-2z M-1 19 h2 v2 h-2z M19 19 h2 v2 h-2z" fill="' + f + '"/></pattern>'; break;
      case 'damier': s = '<pattern id="' + id + '" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="' + nuance(t, 0.55) + '"/><rect width="20" height="20" fill="' + t + '"/><rect x="20" y="20" width="20" height="20" fill="' + t + '"/></pattern>'; break;
      case 'moquette': s = '<pattern id="' + id + '" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="' + t + '"/><circle cx="3" cy="4" r="0.7" fill="' + c + '"/><circle cx="9" cy="9" r="0.7" fill="' + f + '"/></pattern>'; break;
      case 'dalles': s = '<pattern id="' + id + '" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="' + f + '"/>' +
        '<rect x="1" y="1" width="23" height="18" rx="2" fill="' + t + '"/><rect x="26" y="1" width="13" height="18" rx="2" fill="' + c + '"/><rect x="1" y="21" width="14" height="18" rx="2" fill="' + c + '"/><rect x="17" y="21" width="22" height="18" rx="2" fill="' + t + '"/></pattern>'; break;
      case 'herbe': s = '<pattern id="' + id + '" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="' + t + '"/>' +
        '<path d="M3 6 l1 -3 M4.5 6 l0 -3.5 M11 13 l1 -3 M12.5 13 l-0.5 -3.5" stroke="' + f + '" stroke-width="0.9" stroke-linecap="round"/><circle cx="9" cy="4" r="0.8" fill="#fff8e7" opacity="0.8"/></pattern>'; break;
      default: s = '<pattern id="' + id + '" width="80" height="20" patternUnits="userSpaceOnUse"><rect width="80" height="20" fill="' + t + '"/>' +
        '<rect y="10" width="80" height="10" fill="' + nuance(t, -0.06) + '"/><path d="M0 10 H80 M0 20 H80" stroke="' + f + '" stroke-width="1"/><path d="M26 0 V10 M66 0 V10 M8 10 V20 M48 10 V20" stroke="' + f + '" stroke-width="1"/>' +
        '<path d="M4 4 h12 M40 15 h14" stroke="' + c + '" stroke-width="0.8" opacity="0.6"/></pattern>';
    }
    return s;
  }

  // ---------- Objets rares de la boutique de Pipa (on ne les trouve que dans sa vitrine) ----------
  Object.assign(MEUBLES, {
    fauteuilBascule: { nom: 'Rocking-chair', rayon: 'meubles', plan: 'sol', quatre: true, w: 1, d: 1, h: 1.2, t: 'brique', chez: 'salon', exclusif: true, usage: 'sieste',
      dessin: function (k, t) {
        var P = k.P, s = ombreSol(k, 0.12, 0.08, 0.76, 0.84), bois = BOIS;
        [0.18, 0.78].forEach(function (u) {
          var a = P(u, 0.02, 0.1), b = P(u, 0.98, 0.1), m = P(u, 0.5, -0.12), d = 'M' + pt(a) + ' Q' + pt(m) + ' ' + pt(b);
          s += '<path d="' + d + '" fill="none" stroke="' + O + '" stroke-width="5" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="' + bois + '" stroke-width="2.6" stroke-linecap="round"/>';
        });
        [[0.16, 0.22], [0.76, 0.22], [0.16, 0.72], [0.76, 0.72]].forEach(function (p) { s += boite(k, p[0], p[1], 0.02, 0.07, 0.07, 0.42, BOIS_S, 1); });
        [0.2, 0.42, 0.64].forEach(function (u) { s += boite(k, u, 0.18, 0.49, 0.1, 0.06, 0.58, bois, 1); });
        s += boite(k, 0.14, 0.16, 1.05, 0.72, 0.1, 0.1, bois, 2);
        s += boite(k, 0.14, 0.18, 0.42, 0.72, 0.62, 0.07, bois, 2) + coussin(k, 0.2, 0.26, 0.49, 0.6, 0.5, 0.09, t);
        s += boite(k, 0.1, 0.24, 0.7, 0.08, 0.58, 0.05, BOIS_C, 1) + boite(k, 0.82, 0.24, 0.7, 0.08, 0.58, 0.05, BOIS_C, 1);
        // un plaid posé sur le dossier
        s += poly([P(0.26, 0.2, 1.02), P(0.62, 0.2, 1.02), P(0.62, 0.26, 0.6), P(0.26, 0.26, 0.66)], '#4f6e9a', 2, 1.1);
        s += ligne([P(0.32, 0.22, 0.98), P(0.32, 0.25, 0.68)], '#fbf3e6', 1.2, ' opacity="0.8"') + ligne([P(0.52, 0.22, 0.98), P(0.52, 0.25, 0.64)], '#fbf3e6', 1.2, ' opacity="0.8"');
        return s;
      } },
    aquarium: { nom: 'Aquarium', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 1.45, t: 'chocolat', chez: 'salon', exclusif: true, usage: 'regarder', lumiere: { u: 0.5, v: 0.5, z: 1.0, r: 1.4, c: '#7ad3ff' },
      dessin: function (k, t) {
        var s = ombreSol(k, 0.08, 0.15, 0.84, 0.7);
        s += boite(k, 0.08, 0.15, 0, 0.84, 0.7, 0.62, t, 2);
        s += '<g transform="' + face(k, 0.08, 0.85, 0.62) + '"><rect x="2.5" y="3" width="14" height="19" rx="1" fill="' + nuance(t, 0.08) + '" stroke="' + O + '" stroke-width="0.9"/><rect x="17.6" y="3" width="14" height="19" rx="1" fill="' + nuance(t, 0.08) + '" stroke="' + O + '" stroke-width="0.9"/></g>';
        s += boite(k, 0.12, 0.2, 0.62, 0.76, 0.6, 0.5, '#4fa3c7', 1);
        s += '<g transform="' + face(k, 0.12, 0.8, 1.12) + '"><rect x="0" y="16" width="30.4" height="4" fill="#d9b98a"/>' +
          '<path d="M5 20 q-2 -7 1 -12 q2 6 0 12 M8 20 q2 -9 -1 -15 M24 20 q-1 -6 2 -10 q1 5 -1 10" fill="none" stroke="#3f8a3a" stroke-width="1.6" stroke-linecap="round"/>' +
          '<path d="M14 9 q4 -3 8 0 q-4 3 -8 0z M14 9 l-3 -2 v4z" fill="#ff922b" stroke="' + O + '" stroke-width="0.6"/><circle cx="20" cy="8.4" r="0.6" fill="' + O + '"/>' +
          '<path d="M22 14 q3 -2 6 0 q-3 2 -6 0z M22 14 l-2 -1.5 v3z" fill="#f5c542" stroke="' + O + '" stroke-width="0.5"/>' +
          '<circle cx="11" cy="6" r="0.9" fill="none" stroke="#e7f5ff" stroke-width="0.6"/><circle cx="12" cy="3" r="0.7" fill="none" stroke="#e7f5ff" stroke-width="0.6"/><path d="M2 2 l6 -1.5" stroke="#fff" stroke-opacity="0.5" stroke-width="1.2"/></g>';
        s += boite(k, 0.1, 0.18, 1.12, 0.8, 0.64, 0.06, '#3a3b40', 1.5);
        return s;
      } },
    cheminee: { nom: 'Cheminée', rayon: 'meubles', plan: 'sol', w: 2, d: 1, h: 2.6, t: 'creme', chez: 'salon', exclusif: true, usage: 'chaleur', lumiere: { u: 1, v: 0.75, z: 0.4, r: 2.2, c: '#ff8a2a' },
      dessin: function (k, t) {
        var P = k.P, s = '';
        s += boite(k, 0.38, 0, 1.4, 1.24, 0.4, k.H - 1.4, nuance(t, -0.05), 1);
        s += boite(k, 0.04, 0, 0, 1.92, 0.55, 1.3, t, 2);
        s += '<g transform="' + face(k, 0.04, 0.55, 1.3) + '">' +
          '<path d="M3 3 H74 V49 H3Z" fill="none" stroke="' + nuance(t, -0.2) + '" stroke-width="1"/>' +
          '<path d="M20 52 V26 Q38 10 57 26 V52Z" fill="#1d1a18" stroke="' + O + '" stroke-width="1.4"/>' +
          '<path d="M26 50 h26" stroke="#5c3d28" stroke-width="3.4" stroke-linecap="round"/><path d="M28 47 l22 -3" stroke="#7a5232" stroke-width="3" stroke-linecap="round"/>' +
          '<path d="M30 46 Q28 36 34 30 Q34 37 38 36 Q38 28 43 24 Q44 32 48 34 Q50 40 47 46Z" fill="#ff922b"/><path d="M34 46 Q33 40 37 36 Q38 41 41 40 Q43 36 44 43 Q44 46 42 46Z" fill="#ffe066"/>' +
          [10, 18, 61, 69].map(function (x) { return '<path d="M' + x + ' 10 v38" stroke="' + nuance(t, -0.15) + '" stroke-width="0.8" opacity="0.7"/>'; }).join('') + '</g>';
        s += boite(k, 0, 0, 1.3, 2, 0.66, 0.1, nuance(t, -0.18), 2);
        s += boite(k, 0.12, 0.55, 0, 1.76, 0.26, 0.05, '#7a6f66', 1.5);
        // sur le manteau : deux bougies et une petite horloge
        s += cylindre(k, 0.3, 0.32, 1.4, 0.05, 0.22, '#fbf3e6') + cylindre(k, 1.7, 0.32, 1.4, 0.05, 0.18, '#fbf3e6');
        [P(0.3, 0.32, 1.66), P(1.7, 0.32, 1.62)].forEach(function (f) { s += '<ellipse cx="' + n1(f[0]) + '" cy="' + n1(f[1]) + '" rx="1.6" ry="2.8" fill="#ffd43b"/>'; });
        var h = P(1.0, 0.3, 1.4);
        s += '<rect x="' + n1(h[0] - 7) + '" y="' + n1(h[1] - 13) + '" width="14" height="13" rx="3" fill="' + BOIS + '" stroke="' + O + '" stroke-width="1"/>' + rond(h[0], h[1] - 7, 4.4, '#fbf3e6', 0.9) +
          '<path d="M' + n1(h[0]) + ' ' + n1(h[1] - 7) + ' v-3 M' + n1(h[0]) + ' ' + n1(h[1] - 7) + ' h2.5" stroke="' + O + '" stroke-width="0.9"/>';
        return s;
      } },
    guirlande: { nom: 'Guirlande lumineuse', rayon: 'deco', plan: 'mur', w: 2, h: 0.45, z: 1.95, t: 'moutarde', exclusif: true, lumiere: { u: 1, v: 0.2, z: 2.1, r: 1.8, c: '#ffe08a' },
      dessin: function (k, t) {
        var s = '<g transform="' + plan(k, [0, 0, k.z + 0.45], [1, 0, 0], [0, 0, -1]) + '">', cs = ['#ffd43b', '#ff6b6b', '#69db7c', '#4dabf7', '#f783ac'];
        s += '<path d="M2 3 Q20 15 40 4 Q60 15 78 3" fill="none" stroke="' + O + '" stroke-width="1.1"/>';
        for (var n = 0; n < 11; n++) {
          var x = 4 + n * 7.2, seg = x < 40 ? (x - 2) / 38 : (x - 40) / 38, y = (x < 40 ? 3 + (4 - 3) * seg : 4 + (3 - 4) * seg) + 2 * 6 * seg * (1 - seg) * 2 + 1.5;
          if (k.env.nuit) s += '<circle cx="' + n1(x) + '" cy="' + n1(y + 2) + '" r="4.5" fill="' + cs[n % 5] + '" opacity="0.35"/>';
          s += '<ellipse cx="' + n1(x) + '" cy="' + n1(y + 2) + '" rx="1.6" ry="2.3" fill="' + cs[n % 5] + '" stroke="' + O + '" stroke-width="0.5"/>';
        }
        return s + '</g>';
      } },
    lustre: { nom: 'Lustre', rayon: 'deco', plan: 'plafond', w: 1, d: 1, h: 1.0, t: 'moutarde', exclusif: true, lumiere: { u: 0.5, v: 0.5, zH: -0.72, r: 3.0 },
      dessin: function (k, t) {
        var H = k.H, P = k.P, s = '', a = P(0.5, 0.5, H), b = P(0.5, 0.5, H - 0.45);
        s += ligne([a, b], O, 1.6);
        var bras = [], N = 6;
        for (var q = 0; q < N; q++) { var an = q / N * Math.PI * 2; bras.push({ u: 0.5 + Math.cos(an) * 0.3, v: 0.5 + Math.sin(an) * 0.3 }); }
        bras.sort(function (x, y) { return (x.u + x.v) - (y.u + y.v); });
        var c = P(0.5, 0.5, H - 0.78);
        var bougie = function (q) {
          var p0 = P(q.u, q.v, H - 0.72), r = '';
          r += ligne([c, p0], O, 2.6) + ligne([c, p0], nuance(t, 0.1), 1.2);
          r += '<rect x="' + n1(p0[0] - 1.6) + '" y="' + n1(p0[1] - 7) + '" width="3.2" height="7" fill="#fbf3e6" stroke="' + O + '" stroke-width="0.7"/><ellipse cx="' + n1(p0[0]) + '" cy="' + n1(p0[1] - 9) + '" rx="1.5" ry="2.6" fill="#ffd43b"/>';
          return r;
        };
        bras.slice(0, 3).forEach(function (q) { s += bougie(q); });
        s += '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="7" ry="5" fill="' + t + '" stroke="' + O + '" stroke-width="1.2"/><path d="M' + n1(c[0]) + ' ' + n1(c[1] + 5) + ' l-2 5 h4z" fill="' + t + '" stroke="' + O + '" stroke-width="0.8"/>';
        s += ligne([b, [c[0], c[1] - 5]], O, 1.6);
        bras.slice(3).forEach(function (q) { s += bougie(q); });
        return s;
      } },
    tapisRond: { nom: 'Tapis rond', rayon: 'deco', plan: 'sol', w: 2, d: 2, h: 0, plat: true, t: 'sauge', exclusif: true,
      dessin: function (k, t) {
        var c2 = '#efe2c8', s = '<g transform="' + plan(k, [0, 0, 0], [1, 0, 0], [0, 1, 0]) + '">';
        s += '<circle cx="40" cy="40" r="36" fill="' + t + '" stroke="' + O + '" stroke-width="' + EP * 1.6 + '"/>';
        s += '<circle cx="40" cy="40" r="30" fill="none" stroke="' + c2 + '" stroke-width="2.4"/><circle cx="40" cy="40" r="26" fill="none" stroke="' + nuance(t, -0.25) + '" stroke-width="1.4"/>';
        for (var a = 0; a < 8; a++) { var an = a * Math.PI / 4; s += '<ellipse cx="' + n1(40 + Math.cos(an) * 14) + '" cy="' + n1(40 + Math.sin(an) * 14) + '" rx="6" ry="3" transform="rotate(' + a * 45 + ' ' + n1(40 + Math.cos(an) * 14) + ' ' + n1(40 + Math.sin(an) * 14) + ')" fill="' + nuance(t, 0.25) + '" stroke="' + c2 + '" stroke-width="1"/>'; }
        s += '<circle cx="40" cy="40" r="6" fill="#d8a73a" stroke="' + nuance(t, -0.25) + '" stroke-width="1.2"/>';
        return s + '</g>';
      } },
    fontaine: { nom: 'Fontaine', rayon: 'meubles', plan: 'sol', w: 1, d: 1, h: 1.4, t: '#a8a29a', chez: 'jardin', lieu: 'dehors', exclusif: true, usage: 'boire',
      dessin: function (k, t) {
        var P = k.P, c = P(0.5, 0.5, 0), s = '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="22" ry="11" fill="#000" opacity="0.18"/>';
        s += cylindre(k, 0.5, 0.5, 0, 0.44, 0.26, t);
        var w = P(0.5, 0.5, 0.26);
        s += '<ellipse cx="' + n1(w[0]) + '" cy="' + n1(w[1]) + '" rx="16" ry="8" fill="#5aa0d0"/><path d="M' + n1(w[0] - 10) + ' ' + n1(w[1]) + ' h5 M' + n1(w[0] + 4) + ' ' + n1(w[1] + 3) + ' h6" stroke="#d6efff" stroke-width="1.2" stroke-linecap="round"/>';
        s += cylindre(k, 0.5, 0.5, 0.26, 0.08, 0.52, t, 0.06, false) + cylindre(k, 0.5, 0.5, 0.76, 0.12, 0.08, t, 0.22);
        var h = P(0.5, 0.5, 0.84);
        s += '<ellipse cx="' + n1(h[0]) + '" cy="' + n1(h[1]) + '" rx="7" ry="3.5" fill="#5aa0d0"/>';
        s += '<path d="M' + n1(h[0]) + ' ' + n1(h[1] - 1) + ' V' + n1(h[1] - 14) + ' M' + n1(h[0]) + ' ' + n1(h[1] - 14) + ' Q' + n1(h[0] - 8) + ' ' + n1(h[1] - 18) + ' ' + n1(h[0] - 11) + ' ' + n1(h[1] - 2) +
          ' M' + n1(h[0]) + ' ' + n1(h[1] - 14) + ' Q' + n1(h[0] + 8) + ' ' + n1(h[1] - 18) + ' ' + n1(h[0] + 11) + ' ' + n1(h[1] - 2) + '" fill="none" stroke="#9fd3f0" stroke-width="1.8" stroke-linecap="round"/>';
        [[-12, 6], [12, 7], [-6, 10], [7, 11]].forEach(function (d) { s += '<circle cx="' + n1(h[0] + d[0]) + '" cy="' + n1(h[1] + d[1]) + '" r="1" fill="#d6efff"/>'; });
        return s;
      } },
    nichoir: { nom: 'Nichoir', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 1.9, t: 'sauge', chez: 'jardin', lieu: 'dehors', exclusif: true, usage: 'regarder',
      dessin: function (k, t) {
        var P = k.P, c = P(0.5, 0.5, 0), s = '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="10" ry="5" fill="#000" opacity="0.18"/>';
        s += cylindre(k, 0.5, 0.5, 0, 0.05, 1.3, '#7a5232', null, false);
        s += boite(k, 0.33, 0.33, 1.3, 0.34, 0.34, 0.32, t, 1.5);
        s += '<g transform="' + face(k, 0.33, 0.67, 1.62) + '">' + rond(6.8, 5, 2.6, '#3a2c22', 0.7) + '<path d="M6.8 9.5 v3" stroke="' + O + '" stroke-width="1.2"/></g>';
        var p1 = P(0.7, 0.3, 1.62), p2 = P(0.7, 0.7, 1.62), p3 = P(0.3, 0.7, 1.62), sm = P(0.5, 0.5, 1.86);
        s += poly([p1, p2, sm], '#a8483a', 1) + poly([p2, p3, sm], '#c25b4a', 1);
        // un oiseau sur le toit
        var o = P(0.5, 0.5, 1.86);
        s += '<path d="M' + n1(o[0] - 1) + ' ' + n1(o[1] - 1) + ' q4 -6 9 -3 q-2 4 -9 3z" fill="#4dabf7" stroke="' + O + '" stroke-width="0.8"/>' + rond(o[0] + 7.5, o[1] - 5.5, 2.4, '#4dabf7', 0.8) +
          '<path d="M' + n1(o[0] + 9.6) + ' ' + n1(o[1] - 5.5) + ' l2.2 0.6 l-2.2 0.6z" fill="#f5c542"/><circle cx="' + n1(o[0] + 8) + '" cy="' + n1(o[1] - 6.2) + '" r="0.6" fill="' + O + '"/>';
        return s;
      } }
  });

  // ---------- Les décos d'avant (4.20) : bibelots sur socle, cadres au mur, couchages ----------
  // Chaque ancienne déco de la boutique, souvenir d'expédition, du Donjon, de la Vallée ou de fête devient un objet de la maison :
  // ob = { m: 'bibelot' | 'cadre' | 'couchage', a: identifiant de l'article, i, j, o, z, t }. Son icône est dessinée (vallee-pictos.js).
  // Quelques décos ont un vrai meuble qui leur ressemble : elles deviennent ce meuble.
  var DECO_MEUBLE = { plante: 'plante', tableau: 'tableau', horloge: 'horloge', lampe: 'lampadaire', balle: 'ballon', peluche: 'nounours', miroir: 'miroir' };
  var DECO_MUR = { 'val-carte': 1, 'val-banniere': 1, etendard: 1, blason: 1, chaussette: 1 };   // 4.95 : la chaussette de Noël se pend au mur
  var COUCHAGES = { coussin: 1, panier: 1, niche: 1, chateau: 1 };
  // Article → icône (même table que le livre des trésors de la Vallée, plus les décos de la boutique et des fêtes)
  var PICTO_DECO = { clap: 'clap', popcorn: 'popcorn', bobine: 'bobine', projecteur: 'projecteur', microscope: 'microscope', eprouvettes: 'fiole', telescope: 'longuevue', aimant: 'aimant',
    blason: 'bouclier', etendard: 'drapeau', chandelier: 'chandelier', heaume: 'heaume', mappemonde: 'mappemonde', boussole: 'boussole', coquillage: 'coquillage', ancre: 'ancre',
    'cle-donjon': 'cle', 'coffre-tresor': 'coffre', bouclier: 'bouclier', 'couronne-gluant': 'couronne',
    'val-lanterne': 'lanterne', 'val-banniere': 'drapeau', 'val-champi': 'champignon', 'val-hibou': 'hibou', 'val-lucioles': 'luciole', 'val-edelweiss': 'fleur', 'val-carte': 'carte',
    'fab-tabouret': 'tabouret', 'fab-bouquet': 'bouquet', 'fab-nichoir': 'nichoir', 'fab-statuette': 'statue', 'fab-muret': 'tulipe', 'fab-lampe': 'boule', 'fab-vitrine': 'cristal', 'fab-bassin': 'fontaine',
    cactus: 'cactus', tournesol: 'tournesol', pelote: 'pelote', os: 'os', livres: 'livres', radio: 'radio', bocal: 'bocal',
    'boule-facettes': 'boulefacettes', poele: 'crepe', bouquet: 'bouquet', 'pot-or': 'trefle', 'nid-oeufs': 'nid', guitare: 'guitare', parasol: 'parasol', citrouille: 'citrouille', ballons: 'ballons', sapin: 'sapin', bonhomme: 'bonhomme', chaussette: 'chaussette', 'couronne-avent': 'couronneavent', 'boule-neige': 'bouleneige',
    coussin: 'coussin', panier: 'panier', niche: 'niche', chateau: 'chateau' };
  // Les décos lumineuses éclairent la nuit
  var DECO_LUMIERE = { 'val-lanterne': '#ffb347', 'val-champi': '#9ae6b4', 'val-lucioles': '#d8f56b', 'fab-lampe': '#c3a6ff', citrouille: '#ff922b', chandelier: '#ffc46b', 'boule-facettes': '#e5dbff', 'couronne-avent': '#ffc46b' };
  // Quel objet de la maison pour cet article (null : rien, comme les rideaux, déjà à la fenêtre)
  function objetDeco(aid) {
    if (DECO_MEUBLE[aid]) return { m: DECO_MEUBLE[aid] };
    if (aid === 'rideaux') return null;
    if (COUCHAGES[aid]) return { m: 'couchage', a: aid };
    return { m: DECO_MUR[aid] ? 'cadre' : 'bibelot', a: aid };
  }
  function icone(aid, cx, cy, taille) {
    var nom = PICTO_DECO[aid];
    if (typeof VLP === 'undefined') return '';
    if (!nom && typeof CP !== 'undefined' && CP.art) nom = VLP.nom((CP.art(aid) || {}).ico || '');
    if (nom === 'hibou' && typeof VLD !== 'undefined' && VLD.habitant) {
      var t = taille || 24; return VLD.habitant('hibou', t).replace('<svg ', '<svg x="' + n1(cx - t / 2) + '" y="' + n1(cy - t * 0.62) + '" ');
    }
    return nom ? VLP.g(nom, cx, cy, taille || 24) : rond(cx, cy, (taille || 24) * 0.3, '#e9b949', 1);
  }
  function nomDeco(aid) { var a = typeof CP !== 'undefined' && CP.art ? CP.art(aid) : null; return (a && a.nom) || 'Bibelot'; }
  // 4.50 (demande d'une joueuse) : les plantes ne sont plus sur un socle, mais dans un pot posé au sol
  var PLANTES_POT = { cactus: 'cactus', tournesol: 'tournesol', 'val-edelweiss': 'edelweiss' };
  function plantePot(k, sorte, pot) {
    var P = k.P, c = P(0.5, 0.5, 0), s = '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="14" ry="7" fill="#000" opacity="0.18"/>';
    s += cylindre(k, 0.5, 0.5, 0, 0.16, 0.34, pot, 0.21) + cylindre(k, 0.5, 0.5, 0.3, 0.22, 0.07, nuance(pot, 0.1), 0.22);
    var h = P(0.5, 0.5, 0.37), x = h[0], y = h[1];
    s += '<ellipse cx="' + n1(x) + '" cy="' + n1(y) + '" rx="8.5" ry="4.2" fill="#4a3426"/>';
    function tige(x0, y0, x1, y1, ep) { return '<path d="M' + n1(x0) + ' ' + n1(y0) + ' L' + n1(x1) + ' ' + n1(y1) + '" stroke="' + O + '" stroke-width="' + (ep + 2) + '" stroke-linecap="round"/><path d="M' + n1(x0) + ' ' + n1(y0) + ' L' + n1(x1) + ' ' + n1(y1) + '" stroke="#4f8a46" stroke-width="' + ep + '" stroke-linecap="round"/>'; }
    function feuille(x0, y0, dx, dy, c) {
      return '<path d="M' + n1(x0) + ' ' + n1(y0) + ' q' + n1(dx * 0.2 - dy * 0.35) + ' ' + n1(dy * 0.2 + dx * 0.35) + ' ' + n1(dx) + ' ' + n1(dy) + ' q' + n1(-dx * 0.55 + dy * 0.35) + ' ' + n1(-dy * 0.55 - dx * 0.35) + ' ' + n1(-dx) + ' ' + n1(-dy) + 'Z" fill="' + (c || '#5a9a4f') + '" stroke="' + O + '" stroke-width="1.1" stroke-linejoin="round"/>';
    }
    if (sorte === 'cactus') {
      var V = '#5aa860', Vf = '#40854a';
      s += '<path d="M' + n1(x - 13) + ' ' + n1(y - 22) + ' q0 -6 3.5 -6 t3.5 6 v8 h2.5 v4 h-6 q-3.5 0 -3.5 -4z" fill="' + Vf + '" stroke="' + O + '" stroke-width="1.2"/>';
      s += '<path d="M' + n1(x + 13) + ' ' + n1(y - 27) + ' q0 -6 -3.5 -6 t-3.5 6 v13 h-2.5 v4 h6 q3.5 0 3.5 -4z" fill="' + Vf + '" stroke="' + O + '" stroke-width="1.2"/>';
      s += '<path d="M' + n1(x - 6) + ' ' + n1(y) + ' V' + n1(y - 32) + ' q0 -7 6 -7 t6 7 V' + n1(y) + 'z" fill="' + V + '" stroke="' + O + '" stroke-width="1.3"/>';
      s += ligne([[x - 2, y - 2], [x - 2, y - 35]], '#7cc06a', 1.1) + ligne([[x + 2.5, y - 2], [x + 2.5, y - 34]], Vf, 0.9);
      [[-3.5, -26], [3.5, -18], [-3.5, -10], [3.5, -31]].forEach(function (p) { s += '<path d="M' + n1(x + p[0]) + ' ' + n1(y + p[1]) + ' l' + (p[0] > 0 ? 2.2 : -2.2) + ' -1" stroke="#f8f0dc" stroke-width="0.8"/>'; });
      s += rond(x + 1, y - 40, 2.8, '#f783ac', 0.9) + rond(x + 1, y - 40, 1, '#fcc419', 0);
    } else if (sorte === 'tournesol') {
      s += tige(x, y - 1, x + 1, y - 42, 2.2) + feuille(x + 0.5, y - 16, -13, -6) + feuille(x + 0.8, y - 25, 12, -7, '#4f8a46');
      var fx = x + 1, fy = y - 46, p = '';
      for (var a = 0; a < 360; a += 30) p += '<ellipse cx="' + n1(fx) + '" cy="' + n1(fy - 8.5) + '" rx="3.4" ry="6" transform="rotate(' + a + ' ' + n1(fx) + ' ' + n1(fy) + ')" fill="#fcc419" stroke="' + O + '" stroke-width="1"/>';
      s += p + rond(fx, fy, 6.5, '#8d5a2b', 1.2) + rond(fx - 1.6, fy - 1.6, 1, '#6b4224', 0) + rond(fx + 1.8, fy + 0.8, 1, '#6b4224', 0) + rond(fx + 0.2, fy + 2.4, 1, '#6b4224', 0);
    } else {
      // edelweiss : touffe grise et étoiles blanches
      s += feuille(x, y - 1, -11, -8, '#8faa86') + feuille(x, y - 1, 11, -9, '#8faa86') + feuille(x, y - 1, -2, -14, '#a3bd9a');
      [[-7, -20, 5.5], [6, -24, 6], [0, -31, 5]].forEach(function (f) {
        s += tige(x, y - 3, x + f[0], y + f[1], 1.4);
        var cx = x + f[0], cy = y + f[1], e = '';
        for (var b = 0; b < 360; b += 45) e += '<ellipse cx="' + n1(cx) + '" cy="' + n1(cy - f[2] * 0.62) + '" rx="' + n1(f[2] * 0.3) + '" ry="' + n1(f[2] * 0.62) + '" transform="rotate(' + b + ' ' + n1(cx) + ' ' + n1(cy) + ')" fill="#fbf6ec" stroke="' + O + '" stroke-width="0.8"/>';
        s += e + rond(cx, cy, f[2] * 0.32, '#e9d46a', 0.8);
      });
    }
    return s;
  }
  // 4.78 (demandé par l'utilisateur) : le bonhomme de neige de Noël tient debout dans le jardin, sans socle ; l'écharpe prend la teinte choisie
  function bonhommeNeige(k, echarpe) {
    var c = k.P(0.5, 0.5, 0), x = c[0], y = c[1], B = '#fbfcfd', Bo = '#d9e3ee';
    var boule = function (cy, r) {
      return '<circle cx="' + n1(x) + '" cy="' + n1(y + cy) + '" r="' + r + '" fill="' + B + '" stroke="' + O + '" stroke-width="' + EP + '"/>' +
        '<path d="M' + n1(x + r * 0.2) + ' ' + n1(y + cy + r * 0.98) + ' A' + r + ' ' + r + ' 0 0 0 ' + n1(x + r * 0.98) + ' ' + n1(y + cy - r * 0.2) + ' A' + n1(r * 1.1) + ' ' + n1(r * 1.1) + ' 0 0 1 ' + n1(x + r * 0.2) + ' ' + n1(y + cy + r * 0.98) + 'Z" fill="' + Bo + '"/>' +
        '<ellipse cx="' + n1(x - r * 0.38) + '" cy="' + n1(y + cy - r * 0.42) + '" rx="' + n1(r * 0.28) + '" ry="' + n1(r * 0.18) + '" fill="#fff"/>';
    };
    var s = '<ellipse cx="' + n1(x) + '" cy="' + n1(y) + '" rx="17" ry="8.5" fill="#000" opacity="0.16"/><ellipse cx="' + n1(x) + '" cy="' + n1(y - 1) + '" rx="15" ry="6.5" fill="#eef4f9" stroke="' + O + '" stroke-width="1"/>';
    // les bras en branches, derrière le corps
    s += '<path d="M' + n1(x - 7) + ' ' + n1(y - 31) + ' l-11 -7 M' + n1(x - 14) + ' ' + n1(y - 35.5) + ' l-1 -4.5 M' + n1(x + 7) + ' ' + n1(y - 31) + ' l12 -5 M' + n1(x + 14) + ' ' + n1(y - 34) + ' l2.5 -4" stroke="' + O + '" stroke-width="3.2" stroke-linecap="round" fill="none"/>';
    s += '<path d="M' + n1(x - 7) + ' ' + n1(y - 31) + ' l-11 -7 M' + n1(x - 14) + ' ' + n1(y - 35.5) + ' l-1 -4.5 M' + n1(x + 7) + ' ' + n1(y - 31) + ' l12 -5 M' + n1(x + 14) + ' ' + n1(y - 34) + ' l2.5 -4" stroke="#8a5a32" stroke-width="1.6" stroke-linecap="round" fill="none"/>';
    s += boule(-12, 13) + boule(-31.5, 9.5) + boule(-46, 7.5);
    // boutons de charbon
    [-35, -29.5, -24].forEach(function (b) { s += '<circle cx="' + n1(x + 0.5) + '" cy="' + n1(y + b) + '" r="1.3" fill="' + O + '"/>'; });
    // l'écharpe autour du cou, un pan qui pend
    var e2 = nuance(echarpe, -0.2);
    s += '<path d="M' + n1(x - 7.5) + ' ' + n1(y - 41) + ' Q' + n1(x) + ' ' + n1(y - 37) + ' ' + n1(x + 7.5) + ' ' + n1(y - 41) + ' L' + n1(x + 7.8) + ' ' + n1(y - 37.6) + ' Q' + n1(x) + ' ' + n1(y - 33.4) + ' ' + n1(x - 7.8) + ' ' + n1(y - 37.6) + 'Z" fill="' + echarpe + '" stroke="' + O + '" stroke-width="1.2" stroke-linejoin="round"/>';
    s += '<path d="M' + n1(x + 3.5) + ' ' + n1(y - 37) + ' l2.8 9.5 l-4.6 0.9 l-1.2 -9.6Z" fill="' + e2 + '" stroke="' + O + '" stroke-width="1.1" stroke-linejoin="round"/>';
    s += '<path d="M' + n1(x + 2.2) + ' ' + n1(y - 28) + ' l0.6 2 M' + n1(x + 3.8) + ' ' + n1(y - 28.3) + ' l0.6 2 M' + n1(x + 5.3) + ' ' + n1(y - 28.6) + ' l0.6 2" stroke="' + O + '" stroke-width="0.8"/>';
    // le visage : yeux de charbon, nez de carotte, sourire
    s += '<circle cx="' + n1(x - 2.8) + '" cy="' + n1(y - 48) + '" r="1.2" fill="' + O + '"/><circle cx="' + n1(x + 2.6) + '" cy="' + n1(y - 48.3) + '" r="1.2" fill="' + O + '"/>';
    s += '<path d="M' + n1(x) + ' ' + n1(y - 46.6) + ' l7.5 1.9 -7.4 1.1z" fill="#f76707" stroke="' + O + '" stroke-width="0.8" stroke-linejoin="round"/>';
    [[-3.2, -42.6], [-1.6, -41.9], [0.2, -41.7], [2, -41.9]].forEach(function (q) { s += '<circle cx="' + n1(x + q[0]) + '" cy="' + n1(y + q[1]) + '" r="0.65" fill="' + O + '"/>'; });
    // le chapeau haut de forme
    s += '<ellipse cx="' + n1(x) + '" cy="' + n1(y - 52.5) + '" rx="8.5" ry="2.6" fill="#343a40" stroke="' + O + '" stroke-width="1.2"/>';
    s += '<path d="M' + n1(x - 5.2) + ' ' + n1(y - 53) + ' V' + n1(y - 62) + ' A5.2 1.7 0 0 1 ' + n1(x + 5.2) + ' ' + n1(y - 62) + ' V' + n1(y - 53) + ' A5.2 1.7 0 0 1 ' + n1(x - 5.2) + ' ' + n1(y - 53) + 'Z" fill="#3f454b" stroke="' + O + '" stroke-width="1.2"/>';
    s += '<path d="M' + n1(x - 5.2) + ' ' + n1(y - 55.5) + ' A5.2 1.7 0 0 0 ' + n1(x + 5.2) + ' ' + n1(y - 55.5) + ' V' + n1(y - 54) + ' A5.2 1.7 0 0 1 ' + n1(x - 5.2) + ' ' + n1(y - 54) + 'Z" fill="' + echarpe + '"/>';
    s += '<ellipse cx="' + n1(x) + '" cy="' + n1(y - 62) + '" rx="5.2" ry="1.7" fill="#4b5157" stroke="' + O + '" stroke-width="1"/>';
    return s;
  }
  // 4.95 (demandé par l'utilisateur : « la déco chaussette doit aller au mur ») : la chaussette de Noël pendue à un clou, pointe vers la gauche
  function chaussetteMur(rouge) {
    var r2 = nuance(rouge, -0.22), B = '#f8f4ec';
    var s = '<path d="M21 4 q-3 -3 -6 0" stroke="#8a6a4a" stroke-width="1.2" fill="none"/><circle cx="18" cy="2.6" r="1.4" fill="#8d959c" stroke="' + O + '" stroke-width="0.7"/>';
    s += '<path d="M12.5 11 H28.5 V27 Q28.5 34 21.5 36.5 L12 40 Q6 41.6 4.6 37 Q3.6 32.6 8.6 30.6 L12.5 28.6Z" fill="#000" opacity="0.18" transform="translate(1.4 1.6)"/>';
    s += '<path d="M12.5 11 H28.5 V27 Q28.5 34 21.5 36.5 L12 40 Q6 41.6 4.6 37 Q3.6 32.6 8.6 30.6 L12.5 28.6Z" fill="' + rouge + '" stroke="' + O + '" stroke-width="1.4" stroke-linejoin="round"/>';
    s += '<path d="M22 13 V26.5 Q22 31.5 17 34" stroke="' + r2 + '" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.6"/>';
    s += '<path d="M5.2 37.8 Q4.2 33.4 8.6 31.2 L10 30.5 Q11 35.5 14 38.6 L12 39.6 Q6.6 41.6 5.2 37.8Z" fill="' + B + '" stroke="' + O + '" stroke-width="1.1" stroke-linejoin="round"/>';
    s += '<path d="M28.5 26.5 Q28 32 24 35 Q22 31 23.5 27Z" fill="' + B + '" stroke="' + O + '" stroke-width="1" stroke-linejoin="round"/>';
    s += '<rect x="10.8" y="5" width="19.4" height="8" rx="2.6" fill="' + B + '" stroke="' + O + '" stroke-width="1.3"/>';
    s += '<path d="M13.5 7.5 h3 M19 8.8 h2.5 M24 7.2 h3" stroke="#d9d0c0" stroke-width="1" stroke-linecap="round"/>';
    s += '<path d="M20.5 17 v7 M17.5 18.7 l6 3.6 M17.5 22.3 l6 -3.6" stroke="' + B + '" stroke-width="1" stroke-linecap="round"/>';
    return s;
  }
  // 4.81 : le sapin de Noël aussi tient debout au sol (le petit sapin sur socle passait inaperçu) ; ses boules prennent la teinte choisie
  function sapinNoel(k, boule) {
    var c = k.P(0.5, 0.5, 0), x = c[0], y = c[1], V = '#2f7d4f', Vf = '#22603b', Vc = '#3f9a62';
    var s = '<ellipse cx="' + n1(x) + '" cy="' + n1(y) + '" rx="17" ry="8.5" fill="#000" opacity="0.16"/>';
    // le pot (seau rouge cerclé d'or)
    s += '<path d="M' + n1(x - 9) + ' ' + n1(y - 12) + ' L' + n1(x - 7) + ' ' + n1(y - 1) + ' Q' + n1(x) + ' ' + n1(y + 2.5) + ' ' + n1(x + 7) + ' ' + n1(y - 1) + ' L' + n1(x + 9) + ' ' + n1(y - 12) + 'Z" fill="#c0392b" stroke="' + O + '" stroke-width="' + EP + '" stroke-linejoin="round"/>';
    s += '<ellipse cx="' + n1(x) + '" cy="' + n1(y - 12) + '" rx="9" ry="3" fill="#d4a017" stroke="' + O + '" stroke-width="1.2"/>';
    s += '<rect x="' + n1(x - 2) + '" y="' + n1(y - 17) + '" width="4" height="5" fill="#7a4a2a" stroke="' + O + '" stroke-width="1"/>';
    // trois étages de branches, du bas vers le haut
    [[-15, 17, 13], [-27, 13.5, 12], [-38, 10, 11]].forEach(function (e, n) {
      var b = y + e[0], l = e[1], h = e[2];
      s += '<path d="M' + n1(x - l) + ' ' + n1(b) + ' Q' + n1(x) + ' ' + n1(b + 4) + ' ' + n1(x + l) + ' ' + n1(b) + ' L' + n1(x) + ' ' + n1(b - h - 6) + 'Z" fill="' + V + '" stroke="' + O + '" stroke-width="' + EP + '" stroke-linejoin="round"/>';
      s += '<path d="M' + n1(x + 1) + ' ' + n1(b - h - 5) + ' L' + n1(x + l) + ' ' + n1(b) + ' Q' + n1(x + l * 0.5) + ' ' + n1(b + 2.6) + ' ' + n1(x + 1) + ' ' + n1(b + 3) + 'Z" fill="' + Vf + '"/>';
      s += '<path d="M' + n1(x - l * 0.55) + ' ' + n1(b - 3) + ' L' + n1(x - 2) + ' ' + n1(b - h - 2) + '" stroke="' + Vc + '" stroke-width="1.6" stroke-linecap="round"/>';
      // la guirlande
      s += '<path d="M' + n1(x - l * 0.78) + ' ' + n1(b - 2) + ' Q' + n1(x) + ' ' + n1(b - h * 0.28) + ' ' + n1(x + l * 0.75) + ' ' + n1(b - h * 0.55) + '" stroke="#f1c40f" stroke-width="1.4" fill="none" stroke-dasharray="1.6 1.4"/>';
      // les boules
      var bs = [[-0.55, -1.2], [0.15, -2], [0.6, -0.8]];
      bs.forEach(function (q, i) {
        if (n === 2 && i === 2) return;
        var bx = x + l * q[0], by = b + q[1], col = i === 1 ? '#f1c40f' : boule;
        s += '<circle cx="' + n1(bx) + '" cy="' + n1(by) + '" r="2.3" fill="' + col + '" stroke="' + O + '" stroke-width="0.9"/><circle cx="' + n1(bx - 0.7) + '" cy="' + n1(by - 0.7) + '" r="0.7" fill="#fff" opacity="0.8"/>';
      });
    });
    // l'étoile au sommet
    var sx = x, sy = y - 57, pts = [];
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.4 : 5.6; pts.push(n1(sx + r * Math.cos(a)) + ' ' + n1(sy + r * Math.sin(a))); }
    s += '<path d="M' + pts.join(' L') + 'Z" fill="#ffd43b" stroke="' + O + '" stroke-width="1.1" stroke-linejoin="round"/>';
    return s;
  }
  Object.assign(MEUBLES, {
    bibelot: { nom: 'Bibelot', rayon: 'deco', plan: 'sol', w: 1, d: 1, h: 1.1, t: 'sable', lieu: 'partout', usage: 'bibelot', deco: true,
      dessin: function (k, t, ob) {
        if (ob && PLANTES_POT[ob.a]) return plantePot(k, PLANTES_POT[ob.a], ob.t ? t : '#c9733f');   // le pot prend la teinte choisie
        if (ob && ob.a === 'bonhomme') return bonhommeNeige(k, ob.t ? t : '#a8483a');
        if (ob && ob.a === 'sapin') return sapinNoel(k, ob.t ? t : '#c43a31');
        var P = k.P;
        // 5.75 (souhait des testeurs) : posé à même le sol, sans socle, un peu plus grand
        if (ob && ob.s === 'sol') { var bs = P(0.5, 0.5, 0); return '<ellipse cx="' + n1(bs[0]) + '" cy="' + n1(bs[1]) + '" rx="13" ry="6" fill="#000" opacity="0.18"/>' + icone(ob.a, bs[0], bs[1] - 17, 36); }
        var s = ombreSol(k, 0.26, 0.26, 0.48, 0.48);
        s += boite(k, 0.24, 0.24, 0, 0.52, 0.52, 0.08, nuance(t, -0.15), 1.5) + boite(k, 0.3, 0.3, 0.08, 0.4, 0.4, 0.34, t, 1.2) + boite(k, 0.26, 0.26, 0.42, 0.48, 0.48, 0.06, nuance(t, 0.1), 1.2);
        var h = P(0.5, 0.5, 0.48);
        return s + icone(ob && ob.a, h[0], h[1] - 14, 30);
      } },
    cadre: { nom: 'Cadre', rayon: 'deco', plan: 'mur', w: 1, h: 0.85, z: 1.25, t: 'chocolat', deco: true,
      dessin: function (k, t, ob) {
        var s = '<g transform="' + plan(k, [0, 0, k.z + 0.85], [1, 0, 0], [0, 0, -1]) + '">';
        if (ob && ob.a === 'chaussette') return s + chaussetteMur(ob.t ? t : '#d0312d') + '</g>';
        // 5.75 : accroché au mur tel quel, sans cadre (un clou et une ficelle)
        if (ob && ob.s === 'nu') return s + '<path d="M13 9 L20 2.5 L27 9" fill="none" stroke="#8d6a3f" stroke-width="0.9"/>' + rond(20, 2.5, 1.3, '#6b7785', 0.6) + icone(ob.a, 20, 19, 32) + '</g>';
        s += '<rect x="4" y="1.5" width="32" height="31" rx="2" fill="' + t + '" stroke="' + O + '" stroke-width="1.6"/><rect x="7.5" y="5" width="25" height="24" rx="1" fill="#fbf3e6" stroke="' + O + '" stroke-width="0.9"/>';
        s += '<path d="M8 5.5 h24" stroke="' + nuance(t, 0.35) + '" stroke-width="1"/>' + icone(ob && ob.a, 20, 17, 20);
        return s + '</g>';
      } },
    couchage: { nom: 'Couchage', rayon: 'meubles', plan: 'sol', plat: true, w: 1, d: 1, h: 0.7, t: 'prune', lieu: 'partout', usage: 'refuge', deco: true,
      dessin: function (k, t, ob) {
        var r = ob && typeof CP !== 'undefined' && CP.REFUGES ? CP.REFUGES[ob.a] : null, b = k.P(0.5, 0.62, 0);
        if (!r) return ombreSol(k, 0.15, 0.15, 0.7, 0.7) + boite(k, 0.15, 0.15, 0, 0.7, 0.7, 0.18, t, 4);
        var g = boiteCouchage(ob, b[0], b[1]);
        return '<svg x="' + n1(g.x) + '" y="' + n1(g.y) + '" width="' + n1(g.w) + '" height="' + n1(g.h) + '" viewBox="0 0 240 200" overflow="visible">' + r.fond + r.devant + '</svg>';
      } }
  });
  // Où se dessine un couchage (bx, by = son pied à l'écran) : le même cadre sert à y glisser le compagnon
  function boiteCouchage(ob, bx, by) {
    var w = ob.a === 'chateau' ? 92 : ob.a === 'niche' ? 84 : 76, h = w * 200 / 240;
    return { x: bx - w / 2, y: by - h * 0.93, w: w, h: h, k: w / 240 };
  }
  // Lumière des décos qui éclairent (la scène la lit sur l'objet)
  function lumiereDe(ob) {
    var m = MEUBLES[ob.m]; if (!m) return null;
    if (m.lumiere) return m.lumiere;
    if (ob.a && DECO_LUMIERE[ob.a]) return ob.m === 'cadre' ? { u: 0.5, v: 0.1, z: 1.6, r: 1.3, c: DECO_LUMIERE[ob.a] } : { u: 0.5, v: 0.5, z: 0.75, r: 1.5, c: DECO_LUMIERE[ob.a] };
    return null;
  }
  // Nom d'un objet posé (un bibelot porte le nom de son article)
  function nomObjet(ob) { return ob.a ? nomDeco(ob.a) : (MEUBLES[ob.m] || {}).nom || ''; }

  Object.keys(ASSISES).forEach(function (id) { if (MEUBLES[id]) MEUBLES[id].assise = ASSISES[id]; });

  // ---------- Petits objets posés sur les meubles (5.78, souhait des testeurs) ----------
  // plan 'dessus' : ne se posent pas dans la pièce, mais sur un meuble qui a un dessus (MEUBLES[id].dessus : hauteur et places).
  // petit(k, t, u, v, z) les dessine dans le repère du meuble, au point (u, v) de son plateau à la hauteur z.
  var PETITS = {
    robot: { nom: 'Robot pâtissier', t: 'framboise', petit: function (k, t, u, v, z) {
      var s = cylindre(k, u, v, z, 0.17, 0.07, nuance(t, -0.1)) + cylindre(k, u + 0.04, v, z + 0.07, 0.12, 0.17, '#d6dde2', 0.14);
      s += boite(k, u - 0.16, v - 0.1, z + 0.07, 0.1, 0.2, 0.42, t, 2) + boite(k, u - 0.16, v - 0.1, z + 0.45, 0.34, 0.2, 0.14, t, 4);
      var f = k.P(u + 0.06, v, z + 0.45); return s + ligne([f, [f[0], f[1] + 6]], '#9aa6b0', 1.4);
    } },
    mixeur: { nom: 'Mixeur', t: 'ardoise', petit: function (k, t, u, v, z) {
      var s = boite(k, u - 0.1, v - 0.1, z, 0.2, 0.2, 0.12, t, 2) + cylindre(k, u, v, z + 0.12, 0.09, 0.32, '#d6efff', 0.11);
      var c = k.P(u, v, z + 0.3); s += '<path d="M' + n1(c[0] - 4) + ' ' + n1(c[1]) + ' q4 -3 8 0" stroke="#e8590c" stroke-width="2" fill="none"/>';
      return s + cylindre(k, u, v, z + 0.44, 0.115, 0.04, nuance(t, -0.2));
    } },
    vase: { nom: 'Vase de fleurs', t: 'ciel', petit: function (k, t, u, v, z) {
      var s = cylindre(k, u, v, z, 0.08, 0.26, t, 0.05), f = k.P(u, v, z + 0.26);
      [[-6, -12, '#f783ac'], [0, -16, '#ffd43b'], [6, -11, '#e8590c'], [-2, -8, '#f6f1e7']].forEach(function (q) { s += ligne([f, [f[0] + q[0], f[1] + q[1]]], '#4f6e4a', 1.2) + rond(f[0] + q[0], f[1] + q[1], 2.8, q[2], 0.6); });
      return s;
    } },
    theiere: { nom: 'Théière et tasses', t: 'blanc', petit: function (k, t, u, v, z) {
      var s = cylindre(k, u, v, z, 0.12, 0.14, t, 0.1), c = k.P(u, v, z + 0.14);
      s += '<path d="M' + n1(c[0] + 7) + ' ' + n1(c[1] + 3) + ' q6 -2 7 -7" stroke="' + O + '" stroke-width="2.6" fill="none"/><path d="M' + n1(c[0] + 7) + ' ' + n1(c[1] + 3) + ' q6 -2 7 -7" stroke="' + t + '" stroke-width="1.2" fill="none"/>';
      s += rond(c[0], c[1] - 2, 1.8, nuance(t, -0.2), 0.6) + cylindre(k, u + 0.2, v + 0.15, z, 0.05, 0.06, '#c25b4a');
      return s;
    } },
    livres: { nom: 'Pile de livres', t: 'brique', petit: function (k, t, u, v, z) {
      return boite(k, u - 0.14, v - 0.1, z, 0.28, 0.2, 0.05, t, 1) + boite(k, u - 0.12, v - 0.08, z + 0.05, 0.25, 0.18, 0.05, '#3d5378', 1) + boite(k, u - 0.13, v - 0.1, z + 0.1, 0.26, 0.19, 0.05, '#d8a73a', 1);
    } },
    bougies: { nom: 'Bougies', t: 'creme', lumiere: { r: 1.2, c: '#ffb45c' }, petit: function (k, t, u, v, z) {
      var s = '';
      [[-0.07, 0, 0.2], [0.06, 0.05, 0.14], [0.02, -0.07, 0.1]].forEach(function (b) {
        s += cylindre(k, u + b[0], v + b[1], z, 0.04, b[2], t);
        var f = k.P(u + b[0], v + b[1], z + b[2]); s += '<path d="M' + n1(f[0]) + ' ' + n1(f[1] - 6) + ' q2.5 3 0 5 q-2.5 -2 0 -5z" fill="#ffb02e" stroke="#c2410c" stroke-width="0.5"/>';
      });
      return s;
    } },
    lampeTable: { nom: 'Lampe de table', t: 'moutarde', lumiere: { r: 1.8 }, petit: function (k, t, u, v, z) {
      var s = cylindre(k, u, v, z, 0.09, 0.04, '#3a2c22'), a = k.P(u, v, z + 0.04), b = k.P(u, v, z + 0.32);
      s += ligne([a, b], O, 3.4) + ligne([a, b], '#c9a66b', 1.6);
      return s + cylindre(k, u, v, z + 0.28, 0.16, 0.18, t, 0.09);
    } },
    fruits: { nom: 'Corbeille de fruits', t: 'miel', petit: function (k, t, u, v, z) {
      var s = cylindre(k, u, v, z, 0.16, 0.06, t, 0.2), f = k.P(u, v, z + 0.1);
      [[-5, -1, '#c25b4a'], [4, -2, '#e8a33a'], [0, -5.5, '#6cae5c'], [-1, 1.5, '#d8a73a']].forEach(function (q) { s += rond(f[0] + q[0], f[1] + q[1], 3.4, q[2]); });
      return s;
    } },
    assiettes: { nom: 'Pile d\'assiettes', t: 'blanc', petit: function (k, t, u, v, z) {
      var s = cylindre(k, u, v, z, 0.15, 0.14, t, 0.16);
      [0.035, 0.07, 0.105].forEach(function (h) { var c = k.P(u, v, z + h); s += '<path d="M' + n1(c[0] - 10.5) + ' ' + n1(c[1]) + ' Q' + n1(c[0]) + ' ' + n1(c[1] + 5.5) + ' ' + n1(c[0] + 10.5) + ' ' + n1(c[1]) + '" stroke="#a7c8de" stroke-width="0.9" fill="none"/>'; });
      var c = k.P(u, v, z + 0.14); return s + '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="6" ry="3" fill="none" stroke="#a7c8de" stroke-width="1"/>';
    } },
    photo: { nom: 'Cadre photo', t: 'moutarde', petit: function (k, t, u, v, z) {
      var s = boite(k, u - 0.12, v - 0.03, z, 0.24, 0.05, 0.28, t, 1);
      s += '<g transform="' + plan(k, [u - 0.1, v + 0.02, z + 0.26], [1, 0, 0], [0, 0, -1]) + '"><rect x="0" y="0" width="8" height="8.8" fill="#a7c8de"/><circle cx="4" cy="5" r="2" fill="#eeb08c"/><path d="M1 8.8 q3 -3 6 0" fill="#7d4a6b"/></g>';
      return s;
    } },
    succulente: { nom: 'Petite plante', t: 'terracotta', petit: function (k, t, u, v, z) {
      var s = cylindre(k, u, v, z, 0.08, 0.12, t, 0.1), c = k.P(u, v, z + 0.12);
      [[-5, -5], [5, -5], [0, -9], [-3, -2], [3, -2]].forEach(function (q) { s += '<ellipse cx="' + n1(c[0] + q[0] * 0.8) + '" cy="' + n1(c[1] + q[1] * 0.8) + '" rx="2.6" ry="4" transform="rotate(' + (q[0] * 6) + ' ' + n1(c[0] + q[0] * 0.8) + ' ' + n1(c[1] + q[1] * 0.8) + ')" fill="#6cae5c" stroke="' + O + '" stroke-width="0.6"/>'; });
      return s;
    } }
  };
  Object.keys(PETITS).forEach(function (id) {
    var p = PETITS[id];
    MEUBLES[id] = { nom: p.nom, rayon: 'deco', plan: 'dessus', w: 1, d: 1, h: 0.6, t: p.t, petit: p.petit,
      dessin: function (k, t) { var c = k.P(0.5, 0.5, 0); return '<ellipse cx="' + n1(c[0]) + '" cy="' + n1(c[1]) + '" rx="14" ry="6" fill="#000" opacity="0.15"/>' + p.petit(k, t, 0.5, 0.5, 0); } };
  });
  // Les meubles qui ont un dessus : hauteur du plateau et places (u, v), dans le repère du meuble
  var DESSUS = {
    tableBasse: { z: 0.45, places: [[0.5, 0.5], [1.0, 0.5], [1.5, 0.5]] },
    planTravail: { z: 0.96, places: [[0.3, 0.45], [0.75, 0.45]] },
    grandeTable: { z: 0.745, places: [[0.45, 0.5], [1.0, 0.5], [1.55, 0.5]] },
    tableRonde: { z: 0.79, places: [[0.5, 0.5]] },
    commode: { z: 0.97, places: [[0.3, 0.42], [0.7, 0.42]] },
    commodeLongue: { z: 0.9, places: [[0.4, 0.48], [1.0, 0.48], [1.6, 0.48]] },
    coiffeuse: { z: 0.78, places: [[0.5, 0.55]] },
    chevet: { z: 0.62, places: [[0.32, 0.6]] },
    bibliothequeBasse: null
  };
  Object.keys(DESSUS).forEach(function (id) { if (MEUBLES[id] && DESSUS[id]) MEUBLES[id].dessus = DESSUS[id]; });
  // Ce qui est posé sur un meuble : ob.dessus = [id du petit objet ou null, …] (une case par place) ; sans ob.dessus, sa déco d'origine
  function dessusDe(ob, k) {
    var m = MEUBLES[ob.m]; if (!m || !m.dessus || !Array.isArray(ob.dessus)) return '';
    var s = '';
    m.dessus.places.forEach(function (pl, x) {
      var pid = ob.dessus[x], p = pid && MEUBLES[pid];
      if (p && p.petit) s += p.petit(k, teinte(p.t), pl[0], pl[1], m.dessus.z);
    });
    return s;
  }
  // Seconde teinte : 'bois' pour les meubles dont le bois a sa couleur à part, sinon le nom de la partie (5.77)
  ['canape', 'fauteuil', 'commode', 'lit', 'armoire', 'tableJeu', 'litDouble', 'chevalBois', 'meubleTele', 'transat', 'pingPong', 'tonnelle', 'commodeLongue', 'fauteuilBascule', 'cheminee']
    .forEach(function (id) { if (MEUBLES[id]) MEUBLES[id].t2 = 'bois'; });
  MEUBLES.chaise.t2 = 'Coussin'; MEUBLES.bancCuisine.t2 = 'Coussins'; MEUBLES.banquette.t2 = 'Coussin';
  // Les deux parties d'un objet qu'on peut teindre en deux couleurs : [nom de la 1re, nom de la 2de], ou null
  function parties(ob) {
    var m = ob && MEUBLES[ob.m]; if (!m || !m.t2 || ob.a) return null;
    return m.t2 === 'bois' ? ['Couleur', 'Bois'] : ['Bois', m.t2];
  }
  // ---------- La boutique de Pipa : prix, habillages payants, vitrine de la semaine ----------
  var PRIX = {
    canape: 30, fauteuil: 18, tableBasse: 15, tapis: 12, bibliotheque: 25, commode: 18, lampadaire: 14, plante: 8, pouf: 6, malle: 12, poele: 30,
    fenetre: 15, tableau: 8, etagere: 8, horloge: 10, suspension: 12, planTravail: 25, cuisiniere: 25, frigo: 30, tableRonde: 15, grandeTable: 25, chaise: 8, gamelle: 6, ustensiles: 6,
    lit: 30, chevet: 15, armoire: 25, nounours: 8, miroir: 10, tableJeu: 25, arcade: 40, coffreJouets: 12, ballon: 4, cible: 8, vitrine: 25, piedestal: 18, ecu: 10,
    arbre: 20, banc: 15, massif: 8, bassin: 30, lanterne: 12,
    baignoire: 35, lavabo: 18, serviettes: 6, panierLinge: 8, canard: 4, porte: 20, porteManteau: 14, banquette: 18, parapluies: 8, paillasson: 6,
    tableauMarine: 10, tableauFleurs: 10, tableauPortrait: 12, tableauAbstrait: 10, pateres: 10, commodeLongue: 28, grandTapis: 22, douche: 30, colonne: 18, secheServiettes: 12, secheCheveux: 6, bancCuisine: 15,
    robot: 15, mixeur: 10, vase: 8, theiere: 8, livres: 5, bougies: 6, lampeTable: 10, fruits: 6, assiettes: 5, photo: 6, succulente: 5,
    rosier: 8, lavande: 8, tulipes: 8, transat: 15, tableJardin: 25, pingPong: 30, tonnelle: 40,
    appliqueGlobe: 10, appliqueTulipe: 10, appliqueBougeoir: 12, hautCuisine: 20, casseroles: 8, vaisselier: 10, litDouble: 45, coiffeuse: 25, valet: 12, psyche: 18, chevalBois: 15, tele: 25, meubleTele: 35,
    fauteuilBascule: 35, aquarium: 45, cheminee: 60, guirlande: 20, lustre: 40, tapisRond: 25, fontaine: 50, nichoir: 20
  };
  Object.keys(PRIX).forEach(function (id) { if (MEUBLES[id]) MEUBLES[id].prix = PRIX[id]; });
  // Habillages qui s'achètent : clé « genre:id »
  var HABILLAGES = [];
  MOTIFS_MUR.forEach(function (m) { if (m.prix) HABILLAGES.push({ cle: 'mur:' + m.id, genre: 'mur', id: m.id, nom: 'Murs : ' + m.nom.toLowerCase(), prix: m.prix }); });
  SOLS.forEach(function (m) { if (m.prix) HABILLAGES.push({ cle: 'sol:' + m.id, genre: 'sol', id: m.id, nom: 'Sol : ' + m.nom.toLowerCase(), prix: m.prix }); });
  PLINTHES.forEach(function (m) { if (m.prix) HABILLAGES.push({ cle: 'plinthe:' + m.id, genre: 'plinthe', id: m.id, nom: 'Plinthes : ' + m.nom.toLowerCase(), prix: m.prix }); });
  HABILLAGES.push({ cle: 'corniche', genre: 'corniche', id: 'corniche', nom: 'Corniche', prix: 10 });
  var HAB = {}; HABILLAGES.forEach(function (h) { HAB[h.cle] = h; });
  function habGratuit(cle) { return !HAB[cle]; }
  // Semaine de la vitrine (change le lundi, heure du téléphone), comme les rumeurs de la Vallée
  var JOUR = 86400000;
  function semaine(t) {
    var d = new Date(t || Date.now()); d.setHours(0, 0, 0, 0);
    return Math.floor(Math.round((d - new Date(2026, 10, 9)) / JOUR) / 7);
  }
  function lundiSuivant(t) { var d = new Date(2026, 10, 9); d.setDate(d.getDate() + (semaine(t) + 1) * 7); return d; }
  // Mélange fixe (le même pour tout le monde) ; la vitrine avance dans le cycle chaque semaine : chaque objet revient
  function melange(liste, graine) {
    var a = liste.slice(), x = graine;
    function r() { x = (x + 0x6D2B79F5) | 0; var t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), c = a[i]; a[i] = a[j]; a[j] = c; }
    return a;
  }
  var RARES = melange(Object.keys(MEUBLES).filter(function (id) { return MEUBLES[id].exclusif; }), 11);
  // Nouveautés (5.74) : les meubles des souhaits des testeurs, tous en vente sur un rayon à part jusqu'à la date de fin, puis dans la vitrine qui tourne
  var NOUVEAUTES = { fin: '2027-01-18', ids: ['baignoire', 'lavabo', 'serviettes', 'panierLinge', 'canard', 'porte', 'porteManteau', 'banquette', 'parapluies', 'paillasson',
    'appliqueGlobe', 'appliqueTulipe', 'appliqueBougeoir', 'hautCuisine', 'casseroles', 'vaisselier', 'litDouble', 'coiffeuse', 'valet', 'psyche', 'chevalBois', 'tele', 'meubleTele',
    'rosier', 'lavande', 'tulipes', 'transat', 'tableJardin', 'pingPong', 'tonnelle',
    'tableauMarine', 'tableauFleurs', 'tableauPortrait', 'tableauAbstrait', 'pateres', 'commodeLongue', 'grandTapis', 'douche', 'colonne', 'secheServiettes', 'secheCheveux', 'bancCuisine',
    'robot', 'mixeur', 'vase', 'theiere', 'livres', 'bougies', 'lampeTable', 'fruits', 'assiettes', 'photo', 'succulente'] };
  function nouveautes(t) { return (t || Date.now()) < new Date(NOUVEAUTES.fin + 'T00:00:00').getTime() ? NOUVEAUTES.ids : []; }
  var COURANTS = melange(Object.keys(MEUBLES).filter(function (id) { return !MEUBLES[id].exclusif && !MEUBLES[id].horsVitrine && MEUBLES[id].prix && nouveautes().indexOf(id) < 0; }), 23);
  // 4.50 : l'essentiel de la cuisine reste toujours en vente, à côté de la vitrine qui tourne (on peut y racheter des chaises)
  var TOUJOURS = ['chaise', 'grandeTable', 'tableRonde', 'planTravail'];
  var HABS = melange(HABILLAGES.map(function (h) { return h.cle; }), 37);
  function tranche(l, w, n) { var r = []; for (var q = 0; q < n; q++) r.push(l[((w * n + q) % l.length + l.length) % l.length]); return r; }
  // La vitrine d'une semaine : 2 objets rares, 4 courants, 2 habillages
  function vitrine(t) {
    var w = semaine(t);
    return { semaine: w, rares: tranche(RARES, w, 2), objets: tranche(COURANTS, w, 4), habillages: tranche(HABS, w, 2), fin: lundiSuivant(t) };
  }

  // ---------- Emprise, collisions ----------
  // Orientation d'un objet : 0 à 3 pour un objet qui pivote sur quatre côtés, sinon 0 ou 1
  function sens(ob) { var m = MEUBLES[ob.m], o = Math.round(ob.o || 0); return m && m.quatre && m.plan === 'sol' ? ((o % 4) + 4) % 4 : (o ? 1 : 0); }
  // Orientation suivante (bouton Pivoter / Retourner) : quart de tour pour un objet « quatre », miroir pour les autres
  function tourner(ob) { var m = MEUBLES[ob.m]; return m && m.quatre && m.plan === 'sol' ? (sens(ob) + 1) % 4 : (ob.o ? 0 : 1); }
  function emprise(ob) {
    var m = MEUBLES[ob.m];
    if (m.plan === 'mur') return { k0: ob.o ? ob.j : ob.i, k1: (ob.o ? ob.j : ob.i) + m.w, z0: ob.z, z1: ob.z + m.h, mur: ob.o };
    var o = sens(ob), w = o % 2 ? m.d : m.w, d = o % 2 ? m.w : m.d;
    return { i0: ob.i, j0: ob.j, i1: ob.i + w, j1: ob.j + d };
  }
  // L'objet tient-il dans la pièce sans toucher les autres ? (le compagnon compte comme un objet de 1 × 1)
  function placeLibre(piece, ob, ignorer) {
    var m = MEUBLES[ob.m], e = emprise(ob);
    if (m.plan === 'mur') {
      var lon = e.mur ? piece.p : piece.l;
      if (e.k0 < 0 || e.k1 > lon || e.z0 < 0.15 || e.z1 > (piece.h || HAUTEUR) - 0.15) return false;
      return piece.objets.every(function (a) {
        if (a === ignorer || a === ob || MEUBLES[a.m].plan !== 'mur') return true;
        var b = emprise(a);
        return b.mur !== e.mur || b.k1 <= e.k0 || b.k0 >= e.k1 || b.z1 <= e.z0 || b.z0 >= e.z1;
      });
    }
    if (e.i0 < 0 || e.j0 < 0 || e.i1 > piece.l || e.j1 > piece.p) return false;
    return piece.objets.every(function (a) {
      if (a === ignorer || a === ob) return true;
      var ma = MEUBLES[a.m];
      if (ma.plan !== m.plan || !!ma.plat !== !!m.plat) return true;    // un tapis passe sous un meuble ; le plafond ne gêne pas le sol
      var b = emprise(a);
      return b.i1 <= e.i0 || b.i0 >= e.i1 || b.j1 <= e.j0 || b.j0 >= e.j1;
    });
  }
  function caseOccupee(piece, i, j, ignorer) {
    return piece.objets.some(function (a) {
      var m = MEUBLES[a.m]; if (a === ignorer || m.plan !== 'sol' || m.plat) return false;
      var b = emprise(a); return i >= b.i0 && i < b.i1 && j >= b.j0 && j < b.j1;
    });
  }

  // ---------- La pièce ----------
  // Bornes de la pièce à l'écran (pour la caméra)
  function bornes(piece) {
    var H = piece.exterieur ? CIEL : (piece.h || HAUTEUR), m = 14;   // dehors : le ciel au-dessus de la haie
    return { x0: proj(0, piece.p)[0] - m - 8, x1: proj(piece.l, 0)[0] + m + 8, y0: proj(0, 0, H)[1] - m - 8, y1: proj(piece.l, piece.p)[1] + BORD + m };
  }
  // Caméra : zoom (1 = toute la pièce) et centre (coordonnées du SVG) → viewBox, sans sortir de la pièce
  function camera(piece, zoom, cx, cy) {
    var b = bornes(piece), W = b.x1 - b.x0, Hh = b.y1 - b.y0, z = Math.max(1, zoom || 1), w = W / z, h = Hh / z;
    var x = cx == null ? b.x0 + (W - w) / 2 : Math.min(b.x1 - w, Math.max(b.x0, cx - w / 2));
    var y = cy == null ? b.y0 + (Hh - h) / 2 : Math.min(b.y1 - h, Math.max(b.y0, cy - h / 2));
    return [n1(x), n1(y), n1(w), n1(h)].join(' ');
  }
  // Ordre de dessin au sol : un objet passe derrière celui qui est entièrement devant lui
  function ordonner(liste) {
    var reste = liste.slice(), sortie = [];
    function derriere(a, b) { return a.e.i1 <= b.e.i0 || a.e.j1 <= b.e.j0; }   // a est derrière b
    while (reste.length) {
      var k = 0;
      for (var x = 0; x < reste.length; x++) {
        if (!reste.some(function (y, n) { return n !== x && derriere(y, reste[x]) && !derriere(reste[x], y); })) { k = x; break; }
      }
      sortie.push(reste.splice(k, 1)[0]);
    }
    return sortie;
  }
  // Dessin d'un objet seul (dans la pièce ou en vignette)
  function dessinObjet(ob, H, env) {
    var m = MEUBLES[ob.m]; if (!m) return '';
    var t = teinte(ob.t || m.t), k;
    if (m.plan === 'mur') k = ob.o ? contexte(0, ob.j, 1, ob.z, H, env) : contexte(ob.i, 0, 0, ob.z, H, env);
    else k = contexte(ob.i, ob.j, sens(ob), 0, H, env, m.w, m.d);
    // Seconde teinte (5.77, souhait des testeurs) : le bois (BOIS… remplacés le temps du dessin) ou le coussin (k.t2, lu par le dessin)
    k.vide = !!m.dessus && Array.isArray(ob.dessus);
    var t2 = ob.t2 && m.t2 ? teinte(ob.t2) : null, bois = t2 && m.t2 === 'bois';
    k.t2 = t2 && !bois ? t2 : null;
    return reflets([ob.t || m.t, ob.t2, ob.m === 'fenetre' && env && env.cadre], function () {
      var avant = [BOIS, BOIS_C, BOIS_S], s;
      if (bois) { BOIS = t2; BOIS_C = nuance(t2, 0.2); BOIS_S = nuance(t2, -0.35); }
      try { s = m.dessin(k, t, ob); } finally { BOIS = avant[0]; BOIS_C = avant[1]; BOIS_S = avant[2]; }
      if (k.tri) s = trier(s);
      if (k.vide) { var tri = k.tri; k.tri = false; s += dessusDe(ob, k); k.tri = tri; }   // ce qui est posé dessus, par-dessus le meuble
      return s;
    });
  }
  // Valeurs par défaut de l'habillage (une pièce d'avant n'a pas tous les champs)
  function habillage(piece) {
    return {
      murs: piece.murs || { motif: 'uni', teinte: 'creme' }, murD: piece.murD || null, sol: piece.sol || { type: 'parquet', teinte: 'miel' },
      plinthe: piece.plinthe || { type: 'simple', teinte: null }, corniche: !!piece.corniche,
      fenetre: piece.fenetre || { vue: 'pre', cadre: null }, lumiere: piece.lumiere || { ambiance: 'chaude' }
    };
  }
  // Plinthes et corniche d'un mur, dans le repère à plat du mur (40 unités par case, y vers le bas depuis le haut du mur)
  function finitions(lon, Hu, tm, hb, ech) { return reflets([hb.plinthe.teinte], function () { return finitions0(lon, Hu, tm, hb, ech); }); }
  function finitions0(lon, Hu, tm, hb, ech) {
    var pl = hb.plinthe, c = pl.teinte ? teinte(pl.teinte) : nuance(tm, pl.type === 'lambris' ? -0.3 : -0.35), s = '', E = ech || 1;
    if (pl.type === 'simple') {
      var hs = 5.2 * E;
      s += '<rect y="' + (Hu - hs) + '" width="' + lon + '" height="' + hs + '" fill="' + c + '"/><path d="M0 ' + (Hu - hs) + ' H' + lon + '" stroke="' + nuance(c, 0.45) + '" stroke-width="1.2"/>';
    } else if (pl.type === 'haute') {
      var hh = 11 * E;
      s += '<rect y="' + (Hu - hh) + '" width="' + lon + '" height="' + hh + '" fill="' + c + '"/><path d="M0 ' + (Hu - hh) + ' H' + lon + '" stroke="' + nuance(c, 0.5) + '" stroke-width="1.6"/>' +
        '<path d="M0 ' + (Hu - hh * 0.77) + ' H' + lon + '" stroke="' + nuance(c, -0.25) + '" stroke-width="0.9"/><path d="M0 ' + (Hu - hh * 0.27) + ' H' + lon + '" stroke="' + nuance(c, -0.2) + '" stroke-width="0.7"/>';
    } else if (pl.type === 'lambris') {
      var hl = Math.min(38 * E, Hu * 0.6), y0 = Hu - hl, l = '';
      for (var x = 10; x < lon; x += 10) l += 'M' + x + ' ' + (y0 + 3) + ' V' + (Hu - 4);
      s += '<rect y="' + y0 + '" width="' + lon + '" height="' + hl + '" fill="' + c + '"/><path d="' + l + '" stroke="' + nuance(c, -0.2) + '" stroke-width="1"/>' +
        '<rect y="' + (y0 - 1) + '" width="' + lon + '" height="4" fill="' + nuance(c, 0.2) + '"/><path d="M0 ' + (y0 - 1) + ' H' + lon + '" stroke="' + O + '" stroke-width="0.8" opacity="0.6"/>' +
        '<rect y="' + (Hu - 4) + '" width="' + lon + '" height="4" fill="' + nuance(c, -0.3) + '"/>';
    }
    if (hb.corniche) {
      var cc = '#f3eadb';
      s += '<rect width="' + lon + '" height="5" fill="' + cc + '"/><path d="M0 5 H' + lon + '" stroke="' + nuance(cc, -0.35) + '" stroke-width="1.2"/><path d="M0 2.4 H' + lon + '" stroke="' + nuance(cc, -0.15) + '" stroke-width="0.7"/>';
    }
    return s;
  }

  // piece = { l, p, h, murs: { motif, teinte }, murD (mur droit, s'il diffère), sol: { type, teinte }, plinthe: { type, teinte }, corniche,
  //           fenetre: { vue, cadre }, lumiere: { ambiance }, objets: [{ m, i, j, o, z, t }] }
  // options : { id (préfixe des motifs), grille, choisi (index), apercu: { i, j, w, d, ok } ou { mur, k, z, w, h, ok }, compagnon: { i, j, svg, ech }, nuit }
  function scene(piece, options) {
    var op = options || {}, id = op.id || 'pm', l = piece.l, p = piece.p, H = piece.h || HAUTEUR, hb = habillage(piece);
    var mG = hb.murs, mD = hb.murD || hb.murs, tg = teinte(mG.teinte), td = teinte(mD.teinte), ts = teinte(hb.sol.teinte), s = '';
    var nuit = !!op.nuit, amb = AMBIANCES.filter(function (a) { return a.id === hb.lumiere.ambiance; })[0] || AMBIANCES[0];
    var env = { nuit: nuit, vue: hb.fenetre.vue, cadre: hb.fenetre.cadre, coupes: op.coupes || null, cv: 0, etagere: op.etagere || null, meteo: op.meteo || null };
    var e = 0.22, dehors = !!piece.exterieur, Hc = dehors ? CIEL : H;
    // contour de la pièce (sert à poser la nuit et les lumières seulement sur elle) ; dehors, il monte jusqu'en haut du ciel
    var contour = [proj(-e, -e, Hc), proj(l, -e, Hc), proj(l, -e, 0), [proj(l, 0)[0], proj(l, 0)[1] + BORD], [proj(l, p)[0], proj(l, p)[1] + BORD], [proj(0, p)[0], proj(0, p)[1] + BORD], proj(-e, p, 0), proj(-e, p, Hc)];
    s += '<defs>' + motifMur(id + '-murg', mG.motif, tg) + motifMur(id + '-mur', mD.motif, td) + motifSol(id + '-sol', hb.sol.type, ts) +
      (estBrillant(mG.teinte) || estBrillant(mD.teinte) || estBrillant(hb.sol.teinte) ? lustre(id + '-lustre') : '') +
      '<clipPath id="' + id + '-piece"><path d="' + chemin(contour) + '"/></clipPath>';
    // halos des lampes (dégradés : un seul jeu d'identifiants par scène)
    var lampes = [];
    if (nuit) piece.objets.forEach(function (ob, n0) {
      var mo = MEUBLES[ob.m], Ls = [], L0 = lumiereDe(ob);
      if (L0) Ls.push(L0);
      // les petits objets lumineux posés dessus (bougies, lampe de table)
      if (mo && mo.dessus && Array.isArray(ob.dessus)) ob.dessus.forEach(function (pid, x) {
        var pm = pid && MEUBLES[pid], pl = mo.dessus.places[x];
        if (pm && PETITS[pid] && PETITS[pid].lumiere && pl) Ls.push(Object.assign({ u: pl[0], v: pl[1], z: mo.dessus.z + 0.3 }, PETITS[pid].lumiere));
      });
      Ls.forEach(function (L, x) {
      var n = x ? n0 + '-' + x : n0;
      var k = contexte(ob.i, ob.j, sens(ob), 0, H, null, mo && mo.w, mo && mo.d), z = L.zH != null ? H + L.zH : L.zO != null ? (ob.z || 0) + L.zO : L.z, c = L.c || amb.lampe;
      lampes.push({ n: n, pt: k.P(L.u, L.v, z), sol: k.P(L.u, L.v, 0), r: L.r * TW, c: c });
      s += '<radialGradient id="' + id + '-gl' + n + '"><stop offset="0" stop-color="' + c + '" stop-opacity="0.85"/><stop offset="0.45" stop-color="' + c + '" stop-opacity="0.35"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="' + id + '-gm' + n + '"><stop offset="0" stop-color="#000" stop-opacity="0.9"/><stop offset="0.5" stop-color="#000" stop-opacity="0.45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>';
         });
    });
    // la nuit est un voile percé autour des lampes : ce qui est près d'une lampe reste éclairé, sans être délavé
    if (nuit) {
      s += '<mask id="' + id + '-nuit" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="4000" height="4000"><rect x="-2000" y="-2000" width="4000" height="4000" fill="#fff"/>';
      lampes.forEach(function (L) {
        s += '<circle cx="' + n1(L.pt[0]) + '" cy="' + n1(L.pt[1]) + '" r="' + n1(L.r * 0.8) + '" fill="url(#' + id + '-gm' + L.n + ')"/>' +
          '<ellipse cx="' + n1(L.sol[0]) + '" cy="' + n1(L.sol[1]) + '" rx="' + n1(L.r * 1.1) + '" ry="' + n1(L.r * 0.6) + '" fill="url(#' + id + '-gm' + L.n + ')"/>';
      });
      s += '</mask>';
    }
    s += '</defs>';
    // dehors : le ciel (à la place du haut des murs), puis des arbres qui dépassent derrière la haie
    if (dehors) {
      s += poly([proj(0, p, H), proj(0, p, CIEL), proj(0, 0, CIEL), proj(l, 0, CIEL), proj(l, 0, H), proj(0, 0, H)], '#b9dcec', 0, 0);
      [[0.4, 3.6, 2.45, 14], [1.6, -0.2, 2.55, 12], [4.2, -0.2, 2.3, 10]].forEach(function (n) {
        var q = proj(n[0], n[1], n[2]);
        s += '<path d="M' + n1(q[0] - n[3]) + ' ' + n1(q[1]) + ' q' + n1(n[3] * 0.2) + ' ' + n1(-n[3] * 0.6) + ' ' + n1(n[3] * 0.6) + ' ' + n1(-n[3] * 0.4) + ' q' + n1(n[3] * 0.5) + ' ' + n1(-n[3] * 0.6) + ' ' + n1(n[3]) + ' ' + n1(-n[3] * 0.1) +
          ' q' + n1(n[3] * 0.6) + ' ' + n1(-n[3] * 0.1) + ' ' + n1(n[3] * 0.4) + ' ' + n1(n[3] * 0.5) + 'z" fill="#fff" opacity="' + (nuit ? 0.12 : 0.85) + '"/>';
      });
      if (nuit) [[0.3, 2.2, 2.6], [0.5, 4.8, 2.3], [1.2, 0.3, 2.75], [3.2, 0.2, 2.6], [5.4, 0.2, 2.4], [2.4, 0.1, 2.3]].forEach(function (e2) { var q = proj(e2[0], e2[1], e2[2]); s += '<circle cx="' + n1(q[0]) + '" cy="' + n1(q[1]) + '" r="1.3" fill="#fff"/>'; });
      var fond = [[-0.6, 2.2, 0.55, 22], [-0.6, 4.6, 0.4, 18], [-0.7, 0.4, 0.62, 23], [0.4, -0.7, 0.68, 24], [2.5, -0.6, 0.6, 22], [4.8, -0.6, 0.45, 19]];
      fond.forEach(function (f) { var q = proj(f[0], f[1], H + f[2]); s += '<circle cx="' + n1(q[0]) + '" cy="' + n1(q[1]) + '" r="' + n1(f[3] + 1.6) + '" fill="' + O + '"/>'; });
      fond.forEach(function (f, n) { var q = proj(f[0], f[1], H + f[2]); s += '<circle cx="' + n1(q[0]) + '" cy="' + n1(q[1]) + '" r="' + f[3] + '" fill="' + (n % 2 ? '#35552f' : '#3e6236') + '"/>' +
        '<circle cx="' + n1(q[0] - f[3] * 0.3) + '" cy="' + n1(q[1] - f[3] * 0.35) + '" r="' + n1(f[3] * 0.35) + '" fill="#4f7a42"/>'; });
    }
    // plancher vu de face (de la terre, dehors)
    var A = proj(0, p), B = proj(l, p), C = proj(l, 0);
    s += poly([A, B, [B[0], B[1] + BORD], [A[0], A[1] + BORD]], dehors ? '#6b4a32' : '#5c4532') + poly([B, C, [C[0], C[1] + BORD], [B[0], B[1] + BORD]], dehors ? '#4f3424' : '#3f3026');
    // sol
    s += '<g transform="' + matrice(proj(0, 0), proj(1, 0), proj(0, 1)) + '"><rect width="' + l * U + '" height="' + p * U + '" fill="url(#' + id + '-sol)"/>' +
      (estBrillant(hb.sol.teinte) ? '<rect width="' + l * U + '" height="' + p * U + '" fill="url(#' + id + '-lustre)"/>' : '') +
      '<rect width="' + l * U + '" height="' + p * U + '" fill="none" stroke="' + O + '" stroke-width="2"/>';
    s += '<path d="M0 0 H' + l * U + ' L' + (l * U - 10) + ' 10 H10 V' + (p * U - 10) + ' L0 ' + p * U + 'Z" fill="#000" opacity="0.14"/>';
    if (op.grille) {
      var g = '';
      for (var a = 1; a < l; a++) g += 'M' + a * U + ' 0 V' + p * U;
      for (var b2 = 1; b2 < p; b2++) g += 'M0 ' + b2 * U + ' H' + l * U;
      s += '<path d="' + g + '" stroke="#fff8e7" stroke-opacity="0.38" stroke-width="1.2" stroke-dasharray="4 3"/>';
    }
    s += '</g>';
    // murs (gauche plus clair, droit plus sombre), finitions
    var Hu = H * U;
    s += '<g transform="' + matrice(proj(0, 0, H), proj(0, 1, H), proj(0, 0, H - 1)) + '"><rect width="' + p * U + '" height="' + Hu + '" fill="url(#' + id + '-murg)"/>' +
      (estBrillant(mG.teinte) ? '<rect width="' + p * U + '" height="' + Hu + '" fill="url(#' + id + '-lustre)"/>' : '') +
      finitions(p * U, Hu, tg, hb, false) + '<rect width="' + p * U + '" height="' + Hu + '" fill="none" stroke="' + O + '" stroke-width="2"/></g>';
    s += '<g transform="' + matrice(proj(0, 0, H), proj(1, 0, H), proj(0, 0, H - 1)) + '"><rect width="' + l * U + '" height="' + Hu + '" fill="url(#' + id + '-mur)"/>' +
      (estBrillant(mD.teinte) ? '<rect width="' + l * U + '" height="' + Hu + '" fill="url(#' + id + '-lustre)"/>' : '') +
      finitions(l * U, Hu, td, hb, true) + '<rect width="' + l * U + '" height="' + Hu + '" fill="#1b130e" opacity="0.2"/>' +
      '<rect width="' + l * U + '" height="' + Hu + '" fill="none" stroke="' + O + '" stroke-width="2"/></g>';
    s += ligne([proj(0, 0, 0), proj(0, 0, H)], nuance(tg, -0.3), 1.6);
    if (dehors) {
      // le haut de la haie : des touffes arrondies
      var bosses = [];
      for (var jj = p; jj >= 0; jj -= 0.5) bosses.push(proj(0, jj, H));
      for (var ii = 0.5; ii <= l; ii += 0.5) bosses.push(proj(ii, 0, H));
      s += poly([proj(l, -e, H), proj(l, 0, H), proj(l, 0, 0), proj(l, -e, 0)], nuance(td, -0.35), 1) + poly([proj(0, p, H), proj(-e, p, H), proj(-e, p, 0), proj(0, p, 0)], nuance(tg, -0.25), 1);
      bosses.forEach(function (b) { s += '<circle cx="' + n1(b[0]) + '" cy="' + n1(b[1]) + '" r="10.6" fill="' + O + '"/>'; });
      bosses.forEach(function (b, n) { s += '<circle cx="' + n1(b[0]) + '" cy="' + n1(b[1]) + '" r="9" fill="' + (n % 2 ? tg : nuance(tg, 0.06)) + '"/><circle cx="' + n1(b[0] - 2.5) + '" cy="' + n1(b[1] - 3.5) + '" r="3.2" fill="' + nuance(tg, 0.22) + '"/>'; });
    } else {
      // dessus des murs (épaisseur) et leurs bouts
      s += poly([proj(-e, -e, H), proj(l, -e, H), proj(l, 0, H), proj(0, 0, H), proj(0, p, H), proj(-e, p, H)], '#5c4532', 1);
      s += poly([proj(l, -e, H), proj(l, 0, H), proj(l, 0, 0), proj(l, -e, 0)], '#3f3026', 1);
      s += poly([proj(0, p, H), proj(-e, p, H), proj(-e, p, 0), proj(0, p, 0)], '#4b3a2c', 1);
    }
    // objets
    var murs = [], plats = [], sols = [], plafonds = [];
    piece.objets.forEach(function (ob, n) {
      var m = MEUBLES[ob.m]; if (!m) return;
      var x = { ob: ob, n: n, e: emprise(ob) };
      (m.plan === 'mur' ? murs : m.plan === 'plafond' ? plafonds : m.plat ? plats : sols).push(x);
    });
    // lumière qui entre par les fenêtres (soleil le jour, lune la nuit), posée sur le sol
    murs.forEach(function (x) {
      if (x.ob.m !== 'fenetre') return;
      var q = x.ob.o ? function (u, v) { return proj(v, x.ob.j + u); } : function (u, v) { return proj(x.ob.i + u, v); };
      s += '<path d="' + chemin([q(0.15, 0.08), q(0.85, 0.08), q(1.3, 1.9), q(0.6, 1.9)], 4) + '" fill="' + (nuit ? '#9fb8ff' : '#fff3c4') + '" opacity="' + (nuit ? 0.1 : 0.22) + '" style="mix-blend-mode:screen"/>';
    });
    function enveloppe(x) {
      return '<g class="obj' + (op.choisi === x.n ? ' choisi' : '') + (op.fantome === x.n ? ' fantome' : '') + '" data-n="' + x.n + '">' + dessinObjet(x.ob, H, env) + '</g>';
    }
    var ap = '';
    if (op.apercu) {
      var c = op.apercu.ok ? '#8ce99a' : '#ff6b6b';
      if (op.apercu.mur != null) {
        var q = op.apercu, P = q.mur ? function (k, z) { return proj(0, k, z); } : function (k, z) { return proj(k, 0, z); };
        ap = poly([P(q.k, q.z), P(q.k + q.w, q.z), P(q.k + q.w, q.z + q.h), P(q.k, q.z + q.h)], c, 3, 1.4, ' fill-opacity="0.35" stroke-dasharray="4 3"');
      } else {
        var r = op.apercu;
        ap = poly([proj(r.i, r.j), proj(r.i + r.w, r.j), proj(r.i + r.w, r.j + r.d), proj(r.i, r.j + r.d)], c, 3, 1.6, ' fill-opacity="0.4"');
      }
    }
    murs.forEach(function (x) { s += enveloppe(x); });
    // blotti dans son couchage : le fond du couchage, lui (à la taille du couchage), puis le devant par-dessus
    var dedans = null;
    if (op.compagnon && op.compagnon.refuge) plats.forEach(function (x) {
      if (x.ob.m === 'couchage' && x.ob.i === op.compagnon.i && x.ob.j === op.compagnon.j && typeof CP !== 'undefined' && CP.REFUGES && CP.REFUGES[x.ob.a]) dedans = x;
    });
    plats.forEach(function (x) { if (x !== dedans) s += enveloppe(x); });
    // couché sur un lit (5.75, souhait des testeurs) : il se dessine juste après le lit, à la hauteur du matelas
    var surLit = op.compagnon && op.compagnon.lit && sols.some(function (x) { return x.n === op.compagnon.lit.n; }) ? op.compagnon.lit : null;
    if (op.compagnon && !surLit) sols.push({ cp: true, e: { i0: op.compagnon.i, j0: op.compagnon.j, i1: op.compagnon.i + 1, j1: op.compagnon.j + 1 } });
    ordonner(sols).forEach(function (x) {
      if (!x.cp) { s += enveloppe(x); if (!surLit || x.n !== surLit.n) return; }
      var cp = op.compagnon, b = surLit ? proj(surLit.i + 0.5, surLit.j + 0.5, surLit.z) : proj(cp.i + 0.5, cp.j + 0.5), w = 200 * cp.ech, h = 216 * cp.ech;
      if (dedans) {
        var R = CP.REFUGES[dedans.ob.a], pb = dedans.ob.o ? proj(dedans.ob.i + 0.62, dedans.ob.j + 0.5) : proj(dedans.ob.i + 0.5, dedans.ob.j + 0.62), g = boiteCouchage(dedans.ob, pb[0], pb[1]);
        var cadre = function (calque) { return '<svg x="' + n1(g.x) + '" y="' + n1(g.y) + '" width="' + n1(g.w) + '" height="' + n1(g.h) + '" viewBox="0 0 240 200" overflow="visible">' + calque + '</svg>'; };
        var wa = 200 * R.ech * g.k, ha = 216 * R.ech * g.k, pied = g.y + R.pied * g.k;
        s += '<g class="obj" data-n="' + dedans.n + '">' + cadre(R.fond) + '</g>' +
          '<g class="compagnon"><g class="' + (cp.classe || '') + '"><svg class="cp-svg" x="' + n1(g.x + 120 * g.k - wa / 2) + '" y="' + n1(pied - ha * 0.95) + '" width="' + n1(wa) + '" height="' + n1(ha) + '" viewBox="0 -6 200 216" overflow="visible"><g class="sens' + (cp.dir < 0 ? ' gauche' : '') + '">' + cp.svg + '</g></svg></g></g>' +
          '<g class="obj" data-n="' + dedans.n + '">' + cadre(R.devant) + '</g>';
        return;
      }
      // pas : il glisse depuis la case d'avant (décalage dx, dy en pixels de la scène, joué par une animation CSS)
      var pas = cp.pas && !surLit ? ' cp-pas" style="--dx:' + n1(cp.pas.dx) + 'px;--dy:' + n1(cp.pas.dy) + 'px;--d:' + (cp.pas.ms || 300) + 'ms' : '';
      var sens = cp.dir < 0 ? ' gauche' : '';
      s += '<g class="compagnon' + pas + '"><g class="' + (cp.classe || '') + '"><ellipse cx="' + n1(b[0]) + '" cy="' + n1(b[1]) + '" rx="' + n1(w * 0.3) + '" ry="' + n1(w * 0.13) + '" fill="#000" opacity="0.22"/>' +
        '<svg class="cp-svg" x="' + n1(b[0] - w / 2) + '" y="' + n1(b[1] - h * 0.95) + '" width="' + n1(w) + '" height="' + n1(h) + '" viewBox="0 -6 200 216" overflow="visible"><g class="sens' + sens + '">' + cp.svg + '</g></svg></g></g>';
    });
    plafonds.forEach(function (x) { s += enveloppe(x); });
    // ambiance de la pièce, puis la nuit et ses lampes (seulement sur la pièce)
    var voile = '';
    if (amb.c) voile += '<rect x="-2000" y="-2000" width="4000" height="4000" fill="' + amb.c + '" opacity="' + (nuit ? 0.2 : 0.25) + '" style="mix-blend-mode:soft-light"/>';
    if (nuit) {
      voile += '<rect x="-2000" y="-2000" width="4000" height="4000" fill="#4a5490" mask="url(#' + id + '-nuit)" style="mix-blend-mode:multiply"/>';
      lampes.forEach(function (L) {
        // teinte chaude autour de la lampe (sans délaver), et un petit cœur lumineux sur l'abat-jour seulement
        voile += '<circle cx="' + n1(L.pt[0]) + '" cy="' + n1(L.pt[1]) + '" r="' + n1(L.r) + '" fill="url(#' + id + '-gl' + L.n + ')" opacity="0.55" style="mix-blend-mode:soft-light"/>';
        voile += '<ellipse cx="' + n1(L.sol[0]) + '" cy="' + n1(L.sol[1]) + '" rx="' + n1(L.r * 1.1) + '" ry="' + n1(L.r * 0.6) + '" fill="url(#' + id + '-gl' + L.n + ')" opacity="0.5" style="mix-blend-mode:soft-light"/>';
        voile += '<circle cx="' + n1(L.pt[0]) + '" cy="' + n1(L.pt[1]) + '" r="' + n1(Math.min(18, L.r * 0.22)) + '" fill="url(#' + id + '-gl' + L.n + ')" style="mix-blend-mode:screen"/>';
      });
    }
    // le découpage est posé sur chaque calque : sur un groupe, il isolerait le mélange des couleurs
    if (voile) s += '<g pointer-events="none">' + voile.replace(/<(rect|circle|ellipse) /g, '<$1 clip-path="url(#' + id + '-piece)" ') + '</g>';
    // l'aperçu (case visée) reste lisible par-dessus tout
    s += ap;
    return s;
  }

  // ---------- Vignettes (boutique, panneau Arranger) ----------
  function vignette(mid, t, taille, a) {
    var m = MEUBLES[mid]; if (!m) return '';
    var ob = { m: mid, a: a, i: 0, j: 0, o: 0, z: 0, t: t }, x0, x1, y0, y1, H = Math.max(m.h, 0.6), pad = 6;
    if (m.plan === 'mur') { x0 = 0; x1 = proj(m.w, 0)[0]; y0 = proj(0, 0, m.h)[1]; y1 = proj(m.w, 0.4, 0)[1]; }
    else if (m.plan === 'dessus') { x0 = proj(0.15, 0.85)[0]; x1 = proj(0.85, 0.15)[0]; y0 = proj(0.5, 0.5, m.h)[1]; y1 = proj(0.85, 0.85)[1]; pad = 2; }   // petit objet : cadré serré
    else {
      x0 = proj(0, m.d)[0]; x1 = proj(m.w, 0)[0]; y1 = proj(m.w, m.d)[1];
      y0 = m.plan === 'plafond' ? proj(0, 0, H)[1] : proj(0, 0, m.h)[1];
      if (m.plan === 'plafond') { y1 = proj(1, 1, H - 1.05)[1]; ob.z = 0; }
    }
    var w = x1 - x0 + pad * 2, h = y1 - y0 + pad * 2, tl = taille || 64;
    var corps = m.plan === 'plafond' ? reflets([t || m.t], function () { return MEUBLES[mid].dessin(contexte(0, 0, 0, 0, H), teinte(t || m.t), ob); }).replace(/<ellipse[^>]*opacity="0.12"\/>/, '') : dessinObjet(ob, H);
    return '<svg viewBox="' + [n1(x0 - pad), n1(y0 - pad), n1(w), n1(h)].join(' ') + '" width="' + tl + '" height="' + tl + '" preserveAspectRatio="xMidYMid meet">' + corps + '</svg>';
  }
  // Petite tuile d'habillage : losange de sol, ou coin de mur
  function tuile(genre, motif, t, taille, id) {
    var tl = taille || 46, tt = teinte(t), pid = id || ('tu-' + genre + '-' + motif + '-' + String(t).replace('#', ''));
    var br = estBrillant(t), lu = br ? '<rect width="40" height="40" fill="url(#' + pid + '-l)"/>' : '';
    if (genre === 'sol') {
      return '<svg viewBox="-36 -4 72 40" width="' + tl + '" height="' + n1(tl * 40 / 72) + '"><defs>' + motifSol(pid, motif, tt) + (br ? lustre(pid + '-l') : '') + '</defs>' +
        '<g transform="' + matrice(proj(0, 0), proj(1, 0), proj(0, 1)) + '"><rect width="40" height="40" fill="url(#' + pid + ')" stroke="' + O + '" stroke-width="2.4"/>' + lu + '</g></svg>';
    }
    return '<svg viewBox="-36 -36 72 70" width="' + tl + '" height="' + n1(tl * 70 / 72) + '"><defs>' + motifMur(pid, motif, tt) + (br ? lustre(pid + '-l') : '') + '</defs>' +
      '<g transform="' + matrice(proj(0, 0, 1), proj(0, 1, 1), proj(0, 0, 0)) + '"><rect width="40" height="40" fill="url(#' + pid + ')" stroke="' + O + '" stroke-width="2.4"/>' + lu + '</g>' +
      '<g transform="' + matrice(proj(0, 0, 1), proj(1, 0, 1), proj(0, 0, 0)) + '"><rect width="40" height="40" fill="url(#' + pid + ')"/>' + lu + '<rect width="40" height="40" fill="#1b130e" opacity="0.2" stroke="' + O + '" stroke-width="2.4"/></g></svg>';
  }

  // Petite tuile des finitions : un coin de mur avec ses plinthes (et sa corniche)
  function tuileFinition(hb, tm, taille) {
    var tl = taille || 46, Hm = 1.4, Hu = Hm * U, t = teinte(tm);
    var murG = '<rect width="40" height="' + Hu + '" fill="' + t + '"/>' + finitions(40, Hu, t, hb, 1.7) + '<rect width="40" height="' + Hu + '" fill="none" stroke="' + O + '" stroke-width="2.4"/>';
    return '<svg viewBox="-36 ' + n1(-Hm * ZU - 4) + ' 72 ' + n1(Hm * ZU + 26) + '" width="' + tl + '" height="' + n1(tl * (Hm * ZU + 26) / 72) + '">' +
      '<g transform="' + matrice(proj(0, 0, Hm), proj(0, 1, Hm), proj(0, 0, Hm - 1)) + '">' + murG + '</g>' +
      '<g transform="' + matrice(proj(0, 0, Hm), proj(1, 0, Hm), proj(0, 0, Hm - 1)) + '">' + murG.replace('stroke-width="2.4"/>', 'stroke-width="2.4"/><rect width="40" height="' + Hu + '" fill="#1b130e" opacity="0.2"/>') + '</g></svg>';
  }
  // Petite tuile d'une vue de fenêtre
  function tuileVue(vue, nuit, taille) {
    var tl = taille || 40;
    return '<svg viewBox="5 4 30 42" width="' + n1(tl * 30 / 42) + '" height="' + tl + '"><rect x="5" y="4" width="30" height="42" rx="2" fill="' + BOIS_C + '" stroke="' + O + '" stroke-width="1.6"/>' +
      vueFenetre(vue, nuit) + '<rect x="8.5" y="7.5" width="23" height="35" fill="none" stroke="' + O + '" stroke-width="1.1"/><path d="M20 7.5 V42.5 M8.5 25 H31.5" stroke="' + BOIS_C + '" stroke-width="1.8"/></svg>';
  }

  var kit = {
    TW: TW, TH: TH, ZU: ZU, HAUTEUR: HAUTEUR, MEUBLES: MEUBLES, NUANCIER: NUANCIER, MOTIFS_MUR: MOTIFS_MUR, SOLS: SOLS,
    // Taille d'une pièce : 6 × 6 au départ, une clé l'agrandit d'une case de chaque côté (vers l'avant), jusqu'à TAILLE_MAX
    TAILLE_MIN: 6, TAILLE_MAX: 9,
    PIECES: PIECES, pieceDepart: pieceDepart, vaDans: vaDans, HABILLAGES: HABILLAGES, habGratuit: habGratuit, semaine: semaine, vitrine: vitrine, TOUJOURS: TOUJOURS, nouveautes: nouveautes, FIN_NOUVEAUTES: NOUVEAUTES.fin, enPot: function (aid) { return !!PLANTES_POT[aid]; },
    // Bibelots qu'on peut teindre et leur teinte de départ : le pot des plantes, l'écharpe du bonhomme de neige
    teinteDeco: function (aid) { return PLANTES_POT[aid] ? 'terracotta' : aid === 'bonhomme' || aid === 'sapin' ? 'brique' : null; },
    PLINTHES: PLINTHES, AMBIANCES: AMBIANCES, VUES: VUES, vueOuverte: vueOuverte, vueFenetre: vueFenetre, habillage: habillage, saisonDe: saisonDe, tuileFinition: tuileFinition, tuileVue: tuileVue,
    proj: proj, versSol: versSol, versMur: versMur, nuance: nuance, teinte: teinte, NUANCIER_MAT: NUANCIER_MAT, estBrillant: estBrillant, reflets: reflets,
    emprise: emprise, sens: sens, PLANTES_POT: PLANTES_POT, PETITS: Object.keys(PETITS), parties: parties, tourner: tourner, placeLibre: placeLibre, caseOccupee: caseOccupee,
    bornes: bornes, camera: camera, scene: scene, vignette: vignette, tuile: tuile,
    objetDeco: objetDeco, nomObjet: nomObjet, nomDeco: nomDeco, PICTO_DECO: PICTO_DECO,
    // outils de dessin, prêtés au quartier de la Vallée (même trait que la maison)
    dessinObjet: dessinObjet, motifMur: motifMur, motifSol: motifSol,
    outils: { O: O, EP: EP, U: U, n1: n1, pt: pt, chemin: chemin, poly: poly, ligne: ligne, matrice: matrice, contexte: contexte, plan: plan,
              boite: boite, coussin: coussin, cylindre: cylindre, ombreSol: ombreSol, rond: rond, face: face, BOIS: BOIS, BOIS_C: BOIS_C, BOIS_S: BOIS_S }
  };
  if (typeof CP !== 'undefined') CP.MEUBLES = kit;
  return kit;
})();
if (typeof module !== 'undefined') module.exports = CPM;
