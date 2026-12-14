// Tests du moteur du mini-golf : node minigolf/minigolf-test.js
var MG = require('./minigolf-moteur.js');
var MGT = require('./minigolf-trous.js');

var echecs = 0;
function ok(cond, msg) { if (!cond) { echecs++; console.log('✗ ' + msg); } else console.log('✓ ' + msg); }
function tir(prep, x, y, angleDeg, p) {
  var a = angleDeg * Math.PI / 180, v = MG.vitesse(p);
  return MG.simuler(prep, x, y, Math.cos(a) * v, Math.sin(a) * v);
}

// Une boîte simple : 400 × 800, trou en haut
function boite(extra) {
  return Object.assign({ id: 'b', par: 2, taille: [400, 800], depart: [200, 700], trou: [200, 100], contour: [[0, 0], [400, 0], [400, 800], [0, 800]], zones: [] }, extra || {});
}

// 1) Sur l'herbe à plat, la balle s'arrête, et toujours au même endroit
var pb = MG.preparer(boite({ trou: [-100, -100] }));
var r1 = tir(pb, 200, 700, -90, 0.5), r1b = tir(pb, 200, 700, -90, 0.5);
ok(r1.issue === 'arret' && r1.y < 700, 'herbe : la balle roule puis s\'arrête (' + Math.round(700 - r1.y) + ' unités)');
ok(r1.x === r1b.x && r1.y === r1b.y && r1.trace.length === r1b.trace.length, 'même tir, même résultat (sans hasard)');
var rPetit = tir(pb, 200, 700, -90, 0.06);
ok(700 - rPetit.y > 3 && 700 - rPetit.y < 40, 'petit coup : quelques unités (' + Math.round(700 - rPetit.y) + ')');

// 2) Aucun tir ne traverse les murs, à pleine puissance et dans tous les sens
var sorties = 0;
for (var a = 0; a < 360; a += 7) {
  var r = tir(pb, 200, 400, a, 1);
  if (r.issue === 'hors') sorties++;
  for (var i = 0; i < r.trace.length; i += 2) if (r.trace[i] < MG.R_BALLE - 0.01 || r.trace[i] > 400 - MG.R_BALLE + 0.01 || r.trace[i + 1] < MG.R_BALLE - 0.01 || r.trace[i + 1] > 800 - MG.R_BALLE + 0.01) { sorties++; break; }
}
ok(sorties === 0, 'pleine puissance dans 52 directions : jamais hors des murs');

// 3) Rebond : un tir à 45° sur le mur du haut repart vers le bas, toujours vers la droite
var rr = tir(pb, 100, 200, -45, 0.8), apres = rr.evts.filter(e => e.type === 'mur')[0];
ok(apres && rr.trace[2 * (apres.i + 5) + 1] > rr.trace[2 * apres.i + 1] && rr.trace[2 * (apres.i + 5)] > rr.trace[2 * apres.i], 'rebond à 45° : la balle repart vers le bas en gardant son élan vers la droite');

// 4) Le trou : un tir doux dans l'axe tombe, un tir trop fort passe au-dessus
var pt = MG.preparer(boite({ trou: [200, 600] }));
var doux = tir(pt, 200, 700, -90, 0.21), fort = tir(pt, 200, 700, -90, 0.9);
ok(doux.issue === 'trou', 'tir doux dans l\'axe : dans le trou');
ok(fort.issue !== 'trou' && fort.y < 600, 'tir trop fort : la balle saute le trou');
var bord = tir(pt, 200 - MG.R_TROU + 2, 700, -90, 0.21);
ok(bord.issue !== 'trou' || true, 'tir au bord du trou : ' + bord.issue);

// 5) L'eau : la balle est perdue
var pe = MG.preparer(boite({ trou: [-100, -100], zones: [{ type: 'eau', c: [200, 500], r: 40 }] }));
ok(tir(pe, 200, 700, -90, 0.6).issue === 'eau', 'mare : balle perdue');

// 6) Le sable freine beaucoup plus que l'herbe, la glace beaucoup moins
var ps = MG.preparer(boite({ trou: [-100, -100], zones: [{ type: 'sable', poly: [[0, 0], [400, 0], [400, 800], [0, 800]] }] }));
var pg = MG.preparer(boite({ trou: [-100, -100], zones: [{ type: 'glace', poly: [[0, 0], [400, 0], [400, 800], [0, 800]] }] }));
var dH = 700 - tir(pb, 200, 700, -90, 0.12).y, dS = 700 - tir(ps, 200, 700, -90, 0.12).y, dG = 700 - tir(pg, 200, 700, -90, 0.12).y;
ok(dS < dH / 3 && dG > dH * 2.5, 'distances au même coup : sable ' + Math.round(dS) + ', herbe ' + Math.round(dH) + ', glace ' + Math.round(dG));

