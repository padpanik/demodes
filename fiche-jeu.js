// ================== FICHE DE JEU (composant commun à toutes les pages de jeu) ==================
// Le canevas est le même partout : en-tête (logo, nom, résumé, bouton « ⇦ Jeux » en haut à droite),
// 4 onglets sur toute la largeur (🎲 Partie · ▶️ Jouer · ⚙️ Réglages · 📖 Règles), puis le contenu de l'onglet choisi.
// Chaque jeu ne fournit que ses particularités, par des « emplacements » (slots) :
//
//   <fiche-jeu jeu="yams" nom="Yams" resume="Désdale · 5 dés, 5 colonnes" :onglet.sync="onglet"
//              :son.sync="sonActif" :connexion="role ? connexion : ''">
//     <template v-slot:logo> … </template>        ancien logo (montré seulement si icones-jeux.js n'est pas chargé)
//     <template v-slot:partie> … </template>      onglet Partie : salon, jouer seul…
//     <template v-slot:jouer> … </template>       onglet Jouer : l'écran de jeu
//     <template v-slot:reglages> … </template>    onglet Réglages (après les réglages de base, voir <reglages-base>)
//     <template v-slot:regles> … </template>      onglet Règles
//     <template v-slot:infos> … </template>       (facultatif) petits éléments à droite des onglets pendant le jeu
//   </fiche-jeu>
//
// Les onglets restent dans la page (v-show) : rien n'est détruit en changeant d'onglet.
// Dépend seulement de Vue 2 (chargé aussi par brilliant/index.html, qui n'utilise pas commun.js).

