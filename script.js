/* vixa ESTUDIO · interacción de la página y conexión con la API (Django) */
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
      heroStart();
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
    root.classList.remove('fx-go');
    start();
  });

  /* ---------- Animaciones del video en la portada ----------
     1. Partículas que vuelan hacia la chispa
     2. Destello y la chispa se enciende
     3. Las ondas se expanden desde el centro
     4. La chispa del logo aparece, como al final del video */
  var hero = document.getElementById('inicio');
  var orb = hero.querySelector('.orb');
  var rings = hero.querySelector('.rings');

  // Cada onda va en un grupo para poder escalarla sin perder su transform original
  if (rings) {
    Array.prototype.slice.call(rings.querySelectorAll('path')).forEach(function (p, i) {
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'ring');
      g.style.setProperty('--i', i);
      p.parentNode.insertBefore(g, p);
      g.appendChild(p);
    });
    // Onda que sale de la chispa una y otra vez
    var first = rings.querySelector('path');
    for (var k = 0; k < 2; k++) {
      var pg = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      pg.setAttribute('class', 'pulse');
      pg.style.animationDelay = (2.6 + k * 2.2) + 's';
      var pc = first.cloneNode(false);
      pc.setAttribute('stroke-opacity', '0.7');
      pc.removeAttribute('style');
      pg.appendChild(pc);
      rings.insertBefore(pg, rings.firstChild);
    }
  }

  var fx = reduce ? null : particles();
  function heroStart() {
    root.classList.add('fx-go');
    if (fx) fx.burst();
  }
  if (root.classList.contains('intro-on')) start(); else heroStart();

  function particles() {
    var cv = document.createElement('canvas');
    cv.className = 'hero-fx';
    cv.setAttribute('aria-hidden', 'true');
    hero.insertBefore(cv, hero.firstChild);
    var g = cv.getContext('2d');
    var dpr = 1, W = 0, H = 0, cx = 0, cy = 0, R = 0;
    var flying = [], dust = [], running = false, visible = true, last = 0;
    var mx = 0, my = 0;

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var r = hero.getBoundingClientRect(), o = orb.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr;
      cx = o.left - r.left + o.width / 2;
      cy = o.top - r.top + o.height / 2;
      R = o.width * 0.32;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Lluvia de partículas que convergen en la chispa
    function burst() {
      size();
      flying = [];
      var n = Math.round(Math.min(260, W * H / 3500));
      // nacen repartidas por toda la portada, como en el video
      while (flying.length < n) {
        var x = Math.random() * W - cx, y = Math.random() * H - cy, d = Math.hypot(x, y);
        if (d < R * 1.3) continue;
        flying.push({ a: Math.atan2(y, x), d0: d, t: -Math.random() * 0.45, dur: 1 + Math.random() * 0.7, w: 1 + Math.random() * 1.4 });
      }
      play();
    }

    // Polvo de luz que sale despacio de la chispa, como las ondas
    function spawnDust() {
      var a = Math.random() * Math.PI * 2;
      dust.push({ a: a, d: R * (0.6 + Math.random() * 0.6), v: 8 + Math.random() * 22, life: 0, max: 3 + Math.random() * 4, s: 0.6 + Math.random() * 1.3 });
    }

    function frame(now) {
      if (!running) return;
      var dt = Math.min((now - last) / 1000 || 0, 0.1);
      last = now;
      g.clearRect(0, 0, W, H);
      var ox = cx + mx * 14, oy = cy + my * 14;

      // partículas en vuelo: trazos que aceleran hacia el centro
      for (var i = flying.length - 1; i >= 0; i--) {
        var p = flying[i];
        p.t += dt;
        if (p.t < 0) continue;
        var k = Math.min(p.t / p.dur, 1), e = k * k;
        // la estela se alarga con la velocidad
        var d = p.d0 * (1 - e), dPrev = d + 6 + p.d0 * 2 * k * 0.12;
        var ca = Math.cos(p.a), sa = Math.sin(p.a);
        var al = (0.55 + 0.45 * k) * Math.min(1, p.t * 6) * (k > 0.85 ? (1 - k) / 0.15 : 1);
        g.strokeStyle = 'rgba(190,212,242,' + al.toFixed(3) + ')';
        g.lineWidth = p.w;
        g.beginPath();
        g.moveTo(ox + ca * dPrev, oy + sa * dPrev);
        g.lineTo(ox + ca * d, oy + sa * d);
        g.stroke();
        if (k >= 1) flying.splice(i, 1);
      }

      // polvo de luz
      if (dust.length < 70 && Math.random() < 0.5) spawnDust();
      for (var j = dust.length - 1; j >= 0; j--) {
        var q = dust[j];
        q.life += dt;
        q.d += q.v * dt;
        var f = q.life / q.max;
        if (f >= 1) { dust.splice(j, 1); continue; }
        var al = Math.sin(f * Math.PI) * 0.55;
        g.fillStyle = 'rgba(201,214,236,' + al.toFixed(3) + ')';
        g.beginPath();
        g.arc(ox + Math.cos(q.a) * q.d, oy + Math.sin(q.a) * q.d, q.s, 0, Math.PI * 2);
        g.fill();
      }
      requestAnimationFrame(frame);
    }

    function play() {
      if (running || !visible || document.hidden) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }
    function stop() { running = false; }

    window.addEventListener('resize', size);
    window.addEventListener('pointermove', function (e) {
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
      orb.style.setProperty('--mx', mx.toFixed(3));
      orb.style.setProperty('--my', my.toFixed(3));
    }, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        visible ? play() : stop();
      }).observe(hero);
    }
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : play(); });
    return { burst: burst };
  }

  /* ---------- Las secciones aparecen al hacer scroll ---------- */
  var sel = '.band h2,.band .lead,.svc li,.plan,.inc,.box,.pkg,.express,.reel,.about img,.about dl,.steps li,details,.msg .form,.foot .ct';
  var items = Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (el) { return !el.closest('.hero'); });
  if (!reduce && 'IntersectionObserver' in window) {
    items.forEach(function (el) {
      el.classList.add('rv');
      // pequeño escalonado entre hermanos (tarjetas, pasos, planes)
      var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty('--d', Math.min(sib, 6) * 0.08 + 's');
    });
    var ro = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) { ro.observe(el); });
  }

  /* ---------- Chispas al tocar el hero ---------- */
  var cols = ['#92B1DD', '#FFFFFF', '#4774AB'];
  hero.addEventListener('pointerdown', function (e) {
    if (reduce || e.target.closest('a,button')) return;
    var r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, n = 6;
    for (var i = 0; i < n; i++) {
      var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('class', 'pop');
      s.setAttribute('aria-hidden', 'true');
      var u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      u.setAttribute('href', '#k');
      s.appendChild(u);
      var a = Math.PI * 2 * i / n + Math.random() * 0.5, d = 50 + Math.random() * 70;
      s.style.cssText = '--x:' + x + 'px;--y:' + y + 'px;--dx:' + Math.cos(a) * d + 'px;--dy:' + Math.sin(a) * d +
        'px;--s:' + (14 + Math.random() * 24) + 'px;--c:' + cols[i % 3];
      hero.appendChild(s);
      setTimeout(s.remove.bind(s), 1100);
    }
  });

  /* ---------- Galería de trabajos ---------- */
  var reel = document.getElementById('reel');
  function step(d) {
    var c = reel.querySelector('.card');
    reel.scrollBy({ left: d * (c ? c.offsetWidth + 16 : 300), behavior: 'smooth' });
  }
  document.getElementById('prev').addEventListener('click', function () { step(-1); });
  document.getElementById('next').addEventListener('click', function () { step(1); });
  reel.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
  });
  var view = document.getElementById('view'), vimg = document.getElementById('vimg');
  reel.addEventListener('click', function (e) {
    var b = e.target.closest('.card');
    if (!b) return;
    var i = b.querySelector('img');
    vimg.src = i.src;
    vimg.alt = i.alt;
    view.showModal ? view.showModal() : view.setAttribute('open', '');
  });
  document.getElementById('close').addEventListener('click', function () { view.close(); });
  view.addEventListener('click', function (e) { if (e.target === view) view.close(); });
})();


