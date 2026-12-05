// Worker « desdale-sauvegarde » : garde la sauvegarde en ligne (facultative) de chaque joueur de Désdale.
// Le téléphone chiffre tout avant l'envoi (AES-GCM, clé tirée du code de récupération du joueur) :
// ce Worker ne reçoit et ne garde qu'un texte illisible. Il ne connaît ni le code, ni la clé.
// Une sauvegarde = une entrée KV : clé = identifiant (32 caractères hexadécimaux, tiré du code),
// valeur = le paquet chiffré, métadonnées = { j: empreinte du jeton d'écriture, t: heure d'envoi,
//   n: numéro de version (augmenté à chaque envoi), a: appareil qui a fait l'envoi }.
// Plusieurs appareils, un seul à la fois : l'appli envoie le numéro de la version dont elle part (en-tête X-Base) ;
// si quelqu'un a envoyé entre-temps depuis un autre appareil, l'envoi est refusé (409) et l'appli reprend d'abord la plus récente.

const TAILLE_MAX = 1024 * 1024;       // 1 Mo par sauvegarde (une sauvegarde compressée fait quelques dizaines de Ko)
const ECART_MIN = 30 * 1000;          // au plus un envoi toutes les 30 s pour un même joueur
const ID = /^[0-9a-f]{32}$/;
const JETON = /^[0-9a-f]{32}$/;

function entetes(origine, env) {
  const ok = (env.ORIGINES || '').split(',').map(s => s.trim()).filter(Boolean);
  const h = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Vary': 'Origin'
  };
  if (origine && ok.indexOf(origine) !== -1) {
    h['Access-Control-Allow-Origin'] = origine;
    h['Access-Control-Allow-Methods'] = 'GET, PUT, DELETE, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Authorization, Content-Type, X-Base, X-Appareil';
    h['Access-Control-Expose-Headers'] = 'X-Version';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}

function reponse(statut, corps, h) {
  return new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status: statut, headers: h });
}

async function empreinte(texte) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('desdale-sauvegarde-jeton:' + texte));
  return [...new Uint8Array(b)].slice(0, 16).map(x => x.toString(16).padStart(2, '0')).join('');
}

export default {
  async fetch(req, env) {
    const origine = req.headers.get('Origin') || '';
    const h = entetes(origine, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    // Seule l'appli Désdale peut s'en servir depuis un navigateur
    if (!h['Access-Control-Allow-Origin']) return reponse(403, { erreur: 'origine' }, h);

    const url = new URL(req.url);
    const m = url.pathname.match(/^\/s\/([^/]+)$/);
    if (!m || !ID.test(m[1])) return reponse(404, { erreur: 'adresse' }, h);
    const id = m[1];
    const jeton = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (!JETON.test(jeton)) return reponse(401, { erreur: 'jeton' }, h);
    const ej = await empreinte(jeton);

    const { value, metadata } = await env.SAUVEGARDES.getWithMetadata(id);
    if (value !== null && (!metadata || metadata.j !== ej)) return reponse(403, { erreur: 'jeton' }, h);

    const version = metadata && typeof metadata.n === 'number' ? metadata.n : 0;   // sauvegardes d'avant les versions : 0
    const qui = { n: version, t: metadata && metadata.t || 0, a: metadata && metadata.a || '' };

    if (req.method === 'GET') {
      if (value === null) return reponse(404, { erreur: 'absente' }, h);
      if (url.searchParams.has('etat')) return reponse(200, qui, h);   // seulement le numéro de version (vérification à l'ouverture)
      h['X-Version'] = String(version);
      return reponse(200, value, h);
    }

    if (req.method === 'PUT') {
      const corps = await req.text();
      if (corps.length > TAILLE_MAX) return reponse(413, { erreur: 'trop grande' }, h);
      let paquet;
      try { paquet = JSON.parse(corps); } catch (e) { return reponse(400, { erreur: 'format' }, h); }
      if (!paquet || paquet.v !== 1 || typeof paquet.d !== 'string' || typeof paquet.iv !== 'string') return reponse(400, { erreur: 'format' }, h);
      // Parti d'une vieille version : un autre appareil a envoyé entre-temps (sans en-tête : ancienne appli, acceptée)
      const base = req.headers.get('X-Base');
      if (value !== null && base !== null && base !== '' && Number(base) !== version) return reponse(409, Object.assign({ erreur: 'version' }, qui), h);
      const maintenant = Date.now();
      if (metadata && metadata.t && maintenant - metadata.t < ECART_MIN) return reponse(429, { erreur: 'trop tôt' }, h);
      const appareil = (req.headers.get('X-Appareil') || '').replace(/[^0-9a-z]/gi, '').slice(0, 40);
      const n = value === null ? 1 : version + 1;
      await env.SAUVEGARDES.put(id, corps, { metadata: { j: ej, t: maintenant, n: n, a: appareil } });
      return reponse(200, { ok: true, t: maintenant, taille: corps.length, n: n }, h);
    }

    if (req.method === 'DELETE') {
      if (value !== null) await env.SAUVEGARDES.delete(id);
      return reponse(200, { ok: true }, h);
    }

    return reponse(405, { erreur: 'méthode' }, h);
  }
};