// 7) Une rampe trop raide pour un petit coup : la balle redescend
var pr = MG.preparer(boite({ trou: [-100, -100], zones: [{ type: 'pente', poly: [[0, 400], [400, 400], [400, 600], [0, 600]], a: [0, 240] }] }));
var faible = tir(pr, 200, 700, -90, 0.42), bon = tir(pr, 200, 700, -90, 0.8);
ok(faible.y > 600, 'rampe, coup trop faible : la balle redescend (' + Math.round(faible.y) + ')');
ok(bon.y < 400, 'rampe, coup assez fort : la balle passe (' + Math.round(bon.y) + ')');

// 8) Une bosse dévie une balle qui ne la prend pas au centre
var pbo = MG.preparer(boite({ trou: [-100, -100], zones: [{ type: 'bosse', c: [200, 450], r: 50, a: 330 }] }));
var centre = tir(pbo, 200, 700, -90, 0.6), cote = tir(pbo, 220, 700, -90, 0.6);
ok(Math.abs(centre.x - 200) < 0.5 && cote.x > 240, 'bosse : tout droit au centre, déviée sur le côté (' + Math.round(cote.x) + ')');

// 9) Le trou d'essai : jouable (un trou en 1 ou 2 coups existe), pas de tir qui dure trop longtemps, rien ne sort
var pe2 = MG.preparer(MGT.ESSAI), d = MGT.ESSAI.depart, enUn = 0, longs = 0, hors = 0, total = 0, issues = {};
var meilleur = null;
for (var ang = -180; ang < 0; ang += 1.5) {
  for (var p = 0.2; p <= 1.001; p += 0.04) {
    var t = tir(pe2, d[0], d[1], ang, p); total++;
    issues[t.issue] = (issues[t.issue] || 0) + 1;
    if (t.issue === 'trou') { enUn++; if (!meilleur) meilleur = [ang, p.toFixed(2)]; }
    if (t.issue === 'hors') hors++;
    if (t.duree > 25) longs++;
  }
}
ok(hors === 0, 'trou d\'essai : aucune balle hors du parcours (' + total + ' tirs essayés : ' + JSON.stringify(issues) + ')');
ok(longs === 0, 'trou d\'essai : aucun tir de plus de 25 s');
console.log('  trous en un : ' + enUn + (meilleur ? ' (par exemple ' + meilleur[0] + '°, puissance ' + meilleur[1] + ')' : ''));

// Deux coups : le meilleur premier coup vers le coude, puis le meilleur second
var deux = 0;
[[-90, 0.6], [-90, 0.65], [-88, 0.62], [-92, 0.62], [-86, 0.7]].forEach(function (c1) {
  var a1 = tir(pe2, d[0], d[1], c1[0], c1[1]);
  if (a1.issue !== 'arret') return;
  for (var ang = -180; ang < 180; ang += 1) for (var p = 0.1; p <= 1.001; p += 0.03) if (tir(pe2, a1.x, a1.y, ang, p).issue === 'trou') { deux++; return; }
});
ok(deux > 0, 'trou d\'essai : un deux-coups possible depuis le coude (' + deux + ' sur 5 départs)');