/* =================== API =================== */
// Si la página la sirve Django (puerto 8000) usa la misma dirección; si no (Live Server), apunta al backend local.
const API_URL = location.port === '8000' ? '/api' : 'http://127.0.0.1:8000/api';

function getToken() {
  try { return sessionStorage.getItem('token'); } catch (e) { return null; }
}

// Convierte los errores de Django REST Framework en un texto legible
function textoError(datos, porDefecto) {
  if (!datos || typeof datos !== 'object') return porDefecto;
  const nombres = { username: 'Usuario', email: 'Correo', password: 'Contraseña', name: 'Nombre', message: 'Mensaje' };
  const partes = [];
  for (const campo in datos) {
    const valor = Array.isArray(datos[campo]) ? datos[campo].join(' ') : String(datos[campo]);
    partes.push(campo === 'non_field_errors' || campo === 'detail' ? valor : (nombres[campo] || campo) + ': ' + valor);
  }
  return partes.join(' · ') || porDefecto;
}

async function pedir(ruta, opciones) {
  const respuesta = await fetch(API_URL + ruta, opciones);
  let datos = null;
  try { datos = await respuesta.json(); } catch (e) {}
  return { ok: respuesta.ok, status: respuesta.status, datos: datos };
}

function estado(form, texto, tipo) {
  const p = form.querySelector('.status');
  p.textContent = texto;
  p.className = 'status' + (tipo ? ' ' + tipo : '');
}

