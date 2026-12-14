// ================== MINI-GOLF : DESSIN ==================
// Vue de dessus en 2D sur un canevas, au trait soigné : jardin, gazon tondu en bandes, bordures en bois en relief avec leur ombre,
// sable, glace, eau qui ondule, reliefs ombrés, drapeau qui flotte, balle avec reflet et ombre. Lumière venant d'en haut à gauche.
// Dessins maison (aucun visuel repris d'un jeu existant).
//
//   var vue = MGD.creer(canvas, trou);
//   vue.taille(largeurCss, hauteurCss);     // à chaque changement de taille : recalcule l'échelle et redessine les calques fixes
//   vue.dessiner(etat, tempsMs);            // une image ; etat : { balle: { x, y, echelle, alpha, attente }, sillage: [[x, y]…], visee, effets: […] }
//   vue.versMonde(xCss, yCss) → [x, y] ;  vue.echelle : unités du monde → px CSS

var MGD = (function () {

  // Hasard reproductible (le décor est le même à chaque ouverture)
  function hasard(graine) {
    var a = graine >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function graineDe(txt) { var h = 2166136261; for (var i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  var C = {
    sol: '#4f9b3d', solFonce: '#3f8531', solClair: '#67b24e',
    gazon1: '#74d14b', gazon2: '#69c443',
    boisDessus: '#e8b56b', boisClair: '#f5cf8f', boisFlanc: '#b5763a', boisTrait: '#7a4a22',
    pierreDessus: '#c9ccd1', pierreClair: '#e3e6ea', pierreFlanc: '#8e939b', pierreTrait: '#5a5f66',
    sable: '#f3da9b', sableFonce: '#d7b765', sableBord: '#c19a4c',
    glace: '#d4f1fc', glaceClair: '#f3fcff', glaceBord: '#86c9e6',
    eau: '#3aa3de', eauFonce: '#1f6fb0', eauRive: '#9ed9f2',
    trou: '#1b2a17', drapeau: '#f03e3e', drapeauFonce: '#b02525',
    riveMare: '#86c46e', riveEau: '#b9e9a0',
    butte: '#8ad86a', butteMoy: '#4f9b3d', butteFonce: '#3a7a2c', butteTrait: 'rgba(30,70,20,0.5)',
    blocDessus: '#c9ccd1', blocClair: '#e3e6ea', blocFlanc: '#8e939b', blocTrait: '#5a5f66', blocJoint: 'rgba(90,95,102,0.35)',
    couronne: 'rgba(160,240,110,0.35)', grainFonce: 'rgba(20,70,10,0.10)', reliefClair: 'rgba(255,255,220,0.55)', penteOmbre: 'rgba(20,70,10,0.24)', reliefOmbre: 'rgba(15,60,10,0.42)',
    ravin1: '#2a2119', ravin2: '#4a3a2a', ravinBord: '#8a7560', ravinPierre: '#9c8670'
  };
  // Ambiances (5.57) : couleurs propres à un parcours, posées sur celles du jardin à la création de la vue (une vue à la fois)
  var BASE = Object.assign({}, C);
  var THEMES = {
    plage: {
      sol: '#ecd39b', solFonce: '#d6b571', solClair: '#f9e9c4',
      gazon1: '#5fd08c', gazon2: '#54c381',
      boisDessus: '#dccbad', boisClair: '#efe5d2', boisFlanc: '#a08d70', boisTrait: '#64563f',   // bois flotté
      sable: '#f7e4ae', sableFonce: '#d9b86c', sableBord: '#c9a253',
      eau: '#2fc2d6', eauFonce: '#1484b3', eauRive: '#a9eef6',
      riveMare: '#f6e7c3', riveEau: '#f3e2b6',
      butte: '#fbecc6', butteMoy: '#efd49a', butteFonce: '#d6b571', butteTrait: 'rgba(150,110,40,0.45)',   // tunnel : une dune
      blocDessus: '#efd08a', blocClair: '#fbe7b4', blocFlanc: '#c69f55', blocTrait: '#8a6a2c', blocJoint: 'rgba(150,110,40,0.4)', chateau: 1   // bloc : château de sable
    },
    // 5.89 : la forêt d'automne (sous-bois de feuilles mortes, gazon moussu, bordures en rondins, souches, tas de feuilles à la place du sable)
    automne: {
      sol: '#7a5634', solFonce: '#5a3d22', solClair: '#a27443', litiere: 1,
      gazon1: '#a9c45c', gazon2: '#9fba52',
      boisDessus: '#a06c40', boisClair: '#c48d58', boisFlanc: '#6b4425', boisTrait: '#3f2714',
      sable: '#d9822b', sableFonce: '#9c4a18', sableBord: '#7a3a12', feuilles: 1,
      eau: '#3f86a8', eauFonce: '#22506a', eauRive: '#9cc3cf', riveMare: '#8f7d4c', riveEau: '#b8a877',
      butte: '#9bb84f', butteMoy: '#728f35', butteFonce: '#4f6a24', butteTrait: 'rgba(50,60,20,0.5)',
      blocDessus: '#c99c64', blocClair: '#e6c48f', blocFlanc: '#6b4425', blocTrait: '#3f2714', blocJoint: 'rgba(110,70,35,0.55)', souche: 1,
      couronne: 'rgba(240,205,90,0.35)', grainFonce: 'rgba(70,60,10,0.12)'
    },
    // 5.89 : la montagne enneigée (piste damée, neige poudreuse à la place du sable, blocs de glace, crevasses, congères)
    neige: {
      sol: '#f3f7fb', solFonce: '#bfd1e4', solClair: '#ffffff', neigeSol: 1,
      gazon1: '#cfdfee', gazon2: '#c6d8e9', damee: 1, reliefClair: 'rgba(255,255,255,0.7)', penteOmbre: 'rgba(50,90,150,0.26)', reliefOmbre: 'rgba(60,100,160,0.42)',
      sable: '#ffffff', sableFonce: '#a9c1da', sableBord: '#8eaacb', poudreuse: 1,
      glace: '#94d0f0', glaceClair: '#d2effd', glaceBord: '#3f95c8',
      eau: '#2b6f9e', eauFonce: '#113a5c', eauRive: '#cfe6f5', riveMare: '#e3eef8', riveEau: '#f3f8fd',
      butte: '#ffffff', butteMoy: '#e4eef7', butteFonce: '#b4c9df', butteTrait: 'rgba(80,110,150,0.45)',
      blocDessus: '#bfe6fa', blocClair: '#effaff', blocFlanc: '#5f9ec8', blocTrait: '#356f99', blocJoint: 'rgba(255,255,255,0.7)', glacon: 1,
      couronne: 'rgba(150,200,245,0.45)', grainFonce: 'rgba(60,90,140,0.10)',
      ravin1: '#123354', ravin2: '#3b78a8', ravinBord: '#eef5fb', ravinPierre: '#ffffff'
    }
  };
  function appliquerTheme(nom) { Object.keys(C).forEach(function (k) { delete C[k]; }); Object.assign(C, BASE, THEMES[nom] || {}); }
  var EP_BORD = 10;   // largeur visible des bordures (unités)

  function trace(ctx, f) {
    ctx.beginPath();
    if (f.poly) { f.poly.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); }
    else { var rx = typeof f.r === 'number' ? f.r : f.r[0], ry = typeof f.r === 'number' ? f.r : f.r[1]; ctx.ellipse(f.c[0], f.c[1], rx, ry, 0, 0, Math.PI * 2); }
  }
  function boite(f) {   // rectangle englobant d'une forme
    if (f.poly) {
      var xs = f.poly.map(function (p) { return p[0]; }), ys = f.poly.map(function (p) { return p[1]; });
      return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)];
    }
    var rx = typeof f.r === 'number' ? f.r : f.r[0], ry = typeof f.r === 'number' ? f.r : f.r[1];
    return [f.c[0] - rx, f.c[1] - ry, f.c[0] + rx, f.c[1] + ry];
  }
  function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }

  // ---------- Décor ----------
  // 5.46 : toutes les touffes d'une couleur en UN seul tracé (des milliers de petits ordres de dessin faisaient perdre
  // des pans entiers du calque de fond au navigateur des téléphones : rectangles unis qui recouvraient les bordures)
  function touffes(ctx, rnd, x0, y0, x1, y1, n) {
    var clair = new Path2D(), fonce = new Path2D();
    for (var i = 0; i < n; i++) {
      var x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), h = 3 + rnd() * 3.5, c = rnd() < 0.45 ? clair : fonce;
      c.moveTo(x - 2, y - h * 0.8); c.lineTo(x, y); c.lineTo(x + 0.3, y - h); c.moveTo(x, y); c.lineTo(x + 2.2, y - h * 0.75);
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 1.1;
    ctx.strokeStyle = rgba(C.solClair, 0.8); ctx.stroke(clair);
    ctx.strokeStyle = rgba(C.solFonce, 0.75); ctx.stroke(fonce);
  }
  // Plage (5.57) : petites rides laissées par le vent, et grains clairs ou foncés, en deux tracés
  function ridesSable(ctx, rnd, x0, y0, x1, y1, n) {
    var clair = new Path2D(), fonce = new Path2D(), grains = new Path2D();
    for (var i = 0; i < n; i++) {
      var x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), l = 8 + rnd() * 14, c = rnd() < 0.5 ? clair : fonce;
      c.moveTo(x - l, y); c.quadraticCurveTo(x, y - 3, x + l, y + 1);
    }
    for (i = 0; i < n * 3; i++) grains.rect(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 1.3, 1.3);
    ctx.lineCap = 'round'; ctx.lineWidth = 1.2;
    ctx.strokeStyle = rgba(C.solFonce, 0.55); ctx.stroke(fonce);
    ctx.strokeStyle = rgba(C.solClair, 0.9); ctx.stroke(clair);
    ctx.fillStyle = rgba(C.solFonce, 0.5); ctx.fill(grains);
  }
  // 5.89 : forêt d'automne : litière de feuilles mortes (petites feuilles ovales de quatre couleurs, un tracé par couleur)
  function litiere(ctx, rnd, x0, y0, x1, y1, n) {
    var cs = ['#c8641e', '#e3a234', '#9b3d1a', '#b98a2e'], ps = cs.map(function () { return new Path2D(); });
    for (var i = 0; i < n; i++) {
      var x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), l = 2.6 + rnd() * 2.6, a = rnd() * Math.PI, p = ps[Math.floor(rnd() * 4)];
      p.moveTo(x + Math.cos(a) * l, y + Math.sin(a) * l); p.ellipse(x, y, l, l * 0.5, a, 0, Math.PI * 2);
    }
    ps.forEach(function (p, k) { ctx.fillStyle = rgba(cs[k], 0.8); ctx.fill(p); });
  }
  // 5.89 : montagne : congères douces et paillettes de neige
  function neigeSol(ctx, rnd, x0, y0, x1, y1, n) {
    var ombres = new Path2D(), brille = new Path2D(), bleus = new Path2D();
    for (var i = 0; i < n / 8; i++) { var x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), r = 14 + rnd() * 30; ombres.moveTo(x + r, y); ombres.ellipse(x, y, r, r * 0.45, -0.2, 0, Math.PI * 2); }
    for (i = 0; i < n; i++) { brille.rect(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 1.4, 1.4); bleus.rect(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 1.1, 1.1); }
    ctx.fillStyle = 'rgba(150,180,215,0.16)'; ctx.fill(ombres);
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill(brille);
    ctx.fillStyle = 'rgba(120,160,210,0.35)'; ctx.fill(bleus);
  }
  // Taches claires et sombres du jardin, et grain du gazon : quelques tracés seulement
  function taches(ctx, rnd, x0, y0, w, h, n) {
    var clair = new Path2D(), fonce = new Path2D();
    for (var i = 0; i < n; i++) {
      var x = x0 + rnd() * w, y = y0 + rnd() * h, r = 8 + rnd() * 26, c = rnd() < 0.5 ? clair : fonce;
      c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.fillStyle = rgba(C.solClair, 0.10); ctx.fill(clair);
    ctx.fillStyle = rgba(C.solFonce, 0.12); ctx.fill(fonce);
  }
  function grain(ctx, rnd, W, H, n) {
    var clair = new Path2D(), fonce = new Path2D();
    for (var i = 0; i < n; i++) (rnd() < 0.5 ? clair : fonce).rect(rnd() * W, rnd() * H, 1.2, 1.2);
    ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fill(clair);
    ctx.fillStyle = C.grainFonce; ctx.fill(fonce);
  }
  function ombre(ctx, x, y, rx, ry, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, 'rgba(15,40,10,' + a + ')'); g.addColorStop(0.65, 'rgba(15,40,10,' + a * 0.7 + ')'); g.addColorStop(1, 'rgba(15,40,10,0)');
    ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  function feuillage(ctx, rnd, x, y, r, fonce, moyen, clair, nb) {
    ctx.fillStyle = fonce; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    for (var i = 0; i < nb; i++) {
      var a = rnd() * Math.PI * 2, d = r * (0.25 + rnd() * 0.5), rr = r * (0.38 + rnd() * 0.22);
      ctx.fillStyle = moyen; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d - r * 0.08, y + Math.sin(a) * d - r * 0.1, rr, 0, Math.PI * 2); ctx.fill();
    }
    for (i = 0; i < Math.ceil(nb / 2); i++) {
      var a2 = Math.PI * (1.05 + rnd() * 0.7), d2 = r * (0.3 + rnd() * 0.35), r2 = r * (0.2 + rnd() * 0.15);
      ctx.fillStyle = clair; ctx.beginPath(); ctx.arc(x + Math.cos(a2) * d2, y + Math.sin(a2) * d2, r2, 0, Math.PI * 2); ctx.fill();
    }
  }
  function fleur(ctx, x, y, r, couleur) {
    ctx.fillStyle = couleur;
    for (var k = 0; k < 5; k++) { var a = k * Math.PI * 2 / 5; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.48, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(x, y, r * 0.36, 0, Math.PI * 2); ctx.fill();
  }
  function eauFond(ctx, f, rive) {
    var b = boite(f), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, R = Math.max(b[2] - b[0], b[3] - b[1]) / 2;
    ctx.save();
    trace(ctx, f); ctx.lineWidth = 7; ctx.strokeStyle = rive; ctx.stroke();
    trace(ctx, f); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.stroke();
    var g = ctx.createRadialGradient(cx + R * 0.15, cy + R * 0.2, R * 0.1, cx, cy, R * 1.05);
    g.addColorStop(0, C.eau); g.addColorStop(1, C.eauFonce);
    trace(ctx, f); ctx.fillStyle = g; ctx.fill();
    ctx.clip();
    trace(ctx, f); ctx.translate(3, 4); ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(10,40,80,0.28)'; ctx.stroke();
    ctx.restore();
  }
  var DECOR = {
    arbre: function (ctx, d, rnd) {
      ombre(ctx, d.c[0] + d.r * 0.35, d.c[1] + d.r * 0.42, d.r * 1.05, d.r * 0.9, 0.42);
      feuillage(ctx, rnd, d.c[0], d.c[1], d.r, '#2c6f31', '#3d9142', '#62b85a', 7);
    },
    buisson: function (ctx, d, rnd) {
      ombre(ctx, d.c[0] + d.r * 0.3, d.c[1] + d.r * 0.4, d.r * 1.1, d.r * 0.85, 0.35);
      feuillage(ctx, rnd, d.c[0], d.c[1], d.r, '#2f7d36', '#459c45', '#74c165', 5);
      for (var i = 0; i < 4; i++) {
        var a = rnd() * Math.PI * 2, r = d.r * 0.6 * rnd();
        ctx.fillStyle = rnd() < 0.5 ? '#ff6b6b' : '#fff3bf'; ctx.beginPath(); ctx.arc(d.c[0] + Math.cos(a) * r, d.c[1] + Math.sin(a) * r, 1.4, 0, Math.PI * 2); ctx.fill();
      }
    },
    fleurs: function (ctx, d, rnd) {
      var couleurs = ['#ffffff', '#ffe066', '#ff8fab', '#b197fc', '#ff922b'];
      for (var i = 0; i < Math.round(d.r * 0.6); i++) {
        var a = rnd() * Math.PI * 2, r = d.r * Math.sqrt(rnd()), x = d.c[0] + Math.cos(a) * r, y = d.c[1] + Math.sin(a) * r;
        ctx.fillStyle = '#3d8a33'; ctx.beginPath(); ctx.ellipse(x + 2, y + 2.5, 2.6, 1.3, 0.6, 0, Math.PI * 2); ctx.fill();
        fleur(ctx, x, y, 2.2 + rnd() * 1.2, couleurs[Math.floor(rnd() * couleurs.length)]);
      }
    },
    rocher: function (ctx, d, rnd) {
      ombre(ctx, d.c[0] + d.r * 0.4, d.c[1] + d.r * 0.5, d.r * 1.15, d.r * 0.8, 0.4);
      var pts = [];
      for (var k = 0; k < 7; k++) { var a = k * Math.PI * 2 / 7, r = d.r * (0.82 + rnd() * 0.25); pts.push([d.c[0] + Math.cos(a) * r, d.c[1] + Math.sin(a) * r * 0.85]); }
      var g = ctx.createLinearGradient(d.c[0] - d.r, d.c[1] - d.r, d.c[0] + d.r, d.c[1] + d.r);
      g.addColorStop(0, '#d9dde2'); g.addColorStop(0.55, '#a5abb3'); g.addColorStop(1, '#757b84');
      ctx.fillStyle = g; trace(ctx, { poly: pts }); ctx.fill();
      ctx.strokeStyle = 'rgba(60,65,72,0.45)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(d.c[0] - d.r * 0.3, d.c[1] - d.r * 0.32, d.r * 0.32, d.r * 0.18, -0.5, 0, Math.PI * 2); ctx.fill();
    },
    mare: function (ctx, d) { eauFond(ctx, d, C.riveMare); },
    // ---- Plage (5.57) ----
    flaque: function (ctx, d) { eauFond(ctx, d, C.riveMare); },
    palmier: function (ctx, d, rnd) {
      var x = d.c[0], y = d.c[1], r = d.r;
      ombre(ctx, x + r * 0.45, y + r * 0.5, r * 1.05, r * 0.75, 0.36);
      var n = 7, a0 = rnd() * Math.PI * 2;
      for (var pass = 0; pass < 2; pass++) for (var k = 0; k < n; k++) {
        var a = a0 + k * Math.PI * 2 / n + (pass ? Math.PI / n : 0), l = r * (pass ? 0.78 : 1) * (0.85 + rnd() * 0.2);
        var ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l, px = -Math.sin(a), py = Math.cos(a), lw = r * (pass ? 0.2 : 0.24);
        ctx.fillStyle = pass ? '#5bb33f' : '#2f8a3a';
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + px * lw, y + Math.sin(a) * l * 0.5 + py * lw, ex, ey);
        ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 - px * lw * 0.6, y + Math.sin(a) * l * 0.5 - py * lw * 0.6, x, y);
        ctx.fill();
        ctx.strokeStyle = pass ? 'rgba(220,245,170,0.55)' : 'rgba(150,210,110,0.45)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + px * lw * 0.2, y + Math.sin(a) * l * 0.5 + py * lw * 0.2, ex, ey); ctx.stroke();
      }
      [[-0.12, 0.05], [0.1, 0.1], [0, -0.1]].forEach(function (q) {
        ctx.fillStyle = '#7a4f24'; ctx.beginPath(); ctx.arc(x + q[0] * r, y + q[1] * r, r * 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(x + q[0] * r - r * 0.03, y + q[1] * r - r * 0.03, r * 0.035, 0, Math.PI * 2); ctx.fill();
      });
    },
    parasol: function (ctx, d, rnd) {
      var x = d.c[0], y = d.c[1], r = d.r, couleurs = [['#ff6b6b', '#fff'], ['#339af0', '#fff'], ['#ffd43b', '#ff922b'], ['#20c997', '#fff']][Math.floor(rnd() * 4)];
      // serviette dessous, à côté
      var sa = rnd() * Math.PI * 2;
      ctx.save(); ctx.translate(x + Math.cos(sa) * r * 0.9, y + Math.sin(sa) * r * 0.9); ctx.rotate(rnd() * Math.PI);
      ctx.fillStyle = 'rgba(120,90,40,0.18)'; ctx.fillRect(-r * 0.36 + 1.5, -r * 0.7 + 2, r * 0.72, r * 1.4);
      ctx.fillStyle = couleurs[0]; ctx.fillRect(-r * 0.36, -r * 0.7, r * 0.72, r * 1.4);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; for (var b = 0; b < 3; b++) ctx.fillRect(-r * 0.36, -r * 0.5 + b * r * 0.42, r * 0.72, r * 0.12);
      ctx.restore();
      ombre(ctx, x + r * 0.5, y + r * 0.6, r * 1.05, r * 0.8, 0.32);
      for (var k = 0; k < 8; k++) {
        ctx.fillStyle = couleurs[k % 2]; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, k * Math.PI / 4, (k + 1) * Math.PI / 4); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, 1, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f1f3f5'; ctx.beginPath(); ctx.arc(x, y, r * 0.1, 0, Math.PI * 2); ctx.fill();
    },
    coquillages: function (ctx, d, rnd) {
      for (var i = 0; i < Math.round(d.r * 0.35); i++) {
        var a = rnd() * Math.PI * 2, rr = d.r * Math.sqrt(rnd()), x = d.c[0] + Math.cos(a) * rr, y = d.c[1] + Math.sin(a) * rr, s = 2 + rnd() * 2.2, o = rnd() * Math.PI * 2;
        var coul = ['#ffd8cc', '#fff4e6', '#ffc9c9', '#f3d9fa', '#ffe8a3'][Math.floor(rnd() * 5)];
        ctx.save(); ctx.translate(x, y); ctx.rotate(o);
        ctx.fillStyle = 'rgba(120,90,40,0.22)'; ctx.beginPath(); ctx.moveTo(0.8, 1.6); ctx.arc(0.8, 1.6, s, Math.PI * 1.1, Math.PI * 1.9); ctx.closePath(); ctx.fill();
        ctx.fillStyle = coul; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, s, Math.PI * 1.1, Math.PI * 1.9); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(160,100,80,0.45)'; ctx.lineWidth = 0.5;
        for (var k = 1; k < 4; k++) { var aa = Math.PI * (1.1 + k * 0.2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(aa) * s, Math.sin(aa) * s); ctx.stroke(); }
        ctx.restore();
      }
    },
    etoile: function (ctx, d, rnd) {
      var x = d.c[0], y = d.c[1], r = d.r, a0 = rnd() * Math.PI;
      var pts = []; for (var k = 0; k < 10; k++) { var a = a0 + k * Math.PI / 5, rr = k % 2 ? r * 0.42 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
      ctx.save(); ctx.translate(1, 1.5); ctx.fillStyle = 'rgba(120,80,30,0.22)'; trace(ctx, { poly: pts }); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#ff8a4c'; trace(ctx, { poly: pts }); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,210,0.8)'; ctx.beginPath(); ctx.arc(x, y, r * 0.16, 0, Math.PI * 2); ctx.fill();
    },
    oyats: function (ctx, d, rnd) {
      var clair = new Path2D(), fonce = new Path2D();
      for (var i = 0; i < Math.round(d.r * 1.6); i++) {
        var a = rnd() * Math.PI * 2, rr = d.r * 0.55 * Math.sqrt(rnd()), x = d.c[0] + Math.cos(a) * rr, y = d.c[1] + Math.sin(a) * rr, h = 6 + rnd() * 7, c = rnd() < 0.5 ? clair : fonce;
        c.moveTo(x, y); c.quadraticCurveTo(x + (rnd() - 0.5) * 4, y - h * 0.6, x + (rnd() - 0.3) * 6, y - h);
      }
      ctx.lineCap = 'round'; ctx.lineWidth = 1.1;
      ctx.strokeStyle = 'rgba(120,150,60,0.9)'; ctx.stroke(fonce);
      ctx.strokeStyle = 'rgba(190,200,110,0.95)'; ctx.stroke(clair);
    },
    // ---- Forêt d'automne (5.89) ----
    arbreRoux: function (ctx, d, rnd) {
      var pal = [['#8f3a18', '#c4561f', '#ec8a3a'], ['#9c5f16', '#d58f1f', '#f5c04a'], ['#74291a', '#ad3a1f', '#de612e'], ['#7d6a1c', '#b19a2a', '#dcc85a']][Math.floor(rnd() * 4)];
      ombre(ctx, d.c[0] + d.r * 0.35, d.c[1] + d.r * 0.42, d.r * 1.05, d.r * 0.9, 0.42);
      feuillage(ctx, rnd, d.c[0], d.c[1], d.r, pal[0], pal[1], pal[2], 7);
    },
    souche: function (ctx, d, rnd) {
      var x = d.c[0], y = d.c[1], r = d.r;
      ombre(ctx, x + r * 0.4, y + r * 0.5, r * 1.2, r * 0.9, 0.4);
      ctx.fillStyle = '#5a3a1e'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d4a46a'; ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(110,70,35,0.55)'; ctx.lineWidth = 0.8;
      for (var k = 1; k < 4; k++) { ctx.beginPath(); ctx.arc(x + 0.5, y + 0.5, r * 0.78 * k / 4, 0, Math.PI * 2); ctx.stroke(); }
      if (rnd() < 0.6) { ctx.fillStyle = '#7fae3a'; ctx.beginPath(); ctx.ellipse(x - r * 0.7, y + r * 0.3, r * 0.35, r * 0.2, 0.5, 0, Math.PI * 2); ctx.fill(); }
    },
    citrouille: function (ctx, d) {
      var x = d.c[0], y = d.c[1], r = d.r;
      ombre(ctx, x + r * 0.4, y + r * 0.5, r * 1.15, r * 0.85, 0.4);
      for (var k = -1; k <= 1; k++) {
        ctx.fillStyle = k ? '#e8590c' : '#f76707'; ctx.beginPath(); ctx.ellipse(x + k * r * 0.4, y, r * 0.6, r * 0.88, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(140,50,0,0.45)'; ctx.lineWidth = 0.8; ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.4, r * 0.2, r * 0.12, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5c7a1f'; ctx.fillRect(x - 1.5, y - r * 0.2, 3, r * 0.4);
      ctx.fillStyle = '#74a12a'; ctx.beginPath(); ctx.ellipse(x + r * 0.35, y - r * 0.1, r * 0.3, r * 0.14, 0.6, 0, Math.PI * 2); ctx.fill();
    },
    tasFeuilles: function (ctx, d, rnd) { litiere(ctx, rnd, d.c[0] - d.r, d.c[1] - d.r * 0.7, d.c[0] + d.r, d.c[1] + d.r * 0.7, Math.round(d.r * 3)); },
    champignons: function (ctx, d, rnd) {
      for (var i = 0; i < 2 + Math.floor(rnd() * 3); i++) {
        var a = rnd() * Math.PI * 2, rr = d.r * 0.6 * Math.sqrt(rnd()), x = d.c[0] + Math.cos(a) * rr, y = d.c[1] + Math.sin(a) * rr, s = 2.8 + rnd() * 2.4;
        ctx.fillStyle = 'rgba(40,20,5,0.3)'; ctx.beginPath(); ctx.arc(x + 1.2, y + 1.6, s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rnd() < 0.7 ? '#e03131' : '#c77d3a'; ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; [[-0.35, -0.3], [0.3, -0.1], [-0.05, 0.4]].forEach(function (q) { ctx.beginPath(); ctx.arc(x + q[0] * s, y + q[1] * s, s * 0.18, 0, Math.PI * 2); ctx.fill(); });
      }
    },
    fougere: function (ctx, d, rnd) {
      var x = d.c[0], y = d.c[1];
      ctx.strokeStyle = '#4f7a24'; ctx.lineCap = 'round';
      for (var k = 0; k < 5; k++) {
        var a = rnd() * Math.PI * 2, l = d.r * (0.7 + rnd() * 0.3), ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l;
        ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.lineWidth = 1;
        for (var j = 1; j < 6; j++) {
          var px = x + (ex - x) * j / 6, py = y + (ey - y) * j / 6, f = (6 - j) * 1.1;
          ctx.strokeStyle = j % 2 ? '#6f9a32' : '#4f7a24';
          ctx.beginPath(); ctx.moveTo(px - Math.sin(a) * f, py + Math.cos(a) * f); ctx.lineTo(px + Math.sin(a) * f, py - Math.cos(a) * f); ctx.stroke();
        }
      }
    },
    // ---- Montagne (5.89) ----
    sapin: function (ctx, d, rnd) {
      var x = d.c[0], y = d.c[1], r = d.r;
      ombre(ctx, x + r * 0.45, y + r * 0.5, r * 1.05, r * 0.85, 0.3);
      [[1, '#1f4d34'], [0.74, '#2b6b45'], [0.48, '#3a8454']].forEach(function (c, ic) {
        var rr = r * c[0], n = 9, a0 = rnd() * 0.6;
        ctx.fillStyle = c[1]; ctx.beginPath();
        for (var k = 0; k < n * 2; k++) { var a = a0 + k * Math.PI / n, q = k % 2 ? rr * 0.68 : rr; if (k) ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.88)';   // neige sur les branches (côté éclairé)
        for (k = 0; k < n; k++) { var b = a0 + k * 2 * Math.PI / n; if (Math.cos(b - 3.9) < 0.1) continue; ctx.beginPath(); ctx.ellipse(x + Math.cos(b) * rr * 0.78, y + Math.sin(b) * rr * 0.78, rr * 0.16, rr * 0.09, b, 0, Math.PI * 2); ctx.fill(); }
      });
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 1, y - 1, r * 0.12, 0, Math.PI * 2); ctx.fill();
    },
    rocherNeige: function (ctx, d, rnd) {
      DECOR.rocher(ctx, d, rnd);
      ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.ellipse(d.c[0] - d.r * 0.15, d.c[1] - d.r * 0.25, d.r * 0.7, d.r * 0.45, -0.3, 0, Math.PI * 2); ctx.fill();
    },
    bonhomme: function (ctx, d) {
      var x = d.c[0], y = d.c[1], r = d.r;
      ombre(ctx, x + r * 0.5, y + r * 0.6, r * 1.3, r, 0.3);
      [[0, 0, 1], [0, 0, 0.7], [0, 0, 0.45]].forEach(function (q, k) {
        var g = ctx.createRadialGradient(x - r * q[2] * 0.35, y - r * q[2] * 0.35, 1, x, y, r * q[2]);
        g.addColorStop(0, '#ffffff'); g.addColorStop(1, k ? '#dfe9f3' : '#c9d8e8');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * q[2], 0, Math.PI * 2); ctx.fill();
      });
      ctx.strokeStyle = '#e03131'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0.3, 1.6); ctx.stroke();
      ctx.fillStyle = '#f76707'; ctx.beginPath(); ctx.moveTo(x + r * 0.1, y - r * 0.05); ctx.lineTo(x + r * 0.62, y + r * 0.2); ctx.lineTo(x + r * 0.08, y + r * 0.12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#212529'; [[-0.15, -0.2], [0.18, -0.22]].forEach(function (q) { ctx.beginPath(); ctx.arc(x + q[0] * r, y + q[1] * r, 1.3, 0, Math.PI * 2); ctx.fill(); });
    },
    traces: function (ctx, d, rnd) {
      var a = rnd() * Math.PI * 2, x = d.c[0] - Math.cos(a) * d.r, y = d.c[1] - Math.sin(a) * d.r, n = Math.round(d.r / 4);
      ctx.fillStyle = 'rgba(120,150,190,0.4)';
      for (var k = 0; k < n; k++) {
        var px = x + Math.cos(a) * k * 8 + Math.sin(a) * (k % 2 ? 3 : -3), py = y + Math.sin(a) * k * 8 - Math.cos(a) * (k % 2 ? 3 : -3);
        ctx.beginPath(); ctx.ellipse(px, py, 2.6, 1.6, a, 0, Math.PI * 2); ctx.fill();
      }
    },
    lacGele: function (ctx, d, rnd) {
      ctx.save();
      trace(ctx, d); ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      var g = ctx.createLinearGradient(d.c[0] - d.r[0], d.c[1] - d.r[1], d.c[0] + d.r[0], d.c[1] + d.r[1]);
      g.addColorStop(0, '#cdeefd'); g.addColorStop(1, '#79bfe6');
      trace(ctx, d); ctx.fillStyle = g; ctx.fill(); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      for (var k = 0; k < 5; k++) { var px = d.c[0] + (rnd() - 0.5) * d.r[0] * 1.4, py = d.c[1] + (rnd() - 0.5) * d.r[1] * 1.4; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 10, py - 6); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(40,90,140,0.35)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(d.c[0] - d.r[0] * 0.5, d.c[1]); ctx.lineTo(d.c[0], d.c[1] + d.r[1] * 0.2); ctx.lineTo(d.c[0] + d.r[0] * 0.3, d.c[1] - d.r[1] * 0.4); ctx.stroke();
      ctx.restore();
    },
    nenuphar: function (ctx, d, rnd) {
      var x = d.c[0], y = d.c[1], r = d.r, a0 = rnd() * Math.PI * 2;
      ctx.fillStyle = 'rgba(10,50,90,0.3)'; ctx.beginPath(); ctx.arc(x + 1.5, y + 2, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5cb848'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a0 + 0.35, a0 + Math.PI * 2 - 0.15); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#3f9134'; ctx.lineWidth = 0.8; ctx.stroke();
      if (r > 7) fleur(ctx, x - 1, y - 1, 3, '#ffc9de');
    }
  };

  // Décor dessiné sous la balle (le reste, arbres, buissons, palmiers, parasols, au-dessus)
  var SOUS = { mare: 1, nenuphar: 1, fleurs: 1, rocher: 1, flaque: 1, coquillages: 1, etoile: 1, oyats: 1,
               tasFeuilles: 1, champignons: 1, fougere: 1, citrouille: 1, souche: 1, traces: 1, lacGele: 1, rocherNeige: 1 };

  // ---------- Bordures en relief (le long d'un chemin : contour du parcours ou mur intérieur) ----------
  function bordures(ctx, chemin, ep, mat) {
    if (mat === 'neige') return congere(ctx, chemin, ep);
    var pierre = mat === 'pierre', dessus = pierre ? C.pierreDessus : C.boisDessus, clair = pierre ? C.pierreClair : C.boisClair,
        flanc = pierre ? C.pierreFlanc : C.boisFlanc, trait = pierre ? C.pierreTrait : C.boisTrait;
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.translate(5, 7); chemin(); ctx.lineWidth = ep + 6; ctx.strokeStyle = 'rgba(15,40,10,0.30)'; ctx.stroke();       // ombre portée
    ctx.translate(-1, -1); chemin(); ctx.lineWidth = ep + 3; ctx.strokeStyle = 'rgba(15,40,10,0.22)'; ctx.stroke();
    ctx.translate(-4, -2); chemin(); ctx.lineWidth = ep + 2.5; ctx.strokeStyle = trait; ctx.stroke();                   // flanc
    chemin(); ctx.lineWidth = ep; ctx.strokeStyle = flanc; ctx.stroke();
    ctx.translate(0, -4); chemin(); ctx.lineWidth = ep + 2.5; ctx.strokeStyle = trait; ctx.stroke();                    // dessus
    chemin(); ctx.lineWidth = ep; ctx.strokeStyle = dessus; ctx.stroke();
    chemin(); ctx.lineWidth = Math.max(1, ep - 7); ctx.strokeStyle = clair; ctx.stroke();
    chemin(); ctx.lineWidth = Math.max(1, ep - 13); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.stroke();
    ctx.restore();
  }

  // ---------- Le parcours : calque fixe ----------
  function dessinerFond(ctx, trou, rnd) {
    if (!trou.contour) return dessinerFondPieces(ctx, trou, rnd);
    var W = trou.taille[0], H = trou.taille[1], contour = { poly: trou.contour };
    // Le jardin (déborde de tous côtés : le canevas peut être plus grand que le terrain)
    ctx.fillStyle = C.sol; ctx.fillRect(-400, -400, W + 800, H + 800);
    taches(ctx, rnd, -60, -60, W + 120, H + 120, 260);
    touffes(ctx, rnd, -40, -40, W + 40, H + 40, 420);
    (trou.decor || []).forEach(function (d) { if (SOUS[d.type]) DECOR[d.type](ctx, d, rnd); });

    // Bordures (sous le gazon : seule leur moitié extérieure reste visible)
    bordures(ctx, function () { trace(ctx, contour); }, EP_BORD * 2, trou.bord);

    // Le gazon, tondu en bandes, avec son grain
    ctx.save(); trace(ctx, contour); ctx.clip();
    for (var yb = -40, k = 0; yb < H + 40; yb += 34, k++) {
      ctx.fillStyle = k % 2 ? C.gazon1 : C.gazon2;
      ctx.beginPath(); ctx.moveTo(-10, yb); ctx.lineTo(W + 10, yb - 18); ctx.lineTo(W + 10, yb + 16); ctx.lineTo(-10, yb + 34); ctx.closePath(); ctx.fill();
    }
    grain(ctx, rnd, W, H, 1600);
    // Reliefs, sols, puis l'ombre des bordures sur le gazon
    (trou.zones || []).forEach(function (z) { if (ZONES[z.type]) ZONES[z.type](ctx, z, rnd); });
    ctx.translate(3, 4); trace(ctx, contour); ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(20,60,10,0.22)'; ctx.stroke();
    ctx.translate(-3, -4); trace(ctx, contour); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,60,10,0.18)'; ctx.stroke();
    // Le tapis de départ
    var d = trou.depart;
    ctx.fillStyle = 'rgba(30,90,20,0.25)'; arrondi(ctx, d[0] - 24, d[1] - 15, 48, 30, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); arrondi(ctx, d[0] - 24, d[1] - 15, 48, 30, 8); ctx.stroke(); ctx.setLineDash([]);
    [-1, 1].forEach(function (s) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(d[0] + s * 18 + 1, d[1] + 1.5, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = s < 0 ? '#4dabf7' : '#ff6b6b'; ctx.beginPath(); ctx.arc(d[0] + s * 18, d[1], 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(d[0] + s * 18 - 1, d[1] - 1, 1.1, 0, Math.PI * 2); ctx.fill();
    });
    // Le trou, avec sa couronne de gazon plus ras
    var t = trou.trou, R = MG.R_TROU;
    var gc = ctx.createRadialGradient(t[0], t[1], R, t[0], t[1], R * 2.6);
    gc.addColorStop(0, 'rgba(160,240,110,0.35)'); gc.addColorStop(1, 'rgba(160,240,110,0)');
    ctx.fillStyle = gc; ctx.beginPath(); ctx.arc(t[0], t[1], R * 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(t[0], t[1], R + 1.3, 0, Math.PI * 2); ctx.fill();
    var gt = ctx.createRadialGradient(t[0] + R * 0.35, t[1] + R * 0.45, 1, t[0], t[1], R);
    gt.addColorStop(0, '#3a4a33'); gt.addColorStop(0.55, C.trou); gt.addColorStop(1, '#0b130a');
    ctx.fillStyle = gt; ctx.beginPath(); ctx.arc(t[0], t[1], R, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Murs intérieurs et poteaux
    (trou.murs || []).forEach(function (m) {
      bordures(ctx, function () { ctx.beginPath(); ctx.moveTo(m.a[0], m.a[1]); ctx.lineTo(m.b[0], m.b[1]); }, m.ep || 8, m.mat || 'bois');
    });
    (trou.poteaux || []).forEach(function (o) {
      bordures(ctx, function () { ctx.beginPath(); ctx.arc(o.c[0], o.c[1], o.r / 2, 0, Math.PI * 2); }, o.r, o.mat || 'pierre');
    });
  }
  // ---------- Trou en pièces : sols multiples, bordures posées par le compilateur, blocs, ressorts ----------
  function cheminSols(ctx, trou) {
    ctx.beginPath();
    trou.sols.forEach(function (poly) { poly.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); });
  }
  // Les bordures sont des segments : on les relie bout à bout en lignes continues (jonctions arrondies, sans bosse aux raccords)
  function chainer(murs) {
    var reste = murs.map(function (m) { return [m.a, m.b]; }), lignes = [], proche = function (p, q) { return Math.abs(p[0] - q[0]) < 1 && Math.abs(p[1] - q[1]) < 1; };
    while (reste.length) {
      var l = reste.shift(), change = true;
      while (change) {
        change = false;
        for (var i = 0; i < reste.length; i++) {
          var s = reste[i], fin = l[l.length - 1], debut = l[0];
          if (proche(s[0], fin)) l.push(s[1]); else if (proche(s[1], fin)) l.push(s[0]);
          else if (proche(s[1], debut)) l.unshift(s[0]); else if (proche(s[0], debut)) l.unshift(s[1]);
          else continue;
          reste.splice(i, 1); change = true; break;
        }
      }
      lignes.push(l);
    }
    return lignes;
  }
  function cheminMurs(ctx, murs) {
    if (!murs._lignes) murs._lignes = chainer(murs);
    ctx.beginPath();
    murs._lignes.forEach(function (l) {
      var ferme = l.length > 2 && Math.abs(l[0][0] - l[l.length - 1][0]) < 1 && Math.abs(l[0][1] - l[l.length - 1][1]) < 1;
      l.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      if (ferme) ctx.closePath();
    });
  }
  function dessinerFondPieces(ctx, trou, rnd) {
    var W = trou.taille[0], H = trou.taille[1], i;
    ctx.fillStyle = C.sol; ctx.fillRect(-600, -600, W + 1200, H + 1200);
    taches(ctx, rnd, -120, -200, W + 240, H + 400, Math.round((W + 240) * (H + 400) / 520));
    if (trou.theme === 'plage') ridesSable(ctx, rnd, -100, -180, W + 100, H + 180, Math.round((W + 200) * (H + 360) / 900));
    else if (C.litiere) litiere(ctx, rnd, -100, -180, W + 100, H + 180, Math.round((W + 200) * (H + 360) / 60));
    else if (C.neigeSol) neigeSol(ctx, rnd, -100, -180, W + 100, H + 180, Math.round((W + 200) * (H + 360) / 120));
    else touffes(ctx, rnd, -100, -180, W + 100, H + 180, Math.round((W + 200) * (H + 360) / 420));
    (trou.decor || []).forEach(function (d) { if (SOUS[d.type]) DECOR[d.type](ctx, d, rnd); });
    (trou.ravins || []).forEach(function (q) { ravin(ctx, q, rnd); });
    var bords = trou.murs.filter(function (m) { return m.bord; }), murets = trou.murs.filter(function (m) { return !m.bord; });

    // Le gazon, tondu en bandes, avec son grain, ses sols et ses reliefs
    ctx.save(); cheminSols(ctx, trou); ctx.clip();
    for (var yb = -40, k = 0; yb < H + 40; yb += 34, k++) {
      ctx.fillStyle = k % 2 ? C.gazon1 : C.gazon2;
      ctx.beginPath(); ctx.moveTo(-10, yb); ctx.lineTo(W + 10, yb - 18); ctx.lineTo(W + 10, yb + 16); ctx.lineTo(-10, yb + 34); ctx.closePath(); ctx.fill();
    }
    grain(ctx, rnd, W, H, Math.round(W * H / 110));
    if (C.damee) {   // 5.89 : piste damée, fines rainures du dameur
      var rain = new Path2D();
      for (var yr = -60; yr < H + 60; yr += 5) { rain.moveTo(-10, yr); rain.lineTo(W + 10, yr - 30); }
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.stroke(rain);
    }
    // 5.89 : tapis, accélérateurs et tremplins, puis les sols (sable, glace), puis l'ombrage des reliefs par-dessus (une bosse se voit aussi
    // sous la glace), et l'eau en dernier
    var zs = trou.zones || [], plat = function (z) { return z.type === 'pente' && (z.tapis || z.boost || z.saut); }, rel = { pente: 1, bosse: 1, creux: 1, tourbillon: 1 };
    zs.filter(plat).concat(zs.filter(function (z) { return z.type === 'sable' || z.type === 'glace'; }), zs.filter(function (z) { return rel[z.type] && !plat(z); }), zs.filter(function (z) { return z.type === 'eau'; }))
      .forEach(function (z) { if (ZONES[z.type]) ZONES[z.type](ctx, z, rnd); });
    (trou.tuyaux || []).forEach(function (tu) { var c = COULEURS_TUYAU[tu.k % COULEURS_TUYAU.length]; boucheTuyau(ctx, tu.e, c, null); boucheTuyau(ctx, tu.s, c, tu.d); });
    // Ombre des bordures, des murets et des blocs sur le gazon (lumière en haut à gauche)
    ctx.save(); ctx.translate(3, 4); ctx.lineCap = 'round';
    cheminMurs(ctx, trou.murs); ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(20,60,10,0.20)'; ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.translate(1.5, 2); ctx.lineCap = 'round';
    cheminMurs(ctx, bords); ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(20,60,10,0.16)'; ctx.stroke();
    ctx.restore();
    (trou.blocs || []).forEach(function (b) { ctx.fillStyle = 'rgba(15,40,10,0.28)'; ctx.save(); ctx.translate(6, 8); trace(ctx, { poly: b }); ctx.fill(); ctx.restore(); });
    departEtTrou(ctx, trou);
    ctx.restore();

    // Bordures du parcours, puis murets, blocs et poteaux
    bordures(ctx, function () { cheminMurs(ctx, bords); }, 10, trou.bord);
    murets.forEach(function (m) {
      if (m.clapet) return portillon(ctx, m);
      if (m.mat === 'ressort') return elastique(ctx, m);
      var un = [m]; bordures(ctx, function () { cheminMurs(ctx, un); }, m.ep || 10, m.mat || 'bois');
    });
    (trou.blocs || []).forEach(function (b) { bloc(ctx, b, rnd); });
    (trou.poteaux || []).forEach(function (o) {
      if (o.mat === 'ressort') ressort(ctx, o);
      else bordures(ctx, function () { ctx.beginPath(); ctx.arc(o.c[0], o.c[1], o.r / 2, 0, Math.PI * 2); }, o.r, 'pierre');
    });
  }
  function departEtTrou(ctx, trou) {
    var d = trou.depart;
    ctx.fillStyle = 'rgba(30,90,20,0.25)'; arrondi(ctx, d[0] - 24, d[1] - 15, 48, 30, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); arrondi(ctx, d[0] - 24, d[1] - 15, 48, 30, 8); ctx.stroke(); ctx.setLineDash([]);
    [-1, 1].forEach(function (s) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(d[0] + s * 18 + 1, d[1] + 1.5, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = s < 0 ? '#4dabf7' : '#ff6b6b'; ctx.beginPath(); ctx.arc(d[0] + s * 18, d[1], 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(d[0] + s * 18 - 1, d[1] - 1, 1.1, 0, Math.PI * 2); ctx.fill();
    });
    var t = trou.trou, R = MG.R_TROU;
    var gc = ctx.createRadialGradient(t[0], t[1], R, t[0], t[1], R * 2.6);
    gc.addColorStop(0, C.couronne); gc.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gc; ctx.beginPath(); ctx.arc(t[0], t[1], R * 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(t[0], t[1], R + 1.3, 0, Math.PI * 2); ctx.fill();
    var gt = ctx.createRadialGradient(t[0] + R * 0.35, t[1] + R * 0.45, 1, t[0], t[1], R);
    gt.addColorStop(0, '#3a4a33'); gt.addColorStop(0.55, C.trou); gt.addColorStop(1, '#0b130a');
    ctx.fillStyle = gt; ctx.beginPath(); ctx.arc(t[0], t[1], R, 0, Math.PI * 2); ctx.fill();
  }
  // Bloc de pierre en relief : flanc vers le bas, dessus clair, joints des pierres
  function bloc(ctx, poly, rnd) {
    var b = boite({ poly: poly });
    ctx.save(); ctx.lineJoin = 'round';
    ctx.translate(0, 4); trace(ctx, { poly: poly }); ctx.fillStyle = C.blocFlanc; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = C.blocTrait; ctx.stroke();
    ctx.translate(0, -4);
    var g = ctx.createLinearGradient(b[0], b[1], b[2], b[3]); g.addColorStop(0, C.blocClair); g.addColorStop(1, C.blocDessus);
    trace(ctx, { poly: poly }); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = C.blocTrait; ctx.stroke();
    if (C.chateau) { chateau(ctx, b); ctx.restore(); return; }
    if (C.souche) { souche(ctx, poly, b); ctx.restore(); return; }
    if (C.glacon) { glacon(ctx, poly, b); ctx.restore(); return; }
    ctx.clip();
    ctx.strokeStyle = C.blocJoint; ctx.lineWidth = 1;
    for (var y = b[1] + 12, k = 0; y < b[3]; y += 12, k++) {
      ctx.beginPath(); ctx.moveTo(b[0], y); ctx.lineTo(b[2], y); ctx.stroke();
      for (var x = b[0] + (k % 2 ? 9 : 18); x < b[2]; x += 18) { ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x, y); ctx.stroke(); }
    }
    for (x = b[0] + 18; x < b[2]; x += 18) { ctx.beginPath(); ctx.moveTo(x - 9, b[3] - 12); ctx.lineTo(x - 9, b[3]); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b[0] + 2, b[3] - 2); ctx.lineTo(b[0] + 2, b[1] + 2); ctx.lineTo(b[2] - 2, b[1] + 2); ctx.stroke();
    ctx.restore();
  }
  // Plage (5.57) : le bloc est un château de sable vu de dessus (quatre tours rondes, créneaux, un drapeau)
  function chateau(ctx, b) {
    var w = b[2] - b[0], h = b[3] - b[1], rt = Math.min(w, h) * 0.2;
    ctx.save(); trace(ctx, { poly: [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]] }); ctx.clip();
    ctx.fillStyle = C.blocDessus; ctx.fillRect(b[0] + rt, b[1] + rt, w - 2 * rt, h - 2 * rt);
    ctx.strokeStyle = C.blocJoint; ctx.lineWidth = 1;
    for (var x = b[0] + rt; x < b[2] - rt; x += 7) { ctx.strokeRect(x, b[1] + 2, 3.5, 3.5); ctx.strokeRect(x, b[3] - 5.5, 3.5, 3.5); }
    ctx.restore();
    [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].forEach(function (q) {
      ctx.fillStyle = 'rgba(120,85,30,0.3)'; ctx.beginPath(); ctx.arc(q[0] + 2.5, q[1] + 3.5, rt, 0, Math.PI * 2); ctx.fill();
      var g = ctx.createRadialGradient(q[0] - rt * 0.3, q[1] - rt * 0.3, 1, q[0], q[1], rt);
      g.addColorStop(0, C.blocClair); g.addColorStop(1, C.blocDessus);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q[0], q[1], rt, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = C.blocTrait; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = C.blocFlanc; ctx.beginPath(); ctx.arc(q[0], q[1], rt * 0.45, 0, Math.PI * 2); ctx.fill();
    });
    var cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    ctx.strokeStyle = '#6b4a1f'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 14); ctx.stroke();
    ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.moveTo(cx, cy - 14); ctx.lineTo(cx + 9, cy - 11); ctx.lineTo(cx, cy - 8); ctx.closePath(); ctx.fill();
    [[-0.25, 0.2, '#fff4e6'], [0.22, -0.15, '#ffc9c9']].forEach(function (q) { ctx.fillStyle = q[2]; ctx.beginPath(); ctx.arc(cx + q[0] * w, cy + q[1] * h, 2.4, 0, Math.PI * 2); ctx.fill(); });
  }
  // Champignon à ressort : la balle y rebondit plus fort qu'elle n'est arrivée
  function ressort(ctx, o) {
    var x = o.c[0], y = o.c[1], r = o.r;
    ctx.fillStyle = 'rgba(15,40,10,0.32)'; ctx.beginPath(); ctx.ellipse(x + 4, y + 6, r * 1.1, r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9e1c1c'; ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2); ctx.fill();
    var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#ff8a8a'); g.addColorStop(0.6, '#f03e3e'); g.addColorStop(1, '#c92a2a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    for (var k = 0; k < 5; k++) { var a = k * Math.PI * 2 / 5 - 0.6; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.17, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.arc(x, y, r * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.45, r * 0.3, r * 0.17, -0.5, 0, Math.PI * 2); ctx.fill();
  }
  // Tunnel : une butte herbue avec des fleurs, posée au-dessus du chemin (la balle passe dessous) ; bouches sombres aux deux bouts
  function tunnel(ctx, poly, rnd) {
    var b = boite({ poly: poly }), w = b[2] - b[0], h = b[3] - b[1], long = w > h, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(15,40,10,0.35)'; arrondi(ctx, b[0] + 6, b[1] + 8, w, h, 16); ctx.fill();
    // Bouches : pierres en arc à chaque bout
    var bouts = long ? [[b[0], cy, 0], [b[2], cy, Math.PI]] : [[cx, b[1], Math.PI / 2], [cx, b[3], -Math.PI / 2]];
    var demi = (long ? h : w) / 2;
    bouts.forEach(function (q) {
      ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(q[2]);
      ctx.fillStyle = '#1d2a1a'; ctx.beginPath(); ctx.ellipse(4, 0, 8, demi - 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.pierreFlanc; ctx.fillRect(4, -demi, 9, demi * 2);
      ctx.fillStyle = C.pierreDessus; ctx.fillRect(6, -demi, 7, demi * 2);
      ctx.strokeStyle = C.pierreTrait; ctx.lineWidth = 1;
      for (var k = -demi + 10; k < demi; k += 10) { ctx.beginPath(); ctx.moveTo(6, k); ctx.lineTo(13, k); ctx.stroke(); }
      ctx.restore();
    });
    var x0 = long ? b[0] + 12 : b[0], x1 = long ? b[2] - 12 : b[2], y0 = long ? b[1] : b[1] + 12, y1 = long ? b[3] : b[3] - 12;
    var g = ctx.createRadialGradient(cx - w * 0.15, cy - h * 0.2, 4, cx, cy, Math.max(w, h) * 0.6);
    g.addColorStop(0, C.butte); g.addColorStop(0.7, C.butteMoy); g.addColorStop(1, C.butteFonce);
    ctx.fillStyle = g; arrondi(ctx, x0, y0, x1 - x0, y1 - y0, 14); ctx.fill();
    ctx.strokeStyle = C.butteTrait; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.clip();
    if (C.chateau) {   // plage : une dune avec des oyats et des coquillages
      ridesSable(ctx, rnd, x0, y0, x1, y1, Math.round((x1 - x0) * (y1 - y0) / 300));
      DECOR.oyats(ctx, { c: [cx - w * 0.15, cy - h * 0.1], r: Math.min(w, h) * 0.3 }, rnd);
      DECOR.oyats(ctx, { c: [cx + w * 0.2, cy + h * 0.15], r: Math.min(w, h) * 0.22 }, rnd);
      DECOR.coquillages(ctx, { c: [cx, cy], r: Math.min(w, h) * 0.35 }, rnd);
      ctx.restore(); return;
    }
    if (C.neigeSol) {   // 5.89 : une congère, la balle passe dessous
      neigeSol(ctx, rnd, x0, y0, x1, y1, Math.round((x1 - x0) * (y1 - y0) / 40));
      ctx.restore(); return;
    }
    touffes(ctx, rnd, x0, y0, x1, y1, Math.round((x1 - x0) * (y1 - y0) / 140));
    if (C.litiere) { litiere(ctx, rnd, x0, y0, x1, y1, Math.round((x1 - x0) * (y1 - y0) / 90)); ctx.restore(); return; }
    var couleurs = ['#ffffff', '#ffe066', '#ff8fab'];
    for (var i = 0; i < 6; i++) fleur(ctx, x0 + 8 + rnd() * (x1 - x0 - 16), y0 + 8 + rnd() * (y1 - y0 - 16), 2.4, couleurs[i % 3]);
    ctx.restore();
  }
  function arrondi(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // ---------- Pièces de la 5.64 ----------
  // Tapis roulant : fond (bandes latérales et rouleaux) ; les lattes qui défilent sont dessinées à chaque image (tapisLattes)
  function tapisFond(ctx, z) {
    var b = boite(z);
    ctx.save();
    ctx.fillStyle = '#4a5059'; trace(ctx, z); ctx.fill();
    var a = Math.hypot(z.a[0], z.a[1]) || 1, ux = z.a[0] / a, uy = z.a[1] / a, vx = -uy, vy = ux, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    var demiL = Math.abs(vx) * (b[2] - b[0]) / 2 + Math.abs(vy) * (b[3] - b[1]) / 2;
    ctx.strokeStyle = '#ced4da'; ctx.lineWidth = 6;   // bandes latérales en métal
    [-1, 1].forEach(function (sg) {
      var ox = cx + vx * sg * (demiL - 3), oy = cy + vy * sg * (demiL - 3), d = 200;
      ctx.beginPath(); ctx.moveTo(ox - ux * d, oy - uy * d); ctx.lineTo(ox + ux * d, oy + uy * d); ctx.save(); trace(ctx, z); ctx.clip(); ctx.stroke(); ctx.restore();
    });
    ctx.restore();
  }
  function tapisLattes(ctx, z, t) {
    var b = boite(z), a = Math.hypot(z.a[0], z.a[1]) || 1, ux = z.a[0] / a, uy = z.a[1] / a, vx = -uy, vy = ux, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    var demiL = Math.abs(vx) * (b[2] - b[0]) / 2 + Math.abs(vy) * (b[3] - b[1]) / 2 - 8, demiH = Math.abs(ux) * (b[2] - b[0]) / 2 + Math.abs(uy) * (b[3] - b[1]) / 2;
    var pas = 16, dec = (t / 1000 * 34) % pas;
    ctx.save(); trace(ctx, z); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 5; ctx.lineCap = 'butt';
    for (var k = -demiH - pas; k <= demiH + pas; k += pas) {
      var px = cx + ux * (k + dec), py = cy + uy * (k + dec);
      ctx.beginPath(); ctx.moveTo(px - vx * demiL, py - vy * demiL); ctx.lineTo(px + vx * demiL, py + vy * demiL); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,212,59,0.85)';   // flèche du sens
    ctx.beginPath(); ctx.moveTo(cx + ux * 14, cy + uy * 14); ctx.lineTo(cx - vx * 11 - ux * 6, cy - vy * 11 - uy * 6); ctx.lineTo(cx + vx * 11 - ux * 6, cy + vy * 11 - uy * 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Volcan : couronne de pierres sombres autour du sommet
  function cratere(ctx, z) {
    var x = z.c[0], y = z.c[1], r = z.r * 0.34;
    ctx.save();
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 1.4);
    g.addColorStop(0, 'rgba(120,70,30,0.0)'); g.addColorStop(0.6, 'rgba(120,70,30,0.35)'); g.addColorStop(1, 'rgba(120,70,30,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.4, 0, Math.PI * 2); ctx.fill();
    for (var k = 0; k < 14; k++) {
      var a = k / 14 * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r, rr = 3.2 + (k % 3) * 0.9;
      ctx.fillStyle = 'rgba(20,20,10,0.3)'; ctx.beginPath(); ctx.arc(px + 1, py + 1.5, rr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = k % 2 ? '#6b5a4c' : '#857262'; ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // Ravin devant un tremplin : le vide, sombre, avec ses bords rocheux
  function ravin(ctx, q, rnd) {
    var x0 = q[0] + 6, y0 = q[1] + 6, w = q[2] - q[0] - 12, h = q[3] - q[1] - 12;
    ctx.save();
    var g = ctx.createLinearGradient(x0, y0, x0 + w * 0.3, y0 + h);
    g.addColorStop(0, C.ravin1); g.addColorStop(1, C.ravin2);
    ctx.fillStyle = g; arrondi(ctx, x0, y0, w, h, 14); ctx.fill();
    ctx.strokeStyle = C.ravinBord; ctx.lineWidth = 4; arrondi(ctx, x0, y0, w, h, 14); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;   // fissures
    for (var k = 0; k < 5; k++) {
      var px = x0 + 10 + rnd() * (w - 20), py = y0 + 10 + rnd() * (h - 20);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (rnd() - 0.5) * 22, py + 8 + rnd() * 10); ctx.stroke();
    }
    ctx.fillStyle = C.ravinPierre;   // pierres du bord
    for (k = 0; k < 10; k++) { var b = rnd() * 4 | 0, u = rnd(), ppx = b < 2 ? x0 + u * w : b === 2 ? x0 : x0 + w, ppy = b < 2 ? (b ? y0 : y0 + h) : y0 + u * h; ctx.beginPath(); ctx.arc(ppx, ppy, 2.5 + rnd() * 2.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // Tuyau souterrain : entrée (bouche ronde) et sortie (bouche avec la flèche du sens), la couleur de l'anneau relie les deux
  var COULEURS_TUYAU = ['#e8590c', '#1c7ed6', '#d6336c', '#7048e8', '#0ca678', '#f59f00'];
  function boucheTuyau(ctx, c, coul, dir) {
    var x = c[0], y = c[1];
    ctx.save();
    ctx.fillStyle = 'rgba(15,40,10,0.3)'; ctx.beginPath(); ctx.arc(x + 2.5, y + 3.5, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = coul; ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 15, Math.PI * 0.9, Math.PI * 1.6); ctx.stroke();
    var g = ctx.createRadialGradient(x - 2, y - 3, 1, x, y, 12);
    g.addColorStop(0, '#000'); g.addColorStop(1, '#2b2b2b');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 11.5, 0, Math.PI * 2); ctx.fill();
    if (dir) {
      ctx.fillStyle = coul; var ux = dir[0], uy = dir[1], ax = x + ux * 27, ay = y + uy * 27;
      ctx.beginPath(); ctx.moveTo(ax + ux * 9, ay + uy * 9); ctx.lineTo(ax - uy * 8, ay + ux * 8); ctx.lineTo(ax + uy * 8, ay - ux * 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.restore();
  }

  // Accélérateur (5.63) : tapis sombre aux chevrons jaunes, dans le sens de la poussée
  function accelerateur(ctx, z) {
    var b = boite(z), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, a = Math.hypot(z.a[0], z.a[1]) || 1, ux = z.a[0] / a, uy = z.a[1] / a, vx = -uy, vy = ux;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.save(); ctx.translate(2, 3); trace(ctx, z); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#3d4450'; trace(ctx, z); ctx.fill();
    ctx.strokeStyle = '#f1f3f5'; ctx.lineWidth = 2.5; trace(ctx, z); ctx.stroke();
    ctx.save(); trace(ctx, z); ctx.clip();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (var p = -2; p <= 2; p++) {
      var x = cx + ux * p * 20, y = cy + uy * p * 20;
      ctx.strokeStyle = p === 2 ? '#ffe066' : p >= 0 ? '#fcc419' : '#f08c00'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x - vx * 20 - ux * 10, y - vy * 20 - uy * 10); ctx.lineTo(x + ux * 6, y + uy * 6); ctx.lineTo(x + vx * 20 - ux * 10, y + vy * 20 - uy * 10); ctx.stroke();
    }
    ctx.restore(); ctx.restore();
  }
  // Tremplin (5.63) : rampe de planches qui monte vers la lèvre ; au-delà, le vide (ombre portée de la lèvre)
  function tremplin(ctx, z) {
    var a = Math.hypot(z.a[0], z.a[1]) || 1, nx = -z.a[0] / a, ny = -z.a[1] / a, la = z.levre[0], lb = z.levre[1];
    var b = boite(z), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, demi = Math.abs(nx) * (b[2] - b[0]) / 2 + Math.abs(ny) * (b[3] - b[1]) / 2;
    ctx.save();
    // Ombre de la lèvre sur le vide
    var g0 = ctx.createLinearGradient(la[0], la[1], la[0] + nx * 26, la[1] + ny * 26);
    g0.addColorStop(0, 'rgba(10,25,5,0.45)'); g0.addColorStop(1, 'rgba(10,25,5,0)');
    ctx.fillStyle = g0; ctx.beginPath(); ctx.moveTo(la[0], la[1]); ctx.lineTo(lb[0], lb[1]); ctx.lineTo(lb[0] + nx * 26, lb[1] + ny * 26); ctx.lineTo(la[0] + nx * 26, la[1] + ny * 26); ctx.closePath(); ctx.fill();
    ctx.save(); trace(ctx, z); ctx.clip();
    var g = ctx.createLinearGradient(cx - nx * demi, cy - ny * demi, cx + nx * demi, cy + ny * demi);   // bas de la rampe sombre, lèvre claire
    g.addColorStop(0, '#a0703f'); g.addColorStop(1, '#e8c48c');
    ctx.fillStyle = g; ctx.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
    ctx.strokeStyle = 'rgba(90,55,25,0.45)'; ctx.lineWidth = 1.5;   // planches en travers
    for (var k = 1; k < 8; k++) {
      var px = cx - nx * demi + nx * 2 * demi * k / 8, py = cy - ny * demi + ny * 2 * demi * k / 8;
      ctx.beginPath(); ctx.moveTo(px - ny * 200, py + nx * 200); ctx.lineTo(px + ny * 200, py - nx * 200); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';   // flèche de montée
    var fx = cx + nx * 14, fy = cy + ny * 14;
    ctx.beginPath(); ctx.moveTo(fx + nx * 16, fy + ny * 16); ctx.lineTo(fx - ny * 14 - nx * 6, fy + nx * 14 - ny * 6); ctx.lineTo(fx + ny * 14 - nx * 6, fy - nx * 14 - ny * 6); ctx.closePath(); ctx.fill();
    ctx.restore();
    // Lèvre : bande rayée
    ctx.lineCap = 'butt'; ctx.lineWidth = 6; ctx.strokeStyle = '#fff4e0';
    ctx.beginPath(); ctx.moveTo(la[0] - nx * 3, la[1] - ny * 3); ctx.lineTo(lb[0] - nx * 3, lb[1] - ny * 3); ctx.stroke();
    ctx.setLineDash([10, 10]); ctx.strokeStyle = '#e8590c';
    ctx.beginPath(); ctx.moveTo(la[0] - nx * 3, la[1] - ny * 3); ctx.lineTo(lb[0] - nx * 3, lb[1] - ny * 3); ctx.stroke();
    ctx.restore();
  }

  // ---------- 5.89 : nouveaux obstacles et matières ----------
  // Congère : bourrelet de neige mou (la balle s'y arrête presque), le long d'un chemin (muret ou bordure)
  function congere(ctx, chemin, ep) {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.translate(4, 6); chemin(); ctx.lineWidth = ep + 8; ctx.strokeStyle = 'rgba(40,70,110,0.22)'; ctx.stroke();
    ctx.translate(-4, -6); chemin(); ctx.lineWidth = ep + 6; ctx.strokeStyle = '#a9bfd8'; ctx.stroke();
    ctx.translate(-1, -2); chemin(); ctx.lineWidth = ep + 3; ctx.strokeStyle = '#dbe7f3'; ctx.stroke();
    chemin(); ctx.lineWidth = ep; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.translate(-1.5, -1.5); chemin(); ctx.lineWidth = Math.max(2, ep * 0.35); ctx.strokeStyle = 'rgba(255,255,255,1)'; ctx.setLineDash([3, 7]); ctx.stroke();
    ctx.restore();
  }
  // Bande élastique : caoutchouc rouge et blanc tendu entre deux piquets, elle renvoie la balle plus fort
  function elastique(ctx, m) {
    var a = m.a, b = m.b, ep = m.ep || 8;
    ctx.save(); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a[0] + 3, a[1] + 5); ctx.lineTo(b[0] + 3, b[1] + 5); ctx.lineWidth = ep + 2; ctx.strokeStyle = 'rgba(15,40,10,0.28)'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineWidth = ep + 2; ctx.strokeStyle = '#7a1414'; ctx.stroke();
    ctx.lineWidth = ep; ctx.strokeStyle = '#e03131'; ctx.stroke();
    ctx.lineCap = 'butt'; ctx.setLineDash([6, 6]); ctx.lineWidth = ep - 2; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(a[0], a[1] - 2); ctx.lineTo(b[0], b[1] - 2); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.stroke();
    [a, b].forEach(function (q) {
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(q[0] + 2, q[1] + 3, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#495057'; ctx.beginPath(); ctx.arc(q[0], q[1], 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#adb5bd'; ctx.beginPath(); ctx.arc(q[0] - 1.5, q[1] - 1.5, 2.6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }
  // Portillon à sens unique : planchettes basculantes entre deux poteaux, chevrons jaunes dans le sens où l'on passe
  function portillon(ctx, m) {
    var a = m.a, b = m.b, n = m.pass, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    ctx.save(); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a[0] + 3, a[1] + 5); ctx.lineTo(b[0] + 3, b[1] + 5); ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(15,40,10,0.22)'; ctx.stroke();
    // Planchettes, penchées vers le côté où elles s'ouvrent
    var nb = Math.max(3, Math.round(l / 12)), w = l / nb;
    for (var k = 0; k < nb; k++) {
      var cx = a[0] + ux * w * (k + 0.5), cy = a[1] + uy * w * (k + 0.5);
      ctx.save(); ctx.translate(cx, cy); ctx.transform(ux, uy, n[0], n[1], 0, 0);
      ctx.fillStyle = '#7a4a22'; ctx.fillRect(-w / 2 + 0.8, -2, w - 1.6, 8);
      ctx.fillStyle = k % 2 ? '#e8b56b' : '#d9a256'; ctx.fillRect(-w / 2 + 0.8, -3, w - 1.6, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-w / 2 + 1.5, -3, w - 3, 1.5);
      ctx.restore();
    }
    // Chevrons du sens de passage, de chaque côté
    ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    [-1, 1].forEach(function (sg) {
      var cx = (a[0] + b[0]) / 2 + n[0] * 13 * sg, cy = (a[1] + b[1]) / 2 + n[1] * 13 * sg;
      for (var j = -1; j <= 1; j += 2) {
        var px = cx + ux * j * l * 0.25, py = cy + uy * j * l * 0.25;
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.moveTo(px - ux * 6 - n[0] * 4 + 1, py - uy * 6 - n[1] * 4 + 1.5); ctx.lineTo(px + n[0] * 4 + 1, py + n[1] * 4 + 1.5); ctx.lineTo(px + ux * 6 - n[0] * 4 + 1, py + uy * 6 - n[1] * 4 + 1.5); ctx.stroke();
        ctx.strokeStyle = '#ffd43b'; ctx.beginPath(); ctx.moveTo(px - ux * 6 - n[0] * 4, py - uy * 6 - n[1] * 4); ctx.lineTo(px + n[0] * 4, py + n[1] * 4); ctx.lineTo(px + ux * 6 - n[0] * 4, py + uy * 6 - n[1] * 4); ctx.stroke();
      }
    });
    [a, b].forEach(function (q) {
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(q[0] + 2, q[1] + 3, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a4a22'; ctx.beginPath(); ctx.arc(q[0], q[1], 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c48d58'; ctx.beginPath(); ctx.arc(q[0] - 1, q[1] - 1, 3, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }
  // Souche (bloc de la forêt) : écorce, bois clair, cernes
  function souche(ctx, poly, b) {
    var cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, w = b[2] - b[0], h = b[3] - b[1];
    trace(ctx, { poly: poly }); ctx.lineWidth = 5; ctx.strokeStyle = '#5a3a1e'; ctx.stroke();
    ctx.save(); trace(ctx, { poly: poly }); ctx.clip();
    ctx.strokeStyle = C.blocJoint; ctx.lineWidth = 1.2;
    for (var k = 1; k < 7; k++) { var f = k / 7; ctx.beginPath(); ctx.ellipse(cx + 1, cy + 1, w * 0.5 * f, h * 0.5 * f, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(80,45,20,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + w * 0.4, cy - h * 0.15); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.beginPath(); ctx.ellipse(cx - w * 0.18, cy - h * 0.2, w * 0.12, h * 0.07, -0.4, 0, Math.PI * 2); ctx.fill();
  }
  // Bloc de glace (montagne) : translucide, reflets et fêlures
  function glacon(ctx, poly, b) {
    var w = b[2] - b[0], h = b[3] - b[1];
    ctx.save(); trace(ctx, { poly: poly }); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(b[0] + w * 0.15, b[1] + h * 0.55); ctx.lineTo(b[0] + w * 0.55, b[1] + h * 0.15); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(b[0] + w * 0.35, b[1] + h * 0.75); ctx.lineTo(b[0] + w * 0.75, b[1] + h * 0.35); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,120,170,0.45)'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(b[0] + w * 0.6, b[1] + h * 0.6); ctx.lineTo(b[0] + w * 0.8, b[1] + h * 0.7); ctx.lineTo(b[0] + w * 0.85, b[1] + h * 0.92); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b[0] + 2, b[3] - 3); ctx.lineTo(b[0] + 2, b[1] + 2); ctx.lineTo(b[2] - 3, b[1] + 2); ctx.stroke();
  }
  // Tas de feuilles mortes (le « sable » de la forêt : il freine autant)
  function tasFeuilles(ctx, z, rnd) {
    var b = boite(z), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, R = Math.max(b[2] - b[0], b[3] - b[1]) / 2;
    ctx.save();
    ctx.save(); ctx.translate(2.5, 3.5); trace(ctx, z); ctx.fillStyle = 'rgba(70,40,10,0.3)'; ctx.fill(); ctx.restore();
    var g = ctx.createRadialGradient(cx - R * 0.2, cy - R * 0.25, 2, cx, cy, R);
    g.addColorStop(0, '#e9a24a'); g.addColorStop(1, C.sable);
    trace(ctx, z); ctx.fillStyle = g; ctx.fill();
    ctx.clip();
    litiere(ctx, rnd, b[0] - 4, b[1] - 4, b[2] + 4, b[3] + 4, Math.round((b[2] - b[0] + 8) * (b[3] - b[1] + 8) / 9));
    ctx.restore();
    ctx.save(); trace(ctx, z); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(120,60,15,0.45)'; ctx.stroke(); ctx.restore();
  }
  // Neige poudreuse (le « sable » de la montagne)
  function poudreuse(ctx, z, rnd) {
    var b = boite(z), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, R = Math.max(b[2] - b[0], b[3] - b[1]) / 2;
    ctx.save();
    ctx.save(); ctx.translate(2.5, 3.5); trace(ctx, z); ctx.fillStyle = 'rgba(70,100,150,0.25)'; ctx.fill(); ctx.restore();
    var g = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.3, 2, cx, cy, R);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#f4f8fc'); g.addColorStop(1, '#d5e3f0');
    trace(ctx, z); ctx.fillStyle = g; ctx.fill(); ctx.clip();
    neigeSol(ctx, rnd, b[0], b[1], b[2], b[3], Math.round((b[2] - b[0]) * (b[3] - b[1]) / 25));
    ctx.strokeStyle = 'rgba(150,180,215,0.5)'; ctx.lineWidth = 1;   // petites vagues de neige
    for (var k = -2; k <= 2; k++) { ctx.beginPath(); ctx.ellipse(cx, cy + k * 8, R * 0.8, R * 0.3, -0.1, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    ctx.restore();
    ctx.save(); trace(ctx, z); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.stroke(); ctx.restore();
  }
  // Tourbillon : cercle de vent tournant (fond), feuilles ou flocons qui tournent (à chaque image)
  function tourbillonFond(ctx, z) {
    var x = z.c[0], y = z.c[1], r = z.r, sg = z.sens || 1;
    ctx.save();
    var g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(0.55, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineCap = 'round'; ctx.strokeStyle = C.neigeSol ? 'rgba(70,120,180,0.5)' : 'rgba(255,255,255,0.7)';
    for (var k = 0; k < 3; k++) {
      var a0 = k * Math.PI * 2 / 3, rr = r * 0.62;
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, rr, a0, a0 + sg * 1.3, sg < 0); ctx.stroke();
      var a1 = a0 + sg * 1.3, px = x + Math.cos(a1) * rr, py = y + Math.sin(a1) * rr, tx = -Math.sin(a1) * sg, ty = Math.cos(a1) * sg;
      ctx.fillStyle = C.neigeSol ? 'rgba(70,120,180,0.55)' : 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.moveTo(px + tx * 7, py + ty * 7); ctx.lineTo(px - ty * 5 - tx * 2, py + tx * 5 - ty * 2); ctx.lineTo(px + ty * 5 - tx * 2, py - tx * 5 - ty * 2); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  function tourbillonAnime(ctx, z, t) {
    var x = z.c[0], y = z.c[1], r = z.r, sg = z.sens || 1;
    ctx.save();
    for (var k = 0; k < 9; k++) {
      var f = 0.3 + (k % 4) * 0.17, a = sg * t / 1000 * (2.6 - f * 1.4) + k * 2.39, px = x + Math.cos(a) * r * f, py = y + Math.sin(a) * r * f;
      if (C.neigeSol) { ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(60,110,170,0.7)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(px, py, 2 + (k % 3) * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      else {
        ctx.fillStyle = C.litiere ? ['#d9822b', '#e3a234', '#b23a1f'][k % 3] : ['#5cb848', '#8fd36a', '#3d8a33'][k % 3];
        ctx.beginPath(); ctx.ellipse(px, py, 3.6, 1.8, a + Math.PI / 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  var ZONES = {
    pente: function (ctx, z) {
      if (z.boost) return accelerateur(ctx, z);
      if (z.saut) return tremplin(ctx, z);
      if (z.tapis) return tapisFond(ctx, z);
      var b = boite(z), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, a = Math.hypot(z.a[0], z.a[1]) || 1, ux = z.a[0] / a, uy = z.a[1] / a;
      var demi = Math.abs(ux) * (b[2] - b[0]) / 2 + Math.abs(uy) * (b[3] - b[1]) / 2;
      ctx.save(); trace(ctx, z); ctx.clip();
      var g = ctx.createLinearGradient(cx - ux * demi, cy - uy * demi, cx + ux * demi, cy + uy * demi);   // haut de la pente clair, bas plus sombre
      g.addColorStop(0, 'rgba(255,255,230,0.30)'); g.addColorStop(0.5, 'rgba(255,255,255,0.04)'); g.addColorStop(1, C.penteOmbre);
      ctx.fillStyle = g; ctx.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
      // Chevrons qui montrent la descente
      ctx.strokeStyle = 'rgba(255,255,255,0.42)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      var vx = -uy, vy = ux;   // en travers de la pente
      for (var s = -2; s <= 2; s++) for (var p = -1; p <= 1; p++) {
        var x = cx + vx * s * 30 + ux * p * 22, y = cy + vy * s * 30 + uy * p * 22;
        ctx.beginPath(); ctx.moveTo(x - vx * 6 - ux * 4, y - vy * 6 - uy * 4); ctx.lineTo(x + ux * 3, y + uy * 3); ctx.lineTo(x + vx * 6 - ux * 4, y + vy * 6 - uy * 4); ctx.stroke();
      }
      ctx.restore();
      // Arêtes du haut et du bas de la rampe
      ctx.save(); trace(ctx, z); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; trace(ctx, z); ctx.stroke();
      ctx.restore();
    },
    bosse: function (ctx, z) { relief(ctx, z, 1); if (z.volcan) cratere(ctx, z); },
    creux: function (ctx, z) { if (!z.tuyau) relief(ctx, z, -1); },
    tourbillon: function (ctx, z) { tourbillonFond(ctx, z); },
    sable: function (ctx, z, rnd) {
      if (C.feuilles) return tasFeuilles(ctx, z, rnd);
      if (C.poudreuse) return poudreuse(ctx, z, rnd);
      var b = boite(z), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, R = Math.max(b[2] - b[0], b[3] - b[1]) / 2;
      ctx.save();
      trace(ctx, z); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.stroke();
      var g = ctx.createRadialGradient(cx - R * 0.2, cy - R * 0.25, 2, cx, cy, R);
      g.addColorStop(0, '#fae6b4'); g.addColorStop(1, C.sable);
      trace(ctx, z); ctx.fillStyle = g; ctx.fill(); ctx.clip();
      var gf = new Path2D(), gc = new Path2D();
      for (var i = 0; i < (b[2] - b[0]) * (b[3] - b[1]) / 9; i++) (rnd() < 0.6 ? gf : gc).rect(b[0] + rnd() * (b[2] - b[0]), b[1] + rnd() * (b[3] - b[1]), 1, 1);
      ctx.fillStyle = rgba(C.sableFonce, 0.55); ctx.fill(gf); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill(gc);
      ctx.strokeStyle = rgba(C.sableFonce, 0.45); ctx.lineWidth = 1;   // traces de râteau
      for (var k = -3; k <= 3; k++) { ctx.beginPath(); ctx.ellipse(cx + R * 0.15, cy + k * 6, R * 0.9, R * 0.35, -0.15, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); }
      trace(ctx, z); ctx.translate(2.5, 3.5); ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(150,105,30,0.35)'; ctx.stroke();
      ctx.restore();
    },
    glace: function (ctx, z, rnd) {
      var b = boite(z);
      ctx.save();
      // 5.54 (demandé par l'utilisateur : bord trop franc) : un givre doux déborde sur le gazon, coins arrondis
      ctx.lineJoin = 'round';
      [[16, 'rgba(225,246,255,0.16)'], [10, 'rgba(232,249,255,0.28)'], [5, 'rgba(240,252,255,0.5)']].forEach(function (h) {
        trace(ctx, z); ctx.lineWidth = h[0]; ctx.strokeStyle = h[1]; ctx.stroke();
      });
      var gv = new Path2D(), pts = z.poly || [];   // éclats de givre semés le long du bord, dehors et dedans
      for (var a = 0; a < pts.length; a++) {
        var p0 = pts[a], p1 = pts[(a + 1) % pts.length], lg = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        for (var q = 0; q < lg / 5; q++) {
          var u = rnd(), d = (rnd() - 0.5) * 12, nx = -(p1[1] - p0[1]) / (lg || 1), ny = (p1[0] - p0[0]) / (lg || 1);
          gv.rect(p0[0] + (p1[0] - p0[0]) * u + nx * d, p0[1] + (p1[1] - p0[1]) * u + ny * d, 1.6, 1.6);
        }
      }
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill(gv);
      var g = ctx.createLinearGradient(b[0], b[1], b[2], b[3]);
      g.addColorStop(0, C.glaceClair); g.addColorStop(1, C.glace);
      trace(ctx, z); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = g; ctx.stroke(); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineCap = 'round';
      for (var i = 0; i < 14; i++) {
        var x = b[0] + rnd() * (b[2] - b[0]), y = b[1] + rnd() * (b[3] - b[1]), l = 6 + rnd() * 16;
        ctx.lineWidth = 1 + rnd() * 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y - l * 0.6); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(120,190,220,0.35)'; ctx.lineWidth = 0.8;
      for (i = 0; i < 6; i++) {
        var x2 = b[0] + rnd() * (b[2] - b[0]), y2 = b[1] + rnd() * (b[3] - b[1]);
        ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 + 9 * (rnd() - 0.5), y2 + 12 * rnd()); ctx.lineTo(x2 + 14 * (rnd() - 0.5), y2 + 20 * rnd()); ctx.stroke();
      }
      trace(ctx, z); ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.stroke();   // bord intérieur blanchi, sans trait dur
      trace(ctx, z); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(134,201,230,0.35)'; ctx.stroke();
      ctx.restore();
    },
    eau: function (ctx, z) { eauFond(ctx, z, C.riveEau); }
  };
  function relief(ctx, z, sens) {
    var r = typeof z.r === 'number' ? z.r : z.r[0], x = z.c[0], y = z.c[1];
    ctx.save(); trace(ctx, z); ctx.clip();
    var o = sens > 0 ? -1 : 1;   // bosse : éclairée en haut à gauche ; creux : l'inverse
    var g = ctx.createRadialGradient(x + o * r * 0.35, y + o * r * 0.35, 0, x + o * r * 0.2, y + o * r * 0.2, r * 0.95);
    g.addColorStop(0, C.reliefClair); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    var g2 = ctx.createRadialGradient(x - o * r * 0.4, y - o * r * 0.4, 0, x - o * r * 0.2, y - o * r * 0.2, r * 0.9);
    g2.addColorStop(0, C.reliefOmbre); g2.addColorStop(1, 'rgba(15,60,10,0)');
    ctx.fillStyle = g2; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.2;   // courbes de niveau
    [0.35, 0.62, 0.88].forEach(function (k) { ctx.beginPath(); ctx.arc(x, y, r * k, 0, Math.PI * 2); ctx.stroke(); });
    ctx.restore();
  }

  // ---------- Animations : eau, drapeau, balle, visée, effets ----------
  function rides(ctx, f, t, rnd0) {
    var b = boite(f), w = b[2] - b[0], h = b[3] - b[1];
    ctx.save(); trace(ctx, f); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    for (var i = 0; i < 6; i++) {
      var ph = (t / 2600 + i * 0.37) % 1, x = b[0] + ((i * 0.53 + ph * 0.25) % 1) * w, y = b[1] + ((i * 0.31 + 0.15) % 0.8 + 0.1) * h, l = 5 + (i % 3) * 3;
      ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.8;
      ctx.beginPath(); ctx.moveTo(x - l, y); ctx.quadraticCurveTo(x, y - 2.5, x + l, y); ctx.stroke();
    }
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t / 700);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(b[0] + w * 0.32, b[1] + h * 0.3, w * 0.12, h * 0.06, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drapeau(ctx, t, x, y) {
    var H = 44;
    // Ombre du mât et du drapeau sur le gazon
    ctx.save(); ctx.strokeStyle = 'rgba(15,40,10,0.25)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 1, y + 1); ctx.lineTo(x + 24, y + 13); ctx.stroke();
    ctx.fillStyle = 'rgba(15,40,10,0.2)'; ctx.beginPath(); ctx.moveTo(x + 24, y + 13); ctx.lineTo(x + 40, y + 16); ctx.lineTo(x + 19, y + 21); ctx.closePath(); ctx.fill();
    ctx.restore();
    // Mât
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#8c939b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 0.6, y); ctx.lineTo(x + 0.6, y - H); ctx.stroke();
    ctx.strokeStyle = '#f8f9fa'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 0.3, y); ctx.lineTo(x - 0.3, y - H); ctx.stroke();
    // Drapeau qui flotte
    var o = function (k) { return Math.sin(t / 260 - k * 2.2) * 2.2 * k; };
    ctx.fillStyle = C.drapeau;
    ctx.beginPath(); ctx.moveTo(x + 1, y - H + 1);
    ctx.quadraticCurveTo(x + 11, y - H + 2 + o(0.5), x + 23, y - H + 7 + o(1));
    ctx.quadraticCurveTo(x + 11, y - H + 12 + o(0.5), x + 1, y - H + 15);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.drapeauFonce;
    ctx.beginPath(); ctx.moveTo(x + 1, y - H + 9); ctx.quadraticCurveTo(x + 11, y - H + 9 + o(0.5), x + 23, y - H + 7 + o(1)); ctx.quadraticCurveTo(x + 11, y - H + 12 + o(0.5), x + 1, y - H + 15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(x + 0.3, y - H - 1, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  function balle(ctx, b, t) {
    var R = MG.R_BALLE * (b.echelle == null ? 1 : b.echelle), x = b.x, y = b.y;
    ctx.save(); ctx.globalAlpha = b.alpha == null ? 1 : b.alpha;
    if (b.attente) {   // à toi de tirer : un anneau qui respire autour de la balle
      var k = (t % 1600) / 1600;
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.75 * (1 - k)) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, R + 3 + k * 13, 0, Math.PI * 2); ctx.stroke();
    }
    var h = b.haut || 0;   // en l'air (tremplin) : l'ombre reste au sol et s'éloigne, la balle monte et grossit
    ctx.fillStyle = 'rgba(15,40,10,' + (0.32 - 0.14 * h) + ')'; ctx.beginPath(); ctx.ellipse(x + R * 0.35 + h * 9, y + R * 0.5 + h * 12, R * (1.02 - 0.2 * h), R * (0.9 - 0.18 * h), 0, 0, Math.PI * 2); ctx.fill();
    if (h) { y -= h * 18; R *= 1 + 0.45 * h; }
    var g = ctx.createRadialGradient(x - R * 0.38, y - R * 0.42, R * 0.1, x, y, R);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#f1f3f5'); g.addColorStop(1, '#bfc8d2');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(40,50,60,0.35)'; ctx.lineWidth = 0.7; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.arc(x - R * 0.4, y - R * 0.45, R * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // ---------- Pièges posés, caisses à bonus, vent (parties entre amis avec pièges) ----------
  function obstacle(ctx, o, t, trou) {
    var x = o.x, y = o.y, r = o.r || 26;
    ctx.save();
    if (o.t === 'boue') {
      ctx.fillStyle = 'rgba(60,40,15,0.25)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 3, r, r * 0.8, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a5530';
      ctx.beginPath();
      for (var k = 0; k <= 10; k++) { var a = k / 10 * Math.PI * 2, rr = r * (0.86 + 0.14 * Math.sin(a * 3 + o.x)); var px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.8; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5e3f20'; ctx.beginPath(); ctx.ellipse(x + 4, y + 3, r * 0.55, r * 0.38, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.3, r * 0.22, r * 0.09, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(140,100,55,0.9)'; [[0.5, 0.4], [-0.4, 0.45], [0.1, -0.55]].forEach(function (q) { ctx.beginPath(); ctx.arc(x + q[0] * r, y + q[1] * r * 0.8, 2.2, 0, Math.PI * 2); ctx.fill(); });
    } else if (o.t === 'glace') {
      var g = ctx.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#f5fdff'); g.addColorStop(1, '#bfe9f9');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#86c9e6'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      [[-0.5, -0.1, 0.5], [-0.1, 0.35, 0.35], [0.1, -0.45, 0.3]].forEach(function (q) { ctx.beginPath(); ctx.moveTo(x + q[0] * r, y + q[1] * r); ctx.lineTo(x + (q[0] + q[2]) * r, y + (q[1] - q[2] * 0.6) * r); ctx.stroke(); });
    } else if (o.t === 'bosse') {
      var gb = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 2, x, y, r);
      gb.addColorStop(0, '#b98a58'); gb.addColorStop(0.6, '#8d6239'); gb.addColorStop(1, 'rgba(110,75,40,0)');
      ctx.fillStyle = gb; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6e4a28';
      for (var m = 0; m < 9; m++) { var am = m * 2.4 + o.x, dm = r * (0.15 + (m % 3) * 0.2); ctx.beginPath(); ctx.arc(x + Math.cos(am) * dm, y + Math.sin(am) * dm, 2.4, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,240,210,0.45)'; ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.3, r * 0.18, 0, Math.PI * 2); ctx.fill();
    } else if (o.t === 'muret' && trou) {
      var sg = MGP.segmentMuret(o, trou);
      bordures(ctx, function () { ctx.beginPath(); ctx.moveTo(sg.a[0], sg.a[1]); ctx.lineTo(sg.b[0], sg.b[1]); }, 10, 'pierre');
      r = 30;
    }
    // À qui est ce piège : un cercle pointillé à sa couleur
    if (o.couleur) {
      ctx.strokeStyle = o.couleur; ctx.globalAlpha = o.mien ? 0.9 : 0.6; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.lineDashOffset = -t / 60;
      ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  // Pose d'un piège : zones interdites en rouge, aperçu du piège entouré de vert (bonne place) ou de rouge
  function apercuPose(ctx, p, t, trou) {
    ctx.save();
    (p.interdits || []).forEach(function (z) {
      ctx.fillStyle = 'rgba(224,49,49,0.16)'; ctx.strokeStyle = 'rgba(224,49,49,0.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(z.x, z.y, (p.r || 26) + 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    ctx.setLineDash([]);
    if (p.x != null) {
      ctx.globalAlpha = 0.8; obstacle(ctx, { t: p.t, x: p.x, y: p.y, r: p.r }, t, trou); ctx.globalAlpha = 1;
      ctx.strokeStyle = p.ok ? '#2f9e44' : '#e03131'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, (p.r || 26) + 6 + Math.sin(t / 150) * 1.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = p.ok ? '#2f9e44' : '#e03131'; ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.ok ? '✓' : '✕', p.x, p.y - (p.r || 26) - 16);
    }
    ctx.restore();
  }
  // ---------- Obstacles qui bougent (5.54) : dessinés à chaque image, à l'heure de l'horloge commune ----------
  function mobile(ctx, m, h) {
    var e = MG.etatMobile(m, h);
    ctx.save(); ctx.lineCap = 'round';
    if (m.type === 'moulin') {
      var n = m.n || 4, i, a, x, y;
      // Ombre des pales
      ctx.strokeStyle = 'rgba(15,40,10,0.28)'; ctx.lineWidth = 11;
      for (i = 0; i < n; i++) { a = e.angle + i * Math.PI * 2 / n; ctx.beginPath(); ctx.moveTo(m.c[0] + 4, m.c[1] + 6); ctx.lineTo(m.c[0] + 4 + Math.cos(a) * m.r, m.c[1] + 6 + Math.sin(a) * m.r); ctx.stroke(); }
      // Pales : un bras de bois et sa toile à croisillons
      for (i = 0; i < n; i++) {
        a = e.angle + i * Math.PI * 2 / n;
        ctx.save(); ctx.translate(m.c[0], m.c[1]); ctx.rotate(a);
        ctx.fillStyle = '#fbf3dc'; ctx.strokeStyle = '#9c6b3c'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.rect(12, -1, m.r - 14, 6.5); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(156,107,60,0.6)'; ctx.lineWidth = 0.8;
        for (x = 18; x < m.r - 2; x += 7) { ctx.beginPath(); ctx.moveTo(x, -1); ctx.lineTo(x, 5.5); ctx.stroke(); }
        ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(4, -1.5); ctx.lineTo(m.r, -1.5); ctx.stroke();
        ctx.strokeStyle = '#c98b4e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, -2.2); ctx.lineTo(m.r - 1, -2.2); ctx.stroke();
        ctx.restore();
      }
      // Moyeu
      ctx.fillStyle = 'rgba(15,40,10,0.3)'; ctx.beginPath(); ctx.arc(m.c[0] + 3, m.c[1] + 4, 10, 0, Math.PI * 2); ctx.fill();
      var g = ctx.createRadialGradient(m.c[0] - 3, m.c[1] - 3, 1, m.c[0], m.c[1], 10);
      g.addColorStop(0, '#ff8787'); g.addColorStop(1, '#c92a2a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.c[0], m.c[1], 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7a1c1c'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(m.c[0], m.c[1], 3, 0, Math.PI * 2); ctx.fill();
    } else if (m.type === 'pont') {
      // Pont-levis (5.64) : l'eau sous le pont apparaît quand il se lève ; le tablier pivote autour de sa charnière (côté sud de la pièce)
      var P = m.poly, k = 1 - 0.88 * e.leve;
      if (e.leve > 0.01) {
        ctx.globalAlpha = Math.min(1, e.leve * 1.6);
        var ge = ctx.createLinearGradient(P[0][0], P[0][1], P[2][0], P[2][1]); ge.addColorStop(0, C.eau); ge.addColorStop(1, C.eauFonce);
        ctx.fillStyle = ge; trace(ctx, { poly: P }); ctx.fill();
        ctx.globalAlpha = 1;
      }
      var tab = [P[3], P[2], [P[2][0] + (P[1][0] - P[2][0]) * k, P[2][1] + (P[1][1] - P[2][1]) * k], [P[3][0] + (P[0][0] - P[3][0]) * k, P[3][1] + (P[0][1] - P[3][1]) * k]];
      if (e.leve > 0.01) { ctx.fillStyle = 'rgba(10,30,60,' + (0.35 * e.leve) + ')'; ctx.save(); ctx.translate(5 * e.leve, 9 * e.leve); trace(ctx, { poly: tab }); ctx.fill(); ctx.restore(); }
      var gb = ctx.createLinearGradient(tab[0][0], tab[0][1], tab[3][0], tab[3][1]);
      gb.addColorStop(0, '#a87a4a'); gb.addColorStop(1, e.leve > 0.01 ? '#f0d3a2' : '#c99a62');
      ctx.fillStyle = gb; trace(ctx, { poly: tab }); ctx.fill();
      ctx.strokeStyle = 'rgba(80,45,15,0.55)'; ctx.lineWidth = 1.2;
      for (var q = 1; q < 9; q++) {   // planches en travers
        var u = q / 9, ax = tab[0][0] + (tab[3][0] - tab[0][0]) * u, ay = tab[0][1] + (tab[3][1] - tab[0][1]) * u, bx2 = tab[1][0] + (tab[2][0] - tab[1][0]) * u, by2 = tab[1][1] + (tab[2][1] - tab[1][1]) * u;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx2, by2); ctx.stroke();
      }
      ctx.strokeStyle = '#6b4320'; ctx.lineWidth = 2.5; trace(ctx, { poly: tab }); ctx.stroke();
      ctx.fillStyle = '#495057'; [P[2], P[3]].forEach(function (c) { ctx.beginPath(); ctx.arc(c[0], c[1], 4.5, 0, Math.PI * 2); ctx.fill(); });   // charnières
    } else if (m.type === 'porte') {
      var bx = m.a[0] + (m.b[0] - m.a[0]) * e.f, by = m.a[1] + (m.b[1] - m.a[1]) * e.f, L = Math.hypot(bx - m.a[0], by - m.a[1]);
      if (L > 1) {
        ctx.strokeStyle = 'rgba(15,40,10,0.28)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(m.a[0] + 4, m.a[1] + 6); ctx.lineTo(bx + 4, by + 6); ctx.stroke();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(m.a[0], m.a[1]); ctx.lineTo(bx, by); ctx.stroke();
        ctx.strokeStyle = '#e03131'; ctx.setLineDash([9, 9]); ctx.beginPath(); ctx.moveTo(m.a[0], m.a[1]); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(60,20,20,0.5)'; ctx.lineWidth = 1; ctx.lineCap = 'round';
        var px = -(by - m.a[1]) / L * 4.5, py = (bx - m.a[0]) / L * 4.5;
        ctx.beginPath(); ctx.moveTo(m.a[0] + px, m.a[1] + py); ctx.lineTo(bx + px, by + py); ctx.moveTo(m.a[0] - px, m.a[1] - py); ctx.lineTo(bx - px, by - py); ctx.stroke();
      }
      // Le poteau, avec un feu qui passe au vert quand c'est ouvert
      ctx.fillStyle = 'rgba(15,40,10,0.3)'; ctx.fillRect(m.a[0] - 6, m.a[1] - 4, 15, 15);
      ctx.fillStyle = '#495057'; ctx.fillRect(m.a[0] - 8, m.a[1] - 8, 16, 16);
      ctx.fillStyle = '#868e96'; ctx.fillRect(m.a[0] - 8, m.a[1] - 8, 16, 4);
      ctx.fillStyle = e.f < 0.05 ? '#51cf66' : e.f > 0.95 ? '#ff6b6b' : '#ffd43b';
      ctx.beginPath(); ctx.arc(m.a[0], m.a[1] + 1, 4, 0, Math.PI * 2); ctx.fill();
    } else {
      // Le rail, puis le bloc qui coulisse
      ctx.strokeStyle = 'rgba(60,70,60,0.35)'; ctx.lineWidth = 3; ctx.setLineDash([2, 5]);
      ctx.beginPath(); ctx.moveTo(m.de[0], m.de[1]); ctx.lineTo(m.a[0], m.a[1]); ctx.stroke(); ctx.setLineDash([]);
      var hx = m.l / 2, hy = m.h / 2;
      ctx.fillStyle = 'rgba(15,40,10,0.3)'; ctx.fillRect(e.x - hx + 4, e.y - hy + 6, m.l, m.h);
      ctx.fillStyle = C.pierreFlanc; ctx.fillRect(e.x - hx, e.y - hy + 3, m.l, m.h);
      var gp = ctx.createLinearGradient(e.x - hx, e.y - hy, e.x + hx, e.y + hy); gp.addColorStop(0, C.pierreClair); gp.addColorStop(1, C.pierreDessus);
      ctx.fillStyle = gp; ctx.fillRect(e.x - hx, e.y - hy, m.l, m.h);
      ctx.strokeStyle = C.pierreTrait; ctx.lineWidth = 1.2; ctx.strokeRect(e.x - hx, e.y - hy, m.l, m.h);
      ctx.fillStyle = '#ffd43b'; ctx.strokeStyle = '#7a5a00'; ctx.lineWidth = 1;
      [-1, 1].forEach(function (sg) {   // flèches du sens de la glissière
        var ux = (m.a[0] - m.de[0]), uy = (m.a[1] - m.de[1]), n2 = Math.hypot(ux, uy) || 1; ux /= n2; uy /= n2;
        var cx = e.x + sg * ux * (hx - 6), cy = e.y + sg * uy * (hx - 6);
        ctx.beginPath(); ctx.moveTo(cx + sg * ux * 4, cy + sg * uy * 4); ctx.lineTo(cx - uy * 3, cy + ux * 3); ctx.lineTo(cx + uy * 3, cy - ux * 3); ctx.closePath(); ctx.fill(); ctx.stroke();
      });
    }
    ctx.restore();
  }
  // Mes coups de pouce en attente, bien visibles : trou agrandi, champ de l'aimant ; balle de plomb sur ma balle
  function effetsTrou(ctx, e, t, trou) {
    var x = trou.trou[0], y = trou.trou[1], R = MG.R_TROU;
    ctx.save();
    if (e.aimant) {
      for (var k = 0; k < 3; k++) {
        var f = 1 - ((t / 1400 + k / 3) % 1);
        ctx.strokeStyle = 'rgba(77,171,247,' + (0.75 * (1 - f)) + ')'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, R + f * 60, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(77,171,247,0.35)'; ctx.setLineDash([3, 5]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, 70, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    if (e.grosTrou) {
      var G = R * (MGP.GROS_TROU.rTrou / MG.R_TROU);
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(x, y, G + 1.5, 0, Math.PI * 2); ctx.fill();
      var g = ctx.createRadialGradient(x + G * 0.35, y + G * 0.45, 1, x, y, G);
      g.addColorStop(0, '#3a4a33'); g.addColorStop(0.55, '#1b2a17'); g.addColorStop(1, '#0b130a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, G, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,212,59,' + (0.6 + 0.35 * Math.sin(t / 200)) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, G + 5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  function caisse(ctx, c, t) {
    var x = c.x, y = c.y + Math.sin(t / 380 + c.id) * 1.5, s = 9;
    ctx.save();
    ctx.fillStyle = 'rgba(15,40,10,0.3)'; ctx.beginPath(); ctx.ellipse(c.x + 3, c.y + 5, s * 1.2, s * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(x, y); ctx.rotate(-0.12);
    ctx.fillStyle = '#c98b3e'; ctx.strokeStyle = '#7a4a1c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.rect(-s, -s, 2 * s, 2 * s); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(122,74,28,0.6)'; ctx.beginPath(); ctx.moveTo(-s, -s / 3); ctx.lineTo(s, -s / 3); ctx.moveTo(-s, s / 3); ctx.lineTo(s, s / 3); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#7a4a1c'; ctx.lineWidth = 3; ctx.strokeText('?', 0, 1); ctx.fillText('?', 0, 1);
    ctx.restore();
  }
  // Petite girouette près de ma balle quand un coup de vent m'attend
  function vent(ctx, b, v, t) {
    var n = Math.hypot(v[0], v[1]) || 1, ux = v[0] / n, uy = v[1] / n, x = b.x - uy * 22, y = b.y + ux * 22;
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (var k = 0; k < 3; k++) {
      var d = ((t / 500 + k / 3) % 1) * 14, ox = x - ux * 10 + ux * d + (k - 1) * -uy * 6, oy = y - uy * 10 + uy * d + (k - 1) * ux * 6;
      ctx.globalAlpha = 0.9 - d / 16; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + ux * 10, oy + uy * 10); ctx.stroke();
    }
    ctx.restore();
  }
  // Balle d'un autre joueur (partie entre amis) : à sa couleur, un peu transparente, son nom au-dessus
  function balleAutre(ctx, a) {
    var R = MG.R_BALLE, x = a.x, y = a.y;
    ctx.save(); ctx.globalAlpha = a.alpha == null ? 0.88 : a.alpha;
    var h = a.haut || 0;
    ctx.fillStyle = 'rgba(15,40,10,0.28)'; ctx.beginPath(); ctx.ellipse(x + R * 0.35 + h * 9, y + R * 0.5 + h * 12, R, R * 0.88, 0, 0, Math.PI * 2); ctx.fill();
    if (h) { y -= h * 18; R *= 1 + 0.45 * h; }
    var g = ctx.createRadialGradient(x - R * 0.38, y - R * 0.42, R * 0.1, x, y, R);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, a.couleur); g.addColorStop(1, a.couleur);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.2; ctx.stroke();
    if (a.nom) {
      ctx.font = '700 9px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      var w = ctx.measureText(a.nom).width + 8;
      ctx.fillStyle = 'rgba(20,40,15,0.6)'; arrondi(ctx, x - w / 2, y - R - 15, w, 12, 6); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(a.nom, x, y - R - 4.5);
    }
    ctx.restore();
  }
  function couleurPuissance(p) { return 'hsl(' + Math.round(125 - 125 * p) + ',88%,' + (p > 0.85 ? 52 : 47) + '%)'; }
  function visee(ctx, v, s) {
    var x = v.x, y = v.y, ux = v.ux, uy = v.uy, p = v.p, col = couleurPuissance(p), R = MG.R_BALLE;
    ctx.save(); ctx.lineCap = 'round';
    // L'élastique, vers l'arrière (là où tire le doigt)
    var tire = 14 + p * 40;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - ux * (R + 2), y - uy * (R + 2)); ctx.lineTo(x - ux * (R + tire), y - uy * (R + tire)); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(x - ux * (R + tire), y - uy * (R + tire), 3.6, 0, Math.PI * 2); ctx.fill();
    // La direction : des points de plus en plus nombreux avec la force, puis une pointe (pas de flèche sous le brouillard)
    var L = 28 + p * 150, n = v.cache ? 0 : Math.floor(L / 9);
    for (var i = 1; i <= n; i++) {
      var d = R + 4 + i * 9, a = 1 - i / (n + 2);
      ctx.fillStyle = 'rgba(15,40,10,' + 0.25 * a + ')'; ctx.beginPath(); ctx.arc(x + ux * d + 1, y + uy * d + 1.5, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.6 * a) + ')'; ctx.beginPath(); ctx.arc(x + ux * d, y + uy * d, 2.1, 0, Math.PI * 2); ctx.fill();
    }
    var bx = x + ux * (R + 10 + L), by = y + uy * (R + 10 + L), px = -uy, py = ux;
    if (v.cache) { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = '700 16px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🌫️', x, y - R - 14); bx = by = NaN; }
    ctx.fillStyle = 'rgba(15,40,10,0.3)'; ctx.beginPath(); ctx.moveTo(bx + ux * 9 + 1, by + uy * 9 + 1.5); ctx.lineTo(bx + px * 7 + 1, by + py * 7 + 1.5); ctx.lineTo(bx - px * 7 + 1, by - py * 7 + 1.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(bx + ux * 9, by + uy * 9); ctx.lineTo(bx + px * 7, by + py * 7); ctx.lineTo(bx - px * 7, by - py * 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    // La jauge de force, en anneau autour de la balle
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, R + 9, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, R + 9, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  var EFFETS = {
    choc: function (ctx, e, k) {
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - k)) + ')'; ctx.lineWidth = 2 * (1 - k) + 0.5;
      ctx.beginPath(); ctx.arc(e.x, e.y, 3 + k * (6 + e.f * 10), 0, Math.PI * 2); ctx.stroke();
    },
    eau: function (ctx, e, k) {
      for (var i = 0; i < 3; i++) {
        var kk = Math.max(0, Math.min(1, k * 1.3 - i * 0.18));
        if (kk <= 0 || kk >= 1) continue;
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.85 * (1 - kk)) + ')'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(e.x, e.y, 4 + kk * 22, 3 + kk * 15, 0, 0, Math.PI * 2); ctx.stroke();
      }
      if (k < 0.5) for (var j = 0; j < 8; j++) {
        var a = j * Math.PI / 4 + 0.3, d = 4 + k * 40, h = Math.sin(k * 2 * Math.PI) * 10;
        ctx.fillStyle = 'rgba(220,245,255,' + (1 - k * 2) + ')'; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * 0.7 - h, 2, 0, Math.PI * 2); ctx.fill();
      }
    },
    sable: function (ctx, e, k) {
      for (var j = 0; j < 9; j++) {
        var a = j * 0.7 + 0.2, d = 3 + k * 16 * (0.6 + (j % 3) * 0.2);
        ctx.fillStyle = 'rgba(214,180,100,' + (0.9 * (1 - k)) + ')'; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d - Math.sin(k * Math.PI) * 6, 1.6, 0, Math.PI * 2); ctx.fill();
      }
    },
    bravo: function (ctx, e, k) {
      var couleurs = ['#ffd43b', '#ff6b6b', '#4dabf7', '#69db7c', '#f783ac', '#ffffff'];
      for (var j = 0; j < 22; j++) {
        var a = j * 2.39996, v = 30 + (j * 37 % 50), d = v * k * 1.6, chute = 60 * k * k;
        var px = e.x + Math.cos(a) * d, py = e.y + Math.sin(a) * d * 0.8 - 30 * Math.sin(k * Math.PI) + chute;
        ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(px, py); ctx.rotate(k * 9 + j);
        ctx.fillStyle = couleurs[j % couleurs.length]; ctx.fillRect(-2.5, -1.4, 5, 2.8); ctx.restore();
      }
      ctx.strokeStyle = 'rgba(255,240,150,' + (1 - k) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(e.x, e.y, 8 + k * 40, 0, Math.PI * 2); ctx.stroke();
    }
  };
  var DUREES = { choc: 260, eau: 900, sable: 450, bravo: 1400 };

  // ---------- La vue, avec sa caméra ----------
  // Échelle de base : le terrain tient en largeur (sans dépasser 1,15). La caméra (cam = { x, y, z }) donne le point du monde au centre
  // de l'écran et un zoom relatif (z < 1 : vue d'ensemble). Les calques fixes sont dessinés une fois, à l'échelle de base.
  function creer(canvas, trou) {
    appliquerTheme(trou.theme);
    var ctx = canvas.getContext('2d');
    var vue = { echelle: 1, dpr: 1, fond: null, dessus: null, L: 0, H: 0, mx: 0, my: 0, k: 1, M: 1, ox: 0, oy: 0 };
    var eaux = (trou.zones || []).filter(function (z) { return z.type === 'eau'; }).concat((trou.decor || []).filter(function (d) { return d.type === 'mare' || d.type === 'flaque'; }));
    var W = trou.taille[0], Hw = trou.taille[1], tapis = (trou.zones || []).filter(function (z) { return z.tapis; }), tourb = (trou.zones || []).filter(function (z) { return z.type === 'tourbillon'; });

    vue.taille = function (L, H) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      vue.L = L; vue.H = H; vue.dpr = dpr;
      vue.echelle = Math.min(L / W, 1.15, trou.contour ? H / Hw : 9);
      // Ce que montre l'écran à l'échelle de base, en unités du monde
      vue.largeurVue = L / vue.echelle; vue.hauteurVue = H / vue.echelle;
      vue.mx = Math.max(0, (vue.largeurVue - W) / 2) + 24; vue.my = Math.max(0, (vue.hauteurVue - Hw) / 2) + 24;
      vue.k = dpr * vue.echelle;
      canvas.width = Math.round(L * dpr); canvas.height = Math.round(H * dpr);
      canvas.style.width = L + 'px'; canvas.style.height = H + 'px';
      var rnd = hasard(graineDe(trou.id || 'trou'));
      vue.fond = calque(function (c) { dessinerFond(c, trou, rnd); });
      vue.dessus = calque(function (c) {
        (trou.decor || []).forEach(function (d) { if (!SOUS[d.type] && DECOR[d.type]) DECOR[d.type](c, d, rnd); });
        (trou.tunnels || []).forEach(function (t) { tunnel(c, t, rnd); });
      });
    };
    function calque(dessin) {
      var cv = document.createElement('canvas');
      cv.width = Math.ceil((W + 2 * vue.mx) * vue.k); cv.height = Math.ceil((Hw + 2 * vue.my) * vue.k);
      // willReadFrequently : calque dessiné par le processeur, une fois pour toutes (fiable sur téléphone, voir touffes)
      var c = cv.getContext('2d', { willReadFrequently: true }); c.setTransform(vue.k, 0, 0, vue.k, vue.mx * vue.k, vue.my * vue.k);
      dessin(c);
      return cv;
    }
    // Caméra : centre bloqué pour ne jamais montrer au-delà du terrain quand il est plus grand que l'écran
    vue.borner = function (x, y, z) {
      var demiL = vue.largeurVue / (2 * z), demiH = vue.hauteurVue / (2 * z);
      return [W <= 2 * demiL ? W / 2 : Math.max(demiL, Math.min(W - demiL, x)), Hw <= 2 * demiH ? Hw / 2 : Math.max(demiH, Math.min(Hw - demiH, y))];
    };
    // Zoom de la vue d'ensemble (1 si le trou tient déjà à l'écran)
    vue.zoomEnsemble = function () { return Math.min(1, vue.largeurVue / W, vue.hauteurVue / Hw); };
    vue.toutVisible = function () { return vue.zoomEnsemble() >= 0.999; };
    vue.versMonde = function (x, y) { return [(x - vue.ox) / vue.M, (y - vue.oy) / vue.M]; };
    vue.versEcran = function (x, y) { return [x * vue.M + vue.ox, y * vue.M + vue.oy]; };

    vue.dessiner = function (etat, t, cam) {
      if (!vue.fond) return;
      cam = cam || { x: W / 2, y: Hw / 2, z: 1 };
      var M = vue.echelle * cam.z, d = vue.dpr;
      vue.M = M; vue.ox = vue.L / 2 - cam.x * M; vue.oy = vue.H / 2 - cam.y * M;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (cam.z < 0.999) { ctx.fillStyle = C.sol; ctx.fillRect(0, 0, canvas.width, canvas.height); }
      var monde = function () { ctx.setTransform(d * M, 0, 0, d * M, d * vue.ox, d * vue.oy); };
      monde();
      ctx.drawImage(vue.fond, -vue.mx, -vue.my, vue.fond.width / vue.k, vue.fond.height / vue.k);
      eaux.forEach(function (f) { rides(ctx, f, t); });
      (etat.obstacles || []).forEach(function (o) { obstacle(ctx, o, t, trou); });
      (etat.caisses || []).forEach(function (c) { caisse(ctx, c, t); });
      if (etat.pose) apercuPose(ctx, etat.pose, t, trou);
      tapis.forEach(function (z) { tapisLattes(ctx, z, t); });
      tourb.forEach(function (z) { tourbillonAnime(ctx, z, t); });
      if (trou.mobiles && trou.mobiles.length) { var h = MG.horloge(); trou.mobiles.forEach(function (m) { mobile(ctx, m, h); }); }
      if (etat.monEffet) effetsTrou(ctx, etat.monEffet, t, trou);
      // Sillage de la balle
      (etat.sillage || []).forEach(function (p, i, l) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.28 * (i + 1) / l.length) + ')';
        ctx.beginPath(); ctx.arc(p[0], p[1], MG.R_BALLE * (0.45 + 0.4 * (i + 1) / l.length), 0, Math.PI * 2); ctx.fill();
      });
      (etat.effets || []).forEach(function (e) {
        var k = (t - e.t0) / DUREES[e.type];
        if (k >= 0 && k < 1 && e.type !== 'bravo') EFFETS[e.type](ctx, e, k);
      });
      (etat.autres || []).forEach(function (a) { balleAutre(ctx, a); });
      if (etat.balle && etat.balle.visible !== false) {
        if (etat.balle.dansTrou) {   // la balle tombe dans le trou : dessinée dans le trou, sans ombre
          ctx.save(); ctx.beginPath(); ctx.arc(trou.trou[0], trou.trou[1], MG.R_TROU, 0, Math.PI * 2); ctx.clip();
          balle(ctx, etat.balle, t); ctx.restore();
        } else balle(ctx, etat.balle, t);
      }
      if (etat.vent && etat.balle && etat.balle.visible !== false) vent(ctx, etat.balle, etat.vent, t);
      if (etat.monEffet && etat.monEffet.lourde && etat.balle) {
        ctx.save(); ctx.font = '14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🪨', etat.balle.x + 13, etat.balle.y - 12 + Math.sin(t / 250) * 1.5); ctx.restore();
      }
      if (etat.visee) visee(ctx, etat.visee);
      drapeau(ctx, t, trou.trou[0], trou.trou[1]);
      ctx.drawImage(vue.dessus, -vue.mx, -vue.my, vue.dessus.width / vue.k, vue.dessus.height / vue.k);
      (etat.effets || []).forEach(function (e) {
        var k = (t - e.t0) / DUREES[e.type];
        if (k >= 0 && k < 1 && e.type === 'bravo') EFFETS.bravo(ctx, e, k);
      });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    };
    return vue;
  }

  return { creer: creer, DUREES: DUREES, couleurPuissance: couleurPuissance };
})();
