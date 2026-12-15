// ================== DÉSDALE : BASE COMMUNE À TOUS LES JEUX ==================
// Chargé par l'écran de choix (index.html) et par les jeux (yams/index.html…).
// Les clés de stockage gardent l'ancien préfixe "brillant-" : les réglages déjà faits sont conservés.

// Numéro de version affiché (à augmenter à chaque mise en ligne, avec brilliant/index.html et sw.js)
const VERSION = '5.95';

// ---------- Nouveautés (2.87, demandé par l'utilisateur) ----------
// Une ligne très brève par mise en ligne (la plus récente en haut) : l'accueil les montre une seule fois, dans une petite fenêtre,
// à qui n'a pas encore vu cette version. [version, jeu ou partie de l'appli, ce qui change]
// Version des parcours du mini-golf (5.65 : refaits) : les scores et records d'une autre version sont effacés ou ignorés
const GOLF_PARCOURS_V = 4;   // 3 : jardin refait en profondeur (5.69) ; 4 : plage (5.70)
const NOUVEAUTES = [
  ['5.95', 'Whist', 'Le jeu tourne dans le sens des aiguilles d\'une montre : le joueur suivant est à ta gauche.'],
  ['5.94', 'Whist', 'Symboles des couleurs plus grands pendant les enchères et dans le rappel de l\'atout.'],
  ['5.93', 'Whist', 'Les règles de Whisthub : paliers d\'enchères, leur barème, tour de passe qui double la donne suivante.'],
  ['5.92', 'Nouveau jeu', 'Whist belge à quatre : emballage, misère, piccolo, abondance… seul contre l\'ordinateur ou entre amis.'],
  ['5.91', 'Vallée', 'Les Terres suivent la saison : prés fleuris au printemps, côte et plage l\'été, bois roux l\'automne, sommets enneigés l\'hiver.'],
  ['5.90', 'Vallée', 'La Vallée suit la saison : fleurs au printemps, feuilles rousses à l\'automne, arbres nus l\'hiver. Et les couleurs des habits se voient chez les amis.'],
  ['5.89', 'Mini-golf', 'Deux nouveaux parcours : la forêt d\'automne et la montagne, avec des obstacles inédits (tourbillons, portillons à sens unique, congères, bandes élastiques).'],
  ['5.88', 'Mini-golf', 'Les parcours se publient en ligne depuis l\'éditeur (admin) : jardin et plage retouchés, et de nouveaux parcours de 1 à 18 trous. Un trou modifié repart sans record.'],
  ['5.87', 'Mini-golf', 'Essai d\'un trou de l\'éditeur : « Arrêter » ramène à l\'éditeur.'],
  ['5.86', 'Mini-golf', 'Éditeur de trous : sable, eau, pentes, murets, moulins… se posent, se déplacent et se règlent (outil 👆). Un trou repris du jeu garde son identifiant : son texte remplace tel quel le trou du parcours.'],
  ['5.85', 'Vallée', 'Bouton maison en haut, à côté du menu : retour direct à l\'accueil.'],
  ['5.84', 'Mini-golf', 'Jardin : nouveaux par. Balle ramassée au bout de 7 coups, ou de par + 3 sur les trous longs.'],
  ['5.83', 'Mini-golf', 'Plage : nouveaux par ; trou 8, la balle ne se coince plus contre le bac. Scores en couleur : vert sous le par, noir au par, rouge au-dessus.'],
  ['5.82', 'Mini-golf', 'Balle arrêtée près du moulin (ou d’une barrière, d’un bloc qui coulisse) : on peut rejouer tout de suite sans attendre qu’il la pousse.'],
  ['5.81', 'Mini-golf', 'Une balle arrêtée à portée du moulin, de la barrière ou du bloc qui coulisse est poussée quand la pièce passe.'],
  ['5.80', 'Mini-golf', 'Plage, trou 8 « Le bac » : le bac traverse maintenant le chenal de côté, on peut passer quand il s’écarte.'],
  ['5.79', 'Mon compagnon', 'Habits à la couleur de ton choix (bouton « Couleur ») ; nouveau rayon Pieds (chaussons, baskets, mocassins, chaussures de ski), maillot, tenue et masque de ski, robe de réveillon, smoking.'],
  ['5.78', 'Mon compagnon', 'Objets à poser sur les meubles (tables, plan de travail, commodes, chevet) : robot, mixeur, vase, théière, bougies, lampe… Bouton « Dessus » en mode Arranger.'],
  ['5.77', 'Mon compagnon', 'Deux couleurs par meuble : en mode Arranger, « Teinte » propose aussi le bois (lits, canapé, fauteuils, commodes…) ou le coussin (chaises, bancs).'],
  ['5.76', 'Mon compagnon', 'Il fait la sieste sur le canapé, les fauteuils et les bancs ; nouveaux tableaux, douche, meuble colonne, sèche-serviettes, porte-manteau mural, commode longue, grand tapis, banc de cuisine.'],
  ['5.75', 'Mon compagnon', 'Il dort sur son lit ; bibelots au sol, au mur ou encadrés (bouton en mode Arranger) ; au jardin : tonnelle, transat, parasol, ping-pong, rosier, lavande, tulipes.'],
  ['5.74', 'Mon compagnon', 'Rayon « Nouveautés » chez Pipa : grand lit, coiffeuse, valet, grand miroir, télé, cheval à bascule, meuble haut, casseroles, appliques… Et la neige tombe dès qu\'il fait froid l\'hiver.'],
  ['5.73', 'Mon compagnon', 'Deux nouvelles pièces à construire avec une clé : la salle de bain et l\'entrée, avec leurs meubles chez Pipa.'],
  ['5.72', 'Mini-golf', 'Pièges : on déplace les siens jusqu\'à « Prêt », un muret ne ferme plus le passage, vent plus fort, « ding » des caisses. Les salons d\'invitation ne s\'ajoutent plus aux salons connus.'],
  ['5.71', 'Invitations', 'Une invitation au mini-golf mène bien à la partie (elle parlait du Donjon).'],
  ['5.70', 'Mini-golf', 'La plage entièrement redessinée, plus coriace que le jardin : l\'eau partout, des sauts et des ponts à ne pas manquer. Records remis à zéro.'],
  ['5.69', 'Mini-golf', 'Le jardin entièrement redessiné : 18 trous qui ne se jouent plus en ligne droite. Records remis à zéro.'],
  ['5.68', 'Tous les jeux', 'Une nouvelle fanfare de victoire.'],
  ['5.67', 'Vallée', 'Une ambiance sonore : oiseaux le jour, grillons la nuit, ruisseau, vent de la montagne et pluie. Grelots au calendrier de l\'Avent.'],
  ['5.66', 'Mini-golf', 'De vrais sons : coup de putter, rebonds, balle dans le trou, plouf, sable, champignon.'],
  ['5.65', 'Mini-golf', 'Jardin et plage refaits avec les nouvelles pièces ; la plage est plus coriace. Records remis à zéro.'],
  ['5.64', 'Mini-golf', 'Bordures aux jointures plus douces ; éditeur : tuyau souterrain, tapis roulant, volcan, pont-levis, ravin sous le tremplin.'],
  ['5.63', 'Mini-golf', 'Éditeur : 7 nouvelles pièces, dont un tremplin pour sauter le vide et un accélérateur.'],
  ['5.62', 'Mini-golf', 'Éditeur : une pièce posée se tourne (outil ↻, touche R ou molette).'],
  ['5.61', 'Mini-golf', 'Éditeur de trous : dessine tes trous, essaie-les et partage-les (onglet Partie).'],
  ['5.60', 'Mode simple', 'La tuile du compagnon peut proposer aussi la Vallée et le Donjon : à cocher dans « Mes jeux et affichage ».'],
  ['5.59', 'Mini-golf', 'Une balle arrêtée contre un mur sur une pente ne bloque plus la partie.'],
  ['5.58', 'Mode simple', 'Jouer avec mes amis : choisis le jeu, coche tes amis, ils reçoivent une invitation à rejoindre.'],
  ['5.57', 'Mini-golf', 'Un deuxième parcours : la plage, 18 trous un peu plus durs, au choix seul comme entre amis.'],
  ['5.56', 'Mini-golf', 'Pièges : la plaque de glace est bien plus grande.'],
  ['5.55', 'Mini-golf', 'Pièges : réserve pleine, on ne prend plus les caisses (elles restent pour les autres).'],
  ['5.54', 'Mini-golf', 'Moulins, barrières et blocs qui coulissent sur 6 trous, glace au bord givré, défis du compagnon dès lundi.'],
  ['5.53', 'Mini-golf', 'Pièges : préparation au début de chaque trou, puis « Prêt » ; bonus et maléfices durent tout le trou.'],
  ['5.52', 'Mini-golf', 'Pièges : les bonus s\'utilisent bien, gros trou et aimant se voient, les caisses disparaissent au passage de la balle.'],
  ['5.51', 'Mini-golf', 'Pièges : fais glisser un piège de ta réserve sur le parcours ; la balle ne revient plus en arrière après un tir.'],
  ['5.50', 'Mini-golf', 'Entre amis, partie « Avec pièges » : bonus, pièges à poser, maléfices, et les balles se cognent !'],
  ['5.49', 'Mini-golf', 'Entre amis : on regarde les autres finir, les scores du trou s\'affichent pour tous, puis chacun dit OK.'],
  ['5.48', 'Mini-golf', 'Entre amis : tout le monde joue le même trou en même temps, et l\'on voit les balles des autres.'],
  ['5.47', 'Mini-golf', 'Classement de la semaine : le meilleur parcours et le meilleur de chaque trou, remis à zéro le lundi.'],
  ['5.46', 'Mini-golf', 'Plus de morceaux de pelouse qui recouvraient les bordures sur téléphone.'],
  ['5.45', 'Mini-golf', 'Le parcours de 18 trous, l\'entraînement trou par trou, et un tir mieux dosé.'],
  ['5.44', 'Mode simple', 'Le mini-golf apparaît dans « Jouer seul ».'],
  ['5.43', 'Mini-golf', 'Nouveau, en chantier : un premier trou pour essayer le tir au doigt.'],
  ['5.42', 'Poker', 'Le bouton en haut à gauche ramène aux onglets ; le contenu du menu est dans Réglages.'],
  ['5.41', 'Mode simple', 'Jouer seul : « Jouer » ou « Changer les réglages » pour les jeux à réglages. Poker : réglages dans l\'onglet Partie.'],
  ['5.40', 'Poker', 'Mode simple : « Jouer seul » lance la table tout de suite, sans l\'écran des réglages.'],
  ['5.39', 'Jeux', 'En partie, le jeu remonte tout en haut de l\'écran.'],
  ['5.38', 'Jeux', 'Les derniers boutons « Arrêter », « Pause » et « Plus tard » du bas laissent la place au bouton du haut.'],
  ['5.37', 'Jeux', 'Pendant la partie, les onglets laissent la place à un bouton « Arrêter » en haut, dans tous les jeux.'],
  ['5.36', 'Mode simple', 'Gros bouton « Retour à l\'accueil » dans les jeux, et les options rangées sous « ⚙️ Options ».'],
  ['5.35', 'Mode simple', 'Dans un jeu, seul le choix fait sur l\'accueil s\'affiche : jouer seul ou avec mes amis.'],
  ['5.34', 'Mode simple', 'Nouveau : grosses tuiles sur l\'accueil, et choix des jeux montrés (menu de ton avatar, « Mes jeux et affichage »).'],
  ['5.33', '7 piliers', 'La pyramide de cartes du Duel est bien centrée sur tous les écrans.'],
  ['5.32', 'Donjon', 'Sur ordinateur ou tablette, le Donjon garde son format téléphone, centré à l\'écran.'],
  ['5.31', 'Mon compagnon', 'Les défis du Quatre en ligne comptent aussi les victoires contre l\'ordinateur Master.'],
  ['5.30', 'Quatre en ligne', 'Nouveau niveau Master (l\'ancien Fort) ; le niveau Fort devient plus humain et plus facile à battre.'],
  ['5.29', 'Donjon', 'Chaque lieu a son décor : sol, murs, éclairage, piliers, obstacles, objets dans les coins et ambiance (spores, flocons, braises…).'],
  ['5.28', 'Donjon', 'Bastion (Carapace) est épuisée, comme Attiser : on ne double son armure qu\'une fois par combat.'],
  ['5.27', 'Donjon', 'Cartes plus précieuses : pas de carte après chaque combat ordinaire, des rares vraiment rares, passer rend 4 PV ; Attiser est épuisée.'],
  ['5.26', 'Donjon', 'La salle propre au lieu réagit de nouveau : touche son objet pour faire ton choix.'],
  ['5.25', 'Vallée', 'On passe au travers des amis croisés, sans plus ouvrir leur menu (le toucher suffit).'],
  ['5.24', 'Désdale', 'L\'option « Boutons du téléphone toujours visibles » est retirée : l\'appli revient au plein écran.'],
  ['5.23', 'Vallée', 'Plus de zoom par erreur (double tapotement) : l\'écran ne se retrouve plus coupé.'],
  ['5.22', 'Quartier', 'L\'enseigne du stand de Noël est plus grande : « Vin chaud » ne déborde plus.'],
  ['5.21', 'Quartier', 'La fumée des cheminées bouge de nouveau, sans faire clignoter le décor.'],
  ['5.20', 'Quartier', 'Plus rien ne bouge dans le décor du quartier : fini les carreaux noirs qui clignotent.'],
  ['5.19', 'Quartier', 'Le quartier ne clignote plus autour de la grande lanterne.'],
  ['5.18', 'Vallée', 'Le nom du lieu, sur la carte, est écrit plus grand.'],
  ['5.17', 'Vallée', 'Le nom du lieu s\'affiche sur la carte, sous le cadre blanc, et ne cache plus la scène.'],
  ['5.16', 'Quartier', 'La grande lanterne passe en bas à droite de la place, les maisons restent dégagées.'],
  ['5.15', 'Quartier', 'La première placette devient la Lanterne des Égarés, avec sa grande lanterne et ses lucioles.'],
  ['5.14', 'Vallée', 'Le village s\'appelle Kergoulou, et sa place la Lanterne des Égarés.'],
  ['5.13', 'Donjon', 'Défi de la semaine : les monstres montent étage après étage, et moins d\'énergie gratuite.'],
  ['5.12', 'Donjon', 'Les reliques tiennent sur une ligne ; « +n » ouvre le sac avec toutes leurs explications.'],
  ['5.11', 'Donjon', 'Les cartes de la main restent petites : texte court dessus, le texte entier en touchant la carte.'],
  ['5.10', 'Vallée', 'La crypte mène aux profondeurs : le défi de la semaine du Donjon et le classement du groupe. Le Donjon s\'ouvre depuis l\'accueil.'],
  ['5.09', 'Tous les jeux', 'Plus de sons : un air de défaite quand on perd, cartes mélangées, pions posés, et au Donjon l\'or, les coffres, les étages.'],
  ['5.08', 'Vallée', 'Les habitants vivent selon l\'heure, un potager derrière ta maison et les commandes du jour des habitants.'],
  ['5.07', 'Vallée', 'La balade : ton compagnon trouve des choses de saison, papillons et oiseaux, bruits de pas, l\'écran glisse au lieu de passer au noir.'],
  ['5.06', 'Tous les jeux', 'De vrais sons : cartes, dés, jetons, tuiles, coups du Donjon, fanfares de victoire.'],
  ['5.05', 'Donjon', 'Défi de la semaine : un donjon sans fin, le même pour tout le groupe. Jusqu\'à quel étage iras-tu ?'],
  ['5.04', 'Donjon', '32 nouvelles cartes : trois façons de jouer par classe. Et « Que veux-tu emporter ? » est plus clair.'],
  ['5.03', 'Sauvegarde', 'Sauvegarde en ligne : en changeant d\'appareil, ta partie la plus récente est reprise toute seule.'],
  ['5.02', 'Profil', 'Boutons toujours visibles : c\'est maintenant une appli à part, à installer depuis Chrome.'],
  ['5.01', 'Profil', 'Option « Boutons toujours visibles » : la marche à suivre est plus claire, et le mode actuel s\'affiche.'],
  ['5.00', 'Profil', 'Nouvelle option « Boutons du téléphone toujours visibles » (Moi › Écran) ; le bouton Quitter est retiré.'],
  ['4.99', 'Accueil', 'Quitter : si le téléphone refuse, une aide illustrée montre le geste pour sortir.'],
  ['4.98', 'Accueil', 'Bouton Quitter en haut à droite.'],
  ['4.97', 'Tarot', 'Pause « Prêt » aussi sur le dernier pli avant le score ; chien montré en grand.'],
  ['4.96', 'Dominos', 'Nouveau tapis : la chaîne tourne en serpentin, dominos ivoire à points de couleur (réglable), compagnons des joueurs, « Boudé ! » et « Domino ! ».'],
  ['4.95', 'Compagnon', 'La chaussette de Noël du calendrier de l\'Avent se pend au mur.'],
  ['4.94', 'Compagnon', 'Boutique de Noël : un calendrier de l\'Avent, 24 poches à surprises (étoiles, douceurs, décos, une carte de Donjon).'],
  ['4.93', 'Compagnon', 'Maison : douze couleurs de plus et des teintes brillantes (or, argent, cuivre, laques…) pour les meubles, murs et sols.'],
  ['4.92', 'Réseau', 'Le choix du serveur public ne dure plus qu\'un jour : ensuite, retour tout seul au serveur de Désdale.'],
  ['4.91', 'Compagnon', 'Pour arranger la maison, des flèches dans le coin de la pièce déplacent l\'objet choisi sans le cacher.'],
  ['4.90', 'Brilliant', 'Brilliant profite maintenant de tout ce qui est commun aux autres jeux.'],
  ['4.89', 'Compagnon', 'Avant d\'entrer pour la première fois dans la Vallée ou au Donjon, on choisit son compagnon.'],
  ['4.88', 'Accès', 'Un nouveau code d\'accès pour un espace de test à part.'],
  ['4.87', 'Accès', 'Plusieurs codes d\'entrée possibles : chaque code a ses propres salons et ses propres amis.'],
  ['4.86', 'Donjon', 'Nouveau lieu à l\'étage 2 : le Tripot des gobelins, où tout se joue aux dés (les 6 explosent !).'],
  ['4.85', 'Quartier', 'Le sapin du jardin est une fois et demie plus grand, celui de la place deux fois plus.'],
  ['4.84', 'Mon compagnon', 'Une clé des défis peut aussi agrandir une pièce, jusqu\'à 9 × 9.'],
  ['4.83', 'Statistiques', 'Tarot et Harmonie comptent enfin dans « Mes statistiques », le nombre de parties des fiches et le registre.'],
  ['4.82', 'Mon compagnon', 'Le bonhomme de neige ne va que dehors : au jardin, sinon dans la malle.'],
  ['4.81', 'Mon compagnon', 'Sapin et bonhomme de neige bien visibles : posés là où on les voit, la maison montre leur pièce.'],
  ['4.80', 'Vallée', 'Le quartier : les émotions de la bulle marchent toujours, même seul.'],
  ['4.79', 'Tous les jeux', 'La bulle 💬 lance des émotions sur l\'écran des joueurs de ta partie ; le chat est dans son menu.'],
  ['4.78', 'Accueil', 'Mes amis → Parties : le nombre de parties jouées à chaque jeu, tous joueurs réunis.'],
  ['4.78', 'Mon compagnon', 'Noël : un bonhomme de neige pour le jardin, à l\'écharpe teintable.'],
  ['4.77', 'Donjon', 'Nouvelle carte : le Pacte de sang (0 ⚡, perds 3 PV, +2 ⚡).'],
  ['4.76', 'Mahjong', 'Le plateau tient à l\'écran avec les barres du navigateur.'],
  ['4.75', 'Mahjong', 'Nouveau jeu : le mahjong solitaire, seul ou en course entre amis.'],
  ['4.74', 'Harmonie', 'Message clair quand rien n\'est jouable (toutes les colonnes réunies).'],
  ['4.73', 'Tarot', 'Poignée montrée au centre de la table, fermée par « OK ».'],
  ['4.72', 'Tarot', 'Le roi appelé sur sa propre ligne, en haut.'],
  ['4.71', 'Tarot', 'Bouton « Prêt » quand le chien est montré.'],
  ['4.70', 'Tarot', 'Cartes posées mieux réparties sur la table, bouton du donneur au bord.'],
  ['4.69', 'Tarot', 'La table garde la même taille pendant toute la partie.'],
  ['4.68', 'Tarot', 'Poignée : la valeur de chaque atout en grand.'],
  ['4.67', 'Tarot', 'Poignée montrée en grand, symboles des couleurs plus gros.'],
  ['4.66', 'Tarot', 'Atouts sur fond bleu nuit, bien distincts des autres cartes.'],
  ['4.65', 'Tarot', 'Le bouton « Prêt » après chaque pli marche aussi dans une partie déjà commencée.'],
  ['4.64', 'Tarot', 'Table façon Poker : chacun à sa place autour du tapis, son nom en permanence.'],
  ['4.63', 'Tarot', 'Bouton « Prêt » après chaque pli, tapis plus grand.'],
  ['4.62', 'Nouveau jeu', 'Tarot : à 3, 4 ou 5, entre amis ou contre l’ordinateur (4 niveaux).'],
  ['4.61', 'Harmonie', 'Bouton « Annuler » pour reprendre son dernier coup.'],
  ['4.60', 'Harmonie', 'Montagne en gris, Feuille en vert tendre : couleurs mieux distinctes.'],
  ['4.59', 'Harmonie', 'Jetons à plat, valeur en chiffre.'],
  ['4.58', 'Harmonie', 'Nouveau look : plateau en bois, jetons de porcelaine, cartes et cubes en relief.'],
  ['4.57', 'Nouveau jeu', 'Harmonie : remets de l’ordre dans ton plateau, seul ou entre amis.'],
  ['4.56', 'Donjon', 'Le carrefour : à chaque escalier, choisis le lieu de l’étage suivant.'],
  ['4.55', 'Donjon', 'Chaque lieu a sa salle (garde-manger, sarcophage, radeau, lac gelé…) et ton compagnon ouvre des caches murées.'],
  ['4.54', 'Donjon', 'Les élites ont un trait (Blindé, Vampire, Enragé, Riposte, Protecteur) et tous les boss ont deux phases.'],
  ['4.53', 'Vallée', 'Deux failles du jour à trouver, difficulté au choix, une relique à gagner pour le Donjon ; plus de récolte.'],
  ['4.52', 'Mon compagnon', 'Lits, tables, rangements, cuisine, rocking-chair, arcade, vitrine… pivotent aussi sur quatre côtés.'],
  ['4.51', 'Mon compagnon', 'Chaises, canapés, fauteuils et bancs pivotent sur quatre côtés : on peut les tourner dos à nous.'],
  ['4.50', 'Mon compagnon', 'Grande table, chaises toujours en vente chez Pipa, plantes en pot et deux fois plus de couleurs.'],
  ['4.49', 'Petit bac', 'On peut passer une lettre trop dure, et la vérification propose des exemples quand personne n\'a trouvé.'],
  ['4.48', 'Vallée', 'Dans le quartier, la croix est droite comme dans la Vallée : droite fait aller en bas à droite.'],
  ['4.46', 'Poker', 'Le journal montre les cartes de la main gagnante, et de celle qu\'elle a battue.'],
  ['4.45', 'Poker', 'À la fin d\'une main, on voit la main gagnante et contre quelle main elle a gagné, si on a vu ses cartes.'],
  ['4.44', 'Salon global', 'Les amis ne restent plus chacun de leur côté : un téléphone en secours revient vers les autres.'],
  ['4.43', 'Vallée', 'Quartier : le bas de l\'écran ne dépasse plus quand les barres reviennent un instant.'],
  ['4.42', 'Désdale', 'L\'appli installée s\'ouvre en plein écran, sans barres ni message pour en sortir.'],
  ['4.41', 'Vallée', 'Quartier : les maisons s\'affichent tout de suite, et la tienne est près du portail.'],
  ['4.40', 'Combien sur 10 ?', '15 nouveaux sujets (Mr Bean, Rabbi Jacob, les yo-yos, le cidre, les Gaulois…).'],
  ['4.39', 'Combien sur 10 ?', '15 nouveaux sujets (la Lune, Jeanne d\'Arc, le Loto, Pac-Man, les crêpes…).'],
  ['4.38', 'Combien sur 10 ?', 'Les sujets déjà vus sont retenus par tous les téléphones du salon : moins de répétitions.'],
  ['4.37', 'Combien sur 10 ?', 'Noms d\'équipe modifiables, nouvelle mise quand on change de sujet, questions à écarter pour toujours.'],
  ['4.36', 'Vallée', 'Quartier : croix à gauche ou à droite, barres du téléphone cachées comme dans la Vallée (bouton Options).'],
  ['4.35', 'Vallée', 'Le quartier des amis s\'ouvre par un portail : de vraies maisons à arranger, celles de tes amis autour.'],
  ['4.34', 'Vallée et maison', 'La lumière suit le vrai lever et coucher du soleil : crépuscule doré, nuit bleue.'],
  ['4.33', 'Vallée et maison', 'La météo de chez toi (pluie, neige, brouillard, vent), mêlée à la saison : à activer dans les Options.'],
  ['4.28', 'Accueil', 'Mes amis : « vu il y a… » sur sa propre ligne.'],
  ['4.27', 'Mon compagnon', 'Visite la maison d\'un ami même absent, et laisse-lui une lettre, un câlin ou un cadeau.'],
  ['4.26', 'Vallée', 'Le quartier montre la maison de chaque ami, même sans l\'avoir croisé.'],
  ['4.25', 'Accueil', 'Mes amis : qui joue à Désdale et les classements, même quand personne n\'est connecté.'],
  ['4.24', 'Mon compagnon', 'Pièce agrandie à la loupe : fais-la glisser du doigt pour la parcourir.'],
  ['4.23', 'Mon compagnon', 'Dans son panier, sa niche ou son château, il est vraiment dedans.'],
  ['4.22', 'Mon compagnon', '« Au panier ! » marche de nouveau, même la nuit : il y dort ensuite.'],
  ['4.21', 'Mon compagnon', 'Toute la page du compagnon prend le style du Donjon : bois sombre, parchemin et icônes dessinées.'],
  ['4.20', 'Mon compagnon', 'La maison passe en 3D : six pièces meublées, tes décos sur leur socle, tout s\'arrange au doigt, et Pipa vend meubles et habillage.'],
  ['4.13', 'Accueil', 'Sur l\'accueil, le bouton ou le geste retour ferme l\'appli au lieu de revenir sur les pages d\'avant.'],
  ['4.12', 'Poker', 'Chaque ordinateur a son caractère, s\'énerve après une grosse perte (😤) et ne réagit jamais tout à fait pareil.'],
  ['4.11', 'Poker', 'Montrer ou jeter ses cartes selon les règles, temps en arc, et les ordinateurs proposent d\'arrêter quand ils restent seuls.'],
  ['4.10', 'Poker', 'À 6 joueurs ou moins, les adversaires se répartissent en haut de la table, loin de toi.'],
  ['4.09', 'Poker', 'Les joueurs éliminés quittent la table et les autres se répartissent autour.'],
  ['4.08', 'Poker', 'À la table, les barres du téléphone se cachent (plein écran), comme au Donjon.'],
  ['4.07', 'Poker', 'Le niveau des ordinateurs n\'est plus affiché à la table.'],
  ['4.06', 'Poker', 'En portrait : mises, bouton et cartes du milieu ne sont plus cachés par les joueurs.'],
  ['4.05', 'Poker', 'Tournoi : les blindes peuvent monter toutes les N mains (par défaut quand le temps pour jouer est illimité).'],
  ['4.04', 'Poker', 'En paysage, ta mise ne se mêle plus à celle de ton voisin.'],
  ['4.03', 'Poker', 'En paysage : titre à droite, joueurs mieux espacés.'],
  ['4.02', 'Poker', 'Le paysage revient au choix pour les grandes tables ; retour en portrait à l\'arrêt de la table.'],
  ['4.01', 'Poker', 'Toutes les tables en portrait, jusqu\'à 9 ; seul, les ordinateurs suivent le nombre de places.'],
  ['4.00', 'Poker', 'Bilan de chaque main : les cartes de chacun, ce qu\'il a gagné ou perdu (option du menu).'],
  ['3.99', 'Poker', 'Nouveau : Texas Hold\'em, tournoi ou cash game, seul ou de 2 à 9, en étoiles ou gratuit.'],
  ['3.98', 'Lettres croisées', 'Règles : le nombre de chaque lettre dans le sac et ses points.'],
  ['3.97', 'Combien sur 10 ?', 'Téléphone déconnecté : plus de partie en double ni de retour en arrière.'],
  ['3.96', 'Combien sur 10 ?', 'Question mal formulée ou déjà jouée : les lecteurs peuvent en tirer une autre, même niveau.'],
  ['3.95', 'Vallée', 'Carte : lieux découverts plus grands ; fais-la glisser au doigt, elle se recentre quand tu bouges.'],
  ['3.94', 'Donjon', 'Le Grimoire des Terres se consulte dans « Mon héros ».'],
  ['3.93', 'Donjon', 'Texte des cartes plus grand dans le choix du butin et le Grimoire.'],
  ['3.92', 'Donjon', 'Ton sac s’ouvre en touchant ton portrait (le bouton sac en double est retiré).'],
  ['3.91', 'Donjon', 'En combat, le chiffre de ton énergie est bien centré dans son rond.'],
  ['3.90', 'Donjon', 'Cartes : la couleur dit la nature, la gemme du coin (une forme par niveau) dit la rareté.'],
  ['3.89', 'Donjon', 'Le niveau des cartes se voit mieux : gemme dans le coin et cadre bleu, doré ou irisé.'],
  ['3.88', 'Donjon', 'À l’entrée du donjon, une fenêtre te demande ce que tu emportes (carte du Grimoire, fioles).'],
  ['3.87', 'Donjon', '« Abandonner et recommencer à zéro » remarche dans l’onglet Partie.'],
  ['3.86', 'Donjon', 'Barres du téléphone : le toucher qui les recache est enfin pris en compte.'],
  ['3.85', 'Donjon', 'Barres du téléphone : meilleure reprise après un passage dans une autre appli.'],
  ['3.84', 'Donjon', 'Les barres du téléphone se recachent au premier toucher après un passage dans une autre appli.'],
  ['3.83', 'Donjon', 'Ma semaine, Mon héros et leurs fenêtres aux couleurs du donjon.'],
  ['3.82', 'Donjon', 'Les 3 lieux du prochain donjon se voient avant de partir, dans une carte de départ toute neuve.'],
  ['3.81', 'Donjon', 'Un ami se bat dans la pièce voisine ? Tu peux le rejoindre tout de suite.'],
  ['3.80', 'Donjon', 'La Tour de l\'horloge à l\'étage 3 : 4 ⚡ mais 4 cartes, des monstres qui volent tes cartes ou remontent le temps.'],
  ['3.79', 'Donjon', 'Les Forges à l\'étage 3, un boss en deux phases, et un choix des reliques plus clair en fin de donjon.'],
  ['3.78', 'Donjon', 'Onglet Partie rangé : tout pour partir en haut, Ma semaine et Mon héros en tuiles.'],
  ['3.77', 'Vallée', 'Hutte et établi : « Il manque » montre les vrais dessins des ingrédients.'],
  ['3.75', 'Toute l\'appli', 'Le geste retour du téléphone propose l\'accueil au lieu de revenir en arrière et de perdre une avancée.'],
  ['3.74', 'Jeux', 'Onglet Partie : bouton « Abandonner la partie en cours » pour le jeu seul, le même partout.'],
  ['3.73', 'Yams', 'Bouton pour abandonner la partie (seul) ou quitter le salon, en haut de l\'écran de jeu.'],
  ['3.72', 'Donjon', 'Le bouton Fin du tour annonce l\'armure de la Cape de voyage et du Cœur de pierre.'],
  ['3.71', 'Les Terres', 'Sanctuaire au boss de la semaine, composants rares, et le Grimoire : cartes rares pour le Donjon.'],
  ['3.70', 'La Vallée', 'La carte entière suit quand on passe la Porte des brumes.'],
  ['3.69', 'La Vallée', 'Les Terres ont un nom à chaque saison ; le titre ne cache plus la carte.'],
  ['3.68', 'La Vallée', 'Menu : tuile « Accueil de Désdale » ; Discuter passe dans Options.'],
  ['3.67', 'La Vallée', 'Menu ☰ en tuiles dessinées ; son, croix et plein écran rangés dans Options.'],
  ['3.66', 'La Vallée', 'Mon livre des trésors (menu ☰) : tous les souvenirs trouvés, et des indices pour ceux qui restent.'],
  ['3.65', 'Expédition', 'Nouveau campement dans les Terres : l\'Île aux trésors, questions de géographie et un boss aux Dominos.'],
  ['3.64', 'Donjon', 'Nouveau lieu à l\'étage 2 : la Bibliothèque interdite, où la 3e carte du tour est gratuite.'],
  ['3.63', 'Expédition', 'Nouveau campement dans les Terres : le Château fort, questions d\'histoire et un boss à l\'Assaut.'],
  ['3.62', 'La Vallée', 'Des icônes dessinées remplacent les émojis sur la carte, dans les menus et les fenêtres.'],
  ['3.61', 'Expédition', 'Les expéditions partent maintenant des campements des Terres de la saison, dans la Vallée.'],
  ['3.60', 'La Vallée', 'Deux failles du Donjon s\'ouvrent dans les Terres à chaque saison : un étage, un boss, une récompense.'],
  ['3.59', 'La Vallée', 'Les rumeurs du lundi : 3 trésors cachés chaque semaine dans les Terres, et ton carnet de voyage (menu ☰).'],
  ['3.58', 'La Vallée', 'Dans les Terres : des feux de camp à allumer pour voyager, une tour de guet, un hameau et sa cartographe ; la carte entière d\'un toucher (🗺️).'],
  ['3.57', 'La Vallée', 'La Porte des brumes, au bord du ruisseau : un monde nouveau à explorer à chaque saison.'],
  ['3.56', 'La Vallée', 'En changeant d\'écran, ton compagnon ne glisse plus d\'un bord à l\'autre.'],
  ['3.55', 'La Vallée', 'Les coulisses de la carte se préparent à un monde bien plus grand : rien ne change pour toi.'],
  ['3.54', 'La Vallée', 'La montagne, derrière la cabane de l\'ermite : bats le Yéti au Cieljo pour ouvrir le col, puis aide Gaspard aux alpages.'],
  ['3.53', 'La Vallée', 'Un marais au bout du bosquet : Bruno répare sa passerelle, Rainette la passeuse attend tes lucioles, et un coffre dort sur l\'îlot.'],
  ['3.52', 'La Vallée', 'En fonçant dans un ami, le menu ne se choisit plus tout seul ; deux sourires de plus dans les émotions.'],
  ['3.51', 'La Vallée', 'Tes amis connectés apparaissent dans la Vallée : salue-les, visite leur maison dans le nouveau quartier, descendez ensemble au Donjon.'],
  ['3.50', 'La Vallée', 'Récolte du bois, des pierres, des plantes et des cristaux ; fabrique de la déco, des fioles pour le Donjon et des outils (quête de Bruno).'],
  ['3.49', 'La Vallée', 'Habillée comme le Donjon (lanternes, torches, pavés) ; un toucher bref sur la croix fait un pas.'],
  ['3.48', 'La Vallée', 'Nouveau : la Vallée de Désdale ! Promène-toi avec ton compagnon, aide les habitants du village, et descends au Donjon par la crypte.'],
  ['3.47', 'Donjon', 'Nouvelles cartes 💫 Assommer (le monstre perd son prochain coup) et 📌 Prévoyance (garder sa main), relique 🔖 Marque-page.'],
  ['3.46', 'Ma sauvegarde', 'Sauvegarde en ligne facultative, chiffrée sur ton téléphone avec ton code de récupération.'],
  ['3.45', 'Ma sauvegarde', '« Envoyer le fichier… » fonctionne aussi sur Android (sinon, le fichier est téléchargé).'],
  ['3.44', 'Donjon', 'Monstres de la Grotte de glace redessinés, plus détaillés.'],
  ['3.43', 'Donjon', 'Nouveau lieu au 2e étage : la Grotte de glace ❄️ (une carte de ta main gèle à chaque tour, boss le Dragon de givre).'],
  ['3.42', 'Donjon', 'Nouveau lieu au 1er étage : la Rivière souterraine 🌊 (marée haute un tour sur deux, boss la Pieuvre). Les messages importants (coffre maudit, trouvailles…) restent à l\'écran jusqu\'à « OK ».'],
  ['3.41', 'Donjon', 'Un nouveau lieu au 1er étage, tiré au hasard : la Champignonnière 🍄 (6 monstres, boss le Grand Mycélium, règle « Spores » : garde de l\'armure).'],
  ['3.40', 'Donjon', 'Choisis ton chemin : le plan montre les pièces voisines, une pièce à risque par étage (défi, trésor piégé, coffre maudit) ; 12 événements et 16 reliques de plus.'],
  ['3.39', 'Donjon', 'Journal du combat détaillé : qui fait quoi sur qui et combien, dégâts en rouge, soins en vert, le reste en violet.'],
  ['3.38', 'Donjon', 'Main de 6 cartes et plus : le descriptif de chaque carte est de nouveau visible.'],
  ['3.37', 'Donjon', 'À plusieurs : les barres de vie des amis en haut du combat et à côté de la croix ; vibrations selon la force du coup reçu.'],
  ['3.36', 'Donjon', 'Combats dans un vrai décor (mur, sol, torches selon l\'étage), monstres qui bougent, main de 6 cartes et plus lisible, marchand, autel et feu redessinés.'],
  ['3.35', 'Mon compagnon', 'Boutique : 30 nouveaux articles, cabine d\'essayage, lunettes avec un chapeau, dessins retouchés.'],
  ['3.34', 'Donjon', 'Ma semaine : le plus haut niveau tenté (meilleur étage, boss vaincus, victoires, essais) et le dernier donjon.'],
  ['3.33', 'Donjon', 'À plusieurs, une bulle sur le héros d\'un ami qui choisit (butin, marchand, feu…) ou regarde ailleurs ; « Passer » le butin se confirme d\'un 2e toucher.'],
  ['3.32', 'Donjon', 'Voyant de liaison à plusieurs (vert, orange, rouge) avec le détail au toucher, et « Relancer la liaison » dans le menu.'],
  ['3.31', 'Donjon', 'Entrée en combat : une fenêtre à toucher avant de jouer, pour ne plus finir son tour par erreur avec le doigt encore sur la croix.'],
  ['3.30', 'Donjon', 'Le héros de la semaine : paquet, reliques et PV gardés d\'un donjon à l\'autre ; Héroïque et Mythique bien plus durs.'],
  ['3.29', 'Donjon', 'Ma semaine : difficultés à ouvrir, trophées et éclats gardés jusqu\'à dimanche.'],
  ['3.28', 'Donjon', 'Reconnexion plus sûre après un passage dans une autre appli ; plus de recherche Google au doigt appuyé.'],
  ['3.27', 'Donjon', 'Les coups annoncés des monstres affichent le même chiffre sur tous les téléphones.'],
  ['3.26', 'Donjon', 'À plusieurs : coups de zone moins violents, monstres à la taille du combat, petit soin après chaque victoire.'],
  ['3.25', 'Donjon', 'La difficulté reste affichée pendant l\'exploration et les combats ; plan plus dégagé.'],
  ['3.24', 'Donjon', 'Le péril devient la clé mythique, en Mythique seulement ; la Ruse moins forte à plusieurs.'],
  ['3.23', 'Donjon', 'Trois difficultés : Normal, Héroïque, Mythique, avec plus de poussières d\'étoile quand c\'est dur.'],
  ['3.22', 'Donjon', 'À plusieurs, les monstres sont plus solides et frappent plus fort.'],
  ['3.21', 'Donjon', 'Butin, clés et portes s\'annoncent à côté de la croix, plus sur la carte.'],
  ['3.20', 'Accueil', 'Le donjon a son entrée sous ton compagnon ; l\'Expédition se range comme les autres jeux.'],
  ['3.19', 'Donjon', 'Le bouton Quitter passe dans le menu ☰.'],
  ['3.18', 'Donjon', 'Le coup annoncé du boss n\'est plus coupé en haut de l\'écran.'],
  ['3.17', 'Donjon', 'Plan de l\'étage en entier dans un cadre, croix plus compacte.'],
  ['3.16', 'Donjon', 'Fiche du compagnon plus claire, tous les objets visibles, sac détaillé.'],
  ['3.15', 'Donjon', 'Plein écran avec le plan de l\'étage, pour l\'immersion.'],
  ['3.14', 'Donjon', 'Nouveau look : monstres dessinés, cartes en parchemin, torches.'],
  ['3.13', 'Donjon', 'Nouveau donjon : 3 étages, combats de cartes à énergie, butin, marchand et périls.'],
  ['3.12', 'Cieljo', 'Fin de manche : on voit d\'abord les grilles dévoilées, puis les scores.'],
  ['3.11', 'Cieljo', 'Une colonne identique révélée en fin de manche part aussi.'],
  ['3.10', 'Cieljo', 'Nouveau jeu de cartes : le plus petit total gagne, seul ou de 2 à 8.'],
  ['3.09', 'Combien sur 10 ?', '15 nouveaux sujets : 3 390 questions.'],
  ['3.08', 'Combien sur 10 ?', '17 nouveaux sujets : 3 240 questions.'],
  ['3.07', 'Combien sur 10 ?', '20 nouveaux sujets : 3 070 questions.'],
  ['3.06', 'Combien sur 10 ?', '41 nouveaux sujets : 2 870 questions.'],
  ['3.05', 'Combien sur 10 ?', '46 nouveaux sujets : 2 460 questions, et des corrections.'],
  ['3.04', 'Combien sur 10 ?', '55 nouveaux sujets : 2 000 questions au total.'],
  ['3.03', 'Accueil', 'Les nouveaux jeux passent en haut de la liste.'],
  ['3.02', 'Accueil', 'Le badge Nouveau reste 10 jours sur chaque téléphone.'],
  ['3.01', 'Combien sur 10 ?', 'Jugement annulable, explications du vrai ou faux, mise de 3 plus piégeuse.'],
  ['3.00', 'Chinchón', 'Nouveau jeu de cartes espagnol, seul ou de 2 à 4.'],
  ['2.99', 'Appli', 'Mode avion : l\'accueil et le bouton Jeux s\'ouvrent de nouveau.'],
  ['2.98', 'Combien sur 10 ?', 'Défis : points à cocher puis validation. Le compagnon sert de pion.'],
  ['2.97', 'Combien sur 10 ?', '31 sujets réécrits, niveaux 4 et 5 parfois plus durs, erreurs corrigées.'],
  ['2.96', 'Combien sur 10 ?', 'Questions refaites dans l\'esprit du jeu, challenges jusqu\'à 10 cases.'],
  ['2.95', 'Combien sur 10 ?', 'Bouton « question douteuse », finale en niveau 6 ou 7, 24 sujets plus décalés.'],
  ['2.94', 'Combien sur 10 ?', 'Niveaux 8 à 10 bien plus durs et 18 sujets rigolos en plus.'],
  ['2.93', 'Combien sur 10 ?', 'Challenges : on avance d\'une case par bonne réponse. Plateau sans route noire.'],
  ['2.92', 'Combien sur 10 ?', 'Nouveau plateau, deux fois plus de sujets, niveaux 8 à 10 plus durs, challenges lus à voix haute.'],
  ['2.91', 'Combien sur 10 ?', 'Nouveau plateau de nuit, et l\'équipe qui joue écoute la question sans la lire.'],
  ['2.90', 'Combien sur 10 ?', 'Chacun sur son téléphone en salon, plateau en chemin de cases rondes, questions plus drôles.'],
  ['2.89', 'Nouveau jeu', '« Combien sur 10 ? » : quiz en équipes, lu à voix haute, sur un seul téléphone (premier essai).'],
  ['2.88', 'Mon compagnon', '« Quoi de neuf ? » prévient aussi quand une boutique de fête ouvre (Noël dès le 1er décembre).'],
  ['2.87', 'Désdale', 'Cette petite fenêtre : un résumé de ce qui change à chaque mise à jour.'],
  ['2.86', 'Mon compagnon', 'Il va dans son panier, sa niche, son coussin ou son château : bouton « Au panier ! » dans la pièce.'],
  ['2.85', 'Lettres croisées', 'Le dictionnaire est maintenant la liste officielle (ODS).'],
  ['2.84', 'Lettres croisées', 'Nouveau niveau Confirmé, et « Mon lexique » pour accepter ou refuser un mot.'],
  ['2.83', 'Désdale', 'L\'appli s\'ouvre même avec une connexion faible ou sans réseau.'],
  ['2.82', '7 piliers', 'Classique : cartes et merveilles du jeu d\'origine, faces A et B.']
];
// Les nouveautés pas encore vues sur ce téléphone (5 au plus). Première installation : rien à montrer.
function nouveautesAVoir() {
  var vu = lireStockage('desdale-version-vue');
  if (!vu) {
    var dejaLa = lireStockage('desdale-profil') || lireStockage('compagnon-animal') || lireStockage('desdale-stats');
    if (!dejaLa) { ecrireStockage('desdale-version-vue', VERSION); return []; }
    vu = '0';
  }
  return NOUVEAUTES.filter(n => parseFloat(n[0]) > parseFloat(vu)).slice(0, 5);
}
function nouveautesVues() { ecrireStockage('desdale-version-vue', VERSION); }