(function () {
  var CSS = `
  /* Mode simple : la page n'affiche que le bloc choisi sur l'accueil (« Jouer seul » ou « Jouer avec mes amis ») */
  .fj-entree-seul .bloc-amis, .fj-entree-amis .bloc-seul { display: none !important; }
  /* Mode simple : options (version, nombre d'ordinateurs, niveau…) repliées sous « ⚙️ Options » ; gros bouton de retour à l'accueil */
  .fj-options-repliees .bloc-options, .fj-options-repliees .opt-seul { display: none !important; }
  .fj-simple { display: flex; gap: 8px; margin-bottom: 10px; }
  .fj-accueil { flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px; background: #fff; border: 2px solid #ced4da; border-radius: 14px;
                font-size: 1.15em; font-weight: 800; color: #1d2b36; text-decoration: none; padding: 11px 10px; }
  .fj-accueil svg { width: 22px; height: 22px; flex-shrink: 0; }
  .fj-accueil { white-space: nowrap; }
  .fj-opt { flex-shrink: 0; background: #fff; border: 2px solid #ced4da; border-radius: 14px; font: inherit; font-size: 1em; font-weight: 700; color: #495057; padding: 0 12px; cursor: pointer; }
  .fj-opt.ouvert { background: #e7f5ff; border-color: #74c0fc; color: #1864ab; }
  .fiche-jeu { width: 100%; }
  .fj-tete { position: relative; display: flex; align-items: center; gap: 12px; padding: 2px 94px 10px 4px; }
  .fj-tete .fj-logo { flex-shrink: 0; display: flex; align-items: center; justify-content: center; min-width: 44px; }
  .fj-tete .fj-titre { min-width: 0; }
  .fj-tete h1 { margin: 0; font-size: 1.45em; line-height: 1.15; letter-spacing: -0.5px; }
  .fj-tete p { margin: 2px 0 0; color: #6b7a86; font-size: 0.9em; line-height: 1.3; }
  .fj-retour-ico { display: inline-flex; align-items: center; margin-right: 4px; gap: 1px; line-height: 0; }
  .fj-retour { position: absolute; top: 2px; right: 0; display: inline-flex; align-items: center; font-weight: 700; font-size: 0.85em; color: #3b5568; text-decoration: none;
               background: #e3e8ec; border-radius: 10px; padding: 7px 10px; }
  .fj-barre { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; }
  .fj-onglets { flex: 1; display: flex; background: #e3e8ec; border-radius: 11px; padding: 3px; gap: 2px; }
  .fj-onglets button { flex: 1; border: none; background: transparent; font: inherit; display: flex; flex-direction: column; align-items: center; gap: 1px;
                       padding: 4px 2px; border-radius: 8px; font-weight: 600; font-size: 0.8em; color: #5b6b78; cursor: pointer; }
  .fj-onglets button.actif { background: #fff; color: #1d2b36; box-shadow: 0 1px 3px rgba(0,0,0,0.12); }
  .fj-onglets .ico { display: flex; line-height: 0; color: #8795a1; transition: color 0.15s, transform 0.15s; }
  .fj-onglets button.actif .ico { color: #1c7ed6; transform: translateY(-1px); }
  .fj-barre.fj-en-jeu { margin-top: -4px; }   /* en jeu, pas de marge en haut : « Arrêter » à gauche et le son à droite laissent le milieu libre pour l'œilleton de la caméra */
  .fj-arreter { display: inline-flex; align-items: center; gap: 2px; border: none; background: #e3e8ec; color: #3b5568; border-radius: 11px; font: inherit;
                font-weight: 700; font-size: 0.95em; padding: 8px 12px 8px 6px; cursor: pointer; }
  .fj-en-jeu .fj-infos { margin-left: auto; }
  .fj-infos { display: flex; align-items: center; gap: 3px; white-space: nowrap; }
  .fj-son { border: none; background: transparent; color: #3b5568; line-height: 0; padding: 4px; border-radius: 8px; cursor: pointer; }
  .fj-son.off { color: #9aa7b1; }
  .fj-point { width: 9px; height: 9px; border-radius: 50%; background: #42b983; }
  .fj-point.attente { background: #f0a030; animation: fj-clignote 1s infinite; }
  @keyframes fj-clignote { 50% { opacity: 0.3; } }
  .pseudo-portail { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 4px 0 10px; color: #3b4b57; }
  .pseudo-portail b { color: #1d2b36; }
  .lien-profil { border: none; background: #eef4ff; color: #1c5fb0; font: inherit; font-weight: 700; font-size: 0.88em; border-radius: 9px; padding: 4px 10px; cursor: pointer; }
  .carte.regles ul { padding-left: 18px; margin: 8px 0 0; font-size: 0.92em; line-height: 1.5; color: #3b4b57; }
  .petit-titre { font-size: 0.85em; font-weight: 700; color: #5b6b78; margin: 6px 0 4px; }
  .fj-abandon { width: 100%; margin-top: 6px; padding: 9px; border-radius: 10px; border: 1px dashed #e8a1a1; background: #fff5f5; color: #b02a2a; font: inherit; font-weight: 700; font-size: 0.9em; cursor: pointer; }
  .fj-abandon.confirme { border-style: solid; background: #e03131; color: #fff; }
  .fj-reglages-base label { display: flex; align-items: center; gap: 8px; padding: 5px 0; cursor: pointer; }
  `;
  var style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  // Icônes dessinées au trait (SVG maison, couleur du texte : grises au repos, colorées sur l'onglet actif)
  function svg(corps) {
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + corps + '</svg>';
  }
  var ICONES = {
    // Partie : un dé
    config: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="8.5" cy="8.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.1" fill="currentColor" stroke="none"/>'),
    // Jouer : lecture dans un cercle
    play: svg('<circle cx="12" cy="12" r="8.75"/><path d="M10.2 8.6 L15.6 12 L10.2 15.4 Z" fill="currentColor"/>'),
    // Réglages : trois curseurs
    reglages: svg('<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>'),
    // Règles : livre ouvert
    regles: svg('<path d="M12 6.5C10.2 5 7.6 4.5 4 4.8v12.6c3.6-.3 6.2.2 8 1.7 1.8-1.5 4.4-2 8-1.7V4.8c-3.6-.3-6.2.2-8 1.7z"/><path d="M12 6.5v12.6"/>')
  };
  var RETOUR = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6 L8.5 12 L14.5 18"/></svg>' +
               '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/></svg>';
  // Son : haut-parleur avec ondes, ou barré
  var SON = { oui: svg('<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" fill-opacity="0.15"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.5 7.5 0 0 1 0 10.4"/>'),
              non: svg('<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" fill-opacity="0.15"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>') };
  var ONGLETS = [
    { cle: 'config', ico: ICONES.config, nom: 'Partie' },
    { cle: 'play', ico: ICONES.play, nom: 'Jouer' },
    { cle: 'reglages', ico: ICONES.reglages, nom: 'Réglages' },
    { cle: 'regles', ico: ICONES.regles, nom: 'Règles' }
  ];

  // Mode simple : « seul » ou « amis », choisi sur l'accueil (?seul / ?amis), gardé pour ce jeu le temps de la session ('' hors mode simple)
  function modeEntree(jeu) {
    if (typeof modeSimple !== 'function' || !modeSimple()) return '';
    var m = /[?&](seul|amis)\b/.exec(location.search), k = 'desdale-entree-' + (jeu || location.pathname);
    try {
      if (m) sessionStorage.setItem(k, m[1]);
      return m ? m[1] : sessionStorage.getItem(k) || '';
    } catch (e) { return m ? m[1] : ''; }
  }

  Vue.component('fiche-jeu', {
    props: {
      jeu: String,                                     // identifiant du jeu, pour sa nouvelle icône (icones-jeux.js)
      nom: String,
      resume: String,
      onglet: { type: String, default: 'config' },
      son: { type: Boolean, default: undefined },     // bouton 🔊 pendant le jeu (absent si non fourni)
      connexion: { type: String, default: '' }         // '' : pas de salon ; 'ok' : point vert ; autre : point orange
    },
    data: function () { return { ONGLETS: ONGLETS, RETOUR: RETOUR, SON: SON, icNeuves: typeof IconesJeux !== 'undefined', vallee: typeof depuisVallee === 'function' && depuisVallee(), entree: modeEntree(this.jeu), options: false, aOptions: false, simple: typeof modeSimple === 'function' && modeSimple() }; },
    computed: { iconeNeuve: function () { return this.jeu && this.icNeuves ? IconesJeux.svg(this.jeu, 64) : ''; } },
    // Mode simple, « Jouer seul » de l'accueil : la page est ouverte avec ?seul → la partie solo démarre (ou reprend) tout de suite.
    // La page a fini de se monter (setTimeout) ; demarrerSolo reprend la partie en cours s'il y en a une ; Assaut et Bataille navale : nouvellePartie.
    mounted: function () {
      // Le bouton « ⚙️ Options » n'apparaît que si la page a des options marquées
      if (this.simple) this.aOptions = !!this.$el.querySelector('.bloc-options, .opt-seul');
      var m = /[?&](seul|amis)\b/.exec(location.search), reglages = /[?&]reglages\b/.test(location.search);
      if (!m) return;
      // 5.58 : invitation (?amis&salon=…) : on garde le salon dans l'adresse, salon-global.js y entre tout seul puis le retire
      var sal = /[?&](salon=[^&]+)/.exec(location.search);
      try { history.replaceState(history.state, '', location.pathname + (sal ? '?' + sal[1] : '') + location.hash); } catch (e) {}
      if (m[1] !== 'seul') return;
      // « Changer les réglages » (fenêtre de l'accueil en mode simple) : on reste sur l'onglet Partie, options dépliées
      if (reglages) { this.options = true; return; }
      var p = this.$root;
      setTimeout(() => {
        if (!p || p.role) return;
        if (typeof p.lancerSeul === 'function') p.lancerSeul();   // la page a sa façon de lancer tout de suite (Poker : sans l'écran « Ma table »)
        else if (typeof p.demarrerSolo === 'function') p.demarrerSolo();
        else if (p.partieEnCours) this.choisir('play');
        else if (typeof p.nouvellePartie === 'function') p.nouvellePartie();
      }, 0);
    },
    methods: {
      choisir: function (cle) { this.$emit('update:onglet', cle); this.$emit('onglet', cle); },
      // Mode simple : options de la partie (blocs .bloc-options et .opt-seul) repliées ; ce bouton les déplie
      basculerOptions: function () { this.options = !this.options; },
      // « Arrêter » : retour aux onglets. Partie seule : quitterSolo de la page (arrête les ordinateurs, la partie reste à reprendre) ;
      // défi d'un boss (Vallée, Expédition) : on y retourne ; en salon : simple retour à l'onglet Partie (on y reste dans le salon).
      arreter: function () {
        var r = this.$root;
        if (typeof r.demanderArret === 'function') return r.demanderArret();   // la page a sa propre question (Donjon, Expédition)
        if (r.boss && typeof r.retourVallee === 'function') return r.retourVallee();
        if (r.boss && typeof r.retourExpedition === 'function') return r.retourExpedition();
        if (!r.role && typeof r.quitterSolo === 'function' && (r.solo || r.jeu)) return r.quitterSolo();
        this.choisir('config');
      },
      basculerSon: function () {
        var v = !this.son;
        this.$emit('update:son', v);
        try { if (v && typeof Sons !== 'undefined') Sons.jouer('toc'); } catch (e) {}
      }
    },
    template: `
      <div class="fiche-jeu" :class="[entree ? 'fj-entree-' + entree : '', simple && !options ? 'fj-options-repliees' : '']">
        <header class="fj-tete" v-show="onglet !== 'play'">
          <div class="fj-logo" v-if="iconeNeuve" v-html="iconeNeuve"></div><div class="fj-logo" v-else><slot name="logo"></slot></div>
          <div class="fj-titre"><h1>{{ nom }}</h1><p>{{ resume }}</p></div>
          <a class="fj-retour" :href="vallee ? 'vallee/' : 'index.html?choix'" :title="vallee ? 'Retour dans la Vallée' : 'Retour à la liste des jeux'"><span class="fj-retour-ico" v-html="RETOUR"></span>{{ vallee ? 'Vallée' : 'Jeux' }}</a>
        </header>
        <div class="fj-barre" :class="{ 'fj-en-jeu': onglet === 'play' }">
          <!-- Pendant la partie (onglet Jouer) : pas d'onglets, un bouton « Arrêter » qui y ramène (pour tous les jeux, demandé par l'utilisateur) -->
          <button v-if="onglet === 'play'" class="fj-arreter" @click="arreter"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>Arrêter</button>
          <nav v-else class="fj-onglets">
            <button v-for="o in ONGLETS" :key="o.cle" :class="{ actif: onglet === o.cle }" @click="choisir(o.cle)"><span class="ico" v-html="o.ico"></span>{{ o.nom }}</button>
          </nav>
          <div class="fj-infos" v-if="onglet === 'play'">
            <slot name="infos"></slot>
            <button v-if="son !== undefined" class="fj-son" :class="{ off: !son }" @click="basculerSon" :title="son ? 'Couper le son' : 'Remettre le son'" v-html="son ? SON.oui : SON.non"></button>
            <span v-if="connexion" class="fj-point" :class="{ attente: connexion !== 'ok' }"></span>
          </div>
        </div>
        <div v-show="onglet === 'config'">
          <div v-if="simple" class="fj-simple">
            <a class="fj-accueil" href="index.html?choix"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11.5L12 4.5l8 7"/><path d="M6.5 10v9.5h11V10"/><path d="M10.2 19.5v-5.2h3.6v5.2"/></svg>Retour à l'accueil</a>
            <button v-if="aOptions" class="fj-opt" :class="{ ouvert: options }" @click="basculerOptions">⚙️ Options</button>
          </div>
          <slot name="partie"></slot>
        </div>
        <div v-show="onglet === 'play'"><slot name="jouer"></slot></div>
        <div v-show="onglet === 'reglages'"><slot name="reglages"></slot></div>
        <div v-show="onglet === 'regles'"><slot name="regles"></slot></div>
      </div>`
  });

  // Abandonner la partie solo en cours, depuis l'onglet Partie (3.74, demandé par l'utilisateur : « générique et commun »,
  // pour ne pas avoir à y penser dans chaque nouveau jeu). Deux touchers : le second confirme (4 s pour le faire).
  //   <abandon-solo v-if="soloEnCours" @abandonner="abandonnerSolo"></abandon-solo>
  // La page efface sa partie solo dans abandonnerSolo (sauvegarde comprise).
  Vue.component('abandon-solo', {
    props: { texte: { type: String, default: 'Abandonner la partie en cours' } },
    data: function () { return { confirme: false }; },
    methods: {
      toucher: function () {
        if (!this.confirme) { this.confirme = true; clearTimeout(this._t); this._t = setTimeout(() => { this.confirme = false; }, 4000); return; }
        clearTimeout(this._t); this.confirme = false; this.$emit('abandonner');
      }
    },
    beforeDestroy: function () { clearTimeout(this._t); },
    template: `<button type="button" class="fj-abandon" :class="{ confirme: confirme }" @click="toucher">{{ confirme ? '⚠️ Touche encore pour confirmer' : '🏳️ ' + texte }}</button>`
  });

  // Réglages de base, les mêmes dans tous les jeux : on ne passe que ceux que le jeu utilise (.sync)
  //   <reglages-base :son.sync="sonActif" :vibration.sync="vibrationActive" :voix.sync="voixActive" :ecran.sync="garderEcran"></reglages-base>
  Vue.component('reglages-base', {
    props: { son: { type: Boolean, default: undefined }, vibration: { type: Boolean, default: undefined },
             voix: { type: Boolean, default: undefined }, ecran: { type: Boolean, default: undefined } },
    computed: {
      lignes: function () {
        var l = [];
        if (this.son !== undefined) l.push({ cle: 'son', txt: '🔊 Sons' });
        if (this.vibration !== undefined && typeof navigator.vibrate === 'function') l.push({ cle: 'vibration', txt: '📳 Vibrations' });
        if (this.voix !== undefined && 'speechSynthesis' in window) l.push({ cle: 'voix', txt: '🗣️ Annoncer mon tour' });
        if (this.ecran !== undefined && 'wakeLock' in navigator) l.push({ cle: 'ecran', txt: '☀️ Garder l\'écran allumé' });
        return l;
      }
    },
    template: `
      <div class="fj-reglages-base">
        <label v-for="r in lignes" :key="r.cle" class="case-a-cocher">
          <input type="checkbox" :checked="$props[r.cle]" @change="$emit('update:' + r.cle, $event.target.checked)"> {{ r.txt }}
        </label>
      </div>`
  });
})();
