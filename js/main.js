/* Portafolio v2 · interacción y movimiento (GSAP + lienzo 2D de la portada) */
(function () {
  'use strict';

  var raiz = document.documentElement;
  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Menú móvil ---------- */
  var boton = $('.menu-btn');
  var menu = $('#menu-movil');
  function cerrarMenu() {
    menu.hidden = true;
    boton.setAttribute('aria-expanded', 'false');
    boton.querySelector('.sr').textContent = 'Abrir menú';
    document.body.style.overflow = '';
  }
  boton.addEventListener('click', function () {
    if (menu.hidden) {
      menu.hidden = false;
      boton.setAttribute('aria-expanded', 'true');
      boton.querySelector('.sr').textContent = 'Cerrar menú';
      document.body.style.overflow = 'hidden';
    } else { cerrarMenu(); }
  });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', cerrarMenu); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { cerrarMenu(); boton.focus(); } });
  window.matchMedia('(min-width: 1081px)').addEventListener('change', function (e) { if (e.matches) cerrarMenu(); });

  /* ---------- Cabina: sólida al bajar, se oculta al bajar rápido ---------- */
  var cabina = $('#cabina');
  var ultimoY = 0;
  function alDesplazar() {
    var y = window.scrollY;
    cabina.classList.toggle('es-solida', y > 40);
    var bajando = y > ultimoY && y > window.innerHeight * 0.9;
    cabina.classList.toggle('se-oculta', bajando && menu.hidden);
    ultimoY = y;
  }
  window.addEventListener('scroll', alDesplazar, { passive: true });
  alDesplazar();

  /* ---------- Navegación: sección actual ---------- */
  var enlaces = $$('.ruta-nav a');
  if ('IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        enlaces.forEach(function (a) {
          if (a.getAttribute('href') === '#' + en.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['campo', 'perfil', 'trayectoria', 'placas', 'estudio'].forEach(function (id) { var s = document.getElementById(id); if (s) obs.observe(s); });
  }

  /* ==========================================================
     Portada: ruta turquesa y convoy de luces sobre la carretera
     Coordenadas en píxeles de la imagen original (1536 × 1024).
     ========================================================== */
  var CAMINO = [[70,536],[190,548],[300,572],[420,590],[492,604],[506,618],[468,633],[400,646],[346,661],[362,679],[440,692],[540,708],[640,729],[730,748],[860,778],[1000,822],[1150,870],[1300,935],[1470,1030]];
  var PUNTOS_CONTROL = [0.02, 0.47];
  var FIN_RUTA = 0.74; // tramo visible del camino; después se desvanece bajo el texto

  function suavizar(p, pasos) {
    var sal = [];
    for (var i = 0; i < p.length - 1; i++) {
      var p0 = p[Math.max(i - 1, 0)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(i + 2, p.length - 1)];
      for (var t = 0; t < pasos; t++) {
        var s = t / pasos, s2 = s * s, s3 = s2 * s;
        sal.push([
          0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * s + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * s2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * s3),
          0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * s + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * s2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * s3)
        ]);
      }
    }
    sal.push(p[p.length - 1]);
    return sal;
  }

  var lienzo = $('#lienzo-ruta');
  var foto = $('.portada__fondo img');
  var portada = $('.portada');
  var ruta = { trazo: quieto ? 1 : 0, visible: true };
  window.__ruta = ruta;

  if (lienzo && lienzo.getContext) {
    var ctx = lienzo.getContext('2d');
    var curva = suavizar(CAMINO, 14);
    var W = 0, H = 0, dpr = 1, esc = 1, dx = 0, dy = 0;

    function medir() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = portada.clientWidth; H = portada.clientHeight;
      lienzo.width = W * dpr; lienzo.height = H * dpr;
      var iw = foto.naturalWidth || 1536, ih = foto.naturalHeight || 1024;
      esc = Math.max(W / iw, H / ih);
      dx = (W - iw * esc) / 2; dy = (H - ih * esc) / 2;
    }
    function pt(i) { var p = curva[Math.max(0, Math.min(curva.length - 1, i))]; return [p[0] * esc + dx, p[1] * esc + dy]; }
    function enT(t) {
      var f = t * (curva.length - 1), i = Math.floor(f), r = f - i, a = pt(i), b = pt(i + 1);
      return [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r, t];
    }
    function tam(t) { return (0.5 + t * t * 3.2) * Math.max(esc, 0.6); }

    function dibujar(ms) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var n = Math.floor(ruta.trazo * (curva.length - 1));
      if (n > 1) {
        // Línea de ruta
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.setLineDash([2, 9]);
        ctx.shadowColor = 'rgba(46,196,182,.9)'; ctx.shadowBlur = 10;
        ctx.strokeStyle = 'rgba(46,196,182,.95)';
        for (var i = 1; i <= n; i++) {
          var a = pt(i - 1), b = pt(i), t = i / (curva.length - 1);
          if (t > FIN_RUTA) break;
          ctx.globalAlpha = Math.min(1, (FIN_RUTA - t) / 0.12);
          ctx.lineWidth = 1 + t * t * 3.5;
          ctx.beginPath(); ctx.moveTo(a[0], a[1] - tam(t) * 1.4); ctx.lineTo(b[0], b[1] - tam(t) * 1.4); ctx.stroke();
        }
        ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.shadowBlur = 0;
        // Puntos de control (rombos)
        PUNTOS_CONTROL.forEach(function (t) {
          if (t > ruta.trazo) return;
          var p = enT(t), r = 4 + tam(t) * 2.4, y = p[1] - tam(t) * 1.4;
          ctx.save(); ctx.translate(p[0], y); ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#0B1A24'; ctx.strokeStyle = '#2EC4B6'; ctx.lineWidth = 2;
          ctx.shadowColor = 'rgba(46,196,182,.9)'; ctx.shadowBlur = 12;
          ctx.fillRect(-r, -r, r * 2, r * 2); ctx.strokeRect(-r, -r, r * 2, r * 2);
          ctx.restore();
        });
      }
      // Convoy: tres cisternas vistas como luces que bajan del tajo
      if (ruta.trazo >= 1) {
        var base = quieto ? 0.55 : ((ms || 0) / 24000) % 1.1;
        for (var k = 0; k < 3; k++) {
          var tt = base - k * 0.075;
          if (tt < 0.01 || tt > FIN_RUTA + 0.1) continue;
          var q = enT(tt), s = tam(tt);
          ctx.globalAlpha = Math.max(0, Math.min(1, (FIN_RUTA + 0.1 - tt) / 0.14));
          var g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], s * 9);
          g.addColorStop(0, 'rgba(255,236,200,.95)'); g.addColorStop(0.18, 'rgba(242,165,65,.6)'); g.addColorStop(1, 'rgba(242,165,65,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q[0], q[1], s * 9, 0, 6.283); ctx.fill();
          ctx.fillStyle = '#FFF6E5'; ctx.beginPath(); ctx.arc(q[0], q[1], Math.max(1, s * 1.1), 0, 6.283); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
    function ciclo(ms) {
      if (ruta.visible) dibujar(ms);
      if (!quieto) requestAnimationFrame(ciclo);
    }
    function preparar() { medir(); dibujar(0); }
    if (foto.complete) preparar(); else foto.addEventListener('load', preparar);
    window.addEventListener('resize', preparar);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { ruta.visible = e[0].isIntersecting; }).observe(portada);
    if (!quieto) requestAnimationFrame(ciclo);
  }

  /* ==========================================================
     Perfil: progreso de scroll compartido con la escena 3D
     ========================================================== */
  var perfil = $('#perfil');
  var cargas = $$('.carga');
  window.__perfil = { progreso: 0, activa: 0 };
  function marcarCarga(i) {
    window.__perfil.activa = i;
    cargas.forEach(function (c, k) { c.classList.toggle('activa', k === i); });
  }
  marcarCarga(0);

  /* ==========================================================
     Movimiento (GSAP). Sin GSAP o con movimiento reducido,
     todo queda visible y quieto.
     ========================================================== */
  function sinMovimiento() {
    raiz.classList.remove('js');
    $$('.parada').forEach(function (p) { p.classList.add('alcanzada'); });
    var luz = $('#via-luz'); if (luz) luz.style.strokeDashoffset = 0;
    ruta.trazo = 1;
    // El perfil sigue respondiendo al scroll, sin animación
    window.addEventListener('scroll', function () {
      var r = perfil.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
      window.__perfil.progreso = p;
      marcarCarga(Math.min(2, Math.floor(p * 3)));
    }, { passive: true });
  }

  window.addEventListener('DOMContentLoaded', function () {
    if (quieto || !window.gsap || !window.ScrollTrigger) { sinMovimiento(); return; }
    var gsap = window.gsap, ST = window.ScrollTrigger;
    gsap.registerPlugin(ST);
    gsap.defaults({ ease: 'expo.out' });

    /* --- Scroll suave (Lenis) --- */
    if (window.Lenis) {
      var lenis = new window.Lenis({ duration: 0.9, smoothWheel: true });
      lenis.on('scroll', ST.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
      $$('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
          var d = document.querySelector(a.getAttribute('href'));
          if (d) { e.preventDefault(); lenis.scrollTo(d); }
        });
      });
    }

    /* --- Entrada de la portada: el nombre sube línea por línea --- */
    var entrada = gsap.timeline({ delay: 0.15 });
    entrada
      .fromTo('.portada__fondo img', { scale: 1.2 }, { scale: 1, duration: 1.8, ease: 'power3.out' }, 0)
      .to(ruta, { trazo: 1, duration: 1.8, ease: 'power2.inOut' }, 0.2)
      .fromTo('.portada h1 .linea > span', { yPercent: 115, y: 0 }, { yPercent: 0, y: 0, duration: 1, stagger: 0.12, ease: 'expo.out' }, 0.45)
      .fromTo(['.portada__rol', '.portada__plus', '.portada__acciones', '.portada__dato'], { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 1, stagger: 0.11 }, 1.0)
      .fromTo('.portada__foto', { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 1.5, ease: 'expo.out' }, 0.7);

    /* --- El ambiente de fondo se desplaza con el scroll --- */
    gsap.to('.ambiente span:nth-child(1)', { yPercent: 40, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 1 } });
    gsap.to('.ambiente span:nth-child(2)', { yPercent: -60, xPercent: -20, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 1 } });

    /* --- Salida de la portada al bajar --- */
    gsap.timeline({ scrollTrigger: { trigger: '#campo', start: 'top bottom', end: 'top 15%', scrub: 0.6 } })
      .to('.portada__texto', { yPercent: -14, opacity: 0, ease: 'none' }, 0)
      .fromTo('.portada__foto img', { yPercent: 0, opacity: 1 }, { yPercent: -22, opacity: 0, ease: 'none', immediateRender: false }, 0)
      .to('.portada__fondo', { scale: 1.12, ease: 'none' }, 0)
      .to('.portada__seguir', { opacity: 0, ease: 'none', duration: 0.2 }, 0)
      .to(portada, { autoAlpha: 0, ease: 'none', duration: 0.45 }, 0.55);

    /* --- El color del ambiente cambia de sección en sección --- */
    var TONOS = { campo: ['#0F6B74', '#12805A', '#1B4F8A'], perfil: ['#0B4F63', '#0F7F5C', '#123E6E'], trayectoria: ['#1B4F8A', '#0F6B74', '#12805A'], placas: ['#12805A', '#1B4F8A', '#0F6B74'], estudio: ['#5A3A7A', '#0F6B74', '#12805A'], contacto: ['#0F7F5C', '#B4651C', '#1B4F8A'] };
    Object.keys(TONOS).forEach(function (id) {
      var t = TONOS[id];
      gsap.to('.ambiente', { '--b1': t[0], '--b2': t[1], '--b3': t[2], ease: 'none', immediateRender: false, scrollTrigger: { trigger: '#' + id, start: 'top 85%', end: 'top 25%', scrub: true } });
    });

    /* --- Perfil: progreso para la cisterna 3D y las tres cargas --- */
    var mm = gsap.matchMedia();
    mm.add('(min-width: 1081px)', function () {
      ST.create({
        trigger: perfil, start: 'top top', end: 'bottom bottom',
        onUpdate: function (s) {
          window.__perfil.progreso = s.progress;
          var i = Math.min(2, Math.floor(s.progress * 3));
          if (i !== window.__perfil.activa) marcarCarga(i);
        }
      });
      gsap.from('.perfil__columna .titulo', { opacity: 0, x: 60, duration: 1, scrollTrigger: { trigger: perfil, start: 'top 60%' } });
      gsap.from('.carga', { x: 80, opacity: 0, duration: 0.9, stagger: 0.12, clearProps: 'opacity,transform', scrollTrigger: { trigger: perfil, start: 'top 45%' } });
    });
    mm.add('(max-width: 1080px) and (min-height: 700px)', function () {
      ST.create({ trigger: perfil, start: 'top top', end: 'bottom bottom', onUpdate: function (s) {
        window.__perfil.progreso = s.progress;
        var i = Math.min(2, Math.floor(s.progress * 3));
        if (i !== window.__perfil.activa) marcarCarga(i);
      } });
      return function () { marcarCarga(0); };
    });
    mm.add('(max-width: 1080px)', function () {
      $$('.tramo').forEach(function (t) {
        var n = t.querySelector('.tramo__dato'), f = t.querySelector('.tramo__img'), tx = t.querySelectorAll('.tramo__texto > *:not(.tramo__logros), .tramo__logros li');
        if (n) gsap.from(n, { xPercent: -18, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: t, start: 'top 82%' } });
        if (f) gsap.fromTo(f, { clipPath: 'inset(0 0 100% 0)', y: 50 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 86%' } });
        if (f && f.querySelector('img')) gsap.fromTo(f.querySelector('img'), { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom 30%', scrub: true } });
        gsap.from(tx, { opacity: 0, x: 26, duration: 0.8, stagger: 0.08, scrollTrigger: { trigger: t.querySelector('.tramo__texto'), start: 'top 86%' } });
      });
    });
    mm.add('(max-width: 1080px) and (max-height: 699px)', function () {
      cargas.forEach(function (c) { c.classList.add('activa'); });
      ST.create({ trigger: perfil, start: 'top bottom', end: 'bottom top', onUpdate: function (s) { window.__perfil.progreso = s.progress; } });
      cargas.forEach(function (c) { gsap.fromTo(c, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, scrollTrigger: { trigger: c, start: 'top 88%' } }); });
      return function () { cargas.forEach(function (c) { c.classList.remove('activa'); }); marcarCarga(0); };
    });

    /* --- Campo: la foto se descubre como una compuerta --- */
    gsap.fromTo('.faena__fondo img', { scale: 1.2, yPercent: -6 }, { scale: 1, yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.faena', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.faena__cabeza > *', { opacity: 0, y: 40, duration: 0.9, stagger: 0.1, scrollTrigger: { trigger: '.faena__cabeza', start: 'top 80%' } });
    (function () {
      var r = $('#relato'); if (!r) return;
      var partir = function (nodo) { [].slice.call(nodo.childNodes).forEach(function (n) {
        if (n.nodeType === 3) { var f = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach(function (t) { if (!t) return; if (/^\s+$/.test(t)) f.appendChild(document.createTextNode(' ')); else { var sp = document.createElement('span'); sp.className = 'pal'; sp.textContent = t; f.appendChild(sp); } }); nodo.replaceChild(f, n); }
        else if (n.nodeType === 1) partir(n); }); };
      partir(r);
      gsap.fromTo(r.querySelectorAll('.pal'), { opacity: 0.14 }, { opacity: 1, ease: 'none', stagger: 0.5, scrollTrigger: { trigger: r, start: 'top 78%', end: 'bottom 45%', scrub: 0.4 } });
    })();
    $$('.faena__fotos li').forEach(function (li, i) { var movil = window.innerWidth < 900; gsap.fromTo(li, { y: movil ? 24 : 60 + (i % 3) * 50 }, { y: movil ? -24 : -40 - (i % 2) * 60, ease: 'none', scrollTrigger: { trigger: '.faena__fotos', start: 'top bottom', end: 'bottom top', scrub: 0.5 } }); gsap.fromTo(li.querySelector('img'), { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.2, ease: 'expo.out', delay: i * 0.08, scrollTrigger: { trigger: '.faena__fotos', start: 'top 85%' } }); });
    gsap.from('.faena__cifras li', { opacity: 0, y: 40, duration: 0.8, stagger: 0.1, scrollTrigger: { trigger: '.faena__cifras', start: 'top 88%' } });
    $$('[data-cuenta]').forEach(function (n) {
      var fin = +n.dataset.cuenta, o = { v: 0 };
      gsap.to(o, { v: fin, duration: 1.6, ease: 'power2.out', onUpdate: function () { n.textContent = Math.round(o.v); }, scrollTrigger: { trigger: n, start: 'top 88%' } });
    });

    /* --- Trayectoria: recorrido horizontal fijado --- */
    mm.add('(min-width: 1081px)', function () {
      var pista = $('.ruta__pista'), luz = $('#ruta-luz'), faro = $('#ruta-faro');
      if (!pista) return;
      var tramo = function () { return Math.max(0, pista.scrollWidth - window.innerWidth); };
      var tw = gsap.to(pista, { x: function () { return -tramo(); }, ease: 'none', scrollTrigger: { trigger: '.trayectoria', pin: '.ruta', start: 'top top', end: function () { return '+=' + tramo(); }, scrub: 0.7, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: function (st) { if (luz) luz.style.transform = 'scaleX(' + st.progress + ')'; if (faro) faro.style.left = (st.progress * 100) + '%'; } } });
      $$('.tramo').forEach(function (t) {
        gsap.from(t.querySelectorAll('.tramo__texto > *, .tramo__logros li'), { opacity: 0, y: 40, duration: 0.8, stagger: 0.07, scrollTrigger: { trigger: t, containerAnimation: tw, start: 'left 78%' } });
        var d = t.querySelector('.tramo__dato'); if (d) gsap.fromTo(d, { xPercent: 5 }, { xPercent: -5, ease: 'none', scrollTrigger: { trigger: t, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
        var f = t.querySelector('.tramo__img'); if (f) ST.create({ trigger: t, containerAnimation: tw, start: 'left 72%', end: 'right 28%', toggleClass: { targets: f, className: 'viva' } }); if (f) gsap.fromTo(f, { clipPath: 'inset(0 0 100% 0)', scale: 1.12 }, { clipPath: 'inset(0 0 0% 0)', scale: 1, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: t, containerAnimation: tw, start: 'left 82%' } });
      });
    });

    /* --- Certificados: cada fila se desliza con el scroll, alternando sentido --- */
    gsap.from('.placas__cabeza > *', { opacity: 0, y: 50, duration: 1, stagger: 0.1, scrollTrigger: { trigger: '.placas', start: 'top 75%' } });
    $$('.diplomas__grupo').forEach(function (g, i) {
      var fila = g.querySelector('.diplomas__fila'), carril = g.querySelector('.diplomas__carril');
      var tramo = function () { return Math.max(0, fila.scrollWidth - carril.clientWidth + 2 * parseFloat(getComputedStyle(carril).paddingLeft)); };
      gsap.fromTo(fila, { x: function () { return i % 2 ? -tramo() : 0; } }, { x: function () { return i % 2 ? 0 : -tramo(); }, ease: 'none', scrollTrigger: { trigger: g, start: 'top bottom', end: 'bottom top', scrub: 0.8, invalidateOnRefresh: true } });
      gsap.from(g.querySelectorAll('.diplomas__rotulo > *'), { opacity: 0, y: 24, duration: 0.8, stagger: 0.08, scrollTrigger: { trigger: g, start: 'top 85%' } });
    });

    /* --- Estudio --- */
    gsap.from('.estudio__cabeza > *', { opacity: 0, y: 40, duration: 0.9, stagger: 0.1, scrollTrigger: { trigger: '.estudio', start: 'top 75%' } });

    /* --- Contacto --- */
    gsap.timeline({ scrollTrigger: { trigger: '.destino', start: 'top 68%' } })
      .from('.destino .titulo', { opacity: 0, y: 70, duration: 1.2 })
      .from('.destino__texto, .destino__canales li', { opacity: 0, y: 26, duration: 0.7, stagger: 0.08 }, '-=0.7')
      .from('.destino__foto', { opacity: 0, scale: 0.9, y: 40, duration: 1.2 }, 0.15);

    window.addEventListener('load', function () { ST.refresh(); });
  });
})();

/* Visor de certificados */
(function () {
  var visor = document.getElementById('visor');
  if (!visor || !visor.showModal) return;
  var pie = document.getElementById('visor-pie'), img = document.createElement('img');
  pie.parentNode.insertBefore(img, pie);
  var enlaces = Array.prototype.slice.call(document.querySelectorAll('.diploma a')), actual = 0;
  function mostrar(i) {
    actual = (i + enlaces.length) % enlaces.length;
    var a = enlaces[actual];
    img.src = a.getAttribute('href');
    img.alt = 'Certificado: ' + a.dataset.titulo + ', ' + a.dataset.origen;
    pie.innerHTML = '';
    pie.appendChild(document.createTextNode(a.dataset.titulo));
    var s = document.createElement('small'); s.textContent = a.dataset.origen + ' · ' + (actual + 1) + ' de ' + enlaces.length; pie.appendChild(s);
  }
  enlaces.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); mostrar(i); visor.showModal(); }); });
  visor.addEventListener('click', function (e) {
    var b = e.target.closest('[data-visor]');
    if (b) { var d = +b.dataset.visor; if (d) mostrar(actual + d); else visor.close(); }
    else if (e.target === visor) visor.close();
  });
  visor.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') mostrar(actual + 1); if (e.key === 'ArrowLeft') mostrar(actual - 1); });
})();


