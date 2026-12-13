-- Base D1 « desdale-registre » : une fiche publique par personne (Joueur.id).
-- Les scores sont rangés en JSON dans la fiche : une publication = une seule ligne écrite,
-- et le classement se calcule sur le téléphone (quelques dizaines d'amis).
-- Plus tard, sans rien casser : table « traces » (cairns, messages des Terres), boss de la semaine…
CREATE TABLE IF NOT EXISTS joueurs (
  id     TEXT PRIMARY KEY,      -- Joueur.id (la personne, suit la sauvegarde)
  jeton  TEXT NOT NULL,         -- empreinte du jeton d'écriture (le 1er envoi réserve l'identifiant)
  pseudo TEXT NOT NULL,
  profil TEXT NOT NULL,         -- JSON : couleur, émoji, résumé du compagnon
  scores TEXT NOT NULL,         -- JSON : { clé: { v, d } } (parties par jeu, records)
  vu     INTEGER NOT NULL,      -- dernière publication (ms)
  cree   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS joueurs_vu ON joueurs (vu);

-- 4.27 : la copie de chaque maison (visite quand l'ami n'est pas là), réécrite quand on range sa maison
CREATE TABLE IF NOT EXISTS maisons (
  id      TEXT PRIMARY KEY,     -- Joueur.id (même que joueurs.id)
  donnees TEXT NOT NULL,        -- JSON : compagnon (sans ses besoins), pièces et objets, coupes exposées
  vu      INTEGER NOT NULL
);
-- 4.27 : la boîte aux lettres (mot tout fait, câlin, cadeau de récolte), vidée par son propriétaire après lecture
CREATE TABLE IF NOT EXISTS lettres (
  n    INTEGER PRIMARY KEY AUTOINCREMENT,
  pour TEXT NOT NULL,           -- destinataire (joueurs.id)
  de   TEXT NOT NULL,           -- expéditeur (joueurs.id)
  quoi TEXT NOT NULL,           -- JSON : { mot, calin, cadeau: { r, n }, p }
  t    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS lettres_pour ON lettres (pour, n);

-- 5.88 : les parcours du mini-golf (sets de trous). Lus par tous ceux qui ont le code d'accès, écrits par l'admin seul.
-- Un parcours du jeu (jardin, plage) publié ici remplace celui du code ; « retire » = on revient à celui du code (ou il disparaît).
-- statut : 'publie', 'retire' (plus tard : 'propose', pour les propositions de chacun ; auteur = Joueur.id)
CREATE TABLE IF NOT EXISTS golf_sets (
  id      TEXT PRIMARY KEY,     -- identifiant du parcours (jardin, plage, ou nouveau : 2 à 16 lettres et chiffres)
  donnees TEXT NOT NULL,        -- JSON : { id, nom, ico, texte, theme, trous: [...] }
  rev     INTEGER NOT NULL,     -- numéro de version, +1 à chaque publication
  statut  TEXT NOT NULL,
  auteur  TEXT,
  vu      INTEGER NOT NULL,
  cree    INTEGER NOT NULL
);
-- Les versions précédentes de chaque parcours (30 au plus), pour revenir en arrière
CREATE TABLE IF NOT EXISTS golf_historique (
  n       INTEGER PRIMARY KEY AUTOINCREMENT,
  id      TEXT NOT NULL,
  donnees TEXT NOT NULL,
  rev     INTEGER NOT NULL,
  statut  TEXT NOT NULL,
  t       INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS golf_historique_id ON golf_historique (id, n);
-- Réglages du serveur : 'admin' = empreinte du jeton de l'admin (gardée à la première activation)
CREATE TABLE IF NOT EXISTS reglages (
  cle    TEXT PRIMARY KEY,
  valeur TEXT NOT NULL
);
