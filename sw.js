// Service worker de Désdale
// - garde en cache les pages, les icônes et les bibliothèques (Vue, PeerJS)
//   pour que l'application démarre vite, même avec un réseau faible ;
// - nos propres pages, scripts et styles sont toujours pris sur le réseau d'abord : une nouvelle
//   version mise en ligne est donc visible dès le prochain lancement.
// Pensez à changer VERSION à chaque mise en ligne (même numéro que dans commun.js et brilliant/index.html).

const VERSION = '5.95';
const CACHE = 'desdale-' + VERSION;
// Au-delà de ce délai sans réponse du réseau, on sert la copie gardée (réseau faible)
const DELAI_RESEAU = 3000;
// Après un réseau trop lent, on sert directement les copies pendant 30 s (sinon chaque script d'une page attendrait ses 3 s)
let lentJusqua = 0;

const FICHIERS = [
  // Sons (5.06, packs Kenney CC0)
  './sons/ambiance-grillons.mp3',
  './sons/ambiance-oiseaux.mp3',
  './sons/ambiance-pluie.mp3',
  './sons/ambiance-ruisseau.mp3',
  './sons/ambiance-vent.mp3',
  './sons/golf-bille.mp3',
  './sons/golf-ding.mp3',
  './sons/golf-mur.mp3',
  './sons/golf-plouf.mp3',
  './sons/golf-ressort.mp3',
  './sons/golf-sable.mp3',
  './sons/golf-tir.mp3',
  './sons/golf-trou.mp3',
  './sons/grelots.mp3',
  './sons/neige1.mp3',
  './sons/neige2.mp3',
  './sons/pas1.mp3',
  './sons/pas2.mp3',
  './sons/pas3.mp3',
  './sons/carte1.mp3',
  './sons/carte2.mp3',
  './sons/carte3.mp3',
  './sons/carte4.mp3',
  './sons/choc1.mp3',
  './sons/choc2.mp3',
  './sons/choc3.mp3',
  './sons/coffre.mp3',
  './sons/coup1.mp3',
  './sons/coup2.mp3',
  './sons/coup3.mp3',
  './sons/defaite.mp3',
  './sons/des1.mp3',
  './sons/des2.mp3',
  './sons/des3.mp3',
  './sons/erreur.mp3',
  './sons/gain.mp3',
  './sons/jetons1.mp3',
  './sons/jetons2.mp3',
  './sons/jetons3.mp3',
  './sons/ko.mp3',
  './sons/lame1.mp3',
  './sons/lame2.mp3',
  './sons/melange.mp3',
  './sons/or.mp3',
  './sons/page.mp3',
  './sons/pioche1.mp3',
  './sons/pioche2.mp3',
  './sons/pioche3.mp3',
  './sons/porte.mp3',
  './sons/toc.mp3',
  './sons/tuile1.mp3',
  './sons/tuile2.mp3',
  './sons/tuile3.mp3',
  './sons/victoire.mp3',
  './sons/zone.mp3',
  // Une page par dossier (jeu/), les fichiers communs à la racine
  './',
  './brilliant/',
  './vallee/',
  './vallee/vallee-regles.js',
  './compagnon/compagnon-meubles.js',
  './vallee/vallee-pictos.js',
  './vallee/vallee-dessins.js',
  './vallee/quartier.html',
  './vallee/quartier.js',
  './yams/',
  './backgammon/',
  './backgammon/backgammon-regles.js',
  './assaut/',
  './assaut/assaut-regles.js',
  './bataille/',
  './bataille/bataille-regles.js',
  './gribouille/',
  './gribouille/gribouille-regles.js',
  './petitbac/',
  './petitbac/petitbac-regles.js',
  './petitbac/petitbac-exemples.js',
  './agents/',
  './agents/agents-regles.js',
  './quatre/',
  './quatre/quatre-regles.js',
  './cieljo/',
  './cieljo/cieljo-regles.js',
  './harmonie/',
  './harmonie/harmonie-regles.js',
  './minigolf/',
  './minigolf/minigolf-moteur.js',
  './minigolf/minigolf-trous.js',
  './minigolf/minigolf-en-ligne.js',
  './minigolf/minigolf-dessin.js',
  './minigolf/minigolf-pieges.js',
  './minigolf/editeur.html',
  './mahjong/',
  './mahjong/mahjong-regles.js',
  './mahjong/mahjong-tuiles.js',
  './tarot/',
  './tarot/tarot-regles.js',
  './tarot/tarot-robot.js',
  './tarot/tarot-cartes.js',
  './whist/',
  './whist/whist-regles.js',
  './whist/whist-robot.js',
  './whist/whist-cartes.js',
  './poker/',
  './poker/poker-regles.js',
  './chinchon/',
  './chinchon/chinchon-regles.js',
  './domino/',
  './domino/domino-regles.js',
  './dix/',
  './dix/questions/improbable.js', './dix/questions/plaisir.js', './dix/questions/mature.js', './dix/questions/scolaire.js', './dix/dix-regles.js',
  './joyaux/',
  './joyaux/joyaux-regles.js',
  './joyaux/joyaux-duel.js',
  './joyaux/joyaux-visuels.js',
  './lettres/',
  './lettres/lettres-regles.js',
  './lettres/lettres-mots.txt',
  './expedition/',
  './expedition/expedition-regles.js',
  './donjon/',
  './donjon/donjon-donnees.js',
  './donjon/donjon-dessins.js',
  './donjon/donjon-pieces.js',
  './donjon/donjon-regles.js',
  './compagnon/',
  './compagnon/compagnon-commun.js',
  './compagnon/compagnon-avent.js',
  './compagnon/compagnon-3d.html',
  './bataille/sons/plouf.mp3',
  './bataille/sons/touche.mp3',
  './bataille/sons/sirene.mp3',
  './joueur.js',
  './commun.js',
  './fiche-jeu.js', './compagnons-jeu.js', './reseau.js',
  './icones-jeux.js',
  './qr.js',
  './etoiles.js',
  './salon-global.js', './meteo.js',
  './commun.css',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon.png',
  './manifest-cf.webmanifest', './manifest-barres.webmanifest', './icon-cf-192.png', './icon-cf-512.png', './icon-cf-maskable-512.png', './apple-touch-icon-cf.png', './favicon-cf.png',
  'https://cdn.jsdelivr.net/npm/vue@2.7.16/dist/vue.min.js',
  'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'
];