// ---------- Stockage local ----------
// ---------- Mode simple (personnes âgées, choix de l'utilisateur) et « Mes jeux » : réglés depuis le menu du compte de l'accueil ----------
function modeSimple() { return lireStockage('desdale-simple') === true; }
function jeuxCaches() { var c = lireStockage('desdale-jeux-caches'); return Array.isArray(c) ? c : []; }

function lireStockage(cle) {
  try { var t = localStorage.getItem(cle); return t ? JSON.parse(t) : null; } catch (e) { return null; }
}
function ecrireStockage(cle, val) {
  // 5.72 (demandé par l'utilisateur) : les salons des invitations ne vont pas dans la liste des salons connus (elle deviendrait vite trop lourde)
  if (cle === 'brillant-salons' && Array.isArray(val)) val = val.filter(n => !estSalonInvitation(n));
  try { localStorage.setItem(cle, JSON.stringify(val)); } catch (e) { /* stockage indisponible */ }
}
// Salons ouverts par une invitation (accueil simple « Inviter… » ou bandeau « Rejoindre ») : retenus à part, les 30 derniers
function noterSalonInvitation(nom) {
  var l = lireStockage('desdale-salons-invites') || [], s = String(nom).toLowerCase();
  if (l.indexOf(s) < 0) { l.unshift(s); try { localStorage.setItem('desdale-salons-invites', JSON.stringify(l.slice(0, 30))); } catch (e) {} }
  var c = lireStockage('brillant-salons');   // et retiré de la liste des salons connus s'il y était déjà
  if (Array.isArray(c) && c.some(n => String(n).toLowerCase() === s)) ecrireStockage('brillant-salons', c);
}
function estSalonInvitation(nom) { var l = lireStockage('desdale-salons-invites'); return Array.isArray(l) && l.indexOf(String(nom).toLowerCase()) >= 0; }
function effacerStockage(cle) {
  try { localStorage.removeItem(cle); } catch (e) {}
}
function nouvelId() { return Math.random().toString(36).slice(2, 10); }