function ocupado(form, si) {
  form.querySelector('button[type=submit]').disabled = si;
}


/* ---------- Consultar servicios ---------- */
async function cargarServicios() {
  const bloque = document.getElementById('servicesBlock');
  const contenedor = document.getElementById('services-container');
  if (!contenedor) return;
  try {
    const r = await pedir('/services/');
    if (!r.ok || !Array.isArray(r.datos) || !r.datos.length) return;
    contenedor.innerHTML = '';
    r.datos.forEach(function (servicio) {
      const li = document.createElement('li');
      li.innerHTML = '<svg aria-hidden="true"><use href="#k"/></svg>';
      const titulo = document.createElement('h3');
      titulo.textContent = servicio.name;
      const descripcion = document.createElement('p');
      descripcion.textContent = servicio.description;
      const precio = document.createElement('strong');
      precio.className = 'pr';
      precio.textContent = '$' + servicio.price;
      li.append(titulo, descripcion, precio);
      contenedor.appendChild(li);
    });
    bloque.hidden = false;
  } catch (error) {
    console.error('No se pudieron cargar los servicios:', error);
  }
}


/* ---------- Enviar mensaje ---------- */
async function enviarMensaje(nombre, email, mensaje) {
  return pedir('/contact/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: nombre, email: email, message: mensaje })
  });
}


/* ---------- Registro, inicio de sesión y perfil ---------- */
async function registrarCliente(username, email, password) {
  return pedir('/register/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: username, email: email, password: password })
  });
}

async function iniciarSesion(username, password) {
  const r = await pedir('/login/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: username, password: password })
  });
  if (r.ok && r.datos && r.datos.token) sessionStorage.setItem('token', r.datos.token);
  return r;
}

async function consultarPerfil() {
  const token = getToken();
  if (!token) return null;
  try {
    const r = await pedir('/me/', { headers: { Authorization: 'Token ' + token } });
    if (r.ok) return r.datos;
    if (r.status === 401) sessionStorage.removeItem('token');
  } catch (e) {
    console.error(e);
  }
  return null;
}

function cerrarSesion() {
  sessionStorage.removeItem('token');
}


