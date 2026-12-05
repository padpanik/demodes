# Désdale, Tarot

> Version maison du tarot français. Règles choisies par l'utilisateur, à ne pas changer sans lui. Lire cette note avant de toucher au jeu.

- **Origine** (4.62, 30 novembre 2026) : demandé par l'utilisateur, « un jeu de carte de tarot, prévoir les différentes règles, des robots au besoin avec 4 niveaux,
  soigner les visuels dans le style tarot ». Ses choix : **3, 4 et 5 joueurs** ; **règles officielles complètes** (prise, garde, garde sans, garde contre,
  poignées, petit au bout, chelem), **chaque prime désactivable** ; partie en **nombre de donnes au choix** (5, 10, 15, 20) avec feuille de marque ;
  **atouts illustrés de scènes maison** de Désdale.
- **Règles** (barème de la fédération) : donne 24/6 à 3, 18/6 à 4, 15/3 à 5 ; petit sec = on redonne (automatique) ; enchères une fois chacun en montant,
  la garde contre clôt les enchères ; tout le monde passe = la donne compte, on passe à la suivante (choix de Claude, pour finir la partie) ;
  à 5 appel d'un roi (une dame si l'on a les 4 rois…), le preneur peut appeler son propre roi et joue alors seul (4 parts), pas d'entame dans la couleur
  appelée au premier pli sauf le roi ; écart sans roi ni bout, atout seulement si obligé (montré) ; fournir, couper, monter ; Excuse rendue contre un
  demi-point, perdue au dernier pli sauf chelem ; contrat 56/51/41/36 ; marque (25 + écart + petit au bout) × 1/2/4/6 + poignées (20/30/40 au camp gagnant)
  + chelem (+400 annoncé réussi, −200 annoncé chuté, +200 non annoncé, −200 pour un chelem de la défense) ; l'écart au demi-point s'arrondit au point supérieur.
  Poignées : 13/15/18 à 3, 10/13/15 à 4, 8/10/13 à 5, l'Excuse compte s'il manque un atout ; on montre les plus petits atouts.