// Identité du joueur (joueur.js, chargé juste avant) : permet à l'hôte de reconnaître un joueur qui revient,
// et range classements et scores. Elle suit la sauvegarde d'un téléphone à l'autre (voir joueur.js).
var clientId = window.Joueur ? Joueur.id : lireStockage('brillant-client-id');
if (!clientId) { clientId = nouvelId() + nouvelId(); ecrireStockage('brillant-client-id', clientId); }

// ---------- Un seul salon à la fois ----------
// Chaque jeu garde en mémoire son salon en cours (et s'y reconnecte tout seul). Quand on entre dans un salon,
// on oublie ceux des autres jeux : sinon le téléphone peut rester accroché à une ancienne partie.
const SALONS_JEUX = { brilliant: 'brillant-sauvegarde-v1', yams: 'yams-sauvegarde', backgammon: 'bg-sauvegarde', assaut: 'assaut-sauvegarde', bataille: 'bataille-sauvegarde', gribouille: 'gribouille-sauvegarde', petitbac: 'petitbac-sauvegarde', agents: 'agents-sauvegarde', quatre: 'quatre-sauvegarde', domino: 'domino-sauvegarde', lettres: 'lettres-sauvegarde', donjon: 'donjon-sauvegarde', joyaux: 'joyaux-sauvegarde', dix: 'dix-sauvegarde', chinchon: 'chinchon-sauvegarde', cieljo: 'cieljo-sauvegarde', poker: 'poker-sauvegarde', harmonie: 'harmonie-sauvegarde', tarot: 'tarot-sauvegarde', whist: 'whist-sauvegarde', mahjong: 'mahjong-sauvegarde', minigolf: 'minigolf-sauvegarde' };
function oublierSalonDuJeu(jeu) {
  var cle = SALONS_JEUX[jeu], sv = lireStockage(cle);
  if (!sv || !sv.role) return false;
  if (jeu === 'brilliant') { ecrireStockage(cle, { pseudo: sv.pseudo }); return true; }   // Brilliant : grille de salon effacée, comme en quittant
  sv.role = null; sv.salon = ''; sv.pub = null; sv.pubHote = null; sv.salle = null; sv.jeuHote = null;
  if (!(sv.etat && sv.etat.solo)) sv.etat = null;
  ecrireStockage(cle, sv);
  return true;
}
// Salon abandonné (demandé par l'utilisateur) : laissé plus de 6 h, ou partie finie sans rien depuis 30 min, il n'est plus repris
// au retour : on retrouve le choix « À plusieurs » / « Seul ». Chaque jeu note dans sa sauvegarde t (dernière écriture) et fini.
const SALON_OUBLI = 6 * 3600000, SALON_FINI_OUBLI = 30 * 60000;
function salonPerime(sv) {
  if (!sv || !sv.role) return false;
  var age = Date.now() - (sv.t || 0);
  return age > SALON_OUBLI || (!!sv.fini && age > SALON_FINI_OUBLI);
}
function oublierSalonsPerimes() {
  Object.keys(SALONS_JEUX).forEach(j => { if (salonPerime(lireStockage(SALONS_JEUX[j]))) oublierSalonDuJeu(j); });
}
oublierSalonsPerimes();   // au chargement de chaque page, avant que l'accueil ou le jeu ne reprenne un salon
// ================== SAUVEGARDE (pour retrouver ses données sur un autre téléphone ou navigateur) ==================
// Un fichier JSON avec les données de Désdale de ce téléphone : compagnon, étoiles, maison, records, réglages, profil…
// Jamais dedans : la clé d'accès (il faut retaper le code sur le nouveau téléphone), l'identifiant propre à ce téléphone,
// le déverrouillage admin, et les parties en salon en cours (elles appartiennent à ce téléphone-ci).
// Déménagement de GitHub Pages vers Cloudflare (Worker « demodes ») : sur l'ancienne adresse, l'accueil propose d'emporter ses données
// (« ouvert » passe à true quand la nouvelle adresse est en ligne)
var DEMENAGEMENT = { ouvert: true, ancienHote: 'padpanik.github.io', nouvelle: 'https://demodes.desdale.workers.dev/' };