/* v5 · Trayectoria: escenario que cambia con la parada activa · Portada: profundidad con el puntero */
(function () {
  var esc = document.getElementById('escenario'), paradas = [].slice.call(document.querySelectorAll('.parada'));
  if (esc && paradas.length) {
    var capas = paradas.map(function (p) {
      var c = document.createElement('div'); c.className = 'escenario__capa escenario__capa--' + (p.dataset.tipo || 'vacia');
      if (p.dataset.img) { var im = new Image(); im.src = p.dataset.img; im.alt = ''; im.loading = 'lazy'; c.appendChild(im); }
      var d = document.createElement('p'); d.className = 'escenario__dato';
      var b = document.createElement('strong'); b.textContent = p.dataset.dato || '';
      var r = document.createElement('span'); r.textContent = p.dataset.rotulo || '';
      d.appendChild(b); d.appendChild(r); c.appendChild(d); esc.appendChild(c); return c;
    });
    var activar = function (i) {
      paradas.forEach(function (p, k) { p.classList.toggle('en-foco', k === i); });
      capas.forEach(function (c, k) { c.classList.toggle('visible', k === i); });
    };
    activar(0);
    if (window.ScrollTrigger) paradas.forEach(function (p, i) {
      ScrollTrigger.create({ trigger: p, start: 'top 58%', end: 'bottom 58%', onToggle: function (st) { if (st.isActive) activar(i); } });
    });
  }
  var portada = document.querySelector('.portada');
  if (portada && window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    portada.addEventListener('pointermove', function (e) {
      var r = portada.getBoundingClientRect();
      portada.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3));
      portada.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3));
    });
  }
})();


