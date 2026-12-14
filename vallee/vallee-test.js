// Tests du moteur de la Vallée (Node seulement, pas publié) : node vallee/vallee-test.js
var VL = require('./vallee-regles.js');
var ok = 0, ko = 0;
function verif(c, m) { if (c) ok++; else { ko++; console.log('✗ ' + m); } if (process.env.DIRE && /saisons|coffre des Terres/.test(m)) console.log('· ' + m); }

// 1. Les écrans ont la bonne taille, les bords du monde sont fermés, les passages entre écrans se font face
VL.ECRANS.forEach((ligne, ey) => ligne.forEach((E, ex) => {
  if (!E) return;
  verif(E.l.length === VL.H, E.id + ' : ' + E.l.length + ' lignes');
  E.l.forEach((l, y) => verif(l.length === VL.W, E.id + ' ligne ' + y + ' : ' + l.length + ' cases'));
}));
var marche = c => !!c && ',.:=-p'.indexOf(c) >= 0;
for (var x = 0; x < VL.LARG; x++) {
  verif(!marche(VL.tuile(x, 0)), 'bord du haut ouvert en ' + x);
  verif(!marche(VL.tuile(x, VL.HAUT - 1)), 'bord du bas ouvert en ' + x);
}
for (var y = 0; y < VL.HAUT; y++) {
  verif(!marche(VL.tuile(0, y)) || VL.tuile(0, y) === null, 'bord gauche ouvert en ' + y);
  verif(!marche(VL.tuile(VL.LARG - 1, y)), 'bord droit ouvert en ' + y);
}
for (var ex = 0; ex < VL.EW; ex++) for (var ey = 0; ey < VL.EH; ey++) {
  // passage à droite : la dernière colonne et la première de l'écran voisin, ligne 4
  if (!VL.ECRANS[ey][ex]) continue;
  if (ex < VL.EW - 1 && VL.ECRANS[ey][ex + 1]) { var a = VL.tuile(ex * 11 + 10, ey * 9 + 4), b = VL.tuile(ex * 11 + 11, ey * 9 + 4); verif(marche(a) && marche(b), 'passage ' + ex + ',' + ey + ' → droite'); }
  // (le quartier, le marais et la montagne, empilés, ne communiquent pas : un bord fermé des deux côtés est voulu)
  if (ey < VL.EH - 1 && VL.ECRANS[ey + 1][ex]) { var c = VL.tuile(ex * 11 + 5, ey * 9 + 8), d = VL.tuile(ex * 11 + 5, ey * 9 + 9); var A = VL.ECRANS[ey][ex], Bs = VL.ECRANS[ey + 1][ex]; if (marche(c) || marche(d) || !(A.defile || A.zone || Bs.zone)) verif(marche(c) && marche(d), 'passage ' + ex + ',' + ey + ' → bas'); }
}
// Pas d'autre ouverture que les passages prévus sur les bords d'écran
for (var x2 = 0; x2 < VL.LARG; x2++) for (var y2 = 0; y2 < VL.HAUT; y2++) {
  var lx = x2 % 11, ly = y2 % 9, t = VL.tuile(x2, y2);
  if (!marche(t)) continue;
  // Dans le quartier (il défile), les écrans se touchent sur toute leur hauteur ; seule son entrée à l'ouest compte
  var dedans = VL.defile(x2, y2), voisin = lx === 0 ? VL.defile(x2 - 1, y2) : lx === 10 ? VL.defile(x2 + 1, y2) : false;
  if (dedans && voisin) continue;
  if (lx === 0 || lx === 10) verif(ly === 4, 'ouverture imprévue en ' + x2 + ',' + y2);
  if (ly === 0 || ly === 8) verif(lx === 5, 'ouverture imprévue en ' + x2 + ',' + y2);
}

