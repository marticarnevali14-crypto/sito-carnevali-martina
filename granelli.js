// Copertina: migliaia di granelli formano un'immagine, restano fermi,
// poi si spostano e compongono la successiva (4 immagini, in ciclo).
(function () {
  // ---------- Valori da modificare a piacere ----------
  // I puntini partono e arrivano piano: a occhio la figura sembra ferma circa
  // 1,8 secondi in più di PAUSA. Con 250 si vede ferma per circa 2 secondi.
  var PAUSA = 250;         // millisecondi di pausa completa
  var MOVIMENTO = 4500;    // millisecondi per passare all'immagine dopo
  var QUANTI = 90000;      // numero di granelli
  var GRANELLO = 2.4;      // grandezza di un granello in px
  var COLORE = [125, 21, 48];   // bordeaux del sito (#7d1530)

  var TELEFONO = 0.62;     // su telefono e tablet le figure sono rimpicciolite di tanto (la pallina ha il suo: telefono)

  // Posizione di ogni immagine nella copertina (su computer: 1800 x 961).
  // cx, cy = centro; scala = ingrandimento; allarga = stira in larghezza; ruota = girata in orizzontale;
  // fondo = colore che si vede dietro ai puntini;
  // sfondo = colore di fondo dell'immagine originale: serve solo a
  // riconoscere la forma, non va cambiato.
  var SCENE = [
    { cx: 900,  cy: 650, scala: 3.2,  ruota: true,  sfondo: [151, 99, 163], fondo: [22, 10, 12] },
    { cx: 900,  cy: 655, scala: 2.58, allarga: 1.25, ruota: true,  sfondo: [166, 99, 166], fondo: [22, 10, 12] },
    { cx: 900,  cy: 650, scala: 3.2,  ruota: true,  sfondo: [214, 121, 27], fondo: [22, 10, 12] },
    { cx: 895,  cy: 628, scala: 2.0,  ruota: false, telefono: 1.02, sfondo: [240, 126, 1], fondo: [22, 10, 12] }
  ];
  // ----------------------------------------------------

  var W, H, inPiedi, sopra;
  var canvas = document.getElementById('hero-granelli');
  var blocco = document.getElementById('blocco-nome');

  // Misura la copertina. Su computer e' larga (1800 x 961); su telefono e tablet
  // e' piu' stretta e le figure stanno al centro dello spazio sotto il nome.
  function formato() {
    var r = canvas.getBoundingClientRect(), prima = W + 'x' + H;
    inPiedi = r.width / r.height < 1.4;
    W = inPiedi ? 1000 : 1800;
    H = inPiedi ? Math.round(1000 * r.height / r.width) : 961;
    sopra = (blocco.getBoundingClientRect().bottom - r.top) / r.width * W;
    return prima !== W + 'x' + H;
  }
  formato();
  var dati = window.IMMAGINI_GRANELLI;
  if (!canvas || !dati) return;
  var gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return; // senza WebGL resta lo sfondo nero

  var menoMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Zone coperte dal nome e dal riquadro bordeaux: inutile metterci granelli.
  function visibile(x, y) {
    if (inPiedi) return x >= 0 && x < W && y < H && y >= sopra - 4;
    return x >= 0 && x < W && y < H && y >= (x < 1150 ? sopra - 4 : 241);
  }

  // Trasforma un'immagine in granelli: più il colore si stacca dallo sfondo,
  // più granelli si raccolgono in quel punto.
  function creaGranelli(img, scena) {
    var w = img.naturalWidth, h = img.naturalHeight;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    var px = ctx.getImageData(0, 0, w, h).data;
    var s = scena.sfondo, k = inPiedi ? scena.telefono || TELEFONO : 1;
    var cx = inPiedi ? W / 2 : scena.cx, cy = inPiedi ? (sopra + H) / 2 : scena.cy;
    var cumulata = new Float32Array(w * h), totale = 0;

    function posizione(ix, iy) {
      var dx = (ix - w / 2) * scena.scala * k, dy = (iy - h / 2) * scena.scala * k;
      return scena.ruota ? [cx - dy * (scena.allarga || 1), cy + dx] : [cx + dx, cy + dy];
    }

    var i, p;
    for (i = 0; i < w * h; i++) {
      p = posizione(i % w + 0.5, Math.floor(i / w) + 0.5);
      if (visibile(p[0], p[1])) {
        var r = px[i * 4] - s[0], g = px[i * 4 + 1] - s[1], b = px[i * 4 + 2] - s[2];
        var d = Math.sqrt(r * r + g * g + b * b);
        if (d > 14) totale += Math.min(d, 110);
      }
      cumulata[i] = totale;
    }

    var lista = [];
    for (i = 0; i < QUANTI; i++) {
      var t = Math.random() * totale, a = 0, z = w * h - 1;
      while (a < z) {
        var m = (a + z) >> 1;
        if (cumulata[m] > t) z = m; else a = m + 1;
      }
      p = posizione(a % w + Math.random(), Math.floor(a / w) + Math.random());
      lista.push({
        x: p[0], y: p[1],
        // ordine quasi da sinistra a destra: i granelli scorrono, non si teletrasportano
        ordine: p[0] + Math.random() * 260
      });
    }
    lista.sort(function (u, v) { return u.ordine - v.ordine; });

    var out = new Float32Array(QUANTI * 2);
    lista.forEach(function (g, n) {
      out.set([g.x, g.y], n * 2);
    });
    var buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW);
    return buffer;
  }

  function shader(tipo, testo) {
    var s = gl.createShader(tipo);
    gl.shaderSource(s, testo);
    gl.compileShader(s);
    return s;
  }

  var prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, [
    'attribute vec2 posA, posB, caso;',
    'uniform float t, punto; uniform vec2 misure;',
    'void main() {',
    '  float k = clamp(t * 1.35 - caso.x * 0.35, 0.0, 1.0);', // ognuno parte un po' dopo
    '  k = k * k * k * (k * (k * 6.0 - 15.0) + 10.0);',
    '  vec2 p = mix(posA, posB, k);',
    '  float volo = sin(k * 3.14159);',                        // onda durante il viaggio
    '  p += volo * 38.0 * vec2(sin(p.y * 0.013 + caso.y * 1.5), cos(p.x * 0.011 + caso.y * 1.5));',
    '  p += volo * 16.0 * (caso - 0.5);',
    '  gl_Position = vec4(p.x / misure.x * 2.0 - 1.0, 1.0 - p.y / misure.y * 2.0, 0.0, 1.0);',
    '  gl_PointSize = punto * (0.75 + caso.y * 0.5);',
    '}'
  ].join('\n')));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, [
    'precision mediump float; uniform vec3 colore;',
    'void main() {',
    '  if (length(gl_PointCoord - 0.5) > 0.56) discard;',
    '  gl_FragColor = vec4(colore, 1.0);',
    '}'
  ].join('\n')));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  var uT = gl.getUniformLocation(prog, 't');
  var uPunto = gl.getUniformLocation(prog, 'punto');
  var uMisure = gl.getUniformLocation(prog, 'misure');
  gl.uniform3f(gl.getUniformLocation(prog, 'colore'), COLORE[0] / 255, COLORE[1] / 255, COLORE[2] / 255);

  var caso = new Float32Array(QUANTI * 2);
  for (var n = 0; n < caso.length; n++) caso[n] = Math.random();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, caso, gl.STATIC_DRAW);
  attributo('caso', 2, 0, 0);

  function attributo(nome, dimensione, passo, inizio) {
    var a = gl.getAttribLocation(prog, nome);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, dimensione, gl.FLOAT, false, passo, inizio);
  }

  function misura() {
    // tiene conto anche dell'ingrandimento della pagina, per restare nitido
    var d = Math.min((window.devicePixelRatio || 1) * canvas.getBoundingClientRect().width / W, inPiedi ? 3 : 2) || 1;
    canvas.width = W * d;
    canvas.height = H * d;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(uPunto, GRANELLO * d);
    gl.uniform2f(uMisure, W, H);
  }

  function avvia(immagini) {
    var buffer;
    function prepara() {
      if (buffer) buffer.forEach(function (b) { gl.deleteBuffer(b); });
      buffer = immagini.map(function (img, i) { return creaGranelli(img, SCENE[i]); });
    }
    formato();
    prepara();
    var attuale = 0, inizio = performance.now(), inVista = true, richiesta = 0, timer = 0;

    function collega() {
      var dopo = (attuale + 1) % buffer.length;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer[attuale]);
      attributo('posA', 2, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer[dopo]);
      attributo('posB', 2, 0, 0);
    }

    function disegna(t) {
      // anche lo sfondo passa gradualmente da un colore all'altro
      var a = SCENE[attuale].fondo, b = SCENE[(attuale + 1) % SCENE.length].fondo;
      var k = t * t * (3 - 2 * t);
      gl.clearColor(
        (a[0] + (b[0] - a[0]) * k) / 255,
        (a[1] + (b[1] - a[1]) * k) / 255,
        (a[2] + (b[2] - a[2]) * k) / 255, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uT, t);
      gl.drawArrays(gl.POINTS, 0, QUANTI);
    }

    function prossima() {
      attuale = (attuale + 1) % buffer.length;
      collega();
    }

    // Immagine ferma: si disegna una volta sola, poi si aspetta.
    function fermo() {
      disegna(0);
      timer = setTimeout(function () {
        if (menoMovimento.matches) { prossima(); fermo(); return; }
        inizio = performance.now();
        richiesta = requestAnimationFrame(muovi);
      }, PAUSA);
    }

    function muovi(ora) {
      var t = Math.max(0, (ora - inizio) / MOVIMENTO);
      if (t >= 1) { prossima(); fermo(); return; }
      disegna(t);
      richiesta = requestAnimationFrame(muovi);
    }

    function ferma() {
      clearTimeout(timer);
      cancelAnimationFrame(richiesta);
    }

    function riparti() {
      ferma();
      if (inVista) fermo();
    }

    var largo = window.innerWidth;
    window.addEventListener('resize', function () {
      // sul telefono la barra del browser va e viene: conta solo se la copertina cambia
      var cambiata = formato();
      if (!cambiata && largo === window.innerWidth) return;
      largo = window.innerWidth;
      ferma();
      if (cambiata) { prepara(); collega(); }
      misura();
      riparti();
    });
    // Quando la copertina non si vede, l'animazione si mette in pausa.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (voci) {
        var ora = voci[voci.length - 1].isIntersecting;
        if (ora !== inVista) { inVista = ora; riparti(); }
      }).observe(canvas);
    }

    misura();
    collega();
    fermo();
  }

  Promise.all(dati.map(function (src) {
    return new Promise(function (ok, errore) {
      var img = new Image();
      img.onload = function () { ok(img); };
      img.onerror = errore;
      img.src = src;
    });
  })).then(function (immagini) {
    avvia(immagini);
  });
})();
