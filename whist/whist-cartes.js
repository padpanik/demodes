// ================== WHIST : LES CARTES (SVG faits par le code, le dessin des cartes du Poker, lettres françaises R, D, V) ==================
// WC.svg(id, quatre) : la face d'une carte ('As', 'Th'…), viewBox 50 × 70 ; quatre = cartes en 4 couleurs ; WC.DOS : le dos.

var WC = (function () {
  var SYMBOLES = {
    h: 'M0 7.2 C-1.4 5.8 -8 1.6 -8 -3 C-8 -6.2 -5.6 -8 -3.6 -8 C-1.8 -8 -0.6 -6.9 0 -5.8 C0.6 -6.9 1.8 -8 3.6 -8 C5.6 -8 8 -6.2 8 -3 C8 1.6 1.4 5.8 0 7.2 Z',
    d: 'M0 -8.6 C1.6 -6 4.2 -2.6 6.4 0 C4.2 2.6 1.6 6 0 8.6 C-1.6 6 -4.2 2.6 -6.4 0 C-4.2 -2.6 -1.6 -6 0 -8.6 Z',
    s: 'M0 -8.4 C1.6 -5.6 8 -2.4 8 1.6 C8 4.4 5.8 5.8 3.8 5.8 C2.4 5.8 1.2 5 0.7 4.2 C0.9 6 1.6 7.4 2.8 8.4 L-2.8 8.4 C-1.6 7.4 -0.9 6 -0.7 4.2 C-1.2 5 -2.4 5.8 -3.8 5.8 C-5.8 5.8 -8 4.4 -8 1.6 C-8 -2.4 -1.6 -5.6 0 -8.4 Z',
    c: 'M0 -8.4 A3.7 3.7 0 0 1 3.4 -3.2 A3.7 3.7 0 1 1 3 3.9 C2.2 3.9 1.3 3.5 0.8 3 C1 5.4 1.8 7.2 3 8.4 L-3 8.4 C-1.8 7.2 -1 5.4 -0.8 3 C-1.3 3.5 -2.2 3.9 -3 3.9 A3.7 3.7 0 1 1 -3.4 -3.2 A3.7 3.7 0 0 1 0 -8.4 Z'
  };
  var COULEUR_2 = { h: '#d6262f', d: '#d6262f', s: '#141618', c: '#141618' };
  var COULEUR_4 = { h: '#d6262f', d: '#1c6fd1', s: '#141618', c: '#1f8a3b' };
  var CACHE_CARTES = {};
  function svgCarte(id, quatre) {
    var cle = id + (quatre ? '4' : '2');
    if (CACHE_CARTES[cle]) return CACHE_CARTES[cle];
    var r = id.charAt(0), s = id.charAt(1), col = (quatre ? COULEUR_4 : COULEUR_2)[s], txt = { T: '10', K: 'R', Q: 'D', J: 'V' }[r] || r;     // lettres françaises : roi, dame, valet
    var police = 'font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-weight="800" fill="' + col + '"';
    var svg = '<svg viewBox="0 0 50 70" xmlns="http://www.w3.org/2000/svg">' +
      // Fond uni : un dégradé à identifiant disparaît quand la première carte qui le définit est cachée (même piège qu'au Tarot)
      '<rect x="0.6" y="0.6" width="48.8" height="68.8" rx="5.2" fill="#fbfbfc" stroke="#c4c9ce" stroke-width="1.1"/>' +
      '<text x="' + (txt.length > 1 ? 3 : 5) + '" y="21" font-size="' + (txt.length > 1 ? 18 : 21) + '" letter-spacing="' + (txt.length > 1 ? -1.5 : 0) + '" ' + police + '>' + txt + '</text>' +
      '<path d="' + SYMBOLES[s] + '" transform="translate(10.6 31) scale(0.78)" fill="' + col + '"/>' +
      '<path d="' + SYMBOLES[s] + '" transform="translate(33 50) scale(1.85)" fill="' + col + '"/>';
    if (r === 'J' || r === 'Q' || r === 'K') svg += '<rect x="21" y="35" width="24" height="30" rx="3" fill="none" stroke="' + col + '" stroke-opacity="0.18" stroke-width="1"/>';
    svg += '</svg>';
    return (CACHE_CARTES[cle] = svg);
  }
  var DOS = '<svg viewBox="0 0 50 70" xmlns="http://www.w3.org/2000/svg">' +
    '<rect x="0.6" y="0.6" width="48.8" height="68.8" rx="5.2" fill="#fff" stroke="#c4c9ce" stroke-width="1"/><rect x="3.4" y="3.4" width="43.2" height="63.2" rx="3.6" fill="#1d6b4c"/>' +
    '<rect x="3.4" y="3.4" width="43.2" height="63.2" rx="3.6" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="0.8"/>' +
    '<circle cx="25" cy="35" r="9.5" fill="#7a1a29" stroke="#f3d7a1" stroke-width="1.3"/><text x="25" y="39.6" text-anchor="middle" font-size="13" font-weight="900" fill="#f3d7a1" font-family="Georgia,serif">D</text></svg>';
  return { svg: svgCarte, DOS: DOS };
})();
