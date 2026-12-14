# Désdale : notes pour Claude

Application web de jeux et d'aventures entre amis (dés, plateau, cartes, lettres, compagnon virtuel, monde à explorer), jouée chacun sur son téléphone.
Tout est en français : interface, commentaires du code, messages de commit, réponses à l'utilisateur.
Sous-titre de l'accueil : « Jeux et aventures à partager entre amis » (choix de l'utilisateur).
Ce fichier ne garde que l'essentiel ; le détail est dans `notes/` (voir la fin). **Avant de toucher à un jeu ou à une partie commune, lire sa note.**

## Contexte à respecter

- **Usage strictement privé**, entre amis. Jeux du commerce (Brilliant, dont l'utilisateur a la boîte, et les autres) : **version maison**, sans nom de
  marque ni visuels officiels. `<meta name="robots" content="noindex…">` sur chaque page, pas de lien public, pas d'information personnelle dans le dépôt.
- **Code d'accès** : JAMAIS dans le dépôt, un commit ou un fichier de test. Seule son empreinte est publiée. Ne jamais le demander ni l'écrire.
  Même règle pour le mot de passe admin et les secrets des serveurs (`CLE`, clés TURN).
- **Pas de serveur de jeu** : site statique, les téléphones se parlent en WebRTC (PeerJS), mis en relation par le Worker `desdale-reseau`.
- **Hébergement Cloudflare** : Worker « demodes » à fichiers statiques relié au dépôt `padpanik/demodes` ; chaque push sur `main` est publié
  (`https://demodes.desdale.workers.dev`). `wrangler.jsonc` à la racine ; **`.assetsignore` indispensable** (sinon `.git` et tout le dépôt seraient publiés ;
  exclut `CLAUDE.md`, `notes/`, les serveurs…). `_headers` et `_redirects` lus par Cloudflare. Vérifier un déploiement par l'API Cloudflare
  (`workers/scripts/demodes/deployments`) : le site n'est pas joignable depuis l'environnement cloud. Ancienne adresse GitHub Pages et carte
  « Désdale déménage » : à retirer plus tard (détail dans `notes/commun.md`).
- Référence d'écran : Samsung S21, **360 × 800**. Tout doit tenir en portrait sans défilement sur l'onglet de jeu.
- Mise en ligne : commit et push **directement sur `main`** (accord de l'utilisateur).

## Fichiers

**Un dossier par jeu** (`yams/index.html`, `lettres/lettres-regles.js`…), à la racine seulement le commun. Chaque page en dossier commence par
`<base href="../">` : ses adresses partent de la racine (`src="lettres/lettres-regles.js"`). Lien vers un jeu : `yams/`. Tableau détaillé : `notes/fichiers.md`.

| Fichier | Rôle |
|---|---|
| `index.html` | Code d'accès, puis accueil (carte de la Vallée, fiches des jeux, sauvegarde, « Quoi de neuf ? »). |
| `commun.js` / `commun.css` | Base partagée : `VERSION`, `NOUVEAUTES`, `ACCES`, stockage, `Sauvegarde`, `Nuage`, `Registre`, sons, voix, geste retour. |
| `joueur.js` | Identité de la personne (`desdale-joueur-id`), chargé avant `commun.js`. |
| `fiche-jeu.js` | Composants communs `<fiche-jeu>`, `<reglages-base>`, `<abandon-solo>`. |
| `reseau.js`, `salon-global.js` | `creerPeer(id)` (serveur de Désdale, repli sur le public) ; salon global (présence, chat, profil). |
| `etoiles.js`, `meteo.js`, `qr.js`, `icones-jeux.js`, `compagnons-jeu.js` | Étoiles et statistiques ; météo et saison ; QR code ; icônes des jeux ; compagnons en jeu. |
| `sw.js` | Service worker, réseau d'abord, liste `FICHIERS`. |
| `serveur-cloudflare/`, `serveur-sauvegarde/`, `serveur-registre/` | Workers : mise en relation, sauvegarde chiffrée (KV), registre des joueurs (D1). Non publiés. |
| `brilliant/index.html` | Brilliant : jeu comme les autres depuis 4.90 (charge `commun.js`), onglets `config` / `play`. |
| `<jeu>/index.html` + `<jeu>-regles.js` | Les autres jeux ; moteurs testables avec Node. `joyaux/` = 7 piliers, `dix/` = Combien sur 10 ?. |
| `donjon/`, `vallee/` (+ `quartier.html`), `compagnon/`, `expedition/` | Les grands chantiers (voir plus bas). |
| `appli-tension/`, `serveur-tension/`, `tension/` | **Hors Désdale** (relevé de tension), hébergé pareil. |

Vue **2.7.16** (Options API, `new Vue`) et PeerJS **1.5.4** par CDN, versions figées. Pas d'étape de construction, pas de dépendance à ajouter.

## À chaque mise en ligne

1. Augmenter `VERSION` (format `4.41`) dans **deux** fichiers : `commun.js` et `sw.js`. Ajouter **une ligne très brève**
   en tête de `NOUVEAUTES` (`commun.js` : `[version, partie de l'appli, ce qui change]`), montrée une fois dans « Quoi de neuf ? ».
2. Nouveau fichier servi : l'ajouter à `FICHIERS` dans `sw.js` (avec son dossier).
3. Nouveau jeu : copier `lettres/index.html`, l'ajouter à la liste `jeux` d'`index.html` **et à `JEUX` de `salon-global.js`** (présence, invitations) (clé de sauvegarde, `nouveau: true` pour le badge
   « Nouveau », à retirer quand il n'est plus récent ; porteurs actuels : Mahjong, Poker, Cieljo, Chinchón, Combien sur 10 ?, Harmonie, Tarot, Whist).
4. `node --check` sur les scripts modifiés ; pas d'échappements doublés (`\\'`) après une modification par script.
5. Tester (capture à 360 × 800), commit + push sur `main`, puis vérifier la construction Cloudflare (1 à 2 minutes).

## Accès privé

- `ACCES` (`commun.js`) : PBKDF2-SHA256, sel `demodes-acces-v1`, 150 000 itérations, 56 octets.
  Octets 0–31 : empreinte ; 32–39 : masque ; 40–42 : groupe. **Liste `ACCES.CODES`** : `{ n, e, k }`.
  1re ligne = amis de départ (sans `k`, groupe vide, clé de salon = masque). Codes d'essai : `k` = clé réseau XOR masque, groupe `g` + 6 hex.
  Tous partagent la même clé réseau (serveurs inchangés) ; **un code = un groupe** : salons, salon global et fiches du registre (`profil.g`) séparés.
  Ligne fabriquée par le menu admin de Mon compagnon (« Nouveau code d'essai ») ; retirer la ligne retire l'accès. Stockage : `{ e, s, g }`.
- Identifiant réseau d'un salon : `ACCES.prefixe()` (`'dm-' + cléSalon + '-' + [groupe + '-']`) `+ [jeu + '-'] + nomSimplifié`. Préfixes : aucun pour Brilliant, `yams`, `bg`, `as`, `bn`,
  `gb`, `pb`, `ag`, `ql`, `dm`, `lc`, `dj`, `jx`, `dx`, `cc`, `cj`, `pk`, `hm`, `ta`, `wh`, `mj`, `mg`.
- Changer le code de départ = recalculer son empreinte et la clé `CLE` des serveurs ; les lignes `k` sont alors à refaire.

## Réseau et salons (détail et historique : `notes/commun.md`)

- **En étoile** : le premier arrivé ouvre le salon et en devient l'hôte, les suivants le rejoignent (`unavailable-id` → on rejoint).
  L'hôte est le **seul arbitre** : il vérifie chaque action et diffuse l'état. Battement toutes les 4 s, 15 s de silence = connexion perdue,
  reconnexion automatique. Chaque téléphone garde son état et se reconnecte seul après un rechargement.
- Hôte parti : selon le jeu, un joueur rouvre le salon avec sa copie, ou retour à la salle d'attente (mains gardées chez l'hôte).
  Joueur absent : attendu, ou l'hôte joue à sa place. Jeux à deux : un nouveau venu prend la place d'un absent.
- Garde-fous communs dans `commun.js` : `veillerOuverture(peer)` (serveur muet 12 s = erreur, 4 essais) ;
  second « open » après `reconnect()` ignoré (`_ouvert`) ; salon oublié après 6 h ou 30 min après la fin (`oublierSalonsPerimes`) ;
  **un seul salon à la fois** (`fermerAutresSalons`). Pas d'entrée automatique : le dernier salon est prérempli.
- Même Wi-Fi isolé (hôtel, Wi-Fi invité) : passer un téléphone en 4G/5G. « Moi » du salon global : choix du serveur public en secours, oublié au bout de 24 h.

## Présentation commune des pages de jeu (demandée par l'utilisateur : « que tout le monde s'y retrouve »)

- **`<fiche-jeu>`** (`fiche-jeu.js`) : en-tête, 4 onglets à icône (Partie, Jouer, Réglages, Règles), slots `logo`, `partie`, `jouer`, `reglages`,
  `regles` (`infos` facultatif). Modifier l'en-tête ou les onglets = modifier **seulement** `fiche-jeu.js`. Sur Jouer : ni en-tête ni onglets,
  un bouton commun **« Arrêter »** en haut (`arreter()` : `demanderArret()` de la page s'il existe, sinon `quitterSolo`, sinon onglet Partie) ; pas de bouton « Arrêter » propre au jeu.
- **Onglet Partie** : bloc « À plusieurs » en haut, bloc « Seul » en bas ; options communes au-dessus. **`<abandon-solo>`** sous « Reprendre la partie » :
  tout nouveau jeu avec un solo qui se reprend l'utilise (la page écrit seulement `abandonnerSolo`). Options de règles en tête de l'onglet Règles.
- Réglages : `<reglages-base>` puis les réglages propres au jeu. **Pseudo unique choisi sur le portail** (`pseudoPortail()`, `pseudoPour()`), pas de champ pseudo dans les jeux.
- **Geste retour** géré dans `commun.js` pour toutes les pages (fenêtre « Retour à la Vallée / à l'accueil / Rester ici ») : rien à faire dans un nouveau jeu.
  Sur l'accueil, le retour ferme l'appli : **ne pas ajouter de `pushState` sur l'accueil**, les départs se font en `location.replace`.
- **Plein écran** : l'appli installée s'ouvre en `display: fullscreen` (manifestes) ; si `appliPleinEcran()` (`commun.js`), ne jamais appeler `requestFullscreen`
  (son message reviendrait) ni montrer d'option « barres du téléphone ». Dans Chrome, `PleinEcran` (`commun.js`) garde l'ancien fonctionnement.
  Option « Boutons du téléphone toujours visibles » (5.00-5.02) **retirée en 5.24** (demandé par l'utilisateur : jamais arrivée à marcher) ; `barresVisibles()` rend toujours `false`.
- Onglet Jouer dans Chrome (barres affichées, pas de plein écran hors Vallée, Donjon, Poker) : plateau à la taille de son contenu, hauteur dispo mesurée en `100svh`.
- **Grand écran** (ordinateur, tablette) : le téléphone reste la priorité ; un plein écran de jeu se cadre en colonne au format téléphone par `@media (min-width: 700px) and (min-height: 600px)` (fait pour le Donjon en 5.32), sans toucher au rendu téléphone, couché compris.
- **Mode simple** : un jeu ouvert avec `?seul` lance sa partie solo (`fiche-jeu.js`) ; un nouveau jeu solo va dans `JEUX_SEUL` (`index.html`), et dans `JEUX_SANS_AMIS` tant qu'il n'a pas de multi. « Mes jeux » cache des jeux dans les deux modes. Onglet Partie, classes communes : `bloc-amis` / `bloc-seul` (masqués selon l'entrée), `bloc-options` / `opt-seul` (repliés sous « ⚙️ Options ») ; **tout réglage du mode simple passe par `fiche-jeu.js` et ces classes, pas jeu par jeu** (demandé par l'utilisateur).
- Toutes les pages Vue : `<div id="app" v-cloak>`. Penser **générique et commun** quand c'est possible (principe de l'utilisateur).

## Salon global (`salon-global.js`)

Salon fixe `'dm-' + cléSalon + '-global'` ouvert par chaque page à côté de celui du jeu : présence (où est chacun, bouton Rejoindre), résumé du compagnon,
**la bulle ouvre un menu : émotions lancées sur l'écran des joueurs de ma partie (dans tous les jeux, `SalonGlobal.EMOTES`) et bouton du chat**,
mode invisible 👻, chat « Tous » et « Ce salon », état de la connexion sur la bulle 💬. Une page peut réserver une bande en bas : `SalonGlobal.reserverBas(px)`.

## Stockage local (préfixe historique `brillant-` conservé volontairement ; détail et liste des clés : `notes/stockage.md`)

- `Sauvegarde.creer()` / `restaurer` prennent toutes nos clés (préfixes dans `NOTRES`) sauf `brillant-acces`, `brillant-client-id`, `desdale-admin`
  et les parties en salon. **Nouvelle clé = l'ajouter à `NOTRES` si son préfixe est nouveau.**
- Sauvegarde en ligne facultative (`Nuage`) : chiffrée sur le téléphone, elle **ne remplace pas une sauvegarde locale** ; rester dans le gratuit.
  Plusieurs appareils, **un à la fois** : version en ligne vérifiée à l'ouverture, reprise auto ou choix ; envoi en retard refusé (409).
- Registre des joueurs (`Registre`, D1) : une fiche publique par personne, activée par défaut ; la façade de la maison y est publiée.

## Les jeux (règles = choix de l'utilisateur, à ne pas changer sans lui)

**Une note par jeu, `notes/<jeu>.md`** (règles complètes, détail du code, historique) : la lire avant de toucher au jeu. Notes : `brilliant`, `yams`,
`backgammon`, `assaut`, `bataille`, `gribouille`, `petitbac`, `agents`, `quatre`, `dominos`, `chinchon`, `cieljo`, `harmonie`, `tarot`, `whist`, `mahjong`, et les grands chantiers ci-dessous.
Un jeu sans note (Combien sur 10 ?) en reçoit une dès qu'on y travaille.
- Brilliant (règles du livret, 4 niveaux), Yams (**barème maison**), Backgammon (à deux), Assaut (pièces cachées, armée jamais envoyée en clair),
  Bataille navale (flotte gardée sur son téléphone, sons libres de droits), Gribouille, Petit bac, Agents secrets, Quatre en ligne,
  Dominos et Triominos, Chinchón, Cieljo, Combien sur 10 ? (questions maison), Harmonie (version maison de Serenity, tout le monde joue en même temps),
  Tarot (règles officielles à 3, 4 et 5, primes désactivables, ordinateurs à 4 niveaux : `node tarot/tarot-simulation.js` après retouche),
  Whist belge à quatre (atout choisi par le demandeur, 9 contrats, barème classique, fenêtre des contrats ; ordinateurs à 3 niveaux : `node whist/whist-simulation.js 3000 3 2` après retouche),
  Mahjong solitaire (seul, partie du jour, course en salon ; `node mahjong/mahjong-test.js` après retouche d'une disposition).
- **Sons** : `Sons.jouer(nom)` (`commun.js`) joue un vrai son de `sons/` (packs Kenney, CC0, MP3 courts, liste `Sons.FICHIERS`, un nom = une sorte de son partagée par tous les jeux), sinon le son fabriqué par le code ; sons propres à un jeu : `Sons.ajouter` dans sa page (mini-golf) ; boucles d'ambiance : `Sons.ambiance` (Vallée) ; nouveau fichier = l'ajouter aussi à `FICHIERS` de `sw.js`, source dans `sons/LICENCES.txt`. Annonce vocale du tour seulement sur le téléphone du joueur concerné.

**Les grands chantiers** (note plus longue, qui fait foi pour les règles comme pour le code) :
- **Poker** (`notes/poker.md`) : Texas Hold'em d'abord (une règle = une entrée de `PK.VARIANTES`), tournoi gratuit ou en ⭐, cash game en poussières.
- **Lettres croisées** (`notes/lettres.md`), **7 piliers** (`notes/piliers.md`), **Expédition** (`notes/expedition.md`).
- **Donjon des compagnons** (`notes/donjon.md`) : donjon à cartes en solo, lieux à règle propre. **Après toute retouche de chiffres :
  `node donjon/donjon-simulation.js 200 0`.** Essai d'une carte : `depart=<id>` (au paquet de départ), `sans=<id>` (référence sans elle). Idées en attente : `claude/carnet-desdale.md` (projet claude.ai).
  **Défi de la semaine** (5.05) : `donjon/?defi`, **entrée seulement par la crypte de la Vallée** (5.10, choix de l'utilisateur : rien dans le menu du Donjon), même graine pour le groupe (lundi), sans fin par cycles de 3 étages (`DJD.DEFI`), record `donjon-defi-record`, classement par le score `r:defi` du registre.
  **Familles de cartes** (5.04) : 3 par classe (`DJD.FAMILLES`, champ `fam`), écrites sur la carte touchée ; mesurer une famille par `depart=` (6 cartes d'une famille contre un mélange).
- **Mon compagnon** (`notes/compagnon.md`) : maison en isométrique au trait du Donjon (pièces en donnée, positions en cases, caméra par viewBox, kit `CPM`),
  boutique de Pipa. Choix de l'utilisateur : `claude/maison-compagnon.md` (projet claude.ai).
- **La Vallée de Désdale** (`notes/vallee.md`) : monde ouvert, quêtes, récolte, saisons ; quartier des amis en isométrique derrière un portail
  (`vallee/quartier.html`). **Après toute retouche de la carte ou des quêtes : `node vallee/vallee-test.js`.**
  Failles du jour (2 par jour, difficulté au choix) → reliques du reliquaire, emportées au Donjon (`av.r`).
  Balade (5.07) : glissement entre écrans, faune (`faune`), trouvailles du compagnon (`VL.TROUVAILLES`, 12 par vraie saison, 3 par jour).
  Vie du village (5.08) : habitants selon l'heure (`VL.HORAIRES`, `vieHabitants`, dessinés par la page), potager au ruisseau (`VL.CARRES`, `e.pot`), commandes du jour (`commandesDuJour`, mêmes pour tous).
- **Mini-golf** (`notes/minigolf.md`) : vue de dessus sur canevas ; moteur `MG` sans hasard (`simuler` rend le tracé complet d'un tir), trous en pièces écrits en plan texte (`MGT.PARCOURS`, compilés par `MGT.compiler`), dessin et caméra `MGD`. **Après retouche du moteur ou d'un trou : `node minigolf/minigolf-test.js` et `node minigolf/minigolf-parcours-test.js 0 [jardin|plage|automne|neige]` (chaque trou jouable dans son par).** Parcours dans `MGT.LISTE`, au choix au lancement.
- **Calendrier de l'Avent** (`compagnon/compagnon-avent.js`, `notes/compagnon.md`) : article de la boutique de Noël, fenêtre à lui ; cartes de fête du Donjon (`fete`) hors de `LEGENDAIRES`.
- **Compagnon obligatoire** pour entrer dans la Vallée ou au Donjon : `exigerCompagnon()` (`commun.js`) envoie vers l'adoption (`compagnon/?puis=`), qui propose d'y repartir.

**Choix pris par Claude, encore à confirmer avec l'utilisateur** : Whist 5.92 (seul 3 points, trou 4 + 2, pas de paliers d'enchères ni d'« attendre », voir `notes/whist.md`) ; récompenses du Donjon (5.27 : carte 4 combats ordinaires sur 10, une rare par donjon environ, passer = 4 PV, Feu renforcé, Attiser et Bastion épuisées) ; horaires des habitants, légumes et commandes du jour de la Vallée (5.08) ; cartes et chiffres des familles de cartes du Donjon (5.04) ; défi de la semaine (5.05 : ×1,6 PV et ×1,4 dégâts par cycle, héros neuf en Normal sans rien emporter) ; Dominos 4.96 (points de couleur par défaut, mots Capicúa et Chucha) ; calendrier de l'Avent (4.94 : 15 ⭐, contenu des poches, carte Étoile de Noël) ; Tripot des gobelins (4.86 : un 1 = moitié des dégâts, relance à 2 PV, 4e lieu de l'étage 2) ; réglages, dispositions et pénalités du Mahjong (4.75) ; prix du quartier (`QQ.PRIX`) ; visite hors ligne d'abord et lettres en phrases
toutes faites (4.27) ; quelques valeurs de Chinchón et Cieljo. (Confirmés le 30 novembre 2026 : Braises des Forges 1 / 3, chiffres des failles du jour, choix maison d'Harmonie.)

## Jeux envisagés et idées en attente (liste tenue à la demande de l'utilisateur ; retirer la ligne quand c'est fait)

- Jeux à ajouter (règles à voir avec l'utilisateur) : Schadenfreude (noté le 28 octobre 2026 ; Serenity fait : Harmonie, 4.57).
- 7 piliers Duel : guildes et merveilles à deux faces, un boss d'expédition. Expédition : Conservatoire, Forêt enchantée, sorties en groupe.
- Mon compagnon : lui apprendre sa langue ; redessiner le renard et le dragon. Compagnons en jeu : à poser dans les autres jeux à plusieurs.
- Hébergement : porte Cloudflare Access ; retirer la carte « Désdale déménage » et l'origine GitHub Pages, rendre les icônes crème définitives.
- Donjon : la boussole du carnet du projet (cartes de lieu, préparation, carrefour, Grimoire étendu). Faits : traits et boss en deux phases (4.54), salle du lieu et caches des compagnons (4.55), carrefour (4.56).
- Vallée : boss du monde de la semaine aux PV partagés, autres zones (paysages de saison des Terres faits en 5.91), découvertes, envies du compagnon ; carte du monde en vignette.
- **Mode simple (personnes âgées)** : étape 1 (5.34) et invitations entre amis (5.58, bandeau d'invitation de `salon-global.js`) faites ; suite selon les essais de l'utilisateur. Détail dans `notes/commun.md` (« Mode simple »), maquette `notes/maquette-simple.html`.
- **Repasse de cohérence sur tous les jeux** (demandée par l'utilisateur après le mode simple et le bouton « Arrêter » commun) : présentation, boutons, retours.
- **Mini-golf**, chantier en cours (5.45 : 18 trous en pièces, caméra, entraînement) ; classement de la semaine 5.47, parties entre amis 5.48, pièges entre amis 5.50, obstacles qui bougent 5.54, deuxième parcours (plage) 5.57, éditeur de trous étape 1 (5.61 : pièces, départ, trou ; 5.63 : pièces étroites, tremplin, accélérateur ; 5.64 : tuyau, tapis, volcan, pont-levis, bordures continues), objets modifiables (5.86), parcours en ligne publiés par l'admin depuis l'éditeur (5.88 : `MGL`, table `golf_sets` du registre) ; parcours refaits avec ces pièces (5.65), jardin puis plage refaits en profondeur (5.69, 5.70 ; mesure : `node minigolf/minigolf-originalite.js jardin|plage|automne|neige`), forêt d'automne et montagne avec tourbillons, portillons à sens unique, congères, bandes élastiques (5.89) ; suite : propositions de parcours par tous (statut `propose`, à valider par l'admin). Note : `notes/minigolf.md`.
- Bulle 💬 sous les fenêtres ouvertes (proposé, pas encore demandé).
- **Souhaits des testeurs** (liste reçue le 13 décembre 2026, triée par difficulté) : `notes/souhaits-testeurs.md`, à consulter avant un chantier maison, Vallée ou fête.

## Tester (méthode détaillée : `notes/commun.md`)

- Navigateur sans tête (Playwright + Chromium), contextes séparés à **360 × 800** pour simuler plusieurs téléphones ; site copié avec Vue et PeerJS en local,
  PeerJS vers un serveur local (`peer` de npm) ou `npx wrangler dev`. Servir avec `python3 -m http.server`.
- Sans le code d'accès : poser `brillant-acces` = `{ e: <EMPREINTE publiée>, s: 'testcle' }` dans le stockage de la page de test.
- État Vue : `document.getElementById('app').__vue__`. Moteurs : tests Node directs.
- **Toujours regarder une capture à 360 px de large avant de publier** (une seule, finale, suffit pour une petite correction).

## Tenir ces notes à jour

- **CLAUDE.md ne garde que ce qui sert à chaque conversation, et reste sous 25 Ko** : pas d'historique version par version, pas de mesures,
  pas de « signalé par… ». Une nouvelle règle commune s'y écrit en une ligne.
- **Le détail va dans `notes/`** : `commun.md` (hébergement, réseau, présentation, salon global, tests, choix communs), `stockage.md`,
  `fichiers.md`, et **une note par jeu**. Nouveau jeu = nouvelle note, et son nom dans « Les jeux ».
- `notes/` n'est pas publié et n'est pas chargé d'office : le lire ou y chercher avec `grep` au besoin.
