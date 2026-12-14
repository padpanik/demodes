// ================== MINI-GOLF : MOTEUR PHYSIQUE ==================
// Moteur maison, sans hasard : un même tir donne toujours le même résultat (le multi s'appuiera dessus : l'hôte calcule, diffuse le tracé).
// Utilisé par minigolf/index.html ; testable avec Node (module.exports en bas) : node minigolf/minigolf-test.js
//
// Monde en « unités » (1 unité = 1 px à l'échelle 1 ; une case de la future grille de pièces = 40 unités), axe y vers le bas.
// Balle = cercle de rayon MG.R_BALLE. Murs = segments épais (capsules) ; le contour du parcours est un polygone dont chaque côté est un mur.
// Sols : herbe, sable (freine fort), glace (glisse), eau (balle perdue : retour au point de tir, un coup de pénalité).
// Reliefs : pente (force constante), bosse et creux (force radiale), ajoutés au sol en dessous.
// Trou : aspiration vers le centre ; la balle tombe si elle y arrive assez lentement (plus de marge au centre qu'au bord).
// Pas de temps fixe et petit (1/480 s) : à la vitesse maximale, la balle avance de moins de 2 unités par pas, elle ne traverse aucun mur.
//
//   var p = MG.preparer(trou);                   // une fois par trou (murs et zones prêts à l'emploi)
//   var r = MG.simuler(p, x, y, vx, vy);         // un tir complet
//   r.trace : [x0, y0, x1, y1, …] à 60 images par seconde ; r.evts : [{ i, type: 'mur' | 'sol' | 'trou' | 'eau', … }] (i = image) ;
//   r.issue : 'arret' | 'trou' | 'eau' | 'hors' ; r.x, r.y : position finale.

