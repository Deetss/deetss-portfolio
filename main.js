(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Live Dallas clock
  var clock = document.getElementById('clock');
  if (clock) {
    var fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Chicago', hour12: false,
      hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short'
    });
    var tick = function () {
      var parts = fmt.formatToParts(new Date());
      var get = function (t) { var p = parts.find(function (x) { return x.type === t; }); return p ? p.value : ''; };
      var h = get('hour') === '24' ? '00' : get('hour');
      clock.textContent = h + ':' + get('minute') + ':' + get('second') + ' ' + get('timeZoneName');
    };
    tick();
    setInterval(tick, 1000);
  }

  // Mobile menu
  var toggle = document.getElementById('menu-toggle');
  var links = document.getElementById('nav-links');
  if (toggle && links) {
    var setMenu = function (open) {
      links.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
    links.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  // Scroll progress
  var bar = document.getElementById('scroll-progress');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a[data-section]'));
  var atBottom = function () {
    return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  };
  var setActive = function (id) {
    navLinks.forEach(function (a) { a.classList.toggle('active', a.dataset.section === id); });
  };
  var onScroll = function () {
    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
    }
    if (navLinks.length > 0 && atBottom()) setActive('contact');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  // Active section highlight
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        setActive(atBottom() ? 'contact' : en.target.id);
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('main section[id]').forEach(function (s) { spy.observe(s); });

    // Staggered reveals
    var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    reveals.forEach(function (el, i) {
      if (el.closest('.hero')) el.style.setProperty('--d', (i * 0.08) + 's');
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  // Blueprint canvas
  var canvas = document.getElementById('blueprint-bg');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var w = 0, h = 0, nodes = [];
  var mouse = { x: -9999, y: -9999 };
  var LINK = 140, NEAR = 150;
  var BLUE = 'rgba(48, 62, 122, 0.13)';
  var SKY = 'rgba(158, 201, 226, 0.45)';

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.max(24, Math.min(70, Math.round(w * h / 22000)));
    nodes = [];
    for (var i = 0; i < count; i++) {
      nodes.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.18, vy: (Math.random() - 0.5) * 0.18 });
    }
  }

  function draw(animate) {
    ctx.clearRect(0, 0, w, h);
    var i, j, a, b, d;
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      if (animate) {
        a.x += a.vx; a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;
      }
      for (j = i + 1; j < nodes.length; j++) {
        b = nodes[j];
        d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK) {
          ctx.strokeStyle = BLUE;
          ctx.lineWidth = 1;
          ctx.globalAlpha = 1 - d / LINK;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      d = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      var near = d < NEAR;
      if (near) {
        ctx.strokeStyle = SKY;
        ctx.lineWidth = 0.6;
        ctx.globalAlpha = 1 - d / NEAR;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = near ? SKY : BLUE;
      ctx.beginPath(); ctx.arc(a.x, a.y, near ? 3 : 2, 0, Math.PI * 2); ctx.fill();
    }
  }

  resize();
  window.addEventListener('resize', function () { resize(); if (reduce) draw(false); });

  if (reduce) { draw(false); return; }

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; }
  }, { passive: true });
  document.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });

  var running = true;
  document.addEventListener('visibilitychange', function () {
    running = !document.hidden;
    if (running) requestAnimationFrame(loop);
  });
  function loop() {
    if (!running) return;
    draw(true);
    requestAnimationFrame(loop);
  }
  loop();
})();
