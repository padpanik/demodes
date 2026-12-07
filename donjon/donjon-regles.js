// ================== DONJON DES COMPAGNONS : CARTE, POUVOIRS, COMBAT, SIMULATION ==================
// Un donjon de 3 étages vu de dessus, pièce par pièce, exploré seul ou à plusieurs en temps réel « doux ».
// Chaque compagnon a un pouvoir selon son espèce (débroussailler, force, bond, flair) : il ouvre les obstacles
// et donne sa classe de cartes. Chaque étage : clés, portes, salles spéciales (feu de camp, marchand, autel),
// un élite qui garde la grande clé et un boss ; l'escalier mène à l'étage suivant.
// Combat aux cartes à énergie (façon « roguelike de cartes ») : les chiffres sont dans donjon-donnees.js.
// Chez l'hôte (ou en solo), la page appelle DJ.tick(e, maintenant) dix fois par seconde ; l'état est ensuite diffusé.
// Utilisé par donjon/index.html ; testable avec Node (module.exports en bas).

var DJ = (function () {
  var D = typeof DJD !== 'undefined' ? DJD : require('./donjon-donnees.js');
  var W = 11, H = 9;                       // une pièce : 11 × 9 cases (bords compris)
  var GX = 4, GY = 4;                      // le plan d'un étage : 4 × 4 pièces au plus
  var PAS = 200;                           // un pas toutes les 0,2 s quand on garde le doigt sur la croix
  var REANIMATION = 2000;
  var NB_ETAGES = 3;
  var MAIN = 5, MAIN_MAX = 10, ENERGIE = 3;
  var DX = { h: [0, -1], b: [0, 1], g: [-1, 0], d: [1, 0] };
  var OPP = { h: 'b', b: 'h', g: 'd', d: 'g' };
  var PORTE = { h: [5, 0], b: [5, 8], g: [0, 4], d: [10, 4] };   // l'ouverture de chaque côté d'une pièce
  var CENTRE = [5, 4];

  // Cases (une lettre par case, 99 lettres par pièce)
  //  . sol   # mur   O pilier   r ronces   R rocher   v trou   = planche   s mur secret
  //  L porte verrouillée   B porte du boss   G grille   _ dalle   C coffre   c coffre ouvert
  //  F feu de camp   M marchand   A autel   E escalier   X coffre maudit   T grand coffre piégé   t le même, ouvert
  var MARCHABLE = { '.': 1, '=': 1, '_': 1 };

  // ---------- Pouvoirs des compagnons ----------
  var POUVOIRS = {
    ronces: { nom: 'Débroussailler', ico: '🔥', obstacle: 'r', especes: 'dragon, chat ou oie', quoi: 'des ronces' },
    force: { nom: 'Force', ico: '💪', obstacle: 'R', especes: 'panda, tortue ou chèvre', quoi: 'un rocher' },
    bond: { nom: 'Bond', ico: '🦘', obstacle: 'v', especes: 'lapin, écureuil ou singe', quoi: 'un trou' },
    flair: { nom: 'Flair', ico: '👃', obstacle: 's', especes: 'chien, renard ou raton laveur', quoi: 'un passage secret' }
  };
  var PAR_OBSTACLE = { r: 'ronces', R: 'force', v: 'bond', s: 'flair' };
  var ESPECES = D.ESPECES;   // dans donjon-donnees.js depuis 3.95 (source unique)
  function pouvoirDe(cp) { var x = cp && ESPECES[cp.e]; return x ? x.pouvoir : null; }
  var MONSTRES = D.MONSTRES, CARTES = D.CARTES, ETATS = D.ETATS, RELIQUES = D.RELIQUES, FIOLES = D.FIOLES, CLASSES = D.CLASSES;

  // ---------- Hasard reproductible ----------
  function hasard(graine) {
    var a = (graine >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function entier(h, n) { return Math.floor(h() * n); }
  function melanger(l, h) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = entier(h, i + 1), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }
  function auHasard(l, h) { return l[entier(h, l.length)]; }

  // ================== CARTES ==================
  // Une carte améliorée a l'identifiant « griffe+ »
  var cacheCartes = {};
  function carte(id) {
    if (cacheCartes[id]) return cacheCartes[id];
    var plus = /\+$/.test(id), b = CARTES[plus ? id.slice(0, -1) : id];
    if (!b) return null;
    var c = Object.assign({}, b, { id: id, base: b.id, plus: plus });
    if (plus) {
      var p = b.plus || {};
      c.nom = b.nom + '+';
      if (p.cout !== undefined) c.cout = p.cout;
      if (p.fx) c.fx = p.fx;
      if (p.epuise !== undefined) c.epuise = p.epuise;
      if (p.texte) c.texte = p.texte;
      if (p.murit) c.murit = p.murit;
    }
    c.texte = texteCarte(c);
    c.court = D.COURTS ? D.COURTS[id] || D.COURTS[c.base] || null : null;   // texte court pour la main (5.10)
    return (cacheCartes[id] = c);
  }
  function ameliorable(id) { var c = carte(id); return !!(c && !c.plus && c.type !== 'malediction'); }
  var NOM_ETAT = function (e) { return ETATS[e] ? ETATS[e].nom : e; };
  function texteFx(f) {
    if (f.special) return null;
    var tous = f.tous ? ' à tous' : '';
    if (f.deg !== undefined) return (f.x > 1 ? f.deg + ' dégâts ×' + f.x : f.deg + ' dégâts') + tous;
    if (f.armure) return '+' + f.armure + ' armure';
    if (f.pioche) return 'Pioche ' + f.pioche;
    if (f.energie) return '+' + f.energie + ' ⚡';
    if (f.perte) return 'Perds ' + f.perte + ' PV';
    if (f.etat) return NOM_ETAT(f.etat) + ' ' + f.n + tous;
    if (f.buff) return ETATS[f.buff] ? ETATS[f.buff].texte.replace('{n}', f.n).replace(' tour·s', '') : f.buff;
    if (f.soin) return 'Soigne ' + f.soin + ' PV';
    return '';
  }
  function texteCarte(c) {
    var t;
    if (c.texte && c.fx.some(f => f.special)) {
      var sp = c.fx.find(f => f.special);
      t = c.texte.replace('{n}', sp.n).replace('{x}', sp.x);
    } else t = c.texte || c.fx.map(texteFx).filter(Boolean).join(', ');
    if (c.type === 'pouvoir') t += ' (tout le combat)';
    if (c.cible === 'joueur') t += ' (toi ou un ami)';
    if (c.epuise) t += '. Épuisée';
    return t;
  }

  // ================== PLAN D'UN ÉTAGE ==================
  function plan(h, n) {
    var x0 = entier(h, GX), depart = x0 + ',' + (GY - 1), salles = {};
    salles[depart] = { id: depart, x: x0, y: GY - 1, parent: null, prof: 0, portes: {} };
    var liste = [depart], essais = 0;
    while (liste.length < n && essais++ < 900) {
      // on pousse plutôt depuis les dernières pièces : des couloirs qui s'enfoncent, avec quelques embranchements
      var base = salles[liste[liste.length - 1 - entier(h, Math.min(4, liste.length))]];
      var d = ['h', 'b', 'g', 'd'][entier(h, 4)], v = DX[d], x = base.x + v[0], y = base.y + v[1], id = x + ',' + y;
      if (x < 0 || y < 0 || x >= GX || y >= GY || salles[id]) continue;
      salles[id] = { id: id, x: x, y: y, parent: base.id, prof: base.prof + 1, portes: {} };
      base.portes[d] = id; salles[id].portes[OPP[d]] = base.id;
      liste.push(id);
    }
    return { salles: salles, liste: liste, depart: depart };
  }
  function ancetres(S, id) { var l = []; while (id) { l.push(id); id = S[id].parent; } return l; }

  // Intérieur des pièces : piliers (jamais sur la croix du milieu, qui relie les portes)
  var MODELES = [
    [],
    [[2, 2], [8, 2], [2, 6], [8, 6]],
    [[3, 2], [7, 2], [3, 6], [7, 6]],
    [[2, 2], [3, 2], [7, 2], [8, 2], [2, 6], [3, 6], [7, 6], [8, 6]],
    [[3, 3], [7, 3], [3, 5], [7, 5]]
  ];
  var COINS = [[1, 1], [9, 1], [1, 7], [9, 7]];
  var DALLES = [[2, 6], [8, 6]];
  function idx(x, y) { return y * W + x; }
  function tuile(S, x, y) { return S.t[idx(x, y)]; }
  function poser(S, x, y, c) { var i = idx(x, y); S.t = S.t.slice(0, i) + c + S.t.slice(i + 1); }
  function pres(a, x, y, d) { return Math.abs(a[0] - x) <= d && Math.abs(a[1] - y) <= d; }

  // ---------- Génération : l'étage dépend des pouvoirs présents dans le groupe ----------
  // Pièces : départ, boss (au plus profond), feu de camp (juste avant le boss), élite (gardien de la grande clé),
  // marchand, autel, et des pièces de combat.
  function generer(graine, pouvoirs, humains, etage, lieu) {
    pouvoirs = (pouvoirs || []).filter((p, i, l) => POUVOIRS[p] && l.indexOf(p) === i);
    etage = etage || 1;
    for (var k = 0; k < 80; k++) {
      // 3.40 : une pièce de plus par étage, pour la pièce à risque (facultative)
      // 4.55 : encore une pièce de plus, pour la salle du lieu
      var h = hasard((graine >>> 0) + k * 7919 + etage * 104729), n = humains >= 3 ? 12 : 11, p = plan(h, n);
      if (p.liste.length < n) continue;
      var boss = p.liste.reduce((a, b) => p.salles[b].prof > p.salles[a].prof ? b : a, p.depart);
      if (p.salles[boss].prof < 3) continue;
      // Les trois types de pièce à risque tournent d'un étage à l'autre ; l'ordre de départ dépend de la graine
      var R = D.RISQUES.ordre, risque = R[(entier(hasard(((graine >>> 0) ^ 0x51ed27) + 11), R.length) + etage) % R.length];
      return construire(h, p, boss, pouvoirs, humains || 1, etage, risque, lieu);
    }
    throw new Error('Donjon impossible à générer');
  }
  // Le sanctuaire des Terres (3.71) : deux pièces, l'entrée et la salle du boss (sans porte à grande clé)
  function genererSanctuaire(graine, humains, etage, lieu, boss) {
    var h = hasard((graine >>> 0) + 7177 * etage), salles = {};
    salles['1,3'] = { id: '1,3', x: 1, y: 3, parent: null, prof: 0, portes: { h: '1,2' } };
    salles['1,2'] = { id: '1,2', x: 1, y: 2, parent: '1,3', prof: 1, portes: { b: '1,3' } };
    var c = construire(h, { salles: salles, liste: ['1,3', '1,2'], depart: '1,3' }, '1,2', [], humains || 1, etage, null, Object.assign({}, lieu, { boss: boss }));
    var S = c.salles['1,3'], P = PORTE.h;
    if (tuile(S, P[0], P[1]) === 'B') poser(S, P[0], P[1], '.');
    return c;
  }
  function construire(h, p, boss, pouvoirs, humains, etage, risque, lieu) {
    var S = p.salles, enfants = p.liste.filter(id => id !== p.depart), porte = {};
    enfants.forEach(id => { porte[id] = ''; });
    porte[boss] = 'B';
    // Obstacles sur les passages (côté de la pièce d'où l'on arrive) : chaque pouvoir du groupe sert au moins une fois
    var autres = melanger(enfants.filter(id => id !== boss), h), k = 0;
    melanger(pouvoirs, h).forEach(pw => { if (k < autres.length - 1) porte[autres[k++]] = POUVOIRS[pw].obstacle; });
    if (k < autres.length) porte[autres[k++]] = 'L';
    if (humains >= 2 && k < autres.length) porte[autres[k++]] = 'G';
    if (pouvoirs.length && k < autres.length && h() < 0.6) porte[autres[k++]] = POUVOIRS[pouvoirs[entier(h, pouvoirs.length)]].obstacle;

    // Rôle des pièces
    var role = {};
    p.liste.forEach(id => { role[id] = 'combat'; });
    role[p.depart] = 'depart'; role[boss] = 'boss';
    var feu = S[boss].parent;
    if (feu !== p.depart) role[feu] = 'feu';
    var loin = p.liste.filter(id => role[id] === 'combat').sort((a, b) => S[b].prof - S[a].prof);
    var elite = loin[0];
    role[elite] = 'elite';
    var reste = melanger(p.liste.filter(id => role[id] === 'combat'), h);
    if (reste.length > 2) role[reste.shift()] = 'marchand';
    if (reste.length > 2) role[reste.shift()] = 'autel';
    if (role[feu] !== 'feu' && reste.length > 2) role[reste.shift()] = 'feu';
    // Pièce à risque (3.40) : de préférence un cul-de-sac, pour qu'on puisse toujours l'éviter.
    // Le défi (un élite) ne se pose que dans un cul-de-sac ; sinon c'est un coffre maudit, qui ne barre pas le passage.
    if (risque && reste.length > 3) {
      var culs = reste.filter(id => !Object.keys(S[id].portes).some(d => S[S[id].portes[d]].parent === id));
      if (risque === 'defi' && !culs.length) risque = 'maudit';
      var rq = culs.length ? culs[0] : reste[0];
      reste.splice(reste.indexOf(rq), 1);
      role[rq] = risque;
    }
    // La salle du lieu (4.55) : son événement propre (D.EVENEMENTS[…].lieu), une par étage
    var etgL = lieu || D.ETAGES[etage - 1], evLieu = etgL && Object.keys(D.EVENEMENTS).find(k => D.EVENEMENTS[k].lieu === etgL.id);
    if (evLieu && reste.length > 2) role[reste.shift()] = 'lieu';
    var combats = p.liste.filter(id => role[id] === 'combat').sort((a, b) => S[a].prof - S[b].prof);

    // Coffres : la petite clé avant sa porte, la grande clé chez l'élite, un trésor (relique), de l'or et des poussières
    var coffres = {};   // pièce -> [contenu…]
    function mettre(id, c) { if ((coffres[id] = coffres[id] || []).length < 4) coffres[id].push(c); }
    Object.keys(porte).forEach(id => { if (porte[id] === 'L') { var a = ancetres(S, S[id].parent); mettre(a[entier(h, a.length)], 'cle'); } });
    mettre(elite, 'grandecle');
    if (combats.length) mettre(combats[combats.length - 1], 'relique');
    melanger(combats, h).slice(0, 2).forEach((id, i) => mettre(id, i ? 'or' : 'poussiere'));
    var etg = lieu || D.ETAGES[etage - 1];   // 3.41 : monstres, élites et boss du lieu tiré pour cet étage
    // Caches des compagnons : dans des pièces ordinaires différentes (ni départ, ni boss, ni élite, ni pièce à risque)
    var caches = {}, pourCache = melanger(p.liste.filter(id => ['combat', 'marchand', 'autel', 'feu', 'lieu'].indexOf(role[id]) >= 0 && (coffres[id] || []).length < 3), h);
    pouvoirs.forEach(pw => { var id = pourCache.shift(); if (id) caches[id] = pw; });
    // L'élite qui garde la grande clé ; l'autre attend dans la salle du défi
    var typeElite = auHasard(etg.elites, h), typeDefi = etg.elites.filter(t => t !== typeElite)[0] || typeElite;

    var ennemis = [], num = 0;
    p.liste.forEach(id => {
      var s = S[id], aGrille = Object.keys(s.portes).some(d => S[s.portes[d]].parent === id && porte[s.portes[d]] === 'G');
      var vide = role[id] !== 'combat';
      var modele = vide ? [] : MODELES[aGrille ? entier(h, 2) : entier(h, MODELES.length)];
      var t = '';
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) t += (x === 0 || y === 0 || x === W - 1 || y === H - 1) ? '#' : '.';
      s.t = t; s.coffres = {}; s.dalles = []; s.boss = id === boss; s.role = role[id];
      modele.forEach(c => poser(s, c[0], c[1], 'O'));
      Object.keys(s.portes).forEach(d => {
        var voisin = s.portes[d], P = PORTE[d], g = S[voisin].parent === id ? porte[voisin] : '';
        poser(s, P[0], P[1], g || '.');
        if (g === 'G') DALLES.forEach(c => { poser(s, c[0], c[1], '_'); s.dalles.push(c); });
      });
      (coffres[id] || []).forEach((c, i) => { var co = COINS[i]; poser(s, co[0], co[1], 'C'); s.coffres[idx(co[0], co[1])] = c; });
      if (role[id] === 'feu') poser(s, CENTRE[0], CENTRE[1], 'F');
      if (role[id] === 'marchand') poser(s, CENTRE[0], CENTRE[1] - 1, 'M');
      if (role[id] === 'autel') { poser(s, CENTRE[0], CENTRE[1] - 1, 'A'); s.evenement = auHasard(Object.keys(D.EVENEMENTS).filter(ev => !D.EVENEMENTS[ev].hors), h); }
      if (role[id] === 'maudit') { poser(s, CENTRE[0], CENTRE[1] - 1, 'X'); s.evenement = 'coffremaudit'; }
      if (role[id] === 'tresor') poser(s, CENTRE[0], CENTRE[1] - 1, 'T');
      if (role[id] === 'lieu') { poser(s, CENTRE[0], CENTRE[1] - 1, 'U'); s.evenement = evLieu; }
      // Caches des compagnons (4.55) : un coffre dans un coin, muré par l'obstacle d'un pouvoir du groupe (une cache par pouvoir et par étage)
      var cache = caches[id];
      if (cache) {
        var nC = (coffres[id] || []).length, co = COINS[nC < 3 ? 3 : 2], vx = co[0] === 1 ? 1 : -1, vy = co[1] === 1 ? 1 : -1;
        poser(s, co[0], co[1], 'C'); s.coffres[idx(co[0], co[1])] = 'cache:' + cache;
        poser(s, co[0] + vx, co[1], POUVOIRS[cache].obstacle); poser(s, co[0], co[1] + vy, POUVOIRS[cache].obstacle);
      }
      // Monstres : une rencontre par pièce de combat (la plus proche du départ est facile), l'élite, le boss
      var groupe = null;
      if (role[id] === 'boss') groupe = [etg.boss];
      else if (role[id] === 'elite') groupe = [typeElite];
      else if (role[id] === 'defi') groupe = [typeDefi];
      else if (role[id] === 'combat') groupe = auHasard(id === combats[0] ? etg.faciles : etg.rencontres, h).slice();
      if (!groupe) return;
      if (groupe.length === 1 && (MONSTRES[groupe[0]].taille || 1) > 1) { ennemis.push({ type: groupe[0], salle: id, x: 5, y: 3 }); return; }
      var libres = [];
      for (var yy = 2; yy <= 6; yy++) for (var xx = 2; xx <= 8; xx++) {
        if (tuile(s, xx, yy) !== '.' || Object.keys(PORTE).some(d => s.portes[d] && pres(PORTE[d], xx, yy, 2))) continue;
        libres.push([xx, yy]);
      }
      melanger(libres, h).slice(0, groupe.length).forEach((c, i) => { ennemis.push({ type: groupe[i], salle: id, x: c[0], y: c[1] }); });
    });
    var salles = {};
    p.liste.forEach(id => { var s = S[id]; salles[id] = { id: id, x: s.x, y: s.y, prof: s.prof, portes: s.portes, t: s.t, coffres: s.coffres, dalles: s.dalles, boss: s.boss, role: s.role, evenement: s.evenement || null }; });
    return { salles: salles, depart: p.depart, boss: boss, ennemis: ennemis, h: h };
  }

  // ---------- Monstres ----------
  // Taille du groupe pour renforcer les monstres : joueurs au départ, ou plus si des amis sont arrivés depuis
  function nbGroupe(e) { return Math.max(e.nbJ || 1, Object.keys(e.joueurs || {}).length); }
  // Difficulté de la partie (une partie d'avant 3.23 n'en a pas : Héroïque, comme avant)
  function difficulte(e) { return D.DIFFICULTES[e.difficulte] || D.DIFFICULTES.heroique; }
  // Défi de la semaine (5.05) : e.defi = { s: lundi, n: étage atteint (1, 2, … sans fin), cycle (0 aux étages 1 à 3, 1 aux étages 4 à 6…), m: monstres vaincus }
  function cycleDefi(e) { return e.defi ? e.defi.cycle || 0 : 0; }
  // Défi (5.13) : les monstres se renforcent un peu à chaque étage (plus de marche d'un coup à chaque cycle) : D.DEFI par cycle de 3 étages, réparti
  function montee(e) { return e.defi ? Math.max(0, (e.defi.n || 1) - NB_ETAGES) / NB_ETAGES : 0; }
  function graineEtage(e) { return e.defi ? (e.graine + cycleDefi(e) * 104729) | 0 : e.graine; }
  function graineDefi(s) { var h = 2166136261; String(s).split('').forEach(ch => { h = Math.imul(h ^ ch.charCodeAt(0), 16777619); }); return (h >>> 0) % 1000000000; }
  // Dégâts de base d'une attaque de monstre (péril 4 : +1 ; seul : selon la difficulté ; à plusieurs : selon le nombre de joueurs du combat)
  // nbCombat = joueurs vivants du combat ; un coup de zone (i.tous) frappe déjà chacun : pas de bonus de groupe (3.26, l'Écrasement faisait 40 à chacun à deux)
  function attaqueMonstre(e, i, nbCombat) {
    var d = difficulte(e), n = (i.att + (e.peril >= 3 ? 1 : 0) + (e.peril >= 5 ? 1 : 0)) * (d.base ? d.base.deg : 1) * (1 + D.CLE_PAR_NIVEAU.deg * (e.peril || 0)) * Math.pow(1 + D.DEFI.deg, montee(e));
    if (nbGroupe(e) <= 1) return n * d.solo.deg;
    if (i.tous) return n;
    return n * (1 + d.groupe.deg * Math.max(0, (nbCombat || 1) - 1));
  }
  // Multiplicateur de PV des monstres pour n joueurs (seul : celui de la difficulté)
  function facteurPv(e, n) { var d = difficulte(e); return n <= 1 ? d.solo.pv : 1 + d.groupe.pv * (n - 1); }
  // Les PV suivent le nombre de joueurs qui combattent vraiment (3.26) : un joueur seul dans la pièce n'affronte pas des monstres taillés pour tout le groupe.
  // On ne fait que monter (un ami KO ne rend pas les monstres plus faibles) ; les PV perdus gardent leur proportion.
  function ajusterPv(e, c) {
    var n = Math.max(1, c.joueurs.length);
    monstresDe(e, c).forEach(m => {
      if (m.f == null) { m.f = facteurPv(e, nbGroupe(e)); m.pvBase = m.pvMax / m.f; }
      var f = facteurPv(e, n);
      if (m.combatF != null && f <= m.combatF) return;
      var max = Math.max(1, Math.round(m.pvBase * f));
      m.pv = Math.max(1, Math.round(m.pv * max / m.pvMax)); m.pvMax = max; m.f = f; m.combatF = f;
    });
  }
  function creerMonstre(e, type, salle, x, y, h) {
    var M = MONSTRES[type], r = M.rang || 'normal';
    var pv = M.pv[0] + entier(h, M.pv[1] - M.pv[0] + 1);
    if (e.peril >= 1 && r === 'normal') pv *= 1.15;
    if (e.peril >= 2 && r !== 'normal') pv *= 1.15;
    if (e.peril >= 4) pv *= 1.1;
    pv *= Math.pow(1 + D.DEFI.pv, montee(e));   // Défi de la semaine (5.05) : plus solides à chaque cycle de 3 étages
    pv *= ((difficulte(e).base || {}).pv || 1) * (1 + D.CLE_PAR_NIVEAU.pv * (e.peril || 0));   // 3.30 : Héroïque et Mythique taillés pour un paquet construit pendant la semaine
    var f = facteurPv(e, nbGroupe(e)), base = pv;
    pv = Math.round(base * f);
    var m = { id: ++e.seq, type: type, salle: salle, x: x, y: y, pv: pv, pvMax: pv, pvBase: base, f: f, pas: 0, dir: 'b', armure: 0, etats: {}, k: 0, mem: {}, intention: null, cible: null };
    e.ennemis.push(m);
    return m;
  }

  // ---------- Lieux (3.41) : chaque étage est tiré parmi plusieurs lieux (D.ETAGES[n].lieux), e.lieux = un identifiant par étage ----------
  // Une partie d'avant 3.41 n'a pas e.lieux : ce sont les lieux d'origine. forces (simulation, essais) : { 1: 'champignonniere' } ou ['caves', …].
  function tirerLieux(graine, forces) {
    forces = forces || {};
    var h = hasard(((graine >>> 0) ^ 0x2f6e2b1) + 977);
    return D.ETAGES.map(function (E, i) {
      var f = Array.isArray(forces) ? forces[i] : forces[i + 1], t = auHasard(E.lieux, h);
      return f && E.lieux.indexOf(f) >= 0 ? f : t;
    });
  }
  function lieuDe(e, etage) {
    etage = etage || e.etage || 1;
    var E = D.ETAGES[etage - 1] || D.ETAGES[0], L = e.lieux && D.LIEUX[e.lieux[etage - 1]];
    return L && L.etage === E.etage ? L : E;
  }
  // La règle propre au lieu de l'étage en cours (null pour les lieux d'origine)
  function regleLieu(e) { var L = lieuDe(e); return (L.regle && D.REGLES_LIEU[L.regle]) || null; }

  // ================== PARTIE ==================
  // joueurs : { pseudo: résumé du compagnon ({ e, c, n, p }) ou null } ; options : { peril, difficulte ('normal', 'heroique', 'mythique') }
  var FORMAT = 3;
  function nouvelle(graine, joueurs, id, options) {
    options = options || {};
    var noms = Object.keys(joueurs), pouvoirs = noms.map(n => pouvoirDe(joueurs[n])).filter(Boolean);
    var e = { id: id || String(graine), graine: graine, phase: 'jeu', format: FORMAT, etage: 0, peril: options.difficulte === 'mythique' ? Math.max(0, Math.min(D.PERILS.length - 1, options.peril | 0)) : 0,   // clé mythique : seulement en Mythique
              difficulte: D.DIFFICULTES[options.difficulte] ? options.difficulte : 'heroique',
              nbJ: noms.length, salles: {}, depart: null, bossSalle: null, carteV: 1, ennemis: [], seq: 0, joueurs: {}, cles: 0, grandeCle: false,
              poussiere: 0, objets: [], effets: [], annonces: [], vues: {}, fin: null, debut: 0, maintenant: 0, pouvoirs: pouvoirs, combats: {},
              lieux: tirerLieux(graine, options.lieux) };
    // Défi de la semaine : la graine vient du lundi (le même donjon pour tout le groupe), en Normal, sans clé
    if (options.defi && /^\d{4}-\d{2}-\d{2}$/.test(options.defi.s || '')) {
      e.defi = { s: options.defi.s, n: 0, cycle: 0, m: 0 };
      e.graine = graineDefi('defi:' + options.defi.s); e.difficulte = 'normal'; e.peril = 0; e.lieux = tirerLieux(e.graine);
    }
    // Une faille des Terres de la Vallée (3.60) : un seul étage, au lieu imposé ; vaincre son boss referme la faille
    if (options.faille && options.faille.etage >= 1 && options.faille.etage <= NB_ETAGES) {
      var F = options.faille;
      e.faille = { id: String(F.id || ''), nom: String(F.nom || 'Une faille'), etage: F.etage | 0 };
      // Le sanctuaire des Terres (3.71) : le boss de la semaine, seul dans sa salle ; une carte rare au bout (comme une faille profonde)
      if (F.sanct && MONSTRES[F.boss] && MONSTRES[F.boss].rang === 'boss') { e.faille.sanct = true; e.faille.boss = F.boss; }
      if (F.carte || e.faille.sanct) e.faille.carte = true;
      if (F.lieu && D.LIEUX[F.lieu] && (D.LIEUX[F.lieu].etage || D.ETAGES.findIndex(E => E.id === F.lieu) + 1) === e.faille.etage) e.lieux[e.faille.etage - 1] = F.lieu;
      e.etage = e.faille.etage - 1;
    }
    var avs = options.avantages || {};
    noms.forEach(n => ajouterJoueur(e, n, joueurs[n], avs[n]));
    etageSuivant(e);
    return e;
  }
  // Traits des monstres (4.54) : chaque élite en a un ; une rencontre ordinaire d'au moins 2 monstres, parfois (sur l'un d'eux).
  // Leur propre tirage (la graine et l'étage) : le reste de l'étage ne change pas.
  function donnerTraits(e) {
    var h = hasard(((graineEtage(e) | 0) ^ 0x5bd1e995) + e.etage * 7919), T = D.TRAITS, seul = Object.keys(T).filter(t => !T[t].groupe);
    var parSalle = {};
    e.ennemis.forEach(m => { (parSalle[m.salle] = parSalle[m.salle] || []).push(m); });
    Object.keys(parSalle).sort().forEach(s => {
      var ms = parSalle[s], rangs = ms.map(m => MONSTRES[m.type].rang || 'normal');
      if (rangs.indexOf('boss') >= 0) return;
      if (rangs.indexOf('elite') >= 0) { ms.forEach((m, i) => { if (rangs[i] === 'elite') m.trait = auHasard(seul, h); }); }
      else if (ms.length >= 2 && h() < D.TRAITS_CHANCE[Math.min(2, e.etage - 1)]) auHasard(ms, h).trait = auHasard(Object.keys(T), h);
      // En échange de son trait, un peu moins de PV
      ms.forEach(m => { if (m.trait) { m.pvBase *= D.TRAIT_PV; m.pv = m.pvMax = Math.max(1, Math.round(m.pvMax * D.TRAIT_PV)); } });
    });
  }
  function valTrait(e, m) { var T = m && m.trait && D.TRAITS[m.trait]; return T ? T.n[Math.min(2, Math.max(0, (e.etage || 1) - 1))] : 0; }
  // Le dernier étage : le 3e, ou celui de la faille
  function dernierEtage(e) { return !e.defi && (!!e.faille || e.etage >= NB_ETAGES); }   // le défi de la semaine ne s'arrête jamais
  function etageSuivant(e) {
    // Défi : après le 3e étage, un nouveau cycle (étage 1 du cycle suivant, d'autres lieux tirés, monstres plus forts)
    if (e.defi && e.etage >= NB_ETAGES) { e.etage = 0; e.defi.cycle++; e.lieux = tirerLieux(graineEtage(e)); }
    e.etage++;
    if (e.defi) e.defi.n++;
    var c = e.faille && e.faille.sanct ? genererSanctuaire(e.graine, e.nbJ, e.etage, lieuDe(e), e.faille.boss) : generer(graineEtage(e), e.pouvoirs, e.nbJ, e.etage, lieuDe(e));
    e.salles = c.salles; e.depart = c.depart; e.bossSalle = c.boss; e.carteV++;
    e.ennemis = []; e.cles = 0; e.grandeCle = false; e.objets = []; e.vues = {}; e.combats = {};
    c.ennemis.forEach(m => {
      var mo = creerMonstre(e, m.type, m.salle, m.x, m.y, c.h);
      // Le boss du sanctuaire : on l'affronte sans avoir traversé d'étage, il est un peu moins solide
      if (e.faille && e.faille.sanct && MONSTRES[m.type].rang === 'boss') { var bs = D.BOSS_SANCTUAIRE.find(x => x[0] === m.type), k = bs ? bs[2] : 1; mo.pv = mo.pvMax = Math.round(mo.pvMax * k); mo.pvBase *= k; }
    });
    donnerTraits(e);
    e.vues[c.depart] = 1;
    Object.values(e.joueurs).forEach((p, i) => {
      var d = DEPARTS[i % DEPARTS.length];
      p.salle = e.depart; p.x = d[0]; p.y = d[1]; p.d = null; p.unPas = null;
      p.armure = 0; p.etats = {}; p.main = []; p.glace = []; p.gardees = []; p.marque = null; p.garderTout = false; p.pioche = []; p.defausse = []; p.epuisees = []; p.energie = 0; p.tourCombat = 0;
      p.menus = (p.menus || []).filter(m => m.type === 'butin' || m.type === 'reliqueBoss' || m.type === 'choix');
      if (e.etage > 1 || (e.defi && e.defi.n > 1)) {
        if (p.fantome) { p.fantome = false; p.pv = 1; }
        p.pv += Math.floor((p.pvMax - p.pv) / 2);
      }
    });
    var L = lieuDe(e), R = regleLieu(e);
    if (e.defi ? e.defi.n > 1 : e.etage > 1) annonce(e, L.ico + ' Étage ' + (e.defi ? e.defi.n : e.etage) + ' : ' + L.nom + '. Le repos du voyage rend la moitié des PV perdus.' + (e.defi && e.defi.n > NB_ETAGES ? ' Les monstres sont encore plus forts ici.' : ''));
    if (R) annonce(e, R.ico + ' ' + L.nom + ' : ' + R.court + '.');
  }
  function compatible(e) {
    return !!(e && e.format === FORMAT && e.salles && e.joueurs && e.combats && Array.isArray(e.ennemis) &&
      Object.values(e.joueurs).every(p => p && Array.isArray(p.paquet) && Array.isArray(p.menus)));
  }
  var DEPARTS = [[5, 6], [4, 6], [6, 6], [5, 5], [4, 5], [6, 5], [3, 6], [7, 6]];
  function paquetDepart(classe, peril) {
    var l = ['griffe', 'griffe', 'griffe', 'griffe', 'bouclier', 'bouclier', 'bouclier', 'bouclier'].concat(CLASSES[classe].base);
    if (peril >= 5) l.push('blessure');
    return l;
  }
  function ajouterJoueur(e, nom, cp, av) {
    if (e.joueurs[nom]) { if (cp) { e.joueurs[nom].cp = cp; } return e.joueurs[nom]; }
    var n = Object.keys(e.joueurs).length, d = DEPARTS[n % DEPARTS.length], pw = pouvoirDe(cp), classe = pw || 'aucune';
    var pv = CLASSES[classe].pv;
    var p = (e.joueurs[nom] = { nom: nom, ordre: n, salle: e.depart, x: d[0], y: d[1], dir: 'h', fantome: false, reanim: 0,
      cp: cp || null, pouvoir: pw, classe: classe, pas: 0, d: null, unPas: null, aideT: 0,
      pv: pv, pvMax: pv, or: 40, paquet: paquetDepart(classe, e.peril), reliques: [], fioles: [], fiolesMax: 2, menus: [], faits: {}, boutiques: {}, retraits: 0,
      pioche: [], main: [], glace: [], gardees: [], defausse: [], epuisees: [], armure: 0, etats: {}, energie: 0, joues: 0, jouesTotal: 0 });
    appliquerAvantages(e, p, av);
    return p;
  }

  // ---------- Le héros de la semaine (3.30) ----------
  // av = { classe, paquet, reliques, pv, b } : le paquet, les reliques et les PV max gagnés à la fin du donjon d'avant, plus les bonus
  // achetés avec les éclats. Envoyé par chaque téléphone : vérifié avant de s'en servir. Une seule relique de boss reste d'un donjon à l'autre.
  var VALLEE_FIOLES = 2;
  function nettoyerAvantages(av) {
    if (!av || typeof av !== 'object') return null;
    if (av.hero && !av.classe) av = Object.assign({ b: av.b, v: av.v, g: av.g, r: av.r }, av.hero);   // déjà vérifié une fois (chez l'hôte) : même forme
    var S = D.SEMAINE, b = {}, hero = null;
    // Fioles fabriquées dans la Vallée (3.50) : 2 au plus, parmi les fioles connues
    var v = (Array.isArray(av.v) ? av.v : []).map(String).filter(f => FIOLES[f]).slice(0, VALLEE_FIOLES);
    // Une carte du Grimoire des Terres (3.71) : une carte rare, glissée dans le paquet pour ce donjon
    var gk = typeof av.g === 'string' && carte(av.g), g = gk && gk.rar === 'l' ? av.g : null;
    // Une relique du reliquaire de la Vallée (4.53, gagnée dans une faille du jour) : elle rejoint le héros pour ce donjon
    var r = typeof av.r === 'string' && RELIQUES[av.r] ? av.r : null;
    Object.keys(S.bonus).forEach(k => { var n = av.b && av.b[k] | 0; if (n > 0) b[k] = Math.min(n, S.bonus[k].max); });
    if (av.classe && CLASSES[av.classe] && Array.isArray(av.paquet)) {
      var paquet = av.paquet.slice(0, S.paquetMax).map(String).filter(id => { var c = carte(id); return c && c.type !== 'malediction' && c.rar !== 'l'; });
      var reliques = [], boss = 0;
      (Array.isArray(av.reliques) ? av.reliques : []).forEach(r => {
        if (!RELIQUES[r] || reliques.indexOf(r) >= 0 || reliques.length >= S.reliquesMax) return;
        if (RELIQUES[r].rar === 'boss') { if (boss >= S.bossMax) return; boss++; }
        reliques.push(r);
      });
      if (paquet.length >= 5) hero = { classe: av.classe, paquet: paquet, reliques: reliques, pv: Math.max(0, Math.min(S.pvMax, av.pv | 0)) };
    }
    return { b: b, hero: hero, v: v, g: g, r: r };
  }
  function appliquerAvantages(e, p, av) {
    av = nettoyerAvantages(av);
    if (!av) return;
    var b = av.b, h = hasard((e.graine | 0) * 7 + p.ordre * 101 + 3), B = D.SEMAINE.bonus, H = av.hero;
    // Le héros de la semaine : son paquet, ses reliques (sans rejouer leurs PV : ils sont déjà comptés dans « pv ») et ses PV max
    if (H && H.classe === p.classe) {
      p.paquet = H.paquet.slice();
      if (e.peril >= 5) p.paquet.push('blessure');
      H.reliques.forEach(r => donnerRelique(e, p, r, h, null, true));
      p.pvMax += H.pv; p.pv += H.pv;
    }
    p.bonusPv = b.pv ? B.pv.val * b.pv : 0;   // pour ne pas le compter deux fois dans le héros de la semaine
    if (b.pv) { p.pvMax += p.bonusPv; p.pv += p.bonusPv; }
    if (b.or) p.or += B.or.val * b.or;
    for (var i = 0; i < (b.fiole || 0); i++) donnerFiole(e, p, null, h);
    // Fioles de la Vallée : celles qui tiennent dans le sac ; le téléphone du joueur les retire de sa besace (p.vallee)
    p.vallee = (av.v || []).filter(f => donnerFiole(e, p, f, h));
    if (av.g) { p.paquet.push(av.g); p.grimoire = av.g; }
    // La relique du reliquaire : le téléphone du joueur la retire de son reliquaire (p.reliquaire), sauf si le héros l'avait déjà
    if (av.r) p.reliquaire = donnerRelique(e, p, av.r, h) || null;
    p.semaine = { hero: !!(H && H.classe === p.classe), b: Object.keys(b).length };
  }
  // Le héros à garder pour la semaine, à la fin d'un donjon : le paquet sans malédiction (le repos les efface), les reliques,
  // les PV max gagnés en chemin (sans les bonus achetés avec les éclats, rachetés à chaque fois)
  var RANG_REL = { boss: 4, r: 3, u: 2, c: 1 };
  // Reliques gardées par défaut : les plus rares d'abord, une seule de boss
  function reliquesParDefaut(p) {
    var S = D.SEMAINE, l = [], boss = 0;
    (p.reliques || []).filter(r => RELIQUES[r]).slice().sort((a, b) => RANG_REL[RELIQUES[b].rar] - RANG_REL[RELIQUES[a].rar]).forEach(r => {
      if (l.length >= S.reliquesMax) return;
      if (RELIQUES[r].rar === 'boss') { if (boss >= S.bossMax) return; boss++; }
      l.push(r);
    });
    return l;
  }
  function heroSemaine(p, choix) {
    var reliques = Array.isArray(choix) ? choix.filter(r => (p.reliques || []).indexOf(r) >= 0) : reliquesParDefaut(p);
    // Ni malédiction (le repos les efface), ni carte du Grimoire (on la choisit à chaque donjon)
    return { classe: p.classe, paquet: (p.paquet || []).filter(id => { var c = carte(id); return c && c.type !== 'malediction' && c.rar !== 'l'; }),
             reliques: reliques, pv: Math.max(0, Math.min(D.SEMAINE.pvMax, (p.pvMax || 0) - CLASSES[p.classe].pv - (p.bonusPv || 0))) };
  }
  // Commandes reçues : direction tenue (ou null au lâcher)
  function entree(e, nom, d) {
    var p = e.joueurs[nom];
    if (!p) return;
    if (d && DX[d]) { p.d = d; p.unPas = d; } else p.d = null;   // un toucher bref fait quand même un pas
  }

  // lire (3.42, demandé par l'utilisateur : « ça donne le temps de lire ») : ce message s'ouvre en fenêtre à fermer chez ce joueur (son nom), ces joueurs (tableau)
  // ou tous ceux qui le voient (true), au lieu de passer 4,5 s à côté de la croix. Pour ce qui se lit : trouvailles, issue d'un événement, pièce à risque.
  function annonce(e, txt, pour, lire) {
    var an = { id: ++e.seq, txt: txt, t: e.maintenant, pour: pour || null };
    if (lire) an.lire = lire;
    e.annonces.push(an);
    if (e.annonces.length > 6) e.annonces.shift();
  }
  function effet(e, salle, x, y, k) { e.effets.push({ id: ++e.seq, salle: salle, x: x, y: y, k: k, t: e.maintenant }); }
  function nomCp(p) { return p.cp && p.cp.n ? p.cp.n : p.surnom || p.nom; }
  function ennemiEn(e, salle, x, y) { return e.ennemis.find(m => m.salle === salle && m.x === x && m.y === y); }
  function aide(e, p, txt, lire) {
    if (e.maintenant < p.aideT) return;
    p.aideT = e.maintenant + 3000;
    annonce(e, txt, p.nom, lire ? p.nom : null);
  }
  function a(p, id) { return p.reliques.indexOf(id) >= 0; }
  function soigner(p, n) { if (p.fantome) return 0; var av = p.pv; p.pv = Math.min(p.pvMax, p.pv + n); return p.pv - av; }

  // ---------- Butin ----------
  function donnerOr(e, p, n) { p.or += n; }
  function donnerFiole(e, p, id, h) {
    id = id || auHasard(Object.keys(FIOLES).filter(f => !FIOLES[f].vallee), h);
    if (p.fioles.length >= p.fiolesMax) return null;
    p.fioles.push(id);
    return id;
  }
  function donnerRelique(e, p, id, h, rar, sansPv) {
    if (!id) {
      var l = Object.keys(RELIQUES).filter(r => RELIQUES[r].rar !== 'boss' && !RELIQUES[r].lieu && !a(p, r) && (!rar || RELIQUES[r].rar === rar));
      if (!l.length) l = Object.keys(RELIQUES).filter(r => RELIQUES[r].rar !== 'boss' && !RELIQUES[r].lieu && !a(p, r));
      if (!l.length) return null;
      id = auHasard(l, h);
    }
    if (a(p, id)) return null;
    p.reliques.push(id);
    if (id === 'pomme' && !sansPv) { p.pvMax += 8; p.pv += 8; }
    if (id === 'calice' && !sansPv) { p.pvMax += 20; p.pv = p.pvMax; }
    if (id === 'ceinture') p.fiolesMax++;
    if (id === 'grimoire') p.paquet.push('blessure');
    if (id === 'pierre' && !sansPv) melanger(p.paquet.map((c, k) => k).filter(k => ameliorable(p.paquet[k])), h || Math.random).slice(0, 3).forEach(k => { p.paquet[k] += '+'; });
    return id;
  }
  // Cartes rares des Terres (3.71) : 3 au choix ; une carte déjà au Grimoire revient améliorée (« + »), une carte améliorée ne revient plus
  function tirerRares(possedees, n, h) {
    possedees = possedees || [];
    var l = D.LEGENDAIRES.map(id => possedees.indexOf(id + '+') >= 0 ? null : possedees.indexOf(id) >= 0 ? id + '+' : id).filter(Boolean);
    return melanger(l, h || Math.random).slice(0, n || 3);
  }
  // Trois cartes au choix : surtout de la classe du compagnon ; les élites et les boss donnent des cartes plus rares
  // 5.27 (étude des récompenses, accord de l'utilisateur) : les rares deviennent rares (le boss n'en donne plus une à coup sûr) ;
  // environ une rare par donjon ; « rare » = vraiment des rares (lac gelé)
  var CHANCES = { normal: { c: 0.64, u: 0.35 }, elite: { c: 0.45, u: 0.52 }, boss: { c: 0, u: 0.92 }, marchand: { c: 0.45, u: 0.52 }, rare: { c: 0, u: 0 }, grimoire: { c: 0, u: 0.7 }, voyageur: { c: 0, u: 0.4 } };
  var CARTE_COMBAT = 0.4;    // 5.27 : un combat ordinaire n'offre une carte que 4 fois sur 10 (élites et boss : toujours)
  var OR_SANS_CARTE = 8;     // … sinon un peu plus d'or
  var SOIN_PASSER = 4;       // 5.27 : passer une carte du butin rend des PV (un paquet léger est un vrai choix)
  function aDeja(p, id) { return p.paquet.some(x => x === id || x === id + '+'); }
  // lieu (4.86) : l'identifiant du lieu où l'on est ; ses cartes à lui (CARTES[id].lieu) n'apparaissent que là, une fois sur trois une d'elles
  function tirerCartes(p, n, rang, h, lieu) {
    var ch = CHANCES[rang] || CHANCES.normal, l = [];
    var duLieu = lieu ? Object.keys(CARTES).filter(id => CARTES[id].lieu === lieu && !/\+$/.test(id) && !aDeja(p, id)) : [];   // 5.27 : pas une rare déjà au paquet
    if (duLieu.length && n > 1 && h() < 0.35) l.push(auHasard(duLieu, h));
    for (var essai = 0; l.length < n && essai < 60; essai++) {
      var r = h(), rar = r < ch.c ? 'c' : r < ch.c + ch.u ? 'u' : 'r';
      var classe = p.classe !== 'aucune' && h() < 0.7 ? p.classe : null;
      var libre = id => CARTES[id].cl === classe && !CARTES[id].lieu && l.indexOf(id) < 0 && !(CARTES[id].rar === 'r' && aDeja(p, id));
      var pool = Object.keys(CARTES).filter(id => CARTES[id].rar === rar && libre(id));
      if (!pool.length && rar === 'r') pool = Object.keys(CARTES).filter(id => CARTES[id].rar === 'u' && libre(id));   // toutes les rares déjà prises
      if (!pool.length) continue;
      l.push(auHasard(pool, h));
    }
    return l;
  }

  // ---------- Coffres ----------
  function ouvrirCoffre(e, S, x, y, p, h) {
    if (e.ennemis.some(m => m.salle === S.id)) { aide(e, p, '🔒 Le coffre est gardé : battez d\'abord les monstres de la pièce.'); return; }
    var c = S.coffres[idx(x, y)];
    poser(S, x, y, 'c'); e.carteV++;
    effet(e, S.id, x, y, 'coffre');
    var ici = Object.values(e.joueurs).filter(q => q.salle === S.id && !q.fantome);
    if (c === 'cle') { e.cles++; annonce(e, '🗝️ ' + nomCp(p) + ' trouve une petite clé !'); }
    else if (c === 'grandecle') { e.grandeCle = true; annonce(e, '🔑 ' + nomCp(p) + ' trouve la grande clé du boss !'); }
    else if (c === 'relique') {
      ici.forEach(q => { var r = donnerRelique(e, q, null, h); if (r) annonce(e, RELIQUES[r].ico + ' Trésor ! ' + nomCp(q) + ' trouve : ' + RELIQUES[r].nom + '. ' + RELIQUES[r].texte + '.', null, q.nom); });
    } else if (c === 'or') {
      var n = 25 + entier(h, 16);
      ici.forEach(q => donnerOr(e, q, n));
      annonce(e, '🪙 Un coffre plein d\'or : +' + n + ' or' + (ici.length > 1 ? ' chacun' : '') + ' !');
    } else if (typeof c === 'string' && c.indexOf('cache:') === 0) {
      // Cache d'un compagnon (4.55) : une relique (D.CACHE.relique), sinon de l'or et parfois une fiole ; et des poussières
      var PW = POUVOIRS[c.slice(6)] || { ico: '🐾' };
      e.poussiere += D.CACHE.poussieres;
      ici.forEach(q => {
        if (h() < D.CACHE.relique) { var rc = donnerRelique(e, q, null, h, h() < 0.6 ? 'c' : 'u'); if (rc) { annonce(e, PW.ico + ' Une cache ! ' + nomCp(q) + ' trouve : ' + RELIQUES[rc].ico + ' ' + RELIQUES[rc].nom + '. ' + RELIQUES[rc].texte + '.', null, q.nom); return; } }
        var fc = h() < D.CACHE.fiole ? donnerFiole(e, q, null, h) : null; donnerOr(e, q, D.CACHE.or);
        annonce(e, PW.ico + ' Une cache ! ' + nomCp(q) + ' trouve +' + D.CACHE.or + ' or' + (fc ? ' et ' + FIOLES[fc].ico + ' ' + FIOLES[fc].nom : '') + '.', null, q.nom);
      });
    } else { e.poussiere += 3; annonce(e, '✨ ' + nomCp(p) + ' trouve 3 poussières d\'étoile !'); }
  }

  // Grand coffre piégé (3.40) : on prévient d'abord ; il faut insister (encore dessus 1,2 s plus tard, ou y revenir) pour déclencher
  // l'embuscade : toute la pièce combat, surprise (Vulnérable). Les monstres battus, le coffre s'ouvre pour ceux qui sont là.
  var INSISTER = 1200;
  var PLACES = [[3, 3], [7, 3], [3, 5], [7, 5], [5, 6], [2, 4], [8, 4]];
  function ouvrirTresor(e, S, x, y, p, h) {
    h = h || Math.random;
    var T = D.RISQUES.tresor;
    if (e.ennemis.some(m => m.salle === S.id)) { aide(e, p, '🔒 Le coffre est gardé : battez d\'abord les monstres de la pièce.'); return; }
    if (!S.piege) {
      var cleP = e.etage + ':' + S.id;
      if (p.piegeVu !== cleP) { p.piegeVu = cleP; p.piegeT = e.maintenant + INSISTER; p.aideT = 0; aide(e, p, '💰 Ce coffre sent le piège… Des monstres vont sûrement surgir. Fonce encore dedans si tu veux l\'ouvrir quand même.', true); return; }
      if (e.maintenant < p.piegeT) return;   // le doigt est resté sur la croix : on laisse le temps de lire
      S.piege = 1; e.carteV++;
      var libres = PLACES.filter(q => MARCHABLE[tuile(S, q[0], q[1])] && !Object.values(e.joueurs).some(j => j.salle === S.id && Math.abs(j.x - q[0]) + Math.abs(j.y - q[1]) < 1));
      auHasard(lieuDe(e).rencontres, h).slice(0, libres.length).forEach((type, i) => creerMonstre(e, type, S.id, libres[i][0], libres[i][1], h));
      annonce(e, '💥 C\'était un piège ! Des monstres surgissent autour de ' + nomCp(p) + ' !');
      e.embuscade = S.id;
      demarrerCombat(e, S.id, h);
      delete e.embuscade;
      return;
    }
    poser(S, x, y, 't'); e.carteV++;
    effet(e, S.id, x, y, 'coffre');
    var ici = Object.values(e.joueurs).filter(q => q.salle === S.id && !q.fantome), n = T.or[0] + entier(h, T.or[1] - T.or[0] + 1);
    ici.forEach(q => { donnerOr(e, q, n); donnerFiole(e, q, null, h); });
    e.poussiere += T.poussiere;
    annonce(e, '💰 Le grand coffre s\'ouvre : +' + n + ' or' + (ici.length > 1 ? ' chacun' : '') + ', une fiole et ' + T.poussiere + ' poussières d\'étoile !', null, ici.map(q => q.nom));
  }

  // ---------- Salles spéciales : feu de camp, marchand, autel, escalier ----------
  function interagir(e, p, S, t, h) {
    if (t === 'F') {
      if (p.faits[S.id]) { aide(e, p, '🔥 Tu t\'es déjà reposé à ce feu.'); return; }
      p.menus.push({ type: 'feu', salle: S.id });
    } else if (t === 'M') {
      if (!p.boutiques[S.id]) p.boutiques[S.id] = creerBoutique(e, p, h);
      p.menus.push({ type: 'marchand', salle: S.id });
    } else if (t === 'A' || t === 'X' || t === 'U') {
      if (p.faits[S.id]) { aide(e, p, t === 'X' ? '🔮 Tu as déjà fait ton choix devant ce coffre.' : t === 'U' ? '✔️ Tu as déjà fait ton choix ici.' : '❓ Il n\'y a plus rien ici.'); return; }
      p.menus.push({ type: 'evenement', salle: S.id, id: S.evenement || 'fontaine' });
    } else if (t === 'E') {
      if (Object.keys(e.combats).length) { aide(e, p, '🪜 Attendez que tout le monde ait fini son combat.'); return; }
      // Le carrefour (4.56) : deux chemins vers l'étage suivant, celui prévu et un autre lieu de cet étage ; qui prend l'escalier choisit pour le groupe
      var cr = carrefour(e);
      if (cr) { if (!p.menus.some(m => m.type === 'carrefour')) p.menus.push({ type: 'carrefour', l: cr }); return; }
      annonce(e, '🪜 ' + nomCp(p) + ' descend l\'escalier : tout le groupe le suit !');
      etageSuivant(e);
    }
  }
  // Le carrefour (4.56, demandé par l'utilisateur) : à l'escalier, le lieu prévu pour l'étage suivant et un autre de cet étage (tirage fixe par donjon)
  function carrefour(e) {
    if (!Array.isArray(e.lieux) || e.faille || e.etage >= NB_ETAGES) return null;
    var E = D.ETAGES[e.etage], prevu = e.lieux[e.etage];
    if (!E || !D.LIEUX[prevu]) return null;
    var autres = E.lieux.filter(id => id !== prevu && D.LIEUX[id]);
    if (!autres.length) return null;
    var h = hasard(((e.graine | 0) ^ 0x2c1b3c6d) + e.etage * 613);
    return [prevu, auHasard(autres, h)];
  }
  function remise(p) { return a(p, 'bon') ? 0.8 : 1; }
  function creerBoutique(e, p, h) {
    var x = remise(p);
    var cartes = tirerCartes(p, 5, 'marchand', h, lieuDe(e).id).map(id => ({ id: id, prix: Math.round(D.PRIX[CARTES[id].rar] * (0.9 + h() * 0.2) * x), vendu: false }));
    var fioles = melanger(Object.keys(FIOLES).filter(f => !FIOLES[f].vallee), h).slice(0, 2).map(id => ({ id: id, prix: Math.round(D.PRIX.fiole * x), vendu: false }));
    var rl = Object.keys(RELIQUES).filter(r => RELIQUES[r].rar !== 'boss' && !RELIQUES[r].lieu && !a(p, r));
    return { cartes: cartes, fioles: fioles, relique: rl.length ? { id: auHasard(rl, h), prix: Math.round(D.PRIX.relique * x), vendu: false } : null };
  }
  function prixRetrait(p) { return Math.round((D.PRIX.retrait + 25 * (p.retraits || 0)) * remise(p)); }
  function soinFeu(e, p) { if (a(p, 'lampe')) return 0; return Math.round(p.pvMax * (e.peril >= 4 ? 0.2 : 0.3)) + (a(p, 'carte') ? 15 : 0); }

  // Choix dans la fenêtre ouverte du joueur (butin, feu de camp, marchand, autel, paquet)
  function choisir(e, nom, action, arg, h) {
    h = h || Math.random;
    var p = e.joueurs[nom], m = p && p.menus[0];
    if (!m) return 'Rien à choisir';
    arg = arg === undefined || arg === null ? null : +arg;
    function fermer() { p.menus.shift(); }
    function remplacer(n) { p.menus[0] = n; }
    if (m.type === 'butin' || m.type === 'choix') {
      if (action === 'prendre' && m.cartes[arg]) { p.paquet.push(m.cartes[arg]); fermer(); return null; }
      if (action === 'passer') {
        if (m.type === 'butin' && m.cartes.length) soigner(p, SOIN_PASSER);   // 5.27 : passer rend des PV
        if (m.type === 'choix' && m.ensuite) { remplacer(m.ensuite); return null; } fermer(); return null;
      }
      return 'Choix inconnu';
    }
    if (m.type === 'rejoindre') {
      fermer();
      return action === 'oui' ? rejoindre(e, p, m, h) : null;
    }
    if (m.type === 'carrefour') {
      if (action === 'rester') { fermer(); return null; }
      if (action !== 'lieu' || !m.l[arg] || !D.LIEUX[m.l[arg]]) return 'Choix inconnu';
      if (Object.keys(e.combats).length) return 'Attendez que tout le monde ait fini son combat';
      var Lc = D.LIEUX[m.l[arg]];
      e.lieux[e.etage] = m.l[arg]; fermer();
      annonce(e, '🪜 ' + nomCp(p) + ' choisit ' + Lc.ico + ' ' + Lc.nom + ' : tout le groupe le suit !');
      etageSuivant(e);
      return null;
    }
    if (m.type === 'reliqueBoss') {
      if (action === 'prendre' && m.choix[arg]) { donnerRelique(e, p, m.choix[arg], h); fermer(); return null; }
      return 'Choix inconnu';
    }
    if (m.type === 'feu') {
      if (action === 'repos') {
        var n = soigner(p, soinFeu(e, p)); p.faits[m.salle] = 1;
        annonce(e, '🔥 ' + nomCp(p) + ' se repose au coin du feu (+' + n + ' PV).');
        // Marteau de forgeron : le repos laisse aussi le temps d'améliorer une carte
        if (a(p, 'marteau') && p.paquet.some(ameliorable)) remplacer({ type: 'paquet', mode: 'ameliorer', salle: m.salle }); else fermer();
        return null;
      }
      if (action === 'aiguiser') { if (!p.paquet.some(ameliorable)) return 'Rien à améliorer'; remplacer({ type: 'paquet', mode: 'ameliorer', salle: m.salle, retour: m }); return null; }
      if (action === 'partir') { fermer(); return null; }
      return 'Choix inconnu';
    }
    if (m.type === 'marchand') {
      var b = p.boutiques[m.salle];
      if (action === 'carte' && b.cartes[arg] && !b.cartes[arg].vendu) {
        var o = b.cartes[arg]; if (p.or < o.prix) return 'Pas assez d\'or';
        p.or -= o.prix; o.vendu = true; p.paquet.push(o.id); return null;
      }
      if (action === 'fiole' && b.fioles[arg] && !b.fioles[arg].vendu) {
        var f = b.fioles[arg]; if (p.or < f.prix) return 'Pas assez d\'or';
        if (p.fioles.length >= p.fiolesMax) return 'Plus de place pour une fiole';
        p.or -= f.prix; f.vendu = true; p.fioles.push(f.id); return null;
      }
      if (action === 'relique' && b.relique && !b.relique.vendu) {
        if (p.or < b.relique.prix) return 'Pas assez d\'or';
        p.or -= b.relique.prix; b.relique.vendu = true; donnerRelique(e, p, b.relique.id, h); return null;
      }
      if (action === 'retrait') { if (p.or < prixRetrait(p)) return 'Pas assez d\'or'; remplacer({ type: 'paquet', mode: 'retirer', prix: prixRetrait(p), retour: m }); return null; }
      if (action === 'partir') { fermer(); return null; }
      return 'Choix inconnu';
    }
    if (m.type === 'paquet') {
      if (action === 'annuler') { if (m.retour) remplacer(m.retour); else fermer(); return null; }
      if (action !== 'carte' || !p.paquet[arg]) return 'Choix inconnu';
      var id = p.paquet[arg];
      if (m.mode === 'ameliorer') {
        if (!ameliorable(id)) return 'Cette carte ne peut pas être améliorée';
        p.paquet[arg] = id + '+';
        if (m.salle) p.faits[m.salle] = 1;
        if (m.retour && m.retour.type === 'feu') annonce(e, '⚒️ ' + nomCp(p) + ' améliore ' + carte(id).nom + '.');
        fermer(); return null;
      }
      if (m.mode === 'retirer') {
        if (m.prix) { if (p.or < m.prix) return 'Pas assez d\'or'; p.or -= m.prix; p.retraits = (p.retraits || 0) + 1; }
        p.paquet.splice(arg, 1);
        if (m.retour) remplacer(m.retour); else fermer();
        return null;
      }
      if (m.mode === 'copier') { if (carte(id).type === 'malediction') return 'Pas une malédiction !'; p.paquet.push(id); fermer(); return null; }
      if (m.mode === 'transformer') {
        if (carte(id).type === 'malediction') return 'Pas une malédiction !';
        var nv = null;
        for (var essai = 0; essai < 20 && (!nv || nv === carte(id).base); essai++) nv = tirerCartes(p, 1, 'marchand', h)[0];
        if (!nv) return 'Le chaudron ne veut pas de cette carte';
        p.paquet[arg] = nv;
        annonce(e, '🫕 ' + nomCp(p) + ' : ' + carte(id).nom + ' devient ' + carte(nv).nom + ' !', p.nom, p.nom);
        fermer(); return null;
      }
    }
    if (m.type === 'evenement') {
      if (action !== 'choix' || (arg !== 0 && arg !== 1)) return 'Choix inconnu';
      var err = evenement(e, p, m, arg, h);
      if (err) return err;
      p.faits[m.salle] = 1;
      return null;
    }
    return 'Choix inconnu';
  }
  function evenement(e, p, m, i, h) {
    var E = D.EVENEMENTS[m.id], dire = t => annonce(e, E.ico + ' ' + nomCp(p) + ' : ' + t, p.nom, p.nom);
    function fermer() { p.menus.shift(); }
    switch (m.id) {
      case 'fontaine':
        if (i === 0) dire('+' + soigner(p, Math.round(p.pvMax * 0.25)) + ' PV.');
        else { if (!donnerFiole(e, p, 'soin', h)) return 'Plus de place pour une fiole'; dire('une Fiole de soin.'); }
        fermer(); return null;
      case 'autel':
        if (i === 0) { p.pv = Math.max(1, p.pv - 9); var r = donnerRelique(e, p, null, h); dire(r ? RELIQUES[r].ico + ' ' + RELIQUES[r].nom + ' (' + RELIQUES[r].texte + ').' : 'l\'autel reste vide.'); }
        fermer(); return null;
      case 'grimoires':
        if (i === 0) { p.menus[0] = { type: 'choix', titre: 'Vieux grimoires : une carte', cartes: tirerCartes(p, 4, 'grimoire', h) }; return null; }
        p.menus[0] = { type: 'paquet', mode: 'retirer' }; return null;
      case 'enclume':
        if (i === 0) {
          var l = melanger(p.paquet.map((id, k) => k).filter(k => ameliorable(p.paquet[k])), h).slice(0, 2);
          l.forEach(k => { p.paquet[k] += '+'; });
          dire(l.length ? l.map(k => carte(p.paquet[k]).nom).join(' et ') + '.' : 'rien à forger.');
        } else { donnerOr(e, p, 45); dire('+45 or.'); }
        fermer(); return null;
      case 'coffre':
        if (i === 0) { donnerOr(e, p, 80); p.paquet.push('blessure'); dire('+80 or… et une Blessure.'); }
        fermer(); return null;
      case 'miroir':
        if (i === 0) { p.menus[0] = { type: 'paquet', mode: 'copier' }; return null; }
        p.pvMax += 5; p.pv += 5; dire('+5 PV max.'); fermer(); return null;
      case 'des':
        if (i === 0) {
          if (p.or < 30) return 'Pas assez d\'or';
          if (h() < 0.5) { p.or += 45; dire('🎲 gagné ! +45 or.'); } else { p.or -= 30; dire('🎲 perdu… −30 or.'); }
        }
        fermer(); return null;
      case 'champignons':
        if (i === 0) { p.pvMax += 6; p.pv = Math.max(1, p.pv + 1); dire('+6 PV max, mais un peu mal au ventre.'); }
        else { var f = donnerFiole(e, p, null, h); if (!f) return 'Plus de place pour une fiole'; dire(FIOLES[f].ico + ' ' + FIOLES[f].nom + '.'); }
        fermer(); return null;
      // ----- 3.40 -----
      case 'bivouac':
        if (i === 0) dire('+' + soigner(p, Math.round(p.pvMax * 0.4)) + ' PV.');
        else { donnerOr(e, p, 20); var fb = donnerFiole(e, p, null, h); dire('+20 or' + (fb ? ' et ' + FIOLES[fb].ico + ' ' + FIOLES[fb].nom : ' (plus de place pour la fiole)') + '.'); }
        fermer(); return null;
      case 'puits':
        if (i === 0) { if (p.or < 25) return 'Pas assez d\'or'; p.or -= 25; p.pvMax += 8; p.pv += 8; dire('+8 PV max.'); }
        else { donnerOr(e, p, 35); p.pv = Math.max(1, p.pv - 6); dire('+35 or, −6 PV.'); }
        fermer(); return null;
      case 'colporteur':
        if (i === 0) {
          if (p.or < 55) return 'Pas assez d\'or';
          var rc = donnerRelique(e, p, null, h);
          if (!rc) return 'Il n\'a plus rien pour toi';
          p.or -= 55; dire(RELIQUES[rc].ico + ' ' + RELIQUES[rc].nom + ' (' + RELIQUES[rc].texte + ').');
        }
        fermer(); return null;
      case 'sage':
        if (i === 0) { if (!p.paquet.some(ameliorable)) return 'Rien à améliorer'; p.menus[0] = { type: 'paquet', mode: 'ameliorer' }; return null; }
        donnerOr(e, p, 40); p.paquet.push('blessure'); dire('+40 or… et une Blessure.');
        fermer(); return null;
      case 'voyageur':
        if (i === 0) { p.pv = Math.max(1, p.pv - 8); p.menus[0] = { type: 'choix', titre: 'Le voyageur te remercie : une carte', cartes: tirerCartes(p, 3, 'voyageur', h) }; return null; }
        fermer(); return null;
      case 'idole':
        if (i === 0) { donnerOr(e, p, 90); p.pvMax = Math.max(10, p.pvMax - 6); p.pv = Math.min(p.pv, p.pvMax); dire('+90 or, −6 PV max.'); }
        fermer(); return null;
      case 'roue':
        if (i === 0) {
          var t = h(), rr = t >= 0.25 && t < 0.45 ? donnerRelique(e, p, null, h) : null;
          if (rr) dire('🎡 ' + RELIQUES[rr].ico + ' ' + RELIQUES[rr].nom + ' (' + RELIQUES[rr].texte + ').');
          else if (t < 0.45) { donnerOr(e, p, 60); dire('🎡 +60 or.'); }
          else if (t < 0.6) dire('🎡 tous les PV rendus (+' + soigner(p, p.pvMax) + ').');
          else if (t < 0.8) { p.pv = Math.max(1, p.pv - 8); dire('🎡 aïe… −8 PV.'); }
          else { p.paquet.push('blessure'); dire('🎡 une Blessure…'); }
        }
        fermer(); return null;
      case 'gardien':
        if (i === 0) {
          if (h() < 2 / 3) { donnerOr(e, p, 70); dire('+70 or, sans un bruit.'); }
          else { p.pv = Math.max(1, p.pv - 12); dire('il se réveille… −12 PV.'); }
        }
        fermer(); return null;
      // ----- Salles des lieux (4.55) -----
      case 'lieuCaves':
        if (i === 0) { donnerOr(e, p, 20); var f1 = donnerFiole(e, p, null, h); dire('+20 or' + (f1 ? ' et ' + FIOLES[f1].ico + ' ' + FIOLES[f1].nom : ' (plus de place pour la fiole)') + '.'); }
        else { donnerOr(e, p, 70); p.paquet.push('blessure'); dire('+70 or… et une Blessure.'); }
        fermer(); return null;
      case 'lieuCatacombes':
        if (i === 0) { var r1 = donnerRelique(e, p, null, h); p.paquet.push('doute'); dire((r1 ? RELIQUES[r1].ico + ' ' + RELIQUES[r1].nom + ' (' + RELIQUES[r1].texte + ')' : 'le sarcophage est vide') + ', et le 🌀 Doute.'); }
        else dire('+' + soigner(p, Math.round(p.pvMax * 0.15)) + ' PV.');
        fermer(); return null;
      case 'lieuForteresse':
        if (i === 0) { if (p.or < 30) return 'Pas assez d\'or'; p.or -= 30; p.pvMax += 5; p.pv += 5; dire('+5 PV max.'); }
        else {
          var la = melanger(p.paquet.map((id, k) => k).filter(k => ameliorable(p.paquet[k]) && carte(p.paquet[k]).type === 'attaque'), h).slice(0, 1);
          la.forEach(k => { p.paquet[k] += '+'; });
          dire(la.length ? la.map(k => carte(p.paquet[k]).nom).join(' et ') + '.' : 'rien à aiguiser.');
        }
        fermer(); return null;
      case 'lieuChampignonniere':
        if (i === 0) { p.pvMax += 6; p.pv = Math.max(1, p.pv - 2); dire('+6 PV max, mais −8 PV.'); }
        else { var f2 = donnerFiole(e, p, 'poison', h); if (f2) dire(FIOLES.poison.ico + ' ' + FIOLES.poison.nom + '.'); else { donnerOr(e, p, 25); dire('plus de place pour la fiole : tu revends les spores, +25 or.'); } }
        fermer(); return null;
      case 'lieuRiviere':
        if (i === 0) { e.revele = e.etage; donnerOr(e, p, 25); annonce(e, '🛶 ' + nomCp(p) + ' descend le courant : tout l\'étage est sur la carte ! +25 or.'); }
        else { var f3 = donnerFiole(e, p, 'soin', h); if (f3) dire('une Fiole de soin.'); else { donnerOr(e, p, 20); dire('plus de place pour la fiole : tu vends le poisson, +20 or.'); } }
        fermer(); return null;
      case 'lieuGlace':
        if (i === 0) { p.pv = Math.max(1, p.pv - 8); p.menus[0] = { type: 'choix', titre: 'Le lac gelé : une carte rare', cartes: tirerCartes(p, 3, 'rare', h) }; return null; }
        dire('+' + soigner(p, Math.round(p.pvMax * 0.15)) + ' PV.'); fermer(); return null;
      case 'lieuBibliotheque':
        if (i === 1) p.pv = Math.max(1, p.pv - 6);
        p.menus[0] = { type: 'paquet', mode: i === 0 ? 'copier' : 'retirer' }; return null;
      case 'lieuForges':
        if (i === 0) {
          p.pv = Math.max(1, p.pv - 8);
          var lf = melanger(p.paquet.map((id, k) => k).filter(k => ameliorable(p.paquet[k])), h).slice(0, 2);
          lf.forEach(k => { p.paquet[k] += '+'; });
          dire(lf.length ? lf.map(k => carte(p.paquet[k]).nom).join(', ') + '.' : 'rien à forger.');
        } else { donnerOr(e, p, 40); dire('+40 or.'); }
        fermer(); return null;
      case 'lieuHorloge':
        if (i === 0) { p.pv = Math.max(1, p.pv - 10); if (donnerRelique(e, p, 'sablier', h)) dire('⏳ le Sablier (' + RELIQUES.sablier.texte + ').'); else { donnerOr(e, p, 60); dire('tu as déjà un sablier : tu revends celui-ci, +60 or.'); } }
        else dire('+' + soigner(p, Math.round(p.pvMax * 0.15)) + ' PV.');
        fermer(); return null;
      case 'lieuTripot':
        if (i === 0) {
          if (p.or < 30) return 'Pas assez d\'or';
          p.or -= 30;
          var dt = 1 + Math.floor(h() * 6);
          if (dt === 6) { donnerOr(e, p, 60); dire('🎲 6 : le gros lot ! +60 or' + (donnerRelique(e, p, 'trefle', h) ? ' et 🍀 le Trèfle à quatre feuilles (' + RELIQUES.trefle.texte + ').' : '.')); }
          else if (dt >= 4) { donnerOr(e, p, 60); dire('🎲 ' + dt + ' : gagné, +60 or !'); } else dire('🎲 ' + dt + ' : perdu, la maison garde ta mise.');
        } else dire('+' + soigner(p, Math.round(p.pvMax * 0.15)) + ' PV.');
        fermer(); return null;
      case 'cartographe':
        if (i === 0) { if (p.or < 20) return 'Pas assez d\'or'; p.or -= 20; e.revele = e.etage; annonce(e, '🗺️ ' + nomCp(p) + ' achète le plan : tout l\'étage est sur la carte !'); }
        else { donnerOr(e, p, 12); dire('+12 or.'); }
        fermer(); return null;
      case 'chaudron':
        if (i === 0) { if (!p.paquet.some(id => carte(id).type !== 'malediction')) return 'Rien à y jeter'; p.menus[0] = { type: 'paquet', mode: 'transformer' }; return null; }
        dire('+' + soigner(p, 12) + ' PV.');
        fermer(); return null;
      case 'ratelier':
        p.paquet.push(i === 0 ? 'frappe+' : 'garde+'); dire(carte(i === 0 ? 'frappe+' : 'garde+').nom + ' dans le paquet.');
        fermer(); return null;
      case 'alchimiste':
        if (i === 0) {
          if (!p.fioles.length) return 'Tu n\'as pas de fiole';
          var ra = donnerRelique(e, p, null, h, 'c');
          if (!ra) return 'Il n\'a plus rien pour toi';
          p.fioles.shift(); dire(RELIQUES[ra].ico + ' ' + RELIQUES[ra].nom + ' (' + RELIQUES[ra].texte + ').');
        } else { var fa = donnerFiole(e, p, null, h); dire(fa ? FIOLES[fa].ico + ' ' + FIOLES[fa].nom + '.' : 'plus de place pour une fiole.'); }
        fermer(); return null;
      case 'coffremaudit':
        if (i === 0) {
          var rm = donnerRelique(e, p, null, h), mal = auHasard(D.RISQUES.maudit.maledictions, h);
          p.paquet.push(mal);
          dire((rm ? RELIQUES[rm].ico + ' ' + RELIQUES[rm].nom + ' (' + RELIQUES[rm].texte + ')' : 'le coffre est vide') + '… et la malédiction ' + carte(mal).ico + ' ' + carte(mal).nom + '.');
        }
        fermer(); return null;
    }
    fermer(); return null;
  }

  // ================== DÉPLACEMENTS ==================
  function bougerJoueur(e, p, h) {
    var now = e.maintenant, d = p.d || p.unPas;
    if (!d || now < p.pas) return;
    var c = e.combats[p.salle];
    if ((c && c.joueurs.indexOf(p.nom) >= 0) || p.menus.length) { p.unPas = null; return; }   // en combat ou devant une fenêtre : on ne bouge pas
    p.unPas = null; p.dir = d; p.pas = now + PAS;
    var v = DX[d], nx = p.x + v[0], ny = p.y + v[1], S = e.salles[p.salle];
    // On sort par une ouverture : pièce voisine
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) {
      var voisin = S.portes[d];
      if (!voisin) return;
      var P = PORTE[OPP[d]];
      p.salle = voisin; p.x = P[0]; p.y = P[1];
      decouvrir(e, p, voisin);
      if (p.pouvoir === 'flair' && e.salles[voisin].t.indexOf('s') >= 0 && !p.fantome) aide(e, p, '👃 ' + nomCp(p) + ' renifle… il y a un passage secret dans cette pièce !');
      return;
    }
    var t = tuile(S, nx, ny);
    if (MARCHABLE[t]) {
      if (!p.fantome && ennemiEn(e, p.salle, nx, ny)) { demarrerCombat(e, p.salle, h); return; }
      p.x = nx; p.y = ny;
      if (!p.fantome) ramasser(e, p);
      return;
    }
    if (p.fantome) return;
    var pw = PAR_OBSTACLE[t];
    if (pw) {
      if (p.pouvoir === pw) {
        poser(S, nx, ny, t === 'v' ? '=' : '.'); e.carteV++;
        effet(e, p.salle, nx, ny, pw);
        annonce(e, POUVOIRS[pw].ico + ' ' + nomCp(p) + ' ' + ESPECES[p.cp.e].action + ' !');
      } else if (t !== 's') aide(e, p, 'Il y a ' + POUVOIRS[pw].quoi + ' : il faut le pouvoir ' + POUVOIRS[pw].ico + ' ' + POUVOIRS[pw].nom + ' (' + POUVOIRS[pw].especes + ').');
      return;
    }
    if (t === 'L') {
      if (e.cles > 0) { e.cles--; poser(S, nx, ny, '.'); e.carteV++; effet(e, p.salle, nx, ny, 'porte'); annonce(e, '🔓 ' + nomCp(p) + ' ouvre la porte avec une petite clé.'); }
      else aide(e, p, '🔒 Porte fermée : il faut une petite clé (cherchez les coffres).');
    } else if (t === 'B') {
      if (e.grandeCle) { poser(S, nx, ny, '.'); e.carteV++; effet(e, p.salle, nx, ny, 'porte'); annonce(e, '🔑 La porte du boss s\'ouvre…'); }
      else aide(e, p, '👑 La porte du boss : il faut la grande clé (l\'élite ⭐ la garde).');
    } else if (t === 'G') {
      aide(e, p, Object.keys(e.joueurs).length > 1 ? '⛓️ Une grille : tenez-vous à deux sur les dalles en même temps pour l\'ouvrir.' : '⛓️ Une grille bien fermée…');
    } else if (t === 'C') ouvrirCoffre(e, S, nx, ny, p, h);
    else if (t === 'T') ouvrirTresor(e, S, nx, ny, p, h);
    else if (t === 'F' || t === 'M' || t === 'A' || t === 'X' || t === 'U' || t === 'E') interagir(e, p, S, t, h);
  }
  // Première entrée du groupe dans une pièce : on l'annonce (rôle de la pièce) ; les Bottes de marche soignent
  function decouvrir(e, p, voisin) {
    if (e.vues[voisin]) return;
    e.vues[voisin] = 1;
    var V = e.salles[voisin];
    if (V.boss) annonce(e, '👑 ' + nomCp(p) + ' entre dans l\'antre de ' + MONSTRES[lieuDe(e).boss].nom + ' !');
    else if (V.role === 'elite') { var el = e.ennemis.find(m => m.salle === voisin && m.trait); annonce(e, '⭐ Un élite garde cette pièce…' + (el ? ' ' + D.TRAITS[el.trait].ico + ' ' + D.TRAITS[el.trait].nom + ' !' : '')); }
    else if (V.role === 'feu') annonce(e, '🔥 Un feu de camp : on peut s\'y reposer.');
    else if (V.role === 'marchand') annonce(e, '🛒 Un marchand ambulant !');
    else if (V.role === 'defi') annonce(e, '💀 La salle du défi : un second élite et son butin. Rien n\'oblige à l\'affronter.', null, p.nom);
    else if (V.role === 'tresor') annonce(e, '💰 Un grand coffre, sans gardien… ça sent le piège.', null, p.nom);
    else if (V.role === 'lieu') { var EL = D.EVENEMENTS[V.evenement]; if (EL) annonce(e, EL.ico + ' ' + EL.titre + ' : ' + EL.texte, null, p.nom); }
    else if (V.role === 'maudit') annonce(e, '🔮 Un coffre maudit : une relique, contre une malédiction dans ton paquet. À toi de voir.', null, p.nom);
    // Bottes de marche : chaque pièce découverte soigne un peu
    Object.values(e.joueurs).forEach(q => { if (a(q, 'bottes') && !q.fantome) soigner(q, 2); });
  }
  function ramasser(e, p) {
    for (var i = e.objets.length - 1; i >= 0; i--) {
      var o = e.objets[i];
      if (o.salle !== p.salle || o.x !== p.x || o.y !== p.y) continue;
      if (o.type === 'poussiere') e.poussiere++;
      e.objets.splice(i, 1);
      effet(e, p.salle, p.x, p.y, o.type);
    }
  }
  function marchableEnnemi(e, m, x, y) {
    if (x < 1 || y < 1 || x > W - 2 || y > H - 2) return false;
    var t = tuile(e.salles[m.salle], x, y);
    if (!(MARCHABLE[t] || (t === 'v' && MONSTRES[m.type].vole))) return false;
    return !e.ennemis.some(o => o !== m && o.salle === m.salle && o.x === x && o.y === y);
  }
  function choisirDir(e, m, h) {
    var info = MONSTRES[m.type], dirs = ['h', 'b', 'g', 'd'];
    if ((info.taille || 1) > 1 && h() < 0.6) return null;   // les gros bougent peu
    if (h() < 0.3 && !info.chasse) return null;
    if (info.chasse && h() < 0.7) {
      var cible = null, dist = 1e9;
      Object.values(e.joueurs).forEach(p => {
        if (p.fantome || p.salle !== m.salle) return;
        var dd = Math.abs(p.x - m.x) + Math.abs(p.y - m.y);
        if (dd < dist) { dist = dd; cible = p; }
      });
      if (cible) {
        var ax = cible.x - m.x, ay = cible.y - m.y, l = [];
        if (ax) l.push(ax > 0 ? 'd' : 'g');
        if (ay) l.push(ay > 0 ? 'b' : 'h');
        if (Math.abs(ay) > Math.abs(ax)) l.reverse();
        for (var i = 0; i < l.length; i++) { var v = DX[l[i]]; if (marchableEnnemi(e, m, m.x + v[0], m.y + v[1])) return l[i]; }
      }
    }
    return dirs[Math.floor(h() * 4)];
  }

  // ================== COMBAT AUX CARTES ==================
  // Tous les joueurs vivants de la pièce contre tous ses monstres. À chaque tour : les monstres annoncent leur intention,
  // chaque joueur a 3 ⚡ et pioche 5 cartes, les joue quand il veut (effet immédiat) puis touche « Fin du tour ».
  // Quand tout le monde a fini (un absent finit tout seul), les monstres agissent, puis nouveau tour.
  function vivantsDe(e, c) { return c.joueurs.map(n => e.joueurs[n]).filter(p => p && !p.fantome && p.salle === c.salle); }
  function monstresDe(e, c) { return e.ennemis.filter(m => m.salle === c.salle); }
  function journal(c, t) { c.journal.push(t); if (c.journal.length > 14) c.journal.shift(); }
  // Journal détaillé (3.39, demandé par l'utilisateur : « qui, quoi, sur qui et combien ») : chaque action ouvre une ligne
  // { i: icône, a: qui agit, x: ce qu'il fait, r: [{ q: sur qui, v: combien, cl }] } ; chaque effet (fx) s'y ajoute tout seul.
  // cl : 'mal' (dégâts, rouge), 'soin' (vert), le reste (armure, états, malédictions…) en violet. Les anciennes lignes texte restent lisibles.
  var LIGNE = null;
  function ouvrir(c, ico, acteur, action) { LIGNE = { i: ico, a: acteur, x: action, r: [] }; journal(c, LIGNE); return LIGNE; }
  function fermer() { LIGNE = null; }
  // q : nom affiché ; k : qui exactement (nom du joueur ou numéro du monstre : deux « Gluant » restent distincts)
  function noter(q, v, cl, k) {
    if (!LIGNE) return;
    k = k === undefined ? q : k;
    var r = LIGNE.r, m = /^−(\d+)$/.exec(v), pa = /^🛡️(\d+)$/.exec(v);
    // Plusieurs coups sur la même cible : additionnés (« −12 ×2 »), de même pour la part parée par l'armure
    var meme = m && cl === 'mal' && r.find(x => x.k === k && x.cl === 'mal' && /^−\d+$/.test(x.v));
    if (meme) { meme.v = '−' + (parseInt(meme.v.slice(1), 10) + parseInt(m[1], 10)); meme.n = (meme.n || 1) + 1; return; }
    var par = pa && cl === 'neutre' && r.find(x => x.k === k && x.cl === 'neutre' && /^🛡️\d+$/.test(x.v));
    if (par) { par.v = '🛡️' + (parseInt(/\d+/.exec(par.v)[0], 10) + parseInt(pa[1], 10)); return; }
    if (r.length < 12) r.push({ q: q, k: k, v: v, cl: cl || 'mal' });
  }
  function nomQui(e, qui) {
    if (e.joueurs[qui]) return nomCp(e.joueurs[qui]);
    var m = e.ennemis.find(x => x.id === qui);
    return m ? nomMonstre(m) : '?';
  }
  function fx(e, c, qui, v, cl) { c.fx.push({ id: ++e.seq, qui: qui, v: v, cl: cl || 'mal', t: e.maintenant }); if (c.fx.length > 24) c.fx.shift(); noter(nomQui(e, qui), v, cl, qui); }
  function nomMonstre(m) { return MONSTRES[m.type].nom; }
  function ajouterEtat(cible, et, n) { cible.etats[et] = (cible.etats[et] || 0) + n; if (cible.etats[et] <= 0) delete cible.etats[et]; }

  function demarrerCombat(e, salle, h) {
    h = h || Math.random;
    if (e.combats[salle] || !e.ennemis.some(m => m.salle === salle)) return;
    var ms = e.ennemis.filter(m => m.salle === salle);
    var rang = ms.some(m => MONSTRES[m.type].rang === 'boss') ? 'boss' : ms.some(m => MONSTRES[m.type].rang === 'elite') ? 'elite' : 'normal';
    var c = e.combats[salle] = { id: ++e.seq, salle: salle, tour: 0, joueurs: [], fini: {}, journal: [], fx: [], pret: 0, rang: rang, poussiere: 0 };
    if (e.embuscade === salle) c.embuscade = 1;
    ms.forEach(m => { m.armure = m.trait === 'blinde' ? valTrait(e, m) : 0; m.etats = {}; m.k = 0; m.mem = m.mem || {}; delete m.mem.enrage; m.intention = null; });
    var noms = ms.map(nomMonstre);
    annonce(e, (rang === 'boss' ? '👑 ' : rang === 'elite' ? '⭐ ' : '⚔️ ') + 'Combat ! ' + noms.filter((n, i) => noms.indexOf(n) === i).join(', ') + ' !');
    nouveauTour(e, c, h);
    if (e.combats[salle]) proposerRenfort(e, c);
  }
  // Renfort (3.81, demandé par l'utilisateur) : un ami dans une pièce voisine, par un passage ouvert, est invité à rejoindre
  // le combat tout de suite (fenêtre « rejoindre », en tête de ses fenêtres). Sinon, comme avant : il entre à pied et regarde un tour.
  function porteVers(e, depuis, vers) {
    var S = e.salles[depuis], V = e.salles[vers];
    var d = S && Object.keys(S.portes).find(k => S.portes[k] === vers);
    if (!d || !V) return null;
    var P = PORTE[d], Q = PORTE[OPP[d]];
    return MARCHABLE[tuile(S, P[0], P[1])] && MARCHABLE[tuile(V, Q[0], Q[1])] ? d : null;
  }
  function proposerRenfort(e, c) {
    Object.values(e.joueurs).forEach(q => {
      if (q.fantome || q.salle === c.salle || e.combats[q.salle] || !porteVers(e, q.salle, c.salle)) return;
      if (q.menus.some(m => m.type === 'rejoindre')) return;
      q.menus.unshift({ type: 'rejoindre', salle: c.salle, combat: c.id, rang: c.rang, depuis: q.salle });
    });
  }
  function rejoindre(e, q, m, h) {
    var c = e.combats[m.salle], d = c && c.id === m.combat && q.salle === m.depuis && !q.fantome && !e.combats[q.salle] && porteVers(e, q.salle, m.salle);
    if (!d) return 'Ce combat est déjà fini';
    var P = PORTE[OPP[d]];
    q.salle = m.salle; q.x = P[0]; q.y = P[1]; q.d = null; q.unPas = null;
    decouvrir(e, q, m.salle);
    annonce(e, '🛡️ ' + nomCp(q) + ' accourt en renfort !');
    // Les monstres vont jouer : il entrera au tour suivant (nouveauTour l'ajoute), comme quelqu'un qui arrive à pied
    if (c.pret) return null;
    var avant = LIGNE; LIGNE = null;
    entrerEnCombat(e, c, q, h);
    ajusterPv(e, c);
    debutTour(e, c, q, h);
    LIGNE = avant;
    return null;
  }
  function entrerEnCombat(e, c, p, h) {
    c.joueurs.push(p.nom); p.d = null; p.unPas = null;
    p.menus = p.menus.filter(m => m.type !== 'rejoindre');
    p.pioche = melanger(p.paquet, h); p.main = []; p.glace = []; p.gardees = []; p.marque = null; p.garderTout = false; p.defausse = []; p.epuisees = []; p.armure = 0; p.etats = {}; p.joues = 0; p.tourCombat = 0;
    if (a(p, 'gant')) ajouterEtat(p, 'force', 1);
    if (a(p, 'collier')) ajouterEtat(p, 'epines', 3);
    p.dentPrete = a(p, 'dent'); p.amulettePrete = a(p, 'amulette'); p.reserve = 0;
    p.deAttente = null; p.deForce = 0; p.trefleFait = false;   // Tripot (4.86) : dé en attente de relance, dé imposé, trèfle utilisé
    p.murs = {}; p.invoc = [];   // 3.71 : cartes qui mûrissent, alliés invoqués
    monstresDe(e, c).forEach(m => {
      if (a(p, 'monocle') && !m.etats.vuln) ajouterEtat(m, 'vuln', 1);
      if (a(p, 'clochette') && !m.etats.faible) ajouterEtat(m, 'faible', 1);
      if (a(p, 'braises') && !m.etats.brule) ajouterEtat(m, 'brule', 4);
      if (a(p, 'dard') && !m.etats.poison) ajouterEtat(m, 'poison', 3);
      if (a(p, 'balance')) ajouterEtat(m, 'force', 1);
    });
    // Embuscade (grand coffre piégé) : pris par surprise
    if (c.embuscade) affaiblir(e, c, p, 'vuln', D.RISQUES.tresor.vuln);
  }
  // Un état néfaste posé sur un joueur : l'Amulette pare le premier de chaque combat
  function affaiblir(e, c, q, et, n) {
    if (q.amulettePrete) { q.amulettePrete = false; fx(e, c, q.nom, '🧿 paré', 'neutre'); return; }
    ajouterEtat(q, et, n); fx(e, c, q.nom, ETATS[et].ico + n, 'etat');
  }
  function piocher(e, p, n, h) {
    for (var i = 0; i < n; i++) {
      if (p.main.length >= MAIN_MAX) return;
      if (!p.pioche.length) { if (!p.defausse.length) return; p.pioche = melanger(p.defausse, h); p.defausse = []; }
      p.main.push(p.pioche.pop());
    }
  }
  // Règle du lieu « Marée » (Rivière souterraine) : aux tours pairs, marée haute = l'état « maree » sur tous ceux du combat (tous les coups −25 %, voir calculer)
  function maree(e, c) {
    var R = regleLieu(e);
    if (!R || !R.maree) return;
    var haute = c.tour % 2 === 0;
    monstresDe(e, c).concat(c.joueurs.map(n => e.joueurs[n]).filter(Boolean)).forEach(x => { if (haute) x.etats.maree = 1; else delete x.etats.maree; });
    if (c.tour > 1) journal(c, haute ? '🌊 Marée haute : tous les coups −25 % ce tour-ci.' : '🏖️ Marée basse : les coups font tous leurs dégâts.');
    c.maree = haute;
  }
  // Règle du lieu « Braises » (Forges, 3.79) : au début de chaque tour, Brûlure à tout le monde (joueurs vivants et monstres).
  // Posée avant le début du tour des joueurs : ils la paient aussitôt (tickDot), les monstres au début de leur action.
  function braises(e, c) {
    var R = regleLieu(e);
    if (!R || !R.brule) return;
    var avant = LIGNE;
    ouvrir(c, R.ico, 'Les forges', 'braises');
    vivantsDe(e, c).forEach(q => affaiblir(e, c, q, 'brule', R.brule));
    var bm = R.bruleM || R.brule;
    monstresDe(e, c).forEach(m => { ajouterEtat(m, 'brule', bm); noter(nomMonstre(m), '🔥+' + bm, 'etat', m.id); });
    fermer(); LIGNE = avant;
  }
  // Règle du lieu « Engelures » (Grotte de glace, 3.43) : au début du tour, après la pioche, une carte de la main gèle (au hasard, jamais une malédiction),
  // plus une par Givre ❄️ posé par les monstres. Gelée = rangée dans p.glace : elle ne se joue pas, ne part pas à la défausse, et revient dans la main au tour suivant.
  function geler(e, c, p, h) {
    var R = regleLieu(e), n = (R && R.gel ? R.gel : 0) + (p.etats.givre || 0), noms = [];
    delete p.etats.givre;
    for (var k = 0; k < n; k++) {
      var possibles = [];
      p.main.forEach((id, i) => { var kk = carte(id); if (kk && kk.type !== 'malediction') possibles.push(i); });
      if (!possibles.length) break;
      var i = possibles[entier(h, possibles.length)];
      noms.push(carte(p.main[i]).nom);
      p.glace.push(p.main.splice(i, 1)[0]);
    }
    if (noms.length) { var avant = LIGNE; ouvrir(c, '❄️', nomCp(p), 'engelures'); noter(nomCp(p), '❄️ ' + noms.join(', ') + ' gelée' + (noms.length > 1 ? 's' : ''), 'etat'); LIGNE = avant; }
  }
  function nouveauTour(e, c, h) {
    c.tour++; c.fini = {}; c.pret = 0;
    // Les joueurs vivants arrivés dans la pièce rejoignent le combat
    Object.values(e.joueurs).forEach(p => { if (p.salle === c.salle && !p.fantome && c.joueurs.indexOf(p.nom) < 0) entrerEnCombat(e, c, p, h); });
    c.joueurs = c.joueurs.filter(n => e.joueurs[n] && e.joueurs[n].salle === c.salle);
    ajusterPv(e, c);
    // Ce qui a été joué au tour d'avant (3.80) : certains monstres y réagissent (c.prec = { attaque: n, defense: n… })
    c.prec = c.types || {}; c.types = {};
    maree(e, c);
    braises(e, c);
    // Protecteur (trait, 4.54) : ses alliés gagnent de l'armure au début de chaque tour
    monstresDe(e, c).filter(m => m.trait === 'protecteur').forEach(m => {
      var n = valTrait(e, m), l = monstresDe(e, c).filter(x => x !== m);
      if (!l.length) return;
      var avant = LIGNE; ouvrir(c, '🛡️', nomMonstre(m), 'protège les siens');
      l.forEach(x => { x.armure += n; fx(e, c, x.id, '+' + n + ' 🛡️', 'bouclier'); });
      LIGNE = avant;
    });
    // Intentions des monstres (annoncées avant que les joueurs jouent)
    var cibles = vivantsDe(e, c);
    monstresDe(e, c).forEach(m => {
      var M = MONSTRES[m.type], ph = m.mem.phase || 1;
      // Boss en deux phases (3.79) : sous le seuil de PV, son prochain tour est la transition (annoncée comme un coup), puis l'ia reçoit c.phase = 2
      if (M.phase2 && ph < 2 && m.pv <= m.pvMax * M.phase2.seuil) m.intention = Object.assign({ phase: 2 }, M.phase2.transition);
      else m.intention = M.ia(m, { k: m.k, h: h, nb: monstresDe(e, c).length, dernier: m.mem.dernier, phase: ph, prec: c.prec });
      m.cible = cibles.length ? auHasard(cibles, h).nom : null;
    });
    vivantsDe(e, c).forEach(p => debutTour(e, c, p, h));
    verifierFin(e, c, h);
  }
  function debutTour(e, c, p, h) {
    p.tourCombat = (p.tourCombat || 0) + 1;
    var premier = p.tourCombat === 1;
    if (!p.etats.carapace) p.armure = 0;
    tickDot(e, c, p);
    if (p.fantome) return;
    var en = ENERGIE + (p.etats.accel || 0) + (a(p, 'couronne') ? 1 : 0) + (a(p, 'lampe') ? 1 : 0) + (a(p, 'grimoire') ? 1 : 0) + (a(p, 'masque') ? 1 : 0) + (a(p, 'balance') ? 1 : 0);
    if (p.reserve) { en += p.reserve; p.reserve = 0; }   // Gemme d'énergie
    if (p.etats.elan) en++;   // Essence de faille (3.71)
    if (premier && a(p, 'lanterne')) en++;
    var RT = regleLieu(e);   // « Temps détraqué » (Tour de l'horloge, 3.80) : plus d'énergie, moins de cartes
    if (RT && RT.energie) en += RT.energie;
    if (a(p, 'sablier') && p.tourCombat % 3 === 0) en++;
    p.energie = en; p.joues = 0;
    if (premier && a(p, 'ancre')) p.armure += 10;
    if (a(p, 'ecu')) p.armure += 2;
    var n = MAIN + (a(p, 'sceptre') ? 1 : 0) - (a(p, 'couronne') ? 1 : 0) + (premier && a(p, 'sac') ? 2 : 0) + (RT && RT.pioche || 0);
    if (!p.glace) p.glace = [];
    if (p.glace.length) { p.main = p.main.concat(p.glace); p.glace = []; }   // les cartes gelées au tour d'avant dégèlent
    if (p.gardees && p.gardees.length) { p.main = p.main.concat(p.gardees); p.gardees = []; }   // cartes gardées (Marque-page, Prévoyance)
    piocher(e, p, n, h);
    geler(e, c, p, h);
    if (p.etats.brasier) { ouvrir(c, ETATS.brasier.ico, nomCp(p), ETATS.brasier.nom); monstresDe(e, c).forEach(m => infliger(e, c, m, p.etats.brasier, null)); fermer(); }
    if (p.etats.fleau) { ouvrir(c, ETATS.fleau.ico, nomCp(p), ETATS.fleau.nom); monstresDe(e, c).forEach(m => { ajouterEtat(m, 'poison', p.etats.fleau); noter(nomMonstre(m), '☠️+' + p.etats.fleau, 'etat', m.id); }); fermer(); }
    // Feux follets invoqués (3.71) : chacun frappe un monstre au hasard, puis s'use
    (p.invoc || []).filter(v => v.t === 'follet').forEach(v => {
      var l = monstresDe(e, c); if (!l.length) return;
      ouvrir(c, '✨', 'Feu follet de ' + nomCp(p), 'flamme'); infliger(e, c, auHasard(l, h), v.n, null, false); fermer();
      v.x--;
    });
    if (p.invoc) p.invoc = p.invoc.filter(v => v.t !== 'follet' || v.x > 0);
  }
  // Poison et brûlure au début du tour de qui les porte
  function tickDot(e, c, x) {
    var estJ = !!x.paquet;
    if (!x.etats.poison && !x.etats.brule) return;
    var avant = LIGNE;
    ouvrir(c, '⏳', estJ ? nomCp(x) : nomMonstre(x), x.etats.poison && x.etats.brule ? 'poison et brûlure' : x.etats.poison ? 'poison' : 'brûlure');
    if (x.etats.poison) {
      // À plusieurs, un monstre empoisonné perd moins de PV (POISON_GROUPE) ; le compteur baisse comme d'habitude
      var np = !estJ && nbGroupe(e) > 1 ? Math.max(1, Math.round(x.etats.poison * D.POISON_GROUPE)) : x.etats.poison;
      perdrePv(e, c, x, np, '☠️'); ajouterEtat(x, 'poison', -1);
    }
    if (x.etats.brule && (estJ ? !x.fantome : x.pv > 0)) {
      var eternel = !estJ && vivantsDe(e, c).some(q => q.etats.eternel);   // Foyer éternel (5.04) : la Brûlure des monstres baisse de 1
      if (!estJ) vivantsDe(e, c).forEach(q => { if (q.etats.cendres) { q.armure += q.etats.cendres; fx(e, c, q.nom, '+' + q.etats.cendres + ' 🛡️', 'bouclier'); } });   // Braises protectrices
      perdrePv(e, c, x, x.etats.brule, '🔥'); x.etats.brule = eternel ? x.etats.brule - 1 : Math.floor(x.etats.brule / 2); if (!x.etats.brule) delete x.etats.brule;
    }
    LIGNE = avant;
  }
  function perdrePv(e, c, x, n, ico) {
    x.pv -= n;
    fx(e, c, x.paquet ? x.nom : x.id, '−' + n + ' ' + ico);
    if (x.paquet) verifierKo(e, c, x); else if (x.pv <= 0) mortMonstre(e, c, x);
  }
  // Dégâts d'une attaque : force et faiblesse de qui frappe, vulnérabilité de la cible
  function calculer(source, cible, n, fixe) {
    if (!fixe && source) { n += source.etats.force || 0; if (source.etats.faible) n *= 0.75; if (source.etats.maree) n *= D.REGLES_LIEU.maree.maree; }   // marée haute : règle de la Rivière souterraine
    if (cible.etats.vuln) n *= 1.5;
    return Math.max(0, Math.floor(n));
  }
  // Inflige n dégâts déjà calculés : l'armure prend d'abord
  function infliger(e, c, cible, n, source, attaque) {
    if (cible.paquet ? cible.fantome : cible.pv <= 0) return 0;
    var coupM = attaque && source && !source.paquet && cible.paquet;   // un coup de monstre sur un joueur
    if (coupM && source.pv <= 0) return 0;   // un monstre tombé (collet, épines) ne frappe plus
    if (attaque && source && source.dentPrete) { n += 8; source.dentPrete = false; }   // Dent de dragon : le premier coup du combat
    // Collet (5.04, Ruse) : le monstre qui frappe déclenche le collet posé sous lui (avant l'esquive), puis frappe s'il tient encore debout
    if (coupM && source.etats.collet) {
      var nc = source.etats.collet; delete source.etats.collet;
      fx(e, c, source.id, '⛓️ collet', 'etat'); noter(nomMonstre(source), '⛓️ collet', 'etat', source.id);
      var mp = vivantsDe(e, c).reduce((t, q) => t + (q.etats.maitrepiege || 0), 0);
      if (mp) { ajouterEtat(source, 'vuln', 2); ajouterEtat(source, 'poison', mp); fx(e, c, source.id, '🎯2 ☠️' + mp, 'etat'); }
      infliger(e, c, source, nc, null, false);
      if (source.pv <= 0) return 0;
    }
    // Esquive (3.71) : un coup de monstre esquivé ne fait rien du tout (ni dégâts, ni épines)
    if (attaque && source && cible.paquet && cible.etats.esquive > 0 && n > 0) {
      ajouterEtat(cible, 'esquive', -1); fx(e, c, cible.nom, '💨 esquivé', 'neutre');
      if (cible.etats.ballet) cible.reserve = (cible.reserve || 0) + cible.etats.ballet;   // Ballet : +⚡ au tour suivant
      if (cible.etats.insaisi && !source.paquet) infliger(e, c, source, cible.etats.insaisi, null, false);   // Insaisissable
      return 0;
    }
    var bloque = Math.min(cible.armure || 0, n), reste = n - bloque;
    cible.armure -= bloque;
    // Contre-coup (5.04, Carapace) : ce que l'armure a encaissé pendant ce tour des monstres (Revanche, Représailles), et Rancœur
    if (coupM && bloque > 0) {
      if (!cible.enc || cible.enc.t !== c.tour || cible.enc.c !== c.id) cible.enc = { c: c.id, t: c.tour, n: 0 };
      cible.enc.n += bloque;
      if (cible.etats.rancoeur) infliger(e, c, source, Math.min(bloque, cible.etats.rancoeur), null, false);
    }
    // Golem de pierre (3.71) : après l'armure, il prend les coups à la place de son maître
    var golem = cible.paquet && reste > 0 && (cible.invoc || []).find(v => v.t === 'golem');
    if (golem) {
      var pris = Math.min(golem.pv, reste); golem.pv -= pris; reste -= pris;
      if (golem.pv <= 0) { cible.invoc = cible.invoc.filter(v => v !== golem); journal(c, '🗿 Le golem de ' + nomCp(cible) + ' s\'effondre.'); }
      if (reste) noter(nomQui(e, cible.nom), '🗿' + pris + ' pris par le golem', 'neutre', cible.nom);
      if (!reste) { fx(e, c, cible.nom, '🗿' + pris, 'neutre'); if (attaque && source && cible.etats.epines) infliger(e, c, source, cible.etats.epines, null, false); return 0; }
    }
    cible.pv -= reste;
    var qui = cible.paquet ? cible.nom : cible.id;
    fx(e, c, qui, reste ? '−' + reste : bloque ? '🛡️' + bloque : '0', reste ? 'mal' : 'neutre');
    if (reste && bloque) noter(nomQui(e, qui), '🛡️' + bloque, 'neutre', qui);   // journal : la part encaissée par l'armure
    if (attaque && source && cible.etats.epines) infliger(e, c, source, cible.etats.epines, null, false);
    if (attaque && source && source.paquet && reste > 0 && source.etats.venin && cible.pv > 0) ajouterEtat(cible, 'poison', source.etats.venin);
    // Traits des monstres (4.54)
    if (source && !source.paquet && source.trait === 'vampire' && cible.paquet && reste > 0 && source.pv > 0) {
      var gv = Math.min(source.pvMax - source.pv, Math.floor(reste * valTrait(e, source) / 100));
      if (gv > 0) { source.pv += gv; fx(e, c, source.id, '🩸+' + gv, 'soin'); }
    }
    if (!cible.paquet && cible.pv > 0 && cible.trait === 'enrage' && !cible.mem.enrage && cible.pv <= cible.pvMax / 2) {
      cible.mem.enrage = 1; ajouterEtat(cible, 'force', valTrait(e, cible));
      fx(e, c, cible.id, '😡💪+' + valTrait(e, cible), 'etat'); journal(c, '😡 ' + nomMonstre(cible) + ' enrage : +' + valTrait(e, cible) + ' Force !');
    }
    // Riposte : à la première attaque de chaque joueur, à chaque tour (sinon un élite qui encaisse vingt cartes tuerait à lui seul)
    var ripK = c.tour + ':' + (source && source.nom);
    if (attaque && source && source.paquet && !cible.paquet && cible.trait === 'riposte' && n > 0 && !source.fantome && (cible.mem.rip || {})[ripK] !== 1) {
      cible.mem.rip = {}; cible.mem.rip[ripK] = 1;
      fx(e, c, cible.id, '⚔️ riposte', 'etat'); infliger(e, c, source, valTrait(e, cible), null, false);
    }
    if (cible.paquet) verifierKo(e, c, cible);
    else if (cible.pv <= 0) mortMonstre(e, c, cible);
    return reste;
  }
  function verifierKo(e, c, p) {
    if (p.pv > 0 || p.fantome) return;
    if (a(p, 'trefle4') && !p.trefleUtilise) { p.trefleUtilise = true; p.pv = Math.max(1, Math.round(p.pvMax * 0.3)); journal(c, '☘️ Le trèfle à quatre feuilles sauve ' + nomCp(p) + ' !'); return; }
    p.pv = 0; p.fantome = true; p.reanim = 0; p.d = null; p.armure = 0;
    defausserTout(p);
    if (p.glace && p.glace.length) { p.defausse = p.defausse.concat(p.glace); p.glace = []; }
    if (p.gardees && p.gardees.length) { p.defausse = p.defausse.concat(p.gardees); p.gardees = []; }
    p.marque = null; p.garderTout = false; p.invoc = []; p.murs = {};
    journal(c, '👻 ' + nomCp(p) + ' est KO !');
    annonce(e, '👻 ' + nomCp(p) + ' est KO' + (Object.keys(e.joueurs).length > 1 ? ' : un Trèfle ou un ami à côté de lui hors combat le ranime !' : '…'));
  }
  function mortMonstre(e, c, m) {
    if (e.ennemis.indexOf(m) < 0) return;
    e.ennemis = e.ennemis.filter(x => x !== m);
    effet(e, m.salle, m.x, m.y, 'pouf');
    journal(c, '💨 ' + nomMonstre(m) + ' est vaincu !');
    var M = MONSTRES[m.type];
    rendreCartes(e, c, m);
    // Le gobelin rend ce qu'il a volé
    Object.keys(m.mem.vol || {}).forEach(n => { var q = e.joueurs[n]; if (q) { q.or += m.mem.vol[n]; journal(c, '🪙 ' + nomCp(q) + ' récupère ' + m.mem.vol[n] + ' or.'); } });
    c.poussiere += M.rang === 'boss' ? 4 + e.etage : M.rang === 'elite' ? 2 : 1;
    if (e.defi) e.defi.m = (e.defi.m || 0) + 1;
    // Ce qu'il laisse en mourant (le Sporion éclate : Vulnérable). Les durées ne s'ajoutent pas : trois sporions d'un coup ne font pas 3 tours.
    if (M.mort && M.mort.deb) vivantsDe(e, c).forEach(q => { var manque = M.mort.deb.n - (q.etats[M.mort.deb.e] || 0); if (manque > 0) affaiblir(e, c, q, M.mort.deb.e, manque); });
    // Trophée de chasse : pour ceux dont c'est encore le tour
    if (!c.pret) vivantsDe(e, c).forEach(p => { if (a(p, 'trophee') && !c.fini[p.nom]) { p.energie++; piocher(e, p, 1, Math.random); noter(nomCp(p), '🦌 ⚡+1 🃏+1', 'etat'); } });
  }
  // Cartes volées (3.80) : rendues à la défausse de leur propriétaire, s'il est encore dans le combat
  function rendreCartes(e, c, m) {
    Object.keys(m.mem.cartes || {}).forEach(n => {
      var q = e.joueurs[n], l = m.mem.cartes[n];
      if (q && l.length && c.joueurs.indexOf(n) >= 0) { q.defausse = q.defausse.concat(l); journal(c, '🃏 ' + nomCp(q) + ' récupère ' + l.map(id => carte(id).nom).join(', ') + '.'); }
    });
    delete m.mem.cartes;
  }
  function defausserTout(p) { p.defausse = p.defausse.concat(p.main); p.main = []; }

  // ---------- Effets d'une carte ou d'une fiole ----------
  function cibleMonstre(e, c, id, h) {
    var l = monstresDe(e, c);
    return l.find(m => m.id === id) || null;
  }
  var DE_COUP = null;   // Tripot (4.86) : le dé de la carte en train d'être jouée { coef, bonus } ; le bonus va au premier coup
  function appliquer(e, c, p, fxs, cible, h, fiole) {
    var ms = () => monstresDe(e, c), dc = DE_COUP, bonusPris = false;
    fxs.forEach(f => {
      if (f.deg !== undefined) {
        for (var i = 0; i < (f.x || 1); i++) {
          var l = f.tous ? ms() : [cible].filter(m => m && e.ennemis.indexOf(m) >= 0);
          var deg = f.deg;
          if (dc) { deg = Math.ceil(deg * dc.coef) + (bonusPris ? 0 : dc.bonus); }
          l.forEach(m => infliger(e, c, m, calculer(p, m, deg, f.fixe), p, !fiole));
          bonusPris = true;
        }
      } else if (f.armure) {
        var qui = cible && cible.paquet ? cible : p, n = p.etats.fragile ? Math.floor(f.armure * 0.75) : f.armure;
        qui.armure += n; fx(e, c, qui.nom, '+' + n + ' 🛡️', 'bouclier');
        if (qui === p && p.etats.ferronce && !fiole) { ajouterEtat(p, 'epines', p.etats.ferronce); fx(e, c, p.nom, '🌵+' + p.etats.ferronce, 'etat'); }   // Ronce de fer
      } else if (f.pioche) { piocher(e, p, f.pioche, h); noter(nomCp(p), '🃏+' + f.pioche, 'etat'); }
      else if (f.energie) { p.energie += f.energie; noter(nomCp(p), '⚡+' + f.energie, 'etat'); }
      // Pacte de sang : perte de PV payée par le joueur (ni armure, ni golem, jamais jusqu'au KO ; « sang » : pas de vibration de coup reçu)
      else if (f.perte) {
        var pp = Math.min(f.perte, p.pv - 1);
        if (pp > 0) { p.pv -= pp; fx(e, c, p.nom, '−' + pp + ' 🩸', 'sang'); if (p.etats.ardent) ms().forEach(m => infliger(e, c, m, p.etats.ardent, null, false)); }   // Cœur ardent (5.04)
      }
      else if (f.etat) {
        (f.tous ? ms() : [cible].filter(m => m && !m.paquet && e.ennemis.indexOf(m) >= 0)).forEach(m => {
          var n = f.n + (f.etat === 'brule' && p.etats.foyer ? p.etats.foyer : 0);
          ajouterEtat(m, f.etat, n); fx(e, c, m.id, ETATS[f.etat].ico + n, 'etat');
          if (f.etat === 'faible' && p.etats.mauvaisoeil) { p.armure += p.etats.mauvaisoeil; fx(e, c, p.nom, '+' + p.etats.mauvaisoeil + ' 🛡️', 'bouclier'); }   // Mauvais œil (5.04)
        });
      } else if (f.buff) { ajouterEtat(p, f.buff, f.n); fx(e, c, p.nom, ETATS[f.buff].ico + '+' + f.n, 'etat'); }
      else if (f.soin) {
        var q = cible && cible.paquet ? cible : p;
        if (q.fantome) { q.fantome = false; q.pv = 0; journal(c, '✨ ' + nomCp(q) + ' est ranimé !'); }
        var g = soigner(q, f.soin); fx(e, c, q.nom, '+' + g + ' ❤️', 'soin');
      } else if (f.special) special(e, c, p, f, cible, h);
      // « S'il meurt » (5.04, Bûcher) : effets donnés si le monstre visé est tombé
      else if (f.tue) { if (cible && !cible.paquet && cible.pv <= 0) appliquer(e, c, p, f.tue, null, h, fiole); }
    });
  }
  // Ce que l'armure du joueur a encaissé au dernier tour des monstres (5.04, Revanche) ; les maux d'un monstre (Coup de maître)
  function encaisse(c, p) { return p.enc && p.enc.c === c.id && p.enc.t === c.tour - 1 ? p.enc.n : 0; }
  function mauxDe(m) { return ['faible', 'vuln', 'fragile', 'poison', 'brule', 'collet'].filter(x => m.etats[x] > 0).length; }
  function special(e, c, p, f, m, h) {
    var vivant = x => x && e.ennemis.indexOf(x) >= 0;
    switch (f.special) {
      case 'attiser': if (vivant(m) && m.etats.brule) { m.etats.brule *= 2; fx(e, c, m.id, '🔥' + m.etats.brule, 'etat'); } break;
      case 'explosion': monstresDe(e, c).forEach(x => infliger(e, c, x, calculer(p, x, f.n) + (x.etats.brule || 0), p, true)); break;
      case 'armuredeg':
        (f.tous ? monstresDe(e, c) : [m].filter(vivant)).forEach(x => infliger(e, c, x, calculer(p, x, p.armure), p, true)); break;
      case 'doublearmure': p.armure *= 2; fx(e, c, p.nom, '🛡️' + p.armure, 'bouclier'); break;
      // Tripot (4.86) : Quitte ou double (pair = dégâts × 2, impair = rien) et Jackpot (total de n dés, chaque 6 en ajoute un)
      case 'quitte':
        if (vivant(m)) {
          var dq = lancerDe(e, p, h);
          montrerDes(e, c, p, [dq], dq % 2 ? 'rate' : 'double');
          noter(nomCp(p), '🎲 ' + dq + (dq % 2 ? ' : impair, rien' : ' : pair, double !'), 'etat');
          if (dq === 6) enerver(e, c);
          if (dq % 2 === 0) infliger(e, c, m, calculer(p, m, f.n * 2), p, true);
        }
        break;
      case 'jackpot':
        if (vivant(m)) {
          var lj = [], tot = 0, nd = f.n;
          for (var q = 0; q < nd && lj.length < 10; q++) { var dj = lancerDe(e, p, h); lj.push(dj); tot += dj; if (dj === 6) nd++; }
          montrerDes(e, c, p, lj, lj.indexOf(6) >= 0 ? 'explose' : 'normal');
          noter(nomCp(p), '🎰 ' + lj.join(' + ') + ' = ' + tot, 'etat');
          if (lj.indexOf(6) >= 0) enerver(e, c);
          infliger(e, c, m, calculer(p, m, tot), p, true);
        }
        break;
      case 'ricochet':
        for (var i = 0; i < f.x; i++) { var l = monstresDe(e, c); if (!l.length) break; var x = auHasard(l, h); infliger(e, c, x, calculer(p, x, f.n), p, true); }
        break;
      case 'danse': if (vivant(m)) infliger(e, c, m, calculer(p, m, f.n * p.joues), p, true); break;
      case 'traque': if (vivant(m)) { if (m.etats.vuln) { p.energie++; noter(nomCp(p), '⚡+1', 'etat'); } infliger(e, c, m, calculer(p, m, f.n), p, true); } break;
      case 'embuscade': if (vivant(m)) infliger(e, c, m, calculer(p, m, m.etats.poison ? f.n * 2 : f.n), p, true); break;
      // Interruption (3.47) : le monstre perd l'action qu'il avait annoncée, boss compris (choix de l'utilisateur) ; son cycle avance
      case 'assommer':
        if (vivant(m) && m.intention && !m.intention.assomme) { m.intention = { nom: '💫 Assommé', assomme: true, avant: m.intention.nom }; fx(e, c, m.id, '💫', 'etat'); }
        break;
      case 'prevoyance': p.garderTout = true; noter(nomCp(p), '📌 garde sa main', 'etat'); break;
      // Invocation (3.71) : un feu follet (x tours) ou un golem (n PV, ses PV s'ajoutent si l'on en a déjà un)
      case 'invoque':
        p.invoc = p.invoc || [];
        if (f.inv === 'golem') {
          var gl = p.invoc.find(v => v.t === 'golem');
          if (gl) { gl.pv += f.n; gl.pvMax = Math.max(gl.pvMax, gl.pv); } else p.invoc.push({ t: 'golem', pv: f.n, pvMax: f.n });
          noter(nomCp(p), '🗿 golem ' + f.n + ' PV', 'bouclier');
        } else { p.invoc.push({ t: 'follet', n: f.n, x: f.x || 3 }); noter(nomCp(p), '✨ feu follet', 'etat'); }
        break;
      // Fiole de renouveau (3.71) : Blessures et malédictions quittent le combat
      case 'purifier':
        var mau = id => { var kk = carte(id); return kk && kk.type === 'malediction'; }, nb = 0;
        ['main', 'pioche', 'defausse'].forEach(t => { p[t] = p[t].filter(id => { if (mau(id)) { p.epuisees.push(id); nb++; return false; } return true; }); });
        noter(nomCp(p), nb ? '🌱 ' + nb + ' malédiction' + (nb > 1 ? 's' : '') + ' chassée' + (nb > 1 ? 's' : '') : '🌱 rien à chasser', 'etat');
        break;
      case 'catalyse': if (vivant(m) && m.etats.poison) { m.etats.poison *= f.n; fx(e, c, m.id, '☠️' + m.etats.poison, 'etat'); } break;
      // Familles de cartes (5.04)
      case 'feujoie':
        var nb2 = monstresDe(e, c).filter(x => x.etats.brule).length * f.n, nf = p.etats.fragile ? Math.floor(nb2 * 0.75) : nb2;
        if (nf) { p.armure += nf; fx(e, c, p.nom, '+' + nf + ' 🛡️', 'bouclier'); }
        break;
      case 'revanche':
        (f.tous ? monstresDe(e, c) : [m].filter(vivant)).forEach(x => infliger(e, c, x, calculer(p, x, f.n + encaisse(c, p)), p, true)); break;
      case 'coupdetete': if (vivant(m)) infliger(e, c, m, calculer(p, m, f.n + (p.armure >= 10 ? f.b : 0)), p, true); break;
      case 'aiguillons': if (vivant(m)) infliger(e, c, m, calculer(p, m, f.b + f.n * (p.etats.epines || 0)), p, true); break;
      case 'enchaine': if (vivant(m)) infliger(e, c, m, calculer(p, m, f.n + f.b * (p.joues || 0)), p, true); break;
      case 'galipette':
        if (vivant(m)) infliger(e, c, m, calculer(p, m, f.n), p, true);
        if ((p.joues || 0) >= 2) { piocher(e, p, 1, h); noter(nomCp(p), '🃏+1', 'etat'); }
        break;
      case 'contrepied': if (vivant(m)) infliger(e, c, m, calculer(p, m, p.etats.esquive ? f.n * 2 : f.n), p, true); break;
      case 'bouquet': for (var bq = 0; bq < (p.joues || 0) && vivant(m); bq++) infliger(e, c, m, calculer(p, m, f.n), p, true); break;
      case 'sournois': if (vivant(m)) infliger(e, c, m, calculer(p, m, f.n + (m.etats.faible ? f.b : 0)), p, true); break;
      case 'coupmaitre': if (vivant(m)) infliger(e, c, m, calculer(p, m, f.n * mauxDe(m)), p, true); break;
    }
  }

  // Un joueur joue la carte n° i de sa main (effet immédiat)
  // Coût d'une carte pour ce joueur maintenant (3.64) : la règle « Savoir » (Bibliothèque interdite) rend gratuite la 3e carte du tour
  // Une carte qui coûte des PV (Pacte de sang) ne se joue pas si elle laisserait à 0 PV
  function manquePv(p, id) {
    var k = typeof id === 'string' ? carte(id) : id, n = k ? k.fx.reduce((t, f) => t + (f.perte || 0), 0) : 0;
    return !!(n && p && p.pv <= n);
  }
  function coutCarte(e, p, id) {
    var k = typeof id === 'string' ? carte(id) : id;
    if (!k || k.cout === null || k.cout === undefined) return k ? k.cout : null;
    var R = regleLieu(e);
    if (R && R.gratuite && p && (p.joues || 0) === R.gratuite - 1 && e.combats[p.salle]) return 0;
    return k.cout;
  }
  // Les effets d'une carte, mûrie s'il y a lieu : +murit.deg (ou .armure) par tour gardée en main
  function fxMuri(p, k) {
    var n = k.murit && p.murs ? p.murs[k.base] || 0 : 0;
    if (!n) return k.fx;
    return k.fx.map(f => f.deg !== undefined && k.murit.deg ? Object.assign({}, f, { deg: f.deg + n * k.murit.deg }) : f.armure && k.murit.armure ? Object.assign({}, f, { armure: f.armure + n * k.murit.armure }) : f);
  }
  function jouerCarte(e, nom, i, cibleId, h) {
    LIGNE = null;
    h = h || Math.random;
    var p = e.joueurs[nom], c = p && e.combats[p.salle];
    if (!c || p.fantome || c.joueurs.indexOf(nom) < 0) return 'Pas de combat';
    if (c.fini[nom] || c.pret) return 'Tour fini';
    if (p.deAttente) return 'Relance ou garde d\'abord ton dé';
    var id = p.main[i], k = id && carte(id);
    if (!k) return 'Carte inconnue';
    if (k.injouable) return 'Cette carte ne se joue pas';
    var cout = coutCarte(e, p, k);
    if (cout > p.energie) return 'Pas assez d\'énergie';
    if (manquePv(p, k)) return 'Pas assez de PV';
    var cible = null, ms = monstresDe(e, c);
    if (k.cible === 'monstre') {
      cible = ms.find(m => m.id === cibleId) || (ms.length === 1 ? ms[0] : null);
      if (!cible) return 'Choisis un monstre';
    } else if (k.cible === 'joueur') {
      var q = e.joueurs[cibleId], ranime = k.fx.some(f => f.soin);
      cible = q && c.joueurs.indexOf(q.nom) >= 0 && (!q.fantome || ranime) ? q : p;
    }
    // Tripot (4.86) : la carte d'attaque lance son dé ; sur un 1, on attend le choix du joueur (relancer pour 2 PV ou garder) avant de la jouer
    var de = null;
    if (desAttaque(e, k)) {
      var d1 = p.deForce || lancerDe(e, p, h), deja = !!p.deForce;
      p.deForce = 0;
      if (d1 === 1 && !deja) {
        p.deAttente = { i: i, id: id, cible: cible && cible.id ? cible.id : (cibleId || null) };
        montrerDes(e, c, p, [1], 'attente');
        return null;
      }
      var des = [d1], bonus = 0, cur = d1, R = regleLieu(e);
      while (cur === 6 && des.length < 8) { bonus += R.bonus; cur = lancerDe(e, p, h); des.push(cur); }
      de = { coef: d1 === 1 ? 0.5 : 1, bonus: bonus, des: des };
      montrerDes(e, c, p, des, d1 === 1 ? 'moitie' : bonus ? 'explose' : 'normal');
    }
    p.energie -= cout;
    p.main.splice(i, 1);
    if (p.marque === id && p.main.indexOf(id) < 0) p.marque = null;
    // Mûrir (3.71) : la carte a grandi pendant les tours où on l'a gardée en main
    var fxs = fxMuri(p, k), mur = p.murs && p.murs[k.base] || 0;
    if (p.murs) delete p.murs[k.base];
    ouvrir(c, k.ico, nomCp(p), k.nom + (mur ? ' (mûrie +' + mur * (k.murit.deg || k.murit.armure) + ')' : '') + (cout === 0 && k.cout > 0 ? ' (📖 gratuite)' : ''));
    if (de) {
      noter(nomCp(p), '🎲 ' + de.des.join(' → ') + (de.coef < 1 ? ' : ½' : de.bonus ? ' : +' + de.bonus : ''), 'etat');
      if (de.bonus) enerver(e, c);
      DE_COUP = de;
    }
    appliquer(e, c, p, fxs, cible, h, false);
    DE_COUP = null;
    // Écho (3.71) : la carte est jouée une seconde fois (pas celle qui donne l'Écho)
    if (p.etats.echo > 0 && !k.fx.some(f => f.buff === 'echo') && !p.fantome) {
      ajouterEtat(p, 'echo', -1); noter(nomCp(p), '🔔 écho', 'etat');
      if (k.cible !== 'monstre' || (cible && e.ennemis.indexOf(cible) >= 0) || monstresDe(e, c).length) {
        if (k.cible === 'monstre' && (!cible || e.ennemis.indexOf(cible) < 0)) cible = monstresDe(e, c)[0];
        appliquer(e, c, p, fxs, cible, h, false);
      }
    }
    p.joues++; p.jouesTotal = (p.jouesTotal || 0) + 1;
    if (!c.types) c.types = {};
    c.types[k.type] = (c.types[k.type] || 0) + 1;
    if (p.etats.rythme && p.joues >= 4) { var l = monstresDe(e, c); if (l.length) { var x = auHasard(l, h); infliger(e, c, x, p.etats.rythme, null, false); } }
    // Rage : une carte qui n'est pas une attaque met les monstres enragés en colère
    if (k.type !== 'attaque') ms.forEach(m => { if (m.etats.rage && e.ennemis.indexOf(m) >= 0) { ajouterEtat(m, 'force', m.etats.rage); fx(e, c, m.id, '😡+' + m.etats.rage, 'etat'); } });
    fermer();
    if (a(p, 'plume') && p.jouesTotal % 10 === 0) p.energie++;
    if (k.epuise || k.type === 'pouvoir') p.epuisees.push(id); else p.defausse.push(id);
    verifierFin(e, c, h);
    return null;
  }
  // ================== TRIPOT DES GOBELINS (4.86) : LES DÉS ==================
  // Un dé à 6 faces ; 🎲 Dés pipés le force à 6, 😈 Dés truqués à 1 (une fois chacun)
  function lancerDe(e, p, h) {
    if (p.etats.pipe > 0) { ajouterEtat(p, 'pipe', -1); return 6; }
    if (p.etats.pipemal > 0) { ajouterEtat(p, 'pipemal', -1); return 1; }
    return 1 + Math.floor(h() * 6);
  }
  // Une carte d'attaque qui inflige des dégâts lance le dé de la règle « Coup de dés »
  function desAttaque(e, k) {
    var R = regleLieu(e);
    return !!(R && R.relance && k.type === 'attaque' && k.fx.some(f => f.deg !== undefined));
  }
  // Un 6 : le videur et l'ogre de la caisse s'énervent (+1 Force)
  function enerver(e, c) {
    monstresDe(e, c).forEach(m => { if (MONSTRES[m.type].enerve) { ajouterEtat(m, 'force', 1); fx(e, c, m.id, '😤💪+1', 'etat'); } });
  }
  // Ce que l'écran montre : le dernier lancer du combat (qui, les dés, le résultat)
  function montrerDes(e, c, p, des, res) { c.de = { id: ++e.seq, qui: p.nom, des: des.slice(0, 8), res: res, t: e.maintenant }; }
  // Après un 1 : relancer (2 PV, ou gratuit une fois par combat avec le Trèfle) ou garder le 1. La carte est alors jouée.
  function relancerDe(e, nom, oui, h) {
    LIGNE = null;
    h = h || Math.random;
    var p = e.joueurs[nom], c = p && e.combats[p.salle], A = p && p.deAttente, R = regleLieu(e);
    if (!A || !c) return 'Pas de dé à relancer';
    if (oui) {
      var gratuit = a(p, 'trefle') && !p.trefleFait, prix = R && R.relance || 2;
      if (!gratuit && p.pv <= prix) return 'Pas assez de PV pour relancer';
      ouvrir(c, '🎲', nomCp(p), 'relance le dé');
      if (gratuit) { p.trefleFait = true; noter(nomCp(p), '🍀 gratuite', 'etat'); }
      else { p.pv -= prix; fx(e, c, p.nom, '−' + prix + ' 🩸', 'sang'); }
      fermer();
      p.deForce = 1 + Math.floor(h() * 6);   // la relance est un vrai lancer (ni pipé ni truqué)
    } else p.deForce = 1;
    p.deAttente = null;
    var i = p.main[A.i] === A.id ? A.i : p.main.indexOf(A.id);
    if (i < 0) { p.deForce = 0; return null; }
    var err = jouerCarte(e, nom, i, A.cible, h);
    if (err) p.deForce = 0;
    return err;
  }
  // Une fiole : à tout moment de son tour (la Fiole de soin aussi hors combat)
  function utiliserFiole(e, nom, i, cibleId, h) {
    LIGNE = null;
    h = h || Math.random;
    var p = e.joueurs[nom], id = p && p.fioles[i], F = id && FIOLES[id];
    if (!F || p.fantome) return 'Pas de fiole';
    var c = e.combats[p.salle];
    var enCombat = c && c.joueurs.indexOf(nom) >= 0;
    if (!enCombat) {
      if (!F.dehors) return 'Seulement en combat';
      var q = e.joueurs[cibleId];
      if (!q || q.fantome || q.salle !== p.salle) q = p;
      p.fioles.splice(i, 1);
      var g = soigner(q, F.fx[0].soin);
      annonce(e, F.ico + ' ' + nomCp(p) + ' boit une fiole : +' + g + ' PV' + (q !== p ? ' pour ' + nomCp(q) : '') + '.');
      return null;
    }
    if (c.fini[nom] || c.pret) return 'Tour fini';
    if (p.deAttente) return 'Relance ou garde d\'abord ton dé';
    var cible = null, ms = monstresDe(e, c);
    if (F.cible === 'monstre') { cible = ms.find(m => m.id === cibleId) || (ms.length === 1 ? ms[0] : null); if (!cible) return 'Choisis un monstre'; }
    else if (F.cible === 'joueur') { var r = e.joueurs[cibleId]; cible = r && !r.fantome && c.joueurs.indexOf(r.nom) >= 0 ? r : p; }
    p.fioles.splice(i, 1);
    ouvrir(c, F.ico, nomCp(p), F.nom);
    appliquer(e, c, p, F.fx, cible, h, true);
    fermer();
    verifierFin(e, c, h);
    return null;
  }
  // Marque-page (3.47) : choisir la carte de la main à garder pour le tour suivant (toucher encore = l'enlever)
  function marquer(e, nom, i) {
    var p = e.joueurs[nom], c = p && e.combats[p.salle];
    if (!c || p.fantome || c.joueurs.indexOf(nom) < 0 || c.fini[nom] || c.pret) return 'Pas maintenant';
    if (!a(p, 'marquepage')) return 'Il faut le Marque-page';
    var id = p.main[i], kk = id && carte(id);
    if (!kk) return 'Carte inconnue';
    if (kk.type === 'malediction') return 'Une malédiction ne se garde pas';
    p.marque = p.marque === id ? null : id;
    return null;
  }
  function jeterFiole(e, nom, i) { var p = e.joueurs[nom]; if (p && p.fioles[i]) p.fioles.splice(i, 1); }

  // Fin du tour d'un joueur : effets de fin de tour, la main part à la défausse
  function finTour(e, nom, h) {
    LIGNE = null;
    var p = e.joueurs[nom], c = p && e.combats[p.salle];
    if (!c || c.joueurs.indexOf(nom) < 0 || c.fini[nom] || p.fantome) return;
    if (p.deAttente) { relancerDe(e, nom, false, h); c = e.combats[p.salle]; if (!c || c.fini[nom] || p.fantome) return; }   // Tripot : le 1 est gardé
    var cape = a(p, 'cape') && p.energie > 0 ? 3 * p.energie : 0, maudites = p.main.map(carte).filter(k => k && k.finMain);
    if (p.etats.metal || (a(p, 'coeurpierre') && !p.armure) || p.etats.regen || cape || maudites.length) ouvrir(c, '⏹️', nomCp(p), 'fin de tour');
    if (p.etats.metal) { p.armure += p.etats.metal; fx(e, c, p.nom, '+' + p.etats.metal + ' 🛡️', 'bouclier'); }
    if (a(p, 'coeurpierre') && !p.armure) { p.armure += 6; fx(e, c, p.nom, '+6 🛡️', 'bouclier'); }
    if (cape) { p.armure += cape; fx(e, c, p.nom, '+' + cape + ' 🛡️', 'bouclier'); }
    if (a(p, 'gemme')) p.reserve = Math.min(2, p.energie);
    if (p.etats.regen) { var gr = soigner(p, p.etats.regen); if (gr) noter(nomCp(p), '+' + gr + ' ❤️', 'soin'); }
    // Malédictions encore en main (Fardeau, Doute)
    maudites.forEach(k => {
      if (p.fantome) return;
      if (k.finMain.pv) perdrePv(e, c, p, k.finMain.pv, k.ico);
      if (k.finMain.etat && !p.fantome) affaiblir(e, c, p, k.finMain.etat, k.finMain.n);
    });
    // Règle du lieu « Spores » (Champignonnière) : finir son tour sans armure = Poison
    var R = regleLieu(e);
    if (R && R.poison && !p.armure && !p.fantome) { if (!LIGNE) ouvrir(c, R.ico, nomCp(p), R.nom.toLowerCase()); affaiblir(e, c, p, 'poison', R.poison); }
    fermer();
    if (p.fantome) return;
    // Cartes gardées pour le tour suivant (3.47) : toute la main avec Prévoyance, sinon la carte marquée avec le Marque-page ; jamais une malédiction
    var gardees = [];
    if (p.garderTout) p.main = p.main.filter(id => { var kk = carte(id); if (kk && kk.type !== 'malediction') { gardees.push(id); return false; } return true; });
    else if (p.marque && a(p, 'marquepage')) { var jm = p.main.indexOf(p.marque); if (jm >= 0) gardees.push(p.main.splice(jm, 1)[0]); }
    p.marque = null; p.garderTout = false;
    // Les cartes qui mûrissent (3.71) restent en main et prennent un tour de plus
    p.main = p.main.filter(id => { var kk = carte(id); if (kk && kk.retenue) { gardees.push(id); return false; } return true; });
    gardees.forEach(id => { var kk = carte(id); if (kk && kk.retenue) { p.murs = p.murs || {}; p.murs[kk.base] = (p.murs[kk.base] || 0) + 1; } });
    if (gardees.length) {
      p.gardees = (p.gardees || []).concat(gardees);
      ouvrir(c, '🔖', nomCp(p), 'garde'); noter(nomCp(p), gardees.map(id => carte(id).nom).join(', '), 'etat'); fermer();
    }
    defausserTout(p);
    c.fini[nom] = 1;
  }
  // On attend tout le monde : quand tous les vivants ont fini (les absents finissent tout seuls), les monstres jouent 0,6 s plus tard
  function avancerCombat(e, c, h, absents) {
    if (!monstresDe(e, c).length) return finCombat(e, c, true, h);
    var vivants = vivantsDe(e, c);
    if (!vivants.length) return finCombat(e, c, false, h);
    vivants.forEach(p => { if (absents[p.nom]) finTour(e, p.nom, h); });
    if (!vivants.every(p => c.fini[p.nom])) { c.pret = 0; return; }
    if (!c.pret) { c.pret = e.maintenant || 1; return; }
    if (e.maintenant - c.pret < 600) return;
    tourMonstres(e, c, h);
  }
  function tourMonstres(e, c, h) {
    c.pret = 0;
    var spores = regleLieu(e);
    monstresDe(e, c).slice().forEach(m => {
      if (e.ennemis.indexOf(m) < 0) return;
      m.armure = 0;
      if (m.trait === 'blinde') { m.armure = valTrait(e, m); fx(e, c, m.id, '🔩+' + m.armure, 'bouclier'); }
      tickDot(e, c, m);
      if (e.ennemis.indexOf(m) < 0) return;
      var i = m.intention || { nom: '…' }, vivants = vivantsDe(e, c);
      if (!vivants.length) return;
      var cible = e.joueurs[m.cible];
      if (!cible || cible.fantome || cible.salle !== c.salle || c.joueurs.indexOf(cible.nom) < 0) cible = auHasard(vivants, h);
      var cibles = i.tous ? vivants : [cible];
      var nm = nomMonstre(m);
      ouvrir(c, MONSTRES[m.type].ico || '🟢', nm, i.nom);
      if (i.divise) {
        noter(nm, '➗ se divise en deux', 'etat', m.id); fermer();
        m.mem.divise = 1;
        var pv = Math.max(1, Math.floor(m.pv / 2)), pos = [[m.x - 1, m.y], [m.x + 1, m.y]];
        e.ennemis = e.ennemis.filter(x => x !== m);
        pos.forEach(q => { var n = creerMonstre(e, 'gluantmoyen', m.salle, q[0], q[1], h); n.pv = n.pvMax = pv; n.f = n.combatF = m.f; n.pvBase = pv / m.f; n.k = 0; n.intention = null; });
        return;
      }
      if (i.armure) { m.armure += i.armure; noter(nm, '+' + i.armure + ' 🛡️', 'bouclier', m.id); }
      if (i.force) { ajouterEtat(m, 'force', i.force); noter(nm, '💪+' + i.force, 'etat', m.id); }
      if (i.buffE) { ajouterEtat(m, i.buffE, i.buffN); noter(nm, (ETATS[i.buffE] ? ETATS[i.buffE].ico : '') + '+' + i.buffN, 'etat', m.id); }
      if (i.fureur) m.mem.fureur = 1;
      // Changement de phase (3.79) : il se libère de ses états néfastes et reprend son cycle au début
      if (i.phase) {
        m.mem.phase = i.phase; m.k = -1;   // remis à 0 par m.k++ en fin de tour
        if (i.purge) { ['poison', 'brule', 'faible', 'vuln', 'fragile', 'maree'].forEach(et => delete m.etats[et]); noter(nm, '✨ se libère de ses maux', 'etat', m.id); }
        var M2 = MONSTRES[m.type];
        if (M2.phase2 && M2.phase2.annonce) { journal(c, M2.phase2.annonce); annonce(e, M2.phase2.annonce); }
      }
      // Renforce tous les monstres du combat (3.79 : le Squelette forgeron, le Maître forgeron)
      if (i.armureAllies) monstresDe(e, c).forEach(x => { x.armure += i.armureAllies; noter(nomMonstre(x), '+' + i.armureAllies + ' 🛡️', 'bouclier', x.id); });
      if (i.forceAllies) monstresDe(e, c).forEach(x => { ajouterEtat(x, 'force', i.forceAllies); noter(nomMonstre(x), '💪+' + i.forceAllies, 'etat', x.id); });
      if (i.soin) { var gm = Math.min(m.pvMax, m.pv + i.soin) - m.pv; m.pv += gm; if (gm) noter(nm, '+' + gm + ' ❤️', 'soin', m.id); }
      if (i.soinPar) {
        var gs = Math.min(m.pvMax, m.pv + i.soinPar.n * monstresDe(e, c).filter(x => x.type === i.soinPar.type).length) - m.pv;
        m.pv += gs; if (gs) noter(nm, '+' + gs + ' ❤️', 'soin', m.id);
      }
      // Remonte le temps (3.80, Sablier vivant, Maître du Temps) : il retrouve les PV perdus depuis la fin de son dernier tour (plafonnés)
      if (i.rembobine && m.mem.pvPrec > m.pv) {
        var gr = Math.min(i.rembobine, m.mem.pvPrec - m.pv, m.pvMax - m.pv); m.pv += gr;
        if (gr) noter(nm, '⏪ +' + gr + ' ❤️', 'soin', m.id);
      }
      // Tripot (4.86) : les dés du monstre (des : n dés au lieu de sa moyenne) et le quitte ou double (pair = × 2, impair = rien)
      if (i.des && i.att) {
        var ld = []; for (var dd = 0; dd < i.des; dd++) ld.push(1 + Math.floor(h() * 6));
        var sd = ld.reduce((t, v) => t + v, 0);
        i = Object.assign({}, i, { att: sd }); noter(nm, '🎲 ' + ld.join(' + ') + ' = ' + sd, 'autre', m.id);
      }
      if (i.quitte && i.att) {
        var dm = 1 + Math.floor(h() * 6);
        i = Object.assign({}, i, { att: dm % 2 ? 0 : i.att * 2 }); noter(nm, '🎲 ' + dm + (dm % 2 ? ' : impair, raté !' : ' : pair, double !'), 'autre', m.id);
      }
      if (i.att) {
        for (var x = 0; x < (i.x || 1); x++) cibles.forEach(q => {
          if (q.fantome || e.ennemis.indexOf(m) < 0) return;
          infliger(e, c, q, calculer(m, q, attaqueMonstre(e, i, vivants.length)), m, true);
        });
      }
      // Vol de cartes (3.80, Coucou, Horloger, Maître du Temps) : le dessus de la pioche (sinon la défausse), jamais une malédiction ; rendues à sa mort
      if (i.volCarte) cibles.forEach(q => {
        if (q.fantome) return;
        var pris = [];
        for (var v = 0; v < i.volCarte; v++) {
          var tas = q.pioche.some(id => carte(id) && carte(id).type !== 'malediction') ? q.pioche : q.defausse;
          var ix = -1;
          for (var w = tas.length - 1; w >= 0; w--) { var kk = carte(tas[w]); if (kk && kk.type !== 'malediction') { ix = w; break; } }
          if (ix < 0) break;
          pris.push(tas.splice(ix, 1)[0]);
        }
        if (!pris.length) return;
        m.mem.cartes = m.mem.cartes || {}; m.mem.cartes[q.nom] = (m.mem.cartes[q.nom] || []).concat(pris);
        c.fx.push({ id: ++e.seq, qui: q.nom, v: '🃏−' + pris.length, cl: 'etat', t: e.maintenant }); if (c.fx.length > 24) c.fx.shift();
        noter(nomQui(e, q.nom), '🃏 ' + pris.map(id => carte(id).nom).join(', ') + ' volée' + (pris.length > 1 ? 's' : ''), 'autre', q.nom);
      });
      if (i.vol) cibles.forEach(q => { var n = Math.min(q.or, i.vol); if (!n) return; q.or -= n; m.mem.vol = m.mem.vol || {}; m.mem.vol[q.nom] = (m.mem.vol[q.nom] || 0) + n; fx(e, c, q.nom, '−' + n + ' 🪙', 'neutre'); });
      [i.deb, i.deb2].forEach(d => {
        if (!d) return;
        (d.tous ? vivantsDe(e, c) : [cible]).forEach(q => { if (!q.fantome) affaiblir(e, c, q, d.e, d.n); });
      });
      if (i.maudit) (i.tous ? vivantsDe(e, c) : [cible]).forEach(q => { for (var k = 0; k < i.maudit; k++) q.defausse.push('blessure'); fx(e, c, q.nom, '🩹+' + i.maudit, 'etat'); });
      if (i.appel) {
        var places = [[3, 3], [7, 3], [3, 5], [7, 5], [5, 6], [2, 4], [8, 4]];
        for (var k2 = 0; k2 < i.appel.n; k2++) {
          if (monstresDe(e, c).length >= 5) break;
          var pl = places.find(q => !e.ennemis.some(x => x.salle === c.salle && x.x === q[0] && x.y === q[1]));
          if (!pl) break;
          var nv = creerMonstre(e, i.appel.type, c.salle, pl[0], pl[1], h);
          nv.intention = null;
          if (c.maree) nv.etats.maree = 1;
          noter(nomMonstre(nv), '📣 arrive', 'etat', nv.id);
        }
      }
      // Règle du lieu « Spores » : un monstre qui finit son tour sans armure est empoisonné lui aussi
      if (spores && spores.poison && !m.armure && e.ennemis.indexOf(m) >= 0) { ajouterEtat(m, 'poison', spores.poison); noter(nm, '☠️+' + spores.poison, 'etat', m.id); }
      // Mèche (3.79, Braise vivante) : après son explosion, le monstre disparaît (sans compter comme vaincu)
      if (i.explose && e.ennemis.indexOf(m) >= 0) {
        e.ennemis = e.ennemis.filter(x => x !== m); effet(e, m.salle, m.x, m.y, 'pouf');
        noter(nm, '💥 explose et disparaît', 'etat', m.id); fermer(); journal(c, '💥 ' + nm + ' a explosé.');
        return;
      }
      fermer();
      m.k++; m.mem.dernier = i.nom; m.mem.pvPrec = m.pv;
    });
    // Fin du tour : les états qui durent baissent de 1
    var tous = monstresDe(e, c).concat(c.joueurs.map(n => e.joueurs[n]).filter(Boolean));
    tous.forEach(x => Object.keys(x.etats).forEach(et => { if (ETATS[et] && ETATS[et].dure) ajouterEtat(x, et, -1); }));
    if (!verifierFin(e, c, h)) nouveauTour(e, c, h);
  }
  // Victoire, défaite : renvoie vrai si le combat est fini
  function verifierFin(e, c, h) {
    if (!e.combats[c.salle]) return true;
    if (!monstresDe(e, c).length) { finCombat(e, c, true, h); return true; }
    if (!vivantsDe(e, c).length) { finCombat(e, c, false, h); return true; }
    return false;
  }
  function finCombat(e, c, gagne, h) {
    if (!e.combats[c.salle]) return;
    h = h || Math.random;
    delete e.combats[c.salle];
    Object.values(e.joueurs).forEach(q => { q.menus = q.menus.filter(m => m.type !== 'rejoindre' || m.combat !== c.id); });   // renfort devenu inutile
    var joueurs = c.joueurs.map(n => e.joueurs[n]).filter(p => p && p.salle === c.salle && !(e.combats[p.salle] && e.combats[p.salle] !== c));
    joueurs.forEach(p => { p.deAttente = null; p.deForce = 0; p.armure = 0; p.etats = {}; p.main = []; p.glace = []; p.gardees = []; p.marque = null; p.garderTout = false; p.pioche = []; p.defausse = []; p.epuisees = []; p.energie = 0; p.tourCombat = 0; p.invoc = []; p.murs = {}; });
    e.dernierCombat = { salle: c.salle, gagne: gagne, journal: c.journal.slice(-4), t: e.maintenant, id: c.id };
    if (!gagne) {
      monstresDe(e, c).forEach(m => { m.armure = 0; m.etats = {}; m.intention = null; delete m.mem.cartes; delete m.mem.pvPrec; });
      annonce(e, '👻 Le groupe est KO dans cette pièce… les monstres restent là.');
      return;
    }
    e.poussiere += c.poussiere;
    var rang = c.rang, ensemble = joueurs.length > 1;
    joueurs.forEach(p => {
      if (p.fantome) { p.fantome = false; p.pv = Math.max(1, Math.round(p.pvMax / 4)); }
      if (a(p, 'bandage')) soigner(p, 4);
      if (a(p, 'grigri')) { p.pvMax++; p.pv++; }
      if (ensemble) soigner(p, Math.round(p.pvMax * D.SOIN_GROUPE));
      var or = rang === 'boss' ? 55 + entier(h, 11) : rang === 'elite' ? 28 + entier(h, 9) : 12 + entier(h, 9);
      if (a(p, 'piece')) or += 12;
      donnerOr(e, p, or);
      var fiole = rang !== 'boss' && h() < (rang === 'elite' ? 0.5 : 0.35) ? donnerFiole(e, p, null, h) : null;
      // Défi (5.13) : la relique de boss (toutes donnent +1 ⚡) seulement à la fin d'un cycle ; les autres boss donnent une relique ordinaire
      var bossDefi = rang === 'boss' && e.defi && e.etage < NB_ETAGES;
      var relique = rang === 'elite' || bossDefi ? donnerRelique(e, p, null, h) : null;
      if (rang === 'boss' && !dernierEtage(e) && !bossDefi) {
        var bl = melanger(Object.keys(RELIQUES).filter(r => RELIQUES[r].rar === 'boss' && !a(p, r)), h).slice(0, 3);
        if (bl.length) p.menus.push({ type: 'reliqueBoss', choix: bl });
      }
      // 5.27 : un combat ordinaire n'offre une carte que de temps en temps (sinon un peu plus d'or)
      var avecCarte = rang !== 'normal' || h() < CARTE_COMBAT;
      if (!avecCarte) { donnerOr(e, p, OR_SANS_CARTE); or += OR_SANS_CARTE; }
      if (!(rang === 'boss' && dernierEtage(e))) p.menus.push({ type: 'butin', rang: rang, or: or, fiole: fiole, relique: relique, cartes: avecCarte ? tirerCartes(p, a(p, 'de') ? 4 : 3, rang, h, lieuDe(e).id) : [] });
    });
    if (ensemble) annonce(e, '❤️ Victoire à plusieurs : chacun reprend son souffle (+' + Math.round(D.SOIN_GROUPE * 100) + ' % des PV).');
    if (rang === 'boss') {
      if (dernierEtage(e)) {
        e.phase = 'fin'; e.fin = { gagne: true, t: e.maintenant, etage: e.etage };
        annonce(e, '🎉 ' + MONSTRES[lieuDe(e).boss].nom + (e.faille ? ' est vaincu : la faille se referme !' : ' est vaincue ! Le donjon est à vous !'));
      } else {
        var S = e.salles[c.salle];
        poser(S, CENTRE[0], CENTRE[1], 'E'); e.carteV++;
        annonce(e, '🎉 ' + MONSTRES[lieuDe(e).boss].nom + ' est vaincu ! Un escalier 🪜 descend vers l\'étage ' + ((e.defi ? e.defi.n : e.etage) + 1) + '.');
      }
    } else annonce(e, rang === 'elite' ? '⭐ L\'élite est vaincu !' : '🎉 Victoire ! La pièce est libre.');
  }

  // ---------- Un pas de simulation (dix fois par seconde) ----------
  function tick(e, maintenant, h, absents) {
    LIGNE = null;
    if (e.phase !== 'jeu') return;
    h = h || Math.random;
    var dt = e.maintenant ? Math.min(500, maintenant - e.maintenant) : 0;
    e.maintenant = maintenant;
    if (!e.debut) e.debut = maintenant;
    var joueurs = Object.values(e.joueurs);
    joueurs.forEach(p => bougerJoueur(e, p, h));
    // Monstres : ils ne bougent que dans les pièces où quelqu'un est en vie
    var occupees = {};
    joueurs.forEach(p => { if (!p.fantome) occupees[p.salle] = true; });
    e.ennemis.slice().forEach(m => {
      if (!occupees[m.salle] || e.combats[m.salle] || maintenant < m.pas) return;
      m.pas = maintenant + MONSTRES[m.type].vitesse * (0.85 + h() * 0.3);
      var d = choisirDir(e, m, h);
      if (!d) return;
      var v = DX[d];
      if (marchableEnnemi(e, m, m.x + v[0], m.y + v[1])) { m.x += v[0]; m.y += v[1]; m.dir = d; }
    });
    // Au contact (même case ou une des 8 cases autour) d'un monstre : combat dans la pièce
    joueurs.forEach(p => {
      if (p.fantome || e.combats[p.salle] || p.menus.length) return;
      if (e.ennemis.some(m => m.salle === p.salle && Math.max(Math.abs(m.x - p.x), Math.abs(m.y - p.y)) <= ((MONSTRES[m.type].taille || 1) > 1 ? 2 : 1))) demarrerCombat(e, p.salle, h);
    });
    Object.keys(e.combats).forEach(id => { if (e.combats[id]) avancerCombat(e, e.combats[id], h, absents || {}); });
    if (e.phase !== 'jeu') return;
    // Grilles : toutes les dalles de la pièce occupées en même temps
    Object.values(e.salles).forEach(S => {
      if (!S.dalles.length || S.t.indexOf('G') < 0) return;
      if (!S.dalles.every(c => joueurs.some(p => !p.fantome && p.salle === S.id && p.x === c[0] && p.y === c[1]))) return;
      S.t = S.t.replace(/G/g, '.'); e.carteV++;
      annonce(e, '⛓️ Clac ! La grille s\'ouvre.');
    });
    // Réanimation : un ami vivant juste à côté pendant 2 s
    joueurs.forEach(f => {
      if (!f.fantome) return;
      var ami = !e.combats[f.salle] && joueurs.some(p => !p.fantome && p.salle === f.salle && Math.abs(p.x - f.x) <= 1 && Math.abs(p.y - f.y) <= 1);
      f.reanim = ami ? f.reanim + dt : 0;
      if (f.reanim >= REANIMATION) {
        f.fantome = false; f.pv = Math.max(1, Math.round(f.pvMax / 4)); f.reanim = 0;
        annonce(e, '✨ ' + nomCp(f) + ' est ranimé !');
      }
    });
    // Tout le monde KO : fin
    if (joueurs.length && joueurs.every(p => p.fantome)) { e.phase = 'fin'; e.fin = { gagne: false, t: maintenant, etage: e.defi ? e.defi.n : e.etage }; annonce(e, 'Tout le groupe est KO…'); }
    e.effets = e.effets.filter(f => maintenant - f.t < 600);
    e.annonces = e.annonces.filter(a => maintenant - a.t < 5000);
  }

  // Ce qui change à chaque instant (sans les pièces, envoyées seulement quand elles changent)
  function etatMobile(e) {
    var r = {};
    Object.keys(e).forEach(k => { if (k !== 'salles') r[k] = e[k]; });
    return r;
  }
  function pieces(e) { return e.salles; }
  // Ce que fera vraiment l'intention d'un monstre contre ce joueur (force, faiblesse, vulnérabilité, péril)
  function degatsIntention(e, m, p) {
    var i = m.intention;
    if (!i || !i.att) return 0;
    var c = p && e.combats && e.combats[p.salle];
    return calculer(m, p || { etats: {} }, attaqueMonstre(e, i, c ? vivantsDe(e, c).length : 1));
  }
  // Dégâts qu'une carte d'attaque simple ferait sur ce monstre (affichage)
  function degatsCarte(p, id, m) {
    var k = carte(id), f = k && fxMuri(p, k).find(x => x.deg !== undefined);
    if (!f) return null;
    return calculer(p, m || { etats: {} }, f.deg) + (p.dentPrete ? 8 : 0);
  }

  return { encaisse: encaisse, mauxDe: mauxDe, graineDefi: graineDefi, cycleDefi: cycleDefi, W: W, H: H, GX: GX, GY: GY, PAS: PAS, DX: DX, PORTE: PORTE, MARCHABLE: MARCHABLE, POUVOIRS: POUVOIRS, ESPECES: ESPECES, MONSTRES: MONSTRES,
           D: D, NB_ETAGES: NB_ETAGES, nettoyerAvantages: nettoyerAvantages, heroSemaine: heroSemaine, reliquesParDefaut: reliquesParDefaut, paquetDepart: paquetDepart, carte: carte, ameliorable: ameliorable, prixRetrait: prixRetrait, soinFeu: soinFeu,
           pouvoirDe: pouvoirDe, carrefour: carrefour, cout: coutCarte, manquePv: manquePv, hasard: hasard, generer: generer, lieu: lieuDe, regleLieu: regleLieu, tirerLieux: tirerLieux, nouvelle: nouvelle, ajouterJoueur: ajouterJoueur, entree: entree,
           jouerCarte: jouerCarte, relancerDe: relancerDe, finTour: finTour, marquer: marquer, utiliserFiole: utiliserFiole, jeterFiole: jeterFiole, choisir: choisir, demarrerCombat: demarrerCombat,
           interagir: interagir, ouvrirCoffre: ouvrirCoffre, ouvrirTresor: ouvrirTresor, decouvrir: decouvrir, tourMonstres: tourMonstres, etageSuivant: etageSuivant, tirerCartes: tirerCartes, donnerRelique: donnerRelique,
           degatsIntention: degatsIntention, degatsCarte: degatsCarte, calculer: calculer, tirerRares: tirerRares, fxMuri: fxMuri, genererSanctuaire: genererSanctuaire,
           tick: tick, tuile: tuile, compatible: compatible, FORMAT: FORMAT, idx: idx, etatMobile: etatMobile, pieces: pieces };
})();
if (typeof module !== 'undefined') module.exports = DJ;
