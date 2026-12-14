# Mini-golf : note du chantier (ouvert le 12 décembre 2026)

## Choix de l'utilisateur

- Jeu ambitieux, construit **par itérations** : d'abord le **look** et le **moteur physique**, puis le jeu seul, puis le **multi**
  avec des **interactions entre joueurs** (pièges, etc.).
- **Vue de dessus en 2D** (canvas), mais **rendu soigné des surfaces et des décors** (herbe, sable, glace, eau, rebords, ombres, végétation).
  Référence d'ambiance donnée par l'utilisateur : un mini-golf de poche façon Nintendo (look coloré, lisible, plein de charme).
  Règle du projet : version maison, aucun visuel ni nom de marque repris.
- Parcours pensés comme un **assemblage de pièces décrites en données** (départ, droit, virage, rampe, bosse, tunnel, moulin, trou…,
  avec position et rotation sur une grille, plus le par) : de nouveaux parcours réguliers sans code, et un **éditeur** à terme.

Proposé par Claude (accepté dans les grandes lignes) :
- Tir au doigt façon lance-pierre ; multi : l'hôte calcule chaque tir et diffuse le résultat (pas de divergence entre téléphones).
- Étapes : 1) moteur + un trou d'essai, look et sensation du tir ; 2) boîte de pièces, 3 à 5 trous ; 3) jeu seul complet (score, par, 9 trous) ;
  4) multi ; 5) pièges et interactions ; 6) éditeur.

## Étape 1 (5.43) : moteur, trou d'essai, tir

