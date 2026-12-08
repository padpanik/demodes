# Désdale, Quatre en ligne

> Règles choisies par l'utilisateur, à ne pas changer sans lui. Lire cette note avant de toucher au jeu, et y consigner le détail de chaque nouvelle version.

- Grille 7 × 6, jetons rouges (joueur 1) et jaunes (joueur 2) ; on touche une colonne, le jeton tombe. 4 alignés gagne, grille pleine = nul.
  Celui qui commence alterne à chaque partie ; victoires cumulées par pseudo.
- Solo : ordinateur Facile (gagne ou bloque parfois, sinon au hasard), Normal (minimax 4 coups), Fort (minimax 6 coups, hasard
  entre les coups à 6 points ou moins du meilleur, 2e meilleur coup 15 % du temps quand rien n'est décidé, jamais un coup vu perdant),
  Master (minimax 8 coups, élagage alpha-bêta, centre d'abord : l'ancien Fort, avant 5.30) ; « Annuler mon coup » possible en solo.
  Demandé en 5.30 : Fort était trop dur pour les humains. Sur 20 parties : Master bat Fort environ 2 fois sur 3, Fort bat Normal environ 3 fois sur 5.
  Avec un jeu parfait, celui qui commence au centre gagne ; Master (8 coups) n'y arrive pas et fait nul contre lui-même.
- Salon : les deux premiers présents jouent, les autres regardent ; un joueur parti laisse sa place (nouvelle partie).
- Défis du compagnon (`compagnon-commun.js`) : `ql-normal` compte Normal, Fort et Master ; `ql-fort` compte Fort et Master (5.31).