- **Fichiers** : `tarot/tarot-regles.js` (`TA`, moteur testable avec Node : `nouvellePartie(joueurs, opts, graine)`, `appliquer(e, j, action)` avec
  `encherir` / `appeler` / `ecarter` (+ `chelem`) / `annoncer` / `jouer` (+ `poignee` = niveau), `coupsLegaux`, `vuePour` qui cache les mains, le chien non montré,
  l'écart et le partenaire pas encore révélé) ; `tarot/tarot-robot.js` (`TR.action(vue, j, niveau)`) ; `tarot/tarot-cartes.js` (`TC.svg`, `TC.DOS`) ;
  `tarot/tarot-simulation.js` (`node tarot/tarot-simulation.js <donnes> <niveauA> <niveauB> [joueurs]`) ; `tarot/index.html` (mécanique de salon de Chinchón :
  hôte arbitre qui garde les mains et fait jouer les ordinateurs, préfixe réseau `ta`, solo `tarot-solo`, options `tarot-options`).
- **Ordinateurs** (4 niveaux, ne voient que `vuePour`) : 1 Débutant (carte permise au hasard, enchère à l'instinct) ; 2 Habitué (règles simples, 20 % d'étourderies) ;
  3 Confirmé (atouts tombés, couleurs coupées, Petit protégé, fait couper le preneur, Excuse jamais au dernier pli) ; 4 Expert (Monte-Carlo : 8 à 40 donnes
  imaginées en respectant les coupes connues, chaque carte jouée jusqu'au bout par le niveau 3). Mesures (4 joueurs) : 2 bat 1 de ~12 points par donne,
  3 bat 2 de ~3,6, 4 bat 3 de ~6 ; le coup de l'expert prend 0,2 s sur un ordinateur (plus sur un téléphone).
- **Écran** (4.64, demandé par l'utilisateur : « le nom des joueurs sur le tapis en permanence, inspire-toi du Poker, même pour le look global, sauf les cartes ») :
  la partie se joue en plein écran (`.ta-ecran`, `tableVisible`, comme `.pk-ecran` du Poker) : barre du haut (retour, donne, contrat, feuille de marque, son, discussion
  en salon), table ovale à rebord de bois et feutre bordeaux, **sièges autour de la table** dans l'ordre du jeu (moi en bas, le jeu tourne vers la droite) avec
  l'avatar (compagnon du joueur envoyé à l'hôte comme au Poker, `pub.cp` ; petit robot pour l'ordinateur ; initiale sinon), plaque nom + score, pastille
  d'enchère / « Prêt ✓ », ruban du contrat du preneur ou « Appelé », bouton D du donneur, tour en lumière dorée ; chaque carte posée devant son joueur ;
  au centre l'annonce du moment (enchères, chien, pli gagné, poignée). En bas : ma main en éventail, boutons du Poker (`.ta-b`). Bilan de donne sur la table,
  feuille de marque en volet (avec « Arrêter la partie »). Salle d'attente et onglets restent dans la fiche.
- **Pause « Prêt » (4.63, demandé par l'utilisateur : « que chacun prenne le temps de lire »)** : après chaque pli (sauf le dernier), `e.pause` ; le pli reste
  sur le tapis, gagnant doré, et chaque humain (`e.humains`, donné à `nouvellePartie`) touche « Prêt ✓ » (`{ type: 'pret' }`). Dans un salon, l'hôte reprend
  dès que tous les joueurs **connectés** sont prêts (`{ type: 'pret', tous: true }`, les absents ne bloquent pas). Sans humain (simulations), pas de pause.
  Tapis passé de 232 à 270 px de haut (les cartes touchaient le bord). 4.65 : une partie commencée avant (solo, ou salon restauré chez l'hôte) reçoit aussi `humains`.
- **4.67 (demandé par l'utilisateur)** : poignées et atouts écartés en grand dans une bande au-dessus de ma main (`montres`, pendant les deux premiers plis,
  4.68 : chaque atout montré en tuile bleu nuit avec sa valeur en grand, 10 par ligne) ; symbole de couleur plus gros dans l'index (0,62) et sous les figures (0,88) pour distinguer pique / trèfle et cœur / carreau.
- **Taille fixe (4.69, demandé par l'utilisateur)** : la table ne change plus de taille pendant la partie : la place de la main est celle de la donne entière
  (`hauteurMain` sur `nbPlis`), une rangée de boutons est toujours réservée (`.ta-actions`, 55 px, `flow-root`), statut et aide sur une ligne ;
  seules les enchères (2 rangées de boutons) et l'écart à 3 (3 rangées de cartes) l'agrandissent. Poignées en surimpression au bas de la table (`.ta-montres`).
- **4.70 (demandé par l'utilisateur, capture à 5)** : les cartes des autres joueurs descendent un peu (+6 % sur les côtés, +4 % en haut) pour ne plus se chevaucher
  ni cacher les plaques ; bouton D à côté de la plaque, côté bord.
- **4.71 (demandé par l'utilisateur)** : pause « Prêt » aussi quand le chien est montré (prise / garde, dans `apresAppel`) avant l'écart ; chien affiché plus haut
  (centre à 33 %) ; ma carte posée 2 px plus haut. 4.72 : le roi appelé sur une troisième ligne du titre, en doré (ligne toujours réservée, la table ne bouge pas).
- **4.73 (demandé par l'utilisateur)** : poignée (et atouts écartés) en fenêtre au centre de la table, une à la fois, fermée par « OK » sur chaque téléphone
  (`montresVues`, local), sinon jusqu'à la fin de la donne.
- **4.97 (demandé par l'utilisateur)** : pause « Prêt » aussi après le **dernier pli** : `finirPli` pose `e.aCompter` au lieu de compter,
  `pret` lance `compter` quand la pause se lève (titre « Dernier pli pour… »). Sans humain, compte immédiat comme avant.
  **Chien en grand** : 3 cartes par rangée (62 px ; 56 px pour 6 cartes), centre à 49 % à 4 et 5 joueurs avec 6 cartes, 40 % sinon (à 3, personne en haut).
- **Cartes** : atouts sur fond bleu nuit à filet et chiffres dorés (4.66, demandé par l'utilisateur pour les distinguer ; pas de dégradé à identifiant dans les SVG, ils disparaissaient), couleurs au dessin classique, honneurs en médaillon (couronne, diadème, cheval, toque à plume) avec ruban, atouts dans une arche :
  1 le Petit (renardeau), 2 la Plume, 3 le Dé, 4 la Lanterne, 5 la Clé, 6 la Boussole, 7 le Pont, 8 la Maison, 9 l'Arbre, 10 la Faille, 11 le Coffre,
  12 l'Épée, 13 la Lune, 14 le Moulin, 15 le Dragon, 16 la Tour, 17 l'Étoile, 18 le Navire, 19 le Soleil, 20 la Couronne, 21 le Monde, Excuse le Vagabond.
- **Tests** : moteur (900 parties au hasard à 3, 4 et 5, aucune erreur, scores à somme nulle, 182 demi-points) ; navigateur 360 × 800 : solo à 3, 4 et 5
  jusqu'à la fin d'une donne (enchères, appel, écart, jeu) ; salon à deux téléphones + un ordinateur jusqu'à la fin d'une donne.