var Sauvegarde = (function () {
  var NOTRES = /^(brillant|desdale|compagnon|expedition|yams2?|bg|assaut|bataille|gribouille|petitbac|agents|quatre|domino|lettres|donjon|joyaux|dix|chinchon|cieljo|poker|harmonie|tarot|whist|mahjong|minigolf|vallee)-/;
  var EXCLUES = ['brillant-acces', 'brillant-client-id', 'desdale-admin', 'desdale-admin-serveur', 'minigolf-sets', 'desdale-nuage', 'desdale-registre-etat', 'desdale-registre-cache', 'desdale-registre-adresse', 'desdale-meteo', 'desdale-meteo-pos'];
  function gardee(k) { return NOTRES.test(k) && EXCLUES.indexOf(k) === -1 && !/-sauvegarde(-v1)?$/.test(k) && !/-prive$/.test(k); }
  function cles() { var l = []; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (gardee(k)) l.push(k); } } catch (e) {} return l.sort(); }
  function creer() {
    var d = {};
    cles().forEach(function (k) { d[k] = localStorage.getItem(k); });
    return { app: 'desdale', format: 1, version: VERSION, date: new Date().toISOString(), donnees: d };
  }
  // Ce que contient une sauvegarde, en clair (pour la fenêtre de confirmation)
  function resume(s) {
    var d = s.donnees || {}, lire = function (k) { try { return JSON.parse(d[k]); } catch (e) { return null; } };
    var a = lire('compagnon-animal'), p = lire('desdale-profil');
    return { date: s.date, compagnon: a && a.nom ? a.nom : '', etoiles: lire('compagnon-etoiles') || 0, pseudo: p && p.pseudo ? p.pseudo : '', nb: Object.keys(d).length };
  }
  function lireFichier(texte) {
    var s = JSON.parse(texte);
    if (!s || s.app !== 'desdale' || typeof s.donnees !== 'object') throw new Error('Ce fichier n\'est pas une sauvegarde de Désdale.');
    return s;
  }
  // Remplace les données de ce téléphone par celles de la sauvegarde
  function restaurer(s) {
    cles().forEach(function (k) { localStorage.removeItem(k); });
    var n = 0;
    Object.keys(s.donnees).forEach(function (k) { if (gardee(k) && typeof s.donnees[k] === 'string') { localStorage.setItem(k, s.donnees[k]); n++; } });
    return n;
  }
  return { creer: creer, resume: resume, lireFichier: lireFichier, restaurer: restaurer, gardee: gardee };
})();

// ================== SAUVEGARDE EN LIGNE (facultative) ==================
// Choisie par le joueur dans « Ma sauvegarde ». Le joueur reste maître de ses données :
// - tout est chiffré sur le téléphone (AES-GCM) avec une clé tirée de son code de récupération ;
//   le serveur (Worker « desdale-sauvegarde », voir serveur-sauvegarde/) ne garde qu'un texte illisible ;
// - le code n'est gardé que sur ce téléphone (`desdale-nuage`, jamais dans le fichier de sauvegarde) ;
// - il peut tout arrêter et effacer la copie en ligne quand il veut.
// Envoi automatique : au plus toutes les 15 min pendant qu'on joue, et à chaque passage en arrière-plan,
// seulement si quelque chose a changé (quota gratuit de Cloudflare : 1 000 écritures par jour).
// Plusieurs appareils, un seul à la fois (5.03, demandé par l'utilisateur) : la copie en ligne porte un numéro de version.
// À l'ouverture de chaque page (et au retour après une minute en arrière-plan), l'appareil regarde si un autre a envoyé
// depuis : si rien n'a été joué ici entre-temps, il reprend tout seul la copie en ligne ; sinon il demande laquelle garder.
// Un envoi parti d'une vieille version est refusé par le serveur : un appareil en retard n'écrase jamais le travail d'un autre.
// Ne remplace pas une sauvegarde locale (fichier) : le serveur peut perdre ses données ou fermer.
var Nuage = (function () {
  var ADRESSE = 'https://desdale-sauvegarde.desdale.workers.dev';
  var CLE = 'desdale-nuage';                       // { code, actif, dernier, emp, h, n, taille, erreur }
  var ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 signes, sans I, O, 0, 1 (faciles à confondre)
  var INTERVALLE = 15 * 60 * 1000, ECART = 35 * 1000;   // le serveur refuse plus d'un envoi toutes les 30 s
  var A_POSER = 'desdale-nuage-a-poser', REPRIS = 'desdale-nuage-repris';   // sessionStorage : reprise à poser au prochain chargement
  var APPAREIL = window.Joueur ? Joueur.appareil : '';
  // Clés qui changent toutes seules (chat, carnet des pseudos, derniers salons…) : elles ne comptent pas comme « joué sur cet appareil »
  var SANS_IMPORTANCE = /^(desdale-noms|desdale-chat|desdale-chat-lus|desdale-bulle-y|desdale-dernier-jeu|desdale-nouveaux-vus)$|-dernier-salon$/;
  var derives = {}, enCours = null, bloque = false;

  function adresse() { var a = lireStockage('desdale-nuage-adresse'); return typeof a === 'string' && a ? a : ADRESSE; }   // essais : serveur local
  function etat() { return lireStockage(CLE) || {}; }
  function ecrire(e) { ecrireStockage(CLE, e); try { window.dispatchEvent(new CustomEvent('desdale-nuage')); } catch (x) {} }
  function possible() { return !!(window.crypto && crypto.subtle && window.fetch && window.TextEncoder); }

  // Code de récupération : 20 signes (100 bits), lus par groupes de 5
  function nouveauCode() {
    var o = crypto.getRandomValues(new Uint8Array(20)), c = '';
    for (var i = 0; i < 20; i++) c += ALPHABET[o[i] & 31];
    return formater(c);
  }
  function nettoyer(code) {
    return String(code || '').toUpperCase().split('').filter(function (x) { return ALPHABET.indexOf(x) !== -1; }).join('');
  }
  function formater(c) { c = nettoyer(c); return (c.match(/.{1,5}/g) || []).join('-'); }
  function codeValide(code) { return nettoyer(code).length === 20; }

  function hex(b) { return Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function b64(octets) { var s = '', b = new Uint8Array(octets); for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
  function deb64(t) { var s = atob(t), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }

  // Du code : identifiant (où est rangée la sauvegarde), jeton (droit d'écrire) et clé de chiffrement
  function deriver(code) {
    var c = nettoyer(code);
    if (derives[c]) return derives[c];
    var enc = new TextEncoder();
    derives[c] = crypto.subtle.importKey('raw', enc.encode(c), 'PBKDF2', false, ['deriveBits'])
      .then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('desdale-nuage-v1'), iterations: 150000 }, k, 512); })
      .then(function (bits) {
        var b = new Uint8Array(bits);
        return crypto.subtle.importKey('raw', b.slice(32, 64), 'AES-GCM', false, ['encrypt', 'decrypt']).then(function (cle) {
          return { id: hex(b.slice(0, 16)), jeton: hex(b.slice(16, 32)), cle: cle };
        });
      });
    derives[c].catch(function () { delete derives[c]; });
    return derives[c];
  }

  // Compression si le navigateur sait faire (Chrome 80+, Safari 16.4+)
  function compresser(texte) {
    if (!window.CompressionStream) return Promise.resolve({ z: 0, o: new TextEncoder().encode(texte) });
    var flux = new Blob([texte]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Response(flux).arrayBuffer().then(function (a) { return { z: 1, o: new Uint8Array(a) }; });
  }
  function decompresser(octets, z) {
    if (!z) return Promise.resolve(new TextDecoder().decode(octets));
    if (!window.DecompressionStream) return Promise.reject(new Error('Ce navigateur ne sait pas lire cette sauvegarde.'));
    var flux = new Blob([octets]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(flux).text();
  }
  // Empreinte de chaque clé (FNV-1a, rapide et synchrone) : pour savoir ce qui a changé ici depuis la dernière synchronisation
  function fnv(t) { var h = 0x811c9dc5; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); } return ('0000000' + (h >>> 0).toString(16)).slice(-8); }
  function empreintes(donnees) { var h = {}; Object.keys(donnees).sort().forEach(function (k) { h[k] = fnv(String(donnees[k])); }); return h; }
  function resumeEmp(h) { return fnv(JSON.stringify(h)); }
  function ici() { return empreintes(Sauvegarde.creer().donnees); }
  // Clés qui comptent, changées sur cet appareil depuis la dernière synchronisation (envoi ou reprise)
  function changeesIci(h, e) {
    var ref = e.h || {}, l = [];
    Object.keys(h).forEach(function (k) { if (ref[k] !== h[k]) l.push(k); });
    Object.keys(ref).forEach(function (k) { if (!(k in h)) l.push(k); });
    return l.filter(function (k) { return !SANS_IMPORTANCE.test(k); });
  }

  // methode 'ETAT' : seulement le numéro de version de la copie en ligne
  function requete(methode, d, corps, extra) {
    var h = { 'Authorization': 'Bearer ' + d.jeton };
    if (corps) h['Content-Type'] = 'application/json';
    if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
    return fetch(adresse() + '/s/' + d.id + (methode === 'ETAT' ? '?etat' : ''), {
      method: methode === 'ETAT' ? 'GET' : methode, cache: 'no-store', headers: h, body: corps
    }).then(function (r) {
      if (r.ok) return r.text().then(function (t) { return { texte: t, version: r.headers.get('X-Version') }; });
      return r.json().catch(function () { return {}; }).then(function (info) {
        var e = new Error(r.status === 404 ? 'Aucune sauvegarde en ligne pour ce code.' : r.status === 403 ? 'Ce code ne donne pas accès à cette sauvegarde.'
          : r.status === 409 ? 'Une version plus récente vient d\'un autre appareil.'
          : r.status === 429 ? 'Envoi trop rapproché, nouvel essai plus tard.' : r.status === 413 ? 'Sauvegarde trop grande pour le serveur.' : 'Le serveur de sauvegarde ne répond pas (' + r.status + ').');
        e.statut = r.status; e.info = info; throw e;
      });
    }, function () { throw new Error('Pas de connexion au serveur de sauvegarde.'); });
  }

  // Envoie la sauvegarde de ce téléphone. force = sans attendre ni un changement ; sortie = passage en arrière-plan
  // (on n'attend pas les 15 min : c'est peut-être le moment où l'on change d'appareil).
  function envoyer(force, sortie) {
    var e = etat();
    if (!e.actif || !e.code || !possible()) return Promise.resolve(false);
    if (bloque) return Promise.resolve(false);           // une version plus récente attend : on ne l'écrase pas
    if (!force && e.dernier && Date.now() - e.dernier < (sortie ? ECART : INTERVALLE)) return Promise.resolve(false);
    if (enCours) return enCours;
    var s = Sauvegarde.creer(), texte = JSON.stringify(s), h = empreintes(s.donnees), emp = resumeEmp(h);
    if (!force && emp === e.emp) return Promise.resolve(false);   // rien n'a changé depuis le dernier envoi
    enCours = deriver(e.code).then(function (d) {
      return compresser(texte).then(function (c) {
        var iv = crypto.getRandomValues(new Uint8Array(12));
        return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, d.cle, c.o).then(function (chiffre) {
          var paquet = JSON.stringify({ v: 1, z: c.z, iv: b64(iv), d: b64(chiffre) });
          return requete('PUT', d, paquet, { 'X-Base': e.n == null ? '' : String(e.n), 'X-Appareil': APPAREIL }).then(function (r) {
            var e2 = etat(), j = {};
            if (e2.code !== e.code) return false;           // arrêté ou changé pendant l'envoi
            try { j = JSON.parse(r.texte) || {}; } catch (x) {}
            if (typeof j.n === 'number') e2.n = j.n;
            e2.dernier = Date.now(); e2.emp = emp; e2.h = h; e2.taille = paquet.length; delete e2.erreur; ecrire(e2);
            return true;
          });
        });
      });
    }).catch(function (err) {
      var e2 = etat(), i = err.info || {};
      if (err.statut === 409 && e2.code === e.code) {
        // Réponse de notre propre envoi perdue (réseau coupé) : c'est bien notre version, on reprend son numéro
        if (i.a && i.a === APPAREIL && i.n === (e.n || 0) + 1) { e2.n = i.n; ecrire(e2); enCours = null; return envoyer(true); }
        bloque = true;
        resoudre(i, empreintes(s.donnees));
        return false;
      }
      if (e2.code === e.code && e2.actif && err.statut !== 429) { e2.erreur = err.message || String(err); e2.erreurT = Date.now(); ecrire(e2); }
      throw err;
    }).then(function (r) { enCours = null; return r; }, function (err) { enCours = null; throw err; });
    return enCours;
  }

  // Lit la sauvegarde rangée sous ce code (sur n'importe quel téléphone)
  function lire(code) {
    if (!possible()) return Promise.reject(new Error('Ce navigateur ne permet pas la sauvegarde en ligne.'));
    if (!codeValide(code)) return Promise.reject(new Error('Le code doit avoir 20 signes (4 groupes de 5).'));
    return deriver(code).then(function (d) {
      return requete('GET', d).then(function (r) {
        var p = JSON.parse(r.texte), n = r.version === null || r.version === '' ? null : Number(r.version);
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(p.iv) }, d.cle, deb64(p.d))
          .catch(function () { throw new Error('Impossible de déchiffrer : le code ne correspond pas.'); })
          .then(function (o) { return decompresser(new Uint8Array(o), p.z); })
          .then(function (t) { var s = Sauvegarde.lireFichier(t); s.nuageN = isNaN(n) ? null : n; return s; });
      });
    });
  }

  // Après avoir remplacé les données de ce téléphone par la copie en ligne : il continue avec le même code, à jour
  function adopter(code, s) {
    var h = ici();
    ecrire({ code: formater(code), actif: true, n: s.nuageN == null ? undefined : s.nuageN, h: h, emp: resumeEmp(h), dernier: Date.now() });
    bloque = false;
  }
  // Reprend la copie en ligne : posée au prochain chargement, avant que la page ne lise (ou réécrive en partant) ses données
  function reprendreEnLigne() {
    var e = etat();
    return lire(e.code).then(function (s) {
      try { sessionStorage.setItem(A_POSER, JSON.stringify({ code: e.code, s: s })); }
      catch (x) { Sauvegarde.restaurer(s); adopter(e.code, s); try { sessionStorage.setItem(REPRIS, '1'); } catch (y) {} }
      location.reload();
      return true;
    });
  }
  function poserReprise() {
    var t = null;
    try { t = sessionStorage.getItem(A_POSER); sessionStorage.removeItem(A_POSER); } catch (x) {}
    if (!t) return;
    try {
      var o = JSON.parse(t);
      Sauvegarde.restaurer(o.s); adopter(o.code, o.s);
      sessionStorage.setItem(REPRIS, '1');
    } catch (x) {}
  }

  // Une autre version est en ligne (srv = { n, t, a }) : on la reprend si rien n'a été joué ici depuis, sinon on demande
  function resoudre(srv, h) {
    var e = etat();
    if (!changeesIci(h, e).length) return reprendreEnLigne().catch(function () { bloque = false; return false; });
    return lire(e.code).then(function (s) { demander(srv, s); return false; }, function () { bloque = false; return false; });
  }
  // Vérifie la version en ligne (à l'ouverture d'une page, et au retour d'un passage en arrière-plan)
  function verifier(h) {
    var e = etat();
    if (!e.actif || !e.code || !possible() || bloque) return Promise.resolve(false);
    return deriver(e.code).then(function (d) { return requete('ETAT', d); }).then(function (r) {
      var srv = null;
      try { srv = JSON.parse(r.texte); } catch (x) {}
      if (!srv || typeof srv.n !== 'number') return false;   // ancien serveur
      var e2 = etat();
      if (e2.code !== e.code) return false;
      var connue = e2.n == null ? 0 : e2.n;
      if (srv.n === connue) { if (e2.n == null) { e2.n = 0; ecrire(e2); } return false; }
      // Notre propre envoi dont la réponse s'est perdue
      if (srv.a && srv.a === APPAREIL && srv.n === connue + 1) { e2.n = srv.n; ecrire(e2); return false; }
      bloque = true;
      return resoudre(srv, h);
    }, function () { return false; });   // hors ligne, aucune copie en ligne : rien à faire
  }

  // Fenêtre « laquelle garder ? » (même habillage que la fenêtre du geste retour)
  function demander(srv, s) {
    if (document.querySelector('.dsd-nuage')) return;
    var autre = Sauvegarde.resume(s), moi = Sauvegarde.resume(Sauvegarde.creer());
    var date = function (iso) { try { return new Date(iso).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); } catch (x) { return ''; } };
    var ligne = function (r) { return [r.pseudo, r.compagnon, r.etoiles + ' ⭐'].filter(Boolean).map(echapper).join(' · '); };
    var st = document.createElement('style');
    st.textContent = '.dsd-nuage{position:fixed;inset:0;z-index:100001;background:rgba(15,20,30,.6);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif}' +
      '.dsd-nuage>div{background:#fff;color:#1f2937;border-radius:16px;padding:16px 14px 12px;width:100%;max-width:330px;box-shadow:0 10px 30px rgba(0,0,0,.3);text-align:center;max-height:calc(100dvh - 32px);overflow-y:auto;box-sizing:border-box}' +
      '.dsd-nuage b{display:block;font-size:1.08em;margin-bottom:4px}.dsd-nuage p{margin:0 0 10px;color:#6b7280;font-size:.88em;line-height:1.35}' +
      '.dsd-nuage .v{border:1px solid #e5e7eb;border-radius:12px;padding:9px 10px;margin-top:8px;text-align:left;font-size:.86em;color:#4b5563}' +
      '.dsd-nuage .v strong{display:block;color:#1f2937;font-size:1.05em}' +
      '.dsd-nuage button{display:block;width:100%;margin-top:7px;padding:11px;border-radius:12px;border:1px solid #d1d5db;background:#f3f4f6;font:inherit;font-weight:700;color:#1f2937;cursor:pointer}' +
      '.dsd-nuage button.p{background:#2d3a4b;color:#fff;border-color:#2d3a4b}.dsd-nuage button.l{border:none;background:none;color:#6b7280;font-weight:600;padding:8px;margin-top:4px}';
    var d = document.createElement('div');
    d.className = 'dsd-nuage';
    d.innerHTML = '<div><b>☁️ Ta partie a avancé ailleurs</b>' +
      '<p>Un autre appareil a envoyé une version plus récente, et celui-ci a aussi des changements qui ne sont pas en ligne. Laquelle garder ?</p>' +
      '<div class="v"><strong>📲 L\'autre appareil</strong>' + echapper(date(s.date)) + '<br>' + ligne(autre) +
      '<button class="p" data-a="autre">Reprendre celle-ci</button></div>' +
      '<div class="v"><strong>📱 Cet appareil</strong>' + ligne(moi) +
      '<button data-a="ici">Garder celle de cet appareil</button></div>' +
      '<p style="margin:8px 0 0">L\'autre version sera remplacée.</p>' +
      '<button class="l" data-a="">Décider plus tard</button></div>';
    d.appendChild(st);
    d.addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      var a = b.getAttribute('data-a');
      d.remove();
      if (a === 'autre') {
        try { sessionStorage.setItem(A_POSER, JSON.stringify({ code: etat().code, s: s })); location.reload(); }
        catch (x) { Sauvegarde.restaurer(s); adopter(etat().code, s); location.reload(); }
      } else if (a === 'ici') {
        var e = etat(); e.n = srv.n; ecrire(e); bloque = false;
        var essai = function (fois) {
          envoyer(true).catch(function (err) { if (err && err.statut === 429 && fois < 3) setTimeout(function () { essai(fois + 1); }, ECART); });
        };
        essai(0);
      }   // plus tard : rien n'est envoyé d'ici, la question revient à la prochaine ouverture
    });
    (document.body || document.documentElement).appendChild(d);
  }
  function echapper(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // Petit message après une reprise automatique
  function annoncerReprise() {
    var ok = false;
    try { ok = sessionStorage.getItem(REPRIS) === '1'; sessionStorage.removeItem(REPRIS); } catch (x) {}
    if (!ok) return;
    var m = document.createElement('div');
    m.textContent = '☁️ Partie reprise depuis ton autre appareil';
    m.setAttribute('style', 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:100002;background:#2d3a4b;color:#fff;padding:10px 16px;border-radius:99px;font:600 14px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3);max-width:90vw;text-align:center;transition:opacity .5s');
    document.body.appendChild(m);
    setTimeout(function () { m.style.opacity = '0'; }, 3500);
    setTimeout(function () { m.remove(); }, 4200);
  }

  // Activer : nouveau code (ou celui d'une sauvegarde récupérée), puis premier envoi
  function activer(code) {
    var e = { code: formater(code || nouveauCode()), actif: true };
    ecrire(e);
    return envoyer(true);
  }
  function reprendre() { var e = etat(); if (!e.code) return Promise.resolve(false); e.actif = true; ecrire(e); return envoyer(true); }
  function suspendre() { var e = etat(); e.actif = false; ecrire(e); }
  // Arrêter et effacer la copie en ligne ; le code est oublié sur ce téléphone
  function effacer() {
    var e = etat();
    if (!e.code) { effacerStockage(CLE); return Promise.resolve(); }
    return deriver(e.code).then(function (d) { return requete('DELETE', d); }).then(function () { effacerStockage(CLE); ecrire0(); });
  }
  function ecrire0() { try { window.dispatchEvent(new CustomEvent('desdale-nuage')); } catch (x) {} }

  // Au chargement : reprise en attente posée, puis vérification de la version en ligne (avec l'état d'avant la page) ;
  // envoi automatique après 20 s (pour ne pas gêner le chargement) et en arrière-plan ; nouvelle vérification au retour
  function demarrer() {
    poserReprise();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', annoncerReprise); else annoncerReprise();
    if (!possible()) return;
    var e = etat();
    if (e.actif && e.code) verifier(ici());
    var cachee = 0;
    setTimeout(function () { envoyer(false).catch(function () {}); }, 20000);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') { cachee = Date.now(); envoyer(false, true).catch(function () {}); }
      else if (cachee && Date.now() - cachee > 60000) verifier(ici());
    });
  }

  return { etat: etat, possible: possible, nouveauCode: nouveauCode, formater: formater, codeValide: codeValide,
    envoyer: envoyer, lire: lire, activer: activer, reprendre: reprendre, suspendre: suspendre, effacer: effacer, demarrer: demarrer,
    adopter: adopter, verifier: function () { return verifier(ici()); }, enRetard: function () { return bloque; } };
})();
if (typeof document !== 'undefined') { try { Nuage.demarrer(); } catch (e) {} }

