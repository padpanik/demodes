// ================== MINI-GOLF : PARCOURS EN LIGNE (5.88) ==================
// Les parcours (jardin, plage, et ceux qu'on crée) se publient sur le Worker desdale-registre (table golf_sets) : tout le monde les lit,
// seul l'admin les écrit. Un parcours en ligne remplace celui du code de même identifiant ou s'ajoute à la liste ; « retire » = retour à celui du code.
// Copie gardée sur le téléphone (`minigolf-sets`) : le jeu marche hors ligne avec la dernière version lue.
// Signatures : une par trou (`sig`) ; un trou dont la signature change perd ses records et ses scores de la semaine (choix de l'utilisateur).
var MGL = (function () {
  var CACHE = 'minigolf-sets', JETON = 'desdale-admin-serveur', SEL = 'desdale-admin-serveur-v1';
  var temporaires = {};

  function h32(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  // Ce qui change le jeu d'un trou (pas son nom, ni son ambiance)
  function sig(h) { return h32(JSON.stringify([h.par, h.depart, h.trou, h.plan, h.objets || [], h.bord || ''])); }
  function sigs(p) { return p.trous.map(sig); }
  function sigSet(p) { return h32(sigs(p).join('|')); }

  // Parcours du serveur → parcours du jeu (l'ambiance du parcours passe à chaque trou)
  function preparer(s, rev) {
    return { id: s.id, nom: s.nom, ico: s.ico || '⛳', texte: s.texte || '', theme: s.theme || 'jardin', rev: rev || 0, enLigne: true,
      trous: s.trous.map(function (h) { var t = JSON.parse(JSON.stringify(h)); t.theme = s.theme || 'jardin'; return t; }) };
  }
  function cache() { var c = typeof lireStockage === 'function' ? lireStockage(CACHE) : null; return c && Array.isArray(c.sets) ? c : { t: 0, sets: [] }; }
  function composer(enLigne) {
    var par = {}; enLigne.forEach(function (x) { par[x.id] = x; });
    var pub = function (x) { return x && x.statut === 'publie' && x.set && Array.isArray(x.set.trous) && x.set.trous.length; };
    var l = MGT.CODE.map(function (p) { return pub(par[p.id]) ? preparer(par[p.id].set, par[p.id].rev) : p; });
    enLigne.forEach(function (x) { if (pub(x) && !MGT.CODE.some(function (p) { return p.id === x.id; })) l.push(preparer(x.set, x.rev)); });
    Object.keys(temporaires).forEach(function (id) {
      var i = l.findIndex(function (p) { return p.id === id; });
      if (i >= 0) l[i] = temporaires[id]; else l.push(temporaires[id]);
    });
    MGT.definir(l);
  }
  function appliquer() { try { composer(cache().sets); } catch (e) { MGT.definir(MGT.CODE.slice()); } }
  function resume(l) { return JSON.stringify(l.map(function (x) { return [x.id, x.rev, x.statut]; })); }
  function prevenir() { try { window.dispatchEvent(new CustomEvent('minigolf-sets')); } catch (e) {} }
  // Relire les parcours en ligne ; rend true s'ils ont changé
  function lire() {
    if (typeof Registre === 'undefined' || !Registre.appel) return Promise.resolve(false);
    return Registre.appel('GET', '/g').then(function (r) {
      var l = Array.isArray(r.sets) ? r.sets : [], change = resume(l) !== resume(cache().sets);
      ecrireStockage(CACHE, { t: Date.now(), sets: l });
      composer(l);
      if (change) prevenir();
      return change;
    });
  }
  // Partie entre amis : le parcours de l'hôte, pour cette visite seulement
  function temporaire(s) { temporaires[s.id] = preparer(s, s.rev); appliquer(); }
  // Le parcours au format du serveur (pour publier, ou l'envoyer à un ami)
  function exporter(p) {
    return { id: p.id, nom: p.nom, ico: p.ico, texte: p.texte, theme: p.theme || 'jardin', rev: p.rev || 0,
      trous: p.trous.map(function (h) { var t = JSON.parse(JSON.stringify(h)); delete t.theme; return t; }) };
  }
  function enLigne(id) { return cache().sets.find(function (x) { return x.id === id; }) || null; }

  // ---------- Admin ----------
  function jeton() { var j = lireStockage(JETON); return typeof j === 'string' && /^[0-9a-f]{64}$/.test(j) ? j : ''; }
  function deriver(mdp) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(String(mdp).trim().toLowerCase()), 'PBKDF2', false, ['deriveBits'])
      .then(function (cle) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(SEL), iterations: 150000 }, cle, 256); })
      .then(function (b) { return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); });
  }
  // Le mot de passe admin (vérifié d'abord sur le téléphone), puis reconnu par le serveur (la première fois : il le retient)
  function activer(mdp) {
    return ADMIN.deverrouiller(mdp).then(function (ok) {
      if (!ok) throw new Error('Mot de passe admin incorrect.');
      return deriver(mdp);
    }).then(function (j) {
      return Registre.appel('POST', '/admin', null, { 'X-Admin': j }).then(function () { ecrireStockage(JETON, j); return true; }, function (e) {
        if (e.statut === 403) throw new Error('Le serveur reconnaît déjà un autre mot de passe admin.');
        throw e;
      });
    });
  }
  function oublier() { try { localStorage.removeItem(JETON); } catch (e) {} }
  function admin(methode, chemin, corps) {
    if (!jeton()) return Promise.reject(new Error('Active d\'abord l\'admin.'));
    return Registre.appel(methode, chemin, corps, { 'X-Admin': jeton() }).catch(function (e) {
      if (e.statut === 403) { oublier(); e.message = 'Le serveur ne reconnaît plus l\'admin : active-le de nouveau.'; }
      throw e;
    });
  }
  function publier(s) { var d = exporter(s); delete d.rev; return admin('PUT', '/g/' + s.id, JSON.stringify(d)).then(function (r) { return lire().then(function () { return r; }); }); }
  function retirer(id) { return admin('DELETE', '/g/' + id).then(function () { return lire(); }); }
  function versions(id) { return admin('GET', '/g/' + id + '/versions').then(function (r) { return r.versions || []; }); }

  if (typeof window !== 'undefined') appliquer();
  return { sig: sig, sigs: sigs, sigSet: sigSet, lire: lire, appliquer: appliquer, temporaire: temporaire, exporter: exporter, enLigne: enLigne, cache: cache,
    estAdmin: function () { return !!jeton(); }, activer: activer, oublier: oublier, publier: publier, retirer: retirer, versions: versions };
})();
if (typeof module !== 'undefined') module.exports = MGL;
