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
  var VENT = 85;                   // force du vent (unités/s²)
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
    return '';
  }

  // Deux caisses à bonus par trou, toujours aux mêmes endroits (tirés d'après l'id du trou)
  function caisses(trou, prep) {
    var g = 2166136261; for (var i = 0; i < trou.id.length; i++) { g ^= trou.id.charCodeAt(i); g = Math.imul(g, 16777619); }
    var a = g >>> 0, alea = function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    var l = [], W = trou.taille[0], H = trou.taille[1];
    for (var essai = 0; essai < 400 && l.length < 2; essai++) {
      var x = Math.round(30 + alea() * (W - 60)), y = Math.round(30 + alea() * (H - 60)), bon = prep.dedans(x, y);
      for (var k = 0; bon && k < 8; k++) { var an = k * Math.PI / 4; bon = prep.dedans(x + Math.cos(an) * 20, y + Math.sin(an) * 20); }
      if (!bon || MG_.solEn(prep, x, y) !== 'herbe') continue;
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
           segmentMuret: segmentMuret, avecObstacles: avecObstacles, placeLibre: placeLibre, caisses: caisses, caissesTouchees: caissesTouchees };
})();

if (typeof module !== 'undefined') module.exports = MGP;