// ================== REGISTRE DES JOUEURS (fiches publiques entre amis) ==================
// Chaque téléphone publie la fiche de son joueur (pseudo, couleur, résumé du compagnon, parties par jeu, records)
// sur le Worker « desdale-registre » (voir serveur-registre/), et lit celles des autres : on sait qui existe
// et on compare les scores même quand personne n'est connecté. Activé par défaut (choix de l'utilisateur) ;
// le joueur voit ce qui est publié et peut retirer sa fiche (« Mes amis » sur l'accueil).
// Lecture et écriture demandent la clé de salon (en-tête X-Desdale) : sans le code d'accès, rien.
// `desdale-registre` = { jeton, actif } : dans la sauvegarde (un nouveau téléphone continue la même fiche) ;
// `desdale-registre-etat` (dernier envoi, empreinte, erreur) et `desdale-registre-cache` (fiches lues) : propres au téléphone.
var Registre = (function () {
  var ADRESSE = 'https://desdale-registre.desdale.workers.dev';
  var CLE = 'desdale-registre', ETAT = 'desdale-registre-etat', CACHE = 'desdale-registre-cache';
  var ECART_AUTO = 2 * 60 * 1000;       // publication automatique au plus toutes les 2 min (et seulement si la fiche a changé)
  var FRAICHEUR = 10 * 60 * 1000;       // fiches des autres relues au plus toutes les 10 min
  var DELAI = 30 * 1000;                // après une fin de partie
  var enCours = null, minuterie = null;

  function adresse() { var a = lireStockage('desdale-registre-adresse'); return typeof a === 'string' && a ? a : ADRESSE; }   // essais : serveur local
  function cleSalon() {
    try { if (typeof ACCES !== 'undefined' && ACCES.cleSalon) return ACCES.cleSalon; } catch (e) {}
    var a = lireStockage('brillant-acces'); return a && a.s ? a.s : '';
  }
  // Groupe du code d'accès : on ne voit que les fiches de son groupe (vide = amis de départ)
  function groupe() {
    try { if (typeof ACCES !== 'undefined' && ACCES.cleSalon) return ACCES.groupe || ''; } catch (e) {}
    var a = lireStockage('brillant-acces'); return a && a.g ? a.g : '';
  }
  function duGroupe(x) { return ((x && x.profil && x.profil.g) || '') === groupe(); }
  function possible() { return typeof window !== 'undefined' && !!(window.fetch && window.crypto && crypto.getRandomValues); }
  function reglage() { return lireStockage(CLE) || {}; }
  function etat() { return lireStockage(ETAT) || {}; }
  function prevenir() { try { window.dispatchEvent(new CustomEvent('desdale-registre')); } catch (x) {} }
  function majEtat(m) { var e = etat(); Object.keys(m).forEach(function (k) { if (m[k] === undefined) delete e[k]; else e[k] = m[k]; }); ecrireStockage(ETAT, e); prevenir(); }
  function actif() { return reglage().actif !== false; }
  function monId() { return typeof Joueur !== 'undefined' && Joueur.id ? Joueur.id : ''; }
  function jeton() {
    var r = reglage();
    if (!/^[0-9a-f]{32}$/.test(r.jeton || '')) {
      var o = crypto.getRandomValues(new Uint8Array(16));
      r.jeton = Array.prototype.map.call(o, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      ecrireStockage(CLE, r);
    }
    return r.jeton;
  }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

  // Parties par jeu (Mes statistiques) et quelques records déjà rangés sur le téléphone
  function scores() {
    var s = {};
    try {
      var par = {};
      StatsParties.lire().forEach(function (x) {
        var id = StatsParties.id(x[1]); par[id] = par[id] || { n: 0, g: 0 };
        par[id].n++; if (x[2]) par[id].g++;
      });
      Object.keys(par).forEach(function (id) { if (/^[a-z0-9-]{1,30}$/.test(id)) s['p:' + id] = { v: par[id].n, d: { g: par[id].g } }; });
    } catch (e) {}
    var y = lireStockage('yams2-record');
    if (y && y.s > 0) s['r:yams'] = { v: y.s, d: { t: y.d || 0 } };
    var br = lireStockage('brillant-records') || {}, brd = lireStockage('brillant-records-dates') || {};
    Object.keys(br).forEach(function (n) { if (/^[1-9]$/.test(n) && br[n] > 0) s['r:brilliant-' + n] = { v: br[n], d: { t: brd[n] || 0 } }; });
    var dj = lireStockage('donjon-stats');
    if (dj && dj.parties) s['r:donjon'] = { v: dj.gagnes || 0, d: { p: dj.parties, e: dj.record || 0 } };
    // Défi de la semaine du Donjon (5.05) : le meilleur étage de la semaine (d.s = le lundi : un ancien record ne compte plus)
    var df = lireStockage('donjon-defi-record');
    if (df && df.n > 0 && /^\d{4}-\d{2}-\d{2}$/.test(df.s || '')) s['r:defi'] = { v: df.n, d: { s: df.s, m: df.m || 0, e: df.essais || 0 } };
    // Mini-golf, classement de la semaine (5.47) : meilleur parcours de 18 trous (v, 0 s'il n'est pas fini) et meilleur score de chaque trou
    // (d.t, dans l'ordre du parcours, 0 = pas joué) ; d.s = le lundi (un score d'une autre semaine ne compte plus), d.p = le parcours
    // 5.57 : un score par parcours (r:golf pour le jardin, r:golf-plage pour la plage)
    // 5.65 : parcours refaits (d.g = leur version ; un score d'avant ne compte plus)
    // 5.88 : parcours en ligne, tous ceux de la semaine (r:golf-<id>) ; d.h = signature de chaque trou (un trou modifié ne se compare plus)
    var clesGolf = [];
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i), mk = /^minigolf-semaine(-[a-z0-9]{2,16})?$/.exec(k || ''); if (mk) clesGolf.push(mk[1] || ''); } } catch (e) {}
    clesGolf.slice(0, 20).forEach(function (suf) {
      var mg = lireStockage('minigolf-semaine' + suf);
      if (mg && (mg.g || 1) !== GOLF_PARCOURS_V) return;
      if (mg && mg.s === lundiCourant() && Array.isArray(mg.t) && mg.t.some(function (x) { return x > 0; })) {
        var dg = { s: mg.s, p: mg.p || 'jardin', g: GOLF_PARCOURS_V, t: mg.t.slice(0, 40).map(function (x) { return Math.max(0, Math.min(99, x | 0)); }) };
        if (Array.isArray(mg.h)) dg.h = mg.h.slice(0, 40).map(function (x) { return String(x).slice(0, 8); });
        s['r:golf' + suf] = { v: mg.tot || 0, d: dg };
      }
    });
    return s;
  }
  // Les couleurs choisies des habits portés : { id: '#rrggbb' } (même calcul que CP.teintesPortees, sans charger le compagnon)
  function teintesPortees(a) {
    var r = {}, t = a.teintes || {}, p = a.porte || {};
    Object.keys(p).forEach(function (k) { var id = p[k]; if (/^#[0-9a-f]{6}$/i.test(t[id] || '')) r[id] = t[id].toLowerCase(); });
    return r;
  }
  // Ma fiche, telle que les amis la verront (null : pas encore de pseudo)
  function fiche() {
    var p = lireStockage('desdale-profil') || {}, a = lireStockage('compagnon-animal');
    var pseudo = String(p.pseudo || '').trim().slice(0, 20);
    if (!pseudo) return null;
    var profil = { c: /^#[0-9a-f]{6}$/i.test(p.couleur || '') ? p.couleur : '', e: String(p.emoji || '').slice(0, 8) };
    if (groupe()) profil.g = groupe();
    if (a && a.espece) profil.cp = { e: a.espece, c: a.couleur, n: String(a.nom || '').slice(0, 16), p: a.porte || {}, ne: a.ne || 0 };
    // Les couleurs choisies des habits portés (5.90) : les amis les voient dans la Vallée et le quartier
    if (a && a.espece) { var tp = teintesPortees(a); if (Object.keys(tp).length) profil.cp.t = tp; }
    // La façade de ma maison dans le quartier des amis (4.35)
    var fa = lireStockage('vallee-facade');
    if (a && a.espece && fa && fa.maison && typeof fa.maison === 'object' && JSON.stringify(fa.maison).length < 1200) profil.f = fa.maison;
    return { pseudo: pseudo, profil: profil, scores: scores() };
  }

  function requete(methode, chemin, corps, avecJeton) {
    var h = { 'X-Desdale': cleSalon() };
    if (avecJeton) h.Authorization = 'Bearer ' + jeton();
    if (corps) h['Content-Type'] = 'application/json';
    return fetch(adresse() + chemin, { method: methode, cache: 'no-store', headers: h, body: corps }).then(function (r) {
      if (r.ok) return r.json();
      var e = new Error(r.status === 401 ? 'Le registre ne reconnaît pas le code d\'accès.' : r.status === 403 ? 'Cette fiche appartient à un autre jeton.'
        : r.status === 429 ? 'Publication trop rapprochée.' : 'Le registre ne répond pas (' + r.status + ').');
      e.statut = r.status; throw e;
    }, function () { throw new Error('Pas de connexion au registre.'); });
  }

  // 5.88 : appel libre au registre (parcours du mini-golf…) : rend le JSON, ou une erreur avec son statut et le message du serveur
  function appel(methode, chemin, corps, entetes) {
    if (!possible() || !cleSalon()) return Promise.reject(new Error('Pas de code d\'accès.'));
    var h = { 'X-Desdale': cleSalon() };
    if (corps) h['Content-Type'] = 'application/json';
    Object.keys(entetes || {}).forEach(function (k) { h[k] = entetes[k]; });
    return fetch(adresse() + chemin, { method: methode, cache: 'no-store', headers: h, body: corps }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok) return j;
        var e = new Error(r.status === 401 ? 'Le serveur ne reconnaît pas le code d\'accès.' : (j && j.erreur) || 'Le serveur ne répond pas (' + r.status + ').');
        e.statut = r.status; throw e;
      });
    }, function () { throw new Error('Pas de connexion au serveur.'); });
  }

  // Publie ma fiche. force = sans attendre ni vérifier qu'elle a changé.
  function publier(force) {
    if (!possible() || !actif() || !cleSalon() || !monId()) return Promise.resolve(false);
    var f = fiche();
    if (!f) return Promise.resolve(false);
    var corps = JSON.stringify(f), emp = hash(corps), e = etat();
    if (!force && emp === e.emp) return Promise.resolve(false);
    if (!force && e.dernier && Date.now() - e.dernier < ECART_AUTO) { bientot(ECART_AUTO - (Date.now() - e.dernier) + 1000); return Promise.resolve(false); }
    if (enCours) return enCours;
    enCours = requete('PUT', '/r/' + monId(), corps, true).then(function () {
      majEtat({ dernier: Date.now(), emp: emp, erreur: undefined });
      // Ma fiche à jour dans la copie locale, sans attendre la prochaine lecture
      var c = lireStockage(CACHE);
      if (c && Array.isArray(c.fiches)) {
        var moi = { id: monId(), pseudo: f.pseudo, profil: f.profil, scores: f.scores, vu: Date.now() };
        c.fiches = [moi].concat(c.fiches.filter(function (x) { return x.id !== moi.id; }));
        ecrireStockage(CACHE, c); prevenir();
      }
      return true;
    }, function (err) {
      if (err.statut === 429) bientot(65 * 1000);
      else majEtat({ erreur: err.message, erreurT: Date.now() });
      throw err;
    }).then(function (r) { enCours = null; return r; }, function (err) { enCours = null; throw err; });
    return enCours;
  }
  function bientot(delai) {
    if (typeof setTimeout === 'undefined') return;
    clearTimeout(minuterie);
    minuterie = setTimeout(function () { publier(false).catch(function () {}); }, delai || DELAI);
  }

  // Les fiches de tout le monde (copie locale si elle a moins de 10 min, sauf force)
  function cache() {
    var c = lireStockage(CACHE);
    if (!c || !Array.isArray(c.fiches) || (c.g || '') !== groupe()) return { t: 0, fiches: [] };   // copie d'un autre groupe : à relire
    return c;
  }
  function lire(force) {
    var c = cache();
    if (!force && c.t && Date.now() - c.t < FRAICHEUR) return Promise.resolve(c.fiches);
    if (!possible() || !cleSalon()) return Promise.resolve(c.fiches);
    return requete('GET', '/r').then(function (r) {
      var fiches = (r.fiches || []).filter(function (x) { return x && /^[a-z0-9]{4,40}$/i.test(x.id) && x.pseudo && duGroupe(x); });
      fiches.forEach(function (x) { try { if (typeof Joueur !== 'undefined' && !Joueur.estMoi(x.id)) Joueur.noter(x.id, x.pseudo); } catch (e) {} });
      ecrireStockage(CACHE, { t: Date.now(), g: groupe(), fiches: fiches });
      prevenir();
      return fiches;
    });
  }

  // Retirer ma fiche (et ne plus publier) / la remettre
  function retirer() {
    ecrireStockage(CLE, Object.assign(reglage(), { actif: false }));
    var c = lireStockage(CACHE);
    if (c && Array.isArray(c.fiches)) { c.fiches = c.fiches.filter(function (x) { return x.id !== monId(); }); ecrireStockage(CACHE, c); }
    majEtat({ emp: undefined, mEmp: undefined, mDernier: undefined });
    if (!possible() || !cleSalon() || !monId() || !reglage().jeton) return Promise.resolve(true);
    return requete('DELETE', '/r/' + monId(), null, true).then(function () { return true; });
  }
  function activer() {
    ecrireStockage(CLE, Object.assign(reglage(), { actif: true }));
    majEtat({ emp: undefined, dernier: undefined, mEmp: undefined });
    return publier(true).then(function (r) { bientotMaison(3000); return r; });
  }

  // ---------- La maison (4.27) : une copie pour les amis qui passent quand je ne suis pas là ----------
  // Même contenu que la visite en direct (salon-global.js s'en sert aussi) ; sans les besoins pour la copie publiée
  // (ils changent sans arrêt : chez un ami absent, son compagnon fait la sieste).
  function instantane(avecBesoins) {
    var a = lireStockage('compagnon-animal');
    if (!a || !a.espece) return null;
    var m = lireStockage('compagnon-maison') || {}, tr = lireStockage('compagnon-trophees') || [];
    var etagere = (m.etagere || []).slice(0, 3), dernieres = tr.slice(-12);
    var d = {
      a: { espece: a.espece, couleur: a.couleur, nom: a.nom, ne: a.ne, porte: a.porte || {}, deco: a.deco || {}, possede: {}, teintes: a.teintes || {} },
      maison: { blocs: (m.blocs || ['salon']).slice(0, 10), piece: m.piece || 'salon', etagere: etagere, cles: 0 },
      trophees: dernieres.concat(tr.filter(function (t) { return etagere.indexOf(t.k) >= 0 && dernieres.indexOf(t) < 0; }))
        .map(function (t) { return { k: t.k, niv: t.niv, ico: t.ico, titre: t.titre, h: t.h }; }),
      pseudo: String((lireStockage('desdale-profil') || {}).pseudo || '').slice(0, 20),
      iso: (lireStockage('compagnon-pieces') || {}).pieces || null
    };
    if (avecBesoins) d.a.besoins = a.besoins;
    return d;
  }
  function publierMaison(force) {
    if (!possible() || !actif() || !cleSalon() || !monId()) return Promise.resolve(false);
    var e = etat();
    if (!e.dernier) return Promise.resolve(false);   // la maison suit la fiche : il faut qu'elle soit publiée
    var d = instantane(false);
    if (!d) return Promise.resolve(false);
    var corps = JSON.stringify(d), emp = hash(corps);
    if (emp === e.mEmp) return Promise.resolve(false);
    if (!force && e.mDernier && Date.now() - e.mDernier < ECART_AUTO) { bientotMaison(ECART_AUTO - (Date.now() - e.mDernier) + 1000); return Promise.resolve(false); }
    return requete('PUT', '/m/' + monId(), corps, true).then(function () {
      majEtat({ mDernier: Date.now(), mEmp: emp }); return true;
    }, function (err) { if (err.statut === 429) bientotMaison(25 * 1000); throw err; });
  }
  var minuterieM = null;
  function bientotMaison(delai) {
    if (typeof setTimeout === 'undefined') return;
    clearTimeout(minuterieM);
    minuterieM = setTimeout(function () { publierMaison(true).catch(function () {}); }, delai || 5000);
  }
  // La maison d'un ami (null : il n'en a pas publié)
  function lireMaison(id) {
    if (!possible() || !cleSalon() || !/^[a-z0-9]{4,40}$/i.test(id || '')) return Promise.resolve(null);
    return requete('GET', '/m/' + id).then(function (r) { return r && r.donnees ? r : null; }, function (err) { if (err.statut === 404) return null; throw err; });
  }

  // ---------- La boîte aux lettres (4.27) ----------
  // Des mots tout faits (on choisit, on ne tape pas : le ton du jeu, pas de surprise gâchée), un câlin, un petit cadeau de récolte.
  var MOTS = [
    ['coucou', 'Coucou ! Je suis passé te voir.'], ['jolie', 'Ta maison est vraiment jolie !'], ['calins', 'Plein de câlins à ton compagnon !'],
    ['partie', 'On fait une partie bientôt ?'], ['donjon', 'On descend au Donjon ensemble ?'], ['vallee', 'Rendez-vous dans la Vallée !'],
    ['merci', 'Merci pour la dernière partie !'], ['courage', 'Courage pour ta semaine !'], ['bravo', 'Bravo pour tes coupes !'], ['manque', 'Tu nous manques, reviens vite !']
  ];
  var CADEAUX = ['bois', 'pierre', 'plante', 'cristal'];
  var COURRIER = 'desdale-courrier';
  function texteMot(id) { for (var i = 0; i < MOTS.length; i++) if (MOTS[i][0] === id) return MOTS[i][1]; return ''; }
  function ecrireLettre(pour, lettre) {
    if (!possible() || !actif() || !cleSalon() || !monId()) return Promise.reject(new Error('Pour écrire, ta fiche doit être visible de tes amis (« Mes amis » sur l\'accueil).'));
    var corps = { de: monId(), p: String((lireStockage('desdale-profil') || {}).pseudo || '').slice(0, 20) };
    if (lettre.mot) corps.mot = lettre.mot;
    if (lettre.calin) corps.calin = true;
    if (lettre.cadeau) corps.cadeau = lettre.cadeau;
    var envoi = function () { return requete('POST', '/b/' + pour, JSON.stringify(corps), true); };
    return (etat().dernier ? Promise.resolve() : publier(true)).then(envoi).then(function () { return true; }, function (err) {
      if (err.statut === 429) err.message = 'Tu as déjà laissé une lettre il y a peu. Reviens dans quelques minutes.';
      else if (err.statut === 409) err.message = 'Sa boîte aux lettres est pleine.';
      else if (err.statut === 404) err.message = 'Cet ami n\'a pas de boîte aux lettres.';
      else if (err.statut === 403) err.message = 'Ta fiche n\'est pas encore publiée. Réessaie dans une minute.';
      throw err;
    });
  }
  // Mon courrier gardé sur le téléphone : { lettres: [{ n, de, p, mot, calin, cadeau, t, lu }], vus } (30 dernières)
  function courrier() { var c = lireStockage(COURRIER); return c && Array.isArray(c.lettres) ? c : { lettres: [], vus: 0 }; }
  function nonLues() { return courrier().lettres.filter(function (l) { return !l.lu; }); }
  function marquerLues() { var c = courrier(); c.lettres.forEach(function (l) { l.lu = true; }); ecrireStockage(COURRIER, c); prevenir(); }
  // Ce qu'apporte une lettre, appliqué une seule fois (numéro déjà vu = ignoré) : câlin au compagnon, cadeau dans le sac de la Vallée
  function appliquer(l) {
    if (l.calin) {
      var a = lireStockage('compagnon-animal');
      if (a && a.besoins) {
        var t = Date.now(), b = a.besoins.calin || { v: 0, t: t };
        var actuel = typeof CP !== 'undefined' && CP.niveaux ? CP.niveaux(a, t).calin : b.v;
        a.besoins.calin = { v: Math.min(100, actuel + 20), t: t };
        ecrireStockage('compagnon-animal', a);
      }
    }
    if (l.cadeau && CADEAUX.indexOf(l.cadeau.r) >= 0) {
      var v = lireStockage('vallee-etat');
      if (!v || typeof v !== 'object' || v.v !== 1) v = { v: 1 };
      v.sac = v.sac && typeof v.sac === 'object' ? v.sac : {};
      v.sac[l.cadeau.r] = Math.min(20, (v.sac[l.cadeau.r] | 0) + Math.max(1, Math.min(3, l.cadeau.n | 0)));
      ecrireStockage('vallee-etat', v);
    }
  }
  var dernierReleve = 0, releveEnCours = null;
  function relever(force) {
    if (!possible() || !actif() || !cleSalon() || !monId() || !etat().dernier) return Promise.resolve([]);
    if (releveEnCours) return releveEnCours;
    if (!force && Date.now() - dernierReleve < 5 * 60 * 1000) return Promise.resolve([]);
    dernierReleve = Date.now();
    releveEnCours = requete('GET', '/b/' + monId(), null, true).then(function (r) {
      var c = courrier(), nouvelles = [], max = 0;
      (r.lettres || []).forEach(function (l) {
        var n = +l.n || 0; if (n > max) max = n;
        if (n <= (c.vus || 0) || !/^[a-z0-9]{4,40}$/i.test(l.de || '')) return;
        var x = { n: n, de: l.de, p: String(l.p || '').slice(0, 20), t: +l.t || Date.now(), lu: false };
        if (texteMot(l.mot)) x.mot = l.mot;
        if (l.calin) x.calin = true;
        if (l.cadeau && CADEAUX.indexOf(l.cadeau.r) >= 0) x.cadeau = { r: l.cadeau.r, n: Math.max(1, Math.min(3, l.cadeau.n | 0)) };
        appliquer(x);
        nouvelles.push(x);
      });
      if (max) {
        c.vus = Math.max(c.vus || 0, max);
        c.lettres = c.lettres.concat(nouvelles).slice(-30);
        ecrireStockage(COURRIER, c);
        requete('DELETE', '/b/' + monId() + '?jusqua=' + max, null, true).catch(function () {});
      }
      if (nouvelles.length) {
        try { window.dispatchEvent(new CustomEvent('desdale-courrier', { detail: { nouvelles: nouvelles } })); } catch (x) {}
        try { window.dispatchEvent(new CustomEvent('cp-exterieur')); } catch (x) {}
      }
      return nouvelles;
    }).then(function (r) { releveEnCours = null; return r; }, function (err) { releveEnCours = null; throw err; });
    return releveEnCours;
  }

  function demarrer() {
    if (!possible()) return;
    setTimeout(function () { publier(false).catch(function () {}).then(function () { return publierMaison(false); }).catch(function () {}); }, 25000);
    setTimeout(function () { relever(true).catch(function () {}); }, 6000);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') publier(false).catch(function () {}).then(function () { return publierMaison(false); }).catch(function () {});
      else relever(false).catch(function () {});
    });
  }

  return { possible: possible, actif: actif, etat: etat, fiche: fiche, publier: publier, bientot: bientot, appel: appel,
    lire: lire, cache: cache, retirer: retirer, activer: activer, demarrer: demarrer,
    instantane: instantane, publierMaison: publierMaison, bientotMaison: bientotMaison, lireMaison: lireMaison,
    MOTS: MOTS, CADEAUX: CADEAUX, texteMot: texteMot, ecrireLettre: ecrireLettre, relever: relever, courrier: courrier, nonLues: nonLues, marquerLues: marquerLues };
})();
if (typeof document !== 'undefined') { try { Registre.demarrer(); } catch (e) {} }

