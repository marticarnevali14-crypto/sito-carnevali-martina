// Progetti: arrivando su un progetto la pagina si ferma con scritta e foto.
// Uno scorrimento ingrandisce la foto al centro (la pagina resta ferma),
// quello dopo fa scendere. Vale per rotella, dito e tastiera.
(function () {
  // ---------- Valori da modificare a piacere ----------
  var LARGA = 0.78;       // larghezza della foto grande (1 = tutto lo schermo)
  var ALTA = 0.9;         // altezza della foto grande (1 = tutto lo schermo)
  var SECONDI = 0.75;     // quanto dura l'ingrandimento
  // ----------------------------------------------------

  // Ogni progetto ha un po' di spazio in piu' da scorrere, che non si vede perche'
  // il palco sta fermo: serve ad assorbire gli scorrimenti veloci.
  var RISERVA = 0.9, FINE = 40;
  var menoMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!window.CSS || !CSS.supports('overflow', 'clip')) return; // browser vecchi: foto normale
  var barra = document.getElementById('barra');
  var tutte = Array.prototype.map.call(document.querySelectorAll('.apertura'), function (el) {
    return {
      el: el, palco: el.querySelector('.palco'), testata: el.querySelector('.testata'),
      posto: el.querySelector('.foto-progetto'), foto: el.querySelector('.foto-grande'),
      testo: el.querySelector('.testo-progetto'),
      grande: false, ora: 0, attiva: false, dove: 0 // dove: -1 non ancora arrivati, 0 ci siamo, 1 passata
    };
  });
  var alto = 0, schermo = 0, misurato = '';
  var anima = null;          // la foto che si sta muovendo
  var blocco = 0;            // fino a quando si ignora lo scorrimento in corso
  var ultimo = 0;            // ultimo gesto di chi guarda
  var libero = true;         // true durante i salti dei menu: nessuna fermata
  function adesso() { return performance.now(); }

  function cima(a) { return a.el.getBoundingClientRect().top - alto; }
  function inizio(a) { return cima(a) + window.scrollY; }
  function fine(a) { return inizio(a) + schermo * RISERVA - FINE; }
  function vai(y) { if (Math.abs(window.scrollY - y) > 0.5) window.scrollTo({ top: y, behavior: 'instant' }); }
  function posizione(a) {
    var c = cima(a);
    return c > 1.5 ? -1 : c < -schermo * RISERVA - 1 ? 1 : 0;
  }
  function ferma() { // il progetto fermo sullo schermo in questo momento
    for (var i = 0; i < tutte.length; i++) if (tutte[i].attiva && posizione(tutte[i]) === 0) return tutte[i];
    return null;
  }

  function misura() {
    if (anima) { cancelAnimationFrame(anima.richiesta); anima = null; }
    alto = barra.offsetHeight;
    var largo = document.documentElement.clientWidth;
    tutte.forEach(function (a) {
      a.el.classList.remove('si-apre');
      a.el.style.height = a.posto.style.height = a.foto.style.cssText = a.testo.style.opacity = '';
      a.el.classList.add('si-apre');
      schermo = a.palco.offsetHeight;
      a.attiva = !menoMovimento.matches && a.testata.offsetHeight <= schermo;
      if (!a.attiva) { a.el.classList.remove('si-apre'); return; } // schermo troppo basso
      var p = a.palco.getBoundingClientRect(), f = a.foto.getBoundingClientRect();
      a.da = { x: f.left - p.left, y: f.top - p.top, l: f.width, a: f.height };
      var l = largo * LARGA, h = schermo * ALTA;
      if (largo < schermo) { // telefono e tablet in verticale
        l = largo * 0.96;
        h = Math.min(h, a.foto.id === 'foto-grow' ? l / 1.4 : l * 1.15);
      }
      a.fino = { x: (largo - l) / 2, y: (schermo - h) / 2, l: l, a: h };
      a.posto.style.height = f.height + 'px';
      a.el.style.height = schermo * (1 + RISERVA) + 'px';
      a.ora = a.grande ? 1 : 0;
      disegna(a);
    });
    tutte.forEach(function (a) { if (a.attiva) a.dove = posizione(a); });
  }

  function disegna(a) {
    var t = a.ora, d = a.da, f = a.fino, s = a.foto.style;
    function tra(k) { return d[k] + (f[k] - d[k]) * t; }
    s.position = 'absolute';
    s.left = (tra('x') - d.x).toFixed(1) + 'px';
    s.top = (tra('y') - d.y).toFixed(1) + 'px';
    s.width = tra('l').toFixed(1) + 'px';
    s.height = tra('a').toFixed(1) + 'px';
    a.testo.style.opacity = Math.max(0, 1 - t * 2.2).toFixed(3);
  }

  function zoom(a, grande) {
    var da = a.ora, via = adesso();
    a.grande = grande;
    anima = a;
    (function passo() {
      var t = Math.min(1, (adesso() - via) / 1000 / SECONDI);
      a.ora = da + ((grande ? 1 : 0) - da) * (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2);
      disegna(a);
      if (t < 1) { a.richiesta = requestAnimationFrame(passo); return; }
      anima = null;
      vai(grande ? fine(a) : inizio(a)); // non si vede: il palco e' fermo
      trattieni();
    })();
  }

  // Il gesto in corso va lasciato finire: conta solo quello dopo.
  var limite = 0;
  function trattieni() { blocco = adesso() + 160; limite = adesso() + 1400; }
  function trattenuto() { return anima || adesso() < Math.min(blocco, limite); }

  // Un gesto verso il basso (1) o l'alto (-1). true = la pagina non deve muoversi.
  function gesto(verso) {
    var t = adesso(), a = ferma();
    ultimo = t;
    libero = false;
    if (!a) return false;
    if (trattenuto()) { blocco = t + 160; return true; }
    if (verso > 0 && !a.grande) { vai(inizio(a)); zoom(a, true); return true; }
    if (verso < 0 && a.grande) { vai(inizio(a)); zoom(a, false); return true; }
    return false;
  }

  function scorre() {
    tutte.forEach(function (a) {
      if (!a.attiva) return;
      var prima = a.dove, ora = posizione(a);
      a.dove = ora;
      if (libero) return;
      if (anima === a) { vai(inizio(a)); a.dove = 0; return; }
      var tocca = adesso() - ultimo < 2500; // sta scorrendo chi guarda, non un salto
      if (!tocca) return;
      if (prima === -1 && ora >= 0) {        // si arriva dall'alto: ci si ferma qui
        if (a.grande) { a.grande = false; a.ora = 0; disegna(a); }
        vai(inizio(a)); a.dove = 0; trattieni();
      } else if (prima === 1 && ora <= 0) {  // si torna su: la foto rimpicciolisce da sola
        vai(inizio(a)); a.dove = 0;
        if (a.grande) zoom(a, false);
      } else if (ora === 0 && trattenuto()) {
        vai(a.grande ? fine(a) : inizio(a));
      } else if (ora === 0 && !a.grande && cima(a) < -1.5) {
        vai(inizio(a));                      // scritta e foto restano ferme finche' non si ingrandisce
      } else if (ora === 1 && prima === 0 && !a.grande) {
        vai(inizio(a)); a.dove = 0;
      }
    });
  }

  window.addEventListener('scroll', scorre, { passive: true });
  window.addEventListener('wheel', function (e) {
    if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (gesto(e.deltaY > 0 ? 1 : -1) && e.cancelable) e.preventDefault();
  }, { passive: false });

  // dito: decide il primo movimento, poi vale per tutto il gesto
  var dito = null;
  window.addEventListener('touchstart', function (e) {
    dito = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, deciso: false, fermo: false } : null;
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (!dito || e.touches.length !== 1) return;
    ultimo = adesso();
    var dy = dito.y - e.touches[0].clientY, dx = dito.x - e.touches[0].clientX;
    if (!dito.deciso && Math.abs(dy) + Math.abs(dx) > 3) {
      dito.deciso = true;
      dito.fermo = Math.abs(dy) >= Math.abs(dx) && gesto(dy > 0 ? 1 : -1);
    }
    if (dito.fermo && e.cancelable) e.preventDefault();
  }, { passive: false });
  window.addEventListener('touchend', function () { ultimo = adesso(); }, { passive: true });

  window.addEventListener('keydown', function (e) {
    var giu = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (!giu || e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented) return;
    if (e.target.closest && e.target.closest('input, textarea, button, video')) return;
    if (e.key === ' ' && e.shiftKey) giu = -1;
    if (gesto(giu)) e.preventDefault();
  });

  // menu e ruota: si salta senza fermate, e i progetti ripartono da capo
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href^="#"]');
    if (!link) return;
    if (anima) { cancelAnimationFrame(anima.richiesta); anima = null; }
    libero = true;
    tutte.forEach(function (a) { if (a.attiva) { a.grande = false; a.ora = 0; disegna(a); } });
  }, true);

  function rimisura() {
    var ora = document.documentElement.clientWidth + 'x' + window.innerHeight;
    if (ora === misurato) return;
    // sul telefono la barra del browser va e viene: conta solo se il palco cambia
    var stesso = misurato.split('x')[0] === ora.split('x')[0] && schermo &&
      tutte.some(function (a) { return a.attiva; }) && tutte[0].palco.offsetHeight === schermo;
    misurato = ora;
    if (!stesso) misura();
  }
  window.addEventListener('resize', rimisura);
  menoMovimento.addEventListener('change', misura);
  rimisura();
  // i caratteri arrivano dopo e cambiano le altezze: si rimisura, e se il link
  // porta a una sezione ci si riposiziona
  window.addEventListener('load', function () {
    misura();
    var qui = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (qui) qui.scrollIntoView();
  });
  if (document.fonts) document.fonts.ready.then(misura);
})();