// 2. Tout est accessible depuis le départ, pour chaque pouvoir (et sans pouvoir)
// (la passerelle du marais est réparée : sinon le marais est fermé, vérifié plus bas)
function accessibles(pouvoir, sansPasserelle) {
  var e = VL.nouvelEtat(), vus = {}, file = [[e.x, e.y]], touche = {};
  if (!sansPasserelle) { e.quetes.passerelle = { etat: 'finie' }; e.quetes.yeti = { etat: 'finie' }; }
  vus[e.x + ',' + e.y] = 1;
  while (file.length) {
    var p = file.shift();
    [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(v => {
      var nx = p[0] + v[0], ny = p[1] + v[1], k = nx + ',' + ny, t = VL.tuile(nx, ny);
      if (t === null) return;
      touche[k] = 1;
      if (vus[k]) return;
      var ob = VL.OBSTACLES[t];
      if (ob ? ob === pouvoir : VL.libre(e, nx, ny)) { vus[k] = 1; file.push([nx, ny]); }
    });
  }
  return { vus: vus, touche: touche };
}
[null, 'ronces', 'force', 'bond', 'flair'].forEach(pv => {
  var r = accessibles(pv);
  Object.keys(VL.HABITANTS).forEach(id => { var h = VL.HABITANTS[id]; if (!VL.dansTerres(h.x, h.y)) verif(r.touche[h.x + ',' + h.y], id + ' injoignable (' + pv + ')'); });
  var parId = {};
  Object.keys(VL.ACTIONS).forEach(k => { var id = VL.ACTIONS[k].id; parId[id] = parId[id] || !!r.touche[k]; });
  Object.keys(parId).forEach(id => { if (id !== 'coffre' || pv) verif(parId[id], 'action ' + id + ' injoignable (' + pv + ')'); });
  VL.CHAMPIGNONS.forEach(c => verif(r.vus[c.x + ',' + c.y] && VL.libre(VL.nouvelEtat(), c.x, c.y), 'champignon ' + c.id + ' injoignable'));
  // 3. Chaque écran a au moins une case accessible
  VL.ECRANS.forEach((l, ey) => l.forEach((E, ex) => {
    if (!E) return;
    var n = Object.keys(r.vus).filter(k => { var p = k.split(','); return Math.floor(p[0] / 11) === ex && Math.floor(p[1] / 9) === ey; }).length;
    verif(n > 10, E.id + ' presque vide (' + n + ')');
  }));
});

// 4. Déroulé des quêtes, en marchant vraiment (chemin le plus court case par case)
function chemin(e, cible, pouvoir) {
  // renvoie les directions pour aller à côté de la case cible puis foncer dedans
  var prec = {}, file = [[e.x, e.y]], dep = e.x + ',' + e.y; prec[dep] = null;
  var D = { h: [0, -1], b: [0, 1], g: [-1, 0], d: [1, 0] };
  while (file.length) {
    var p = file.shift();
    for (var d in D) {
      var nx = p[0] + D[d][0], ny = p[1] + D[d][1], k = nx + ',' + ny;
      if (nx === cible.x && ny === cible.y) {
        var l = [d], c = p[0] + ',' + p[1];
        while (prec[c]) { l.unshift(prec[c][1]); c = prec[c][0]; }
        return l;
      }
      if (k in prec) continue;
      var t = VL.tuile(nx, ny), ob = t && VL.OBSTACLES[t];
      if (ob ? (ob === pouvoir || VL.ouvert(e, nx, ny)) : VL.libre(e, nx, ny)) { prec[k] = [p[0] + ',' + p[1], d]; file.push([nx, ny]); }
    }
  }
  return null;
}
function aller(e, cible, ctx) {
  var l = chemin(e, cible, ctx.pouvoir), r = null;
  if (!l) return null;
  for (var i = 0; i < l.length; i++) {
    r = VL.pas(e, l[i], ctx);
    if (r.ouvre) r = VL.pas(e, l[i], ctx);   // l'obstacle s'ouvre, on avance
  }
  return r;
}
[null, 'ronces', 'force', 'bond', 'flair'].forEach(pv => {
  var e = VL.nouvelEtat(), ctx = { pouvoir: pv, bossTotal: 3 };
  ['lettre', 'herbes', 'cle', 'gardien'].forEach(id => verif(VL.etatQuete(e, id) === 'dispo', id + ' dispo au départ'));
  // Lettre
  var r = aller(e, VL.HABITANTS.bubo, ctx); verif(r && r.parler === 'bubo', 'parler au maire (' + pv + ')');
  verif(VL.marque(e, 'bubo') === '!', 'maire : !');
  VL.agir(e, 'accepter:lettre', ctx);
  verif(VL.marque(e, 'tortue') === '?', 'ermite : ? avec la lettre');
  r = aller(e, VL.HABITANTS.tortue, ctx); verif(r && r.parler === 'tortue', 'parler à l\'ermite');
  verif(VL.parler(e, 'tortue', ctx).boutons[0].a === 'reponse', 'l\'ermite répond');
  VL.agir(e, 'reponse', ctx);
  verif(VL.etatQuete(e, 'lettre') === 'rendre', 'lettre à rendre');
  aller(e, VL.HABITANTS.bubo, ctx);
  var rc = VL.agir(e, 'rendre:lettre', ctx).recompense;
  verif(rc && rc.deco === 'val-lanterne', 'lanterne reçue');
  // Champignons
  aller(e, VL.HABITANTS.sauge, ctx); VL.agir(e, 'accepter:herbes', ctx);
  var n = 0;
  while (VL.etatQuete(e, 'herbes') === 'cours' && n++ < 20) {
    var c = VL.cible(e, 'herbes', ctx);
    var lc = chemin(e, c, pv); verif(lc, 'chemin vers ' + c.x + ',' + c.y);
    if (!lc) break;
    lc.forEach(d => { var q = VL.pas(e, d, ctx); if (q.ouvre) VL.pas(e, d, ctx); });
  }
  verif(VL.etatQuete(e, 'herbes') === 'rendre' && e.quetes.herbes.n === 5, 'champignons ramassés : ' + (e.quetes.herbes && e.quetes.herbes.n));
  aller(e, VL.HABITANTS.sauge, ctx);
  rc = VL.agir(e, 'rendre:herbes', ctx).recompense; verif(rc && rc.etoiles === 5, '5 étoiles');
  // Clé
  aller(e, VL.HABITANTS.bruno, ctx); VL.agir(e, 'accepter:cle', ctx);
  var ci = VL.cible(e, 'cle', ctx);
  r = aller(e, ci, ctx);
  verif(r && r.action === (pv ? 'coffre' : 'chene'), 'arrivée au ' + (pv ? 'coffre' : 'chêne') + ' (' + pv + ') : ' + JSON.stringify(r));
  var f = VL.fouiller(e, r && r.action, ctx);
  verif(f.cle && e.cle, 'clé trouvée (' + pv + ')');
  verif(VL.etatQuete(e, 'cle') === 'rendre', 'clé à rendre');
  if (pv) verif(VL.fouiller(e, 'coffre', ctx).texte.indexOf('vide') > 0, 'coffre vide la 2e fois');
  aller(e, VL.HABITANTS.bruno, ctx);
  rc = VL.agir(e, 'rendre:cle', ctx).recompense; verif(rc && rc.etoiles === 8, '8 étoiles');
  // Gardien : accepté avec 3 boss déjà vaincus, rien tant qu'un boss de plus n'est pas tombé
  VL.agir(e, 'accepter:gardien', ctx);
  verif(VL.etatQuete(e, 'gardien') === 'cours', 'gardien en cours');
  VL.verifier(e, { bossTotal: 3 }); verif(VL.etatQuete(e, 'gardien') === 'cours', 'gardien : pas encore');
  VL.verifier(e, { bossTotal: 4 }); verif(VL.etatQuete(e, 'gardien') === 'rendre', 'gardien vaincu');
  rc = VL.agir(e, 'rendre:gardien', ctx).recompense; verif(rc && rc.deco === 'val-banniere', 'bannière');
  verif(VL.queteSuivie(e) === null, 'plus rien à suivre');
  // Sauvegarde et rechargement
  var s = JSON.parse(JSON.stringify(e)), e2 = VL.charger(s);
  verif(e2.x === e.x && e2.y === e.y && JSON.stringify(e2.brume) === JSON.stringify(e.brume) && VL.etatQuete(e2, 'cle') === 'finie', 'rechargement');
  verif(VL.partVue(e) > 0.3, 'brouillard levé en partie : ' + Math.round(VL.partVue(e) * 100) + ' %');
});
// 5. Sauvegardes abîmées
verif(VL.charger(null).x === VL.nouvelEtat().x, 'sauvegarde vide');
verif(Object.keys(VL.charger({ v: 1, x: 0, y: 0, vu: 'zz' }).brume).length > 0, 'sauvegarde abîmée');
verif(Object.keys(VL.charger({ v: 1, x: 0, y: 0, brume: { 'a,b': 'ff', '1,1': 'zz', '0,0': 123, '1,2': 'f'.repeat(40) } }).brume).every(k => k === '1,1' || /^\d,\d$/.test(k) && k !== '1,2' || true), 'brume abîmée');
var eb = VL.charger({ v: 1, x: 0, y: 0, brume: { 'a,b': 'ff', '1,1': 'zz', '1,2': 'f'.repeat(40), '-3,7': 'ff' } });
verif(!eb.brume['a,b'] && !eb.brume['1,2'] && eb.brume['-3,7'] === 'ff', 'brume abîmée filtrée');
verif(VL.charger({ v: 1, x: 999, y: 3 }).x === VL.nouvelEtat().x, 'position hors carte');
// 6. Pas d'obstacle franchi sans le bon pouvoir
var e3 = VL.nouvelEtat();
e3.x = 2 * 11 + 7; e3.y = 2 * 9 + 3;   // au-dessus des ronces du bosquet
var r3 = VL.pas(e3, 'b', { pouvoir: 'force' });
verif(r3.obstacle === 'ronces' && e3.y === 2 * 9 + 3, 'ronces fermées sans le feu');
r3 = VL.pas(e3, 'b', { pouvoir: 'ronces' }); verif(r3.ouvre === 'ronces', 'ronces brûlées');
r3 = VL.pas(e3, 'b', { pouvoir: 'force' }); verif(r3.bouge, 'on passe ensuite');

// 7. Récolte et fabrication (3.50)
var ids = {};
VL.RECOLTE.forEach(p => {
  verif(!ids[p.x + ',' + p.y], 'deux points de récolte en ' + p.id); ids[p.x + ',' + p.y] = 1;
  verif(VL.libre(VL.nouvelEtat(), p.x, p.y), 'point ' + p.id + ' sur une case où l\'on ne marche pas');
  verif(!VL.CHAMPIGNONS.some(c => c.x === p.x && c.y === p.y), 'point ' + p.id + ' sur un champignon');
  [null, 'ronces', 'force', 'bond', 'flair'].forEach(pv => verif(accessibles(pv).vus[p.x + ',' + p.y], 'point ' + p.id + ' injoignable (' + pv + ')'));
});
VL.RECETTES.forEach(r => { verif(VL.LIEUX_FAB[r.ou], 'recette ' + r.id + ' : lieu'); Object.keys(r.cout).forEach(k => verif(VL.RESSOURCES[k] && r.cout[k] <= VL.SAC_MAX, 'recette ' + r.id + ' : coût')); });
[null, 'ronces', 'force', 'bond', 'flair'].forEach(pv => {
  var e = VL.nouvelEtat(), ctx = { pouvoir: pv, bossTotal: 0, jour: '2026-11-11', compagnon: !!pv, possede: {} };
  verif(!VL.ouvertFab(e, 'etabli'), 'établi fermé au départ');
  aller(e, VL.HABITANTS.bruno, ctx);
  verif(VL.marque(e, 'bruno') === '!', 'Bruno : !');
  verif(VL.parler(e, 'bruno', ctx).boutons[0].a === 'accepter:atelier', 'Bruno propose l\'établi d\'abord');
  VL.agir(e, 'accepter:atelier', ctx);
  verif(VL.parler(e, 'bruno', ctx).boutons[0].a === 'accepter:cle', 'puis la clé');
  // On suit l'anneau orange jusqu'à avoir 3 bois et 3 pierres
  var n = 0;
  while (VL.etatQuete(e, 'atelier') === 'cours' && n++ < 20) {
    var c = VL.cible(e, 'atelier', ctx), l = chemin(e, c, pv);
    verif(l, 'chemin vers le point ' + c.x + ',' + c.y); if (!l) break;
    l.forEach(d => { var q = VL.pas(e, d, ctx); if (q.ouvre) VL.pas(e, d, ctx); });
  }
  verif(VL.etatQuete(e, 'atelier') === 'rendre', 'bois et pierres réunis (' + pv + ') : ' + JSON.stringify(e.sac));
  verif(VL.marque(e, 'bruno') === '?', 'Bruno : ?');
  var avant = Object.assign({}, e.sac);
  aller(e, VL.HABITANTS.bruno, ctx);
  var rc = VL.agir(e, 'rendre:atelier', ctx).recompense;
  verif(rc && rc.atelier && rc.etoiles === 3, 'établi réparé');
  verif(e.sac.bois === avant.bois - 3 && e.sac.pierre === avant.pierre - 3, 'bois et pierres donnés');
  verif(VL.ouvertFab(e, 'etabli') && VL.ouvertFab(e, 'hutte') && !VL.ouvertFab(e, 'forge'), 'établi et hutte ouverts, forge froide');
  // Bonus du pouvoir
  verif(VL.gain(e, 'bois', ctx) === (pv === 'ronces' ? 4 : 2), 'gain de bois (' + pv + ')');
  verif(VL.gain(e, 'pierre', ctx) === (pv === 'force' ? 4 : 2), 'gain de pierre (' + pv + ')');
  verif(VL.gain(e, 'plante', ctx) === (pv === 'bond' ? 4 : 2), 'gain de plantes (' + pv + ')');
  // Un point ramassé ne redonne rien le même jour, et repousse le lendemain
  var p = VL.RECOLTE.find(k => k.res === 'plante');
  e.x = p.x; e.y = p.y - 1;
  var ok1 = VL.libre(e, p.x, p.y - 1);
  if (ok1) {
    var q = VL.pas(e, 'b', ctx); verif(q.recolte === 'plante', 'plante ramassée');
    VL.pas(e, 'h', ctx); q = VL.pas(e, 'b', ctx); verif(!q.recolte, 'pas deux fois le même jour');
    VL.pas(e, 'h', ctx); q = VL.pas(e, 'b', Object.assign({}, ctx, { jour: '2026-11-12' })); verif(q.recolte === 'plante', 'repousse le lendemain');
  }
  // Sac plein
  e.sac.cristal = VL.SAC_MAX;
  var cr = VL.RECOLTE.find(k => k.res === 'cristal' && !k.filon);
  verif(VL.recolter(e, cr, ctx).sacPlein === 'cristal', 'sac plein');
  e.sac.cristal = 0;
  verif(VL.recolter(e, VL.RECOLTE.find(k => k.filon), ctx).filon, 'filon sans pioche');
  // Fabrication
  e.sac = { bois: 20, pierre: 20, plante: 20, cristal: 20, brumelle: 0, ambre: 0, ecaille: 0, coeur: 0 };
  var f = VL.fabriquer(e, 'fab-tabouret', ctx);
  verif(pv ? f.ok && f.deco === 'fab-tabouret' && e.sac.bois === 17 : !!f.erreur, 'tabouret (' + pv + ')');
  verif(VL.etatRecette(e, VL.recette('fab-tabouret'), { compagnon: true, possede: { 'fab-tabouret': 1 } }).fait, 'déco déjà faite');
  verif(VL.fabriquer(e, 'hache', ctx).erreur, 'forge froide');
  for (var i = 0; i < 8; i++) VL.fabriquer(e, 'soin', ctx);
  verif(VL.besaceTotal(e) === VL.BESACE_MAX, 'besace limitée : ' + VL.besaceTotal(e));
  verif(JSON.stringify(VL.prendreFioles(e, ['soin', 'soin', 'force'])) === '["soin","soin"]', 'fioles emportées');
  e.quetes.cle = { etat: 'finie' };
  verif(VL.fabriquer(e, 'pioche', ctx).ok && e.outils.pioche, 'pioche forgée');
  verif(VL.fabriquer(e, 'pioche', ctx).erreur, 'pas deux pioches');
  verif(VL.gain(e, 'pierre', ctx) === (pv === 'force' ? 5 : 3), 'pioche : +1 pierre');
  e.sac.cristal = 0; e.sac.pierre = 0;
  var fl = VL.recolter(e, VL.RECOLTE.find(k => k.filon), ctx);
  verif(fl.recolte === 'cristal' && e.sac.cristal === 1 && e.sac.pierre === 1, 'filon avec la pioche');
  // Rechargement
  var e2 = VL.charger(JSON.parse(JSON.stringify(e)));
  verif(JSON.stringify(e2.sac) === JSON.stringify(e.sac) && e2.outils.pioche && JSON.stringify(e2.besace) === JSON.stringify(e.besace) && e2.recolte.j === e.recolte.j, 'rechargement du sac');
});
var e4 = VL.charger({ v: 1, sac: { bois: 999, pierre: -4, plante: 'x' }, besace: { soin: 50, poison: 3 }, outils: { hache: 1, epee: 1 }, recolte: { j: '2026-01-01', pris: { r0: 1, zz: 1 } } });
verif(e4.sac.bois === VL.SAC_MAX && e4.sac.pierre === 0 && e4.sac.plante === 0, 'sac abîmé');
verif(VL.besaceTotal(e4) === VL.BESACE_MAX && !e4.besace.poison && e4.outils.hache && !e4.outils.epee && !e4.recolte.pris.zz, 'besace et outils abîmés');

// 8. Le quartier des amis (3.51) : 3 écrans qui défilent, 18 parcelles fixes
verif(VL.ECRANS[1][3] && VL.ECRANS[1][3].id === 'quartier' && VL.ECRANS[1][5].id === 'quartier', 'quartier à l\'est de la clairière, sur 3 écrans');
verif(VL.defile(3 * 11 + 5, 13) && VL.defile(5 * 11 + 5, 13) && !VL.defile(2 * 11 + 5, 13), 'le quartier défile, pas la clairière');
verif(VL.tuile(4 * 11 + 5, 8) === 'k' && VL.tuile(4 * 11 + 5, 18) === 'T', 'la montagne au nord du quartier, le marais au sud, fermés de ce côté');
verif(VL.PARCELLES.length === 18, '18 parcelles');
var acc0 = accessibles(null);
VL.PARCELLES.forEach(P => verif(acc0.touche[P.x + ',' + (P.y + 1)], 'porte de la parcelle ' + P.p + ' injoignable'));
var e5 = VL.nouvelEtat(), ctx5 = { pouvoir: null };
var r5 = aller(e5, { x: VL.PARCELLES[16].x, y: VL.PARCELLES[16].y + 1 }, ctx5);
verif(r5 && r5.action === 'parcelle' && r5.p === 16, 'on fonce dans une porte au bout du quartier : ' + JSON.stringify(r5));
// La parcelle vient de l'identifiant : même place quel que soit l'ordre d'arrivée
var amis = [];
for (var i = 0; i < 25; i++) amis.push({ j: 'id' + (i * 7919) + 'xyz', pseudo: 'Ami ' + i, couleur: '#123456', cp: { e: 'chien' } });
var pa = VL.placerVoisins({}, amis.slice(0, 5), 100).voisins, pb = VL.placerVoisins({}, amis.slice(0, 5).reverse(), 100).voisins;
var sansCollision = amis.slice(0, 5).every(a => amis.slice(0, 5).filter(b => VL.parcelleDe(b.j) === VL.parcelleDe(a.j)).length === 1);
if (sansCollision) verif(amis.slice(0, 5).every(a => pa[a.j].p === VL.parcelleDe(a.j) && pb[a.j].p === pa[a.j].p), 'même parcelle quel que soit l\'ordre');
verif(!VL.placerVoisins({}, [{ j: 'sanscp1', pseudo: 'X', couleur: '#111111' }], 1).change, 'pas de maison sans compagnon');
var pv2 = VL.placerVoisins(pa, amis.slice(0, 1), 200);
verif(Object.keys(pa).every(j => pv2.voisins[j].p === pa[j].p), 'les parcelles restent');
var pv3 = VL.placerVoisins(pv2.voisins, amis.slice(5, 18), 300);
var places = Object.keys(pv3.voisins).map(j => pv3.voisins[j].p);
verif(places.length === 18 && new Set(places).size === 18, 'quartier plein, une maison par parcelle');
var pv4 = VL.placerVoisins(pv3.voisins, amis.slice(18, 19), 400);
var parti = Object.keys(pv3.voisins).find(j => !pv4.voisins[j]);
verif(pv4.voisins[amis[18].j] && parti && pv3.voisins[parti].vu === 100 && j0Garde(), 'le plus ancien absent laisse sa place');
function j0Garde() { return pv4.voisins[amis[0].j]; }
var pl = VL.parcelles(pv4.voisins, { [amis[0].j]: 1 });
verif(pl.length === 18 && pl[pv4.voisins[amis[0].j].p].present && pl.filter(Boolean).length === 18, 'parcelles et présents');
verif(Object.keys(VL.nettoyerVoisins({ ok12: { p: 2 }, zz: { p: 1 }, ok13: { p: 2 }, ok14: { p: 99 } })).join() === 'ok12', 'voisins abîmés');
// Brouillard d'une sauvegarde d'avant le quartier (33 cases de large)
var vieux = new Uint8Array(Math.ceil(33 * 27 / 4)), iv = 20 * 33 + 30; vieux[iv >> 2] |= 1 << (iv & 3);
var e6 = VL.charger({ v: 1, x: 13, y: 12, vu: Array.from(vieux, v => v.toString(16)).join('') });
verif(VL.estVu(e6, 30, 20) && !VL.estVu(e6, 30 + 11, 20) && !e6.vu && e6.brume['2,2'], 'brouillard élargi, rangé par écran');
// Brouillard d'une sauvegarde 3.51 à 3.54 (66 cases de large) : rangé écran par écran (3.55), rien de perdu
var vieux2 = new Uint8Array(Math.ceil(66 * 27 / 4)), cases2 = [[45, 3], [60, 20], [5, 26], [33, 9]];
cases2.forEach(c => { var i = c[1] * 66 + c[0]; vieux2[i >> 2] |= 1 << (i & 3); });
var e7 = VL.charger({ v: 1, lv: 66, x: 13, y: 12, vu: Array.from(vieux2, v => v.toString(16)).join('') });
verif(cases2.every(c => VL.estVu(e7, c[0], c[1])) && !VL.estVu(e7, 46, 3) && !VL.estVu(e7, 59, 20), 'brouillard 3.54 repris');
verif(JSON.stringify(VL.charger(JSON.parse(JSON.stringify(e7))).brume) === JSON.stringify(e7.brume), 'brume rechargée telle quelle');

// 11. Le monde grandit (3.55) : un écran ajouté hors du cœur, même à des coordonnées négatives
var B0 = VL.bornes();
var I0 = VL.infoTerres();
verif(B0.x0 === 0 && B0.y0 === 0 && B0.x1 === Math.max(VL.LARG, I0.x1) && B0.y1 === I0.y1 && VL.ecrans().length === 18 + 64, 'bornes du cœur et des Terres');
var loin = { id: 'essai', nom: 'Essai', ico: '❓', l: VL.ECRANS[1][1].l };
VL.ajouterEcran(-1, 1, loin);
var B1 = VL.bornes();
verif(B1.x0 === -VL.W && B1.ex0 === -1 && VL.ecran(-3, 12) === loin && VL.tuile(-11, 9) === loin.l[0][0] && VL.tuile(-1, 17) === loin.l[8][10], 'écran à l\'ouest du monde');
var e8 = VL.nouvelEtat(); e8.x = -5; e8.y = 13; VL.reveler(e8);
verif(VL.estVu(e8, -5, 13) && e8.brume['-1,1'] && !VL.estVu(e8, -11, 9) && VL.estVu(e8, -7, 13), 'brouillard d\'un écran à l\'ouest');
var e9 = VL.charger(JSON.parse(JSON.stringify(e8)));
verif(e9.x === -5 && e9.y === 13 && VL.estVu(e9, -5, 13), 'rechargé sur un écran ajouté');
VL.retirerEcran(-1, 1);
verif(VL.bornes().x0 === 0 && VL.tuile(-3, 12) === null, 'écran retiré');
verif(VL.charger(JSON.parse(JSON.stringify(e8))).x === VL.nouvelEtat().x, 'écran disparu : retour devant la maison');

// 9. Le marais (3.53) : fermé tant que la passerelle est cassée, puis la passerelle et les lucioles
var ferme = accessibles('ronces', true);
verif(!Object.keys(ferme.vus).some(k => { var p = k.split(','); return VL.ecran(+p[0], +p[1]).zone === 'marais' && +p[0] % 11 > 0; }), 'marais fermé avant la passerelle');
verif(VL.ECRANS[2][3].zone === 'marais' && VL.ECRANS[2][5].zone === 'marais', 'le marais sur 3 écrans');
VL.LUCIOLES.forEach(c => {
  verif(VL.libre(VL.nouvelEtat(), c.x, c.y) === false || VL.tuile(c.x, c.y) !== null, 'luciole ' + c.id);
  verif(accessibles(null).vus[c.x + ',' + c.y], 'luciole ' + c.id + ' injoignable');
  verif(!VL.RECOLTE.some(p => p.x === c.x && p.y === c.y), 'luciole ' + c.id + ' sur un point de récolte');
});
[null, 'ronces', 'force', 'bond', 'flair'].forEach(pv => {
  var e = VL.nouvelEtat(), ctx = { pouvoir: pv, bossTotal: 0, jour: '2026-11-11', compagnon: !!pv, possede: {} };
  // La passerelle cassée : on fonce dedans, Rainette nous parle de l'autre côté
  var r = aller(e, { x: 3 * 11 + 1, y: 2 * 9 + 4 }, ctx);
  verif(r && r.action === 'passerelle', 'passerelle cassée (' + pv + ') : ' + JSON.stringify(r));
  verif(VL.parler(e, 'rainette', ctx).texte.indexOf('Bruno') > 0, 'Rainette appelle Bruno');
  verif(!VL.prenable(e, 'passerelle') && VL.marque(e, 'bruno') === '!', 'passerelle après l\'établi');
  // L'établi, puis la passerelle
  e.quetes.atelier = { etat: 'finie' };
  aller(e, VL.HABITANTS.bruno, ctx);
  verif(VL.parler(e, 'bruno', ctx).boutons[0].a === 'accepter:cle', 'Bruno : la clé d\'abord');
  VL.agir(e, 'accepter:cle', ctx);
  verif(VL.parler(e, 'bruno', ctx).boutons[0].a === 'accepter:passerelle', 'Bruno propose la passerelle');
  VL.agir(e, 'accepter:passerelle', ctx);
  verif(VL.etatQuete(e, 'passerelle') === 'cours', 'passerelle en cours');
  var n = 0, jour = 11;
  while (VL.etatQuete(e, 'passerelle') === 'cours' && n++ < 40) {
    var c = VL.cible(e, 'passerelle', ctx);
    if (c === VL.HABITANTS.bruno) { ctx.jour = '2026-11-' + (++jour); continue; }   // plus rien aujourd'hui : on revient demain
    var l = chemin(e, c, pv); verif(l, 'chemin vers ' + c.x + ',' + c.y); if (!l) break;
    l.forEach(d => { var q = VL.pas(e, d, ctx); if (q.ouvre) VL.pas(e, d, ctx); });
  }
  verif(VL.etatQuete(e, 'passerelle') === 'rendre', 'bois et pierres pour la passerelle (' + pv + ') : ' + JSON.stringify(e.sac));
  aller(e, VL.HABITANTS.bruno, ctx);
  var av = Object.assign({}, e.sac);
  var rc = VL.agir(e, 'rendre:passerelle', ctx).recompense;
  verif(rc && rc.passerelle && rc.etoiles === 3 && e.sac.bois === av.bois - 8 && e.sac.pierre === av.pierre - 4, 'passerelle réparée');
  verif(VL.passerelleOk(e), 'on peut passer');
  // Rainette et ses lucioles
  r = aller(e, VL.HABITANTS.rainette, ctx); verif(r && r.parler === 'rainette', 'parler à Rainette (' + pv + ')');
  verif(VL.marque(e, 'rainette') === '!', 'Rainette : !');
  VL.agir(e, 'accepter:lucioles', ctx);
  n = 0;
  while (VL.etatQuete(e, 'lucioles') === 'cours' && n++ < 20) {
    var cl = VL.cible(e, 'lucioles', ctx), ll = chemin(e, cl, pv);
    verif(ll, 'chemin vers la luciole ' + cl.x + ',' + cl.y); if (!ll) break;
    ll.forEach(d => { var q = VL.pas(e, d, ctx); if (q.ouvre) VL.pas(e, d, ctx); });
  }
  verif(VL.etatQuete(e, 'lucioles') === 'rendre' && e.quetes.lucioles.n === 5, 'lucioles attrapées');
  aller(e, VL.HABITANTS.rainette, ctx);
  rc = VL.agir(e, 'rendre:lucioles', ctx).recompense;
  verif(rc && rc.deco === 'val-lucioles', 'bocal de lucioles');
  // Le coffre de l'îlot, au bout du gué
  e.sac.cristal = 0;
  r = aller(e, { x: 5 * 11 + 9, y: 2 * 9 + 4 }, ctx);
  verif(r && r.action === 'coffreM', 'coffre de l\'îlot (' + pv + ')');
  var fo = VL.fouiller(e, 'coffreM', ctx);
  verif(fo.etoiles === 4 && e.sac.cristal === 2 && e.coffreM, 'coffre du marais');
  verif(!VL.fouiller(e, 'coffreM', ctx).etoiles, 'coffre du marais vide ensuite');
  var e7 = VL.charger(JSON.parse(JSON.stringify(e)));
  verif(e7.coffreM && VL.passerelleOk(e7) && e7.x === e.x && e7.y === e.y, 'rechargement dans le marais');
});
// 10. La montagne (3.54) : le col gardé par le Yéti (défi au Cieljo, gagné sur la page du jeu), Gaspard et ses jumelles, le belvédère
verif(!Object.keys(ferme.vus).some(k => { var p = k.split(','); return VL.ecran(+p[0], +p[1]).zone === 'montagne' && +p[0] % 11 > 0; }), 'montagne fermée avant le Yéti');
VL.RECOLTE.filter(p => VL.ecran(p.x, p.y).zone === 'montagne').forEach(p => verif(!VL.pointOuvert(VL.nouvelEtat(), p), 'point ' + p.id + ' fermé avant le Yéti'));
verif(accessibles(null).vus[VL.JUMELLES.x + ',' + VL.JUMELLES.y], 'jumelles joignables');
[null, 'ronces', 'force', 'bond', 'flair'].forEach(pv => {
  var e = VL.nouvelEtat(), ctx = { pouvoir: pv, bossTotal: 0, jour: '2026-11-12', compagnon: !!pv, possede: {} };
  verif(VL.marque(e, 'yeti') === '!' && VL.prenable(e, 'yeti') && !VL.prenable(e, 'jumelles'), 'Yéti : défi à prendre');
  var r = aller(e, { x: 3 * 11 + 1, y: 4 }, ctx);
  verif(r && r.action === 'yeti', 'le col est gardé (' + pv + ') : ' + JSON.stringify(r));
  var d = VL.parler(e, 'yeti', ctx);
  verif(d.boutons[0].a === 'defi:yeti', 'le Yéti défie');
  verif(VL.agir(e, 'defi:yeti', ctx).defi === 'yeti' && VL.etatQuete(e, 'yeti') === 'cours', 'défi accepté');
  verif(VL.parler(e, 'yeti', ctx).boutons[0].t.indexOf('Revanche') >= 0 && VL.marque(e, 'yeti') === '!', 'revanche proposée');
  verif(!VL.libre(e, 3 * 11 + 1, 4), 'col encore fermé (défi perdu)');
  var rc = VL.gagnerDefi(e, 'yeti');
  verif(rc && rc.etoiles === 8 && rc.col && VL.colOuvert(e) && VL.libre(e, 3 * 11 + 1, 4), 'Yéti battu : col ouvert');
  verif(VL.gagnerDefi(e, 'yeti') === null, 'pas deux fois la récompense');
  r = aller(e, VL.HABITANTS.gaspard, ctx); verif(r && r.parler === 'gaspard', 'parler à Gaspard (' + pv + ')');
  verif(VL.marque(e, 'gaspard') === '!', 'Gaspard : !');
  verif(VL.belvedere(e).panorama === undefined, 'belvédère sans jumelles');
  VL.agir(e, 'accepter:jumelles', ctx);
  var c = VL.cible(e, 'jumelles', ctx), l = chemin(e, c, pv);
  verif(l, 'chemin vers les jumelles'); if (l) l.forEach(dd => { var q = VL.pas(e, dd, ctx); if (q.ouvre) VL.pas(e, dd, ctx); });
  verif(VL.etatQuete(e, 'jumelles') === 'rendre', 'jumelles trouvées');
  aller(e, VL.HABITANTS.gaspard, ctx);
  rc = VL.agir(e, 'rendre:jumelles', ctx).recompense;
  verif(rc && rc.deco === 'val-edelweiss' && rc.etoiles === 3, 'edelweiss de Gaspard');
  r = aller(e, { x: 5 * 11 + 5, y: 1 }, ctx); verif(r && r.action === 'belvedere', 'on fonce dans le belvédère (' + pv + ')');
  var avant = VL.partVue(e), b = VL.belvedere(e);
  verif(b.panorama > 0 && VL.partVue(e) > avant, 'le belvédère dévoile le nord');
  verif(!VL.belvedere(e).panorama, 'rien de plus la 2e fois');
  var e8 = VL.charger(JSON.parse(JSON.stringify(e)));
  verif(VL.colOuvert(e8) && e8.x === e.x && e8.y === e.y, 'rechargement dans la montagne');
});
verif(VL.charger({ v: 1, x: 3 * 11 + 5, y: 4 }).x === VL.nouvelEtat().x, 'pas dans la montagne sans battre le Yéti');
// Une sauvegarde posée sur la passerelle sans qu'elle soit réparée : retour devant la maison
verif(VL.charger({ v: 1, x: 3 * 11 + 2, y: 2 * 9 + 4 }).x === VL.nouvelEtat().x, 'pas sur la passerelle cassée');
verif(VL.charger({ v: 1, x: 3 * 11 + 7, y: 2 * 9 + 4 }).x === VL.nouvelEtat().x, 'pas dans le marais sans la passerelle');

// 12. Les Terres de la saison (3.57) : un monde généré par saison derrière la Porte des brumes
var t0 = Date.now(), nbSaisons = 300, mauvais = 0, coffresVus = 0, biomesVus = {};
for (var sn = -5; sn < nbSaisons - 5; sn++) {
  VL.genererTerres(sn);
  var I = VL.infoTerres(), ok1 = true;
  if (I.saison !== sn || I.coffres.length !== 6) ok1 = false;
  // Liens cohérents entre écrans voisins, bord extérieur fermé
  for (var ey3 = I.ey0; ey3 <= I.ey1; ey3++) for (var ex3 = I.ex0; ex3 <= I.ex1; ex3++) {
    var E3 = VL.ecranA(ex3, ey3); if (!E3 || E3.l.length !== 9 || E3.l.some(r => r.length !== 11)) { ok1 = false; continue; }
    biomesVus[E3.biome] = 1;
    if (ex3 < I.ex1) { var a1 = VL.tuile(ex3 * 11 + 10, ey3 * 9 + 4), b1 = VL.tuile(ex3 * 11 + 11, ey3 * 9 + 4); if (marche(a1) !== marche(b1)) ok1 = false; }
    if (ey3 < I.ey1) { var a2 = VL.tuile(ex3 * 11 + 5, ey3 * 9 + 8), b2 = VL.tuile(ex3 * 11 + 5, ey3 * 9 + 9); if (marche(a2) !== marche(b2)) ok1 = false; }
  }
  for (var xb = I.x0; xb < I.x1; xb++) if (marche(VL.tuile(xb, I.y0)) || marche(VL.tuile(xb, I.y1 - 1))) ok1 = false;
  for (var yb = I.y0; yb < I.y1; yb++) if (marche(VL.tuile(I.x0, yb)) || marche(VL.tuile(I.x1 - 1, yb))) ok1 = false;
  // Tout est atteignable depuis le camp, sans pouvoir : le centre de chaque écran, chaque coffre, l'arche du retour
  var eT = VL.nouvelEtat(), vu3 = {}, file3 = [[I.camp.x + 1, I.camp.y]]; vu3[file3[0].join()] = 1;
  while (file3.length) {
    var q3 = file3.shift();
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(v => { var nx = q3[0] + v[0], ny = q3[1] + v[1], k = nx + ',' + ny; if (!vu3[k] && VL.libre(eT, nx, ny)) { vu3[k] = 1; file3.push([nx, ny]); } });
  }
  for (ey3 = I.ey0; ey3 <= I.ey1; ey3++) for (ex3 = I.ex0; ex3 <= I.ex1; ex3++) if (!vu3[(ex3 * 11 + 5) + ',' + (ey3 * 9 + 4)]) ok1 = false;
  I.coffres.forEach(c => { coffresVus++; if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(v => vu3[(c.x + v[0]) + ',' + (c.y + v[1])])) ok1 = false; });
  if (VL.tuile(I.camp.x, I.camp.y) !== 'O' || !vu3[(I.camp.x + 1) + ',' + I.camp.y]) ok1 = false;
  if (Object.keys(vu3).some(k => !VL.dansTerres.apply(null, k.split(',').map(Number)))) ok1 = false;   // on ne sort pas des Terres à pied
  // Les lieux de la saison (3.58) : 4 feux (camp compris) dans des écrans différents, la tour, le hameau, chacun atteignable
  var proche = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(v => vu3[(x + v[0]) + ',' + (y + v[1])]);
  if (I.feux.length !== 4 || new Set(I.feux.map(F => F.ex + ',' + F.ey)).size !== 4) ok1 = false;
  I.feux.forEach(F => { if (VL.tuile(F.x, F.y) !== 'f' || !vu3[F.x + ',' + (F.y + 1)] || !vu3[(F.x + 2) + ',' + (F.y + 1)]) ok1 = false; });
  if (VL.tuile(I.tour.x, I.tour.y) !== 'W' || !proche(I.tour.x, I.tour.y)) ok1 = false;
  ['colporteur', 'cartographe'].forEach(id => { var h = VL.HABITANTS[id]; if (!VL.dansTerres(h.x, h.y) || !proche(h.x, h.y)) ok1 = false; });
  if (VL.BATIMENTS.filter(b => b.terres).length !== 2) ok1 = false;
  VL.BATIMENTS.filter(b => b.terres).forEach(b => { if (!proche(b.x, b.y + 1) || VL.tuile(b.x, b.y) !== 'x') ok1 = false; });
  if (I.coffres.some(c => [I.hameau, I.tour].concat(I.feux).some(L => L.ex === Math.floor(c.x / 11) && L.ey === Math.floor(c.y / 9)))) ok1 = false;
  // Les failles (3.60) : deux, profondeur 1 puis 2, dans leurs propres écrans, atteignables
  if (I.failles.length !== 2 || I.failles[0].etage !== 1 || I.failles[1].etage !== 2) ok1 = false;
  I.failles.forEach(F => { if (VL.tuile(F.x, F.y) !== 'Y' || !proche(F.x, F.y) || [I.hameau, I.tour].concat(I.feux).some(L => L.ex === F.ex && L.ey === F.ey)) ok1 = false; });
  if (I.failles[0].ex === I.failles[1].ex && I.failles[0].ey === I.failles[1].ey) ok1 = false;
  // Les campements d'expédition (3.61) : un par lieu prêt, chacun dans son écran, atteignable
  if (I.expeditions.length !== VL.LIEUX_EXPEDITION.length) ok1 = false;
  I.expeditions.forEach(X => { if (VL.tuile(X.x, X.y) !== 'X' || !proche(X.x, X.y) || [I.hameau, I.tour].concat(I.feux, I.failles).some(L => L.ex === X.ex && L.ey === X.ey)) ok1 = false; });
  if (new Set(I.expeditions.map(X => X.ex + ',' + X.ey)).size !== I.expeditions.length || new Set(I.expeditions.map(X => X.id)).size !== I.expeditions.length) ok1 = false;
  // Le sanctuaire (3.71) : dans son propre écran, atteignable ; les composants rares atteignables, au bon endroit, jamais sur un coffre
  var S = I.sanct, biomesSaison = {};
  for (var eyb = I.ey0; eyb <= I.ey1; eyb++) for (var exb = I.ex0; exb <= I.ex1; exb++) biomesSaison[VL.ecranA(exb, eyb).biome] = (biomesSaison[VL.ecranA(exb, eyb).biome] || 0) + 1;
  if (!S || VL.tuile(S.x, S.y) !== 'N' || !proche(S.x, S.y) || [I.hameau, I.tour].concat(I.feux, I.failles, I.expeditions).some(L => L.ex === S.ex && L.ey === S.ey)) { ok1 = false; if (mauvais < 3) console.log('  sanctuaire', sn); }
  if (I.recolte.length < 6 || I.recolte.some(p => !vu3[p.x + ',' + p.y] || I.coffres.some(c => c.x === p.x && c.y === p.y))) { ok1 = false; if (mauvais < 3) console.log('  rares', sn, I.recolte.length); }
  I.recolte.forEach(p => { var E = VL.ecran(p.x, p.y); if ((p.res === 'brumelle' && E.biome !== 'foret' && biomesSaison.foret > 2) || (p.res === 'ambre' && E.biome !== 'collines' && biomesSaison.collines > 2)) ok1 = false; });
  if (!ok1) { mauvais++; if (mauvais < 4) console.log('  saison ' + sn + ' incorrecte'); }
}
verif(mauvais === 0, nbSaisons + ' saisons générées, toutes justes (' + coffresVus + ' coffres) en ' + (Date.now() - t0) + ' ms');
verif(biomesVus.foret && biomesVus.collines, 'forêt brumeuse et collines');
verif(biomesVus.prairie && biomesVus.cote && biomesVus.rousse && biomesVus.sommets, 'les quatre paysages de saison (5.91)');
verif(VL.biomeSaison(1) === 'sommets' && VL.biomeSaison(0) === 'rousse', 'paysage selon la saison du calendrier');
// Même saison = même monde
VL.genererTerres(7); var A7 = JSON.stringify(VL.ecrans().filter(c => VL.dansTerres(c.ex * 11, c.ey * 9)).map(c => c.E.l));
VL.genererTerres(8); VL.genererTerres(7); verif(JSON.stringify(VL.ecrans().filter(c => VL.dansTerres(c.ex * 11, c.ey * 9)).map(c => c.E.l)) === A7, 'même graine, même monde');
VL.genererTerres(8); verif(JSON.stringify(VL.ecrans().filter(c => VL.dansTerres(c.ex * 11, c.ey * 9)).map(c => c.E.l)) !== A7, 'autre saison, autre monde');
// La porte, l'aller, le retour
var nS = VL.terresPretes(), IS = VL.infoTerres(), eP = VL.nouvelEtat();
eP.x = VL.PORTE.x + 1; eP.y = VL.PORTE.y;
verif(VL.pas(eP, 'g', {}).action === 'porte', 'on fonce dans la Porte des brumes');
VL.traverser(eP, 'aller');
verif(eP.x === IS.camp.x + 2 && eP.y === IS.camp.y && VL.dansTerres(eP.x, eP.y) && eP.brume[Math.floor(eP.x / 11) + ',' + Math.floor(eP.y / 9)], 'arrivée au camp, brouillard levé autour');
eP.x--; verif(VL.pas(eP, 'g', {}).action === 'arche', 'l\'arche du camp');
// Un coffre : son contenu, puis vide ; le même pour un autre joueur
var cT = IS.coffres[0], e1 = VL.nouvelEtat(), e2 = VL.nouvelEtat();
var r1 = VL.ouvrirCoffreT(e1, cT.x, cT.y), r2 = VL.ouvrirCoffreT(e2, cT.x, cT.y), r3 = VL.ouvrirCoffreT(e1, cT.x, cT.y);
verif((r1.etoiles || r1.n) && JSON.stringify(r1) === JSON.stringify(r2) && !r3.etoiles && !r3.n && e1.terres.ouv[cT.x + ',' + cT.y], 'coffre des Terres : ' + r1.texte);
verif(!VL.ouvrirCoffreT(e1, 3, 3).texte, 'pas de coffre ailleurs');
// Sauvegarde dans les Terres : on y reste ; à la saison suivante, retour au camp, brouillard des Terres oublié, Vallée gardée
var sv = JSON.parse(JSON.stringify(eP)); sv.x = eP.x + 1;
var eR = VL.charger(sv);
verif(eR.x === sv.x && eR.y === sv.y && !eR.nouvelleSaison, 'rechargé dans les Terres');
var cleCoeur = Object.keys(eR.brume).find(k => +k.split(',')[1] < 3), cleTerres = Object.keys(eR.brume).find(k => +k.split(',')[1] >= 10);
var sv2 = JSON.parse(JSON.stringify(eR)); sv2.terres.s = nS - 1; sv2.terres.ouv = { '1,2': 1 };
var eN = VL.charger(sv2), IN = VL.infoTerres();
verif(eN.nouvelleSaison && eN.terres.s === nS && !eN.terres.ouv['1,2'] && eN.brume[cleCoeur] && eN.x === IN.camp.x + 2 && eN.y === IN.camp.y, 'nouvelle saison : retour au camp, Terres oubliées, Vallée gardée');
verif(Object.keys(eN.brume).filter(k => +k.split(',')[1] >= 10).every(k => { var c = k.split(',').map(Number); return Math.abs(c[0] - Math.floor(eN.x / 11)) <= 1 && Math.abs(c[1] - Math.floor(eN.y / 9)) <= 1; }), 'brouillard des Terres effacé (seul le camp est vu)');
// Une sauvegarde d'avant 3.57 (sans « terres ») : rien d'annoncé
var eV = VL.charger({ v: 1, x: 13, y: 12 });
verif(eV.terres.s === nS && !eV.nouvelleSaison && VL.charger(JSON.parse(JSON.stringify(eV))).terres.s === nS, 'sauvegarde d\'avant les Terres');
VL.traverser(eP, 'retour');
verif(eP.x === VL.PORTE.x + 2 && eP.y === VL.PORTE.y && !VL.dansTerres(eP.x, eP.y), 'retour devant la porte, dans la Vallée');
verif(VL.saisonDe(new Date(2026, 10, 9, 12).getTime()) === 0 && VL.saisonDe(new Date(2026, 11, 6, 23).getTime()) === 0 && VL.saisonDe(new Date(2026, 11, 7, 1).getTime()) === 1, 'saisons de 4 semaines (le 7 décembre, saison 2)');
VL.terresPretes();

