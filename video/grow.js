// Stop motion del progetto 07: parte (senza audio) quando si vede e si
// ferma quando si esce. Due pulsanti: pausa/play e audio.
// Anche un clic sul video lo mette in pausa o lo fa ripartire.
(function () {
  var video = document.getElementById('grow-video');
  var bPlay = document.getElementById('grow-play');
  var bAudio = document.getElementById('grow-audio');
  if (!video) return;
  var fermato = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function parti() {
    var p = video.play();
    if (p && p.catch) p.catch(function () {});
  }
  function scrivi() {
    bPlay.textContent = fermato ? 'Play' : 'Pausa';
    bAudio.textContent = video.muted ? 'Attiva audio' : 'Togli audio';
  }
  function cambia() {
    fermato = !fermato;
    if (fermato) video.pause(); else parti();
    scrivi();
  }
  video.addEventListener('click', cambia);
  bPlay.addEventListener('click', cambia);
  bAudio.addEventListener('click', function () {
    video.muted = !video.muted;
    scrivi();
  });
  scrivi();
  new IntersectionObserver(function (voci) {
    if (!voci[voci.length - 1].isIntersecting) video.pause();
    else if (!fermato) parti();
  }, { threshold: 0.25 }).observe(video);
})();
