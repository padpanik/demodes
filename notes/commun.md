# Désdale, détail : le commun (hébergement, réseau, présentation des pages, salon global, tests)

> Note de travail pour Claude, sortie de CLAUDE.md le 22 novembre 2026. Elle fait foi : la lire avant de toucher à ce qu'elle décrit, et y consigner le détail de chaque nouvelle version.

## Contexte à respecter

- **Usage strictement privé**, entre amis. Brilliant est un jeu commercial (Ravensburger) dont
  l'utilisateur possède la boîte : l'appli doit montrer une volonté de rester privée.
  Pas de référencement (`<meta name="robots" content="noindex…">` sur chaque page), pas de visuels
  officiels, pas de lien public, pas d'information personnelle dans le dépôt (il est public).
- **Code d'accès** : il n'apparaît JAMAIS dans le dépôt, ni dans un commit, ni dans un fichier de test.
  Seule son empreinte est publiée (voir « Accès privé »). Ne jamais le demander ni l'écrire en clair.
- **Pas de serveur de jeu** : hébergement statique (dépôt `padpanik/demodes`, branche `main`), d'abord GitHub Pages, maintenant Cloudflare (voir plus bas).
  Les téléphones se parlent directement (WebRTC via PeerJS), mis en relation par le petit serveur de Désdale sur Cloudflare
  (`serveur-cloudflare/`, repli automatique sur le serveur public de PeerJS).
- **Hébergement chez Cloudflare** (décidé par l'utilisateur en 2.56, pour pouvoir passer le dépôt en privé : GitHub Pages gratuit
  ne publie que les dépôts publics) : **Worker « demodes » à fichiers statiques** (créé par l'utilisateur depuis son tableau de bord, relié au dépôt :
  chaque push sur `main` est publié, `https://demodes.desdale.workers.dev`). Configuration : `wrangler.jsonc` à la racine (nom `demodes`, dossier `.`,
  `not_found_handling: 404-page`) et **`.assetsignore`** (indispensable : sans lui, `.git` et tout le dépôt seraient publiés ; exclut aussi CLAUDE.md,
  `serveur-cloudflare/`, `netlify.toml`, `wrangler.jsonc`). Vérifier après un changement : `wrangler deploy --dry-run` sur une copie, et compter les fichiers
  gardés (~55). `_headers` (noindex, `sw.js` toujours relu) et `_redirects` lus aussi par Cloudflare. Cloudflare renvoie `index.html` vers `/` :
  `sw.js` renvoie alors la redirection au lieu de la page redirigée (refusée en navigation). Vérifier un déploiement : API Cloudflare
  (`workers/scripts/demodes/deployments`, `versions/<id>` montre les en-têtes et redirections lus) ; le site lui-même n'est pas joignable depuis l'environnement cloud.
  **Déménagement des données** (localStorage propre à chaque adresse) : `DEMENAGEMENT` dans `commun.js` (`ouvert: true` depuis 2.57) affiche sur
  l'ancienne adresse (`padpanik.github.io`) la carte « 🚚 Désdale déménage » (`demenager` : `Sauvegarde.creer()` en base64 dans `#demenagement=…`,
  jamais envoyé au serveur) ; la nouvelle adresse la lit (`lireDemenagement`) et propose « ✓ Récupérer mes données » après le code d'accès.
  Le serveur de mise en relation accepte les deux origines (`ORIGINES`). Ensuite : dépôt passé en privé par l'utilisateur (l'ancien site s'éteint).
  **Deux applis à distinguer** (demandé par l'utilisateur, 2.58) : chez Cloudflare, `_redirects` réécrit (200) `manifest.webmanifest`, `apple-touch-icon.png`
  et `favicon.png` vers `manifest-cf.webmanifest` / `*-cf.png` : même logo sur **fond crème** ; `manifest.webmanifest` (servi seulement par GitHub Pages)
  s'appelle « Ancien Désdale ». Après la fin du déménagement, on pourra rendre ces icônes définitives.
  Porte Cloudflare Access : pas tout de suite (plus tard).
- L'utilisateur teste sur téléphone (référence d'écran : Samsung S21, 360 × 800 CSS px).
  Tout doit tenir en portrait sans défilement sur l'onglet de jeu.
