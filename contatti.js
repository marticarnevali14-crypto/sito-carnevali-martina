// 1) Barra in alto: illumina la voce della sezione in cui ci si trova.
// 2) Modulo "Lavoriamo insieme?": prepara la mail gia' scritta per Martina.
//    L'indirizzo e' quello del riquadro con la mail (#contatto-mail).
(function () {
  var voci = ['chi-sono', 'progetti', 'passioni', 'contatti'].map(function (id) {
    return { sezione: document.getElementById(id), link: document.querySelector('.menu-voce[href="#' + id + '"]') };
  });
  var inAttesa = false;
  function illumina() {
    inAttesa = false;
    var radice = document.documentElement;
    var fondo = window.innerHeight + window.scrollY >= radice.scrollHeight - 4;
    var attiva = null;
    voci.forEach(function (v) {
      // la sezione conta quando arriva nella parte alta dello schermo
      if (v.sezione.getBoundingClientRect().top <= window.innerHeight * 0.4) attiva = v;
    });
    if (fondo) attiva = voci[voci.length - 1];
    voci.forEach(function (v) {
      v.link.classList.toggle('qui', v === attiva);
      if (v === attiva) v.link.setAttribute('aria-current', 'true'); else v.link.removeAttribute('aria-current');
    });
  }
  function chiedi() { if (!inAttesa) { inAttesa = true; requestAnimationFrame(illumina); } }
  window.addEventListener('scroll', chiedi, { passive: true });
  window.addEventListener('resize', chiedi);
  illumina();

  var modulo = document.getElementById('modulo');
  var esito = document.getElementById('modulo-esito');
  modulo.addEventListener('submit', function (e) {
    e.preventDefault(); // i campi vuoti o sbagliati li segnala gia' il browser
    var nome = modulo.elements.nome.value.trim();
    var mail = modulo.elements.email.value.trim();
    var testo = modulo.elements.messaggio.value.trim();
    window.location.href = document.getElementById('contatto-mail').getAttribute('href') +
      '?subject=' + encodeURIComponent('Lavoriamo insieme? — ' + nome) +
      '&body=' + encodeURIComponent(testo + '\r\n\r\n' + nome + '\r\n' + mail);
    esito.textContent = 'Si apre la tua posta con il messaggio pronto: premi invio lì. Se non si apre, scrivimi alla mail che trovi in questa pagina.';
  });
})();