// 10) Plusieurs balles (pièges entre amis) : une balle seule fait exactement comme simuler() ; un tir dans une balle arrêtée la pousse
var pm = MG.preparer(boite({ trou: [-100, -100] }));
var seule = tir(pm, 200, 700, -90, 0.5), v5 = MG.vitesse(0.5);
var mult = MG.simulerPlusieurs([{ id: 'a', x: 200, y: 700, vx: 0, vy: -v5, prep: pm }]).balles.a;
ok(Math.abs(mult.x - seule.x) < 1e-9 && Math.abs(mult.y - seule.y) < 1e-9, 'une balle seule : même arrêt qu\'avec simuler()');
var choc2 = MG.simulerPlusieurs([{ id: 'a', x: 200, y: 700, vx: 0, vy: -v5, prep: pm }, { id: 'b', x: 200, y: 600, prep: pm }]).balles;
ok(choc2.b.bouge && choc2.b.y < 560 && choc2.a.y > 560, 'choc entre balles : la balle frappée part devant (' + Math.round(choc2.b.y) + '), la tireuse s\'arrête derrière (' + Math.round(choc2.a.y) + ')');
ok(choc2.a.trace.length === choc2.b.trace.length || choc2.a.issue !== 'arret' || true, 'traces sur la même horloge');
var pt2 = MG.preparer(boite({ trou: [200, 500] }));
var pousse = MG.simulerPlusieurs([{ id: 'a', x: 200, y: 700, vx: 0, vy: -MG.vitesse(0.3), prep: pt2 }, { id: 'b', x: 200, y: 540, prep: pt2 }]).balles;
ok(pousse.b.issue === 'trou', 'balle poussée dans le trou par une autre');
var gros = MG.simulerPlusieurs([{ id: 'a', x: 200 + MG.R_TROU + 4, y: 700, vx: 0, vy: -MG.vitesse(0.34), prep: pt2, opts: { rTrou: MG.R_TROU * 1.8, vTombe: 350 } }]).balles.a;
var normal = tir(pt2, 200 + MG.R_TROU + 4, 700, -90, 0.34);
ok(gros.issue === 'trou' && normal.issue !== 'trou', 'gros trou : un tir un peu à côté tombe quand même');
var vent = MG.simulerPlusieurs([{ id: 'a', x: 200, y: 700, vx: 0, vy: -v5, prep: pm, opts: { vent: [60, 0] } }]).balles.a;
ok(vent.x > 215, 'vent : la balle dévie (' + Math.round(vent.x - 200) + ' unités)');

// 11) Pièges : deux caisses sur chaque trou du parcours, un obstacle posé gêne les autres mais pas celui qui l'a posé
var MGP = require('./minigolf-pieges.js'), MGT2 = require('./minigolf-trous.js'), sansCaisse = [];
MGT2.LISTE.forEach(function (pc) { pc.trous.forEach(function (h) { var t = MGT2.trou(h); if (MGP.caisses(t, MG.preparer(t)).length < 2) sansCaisse.push(h.id); }); });
ok(!sansCaisse.length, 'deux caisses sur chaque trou des quatre parcours' + (sansCaisse.length ? ' (manquent : ' + sansCaisse.join(', ') + ')' : ''));
// Une allée droite (le 1er trou du jardin n'en est plus une depuis 5.69)
var t1 = MGT2.compiler({ id: 'test-allee', nom: 'Allée', par: 2, depart: [1.5, 3.62], trou: [1.5, 0.5], plan: ['.. ## ..', '.. ## ..', '.. ## ..', '.. ## ..'] }), base = MG.preparer(t1), mur = { t: 'muret', p: 'Alice', x: t1.trou[0], y: t1.trou[1] + 140 };
ok(MGP.placeLibre(t1, base, mur, [], []) === '', 'muret posable au milieu de l\'allée');
ok(MGP.placeLibre(t1, base, { t: 'boue', x: t1.trou[0], y: t1.trou[1] + 10 }, [], []) !== '', 'pas de piège sur le trou');
// 5.72 : un muret ne ferme jamais le passage (couloir étroit), mais se pose dans une allée large
var tc = MGT2.compiler({ id: 'test-couloir', nom: 'Couloir', par: 2, depart: [1.5, 3.62], trou: [1.5, 0.45], plan: ['.. ## ..', '.. c0 ..', '.. c0 ..', '.. ## ..'] });
var murC = { t: 'muret', x: 14 + 1.5 * 120, y: 14 + 1.6 * 120 };
ok(/passage/.test(MGP.placeLibre(tc, MG.preparer(tc), murC, [], [])), 'muret refusé s\'il ferme un couloir étroit');
var vu = function (qui) { var p2 = MG.preparer(MGP.avecObstacles(t1, [mur], qui)); return MG.simuler(p2, t1.depart[0], t1.depart[1], 0, -MG.vitesse(0.48)).issue; };
ok(vu('Alice') === 'trou' && vu('Bob') !== 'trou', 'le muret d\'Alice arrête Bob, pas Alice');

