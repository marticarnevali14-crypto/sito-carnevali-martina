// Indice dei progetti: i riquadri girano su un ovale in senso orario.
// Con il mouse sopra un riquadro la giostra rallenta, senza fermarsi; con un clic si scende
// alla sezione di quel progetto.
(function () {
  // ---------- Valori da modificare a piacere ----------
  var GIRO = 45;         // secondi per un giro completo (più alto = più lento)
  var LENTO = 0.3;      // velocità con il mouse sopra (1 = normale, 0 = ferma)
  // La forma dell'ovale si cambia in style.css: larghezza e altezza di #giostra.
  // ----------------------------------------------------

  var giostra = document.getElementById('giostra');
  if (!giostra) return;
  var riquadri = Array.prototype.slice.call(giostra.querySelectorAll('.riquadro'));
  var menoMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
  var percorso = 0; // da 0 a 1 lungo l'ovale; il primo progetto parte in alto

  // Sull'ovale i riquadri devono restare alla stessa distanza (e alla stessa
  // velocità) anche ai lati: misuro il bordo a pezzetti e cammino su quello.
  var PEZZI = 720, lungo = [], raggioX = 0, raggioY = 0;
  function misura() {
    raggioX = (giostra.clientWidth - riquadri[0].offsetWidth) / 2;
    raggioY = (giostra.clientHeight - riquadri[0].offsetHeight) / 2;
    lungo = [0];
    for (var p = 1; p <= PEZZI; p++) {
      var a0 = (p - 1) / PEZZI * 2 * Math.PI, a1 = p / PEZZI * 2 * Math.PI;
      lungo.push(lungo[p - 1] + Math.hypot((Math.sin(a1) - Math.sin(a0)) * raggioX, (Math.cos(a1) - Math.cos(a0)) * raggioY));
    }
  }
  misura();
  function angoloDi(q) { // da "quanta strada" ad angolo, partendo dall'alto
    var meta = (q - Math.floor(q)) * lungo[PEZZI], da = 0, a = PEZZI;
    while (a - da > 1) { var m = (da + a) >> 1; if (lungo[m] <= meta) da = m; else a = m; }
    return (da + (meta - lungo[da]) / (lungo[a] - lungo[da])) / PEZZI * 2 * Math.PI - Math.PI / 2;
  }
  var velocita = 1, attivo = null, inVista = true, prima = 0, richiesta = 0;

  function disponi() {
    riquadri.forEach(function (r, i) {
      var a = angoloDi(percorso + i / riquadri.length);
      var x = Math.cos(a) * raggioX, y = Math.sin(a) * raggioY;
      r.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)';
      // chi sta più in basso passa davanti: così i titoli, in alto, non si coprono
      r.style.zIndex = r === attivo ? 2000 : Math.round(1000 + y);
    });
  }

  function gira(ora) {
    var dt = Math.min((ora - prima) / 1000, 0.1);
    prima = ora;
    // rallenta e riprende con dolcezza
    velocita += ((attivo ? LENTO : 1) - velocita) * Math.min(1, dt * 6);
    percorso += velocita * dt / GIRO;
    disponi();
    richiesta = requestAnimationFrame(gira);
  }

  function aggiorna() {
    cancelAnimationFrame(richiesta);
    disponi();
    if (inVista && !menoMovimento.matches) {
      prima = performance.now();
      richiesta = requestAnimationFrame(gira);
    }
  }

  function attiva(r) {
    if (attivo) attivo.classList.remove('attivo');
    attivo = r;
    if (r) r.classList.add('attivo');
    disponi();
  }

  riquadri.forEach(function (r) {
    r.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') attiva(r); });
    r.addEventListener('pointerleave', function () { if (attivo === r) attiva(null); });
    r.addEventListener('focus', function () { if (r.matches(':focus-visible')) attiva(r); });
    r.addEventListener('blur', function () { if (attivo === r) attiva(null); });
    r.addEventListener('click', function (e) {
      var sezione = document.querySelector(r.getAttribute('href'));
      if (!sezione || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      history.pushState(null, '', r.getAttribute('href'));
      sezione.scrollIntoView({ behavior: menoMovimento.matches ? 'auto' : 'smooth' });
    });
  });

  // Ferma quando non si vede, per non pesare sul computer.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (voci) {
      inVista = voci[voci.length - 1].isIntersecting;
      aggiorna();
    }).observe(giostra);
  }
  window.addEventListener('resize', function () { misura(); disponi(); });
  menoMovimento.addEventListener('change', aggiorna);
  aggiorna();
})();