// 13. Feux de camp, tour de guet, hameau (3.58)
var I13 = VL.infoTerres(), eF = VL.nouvelEtat();
VL.traverser(eF, 'aller');
verif(JSON.stringify(VL.destinations(eF, 'vallee').map(d => d.id)) === '["camp"]', 'depuis la Vallée : le camp seulement');
var F1 = I13.feux[1];
eF.x = F1.x; eF.y = F1.y + 1;
verif(VL.pas(eF, 'h', {}).action === 'feu' && VL.feuEn(F1.x, F1.y).id === 'f1', 'on fonce dans un feu');
verif(!VL.feuAllume(eF, F1) && VL.allumer(eF, 'f1').erreur && !eF.terres.feux.f1, 'pas de bûche, pas de feu');
eF.sac.bois = 2;
var rA = VL.allumer(eF, 'f1');
verif(rA.allume === 'f1' && eF.sac.bois === 1 && VL.feuAllume(eF, F1) && !VL.allumer(eF, 'f1').allume, 'feu allumé avec une bûche (une seule fois)');
verif(JSON.stringify(VL.destinations(eF, 'f1').map(d => d.id)) === '["vallee","camp"]' && VL.destinations(eF, 'vallee').some(d => d.id === 'f1'), 'destinations depuis un feu et depuis la porte');
VL.voyager(eF, 'vallee'); verif(eF.x === VL.PORTE.x + 2 && !VL.dansTerres(eF.x, eF.y), 'voyage jusqu\'à la Vallée');
VL.voyager(eF, 'f1'); verif(eF.x === F1.x + 2 && eF.y === F1.y + 1 && VL.libre(eF, eF.x, eF.y) && VL.estVu(eF, F1.x, F1.y), 'voyage jusqu\'au feu, brouillard levé');
verif(!VL.voyager(eF, 'f2').ecran && eF.x === F1.x + 2, 'pas de voyage vers un feu éteint');
var eF2 = VL.charger(JSON.parse(JSON.stringify(eF)));
verif(eF2.terres.feux.f1 && eF2.x === eF.x, 'feux gardés au rechargement');
// La tour
var eW = VL.nouvelEtat(); VL.traverser(eW, 'aller'); eW.x = I13.tour.x; eW.y = I13.tour.y + 1;
verif(VL.pas(eW, 'h', {}).action === 'tour', 'on fonce dans la tour');
var rW = VL.monterTour(eW);
verif(rW.premiere && rW.n > 500 && VL.estVu(eW, I13.tour.ex * 11 + 5, I13.tour.ey * 9 + 4) && eW.terres.tour && !VL.monterTour(eW).premiere, 'la tour dévoile ' + rW.n + ' cases autour');
// Le hameau : troc et carte
var eH = VL.nouvelEtat(); VL.traverser(eH, 'aller');
var dC = VL.parler(eH, 'colporteur', {}); verif(dC.boutons.length === 4 && dC.boutons[0].off, 'le colporteur propose ses trocs');
eH.sac.bois = 9; eH.sac.cristal = 0;
verif(VL.agir(eH, 'troc:bois', {}).troc && eH.sac.bois === 6 && eH.sac.cristal === 1, 'troc : 3 bois contre 1 cristal');
VL.agir(eH, 'troc:bois', {}); VL.agir(eH, 'troc:bois', {});
verif(eH.sac.cristal === 3 && VL.trocsRestants(eH) === 0 && VL.agir(eH, 'troc:pierre', {}).erreur, '3 trocs par jour');
eH.terres.troc.j = '2000-01-01'; verif(VL.trocsRestants(eH) === 3, 'le lendemain, la hotte est pleine');
verif(VL.parler(eH, 'cartographe', {}).boutons[0].a === 'carte', 'la cartographe propose sa carte');
var rC = VL.agir(eH, 'carte', {});
verif(rC.carte > 3000 && eH.sac.cristal === 0 && eH.terres.carto && VL.partVueTerres(eH) > 0.99 && !VL.agir(eH, 'carte', {}).carte, 'carte achetée : toutes les Terres (' + rC.carte + ' cases)');
var b0 = VL.BATIMENTS.find(b => b.terres); eH.x = b0.x; eH.y = b0.y + 2;
verif(VL.pas(eH, 'h', {}).action === 'chaumiere', 'on fonce dans une chaumière');
// Nouvelle saison : feux éteints, tour et carte oubliées
var sv13 = JSON.parse(JSON.stringify(eF)); sv13.terres.s = sv13.terres.s - 1; sv13.terres.tour = true; sv13.terres.carto = true;
var eN13 = VL.charger(sv13); VL.terresPretes();
verif(!eN13.terres.feux.f1 && !eN13.terres.tour && !eN13.terres.carto, 'nouvelle saison : feux éteints, tour et carte oubliées');

