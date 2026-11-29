# Désdale, Petit bac (première version, pratiques les plus courantes)

> Règles choisies par l'utilisateur, à ne pas changer sans lui. Lire cette note avant de toucher au jeu, et y consigner le détail de chaque nouvelle version.

- À partir de 2 joueurs, pas de solo. L'hôte choisit les catégories (3 à 12 parmi 24 ; par défaut Prénom, Pays, Ville, Animal,
  Fruit ou légume, Métier, Objet, Marque), le temps (60 s à 3 min, 2 min par défaut), 3, 5 ou 8 manches, et les lettres
  (sans K Q W X Y Z par défaut). Une lettre par manche, jamais deux fois la même dans une partie.
- L'article du début (« le », « la », « l' », « un »…) ne compte pas pour la lettre. « STOP ! » seulement avec une grille
  complète et juste ; les autres ont encore 3 s. Sinon fin au chrono.
- Pendant l'écriture, les réponses ne vont qu'à l'hôte (seul le nombre de cases remplies est public) ; chacune est aussi gardée
  sur son téléphone et renvoyée à la reconnexion (rien n'est perdu si l'hôte change).
- Vérification : une catégorie à la fois ; une réponse qui ne commence pas par la lettre est refusée d'office ; sinon elle est
  refusée si plus de la moitié des autres joueurs présents votent 👎. Points quand tous sont « prêts » (ou l'hôte décide).
- Points : 10 réponse unique, 5 réponse partagée (articles, accents et pluriel simple ignorés), 20 si seul à avoir une réponse
  valable dans la catégorie, 0 sinon.
- **Passer la lettre** (4.49) : pendant l'écriture (pas après STOP), bouton « Passer ⏭ » à côté de la lettre ; si plus de la moitié
  des joueurs présents le demandent (`PB.assezPourPasser`), l'hôte tire une autre lettre (jamais déjà jouée), même numéro de manche,
  nouveau `mancheId`, grilles vidées et chrono relancé. Message `PASSER` ; liste publique `pub.passe`.
- **Mots d'exemple** (4.49) : à la vérification, si personne n'a de réponse valable dans la catégorie affichée, un ou deux mots
  de `petitbac/petitbac-exemples.js` (`PB_EXEMPLES`, une liste par catégorie) ; choix fixé par `mancheId` + catégorie (`PB.exemples`),
  donc le même sur tous les téléphones. Lettres sans exemple : rien ne s'affiche. Nouvelle catégorie = ajouter sa liste.
