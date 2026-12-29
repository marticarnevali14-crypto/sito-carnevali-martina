// Tutte le misure del sito sono in "rem" e seguono la larghezza dello schermo
// (vedi l'inizio di style.css). Qui si dice al foglio di stile quanto e' largo
// lo spazio vero, senza contare la barra di scorrimento del browser.
(function () {
  var radice = document.documentElement, ultima = 0;
  function misura() {
    var largo = radice.clientWidth;
    if (largo === ultima) return;
    ultima = largo;
    radice.style.setProperty('--largo', largo + 'px');
  }
  window.addEventListener('resize', misura);
  misura();
})();
