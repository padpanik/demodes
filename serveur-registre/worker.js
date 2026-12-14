// Worker « desdale-registre » : le registre des joueurs de Désdale (une fiche publique par personne).
// Chaque téléphone publie sa fiche (pseudo, couleur, résumé du compagnon, parties et records) et lit celles des autres,
// pour savoir qui existe et comparer les scores même quand personne n'est connecté.
// Seuls les téléphones qui ont le code d'accès peuvent lire ou écrire : en-tête X-Desdale = clé de salon (secret CLE,
// le même que pour le serveur de mise en relation ; jamais dans le dépôt).
// Une fiche ne s'écrit qu'avec son jeton (tiré par le téléphone, gardé dans sa sauvegarde) : le premier envoi « réserve » l'identifiant.
// 4.27 : la copie de chaque maison (table maisons : visite quand l'ami n'est pas là) et la boîte aux lettres
// (table lettres : petits mots tout faits, câlin, cadeau de récolte, lus au retour de l'ami).
// 5.88 : les parcours du mini-golf (tables golf_sets, golf_historique) : lus par tous, écrits par l'admin seul
// (empreinte de son jeton gardée dans reglages à la première activation). Plus tard : propositions de tous (statut « propose »).
// Base D1 « desdale-registre », liaison DB (voir schema.sql et LISEZMOI.md).

const ID = /^[a-z0-9]{4,40}$/i;
const JETON = /^[0-9a-f]{32}$/;
const TAILLE_MAX = 8 * 1024;          // une fiche fait 1 à 3 Ko
const ECART_MIN = 60 * 1000;          // au plus une publication par minute pour une même personne
const OUBLI = 365 * 24 * 3600 * 1000; // fiches muettes depuis un an : plus montrées
const MAX_FICHES = 500;
const MAISON_MAX = 48 * 1024;         // une maison fait 5 à 15 Ko (pièces et objets)
const ECART_MAISON = 20 * 1000;
const BOITE_MAX = 40;                 // lettres en attente dans une boîte
const ECART_LETTRE = 10 * 60 * 1000;  // une lettre toutes les 10 min d'un même ami à un même ami
const OUBLI_LETTRE = 60 * 24 * 3600 * 1000;
const RESSOURCES = ['bois', 'pierre', 'plante', 'cristal'];
const SET_MAX = 160 * 1024;           // un parcours de 18 trous fait 6 à 15 Ko
const VERSIONS_GARDEES = 30;          // versions précédentes gardées par parcours (pour revenir en arrière)
const ID_SET = /^[a-z0-9]{2,16}$/;
const JETON_ADMIN = /^[0-9a-f]{64}$/;

function entetes(origine, env) {
  const ok = (env.ORIGINES || '').split(',').map(s => s.trim()).filter(Boolean);
  const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Vary': 'Origin' };
  if (origine && ok.indexOf(origine) !== -1) {
    h['Access-Control-Allow-Origin'] = origine;
    h['Access-Control-Allow-Methods'] = 'GET, PUT, POST, DELETE, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Authorization, Content-Type, X-Desdale, X-Admin';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}
function reponse(statut, corps, h) { return new Response(JSON.stringify(corps), { status: statut, headers: h }); }

// Comparaison sans fuite de temps (même principe que le serveur de mise en relation)
function bonneCle(cle, env) {
  if (!env.CLE || typeof cle !== 'string' || cle.length !== env.CLE.length) return false;
  let d = 0;
  for (let i = 0; i < cle.length; i++) d |= cle.charCodeAt(i) ^ env.CLE.charCodeAt(i);
  return d === 0;
}
async function empreinte(texte) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('desdale-registre-jeton:' + texte));
  return [...new Uint8Array(b)].slice(0, 16).map(x => x.toString(16).padStart(2, '0')).join('');
}

