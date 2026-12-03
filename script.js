(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Intro en video ---------- */
  var intro = document.getElementById('intro');
  var video = document.getElementById('introVideo');
  var skip = document.getElementById('introSkip');
  var sound = document.getElementById('introSound');
  var replay = document.getElementById('replayIntro');

  function finish() {
    intro.classList.add('out');
    try { sessionStorage.setItem('vixaIntro', '1'); } catch (e) {}
    setTimeout(function () {
      root.classList.remove('intro-on');
      intro.classList.remove('out');
      video.pause();
    }, 700);
  }
  function start() {
    var portrait = window.matchMedia('(orientation: portrait)').matches;
    video.src = portrait ? 'video/intro-v.mp4' : 'video/intro-h.mp4';
    video.currentTime = 0;
    video.muted = true;
    sound.textContent = 'Activar sonido';
    sound.setAttribute('aria-pressed', 'false');
    var p = video.play();
    if (p && p.catch) p.catch(finish);
    skip.focus({ preventScroll: true });
  }
  video.addEventListener('ended', finish);
  video.addEventListener('error', finish);
  skip.addEventListener('click', finish);
  sound.addEventListener('click', function () {
    video.muted = !video.muted;
    sound.textContent = video.muted ? 'Activar sonido' : 'Silenciar';
    sound.setAttribute('aria-pressed', String(!video.muted));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && root.classList.contains('intro-on')) finish();
  });
  replay.addEventListener('click', function () {
    window.scrollTo(0, 0);
    root.classList.add('intro-on');
    start();
  });
  if (root.classList.contains('intro-on')) start();

  /* ---------- La chispa y las ondas reaccionan al mouse y al scroll ---------- */
  var art = document.getElementById('heroArt');
  if (art && !reduce) {
    var tx = 0, ty = 0, cx = 0, cy = 0, visible = true, ticking = false;

    window.addEventListener('pointermove', function (e) {
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
      loop();
    }, { passive: true });

    function progress() {
      var h = art.parentElement.offsetHeight + 120;
      var sp = Math.min(Math.max(window.scrollY / h, 0), 1);
      art.style.setProperty('--sp', sp.toFixed(3));
    }
    window.addEventListener('scroll', function () { progress(); }, { passive: true });
    progress();

    function loop() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function step() {
        cx += (tx - cx) * 0.08;
        cy += (ty - cy) * 0.08;
        art.style.setProperty('--mx', cx.toFixed(3));
        art.style.setProperty('--my', cy.toFixed(3));
        if (visible && (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002)) {
          requestAnimationFrame(step);
        } else {
          ticking = false;
        }
      });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(art);
    }
  }

  /* ---------- La chispa de la promesa crece al llegar ---------- */
  var spark = document.querySelector('.promise img');
  if (spark && 'IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { spark.classList.add('in'); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(spark);
  } else if (spark) {
    spark.classList.add('in');
  }
})();