var MG = (function () {

  var R_BALLE = 6;
  var R_TROU = 10.5;
  var DT = 1 / 480;            // pas de temps
  var PAS_IMAGE = 8;           // une image du tracé tous les 8 pas (60 images par seconde)
  var DUREE_MAX = 40;          // secondes : au-delà, la balle est arrêtée là où elle est
  var VMAX = 820;              // vitesse d'un tir à pleine puissance (unités par seconde)
  var V_TOMBE = 250;           // au-dessous de cette vitesse (centre du trou), la balle tombe
  var ASPIRATION = 2200;       // attraction vers le centre quand la balle passe au-dessus du trou
  // 5.59 : balle qui « rampe » (pente qui la plaque contre un mur, au flanc d'une bosse) : moins de RAMPE_D unités en RAMPE_T secondes = arrêtée.
  // Avant, le tir durait jusqu'à DUREE_MAX (40 s) et l'on ne pouvait plus jouer (vu au trou 10 de la plage après un choc contre le moulin).
  var RAMPE_D = 2, RAMPE_T = 0.75;

  // Sols : frott = freinage constant (unités/s²), trainee = freinage proportionnel à la vitesse (par seconde), rebond = sur les murs
  var SOLS = {
    herbe: { frott: 150, trainee: 0.32 },
    sable: { frott: 950, trainee: 2.6 },
    glace: { frott: 20, trainee: 0.04 },
    boue:  { frott: 650, trainee: 1.8 },    // flaque de boue (piège posé entre amis)
    eau:   { frott: 150, trainee: 0.32 }
  };
  // 5.89 : congère (mur de neige mou : la balle s'y arrête presque) ; « ressort » sert aussi aux bandes élastiques (murets)
  var MURS = { bois: { rebond: 0.72, glisse: 0.97 }, pierre: { rebond: 0.62, glisse: 0.95 }, ressort: { rebond: 1.15, glisse: 0.98 }, neige: { rebond: 0.12, glisse: 0.6 } };
  // 5.89 : portillon à sens unique (clapet) : un muret que la balle traverse dans le sens « pass » et qui l'arrête dans l'autre.
  // Rend true si le segment s doit être ignoré pour cette balle (elle est du côté d'où l'on passe, ou elle va dans le sens permis).
  function clapetOuvert(s, x, y, qx, qy, vx, vy) {
    return (x - qx) * s.pass[0] + (y - qy) * s.pass[1] < 0 || vx * s.pass[0] + vy * s.pass[1] >= 0;
  }

  // Puissance du tir (0 à 1) → vitesse. 5.45 : réglée sur la DISTANCE parcourue sur herbe à plat, et non plus sur la vitesse
  // (avant : vitesse ∝ p^1,35, donc distance ∝ p^2,7, pas assez linéaire au doigt). Distance = DMAX × p^EXPOSANT :
  // un peu de courbe pour garder de la finesse aux petits coups, mais doubler la tirée double à peu près la distance.
  var EXPOSANT = 1.45;
  function distanceHerbe(v) {   // distance d'arrêt sur herbe à plat d'une balle lancée à v (freinage a + k·v)
    var a = SOLS.herbe.frott, k = SOLS.herbe.trainee;
    return v / k - a / (k * k) * Math.log(1 + k * v / a);
  }
  var DMAX = 0;
  function vitesse(p) {
    p = Math.max(0, Math.min(1, p));
    if (!DMAX) DMAX = distanceHerbe(VMAX);
    var cible = DMAX * Math.pow(p, EXPOSANT), bas = 0, haut = VMAX;
    for (var i = 0; i < 40; i++) { var m = (bas + haut) / 2; if (distanceHerbe(m) < cible) bas = m; else haut = m; }
    return (bas + haut) / 2;
  }

  // ---------- Obstacles qui bougent (5.54) ----------
  // Ils suivent une horloge commune : secondes écoulées dans l'heure en cours (les téléphones sont à l'heure à peu près à la même seconde).
  // Un tir part à l'instant tm de cette horloge ; pendant la simulation, les obstacles sont à tm + t. Périodes qui divisent 3 600 s (pas de saut).
  //   moulin  : { type: 'moulin', c: [x, y], r: longueur des pales, n: nombre de pales, periode: un tour (s), sens: 1 | -1 }
  //   porte   : { type: 'porte', a: [x, y] (poteau), b: [x, y] (bout fermé), periode, ouvert: part du temps ouverte }
  //   navette : { type: 'navette', de: [x, y], a: [x, y], l, h (taille du bloc), periode (aller-retour) }
  function horloge(ms) { return ((ms == null ? Date.now() : ms) % 3600000) / 1000; }
  function etatMobile(m, t) {
    if (m.dec) t += m.dec;
    var u = ((t % m.periode) + m.periode) % m.periode / m.periode;
    if (m.type === 'moulin') return { angle: (m.sens || 1) * u * Math.PI * 2, w: (m.sens || 1) * Math.PI * 2 / m.periode };
    if (m.type === 'porte' || m.type === 'pont') {
      var o = m.ouvert || 0.4, tr = 0.08, f;   // fermée, s'ouvre, ouverte, se referme
      if (u < 1 - o - 2 * tr) f = 1; else if (u < 1 - o - tr) f = 1 - (u - (1 - o - 2 * tr)) / tr; else if (u < 1 - tr) f = 0; else f = (u - (1 - tr)) / tr;
      f = f * f * (3 - 2 * f);
      return m.type === 'pont' ? { leve: 1 - f } : { f: f };   // pont-levis (5.64) : levé pendant la part « ouvert » de sa période
    }
    var k = 0.5 - 0.5 * Math.cos(u * Math.PI * 2), dk = 0.5 * Math.sin(u * Math.PI * 2) * Math.PI * 2 / m.periode;
    return { x: m.de[0] + (m.a[0] - m.de[0]) * k, y: m.de[1] + (m.a[1] - m.de[1]) * k, vx: (m.a[0] - m.de[0]) * dk, vy: (m.a[1] - m.de[1]) * dk };
  }
  // Segments des obstacles qui bougent à l'instant t, avec la vitesse de leur surface en un point (pour renvoyer la balle)
  function segmentsMobiles(mobiles, t) {
    var l = [];
    (mobiles || []).forEach(function (m, im) {
      var e = etatMobile(m, t);
      if (m.type === 'moulin') {
        for (var i = 0; i < (m.n || 4); i++) {
          var a = e.angle + i * Math.PI * 2 / (m.n || 4);
          l.push({ ax: m.c[0], ay: m.c[1], bx: m.c[0] + Math.cos(a) * m.r, by: m.c[1] + Math.sin(a) * m.r, r: 5, mat: MURS.bois, cle: 'm' + im,
                   vit: function (px, py) { return [-e.w * (py - m.c[1]), e.w * (px - m.c[0])]; } });
        }
      } else if (m.type === 'pont') {
        return;   // le pont-levis n'arrête pas la balle : levé, elle tombe à l'eau
      } else if (m.type === 'porte') {
        if (e.f > 0.02) l.push({ ax: m.a[0], ay: m.a[1], bx: m.a[0] + (m.b[0] - m.a[0]) * e.f, by: m.a[1] + (m.b[1] - m.a[1]) * e.f, r: 4.5, mat: MURS.bois, cle: 'm' + im, vit: null });
      } else {
        var hx = m.l / 2, hy = m.h / 2, pts = [[e.x - hx, e.y - hy], [e.x + hx, e.y - hy], [e.x + hx, e.y + hy], [e.x - hx, e.y + hy]];
        for (var k = 0; k < 4; k++) l.push({ ax: pts[k][0], ay: pts[k][1], bx: pts[(k + 1) % 4][0], by: pts[(k + 1) % 4][1], r: 0, mat: MURS.pierre, cle: 'm' + im,
                                             vit: function () { return [e.vx, e.vy]; } });
      }
    });
    return l;
  }
  // Choc d'une balle (objet { x, y, vx, vy }) contre les obstacles qui bougent ; rend la liste des chocs (pour le son)
  function chocsMobiles(b, segs, R) {
    var chocs = [];
    for (var k = 0; k < segs.length; k++) {
      var sg = segs[k], ex = sg.bx - sg.ax, ey = sg.by - sg.ay, l2 = ex * ex + ey * ey;
      var u = l2 ? ((b.x - sg.ax) * ex + (b.y - sg.ay) * ey) / l2 : 0;
      u = u < 0 ? 0 : u > 1 ? 1 : u;
      var qx = sg.ax + u * ex, qy = sg.ay + u * ey, dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy), lim = R + sg.r;
      if (d >= lim || d < 1e-6) continue;
      var nx = dx / d, ny = dy / d, vs = sg.vit ? sg.vit(qx, qy) : [0, 0];
      b.x = qx + nx * lim; b.y = qy + ny * lim;
      b.touche = +String(sg.cle).slice(1);   // 5.83 : la pièce qui a poussé la balle (pour la dégager si elle l'écrase contre un mur)
      var rx = b.vx - vs[0], ry = b.vy - vs[1], vn = rx * nx + ry * ny;
      if (vn >= 0) continue;
      var e = -vn < 40 ? Math.min(sg.mat.rebond, 0.35) : sg.mat.rebond, tx = rx - vn * nx, ty = ry - vn * ny;
      b.vx = vs[0] + tx * sg.mat.glisse - e * vn * nx; b.vy = vs[1] + ty * sg.mat.glisse - e * vn * ny;
      chocs.push({ cle: sg.cle, f: Math.min(1, -vn / 600), x: b.x - nx * R, y: b.y - ny * R });
    }
    return chocs;
  }

  // 5.81 : une balle à la portée d'un obstacle qui bouge n'est pas déclarée arrêtée tout de suite : on attend que la pièce passe et la pousse.
  // Rend la plus longue période des obstacles à portée (0 : aucun) ; l'arrêt n'est permis qu'après cette attente sans bouger.
  function porteeMobiles(mobiles, x, y, R) {
    var p = 0;
    (mobiles || []).forEach(function (m) {
      var ok = false;
      if (m.type === 'moulin') ok = Math.hypot(x - m.c[0], y - m.c[1]) < m.r + 5 + R + 0.2;
      else if (m.type === 'porte') {
        var ex = m.b[0] - m.a[0], ey = m.b[1] - m.a[1], l2 = ex * ex + ey * ey, u = l2 ? ((x - m.a[0]) * ex + (y - m.a[1]) * ey) / l2 : 0;
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        ok = Math.hypot(x - m.a[0] - u * ex, y - m.a[1] - u * ey) < R + 4.5 + 0.2;
      } else if (m.type === 'navette') {
        var mx = m.l / 2 + R + 0.2, my = m.h / 2 + R + 0.2;
        ok = x > Math.min(m.de[0], m.a[0]) - mx && x < Math.max(m.de[0], m.a[0]) + mx && y > Math.min(m.de[1], m.a[1]) - my && y < Math.max(m.de[1], m.a[1]) + my;
      }
      if (ok && m.periode > p) { p = m.periode; porteeMobiles.type = m.type; }
    });
    return p;
  }

  // 5.83 : balle écrasée entre une pièce qui bouge et un mur (elle restait coincée, signalé au bac de la plage) : on la fait passer
  // à côté de la pièce, perpendiculairement à son mouvement (navette), à la barrière (porte) ou à la pale (moulin), du côté où elle est déjà.
  function ecrasee(prep, x, y, R) {
    if (!prep.dedans(x, y)) return true;
    for (var k = 0; k < prep.segs.length; k++) {
      var s = prep.segs[k], ex = s.bx - s.ax, ey = s.by - s.ay, l2 = ex * ex + ey * ey, u = l2 ? ((x - s.ax) * ex + (y - s.ay) * ey) / l2 : 0;
      if (s.pass) continue;
      u = u < 0 ? 0 : u > 1 ? 1 : u;
      if (Math.hypot(x - s.ax - u * ex, y - s.ay - u * ey) < R + s.r - 1.5) return true;
    }
    for (k = 0; k < prep.poteaux.length; k++) { var o = prep.poteaux[k]; if (Math.hypot(x - o.x, y - o.y) < R + o.r - 1.5) return true; }
    return false;
  }
  function degager(b, prep, t, R) {
    var im = b.touche; b.touche = undefined;
    if (im === undefined || isNaN(im)) return false;
    var m = prep.mobiles[im], e = etatMobile(m, t), cx, cy, px, py, ext;
    var dansBloc = m.type === 'navette' && Math.abs(b.x - e.x) < m.l / 2 && Math.abs(b.y - e.y) < m.h / 2;   // passée dans le bloc : à sortir aussi
    if (!dansBloc && !ecrasee(prep, b.x, b.y, R)) return false;
    if (m.type === 'navette') {
      var mx = m.a[0] - m.de[0], my = m.a[1] - m.de[1], ml = Math.hypot(mx, my) || 1;
      cx = e.x; cy = e.y; px = -my / ml; py = mx / ml; ext = Math.abs(px) * m.l / 2 + Math.abs(py) * m.h / 2 + R + 0.5;
    } else if (m.type === 'porte') {
      var gx = m.b[0] - m.a[0], gy = m.b[1] - m.a[1], gl = Math.hypot(gx, gy) || 1;
      cx = m.a[0]; cy = m.a[1]; px = -gy / gl; py = gx / gl; ext = 4.5 + R + 0.5;
    } else if (m.type === 'moulin') {
      var dx = b.x - m.c[0], dy = b.y - m.c[1], a = Math.atan2(dy, dx), meilleur = 9, ab = 0;
      for (var i = 0; i < (m.n || 4); i++) { var ai = e.angle + i * Math.PI * 2 / (m.n || 4), da = Math.atan2(Math.sin(a - ai), Math.cos(a - ai)); if (Math.abs(da) < Math.abs(meilleur)) { meilleur = da; ab = ai; } }
      cx = m.c[0]; cy = m.c[1]; px = -Math.sin(ab); py = Math.cos(ab); ext = 5 + R + 0.5;
    } else return false;
    var cote = (b.x - cx) * px + (b.y - cy) * py, sg = cote >= 0 ? 1 : -1;
    var essais = [sg, -sg];
    for (var k = 0; k < 2; k++) {
      var dec = essais[k] * ext - cote, nx = b.x + px * dec, ny = b.y + py * dec;
      if (!ecrasee(prep, nx, ny, R)) { b.x = nx; b.y = ny; b.vx = 0; b.vy = 0; return true; }
    }
    return false;
  }

  // ---------- Formes : polygone { poly: [[x, y], …] } ou ellipse { c: [x, y], r: rayon | [rx, ry] } ----------
  function dansPoly(poly, x, y) {
    var dedans = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) dedans = !dedans;
    }
    return dedans;
  }
  function dans(f, x, y) {
    if (f.poly) return dansPoly(f.poly, x, y);
    var rx = typeof f.r === 'number' ? f.r : f.r[0], ry = typeof f.r === 'number' ? f.r : f.r[1];
    var dx = (x - f.c[0]) / rx, dy = (y - f.c[1]) / ry;
    return dx * dx + dy * dy <= 1;
  }

  // ---------- Préparation d'un trou ----------
  // trou.contour : polygone du parcours (ses côtés sont des murs) ; trou.murs : [{ a: [x, y], b: [x, y], ep, mat }] ;
  // trou.poteaux : [{ c: [x, y], r, mat }] ; trou.zones : [{ type, poly | c + r, a (pente : [ax, ay] ; bosse, creux : force) }]
  // Deux façons de décrire un trou : un contour (trou d'essai) ou des sols et des murs tout prêts (trous en pièces, voir MGT.compiler)
  function preparer(trou) {
    if (!trou.contour) return preparerPieces(trou);
    var segs = [], c = trou.contour, matBord = trou.bord || 'bois';
    // Sens du contour (aire signée) : la normale de chaque côté est tournée vers l'intérieur du parcours
    var aire = 0;
    for (var i = 0; i < c.length; i++) { var a = c[i], b = c[(i + 1) % c.length]; aire += a[0] * b[1] - b[0] * a[1]; }
    var sens = aire > 0 ? 1 : -1;
    for (i = 0; i < c.length; i++) {
      var p = c[i], q = c[(i + 1) % c.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1;
      segs.push({ ax: p[0], ay: p[1], bx: q[0], by: q[1], r: 0, mat: MURS[matBord], nx: -dy / l * sens, ny: dx / l * sens });
    }
    (trou.murs || []).forEach(function (m) {
      segs.push({ ax: m.a[0], ay: m.a[1], bx: m.b[0], by: m.b[1], r: (m.ep || 8) / 2, mat: MURS[m.mat || 'bois'] });
    });
    var poteaux = (trou.poteaux || []).map(function (o) { return { x: o.c[0], y: o.c[1], r: o.r, mat: MURS[o.mat || 'pierre'] }; });
    var zones = trou.zones || [];
    return {
      trou: trou, segs: segs, poteaux: poteaux, mobiles: trou.mobiles || [], dedans: function (x, y) { return dansPoly(c, x, y); },
      sols: zones.filter(function (z) { return SOLS[z.type]; }),
      reliefs: zones.filter(function (z) { return z.type === 'pente' || z.type === 'bosse' || z.type === 'creux' || z.type === 'tourbillon'; }),
      tuyaux: trou.tuyaux || [], ponts: (trou.mobiles || []).filter(function (m) { return m.type === 'pont'; }),
      sauts: (trou.sauts || []).map(function (s) { return { ax: s.a[0], ay: s.a[1], bx: s.b[0], by: s.b[1], nx: s.n[0], ny: s.n[1] }; }),
      tx: trou.trou[0], ty: trou.trou[1]
    };
  }

  // Trou en pièces : sols = polygones (leur réunion est le terrain), murs = capsules déjà placées hors du sol, blocs = polygones infranchissables
  function preparerPieces(trou) {
    var segs = [];
    (trou.murs || []).forEach(function (m) {
      segs.push({ ax: m.a[0], ay: m.a[1], bx: m.b[0], by: m.b[1], r: (m.ep || 10) / 2, mat: MURS[m.mat || trou.bord || 'bois'], pass: m.pass });
    });
    (trou.blocs || []).forEach(function (b) {
      var p = b.poly || b;
      for (var i = 0; i < p.length; i++) { var a = p[i], q = p[(i + 1) % p.length]; segs.push({ ax: a[0], ay: a[1], bx: q[0], by: q[1], r: 0, mat: MURS[b.mat || 'pierre'] }); }
    });
    var poteaux = (trou.poteaux || []).map(function (o) { return { x: o.c[0], y: o.c[1], r: o.r, mat: MURS[o.mat || 'pierre'] }; });
    (trou.mobiles || []).forEach(function (m) { if (m.type === 'moulin') poteaux.push({ x: m.c[0], y: m.c[1], r: 9, mat: MURS.bois }); });   // moyeu du moulin
    var zones = trou.zones || [], sols = trou.sols;
    return {
      trou: trou, segs: segs, poteaux: poteaux, mobiles: trou.mobiles || [],
      dedans: function (x, y) { for (var i = 0; i < sols.length; i++) if (dansPoly(sols[i], x, y)) return true; return false; },
      sols: zones.filter(function (z) { return SOLS[z.type]; }),
      reliefs: zones.filter(function (z) { return z.type === 'pente' || z.type === 'bosse' || z.type === 'creux' || z.type === 'tourbillon'; }),
      tuyaux: trou.tuyaux || [], ponts: (trou.mobiles || []).filter(function (m) { return m.type === 'pont'; }),
      sauts: (trou.sauts || []).map(function (s) { return { ax: s.a[0], ay: s.a[1], bx: s.b[0], by: s.b[1], nx: s.n[0], ny: s.n[1] }; }),
      tx: trou.trou[0], ty: trou.trou[1]
    };
  }

  // Sol sous un point : la dernière zone de sol qui le contient l'emporte, sinon l'herbe
  function solEn(prep, x, y) {
    for (var i = prep.sols.length - 1; i >= 0; i--) if (dans(prep.sols[i], x, y)) return prep.sols[i].type;
    return 'herbe';
  }
  // Force des reliefs en un point (unités/s²)
  function relief(prep, x, y) {
    var ax = 0, ay = 0;
    prep.reliefs.forEach(function (z) {
      if (z.type === 'pente') { if (dans(z, x, y)) { ax += z.a[0]; ay += z.a[1]; } return; }
      if (z.type === 'tourbillon') {   // 5.89 : force tournante (nulle au centre et au bord), qui fait virer la balle et la rejette au-dehors
        var tx = x - z.c[0], ty = y - z.c[1], td = Math.hypot(tx, ty);
        if (td >= z.r || td < 1e-6) return;
        var tf = (z.sens || 1) * z.a * Math.sin(Math.PI * td / z.r);
        ax += -ty / td * tf; ay += tx / td * tf; return;
      }
      var rx = typeof z.r === 'number' ? z.r : z.r[0], ry = typeof z.r === 'number' ? z.r : z.r[1];
      var dx = x - z.c[0], dy = y - z.c[1], u = Math.hypot(dx / rx, dy / ry);
      if (u >= 1 || u < 1e-6) return;
      var f = (z.type === 'bosse' ? 1 : -1) * z.a * Math.sin(Math.PI * u);   // pente d'une colline en cosinus : nulle au sommet et au pied
      ax += f * dx / (u * rx * rx) * rx; ay += f * dy / (u * ry * ry) * ry;
    });
    return [ax, ay];
  }

  // ---------- Tremplins (5.63) ----------
  // La balle qui passe la lèvre d'un tremplin assez vite s'envole : en l'air, ni frein, ni relief, ni mur, ni trou, ni eau ;
  // elle retombe plus loin (plus vite = plus haut et plus loin) en perdant un peu d'élan. Trop lente, elle tombe dans le vide (hors du parcours).
  var V_SAUT = 160, ATTERRISSAGE = 0.8;
  function decollage(prep, x0, y0, x, y, vx, vy) {
    for (var i = 0; i < prep.sauts.length; i++) {
      var s = prep.sauts[i], d0 = (x0 - s.ax) * s.nx + (y0 - s.ay) * s.ny, d1 = (x - s.ax) * s.nx + (y - s.ay) * s.ny;
      if (!(d0 < 0 && d1 >= 0)) continue;
      var ex = s.bx - s.ax, ey = s.by - s.ay, u = ((x - s.ax) * ex + (y - s.ay) * ey) / (ex * ex + ey * ey);
      if (u < 0 || u > 1) continue;
      var vn = vx * s.nx + vy * s.ny;
      return vn > V_SAUT ? 0.2 + vn / 1500 : 0;   // durée du vol, en secondes
    }
    return 0;
  }
  // Tuyau souterrain (5.64) : la balle qui passe sur l'entrée disparaît, et ressort par la sortie associée, dans son sens, un peu plus tard
  var DUREE_TUYAU = 0.55, R_TUYAU = 12;
  function entreeTuyau(tuyaux, x, y) {
    for (var i = 0; i < tuyaux.length; i++) if (Math.hypot(x - tuyaux[i].e[0], y - tuyaux[i].e[1]) < R_TUYAU) return tuyaux[i];
    return null;
  }
  function sortieTuyau(tu, v) {   // position et vitesse à la sortie
    var w = Math.max(v * 0.85, 220);
    return { x: tu.s[0] + tu.d[0] * 18, y: tu.s[1] + tu.d[1] * 18, vx: tu.d[0] * w, vy: tu.d[1] * w };
  }
  // Pont-levis levé sous la balle ?
  function surPontLeve(ponts, x, y, t) {
    for (var i = 0; i < ponts.length; i++) if (dansPoly(ponts[i].poly, x, y) && etatMobile(ponts[i], t).leve > 0.5) return true;
    return false;
  }
  function cacheA(evts, f) {
    for (var i = 0; i < evts.length; i++) if (evts[i].type === 'tuyau' && f >= evts[i].i && f < evts[i].fin) return true;
    return false;
  }
  // Hauteur de la balle (0 à 1) à l'image f d'un tracé, d'après ses événements « saut » : pour le dessin
  function hauteurA(evts, f) {
    for (var i = 0; i < evts.length; i++) {
      var e = evts[i];
      if (e.type === 'saut' && f >= e.i && f < e.fin) { var k = (f - e.i) / (e.fin - e.i); return 4 * k * (1 - k); }
    }
    return 0;
  }

  // ---------- Un tir ----------
  function simuler(prep, x, y, vx, vy, tm) {
    var trace = [x, y], evts = [], t = 0, pas = 0, issue = 'arret', R = R_BALLE, mob = prep.mobiles && prep.mobiles.length ? prep.mobiles : null;
    tm = tm || 0;
    var dernierChoc = {}, solAvant = solEn(prep, x, y), immobile = 0, ancX = x, ancY = y, ancT = 0, vol = 0, cache = 0;
    var tuyaux = prep.tuyaux || [], ponts = prep.ponts || [], attente = false;
    while (t < DUREE_MAX) {
      if (cache > 0) {   // dans le tuyau
        cache -= DT; t += DT; pas++;
        if (pas % PAS_IMAGE === 0) trace.push(x, y);
        if (cache <= 0) { ancX = x; ancY = y; ancT = t; solAvant = solEn(prep, x, y); }
        continue;
      }
      if (vol > 0) {   // en l'air (tremplin)
        x += vx * DT; y += vy * DT; vol -= DT; t += DT; pas++;
        if (pas % PAS_IMAGE === 0) trace.push(x, y);
        if (vol > 0) continue;
        vx *= ATTERRISSAGE; vy *= ATTERRISSAGE;
        evts.push({ i: image(), type: 'mur', f: 0.4, x: x, y: y, atterrit: true });
        if (!prep.dedans(x, y)) { issue = 'hors'; break; }
        solAvant = solEn(prep, x, y);
        if (solAvant === 'eau') { issue = 'eau'; break; }
        ancX = x; ancY = y; ancT = t;
        continue;
      }
      var x0 = x, y0 = y;
      // 1) Forces : reliefs, aspiration du trou
      var rel = relief(prep, x, y), sol = solEn(prep, x, y), S = SOLS[sol];
      vx += rel[0] * DT; vy += rel[1] * DT;
      var dtx = prep.tx - x, dty = prep.ty - y, dTrou = Math.hypot(dtx, dty);
      if (dTrou < R_TROU) {
        var v0 = Math.hypot(vx, vy);
        if (v0 < V_TOMBE * (1 - 0.55 * dTrou / R_TROU)) { issue = 'trou'; x = prep.tx; y = prep.ty; break; }
        if (dTrou > 1e-6) { vx += dtx / dTrou * ASPIRATION * DT; vy += dty / dTrou * ASPIRATION * DT; }
      }
      var tu = tuyaux.length ? entreeTuyau(tuyaux, x, y) : null;
      if (tu) {
        var so = sortieTuyau(tu, Math.hypot(vx, vy));
        evts.push({ i: image(), type: 'tuyau', fin: Math.floor((pas + Math.ceil(DUREE_TUYAU / DT)) / PAS_IMAGE) + 1, x: x, y: y, sx: so.x, sy: so.y });
        x = so.x; y = so.y; vx = so.vx; vy = so.vy; cache = DUREE_TUYAU;
        continue;
      }
      // 2) Freinage du sol (jamais au-delà de l'arrêt)
      var v = Math.hypot(vx, vy), frein = (S.frott + S.trainee * v) * DT;
      if (v > frein) { vx *= (v - frein) / v; vy *= (v - frein) / v; } else { vx = 0; vy = 0; }
      // 3) Déplacement
      x += vx * DT; y += vy * DT;
      // 4) Murs et poteaux
      for (var k = 0; k < prep.segs.length; k++) {
        var s = prep.segs[k], ex = s.bx - s.ax, ey = s.by - s.ay, l2 = ex * ex + ey * ey;
        var u = l2 ? ((x - s.ax) * ex + (y - s.ay) * ey) / l2 : 0;
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        var qx = s.ax + u * ex, qy = s.ay + u * ey, dx = x - qx, dy = y - qy, d = Math.hypot(dx, dy), lim = R + s.r;
        if (d >= lim) continue;
        var nx, ny;
        if (s.pass) { if (clapetOuvert(s, x, y, qx, qy, vx, vy)) continue; nx = s.pass[0]; ny = s.pass[1]; }
        else if (s.nx !== undefined && (d < 1e-6 || (dx * s.nx + dy * s.ny) < 0 && u > 0 && u < 1)) { nx = s.nx; ny = s.ny; }   // côté du contour : toujours vers l'intérieur
        else if (d < 1e-6) continue;
        else { nx = dx / d; ny = dy / d; }
        x = qx + nx * lim; y = qy + ny * lim;
        choc(k, s.mat, nx, ny);
      }
      for (k = 0; k < prep.poteaux.length; k++) {
        var o = prep.poteaux[k], ox = x - o.x, oy = y - o.y, od = Math.hypot(ox, oy), ol = R + o.r;
        if (od >= ol || od < 1e-6) continue;
        x = o.x + ox / od * ol; y = o.y + oy / od * ol;
        choc('p' + k, o.mat, ox / od, oy / od);
      }
      if (mob) {   // obstacles qui bougent
        var bm = { x: x, y: y, vx: vx, vy: vy };
        chocsMobiles(bm, segmentsMobiles(mob, tm + t), R).forEach(function (c) {
          if (c.f > 0.05 && (dernierChoc[c.cle] === undefined || t - dernierChoc[c.cle] > 0.12)) evts.push({ i: image(), type: 'mur', f: c.f, x: c.x, y: c.y, mobile: true });
          dernierChoc[c.cle] = t;
        });
        degager(bm, prep, tm + t, R);
        x = bm.x; y = bm.y; vx = bm.vx; vy = bm.vy;
      }
      t += DT; pas++;
      if (pas % PAS_IMAGE === 0) trace.push(x, y);
      if (prep.sauts.length) {
        var dv = decollage(prep, x0, y0, x, y, vx, vy);
        if (dv) { vol = dv; evts.push({ i: image(), type: 'saut', fin: Math.floor((pas + Math.ceil(dv / DT - 1e-9)) / PAS_IMAGE) }); continue; }
      }
      // 5) Hors du parcours (ne devrait pas arriver), changement de sol, eau
      if (!prep.dedans(x, y)) { issue = 'hors'; break; }
      var solApres = solEn(prep, x, y);
      if (solApres !== solAvant) { evts.push({ i: image(), type: 'sol', sol: solApres, v: Math.hypot(vx, vy) }); solAvant = solApres; }
      if (solApres === 'eau' || (ponts.length && surPontLeve(ponts, x, y, tm + t))) { issue = 'eau'; break; }
      // 6) Arrêt : immobile sans relief assez fort pour la remettre en route
      //    (à la portée d'un obstacle qui bouge : pas avant d'avoir attendu son passage, 5.81)
      if (Math.hypot(x - ancX, y - ancY) > RAMPE_D) {
        ancX = x; ancY = y; ancT = t;
        if (attente) { attente = false; evts.push({ i: image(), type: 'reprise' }); }   // 5.82 : poussée, elle repart
      }
      var pm = mob ? porteeMobiles(mob, x, y, R) : 0, arretPermis = !pm || t - ancT > pm + 0.5;
      if (vx === 0 && vy === 0) {
        var r2 = relief(prep, x, y);
        if (Math.hypot(r2[0], r2[1]) <= SOLS[solApres].frott) { immobile++; if (immobile > 4 && arretPermis) break; } else immobile = 0;
      } else immobile = 0;
      if (t - ancT > RAMPE_T && arretPermis) { vx = 0; vy = 0; break; }
      // 5.82 : arrêtée, mais à portée d'un obstacle qui bouge : on attend son passage (le joueur peut rejouer pendant ce temps)
      if (!arretPermis && !attente && (immobile > 4 || t - ancT > RAMPE_T)) { attente = true; evts.push({ i: image(), type: 'attente', m: porteeMobiles.type }); }
    }
    if (trace[trace.length - 2] !== x || trace[trace.length - 1] !== y) trace.push(x, y);
    if (issue === 'trou') evts.push({ i: trace.length / 2 - 1, type: 'trou' });
    if (issue === 'eau' || issue === 'hors') evts.push({ i: trace.length / 2 - 1, type: issue, x: x, y: y });
    return { trace: trace, evts: evts, issue: issue, x: x, y: y, duree: t };

    function image() { return Math.floor(pas / PAS_IMAGE); }
    // Rebond : composante normale renvoyée (amortie), composante le long du mur un peu freinée ; un petit choc ne fait pas de bruit
    function choc(cle, mat, nx, ny) {
      var vn = vx * nx + vy * ny;
      if (vn >= 0) return;
      var e = -vn < 40 ? Math.min(mat.rebond, 0.35) : mat.rebond;   // contact doux : la balle ne sautille pas contre le mur
      var tx = vx - vn * nx, ty = vy - vn * ny;
      vx = tx * mat.glisse - e * vn * nx; vy = ty * mat.glisse - e * vn * ny;
      if (-vn > 30 && (dernierChoc[cle] === undefined || t - dernierChoc[cle] > 0.12)) {
        evts.push({ i: image(), type: 'mur', f: Math.min(1, -vn / 600), x: x - nx * R, y: y - ny * R, ressort: mat === MURS.ressort, neige: mat === MURS.neige });
      }
      dernierChoc[cle] = t;
    }
  }

  // ---------- Plusieurs balles (pièges entre amis, 5.50) ----------
  // Les mêmes règles que simuler(), pour plusieurs balles à la fois, qui se percutent (masses égales, choc presque élastique).
  // balles : [{ id, x, y, vx, vy, prep, opts }] ; chaque balle a son propre terrain (prep : celui qui pose un piège ne le subit pas)
  // et ses effets (opts.rTrou, opts.vTombe : gros trou ; opts.aimant : attirée par le trou de près ; opts.vent : [ax, ay] tant qu'elle roule).
  // Une balle à l'arrêt percutée repart. Rend { balles: { id: { trace, evts, issue, x, y, bouge } }, duree }.
  var REBOND_BILLES = 0.92;
  function simulerPlusieurs(balles, tm) {
    var R = R_BALLE, t = 0, pas = 0;
    tm = tm || 0;
    var B = balles.map(function (b) {
      return { id: b.id, x: b.x, y: b.y, vx: b.vx || 0, vy: b.vy || 0, prep: b.prep, o: b.opts || {}, trace: [b.x, b.y], evts: [], issue: 'arret',
               fini: false, immobile: (b.vx || b.vy || porteeMobiles(b.prep.mobiles, b.x, b.y, R_BALLE)) ? 0 : 99, solAvant: solEn(b.prep, b.x, b.y), dernierChoc: {}, bouge: !!(b.vx || b.vy),
               ancX: b.x, ancY: b.y, ancT: 0, vol: 0, cache: 0, px: b.x, py: b.y, attente: false };
    });
    var image = function () { return Math.floor(pas / PAS_IMAGE); };
    function choc(b, cle, mat, nx, ny) {
      var vn = b.vx * nx + b.vy * ny;
      if (vn >= 0) return;
      var e = -vn < 40 ? Math.min(mat.rebond, 0.35) : mat.rebond;
      var tx = b.vx - vn * nx, ty = b.vy - vn * ny;
      b.vx = tx * mat.glisse - e * vn * nx; b.vy = ty * mat.glisse - e * vn * ny;
      if (-vn > 30 && (b.dernierChoc[cle] === undefined || t - b.dernierChoc[cle] > 0.12)) {
        b.evts.push({ i: image(), type: 'mur', f: Math.min(1, -vn / 600), x: b.x - nx * R, y: b.y - ny * R, ressort: mat === MURS.ressort, neige: mat === MURS.neige });
      }
      b.dernierChoc[cle] = t;
    }
    while (t < DUREE_MAX) {
      var enMouvement = false;
      B.forEach(function (b) {
        if (b.fini || b.immobile > 4) return;
        enMouvement = true;
        b.px = b.x; b.py = b.y;
        if (b.vol > 0) { b.x += b.vx * DT; b.y += b.vy * DT; return; }   // en l'air (tremplin)
        if (b.cache > 0) return;   // dans un tuyau
        var prep = b.prep, o = b.o, rel = relief(prep, b.x, b.y), S = SOLS[solEn(prep, b.x, b.y)];
        b.vx += rel[0] * DT; b.vy += rel[1] * DT;
        if (o.vent && (b.vx || b.vy)) { b.vx += o.vent[0] * DT; b.vy += o.vent[1] * DT; }
        var rT = o.rTrou || R_TROU, vT = o.vTombe || V_TOMBE;
        var dtx = prep.tx - b.x, dty = prep.ty - b.y, dTrou = Math.hypot(dtx, dty);
        if (dTrou < rT) {
          var v0 = Math.hypot(b.vx, b.vy);
          if (v0 < vT * (1 - 0.55 * dTrou / rT)) { b.issue = 'trou'; b.x = prep.tx; b.y = prep.ty; b.fini = true; return; }
          if (dTrou > 1e-6) { b.vx += dtx / dTrou * ASPIRATION * DT; b.vy += dty / dTrou * ASPIRATION * DT; }
        } else if (o.aimant && dTrou < 70 && dTrou > 1e-6) { b.vx += dtx / dTrou * 650 * DT; b.vy += dty / dTrou * 650 * DT; }
        var tu = prep.tuyaux && prep.tuyaux.length ? entreeTuyau(prep.tuyaux, b.x, b.y) : null;
        if (tu) {
          var so = sortieTuyau(tu, Math.hypot(b.vx, b.vy));
          b.evts.push({ i: image(), type: 'tuyau', fin: Math.floor((pas + Math.ceil(DUREE_TUYAU / DT)) / PAS_IMAGE) + 1, x: b.x, y: b.y, sx: so.x, sy: so.y });
          b.x = so.x; b.y = so.y; b.vx = so.vx; b.vy = so.vy; b.cache = DUREE_TUYAU;
          return;
        }
        var v = Math.hypot(b.vx, b.vy), frein = (S.frott + S.trainee * v) * DT;
        if (v > frein) { b.vx *= (v - frein) / v; b.vy *= (v - frein) / v; } else { b.vx = 0; b.vy = 0; }
        b.x += b.vx * DT; b.y += b.vy * DT;
        for (var k = 0; k < prep.segs.length; k++) {
          var sg = prep.segs[k], ex = sg.bx - sg.ax, ey = sg.by - sg.ay, l2 = ex * ex + ey * ey;
          var u = l2 ? ((b.x - sg.ax) * ex + (b.y - sg.ay) * ey) / l2 : 0;
          u = u < 0 ? 0 : u > 1 ? 1 : u;
          var qx = sg.ax + u * ex, qy = sg.ay + u * ey, dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy), lim = R + sg.r;
          if (d >= lim) continue;
          var nx, ny;
          if (sg.pass) { if (clapetOuvert(sg, b.x, b.y, qx, qy, b.vx, b.vy)) continue; nx = sg.pass[0]; ny = sg.pass[1]; }
          else if (sg.nx !== undefined && (d < 1e-6 || (dx * sg.nx + dy * sg.ny) < 0 && u > 0 && u < 1)) { nx = sg.nx; ny = sg.ny; }
          else if (d < 1e-6) continue;
          else { nx = dx / d; ny = dy / d; }
          b.x = qx + nx * lim; b.y = qy + ny * lim;
          choc(b, k, sg.mat, nx, ny);
        }
        for (k = 0; k < prep.poteaux.length; k++) {
          var po = prep.poteaux[k], ox = b.x - po.x, oy = b.y - po.y, od = Math.hypot(ox, oy), ol = R + po.r;
          if (od >= ol || od < 1e-6) continue;
          b.x = po.x + ox / od * ol; b.y = po.y + oy / od * ol;
          choc(b, 'p' + k, po.mat, ox / od, oy / od);
        }
        if (prep.mobiles && prep.mobiles.length) {
          chocsMobiles(b, segmentsMobiles(prep.mobiles, tm + t), R).forEach(function (c) {
            b.bouge = true;
            if (c.f > 0.05 && (b.dernierChoc[c.cle] === undefined || t - b.dernierChoc[c.cle] > 0.12)) b.evts.push({ i: image(), type: 'mur', f: c.f, x: c.x, y: c.y, mobile: true });
            b.dernierChoc[c.cle] = t;
          });
          degager(b, prep, tm + t, R);
        }
      });
      // Chocs entre balles (y compris une balle à l'arrêt, qui repart)
      for (var i = 0; i < B.length; i++) for (var j = i + 1; j < B.length; j++) {
        var a = B[i], c = B[j];
        if (a.fini || c.fini || a.vol > 0 || c.vol > 0 || a.cache > 0 || c.cache > 0) continue;
        var dx2 = c.x - a.x, dy2 = c.y - a.y, d2 = Math.hypot(dx2, dy2);
        if (d2 >= 2 * R || d2 < 1e-6) continue;
        var nx2 = dx2 / d2, ny2 = dy2 / d2, recul = (2 * R - d2) / 2;
        a.x -= nx2 * recul; a.y -= ny2 * recul; c.x += nx2 * recul; c.y += ny2 * recul;
        var va = a.vx * nx2 + a.vy * ny2, vc = c.vx * nx2 + c.vy * ny2;
        if (va - vc <= 0) continue;
        var imp = (1 + REBOND_BILLES) / 2 * (va - vc);
        a.vx -= imp * nx2; a.vy -= imp * ny2; c.vx += imp * nx2; c.vy += imp * ny2;
        a.immobile = 0; c.immobile = 0; a.bouge = true; c.bouge = true; a.ancT = c.ancT = t;
        if (va - vc > 20) { var ev = { i: image(), type: 'bille', f: Math.min(1, (va - vc) / 500), x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 }; a.evts.push(ev); }
      }
      if (!enMouvement) break;
      t += DT; pas++;
      B.forEach(function (b) {
        if (b.fini) return;
        if (pas % PAS_IMAGE === 0) b.trace.push(b.x, b.y);   // toutes les traces suivent la même horloge, même à l'arrêt
        if (b.immobile > 4) return;
        var prep = b.prep;
        if (b.cache > 0) { b.cache -= DT; if (b.cache <= 0) { b.ancX = b.x; b.ancY = b.y; b.ancT = t; b.solAvant = solEn(prep, b.x, b.y); } return; }
        if (b.vol > 0) {
          b.vol -= DT;
          if (b.vol > 0) return;
          b.vx *= ATTERRISSAGE; b.vy *= ATTERRISSAGE; b.ancX = b.x; b.ancY = b.y; b.ancT = t;
          b.evts.push({ i: image(), type: 'mur', f: 0.4, x: b.x, y: b.y, atterrit: true });
        } else if (prep.sauts.length) {
          var dv = decollage(prep, b.px, b.py, b.x, b.y, b.vx, b.vy);
          if (dv) { b.vol = dv; b.evts.push({ i: image(), type: 'saut', fin: Math.floor((pas + Math.ceil(dv / DT - 1e-9)) / PAS_IMAGE) }); return; }
        }
        if (!prep.dedans(b.x, b.y)) { b.issue = 'hors'; b.fini = true; return; }
        var sa = solEn(prep, b.x, b.y);
        if (sa !== b.solAvant) { b.evts.push({ i: image(), type: 'sol', sol: sa, v: Math.hypot(b.vx, b.vy) }); b.solAvant = sa; }
        if (sa === 'eau' || (prep.ponts && prep.ponts.length && surPontLeve(prep.ponts, b.x, b.y, tm + t))) { b.issue = 'eau'; b.fini = true; return; }
        if (Math.hypot(b.x - b.ancX, b.y - b.ancY) > RAMPE_D) {
          b.ancX = b.x; b.ancY = b.y; b.ancT = t;
          if (b.attente) { b.attente = false; b.evts.push({ i: image(), type: 'reprise' }); }
        }
        var pm = porteeMobiles(prep.mobiles, b.x, b.y, R), permis = !pm || t - b.ancT > pm + 0.5;   // 5.81 : attendre l'obstacle qui bouge
        var calme = b.vx === 0 && b.vy === 0 && Math.hypot(relief(prep, b.x, b.y)[0], relief(prep, b.x, b.y)[1]) <= SOLS[sa].frott;
        if (calme && permis) b.immobile++; else b.immobile = 0;
        if (t - b.ancT > RAMPE_T && permis) { b.vx = 0; b.vy = 0; b.immobile = 5; }
        if (!permis && !b.attente && (calme || t - b.ancT > RAMPE_T) && b.bouge) { b.attente = true; b.evts.push({ i: image(), type: 'attente', m: porteeMobiles.type }); }
      });
    }
    var res = { balles: {}, duree: t };
    B.forEach(function (b) {
      var tr = b.trace;
      // La trace suit la même horloge pour toutes les balles : une balle immobile au départ est recalée sur la première image
      if (tr[tr.length - 2] !== b.x || tr[tr.length - 1] !== b.y) tr.push(b.x, b.y);
      if (b.issue === 'trou') b.evts.push({ i: tr.length / 2 - 1, type: 'trou' });
      if (b.issue === 'eau' || b.issue === 'hors') b.evts.push({ i: tr.length / 2 - 1, type: b.issue, x: b.x, y: b.y });
      res.balles[b.id] = { trace: tr, evts: b.evts, issue: b.issue, x: b.x, y: b.y, bouge: b.bouge };
    });
    return res;
  }

  // Position de la balle à un instant du tracé (en images, avec virgule) : pour une animation fluide à toute fréquence d'écran
  function positionA(trace, f) {
    var n = trace.length / 2 - 1;
    if (f >= n) return [trace[2 * n], trace[2 * n + 1]];
    if (f <= 0) return [trace[0], trace[1]];
    var i = Math.floor(f), u = f - i;
    return [trace[2 * i] + (trace[2 * i + 2] - trace[2 * i]) * u, trace[2 * i + 1] + (trace[2 * i + 3] - trace[2 * i + 1]) * u];
  }

  return {
    R_BALLE: R_BALLE, R_TROU: R_TROU, VMAX: VMAX, SOLS: SOLS, MURS: MURS, IMAGES_PAR_S: 1 / (DT * PAS_IMAGE),
    vitesse: vitesse, distanceHerbe: distanceHerbe, simulerPlusieurs: simulerPlusieurs, porteeMobiles: porteeMobiles, horloge: horloge, etatMobile: etatMobile, segmentsMobiles: segmentsMobiles, dans: dans, dansPoly: dansPoly, preparer: preparer, solEn: solEn, relief: relief, simuler: simuler, positionA: positionA, hauteurA: hauteurA, cacheA: cacheA
  };
})();

if (typeof module !== 'undefined') module.exports = MG;
