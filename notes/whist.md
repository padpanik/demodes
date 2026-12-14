# Désdale, Whist

> Version maison du whist belge « à la couleur » (kleurenwiezen). Règles choisies par l'utilisateur, à ne pas changer sans lui. Lire cette note avant de toucher au jeu.

- **Origine** (5.92, 14 décembre 2026) : l'utilisateur y jouait en Belgique (« on prend des enchères entre piccolo, misère, grande misère… »).
  Demandé : l'ajouter à la liste des jeux, **décor comme le Poker et le Tarot**, et une **fenêtre avec les enchères possibles et le descriptif du contrat**.
- **Choix de l'utilisateur** : **atout choisi par celui qui demande** (pas de carte retournée) ; **tous les contrats** : emballage, seul, petite misère, piccolo,
  abondance, misère, trou, grande misère (= misère cartes étalées), solo slim ; **barème classique belge** ; **tout le monde passe : on redonne** (même donneur, la donne ne compte pas).
- **Règles** (moteur `WH`, `whist/whist-regles.js`) : 4 joueurs, 52 cartes, 13 chacun. Enchères à partir de la gauche du donneur ; qui passe ne parle plus ;
  le prochain à parler n'est ni un passant ni un tenant de l'enchère la plus forte (`prochainParleur`).
  - Ordre : emballage 1, seul 2, petite misère 3, piccolo 4, abondance 5, misère 6, trou 7, grande misère 8, solo slim 9 (`CONTRATS`, `ORDRE`).
  - **Demande** (une couleur) seulement s'il n'y a encore aucune enchère ; **accepter** (emballer) = emballage à deux, la couleur demandée en atout, 8 plis.
    Demande sans preneur quand tous les autres ont passé : **dernier mot** du demandeur (`e.dernierMot`) : seul (5 plis, même atout), plus fort, ou passer (→ on redonne).
  - Petite misère, piccolo, misère, grande misère : sans atout, **plusieurs déclarants possibles** (« moi aussi » = même contrat, compté séparément).
    Petite misère : chacun écarte une carte (dans l'ordre, depuis la gauche du donneur), 12 plis. Grande misère : main du déclarant étalée après le premier pli (`etalees`, montrée dans `vuePour`).
  - **Trou** annoncé d'office à la donne (3 as : partenaire = 4ᵉ as, atout sa couleur ; 4 as : partenaire = plus haut cœur manquant, atout cœur) ; au-dessus : grande misère et solo slim seulement.
  - Abondance et solo slim : atout choisi à l'annonce, le déclarant entame. Trou : le partenaire entame. Sinon la gauche du donneur.
  - Jeu : fournir si possible, sinon carte libre (**pas d'obligation de couper**). Donne arrêtée dès que l'issue est connue (misères et piccolo tous chutés, solo slim perdu).
  - **Barème** (points par adversaire ; à deux : chacun reçoit, chacun des deux autres paie ; seul : ×3 contre chacun des trois) : emballage 2 (+1/pli, 13 plis doublé ; chute 2 + 1/pli manquant),
    seul 3 (+1), petite misère 5, piccolo 10, abondance 5 (+1), misère 15, trou 4 (+2, 13 plis doublé), grande misère 30, solo slim 50. Total toujours nul.
  - Partie en 4, 8, 12 ou 16 donnes (chacun donne autant de fois), 8 par défaut.
- **Choix pris par Claude, à confirmer** : seul à 3 points et trou à 4 (+2) (le barème classique ne les donnait pas) ; pas de paliers d'enchères (emballage 9 à 13, seul 6 à 8,
  abondance 10 à 12) ni d'« attendre » : les plis en plus comptent directement ; petite misère avec écart de chacun l'un après l'autre ; trou sans changement d'atout ; partie arrêtée dès l'issue connue.
- **Ordinateurs** (`whist/whist-robot.js`, `WR.action(vue, j, niveau)`, ne voient que `vuePour`) : 1 Débutant (presque au hasard), 2 Habitué (seuils simples, 15 % d'étourderies),
  3 Confirmé (cartes maîtresses, tire les atouts, vise la couleur faible d'une misère étalée). Enchères par plis attendus (`plisAttendus`) et cartes dangereuses pour une misère (`dangers`).
  **Après retouche : `node whist/whist-simulation.js 3000 3 2`** (aucune erreur, somme nulle ; mesures 5.92 : 3 bat 2 de ~0,6 point par joueur et par donne, 2 bat 1 de ~1,4 ; ~15 % de redonnes).
- **Page** (`whist/index.html`, copie de la table du Tarot) : préfixe réseau `wh`, solo `whist-solo`, options `whist-options`, `whist-4couleurs` (cartes en 4 couleurs, Réglages),
  dernier salon `whist-dernier-salon`. Table ovale au feutre vert, sièges, pause « Prêt » après chaque pli (comme au Tarot), plis de chacun sur sa plaque.
  **Fenêtre des contrats** (bouton ? ou le titre ; « Plus fort… » pendant mes enchères) : les 9 contrats dans l'ordre, but, détail, points, étiquette « Possible » / « La plus forte » / « En jeu »,
  et les boutons d'annonce (couleurs pour demande, abondance, solo slim ; « Moi aussi » pour une misère). Grande misère et solo slim demandent confirmation.
  Cartes : `whist/whist-cartes.js` (`WC.svg`, dessin du Poker, lettres R, D, V, **fond uni** : un dégradé à identifiant disparaît).
- **Tests** (5.92) : simulation 3 000 donnes par paire de niveaux sans erreur ; navigateur 360 × 800 : solo sur 3 donnes, dernier mot, petite misère « moi aussi » + écart,
  grande misère étalée ; salon à deux téléphones + deux ordinateurs jusqu'au bilan (scores identiques des deux côtés).