// Ce qu'on accepte dans une fiche (le reste est ignoré)
function nettoyerFiche(f) {
  if (!f || typeof f !== 'object') return null;
  const pseudo = String(f.pseudo || '').trim().slice(0, 20);
  if (!pseudo) return null;
  const profil = f.profil && typeof f.profil === 'object' ? f.profil : {};
  const scores = {};
  if (f.scores && typeof f.scores === 'object') {
    Object.keys(f.scores).slice(0, 80).forEach(k => {
      const s = f.scores[k];
      if (!/^[a-z0-9:_-]{1,40}$/.test(k) || !s || typeof s !== 'object') return;
      const v = Number(s.v);
      if (!isFinite(v) || Math.abs(v) > 1e9) return;
      const x = { v: Math.round(v) };
      if (s.d && typeof s.d === 'object') x.d = s.d;
      scores[k] = x;
    });
  }
  const p = JSON.stringify(profil), sc = JSON.stringify(scores);
  if (p.length > 2048 || sc.length > 6144) return null;
  return { pseudo, profil: p, scores: sc };
}

// ---------- Parcours du mini-golf (5.88) ----------
async function empreinteAdmin(jeton) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('desdale-admin-serveur:' + jeton));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
// L'admin : le jeton (X-Admin, tiré de son mot de passe sur le téléphone) dont l'empreinte a été gardée à l'activation
async function estAdmin(req, env) {
  const j = req.headers.get('X-Admin') || '';
  if (!JETON_ADMIN.test(j)) return false;
  const r = await env.DB.prepare("SELECT valeur FROM reglages WHERE cle = 'admin'").first();
  if (!r) return false;
  const e = await empreinteAdmin(j);
  let d = e.length === r.valeur.length ? 0 : 1;
  for (let i = 0; i < e.length && i < r.valeur.length; i++) d |= e.charCodeAt(i) ^ r.valeur.charCodeAt(i);
  return d === 0;
}
// Un parcours : nom, icône, texte, ambiance, 1 à 18 trous au format de minigolf-trous.js (plan en texte, objets) ; le reste est ignoré
function nettoyerSet(s, id) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.trous) || !s.trous.length || s.trous.length > 18) return null;
  const nom = String(s.nom || '').trim().slice(0, 40);
  if (!nom) return null;
  const pt = p => Array.isArray(p) && p.length === 2 && p.every(x => typeof x === 'number' && isFinite(x) && Math.abs(x) < 100);
  const vus = {}, trous = [];
  for (const t of s.trous) {
    if (!t || typeof t !== 'object' || typeof t.id !== 'string' || !/^[a-z0-9]{2,24}$/i.test(t.id) || vus[t.id]) return null;
    vus[t.id] = true;
    if (!Array.isArray(t.plan) || !t.plan.length || t.plan.length > 12 || t.plan.some(l => typeof l !== 'string' || l.length > 60)) return null;
    if (!pt(t.depart) || !pt(t.trou)) return null;
    const par = Math.round(Number(t.par));
    if (!(par >= 1 && par <= 9)) return null;
    const o = { id: t.id, nom: String(t.nom || '').trim().slice(0, 40) || 'Sans nom', par, depart: t.depart, trou: t.trou };
    if (t.bord === 'pierre' || t.bord === 'neige') o.bord = t.bord;   // 5.89 : bordures en congère (montagne)
    o.plan = t.plan;
    o.objets = Array.isArray(t.objets) ? t.objets.filter(x => x && typeof x === 'object' && typeof x.t === 'string').slice(0, 80) : [];
    trous.push(o);
  }
  return { id, nom, ico: String(s.ico || '⛳').slice(0, 8), texte: String(s.texte || '').trim().slice(0, 160),
    theme: /^[a-z]{2,12}$/.test(s.theme || '') ? s.theme : 'jardin', trous };
}

// Une lettre : un mot tout fait (son identifiant, le texte est sur le téléphone), un câlin, un petit cadeau de récolte
function nettoyerLettre(q) {
  if (!q || typeof q !== 'object') return null;
  const l = {};
  if (typeof q.mot === 'string' && /^[a-z]{2,12}$/.test(q.mot)) l.mot = q.mot;
  if (q.calin === true) l.calin = true;
  if (q.cadeau && RESSOURCES.indexOf(q.cadeau.r) !== -1) {
    const n = Math.round(Number(q.cadeau.n));
    if (n >= 1 && n <= 3) l.cadeau = { r: q.cadeau.r, n };
  }
  if (!l.mot && !l.calin && !l.cadeau) return null;
  l.p = String(q.p || '').trim().slice(0, 20);   // pseudo de l'expéditeur au moment de l'envoi
  return l;
}

