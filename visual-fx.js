(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Darkroom Diagonal Light Beam & Subtle Lattice Drift (Canvas 2D)
     Desktop + Mobile touch pulse, auto-pauses offscreen, hidden if reduced-motion
     ------------------------------------------------------------------------ */
  function mountDarkroomField(canvas, heroEl) {
    if (!canvas || !heroEl || prefersReduced) return null;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;

    var w = 0;
    var h = 0;
    var dpr = 1;
    var active = true;
    var rafId = 0;
    var t0 = performance.now();
    var pointer = { x: 0.64, y: 0.34, tx: 0.64, ty: 0.34 };
    var ripples = [];

    function resize() {
      var rect = heroEl.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.25 : 1.5);
      w = Math.max(1, Math.floor(rect.width));
      h = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function addRipple(clientX, clientY) {
      var rect = heroEl.getBoundingClientRect();
      if (clientY < rect.top || clientY > rect.bottom) return;
      ripples.push({
        x: clientX - rect.left,
        y: clientY - rect.top,
        r: 8,
        alpha: 0.32
      });
      if (ripples.length > 4) ripples.shift();
    }

    heroEl.addEventListener('pointermove', function (e) {
      var rect = heroEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.tx = (e.clientX - rect.left) / rect.width;
      pointer.ty = (e.clientY - rect.top) / rect.height;
    }, { passive: true });

    heroEl.addEventListener('pointerdown', function (e) {
      addRipple(e.clientX, e.clientY);
    }, { passive: true });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        active = entry.isIntersecting;
        if (active && !rafId) rafId = requestAnimationFrame(draw);
      });
    }, { threshold: 0.02 });
    io.observe(heroEl);

    var lastFrame = 0;
    function draw(now) {
      rafId = 0;
      if (!active) return;
      var minInterval = window.innerWidth < 768 ? 33 : 16;
      if (now - lastFrame < minInterval) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      lastFrame = now;

      var elapsed = (now - t0) * 0.00032;
      pointer.x += (pointer.tx - pointer.x) * 0.035;
      pointer.y += (pointer.ty - pointer.y) * 0.035;

      ctx.clearRect(0, 0, w, h);

      // Resend-style diagonal darkroom light beam drift
      ctx.save();
      var beamX = w * (0.58 + Math.sin(elapsed) * 0.05 + (pointer.x - 0.5) * 0.12);
      var beamY = h * (0.22 + Math.cos(elapsed * 0.7) * 0.04 + (pointer.y - 0.5) * 0.08);
      var grad = ctx.createRadialGradient(beamX, beamY, 0, beamX, beamY, Math.max(w, h) * 0.62);
      grad.addColorStop(0, 'rgba(210, 224, 240, 0.06)');
      grad.addColorStop(0.36, 'rgba(232, 74, 27, 0.052)');
      grad.addColorStop(1, 'rgba(5, 7, 9, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      // Subtle architectural dot lattice fading gently from beam focus
      var step = window.innerWidth < 768 ? 36 : 32;
      for (var y = 26; y < h; y += step) {
        var fadeY = 1 - Math.abs(y / h - 0.42) * 1.38;
        if (fadeY <= 0.04) continue;
        for (var x = 26; x < w; x += step) {
          var dx = x - beamX;
          var dy = y - beamY;
          var dist = Math.sqrt(dx * dx + dy * dy);
          var boost = Math.max(0, 1 - dist / 360);
          var alpha = (0.04 + boost * 0.11) * fadeY;
          ctx.fillStyle = boost > 0.55
            ? 'rgba(232, 74, 27, ' + (alpha * 0.78).toFixed(3) + ')'
            : 'rgba(215, 225, 238, ' + alpha.toFixed(3) + ')';
          ctx.fillRect(x, y, 1.25, 1.25);
        }
      }

      // Subtle tactile click/tap horizon ripples
      for (var i = ripples.length - 1; i >= 0; i--) {
        var rp = ripples[i];
        rp.r += 5.2;
        rp.alpha *= 0.94;
        if (rp.alpha < 0.015) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(232, 74, 27, ' + rp.alpha.toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      rafId = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    rafId = requestAnimationFrame(draw);
    return { resize: resize };
  }

  /* ------------------------------------------------------------------------
     2. Subtle Kinetic Digit Scramble on Hero Metrics
     ------------------------------------------------------------------------ */
  function mountMetricScramble() {
    var nodes = document.querySelectorAll('[data-scramble]');
    if (!nodes.length || prefersReduced) return;
    var digits = '0123456789';

    function runScramble(el) {
      var target = el.getAttribute('data-scramble') || el.textContent;
      var frame = 0;
      var total = 16;
      var timer = setInterval(function () {
        frame++;
        var out = '';
        for (var i = 0; i < target.length; i++) {
          var ch = target[i];
          if (!/[0-9]/.test(ch) || frame / total >= (i + 1) / target.length) {
            out += ch;
          } else {
            out += digits[Math.floor(Math.random() * digits.length)];
          }
        }
        el.textContent = out;
        if (frame >= total) {
          el.textContent = target;
          clearInterval(timer);
        }
      }, 28);
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          runScramble(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.35 });

    nodes.forEach(function (n) { io.observe(n); });
  }

  /* ------------------------------------------------------------------------
     3. Portrait Touch / Keyboard Warm Reveal + Scroll-Lit Wordmark + Clock
     ------------------------------------------------------------------------ */
  function mountPortraitReveal() {
    var plate = document.querySelector('.portrait-plate');
    if (!plate) return;
    plate.addEventListener('click', function () {
      plate.classList.toggle('is-lit');
    });
    plate.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        plate.classList.toggle('is-lit');
      }
    });
  }

  function mountScrollWordmark(el) {
    if (!el || prefersReduced) return;
    function update() {
      var rect = el.getBoundingClientRect();
      var vh = window.innerHeight || 900;
      var p = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
      el.style.setProperty('--fill-pos', (100 - p * 100).toFixed(1) + '%');
    }
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  function mountColomboClock(el) {
    if (!el) return;
    function tick() {
      try {
        var fmt = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Colombo',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        });
        el.textContent = 'UTC+05:30 · COLOMBO, LK · ' + fmt.format(new Date());
      } catch (_) {
        el.textContent = 'UTC+05:30 · COLOMBO, LK';
      }
    }
    tick();
    setInterval(tick, 1000);
  }

  window.__sfFX = {
    mountDarkroomField: mountDarkroomField,
    mountMetricScramble: mountMetricScramble,
    mountPortraitReveal: mountPortraitReveal,
    mountScrollWordmark: mountScrollWordmark,
    mountColomboClock: mountColomboClock
  };
})();
