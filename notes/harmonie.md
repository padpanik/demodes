# Désdale, Harmonie

> Version maison de Serenity (nom de marque non repris). Règles choisies par l'utilisateur, à ne pas changer sans lui. Lire cette note avant de toucher au jeu.

- **Origine** (4.57, 30 novembre 2026, « go pour Serenity ») : règles du jeu d'origine relevées par Claude dans des descriptions et un test publiés (pas le livret) :
  plateau personnel 8 colonnes × 4 lignes, 32 jetons = 8 familles × valeurs 1 à 4, mélangés ; 24 cartes Famille (3 par famille), **18 jouées à plusieurs, 24 seul** ;
  à chaque carte, **tout le monde joue en même temps** : un jeton de la famille tirée s'échange avec **n'importe quel autre jeton** de son plateau ;
  colonne d'une seule famille = **1 cube** et **colonne verrouillée** (ses jetons n'en sortent plus) ; rangée 1 à 4 de haut en bas = **1 cube de plus** ;
  **cube doré** au premier qui réunit une famille (égalité au même tour : chacun le sien) ; famille d'une colonne verrouillée pas rangée : **on doit la ranger**
  (échange dans la colonne) ; déjà rangée : **joker** (deux jetons au choix hors colonnes verrouillées, ou garder son plateau) ; chaque cube = 1 point ;
  **seul** : plateau tout rangé avant la fin = 1 point par carte restante.
- **Choix de Claude, à confirmer avec l'utilisateur** : nom « Harmonie » et familles maison (feu, flocon, lune, feuille, goutte, étoile, fleur, montagne,
  symboles dessinés, valeur en points sous le symbole) ; **même plateau de départ et mêmes cartes pour tous** (c'est le mieux rangé qui gagne) ;
  aucune colonne réunie au départ (plateau retiré au sort) ; « Passer » seulement s'il n'y a aucun échange possible (ou au joker) ;
  seul, les 8 cubes dorés reviennent au joueur (personne d'autre) ; seul, **« victoire » (étoiles) à partir de 20 points** (médiane d'un joueur automatique glouton : 17 à 23,
  `SEUIL_SOLO`), meilleur score gardé dans `harmonie-record` ; à plusieurs, l'hôte peut **faire passer les absents** (`REMPLACER`, `HM.passerPour`) ;
  la partie s'arrête aussi quand tous les plateaux sont rangés.
- **Fichiers** : `harmonie/harmonie-regles.js` (`HM`, moteur testable avec Node : `nouvellePartie(joueurs, { graine, solo })`, `contrainte` → `normal` / `ranger` / `joker`,
  `premiers` / `seconds` (cases touchables), `appliquer(e, j, { type: 'echanger', a, b } | { type: 'passer' })`, `points`, `vuePour` sans l'ordre de la pioche) ;
  `harmonie/index.html` (copie de la mécanique de Cieljo sans ordinateurs : salon en étoile, hôte arbitre, préfixe réseau `hm`, solo `harmonie-solo`).
- **Look (4.58, demandé par l'utilisateur : « ça fait un peu cheap »)** : table en papier de riz (`.table-hm`), plateau en bois veiné avec 8 rainures creusées, jetons de porcelaine (bord dégradé, face bombée, reflet, symbole en relief, valeur en perles ; `dessinJeton`, `nuance`), cubes isométriques gris et or (`CUBE_GRIS`, `CUBE_DORE`), carte du tour façon carte à jouer (titre en police à empattements, barre d'avancement), jetons jouables qui luisent doucement, jeton choisi soulevé.
- **Annuler son coup (4.61, demandé par l'utilisateur, « en cas de fausse manip »)** : `HM.annuler(e, j)` remet l'échange et les colonnes d'avant (`dernier.cols0`) ; à plusieurs, possible tant que tout le monde n'a pas joué la carte (message `ANNULER` à l'hôte) ; seul, la page garde l'état d'avant le dernier coup (`soloAvant`, un seul niveau, pas après la fin). Bouton « ↶ Annuler » (`peutAnnuler`).
- **Couleurs (4.60, choix de l'utilisateur)** : Montagne en gris ardoise (#5f6b7a), Feuille en vert tendre (#66a80f), pour ne plus confondre avec le bois et la Goutte.
- **Jetons à plat (4.59, demandé par l'utilisateur)** : style Material sans effet, disque de la couleur de la famille, symbole blanc, valeur en chiffre. Plus de lueur sur les jetons jouables ; le jeton choisi a un cercle blanc. Choix maison confirmés par l'utilisateur le 30 novembre 2026.
- **Écran** : carte du tour (famille, n / total, qui a joué), plateaux miniatures des autres (✓ quand ils ont joué), mon plateau : toucher un jeton possible (anneau vert)
  puis sa cible ; colonnes verrouillées encadrées, rangées en doré, cubes gris et doré au-dessus ; jetons qui viennent de bouger animés.
- **Tests** : moteur (300 parties seul et à 3, verrous respectés, erreurs) ; navigateur 360 × 800 : solo complet (score 20, étoiles), deux téléphones en salon avec un serveur PeerJS local (3 cartes jouées).
- **Rien de jouable (4.74, demandé par l'utilisateur)** : carte d'une famille déjà rangée alors que toutes les colonnes sont réunies : joker sans jeton libre, message « Rien de jouable : toutes tes colonnes sont réunies. Garde ton plateau. » C'est la règle (une colonne ne se range qu'avec une carte de sa famille). Pas d'indication des cartes restantes par famille (choix de l'utilisateur).
