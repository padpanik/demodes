# Mini-golf : note du chantier (ouvert le 12 décembre 2026)

Rien n'est encore codé. Choix de l'utilisateur :

- Jeu ambitieux, construit **par itérations** : d'abord le **look** et le **moteur physique**, puis le jeu seul, puis le **multi**
  avec des **interactions entre joueurs** (pièges, etc.).
- **Vue de dessus en 2D** (canvas), mais **rendu soigné des surfaces et des décors** (herbe, sable, glace, eau, rebords, ombres, végétation).
  Référence d'ambiance donnée par l'utilisateur : un mini-golf de poche façon Nintendo (look coloré, lisible, plein de charme).
  Règle du projet : version maison, aucun visuel ni nom de marque repris.
- Parcours pensés comme un **assemblage de pièces décrites en données** (départ, droit, virage, rampe, bosse, tunnel, moulin, trou…,
  avec position et rotation sur une grille, plus le par) : de nouveaux parcours réguliers sans code, et un **éditeur** à terme.

Proposé par Claude (accepté dans les grandes lignes, détails à revoir au démarrage) :
- Moteur maison testable avec Node : balle = cercle, murs = segments et arcs, frottement selon le sol, pentes = forces,
  aspiration du trou sous une vitesse limite, pas de temps fixes et petits (pas de traversée de mur).
- Tir au doigt façon lance-pierre (tirer en arrière, flèche de direction et de force, lâcher).
- Multi : l'hôte calcule chaque tir et diffuse le résultat (pas de divergence entre téléphones).
- Étapes : 1) moteur + un trou d'essai, look et sensation du tir ; 2) boîte de pièces, 3 à 5 trous ; 3) jeu seul complet (score, par, 9 trous) ;
  4) multi ; 5) pièges et interactions ; 6) éditeur.