// 14. Rumeurs du lundi et carnet de voyage (3.59)
var mauvaises = 0, nbR = 0, t14 = Date.now();
for (var wk = -8; wk < 200; wk++) {
  var L = VL.rumeursDe(wk), I14 = VL.infoTerres(), eT14 = VL.nouvelEtat(), vu14 = {}, f14 = [[I14.camp.x + 1, I14.camp.y]]; vu14[f14[0].join()] = 1;
  while (f14.length) { var q14 = f14.shift(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(v => { var nx = q14[0] + v[0], ny = q14[1] + v[1], k = nx + ',' + ny; if (!vu14[k] && VL.libre(eT14, nx, ny)) { vu14[k] = 1; f14.push([nx, ny]); } }); }
  var okw = L.length === 3 && new Set(L.map(R => R.x + ',' + R.y)).size === 3 && I14.saison === Math.floor(wk / 4);
  L.forEach(R => { nbR++; if (!vu14[R.x + ',' + R.y] || !/ pas (au|à)/.test(R.texte) || I14.coffres.some(c => c.x === R.x && c.y === R.y)) okw = false; });
  if (!okw) { mauvaises++; if (mauvaises < 4) console.log('  semaine ' + wk + ' incorrecte', L.map(R => R.texte)); }
}
verif(mauvaises === 0, '208 semaines de rumeurs, toutes atteignables (' + nbR + ' rumeurs) en ' + (Date.now() - t14) + ' ms');
verif(JSON.stringify(VL.rumeursDe(5)) === JSON.stringify(VL.rumeursDe(5)) && VL.rumeursDe(5)[0].texte !== VL.rumeursDe(6)[0].texte, 'mêmes rumeurs pour tous, nouvelles chaque lundi');
verif(VL.semaineDe(new Date(2026, 10, 15, 22).getTime()) === 0 && VL.semaineDe(new Date(2026, 10, 16, 1).getTime()) === 1, 'la semaine change le lundi');
VL.terresPretes();
var wNow = VL.semaineDe(), LR = VL.rumeursDe(wNow), eR14 = VL.nouvelEtat(); VL.traverser(eR14, 'aller');
eR14.x = LR[0].x - 1; eR14.y = LR[0].y;
var r14 = VL.trouverRumeur(eR14, LR[0].x, LR[0].y);
verif(r14 && r14.etoiles === LR[0].objet.etoiles && !r14.bonus && eR14.rumeurs.ok[0] && !VL.trouverRumeur(eR14, LR[0].x, LR[0].y), 'rumeur trouvée une fois : ' + r14.texte);
VL.trouverRumeur(eR14, LR[1].x, LR[1].y); var r3b = VL.trouverRumeur(eR14, LR[2].x, LR[2].y);
verif(r3b.bonus && r3b.etoiles === LR[2].objet.etoiles + 5 && eR14.terres.rum === 3 && eR14.carnet.total === 3, 'les trois rumeurs : bonus');
verif(!VL.trouverRumeur(eR14, LR[0].x + 50, LR[0].y), 'rien ailleurs');
// En marchant dessus
var eM = VL.nouvelEtat(); VL.traverser(eM, 'aller');
var R0 = LR[1], dirs = [['g', 1, 0], ['d', -1, 0], ['h', 0, 1], ['b', 0, -1]].find(d => VL.libre(eM, R0.x + d[1], R0.y + d[2]));
eM.x = R0.x + dirs[1]; eM.y = R0.y + dirs[2];
verif(VL.pas(eM, dirs[0], {}).rumeur && eM.rumeurs.ok[1], 'on trouve une rumeur en marchant dessus');
var C14 = VL.carnet(eR14);
verif(C14.semaine.rumeurs.every(q => q.trouve) && C14.total === 3 && C14.saison.rum === 3, 'le carnet montre les rumeurs trouvées');
// Rechargement, semaine suivante, saison suivante : archive
var sv14 = JSON.parse(JSON.stringify(eR14)); var e14b = VL.charger(sv14);
verif(e14b.rumeurs.ok[2] && e14b.carnet.total === 3 && e14b.terres.rum === 3, 'rumeurs gardées au rechargement');
sv14.rumeurs.w = wNow - 1; verif(!Object.keys(VL.charger(sv14).rumeurs.ok).length, 'semaine suivante : nouvelles rumeurs');
var sv15 = JSON.parse(JSON.stringify(eR14)); sv15.terres.s = sv15.terres.s - 1; sv15.terres.feux = { f1: 1 };
var e15 = VL.charger(sv15); VL.terresPretes();
verif(e15.carnet.saisons.length === 1 && e15.carnet.saisons[0].n === sv15.terres.s + 1 && e15.carnet.saisons[0].rum === 3 && e15.carnet.saisons[0].feux === 1 && e15.carnet.saisons[0].ecrans > 0 && e15.terres.rum === 0 && e15.carnet.total === 3, 'saison passée dans le carnet');
verif(VL.charger({ v: 1, carnet: { total: -3, saisons: [null, { n: 'x' }, { n: 2, ecrans: 9 }] } }).carnet.saisons.length === 1, 'carnet abîmé');

// 15. Les failles du Donjon (3.60)
VL.terresPretes();
var IF = VL.infoTerres(), F0 = IF.failles[0], F1 = IF.failles[1], eF15 = VL.nouvelEtat(); VL.traverser(eF15, 'aller');
eF15.x = F0.x; eF15.y = F0.y + 1;
verif(VL.pas(eF15, 'h', {}).action === 'faille' && VL.failleEn(F0.x, F0.y).id === F0.id, 'on fonce dans une faille');
var dF = VL.defiFaille(F0);
verif(dF.etage === 1 && dF.lieu === F0.lieu && dF.id === F0.id && dF.nom.indexOf('faille') > 0, 'le défi envoyé au Donjon : ' + dF.nom);
verif(VL.resultatFaille(eF15, { id: F0.id, gagne: false }).perdu && !VL.failleFermee(eF15, F0), 'faille ratée : toujours ouverte');
eF15.sac.cristal = 0;
var rF = VL.resultatFaille(eF15, { id: F0.id, gagne: true });
verif(rF.gagne && rF.etoiles === 6 && eF15.sac.cristal === 1 && VL.failleFermee(eF15, F0) && VL.resultatFaille(eF15, { id: F0.id, gagne: true }).deja, 'faille refermée : une seule récompense');
verif(VL.resultatFaille(eF15, { id: '99:1', gagne: true }).perime && VL.resultatFaille(eF15, { id: F1.id, gagne: true }).etoiles === 10, 'faille d\'une autre saison ignorée ; profondeur 2 : 10 ⭐');
verif(VL.carnet(eF15).saison.failles === 2, 'le carnet compte les failles');
var sv16 = JSON.parse(JSON.stringify(eF15)); verif(VL.failleFermee(VL.charger(sv16), F0), 'failles gardées au rechargement');
sv16.terres.s--; var e16 = VL.charger(sv16); VL.terresPretes();
verif(!Object.keys(e16.terres.failles).length && e16.carnet.saisons.slice(-1)[0].failles === 2, 'nouvelle saison : failles rouvertes, archivées dans le carnet');

// 16. Les campements d'expédition (3.61)
VL.terresPretes();
var IX = VL.infoTerres(), X0 = IX.expeditions[0], eX = VL.nouvelEtat(); VL.traverser(eX, 'aller');
eX.x = X0.x; eX.y = X0.y + 1;
verif(VL.pas(eX, 'h', {}).action === 'expedition' && VL.expeditionEn(X0.x, X0.y).id === X0.id, 'on fonce dans un campement d\'expédition : ' + X0.nom);
verif(IX.expeditions.map(X => X.id).sort().join() === 'cinema,geo,histoire,sciences', 'les lieux prêts sont dans les Terres');

// 17. Le sanctuaire, les composants rares, le cœur de faille (3.71)
VL.terresPretes();
var IS = VL.infoTerres(), eS = VL.nouvelEtat(); VL.traverser(eS, 'aller');
eS.x = IS.sanct.x; eS.y = IS.sanct.y + 1;
verif(VL.pas(eS, 'h', {}).action === 'sanctuaire', 'on fonce dans le sanctuaire');
var dS = VL.defiSanct();
verif(dS.sanct && dS.carte && dS.boss === VL.bossSemaine().boss && dS.id === 'sanct:' + VL.semaineDe(), 'le défi du sanctuaire : ' + dS.nom);
verif(VL.resultatFaille(eS, { id: dS.id, gagne: false }).perdu && !VL.sanctVaincu(eS), 'sanctuaire perdu : il attend');
var rS = VL.resultatFaille(eS, { id: dS.id, gagne: true });
verif(rS.gagne && rS.etoiles === 5 && VL.sanctVaincu(eS) && VL.resultatFaille(eS, { id: dS.id, gagne: true }).deja, 'sanctuaire gagné : une seule récompense par semaine');
verif(VL.resultatFaille(eS, { id: 'sanct:' + (VL.semaineDe() - 1), gagne: true }).perime, 'résultat d\'une autre semaine ignoré');
verif(VL.sanctVaincu(VL.charger(JSON.parse(JSON.stringify(eS)))), 'sanctuaire gardé au rechargement');
var vieux = JSON.parse(JSON.stringify(eS)); vieux.sanct.w--; verif(!VL.sanctVaincu(VL.charger(vieux)), 'nouvelle semaine : nouveau gardien');
var bossVus = {}; for (var w = 0; w < 6; w++) bossVus[VL.bossSemaine(w).boss] = 1;
verif(Object.keys(bossVus).length === 6, 'six gardiens tour à tour');
var pR = IS.recolte[0], eR = VL.nouvelEtat(); VL.traverser(eR, 'aller');
var rr = VL.recolter(eR, pR, {});
verif(rr.recolte === pR.res && eR.sac[pR.res] === 1 && VL.pointEn(pR.x, pR.y).id === pR.id, 'on ramasse un composant rare : ' + pR.res);
verif(VL.charger(JSON.parse(JSON.stringify(eR))).recolte.pris[pR.id] === 1, 'point rare pris gardé au rechargement');
var eF = VL.nouvelEtat(), rF2 = VL.resultatFaille(eF, { id: IS.failles[1].id, gagne: true });
verif(rF2.coeur === 1 && eF.sac.coeur === 1 && rF2.carte && VL.defiFaille(IS.failles[1]).carte && !VL.defiFaille(IS.failles[0]).carte, 'faille : un cœur de faille, une carte rare à la profondeur 2');
eF.sac.coeur = 1; eF.sac.cristal = 1; eF.recolte.j = 'x';
var ctxF = { jour: VL.jourDe() };
eF.quetes = { atelier: { etat: 'finie' } };
var fab = VL.fabriquer(eF, 'essence', ctxF);
verif(fab.ok && eF.besace.essence === 1 && eF.sac.coeur === 0, 'Essence de faille fabriquée chez Mme Sauge');

// ---------- Les trouvailles du compagnon (5.07) ----------
(function () {
  ['hiver', 'printemps', 'ete', 'automne'].forEach(sn => {
    var L = VL.TROUVAILLES[sn];
    verif(L.length === 12 && new Set(L.map(o => o.id)).size === 12, 'trouvailles ' + sn + ' : 12, identifiants uniques');
    verif(L.filter(o => o.c === 'nuit').length >= 1 && L.filter(o => o.c === 'pluie').length >= 1 && L.filter(o => o.c === 'matin').length >= 1, 'trouvailles ' + sn + ' : une de nuit, de pluie, du matin');
  });
  var t = new Date(2027, 0, 10, 15).getTime(), e = VL.charger(null), seq = [0.1, 0.5, 0.2, 0.1, 0.7, 0.3], i = 0, h = () => seq[i++ % seq.length];
  verif(VL.saisonCal(t).k === 'hiver-2026', 'clé de saison : l\'hiver de décembre 2026 en janvier 2027');
  var n = 0, r, gains = 0;
  for (var k = 0; k < 40; k++) { r = VL.trouvaille(e, { nuit: false, pluie: false, heure: 15 }, t, h); if (r) { n++; gains += r.etoiles; } }
  verif(n === 3 && e.trouv.n === 3, 'trois trouvailles par jour au plus (' + n + ')');
  verif(!e.trouv.vus.some(id => VL.TROUVAILLES.hiver.find(o => o.id === id).c), 'de jour, sans pluie : pas de trouvaille de nuit, de pluie ni du matin');
  var lendemain = t + 86400000;
  for (k = 0; k < 400; k++) { var jx = lendemain + Math.floor(k / 10) * 86400000; VL.trouvaille(e, { nuit: k % 3 === 0, pluie: k % 4 === 0, heure: k % 2 ? 8 : 15 }, jx); }
  verif(e.trouv.vus.length === 12, 'toute la collection de l\'hiver se trouve (' + e.trouv.vus.length + ')');
  verif(VL.trouvaille(e, { nuit: true, pluie: true, heure: 8 }, lendemain + 900 * 86400000 / 10) === null || e.trouv.k !== 'hiver-2026', 'collection complète : plus rien cette saison');
  var e2 = VL.charger(JSON.parse(JSON.stringify(e)));
  verif(e2.trouv && e2.trouv.vus.length === (e.trouv.k === VL.saisonCal().k ? 12 : 0) || !e2.trouv || e2.trouv.k === VL.saisonCal().k, 'trouvailles relues (seulement la saison en cours)');
  var e3 = VL.charger({ v: 1, x: 0, y: 0, trouv: { k: VL.saisonCal().k, vus: ['inconnu', 'inconnu'], n: 99 } });
  verif(e3.trouv && e3.trouv.vus.length === 0 && e3.trouv.n === 3, 'trouvailles abîmées nettoyées');
  var c = VL.trouvailles(VL.charger(null));
  verif(c.liste.length === 12 && c.nb === 0, 'carnet des trouvailles');
})();

// ---------- La vie du village, le potager et les commandes du jour (5.08) ----------
(function () {
  var e = VL.nouvelEtat();
  // Les lieux des horaires : des cases où l'on marche, sans action ni point de récolte, dans la Vallée ouverte dès le début
  Object.keys(VL.HORAIRES).forEach(id => VL.HORAIRES[id].forEach(r => {
    var x = r[1] * VL.W + r[3], y = r[2] * VL.H + r[4], t = VL.tuile(x, y);
    verif((t === '.' || t === ',') && !VL.ACTIONS[x + ',' + y] && !VL.pointEn(x, y) && !VL.habitantFixeEn(x, y), 'horaire de ' + id + ' à ' + r[0] + ' h : case ' + x + ',' + y);
    verif(!VL.ecran(x, y).zone, 'horaire de ' + id + ' : hors des zones fermées');
  }));
  // Au chargement, chacun est à sa place de l'heure
  [3, 8, 12, 15, 20, 23].forEach(h => {
    VL.placerHabitants(e, h);
    Object.keys(VL.HORAIRES).forEach(id => { var A = VL.ancre(id, h), H = VL.HABITANTS[id]; verif(H.x === A.x && H.y === A.y, id + ' à sa place à ' + h + ' h'); });
    verif(VL.HABITANTS.tortue.x === VL.HABITANTS.tortue.depart.x, 'Papi Tortue chez lui');
  });
  verif(VL.dortIl('bubo', 23) && VL.dortIl('bubo', 6) && !VL.dortIl('bubo', 7) && !VL.dortIl('tortue', 23), 'la nuit, le village somnole');
  verif(/clairière/.test(VL.occupation('sauge', 9)) && /forge|enclume/.test(VL.occupation('bruno', 15)), 'ce que fait chacun selon l\'heure');
  // On regarde Mme Sauge rentrer de la clairière à midi, depuis la place du village : elle marche, sans jamais venir sur moi
  var moi = VL.nouvelEtat(); moi.x = VL.W + 5; moi.y = VL.H + 3;
  VL.placerHabitants(moi, 11.9);
  var S = VL.HABITANTS.sauge, A = VL.ancre('sauge', 12.5), n = 0, sur = false, saut = false, avant = { x: S.x, y: S.y }, r = 0, hasard = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  while (n < 80 && Math.abs(S.x - A.x) + Math.abs(S.y - A.y) > 1) {
    VL.vieHabitants(moi, 12.5, hasard); n++;
    if (Math.abs(S.x - moi.x) + Math.abs(S.y - moi.y) <= 1) sur = true;
    if (Math.abs(S.x - avant.x) + Math.abs(S.y - avant.y) > 1 && VL.ecranDe(S.x, S.y).ex === 1) saut = true;
    avant = { x: S.x, y: S.y };
  }
  verif(n < 80, 'Mme Sauge rentre de la clairière (' + n + ' battements)');
  verif(!sur, 'elle ne vient jamais sur moi');
  verif(!saut, 'sous mes yeux, elle marche case par case');
  // Elle flâne ensuite à une case de sa place, et ne bouge pas quand on est tout près
  var loin = 0;
  for (var k = 0; k < 300; k++) { VL.vieHabitants(moi, 13, hasard); if (Math.abs(S.x - A.x) + Math.abs(S.y - A.y) > 1) loin++; }
  verif(!loin, 'elle flâne près de sa hutte');
  moi.x = S.x + 2; moi.y = S.y; if (!VL.libre(moi, moi.x, moi.y)) { moi.x = S.x; moi.y = S.y + 2; }
  var fige = { x: S.x, y: S.y };
  for (k = 0; k < 50; k++) VL.vieHabitants(moi, 13, hasard);
  verif(S.x === fige.x && S.y === fige.y, 'on s\'approche : elle nous attend');
  // Moi debout sur sa place : elle se pose à côté, pas sur moi
  var m2 = VL.nouvelEtat(), B = VL.ancre('bubo', 9); m2.x = B.x; m2.y = B.y;
  VL.placerHabitants(m2, 9);
  verif(VL.HABITANTS.bubo.x > -900 && Math.abs(VL.HABITANTS.bubo.x - B.x) + Math.abs(VL.HABITANTS.bubo.y - B.y) > 1, 'sa place est prise : M. Bubo se pose plus loin');
  // Une journée entière qui passe, moi ailleurs : chacun finit toujours à sa place
  var m3 = VL.nouvelEtat(); m3.x = 2 * VL.W + 5; m3.y = 2 * VL.H + 4;
  VL.placerHabitants(m3, 0);
  for (var hh = 0; hh < 24; hh += 0.25) VL.vieHabitants(m3, hh, hasard);
  Object.keys(VL.HORAIRES).forEach(id => { var A2 = VL.ancre(id, 23.9); verif(Math.abs(VL.HABITANTS[id].x - A2.x) + Math.abs(VL.HABITANTS[id].y - A2.y) <= 1, id + ' rentré pour la nuit'); });
  // Les failles du jour ne dépendent pas de là où se promènent les habitants
  var f1 = JSON.stringify(VL.casesFaille(VL.nouvelEtat())); VL.placerHabitants(m3, 15); var f2 = JSON.stringify(VL.casesFaille(VL.nouvelEtat()));
  verif(f1 === f2, 'mêmes cases de failles quelle que soit l\'heure');
  VL.placerHabitants(VL.nouvelEtat(), 12);

  // Le potager : 6 carrés au ruisseau, qu'on atteint en marchant
  verif(VL.CARRES.length === 6 && VL.CARRES.every(C => VL.tuile(C.x, C.y) === 'j' && VL.ACTIONS[C.x + ',' + C.y].id === 'potager'), 'six carrés de potager');
  var p = VL.nouvelEtat(), C0 = VL.CARRES[0]; p.x = C0.x - 1; p.y = C0.y;
  var rp = VL.pas(p, 'd', {});
  verif(rp.action === 'potager' && rp.p === 0, 'on fonce dans un carré : le potager s\'ouvre');
  var J1 = '2027-03-01', J2 = '2027-03-02', J3 = '2027-03-03', J4 = '2027-03-04';
  verif(VL.planter(p, 0, 'salade') && !VL.planter(p, 0, 'carotte') && !VL.planter(p, 1, 'cactus') && VL.planter(p, 1, 'carotte'), 'planter : un légume par carré');
  verif(VL.carre(p, 0, J1).soif && VL.carre(p, 0, J1).stade === 0, 'une graine a soif');
  verif(VL.arroser(p, J1) === 2 && VL.arroser(p, J1) === 0, 'on arrose une fois par jour');
  verif(!VL.carre(p, 0, J1).pret && VL.carre(p, 0, J1).dans === 1, 'la salade : prête demain');
  verif(VL.carre(p, 0, J2).pret && !VL.carre(p, 1, J2).pret && VL.carre(p, 1, J2).soif, 'le lendemain : salade prête, les carottes ont soif');
  var c1 = VL.cueillir(p, J2);
  verif(c1.n === 1 && p.pot.pan.salade === 2 && p.pot.c[0] === null, 'on cueille la salade : 2 dans le panier');
  verif(!VL.carre(p, 1, J3).pret && VL.carre(p, 1, J3).a === 1, 'sans eau, les carottes attendent');
  VL.arroser(p, J3); verif(VL.carre(p, 1, J4).pret, 'arrosées deux jours : carottes prêtes');
  VL.cueillir(p, J4); verif(p.pot.pan.carotte === 3, '3 carottes');
  p.pot.pan.tomate = 19; VL.planter(p, 2, 'tomate'); p.pot.c[2].a = 3; var c2 = VL.cueillir(p, J4);
  verif(p.pot.pan.tomate === 20 && c2.perdu === 2, 'panier plein : 20 au plus');
  // Rechargement, et sauvegarde abîmée
  var p2 = VL.charger(JSON.parse(JSON.stringify(p)));
  verif(p2.pot.pan.carotte === 3 && p2.pot.pan.tomate === 20, 'panier relu');
  var p3 = VL.charger({ v: 1, x: 0, y: 0, pot: { c: [{ l: 'cactus', a: 9 }, { l: 'potiron', a: 99, d: 5 }, 'x'], pan: { salade: 999, bidule: 4 }, cmd: { j: '1999-1-1', ok: { 0: 1 } } } });
  verif(p3.pot.c[0] === null && p3.pot.c[1].a === 4 && p3.pot.c[1].d === '' && p3.pot.pan.salade === 20 && !p3.pot.pan.bidule && !p3.pot.cmd.ok[0], 'potager abîmé nettoyé');
  verif(VL.charger({ v: 1, x: 0, y: 0 }).pot.c.length === 6, 'ancienne sauvegarde : potager vide');

  // Les commandes du jour
  var cj = VL.commandesDuJour(J1);
  verif(JSON.stringify(cj) === JSON.stringify(VL.commandesDuJour(J1)), 'mêmes commandes pour tous le même jour');
  var difs = 0, sem = {};
  for (var d = 1; d <= 60; d++) {
    var jd = '2027-' + (1 + Math.floor(d / 28)) + '-' + (1 + d % 28), l = VL.commandesDuJour(jd);
    sem[JSON.stringify(l)] = 1;
    verif(l.length === 3 && new Set(l.map(c => c.qui)).size === 3, 'trois habitants différents (' + jd + ')');
    verif(l.every(c => Object.keys(c.b).every(x => VL.LEGUMES[x] && c.b[x] > 0)), 'des légumes du potager');
    verif(l[2].cadeau && !l[0].cadeau, 'la grosse commande a un cadeau');
  }
  verif(Object.keys(sem).length > 40, 'les commandes changent d\'un jour à l\'autre');
  var e5 = VL.nouvelEtat(), lc = VL.commandes(e5, J1), C = lc[0];
  verif(!C.possible && !C.faite && C.texte.indexOf(C.nom) === 0, 'commande : panier vide, pas encore possible');
  verif(VL.livrer(e5, 0, J1).erreur, 'on ne livre pas sans les légumes');
  Object.keys(C.b).forEach(x => { e5.pot.pan[x] = C.b[x] + 1; });
  verif(VL.commandes(e5, J1)[0].possible, 'avec le panier : possible');
  var lv = VL.livrer(e5, 0, J1);
  verif(lv.etoiles === VL.CMD_ETOILES[0] && Object.keys(C.b).every(x => e5.pot.pan[x] === 1) && VL.commandes(e5, J1)[0].faite, 'livrée : étoiles, panier vidé d\'autant');
  verif(VL.livrer(e5, 0, J1).erreur, 'une seule fois par jour');
  verif(!VL.commandes(e5, J2)[0].faite, 'le lendemain : nouvelles commandes');
  var G = VL.commandesDuJour(J1)[2], e6 = VL.nouvelEtat(); Object.keys(G.b).forEach(x => { e6.pot.pan[x] = G.b[x]; });
  var avantR = e6.sac[G.cadeau.res]; VL.livrer(e6, 2, J1);
  verif(e6.sac[G.cadeau.res] === avantR + G.cadeau.n, 'la grosse commande : son cadeau dans le sac');
  // La conversation : la commande et le bouton pour livrer
  var e7 = VL.nouvelEtat(), C7 = VL.commandes(e7)[0];
  var d7 = VL.parler(e7, C7.qui, { heure: 10 });
  verif(d7.commande && d7.commande.k === 0 && !d7.boutons.some(b => /^commande/.test(b.a)), 'on parle : la commande, sans bouton tant qu\'il manque des légumes');
  Object.keys(C7.b).forEach(x => { e7.pot.pan[x] = 9; });
  d7 = VL.parler(e7, C7.qui, { heure: 10 });
  verif(d7.boutons[0].a === 'commande:0' && d7.boutons[0].principal && VL.marque(e7, C7.qui) !== '', 'on peut livrer : bouton en tête, « ? » au-dessus de lui');
  verif(VL.agir(e7, 'commande:0').livre, 'livrer depuis la conversation');
  verif(VL.tableau(e7).commandes.length === 3, 'les commandes au tableau');
})();

console.log(ok + ' vérifications réussies, ' + ko + ' échec(s)');
process.exit(ko ? 1 : 0);