/* v6 · Estudio: índice con vista previa que cambia · Habilidades: palabra gigante que se desplaza */
(function () {
  var visor = document.getElementById('indice-visor'), items = [].slice.call(document.querySelectorAll('.indice__item'));
  if (visor && items.length) {
    var capas = items.map(function (it) {
      var c = document.createElement('div'); c.className = 'indice__capa';
      if (it.dataset.img) { var im = new Image(); im.src = it.dataset.img; im.alt = ''; c.appendChild(im); }
      else { c.classList.add('indice__capa--palabra'); var b = document.createElement('strong'); b.textContent = it.dataset.palabra || ''; c.appendChild(b); }
      visor.appendChild(c); return c;
    });
    var actual = -1, activar = function (i) { if (i === actual) return; actual = i;
      items.forEach(function (it, k) { it.classList.toggle('en-foco', k === i); });
      capas.forEach(function (c, k) { c.classList.toggle('visible', k === i); }); };
    activar(0);
    items.forEach(function (it, i) {
      it.addEventListener('pointerenter', function () { activar(i); });
      it.addEventListener('focusin', function () { activar(i); });
      if (window.ScrollTrigger) ScrollTrigger.create({ trigger: it, start: 'top 55%', end: 'bottom 55%', onToggle: function (st) { if (st.isActive) activar(i); } });
    });
    var zona = document.querySelector('.indice');
    if (window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) zona.addEventListener('pointermove', function (e) {
      var r = zona.getBoundingClientRect();
      visor.style.setProperty('--rx', (((e.clientY - r.top) / r.height - .5) * -8).toFixed(2) + 'deg');
      visor.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 14 - 8).toFixed(2) + 'deg');
    });
  }
  if (window.gsap && window.ScrollTrigger && window.matchMedia('(min-width: 1081px) and (prefers-reduced-motion: no-preference)').matches) {
  }
})();


