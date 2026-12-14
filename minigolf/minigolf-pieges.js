// ================== MINI-GOLF : PIÈGES ET BONUS (parties entre amis, 5.50) ==================
// Choix de l'utilisateur (12 décembre 2026) : pièges et interactions seulement à plusieurs, au choix au lancement (« Avec pièges »).
// On gagne des bonus en finissant un trou au par ou mieux, en ramassant les caisses du parcours, et un pour tous au début de chaque trou.
// Trois familles : obstacles posés sur le trou en cours (celui qui pose ne les subit pas), maléfices lancés sur un adversaire (son prochain tir),
// coups de pouce pour soi (prochain tir). Avec les pièges, les balles se cognent et c'est l'hôte qui calcule chaque tir.
// Testable avec Node : node minigolf/minigolf-test.js

var MGP = (function () {
  var MG_ = typeof MG !== 'undefined' ? MG : require('./minigolf-moteur.js');

  // 5.56 (demandé par l'utilisateur) : plaque de glace agrandie (r 28 → 46), trop petite pour peser sur un tir
  var TYPES = {
    boue:      { nom: 'Flaque de boue', ico: '🟤', genre: 'obstacle', r: 26, aide: 'Une flaque qui freine la balle des autres.' },   // obstacles : on fait glisser la pastille sur le parcours
    glace:     { nom: 'Plaque de glace', ico: '🧊', genre: 'obstacle', r: 46, aide: 'Une plaque où la balle des autres file tout droit.' },
    muret:     { nom: 'Petit muret', ico: '🧱', genre: 'obstacle', l: 58, aide: 'Un muret en travers du chemin vers le trou.' },
    bosse:     { nom: 'Taupinière', ico: '⛰️', genre: 'obstacle', r: 30, aide: 'Une bosse qui dévie la balle des autres.' },
    vent:      { nom: 'Coup de vent', ico: '💨', genre: 'malefice', aide: 'Sur tout ce trou, les tirs de ta cible dévient avec le vent.' },
    brouillard:{ nom: 'Brouillard', ico: '🌫️', genre: 'malefice', aide: 'Sur tout ce trou, ta cible vise sans voir sa flèche.' },
    lourde:    { nom: 'Balle de plomb', ico: '🪨', genre: 'malefice', aide: 'Sur tout ce trou, les tirs de ta cible partent un tiers moins loin.' },
    grosTrou:  { nom: 'Gros trou', ico: '🕳️', genre: 'pouce', aide: 'Sur tout ce trou, le trou est bien plus grand pour toi.' },
    aimant:    { nom: 'Aimant', ico: '🧲', genre: 'pouce', aide: 'Sur tout ce trou, le trou attire ta balle de près.' },
    rejouer:   { nom: 'Retour arrière', ico: '↩️', genre: 'pouce', aide: 'Annule ton dernier tir : la balle revient, le coup ne compte pas.' }
  };
  // 5.53 : les bonus se jouent pendant la préparation du trou (choix de l'utilisateur) ; le retour arrière n'y a plus de sens, il n'est plus tiré
  var TIRAGE = ['boue', 'boue', 'glace', 'muret', 'muret', 'bosse', 'vent', 'vent', 'brouillard', 'lourde', 'grosTrou', 'aimant'];
  var RESERVE = 3;                 // bonus gardés au plus
  var LOURDE = 0.67;               // vitesse d'un tir en balle de plomb
  var VENT = 170;                  // force du vent (unités/s²) ; 5.72 : doublée (demandé par l'utilisateur : pas assez fort)
  var GROS_TROU = { rTrou: MG_.R_TROU * 1.8, vTombe: 360 };

  function tirer(alea) { return TIRAGE[Math.floor((alea || Math.random)() * TIRAGE.length)]; }
  function ventAuHasard(alea) { var a = (alea || Math.random)() * Math.PI * 2; return [Math.round(Math.cos(a) * VENT), Math.round(Math.sin(a) * VENT)]; }

  // Le muret se pose en travers de la ligne qui va vers le trou
  function segmentMuret(o, trou) {
    var dx = trou.trou[0] - o.x, dy = trou.trou[1] - o.y, d = Math.hypot(dx, dy) || 1, px = -dy / d, py = dx / d, l = TYPES.muret.l / 2;
    return { a: [o.x - px * l, o.y - py * l], b: [o.x + px * l, o.y + py * l] };
  }
  // Le trou tel que le voit une balle : les obstacles des autres (pas les siens) ajoutés au terrain
  function avecObstacles(trou, obstacles, proprio) {
    var l = (obstacles || []).filter(function (o) { return o.p !== proprio; });
    if (!l.length) return trou;
    var t = Object.assign({}, trou, { zones: (trou.zones || []).slice(), murs: (trou.murs || []).slice() });
    l.forEach(function (o) {
      if (o.t === 'boue' || o.t === 'glace') t.zones.push({ type: o.t, c: [o.x, o.y], r: TYPES[o.t].r });
      else if (o.t === 'bosse') t.zones.unshift({ type: 'bosse', c: [o.x, o.y], r: TYPES.bosse.r, a: 320 });
      else if (o.t === 'muret') { var s = segmentMuret(o, trou); t.murs.push({ a: s.a, b: s.b, ep: 10, mat: 'pierre', piege: true }); }
    });
    var ordre = { pente: 0, bosse: 0, creux: 0, sable: 1, boue: 1, glace: 2, eau: 3 };
    t.zones.sort(function (a, b) { return ordre[a.type] - ordre[b.type]; });
    return t;
  }

  // Peut-on poser cet obstacle ici ? Sur le terrain, hors de l'eau, loin du trou, du départ, des balles et des autres pièges
  function placeLibre(trou, prep, o, balles, obstacles) {
    var r = TYPES[o.t].r || TYPES.muret.l / 2;
    if (!prep.dedans(o.x, o.y)) return 'Pose-le sur le parcours.';
    for (var a = 0; a < 12; a++) {
      var an = a * Math.PI / 6, x = o.x + Math.cos(an) * (r * 0.6), y = o.y + Math.sin(an) * (r * 0.6);
      if (!prep.dedans(x, y)) return 'Trop près d\'une bordure.';
    }
    if (MG_.solEn(prep, o.x, o.y) === 'eau') return 'Pas dans l\'eau.';
    if (Math.hypot(o.x - trou.trou[0], o.y - trou.trou[1]) < r + 34) return 'Trop près du trou.';
    if (Math.hypot(o.x - trou.depart[0], o.y - trou.depart[1]) < r + 30) return 'Trop près du départ.';
    for (var i = 0; i < (balles || []).length; i++) if (Math.hypot(o.x - balles[i][0], o.y - balles[i][1]) < r + 14) return 'Trop près d\'une balle.';
    for (i = 0; i < (obstacles || []).length; i++) if (Math.hypot(o.x - obstacles[i].x, o.y - obstacles[i].y) < r + 26) return 'Trop près d\'un autre piège.';
    // 5.72 (demandé par l'utilisateur) : un muret ne doit jamais fermer complètement le passage vers le trou
    if (o.t === 'muret') {
      var debuts = [trou.depart].concat(balles || []), avant = passages(trou, obstacles, debuts), apres = passages(trou, (obstacles || []).concat([o]), debuts);
      for (i = 0; i < debuts.length; i++) if (avant[i] && !apres[i]) return 'Il fermerait le passage vers le trou.';
    }
    return '';
  }
  // Pour chaque point de départ : la balle peut-elle encore rouler jusqu'au trou ? (grille de 8 unités, place pour la balle entre les murs ;
  // les ravins des tremplins comptent comme passables ; les tuyaux et les obstacles qui bougent sont ignorés)
  var cachePassages = {};
  function passages(trou, obstacles, debuts) {
    var cle = trou.id + '|' + (obstacles || []).map(function (o) { return o.t + o.x + ',' + o.y; }).join(';') + '|' + debuts.map(function (d) { return Math.round(d[0]) + ',' + Math.round(d[1]); }).join(';');
    if (cachePassages[cle]) return cachePassages[cle];
    var t = avecObstacles(trou, (obstacles || []).filter(function (o) { return o.t === 'muret'; }), null), prep = MG_.preparer(t);
    var pas = 8, nx = Math.ceil(t.taille[0] / pas), ny = Math.ceil(t.taille[1] / pas), vu = new Uint8Array(nx * ny), R = MG_.R_BALLE + 1;
    var libre = function (x, y) {
      if ((t.ravins || []).some(function (q) { return x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3]; })) return true;
      if (!prep.dedans(x, y) || MG_.solEn(prep, x, y) === 'eau') return false;
      for (var k = 0; k < prep.segs.length; k++) {
        var s = prep.segs[k], ex = s.bx - s.ax, ey = s.by - s.ay, l2 = ex * ex + ey * ey, u = l2 ? ((x - s.ax) * ex + (y - s.ay) * ey) / l2 : 0;
        if (s.pass) continue;   // 5.89 : un portillon à sens unique se passe dans un sens
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        if (Math.hypot(x - s.ax - u * ex, y - s.ay - u * ey) < R + s.r) return false;
      }
      for (k = 0; k < prep.poteaux.length; k++) if (Math.hypot(x - prep.poteaux[k].x, y - prep.poteaux[k].y) < R + prep.poteaux[k].r) return false;
      return true;
    };
    var cellule = function (x, y) { return Math.min(ny - 1, Math.max(0, Math.floor(y / pas))) * nx + Math.min(nx - 1, Math.max(0, Math.floor(x / pas))); };
    var depart = cellule(t.trou[0], t.trou[1]), file = [depart]; vu[depart] = 1;
    for (var k = 0; k < file.length; k++) {
      var c = file[k], ci = c % nx, cj = (c - ci) / nx;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var ii = ci + d[0], jj = cj + d[1], n = jj * nx + ii;
        if (ii < 0 || jj < 0 || ii >= nx || jj >= ny || vu[n]) return;
        if (!libre((ii + 0.5) * pas, (jj + 0.5) * pas)) { vu[n] = 2; return; }
        vu[n] = 1; file.push(n);
      });
    }
    // Un départ compte comme joint si une case libre toute proche l'est (la balle peut être collée à un mur)
    var res = debuts.map(function (d) {
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) { var n = cellule(d[0] + dx * pas, d[1] + dy * pas); if (vu[n] === 1) return true; }
      return false;
    });
    var cles = Object.keys(cachePassages); if (cles.length > 200) cachePassages = {};
    cachePassages[cle] = res;
    return res;
  }

  // Deux caisses à bonus par trou, toujours aux mêmes endroits (tirés d'après l'id du trou)
  function caisses(trou, prep) {
    var g = 2166136261; for (var i = 0; i < trou.id.length; i++) { g ^= trou.id.charCodeAt(i); g = Math.imul(g, 16777619); }
    var a = g >>> 0, alea = function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    var l = [], W = trou.taille[0], H = trou.taille[1];
    // 5.89 : si l'herbe ne suffit pas (trous de la montagne, presque tout en glace), on pose aussi sur la glace
    for (var essai = 0; essai < 800 && l.length < 2; essai++) {
      var x = Math.round(30 + alea() * (W - 60)), y = Math.round(30 + alea() * (H - 60)), bon = prep.dedans(x, y);
      for (var k = 0; bon && k < 8; k++) { var an = k * Math.PI / 4; bon = prep.dedans(x + Math.cos(an) * 20, y + Math.sin(an) * 20); }
      var sol = bon && MG_.solEn(prep, x, y);
      if (!bon || (sol !== 'herbe' && !(essai >= 400 && sol === 'glace'))) continue;
      if (Math.hypot(x - trou.trou[0], y - trou.trou[1]) < 70 || Math.hypot(x - trou.depart[0], y - trou.depart[1]) < 90) continue;
      if ((trou.blocs || []).some(function (b) { return MG_.dansPoly(b, x, y); })) continue;
      if (l.some(function (c) { return Math.hypot(c.x - x, c.y - y) < 120; })) continue;
      l.push({ id: l.length, x: x, y: y });
    }
    return l;
  }
  // Caisses touchées par une balle le long de son tracé : [{ id, i }] (i = image du tracé où la balle passe dessus)
  function caissesTouchees(trace, liste) {
    var prises = [];
    (liste || []).forEach(function (c) {
      if (c.pris) return;
      for (var i = 0; i < trace.length; i += 2) if (Math.hypot(trace[i] - c.x, trace[i + 1] - c.y) < MG_.R_BALLE + 12) { prises.push({ id: c.id, i: i / 2 }); break; }
    });
    return prises;
  }

  return { TYPES: TYPES, RESERVE: RESERVE, LOURDE: LOURDE, GROS_TROU: GROS_TROU, tirer: tirer, ventAuHasard: ventAuHasard,
           segmentMuret: segmentMuret, avecObstacles: avecObstacles, placeLibre: placeLibre, passages: passages, caisses: caisses, caissesTouchees: caissesTouchees };
})();

if (typeof module !== 'undefined') module.exports = MGP;
