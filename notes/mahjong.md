# Mahjong (mahjong solitaire)

Ajouté en 4.75 à la demande de l'utilisateur (« je ne connais pas bien, inspire-toi de ce qui se fait ») ; il a choisi le **solitaire**
(paires sur une pyramide) plutôt que le jeu de table à 4. Le jeu à 4 reste possible plus tard, dans une autre conversation.
Réglages et visuels repris des applis courantes de mahjong solitaire : plusieurs dispositions, indice, retour en arrière, mélange,
tuiles libres mises en valeur, styles de tuiles, tapis, chrono et records, partie du jour. **Ces choix sont de Claude, à confirmer.**

## Règles (choix maison)
- 144 tuiles possibles : ronds, bambous, caractères de 1 à 9, 4 vents, 3 dragons (4 exemplaires), 4 fleurs et 4 saisons uniques
  (deux fleurs quelconques font une paire, deux saisons aussi). Une disposition de n tuiles tire n/4 groupes de 4 au hasard.
- Tuile **libre** : rien dessus (même en partie) et un côté (gauche ou droite) dégagé.
- Distribution **toujours faisable** : on défait la pyramide pleine en retirant deux tuiles libres à la fois (de préférence hautes),
  et chaque paire retirée reçoit deux tuiles assorties. Le mélange fait pareil sur les tuiles restantes (simple mélange si la forme est sans issue).
- Modes seul : **Détente** (sans chrono, aides libres) et **Défi** (chrono ; indice +20 s, annuler +5 s, mélange +40 s ; record par disposition,
  `Etoiles.record` quand il est battu). **Partie du jour** : disposition et graine tirées de la date (`MJ.partieDuJour`), au chrono, même pour tous.
- **Course** (salon, préfixe réseau `mj`) : n'importe qui lance (disposition choisie), l'hôte tire une graine, chacun joue sa copie et envoie
  `PROGRES` (reste, fini, temps avec pénalités). Fin quand tous les présents ont fini, ou « Clore » (par quelqu'un qui a fini) ;
  classement : finis au temps, puis au nombre de tuiles restantes. « Nouvelle course » ramène à la salle d'attente.

## Code
- `mahjong-regles.js` (`MJ`) : `DISPOSITIONS` (couches de rangs `#`, `z`, `dx`/`dy` en demi-tuiles, `plus` = tuiles isolées),
  `positions(id)` (triées pour le dessin, voisinages précalculés), `libres`, `coups`, `distribuer(id, graine)`, `melanger`, `hasard(graine)`.
  Pensées pour le portrait : **8 tuiles de large au plus** (jardin 86, pagode 90, papillon 102, forteresse 100, tortue 122, pyramide 140).
  Après retouche d'une disposition : `node mahjong/mahjong-test.js` (nombre pair, 30 parties rejouées jusqu'au bout chacune).
- `mahjong-tuiles.js` (`MJT.face(type, style)`) : faces SVG maison 60 × 80, styles `classique` et `lisible` (« Gros chiffres »).
  Caractères chinois en texte (polices CJK du téléphone).
- `index.html` : tuiles en `div` absolues (épaisseur en bas à gauche par `box-shadow`, couches décalées vers le haut à droite),
  taille calculée pour que la pyramide tienne dans la zone (`geo`), `transition-group` pour la disparition des paires.
  Tapis à la taille de la pyramide (`hauteurPlateau`), boutons juste dessous ; hauteur d'écran mesurée en `100svh` (barres de Chrome
  affichées) : rien à faire défiler dans Chrome (4.76, signalé à l'écran du S21). Pas de plein écran, comme les autres jeux classiques.
  La bulle 💬 garde la bande des boutons libre (`SalonGlobal.reserverBas(70)` pendant le jeu).