// Garde-fou réseau : si le serveur de mise en relation (PeerJS) ne répond pas, l'événement « open » n'arrive jamais
// et aucune erreur non plus : la page resterait sur « connexion… ». Passé le délai, on déclenche une erreur ;
// chaque page la traite comme les autres (nouvel essai, reprise du salon, ou message).
function veillerOuverture(p, delai) {
  setTimeout(function () {
    if (p && !p.destroyed && !p.open) { try { p.emit('error', { type: 'server-error', message: 'Le serveur de connexion ne répond pas.' }); } catch (e) {} }
  }, delai || 12000);
}

function fermerAutresSalons(jeuCourant) {
  Object.keys(SALONS_JEUX).forEach(j => { if (j !== jeuCourant) oublierSalonDuJeu(j); });
}

// ---------- Accès privé ----------
// Le code n'est écrit nulle part : seule son empreinte (PBKDF2-SHA256) permet de le vérifier.
// Le même calcul produit une "clé de salon", absente des fichiers, mélangée à l'identifiant
// réseau des salons : sans le bon code, impossible de rejoindre une partie.
// ================== ADMIN (testeurs) ==================
// Outils de mise au point réservés aux testeurs : mot de passe vérifié par son empreinte (PBKDF2), jamais écrit en clair.
// Protection légère (tout reste sur le téléphone) : elle évite surtout les fausses manœuvres.
const ADMIN = {
  SEL: 'desdale-admin-v1',
  ITERATIONS: 150000,
  EMPREINTE: '172276c71b587c60d170da5ba80aa1ab4b5fcc11bd5495f021b3e4ce92c70c0c',
  CLE_STOCKAGE: 'desdale-admin',
  actif: function() { return lireStockage(this.CLE_STOCKAGE) === this.EMPREINTE; },
  deverrouiller: function(mdp) {
    if (!(window.crypto && crypto.subtle)) return Promise.resolve(false);
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(String(mdp).trim().toLowerCase()), 'PBKDF2', false, ['deriveBits'])
      .then(cle => crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(this.SEL), iterations: this.ITERATIONS }, cle, 256))
      .then(bits => {
        var e = Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, '0')).join('');
        if (e !== this.EMPREINTE) return false;
        ecrireStockage(this.CLE_STOCKAGE, e);
        return true;
      });
  },
  verrouiller: function() { try { localStorage.removeItem(this.CLE_STOCKAGE); } catch (e) {} }
};