// Bibliothèques externes qu'on accepte de mettre en cache (versions figées)
const EXTERNES = FICHIERS.filter(u => u.startsWith('http'));

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      // Un fichier qui échoue ne doit pas bloquer l'installation
      Promise.allSettled(FICHIERS.map(u => cache.add(u)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(noms => Promise.all(noms.filter(n => (n.startsWith('desdale-') || n.startsWith('brilliant-')) && n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const memeSite = url.origin === self.location.origin;

  // Tout le reste (serveur de mise en relation PeerJS, etc.) passe sans cache
  if (!memeSite && !EXTERNES.includes(req.url)) return;

  // Nos pages, scripts et styles : réseau d'abord (dernière version), cache si hors ligne.
  // Chaque page est rangée sous sa propre adresse (sans le "?choix" éventuel).
  if (req.mode === 'navigate' || (memeSite && /\.(html|js|css)$|\/$/.test(url.pathname))) {
    const cle = url.origin + url.pathname;
    const enCache = () => caches.match(cle)
      .then(r => r || caches.match(url.origin + url.pathname.replace(/index\.html$/, '')))
      .then(r => r || (req.mode === 'navigate' ? caches.match('./') : null));
    // cache: 'no-cache' : on redemande toujours au serveur si le fichier a changé
    // (sinon le navigateur peut resservir sa copie jusqu'à 10 minutes après une mise en ligne)
    const reseau = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then(rep => {
        // Cloudflare renvoie « index.html » vers « / » : une page qui a été redirigée ne peut pas servir
        // de réponse à la navigation (le navigateur la refuse). On renvoie donc la redirection elle-même.
        if (rep.redirected && req.mode === 'navigate') return Response.redirect(rep.url, 302);
        if (rep.ok && !rep.redirected) { const copie = rep.clone(); caches.open(CACHE).then(c => c.put(cle, copie)); }
        return rep;
      });
    // Réseau faible (demandé par l'utilisateur : « connexion nulle, ça ne marche pas ») : on n'attend le réseau
    // que DELAI_RESEAU ms ; au-delà, on sert la copie gardée (s'il y en a une) et la réponse du réseau,
    // si elle finit par arriver, met seulement la copie à jour pour la fois suivante.
    event.waitUntil(reseau.catch(() => {}));
    event.respondWith(new Promise(resoudre => {
      let fini = false;
      const servir = r => { if (!fini && r) { fini = true; resoudre(r); } };
      const minuterie = setTimeout(() => { lentJusqua = Date.now() + 30000; enCache().then(servir); }, Date.now() < lentJusqua ? 0 : DELAI_RESEAU);
      reseau.then(r => { clearTimeout(minuterie); if (!fini) lentJusqua = 0; servir(r); })
        .catch(() => { clearTimeout(minuterie); enCache().then(r => r ? servir(r) : servir(Response.error())); });
    }));
    return;
  }

  // Icônes, manifest, bibliothèques : cache d'abord, réseau sinon
  event.respondWith(
    caches.match(req).then(enCache => enCache || fetch(req).then(rep => {
      if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then(c => c.put(req, copie)); }
      return rep;
    }))
  );
});

// Toucher une notification du compagnon : on rouvre l'appli (ou on la ramène devant) sur sa page
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || 'compagnon/';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(liste => {
    for (const c of liste) { if ('focus' in c) { c.navigate ? c.navigate(url).catch(() => {}) : null; return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
