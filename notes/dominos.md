# Désdale, Dominos et Triominos

> Règles choisies par l'utilisateur, à ne pas changer sans lui. Lire cette note avant de toucher au jeu, et y consigner le détail de chaque nouvelle version.

- **Dominos** (jeu « à la pioche », double-six, 28 pièces) : 7 chacun à deux, 6 à trois ou quatre. Le plus gros double commence
  (ensuite le gagnant de la manche précédente). Pas de pièce qui va : on pioche jusqu'à pouvoir jouer ; pioche vide : on passe.
  Dernier domino posé : on marque les points des mains adverses ; bloqué : le moins chargé marque ceux des autres. Partie en 50, 100 ou 150 points.
- **Triominos** (56 pièces, 0 à 5 dans les coins, sens horaire croissant ; on tourne, on ne retourne pas) : 9 chacun à deux, 7 à trois ou quatre.
  Pose contre au moins un côté, **tous les coins qui se touchent identiques**. Points = somme des chiffres ; hexagone complété +50 ;
  première pièce triple +10 (0-0-0 : +40). Sans coup : pioche −5 (3 au plus) puis passe −10. Fin : +25 + mains adverses ; bloqué : le moins
  chargé marque la différence. Partie en 200 ou 400 points. Pas de « pont » (règle trop rare, laissée de côté).
- Écran : dominos en chaîne qui se replie (doubles en travers) ; on touche une pièce verte puis « ici » au bout voulu (posée directement
  s'il n'y a qu'un bout possible). Triominos : plateau triangulaire SVG qui défile, emplacements possibles en jaune, aperçu, ↻ Tourner, ✓ Poser.
- Salon : l'hôte choisit le jeu et les points dans la salle d'attente et lance la partie (2 à 4, les suivants regardent). Joueur absent :
  l'hôte peut « jouer à sa place » (un coup de l'ordinateur). Hôte disparu : un joueur rouvre le salon, mais les mains étaient chez
  l'hôte, donc retour à la salle d'attente. Étoiles du compagnon à la fin de la **partie**.

## 4.96 : nouvel habillage (demandé par l'utilisateur : « inspire-toi des autres applis »)

- **Serpentin** (`serpentin()` dans `domino/index.html`) : le premier domino au centre (`e.gauche` = pièces posées à sa gauche, `chaine[e.gauche]`) ;
  bras droit vers la droite puis vers le bas, bras gauche vers la gauche puis vers le haut ; virage = domino debout dans une colonne réservée au bord.
  Unité U = demi-domino (20), rang = 15 U ; le tout mis à l'échelle du feutre (×1,5 au plus). Les deux bouts libres sont dessinés avec leur chiffre,
  lumineux quand la pièce choisie y va (on les touche pour poser). Ancienne partie sans `e.gauche` : tout part du premier domino.
- **Pièces ivoire** (`dessinDomino`) : tranche, dégradé `#dm-ivoire` (svg caché en tête de page), rivet doré, points creusés.
  Points **en couleur** selon le chiffre (`COUL_D`, mêmes teintes que les triominos) par défaut, ou noirs : réglage `domino-couleurs`.
- **Tapis** : feutre dans un cadre de bois (aussi pour les triominos). Infos Pioche / Manche en pastilles.
- **Adversaires** en haut (avatar : compagnon, robot pour l'ordinateur, sinon initiale ; pièces de dos) ; mes infos sous ma main
  (points en main). En salon, le compagnon voyage dans `REJOINDRE` (`cp`) et l'hôte le diffuse (`pub.cp`).
- **Main** plus grande (66 px, 54 au-delà de 8 pièces), bouton **Trier** (`domino-tri`, affichage seulement : les numéros restent ceux de la main).
- **Mots des joueurs** (décor, les points ne changent pas) : « Boudé ! » (bulle sur celui qui passe + deux chocs sur la table),
  annonce de fin de manche `resultat.annonce` : `domino`, `capicua` (la dernière pièce allait aux deux bouts, bouts différents), `chucha` (fini sur 0|0),
  `fermee` (partie bloquée). Son du domino posé : `choc`.