Fichiers : `minigolf/index.html` (page, `<fiche-jeu>`, seul seulement), `minigolf-moteur.js` (`MG`), `minigolf-trous.js` (`MGT`),
`minigolf-dessin.js` (`MGD`), `minigolf-test.js` (`node minigolf/minigolf-test.js`, à relancer après toute retouche du moteur ou d'un trou).
Sur l'accueil avec « Nouveau » et la mention « En chantier ». Mode simple (5.44) : dans `JEUX_SEUL`, et dans `JEUX_SANS_AMIS` tant qu'il n'y a pas de multi. Pas encore de ⭐ ni de statistiques.

**Moteur (`MG`)**, sans aucun hasard (même tir = même résultat, base du multi) :
- Unités du monde : 1 unité = 1 px à l'échelle 1 ; case de la future grille = 40 unités. Balle rayon 6, trou rayon 10,5.
- Pas fixe de 1/480 s (moins de 2 unités par pas à pleine vitesse : aucun mur traversé, vérifié dans 52 directions) ; tracé gardé à 60 images/s.
- `MG.simuler(prep, x, y, vx, vy)` calcule **tout le tir d'un coup** → `{ trace, evts, issue, x, y, duree }` ; la page rejoue le tracé (`positionA`, interpolé).
  Événements : `mur` (force, point de contact), `sol` (changement de sol), `trou`, `eau`, `hors`.
- Sols (`MG.SOLS`) : freinage constant + proportionnel à la vitesse. Herbe 150 + 0,32 v ; sable 950 + 2,6 v ; glace 20 + 0,04 v. Au même coup : sable 10, herbe 71, glace 538 unités.
- Reliefs : `pente` (force constante `a: [ax, ay]`, 240 = une rampe qu'un coup faible ne monte pas), `bosse` / `creux` (force radiale `a`, profil en cosinus).
  Une balle arrêtée repart si le relief dépasse le freinage du sol.
- Murs : côtés du contour (normale toujours vers l'intérieur), murs intérieurs (capsules, `ep`), poteaux ; matières `MG.MURS` : bois (rebond 0,72), pierre (0,62), ressort (1,15).
  Contact doux (moins de 40 u/s) : rebond limité à 0,35, pour que la balle ne sautille pas contre le mur.
- Trou : la balle tombe si sa vitesse est sous 250 × (1 − 0,55 × distance au centre / rayon) ; sinon aspiration vers le centre (2 200), elle peut sauter le trou ou en faire le tour.
- Puissance du tir : `MG.vitesse(p) = 820 × p^1,35` (finesse des petits coups).

**Format d'un trou (`MGT`)** : `taille`, `depart`, `trou`, `par`, `contour` (polygone, ses côtés sont les bordures ; `MGT.arc()` pour les coins arrondis),
`bord` (bois, pierre), `zones` (sable, glace, eau en polygone ou ellipse ; pente, bosse, creux), `murs`, `poteaux`, `decor` (arbre, buisson, fleurs, rocher, mare, nenuphar).
Étape 2 : les pièces posées sur la grille produiront exactement ce format.

**Trou d'essai** (par 3, 360 × 640) : coude vers la droite ; bosse dans l'allée, rampe à monter, bunker dans le virage, mare devant le drapeau,
plaque de glace sous le drapeau. Sur 2 520 tirs depuis le départ : 3 trous en un, 112 dans l'eau, aucun hors du parcours ; deux coups possibles depuis le coude.

**Dessin (`MGD`)** : deux calques fixes dessinés une fois à la résolution de l'écran (jardin, gazon tondu en bandes, sols, bordures en relief avec ombre ;
puis les arbres et buissons au-dessus de la balle), et à chaque image : rides de l'eau, sillage, effets (choc sur un mur, plouf, sable, confettis), balle, visée, drapeau qui flotte.
Lumière en haut à gauche, ombres vers le bas à droite. Le terrain prend toute la largeur de l'écran et se centre dans la hauteur restante.

**Tir** : doigt posé n'importe où sur le terrain, tiré en arrière (130 px = pleine puissance), flèche en points + anneau de force qui passe du vert au rouge,
petite vibration à chaque quart de puissance ; lâcher sous 5 % = annulé. Eau ou hors du parcours : retour au point de tir, un coup de pénalité.
7 coups au plus (balle ramassée, le trou compte 7). Fin : nom du score (birdie, par, bogey…), record par trou (`minigolf-records`).
Sons : fichiers `sons/golf-*.mp3` depuis 5.66 (voir « Sons » plus bas), sons fabriqués par le code dans la page en secours.

**Choix pris par Claude, à confirmer avec l'utilisateur** : tous les chiffres du moteur ci-dessus (freinages, rebonds, vitesse de chute, puissance),
le tir depuis n'importe où sur le terrain (plutôt que depuis la balle), 7 coups au plus, retour au point de tir après l'eau, le trou d'essai lui-même.

## Étape 2 (5.45) : boîte de pièces, 18 trous, caméra

Choix de l'utilisateur (12 décembre 2026) : le système de tir est « parfait » ; le dosage lui semblait peu linéaire (à voir) ;
**18 trous pour commencer, avec une montée en complexité**, des trous courts et des trous longs ; plus tard, un **classement de la semaine
(remis à zéro chaque semaine) : le meilleur de chaque trou, avec pseudo et score**.

**Dosage** : `MG.vitesse(p)` est réglée sur la distance parcourue sur herbe à plat : distance = 1 081 × p^1,45 (avant : distance ∝ p^2,7).
Pleine puissance = 150 px tirés (130 avant). Sur herbe : 10 % → 38 unités, 30 % → 189, 50 % → 396, 100 % → 1 081.

**Pièces** (`MGT.compiler`, plan en texte, tuiles de 120 unités) : `##` carré, `v0-3` virage en quart de disque, `b0-3` coin coupé à 45°,
`d0-3` demi-tuile en diagonale, `..` vide ; rotation par quarts de tour (sens des aiguilles). Bordures posées toutes seules sur chaque bord de sol
qui ne touche pas un autre sol (bord découpé en morceaux de 8 unités, mur décalé dehors de 5 : sa face intérieure suit le bord).
Objets en coordonnées de tuiles : sable, glace, eau (ellipse, rectangle ou polygone), pente (sens de descente, force), bosse, creux,
poteau, ressort (champignon rouge, rebond 1,15), muret, bloc de pierre, tunnel (butte herbue au-dessus du chemin, la balle passe dessous).
Décor tiré au hasard mais toujours le même pour un trou (graine = id), dans les tuiles vides et une rangée au-dessus et au-dessous ; jamais sur le parcours.
Moteur : un trou en pièces a `sols` (réunion = terrain), `murs` (capsules), `blocs` ; `prep.dedans(x, y)`.

**Les 18 trous** (`MGT.PARCOURS`, par total 50), une nouveauté à la fois puis combinées :
1 Tout droit · 2 Le coude (virage) · 3 La bosse · 4 Le bunker · 5 La rampe · 6 Par la bande (coins à 45°) · 7 La patinoire · 8 La passerelle (eau) ·
9 La cuvette (creux et poteaux) · 10 Le serpent (long) · 11 Les champignons (ressorts) · 12 Le tunnel · 13 Les deux rampes (et un bloc) ·
14 L'îlot · 15 Le labyrinthe (murets) · 16 Glace et sable · 17 Le grand détour (long, par 4) · 18 La grande finale (tout, par 4).
`node minigolf/minigolf-parcours-test.js [n]` : recherche automatique de coups (faisceau de 4 positions, distance à pied au trou, recherche fine vers le trou) ;
chaque trou est réussi dans son par (souvent en 1 ou 2 : le solveur est d'une précision qu'aucun doigt n'a, les par sont pensés pour un joueur).

**Caméra** (`MGD`) : terrain à la largeur de l'écran (3 tuiles), caméra `{ x, y, z }` ; calques fixes à l'échelle de base, couvrant aussi les marges.
Au début d'un trou : son nom et le trou en entier 2 s, puis la caméra glisse vers la balle et la suit ; pendant la visée elle regarde un peu vers où l'on vise.
🔍 (trou plus grand que l'écran) : vue d'ensemble, on peut viser depuis elle.

**Page** : parcours de 18 trous (sauvegardé à chaque coup, `minigolf-solo` = `{ n, scores, coups, x, y }`, repris où l'on en était, `<abandon-solo>`),
entraînement trou par trou (↺ seulement là), carte de score en deux rangées de 9 dans la fenêtre de fin, total et écart au par en haut.
Records : `minigolf-records` = `{ p01…p18: meilleur score du trou, total: meilleur parcours }`.

**Choix pris par Claude, à confirmer** : les 18 trous eux-mêmes et leurs par, l'exposant 1,45 et les 150 px du dosage, le décor tiré au hasard,
pas de ↺ dans le parcours (pour que le score compte), 7 coups au plus par trou.

**5.46, rectangles unis sur téléphone** (signalé à l'écran par l'utilisateur) : Chrome sur Android perdait des pans du calque de fond
(des milliers de petits ordres de dessin : touffes, taches, grain) ; ils apparaissaient en rectangles de couleur unie par-dessus les bordures.
Corrigé : touffes, taches et grains groupés en quelques `Path2D`, et calques fixes créés avec `willReadFrequently` (dessinés par le processeur).
Règle pour la suite : **dans un calque fixe, grouper les petits motifs répétés en un seul tracé par couleur**.

## Classement de la semaine (5.47)

Demandé par l'utilisateur : le meilleur de chaque trou avec pseudo et score, remis à zéro chaque semaine.
- Local : `minigolf-semaine` = `{ s: lundi, p: 'jardin', t: [meilleur de chaque trou, 0 = pas joué], tot: meilleur parcours complet (0 = pas fini) }`.
  Tout trou joué compte (parcours ou entraînement) ; « balle ramassée » compte 7.
- Registre (`commun.js`, `Registre.scores`) : score `r:golf` = `{ v: tot, d: { s, p, t } }`, publié seulement s'il est de la semaine (`lundiCourant()`, commun).
  Parcours fini : publication immédiate puis relecture ; trou amélioré : publication groupée (au plus toutes les 2 min).
- Page : carte « 🏆 Classement de la semaine » (parcours, puis « Le meilleur de chaque trou » dépliable) ; fenêtre de fin d'un trou : meilleur de la semaine.
  Fiche d'une autre semaine ou d'un autre parcours ignorée ; ma ligne vient de mon record local (plus frais que le registre) ; fiche non publiée : message.
- Rien côté serveur : la remise à zéro vient du lundi écrit dans chaque score.

## Parties entre amis (5.48)

Choix de l'utilisateur (12 décembre 2026) : **tout le monde joue le même trou en même temps**, chacun sa balle ; **pas de collision entre balles** pour l'instant.
- Salon en étoile comme les autres jeux (code réseau repris de la course du Mahjong) : préfixe `mg`, sauvegarde `minigolf-sauvegarde` (dans `SALONS_JEUX`),
  reprise après rechargement (ma balle reprend sa position et ses coups depuis l'état du salon), l'hôte parti est remplacé par un joueur.
- État du salon (`pub`) : `{ ordre, phase: attente | jeu | fin, partieId, choix: tout | aller | retour, trous: [indices], k: trou en cours (rang),
  j: { pseudo: { s: [score par rang], c: coups du trou en cours, x, y: balle à l'arrêt, f: trou fini, ok: scores vus } }, bilan: scores du trou affichés }`.
- **Chaque téléphone calcule le tir de sa balle** et l'envoie (`TIR` : départ et vitesse) ; l'hôte le relaie, les autres le **rejouent à l'identique**
  (moteur sans hasard) et voient la balle rouler. À l'arrêt : `POS` ; dans le trou : `FINI`. Rien n'est vérifié (entre amis) ; avec des pièges qui touchent
  les autres balles, il faudra que l'hôte calcule les tirs.
- **5.49, demandé par l'utilisateur** (« comme ça on voit les autres en galère ») : quand ma balle est au trou, pas de fenêtre de score :
  un bandeau en haut (« ⛳ En 3 coups · on regarde les autres… ») et la caméra passe en vue d'ensemble. Quand **tous les présents** ont fini
  (`pub.bilan`), la fenêtre des scores du trou s'ouvre chez tous (score du trou, écart, total) ; chacun touche **OK** (`OK`, `j.ok`),
  et l'on passe au trou suivant quand tous les présents l'ont fait (un absent n'est ni attendu pour finir ni pour dire OK : il marque 7).
  « Ne plus attendre » (bandeau, joueur qui a fini) : ceux qui jouent encore marquent 7, leur tir est bloqué, et l'on passe aux scores.
  Arrivée en cours de partie : on commence au trou en cours, les trous manqués comptent 7.
- Écrans : salle d'attente (joueurs à leur couleur, choix 18 trous / 1 à 9 / 10 à 18, « Lancer la partie », comme au Mahjong n'importe qui peut lancer),
  pastilles des joueurs au-dessus du terrain (écart au par, ✓ trou fini), balles des autres à leur couleur avec leur nom, fenêtre de fin de trou avec l'état
  des autres, résultats (classement, ma carte de score, « Nouvelle partie »). Les trous joués comptent pour le classement de la semaine et les records.
- Mode simple : le mini-golf est aussi dans « Jouer avec mes amis » (`JEUX_SANS_AMIS` vidé).
- Essai : deux contextes Playwright, serveur PeerJS local (`peer` de npm, écoute en IPv4 sur 127.0.0.1:9000, clé `testcle`), `desdale-serveur` posé dans les pages.

**Choix pris par Claude, à confirmer** : « Ne plus attendre » ouvert à tous ceux qui ont fini, n'importe qui lance la partie,
trou manqué = 7, les trois choix de parcours.

## Pièges et interactions (5.50)

Choix de l'utilisateur (12 décembre 2026) : **seulement entre amis**, **au choix au lancement** (« Partie classique » / « Avec pièges »).
Bonus obtenus des trois façons proposées : **au par ou mieux**, **caisses ? du parcours** (2 par trou, `MGP.caisses`, la première balle qui passe dessus),
**un pour chacun au début de chaque trou** ; 3 en réserve au plus. Tout ce qui a été proposé est fait :
- **Obstacles** posés au doigt sur le trou en cours (la caméra passe en vue d'ensemble pour viser l'endroit), qui durent le trou ; celui qui pose ne les subit pas
  (chaque balle a son terrain, `MGP.avecObstacles(trou, obst, proprio)`) : 🟤 boue (sol `boue` : 650 + 1,8 v), 🧊 plaque de glace, 🧱 muret
  (en travers de la ligne vers le trou), ⛰️ taupinière (bosse). Placement refusé trop près du trou, du départ, d'une balle, d'un autre piège, d'une bordure, dans l'eau.
- **Maléfices** sur un adversaire qui n'a pas fini, pour son prochain tir (tout le trou depuis 5.53) : 💨 vent (force de 85 dans une direction au hasard, girouette près de sa balle),
  🌫️ brouillard (visée sans flèche), 🪨 balle de plomb (tir × 0,67).
- **Coups de pouce** (balle arrêtée) : 🕳️ gros trou (rayon × 1,8, tombe jusqu'à 360), 🧲 aimant (attirée à moins de 70 unités), ↩️ retour arrière (dernier tir annulé).
- **Les balles se cognent** (`MG.simulerPlusieurs`, choc presque élastique 0,92) : une balle poussée dans le trou y est (score = ses coups, 1 au moins),
  poussée dans l'eau elle revient à sa place sans pénalité.
- **L'hôte calcule chaque tir** (`tirPieges`) avec toutes les balles arrêtées et les pièges, et envoie `TRACE` (tracés arrondis au dixième des balles qui ont bougé) ;
  chaque téléphone anime, puis reprend de l'état du salon sa balle, ses coups et la fin de son trou (`syncPiege`) : pas de `POS`/`FINI` avec les pièges.
  Une balle en vol (`j.vol`) ne peut ni tirer ni être percutée. Tir sans réponse en 6 s : on peut rejouer.
- État en plus : `pub.pieges`, `obst` (`{ id, t, p, x, y }`), `caisses`, `annonces` (6 dernières, `pour` = un seul joueur) ; `j.inv`, `j.eff`, `j.prec`, `j.vol`.
- **5.51** (retours de l'utilisateur) : la balle revenait un instant à son départ en fin de tir (l'hôte ne publiait l'état qu'après l'animation) → état publié
  avec le tracé. « Pas compris comment poser les pièges » → on **fait glisser** un piège de sa pastille jusqu'au parcours (ou fiche → « 📍 Le poser » puis glisser),
  aperçu 46 px au-dessus du doigt, cercle vert / rouge et raison dans le bandeau, zones interdites en rouge (trou, départ, balles) ; bulle d'aide la 1re fois (`minigolf-aide-bonus`).
- **5.52** (retours de l'utilisateur) : « utiliser ne marche pas » → le toucher sur la fiche du bonus remontait au terrain, qui refermait la fiche avant le clic
  (`@pointerdown.stop` sur la fiche, les effets, le bandeau ; **tester avec de vrais touchers**, pas en appelant les méthodes). Gros trou (trou agrandi cerclé d'or),
  aimant (ondes bleues, champ de 70), balle de plomb (🪨 près de la balle) dessinés pendant ma visée. « Les caisses disparaissent avant que la balle passe » →
  caisse gardée avec `pris: { tir, i, p }` et cachée quand l'animation du tir atteint l'image `i` (éclat, son « or ») ; annonces avec un délai `d` (caisse, choc, trou).
- **5.53, choix de l'utilisateur** : **préparation au début de chaque trou** (`pub.prepa`) : vue d'ensemble, on pose ses pièges (**glissé seulement**, plus de bouton
  « Le poser ») et on utilise ses bonus, puis chacun touche **« Prêt »** (`PRET`, `j.pret`) ; le trou commence quand tous les présents sont prêts (absent non attendu).
  Pas de tir pendant la préparation, pas de bonus pendant le jeu (ceux gagnés en jouant servent au trou suivant). **Coups de pouce et maléfices durent tout le trou**
  (plus seulement le prochain tir). **Retour arrière retiré du tirage** (sans objet avant d'avoir joué ; le code reste).
- Écran : réserve de 3 ronds en bas à gauche, fiche du bonus touché (poser / viser quelqu'un / utiliser), mes effets en attente en haut à droite,
  effets de chacun dans les pastilles, annonces en bulle (« 💥 Alice a cogné la balle de Bob », « 💨 Alice envoie à Bob : coup de vent »).

**Choix pris par Claude, à confirmer** : la liste des bonus et leurs chances (`MGP.TIRAGE`), leurs forces, 3 en réserve, les règles de placement,
qu'une balle poussée dans le trou compte comme réussie, qu'on puisse piéger après avoir fini son trou.

## Finitions et obstacles qui bougent (5.54)

Demandé par l'utilisateur : finitions (sons, défis du compagnon), obstacles qui bougent dans le parcours actuel, bord de la glace moins franc.
- **Obstacles qui bougent** (`MG.etatMobile`, `segmentsMobiles`, `chocsMobiles`) : moulin à pales (moyeu fixe), barrière qui s'ouvre et se ferme (feu vert / orange / rouge),
  bloc qui coulisse sur un rail. **Horloge commune** `MG.horloge()` = secondes dans l'heure en cours ; un tir part à l'instant `tm` (envoyé avec `TIR`, et `tm` du `TRACE`),
  obstacles à `tm + t` pendant la simulation ; la balle prend la vitesse de la pièce touchée. Les autres téléphones rejouent le tir au même `tm` et avancent son
  animation du retard de réception (`retard()`, au plus 0,6 s). Périodes qui divisent 3 600 s.
- Placés (objets `moulin`, `porte`, `navette` du plan) : 10 Le serpent (moulin à la place de la bosse), 12 Le tunnel (barrière), 13 Les deux rampes (bloc entre les rampes),
  15 Le labyrinthe (moulin à la place du poteau), 17 Le grand détour (barrière), 18 La grande finale (moulin à la place du ressort). Tous jouables dans leur par (le solveur essaie
  4 instants de tir sur ces trous ; le test complet est donc plus long, ~8 min).
- **Sons** : caisse = `or`, piège posé = `carte`. **5.66** : vrais sons fournis par l'utilisateur (`sons/golf-*.mp3`, sources dans `sons/LICENCES.txt`), déclarés par la page
  avec `Sons.ajouter` : `golfTir` (putter, volume selon la force), `golfMur` (rebond, remplace `choc`), `golfTrou` (trou et entrée de tuyau), `golfPlouf`, `golfSable` (sable, boue),
  `golfBille` (balles qui se cognent, remplace `tuile`), `golfRessort` (champignon, tremplin). Les fonctions `Sons.golf*` de la page restent en secours. Fin du parcours seul : pas d'air de défaite (`Etoiles.defaiteMuette`).
- **Défis du compagnon** (`compagnon-commun.js`, champ `depuis` : dans le tirage à partir du lundi 14 décembre 2026) : finir les 18 trous (facile),
  une partie entre amis (moyen), les 18 trous au par ou mieux (difficile). Événement `Mini-golf` avec `i.trous`.
- **Glace** : givre doux qui déborde sur le gazon (trois halos blancs, éclats semés le long du bord), coins arrondis, plus de trait bleu.

**5.55** (demandé par l'utilisateur) : avec une réserve pleine (3), la balle passe sur une caisse sans la prendre ; la caisse reste (places libres comptées dans l'ordre du passage).

**5.56** (demandé par l'utilisateur) : plaque de glace trop petite pour avoir un effet ; rayon 28 → 46. Mesure au trou 1, plaque à mi-chemin, tir qui s'arrête à 212 sur l'herbe : 261 avant, 300 environ après.

## Deuxième parcours : la plage (5.57)

Choix de l'utilisateur (12 décembre 2026) : **ambiance plage**, **parcours choisi au lancement** (seul comme entre amis), records et classement séparés.
- `MGT.LISTE` (`{ id, nom, ico, texte, trous }`) : `jardin` (`MGT.PARCOURS`, ids `p01…`) et `plage` (`MGT.PLAGE`, ids `b01…`, `theme: 'plage'`) ; `MGT.parcours(id)` ;
  `MGT.trou(h)` prend l'objet du trou (ou un rang dans le jardin, ancien usage).
- Page : `PARC` (choix gardé dans `minigolf-parcours`) et `PARCOURS` = ses trous ; `choisirParcours(id)` change tout (`PAR_TOTAL`, `CHOIX_TROUS`, sauvegarde, semaine).
  Clés par parcours (rien en plus pour le jardin, compatibles avec l'existant) : `minigolf-solo[-plage]`, `minigolf-semaine[-plage]`, record `total[-plage]`
  dans `minigolf-records` (records des trous par id), score du registre `r:golf[-plage]` (`commun.js`).
- Entre amis : la salle d'attente a son choix de parcours ; `LANCER` porte `parc`, l'hôte le pose dans `pub.parc` ; chacun l'applique (`appliquerPub`, sauf en attente).
- Dessin : `trou.theme` → `appliquerTheme` (`MGD`, couleurs de `THEMES` sur celles du jardin, à la création de la vue). Plage : sable autour (rides au lieu des touffes),
  gazon menthe, bois flotté, eau turquoise ; décor `decorPlage` (palmier et parasol au-dessus de la balle ; flaque, coquillages, étoile de mer, oyats, rocher dessous,
  liste `SOUS`) ; tunnel = dune, bloc = château de sable.
- **Les 18 trous** (par 52, le jardin fait 49) : 1 Le ponton · 2 La crique · 3 Les dunes · 4 Les bunkers · 5 La vague (pente vers la mer) · 6 Les rochers · 7 Le château de sable ·
  8 Marée haute · 9 La grotte (tunnel) · 10 La jetée (moulin) · 11 Le phare (ressorts) · 12 L'écluse (deux barrières) · 13 Les dunes mouvantes · 14 L'île au trésor · 15 Le bac (bloc qui coulisse) ·
  16 Le grand large · 17 Le chenal · 18 La tempête. Solveur : `node minigolf/minigolf-parcours-test.js 0 plage` (tous dans leur par).
- Aperçu des 18 trous d'un coup pour vérifier le dessin : une page qui appelle `MGD.creer` sur chaque trou (hors dépôt, méthode dans `commun.md` si besoin).

**Choix pris par Claude, à confirmer** : les 18 trous de la plage et leurs par, le décor, le parcours retenu pour la partie = celui de qui lance.

## Correctif 5.59 : balle qui rampe
- Signalé en solo après un choc contre le moulin (trou 10 de la plage, « La jetée ») : balle arrêtée au flanc d'une bosse, plaquée contre le mur.
  La force de la bosse dépassait le frottement, donc la balle n'était jamais « immobile » : elle rampait d'un pixel et le tir durait 40 s (`DUREE_MAX`), sans pouvoir rejouer.
- Moteur (`simuler` et `simulerPlusieurs`) : moins de `RAMPE_D` (2) unités parcourues en `RAMPE_T` (0,75 s) = balle arrêtée. Chaque trou toujours jouable dans son par.

## Éditeur de trous, étape 1 (5.61)

Choix de l'utilisateur (13 décembre 2026) : **ouvert à tout le monde** ; un trou fini est **gardé sur l'appareil, avec un texte à copier**
(à coller chez un ami, ou à envoyer pour l'ajouter à un parcours du jeu) ; **surtout sur ordinateur** ; étape 1 = **base jouable**
(pièces, départ, trou, nom, par, puis essai en jouant), les objets à l'étape 2.
- Page `minigolf/editeur.html` (lien « ✏️ Éditeur de trous » en bas de l'onglet Partie, carte `bloc-options` : repliée en mode simple).
  Trois colonnes sur ordinateur (≥ 900 px) : mes trous · plan · fiche, aperçu, actions ; empilées sur téléphone.
- **Plan** en SVG, en tuiles (`viewBox` passé par `v-bind` objet : un `:viewBox` écrit dans la page serait mis en minuscules par le navigateur).
  Outils : carré, virage, coin coupé, diagonale (touches 1 à 4), ↻ tourner (R), gomme (E, ou clic droit), départ (D), trou (T), ↶ annuler (Ctrl+Z, 60 pas).
  Clic = poser ; clic sur la même sorte de pièce = la tourner ; glisser = peindre ; départ et trou se font glisser avec n'importe quel outil (au vingtième de tuile).
  **+ / −** sur chaque côté : rangée ou colonne ajoutée ou retirée (en haut et à gauche, départ, trou et objets se décalent). 5 × 12 tuiles au plus ;
  au-delà de 3 colonnes, avis « plus petit sur téléphone ».
- Fiche : nom, par (1 à 9), ambiance (jardin, plage : champ `theme`), bordures (bois, pierre). **Aperçu** dessiné par `MGD` (le vrai rendu, mis à jour à chaque retouche).
- **Soucis** (bloquent l'essai et la copie) : aucune pièce, départ ou trou hors du parcours (cercle de la balle / du trou + 2 unités, par `prep.dedans`), départ à moins de 0,6 tuile du trou, sans nom.
  Avis seulement : pièces qui ne se touchent pas par un côté, plus de 3 colonnes.
- **Objets** (sable, eau, pentes, moulins…) : gardés et dessinés en gros traits sur le plan quand le trou vient du jeu (« Partir d'un trou du jeu… ») ou d'un texte collé ; modifiables depuis 5.86 (plus bas).
- Stockage : `minigolf-editeur` = `{ trous: [trou au format du jeu + maj], courant }` ; `minigolf-editeur-essai` = le trou à essayer. Ids `e` + base 36.
  Piège évité : la grille (`g`) n'est réécrite dans le plan que du trou qu'elle montre (`_gDe`), sinon changer de trou recopiait l'ancien plan dans le nouveau.
- **Texte** (`texteTrou`) : au format de `minigolf-trous.js` (`bord` et `theme` omis s'ils valent bois / jardin). **Coller un trou** : relu sans `eval` (`lireTexte` : guillemets simples
  ou doubles, clés nues, virgules en trop, commentaires `//`), un trou ou une liste ; `nettoyer` vérifie plan, pièces, taille, départ et trou.
- **Essai** : `minigolf/?essai` (mode `essai` de la page du jeu) joue `minigolf-editeur-essai` (`MGT.compiler` direct) : ↺, aucun record, classement, étoile ni défi ;
  « Arrêter » et la fenêtre de fin ramènent à l'éditeur. `MGT` expose `FORMES` et `tourne` pour le dessin des pièces.

- **5.62** (demandé par l'utilisateur : tourner avant de poser n'est pas pratique) : une **pièce posée se tourne** avec l'outil ↻ (clic dessus, cadre orange au survol),
  la touche R ou la molette au-dessus d'elle avec n'importe quel outil (`tournerCase`, un cran = un quart de tour, molette vers le haut = sens inverse) ;
  la palette tourne en cliquant de nouveau sur la pièce déjà choisie (R sur une case vide le fait aussi).

- **5.63, nouvelles pièces** (demandé par l'utilisateur : entonnoir, sablier, saut, tuyau étroit à bords droits, et d'autres) ; liste `MGT.PIECES` (ordre de la palette,
  touches 1 à 9 et 0, `rot` = rotations distinctes) et formes dans `FORMES`. Passage étroit commun : 0,36 tuile au milieu (de 0,32 à 0,68), pour que les pièces s'emboîtent.
  `e` entonnoir (large au sud, étroit au nord) · `s` sablier (2 sens) · `g` goulot à bords droits (épaulement plat, entrée difficile) · `c` couloir étroit (2 sens) ·
  `k` couloir coudé (comme `v0`) · `j` **tremplin** · `a` **accélérateur**.
  - Tremplin (`j0` = vers le nord) : rampe à monter (`pente` 200 vers l'entrée, `saut: true`), **pas de bordure sur la lèvre** (`surLevre`), `trou.sauts` = lèvres
    (`{ a, b, n }`). Moteur (`decollage`, dans `simuler` et `simulerPlusieurs`) : la balle qui passe la lèvre à plus de `V_SAUT` (160) vers l'avant s'envole
    `0,2 + v / 1500` s : ni frein, ni relief, ni mur, ni trou, ni eau, ni choc entre balles ; à l'atterrissage, vitesse × 0,8, événement `mur` (`atterrit`), puis hors / eau vérifiés.
    Trop lente, elle tombe dans le vide (hors du parcours, coup de pénalité). Événement `saut` (`i`, `fin`) ; `MG.hauteurA(evts, f)` donne la hauteur pour le dessin
    (balle plus haute et plus grosse, ombre au sol qui s'éloigne ; aussi pour les balles des autres). Pas de décor sur les 4 tuiles devant un tremplin.
    Mesure (une colonne, trou vide d'une tuile) : sous 50 % de puissance la balle redescend la rampe, 60 % tombe dans le vide, 70 à 90 % passent, 100 % peut sauter trop loin.
  - Accélérateur (`a0` = pousse vers le nord) : tapis `pente` de 760 (`boost: true`) sur le milieu de la tuile, dessiné sombre à chevrons jaunes.
  - Éditeur : pièces colorées (tremplin en bois, accélérateur sombre) avec une flèche, lèvre en pointillés orange ; le contrôle « pièces qui se touchent » compte le saut (jusqu'à 4 tuiles).

- **5.64** (demandé par l'utilisateur : « go pour toutes tes idées » et des jointures plus naturelles) :
  - **Bordures continues** (`compiler`) : on garde exactement les morceaux du bord des sols qui ne touchent pas un autre sol (chaque côté coupé aux sommets
    et croisements des autres pièces), on les enchaîne en lignes (fermées le plus souvent), et l'on décale chaque ligne de `EP / 2` vers l'extérieur avec des
    **angles en onglet** (borné pour les angles aigus). Avant, des morceaux de 8 unités décalés chacun de son côté : bosses et recouvrements aux coins
    (une bordure dépassait dans l'autre). Les murs se rejoignent bout à bout : le dessin (`chainer`) en fait des traits continus. Chaque trou reste jouable dans son par.
  - `u` **entrée de tuyau** et `o` **sortie** (sens de la flèche) : la n-ième entrée (sens de lecture) va à la n-ième sortie ; l'éditeur bloque si leur nombre diffère.
    Moteur : balle à moins de 12 du centre de l'entrée → cachée `DUREE_TUYAU` (0,55 s), ressort 18 plus loin que le centre de la sortie, à max(v × 0,85, 220) ;
    événement `tuyau` (`i`, `fin`), `MG.cacheA(evts, f)` pour la cacher (et pas de traînée) ; un léger creux attire vers l'entrée. Anneaux de même couleur pour une paire.
  - `r` **tapis roulant** : `pente` de 300 sur toute la tuile (`tapis`), lattes qui défilent dessinées à chaque image (`tapisLattes`).
  - `l` **volcan** : `bosse` de rayon 0,47 tuile et de force 420 (`volcan`), couronne de pierres au sommet : y mettre le trou.
  - `p` **pont-levis** (`p0` = pont nord-sud) : eau de chaque côté (0 à 0,32 et 0,68 à 1), mobile `pont` (période 6 s, levé 22 % du temps, mêmes transitions que la barrière) ;
    balle sur le tablier levé (`leve` > 0,5) = à l'eau (`surPontLeve`, horloge commune). Dessin : l'eau apparaît sous le tablier, qui pivote sur ses charnières (côté sud).
  - **Ravin** : les cases vides juste devant un tremplin (jusqu'à la première pièce) sont dessinées en ravin rocheux (`trou.ravins`).

**Choix pris par Claude, à confirmer** : limites 5 × 12, règles des soucis, trou de départ (une allée droite par 2), carte repliée en mode simple.

- **5.86, objets modifiables** (demandé par l'utilisateur : retoucher les trous du jeu, « gérer le sable, l'eau, etc. ») :
  - Seconde rangée de la palette « Objets » : 👆 choisir (V), puis les 14 objets du format (`OBJETS`, `objetDefaut`). Clic = objet de taille par défaut ;
    glisser en le posant = sa taille (ovale, rayon) ou son autre bout (muret, barrière, course de la navette) ; l'outil passe ensuite à 👆, objet choisi.
  - 👆 : clic = le plus petit objet sous le point (`toucheObjet`, un poteau dans le sable se choisit), glisser = le déplacer ; poignées (`poignees`) :
    rayon, rayons d'un ovale, coins d'un rectangle (le coin opposé reste fixe), sommets d'un polygone, bouts d'un muret, d'une barrière, d'une navette.
    Positions au vingtième de tuile, Maj = au centième. Flèches : un cran (Maj : 0,01), Suppr : retirer, Ctrl+D : dupliquer, Échap, clic droit sur un objet : le retirer.
  - Réglages (en haut de la colonne de droite) : sable / glace / eau et ovale / rectangle (un polygone devient le rectangle qui l'entoure), sens et force d'une pente,
    bosse / creux et force, poteau / champignon, matière d'un muret, pales, tour et sens d'un moulin, cycle et part ouverte d'une barrière, bloc et aller-retour d'une navette.
  - **Trou repris du jeu** : `idJeu` gardé (affiché dans la liste) ; l'aperçu, l'essai et le texte utilisent cet identifiant : même décor (tiré de l'id), et le texte
    remplace tel quel le trou dans `minigolf-trous.js`. Un texte collé dont l'id est celui d'un trou du jeu le reprend aussi ; « Dupliquer » le retire.
  - Publication pour tout le monde : 5.88 (plus bas).

- **5.87** : « Arrêter » pendant l'essai ramène à l'éditeur (la page expose `solo`, lu par `fiche-jeu.js`).

## Parcours en ligne (5.88)

Choix de l'utilisateur (13 décembre 2026) : **parcours enregistrés sur le serveur**, modifier l'existant et **créer de nouveaux parcours** (comme jardin et plage) ;
d'abord **réservé à l'admin**, à terme **tout le monde pourra proposer** un trou ou un parcours. Admin reconnu par **activation unique** (mot de passe admin
retapé une fois, le serveur en garde l'empreinte) ; **un trou modifié perd ses records** (les autres les gardent) ; **une ambiance par parcours** ; **1 à 18 trous**.
- Serveur : Worker `desdale-registre`, tables `golf_sets` (un parcours par ligne, `rev`, `statut` publie / retire, plus tard propose), `golf_historique` (30 versions),
  `reglages` (`admin`). API dans `serveur-registre/LISEZMOI.md`. Pas de contrôle de groupe : les parcours sont communs à tous les codes d'accès.
- `minigolf/minigolf-en-ligne.js` (`MGL`, chargé après `minigolf-trous.js` par le jeu et l'éditeur) : applique la copie `minigolf-sets` dès le chargement,
  puis `MGL.lire()` relit le serveur. Liste : parcours du code (`MGT.CODE`), remplacés par leur version en ligne s'il y en a une, puis les nouveaux ;
  `MGT.definir(l)` remplace `MGT.LISTE` sur place (la page la garde par référence) et oublie les trous compilés. Format d'un parcours :
  `{ id, nom, ico, texte, theme, trous: [trous sans theme] }` (l'ambiance du parcours passe à chaque trou).
- **Signatures** (`MGL.sig` : par, départ, trou, plan, objets, bordures ; pas le nom ni l'ambiance) : `minigolf-sigs` retient celle de chaque trou et de chaque
  parcours ; à l'ouverture (`verifierSignatures`), un trou dont la signature a changé perd son record, un parcours son record total.
  Semaine : `minigolf-semaine*.h` = signatures des trous (une semaine notée avant 5.88 est comparée aux trous du code) ; un trou changé repart de zéro et le
  total aussi ; publié dans la fiche (`d.h`) ; le classement ne compare que les trous de même signature (le total seulement si tous le sont).
  `commun.js` publie toutes les clés `minigolf-semaine(-<id>)` (scores `r:golf-<id>`).
- Le jeu : parcours de 1 à 18 trous (choix entre amis : tout, et 1 à 9 / 10 à N au-delà de 9 ; carte de score sur 1 ou 2 rangées) ; liste rafraîchie à l'arrivée
  d'une nouvelle version, sauf en pleine partie (`_aRafraichir`, appliqué au retour sur l'onglet Partie).
- Entre amis : `pub.sg` = signature du parcours de l'hôte ; un joueur qui n'a pas la même (ou pas ce parcours) envoie `PARCOURS?`, l'hôte répond `PARCOURS`
  (le parcours entier), gardé pour la visite (`MGL.temporaire`).
- Éditeur : sélecteur en haut de la colonne de gauche : « Mes trous », les brouillons de parcours, « Retoucher un parcours du jeu » (copie en brouillon, trous
  avec leur `idJeu`), « Nouveau parcours… » (identifiant tiré du nom). Brouillon : icône, nom, présentation, ambiance, ordre des trous (↑ ↓), ajout d'un de mes trous,
  état par rapport à la version en ligne (`base` = version de départ ; alerte si plus récente en ligne). « Publier pour tout le monde » (vérifie que chaque trou
  se joue, confirme, `MGL.publier`), « Versions précédentes » (reprendre une version dans le brouillon), « Reprendre la version du jeu », « Revenir au parcours
  d'origine » (jardin, plage) ou « Retirer du jeu » (nouveaux), « Fermer ce brouillon ». Jeton admin : `desdale-admin-serveur`, hors sauvegarde ; « l'oublier ».
- Essai à mener par l'utilisateur à la première publication : activer l'admin (la toute première activation fixe le mot de passe reconnu par le serveur).

## Parcours refaits (5.65)

Demandé par l'utilisateur (13 décembre 2026) : retravailler les parcours avec les nouvelles pièces, **jardin bien différent de la plage, plage plus coriace** ;
records effacés sans souci (« on est toujours en phase d'élaboration »).
- **Jardin** (par 49, bordures en bois) : une pièce nouvelle par trou, sur un trou facile (entonnoir, sablier, accélérateur, goulot, pont-levis, couloir en trombone,
  tapis roulant, tuyau, volcan, tremplin), gardés : la cuvette, le labyrinthe, le grand détour (tapis à la place de la rampe) ; finale : accélérateur, pont-levis, tremplin, volcan.
- **Plage** (par 56, bordures de pierre presque partout) : couloirs d'une tuile, bras de mer, sable, tapis qui pousse vers l'eau, tuyau du port, deux ponts-levis décalés,
  saut sur une île d'une tuile, volcan du phare entre ressorts, chenal étroit ; finale : tuyau → tapis → tremplin au-dessus du ravin → volcan.
- Ponts-levis décalés dans le temps selon leur case (`dec`, 0 à 5 s, `etatMobile`).
- **Remise à zéro** : `GOLF_PARCOURS_V` (`commun.js`, 2) ; à l'ouverture du mini-golf, une version différente dans `minigolf-parcours-v` efface `minigolf-records`,
  `minigolf-semaine[-plage]`, `minigolf-solo[-plage]` ; la semaine et le score du registre portent `g` (version) : un score sans la bonne version est ignoré.
- Solveur : chaque trou dans son par (jardin et plage).

**Choix pris par Claude, à confirmer** : les 36 trous et leurs par.

## Jardin refait en profondeur (5.69)

Demandé par l'utilisateur : « ça manque d'originalité », reprendre le jardin en profondeur, exploiter les blocs, **mesurer l'originalité**, trajets non triviaux.
- **Mesure** : `node minigolf/minigolf-originalite.js [jardin|plage]` : par trou, vue directe (ligne droite sans mur ni eau du départ au trou), virages du chemin à pied
  (> 35°), détour (chemin à pied / vol d'oiseau), part des tirs (120 directions × 17 forces) qui font un trou en un, part qui finit à l'eau ou hors du parcours,
  mécanismes ; pour le parcours : trous à vue directe, trous sans virage, moyennes, mécanismes différents, trous qui se ressemblent (même forme ou mêmes mécanismes).
  Avant / après : vue directe 7 → **0** sur 18 ; trous sans virage 7 → **1** ; virages moyens 1,5 → **2,3** ; trou en un 0,9 % → **0,2 %** des tirs ; aucun trou semblable.
- **Les 18 trous** (par 55), un concept chacun : 1 Le premier pas (L) · 2 Le sablier géant (entonnoir, couloir, entonnoir) · 3 La diagonale (couloir en biais, poteau au milieu : bandes à 45°) ·
  4 Le raccourci (pont-levis entre départ et trou, ou le tour en U) · 5 La toupie (arène ronde, moulin au centre) · 6 Le serpent (couloirs étroits en S) ·
  7 Le contre-courant (trois couloirs : tapis contraire au milieu, sable ou bosse sur les côtés) · 8 Les quilles (champ de poteaux) · 9 Le volcan (trou au sommet, muret devant, ressorts) ·
  10 Le tuyau malin (bande dans une poche à tuyau qui ressort près du trou, ou le long tour) · 11 Le tourbillon (anneau de tapis, trou au centre derrière trois murets, entrée par le haut) ·
  12 Le gué (tremplin au-dessus d'un ravin, ou le tour par le pont-levis) · 13 Le flipper (accélérateur, ressorts, trou dans une poche) ·
  14 Les deux tuyaux (l'un ressort près du trou, l'autre ramène au départ ; anneaux de couleur) · 15 Le labyrinthe (gardé) · 16 Le grand saut (accélérateur, tremplin, deux tuiles de vide, sable à l'arrivée) ·
  17 Le grand détour (gardé) · 18 La grande finale (virage arrondi → tremplin → pont-levis → couloir étroit → volcan).
- Remise à zéro : `GOLF_PARCOURS_V` = 3. Chaque trou jouable dans son par (solveur).

**Choix pris par Claude, à confirmer** : les 18 trous et leurs par.

## Plage refaite en profondeur (5.70)

Demandé par l'utilisateur (« c'est la bonne approche, tu peux faire la plage ») ; retouches à venir de sa part depuis l'éditeur.
- Mesure avant / après : vue directe 5 → **0** ; trous sans virage 5 → **0** ; virages moyens 1,3 → **3,2** ; trous semblables 0 → 0.
  Plage contre jardin : par 62 contre 55, risque (tirs finissant à l'eau ou hors du parcours) **9,6 %** contre 3,5 % en moyenne, virages 3,2 contre 2,3.
- **Les 18 trous** : 1 Le ponton (couloir étroit, coude sur une plateforme) · 2 La lagune (deux bras d'eau en quinconce) · 3 Les dunes jumelles (deux volcans de part et d'autre d'un trou de rocher) ·
  4 Le courant (tapis vers l'eau, rocher devant le trou) · 5 Le château (douves de chaque côté, ressorts) · 6 La grotte marine (couloir sous la butte, flaque dans la descente) ·
  7 Le récif (châteaux de sable et flaques en désordre) · 8 Le bac (navette dans le passage étroit, eau devant le trou) · 9 Le tapis à bagages (U de tapis, flaques aux coins) ·
  10 Le port (tuyau qui ressort sur un quai entre deux flaques) · 11 L'anse (tremplin de côté, arrivée sur une tuile) · 12 La jetée (couloir, moulin, bosse) ·
  13 Le phare (barrière dans le couloir, volcan) · 14 Les écluses (deux ponts-levis décalés) · 15 Le grand large (tapis, flaques, château devant le départ) ·
  16 Le serpent de mer (couloirs coudés et pont-levis) · 17 L'île au trésor (saut sur une île de sable au milieu de l'eau) · 18 La tempête (tuyau, tapis, tremplin, pont-levis, couloir, volcan).
- `EAU_SAUF(x0, y0, x1, y1, île)` : de l'eau partout sauf une île (quatre rectangles).
- Solveur et mesure : le ravin devant un tremplin compte comme passable dans la carte des distances (sinon l'autre rive semblait injoignable et le solveur échouait à l'anse).
- Remise à zéro : `GOLF_PARCOURS_V` = 4. Chaque trou jouable dans son par.

**Choix pris par Claude, à confirmer** : les 18 trous (par revus par l'utilisateur en 5.83).

## Retouches des pièges (5.72, demandées par l'utilisateur)

- **Déplacer ses pièges** pendant la préparation, tant qu'on n'a pas touché « Prêt » : on attrape un de ses obstacles au doigt (`appui` : à moins de son rayon + 14),
  même aperçu que pour la pose (`pose.deplace` = id) ; message `DEPLACER` (`{ k, id, x, y }`), vérifié par l'hôte (sa partie, préparation, pas encore prêt, `placeLibre` sans l'obstacle lui-même).
  Clé du terrain de l'hôte (`prepsHote`) faite des positions des obstacles.
- **Un muret ne ferme jamais le passage** (`MGP.passages`) : grille de 8 unités, place pour la balle entre les murs (eau exclue, ravins des tremplins passables, tuyaux
  et obstacles mobiles ignorés) ; le muret est refusé (« Il fermerait le passage vers le trou ») si le départ ou une balle encore en jeu, joignable avant, ne l'est plus après.
  Cache par trou et positions ; ~12 ms par essai sur un long trou. Test : couloir étroit refusé, allée large acceptée.
- **Vent** : force 85 → 170.
- **Caisse ramassée** : son `golfCaisse` = `sons/golf-ding.mp3` (petit « ding » de cloche synthétisé, libre de droits), au lieu de `or`.

## Correctif du trou 8 de la plage (5.80)

- Signalé par l'utilisateur : « Le bac » impossible, le bloc empêchait le passage. La navette allait et venait **dans le sens** du couloir étroit (`c0`),
  36 unités de large dans 43 : elle le fermait toujours. Le solveur passait quand même (tir à travers la navette en mouvement), à ne pas croire seul :
  **un obstacle qui bouge doit laisser le passage ouvert une partie de sa période** (vérifier en tirant depuis le départ).
- Tuile pleine au milieu, chenal d'une largeur de couloir entre quatre châteaux de sable (`bloc`), et le bac **traverse de côté** une bande de 0,2 tuile :
  le chenal s'ouvre quand il est rangé à gauche ou à droite, deux fois par période.

## Balle à l'arrêt poussée par un obstacle qui bouge (5.81)

- Signalé par l'utilisateur : le moulin ne poussait plus une balle une fois le tir déclaré fini (la pale passait à travers).
- `MG.porteeMobiles(mobiles, x, y, R)` : plus longue période des obstacles qui peuvent toucher la balle à cet endroit (moulin : disque des pales ;
  barrière : son segment ; navette : tout son trajet). Tant que la balle est à portée, l'arrêt (immobile ou « rampe ») n'est permis qu'après
  **une période + 0,5 s sans bouger** : la pièce a eu le temps de passer et de la pousser. Même règle dans `simulerPlusieurs`
  (une balle arrêtée à portée est simulée dès le début ; un choc avec un obstacle compte comme `bouge`).
- Mesure au moulin de la jetée (plage 12) : 162 balles posées sous les pales, toutes poussées ; tir prolongé de 3 s environ.

**5.82** (demandé par l'utilisateur : éviter ce délai, ou l'indiquer sans dénaturer le jeu) : `simuler` note `attente` (`m` : type de l'obstacle)
quand la balle s'arrête à portée et `reprise` quand la pièce la pousse ; même chose dans `simulerPlusieurs`. Page, **sans pièges** : à `attente`, la phase
repasse à `visee` pendant que le tracé continue (anneau de la balle, bulle « ⏳ Rejoue, ou attends le moulin » une fois par page) ; tirer coupe le tracé
et repart de la balle immobile ; `reprise` annule une visée en cours. **Avec pièges** (l'hôte calcule tout, `j.vol` jusqu'à la fin du tracé) :
seulement la bulle « ⏳ Le moulin va pousser ta balle… ».

## Par de la plage, balle coincée, couleurs des scores (5.83)

- **Par donnés par l'utilisateur** (13 décembre 2026, après ses essais) : 1 → 2, 3 → 2, 4 → 2, 5 → 2, 8 → 4, 9 → 2, 10 → 2, 13 → 3, 15 → 3, 17 → 2, 18 → 4 (les autres inchangés).
  Ce sont ses choix : ne pas les changer sans lui.
- **Balle coincée par une pièce qui bouge** (signalé au bac) : elle entrait dans les recoins où le bac se rangeait, puis il l'écrasait contre le mur (tir de 40 s).
  Moteur : `degager` (`simuler` et `simulerPlusieurs`) : si la pièce qui vient de pousser la balle (`b.touche`) la plaque dans un mur, ou si la balle est dans
  le bloc d'une navette, elle passe à côté de la pièce, perpendiculairement à son mouvement (navette), à la barrière ou à la pale, du côté où elle est
  (l'autre côté si celui-là est bouché). Trou 8 : châteaux pleins de chaque côté du chenal, bac court (0,2 tuile) qui va d'un bord à l'autre :
  le passage s'ouvre d'un côté ou de l'autre. Mesure : 8 640 tirs et 900 balles posées autour du bac, aucune coincée.
- **Couleurs des scores** (demandé par l'utilisateur) : vert sous le par, noir au par, rouge au-dessus ; `classeEcart` rend `ec-sous` / `ec-egal` / `ec-dessus`
  (règles `#app .ec-*`), appliqué partout : total en haut, cartes de score (seul et entre amis), bilan d'un trou, pastilles des joueurs, classements,
  meilleur de chaque trou, records de l'entraînement, fenêtre de fin (fond vert, gris ou rouge pâle).

## Par du jardin, maximum de coups (5.84)

- **Par donnés par l'utilisateur** pour le jardin : 3 → 2, 4 → 3, 5 → 2, 7 → 2, 8 → 2, 10 → 2, 11 → 2, 12 → 2, 14 → 2 (les autres inchangés ; 18 reste par 5). Ses choix.
- **Maximum de coups** (demandé par l'utilisateur, le par 5 du 18 rendait 7 trop juste) : `maxCoups(h)` = 7 au moins, par + 3 sinon (8 au trou 18 du jardin) ;
  `maxTrou` (page) et `maxHote()` (hôte d'un salon) partout où valait 7 : balle ramassée, trou fini sans attendre, absents, arrivée en cours de partie.

## Forêt d'automne et montagne, nouveaux obstacles (5.89)

Demandé par l'utilisateur (14 décembre 2026) : **deux environnements de plus**, générés comme la refonte du jardin (originalité mesurée, **vraie difficulté originale**),
avec de **nouveaux types d'obstacles** si besoin. Choix de Claude, à confirmer : les ambiances (forêt d'automne, montagne), les 36 trous et leurs par, les quatre obstacles.
- **Obstacles nouveaux** (moteur, objets du plan, éditeur, dessin) :
  - `tourbillon` (`{ t, c, r, f, sens }`, zone `tourbillon` du moteur) : force **tournante** `f · sin(π d / r)`, nulle au centre et au bord, sens des aiguilles (1) ou inverse (−1) ;
    elle fait virer la balle et la rejette au-dehors (jamais d'orbite sans fin : test). Chaotique à dessein (à 0,6 tuile et 500 : une balle déviée de 30 à 150 unités).
    Dessin : cercle de vent et flèches (fond), feuilles ou flocons qui tournent (chaque image).
  - `clapet` (`{ t, a, b, dir }`) : **portillon à sens unique**, muret `pass: [nx, ny]` (normale tournée vers `dir`) ; `clapetOuvert` : ignoré si la balle est du côté
    d'où l'on passe ou va dans le sens permis, sinon il la renvoie. Ignoré par `ecrasee` et par `MGP.passages`. Dessin : planchettes et chevrons jaunes.
  - `congere` (`{ t, a, b }`, matière `neige` : rebond 0,12, glisse 0,6) : **mur mou**, la balle s'y arrête presque ; aussi en bordures de trou (`bord: 'neige'`,
    « Congère » dans l'éditeur ; le Worker du registre accepte `bord: 'neige'` depuis 5.89, redéployé). Choc : son du sable.
  - `elastique` (`{ t, a, b }`, matière `ressort`, 1,15) : **bande élastique** rouge et blanche entre deux piquets.
- **Ambiances** (`MGD.THEMES`, décors `decorTheme` dans `MGT`) : `automne` (litière de feuilles, gazon moussu, rondins, arbres roux, souches, citrouilles,
  champignons, fougères ; sable dessiné en **tas de feuilles**, bloc = **souche**, tunnel = butte moussue) ; `neige` (paillettes, **piste damée** à rainures,
  sapins enneigés, bonshommes de neige, traces, lacs gelés ; sable = **neige poudreuse**, bloc = **bloc de glace**, ravin = **crevasse** bleue, glace plus soutenue).
  Couleurs de thème ajoutées : `couronne`, `grainFonce`, `reliefClair`, `reliefOmbre`, `penteOmbre`, `ravin*`. Ordre de dessin des zones (5.89) : tapis, accélérateurs,
  tremplins, puis sable et glace, puis l'ombrage des reliefs (une bosse se voit aussi sous la glace), puis l'eau.
- **La forêt d'automne** (`AUTOMNE`, ids `a01…`, par 52) : 1 L'orée (tourbillon au coude) · 2 Le portillon (trou dans un enclos, on n'entre que par le haut) ·
  3 La vieille souche (tourbillon autour d'une souche) · 4 Les feuilles mortes (chicane de tas de feuilles) · 5 Le gué (pont-levis sur le ruisseau) ·
  6 La bande élastique (trou dans un coin, par la bande) · 7 Le terrier (deux terriers qui ressortent dans un tourbillon) · 8 Les tourbillons (trois, sens alternés, élastique devant le départ) ·
  9 La ronde des champignons (cercle de champignons ouvert au nord) · 10 Le moulin du ruisseau (le gué passe sous le moulin) · 11 Sens interdit (labyrinthe à portillons) ·
  12 Le tronc couché (saut au-dessus du ravin ou le long détour) · 13 Le chablis (rondins et élastique en travers) · 14 Le sous-bois (tronc creux, tourbillon) ·
  15 La rivière (courant vers l'eau à traverser) · 16 La fourmilière (volcan dans un tourbillon) · 17 La grande clairière (le court chemin est un portillon à l'envers, moulin) ·
  18 Le grand chêne (tourbillon, pont-levis, tremplin, portillon, volcan).
- **La montagne** (`NEIGE`, ids `n01…`, par 57, la plus coriace) : 1 La piste verte · 2 La patinoire · 3 Le slalom (montée, congères) · 4 Le téléski · 5 Le pont de glace
  (bande de glace étroite au-dessus de l'eau) · 6 Le blizzard · 7 Le lac gelé · 8 Les séracs · 9 Les bosses · 10 Le refuge (portillon) · 11 L'avalanche (navette) ·
  12 Le grand tremplin · 13 Le col (goulot, pentes vers l'eau) · 14 La piste de luge (tout en glace, bordures en congère) · 15 Les télécabines (tuyaux) ·
  16 Le glacier (volcan sur la glace) · 17 La grande descente (slalom de congères en descente) · 18 Le sommet (téléski, glace, tremplin, volcan, blizzard).
- **Mesures** (`minigolf-originalite.js`) : vue directe 0 / 18 pour les deux ; virages moyens 2,6 (forêt) et 2,9 (montagne) contre 2,3 (jardin) et 3,2 (plage) ;
  « en 1 » 0,1 % et 0,0 % ; risque (eau, hors) 5,1 % et 7,4 % (jardin 3,5 %, plage 9,6 %) ; mécanismes différents 18 et 21 ; aucun trou semblable.
  La difficulté de la montagne vient surtout de la glace (la balle file) et des congères (plus de bandes), pas seulement de l'eau.
- **Outils** : solveur et mesure acceptent `automne` et `neige` ; la carte des distances du solveur tient compte des murs (sauf bordures au bord d'un ravin) et des
  portillons (sens unique), celle de la mesure des portillons. Jardin et plage revérifiés avec ce solveur : chaque trou dans son par.
  Caisses des pièges : sur la glace si l'herbe ne suffit pas (2 par trou sur les quatre parcours, test).

## Pistes pour la suite

- Pièces encore possibles : plateau tournant, tuyaux de couleur choisie, pont-levis à réglages.
- Éditeur, étape 2 : poser et régler les objets (sable, glace, eau, pentes, bosses, poteaux, ressorts, murets, blocs, tunnels, moulins, barrières, navettes) ;
  vérifier le par avec le solveur ; peut-être des trous partagés en ligne.
- Autres parcours : même boîte de pièces, un thème dans `MGD.THEMES` et un décor dans `MGT` (forêt d'automne et montagne faites en 5.89).