/* ---------- Conexión con la interfaz ---------- */
(function () {
  const acctBtn = document.getElementById('acctBtn');
  const dlg = document.getElementById('account');
  const guest = document.getElementById('acctGuest');
  const user = document.getElementById('acctUser');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const tabLogin = document.getElementById('tabLogin');
  const tabRegister = document.getElementById('tabRegister');
  const contactForm = document.getElementById('contactForm');

  function pintarUsuario(perfil) {
    if (perfil) {
      acctBtn.textContent = perfil.username;
      acctBtn.classList.add('on');
      document.getElementById('acctName').textContent = perfil.username;
      document.getElementById('acctEmail').textContent = perfil.email || '';
      guest.hidden = true;
      user.hidden = false;
      // Rellena el formulario de contacto con los datos del usuario
      if (!contactForm.elements['name'].value) contactForm.elements['name'].value = perfil.username;
      if (!contactForm.email.value && perfil.email) contactForm.email.value = perfil.email;
    } else {
      acctBtn.textContent = 'Mi cuenta';
      acctBtn.classList.remove('on');
      guest.hidden = false;
      user.hidden = true;
    }
  }

  function pestana(cual) {
    const login = cual === 'login';
    tabLogin.setAttribute('aria-selected', String(login));
    tabRegister.setAttribute('aria-selected', String(!login));
    loginForm.hidden = !login;
    registerForm.hidden = login;
    (login ? loginForm : registerForm).querySelector('input').focus();
  }
  tabLogin.addEventListener('click', function () { pestana('login'); });
  tabRegister.addEventListener('click', function () { pestana('register'); });

  acctBtn.addEventListener('click', function () { dlg.showModal(); });
  document.getElementById('acctClose').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });

  loginForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const u = loginForm.username.value.trim(), p = loginForm.password.value;
    if (!u || !p) return estado(loginForm, 'Escribe tu usuario y contraseña', 'err');
    ocupado(loginForm, true);
    estado(loginForm, 'Entrando…');
    try {
      const r = await iniciarSesion(u, p);
      if (!r.ok) return estado(loginForm, 'Usuario o contraseña incorrectos', 'err');
      pintarUsuario(await consultarPerfil());
      loginForm.reset();
      estado(loginForm, '');
    } catch (err) {
      console.error(err);
      estado(loginForm, 'No se pudo conectar con el servidor', 'err');
    } finally {
      ocupado(loginForm, false);
    }
  });

  registerForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const u = registerForm.username.value.trim(), m = registerForm.email.value.trim(), p = registerForm.password.value;
    if (!u || !m || !p) return estado(registerForm, 'Completa todos los campos', 'err');
    if (p.length < 8) return estado(registerForm, 'La contraseña debe tener al menos 8 caracteres', 'err');
    ocupado(registerForm, true);
    estado(registerForm, 'Creando tu cuenta…');
    try {
      const r = await registrarCliente(u, m, p);
      if (!r.ok) return estado(registerForm, textoError(r.datos, 'No se pudo completar el registro'), 'err');
      // Con la cuenta creada, inicia sesión de una vez
      await iniciarSesion(u, p);
      pintarUsuario(await consultarPerfil());
      registerForm.reset();
      estado(registerForm, '');
    } catch (err) {
      console.error(err);
      estado(registerForm, 'No se pudo conectar con el servidor', 'err');
    } finally {
      ocupado(registerForm, false);
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', function () {
    cerrarSesion();
    pintarUsuario(null);
    pestana('login');
  });

  contactForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const n = contactForm.elements['name'].value.trim(), m = contactForm.email.value.trim(), t = contactForm.message.value.trim();
    if (!n || !m || !t) return estado(contactForm, 'Completa tu nombre, correo y mensaje', 'err');
    if (!contactForm.email.checkValidity()) return estado(contactForm, 'Revisa que el correo esté bien escrito', 'err');
    ocupado(contactForm, true);
    estado(contactForm, 'Enviando…');
    try {
      const r = await enviarMensaje(n, m, t);
      if (r.ok) {
        contactForm.message.value = '';
        estado(contactForm, '¡Gracias! Recibimos tu mensaje y te responderemos pronto.', 'ok');
      } else {
        estado(contactForm, textoError(r.datos, 'Revisa los datos del formulario'), 'err');
      }
    } catch (err) {
      console.error(err);
      estado(contactForm, 'No se pudo enviar. Escríbenos por WhatsApp mientras lo resolvemos.', 'err');
    } finally {
      ocupado(contactForm, false);
    }
  });

  cargarServicios();
  consultarPerfil().then(pintarUsuario);
})();