/* v10 · Fotos que cobran color al entrar · Muro de certificados con filtros */
(function () {
  var fotos = [].slice.call(document.querySelectorAll('.faena__fotos .foto'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('viva'); io.unobserve(e.target); } }); }, { rootMargin: '-12% 0px -12% 0px' });
    fotos.forEach(function (f) { io.observe(f); });
  } else fotos.forEach(function (f) { f.classList.add('viva'); });
  if ('IntersectionObserver' in window && window.matchMedia('(max-width: 1080px)').matches) [].slice.call(document.querySelectorAll('.tramo__img--foto.foto')).forEach(function (f) { io.observe(f); });
  if (window.gsap && window.ScrollTrigger && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    fotos.forEach(function (f) { gsap.fromTo(f.querySelector('img'), { yPercent: -9 }, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } }); });
    [].slice.call(document.querySelectorAll('.muro__fila')).forEach(function (fila, i) {
      var tramo = function () { return Math.max(0, fila.scrollWidth - window.innerWidth * 0.9); };
      gsap.fromTo(fila, { x: function () { return i % 2 ? -tramo() : 0; } }, { x: function () { return i % 2 ? 0 : -tramo(); }, ease: 'none', scrollTrigger: { trigger: '.muro', start: 'top bottom', end: 'bottom top', scrub: 0.9, invalidateOnRefresh: true } });
    });
    gsap.fromTo('.muro__plano', { rotateX: 30, rotateZ: -14, scale: 1.22, y: 90, x: 60 }, { rotateX: 14, rotateZ: -14, scale: 1.22, y: -70, x: -60, ease: 'none', scrollTrigger: { trigger: '.muro', start: 'top bottom', end: 'bottom top', scrub: 0.9 } });
  }
  var muro = document.getElementById('muro');
  if (muro) muro.addEventListener('click', function (e) {
    var b = e.target.closest('[data-filtro]'); if (!b || b.tagName !== 'BUTTON') return;
    muro.dataset.filtro = b.dataset.filtro;
    [].slice.call(muro.querySelectorAll('.muro__filtros button')).forEach(function (x) { x.classList.toggle('activo', x === b); x.setAttribute('aria-pressed', x === b); });
  });
})();


/* v11 · Vitrina de webs: pantallas que se enderezan al entrar */
(function () {
  var obras = [].slice.call(document.querySelectorAll('.obra'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('viva'); }); }, { rootMargin: '-12% 0px -12% 0px' });
    obras.forEach(function (o) { io.observe(o.querySelector('.foto')); });
  } else obras.forEach(function (o) { o.querySelector('.foto').classList.add('viva'); });
  if (!window.gsap || !window.ScrollTrigger || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  obras.forEach(function (o, i) {
    var lado = i % 2 ? -1 : 1, m = o.querySelector('.marco');
    gsap.fromTo(m, { rotateY: 18 * lado, rotateX: 8, scale: 0.9 }, { rotateY: 0, rotateX: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: o, start: 'top 95%', end: 'top 35%', scrub: 0.8 } });
    gsap.fromTo(m.querySelector('img'), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: o, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from(o.querySelectorAll('.obra__texto > *'), { opacity: 0, y: 36, duration: 0.9, stagger: 0.09, scrollTrigger: { trigger: o, start: 'top 70%' } });
  });
  gsap.from('.oficios li', { opacity: 0, y: 50, duration: 1, stagger: 0.15, scrollTrigger: { trigger: '.oficios', start: 'top 80%' } });
})();
