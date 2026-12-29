// Occhiali 3D del progetto 01: si prendono con la manina e si girano
// trascinando; con un clic (senza trascinare) aprono
// o chiudono le stanghette. Tutto si carica solo quando ci si avvicina.
(function () {
  // ---------- Valori da modificare a piacere ----------
  var MONTATURA = '#c22a2e';   // colore della montatura
  var LENTE = '#555555';       // colore della lente
  var SENSIBILITA = 1;         // quanto girano trascinando (2 = il doppio)
  var DOLCEZZA = 12;           // più basso = movimento più morbido e lento
  var GRANDEZZA = 5;           // grandezza degli occhiali
  // ----------------------------------------------------

  var visore = document.getElementById('occhiali-visore');
  var invito = document.getElementById('occhiali-invito');
  if (!visore) return;
  var CARTELLA = 'occhiali3d/';
  var menoMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

  function script(nome) {
    return new Promise(function (ok, errore) {
      var s = document.createElement('script');
      s.src = CARTELLA + nome;
      s.onload = ok;
      s.onerror = errore;
      document.body.appendChild(s);
    });
  }

  function carica() {
    script('three.min.js')
      .then(function () {
        return Promise.all(['GLTFLoader.js', 'RoomEnvironment.js', 'modello.js'].map(script));
      })
      .then(function () {
        var testo = atob(window.MODELLO_OCCHIALI);
        var dati = new Uint8Array(testo.length);
        for (var i = 0; i < testo.length; i++) dati[i] = testo.charCodeAt(i);
        window.MODELLO_OCCHIALI = null;
        return new Promise(function (ok, errore) {
          new THREE.GLTFLoader().parse(dati.buffer, '', function (g) { ok(g.scene); }, errore);
        });
      })
      .then(avvia)
      .catch(function (e) {
        console.error(e);
        invito.textContent = 'Il modello 3D non si può mostrare su questo browser.';
      });
  }

  // Mette l'asta dentro un gruppo che ha il centro nella cerniera.
  function cerniera(grezzo, asta, box, lato) {
    var perno = new THREE.Vector3(
      lato > 0 ? box.max.x - 0.0015 : box.min.x + 0.0015,
      (box.min.y + box.max.y) / 2,
      box.max.z - 0.0015);
    var g = new THREE.Group();
    g.position.copy(perno);
    grezzo.add(g);
    asta.position.sub(perno);
    g.add(asta);
    return g;
  }

  function avvia(grezzo) {
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.outputEncoding = THREE.sRGBEncoding;
    visore.appendChild(renderer.domElement);

    var scena = new THREE.Scene();
    var pmrem = new THREE.PMREMGenerator(renderer);
    scena.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
    var luce = new THREE.DirectionalLight(0xffffff, 0.8);
    luce.position.set(4, 6, 5);
    scena.add(luce);

    var camera = new THREE.PerspectiveCamera(30, 2, 0.1, 100);
    camera.position.set(0, 0, 9);

    // ----- materiali: montatura rossa, lente grigia, linee da disegno tecnico -----
    var matMontatura = new THREE.MeshPhysicalMaterial({
      color: MONTATURA, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3,
      envMapIntensity: 0.7, side: THREE.DoubleSide
    });
    var matLente = new THREE.MeshPhysicalMaterial({
      color: LENTE, roughness: 0.12, metalness: 0.3, clearcoat: 1, envMapIntensity: 0.6,
      transparent: true, opacity: 0.86, depthWrite: false, side: THREE.DoubleSide
    });
    var matMetallo = new THREE.MeshStandardMaterial({ color: '#b9b4aa', metalness: 0.8, roughness: 0.35 });
    var lineaMontatura = new THREE.LineBasicMaterial({ color: '#5c0f16', transparent: true, opacity: 0.55 });
    var lineaLente = new THREE.LineBasicMaterial({ color: '#f2e6d0' });
    // i colori scelti sopra si vedono fedeli, non slavati
    [matMontatura, matLente, matMetallo, lineaMontatura, lineaLente].forEach(function (m) { m.color.convertSRGBToLinear(); });

    var meshes = [];
    grezzo.traverse(function (p) { if (p.isMesh) meshes.push(p); });
    meshes.forEach(function (p) {
      var nome = p.material.name;
      p.material = nome === 'Plastic' ? matLente : nome === 'stanghette' ? matMontatura : matMetallo;
      if (nome === 'Plastic') p.renderOrder = 1;
      if (p.material !== matMetallo) {
        var linee = new THREE.LineSegments(new THREE.EdgesGeometry(p.geometry, 35),
          p.material === matLente ? lineaLente : lineaMontatura);
        linee.renderOrder = 2;
        p.add(linee);
      }
    });

    // ----- le stanghette: i pezzi più lunghi in profondità -----
    var cerniere = {};
    var scatolaTutto = new THREE.Box3().setFromObject(grezzo);
    var centroX = (scatolaTutto.min.x + scatolaTutto.max.x) / 2;
    grezzo.children.slice().forEach(function (o) {
      var b = new THREE.Box3().setFromObject(o);
      if (b.max.z - b.min.z <= 0.08 || b.max.x - b.min.x > 0.12) return;
      var lato = (b.min.x + b.max.x) / 2 > centroX ? 1 : -1;
      cerniere[lato] = cerniera(grezzo, o, b, lato);
    });

    // ----- dritti (nel file sono sottosopra), centrati, della misura giusta -----
    grezzo.rotation.z = Math.PI;
    var corpo = new THREE.Group();
    corpo.add(grezzo);
    corpo.updateMatrixWorld(true);
    var box = new THREE.Box3().setFromObject(corpo);
    var scala = GRANDEZZA / (box.max.x - box.min.x);
    corpo.scale.setScalar(scala);
    corpo.position.copy(box.getCenter(new THREE.Vector3())).multiplyScalar(-scala);
    var centroZ = corpo.position.z;
    var profondita = (box.max.z - box.min.z) * scala;
    var gruppo = new THREE.Group();
    gruppo.add(corpo);
    scena.add(gruppo);

    function misura() {
      var r = visore.getBoundingClientRect();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(r.width, r.height, false); // nitido anche con la pagina ingrandita
      camera.aspect = r.width / r.height;
      camera.position.z = 9 * Math.max(1, 1.45 / camera.aspect); // sul telefono si allontana, per vederli interi
      camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', misura);
    misura();

    // ----- la manina: si prendono e si trascinano, a 360 gradi -----
    var meta = { x: 0.2, y: -0.6 };      // posizione di partenza, a tre quarti
    gruppo.rotation.set(meta.x, meta.y, 0);
    var presa = null, trascinato = false;

    function gira(dx, dy) {
      meta.y += dx;
      meta.x = Math.max(-1.3, Math.min(1.3, meta.x + dy)); // non si capovolgono
    }
    visore.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      presa = { x: e.clientX, y: e.clientY, daX: e.clientX, daY: e.clientY };
      trascinato = false;
      visore.setPointerCapture(e.pointerId); // si continua anche uscendo dal riquadro
      visore.classList.add('preso');
    });
    visore.addEventListener('pointermove', function (e) {
      if (!presa) return;
      if (Math.abs(e.clientX - presa.daX) + Math.abs(e.clientY - presa.daY) > 6) trascinato = true;
      if (trascinato) {
        var passo = 6 * SENSIBILITA / visore.getBoundingClientRect().width;
        gira((e.clientX - presa.x) * passo, (e.clientY - presa.y) * passo);
      }
      presa.x = e.clientX;
      presa.y = e.clientY;
    });
    function lascia() { presa = null; visore.classList.remove('preso'); }
    visore.addEventListener('pointerup', lascia);
    visore.addEventListener('pointercancel', lascia);
    visore.addEventListener('keydown', function (e) {
      var f = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] }[e.key];
      if (f) { e.preventDefault(); gira(f[0], f[1]); }
    });

    // ----- clic: apre e chiude le stanghette (partono chiuse) -----
    var aperte = false, chiusura = 1;
    function scrivi() {
      invito.textContent = 'Trascina per girarli, clicca per ' + (aperte ? 'chiudere' : 'aprire') + ' le stanghette';
      visore.setAttribute('aria-label', 'Occhiali in 3D: ' + (aperte ? 'chiudi' : 'apri') + ' le stanghette');
    }
    visore.addEventListener('click', function (e) {
      if (trascinato && e.detail) { trascinato = false; return; } // era un trascinamento, non un clic
      aperte = !aperte;
      scrivi();
    });
    scrivi();

    var prima = 0, richiesta = 0;
    function anima(ora) {
      var dt = Math.min((ora - prima) / 1000, 0.05);
      prima = ora;
      var k = menoMovimento.matches ? 1 : 1 - Math.exp(-DOLCEZZA * dt);
      gruppo.rotation.y += (meta.y - gruppo.rotation.y) * k;
      gruppo.rotation.x += (meta.x - gruppo.rotation.x) * k;
      var verso = aperte ? 0 : 1;
      var passo = menoMovimento.matches ? 1 : dt / 1.1;      // 1,1 secondi per aprirsi
      chiusura += Math.max(-passo, Math.min(passo, verso - chiusura));
      var c = chiusura * chiusura * (3 - 2 * chiusura);
      if (cerniere[1]) cerniere[1].rotation.y = 63 * Math.PI / 180 * c;
      if (cerniere[-1]) cerniere[-1].rotation.y = -57 * Math.PI / 180 * c;
      corpo.position.z = centroZ - profondita * 0.36 * c;     // da chiusi restano centrati
      renderer.render(scena, camera);
      richiesta = requestAnimationFrame(anima);
    }

    // Disegna solo quando si vede.
    new IntersectionObserver(function (voci) {
      cancelAnimationFrame(richiesta);
      if (voci[voci.length - 1].isIntersecting) {
        prima = performance.now();
        richiesta = requestAnimationFrame(anima);
      }
    }).observe(visore);
  }

  var guardia = new IntersectionObserver(function (voci) {
    if (!voci[voci.length - 1].isIntersecting) return;
    guardia.disconnect();
    carica();
  }, { rootMargin: '1200px' });
  guardia.observe(visore);
})();
