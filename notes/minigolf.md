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
Sons fabriqués par le code dans la page (`Sons.golfTir`, `golfMur`, `golfTrou`, `golfPlouf`, `golfSable`), pas encore de fichiers.

**Choix pris par Claude, à confirmer avec l'utilisateur** : tous les chiffres du moteur ci-dessus (freinages, rebonds, vitesse de chute, puissance),
le tir depuis n'importe où sur le terrain (plutôt que depuis la balle), 7 coups au plus, retour au point de tir après l'eau, le trou d'essai lui-même.

## Pistes pour la suite

- Étape 2 : boîte de pièces (grille de 40, rotation par quarts), caméra qui suit la balle pour les trous plus grands que l'écran, 3 à 5 trous.
- Obstacles qui bougent (moulin) : `simuler` devra recevoir l'instant de départ du tir (le tracé reste calculé d'un coup).
- Sons enregistrés (packs libres) à la place des sons fabriqués, si l'utilisateur le souhaite.