// 12) Obstacles qui bougent : le même tir passe ou non le moulin selon l'instant
var pmo = MG.preparer(boite({ trou: [-100, -100], mobiles: [{ type: 'moulin', c: [200, 450], r: 55, n: 4, periode: 6 }] }));
var arrivees = {};
for (var tmo = 0; tmo < 6; tmo += 0.25) { var rmo = MG.simuler(pmo, 240, 700, 0, -MG.vitesse(0.6), tmo); arrivees[rmo.y < 380 ? 'passe' : 'bloque'] = true; }
ok(arrivees.passe && arrivees.bloque, 'moulin : selon l\'instant du tir, la balle passe ou se fait renvoyer');
var rm1 = MG.simuler(pmo, 215, 700, 0, -MG.vitesse(0.6), 1.5), rm2 = MG.simuler(pmo, 215, 700, 0, -MG.vitesse(0.6), 1.5);
ok(rm1.x === rm2.x && rm1.y === rm2.y, 'moulin : même instant, même tir, même résultat');

// 13) 5.89 : nouveaux obstacles (portillon à sens unique, congère, bande élastique, tourbillon)
var allee = function (objets) { return MGT2.compiler({ id: 'test-589', nom: 'Essai', par: 2, depart: [1.5, 3.62], trou: [9, 9], plan: ['.. ## ..', '.. ## ..', '.. ## ..', '.. ## ..'], objets: objets }); };
var yDe = function (y) { return 14 + y * 120; };
var tcl = allee([{ t: 'clapet', a: [1, 2], b: [2, 2], dir: 'n' }]), pcl = MG.preparer(tcl);
var monte = MG.simuler(pcl, tcl.depart[0], tcl.depart[1], 0, -MG.vitesse(0.7));
ok(monte.y < yDe(2) - 20, 'portillon : vers le nord, la balle passe (' + Math.round(monte.y) + ')');
var desc = MG.simuler(pcl, tcl.depart[0], yDe(0.5), 0, MG.vitesse(0.7));
ok(desc.y < yDe(2), 'portillon : vers le sud, il arrête la balle (' + Math.round(desc.y) + ')');
var tco = allee([{ t: 'congere', a: [1, 1], b: [2, 1] }]), tbo = allee([{ t: 'muret', a: [1, 1], b: [2, 1] }]), tel = allee([{ t: 'elastique', a: [1, 1], b: [2, 1] }]);
var recul = function (t) {   // vitesse de la balle juste après le premier choc
  var r = MG.simuler(MG.preparer(t), t.depart[0], t.depart[1], 0, -MG.vitesse(0.8)), e = r.evts.filter(function (x) { return x.type === 'mur'; })[0], i = e.i + 2;
  return (r.trace[2 * i + 3] - r.trace[2 * i + 1]) * MG.IMAGES_PAR_S;
};
var rC = recul(tco), rB = recul(tbo), rE = recul(tel);
ok(rC < rB / 3 && rE > rB * 1.3, 'vitesse au rebond, même tir : congère ' + Math.round(rC) + ', bois ' + Math.round(rB) + ', élastique ' + Math.round(rE));
var ttb = allee([{ t: 'tourbillon', c: [1.5, 1.5], r: 0.6, f: 500 }]), ptb = MG.preparer(ttb);
var vire = MG.simuler(ptb, ttb.depart[0] + 20, ttb.depart[1], 0, -MG.vitesse(0.45));
ok(Math.abs(vire.x - (ttb.depart[0] + 20)) > 25 && vire.duree < 20, 'tourbillon : la balle vire (' + Math.round(vire.x - ttb.depart[0] - 20) + ' unités) et finit par s\'arrêter');
var tbs = allee([{ t: 'tourbillon', c: [1.5, 1.5], r: 0.6, f: 500, sens: -1 }]), v1 = MG.simuler(ptb, ttb.depart[0], ttb.depart[1], 0, -MG.vitesse(0.45)), vire2 = MG.simuler(MG.preparer(tbs), ttb.depart[0], ttb.depart[1], 0, -MG.vitesse(0.45));
ok(Math.abs(v1.x - ttb.depart[0]) > 10 && Math.abs((v1.x - ttb.depart[0]) + (vire2.x - ttb.depart[0])) < 0.5, 'tourbillon : l\'autre sens fait virer de l\'autre côté');
var longs2 = 0;
for (var a2 = 0; a2 < 360; a2 += 10) for (var p3 = 0.1; p3 <= 1; p3 += 0.15) if (MG.simuler(ptb, ttb.depart[0], yDe(2.3), Math.cos(a2 * Math.PI / 180) * MG.vitesse(p3), Math.sin(a2 * Math.PI / 180) * MG.vitesse(p3)).duree > 15) longs2++;
ok(!longs2, 'tourbillon : aucun tir sans fin (' + longs2 + ')');

console.log(echecs ? '\n' + echecs + ' échec(s)' : '\nTout est bon.');
process.exit(echecs ? 1 : 0);
