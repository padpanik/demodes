# Désdale, Whist

> Whist belge « à la couleur » (kleurenwiezen), **règles du site whisthub.com/fr/rules** (choix de l'utilisateur, 5.93). Règles = choix de l'utilisateur, à ne pas changer sans lui. Lire cette note avant de toucher au jeu.

- **Origine** (5.92, 14 décembre 2026) : l'utilisateur y jouait en Belgique. Demandé : décor comme le Poker et le Tarot, et une **fenêtre avec les enchères possibles et le descriptif du contrat**.
  5.92 suivait d'abord un barème « classique » sans paliers ; **5.93 : « prend les règles du site »** (Whisthub), tout est aligné dessus.
- **Règles** (moteur `WH`, `whist/whist-regles.js`) : 4 joueurs, 52 cartes, 13 chacun.
  - **Types** (`TYPES`) : E emballage (à deux, 8 à 13 plis), S seul (5 à 8), PM petite misère (écart d'une carte, 12 plis), PI piccolo (1 pli exactement), A abondance (9 à 12),
    TR trou, GM grande misère (aucun pli, sans écart), ME misère étalée (main posée dès la fin des enchères), GC grand chelem. Misères et piccolo sans atout, à plusieurs possibles.
  - **Échelle** (`ECHELLE`, tableau du site) : E8, S5, E9, S6, E10, S7, E11, PM, E12, S8, PI, E13, A9, TR, GM, A10, A11, ME, A12, GC ; à égalité, ♥ > ♦ > ♣ > ♠ (`rang`).
  - **Enchères** (`annoncesPossibles`, `encherir`) : à partir de la gauche du donneur, autant de tours qu'il faut ; passer est définitif. Offres en cours dans `e.offres`
    (`P` proposition, puis contrats) ; parle qui n'a pas passé, ne tient pas la meilleure enchère et n'est pas le proposeur d'une équipe (`peutParler`).
    Proposer (une carte de la couleur au moins, deux fois au plus la même, pas de couleur déjà proposée ou emballée) ; la proposition tombe quand son auteur reparle (`e.expiree`).
    Emballer : au plus petit palier qui passe au-dessus (`palier`) ; celui qui emballe parle pour l'équipe (monter d'un palier ou passer ; s'il passe, le proposeur est lié, `e.lie`).
    Seul : dans une couleur qu'on a proposée, ou n'importe laquelle si plus personne de libre ne peut emballer ; on reste lié à sa couleur.
    Abondance et grand chelem : seulement si l'on n'a encore rien annoncé (`e.aParle`), ou pour monter sa propre abondance. Misères : pour qui n'est pas lié ; on rejoint la même (« Moi aussi »), puis lié aux misères (`e.neg`).
    **Attendre** : la gauche du donneur, à son premier tour ; ensuite seulement emballer ou passer (passe d'office si rien à emballer).
  - **Trou** : annoncé d'office à la donne (3 as : partenaire = 4ᵉ as, atout sa couleur ; 4 as : roi de cœur, sinon dame…, cœur atout) ; on peut enchérir au-dessus.
    Phase `trouAtout` : le partenaire garde l'atout (8 plis) ou en change (9 plis). Entame : l'as d'atout par qui l'a ; 4 as et cœur gardé : le partenaire entame son plus haut cœur (`entameForcee`).
  - **Tour de passe** : tout le monde passe → le même donneur redonne, la donne suivante compte double (`e.double`, sans cumul).
  - Jeu : fournir si possible, sinon carte libre (pas d'obligation de couper). Entame : gauche du donneur (abondance et grand chelem : le déclarant). Donne arrêtée dès l'issue connue (`issueConnue`).
  - **Barème** (`valeurContrat` ; par joueur de l'équipe, ou par adversaire pour qui joue seul, qui reçoit ×3) : emballage selon les plis faits 8/11/14/17/20/30, chute 3 × (2n − p) − 16
    (11 à 26, +3 par pli manquant) ; seul 3/4/5/7 selon le palier, +1 par pli en plus jusqu'à 8, chute palier + plis manquants ; abondance selon les plis faits 10/15/20/30, chute fixe selon le palier ;
    trou 16 (30 avec 13 plis), chute 16 ; petite misère 6, piccolo 8, grande misère 12, misère étalée 24, grand chelem 60.
  - Partie en 4, 8, 12 ou 16 donnes (chacun donne autant de fois), 8 par défaut.
- **Écarts restants avec le site** (simplifications de Claude, à confirmer) : pas de « passe parole » (à 11 plis et plus, celui qui emballe monte lui-même) ; les membres du trou ne surenchérissent pas
  (le partenaire peut seulement passer si l'on passe au-dessus) ; le piccolo n'est pas en option ; pas de règle « ne pas parler » en misère étalée.
- **Ordinateurs** (`whist/whist-robot.js`, `WR.action(vue, j, niveau)`, ne voient que `vuePour`) : 1 Débutant (presque au hasard), 2 Habitué (seuils simples, 15 % d'étourderies),
  3 Confirmé (cartes maîtresses, tire les atouts, vise la couleur faible d'une misère étalée). Enchères : la plus forte annonce permise qui leur va (`plisAttendus`, `dangers`) ;
  ils renouvellent une fois une proposition restée sans réponse avant de partir seuls. **Après retouche : `node whist/whist-simulation.js 3000 3 2`**
  (aucune erreur, somme nulle ; mesures 5.93 : 3 bat 2 de ~1 point par joueur et par donne, 2 bat 1 de ~3).
- **Page** (`whist/index.html`, copie de la table du Tarot) : préfixe réseau `wh`, solo `whist-solo` (état `v: 2`), options `whist-options`, `whist-4couleurs`, dernier salon `whist-dernier-salon`.
  Table ovale au feutre vert, pause « Prêt » après chaque pli, plis de chacun sur sa plaque, annonces de chacun au-dessus de son avatar (`texteAnnonce`).
  Boutons d'enchères : Passer, puis jusqu'à 3 annonces courantes (`boutonsRapides` : attendre, proposer → choix de la couleur, emballer, monter, seul), et « Plus fort… ».
  **Fenêtre des contrats** (« Plus fort… », bouton ?, ou le titre) : les 9 contrats, but, détail, points, étiquettes « Possible » / « La plus forte » / « En jeu », boutons d'annonce
  avec couleur et palier (`contratsAff`). Misère étalée et grand chelem demandent confirmation. Trou : 4 boutons d'atout (garder = 8 plis, changer = 9).
  Cartes : `whist/whist-cartes.js` (`WC.svg`, dessin du Poker, lettres R, D, V, **fond uni** : un dégradé à identifiant disparaît).
- **5.95 (signalé par l'utilisateur)** : le whist tourne dans le sens des aiguilles d'une montre : le suivant est à gauche (`places`, angle 90 + rel × 90 ; le Tarot reste à droite).
- **5.94 (demandé par l'utilisateur)** : symboles des couleurs agrandis pendant les enchères (annonces des sièges, centre, boutons, fenêtre des contrats) et dans le rappel de l'atout en haut.
- **Tests** (5.93) : simulation 3 000 donnes par paire de niveaux sans erreur ; navigateur 360 × 800 : solo sur 3 donnes, proposition sans réponse (bouton Seul), petite misère « moi aussi » + écart,
  misère étalée ; salon à deux téléphones + deux ordinateurs jusqu'au bilan (scores identiques des deux côtés).