export default {
  async fetch(req, env) {
    const origine = req.headers.get('Origin') || '';
    const h = entetes(origine, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    if (!h['Access-Control-Allow-Origin']) return reponse(403, { erreur: 'origine' }, h);
    if (!bonneCle(req.headers.get('X-Desdale') || '', env)) return reponse(401, { erreur: 'acces' }, h);

    const url = new URL(req.url);
    const maintenant = Date.now();

    // Toutes les fiches : on ne renvoie jamais le jeton
    if (url.pathname === '/r' && req.method === 'GET') {
      const r = await env.DB.prepare('SELECT id, pseudo, profil, scores, vu FROM joueurs WHERE vu > ? ORDER BY vu DESC LIMIT ?')
        .bind(maintenant - OUBLI, MAX_FICHES).all();
      const fiches = (r.results || []).map(x => {
        let profil = {}, scores = {};
        try { profil = JSON.parse(x.profil || '{}'); } catch (e) {}
        try { scores = JSON.parse(x.scores || '{}'); } catch (e) {}
        return { id: x.id, pseudo: x.pseudo, profil, scores, vu: x.vu };
      });
      return reponse(200, { t: maintenant, fiches }, h);
    }

    // ---------- Parcours du mini-golf (5.88) ----------
    // Tous les parcours en ligne (« retire » : le parcours redevient celui du jeu, ou disparaît s'il n'y est pas)
    if (url.pathname === '/g' && req.method === 'GET') {
      const r = await env.DB.prepare("SELECT id, donnees, rev, statut, vu FROM golf_sets WHERE statut IN ('publie', 'retire') ORDER BY cree").all();
      const sets = (r.results || []).map(x => {
        let d = null;
        if (x.statut === 'publie') { try { d = JSON.parse(x.donnees); } catch (e) {} }
        return { id: x.id, rev: x.rev, statut: x.statut, vu: x.vu, set: d };
      });
      return reponse(200, { t: maintenant, sets }, h);
    }
    // Activation de l'admin : la première fois, l'empreinte du jeton est gardée ; ensuite, seul ce jeton est reconnu
    if (url.pathname === '/admin' && req.method === 'POST') {
      const j = req.headers.get('X-Admin') || '';
      if (!JETON_ADMIN.test(j)) return reponse(400, { erreur: 'jeton' }, h);
      await env.DB.prepare("INSERT OR IGNORE INTO reglages (cle, valeur) VALUES ('admin', ?)").bind(await empreinteAdmin(j)).run();
      if (!await estAdmin(req, env)) return reponse(403, { erreur: 'admin' }, h);
      return reponse(200, { ok: true }, h);
    }
    const g = url.pathname.match(/^\/g\/([^/]+)(\/versions)?$/);
    if (g) {
      const id = g[1];
      if (!ID_SET.test(id)) return reponse(404, { erreur: 'adresse' }, h);
      if (!await estAdmin(req, env)) return reponse(403, { erreur: 'admin' }, h);
      const avant = await env.DB.prepare('SELECT donnees, rev, statut FROM golf_sets WHERE id = ?').bind(id).first();
      const garder = () => [
        env.DB.prepare('INSERT INTO golf_historique (id, donnees, rev, statut, t) VALUES (?, ?, ?, ?, ?)').bind(id, avant.donnees, avant.rev, avant.statut, maintenant),
        env.DB.prepare('DELETE FROM golf_historique WHERE id = ?1 AND n NOT IN (SELECT n FROM golf_historique WHERE id = ?1 ORDER BY n DESC LIMIT ?2)').bind(id, VERSIONS_GARDEES)
      ];
      // Versions précédentes (pour revenir en arrière : le téléphone republie celle qu'on choisit)
      if (g[2] && req.method === 'GET') {
        const r = await env.DB.prepare('SELECT n, donnees, rev, statut, t FROM golf_historique WHERE id = ? ORDER BY n DESC LIMIT ?').bind(id, VERSIONS_GARDEES).all();
        const versions = (r.results || []).map(x => { let d = null; try { d = JSON.parse(x.donnees); } catch (e) {} return { n: x.n, rev: x.rev, statut: x.statut, t: x.t, set: d }; });
        return reponse(200, { t: maintenant, versions }, h);
      }
      if (g[2]) return reponse(405, { erreur: 'méthode' }, h);
      if (req.method === 'PUT') {
        const corps = await req.text();
        if (corps.length > SET_MAX) return reponse(413, { erreur: 'trop grand' }, h);
        let d;
        try { d = nettoyerSet(JSON.parse(corps), id); } catch (e) { d = null; }
        if (!d) return reponse(400, { erreur: 'format' }, h);
        const rev = avant ? avant.rev + 1 : 1;
        await env.DB.batch((avant ? garder() : []).concat([
          env.DB.prepare("INSERT INTO golf_sets (id, donnees, rev, statut, auteur, vu, cree) VALUES (?1, ?2, ?3, 'publie', 'admin', ?4, ?4) " +
            "ON CONFLICT(id) DO UPDATE SET donnees = excluded.donnees, rev = excluded.rev, statut = 'publie', vu = excluded.vu").bind(id, JSON.stringify(d), rev, maintenant)
        ]));
        return reponse(200, { ok: true, rev, t: maintenant }, h);
      }
      if (req.method === 'DELETE') {
        if (!avant) return reponse(404, { erreur: 'aucun' }, h);
        await env.DB.batch(garder().concat([
          env.DB.prepare("UPDATE golf_sets SET statut = 'retire', rev = rev + 1, vu = ? WHERE id = ?").bind(maintenant, id)
        ]));
        return reponse(200, { ok: true }, h);
      }
      return reponse(405, { erreur: 'méthode' }, h);
    }

    const m = url.pathname.match(/^\/([rmb])\/([^/]+)$/);
    if (!m || !ID.test(m[2])) return reponse(404, { erreur: 'adresse' }, h);
    const quoi = m[1], id = m[2];

    // La maison d'un ami : lisible par tous ceux qui ont le code d'accès
    if (quoi === 'm' && req.method === 'GET') {
      const x = await env.DB.prepare('SELECT m.donnees, m.vu, j.pseudo, j.vu AS fvu FROM maisons m JOIN joueurs j ON j.id = m.id WHERE m.id = ?').bind(id).first();
      if (!x) return reponse(404, { erreur: 'aucune' }, h);
      let donnees = null;
      try { donnees = JSON.parse(x.donnees); } catch (e) {}
      return reponse(200, { id, pseudo: x.pseudo, vu: x.vu, fvu: x.fvu, donnees }, h);
    }

    // Écrire une lettre dans la boîte de « id » : signée par l'expéditeur (sa fiche et son jeton)
    if (quoi === 'b' && req.method === 'POST') {
      const corps = await req.text();
      if (corps.length > 2048) return reponse(413, { erreur: 'trop grande' }, h);
      let q;
      try { q = JSON.parse(corps); } catch (e) { q = null; }
      const de = q && typeof q.de === 'string' ? q.de : '';
      const l = nettoyerLettre(q);
      if (!ID.test(de) || de === id || !l) return reponse(400, { erreur: 'format' }, h);
      const jt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      if (!JETON.test(jt)) return reponse(401, { erreur: 'jeton' }, h);
      const exp = await env.DB.prepare('SELECT jeton FROM joueurs WHERE id = ?').bind(de).first();
      if (!exp || exp.jeton !== await empreinte(jt)) return reponse(403, { erreur: 'jeton' }, h);
      const dest = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM joueurs WHERE id = ?1) AS existe, ' +
        '(SELECT COUNT(*) FROM lettres WHERE pour = ?1) AS n, (SELECT MAX(t) FROM lettres WHERE pour = ?1 AND de = ?2) AS der').bind(id, de).first();
      if (!dest || !dest.existe) return reponse(404, { erreur: 'aucune' }, h);
      if (dest.der && maintenant - dest.der < ECART_LETTRE) return reponse(429, { erreur: 'trop tôt' }, h);
      if (dest.n >= BOITE_MAX) return reponse(409, { erreur: 'boîte pleine' }, h);
      await env.DB.prepare('INSERT INTO lettres (pour, de, quoi, t) VALUES (?, ?, ?, ?)').bind(id, de, JSON.stringify(l), maintenant).run();
      return reponse(200, { ok: true, t: maintenant }, h);
    }

    // Le reste concerne ma fiche, ma maison ou ma boîte : avec mon jeton
    const jeton = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (!JETON.test(jeton)) return reponse(401, { erreur: 'jeton' }, h);
    const ej = await empreinte(jeton);
    const avant = await env.DB.prepare('SELECT jeton, vu FROM joueurs WHERE id = ?').bind(id).first();
    if (avant && avant.jeton !== ej) return reponse(403, { erreur: 'jeton' }, h);

    if (quoi === 'r' && req.method === 'PUT') {
      const corps = await req.text();
      if (corps.length > TAILLE_MAX) return reponse(413, { erreur: 'trop grande' }, h);
      let f;
      try { f = nettoyerFiche(JSON.parse(corps)); } catch (e) { f = null; }
      if (!f) return reponse(400, { erreur: 'format' }, h);
      if (avant && maintenant - avant.vu < ECART_MIN) return reponse(429, { erreur: 'trop tôt' }, h);
      await env.DB.prepare(
        'INSERT INTO joueurs (id, jeton, pseudo, profil, scores, vu, cree) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6) ' +
        'ON CONFLICT(id) DO UPDATE SET pseudo = excluded.pseudo, profil = excluded.profil, scores = excluded.scores, vu = excluded.vu ' +
        'WHERE joueurs.jeton = excluded.jeton'
      ).bind(id, ej, f.pseudo, f.profil, f.scores, maintenant).run();
      return reponse(200, { ok: true, t: maintenant }, h);
    }

    // Retirer sa fiche retire aussi sa maison et sa boîte
    if (quoi === 'r' && req.method === 'DELETE') {
      if (avant) await env.DB.batch([
        env.DB.prepare('DELETE FROM joueurs WHERE id = ? AND jeton = ?').bind(id, ej),
        env.DB.prepare('DELETE FROM maisons WHERE id = ?').bind(id),
        env.DB.prepare('DELETE FROM lettres WHERE pour = ?').bind(id)
      ]);
      return reponse(200, { ok: true }, h);
    }

    // Ma maison et ma boîte demandent une fiche déjà publiée
    if (!avant) return reponse(409, { erreur: 'fiche' }, h);

    if (quoi === 'm' && req.method === 'PUT') {
      const corps = await req.text();
      if (corps.length > MAISON_MAX) return reponse(413, { erreur: 'trop grande' }, h);
      let d;
      try { d = JSON.parse(corps); } catch (e) { d = null; }
      if (!d || typeof d !== 'object' || !d.a || typeof d.a !== 'object') return reponse(400, { erreur: 'format' }, h);
      const der = await env.DB.prepare('SELECT vu FROM maisons WHERE id = ?').bind(id).first();
      if (der && maintenant - der.vu < ECART_MAISON) return reponse(429, { erreur: 'trop tôt' }, h);
      await env.DB.prepare('INSERT INTO maisons (id, donnees, vu) VALUES (?1, ?2, ?3) ON CONFLICT(id) DO UPDATE SET donnees = excluded.donnees, vu = excluded.vu')
        .bind(id, JSON.stringify(d), maintenant).run();
      return reponse(200, { ok: true, t: maintenant }, h);
    }
    if (quoi === 'm' && req.method === 'DELETE') {
      await env.DB.prepare('DELETE FROM maisons WHERE id = ?').bind(id).run();
      return reponse(200, { ok: true }, h);
    }

    // Ma boîte aux lettres : lire (les vieilles lettres sont oubliées), puis vider jusqu'à la dernière lue
    if (quoi === 'b' && req.method === 'GET') {
      await env.DB.prepare('DELETE FROM lettres WHERE pour = ? AND t < ?').bind(id, maintenant - OUBLI_LETTRE).run();
      const r = await env.DB.prepare('SELECT n, de, quoi, t FROM lettres WHERE pour = ? ORDER BY n LIMIT ?').bind(id, BOITE_MAX).all();
      const lettres = (r.results || []).map(x => { let q = {}; try { q = JSON.parse(x.quoi); } catch (e) {} return Object.assign(q, { n: x.n, de: x.de, t: x.t }); });
      return reponse(200, { t: maintenant, lettres }, h);
    }
    if (quoi === 'b' && req.method === 'DELETE') {
      const jusqua = Number(url.searchParams.get('jusqua'));
      if (!isFinite(jusqua) || jusqua < 1) return reponse(400, { erreur: 'format' }, h);
      await env.DB.prepare('DELETE FROM lettres WHERE pour = ? AND n <= ?').bind(id, Math.floor(jusqua)).run();
      return reponse(200, { ok: true }, h);
    }

    return reponse(405, { erreur: 'méthode' }, h);
  }
};
