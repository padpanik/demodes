// ================== DÉSDALE : SALON GLOBAL (présence + chat) ==================
// Un salon unique, commun à tous les jeux, réservé à ceux qui ont le code d'accès : on y voit qui est connecté
// et sur quel jeu, on peut rejoindre la partie d'un ami, et discuter (chat de tous, et chat du salon de jeu en cours).
// Il fonctionne à côté du salon de jeu, sans le toucher : sa propre connexion PeerJS, sa propre interface (bulle 💬).
// Chargé en fin de page : <script src="salon-global.js" data-jeu="yams"></script>
// Besoins : PeerJS et ACCES (code d'accès vérifié) ; utilise Sons s'il existe. Les constantes de commun.js (ou de Brilliant)
// sont des déclarations globales « const » : on les teste avec typeof, pas avec window.

var SalonGlobal = (function () {
  var JEUX = {
    accueil: { nom: 'Accueil', page: 'index.html' },
    brilliant: { nom: 'Brilliant', page: 'brilliant/', cle: 'brillant-sauvegarde-v1' },
    yams: { nom: 'Yams', page: 'yams/', cle: 'yams-sauvegarde' },
    backgammon: { nom: 'Backgammon', page: 'backgammon/', cle: 'bg-sauvegarde' },
    assaut: { nom: 'Assaut', page: 'assaut/', cle: 'assaut-sauvegarde' },
    bataille: { nom: 'Bataille navale', page: 'bataille/', cle: 'bataille-sauvegarde' },
    gribouille: { nom: 'Gribouille', page: 'gribouille/', cle: 'gribouille-sauvegarde' },
    petitbac: { nom: 'Petit bac', page: 'petitbac/', cle: 'petitbac-sauvegarde' },
    agents: { nom: 'Agents secrets', page: 'agents/', cle: 'agents-sauvegarde' },
    quatre: { nom: 'Quatre en ligne', page: 'quatre/', cle: 'quatre-sauvegarde' },
    domino: { nom: 'Dominos', page: 'domino/', cle: 'domino-sauvegarde' },
    cieljo: { nom: 'Cieljo', page: 'cieljo/', cle: 'cieljo-sauvegarde' },
    harmonie: { nom: 'Harmonie', page: 'harmonie/', cle: 'harmonie-sauvegarde' },
    tarot: { nom: 'Tarot', page: 'tarot/', cle: 'tarot-sauvegarde' },
    whist: { nom: 'Whist', page: 'whist/', cle: 'whist-sauvegarde' },
    mahjong: { nom: 'Mahjong', page: 'mahjong/', cle: 'mahjong-sauvegarde' },
    minigolf: { nom: 'Mini-golf', page: 'minigolf/', cle: 'minigolf-sauvegarde' },
    chinchon: { nom: 'Chinchón', page: 'chinchon/', cle: 'chinchon-sauvegarde' },
    poker: { nom: 'Poker', page: 'poker/', cle: 'poker-sauvegarde' },
    joyaux: { nom: '7 piliers', page: 'joyaux/', cle: 'joyaux-sauvegarde' },
    lettres: { nom: 'Lettres croisées', page: 'lettres/', cle: 'lettres-sauvegarde' },
    dix: { nom: 'Combien sur 10 ?', page: 'dix/', cle: 'dix-sauvegarde' },
    expedition: { nom: 'Expédition', page: 'expedition/' },
    donjon: { nom: 'Donjon des compagnons', page: 'donjon/', cle: 'donjon-sauvegarde' },
    compagnon: { nom: 'Mon compagnon', page: 'compagnon/' },
    vallee: { nom: 'La Vallée de Désdale', page: 'vallee/' }
  };
  var COULEURS = ['#e74c3c', '#e67e22', '#f1c40f', '#2ecc71', '#16a085', '#3498db', '#2c3e50', '#9b59b6', '#e84393', '#8d6e63'];
  var EMOJIS = ['😀', '😎', '🤓', '🥳', '😺', '🐶', '🦊', '🐼', '🐸', '🐧', '🦁', '🐙', '🦄', '🐲', '👻', '🤖', '👽', '🎃', '⭐', '🔥', '🌈', '🍕', '🎲', '⚓'];
  // Émotions lancées sur l'écran des autres joueurs (4.79) : même liste et même ordre que compagnons-jeu.js et la Vallée,
  // c'est le numéro qui voyage sur le réseau ; ORDRE_EMOTES = ordre d'affichage (les sourires en tête)
  var EMOTES = [
    { ico: '👍', txt: 'Bien joué !' }, { ico: '😂', txt: 'Ha ha !' }, { ico: '😮', txt: 'Oh !' }, { ico: '😅', txt: 'Oups…' },
    { ico: '🤔', txt: 'Hmm…' }, { ico: '😤', txt: 'Grrr !' }, { ico: '🎉', txt: 'Bravo !' }, { ico: '❤️', txt: 'Merci !' },
    { ico: '⏳', txt: 'À toi !' }, { ico: '😴', txt: 'Zzz…' }, { ico: '😊', txt: 'Content !' }, { ico: '😉', txt: 'Hé hé !' }
  ];
  var ORDRE_EMOTES = [10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9], ATTENTE_EMOTE = 1500, dernierEmote = 0;
  var EMOTIONS = ['👍', '😂', '😮', '😢', '😡', '❤️', '🎉', '🎲', '👋', '🤔'];
  var MAX_MESSAGES = 60, SILENCE = 15000;
  var CLE_PROFIL = 'desdale-profil', CLE_MESSAGES = 'desdale-chat', CLE_LUS = 'desdale-chat-lus', CLE_BULLE = 'desdale-bulle-y';

  var jeu = 'accueil';
  var peer = null, role = null, hostConn = null, conns = {}, dernierHote = 0, timerReco = null, echecs = 0;
  var serveurPeer = '', sonde = null;   // serveur utilisé par la connexion en cours (« desdale », « secours » ou « public »), et connexion d'essai
  // État de la connexion, montré sur la bulle : 'ok' (point vert), 'attente' (on cherche, moins de 8 s), 'ko' (alerte rouge)
  var horsDepuis = Date.now(), etatCnx = '';
  function etatConnexion() {
    var ok = !!role && navigator.onLine !== false && !(role === 'hote' && peer && peer.disconnected);
    if (ok) { horsDepuis = 0; return 'ok'; }
    if (!horsDepuis) horsDepuis = Date.now();
    return Date.now() - horsDepuis > 8000 ? 'ko' : 'attente';
  }
  var membres = {};         // id -> { id, pseudo, couleur, emoji, image, ou: { jeu, salon }, depuis }
  var messages = lire(CLE_MESSAGES) || [];
  var dejaVus = {};
  messages.forEach(m => { dejaVus[m.id] = true; });
  var lusJusqua = lire(CLE_LUS) || 0;
  var ouvert = false, onglet = 'presents', compteur = 0;
  var el = {};               // éléments de l'interface

  function lire(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function monId() { return lire('brillant-client-id') || 'inconnu'; }

  // ---------- Profil (pseudo, couleur, émoji ou image), propre à ce téléphone ----------
  function pseudoDesJeux() {
    for (var k in JEUX) { var s = JEUX[k].cle && lire(JEUX[k].cle); if (s && s.pseudo) return s.pseudo; }
    return '';
  }
  function profil() {
    var p = lire(CLE_PROFIL) || {};
    if (!p.pseudo) p.pseudo = pseudoDesJeux();
    if (!p.couleur) p.couleur = COULEURS[Math.abs(hash(monId())) % COULEURS.length];
    return p;
  }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
  function enregistrerProfil(p) {
    ecrire(CLE_PROFIL, p);
    setTimeout(() => { envoyer({ t: 'PROFIL', profil: publicProfil() }); majMoi(); rendre(); }, 0);   // après la fin du « change » / « blur » en cours (sinon le champ disparaît sous le doigt)
    try { window.dispatchEvent(new CustomEvent('desdale-profil')); } catch (e) {}   // les pages de jeu reprennent le nouveau pseudo
  }
  function publicProfil() { var p = profil(); return { pseudo: (p.pseudo || '').slice(0, 20) || 'Anonyme', couleur: p.couleur, emoji: p.emoji || '', image: p.image || '', invisible: !!p.invisible, cp: compagnonResume(), j: window.Joueur ? Joueur.id : '' }; }   // j : identité de la personne (joueur.js), monId() : ce téléphone
  // Mon compagnon (s'il y en a un), montré aux autres dans la liste des présents
  function compagnonResume() {
    var a = lire('compagnon-animal');
    if (!a || !a.espece) return null;
    var h = '';
    try { if (typeof CP !== 'undefined') h = CP.humeur(CP.niveaux(a)); } catch (e) {}
    var sg = null;
    try { if (typeof CP !== 'undefined' && CP.signes) sg = CP.signes(a); } catch (e) {}
    var t = {}, tt = a.teintes || {};
    Object.keys(a.porte || {}).forEach(k => { var id = a.porte[k]; if (/^#[0-9a-f]{6}$/i.test(tt[id] || '')) t[id] = tt[id].toLowerCase(); });
    return { e: a.espece, c: a.couleur, n: a.nom, p: a.porte || {}, t: t, ne: a.ne || 0, h: h, s: sg ? (sg.faim ? 'f' : '') + (sg.soif ? 's' : '') + (sg.calin ? 'c' : '') + (sg.toilette ? 't' : '') : '' };
  }
  function nettoyerCompagnon(c) {
    if (!c || typeof c !== 'object' || !/^[a-z]{2,10}$/.test(c.e)) return null;
    var p = {};
    Object.keys(c.p || {}).slice(0, 12).forEach(k => { if (/^[a-z0-9-]{1,12}$/.test(k) && /^[a-z0-9-]{1,20}$/.test(c.p[k])) p[k] = c.p[k]; });
    var t = {};
    Object.keys(c.t || {}).slice(0, 12).forEach(k => { if (/^[a-z0-9-]{1,20}$/.test(k) && /^#[0-9a-f]{6}$/i.test(c.t[k])) t[k] = c.t[k]; });
    return { e: c.e, c: /^#[0-9a-f]{6}$/i.test(c.c) ? c.c : '#c8915a', n: String(c.n || '').slice(0, 16), p: p, t: t, ne: +c.ne || 0,
             h: ['content', 'calme', 'triste'].indexOf(c.h) !== -1 ? c.h : '', s: typeof c.s === 'string' && /^f?s?c?t?$/.test(c.s) ? c.s : undefined };
  }
  function ageCompagnon(ne) {
    if (!ne) return '';
    var j = Math.floor((Date.now() - ne) / 86400000);
    return j < 1 ? 'adopté aujourd\'hui' : j < 60 ? j + ' jour' + (j > 1 ? 's' : '') : Math.floor(j / 30) + ' mois';
  }
  // Petit dessin du compagnon (le dessin est dans compagnon-commun.js, chargé au besoin)
  function dessinCompagnon(c, taille) {
    if (!c || typeof CP === 'undefined') return '';
    return '<svg viewBox="0 -6 200 216" width="' + taille + '" height="' + taille + '" style="flex-shrink:0">' +
           CP.dessin(CP.animalDe(c, {
                      signes: typeof c.s === 'string' ? { faim: c.s.indexOf('f') >= 0, soif: c.s.indexOf('s') >= 0, calin: c.s.indexOf('c') >= 0, toilette: c.s.indexOf('t') >= 0 } : undefined }),
                     c.h || 'calme', false) + '</svg>';
  }
  function suisInvisible() { return !!profil().invisible; }
  function basculerInvisible() { var q = profil(); q.invisible = !q.invisible; enregistrerProfil(q); }

  // Où suis-je ? (jeu affiché et salon de jeu en cours, lu dans la sauvegarde du jeu)
  function ou() {
    var j = JEUX[jeu], salon = '';
    if (j && j.cle) { var s = lire(j.cle); if (s && s.role && s.salon) salon = s.salon; }
    return { jeu: jeu, salon: salon };
  }
  function canalSalon(o) { o = o || ou(); return o.salon ? 'jeu:' + o.jeu + ':' + simplifier(o.salon) : ''; }
  function simplifier(n) { return (typeof ACCES !== 'undefined' && ACCES.simplifier) ? ACCES.simplifier(n) : String(n).toLowerCase(); }

  // ================== RÉSEAU (même principe que les jeux : le premier connecté tient le salon) ==================
  function idSalon() { return (ACCES.prefixe ? ACCES.prefixe() : 'dm-' + ACCES.cleSalon + '-') + 'global'; }   // un salon global par groupe (code d'accès)
  function demarrerReseau() {
    if (typeof Peer === 'undefined' || typeof ACCES === 'undefined' || !ACCES.cleSalon) return setTimeout(demarrerReseau, 2000);
    ouvrir();
    setInterval(battement, 5000);
    setInterval(verifierOu, 2500);
    setInterval(sonder, 20000);
    setInterval(() => { if (maPos && Date.now() - posEnvoyee > 2900) position(maPos); }, 1000);   // la Vallée : ma position, même sans bouger
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') auRetour(); });
    window.addEventListener('online', auRetour);
    window.addEventListener('offline', () => rendre());
    setInterval(() => { if (etatConnexion() !== etatCnx) rendre(); }, 1000);
  }
  function arreter() {
    clearTimeout(timerReco);
    var p = peer; peer = null; role = null; hostConn = null; conns = {};
    if (p) { try { p.destroy(); } catch (e) {} }
  }
  // On tente de tenir le salon ; s'il est déjà tenu, on le rejoint
  function ouvrir() {
    arreter();
    serveurPeer = typeof Reseau !== 'undefined' ? Reseau.etat() : 'public';
    var p = peer = typeof creerPeer === 'function' ? creerPeer(idSalon()) : new Peer(idSalon());
    if (typeof veillerOuverture === 'function') veillerOuverture(p);
    p.on('open', () => {
      if (peer !== p) return;
      if (p._ouvert) { rendre(); return; }   // reconnexion au serveur après une coupure : on garde les présents
      p._ouvert = true;
      role = 'hote'; echecs = 0;
      membres = {}; majMoi();
      diffuserMembres(); rendre();
    });
    p.on('connection', (c) => brancher(c));
    p.on('disconnected', () => { if (peer === p && !p.destroyed) setTimeout(() => { try { if (p.disconnected && !p.destroyed) p.reconnect(); } catch (e) {} }, 1000); });
    p.on('error', (err) => {
      if (peer !== p) return;
      if (err.type === 'unavailable-id') return rejoindre();
      if (err.type === 'peer-unavailable') return;
      planifier(4000);
    });
  }
  function rejoindre() {
    arreter();
    serveurPeer = typeof Reseau !== 'undefined' ? Reseau.etat() : 'public';
    var p = peer = typeof creerPeer === 'function' ? creerPeer() : new Peer();
    if (typeof veillerOuverture === 'function') veillerOuverture(p);
    p.on('open', () => {
      if (peer !== p) return;
      if (p._ouvert) return;   // reconnexion au serveur : la liaison avec l'hôte continue (ou sa perte relance tout)
      p._ouvert = true;
      var c = hostConn = p.connect(idSalon(), { reliable: true });
      var delai = setTimeout(() => { if (hostConn === c && role !== 'client') planifier(3000); }, 10000);
      c.on('open', () => {
        if (hostConn !== c) return;
        clearTimeout(delai);
        role = 'client'; echecs = 0; dernierHote = Date.now();
        c.send({ t: 'BONJOUR', id: monId(), profil: publicProfil(), ou: ou(), dernier: messages.length ? messages[messages.length - 1].h : 0 });
        rendre();
      });
      c.on('data', (d) => { if (hostConn === c) { dernierHote = Date.now(); recevoirHote(d); } });
      c.on('close', () => { if (hostConn === c) perteHote(); });
      c.on('error', () => { if (hostConn === c) perteHote(); });
    });
    p.on('error', () => { if (peer === p) planifier(3000); });
  }
  // Hôte disparu : on attend un peu (au hasard, pour ne pas tous se précipiter) puis on tente de reprendre le salon
  function perteHote() {
    hostConn = null; role = null; membres = {}; rendre();
    planifier(1000 + Math.random() * 3000);
  }
  function planifier(ms) {
    clearTimeout(timerReco);
    timerReco = setTimeout(() => { echecs++; ouvrir(); }, Math.min(ms * (1 + echecs * 0.5), 20000));
  }
  // Deux serveurs, deux salons : un téléphone passé en secours (serveur public) tient « son » salon global, et les amis restés sur le
  // serveur de Désdale tiennent le leur : chacun est connecté, personne ne voit personne. Tant qu'on tient le salon ailleurs que chez
  // Désdale, on regarde toutes les 20 s s'il y a déjà un salon là-bas ; si oui, on revient s'y connecter (fin du secours).
  function sonder() {
    if (sonde || role !== 'hote' || serveurPeer === 'desdale' || typeof Reseau === 'undefined' || !Reseau.sondable()) return;
    var s = Reseau.creerDesdale();
    if (!s) return;
    sonde = s;
    var fini = false, delai;
    function fin(trouve) {
      if (fini) return;
      fini = true; clearTimeout(delai);
      try { s.destroy(); } catch (e) {}
      sonde = null;
      if (trouve && role === 'hote') { Reseau.finSecours(); ouvrir(); }
    }
    delai = setTimeout(() => fin(false), 10000);
    s.on('error', () => fin(false));
    s.on('open', () => {
      var c = s.connect(idSalon(), { reliable: true });
      c.on('open', () => fin(true));
      c.on('error', () => fin(false));
    });
  }
  function auRetour() {
    if (!peer || peer.destroyed) return ouvrir();
    if (peer.disconnected) { try { peer.reconnect(); } catch (e) {} }
    if (role === 'client' && Date.now() - dernierHote > 8000) perteHote();
  }
  function battement() {
    var t = Date.now();
    if (role === 'hote') {
      Object.keys(conns).forEach(id => {
        var c = conns[id];
        try { if (c.open) c.send({ t: 'PING' }); } catch (e) {}
        if (t - (c.dernier || t) > SILENCE) { try { c.close(); } catch (e) {} retirer(id, c); }
      });
      if (peer && peer.disconnected && !peer.destroyed) { try { peer.reconnect(); } catch (e) {} }
    } else if (role === 'client') {
      envoyer({ t: 'PING' });
      if (t - dernierHote > SILENCE) perteHote();
    }
  }
  function envoyer(d) {
    if (role === 'client' && hostConn && hostConn.open) { try { hostConn.send(d); } catch (e) {} }
    else if (role === 'hote') recevoirClient(null, Object.assign({ id: monId() }, d));
  }
  function diffuser(d, sauf) { Object.keys(conns).forEach(id => { var c = conns[id]; if (id !== sauf) { try { if (c.open) c.send(d); } catch (e) {} } }); }

  // ---------- Hôte ----------
  function majMoi() {
    if (role !== 'hote') return;
    var p = publicProfil(), id = monId();
    membres[id] = Object.assign(membres[id] || { depuis: Date.now() }, p, { id: id, ou: ou() });
  }
  // Les invisibles ne sont envoyés qu'à eux-mêmes : les autres ne les voient pas du tout
  function diffuserMembres() {
    if (role !== 'hote') return;
    majMoi();
    var tous = Object.keys(membres).map(k => membres[k]);
    Object.keys(conns).forEach(id => { var c = conns[id]; try { if (c.open) c.send({ t: 'MEMBRES', membres: tous.filter(m => !m.invisible || m.id === id) }); } catch (e) {} });
  }
  // Ceux que je vois (moi compris, même invisible)
  function listeMembres() { return Object.keys(membres).map(k => membres[k]).filter(m => !m.invisible || m.id === monId()); }
  function brancher(c) {
    c.dernier = Date.now();
    c.on('data', (d) => { c.dernier = Date.now(); recevoirClient(c, d); });
    c.on('close', () => retirer(c.idMembre, c));
    c.on('error', () => retirer(c.idMembre, c));
  }
  function retirer(id, c) {
    if (!id || conns[id] !== c) return;
    delete conns[id]; delete membres[id];
    diffuserMembres(); rendre();
  }
  function recevoirClient(c, d) {
    var id = c ? c.idMembre : monId();
    switch (d.t) {
      case 'BONJOUR': {
        id = String(d.id || '').slice(0, 40);
        if (!id || id === monId()) return;
        if (conns[id] && conns[id] !== c) { try { conns[id].close(); } catch (e) {} }
        c.idMembre = id; conns[id] = c;
        membres[id] = Object.assign(nettoyerProfil(d.profil), { id: id, ou: nettoyerOu(d.ou), depuis: Date.now() });
        // Les messages qu'il n'a pas encore
        var depuis = +d.dernier || 0;
        try { c.send({ t: 'HISTO', messages: messages.filter(m => m.h > depuis) }); } catch (e) {}
        diffuserMembres(); rendre();
        break;
      }
      case 'OU': if (membres[id]) { membres[id].ou = nettoyerOu(d.ou); diffuserMembres(); rendre(); } break;
      // Message pour un seul membre (visite de maison, câlin…) : l'hôte le fait passer
      case 'RELAIS': {
        if (!membres[id] || !d.m || JSON.stringify(d.m).length > 60000) return;
        var dest = String(d.a || '');
        if (dest === monId()) recevoirRelais(id, d.m);
        else if (conns[dest]) { try { conns[dest].send({ t: 'RELAIS', de: id, m: d.m }); } catch (e) {} }
        break;
      }
      case 'PROFIL': if (membres[id]) { Object.assign(membres[id], nettoyerProfil(d.profil)); diffuserMembres(); rendre(); } break;
      case 'MSG': {
        if (!membres[id]) return;
        var m = d.m || {};
        var msg = { id: String(m.id).slice(0, 60), de: id, pseudo: membres[id].pseudo, couleur: membres[id].couleur, emoji: membres[id].emoji,
                    texte: String(m.texte || '').slice(0, 300), canal: String(m.canal || 'tous').slice(0, 80), h: Date.now() };
        if (!msg.texte.trim()) return;
        diffuser({ t: 'MSG', m: msg });
        ajouterMessage(msg);
        break;
      }
    }
  }
  function nettoyerProfil(p) {
    p = p || {};
    var img = String(p.image || '');
    return { pseudo: String(p.pseudo || 'Anonyme').slice(0, 20), couleur: /^#[0-9a-f]{6}$/i.test(p.couleur) ? p.couleur : '#7d8a94',
             emoji: String(p.emoji || '').slice(0, 8), image: img.indexOf('data:image/') === 0 && img.length < 30000 ? img : '', invisible: !!p.invisible,
             cp: nettoyerCompagnon(p.cp), j: nettoyerJ(p.j, p.pseudo) };
  }
  // Identité de la personne : on retient au passage son dernier pseudo (Joueur.nom)
  function nettoyerJ(j, pseudo) {
    j = /^[a-z0-9]{4,40}$/i.test(String(j || '')) ? String(j) : '';
    if (j && window.Joueur) Joueur.noter(j, String(pseudo || '').slice(0, 20));
    return j;
  }
  function nettoyerOu(o) { o = o || {}; return { jeu: JEUX[o.jeu] ? o.jeu : 'accueil', salon: String(o.salon || '').slice(0, 40) }; }

  // ---------- Client ----------
  function recevoirHote(d) {
    switch (d.t) {
      case 'MEMBRES': membres = {}; (d.membres || []).forEach(m => { membres[m.id] = m; if (m.j && window.Joueur) Joueur.noter(m.j, m.pseudo); }); rendre(); break;
      case 'HISTO': (d.messages || []).forEach(m => ajouterMessage(m, true)); rendre(); break;
      case 'MSG': ajouterMessage(d.m); break;
      case 'RELAIS': recevoirRelais(String(d.de || ''), d.m || {}); break;
    }
  }

  // ================== VISITES DE MAISONS (Mon compagnon) ==================
  // Un ami connecté demande à voir ma maison : mon téléphone lui envoie un instantané (lecture seule).
  // Il peut faire un câlin à mon compagnon : le câlin compte ici. Rien ne passe par un serveur.
  var attentes = {};        // demandes en cours : q -> rappel
  var derniersCalins = {};  // id du visiteur -> heure du dernier câlin (pas plus d'un toutes les 15 s)
  function envoyerA(id, m) { envoyer({ t: 'RELAIS', a: id, m: m }); }
  function demander(id, m, rappel, delai) {
    var q = Math.random().toString(36).slice(2, 10);
    attentes[q] = rappel;
    m.q = q;
    envoyerA(id, m);
    setTimeout(() => { if (attentes[q]) { delete attentes[q]; rappel(null); } }, delai || 12000);
  }
  function instantaneMaison() {
    if (window.Registre && Registre.instantane) return Registre.instantane(true);   // commun.js (4.27) : la même que la copie publiée
    var a = lire('compagnon-animal');
    if (!a || !a.espece) return null;
    var m = lire('compagnon-maison') || {}, tr = lire('compagnon-trophees') || [];
    var etagere = (m.etagere || []).slice(0, 3);
    return {
      a: { espece: a.espece, couleur: a.couleur, nom: a.nom, ne: a.ne, porte: a.porte || {}, deco: a.deco || {}, besoins: a.besoins, possede: {}, teintes: a.teintes || {} },
      maison: { blocs: (m.blocs || ['salon']).slice(0, 10), piece: m.piece || 'salon', etagere: etagere, cles: 0 },
      trophees: tr.slice(-12).concat(tr.filter(t => etagere.indexOf(t.k) >= 0 && tr.slice(-12).indexOf(t) < 0)).map(t => ({ k: t.k, niv: t.niv, ico: t.ico, titre: t.titre, h: t.h })),
      pseudo: publicProfil().pseudo,
      iso: ((lire('compagnon-pieces') || {}).pieces) || null   // la maison en isométrique (4.20) : ses pièces et leurs objets
    };
  }
  function recevoirRelais(de, m) {
    var qui = (membres[de] && membres[de].pseudo) || 'Un ami';
    if (m.type === 'EMOTE') { signalerEmote(de, m.e); return; }
    if (m.type === 'POS') { recevoirPosition(de, m.p); return; }
    if (m.type === 'SALUT') {
      toast('👋 ' + esc(qui) + ' te salue !');
      try { if (navigator.vibrate && lire('brillant-vibration') !== false) navigator.vibrate([60, 60, 60]); } catch (e) {}
      try { window.dispatchEvent(new CustomEvent('desdale-salut', { detail: { id: de, pseudo: qui } })); } catch (e) {}
      return;
    }
    if (m.type === 'INVITE') {   // « Descendre ensemble » : un ami m'attend dans un salon du Donjon
      var salon = String(m.salon || '').slice(0, 30);
      if (!/^[a-z0-9-]+$/i.test(salon)) return;
      // 5.58, invitations du mode simple : un ami m'invite à un autre jeu → bandeau « Rejoindre / Plus tard » (sur toutes les pages)
      if (m.jeu && m.jeu !== 'donjon' && JEUX[m.jeu] && JEUX[m.jeu].cle) {
        ecrire(CLE_INVITATION, { pseudo: String(qui).slice(0, 20), jeu: m.jeu, salon: salon, h: Date.now() });
        afficherInvitation(true);
        return;
      }
      var ev = new CustomEvent('desdale-invite', { cancelable: true, detail: { id: de, pseudo: qui, salon: salon } });
      var pris = false;
      try { pris = !window.dispatchEvent(ev); } catch (e) {}
      if (!pris) toast('⚔️ ' + esc(qui) + ' t\'attend au Donjon (salon « ' + esc(salon) + ' »)');
      return;
    }
    if (m.type === 'MAISON?') {
      envoyerA(de, { type: 'MAISON', r: m.q, donnees: instantaneMaison() });
      if (lire('compagnon-animal')) toast('👀 ' + esc(qui) + ' visite ta maison');
    } else if (m.type === 'MAISON') {
      var rappel = attentes[m.r];
      if (rappel) { delete attentes[m.r]; rappel(m.donnees || { aucun: true }, de); }
    } else if (m.type === 'CALIN') {
      var t = Date.now(), a = lire('compagnon-animal');
      if (!a || !a.besoins || t - (derniersCalins[de] || 0) < 15000) return;
      derniersCalins[de] = t;
      var b = a.besoins.calin || { v: 0, t: t };
      var actuel = typeof CP !== 'undefined' ? CP.niveaux(a, t).calin : b.v;
      a.besoins.calin = { v: Math.min(100, actuel + 20), t: t };
      ecrire('compagnon-animal', a);
      try { window.dispatchEvent(new CustomEvent('cp-exterieur')); } catch (e) {}   // la page du compagnon se met à jour
      toast('❤️ ' + esc(qui) + ' a fait un câlin à ' + esc(a.nom));
    }
  }
  // Petite annonce en haut de l'écran
  function toast(html) {
    try {
      var d = document.createElement('div');
      d.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:4600;background:#fff8e7;color:#5b3d00;border-radius:16px;padding:9px 16px;' +
        'font:700 15px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.2);max-width:calc(100% - 32px);text-align:center;pointer-events:none;transition:opacity .5s';
      d.innerHTML = html;
      document.body.appendChild(d);
      setTimeout(() => { d.style.opacity = '0'; }, 3500);
      setTimeout(() => d.remove(), 4100);
    } catch (e) {}
  }

  // ---------- Messages ----------
  function ajouterMessage(m, silencieux) {
    if (!m || dejaVus[m.id]) return;
    dejaVus[m.id] = true;
    messages.push(m);
    messages.sort((a, b) => a.h - b.h);
    if (messages.length > MAX_MESSAGES) messages.splice(0, messages.length - MAX_MESSAGES);
    ecrire(CLE_MESSAGES, messages);
    var pourMoi = m.canal === 'tous' || m.canal === canalSalon();
    if (m.de !== monId() && pourMoi && !silencieux && !suisInvisible()) {   // invisible : pas de son ni de vibration
      if (!ouvert || (onglet !== 'tous' && onglet !== 'salon')) {
        try { if (lire('brillant-vibration') !== false) navigator.vibrate && navigator.vibrate(40); } catch (e) {}
        try { if (lire('brillant-son') !== false && typeof Sons !== 'undefined') Sons.jouer('toc'); } catch (e) {}
      }
    }
    rendre();
  }
  function ecrireMessage(texte, canal) {
    texte = String(texte || '').trim().slice(0, 300);
    if (!texte || !role) return false;
    envoyer({ t: 'MSG', m: { id: monId() + '-' + Date.now().toString(36) + '-' + (++compteur), texte: texte, canal: canal } });
    return true;
  }
  function nonLus() {
    var c = canalSalon();
    return messages.filter(m => m.h > lusJusqua && m.de !== monId() && (m.canal === 'tous' || m.canal === c)).length;
  }
  // La bulle et la carte ouvrent directement le chat : celui du salon s'il y a du nouveau là, sinon le dernier chat utilisé
  function ongletChat() {
    var c = canalSalon(), nouveaux = messages.filter(m => m.h > lusJusqua && m.de !== monId());
    var dernier = nouveaux[nouveaux.length - 1];
    if (c && dernier && dernier.canal === c) return 'salon';
    if (dernier && dernier.canal === 'tous') return 'tous';
    return (onglet === 'salon' && c) ? 'salon' : 'tous';
  }
  function marquerLus() {
    if (!messages.length) return;
    lusJusqua = messages[messages.length - 1].h;
    ecrire(CLE_LUS, lusJusqua);
  }

  // Le salon de jeu a changé (entrée, sortie) : on prévient les autres
  var dernierOu = '', dernierProfil = '';
  function verifierOu() {
    // Le pseudo peut apparaître plus tard (saisi dans un jeu) : on renvoie aussi le profil s'il a changé
    var pr = JSON.stringify(publicProfil());
    if (pr !== dernierProfil) {
      var premier = !dernierProfil;
      dernierProfil = pr;
      if (!premier) { if (role === 'hote') diffuserMembres(); else envoyer({ t: 'PROFIL', profil: publicProfil() }); }
    }
    var o = JSON.stringify(ou());
    if (o === dernierOu) return;
    dernierOu = o;
    if (role === 'hote') diffuserMembres(); else envoyer({ t: 'OU', ou: ou() });
    rendre();
  }

  // Rejoindre la partie d'un ami : on ouvre son jeu avec le nom du salon déjà rempli
  function rejoindrePartie(id) {
    var m = membres[id];
    if (!m || !m.ou || !m.ou.salon || !JEUX[m.ou.jeu]) return;
    location.href = JEUX[m.ou.jeu].page + '?salon=' + encodeURIComponent(m.ou.salon);
  }
  // Arrivée sur un jeu par « Rejoindre » : on remplit le salon et on y entre
  function suiteRejoindre() {
    var m = /[?&]salon=([^&]+)/.exec(location.search);
    if (!m) return;
    var nom = decodeURIComponent(m[1]);
    if (typeof noterSalonInvitation === 'function') noterSalonInvitation(nom);   // 5.72 : pas dans la liste des salons connus
    history.replaceState(null, '', location.pathname);
    var essais = 0;
    (function tenter() {
      var app = document.getElementById('app'), vm = app && app.__vue__;
      if (!vm) { if (++essais < 30) setTimeout(tenter, 200); return; }
      if (vm.role) return;   // déjà dans un salon : on ne touche à rien
      vm.channelInput = nom;
      if (!(vm.pseudoInput || '').trim()) { var p = profil().pseudo; if (p) vm.pseudoInput = p; }
      if ((vm.pseudoInput || '').trim() && typeof vm.entrerSalon === 'function') vm.entrerSalon();
    })();
  }

  // ================== INTERFACE ==================
  function avatar(m, taille) {
    taille = taille || 30;
    var st = 'width:' + taille + 'px;height:' + taille + 'px;background:' + esc(m.couleur || '#7d8a94') + ';font-size:' + Math.round(taille * 0.55) + 'px';
    if (m.image) return '<span class="sg-av" style="' + st + '"><img src="' + esc(m.image) + '" alt=""></span>';
    return '<span class="sg-av" style="' + st + '">' + esc(m.emoji || (m.pseudo || '?').charAt(0).toUpperCase()) + '</span>';
  }
  function heure(h) { var d = new Date(h); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function ouTexte(o) {
    if (!o) return '';
    var j = JEUX[o.jeu] || JEUX.accueil;
    return o.jeu === 'accueil' ? 'à l\'accueil' : j.nom + (o.salon ? ' · salon « ' + o.salon + ' »' : '');
  }

  function installer() {
    setTimeout(() => afficherInvitation(false), 600);   // invitation reçue sur une autre page, pas encore répondue
    // Le dessin des compagnons sert à la liste des présents : on le charge s'il n'est pas déjà là
    // Le compagnon peut dire un petit mot de temps en temps, sur toutes les pages
    if (typeof CP !== 'undefined' && CP.demarrerVeille) CP.demarrerVeille(jeu);
    if (typeof CP === 'undefined') {
      var sc = document.createElement('script');
      sc.src = 'compagnon/compagnon-commun.js';
      sc.onload = () => { dernierProfil = ''; rendre(); if (CP.demarrerVeille) CP.demarrerVeille(jeu); };
      document.head.appendChild(sc);
    }
    var css = document.createElement('style');
    css.textContent = [
      '#sg-bulle{position:fixed;right:8px;z-index:4000;width:46px;height:46px;border-radius:50%;border:none;background:#2c3e50;color:#fff;font-size:21px;box-shadow:0 3px 10px rgba(0,0,0,.3);cursor:pointer;touch-action:none;display:flex;align-items:center;justify-content:center;opacity:.92}',
      '#sg-bulle .sg-pastille{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;border-radius:9px;background:#e74c3c;color:#fff;font:700 11px/18px system-ui,sans-serif;padding:0 4px;box-sizing:border-box}',
      '#sg-bulle .sg-nb{position:absolute;bottom:-3px;left:-3px;min-width:18px;height:18px;border-radius:9px;background:#2ecc71;color:#fff;font:700 11px/18px system-ui,sans-serif;padding:0 4px;box-sizing:border-box}',
      '#sg-bulle.hors{background:#7d8a94}',
      '#sg-bulle .sg-cnx{position:absolute;top:1px;left:1px;width:11px;height:11px;border-radius:50%;background:#2ecc71;border:2px solid #fff;box-sizing:border-box}',
      '#sg-bulle .sg-cnx.ko{top:-4px;left:-4px;width:20px;height:20px;background:#e8590c;color:#fff;font:900 13px/16px system-ui,sans-serif;text-align:center;animation:sg-alerte 1.2s ease-in-out infinite}',
      // 4.79 : menu de la bulle (émotions + chat) et émotions qui s'envolent sur l'écran
      '#sg-menu-fond{position:fixed;inset:0;z-index:4001}',
      '#sg-menu{position:fixed;right:62px;z-index:4002;width:252px;max-width:calc(100vw - 76px);background:#fff;border-radius:18px;padding:10px;box-shadow:0 8px 28px rgba(0,0,0,.28);font-family:system-ui,sans-serif;box-sizing:border-box;animation:sg-menu .16s ease-out}',
      '@keyframes sg-menu{from{opacity:0;transform:translateX(10px) scale(.96)}to{opacity:1;transform:none}}',
      '#sg-menu .sg-m-titre{font-weight:800;font-size:13px;color:#5b6b78;margin:0 2px 6px}',
      '#sg-menu .sg-m-pour{font-size:12px;color:#7d8a94;margin:-3px 2px 7px;line-height:1.3}',
      '#sg-menu .sg-m-emos{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}',
      '#sg-menu .sg-m-emos button{border:none;background:#f3f0ff;border-radius:12px;padding:5px 0 3px;cursor:pointer;display:flex;flex-direction:column;align-items:center;font:inherit}',
      '#sg-menu .sg-m-emos button span{font-size:25px;line-height:1.1}',
      '#sg-menu .sg-m-emos button small{font-size:9.5px;font-weight:800;color:#5f3dc4;white-space:nowrap}',
      '#sg-menu .sg-m-emos button:disabled{opacity:.38;cursor:default}',
      '#sg-menu .sg-m-chat{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin-top:9px;border:none;border-radius:12px;background:#2c3e50;color:#fff;font:700 15px system-ui,sans-serif;padding:10px;cursor:pointer}',
      '#sg-menu .sg-m-chat i{font-style:normal;min-width:18px;height:18px;border-radius:9px;background:#e74c3c;font-size:11px;line-height:18px;padding:0 4px;box-sizing:border-box}',
      '.sg-vol{position:fixed;left:50%;bottom:22%;z-index:3990;pointer-events:none;display:flex;flex-direction:column;align-items:center;animation:sg-vol 2.8s cubic-bezier(.2,.7,.3,1) forwards}',
      '.sg-vol b{font-size:56px;line-height:1}',
      '.sg-vol small{margin-top:4px;background:rgba(255,255,255,.94);color:#2c3e50;border-radius:10px;padding:2px 9px;font:800 13px system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.18);white-space:nowrap}',
      '@keyframes sg-vol{0%{opacity:0;transform:translate(calc(-50% + var(--x)),0) scale(.5)}12%{opacity:1;transform:translate(calc(-50% + var(--x)),-30px) scale(1.15)}72%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--x) + var(--dx)),-38vh) scale(1.7)}}',
      '@media (prefers-reduced-motion: reduce){.sg-vol{animation-duration:.01s}}',
      '#sg-bulle.alerte{background:#7d8a94;box-shadow:0 0 0 3px #ffa94d,0 3px 10px rgba(0,0,0,.3)}',
      '@keyframes sg-alerte{50%{transform:scale(1.2)}}',
      '.sg-etat.ko{color:#c2410c;font-weight:700}',
      '#sg-bulle.invisible{background:#8e7cc3;opacity:.75}',
      '.sg-invisible{display:flex;align-items:center;gap:10px;background:#f4f1fb;border-radius:12px;padding:8px 10px;margin-bottom:6px;font-size:12px;color:#6b7a86}',
      '.sg-invisible>div{flex:1}.sg-invisible b{font-size:14px;color:#1d2b36}.sg-invisible.actif{background:#e6defa}',
      '.sg-interrupteur{flex-shrink:0;width:46px;height:28px;border-radius:14px;border:none;background:#c9d2d9;position:relative;cursor:pointer;padding:0}',
      '.sg-interrupteur span{position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:left .15s}',
      '.sg-invisible.actif .sg-interrupteur{background:#7b5cc4}.sg-invisible.actif .sg-interrupteur span{left:21px}',
      '#sg-fond{position:fixed;inset:0;z-index:4001;background:rgba(15,25,35,.35)}',
      '#sg-panneau{position:fixed;left:8px;right:8px;top:8px;z-index:4002;max-width:520px;margin:0 auto;background:#fff;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.35);display:flex;flex-direction:column;overflow:hidden;font-family:system-ui,sans-serif;color:#1d2b36}',
      '#sg-panneau .sg-tete{display:flex;align-items:center;gap:4px;padding:8px 8px 0}',
      '#sg-panneau .sg-onglets{display:flex;gap:3px;flex:1;background:#e3e8ec;border-radius:10px;padding:3px}',
      '#sg-panneau .sg-onglets button{flex:1;border:none;background:transparent;border-radius:8px;padding:7px 2px;font:600 13px system-ui,sans-serif;color:#5b6b78;cursor:pointer;white-space:nowrap}',
      '#sg-panneau .sg-onglets button.actif{background:#fff;color:#1d2b36;box-shadow:0 1px 3px rgba(0,0,0,.12)}',
      '#sg-panneau .sg-fermer{border:none;background:none;font-size:20px;padding:4px 8px;cursor:pointer;color:#5b6b78}',
      '#sg-corps{flex:1;overflow-y:auto;padding:8px 10px;min-height:120px}',
      '.sg-etat{font-size:12px;color:#6b7a86;padding:2px 12px 0}',
      '.sg-membre{display:flex;align-items:center;gap:10px;padding:7px 2px;border-bottom:1px solid #eef1f3}',
      '.sg-membre .sg-qui{flex:1;min-width:0}.sg-membre .sg-nom{font-weight:700}.sg-membre .sg-ou{font-size:12px;color:#6b7a86;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.sg-av{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;color:#fff;font-weight:800;flex-shrink:0;overflow:hidden;line-height:1}',
      '.sg-av img{width:100%;height:100%;object-fit:cover}',
      '.sg-cp{display:flex;align-items:center;gap:4px;font-size:12px;color:#7a5a20;margin-top:1px}.sg-cp span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.sg-btn{border:1.5px solid #2c3e50;background:#fff;border-radius:10px;padding:6px 10px;font:700 13px system-ui,sans-serif;color:#2c3e50;cursor:pointer}',
      '.sg-btn.plein{background:#2c3e50;color:#fff}',
      '.sg-actions{display:flex;flex-direction:column;gap:5px;flex-shrink:0}',
      '.sg-msg{display:flex;gap:8px;margin:7px 0;align-items:flex-start}.sg-msg .sg-bloc{min-width:0;flex:1}',
      '.sg-msg .sg-entete{font-size:12px;color:#6b7a86}.sg-msg .sg-entete b{color:#1d2b36}',
      '.sg-msg .sg-texte{background:#f1f4f6;border-radius:4px 12px 12px 12px;padding:6px 10px;display:inline-block;max-width:100%;word-wrap:break-word;white-space:pre-wrap;font-size:15px}',
      '.sg-msg.moi{flex-direction:row-reverse}.sg-msg.moi .sg-bloc{text-align:right}.sg-msg.moi .sg-texte{background:#d9ecff;border-radius:12px 4px 12px 12px;text-align:left}',
      '.sg-msg .sg-texte.gros{font-size:30px;background:none;padding:0}',
      '.sg-vide{color:#8a97a1;text-align:center;padding:24px 8px;font-size:14px}',
      '.sg-pied{border-top:1px solid #eef1f3;padding:6px 8px 8px}',
      '.sg-emotions{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-bottom:6px}.sg-emotions button{border:none;background:#f1f4f6;border-radius:8px;font-size:20px;line-height:1.2;padding:4px 0;cursor:pointer}',
      '.sg-saisie{display:flex;gap:6px}.sg-saisie input{flex:1;min-width:0;font:16px system-ui,sans-serif;padding:9px 12px;border-radius:12px;border:1.5px solid #c9d2d9}',
      '.sg-profil label{display:block;font-weight:700;font-size:13px;color:#5b6b78;margin:10px 0 5px}',
      '.sg-profil input[type=text]{width:100%;box-sizing:border-box;font:16px system-ui,sans-serif;padding:9px 12px;border-radius:12px;border:1.5px solid #c9d2d9}',
      '.sg-choix{display:flex;flex-wrap:wrap;gap:6px}.sg-choix button{width:34px;height:34px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1.5px #c9d2d9;cursor:pointer;font-size:18px;padding:0;background:#f6f8fa}',
      '.sg-choix button.actif{box-shadow:0 0 0 3px #1d2b36}',
      '.sg-apercu{display:flex;align-items:center;gap:10px;margin-top:4px}',
      
      '.sg-carte{background:#fff;border-radius:18px;padding:12px 14px;box-shadow:0 1px 2px rgba(0,0,0,.05),0 4px 14px rgba(29,43,54,.06);display:flex;align-items:center;gap:8px;cursor:pointer;font-family:system-ui,sans-serif}',
      '.sg-carte .sg-titre{font-weight:700;color:#5b6b78;margin-right:4px;display:inline-flex;align-items:center;gap:6px}.sg-carte .sg-avs{display:flex;flex:1;min-width:0}.sg-carte .sg-avs .sg-av{margin-right:-6px;box-shadow:0 0 0 2px #fff}.sg-carte .sg-plus{background:#8a97a1;font-size:12px}'
    ].join('\n');
    document.head.appendChild(css);

    var b = el.bulle = document.createElement('button');
    b.id = 'sg-bulle'; b.setAttribute('aria-label', 'Émotions et chat');
    document.body.appendChild(b);
    // Bulle déplaçable le long du bord droit (pour ne rien cacher du jeu) ; un simple toucher l'ouvre
    var y = lire(CLE_BULLE);
    placerBulle(typeof y === 'number' ? y : window.innerHeight - 70);
    var depart = null;
    b.addEventListener('pointerdown', e => { depart = { y: e.clientY, top: b.offsetTop, bouge: false }; try { b.setPointerCapture(e.pointerId); } catch (x) {} });
    b.addEventListener('pointermove', e => {
      if (!depart) return;
      var dy = e.clientY - depart.y;
      if (Math.abs(dy) > 6) depart.bouge = true;
      if (depart.bouge) placerBulle(depart.top + dy);
    });
    // On ouvre sur « click » (et pas sur pointerup) : sinon, au doigt, le clic qui suit tombait sur le fond
    // tout juste posé et refermait aussitôt le panneau (seul un appui long marchait)
    var aGlisse = false;
    b.addEventListener('pointerup', () => {
      if (!depart) return;
      aGlisse = depart.bouge; depart = null;
      if (aGlisse) ecrire(CLE_BULLE, b.offsetTop);
    });
    b.addEventListener('pointercancel', () => { depart = null; });
    b.addEventListener('click', () => {
      if (aGlisse) { aGlisse = false; return; }
      if (el.menu) fermerMenu(); else ouvrirMenu();
    });
    window.addEventListener('resize', () => placerBulle(topVoulu != null ? topVoulu : b.offsetTop));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', ajusterPanneau);
    rendre();
  }
  // La bulle reste là où on l'a mise, mais jamais sur la bande du bas qu'une page a réservée (volet de cartes…)
  var reserveBas = 0, topVoulu = null;
  function placerBulle(top) {
    topVoulu = top;
    if (el.bulle) el.bulle.style.top = Math.max(60, Math.min(window.innerHeight - 56 - reserveBas, top)) + 'px';
  }
  function reserverBas(px) {
    reserveBas = Math.max(0, Math.round(px || 0));
    if (el.bulle && topVoulu != null) placerBulle(topVoulu);
  }
  function ajusterPanneau() {
    if (!el.panneau) return;
    var h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    el.panneau.style.height = Math.max(260, Math.min(h - 16, 640)) + 'px';
  }
  function ouvrir_panneau(o) {
    if (o) onglet = o;
    if (ouvert) return;
    ouvert = true;
    var fond = el.fond = document.createElement('div');
    fond.id = 'sg-fond';
    var ouvertA = Date.now();
    fond.addEventListener('click', () => { if (Date.now() - ouvertA > 400) fermer(); });
    var p = el.panneau = document.createElement('div');
    p.id = 'sg-panneau';
    p.innerHTML = '<div class="sg-tete"><div class="sg-onglets"></div><button class="sg-fermer" aria-label="Fermer">✕</button></div>' +
                  '<div class="sg-etat"></div><div id="sg-corps"></div><div class="sg-pied"></div>';
    p.querySelector('.sg-fermer').addEventListener('click', fermer);
    document.body.appendChild(fond); document.body.appendChild(p);
    ajusterPanneau();
    rendre(true);
  }
  function fermer() {
    ouvert = false;
    if (el.fond) el.fond.remove();
    if (el.panneau) el.panneau.remove();
    el.fond = el.panneau = null;
    rendre();
  }
  function changerOnglet(o) { onglet = o; rendre(true); }

  // Redessine ce qui est visible (bulle, carte de l'accueil, panneau)
  // ================== COMPAGNONS EN JEU (compagnons-jeu.js) ==================
  // Les membres qui sont dans le même salon de jeu que moi (moi compris), avec leur compagnon
  function membresDuSalon() {
    var o = ou();
    if (!o.salon) return [];
    var c = canalSalon(o), moi = monId();
    var l = listeMembres().filter(m => m.ou && m.ou.jeu === o.jeu && canalSalon(m.ou) === c)
      .map(m => ({ id: m.id, pseudo: m.pseudo, cp: m.cp, moi: m.id === moi }));
    if (!l.some(m => m.moi)) { var p = publicProfil(); l.unshift({ id: moi, pseudo: p.pseudo, cp: p.cp, moi: true }); }
    return l;
  }
  // Une émotion : envoyée à chacun du salon (par l'hôte du salon global), et montrée ici aussi (pas plus d'une toutes les 1,5 s)
  // Dans la Vallée (et son quartier), pas de salon de jeu : l'émotion part aux amis qui sont dans la Vallée, et on peut toujours en lancer
  function destinatairesEmote() {
    if (ou().salon) return membresDuSalon().filter(m => !m.moi);
    if (jeu === 'vallee') return listeMembres().filter(dansVallee);
    return [];
  }
  function emote(e) {
    var t = Date.now();
    if (t - dernierEmote < ATTENTE_EMOTE) return false;
    dernierEmote = t;
    destinatairesEmote().forEach(m => envoyerA(m.id, { type: 'EMOTE', e: e }));
    signalerEmote(monId(), e);
    return true;
  }

  // ================== LE MENU DE LA BULLE (4.79) ==================
  // Toucher la bulle : les émotions à lancer sur l'écran des joueurs de ma partie, et le bouton du chat.
  function ouvrirMenu() {
    if (el.menu || !el.bulle) return;
    var fond = el.menuFond = document.createElement('div');
    fond.id = 'sg-menu-fond';
    var ouvertA = Date.now();
    fond.addEventListener('click', () => { if (Date.now() - ouvertA > 300) fermerMenu(); });
    var m = el.menu = document.createElement('div');
    m.id = 'sg-menu'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Émotions et chat');
    var autres = destinatairesEmote(), nl = nonLus(), vallee = jeu === 'vallee' && !ou().salon;
    var noms = autres.map(x => esc(x.pseudo));
    var permis = vallee || autres.length > 0;   // dans la Vallée, toujours (on se voit soi-même)
    var pour = vallee && !autres.length ? 'Personne d\'autre dans la Vallée pour l\'instant.'
      : !ou().salon && !vallee ? 'Elles partent aux joueurs de ta partie : entre dans un salon de jeu.'
      : !autres.length ? 'Personne d\'autre dans ton salon pour l\'instant.'
      : 'Pour ' + (noms.length > 3 ? noms.slice(0, 3).join(', ') + ' et ' + (noms.length - 3) + ' autre' + (noms.length > 4 ? 's' : '') : noms.length > 1 ? noms.slice(0, -1).join(', ') + ' et ' + noms[noms.length - 1] : noms[0]);
    m.innerHTML = '<div class="sg-m-titre">Lancer une émotion</div><div class="sg-m-pour">' + pour + '</div>' +
      '<div class="sg-m-emos">' + ORDRE_EMOTES.map(k => '<button data-k="' + k + '"' + (permis ? '' : ' disabled') + '><span>' + EMOTES[k].ico + '</span><small>' + esc(EMOTES[k].txt) + '</small></button>').join('') + '</div>' +
      '<button class="sg-m-chat">💬 Ouvrir le chat' + (nl ? '<i>' + (nl > 9 ? '9+' : nl) + '</i>' : '') + '</button>';
    m.querySelectorAll('.sg-m-emos button').forEach(b => b.addEventListener('click', () => { fermerMenu(); emote(+b.dataset.k); }));
    m.querySelector('.sg-m-chat').addEventListener('click', () => { fermerMenu(); ouvrir_panneau(ongletChat()); });
    document.body.appendChild(fond); document.body.appendChild(m);
    // à gauche de la bulle, à sa hauteur, sans sortir de l'écran
    var h = m.offsetHeight, haut = el.bulle.offsetTop + 23 - h / 2;
    m.style.top = Math.max(8, Math.min(window.innerHeight - h - 8, haut)) + 'px';
  }
  function fermerMenu() {
    if (el.menuFond) el.menuFond.remove();
    if (el.menu) el.menu.remove();
    el.menu = el.menuFond = null;
  }
  // Une émotion arrive (la mienne ou celle d'un ami) : elle s'envole sur l'écran, avec le nom de qui l'envoie.
  // Pas sur les pages qui la montrent elles-mêmes : la carte de la Vallée (au-dessus des personnages, body.vl-page) et les jeux avec
  // <compagnons-jeu> (au-dessus du compagnon). Le quartier des amis, lui, la montre comme les autres pages.
  var volsEnCours = 0;
  function montrerEmote(id, k) {
    var e = EMOTES[k];
    if (!e || !document.body || document.body.classList.contains('vl-page') || document.querySelector('.cpj')) return;
    if (volsEnCours >= 6) return;
    var moi = id === monId(), qui = moi ? 'Toi' : ((membres[id] && membres[id].pseudo) || 'Un ami');
    var v = document.createElement('div');
    v.className = 'sg-vol';
    v.style.setProperty('--x', Math.round(Math.random() * 120 - 60) + 'px');
    v.style.setProperty('--dx', Math.round(Math.random() * 50 - 25) + 'px');
    v.innerHTML = '<b>' + e.ico + '</b><small>' + esc(qui) + ' : ' + esc(e.txt) + '</small>';
    document.body.appendChild(v); volsEnCours++;
    setTimeout(() => { v.remove(); volsEnCours--; }, 2900);
    if (!moi) { try { if (navigator.vibrate && lire('brillant-vibration') !== false) navigator.vibrate(15); } catch (x) {} }
  }
  // Une émotion pour quelques amis choisis (la Vallée : ceux qui sont sur le même écran que moi)
  function emoteA(ids, e) {
    (ids || []).forEach(id => { if (id !== monId()) envoyerA(id, { type: 'EMOTE', e: e }); });
    signalerEmote(monId(), e);
  }

  // ================== LA VALLÉE : où sont les amis (3.51) ==================
  // Chaque téléphone dans la Vallée envoie sa position (case x, y et sens) aux autres membres qui sont dans la Vallée,
  // par l'hôte du salon global : quand elle change (au plus ~3 fois par seconde) et toutes les 3 s sinon.
  var maPos = null, posEnvoyee = 0, posTimer = null, posAmis = {};
  function dansVallee(m) { return m && m.ou && m.ou.jeu === 'vallee' && m.id !== monId(); }
  function position(p) {
    maPos = p ? { x: p.x | 0, y: p.y | 0, d: String(p.d || 'b').slice(0, 1) } : null;
    if (posTimer) return;
    var attente = Math.max(0, 320 - (Date.now() - posEnvoyee));
    posTimer = setTimeout(() => {
      posTimer = null; posEnvoyee = Date.now();
      if (!maPos || !role) return;
      listeMembres().filter(dansVallee).forEach(m => envoyerA(m.id, { type: 'POS', p: maPos }));
    }, attente);
  }
  function recevoirPosition(de, p) {
    if (!p || !membres[de]) return;
    posAmis[de] = { x: p.x | 0, y: p.y | 0, d: String(p.d || 'b').slice(0, 1), t: Date.now() };
    try { window.dispatchEvent(new CustomEvent('desdale-pos')); } catch (e) {}
  }
  // Les amis dans la Vallée dont on a une position récente
  function positions() {
    var l = [], t = Date.now();
    listeMembres().filter(dansVallee).forEach(m => {
      var p = posAmis[m.id];
      if (p && t - p.t < 15000) l.push({ id: m.id, j: m.j, pseudo: m.pseudo, couleur: m.couleur, cp: m.cp, x: p.x, y: p.y, d: p.d });
    });
    return l;
  }
  // Tous les présents (sauf moi), où qu'ils soient : la Vallée leur donne une maison
  function presents() { return listeMembres().filter(m => m.id !== monId()).map(m => ({ id: m.id, j: m.j, pseudo: m.pseudo, couleur: m.couleur, cp: m.cp, ou: m.ou })); }
  function saluer(id) { envoyerA(id, { type: 'SALUT' }); }
  function inviter(id, salon, j) { envoyerA(id, j ? { type: 'INVITE', salon: salon, jeu: j } : { type: 'INVITE', salon: salon }); }

  // ---------- Invitation reçue (5.58, mode simple) : un grand bandeau en haut, gardé 20 minutes tant qu'on n'a pas répondu ----------
  var CLE_INVITATION = 'desdale-invitation', DUREE_INVITATION = 20 * 60000;
  function invitationEnCours() {
    var v = lire(CLE_INVITATION);
    if (!v || !JEUX[v.jeu] || Date.now() - (v.h || 0) > DUREE_INVITATION) return null;
    var o = ou();
    if (o.jeu === v.jeu && o.salon && simplifier(o.salon) === simplifier(v.salon)) return null;   // j'y suis déjà
    return v;
  }
  function oublierInvitation() { try { localStorage.removeItem(CLE_INVITATION); } catch (e) {} }
  function afficherInvitation(nouvelle) {
    var v = invitationEnCours(), b = document.getElementById('sg-invitation');
    if (!v) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement('div'); b.id = 'sg-invitation';
      b.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:6000;background:#fff4c2;border:2px solid #f2c94c;border-radius:18px;padding:12px 14px;' +
        'box-shadow:0 8px 26px rgba(0,0,0,.25);font:16px system-ui,sans-serif;color:#1d2b36;max-width:520px;margin:0 auto';
      document.body.appendChild(b);
    }
    b.innerHTML = '<div style="font-size:19px;font-weight:700;line-height:1.25">✉️ ' + esc(v.pseudo) + ' t\'invite à une partie ' + (/^[aeiouéèh]/i.test(JEUX[v.jeu].nom) ? 'd\'' : 'de ') + '<b>' + esc(JEUX[v.jeu].nom) + '</b></div>' +
      '<div style="display:flex;gap:8px;margin-top:10px">' +
      '<button data-r="oui" style="flex:1;border:none;border-radius:14px;padding:13px;font:inherit;font-size:18px;font-weight:800;background:#2f9e44;color:#fff;cursor:pointer">Rejoindre</button>' +
      '<button data-r="non" style="border:2px solid #ced4da;border-radius:14px;padding:13px 16px;font:inherit;font-size:17px;font-weight:700;background:#fff;color:#495057;cursor:pointer">Plus tard</button></div>';
    b.querySelector('[data-r="oui"]').onclick = () => { oublierInvitation(); b.remove(); location.href = JEUX[v.jeu].page + '?amis&salon=' + encodeURIComponent(v.salon); };
    b.querySelector('[data-r="non"]').onclick = () => { oublierInvitation(); b.remove(); };
    if (nouvelle) {
      try { if (lire('brillant-son') !== false && typeof Sons !== 'undefined') Sons.jouer('toc'); } catch (e) {}
      try { if (navigator.vibrate && lire('brillant-vibration') !== false) navigator.vibrate([80, 60, 80, 60, 80]); } catch (e) {}
    }
  }

  function signalerEmote(id, e) {
    try { window.dispatchEvent(new CustomEvent('desdale-emote', { detail: { id: id, e: +e || 0 } })); } catch (x) {}
    montrerEmote(id, +e || 0);
  }

  function rendre(defiler) {
    try { window.dispatchEvent(new CustomEvent('desdale-membres')); } catch (x) {}
    if (!el.bulle) return;
    var nb = listeMembres().length, nl = nonLus(), inv = suisInvisible();
    etatCnx = etatConnexion();
    el.bulle.className = (role ? '' : 'hors') + (inv ? ' invisible' : '') + (etatCnx === 'ko' ? ' alerte' : '');
    el.bulle.title = etatCnx === 'ok' ? 'Connecté' : etatCnx === 'ko' ? 'Pas de connexion' : 'Connexion…';
    el.bulle.innerHTML = (inv ? '👻' : '💬') + (etatCnx === 'ok' ? '<span class="sg-cnx"></span>' : etatCnx === 'ko' ? '<span class="sg-cnx ko">!</span>' : '') + (nl ? '<span class="sg-pastille">' + (nl > 9 ? '9+' : nl) + '</span>' : '') + (nb > 1 ? '<span class="sg-nb">' + nb + '</span>' : '');
    var ici = document.getElementById('sg-ici');
    if (ici) {
      var autres = listeMembres().filter(m => m.id !== monId());
      // Carte de l'accueil : seulement les présents (le chat passe par la bulle) ; un toucher montre qui est où
      var max = 9, reste = autres.length - max;
      ici.innerHTML = '<div class="sg-carte"><span class="sg-titre"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#2b8a3e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.8-3.1 3-4.9 5.5-4.9s4.7 1.8 5.5 4.9"/><circle cx="16.5" cy="9" r="2.6"/><path d="M16.2 14.1c2.2.1 3.8 1.6 4.4 4.4"/></svg>En ligne</span><span class="sg-avs">' +
        (autres.length ? autres.slice(0, reste > 0 ? max - 1 : max).map(m => avatar(m, 30)).join('') +
          (reste > 0 ? '<span class="sg-av sg-plus" style="width:30px;height:30px">+' + (reste + 1) + '</span>' : '')
          : '<span style="color:#8a97a1;font-size:14px">' + (role ? 'personne d\'autre pour l\'instant' : 'connexion…') + '</span>') +
        '</span></div>';
      ici.firstChild.onclick = () => ouvrir_panneau('presents');
    }
    if (!ouvert || !el.panneau) return;
    var c = canalSalon();
    if (onglet === 'salon' && !c) onglet = 'tous';
    var tabs = [['presents', '👥 ' + nb], ['tous', '💬 Tous']];
    if (c) tabs.push(['salon', '🎲 Ce salon']);
    tabs.push(['profil', '🙂 Moi']);
    var bar = el.panneau.querySelector('.sg-onglets');
    bar.innerHTML = tabs.map(t => '<button data-o="' + t[0] + '" class="' + (onglet === t[0] ? 'actif' : '') + '">' + t[1] + '</button>').join('');
    bar.querySelectorAll('button').forEach(x => { x.onclick = () => changerOnglet(x.dataset.o); });
    var et = el.panneau.querySelector('.sg-etat');
    et.className = 'sg-etat' + (etatCnx === 'ko' ? ' ko' : '');
    et.textContent = navigator.onLine === false ? '⚠️ Ton téléphone n\'a plus Internet (Wi-Fi ou 4G coupés ?)'
      : etatCnx === 'ok' ? '🟢 Connecté · salon global en ligne' + (role === 'hote' ? ' (tu le tiens)' : '')
      : etatCnx === 'ko' ? '⚠️ Pas de connexion pour l\'instant : nouvel essai tout seul… (essaie la 4G si le Wi-Fi bloque)'
      : 'Salon global · connexion…';
    var corps = el.panneau.querySelector('#sg-corps'), pied = el.panneau.querySelector('.sg-pied');
    if (onglet === 'presents') { corps.innerHTML = vueInvisible() + vuePresents(); pied.innerHTML = ''; pied.style.display = 'none';
      corps.querySelector('[data-invisible]').onclick = basculerInvisible;
      corps.querySelectorAll('[data-rejoindre]').forEach(x => { x.onclick = () => rejoindrePartie(x.dataset.rejoindre); });
      corps.querySelectorAll('[data-visiter]').forEach(x => { x.onclick = () => { location.href = 'compagnon/?visite=' + encodeURIComponent(x.dataset.visiter); }; }); }
    else if (onglet === 'profil') { pied.innerHTML = ''; pied.style.display = 'none'; vueProfil(corps); }
    else {
      var canal = onglet === 'salon' ? c : 'tous';
      var liste = messages.filter(m => m.canal === canal);
      var enBas = corps.scrollHeight - corps.scrollTop - corps.clientHeight < 40;
      corps.innerHTML = liste.length ? liste.map(vueMessage).join('') : '<div class="sg-vide">' + (onglet === 'salon' ? 'Rien encore dans ce salon. Dis bonjour !' : 'Pas encore de message. Lance la discussion !') + '</div>';
      if (defiler || enBas) corps.scrollTop = corps.scrollHeight;
      if (!pied.querySelector('input')) {
        pied.style.display = '';
        pied.innerHTML = '<div class="sg-emotions">' + EMOTIONS.map(e => '<button data-e="' + e + '">' + e + '</button>').join('') + '</div>' +
          '<form class="sg-saisie"><input type="text" maxlength="300" placeholder="Ton message…" autocomplete="off" enterkeyhint="send"><button class="sg-btn plein" type="submit">➤</button></form>';
        var champ = pied.querySelector('input');
        pied.querySelectorAll('[data-e]').forEach(x => { x.onclick = () => {
          if (champ.value.trim()) { champ.value += x.dataset.e; champ.focus(); }
          else ecrireMessage(x.dataset.e, onglet === 'salon' ? canalSalon() : 'tous');
        }; });
        pied.querySelector('form').onsubmit = (e) => {
          e.preventDefault();
          if (ecrireMessage(champ.value, onglet === 'salon' ? canalSalon() : 'tous')) champ.value = '';
        };
      }
      marquerLus();
      el.bulle.innerHTML = (inv ? '👻' : '💬') + (nb > 1 ? '<span class="sg-nb">' + nb + '</span>' : '');
    }
  }
  // Interrupteur « invisible » : on joue tranquille, sans apparaître chez les autres
  function vueInvisible() {
    var inv = suisInvisible();
    return '<div class="sg-invisible' + (inv ? ' actif' : '') + '"><div><b>👻 Invisible</b><div>' +
      (inv ? 'Personne ne te voit en ligne. Tu peux lire, et tes messages restent signés si tu écris.' : 'Pour jouer tranquille sans apparaître chez les autres.') +
      '</div></div><button class="sg-interrupteur" data-invisible role="switch" aria-checked="' + inv + '"><span></span></button></div>';
  }
  function vuePresents() {
    var moi = monId(), mon = ou();
    var l = listeMembres().sort((a, b) => (a.id === moi ? -1 : b.id === moi ? 1 : a.pseudo.localeCompare(b.pseudo)));
    if (!l.length) return '<div class="sg-vide">' + (role ? 'Personne pour l\'instant.' : 'Connexion au salon global…') + '</div>';
    return l.map(m => {
      var peutRejoindre = m.id !== moi && m.ou && m.ou.salon && !(m.ou.jeu === mon.jeu && simplifier(m.ou.salon) === simplifier(mon.salon));
      var cp = m.cp && typeof CP !== 'undefined' ? '<div class="sg-cp">' + dessinCompagnon(m.cp, 30) + '<span>' + esc(m.cp.n) + (m.cp.ne ? ' · ' + esc(ageCompagnon(m.cp.ne)) : '') + '</span></div>' : '';
      return '<div class="sg-membre">' + avatar(m, 34) + '<div class="sg-qui"><div class="sg-nom">' + esc(m.pseudo) + (m.id === moi ? ' (moi)' : '') + '</div>' +
             '<div class="sg-ou">' + esc(ouTexte(m.ou)) + '</div>' + cp + '</div>' +
             '<div class="sg-actions">' + (peutRejoindre ? '<button class="sg-btn plein" data-rejoindre="' + esc(m.id) + '">Rejoindre</button>' : '') +
             (m.cp && m.id !== moi ? '<button class="sg-btn" data-visiter="' + esc(m.id) + '">🏠 Visiter</button>' : '') + '</div></div>';
    }).join('');
  }
  function vueMessage(m) {
    var moi = m.de === monId();
    var mb = membres[m.de] || m;
    var seulEmoji = /^(\p{Extended_Pictographic}|️|‍|\s){1,6}$/u.test(m.texte);
    return '<div class="sg-msg' + (moi ? ' moi' : '') + '">' + avatar(mb, 28) + '<div class="sg-bloc"><div class="sg-entete"><b>' + esc(m.pseudo) + '</b> · ' + heure(m.h) + '</div>' +
           '<div class="sg-texte' + (seulEmoji ? ' gros' : '') + '">' + esc(m.texte) + '</div></div></div>';
  }
  // « , jusqu'à demain 8 h 50 » : fin du choix du serveur public (il ne dure qu'un jour, reseau.js)
  function finChoixPublic() {
    var t = Reseau.publicJusqua ? Reseau.publicJusqua() : 0;
    if (!t) return '';
    var d = new Date(t), jour = d.toDateString() === new Date().toDateString() ? 'aujourd\'hui' : 'demain';
    return ', jusqu\'à ' + jour + ' ' + d.getHours() + ' h ' + String(d.getMinutes()).padStart(2, '0');
  }
  // Quel serveur de mise en relation sert ce téléphone (reseau.js), avec un interrupteur de secours
  function vueReseau() {
    if (typeof Reseau === 'undefined' || !Reseau.configure()) return '';
    var e = Reseau.etat(), f = Reseau.forcePublic();
    var txt = e === 'desdale' ? '🟢 Serveur de Désdale (Cloudflare)' : f ? '⚪ Serveur public (choisi sur ce téléphone' + finChoixPublic() + ')' : '🟠 Serveur public (secours pour quelques minutes)';
    return '<div style="margin-top:14px;padding-top:10px;border-top:1px solid #e3e8ec;font-size:12px;color:#6b7a86"><b>Réseau</b> : ' + txt +
      '<div style="margin-top:6px"><button class="sg-btn" data-reseau>' + (f ? 'Revenir au serveur de Désdale' : 'Utiliser le serveur public') + '</button></div>' +
      '<div style="margin-top:4px">En cas de souci de connexion. La page se recharge.</div></div>';
  }
  function vueProfil(corps) {
    var p = profil();
    corps.innerHTML = '<div class="sg-profil">' +
      vueInvisible() + '<div class="sg-apercu">' + avatar(publicProfil(), 48) + '<div><b>' + esc(p.pseudo || 'Anonyme') + '</b><div style="font-size:12px;color:#6b7a86">C\'est ainsi que les autres te voient.</div></div></div>' +
      '<label>Pseudo</label><input type="text" maxlength="20" value="' + esc(p.pseudo || '') + '" placeholder="ex : Alex">' +
      '<label>Couleur</label><div class="sg-choix sg-couleurs">' + COULEURS.map(c => '<button data-c="' + c + '" class="' + (p.couleur === c ? 'actif' : '') + '" style="background:' + c + '"></button>').join('') + '</div>' +
      '<label>Image</label><div class="sg-choix sg-emojis"><button data-em="" class="' + (!p.emoji && !p.image ? 'actif' : '') + '" style="font-size:13px;font-weight:800">Aa</button>' +
      EMOJIS.map(e => '<button data-em="' + e + '" class="' + (p.emoji === e && !p.image ? 'actif' : '') + '">' + e + '</button>').join('') + '</div>' +
      '<div style="margin-top:10px;display:flex;gap:8px"><button class="sg-btn" data-photo>📷 Ma photo</button>' + (p.image ? '<button class="sg-btn" data-oter>Retirer la photo</button>' : '') + '</div>' +
      '<input type="file" accept="image/*" style="display:none">' +
      '<div style="font-size:12px;color:#8a97a1;margin-top:10px">Ta photo est réduite et partagée seulement avec les joueurs connectés au salon global.</div>' +
      vueReseau() + '</div>';
    corps.querySelector('[data-invisible]').onclick = basculerInvisible;
    var bReseau = corps.querySelector('[data-reseau]');
    if (bReseau) bReseau.onclick = () => { Reseau.forcerPublic(!Reseau.forcePublic()); location.reload(); };
    var champ = corps.querySelector('input[type=text]');
    champ.onchange = () => { var q = profil(); q.pseudo = champ.value.trim().slice(0, 20); enregistrerProfil(q); };
    corps.querySelectorAll('[data-c]').forEach(x => { x.onclick = () => { var q = profil(); q.couleur = x.dataset.c; enregistrerProfil(q); }; });
    corps.querySelectorAll('[data-em]').forEach(x => { x.onclick = () => { var q = profil(); q.emoji = x.dataset.em; q.image = ''; enregistrerProfil(q); }; });
    var fichier = corps.querySelector('input[type=file]');
    corps.querySelector('[data-photo]').onclick = () => { fichier.value = ''; fichier.click(); };
    var oter = corps.querySelector('[data-oter]');
    if (oter) oter.onclick = () => { var q = profil(); q.image = ''; enregistrerProfil(q); };
    fichier.onchange = () => {
      var f = fichier.files && fichier.files[0];
      if (!f) return;
      var lecteur = new FileReader();
      lecteur.onload = () => {
        var img = new Image();
        img.onload = () => {
          var T = 72, cv = document.createElement('canvas'), cote = Math.min(img.width, img.height);
          cv.width = T; cv.height = T;
          cv.getContext('2d').drawImage(img, (img.width - cote) / 2, (img.height - cote) / 2, cote, cote, 0, 0, T, T);
          var url = cv.toDataURL('image/webp', 0.8);
          if (url.indexOf('data:image/webp') !== 0) url = cv.toDataURL('image/jpeg', 0.8);
          var q = profil(); q.image = url; enregistrerProfil(q);
        };
        img.src = lecteur.result;
      };
      lecteur.readAsDataURL(f);
    };
  }

  // ================== DÉMARRAGE ==================
  function demarrer(j) {
    jeu = JEUX[j] ? j : 'accueil';
    var lancer = () => { installer(); demarrerReseau(); suiteRejoindre(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lancer); else setTimeout(lancer, 0);
  }
  var script = document.currentScript;
  if (script && script.dataset.jeu) demarrer(script.dataset.jeu);

  return { demarrer: demarrer, ouvrir: ouvrir_panneau, nonLus: () => { try { return nonLus(); } catch (e) { return 0; } }, estOuvert: () => ouvert, pret: () => !!role, membre: id => membres[id] || null, demander: demander, envoyerA: envoyerA,
           membresDuSalon: membresDuSalon, emote: emote, EMOTES: EMOTES, ORDRE_EMOTES: ORDRE_EMOTES, ouvrirMenu: ouvrirMenu, emoteA: emoteA, position: position, positions: positions, presents: presents, saluer: saluer, inviter: inviter, afficherInvitation: afficherInvitation, monId: monId, reserverBas: reserverBas, dessinCompagnon: dessinCompagnon, _etat: () => ({ role: role, membres: membres, messages: messages, ou: ou() }) };
})();