const ACCES = {
  SEL: 'demodes-acces-v1',
  ITERATIONS: 150000,
  // Liste des codes acceptés (seules leurs empreintes, jamais les codes). Chaque code = un groupe à part :
  // salons, salon global (présence, chat) et fiches des amis ne se mélangent pas d'un groupe à l'autre.
  // La 1re ligne est le code des amis de départ (groupe « » : identifiants de salon inchangés).
  // Les suivantes (codes d'essai) portent k = clé réseau masquée par le code : tous les groupes partagent
  // la même clé réseau (serveurs inchangés), chacun avec son propre groupe. Ligne fabriquée par le menu admin
  // (Mon compagnon) ; retirer une ligne retire l'accès à ce code.
  CODES: [
    { n: 'Amis de départ', e: 'bbd3d13a58946514832f78fffb2f2429d7b39475716ee09fc8ff0687543615e4' },
    { n: 'Espace test', e: 'ea7a52c708765ac4196c6077606378dc8dcec396b6fb1104f3cd1e36919d40f2', k: '9eade582e0da6226' }
  ],
  CLE_STOCKAGE: 'brillant-acces',
  cleSalon: null,
  groupe: '',
  hex: function(octets) { return Array.from(octets).map(b => b.toString(16).padStart(2, '0')).join(''); },
  xor: function(a, b) { var r = ''; for (var i = 0; i < a.length; i += 2) r += (parseInt(a.substr(i, 2), 16) ^ parseInt(b.substr(i, 2), 16)).toString(16).padStart(2, '0'); return r; },
  ligne: function(e) { for (var i = 0; i < this.CODES.length; i++) if (this.CODES[i].e === e) return this.CODES[i]; return null; },
  deriver: function(code) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(code.trim().toLowerCase()), 'PBKDF2', false, ['deriveBits'])
      .then(cle => crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(this.SEL), iterations: this.ITERATIONS }, cle, 56 * 8))
      .then(bits => {
        var o = new Uint8Array(bits);   // les 48 premiers octets ne changent pas en en demandant plus
        return { empreinte: this.hex(o.slice(0, 32)), masque: this.hex(o.slice(32, 40)), groupe: 'g' + this.hex(o.slice(40, 43)) };
      });
  },
  memorise: function() {
    var m = lireStockage(this.CLE_STOCKAGE), l = m && this.ligne(m.e);
    if (l && m.s && (l.k ? /^g[0-9a-f]{6}$/.test(m.g || '') : !m.g)) { this.cleSalon = m.s; this.groupe = m.g || ''; return true; }
    return false;
  },
  valider: function(code) {
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('navigateur'));
    return this.deriver(code).then(r => {
      var l = this.ligne(r.empreinte);
      if (!l) return false;
      this.cleSalon = l.k ? this.xor(r.masque, l.k) : r.masque;
      this.groupe = l.k ? r.groupe : '';
      ecrireStockage(this.CLE_STOCKAGE, { e: r.empreinte, s: this.cleSalon, g: this.groupe || undefined });
      return true;
    });
  },
  // Menu admin : la ligne à ajouter à CODES pour un nouveau code d'essai (il faut être entré avec un code)
  fabriquerLigne: function(code, nom) {
    if (!this.cleSalon) return Promise.reject(new Error('Entre d\'abord dans Désdale avec un code.'));
    if (String(code || '').trim().length < 6) return Promise.reject(new Error('Code trop court (6 caractères au moins).'));
    return this.deriver(code).then(r => {
      if (this.ligne(r.empreinte)) throw new Error('Ce code est déjà dans la liste.');
      var nm = String(nom || '').replace(/[^\p{L}\p{N} \-]/gu, '').trim().slice(0, 30) || 'Essai';
      return "{ n: '" + nm + "', e: '" + r.empreinte + "', k: '" + this.xor(r.masque, this.cleSalon) + "' },";
    });
  },
  // Préfixe du groupe dans les identifiants réseau (vide pour les amis de départ)
  prefixe: function() { return 'dm-' + this.cleSalon + '-' + (this.groupe ? this.groupe + '-' : ''); },
  // Nom de salon simplifié (minuscules, sans accents) : « Soirée Jeux » -> « soiree-jeux »
  simplifier: function(nom) {
    return (nom || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
                      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'salon';
  },
  // Identifiant réseau d'un salon ; chaque jeu a ses propres salons (Brilliant : sans préfixe)
  idSalon: function(nom, jeu) {
    return this.prefixe() + (jeu ? jeu + '-' : '') + this.simplifier(nom);
  }
};

// ---------- Sons ----------
// 5.06 : de vrais sons enregistrés (packs Kenney, domaine public CC0, dans sons/, MP3 courts gardés hors ligne par sw.js) ;
// les sons fabriqués par le code restent en secours (fichier pas encore chargé, navigateur sans décodage).
// Un nom = une sorte de son, partagé par tous les jeux ; plusieurs fichiers = des variantes tirées au hasard (jamais deux fois la même de suite).
const Sons = {
  ctx: null,
  tamponBruit: null,
  FICHIERS: {
    toc: { f: ['toc'], v: 0.35 },                          // toucher, choix, petite confirmation
    zone: { f: ['zone'], v: 0.55 },                        // à toi de jouer, notification
    erreur: { f: ['erreur'], v: 0.4 },
    victoire: { f: ['victoire'], v: 1 },                   // partie gagnée, quête rendue (5.68 : fanfare fournie par l'utilisateur)
    defaite: { f: ['defaite'], v: 0.55 },
    gain: { f: ['gain'], v: 0.55 },                        // petite récompense
    choc: { f: ['choc1', 'choc2', 'choc3'], v: 0.6 },      // un choc sourd (domino posé, obstacle, cœur perdu…)
    coup: { f: ['coup1', 'coup2', 'coup3'], v: 0.7 },      // un coup reçu en combat
    ko: { f: ['ko'], v: 0.8 },
    des: { f: ['des1', 'des2', 'des3'], v: 0.8 },
    carte: { f: ['carte1', 'carte2', 'carte3', 'carte4'], v: 0.7 },   // une carte posée
    pioche: { f: ['pioche1', 'pioche2', 'pioche3'], v: 0.55 },        // une carte qui glisse, nouvelle main
    melange: { f: ['melange'], v: 0.6 },
    jetons: { f: ['jetons1', 'jetons2', 'jetons3'], v: 0.7 },
    tuile: { f: ['tuile1', 'tuile2', 'tuile3'], v: 0.7 },             // tuile de mahjong, domino
    or: { f: ['or'], v: 0.6 },
    porte: { f: ['porte'], v: 0.55 },
    page: { f: ['page'], v: 0.55 },
    lame: { f: ['lame1', 'lame2'], v: 0.55 },             // entrée en combat
    coffre: { f: ['coffre'], v: 0.6 },
    pas: { f: ['pas1', 'pas2', 'pas3'], v: 0.13 },        // pas dans l'herbe (Vallée, 5.07), très discret
    pasNeige: { f: ['neige1', 'neige2'], v: 0.13 }
  },
  // Un jeu peut ajouter ses propres sons avant le premier toucher (chargés seulement sur sa page) : Sons.ajouter({ nom: { f: [...], v, a } }).
  // a = [min, max] : l'argument de jouer (0 à 1, la force) règle le volume entre min et max.
  ajouter: function(liste) {
    for (var k in liste) this.FICHIERS[k] = liste[k];
    if (this._charge) { this._charge = false; this.charger(); }
  },
  tampons: {},      // nom du fichier → AudioBuffer décodé
  dernier: {},      // nom → dernière variante jouée
  _charge: false,
  obtenir: function() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) this.ctx = new AC();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(function () {});
    this.charger();
    return this.ctx;
  },
  // Charge et décode tous les fichiers une fois (quelques centaines de Ko, déjà en cache hors ligne)
  charger: function() {
    if (this._charge || !this.ctx || !window.fetch) return;
    this._charge = true;
    var ctx = this.ctx, T = this.tampons, vus = {};
    Object.keys(T).forEach(function (f) { vus[f] = 1; });
    Object.keys(this.FICHIERS).forEach(function (nom) {
      Sons.FICHIERS[nom].f.forEach(function (f) {
        if (vus[f]) return; vus[f] = 1;
        fetch('sons/' + f + '.mp3').then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
          .then(function (ab) { return new Promise(function (ok, ko) { var pr = ctx.decodeAudioData(ab, ok, ko); if (pr && pr.then) pr.then(ok, ko); }); })
          .then(function (b) { T[f] = b; }).catch(function () {});
      });
    });
  },
  // Joue un fichier du nom (une variante prête, pas la même que la dernière fois) ; faux s'il n'y en a pas encore
  fichier: function(ctx, nom, t, vol) {
    var F = this.FICHIERS[nom], T = this.tampons;
    if (!F) return false;
    var prets = F.f.filter(function (f) { return T[f]; });
    if (!prets.length) return false;
    if (prets.length > 1) prets = prets.filter(function (f) { return f !== Sons.dernier[nom]; });
    var f = prets[Math.floor(Math.random() * prets.length)];
    this.dernier[nom] = f;
    var src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = T[f]; g.gain.value = Math.max(0, Math.min(1.5, F.v * (vol == null ? 1 : vol)));
    src.connect(g); g.connect(ctx.destination); src.start(t);
    return true;
  },
  bruit: function(ctx) {
    if (!this.tamponBruit || this.tamponBruit.sampleRate !== ctx.sampleRate) {
      var b = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.tamponBruit = b;
    }
    return this.tamponBruit;
  },
  choc: function(ctx, dest, t, force) {
    var src = ctx.createBufferSource(); src.buffer = this.bruit(ctx);
    var filtre = ctx.createBiquadFilter(); filtre.type = 'bandpass';
    filtre.frequency.value = 1800 + Math.random() * 1600; filtre.Q.value = 2.5;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.9 * force, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(filtre); filtre.connect(g); g.connect(dest);
    src.start(t, Math.random() * 0.4); src.stop(t + 0.06);
    var o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(260 + Math.random() * 80, t);
    o.frequency.exponentialRampToValueAtTime(90, t + 0.06);
    var g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.5 * force, t);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(g2); g2.connect(dest); o.start(t); o.stop(t + 0.08);
  },
  // Dés qui roulent (nb = nombre de dés : plus de chocs quand il y en a plus)
  des: function(ctx, dest, t0, nb) {
    var t = t0, extra = Math.max(0, (nb || 2) - 2);
    for (var i = 0; i < 9; i++) {
      this.choc(ctx, dest, t, Math.max(0.25, 1 - i * 0.08));
      if (i % 2 === 0) this.choc(ctx, dest, t + 0.012 + Math.random() * 0.02, 0.6 - i * 0.04);
      for (var k = 0; k < extra && i < 5; k++) this.choc(ctx, dest, t + 0.02 + Math.random() * 0.04, 0.4);
      t += 0.045 + i * 0.022 + Math.random() * 0.02;
    }
  },
  note: function(ctx, dest, t, freq, duree, volume, type) {
    var o = ctx.createOscillator(); o.type = type || 'triangle'; o.frequency.value = freq;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + duree + 0.02);
  },
  zone: function(ctx, dest, t0, moi) {
    var notes = moi ? [1046.5, 1318.5, 1568, 2093] : [784, 987.8];
    var vol = moi ? 0.35 : 0.18;
    notes.forEach((f, i) => {
      this.note(ctx, dest, t0 + i * 0.08, f, 0.5, vol, 'triangle');
      this.note(ctx, dest, t0 + i * 0.08, f * 2, 0.25, vol * 0.25, 'sine');
    });
  },
  // Petit "toc" discret (dé gardé, case inscrite)
  toc: function(ctx, dest, t0) { this.note(ctx, dest, t0, 660, 0.08, 0.15, 'sine'); },
  victoire: function(ctx, dest, t0) {
    [523.3, 659.3, 784, 1046.5].forEach((f, i) => this.note(ctx, dest, t0 + i * 0.12, f, 0.35, 0.3, 'square'));
    this.note(ctx, dest, t0 + 0.5, 1046.5, 0.9, 0.3, 'triangle');
    this.note(ctx, dest, t0 + 0.5, 1318.5, 0.9, 0.22, 'triangle');
    this.note(ctx, dest, t0 + 0.5, 1568, 0.9, 0.18, 'triangle');
  },
  // ---------- Ambiances (5.67) : de longues boucles qui se mêlent (la Vallée) ----------
  // Sons.ambiance({ oiseaux: 0.8, pluie: 0.3 }) : le niveau voulu de chaque boucle (0 à 1, multiplié par son volume de base ci-dessous).
  // Chaque boucle (sons/ambiance-<nom>.mp3) se charge à la première demande, monte et descend en fondu (2 s) et s'arrête à 0.
  // Sons.ambiance(null) : tout se tait. Page cachée (écran éteint, autre appli) : silence, et reprise au retour.
  AMBIANCES: { oiseaux: 0.3, grillons: 0.22, ruisseau: 0.4, pluie: 0.6, vent: 0.3 },
  _amb: {},
  _ambVoulu: {},
  ambiance: function(niveaux) {
    this._ambVoulu = niveaux || {};
    if (!this.ctx && !niveaux) return;
    if (!this.obtenir()) return;
    if (!this._ambVu) {
      this._ambVu = true;
      document.addEventListener('visibilitychange', function () { Sons._ambAppliquer(); });
    }
    this._ambAppliquer();
  },
  _ambAppliquer: function() {
    var ctx = this.ctx, A = this._amb, V = this._ambVoulu, cache = document.hidden;
    if (!ctx) return;
    var t = ctx.currentTime;
    Object.keys(this.AMBIANCES).forEach(function (nom) {
      var cible = cache ? 0 : Math.max(0, Math.min(1, +V[nom] || 0)) * Sons.AMBIANCES[nom];
      var a = A[nom] || (A[nom] = {});
      a.cible = cible;
      if (!a.buf) { if (cible > 0.001) Sons._ambCharger(nom); return; }   // le chargement rappellera _ambAppliquer
      if (cible > 0.001 && !a.src) {
        var src = ctx.createBufferSource(), g = ctx.createGain();
        src.buffer = a.buf; src.loop = true; src.loopStart = a.ls; src.loopEnd = a.le;
        g.gain.value = 0; src.connect(g); g.connect(ctx.destination);
        src.start(t, a.ls + Math.random() * (a.le - a.ls));   // pas toujours le même début
        a.src = src; a.g = g;
      }
      if (!a.src) return;
      a.g.gain.cancelScheduledValues(t); a.g.gain.setValueAtTime(a.g.gain.value, t); a.g.gain.linearRampToValueAtTime(cible, t + 2);
      if (cible <= 0.001) {
        var s = a.src;
        clearTimeout(a.arret);
        a.arret = setTimeout(function () { if (a.src === s && !(a.cible > 0.001)) { try { s.stop(); } catch (e) {} a.src = null; } }, 2300);
      }
    });
  },
  _ambCharger: function(nom) {
    var a = this._amb[nom], ctx = this.ctx;
    if (a.charge || !window.fetch) return;
    a.charge = true;
    fetch('sons/ambiance-' + nom + '.mp3').then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (ab) { return new Promise(function (ok, ko) { var pr = ctx.decodeAudioData(ab, ok, ko); if (pr && pr.then) pr.then(ok, ko); }); })
      .then(function (b) {
        // Le silence que l'encodeur MP3 ajoute au début et à la fin ferait un trou à chaque tour : la boucle commence et finit au vrai son
        var d = b.getChannelData(0), i = 0, j = d.length - 1;
        while (i < j && Math.abs(d[i]) < 1e-4) i++;
        while (j > i && Math.abs(d[j]) < 1e-4) j--;
        a.buf = b; a.ls = i / b.sampleRate; a.le = (j + 1) / b.sampleRate;
        Sons._ambAppliquer();
      }).catch(function () { a.charge = false; });
  },
  jouer: function(nom, arg) {
    var ctx = this.obtenir();
    if (!ctx || ctx.state !== 'running') return;
    var t = ctx.currentTime + 0.02;
    // Avec un fichier : arg = volume relatif (choc), « moi » (zone : plus discret pour les autres), nombre de dés
    var F = this.FICHIERS[nom], plage = F && F.a;
    var vol = nom === 'zone' ? (arg ? 1 : 0.5) : nom === 'choc' && typeof arg === 'number' ? arg
      : plage ? plage[0] + (plage[1] - plage[0]) * Math.max(0, Math.min(1, typeof arg === 'number' ? arg : 0.5)) : 1;
    if (this.fichier(ctx, nom, t, vol)) {
      if (nom === 'des' && arg >= 3) this.fichier(ctx, nom, t + 0.09, 0.7);   // plus de dés, plus de bruit
      return;
    }
    // Secours : le son fabriqué par le code (s'il existe pour ce nom)
    var secours = { coup: 'choc', ko: 'choc', carte: 'toc', pioche: 'toc', tuile: 'toc', jetons: 'toc', or: 'toc', page: 'toc', porte: 'toc', coffre: 'toc', lame: 'choc', erreur: 'toc', gain: 'zone', melange: 'toc', pas: 'aucun', pasNeige: 'aucun' }[nom] || nom;
    if (typeof this[secours] !== 'function' || secours === 'jouer') return;
    var master = ctx.createGain(); master.gain.value = 1.4; master.connect(ctx.destination);
    this[secours](ctx, master, t, secours === 'zone' && nom === 'gain' ? true : arg);
  }
};

