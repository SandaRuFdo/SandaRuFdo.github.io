/* ==========================================================================
   INFOSEC DIARIES — GARJANA VISUAL FUSION ENGINE (WebGL2 + Optical Telemetry)
   Strict CSP safe (zero eval / zero inline scripts), GPU-budgeted (<=2 contexts),
   full prefers-reduced-motion & mobile fallback discipline.
   ========================================================================== */
(function () {
  'use strict';

  function prefersReduced() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function isFinePointer() {
    return window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  }

  function compileShader(gl, type, src) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    var vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  /* ------------------------------------------------------------------------
     1. HERO ACOUSTIC-CYBER DIPOLE FIELD (Garjana GLSL ES 3.00 × Vermilion)
     ------------------------------------------------------------------------ */
  var FULLSCREEN_VS = [
    '#version 300 es',
    'layout(location=0) in vec2 aPos;',
    'out vec2 vUv;',
    'void main(){',
    '  vUv = aPos * 0.5 + 0.5;',
    '  gl_Position = vec4(aPos, 0.0, 1.0);',
    '}'
  ].join('\n');

  var DIPOLE_FS = [
    '#version 300 es',
    'precision highp float;',
    'uniform vec2  uRes;',
    'uniform float uTime;',
    'uniform vec3  uMouse;',
    'uniform vec3  uShock;',
    'uniform float uStraighten;',
    'uniform float uLines;',
    'uniform float uIntro;',
    'uniform float uCenterY;',
    'uniform float uLight;',
    'out vec4 outColor;',
    '',
    'float smin(float a, float b, float k) {',
    '  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);',
    '  return mix(b, a, h) - k * h * (1.0 - h);',
    '}',
    '',
    'void main() {',
    '  vec2 p = (gl_FragCoord.xy - vec2(0.56, uCenterY) * uRes) / (0.5 * min(uRes.x, uRes.y));',
    '  vec2 uv = gl_FragCoord.xy / uRes;',
    '  float t = uTime;',
    '  vec2 w = p;',
    '  w += 0.032 * vec2(sin(p.y * 2.3 + t * 0.21), sin(p.x * 1.9 - t * 0.17));',
    '  w += 0.011 * vec2(sin(p.y * 6.1 - t * 0.5), sin(p.x * 5.3 + t * 0.4));',
    '',
    '  float d1 = length(w - vec2(-0.18,  0.03));',
    '  float d2 = length(w - vec2( 0.18, -0.03));',
    '  float f = smin(d1, d2, 0.28);',
    '',
    '  vec2 dm = p - uMouse.xy;',
    '  f += uMouse.z * 0.055 * exp(-dot(dm, dm) / 0.04);',
    '  f += 0.004 * sin(f * 34.0 - t * 1.6);',
    '',
    '  float shockBand = 0.0;',
    '  if (uShock.z >= 0.0) {',
    '    float r = length(p - uShock.xy);',
    '    float front = uShock.z * 1.25;',
    '    float life = clamp(1.0 - uShock.z / 1.85, 0.0, 1.0);',
    '    shockBand = exp(-pow((r - front) * 9.0, 2.0)) * life;',
    '    f += shockBand * 0.032;',
    '  }',
    '',
    '  float flat_ = -p.y * 0.55 + 0.5;',
    '  float field = mix(f, flat_, smoothstep(0.0, 1.0, uStraighten));',
    '  float v = field * uLines - t * 0.32 * (1.0 - uStraighten);',
    '',
    '  float g = abs(fract(v - 0.5) - 0.5) / max(fwidth(v), 1e-4);',
    '  float line = 1.0 - clamp(g - 0.15, 0.0, 1.0);',
    '',
    '  float centre = smoothstep(1.95, 0.16, f);',
    '  float alpha = line * mix(0.08, 0.38, centre);',
    '  alpha *= smoothstep(0.14, 0.28, f + uStraighten);',
    '',
    '  float textMask = smoothstep(0.64, 0.10, uv.x) * smoothstep(0.86, 0.12, uv.y);',
    '  alpha *= 1.0 - 0.68 * textMask;',
    '  alpha *= smoothstep(1.12, 0.34, length((uv - 0.5) * vec2(1.0, 1.15)));',
    '',
    '  vec3 silverDark = vec3(0.643, 0.659, 0.671);',
    '  vec3 vermDark   = vec3(0.910, 0.290, 0.106);',
    '  vec3 silverLite = vec3(0.380, 0.400, 0.430);',
    '  vec3 vermLite   = vec3(0.839, 0.251, 0.078);',
    '  vec3 baseLine = mix(silverDark, silverLite, uLight);',
    '  vec3 accent   = mix(vermDark, vermLite, uLight);',
    '',
    '  float inner = smoothstep(0.46, 0.20, f) * (1.0 - uStraighten);',
    '  float hot = clamp(inner * 0.85 + shockBand * 1.45, 0.0, 1.0);',
    '  vec3 col = mix(baseLine, accent, hot);',
    '  alpha *= uIntro * mix(1.0, 0.72, uLight);',
    '  outColor = vec4(col * alpha, alpha);',
    '}'
  ].join('\n');

  function mountDipoleHero(canvas, heroSection, toggleBtn, pulseBtn) {
    if (!canvas || !heroSection) return null;

    var gl = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'low-power',
        preserveDrawingBuffer: false
      });
    } catch (_) {
      gl = null;
    }

    if (!gl) {
      drawHeroFallback2D(canvas);
      return { setTheme: function () { drawHeroFallback2D(canvas); } };
    }

    var prog = createProgram(gl, FULLSCREEN_VS, DIPOLE_FS);
    if (!prog) {
      drawHeroFallback2D(canvas);
      return null;
    }

    var vao = gl.createVertexArray();
    var vbo = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    var uRes = gl.getUniformLocation(prog, 'uRes');
    var uTime = gl.getUniformLocation(prog, 'uTime');
    var uMouse = gl.getUniformLocation(prog, 'uMouse');
    var uShock = gl.getUniformLocation(prog, 'uShock');
    var uStraighten = gl.getUniformLocation(prog, 'uStraighten');
    var uLines = gl.getUniformLocation(prog, 'uLines');
    var uIntro = gl.getUniformLocation(prog, 'uIntro');
    var uCenterY = gl.getUniformLocation(prog, 'uCenterY');
    var uLight = gl.getUniformLocation(prog, 'uLight');

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    var state = {
      width: 0,
      height: 0,
      time: 0,
      lastFrame: 0,
      rafId: 0,
      userPaused: false,
      mouseX: 0,
      mouseY: 0,
      targetMX: 0,
      targetMY: 0,
      mouseStr: 0,
      targetMStr: 0,
      shockX: 0,
      shockY: 0,
      shockAge: -1,
      straighten: 0,
      intro: 0,
      isLight: document.documentElement.getAttribute('data-theme') === 'bone' ? 1 : 0
    };

    function resize() {
      var rect = heroSection.getBoundingClientRect();
      var isMobile = window.innerWidth < 768;
      var dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
      var w = Math.max(1, Math.floor(rect.width * dpr));
      var h = Math.max(1, Math.floor(rect.height * dpr));
      if (w !== state.width || h !== state.height) {
        state.width = w;
        state.height = h;
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }

    function getCenterY() {
      return window.innerHeight > window.innerWidth ? 0.68 : 0.52;
    }

    function clientToDipole(clientX, clientY) {
      var rect = heroSection.getBoundingClientRect();
      var isMobile = window.innerWidth < 768;
      var dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
      var fx = (clientX - rect.left) * dpr;
      var fy = (rect.height - (clientY - rect.top)) * dpr;
      var scale = 0.5 * Math.min(state.width, state.height) || 1;
      return [
        (fx - 0.56 * state.width) / scale,
        (fy - getCenterY() * state.height) / scale
      ];
    }

    function render(dt) {
      resize();
      state.time += dt;
      state.intro = Math.min(1, state.intro + dt * 1.4);
      state.mouseX += (state.targetMX - state.mouseX) * 0.08;
      state.mouseY += (state.targetMY - state.mouseY) * 0.08;
      state.mouseStr += (state.targetMStr - state.mouseStr) * 0.08;

      if (state.shockAge >= 0) {
        state.shockAge += dt;
        if (state.shockAge > 1.9) state.shockAge = -1;
      }

      var scrollMax = Math.max(1, heroSection.offsetHeight * 0.9);
      state.straighten = Math.min(1, Math.max(0, window.scrollY / scrollMax));

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);

      gl.uniform2f(uRes, state.width, state.height);
      gl.uniform1f(uTime, state.time);
      gl.uniform3f(uMouse, state.mouseX, state.mouseY, state.mouseStr);
      gl.uniform3f(uShock, state.shockX, state.shockY, state.shockAge);
      gl.uniform1f(uStraighten, state.straighten);
      gl.uniform1f(uLines, window.innerWidth < 768 ? 18.0 : 22.0);
      gl.uniform1f(uIntro, state.intro);
      gl.uniform1f(uCenterY, getCenterY());
      gl.uniform1f(uLight, state.isLight);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function canAnimate() {
      return !prefersReduced() && !state.userPaused && !document.hidden;
    }

    function tick(ts) {
      state.rafId = 0;
      if (!canAnimate()) return;
      if (!state.lastFrame) state.lastFrame = ts;
      var minDelta = window.innerWidth < 768 ? 32 : 24;
      var deltaMs = ts - state.lastFrame;
      if (deltaMs >= minDelta) {
        state.lastFrame = ts;
        render(Math.min(deltaMs / 1000, 0.06));
      }
      state.rafId = window.requestAnimationFrame(tick);
    }

    function start() {
      if (!state.rafId && canAnimate()) {
        state.lastFrame = 0;
        state.rafId = window.requestAnimationFrame(tick);
      }
    }

    function stop() {
      if (state.rafId) {
        window.cancelAnimationFrame(state.rafId);
        state.rafId = 0;
      }
    }

    function renderStaticFrame() {
      state.intro = 1;
      state.time = 1.6;
      render(0);
    }

    function triggerPulse(dx, dy) {
      state.shockX = typeof dx === 'number' ? dx : 0.0;
      state.shockY = typeof dy === 'number' ? dy : 0.0;
      state.shockAge = 0.0;
      if (canAnimate()) start();
    }

    heroSection.addEventListener('pointermove', function (ev) {
      if (prefersReduced()) return;
      var pt = clientToDipole(ev.clientX, ev.clientY);
      state.targetMX = pt[0];
      state.targetMY = pt[1];
      state.targetMStr = 1.0;
    }, { passive: true });

    heroSection.addEventListener('pointerdown', function (ev) {
      if (prefersReduced()) return;
      if (ev.target && ev.target.closest('a, button, input, select, textarea')) return;
      var pt = clientToDipole(ev.clientX, ev.clientY);
      state.targetMX = pt[0];
      state.targetMY = pt[1];
      state.targetMStr = 0.85;
      triggerPulse(pt[0], pt[1]);
    }, { passive: true });

    heroSection.addEventListener('pointerleave', function () {
      state.targetMStr = 0.0;
    }, { passive: true });

    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        state.userPaused = !state.userPaused;
        toggleBtn.setAttribute('aria-pressed', state.userPaused ? 'true' : 'false');
        toggleBtn.textContent = state.userPaused ? 'Resume field' : 'Pause field';
        if (state.userPaused) {
          stop();
        } else {
          start();
        }
      });
    }

    if (pulseBtn) {
      pulseBtn.addEventListener('click', function () {
        if (state.userPaused) {
          state.userPaused = false;
          if (toggleBtn) {
            toggleBtn.setAttribute('aria-pressed', 'false');
            toggleBtn.textContent = 'Pause field';
          }
        }
        triggerPulse(0.0, 0.0);
      });
    }

    window.addEventListener('resize', function () {
      resize();
      if (canAnimate()) {
        start();
      } else {
        stop();
        renderStaticFrame();
      }
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else start();
    });

    window.addEventListener('scroll', function () {
      if (!canAnimate()) renderStaticFrame();
    }, { passive: true });

    if (canAnimate()) {
      start();
    } else {
      renderStaticFrame();
    }

    return {
      setTheme: function (mode) {
        state.isLight = mode === 'bone' ? 1 : 0;
        if (!canAnimate()) renderStaticFrame();
      }
    };
  }

  function drawHeroFallback2D(canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var parent = canvas.parentElement;
    var w = parent ? parent.clientWidth : 1200;
    var h = parent ? parent.clientHeight : 760;
    canvas.width = w;
    canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    var cx = w * 0.58;
    var cy = h * 0.48;
    for (var i = 1; i <= 14; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, i * 48, i * 30, -0.14, 0, Math.PI * 2);
      ctx.strokeStyle = i <= 4 ? 'rgba(232, 74, 27, 0.28)' : 'rgba(164, 168, 171, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  /* ------------------------------------------------------------------------
     2. LAZY MONOCHROME-TO-CHROMA RIPPLE CARDS (<= 1 Active Card Context)
     ------------------------------------------------------------------------ */
  var CHROMA_FS = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 vUv;',
    'out vec4 o;',
    'uniform sampler2D uTex;',
    'uniform vec2 uRes;',
    'uniform vec2 uImg;',
    'uniform vec2 uMouse;',
    'uniform float uProg;',
    'uniform float uTime;',
    '',
    'void main() {',
    '  float ra = uRes.x / max(uRes.y, 1.0);',
    '  float ia = uImg.x / max(uImg.y, 1.0);',
    '  vec2 s = ra > ia ? vec2(1.0, ia / ra) : vec2(ra / ia, 1.0);',
    '  vec2 uv = (vUv - 0.5) * s + 0.5;',
    '',
    '  vec2 asp = vec2(ra, 1.0);',
    '  vec2 d = (vUv - uMouse) * asp;',
    '  float r = length(d);',
    '  vec2 dir = r > 0.0001 ? d / r : vec2(0.0);',
    '',
    '  float front = uProg * 1.95;',
    '  float ring = exp(-pow((r - front) * 10.0, 2.0)) * 0.032 * (1.0 - uProg * 0.72);',
    '  float waves = sin(r * 40.0 - uTime * 6.0) * 0.0035 * exp(-r * 2.5) * uProg;',
    '  uv -= dir * (ring + waves) / asp;',
    '',
    '  vec3 c = texture(uTex, vec2(clamp(uv.x, 0.0, 1.0), clamp(1.0 - uv.y, 0.0, 1.0))).rgb;',
    '  float g = dot(c, vec3(0.299, 0.587, 0.114));',
    '  float inside = smoothstep(front, front - 0.24, r);',
    '  vec3 col = mix(vec3(g) * 0.85, c, inside);',
    '  col += vec3(0.910, 0.290, 0.106) * exp(-pow((r - front) * 18.0, 2.0)) * 0.22 * (1.0 - uProg);',
    '  o = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function mountChromaRipples(root) {
    if (!root || prefersReduced()) return;
    var frames = root.querySelectorAll('.chroma-frame');
    if (!frames.length) return;

    var activeSession = null;

    function destroySession(sess) {
      if (!sess) return;
      if (sess.rafId) window.cancelAnimationFrame(sess.rafId);
      try {
        if (sess.tex) sess.gl.deleteTexture(sess.tex);
        if (sess.prog) sess.gl.deleteProgram(sess.prog);
        if (sess.vbo) sess.gl.deleteBuffer(sess.vbo);
        if (sess.vao) sess.gl.deleteVertexArray(sess.vao);
        var lose = sess.gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
      } catch (_) {
        /* ignore cleanup errors */
      }
      if (sess.canvas && sess.canvas.parentNode) {
        sess.canvas.parentNode.removeChild(sess.canvas);
      }
      if (activeSession === sess) activeSession = null;
    }

    frames.forEach(function (frame) {
      var img = frame.querySelector('img');
      if (!img) return;
      var localSess = null;

      function launchWave(mx, my, settleRelease) {
        if (!img.complete || !img.naturalWidth) return;
        if (activeSession && activeSession !== localSess) {
          destroySession(activeSession);
        }

        var rect = frame.getBoundingClientRect();
        if (rect.width < 10 || rect.height < 10) return;

        if (localSess) {
          localSess.mx = mx;
          localSess.my = my;
          localSess.progVal = settleRelease ? 0 : localSess.progVal;
          localSess.target = 1;
          localSess.settleRelease = !!settleRelease;
          localSess.kick();
          return;
        }

        var canvas = document.createElement('canvas');
        canvas.className = 'chroma-ripple-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        var dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.25 : 1.5);
        canvas.width = Math.max(2, Math.floor(rect.width * dpr));
        canvas.height = Math.max(2, Math.floor(rect.height * dpr));

        var gl = null;
        try {
          gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false });
        } catch (_) {
          gl = null;
        }
        if (!gl) {
          frame.classList.add('is-revealed');
          return;
        }

        var prog = createProgram(gl, FULLSCREEN_VS, CHROMA_FS);
        if (!prog) {
          frame.classList.add('is-revealed');
          return;
        }

        var vao = gl.createVertexArray();
        var vbo = gl.createBuffer();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        var tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        } catch (_) {
          gl.deleteTexture(tex);
          frame.classList.add('is-revealed');
          return;
        }

        frame.appendChild(canvas);

        var uRes = gl.getUniformLocation(prog, 'uRes');
        var uImg = gl.getUniformLocation(prog, 'uImg');
        var uMouse = gl.getUniformLocation(prog, 'uMouse');
        var uProg = gl.getUniformLocation(prog, 'uProg');
        var uTime = gl.getUniformLocation(prog, 'uTime');

        var sess = {
          canvas: canvas,
          gl: gl,
          prog: prog,
          vao: vao,
          vbo: vbo,
          tex: tex,
          mx: mx,
          my: my,
          progVal: 0,
          target: 1,
          settleRelease: !!settleRelease,
          time: 0,
          last: 0,
          rafId: 0,
          kick: function () {
            if (!sess.rafId) {
              sess.last = 0;
              sess.rafId = window.requestAnimationFrame(loop);
            }
          }
        };

        function loop(ts) {
          sess.rafId = 0;
          if (!sess.last) sess.last = ts;
          var dt = Math.min((ts - sess.last) / 1000, 0.05);
          sess.last = ts;
          sess.time += dt;
          sess.progVal += (sess.target - sess.progVal) * Math.min(1, dt * 5.2);

          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.useProgram(prog);
          gl.bindVertexArray(vao);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.uniform2f(uRes, canvas.width, canvas.height);
          gl.uniform2f(uImg, img.naturalWidth, img.naturalHeight);
          gl.uniform2f(uMouse, sess.mx, sess.my);
          gl.uniform1f(uProg, sess.progVal);
          gl.uniform1f(uTime, sess.time);
          gl.drawArrays(gl.TRIANGLES, 0, 3);

          if (sess.target === 1 && sess.progVal > 0.99) {
            if (sess.settleRelease) {
              frame.classList.add('is-revealed');
              localSess = null;
              destroySession(sess);
            }
            return;
          }
          if (sess.target === 0 && sess.progVal < 0.015) {
            frame.classList.remove('is-revealed');
            localSess = null;
            destroySession(sess);
            return;
          }
          sess.rafId = window.requestAnimationFrame(loop);
        }

        localSess = sess;
        activeSession = sess;
        sess.kick();
      }

      function coordsFromEvent(ev) {
        var rect = frame.getBoundingClientRect();
        return [
          Math.min(1, Math.max(0, (ev.clientX - rect.left) / Math.max(1, rect.width))),
          Math.min(1, Math.max(0, 1 - (ev.clientY - rect.top) / Math.max(1, rect.height)))
        ];
      }

      if (isFinePointer()) {
        frame.addEventListener('pointerenter', function (ev) {
          var c = coordsFromEvent(ev);
          launchWave(c[0], c[1], false);
        });
        frame.addEventListener('pointerleave', function () {
          if (localSess) {
            localSess.target = 0;
            localSess.kick();
          }
        });
      }

      /* Touch & tap ripple on phones/tablets */
      frame.addEventListener('pointerdown', function (ev) {
        if (ev.pointerType === 'mouse' && isFinePointer()) return;
        var c = coordsFromEvent(ev);
        if (frame.classList.contains('is-revealed')) {
          frame.classList.remove('is-revealed');
          launchWave(c[0], c[1], true);
        } else {
          launchWave(c[0], c[1], true);
        }
      }, { passive: true });

      /* Auto-reveal chroma ripple on mobile scroll when card enters view */
      if (!isFinePointer() && 'IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && !frame.classList.contains('is-revealed')) {
              if (img.complete && img.naturalWidth) {
                launchWave(0.5, 0.5, true);
              } else {
                img.addEventListener('load', function () {
                  launchWave(0.5, 0.5, true);
                }, { once: true });
              }
              io.unobserve(frame);
            }
          });
        }, { threshold: 0.48 });
        io.observe(frame);
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. SCROLL-LIT ARCHITECTURAL WORDMARK
     ------------------------------------------------------------------------ */
  function mountScrollWordmark(el) {
    if (!el || prefersReduced()) return;
    var ticking = false;

    function update() {
      ticking = false;
      var rect = el.getBoundingClientRect();
      var vh = window.innerHeight || 900;
      var progress = (vh - rect.top) / (vh + rect.height * 0.4);
      var clamped = Math.min(1, Math.max(0, progress));
      var pos = (100 - clamped * 100).toFixed(2) + '%';
      el.style.setProperty('--fill-pos', pos);
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  /* ------------------------------------------------------------------------
     4. LIVE COLOMBO TELEMETRY CLOCK (UTC+05:30)
     ------------------------------------------------------------------------ */
  function mountColomboClock(el) {
    if (!el) return;
    var fmt = null;
    try {
      fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Colombo',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
    } catch (_) {
      fmt = null;
    }

    function renderClock() {
      var now = new Date();
      var timeStr = fmt ? fmt.format(now) : now.toISOString().slice(11, 19);
      el.textContent = timeStr + ' · UTC+05:30 · COLOMBO, LK';
    }

    renderClock();
    window.setInterval(renderClock, 1000);
  }

  window.__isdFX = {
    mountDipoleHero: mountDipoleHero,
    mountChromaRipples: mountChromaRipples,
    mountScrollWordmark: mountScrollWordmark,
    mountColomboClock: mountColomboClock
  };
})();
