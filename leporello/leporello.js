// Leporello 3D del progetto 06: si prende con la manina e si gira
// trascinando; con un clic (o con i pulsanti) si apre e si chiude.
// Le pagine sono i 22 file p01.jpg ... p22.jpg di questa cartella.
(function () {
  // ---------- Valori da modificare a piacere ----------
  // Grandezza e apertura si cambiano in style.css, in #leporello-visore:
  // --pagina, --piega e --chiuso (hanno valori diversi su tablet e telefono).
  var SECONDI = 1.7;           // quanto ci mette ad aprirsi o a chiudersi
  var SENSIBILITA = 1;         // quanto gira trascinando (2 = il doppio)
  // ----------------------------------------------------

  // Ogni foglio ha due facce: [davanti, dietro], da sinistra a destra.
  var FOGLI = [[1, 8], [2, 7], [3, 6], [4, 5], [9, 12], [10, 11], [13, 18], [14, 17], [15, 16], [19, 22], [20, 21]];
  var CHIUSO = 89.2;           // gradi di ogni piega quando e' chiuso
  var COPERTINA = 72;          // giro che mostra la copertina, di tre quarti

  var visore = document.getElementById('leporello-visore');
  var bApri = document.getElementById('leporello-apri');
  var bGira = document.getElementById('leporello-gira');
  if (!visore) return;
  var menoMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
  var RAD = Math.PI / 180;

  var LARGA, PIEGA, GRANDE_CHIUSO;
  function faccia(numero, classe) {
    var f = document.createElement('div');
    f.className = 'lep-faccia ' + classe;
    var i = document.createElement('img');
    i.src = 'leporello/p' + (numero < 10 ? '0' : '') + numero + '.jpg';
    i.alt = '';
    i.draggable = false;
    f.appendChild(i);
    return f;
  }

  function avvia() {
    var ombra = document.createElement('div');
    ombra.className = 'lep-ombra';
    var corpo = document.createElement('div');
    corpo.className = 'lep-corpo';
    var fogli = FOGLI.map(function (n) {
      var el = document.createElement('div');
      el.className = 'lep-foglio';
      var a = faccia(n[0], 'lep-davanti'), b = faccia(n[1], 'lep-dietro');
      el.appendChild(a);
      el.appendChild(b);
      corpo.appendChild(el);
      return { el: el, a: a, b: b };
    });
    visore.appendChild(ombra);
    visore.appendChild(corpo);

    var aperto = false, apertura = 0;                 // 0 chiuso, 1 aperto
    var giro = COPERTINA, metaGiro = COPERTINA;       // rotazione, in gradi
    var alto = -5, metaAlto = -5;
    var morbido = 3.5, toccato = false, visibile = false, prima = 0, richiesta = 0;

    function misura() {
      var s = getComputedStyle(visore);
      LARGA = fogli[0].el.offsetWidth;
      PIEGA = parseFloat(s.getPropertyValue('--piega'));
      GRANDE_CHIUSO = parseFloat(s.getPropertyValue('--chiuso'));
    }

    function disegna() {
      var t = apertura * apertura * (3 - 2 * apertura);
      var piega = CHIUSO + (PIEGA - CHIUSO) * t;
      // ogni foglio parte dal bordo destro di quello prima
      var x = [0], z = [0], gradi = [], k, r;
      for (k = 0; k < fogli.length; k++) {
        gradi.push(k % 2 ? -piega : piega);
        r = gradi[k] * RAD;
        x.push(x[k] + LARGA * Math.cos(r));
        z.push(z[k] - LARGA * Math.sin(r));
      }
      var cx = x[fogli.length] / 2, cz = (Math.min.apply(null, z) + Math.max.apply(null, z)) / 2;
      var scala = GRANDE_CHIUSO + (1 - GRANDE_CHIUSO) * t;
      corpo.style.transform = 'scale(' + scala.toFixed(4) + ') rotateX(' + alto.toFixed(2) + 'deg) rotateY(' + giro.toFixed(2) + 'deg)';
      var mezzo = 0;
      fogli.forEach(function (f, i) {
        f.el.style.transform = 'translate3d(' + (x[i] - cx).toFixed(2) + 'px,' + -LARGA + 'px,' + (z[i] - cz).toFixed(2) + 'px) rotateY(' + gradi[i].toFixed(2) + 'deg)';
        // luce da sinistra: le facce girate dall'altra parte sono piu' scure
        var w = (giro + gradi[i]) * RAD, luce = Math.cos(w) * 0.85 - Math.sin(w) * 0.5;
        f.a.style.setProperty('--buio', (0.13 * (1 - luce)).toFixed(3));
        f.b.style.setProperty('--buio', (0.13 * (1 + luce)).toFixed(3));
      });
      for (k = 0; k < x.length; k++) {
        r = giro * RAD;
        mezzo = Math.max(mezzo, Math.abs((x[k] - cx) * Math.cos(r) + (z[k] - cz) * Math.sin(r)));
      }
      ombra.style.transform = 'translate(-50%, 0) scaleX(' + (mezzo * scala * 2 / ombra.offsetWidth).toFixed(4) + ')';
    }

    function anima(ora) {
      var dt = Math.min((ora - prima) / 1000, 0.05);
      prima = ora;
      var fermo = menoMovimento.matches;
      var verso = aperto ? 1 : 0, passo = fermo ? 1 : dt / SECONDI;
      var q = fermo ? 1 : 1 - Math.exp(-morbido * dt);
      apertura += Math.max(-passo, Math.min(passo, verso - apertura));
      giro += (metaGiro - giro) * q;
      alto += (metaAlto - alto) * q;
      var finito = apertura === verso && Math.abs(metaGiro - giro) < 0.02 && Math.abs(metaAlto - alto) < 0.02;
      if (finito) { giro = metaGiro; alto = metaAlto; }
      disegna();
      richiesta = finito || !visibile ? 0 : requestAnimationFrame(anima);
    }
    function muovi() {
      if (richiesta || !visibile) return;
      prima = performance.now();
      richiesta = requestAnimationFrame(anima);
    }

    // la posizione "dritta" piu' vicina: da aperto fronte o retro, da chiuso copertina o quarta
    function vicino(base, ogni) { return base + Math.round((metaGiro - base) / ogni) * ogni; }

    function apriChiudi() {
      toccato = true;
      aperto = !aperto;
      morbido = 3.5;
      metaGiro = aperto ? vicino(0, 180) : vicino(COPERTINA, 360);
      metaAlto = -5;
      scrivi();
      muovi();
    }
    function gira() {
      toccato = true;
      morbido = 3.5;
      metaGiro = vicino(aperto ? 0 : COPERTINA, 180) + 180;
      metaAlto = -5;
      muovi();
    }
    function scrivi() {
      bApri.textContent = aperto ? 'Chiudi' : 'Apri';
      visore.setAttribute('aria-label', 'Leporello in 3D: ' + (aperto ? 'chiudi' : 'apri'));
    }
    bApri.addEventListener('click', apriChiudi);
    bGira.addEventListener('click', gira);

    // ----- la manina -----
    var presa = null, trascinato = false;
    function ruota(dx, dy) {
      toccato = true;
      morbido = 12;
      metaGiro += dx;
      metaAlto = Math.max(-25, Math.min(25, metaAlto - dy));
      muovi();
    }
    visore.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      presa = { x: e.clientX, y: e.clientY, daX: e.clientX, daY: e.clientY };
      trascinato = false;
      visore.setPointerCapture(e.pointerId);
      visore.classList.add('preso');
    });
    visore.addEventListener('pointermove', function (e) {
      if (!presa) return;
      if (Math.abs(e.clientX - presa.daX) + Math.abs(e.clientY - presa.daY) > 6) trascinato = true;
      if (trascinato) {
        var passo = 340 * SENSIBILITA / visore.getBoundingClientRect().width;
        ruota((e.clientX - presa.x) * passo, (e.clientY - presa.y) * passo * 0.6);
      }
      presa.x = e.clientX;
      presa.y = e.clientY;
    });
    function lascia() { presa = null; visore.classList.remove('preso'); }
    visore.addEventListener('pointerup', lascia);
    visore.addEventListener('pointercancel', lascia);
    visore.addEventListener('click', function (e) {
      if (trascinato && e.detail) { trascinato = false; return; } // era un trascinamento
      apriChiudi();
    });
    visore.addEventListener('keydown', function (e) {
      var f = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key];
      if (f) { e.preventDefault(); ruota(f[0], f[1]); }
    });

    scrivi();
    misura();
    disegna();
    window.addEventListener('resize', function () { misura(); disegna(); });

    // Si muove solo quando si vede; la prima volta si apre da solo.
    new IntersectionObserver(function (voci) {
      var v = voci[voci.length - 1];
      visibile = v.isIntersecting;
      if (!visibile) { cancelAnimationFrame(richiesta); richiesta = 0; return; }
      muovi();
      if (v.intersectionRatio >= 0.6 && !toccato) {
        setTimeout(function () { if (!toccato && visibile) apriChiudi(); }, 900);
      }
    }, { threshold: [0, 0.6] }).observe(visore);
  }

  var guardia = new IntersectionObserver(function (voci) {
    if (!voci[voci.length - 1].isIntersecting) return;
    guardia.disconnect();
    avvia();
  }, { rootMargin: '1200px' });
  guardia.observe(visore);
})();