// ---------- Annonce vocale ----------
const Voix = {
  supportee: 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window,
  debloquee: false,
  debloquer: function() {
    if (!this.supportee || this.debloquee) return;
    try { speechSynthesis.speak(new SpeechSynthesisUtterance('')); this.debloquee = true; } catch (e) {}
  },
  dire: function(texte) {
    if (!this.supportee) return;
    try {
      speechSynthesis.cancel();
      var phrase = new SpeechSynthesisUtterance(texte);
      phrase.lang = 'fr-FR';
      var fr = speechSynthesis.getVoices().find(v => /^fr(-|_|$)/i.test(v.lang));
      if (fr) phrase.voice = fr;
      phrase.rate = 1.05;
      speechSynthesis.speak(phrase);
    } catch (e) {}
  }
};

// Étoiles ⭐ de « Mon compagnon » : dans etoiles.js (aussi chargé par brilliant/index.html, qui n'utilise pas ce fichier)

// ---------- Pseudo : choisi une fois sur le portail (profil du salon global), le même dans tous les jeux ----------
// Ordinateurs autour de la table : « 🤖 » + un prénom tiré au hasard (demandé par l'utilisateur, à la place de « Ordi », « Ordi 2 »…).
// Le « 🤖 » au début du nom suffit à reconnaître un ordinateur (anciennes parties « 🤖 Ordi » comprises).
const PRENOMS_ORDIS = ['Léon', 'Margot', 'Basile', 'Rosalie', 'Gaston', 'Suzanne', 'Félix', 'Odette', 'Achille', 'Colette', 'Marius', 'Lucienne',
  'Firmin', 'Agathe', 'Hector', 'Mireille', 'Anatole', 'Germaine', 'Barnabé', 'Josette', 'Eugène', 'Paulette', 'Octave', 'Simone',
  'Ernest', 'Huguette', 'Jules', 'Yvette', 'Gustave', 'Odile', 'Lucien', 'Ginette'];
function estNomOrdi(n) { return typeof n === 'string' && n.indexOf('🤖') === 0; }
function nomsOrdis(n, exclus) {
  var pris = (exclus || []).map(x => String(x).replace(/^🤖\s*/, '').toLowerCase());
  var l = PRENOMS_ORDIS.filter(p => pris.indexOf(p.toLowerCase()) === -1);
  for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; }
  return l.slice(0, n).map(p => '🤖 ' + p);
}

function pseudoPortail() {
  var p = lireStockage('desdale-profil');
  if (p && p.pseudo) return p.pseudo;
  // Pas encore de profil : le pseudo d'une ancienne partie, s'il y en a un
  for (var j in SALONS_JEUX) { var s = lireStockage(SALONS_JEUX[j]); if (s && s.pseudo) return s.pseudo; }
  return '';
}
// Dans un salon en cours, on garde le pseudo sous lequel on y est entré (sinon les autres ne nous reconnaîtraient plus)
function pseudoPour(cleSauvegarde) {
  var s = lireStockage(cleSauvegarde);
  return s && s.role && s.salon && s.pseudo ? s.pseudo : pseudoPortail();
}
// Ouvre le profil du salon global (bulle 💬) pour choisir son pseudo
function ouvrirProfilPortail(manquant) {
  if (manquant) vibrer([40, 40, 40]);
  if (window.SalonGlobal) SalonGlobal.ouvrir('profil');
  else alert('Choisis ton pseudo sur l\'accueil de Désdale.');
}

// Vibration : Android uniquement (iPhone ne la propose pas aux pages web)
// La Vallée de Désdale (3.48) : une page ouverte depuis la Vallée (ma maison, la crypte du Donjon, la boutique) y ramène au lieu de l'accueil.
// La Vallée pose `desdale-vallee` dans sessionStorage en y entrant ; l'accueil l'efface.
// Vallée et Donjon demandent un compagnon : sans lui, on passe d'abord par l'adoption (Mon compagnon),
// qui propose ensuite de repartir vers la page demandée (?puis=). Renvoie false si la page part ailleurs (4.89).
function exigerCompagnon() {
  var a = lireStockage('compagnon-animal');
  if (a && a.espece) return true;
  var ici = location.pathname.replace(/^.*\/(vallee|donjon)\/(index\.html)?$/, '$1/') + location.search;
  location.replace('compagnon/?puis=' + encodeURIComponent(/^(vallee|donjon)\//.test(ici) ? ici : 'vallee/'));
  return false;
}
function depuisVallee() { try { return sessionStorage.getItem('desdale-vallee') === '1'; } catch (e) { return false; } }
function adresseRetour() { return depuisVallee() ? 'vallee/' : 'index.html?choix'; }

// ---------- Cacher les barres du téléphone (plein écran du navigateur), commun aux pages qui le proposent (4.36) ----------
// Le navigateur n'accepte le plein écran qu'à la FIN d'un geste (pointerup, touchend, click ; pas pointerdown sur écran tactile),
// et il en sort quand on change de page ou d'appli : on le redemande donc au toucher suivant, tant que le réglage le veut.
// Chrome peut aussi réafficher ses barres en restant « en plein écran » : si la hauteur a nettement baissé, on sort pour redemander.
// PleinEcran.suivre(actif) : actif() dit si on le veut maintenant. PleinEcran.entrer() / sortir() pour un bouton.
// 4.42 : l'appli installée s'ouvre en plein écran (manifeste en « fullscreen ») : le téléphone cache lui-même ses barres,
// sans le message du navigateur. On ne demande alors plus jamais le plein écran du navigateur, qui afficherait ce message.
// 5.00 : réglage du profil « Boutons du téléphone toujours visibles » (desdale-barres) : l'appli installée reçoit alors un manifeste
// sans plein écran (manifest-barres.webmanifest, posé par l'accueil), et aucune page ne redemande le plein écran du navigateur
// 5.24 : option retirée (demandé par l'utilisateur, elle n'a jamais marché) ; la fonction reste pour les pages qui la consultent
function barresVisibles() { return false; }
function appliPleinEcran() {
  try { return window.matchMedia('(display-mode: fullscreen)').matches && !(document.fullscreenElement || document.webkitFullscreenElement); } catch (e) { return false; }
}
var PleinEcran = (function () {
  var demande = false, hFs = 0, actif = function () { return false; };
  function dedans() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function entrer() {
    if (typeof document === 'undefined' || dedans() || appliPleinEcran() || barresVisibles()) return;
    var el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!f) return;
    demande = true;
    try { var p = f.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(function () { demande = false; }); } catch (e) { demande = false; }
  }
  function sortir() {
    var f = document.exitFullscreen || document.webkitExitFullscreen;
    if (f && dedans()) try { var p = f.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  function suivre(fn) {
    actif = fn || actif;
    if (suivre._fait) return; suivre._fait = true;
    var fin = function () { if (!dedans()) { demande = false; hFs = 0; } };
    var barres = function () {
      if (document.hidden || !actif() || !dedans()) return;
      if (!hFs) { hFs = window.innerHeight; return; }
      if (window.innerHeight < hFs - 30) { sortir(); demande = false; hFs = 0; }
    };
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (t) { document.addEventListener(t, function () { fin(); setTimeout(barres, 400); }); });
    document.addEventListener('visibilitychange', function () { fin(); setTimeout(barres, 400); });
    window.addEventListener('resize', function () { setTimeout(barres, 300); });
    ['pointerup', 'touchend', 'click'].forEach(function (t) { document.addEventListener(t, function () { if (actif() && !demande && !dedans()) entrer(); }, true); });
  }
  return { suivre: suivre, entrer: entrer, sortir: sortir, dedans: dedans };
})();

// Le lundi de la semaine en cours (« 2026-12-07 ») : les classements de la semaine repartent de zéro ce jour-là
function lundiCourant(t) {
  var d = new Date(t || Date.now()); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function vibrer(motif) {
  try { if (navigator.vibrate) navigator.vibrate(motif); } catch (e) {}
}

// ---------- Geste « retour » du téléphone (3.75, signalé par l'utilisateur : « les back via geste font rollback certains avancements ») ----------
// 1) Une page revenue du cache du navigateur (bfcache) reprendrait son état d'avant en mémoire et pourrait réécrire des
//    données plus anciennes par-dessus les nouvelles : on la recharge depuis le stockage, avant que la page ne réagisse
//    (écouteur posé avant ceux de la page, qui ne sont pas appelés).
// 2) Sur les pages autres que l'accueil, le geste retour ne quitte plus la page sans prévenir : une petite fenêtre propose
//    l'accueil (ou la Vallée si l'on vient d'elle), ou de rester. L'entrée d'historique n'est posée qu'au premier toucher
//    (sans geste, Chrome saute ces entrées).
(function () {
  window.addEventListener('pageshow', function (ev) {
    if (ev.persisted) { ev.stopImmediatePropagation(); location.reload(); }
  });
  var garde = false, ouverte = null, partant = null;
  // 3) (4.13, demandé par l'utilisateur : « le retour sur l'accueil doit fermer l'application, pas revenir sur les états précédents »)
  //    Aucune page de Désdale ne s'empile plus dans l'historique : un lien ou un changement d'adresse vers une autre page du site
  //    REMPLACE la page courante. L'accueil est donc toujours la première page : le retour y ferme l'appli installée.
  //    L'entrée de garde d'une page de jeu est d'abord retirée (history.back), sinon elle resterait sous l'accueil.
  function partir(adr) {
    if (!garde) return location.replace(adr);
    garde = false; partant = adr;
    try { history.back(); } catch (e) {}
    setTimeout(function () { if (partant) { var a = partant; partant = null; location.replace(a); } }, 500);
  }
  function memePage(u) { return u.origin === location.origin && u.pathname === location.pathname && u.search === location.search; }
  if (window.navigation && navigation.addEventListener) {
    navigation.addEventListener('navigate', function (ev) {
      if (ev.navigationType !== 'push' || !ev.cancelable || ev.hashChange || ev.downloadRequest || ev.formData) return;
      if (ev.destination.sameDocument) return;   // pushState de la page (entrée de garde)
      var u;
      try { u = new URL(ev.destination.url); } catch (e) { return; }
      if (u.origin !== location.origin) return;
      ev.preventDefault();
      partir(u.href);
    });
  } else {
    // Navigateur sans cet outil : au moins les liens
    document.addEventListener('click', function (ev) {
      if (ev.defaultPrevented || ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      var a = ev.target.closest && ev.target.closest('a[href]');
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      var u;
      try { u = new URL(a.href, document.baseURI); } catch (e) { return; }
      if (u.origin !== location.origin || memePage(u)) return;
      ev.preventDefault();
      partir(u.href);
    });
  }
  window.addEventListener('popstate', function () {
    if (!partant) return;
    var a = partant; partant = null;
    location.replace(a);
  });
  var base = document.querySelector('base');
  if (!base || base.getAttribute('href') !== '../') return;   // l'accueil : pas de fenêtre, le retour quitte l'appli
  function poser() {
    if (garde || ouverte) return;   // fenêtre ouverte : toucher un de ses boutons ne repose pas l'entrée
    try { history.pushState({ desdaleRetour: 1 }, '', location.href); garde = true; } catch (e) {}
  }
  document.addEventListener('pointerdown', poser, true);
  function vallee() { try { return sessionStorage.getItem('desdale-vallee') === '1'; } catch (e) { return false; } }
  function fermer() { if (ouverte) { ouverte.remove(); ouverte = null; } }
  function aller(adr) { fermer(); location.replace(new URL(adr, document.baseURI).href); }
  window.addEventListener('popstate', function () {
    if (!garde) return;
    garde = false;
    if (ouverte) return;
    var st = document.createElement('style');
    st.textContent = '.dsd-retour{position:fixed;inset:0;z-index:100000;background:rgba(15,20,30,.55);display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,sans-serif}' +
      '.dsd-retour>div{background:#fff;color:#1f2937;border-radius:16px;padding:18px 16px 14px;width:100%;max-width:330px;box-shadow:0 10px 30px rgba(0,0,0,.3);text-align:center}' +
      '.dsd-retour b{display:block;font-size:1.1em;margin-bottom:4px}.dsd-retour p{margin:0 0 14px;color:#6b7280;font-size:.92em}' +
      '.dsd-retour button{display:block;width:100%;margin-top:8px;padding:12px;border-radius:12px;border:1px solid #d1d5db;background:#f3f4f6;font:inherit;font-weight:700;color:#1f2937;cursor:pointer}' +
      '.dsd-retour button.p{background:#2d3a4b;color:#fff;border-color:#2d3a4b}';
    var d = document.createElement('div');
    d.className = 'dsd-retour';
    var v = vallee();
    d.innerHTML = '<div><b>Quitter cette page ?</b><p>Ta partie est gardée : tu la retrouveras en revenant.</p>' +
      (v ? '<button class="p" data-a="vallee/">⛰️ Retour à la Vallée</button>' : '') +
      '<button class="' + (v ? '' : 'p') + '" data-a="index.html?choix">🏠 Retour à l\'accueil</button>' +
      '<button data-a="">Rester ici</button></div>';
    d.appendChild(st);
    d.addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b && ev.target !== d) return;
      var a = b ? b.getAttribute('data-a') : '';
      if (a) return aller(a);
      fermer(); poser();
    });
    document.body.appendChild(d);
    ouverte = d;
  });
})();

// L'audio et la voix ne démarrent qu'après un geste : chaque toucher les (re)débloque
document.addEventListener('pointerdown', function () {
  if (Sons.ctx === null || Sons.ctx.state !== 'running') Sons.obtenir();
  Voix.debloquer();
}, true);

// Service worker : mise en cache pour l'application installée
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function (e) { console.warn('Service worker :', e); });
  });
}