- Mise en ligne : commit et push **directement sur `main`** (accord de l'utilisateur).

## Réseau (identique dans les trois jeux)

- Topologie en étoile : le premier arrivé **ouvre** le salon (il devient hôte et prend l'identifiant du salon),
  les suivants le **rejoignent**. Entrée en un geste : on tente d'ouvrir, et si l'identifiant est pris
  (`unavailable-id`), on rejoint.
- L'hôte est le **seul arbitre** : il lance les dés, vérifie chaque action, puis diffuse l'état.
  Yams et Backgammon diffusent l'état complet de la partie (`ETAT`) après chaque action.
- Battement toutes les 4 s (`PING`), 15 s de silence = connexion perdue ; reconnexion automatique,
  y compris au retour au premier plan (`visibilitychange`, `pageshow`, `online`).
- Chaque téléphone sauvegarde son état dans `localStorage` et se reconnecte seul après un rechargement.
- Yams et Backgammon : si l'hôte reste injoignable (~20 s), un joueur **rouvre le salon avec sa copie**
  de la partie ; l'ancien hôte, à son retour, rejoint comme simple joueur.
- Brilliant : la reprise par un joueur ne se fait qu'avant le premier lancer.
- Un joueur momentanément absent (appel, autre appli) est **attendu** ; l'hôte peut passer son tour (Yams).
- Connexion impossible sur un **même Wi-Fi** (location, hôtel, Wi-Fi invité : isolation des appareils) : constaté par
  l'utilisateur, ça marche dès qu'un téléphone passe en 4G/5G. Le message d'échec d'entrée le conseille. PeerJS utilise
  déjà ses relais TURN par défaut (UDP 3478) ; un relais TURN plus robuste demanderait un compte (Metered, Cloudflare…).
- **Serveur de mise en relation de Désdale** (choisi par l'utilisateur après l'étude « fiabiliser les échanges » : tout chez Cloudflare,
  gratuit, aucun port ouvert chez lui) : voir `reseau.js` et `serveur-cloudflare/`. **En service depuis 2.40** :
  `https://desdale-reseau.desdale.workers.dev` (compte Cloudflare de l'utilisateur, sous-domaine `desdale`, Worker `desdale-reseau`,
  clé TURN « desdale » dans Realtime ; déployé par le connecteur « Cloudflare API » : envoi multipart avec `body: FormData, rawBody: true`).
  Onglet « Moi » du salon global : serveur utilisé (🟢 Désdale / 🟠 secours / ⚪ public choisi) et bouton « Utiliser le serveur public »
  (`Reseau.forcerPublic`, `desdale-serveur = { public: true, t }`, la page se recharge) en cas de souci.
  **Ce choix ne dure que 24 h** (4.92, demandé par l'utilisateur) : ensuite (ou sans `t`, ancien choix) il est oublié et le téléphone revient
  de lui-même au serveur de Désdale ; « Moi » affiche l'échéance (`Reseau.publicJusqua()`).
  Étude détaillée dans ses documents (option auto-hébergement Proxmox écartée pour l'instant).
- **Garde-fou « connexion… » bloquée** (`veillerOuverture(peer)` dans `commun.js`, appelé après chaque
  `new Peer` des jeux et du salon global) : si le serveur de mise en relation ne répond pas en 12 s (ni « open » ni erreur), on déclenche
  une erreur `server-error` que chaque page traite comme les autres (nouvel essai, reprise, message). À l'entrée, le bouton affiche
  « Connexion au salon… essai 2/4 » (`entreeEnCours` = numéro d'essai), puis le message d'échec après le 4e essai (~50 s).
- **Salon abandonné = oublié** (demandé par l'utilisateur, harmonisé dans tous les jeux) : chaque sauvegarde de salon note `t` (dernière écriture)
  et `fini` (partie terminée) ; `salonPerime(sv)` / `oublierSalonsPerimes()` dans `commun.js` (lancé au chargement de chaque page, avant que
  l'accueil ou le jeu ne reprenne un salon) oublient un salon laissé **plus de 6 h**, ou dont la partie est
  **finie depuis 30 min** (sauvegarde sans `t` = ancienne, oubliée aussi). On retrouve alors le choix « À plusieurs » / « Seul ». Le Donjon, lui,
  quitte le salon dès qu'on « rentre » après un donjon fini. Une partie en cours se reconnecte toujours après un rechargement.
- **Coupure du serveur de mise en relation** (bug signalé sur le Yams en 2.48, corrigé partout en 2.49) : après `disconnected`, `peer.reconnect()`
  fait redire « open » au même peer ; l'hôte qui venait d'**ouvrir** le salon relançait alors une partie neuve (grille vide). Chaque gestionnaire
  `monPeer.on('open')` des jeux (hôte et client, Brilliant compris) et du salon global note `_ouvert` et ignore le second « open »
  (l'hôte repasse juste `connexion = 'ok'`). Vérifié : salon tenu seul, coupé 20 s, la partie continue ; salon à deux, hôte coupé, rien ne change.
- **Pas d'entrée automatique** dans le salon au lancement (option retirée) : le nom du dernier salon est prérempli, on touche « Entrer ».
  Une partie en cours après un rechargement se reconnecte toujours toute seule.
- Jeux à deux (Backgammon, Assaut, Bataille navale) : si le salon est complet mais que l'autre joueur est **absent**
  (déconnecté), un nouveau venu prend sa place (`retirerJoueur`) au lieu d'être refusé.
- **Un seul salon à la fois par téléphone** : entrer dans un salon (`entrerSalon`) appelle `fermerAutresSalons(jeu)`
  (`commun.js`), qui oublie le salon en cours des autres jeux (rôle et salon effacés de leur
  sauvegarde). L'accueil affiche le salon en cours avec un bouton « ✕ Quitter » (`oublierSalonDuJeu`).

## Présentation commune des pages de jeu (demandée par l'utilisateur : « que tout le monde s'y retrouve »)

- **Composant `<fiche-jeu>` (`fiche-jeu.js`)** : le canevas est commun, chaque jeu ne passe que ses particularités :
  `<fiche-jeu jeu="yams" nom="…" resume="Désdale · …" :onglet.sync="onglet" :son.sync="sonActif" :connexion="role ? connexion : ''">`
  puis `<template v-slot:logo>`, `v-slot:partie`, `v-slot:jouer`, `v-slot:reglages`, `v-slot:regles` (et `v-slot:infos`, facultatif).
  Le contenu des slots reste écrit dans la page (mêmes données, mêmes `ref`). Onglets en `v-show` : rien n'est détruit.
  Modifier l'en-tête, les onglets ou leur style = modifier **seulement** `fiche-jeu.js`. Brilliant : `:onglet.sync="actif_tab"`.
- En-tête (logo, nom, résumé + bouton « ⇦ Jeux » en haut à droite) visible sur Partie, Réglages et Règles ; **caché sur Jouer**
  (l'écran de jeu doit tenir sans défilement). Onglets sur toute la largeur, une icône au trait par onglet (SVG maison dans
  `ICONES`, grises au repos, bleues sur l'onglet actif) : dé = Partie (`'config'`), lecture = Jouer (`'play'`), curseurs = Réglages
  (`'reglages'`), livre ouvert = Règles (`'regles'`, règles en clair, sans repli). Bouton « ‹ ▦ Jeux » (chevron + grille, `RETOUR`).
  Pendant le jeu, à droite des onglets : haut-parleur (`SON`, barré si coupé) et le point de connexion (écran allumé : dans Réglages ; Brilliant : niveau et 🎯 dans la ligne des scores).
- **Onglet Partie des jeux solo + salon** (Yams, Brilliant, Assaut, Bataille navale, Quatre en ligne, Dominos, Lettres croisées) :
  toujours **deux blocs**, « À plusieurs / À deux, chacun sur son téléphone » (pseudo, nom du salon, bouton « Entrer dans le salon »)
  **en haut**, puis « Seul » / « Seul contre l'ordinateur » (ses options et le bouton « Jouer seul ») **en bas**. Les options qui servent
  aux deux (niveau de Brilliant, format d'Assaut, jeu Dominos / Triominos et points des Dominos) restent au-dessus des deux blocs.
  **Abandonner la partie solo, composant commun `<abandon-solo>`** (`fiche-jeu.js`, 3.74, demandé par l'utilisateur : « penser générique et commun quand c'est possible, pour ne pas y penser à chaque nouveau jeu ») : sous « Reprendre la partie » du bloc Seul, `<abandon-solo v-if="soloEnCours" @abandonner="abandonnerSolo">` (deux touchers : le second confirme, 4 s). La page écrit seulement `abandonnerSolo` (efface sa partie solo, sauvegarde comprise). En place dans Yams, Dominos, Chinchón, Cieljo, Lettres croisées, 7 piliers, Quatre en ligne, Assaut et Bataille navale (pour ces deux-là : en pleine partie = défaite comme « Abandonner » de l'écran de jeu, pendant le placement = annulée ; pas en mode boss). **Tout nouveau jeu avec un solo qui se reprend l'utilise.** Le salon a déjà son « Quitter » dans la carte du salon en cours. Brilliant n'a pas de partie solo à reprendre.
  Les **options de règles** (Bataille navale : navires qui se touchent, rejouer tant qu'on touche ; Assaut : garder les pièces adverses révélées)
  sont dans l'onglet **Règles**, en tête (« Options de la partie », choisies par l'hôte en salon), au-dessus du texte des règles.
- Réglages : `<reglages-base :son.sync :vibration.sync :voix.sync :ecran.sync>` (on ne passe que ceux du jeu ; chacun s'affiche
  seulement si le téléphone le permet), puis les réglages propres au jeu (apparence d'Assaut / Bataille navale) et le journal « Activité ».
- **Pseudo unique, choisi sur le portail** (profil du salon global, `desdale-profil`) : plus de champ pseudo dans les jeux, juste
  « Ton pseudo : X · ✏️ Changer » (`ouvrirProfilPortail` ouvre l'onglet « Moi » de la bulle 💬). `pseudoPortail()` / `pseudoPour(cléSauvegarde)`
  dans `commun.js` : dans un salon en cours, on garde le pseudo sous lequel on y est entré. Le salon global
  envoie l'événement `desdale-profil` quand on change de profil ; les pages le suivent tant qu'elles ne sont pas dans un salon.
  Sans pseudo, « Entrer dans le salon » ouvre le profil.
- **Geste « retour » du téléphone** (3.75, signalé par l'utilisateur : « les back via geste font rollback certains avancements ») : dans `commun.js`, pour toutes les pages. (1) Une page revenue du **cache du navigateur** (`pageshow` avec `persisted`) est **rechargée** depuis le stockage, avant que ses propres écouteurs `pageshow` ne tournent (`stopImmediatePropagation`) : sinon son état en mémoire, plus ancien, pouvait réécrire des données plus récentes. (2) Sur toutes les pages sauf l'accueil (repérées par `<base href="../">`), le geste retour ouvre une petite fenêtre `.dsd-retour` : « ⛰️ Retour à la Vallée » (si l'on vient d'elle), « 🏠 Retour à l'accueil » (`location.replace`, l'historique ne s'allonge pas), « Rester ici ». L'entrée d'historique (`pushState`) n'est posée qu'au premier toucher (sinon Chrome la saute) et reposée après « Rester ici ». Un 2e retour pendant que la fenêtre est ouverte quitte vraiment la page. Rien à faire dans un nouveau jeu.
  **Sur l'accueil, le retour ferme l'appli** (4.13, demandé par l'utilisateur : « le retour sur l'accueil doit fermer l'application, pas revenir sur les états précédents ») : plus aucune page de Désdale ne s'empile dans l'historique. Dans le même bloc de `commun.js` (copie dans Brilliant), l'événement `navigate` de `window.navigation` attrape tout départ vers une autre page du site (lien, `location.href = …`) et le refait en `location.replace` (`partir`) ; sans cet outil, repli sur les clics de liens. Si l'entrée de garde est posée, `partir` la retire d'abord (`history.back`, puis `replace` au `popstate`, secours à 0,5 s), sinon elle resterait sous l'accueil. Toucher un bouton de la fenêtre `.dsd-retour` ne repose plus la garde (`poser` ignoré tant que la fenêtre est ouverte : c'était la cause du retour vers le jeu depuis l'accueil). L'accueil est donc toujours la première entrée de l'historique : le retour y quitte l'appli installée (dans un navigateur : la page d'avant Désdale). **Ne pas ajouter de `pushState` sur l'accueil.** Testé à 360 × 800 (`navigation.currentEntry.index` = 0 sur l'accueil après : lien, fenêtre de retour, bouton « Jeux » avec garde posée, Vallée → Donjon → accueil, Brilliant).
- Nouveau jeu : charger `fiche-jeu.js` avant le code de la page et remplir les slots (copier `lettres.html` par exemple).
- Toutes les pages Vue : `<div id="app" v-cloak …>` et `[v-cloak] { display: none }` (dans `commun.css`) :
  rien ne s'affiche avant la fin du rendu (plus de trame brute avec les `{{ … }}` une fraction de seconde).

## Salon global (`salon-global.js`)

- Un salon fixe `'dm-' + cléSalon + '-global'`, auquel chaque page se connecte toute seule (deuxième connexion PeerJS,
  à côté de celle du jeu) ; même principe en étoile : le premier connecté le tient, les autres le reprennent s'il part.
- **Présence** : pseudo, couleur, émoji ou petite photo (72 px), et où est chacun (jeu affiché + salon de jeu, lu dans la
  sauvegarde du jeu toutes les 2,5 s). Bouton **Rejoindre** : ouvre `jeu.html?salon=…`, la page remplit le salon et y entre.
- **Compagnon** : le profil envoyé contient un résumé de « Mon compagnon » (`cp` : espèce, couleur, nom, objets portés, date d'adoption,
  humeur) ; la liste des présents montre son petit dessin, son nom et son âge (`compagnon-commun.js` chargé au besoin).
- **Invisible** (interrupteur 👻 dans « Présents » et « Moi », gardé dans `desdale-profil`) : l'hôte n'envoie un membre invisible
  qu'à lui-même, les autres ne le voient pas ; il lit le chat, ses messages restent signés s'il écrit ; pas de son ni de vibration de chat.
- **Chat** : onglet « Tous », et « Ce salon » (messages étiquetés `jeu:<jeu>:<salon>`, vus seulement par ce salon de jeu).
  Texte simple (300 caractères) + émotions rapides ; les 60 derniers messages gardés sur chaque téléphone
  (rien n'est récupéré de ce qui s'est dit pendant l'absence, sauf ce que l'hôte du salon global a gardé).
- **État de la connexion sur la bulle** (demandé par l'utilisateur, `etatConnexion`) : petit point vert en haut à gauche = connecté ; après 8 s sans
  connexion (pas de rôle, téléphone hors ligne, ou hôte coupé du serveur), pastille orange « ! » qui palpite et anneau orange ; le panneau dit pourquoi
  (« plus Internet », ou « nouvel essai tout seul… essaie la 4G »). Vérifié chaque seconde, événements `online` / `offline`.
- **Deux serveurs, deux salons (4.44)** : un téléphone passé en secours (`Reseau`, 5 min sur le serveur public) tenait seul « son » salon global alors
  que ses amis tenaient le leur chez Désdale : tout le monde « connecté » (point vert), personne ne voyait personne. Tant que l'hôte tient le salon
  ailleurs que chez Désdale (`serveurPeer`), `sonder()` (toutes les 20 s) ouvre une connexion d'essai vers Désdale (`Reseau.creerDesdale()`) ; si le salon
  y existe, `Reseau.finSecours()` puis `ouvrir()` : on le rejoint. Pas d'essai si le serveur public est choisi sur le téléphone (`Reseau.sondable()`).
  Testé à deux téléphones avec deux serveurs `peer` locaux (secours, puis arrivée d'un ami sur Désdale) : réunis en ~12 s. Les salons de jeux ont le même
  défaut en théorie (même `Reseau`), non traité : un ami en secours ne rejoindrait pas une partie tenue chez Désdale avant la fin de son secours.
- **Menu de la bulle et émotions dans tous les jeux** (4.79, demandé par l'utilisateur : « la bulle va permettre d'envoyer des emoji visuels sur le jeu comme pour le Scrabble, global à tous les jeux ; la bulle indique toujours la même chose mais la popup permet de choisir les emoji ou d'aller sur le chat, elle n'affiche plus le chat de suite ») : toucher la bulle ouvre **`#sg-menu`** à sa gauche (`ouvrirMenu` / `fermerMenu`, fond `#sg-menu-fond`) : « Lancer une émotion », pour qui (« Pour Lucien et Mamie » = `membresDuSalon()` sans moi), les **12 émotions** (`EMOTES`, `ORDRE_EMOTES`, la même liste que `compagnons-jeu.js` et la Vallée : c'est le numéro qui voyage) et **« 💬 Ouvrir le chat »** (avec les non-lus) qui ouvre le panneau comme avant. Hors d'un salon de jeu, ou seul dans son salon, les émotions sont grisées avec une phrase qui l'explique. Envoi : `emote(k)` (relais `EMOTE` existant, **une toutes les 1,5 s**, rend `false` sinon). **Affichage commun** : `signalerEmote` appelle aussi `montrerEmote` : l'émoji (56 px) monte depuis le bas de l'écran en grossissant, avec « Lucien : Bravo ! » (« Toi : … » pour les miennes), petite vibration à la réception, 6 à la fois au plus (`.sg-vol`, au-dessus des jeux, sous la bulle). **Pas sur les pages qui les montrent déjà** : la Vallée (au-dessus des personnages) et les jeux avec `<compagnons-jeu>` (présence de `.cpj` : au-dessus du compagnon). Les états de la bulle (connexion, non-lus, présents) ne changent pas. Le menu ☰ du Donjon en plein écran ouvre toujours le chat directement. Testé à 360 × 800 (accueil : émotions grisées ; Yams en salon avec deux membres ajoutés : menu, envoi, envoi trop rapide refusé, chat). **Vallée** (4.80, demandé par l'utilisateur : « dans la Vallée pas besoin de tester la présence de joueur pour les émotes ») : hors salon de jeu, sur une page `data-jeu="vallee"` (le quartier, qui garde la bulle), les émotions sont **toujours permises** et partent aux amis qui sont dans la Vallée (`destinatairesEmote` : `dansVallee`) ; on voit la sienne même seul. Seule la carte de la Vallée (`body.vl-page`, bulle cachée, ses propres bulles au-dessus des personnages) n'a pas l'affichage commun.
- Interface injectée par le module : bulle 💬 (déplaçable le long du bord droit, pastille rouge = non lus, verte = connectés ; une page peut réserver une bande en bas avec `SalonGlobal.reserverBas(px)`, la bulle reste au-dessus),
  panneau en haut de l'écran (ajusté au clavier), carte « En ligne » sur l'accueil (`#sg-ici`). Pas de notification appli fermée.

## Tester

Les tests se font dans un navigateur sans tête (Playwright + Chromium, déjà installés dans l'environnement cloud),
en simulant plusieurs téléphones (contextes séparés, 360 × 800) :
1. Copier le site dans un dossier de test en remplaçant les URL des CDN par des copies locales de Vue et PeerJS,
   et en forçant PeerJS vers un serveur local (`peer` de npm, `127.0.0.1:9000`, chemin `/myapp`) :
   le serveur public `0.peerjs.com` n'est pas joignable depuis l'environnement cloud.
2. Servir le dossier en local (`python3 -m http.server`), saisir le code d'accès dans le test **sans l'écrire dans le dépôt**.
3. Piloter les pages (`document.getElementById('app').__vue__` donne accès à l'état Vue) : entrée en salon,
   coups, rechargement de page, fermeture d'un téléphone, reprise du salon.
4. Serveur Cloudflare : `npx wrangler dev` (wrangler installé dans le dossier de test, `.dev.vars` avec `CLE=` la clé de salon du code de test,
   `--var ORIGINES:http://127.0.0.1:8767`), puis `localStorage['desdale-serveur'] = {hote:'127.0.0.1', port:8787, secure:false}` dans les pages
   de test (`peer-local.js` laisse passer les options qui ont un `host`). Essais faits : protocole brut (WebSocket), deux téléphones en salon,
   hôte qui disparaît (repris en ~30 s), serveur coupé (repli sur le public).
5. Moteurs : tests Node directs sur `backgammon-regles.js` (positions piégeuses + parties aléatoires) et `bataille-regles.js` (flottes, ordinateur contre ordinateur, triche repérée).
   Vallée : `node vallee/vallee-test.js` après toute retouche de la carte ou des quêtes.
   Donjon : `node donjon/donjon-simulation.js 200 0` (taux de victoire par classe et lieux des défaites) après toute retouche de chiffres dans `donjon-donnees.js`.
   Navigateur : sans le code d'accès, il suffit de poser `brillant-acces` = `{ e: <empreinte de la 1re ligne d'ACCES.CODES>, s: 'testcle' }` dans le stockage de la page de test.
6. Toujours regarder une capture d'écran du rendu à 360 px de large avant de publier.

## À chaque mise en ligne

1. Augmenter `VERSION` (même numéro, format `1.23`, plus de « beta ») dans **trois** fichiers :
   `commun.js`, `brilliant/index.html`, `sw.js`.
   Ajouter **une ligne très brève** en tête de `NOUVEAUTES` (`commun.js` : `[version, jeu ou partie de l'appli, ce qui change]`) : l'accueil montre une fois
   la fenêtre « Quoi de neuf ? » (2.87, demandée par l'utilisateur ; `nouveautesAVoir` / `nouveautesVues`, clé `desdale-version-vue` ; 5 lignes au plus ;
   rien à la première installation ; un téléphone déjà utilisé sans cette clé voit les 5 dernières) ; 2.88 : la fenêtre annonce aussi, une fois par période,
   l'ouverture d'une **boutique de fête** du compagnon (`annonceFete` dans `index.html` : `CP.feteDu`, clé `desdale-fete-annoncee` = `<fête>-<année>`, seulement si l'on a un compagnon).
2. Nouveau fichier servi ? L'ajouter à `FICHIERS` dans `sw.js` (avec son dossier : `'./yams/'`, `'./lettres/lettres-regles.js'`).
3. Nouveau jeu ? Son dossier (`jeu/index.html` avec `<base href="../">`, copier `lettres/index.html`), puis l'ajouter à la liste `jeux` d'`index.html` (avec la clé de sa sauvegarde pour le badge « partie en cours », et `nouveau: true` : badge « Nouveau » pendant 10 jours après son premier affichage sur chaque téléphone, 3.02, demandé par l'utilisateur ; `estNouveau`, clé `desdale-nouveaux-vus`, gardée dans la sauvegarde ; retirer `nouveau: true` quand le jeu n'est plus récent, sinon un nouveau téléphone le verrait encore). Porteurs actuels : Poker, Cieljo, Chinchón, Combien sur 10 ?.
   Statistiques : la fin de partie passe par `Etoiles.finDePartie(NOM_JEU, …)` ; `StatsParties.id` (`etoiles.js`) traduit ce nom en identifiant de fiche, par sa table `IDS` ou, à défaut, en le simplifiant (« Tarot » → `tarot`, 4.83 : Tarot et Harmonie n'étaient pas comptés). Si le nom simplifié ne donne pas l'`id` de la fiche, l'ajouter à `IDS`.
4. Vérifier la syntaxe des scripts (`node --check`) et l'absence d'échappements doublés (`\\'`) après une modification par script.
5. Tester (voir plus bas), puis commit + push sur `main`. Cloudflare (et GitHub Pages tant que le dépôt est public) met 1 à 2 minutes à publier.

## Jeux envisagés et idées en attente (liste tenue à la demande de l'utilisateur)

Ajouter ici chaque jeu ou idée que l'utilisateur veut garder pour plus tard ; retirer la ligne quand c'est fait.
Rappel pour un jeu du commerce : version maison, sans le nom de la marque ni ses visuels (appli privée entre amis).

**Jeux à ajouter** (règles et nombre de joueurs à voir avec l'utilisateur au moment de s'y mettre) :
- Schadenfreude (noté le 28 octobre 2026)
- Serenity (noté le 28 octobre 2026)

**Idées déjà évoquées** :
- 7 piliers, Duel : guildes et merveilles à deux faces ; un boss d'expédition sur ce jeu.
- Expédition : lieux annoncés « Bientôt » (Conservatoire, Forêt enchantée), sorties en groupe.
- Mon compagnon : lui apprendre sa langue pas à pas ; redessiner les autres animaux comme le renard et le dragon.
- Compagnons en jeu (`compagnons-jeu.js`) : seulement dans Lettres croisées pour l'instant, à poser dans les autres jeux à plusieurs.
- Hébergement : porte Cloudflare Access ; après le déménagement, retirer la carte « Désdale déménage », l'origine GitHub Pages et rendre les icônes crème définitives.
- Donjon : **boussole et idées en attente** (cartes de lieu, préparation à l'entrée, carrefour, Grimoire étendu) dans le carnet du projet claude.ai (`claude/carnet-desdale.md`, section 0, 13 novembre 2026) : un petit pas à la fois. Tous les lieux de la liste sont faits (dernier : Tour de l'horloge, 3.80). Mécaniques de monstres proposées à l'utilisateur le 13 novembre 2026 et pas encore faites : **traits** tirés sur les élites ou les rencontres (Blindé, Vampire, Enragé à mi-vie, Protecteur, Riposte) ; deux phases pour les boss existants. (Faits en 3.80 : vol de cartes, réaction au type de carte joué, remonter le temps.) **Règle des Braises des Forges** rendue asymétrique par Claude (1 pour toi, 3 pour les monstres) : à confirmer avec l'utilisateur.
- **La Vallée de Désdale** (phase 1 faite en 3.48, phase 2 récolte et fabrication en 3.50, phase 3 les amis et leur quartier en 3.51, le marais en 3.53, la montagne en 3.54, voir `notes/vallee.md`) : à venir : boss du monde de la semaine aux PV partagés (petit compteur sur le Worker de sauvegarde) ; (4) autres zones (collines, côte ; il faudra agrandir la carte) reprenant les lieux de l'Expédition et du Donjon, zones qui s'ouvrent en battant le boss voisin, découvertes (coffres cachés, panoramas, PNJ rares, carnet de collection), envies du compagnon (« j'aimerais voir la mer »).
- Bulle 💬 du salon global : la faire passer sous les fenêtres ouvertes (proposé, pas encore demandé ; dans le donjon en plein écran, elle est cachée et passe par le menu ☰).

### Autres choix déjà tranchés
- Annonce vocale du tour : **seulement sur le téléphone du joueur concerné**, après 5 s sans lancer.
- Sons fabriqués par le code (pas de fichiers audio), sauf la Bataille navale : sons enregistrés **libres de droits**
  dans `bataille/sons/` (sources dans `bataille/sons/LICENCES.txt`), choisis par l'utilisateur : plouf (à l'eau), explosion (touché),
  et pour un coulé l'explosion **puis** la sirène. Sons fabriqués par le code en secours. Sons et vibrations réglables séparément.

## Plein écran de l'appli installée (4.42)

Demandé par l'utilisateur : toute l'appli en plein écran, sans le message « faites glisser pour quitter » qui revenait sans cesse.
Cause : `requestFullscreen()` (Vallée, Quartier, Donjon, Poker) redemandé au toucher après chaque changement de page ou d'appli, et la sortie
volontaire quand les barres reviennent (Donjon 3.85) relançait le message au toucher suivant. Désormais les deux manifestes sont en
`"display": "fullscreen"` (`display_override` : fullscreen puis standalone) : Android cache lui-même ses barres pour l'appli installée.
`appliPleinEcran()` (`commun.js`) = `display-mode: fullscreen` sans plein écran du navigateur ; alors `PleinEcran.entrer`, `pleinEcranNavigateur`
(Donjon) et `pleinEcran` (Poker) ne font rien, et les options « barres du téléphone » sont masquées (`appliPlein`). Poker en paysage : verrou
d'orientation direct, ancien chemin si refusé. Accueil : `estInstallee` reconnaît aussi `fullscreen`. Dans Chrome (non installée), rien ne change.
Un téléphone qui a déjà l'appli peut mettre jusqu'à un jour à prendre le nouveau manifeste ; sinon, la désinstaller et la réinstaller.

## Codes d'accès multiples (4.87)

Demande de l'utilisateur : une liste de codes pour entrer la première fois, chaque code ayant ses propres salons et amis, pour faire
tester de nouvelles personnes sans les mêler au groupe de départ. Choix : une seule clé réseau (aucun changement des Workers ni de leur
secret `CLE`), chaque code d'essai la retrouve grâce à sa ligne `k` (masquée par le code). Le groupe préfixe les identifiants de salon et
le salon global ; le registre est filtré côté téléphone (`profil.g`, `Registre.cache()` relu si le groupe change). C'est une séparation,
pas un verrou : un testeur bricoleur qui connaît la clé réseau pourrait viser le groupe de départ. Retirer une ligne de `CODES` renvoie
ses téléphones à l'écran du code.

## Brilliant rejoint le commun (4.90)

Demandé par l'utilisateur : que Brilliant soit géré comme n'importe quel autre jeu. Sa page charge désormais `commun.js` ; ses copies
(`VERSION`, `ACCES`, `Sons`, `Voix`, `vibrer`, stockage, `SALONS_JEUX` resté incomplet, `veillerOuverture`, `fermerAutresSalons`, pseudo du portail,
geste retour, déblocage audio, service worker) sont retirées, ainsi que son écran de code (sans code : retour à l'accueil, comme ailleurs).
Il gagne au passage le registre (fiche republiée après une partie), la sauvegarde en ligne et les futures nouveautés communes.
Testé : solo, reprise après rechargement, salon à deux et reconnexion d'un joueur rechargé.

- **Boutons du téléphone toujours visibles (5.00, demandé par l'utilisateur pour les personnes âgées ; remplace le bouton Quitter des 4.98-4.99,
  retiré : Chrome Android refuse `window.close()` dès que l'historique a plus d'une entrée)** : case du profil (salon global, Moi › Écran, `vueEcran`),
  clé `desdale-barres` (par téléphone, défaut : non = plein écran comme avant). L'accueil donne alors `manifest-barres.webmanifest`
  (copie de `manifest-cf` en `standalone`, même `id`) par un script en tête d'`index.html` ; l'appli installée change à la mise à jour de sa WebAPK,
  ou tout de suite si on la réinstalle. `barresVisibles()` (`commun.js`) bloque toute demande de plein écran : `PleinEcran.entrer`, Donjon, Poker
  (sauf le paysage du Poker, demandé exprès), bouton « Cacher les barres » de la Vallée masqué. À revoir avec le futur mode simple.
  5.01 : premier essai de l'utilisateur raté (toujours plein écran après « suppression » et réinstallation ; Samsung à trois boutons). Cause probable :
  « Supprimer » de l'écran d'accueil n'enlève que l'icône, la WebAPK reste. Le texte dit de **désinstaller** (Réglages › Applications) puis « Installer l'application »
  depuis l'accueil dans Chrome ; ligne « En ce moment » (`modeEcran()`, `display-mode`) pour vérifier. Échec encore (« En ce moment » : plein écran).
  **5.02 : appli à part** : `manifest-barres` a son propre `id` (`./?barres`) et `start_url` `index.html?barres` (qui pose `desdale-barres`) ;
  on l'installe depuis l'accueil dans Chrome, une seconde icône apparaît, l'ancienne peut être désinstallée. Résultat sur téléphone : à confirmer.
  **5.24 : option retirée** (demandé par l'utilisateur : « on n'est jamais vraiment arrivé à la laisser visible, on pourrait revenir à ce qui était ok ») : case du profil, échange de manifeste et `?barres` supprimés, la clé `desdale-barres` est effacée par l'accueil, `barresVisibles()` rend `false`. Retour au plein écran de 4.42. `manifest-barres.webmanifest` est gardé (une appli « barres » déjà installée continue de s'ouvrir) ; elle peut être désinstallée. Quitter l'appli pour les personnes âgées : à revoir avec le futur mode simple.

## Sons (5.06)

Demandé par l'utilisateur : « améliorer le côté son, il existe des banques entières de sons en libre usage ». Source : **packs Kenney** (kenney.nl, licence **CC0**, domaine public, aucune mention obligatoire), fournis par l'utilisateur : Casino Audio, Interface Sounds, RPG Audio, Impact Sounds, Music Jingles (il a aussi Digital Audio, Voiceover, Voiceover Pack Fighter, Sci-Fi Sounds, non utilisés). Les archives ne sont pas dans le dépôt.
- **`sons/`** : 37 MP3 mono 64 kbit/s (~220 Ko en tout), silence de début retiré, pic ramené à −1 dB (ffmpeg : `silenceremove`, `volume`), listés dans `FICHIERS` de `sw.js` (hors ligne). Nommés par sorte de son, variantes numérotées (`carte1` à `carte4`).
- **`Sons.FICHIERS`** (`commun.js`) : nom → { f: fichiers, v: volume }. `Sons.charger()` (appelé par `obtenir`, donc au premier toucher) récupère et décode tout une fois ; `Sons.fichier(ctx, nom, t, vol)` joue une variante prête, jamais la même deux fois de suite ; `Sons.jouer(nom, arg)` essaie le fichier puis retombe sur le son fabriqué par le code (table `secours` pour les nouveaux noms). `arg` : volume pour `choc`, « moi » pour `zone`, nombre de dés pour `des` (3 et plus : un second jet).
- **Noms** : `toc` (toucher, click_001), `zone` (à toi, confirmation_001), `erreur`, `victoire` (jingles pizzicato 02 et 16, mélodie qui monte), `defaite` (pizzicato 05, qui descend), `gain` (pizzicato 10), `choc` (bois sourd), `coup` (coup de poing), `ko`, `des`, `carte` (carte posée), `pioche` (carte qui glisse), `melange`, `jetons`, `tuile` (pose de jeton, pour le mahjong et les dominos), `or`, `porte`, `page`, `lame` (dégainer), `coffre`. Les jingles ont été choisis par l'allure de leur mélodie (montante ou descendante, mesurée sur le fichier), sans écoute : à confirmer à l'oreille.
- **Branchés en 5.06** : tout ce qui passait déjà par `toc`, `zone`, `victoire`, `choc`, `des` (tous les jeux) ; Donjon : carte jouée `carte`, coup reçu `coup`, KO `ko`, entrée en combat `lame`, nouveau tour `pioche` (avant : des dés), défaite `defaite` ; Poker : `carte` et `jetons` ; Tarot, Chinchón, Cieljo : carte jouée `carte` ; Mahjong : tuile choisie et paire `tuile` ; Dominos et Triominos : pièce posée `tuile`. Vallée (5.07, 5.08) : `pas`, `pasNeige`, `porte`, `page`, `coffre`, `gain`.
- **Finitions (5.09**, demandé par l'utilisateur : « finaliser la sonorisation des jeux, donjon compris ») :
  **Défaite pour tous les jeux** : `Etoiles.finDePartie` joue `defaite` (300 ms après) quand la partie est perdue, si le son n'est pas coupé (`brillant-son`) ; une page qui joue le sien pose `Etoiles.defaiteMuette = true` (le Donjon). Backgammon, Brilliant, Yams et Combien sur 10 ? ne jouent plus `victoire` au perdant.
  **Donjon** (dans la lecture de l'état, `SONS_MENU`) : nouvel étage (ou étage du défi) `porte` ; fenêtre qui s'ouvre : butin `coffre`, marchand `or`, feu / événement / carrefour `page`, carte à choisir `gain` ; or qui change `or` ; défausse remélangée dans la pioche `melange`.
  **Cartes** : nouvelle donne ou manche `melange` (Tarot, Chinchón, Cieljo, Poker ; 7 piliers au changement d'âge) ; carte jouée `carte` (7 piliers, carte adverse révélée aux Agents secrets).
  **Pions et tuiles** `tuile` : Quatre en ligne, Backgammon (pion qui avance), Lettres croisées (lettre posée). **Erreurs** `erreur` : mot refusé aux Lettres, mauvaise réponse de l'Expédition (bonne : `gain`). Assaut : choc du combat `lame`, pièce perdue `coup`. Boutique du compagnon : achat `or`.
  Pas encore de son propre : Gribouille, Petit bac, Harmonie (seulement `toc`, `zone`, `victoire`) ; ambiances de la Vallée (oiseaux, ruisseau) à venir.
- Testé : navigateur sans tête (37 fichiers décodés, chaque nom joué sans erreur, nom inconnu et `grelots` du calendrier de l'Avent sur le secours).
- **5.66** : `Sons.ajouter({ nom: { f, v, a } })` laisse une page déclarer ses propres sons (chargés seulement sur cette page ; fichiers dans `sons/`, à mettre aussi dans `sw.js`).
  `a: [min, max]` : l'argument de `Sons.jouer(nom, force)` (0 à 1) règle le volume entre min et max. Premier usage : le mini-golf. Sources des fichiers : `sons/LICENCES.txt`.
- **5.67 : ambiances** : `Sons.ambiance({ nom: niveau })` mêle de longues boucles (`sons/ambiance-<nom>.mp3`, volumes de base `Sons.AMBIANCES`) ; fondu de 2 s, chargement à la première demande, arrêt à 0, silence quand la page est cachée (`visibilitychange`) ; les points de boucle sautent le silence ajouté par l'encodeur MP3 (`_ambCharger`). Boucles fabriquées hors du dépôt (fin fondue dans le début). Utilisé par la Vallée (`notes/vallee.md`). Grelots de l'Avent : `Sons.ajouter` dans `compagnon-avent.js`.
- **5.68** : `victoire` = « win » (fanfare de 3,2 s fournie par l'utilisateur, choix : « victoire générale »), à la place des deux jingles Kenney. **À trouver ensuite par l'utilisateur** : un son de défaite et un son « sous le par » (mini-golf).

## Quitter une partie : « Arrêter » commun (5.37, demandé par l'utilisateur, **pour tout le monde**)

Sur l'onglet Jouer, `<fiche-jeu>` ne montre plus les onglets : à leur place, un bouton **« ‹ Arrêter »** en haut à gauche (son, connexion à droite),
sans marge en haut (5.39, demandé par l'utilisateur : « Arrêter » à gauche et le son à droite laissent le milieu libre pour l'œilleton de la caméra). `arreter()` : défi d'un boss → `retourVallee()` ou
`retourExpedition()` de la page ; partie seule (`solo` ou `jeu`, hors salon) → `quitterSolo()` de la page (ordinateurs arrêtés, partie à reprendre) ;
sinon (salon, jeux sans `quitterSolo`) → onglet Partie. Les boutons « Arrêter » propres aux jeux (Cieljo, Harmonie, Quatre en ligne, Dominos, Chinchón,
7 piliers) sont retirés. Exceptions voulues : Tarot et Poker, dont la table couvre l'écran et garde son propre bouton retour en haut.
5.38 : retirés aussi « Arrêter / ↩ Plus tard » de Cieljo, « ↩ Plus tard » des Dominos et de Quatre en ligne (boss d'expédition), « Pause » du Mahjong.
Une page qui veut sa propre question avant d'arrêter fournit **`demanderArret()`**, appelée en premier : Expédition (« Arrêter l'expédition ? »,
son bouton « 🏳️ Quitter » retiré) et Donjon (« Quitter le donjon ? », hors plein écran). Gardés exprès : « Abandonner » d'Assaut, de la Bataille navale
et du Backgammon (une défaite, pas un arrêt), « Arrêter la partie (salle d'attente) » de l'hôte en salon, « Changer de pyramide » en fin de Mahjong.
**Un nouveau jeu n'a rien à faire** (un solo qui se reprend : fournir `quitterSolo`).

## Mode simple (personnes âgées) : chantier ouvert le 12 décembre 2026

Constat de l'utilisateur après essais (testeurs d'environ 80 ans) : passer de la Vallée aux jeux est compliqué, et dans un jeu « Jouer seul »
n'est qu'un bouton parmi d'autres. Il a préféré ce chantier à l'ajout de jeux.

**Choix de l'utilisateur** :
- Mode simple activé par une **option du profil** (pas par le code d'entrée).
- Accueil à **trois grosses tuiles** : Jouer seul, Jouer avec mes amis, le compagnon. On choisit seul ou à plusieurs **avant** le jeu ;
  « Jouer seul » lance directement la partie solo (options par défaut, reprise si une partie est en cours).
- La tuile du compagnon mène à **sa maison** (pas à la Vallée), avec un gros bouton de retour aux jeux.
- À plusieurs : **invitations** (choisir le jeu, cocher les amis présents, salle d'attente, « Commencer la partie ») au lieu du nom de salon.
  Invitation reçue = bandeau sur l'accueil « Rejoindre / Plus tard ». À bâtir sur la présence du salon global.
- **« Mes jeux » dans le profil** : liste des jeux à montrer, propre à chacun, valable en mode simple **et** en mode normal.
- Bouton **« Quitter Désdale »** en bas de l'accueil simple.

**Fait en 5.34 (étape 1)** :
- `modeSimple()` / `jeuxCaches()` (`commun.js`), clés `desdale-simple` et `desdale-jeux-caches` (jeux **cachés** : un nouveau jeu apparaît tout seul), dans la sauvegarde.
- Accueil (`index.html`) : fenêtre « Mes jeux et affichage » (menu du compte) ; `jeuxTries` ne montre pas les jeux cachés (mode normal aussi).
  En mode simple, bloc `.simple` à la place de l'accueil normal (changer de mode recharge la page) : tuiles, `vueSimple` = '' / 'seul' / 'amis',
  `jeuxSimples` (seul : liste `JEUX_SEUL`), bouton « Quitter Désdale » (`window.close()`, sinon fenêtre qui explique le geste retour).
  Le geste retour sur la liste « seul » ou « amis » ferme l'appli comme sur l'accueil (pas de `pushState` sur l'accueil).
- **`?seul`** sur la page d'un jeu (`fiche-jeu.js`, `mounted`) : `demarrerSolo()` (démarre ou reprend), sinon onglet Jouer si `partieEnCours`, sinon `nouvellePartie()`
  (Assaut, Bataille navale) ; le paramètre est retiré de l'adresse. 5.40 : une page peut fournir **`lancerSeul()`**, appelée à la place (Poker : `demarrerSolo` puis `commencer`, la table part avec les derniers réglages sans l'écran « Ma table »). Vérifié sur les 14 jeux de `JEUX_SEUL` (Poker : ouvre « Ma table » à régler).
  **Un nouveau jeu avec un solo** : l'ajouter à `JEUX_SEUL` si `demarrerSolo` lance bien la partie.
- Maison du compagnon : « Retour aux jeux » bien visible en mode simple (`simple` dans sa page).
- **5.60** (choix de l'utilisateur) : la tuile du compagnon peut proposer aussi **la Vallée et le Donjon**, cochés dans « Mes jeux et affichage » (partie « Avec mon compagnon », visible en mode simple ; clé `desdale-simple-aventures`, liste `AVENTURES` d'`index.html`). Rien de coché (par défaut) ou pas encore de compagnon : la tuile mène tout droit à la maison (ou à l'adoption), comme avant ; sinon `vueSimple = 'compagnon'` : Sa maison, puis les entrées cochées.
- **5.35 : page du jeu selon l'entrée** (demandé par l'utilisateur : l'onglet Partie restait aussi chargé qu'en mode normal). L'accueil ouvre le jeu avec `?seul` ou `?amis` ;
  `modeEntree(jeu)` (`fiche-jeu.js`) le garde pour ce jeu le temps de la session (`sessionStorage` `desdale-entree-<jeu>`), seulement en mode simple.
  `<fiche-jeu>` prend la classe `fj-entree-seul` / `fj-entree-amis`, qui cache le bloc `.bloc-amis` ou `.bloc-seul` de l'onglet Partie, et affiche en tête
  « Je joue seul / avec mes amis » avec un bouton pour changer. Les blocs portent ces classes dans les 15 jeux à deux blocs ; **un nouveau jeu les met aussi**.
  Les options communes (version, variante, niveau…) restent visibles. Piste suivante si besoin : alléger encore (options par défaut repliées).
- **5.36** (demandé par l'utilisateur : « le plus simple possible », on itère) : bouton « changer seul / amis » retiré (on repasse par l'accueil).
  En tête de l'onglet Partie, en mode simple : gros **« Retour à l'accueil »** et **« ⚙️ Options »** (seulement si la page a des options marquées).
  Les options sont **repliées** (classe `fj-options-repliees`) : sections d'options communes **`.bloc-options`** (variante, version, format, niveau…)
  et options du jeu seul **`.opt-seul`** (nombre d'ordinateurs, niveau, disposition…, enveloppe posée dans le bloc seul juste avant son bouton).
  Marqués dans les 14 jeux de `JEUX_SEUL` (Yams, Harmonie, Poker : rien à replier). L'utilisateur se demandait s'il fallait les mettre dans Réglages :
  repliage choisi pour cette itération (sans toucher à chaque jeu) ; les déplacer dans l'onglet Réglages reste possible.
  **Principe demandé par l'utilisateur pour ce chantier : tout passe par `fiche-jeu.js` et des classes communes**, pour ne pas reprendre chaque jeu à chaque itération.
- **5.41** (choix de l'utilisateur) : en mode simple, « Jouer seul » sur un jeu à réglages (`JEUX_REGLAGES`, `index.html`) ouvre une fenêtre
  **« ▶ Jouer » / « ⚙️ Changer les réglages »** ; le second ouvre `?seul&reglages` : onglet Partie, options dépliées, pas de lancement automatique.
  Jeux sans réglages (Yams, Harmonie) : lancement direct. **Nouveau jeu à options** : l'ajouter à `JEUX_REGLAGES`.
- « Jouer avec mes amis » : pour l'instant la liste des jeux, qui ouvre la page du jeu (salon par son nom) ; les invitations viendront à l'étape 2.
- **5.58, étape 2 : les invitations** (choix de l'utilisateur, maquette écrans 1, 3 et 4). Accueil simple, vue `amis` (`index.html`) :
  « Tes amis jouent déjà » (amis présents dans un salon d'un de mes jeux, bouton Rejoindre), « 1. À quoi jouer ? » (grille des jeux), « 2. Qui inviter ? »
  (amis présents du salon global, un par personne `Joueur.id` avec tous ses téléphones ; ceux du registre non connectés en gris), gros bouton
  « Inviter Jean et Paulette » (ou « Ouvrir le jeu » sans ami coché). Salon nommé d'après mon pseudo (`jean-482`) ; `SalonGlobal.inviter(id, salon, jeu)` à chaque
  téléphone, puis j'ouvre `jeu/?amis&salon=…` (0,9 s plus tard, le temps que les messages partent) : j'y entre en premier, j'en suis l'hôte ; la salle d'attente
  est celle du jeu. La tuile « Jouer avec mes amis » dit qui est là.
  Réception (`salon-global.js`, sur toutes les pages, mode simple ou non) : `INVITE` avec `jeu` → `desdale-invitation` (gardée 20 min) et **bandeau** en haut
  « ✉️ Jean t'invite à une partie de Yams · Rejoindre / Plus tard » (son, vibration) ; remontré à l'ouverture d'une autre page tant qu'on n'a pas répondu,
  pas si l'on est déjà dans ce salon. Sans `jeu` (« Descendre ensemble » du Donjon, Vallée) : inchangé (événement `desdale-invite`).
  `fiche-jeu.js` garde `salon=` dans l'adresse en retirant `?amis` ; `suiteRejoindre` (salon global) entre dans le salon.
  **5.72 (demandé par l'utilisateur)** : les salons ouverts par une invitation (`?salon=`, `suiteRejoindre`) sont notés dans `desdale-salons-invites` (`noterSalonInvitation`, `commun.js`)
  et `ecrireStockage('brillant-salons', …)` les retire de la liste des salons connus (sinon elle grossirait à chaque invitation).
  **Correctif (signalé par l'utilisateur)** : le mini-golf manquait à `JEUX` de `salon-global.js` ; l'invitation tombait alors dans le cas du Donjon (« t'attend au Donjon »)
  et rien ne se passait. Tout jeu à plusieurs doit y figurer. Le bandeau passe au-dessus des fenêtres de l'accueil (« Quoi de neuf ? ») : z-index 6000.
  Essai : deux contextes Playwright, serveur PeerJS local (`peerjs --port 9000 --key testcle --path /myapp`, `desdale-serveur` posé), Alice dans `minigolf/?amis&salon=…`,
  `SalonGlobal.inviter(idDeBob, salon, 'minigolf')`, Bob touche Rejoindre et arrive dans la salle d'attente du salon.
  **Choix pris par Claude, à confirmer** : salle d'attente = celle de chaque jeu (pas d'écran d'attente commun), invitation valable 20 min, nom du salon tiré du pseudo.

**Étapes** : maquette (`notes/maquette-simple.html`, 5 écrans à 360 × 800 : accueil, jouer seul, inviter, salle d'attente, profil),
puis option du profil + « Mes jeux » + accueil simple + jouer seul + maison avec retour + quitter ; les invitations ensuite.
