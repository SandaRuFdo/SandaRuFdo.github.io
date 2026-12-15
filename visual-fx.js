(function () {
  'use strict';

  var prefersReduced = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  var HERO_DEFAULTS = {
    variant: 'executive-v5',
    centerXDesktop: 0.67,
    centerYDesktop: 0.54,
    centerXPortrait: 0.50,
    centerYPortrait: 0.70,
    linesDesktop: 12.5,
    linesPortrait: 10.0
  };

  /* ==========================================================================
     WebGL2 Helpers (strict CSP safe, zero external dependencies)
     ========================================================================== */
  function compileShader(gl, type, source) {
    var shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(gl, vsSource, fsSource) {
    var vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    var program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    return program;
  }

  function createFullscreenQuad(gl) {
    var vao = gl.createVertexArray();
    var vbo = gl.createBuffer();
    if (!vao || !vbo) return null;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    return { vao: vao, vbo: vbo };
  }

  var FULLSCREEN_VS =
    '#version 300 es\n' +
    'layout(location = 0) in vec2 aPos;\n' +
    'out vec2 vUv;\n' +
    'void main() {\n' +
    '  vUv = aPos * 0.5 + 0.5;\n' +
    '  gl_Position = vec4(aPos, 0.0, 1.0);\n' +
    '}\n';

  /* ==========================================================================
     1. Garjana WebGL2 Scroll-Straightening Dipole Telemetry Wave
        - Polynomial smooth-minimum dipole field smin(d1, d2, 0.28)
        - Dual sine turbulence + mouse deflection + low harmonic oscillation
        - Multi-slot click/tap shockwave expansion
        - Resolution-independent fwidth(v) anti-aliased contours
        - Smooth straightening into horizontal telemetry lines via uStraighten
        - Calm textMask behind hero typography
        - Metallic silver to surgical InfoSec Vermilion glow at core and shockwave
     ========================================================================== */
  var GARJANA_DIPOLE_FS =
    '#version 300 es\n' +
    'precision highp float;\n' +
    '\n' +
    'uniform vec2  uRes;\n' +
    'uniform float uTime;\n' +
    'uniform vec3  uMouse;\n' +
    'uniform vec4  uShocks[3];\n' +
    'uniform float uStraighten;\n' +
    'uniform float uLines;\n' +
    'uniform float uIntro;\n' +
    'uniform vec2  uCenter;\n' +
    '\n' +
    'out vec4 outColor;\n' +
    '\n' +
    'float smin(float a, float b, float k) {\n' +
    '  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);\n' +
    '  return mix(b, a, h) - k * h * (1.0 - h);\n' +
    '}\n' +
    '\n' +
    'void main() {\n' +
    '  vec2 safeRes = max(uRes, vec2(1.0));\n' +
    '  vec2 uv = gl_FragCoord.xy / safeRes;\n' +
    '  float aspect = safeRes.x / safeRes.y;\n' +
    '  float isPortrait = smoothstep(0.95, 0.70, aspect);\n' +
    '  vec2 p = (gl_FragCoord.xy - uCenter * safeRes) / (0.5 * min(safeRes.x, safeRes.y));\n' +
    '\n' +
    '  float t = uTime;\n' +
    '  vec2 w = p;\n' +
    '  w += 0.035 * vec2(sin(p.y * 2.3 + t * 0.21), sin(p.x * 1.9 - t * 0.17));\n' +
    '  w += 0.012 * vec2(sin(p.y * 6.1 - t * 0.5), sin(p.x * 5.3 + t * 0.4));\n' +
    '\n' +
    '  float d1 = length(w - vec2(-0.17,  0.02));\n' +
    '  float d2 = length(w - vec2( 0.17, -0.02));\n' +
    '  float f = smin(d1, d2, 0.28);\n' +
    '\n' +
    '  vec2 dm = p - uMouse.xy;\n' +
    '  f += uMouse.z * 0.055 * exp(-dot(dm, dm) / 0.042);\n' +
    '  f += 0.0045 * sin(f * 34.0 - t * 1.6);\n' +
    '\n' +
    '  float shockBand = 0.0;\n' +
    '  for (int i = 0; i < 3; i++) {\n' +
    '    vec4 sh = uShocks[i];\n' +
    '    if (sh.z >= 0.0) {\n' +
    '      float r = length(p - sh.xy);\n' +
    '      float front = sh.z * 1.25;\n' +
    '      float life = clamp(1.0 - sh.z / 1.8, 0.0, 1.0);\n' +
    '      float sb = exp(-pow((r - front) * 9.0, 2.0)) * life * sh.w;\n' +
    '      shockBand = max(shockBand, sb);\n' +
    '      f += sb * 0.03;\n' +
    '    }\n' +
    '  }\n' +
    '\n' +
    '  float straighten = smoothstep(0.0, 1.0, clamp(uStraighten, 0.0, 1.0));\n' +
    '  float flat_ = -p.y * 0.55 + 0.5;\n' +
    '  float field = mix(f, flat_, straighten);\n' +
    '  float v = field * uLines - t * 0.35 * (1.0 - straighten);\n' +
    '\n' +
    '  float g = abs(fract(v - 0.5) - 0.5) / max(fwidth(v), 1e-4);\n' +
    '  float line = 1.0 - clamp(g - 0.15, 0.0, 1.0);\n' +
    '\n' +
    '  float centre = smoothstep(2.0, 0.16, f);\n' +
    '  float alpha = line * mix(0.10, 0.44, centre);\n' +
    '  alpha *= smoothstep(0.15, 0.30, f + straighten);\n' +
    '\n' +
    '  // Calm mask behind hero typography so display ink stays crisp on obsidian\n' +
    '  float desktopTextMask = smoothstep(0.66, 0.14, uv.x) * smoothstep(0.04, 0.22, uv.y) * smoothstep(0.96, 0.76, uv.y);\n' +
    '  float portraitTextMask = smoothstep(0.24, 0.72, uv.y);\n' +
    '  float textMask = mix(desktopTextMask, portraitTextMask, isPortrait);\n' +
    '  alpha *= 1.0 - 0.74 * textMask;\n' +
    '\n' +
    '  // Edge and bottom vignette melting seamlessly into darkroom obsidian\n' +
    '  alpha *= smoothstep(1.12, 0.32, length((uv - vec2(0.54, 0.50)) * vec2(1.0, 1.16)));\n' +
    '  alpha *= smoothstep(0.0, 0.14, uv.y);\n' +
    '\n' +
    '  // Metallic silver to surgical InfoSec Vermilion at core/shockwave\n' +
    '  vec3 silver = vec3(0.753, 0.769, 0.800);\n' +
    '  vec3 vermilion = vec3(0.910, 0.290, 0.106);\n' +
    '  float inner = smoothstep(0.42, 0.20, f) * (1.0 - straighten);\n' +
    '  float ember = clamp(inner * 0.82 + shockBand * 1.40, 0.0, 1.0);\n' +
    '  vec3 col = mix(silver, vermilion, ember);\n' +
    '\n' +
    '  alpha *= uIntro;\n' +
    '  outColor = vec4(col * alpha, alpha);\n' +
    '}\n';

  function mountVolumetricHero(canvas, container, opts) {
    var targetCanvas = canvas || document.getElementById('heroVolumetricCanvas');
    if (!targetCanvas) return null;
    var targetContainer =
      container ||
      (targetCanvas.closest ? targetCanvas.closest('section, header') : null) ||
      document.getElementById('top') ||
      targetCanvas.parentElement;
    if (!targetContainer) return null;

    var cfg = {
      centerXDesktop: opts && typeof opts.centerXDesktop === 'number' ? opts.centerXDesktop : HERO_DEFAULTS.centerXDesktop,
      centerYDesktop: opts && typeof opts.centerYDesktop === 'number' ? opts.centerYDesktop : HERO_DEFAULTS.centerYDesktop,
      centerXPortrait: opts && typeof opts.centerXPortrait === 'number' ? opts.centerXPortrait : HERO_DEFAULTS.centerXPortrait,
      centerYPortrait: opts && typeof opts.centerYPortrait === 'number' ? opts.centerYPortrait : HERO_DEFAULTS.centerYPortrait,
      linesDesktop: opts && typeof opts.linesDesktop === 'number' ? opts.linesDesktop : HERO_DEFAULTS.linesDesktop,
      linesPortrait: opts && typeof opts.linesPortrait === 'number' ? opts.linesPortrait : HERO_DEFAULTS.linesPortrait
    };

    var width = 1;
    var height = 1;
    var dpr = 1;
    var active = true;
    var visible = true;
    var destroyed = false;
    var rafId = 0;
    var lastFrame = 0;
    var t0 = performance.now();

    var straighten = 0;
    var targetStraighten = 0;

    var pointer = {
      nx: cfg.centerXDesktop,
      ny: 1 - cfg.centerYDesktop,
      tx: cfg.centerXDesktop,
      ty: 1 - cfg.centerYDesktop,
      strength: 0,
      targetStrength: 0
    };

    // Ring buffer of 3 simultaneous shockwaves
    var shocks = [
      { nx: 0.5, ny: 0.5, start: -1, power: 0 },
      { nx: 0.5, ny: 0.5, start: -1, power: 0 },
      { nx: 0.5, ny: 0.5, start: -1, power: 0 }
    ];
    var shockIdx = 0;
    var shockUniformData = new Float32Array(12);

    // Attempt WebGL2 first; fall back cleanly to Canvas 2D dipole wave
    var gl = null;
    var program = null;
    var quad = null;
    var uniforms = null;
    var ctx2d = null;
    var engine = 'canvas2d';

    try {
      gl = targetCanvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false
      });
    } catch (_) {
      gl = null;
    }

    if (gl) {
      program = createProgram(gl, FULLSCREEN_VS, GARJANA_DIPOLE_FS);
      quad = program ? createFullscreenQuad(gl) : null;
      if (program && quad) {
        engine = 'webgl2';
        uniforms = {
          uRes: gl.getUniformLocation(program, 'uRes'),
          uTime: gl.getUniformLocation(program, 'uTime'),
          uMouse: gl.getUniformLocation(program, 'uMouse'),
          uShocks: gl.getUniformLocation(program, 'uShocks[0]'),
          uStraighten: gl.getUniformLocation(program, 'uStraighten'),
          uLines: gl.getUniformLocation(program, 'uLines'),
          uIntro: gl.getUniformLocation(program, 'uIntro'),
          uCenter: gl.getUniformLocation(program, 'uCenter')
        };
      } else {
        var loseExt = gl.getExtension('WEBGL_lose_context');
        if (loseExt) loseExt.loseContext();
        gl = null;
      }
    }

    if (!gl) {
      ctx2d = targetCanvas.getContext('2d');
      if (!ctx2d) return null;
      engine = 'canvas2d';
    }

    targetCanvas.dataset.fxEngine = engine;

    function getDipoleLayout() {
      var isPortrait = width < height * 0.92;
      var cx = isPortrait ? cfg.centerXPortrait : cfg.centerXDesktop;
      var cy = isPortrait ? cfg.centerYPortrait : cfg.centerYDesktop;
      var lines = isPortrait ? cfg.linesPortrait : cfg.linesDesktop;
      return { cx: cx, cy: cy, lines: lines, isPortrait: isPortrait };
    }

    function domNormToDipole(nx, ny, cx, cy, pxW, pxH) {
      var denom = 0.5 * Math.min(pxW, pxH);
      if (denom < 1) return [0, 0];
      var fx = nx * pxW;
      var fy = (1 - ny) * pxH;
      return [
        (fx - cx * pxW) / denom,
        (fy - cy * pxH) / denom
      ];
    }

    function computeScrollStraighten() {
      var scrollTop = window.scrollY || window.pageYOffset || 0;
      var span = Math.max(360, height * 0.82);
      targetStraighten = Math.max(0, Math.min(1, scrollTop / span));
      if (prefersReduced) {
        straighten = targetStraighten;
      }
    }

    function triggerShock(nx, ny, power) {
      if (prefersReduced || destroyed) return;
      var slot = shocks[shockIdx];
      shockIdx = (shockIdx + 1) % shocks.length;
      slot.nx = Math.max(0, Math.min(1, nx));
      slot.ny = Math.max(0, Math.min(1, ny));
      slot.start = performance.now();
      slot.power = typeof power === 'number' ? power : 1.0;
    }

    function resize() {
      if (destroyed) return;
      var rect = targetContainer.getBoundingClientRect();
      var isMobile = window.innerWidth < 768;
      dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      var pxW = Math.max(1, Math.floor(width * dpr));
      var pxH = Math.max(1, Math.floor(height * dpr));
      if (targetCanvas.width !== pxW || targetCanvas.height !== pxH) {
        targetCanvas.width = pxW;
        targetCanvas.height = pxH;
      }
      if (gl) {
        gl.viewport(0, 0, pxW, pxH);
      } else if (ctx2d) {
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      computeScrollStraighten();
      if (prefersReduced) {
        renderFrame(performance.now(), true);
      }
    }

    function renderWebGL2(now, isStatic) {
      if (!gl || gl.isContextLost()) return;
      var elapsed = isStatic ? 2.4 : (now - t0) * 0.001;
      var intro = isStatic
        ? 1.0
        : Math.min(1.0, 0.78 + 0.22 * (1 - Math.pow(1 - Math.min(1, elapsed / 0.85), 3)));

      var layout = getDipoleLayout();
      var pxW = targetCanvas.width;
      var pxH = targetCanvas.height;
      var mDipole = domNormToDipole(pointer.nx, pointer.ny, layout.cx, layout.cy, pxW, pxH);

      for (var i = 0; i < shocks.length; i++) {
        var s = shocks[i];
        var base = i * 4;
        if (!isStatic && s.start >= 0) {
          var age = (now - s.start) * 0.001;
          if (age > 1.85) {
            s.start = -1;
            shockUniformData[base + 2] = -1.0;
            shockUniformData[base + 3] = 0.0;
          } else {
            var sd = domNormToDipole(s.nx, s.ny, layout.cx, layout.cy, pxW, pxH);
            shockUniformData[base] = sd[0];
            shockUniformData[base + 1] = sd[1];
            shockUniformData[base + 2] = age;
            shockUniformData[base + 3] = s.power;
          }
        } else {
          shockUniformData[base] = 0.0;
          shockUniformData[base + 1] = 0.0;
          shockUniformData[base + 2] = -1.0;
          shockUniformData[base + 3] = 0.0;
        }
      }

      gl.viewport(0, 0, pxW, pxH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(quad.vao);

      gl.uniform2f(uniforms.uRes, pxW, pxH);
      gl.uniform1f(uniforms.uTime, elapsed);
      gl.uniform3f(uniforms.uMouse, mDipole[0], mDipole[1], isStatic ? 0.0 : pointer.strength);
      gl.uniform4fv(uniforms.uShocks, shockUniformData);
      gl.uniform1f(uniforms.uStraighten, isStatic ? targetStraighten : straighten);
      gl.uniform1f(uniforms.uLines, layout.lines);
      gl.uniform1f(uniforms.uIntro, intro);
      gl.uniform2f(uniforms.uCenter, layout.cx, layout.cy);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    }

    function renderCanvas2D(now, isStatic) {
      if (!ctx2d) return;
      var elapsed = isStatic ? 1.8 : (now - t0) * 0.00055;
      var st = isStatic ? targetStraighten : straighten;
      var layout = getDipoleLayout();
      ctx2d.clearRect(0, 0, width, height);

      var cx = width * layout.cx;
      var cy = height * (1 - layout.cy);
      var minDim = Math.min(width, height);
      var ringCount = 14;

      ctx2d.save();
      for (var i = 1; i <= ringCount; i++) {
        var norm = i / ringCount;
        var phase = ((norm + (isStatic ? 0 : elapsed * 0.08 * (1 - st))) % 1);
        var radius = phase * minDim * 0.92;
        var alpha = (1 - Math.abs(phase - 0.35)) * 0.24;
        if (alpha <= 0.01) continue;

        var isCore = phase < 0.26 && st < 0.5;
        ctx2d.strokeStyle = isCore
          ? 'rgba(232, 74, 27, ' + (alpha * 1.15).toFixed(3) + ')'
          : 'rgba(192, 196, 204, ' + alpha.toFixed(3) + ')';
        ctx2d.lineWidth = 1;

        ctx2d.beginPath();
        if (st > 0.72) {
          var yLine = (i / (ringCount + 1)) * height;
          ctx2d.moveTo(0, yLine);
          ctx2d.lineTo(width, yLine);
        } else {
          var rx = radius * (1.16 + st * 0.9);
          var ry = Math.max(12, radius * (0.86 * (1 - st * 0.65)));
          ctx2d.ellipse(cx, cy, rx, ry, -0.08 * (1 - st), 0, Math.PI * 2);
        }
        ctx2d.stroke();
      }

      // Calm left typography veil so hero text keeps maximum legibility
      var maskGrad = ctx2d.createLinearGradient(0, 0, width * 0.65, 0);
      maskGrad.addColorStop(0, 'rgba(0, 0, 0, 0.76)');
      maskGrad.addColorStop(0.75, 'rgba(0, 0, 0, 0.34)');
      maskGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx2d.fillStyle = maskGrad;
      ctx2d.fillRect(0, 0, width * 0.65, height);

      // Click / tap shockwave rings
      if (!isStatic) {
        for (var sIdx = 0; sIdx < shocks.length; sIdx++) {
          var s = shocks[sIdx];
          if (s.start < 0) continue;
          var age = (now - s.start) * 0.001;
          if (age > 1.8) {
            s.start = -1;
            continue;
          }
          var life = 1 - age / 1.8;
          var r = age * minDim * 0.62;
          var sx = s.nx * width;
          var sy = s.ny * height;

          ctx2d.beginPath();
          ctx2d.arc(sx, sy, Math.max(2, r), 0, Math.PI * 2);
          ctx2d.strokeStyle = 'rgba(232, 74, 27, ' + (life * life * 0.52 * s.power).toFixed(3) + ')';
          ctx2d.lineWidth = 1.25;
          ctx2d.stroke();
        }
      }
      ctx2d.restore();
    }

    function renderFrame(now, isStatic) {
      if (engine === 'webgl2') {
        renderWebGL2(now, isStatic);
      } else {
        renderCanvas2D(now, isStatic);
      }
    }

    function loop(now) {
      rafId = 0;
      if (destroyed || !active || !visible || prefersReduced) return;

      var minInterval = window.innerWidth < 768 ? 33 : 15;
      if (now - lastFrame < minInterval) {
        rafId = requestAnimationFrame(loop);
        return;
      }
      lastFrame = now;

      pointer.nx += (pointer.tx - pointer.nx) * 0.06;
      pointer.ny += (pointer.ty - pointer.ny) * 0.06;
      pointer.strength += (pointer.targetStrength - pointer.strength) * 0.055;
      straighten += (targetStraighten - straighten) * 0.09;

      renderFrame(now, false);
      rafId = requestAnimationFrame(loop);
    }

    function ensureRunning() {
      if (!destroyed && active && visible && !prefersReduced && !rafId) {
        rafId = requestAnimationFrame(loop);
      }
    }

    function onScroll() {
      computeScrollStraighten();
      if (prefersReduced && active) {
        renderFrame(performance.now(), true);
      }
    }

    function onPointerMove(e) {
      if (prefersReduced || e.pointerType === 'touch') return;
      var rect = targetContainer.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.tx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      pointer.ty = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      pointer.targetStrength = 1;
    }

    function onPointerLeave() {
      pointer.targetStrength = 0;
    }

    function onPointerDown(e) {
      if (prefersReduced) return;
      var rect = targetContainer.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = (e.clientX - rect.left) / rect.width;
      var ny = (e.clientY - rect.top) / rect.height;
      if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
      triggerShock(nx, ny, e.pointerType === 'touch' ? 1.05 : 0.94);
    }

    function onVisibility() {
      visible = !document.hidden;
      if (visible) ensureRunning();
    }

    function onContextLost(e) {
      e.preventDefault();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function onContextRestored() {
      if (destroyed) return;
      program = createProgram(gl, FULLSCREEN_VS, GARJANA_DIPOLE_FS);
      quad = program ? createFullscreenQuad(gl) : null;
      if (program && quad) {
        uniforms = {
          uRes: gl.getUniformLocation(program, 'uRes'),
          uTime: gl.getUniformLocation(program, 'uTime'),
          uMouse: gl.getUniformLocation(program, 'uMouse'),
          uShocks: gl.getUniformLocation(program, 'uShocks[0]'),
          uStraighten: gl.getUniformLocation(program, 'uStraighten'),
          uLines: gl.getUniformLocation(program, 'uLines'),
          uIntro: gl.getUniformLocation(program, 'uIntro'),
          uCenter: gl.getUniformLocation(program, 'uCenter')
        };
        resize();
        ensureRunning();
      }
    }

    var io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        function (entries) {
          for (var i = 0; i < entries.length; i++) {
            active = entries[i].isIntersecting;
            if (active) ensureRunning();
          }
        },
        { threshold: 0.01 }
      );
      io.observe(targetContainer);
    }

    var ro = null;
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(resize);
      ro.observe(targetContainer);
    }

    targetContainer.addEventListener('pointermove', onPointerMove, { passive: true });
    targetContainer.addEventListener('pointerleave', onPointerLeave, { passive: true });
    targetContainer.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility, { passive: true });
    if (engine === 'webgl2') {
      targetCanvas.addEventListener('webglcontextlost', onContextLost, false);
      targetCanvas.addEventListener('webglcontextrestored', onContextRestored, false);
    }

    resize();
    if (prefersReduced) {
      renderFrame(performance.now(), true);
    } else {
      renderFrame(performance.now(), false);
      ensureRunning();
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (io) io.disconnect();
      if (ro) ro.disconnect();
      targetContainer.removeEventListener('pointermove', onPointerMove);
      targetContainer.removeEventListener('pointerleave', onPointerLeave);
      targetContainer.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      if (gl) {
        targetCanvas.removeEventListener('webglcontextlost', onContextLost);
        targetCanvas.removeEventListener('webglcontextrestored', onContextRestored);
        if (quad) {
          gl.deleteBuffer(quad.vbo);
          gl.deleteVertexArray(quad.vao);
        }
        if (program) gl.deleteProgram(program);
        var lose = gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
        gl = null;
      }
    }

    return {
      resize: resize,
      pulse: triggerShock,
      destroy: destroy,
      engine: engine
    };
  }

  /* ==========================================================================
     2. Interactive Monochrome -> Studio-Chroma WebGL2 Ripple Reveal (Headshot)
        Strictly <= 1 transient WebGL2 context active at any instant with
        immediate WEBGL_lose_context disposal after settle (total GPU <= 2).
     ========================================================================== */
  var CHROMA_RIPPLE_FS =
    '#version 300 es\n' +
    'precision highp float;\n' +
    '\n' +
    'in vec2 vUv;\n' +
    'out vec4 outColor;\n' +
    '\n' +
    'uniform sampler2D uTex;\n' +
    'uniform vec2  uRes;\n' +
    'uniform vec2  uImg;\n' +
    'uniform vec2  uObjPos;\n' +
    'uniform vec2  uMouse;\n' +
    'uniform float uProg;\n' +
    'uniform float uTime;\n' +
    '\n' +
    'void main() {\n' +
    '  float ra = uRes.x / max(uRes.y, 1.0);\n' +
    '  float ia = uImg.x / max(uImg.y, 1.0);\n' +
    '  vec2 s = ra > ia ? vec2(1.0, ia / ra) : vec2(ra / ia, 1.0);\n' +
    '\n' +
    '  vec2 topDown = vec2(vUv.x, 1.0 - vUv.y);\n' +
    '  vec2 uv = uObjPos * (1.0 - s) + topDown * s;\n' +
    '\n' +
    '  vec2 asp = vec2(ra, 1.0);\n' +
    '  vec2 d = (vUv - uMouse) * asp;\n' +
    '  float r = length(d);\n' +
    '  vec2 dir = r > 1e-4 ? d / r : vec2(0.0);\n' +
    '  vec2 dirTD = vec2(dir.x, -dir.y);\n' +
    '\n' +
    '  float maxDist = length(max(uMouse, 1.0 - uMouse) * asp) + 0.24;\n' +
    '  float front = uProg * maxDist;\n' +
    '  float decay = 1.0 - smoothstep(0.62, 1.0, uProg);\n' +
    '\n' +
    '  float ring = exp(-pow((r - front) * 14.0, 2.0)) * 0.024 * decay;\n' +
    '  float micro = sin(r * 36.0 - uTime * 7.2) * 0.0024 * exp(-r * 3.0) * sin(uProg * 3.14159265);\n' +
    '  vec2 displaced = clamp(uv - (dirTD * (ring + micro) / asp) * s, vec2(0.001), vec2(0.999));\n' +
    '\n' +
    '  vec2 caShift = dirTD * (ring * 0.36) / asp * s;\n' +
    '  float cr = texture(uTex, clamp(displaced + caShift, vec2(0.001), vec2(0.999))).r;\n' +
    '  float cg = texture(uTex, displaced).g;\n' +
    '  float cb = texture(uTex, clamp(displaced - caShift, vec2(0.001), vec2(0.999))).b;\n' +
    '  vec3 chroma = vec3(cr, cg, cb);\n' +
    '\n' +
    '  // Silver-darkroom monochrome print matching resting CSS portrait filter\n' +
    '  float luma = dot(chroma, vec3(0.299, 0.587, 0.114));\n' +
    '  vec3 mono = mix(vec3(luma), chroma, 0.14) * vec3(0.92, 0.93, 0.95);\n' +
    '  mono = (mono - 0.5) * 1.06 + 0.5;\n' +
    '  mono *= 0.92;\n' +
    '\n' +
    '  float inside = smoothstep(front + 0.04, front - 0.18, r);\n' +
    '  vec3 col = mix(mono, chroma, inside);\n' +
    '\n' +
    '  // Metallic silver crest + surgical InfoSec Vermilion wavefront glint\n' +
    '  float crest = exp(-pow((r - front) * 24.0, 2.0)) * 0.22 * decay;\n' +
    '  float glint = exp(-pow((r - (front - 0.022)) * 28.0, 2.0)) * 0.26 * decay;\n' +
    '  col += vec3(0.753, 0.769, 0.800) * crest;\n' +
    '  col += vec3(0.910, 0.290, 0.106) * glint;\n' +
    '\n' +
    '  outColor = vec4(col, 1.0);\n' +
    '}\n';

  var activeChromaSession = null;

  function disposeChromaSession() {
    if (!activeChromaSession) return;
    var s = activeChromaSession;
    activeChromaSession = null;
    if (s.rafId) cancelAnimationFrame(s.rafId);
    if (s.settleTimer) clearTimeout(s.settleTimer);
    if (s.gl) {
      try {
        if (s.texture) s.gl.deleteTexture(s.texture);
        if (s.quad) {
          s.gl.deleteBuffer(s.quad.vbo);
          s.gl.deleteVertexArray(s.quad.vao);
        }
        if (s.program) s.gl.deleteProgram(s.program);
        var lose = s.gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
      } catch (_) {
        // Ignore context already lost
      }
    }
    if (s.canvas && s.canvas.parentNode) {
      s.canvas.parentNode.removeChild(s.canvas);
    }
  }

  function parseObjectPosition(img, frame) {
    var raw = (frame && frame.getAttribute('data-chroma-pos')) || '';
    if (!raw && window.getComputedStyle) {
      raw = window.getComputedStyle(img).objectPosition || '';
    }
    var parts = raw.trim().split(/\s+/);
    function toNorm(token, fallback) {
      if (!token) return fallback;
      if (token === 'left' || token === 'top') return 0;
      if (token === 'center') return 0.5;
      if (token === 'right' || token === 'bottom') return 1;
      if (token.indexOf('%') !== -1) {
        var n = parseFloat(token);
        return isNaN(n) ? fallback : Math.max(0, Math.min(1, n / 100));
      }
      return fallback;
    }
    return [toNorm(parts[0], 0.5), toNorm(parts[1], 0.5)];
  }

  function setFrameLit(frame, lit) {
    frame.classList.toggle('is-chroma-lit', Boolean(lit));
    frame.classList.toggle('is-lit', Boolean(lit));
  }

  function runChromaRipple(frame, img, originX, originY) {
    if (!frame || !img) return;
    if (prefersReduced || !img.complete || !img.naturalWidth || !img.naturalHeight) {
      setFrameLit(frame, true);
      return;
    }

    disposeChromaSession();

    var imgRect = img.getBoundingClientRect();
    if (imgRect.width < 8 || imgRect.height < 8) {
      setFrameLit(frame, true);
      return;
    }

    var canvas = document.createElement('canvas');
    canvas.className = 'chroma-fx-canvas';
    canvas.setAttribute('aria-hidden', 'true');

    var dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.25 : 1.5);
    canvas.width = Math.max(2, Math.floor(imgRect.width * dpr));
    canvas.height = Math.max(2, Math.floor(imgRect.height * dpr));

    var gl = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance'
      });
    } catch (_) {
      gl = null;
    }

    if (!gl) {
      setFrameLit(frame, true);
      return;
    }

    var program = createProgram(gl, FULLSCREEN_VS, CHROMA_RIPPLE_FS);
    var quad = program ? createFullscreenQuad(gl) : null;
    if (!program || !quad) {
      var loseEarly = gl.getExtension('WEBGL_lose_context');
      if (loseEarly) loseEarly.loseContext();
      setFrameLit(frame, true);
      return;
    }

    var texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    } catch (_) {
      gl.deleteTexture(texture);
      gl.deleteBuffer(quad.vbo);
      gl.deleteVertexArray(quad.vao);
      gl.deleteProgram(program);
      var loseTainted = gl.getExtension('WEBGL_lose_context');
      if (loseTainted) loseTainted.loseContext();
      setFrameLit(frame, true);
      return;
    }

    img.insertAdjacentElement('afterend', canvas);

    var uTex = gl.getUniformLocation(program, 'uTex');
    var uRes = gl.getUniformLocation(program, 'uRes');
    var uImg = gl.getUniformLocation(program, 'uImg');
    var uObjPos = gl.getUniformLocation(program, 'uObjPos');
    var uMouse = gl.getUniformLocation(program, 'uMouse');
    var uProg = gl.getUniformLocation(program, 'uProg');
    var uTime = gl.getUniformLocation(program, 'uTime');

    var objPos = parseObjectPosition(img, frame);
    var ox = Math.max(0, Math.min(1, originX));
    var oy = Math.max(0, Math.min(1, 1 - originY));
    var startTime = performance.now();
    var duration = 840;

    var session = {
      frame: frame,
      canvas: canvas,
      gl: gl,
      program: program,
      quad: quad,
      texture: texture,
      rafId: 0,
      settleTimer: 0
    };
    activeChromaSession = session;

    function tick(now) {
      if (activeChromaSession !== session) return;
      var elapsed = now - startTime;
      var linear = Math.min(1, elapsed / duration);
      var prog = 1 - Math.pow(1 - linear, 3);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.bindVertexArray(quad.vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);

      gl.uniform1i(uTex, 0);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uImg, img.naturalWidth, img.naturalHeight);
      gl.uniform2f(uObjPos, objPos[0], objPos[1]);
      gl.uniform2f(uMouse, ox, oy);
      gl.uniform1f(uProg, prog);
      gl.uniform1f(uTime, elapsed * 0.001);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);

      if (linear >= 0.72) {
        setFrameLit(frame, true);
      }

      if (linear < 1) {
        session.rafId = requestAnimationFrame(tick);
      } else {
        setFrameLit(frame, true);
        canvas.classList.add('is-fading');
        session.settleTimer = setTimeout(function () {
          if (activeChromaSession === session) {
            disposeChromaSession();
          }
        }, 150);
      }
    }

    session.rafId = requestAnimationFrame(tick);
  }

  function mountChromaArtFrames(root) {
    var scope = root || document;
    var frames = scope.querySelectorAll('[data-chroma-frame]');
    if (!frames.length) return { destroy: disposeChromaSession };

    var isTouchEnv = Boolean(
      (window.matchMedia && window.matchMedia('(hover: none)').matches) ||
      window.innerWidth < 768
    );

    var mobileObserver = null;
    if ('IntersectionObserver' in window) {
      mobileObserver = new IntersectionObserver(
        function (entries) {
          for (var i = 0; i < entries.length; i++) {
            var entry = entries[i];
            if (!entry.isIntersecting) continue;
            var el = entry.target;
            mobileObserver.unobserve(el);
            var img = el.querySelector('img[data-chroma-img]') || el.querySelector('img');
            if (!img) continue;
            if (img.complete && img.naturalWidth > 0) {
              runChromaRipple(el, img, 0.5, 0.45);
            } else {
              (function (targetFrame, targetImg) {
                targetImg.addEventListener(
                  'load',
                  function () {
                    runChromaRipple(targetFrame, targetImg, 0.5, 0.45);
                  },
                  { once: true }
                );
              })(el, img);
            }
          }
        },
        { threshold: 0.32 }
      );
    }

    frames.forEach(function (frame) {
      if (frame.dataset.chromaBound === '1') return;
      frame.dataset.chromaBound = '1';

      var img = frame.querySelector('img[data-chroma-img]') || frame.querySelector('img');
      if (!img) return;

      if (window.getComputedStyle && window.getComputedStyle(frame).position === 'static') {
        frame.style.position = 'relative';
      }

      function relativeCoords(e) {
        var rect = img.getBoundingClientRect();
        if (!rect.width || !rect.height) return [0.5, 0.5];
        return [
          Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
          Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
        ];
      }

      frame.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        var pt = relativeCoords(e);
        runChromaRipple(frame, img, pt[0], pt[1]);
      }, { passive: true });

      frame.addEventListener('pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        if (frame.getAttribute('data-chroma-persist') === 'true') return;
        if (activeChromaSession && activeChromaSession.frame === frame) {
          disposeChromaSession();
        }
        setFrameLit(frame, false);
      }, { passive: true });

      frame.addEventListener('pointerdown', function (e) {
        var pt = relativeCoords(e);
        runChromaRipple(frame, img, pt[0], pt[1]);
      }, { passive: true });

      frame.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          runChromaRipple(frame, img, 0.5, 0.5);
        }
      });

      if (isTouchEnv && mobileObserver) {
        mobileObserver.observe(frame);
      } else if (prefersReduced) {
        setFrameLit(frame, true);
      }
    });

    return {
      destroy: function () {
        if (mobileObserver) mobileObserver.disconnect();
        disposeChromaSession();
      }
    };
  }

  /* ==========================================================================
     3. Pointer-Tracking Specular Spotlight Cards ([data-spotlight])
     ========================================================================== */
  function mountSpotlightCards(selector, root) {
    var sel = selector || '[data-spotlight]';
    var scope = root || document;
    var cards = scope.querySelectorAll(sel);
    if (!cards.length) return null;

    var rectsDirty = true;
    var pending = null;
    var rafId = 0;

    function markDirty() {
      rectsDirty = true;
    }

    window.addEventListener('scroll', markDirty, { passive: true });
    window.addEventListener('resize', markDirty, { passive: true });

    function flush() {
      rafId = 0;
      if (!pending) return;
      var item = pending;
      pending = null;
      var el = item.el;
      var rect = item.rect;
      if (!rect || !rect.width || !rect.height) return;
      var x = item.clientX - rect.left;
      var y = item.clientY - rect.top;
      var xp = Math.max(0, Math.min(100, (x / rect.width) * 100));
      var yp = Math.max(0, Math.min(100, (y / rect.height) * 100));
      el.style.setProperty('--mx', x.toFixed(1) + 'px');
      el.style.setProperty('--my', y.toFixed(1) + 'px');
      el.style.setProperty('--mx-pct', xp.toFixed(1) + '%');
      el.style.setProperty('--my-pct', yp.toFixed(1) + '%');
      el.style.setProperty('--spot-o', '1');
      el.classList.add('is-spotlight-active');
    }

    cards.forEach(function (card) {
      if (card.dataset.spotlightBound === '1') return;
      card.dataset.spotlightBound = '1';

      var cachedRect = null;
      var touchTimer = 0;

      card.addEventListener('pointerenter', function (e) {
        if (prefersReduced || e.pointerType === 'touch') return;
        cachedRect = card.getBoundingClientRect();
        rectsDirty = false;
        pending = { el: card, rect: cachedRect, clientX: e.clientX, clientY: e.clientY };
        if (!rafId) rafId = requestAnimationFrame(flush);
      }, { passive: true });

      card.addEventListener('pointermove', function (e) {
        if (prefersReduced || e.pointerType === 'touch') return;
        if (!cachedRect || rectsDirty) {
          cachedRect = card.getBoundingClientRect();
          rectsDirty = false;
        }
        pending = { el: card, rect: cachedRect, clientX: e.clientX, clientY: e.clientY };
        if (!rafId) rafId = requestAnimationFrame(flush);
      }, { passive: true });

      card.addEventListener('pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        if (pending && pending.el === card) pending = null;
        card.style.setProperty('--spot-o', '0');
        card.classList.remove('is-spotlight-active');
      }, { passive: true });

      card.addEventListener('pointerdown', function (e) {
        if (prefersReduced || e.pointerType !== 'touch') return;
        var rect = card.getBoundingClientRect();
        pending = { el: card, rect: rect, clientX: e.clientX, clientY: e.clientY };
        if (!rafId) rafId = requestAnimationFrame(flush);
        if (touchTimer) clearTimeout(touchTimer);
        touchTimer = setTimeout(function () {
          card.style.setProperty('--spot-o', '0');
          card.classList.remove('is-spotlight-active');
        }, 620);
      }, { passive: true });
    });

    return {
      refresh: markDirty
    };
  }

  /* ==========================================================================
     4. Scroll Choreography, Parallax, Digit Scramble, Wordmark & Colombo Clock
     ========================================================================== */
  function runDigitScramble(el) {
    if (el.dataset.scrambled === '1') return;
    el.dataset.scrambled = '1';
    var target = el.getAttribute('data-scramble') || el.textContent.trim();
    if (!target) return;
    if (prefersReduced) {
      el.textContent = target;
      return;
    }

    var digits = '0123456789';
    var start = performance.now();
    var duration = 520;

    function step(now) {
      var p = Math.min(1, (now - start) / duration);
      var out = '';
      for (var i = 0; i < target.length; i++) {
        var ch = target.charAt(i);
        var threshold = (i + 1) / target.length;
        if (ch < '0' || ch > '9' || p >= threshold) {
          out += ch;
        } else {
          out += digits.charAt(Math.floor(Math.random() * 10));
        }
      }
      el.textContent = out;
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = target;
      }
    }

    requestAnimationFrame(step);
  }

  function mountColomboClock(el) {
    var nodes = el
      ? [el]
      : Array.prototype.slice.call(
          document.querySelectorAll('#colomboClock, [data-colombo-clock]')
        );
    if (!nodes.length) return null;

    var formatter = null;
    try {
      formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Colombo',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
    } catch (_) {
      formatter = null;
    }

    function tick() {
      var text = formatter
        ? 'UTC+05:30 / Colombo, LK / ' + formatter.format(new Date())
        : 'UTC+05:30 / Colombo, LK';
      for (var i = 0; i < nodes.length; i++) {
        nodes[i].textContent = text;
      }
    }

    tick();
    var timer = setInterval(function () {
      if (!document.hidden) tick();
    }, 1000);

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) tick();
    }, { passive: true });

    return {
      stop: function () { clearInterval(timer); }
    };
  }

  function mountScrollChoreography(opts) {
    var scope = (opts && opts.root) || document;

    var revealNodes = Array.prototype.slice.call(scope.querySelectorAll('[data-reveal]'));
    var groupCounters = typeof WeakMap === 'function' ? new WeakMap() : null;
    var unrevealed = [];

    revealNodes.forEach(function (el) {
      if (el.classList.contains('is-revealed')) return;
      var explicit = el.getAttribute('data-reveal-delay');
      if (explicit !== null && explicit !== '') {
        var ms = parseInt(explicit, 10);
        if (!isNaN(ms) && ms > 0) {
          el.style.setProperty('--reveal-delay', ms + 'ms');
        }
      } else if (groupCounters && el.closest) {
        var group = el.closest('[data-reveal-group]');
        if (group) {
          var idx = groupCounters.get(group) || 0;
          groupCounters.set(group, idx + 1);
          var delay = Math.min(idx * 65, 320);
          if (delay > 0) el.style.setProperty('--reveal-delay', delay + 'ms');
        }
      }

      var rect = el.getBoundingClientRect();
      if (prefersReduced || rect.top < (window.innerHeight || 900) * 0.98) {
        el.classList.add('is-revealed');
      } else {
        unrevealed.push(el);
      }
    });

    var revealIO = null;
    if (unrevealed.length && 'IntersectionObserver' in window) {
      revealIO = new IntersectionObserver(
        function (entries) {
          for (var i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting) {
              entries[i].target.classList.add('is-revealed');
              revealIO.unobserve(entries[i].target);
            }
          }
        },
        { threshold: 0.01, rootMargin: '0px 0px -3% 0px' }
      );
      for (var r = 0; r < unrevealed.length; r++) {
        revealIO.observe(unrevealed[r]);
      }
    } else {
      for (var f = 0; f < unrevealed.length; f++) {
        unrevealed[f].classList.add('is-revealed');
      }
    }

    var scrambleNodes = Array.prototype.slice.call(scope.querySelectorAll('[data-scramble]'));
    if (scrambleNodes.length) {
      if (prefersReduced || !('IntersectionObserver' in window)) {
        scrambleNodes.forEach(runDigitScramble);
      } else {
        var scrambleIO = new IntersectionObserver(
          function (entries) {
            for (var i = 0; i < entries.length; i++) {
              if (entries[i].isIntersecting) {
                runDigitScramble(entries[i].target);
                scrambleIO.unobserve(entries[i].target);
              }
            }
          },
          { threshold: 0.25 }
        );
        scrambleNodes.forEach(function (n) { scrambleIO.observe(n); });
      }
    }

    var parallaxNodes = Array.prototype.slice.call(scope.querySelectorAll('[data-parallax]'));
    var wordmarkNodes = Array.prototype.slice.call(
      scope.querySelectorAll('#scrollWordmark, [data-scroll-wordmark]')
    );
    var navProgressEl = document.getElementById('navProgress');
    var scrollRaf = 0;

    function updateScrollFX() {
      scrollRaf = 0;
      var vh = window.innerHeight || 900;
      var scrollTop = window.scrollY || window.pageYOffset || 0;
      var docH = Math.max(1, document.documentElement.scrollHeight - vh);
      var navRatio = Math.max(0, Math.min(1, scrollTop / docH));

      /* Batch all layout reads before DOM style writes */
      var toReveal = [];
      for (var i = unrevealed.length - 1; i >= 0; i--) {
        var node = unrevealed[i];
        if (node.classList.contains('is-revealed')) {
          unrevealed.splice(i, 1);
          continue;
        }
        if (node.getBoundingClientRect().top < vh * 0.98) {
          toReveal.push({ node: node, index: i });
        }
      }

      var parallaxUpdates = [];
      if (!prefersReduced) {
        for (var p = 0; p < parallaxNodes.length; p++) {
          var pel = parallaxNodes[p];
          var prect = pel.getBoundingClientRect();
          if (prect.bottom < -120 || prect.top > vh + 120) continue;
          var rawAmp = parseFloat(pel.getAttribute('data-parallax'));
          var amp = isNaN(rawAmp) ? 14 : Math.max(-24, Math.min(24, rawAmp));
          var norm = Math.max(-1, Math.min(1, ((prect.top + prect.height * 0.5) / vh - 0.5) * 2));
          parallaxUpdates.push({ el: pel, yStr: Math.max(-24, Math.min(24, norm * amp)).toFixed(2) + 'px' });
        }
      }

      var wordmarkUpdates = [];
      var nearBottom = scrollTop >= docH - 220;
      for (var w = 0; w < wordmarkNodes.length; w++) {
        var wel = wordmarkNodes[w];
        if (prefersReduced || nearBottom) {
          wordmarkUpdates.push({ el: wel, prog: 1 });
        } else {
          var wrect = wel.getBoundingClientRect();
          var prog = Math.max(0.24, Math.min(1, (vh - wrect.top + 80) / (vh * 0.28 + wrect.height)));
          wordmarkUpdates.push({ el: wel, prog: prog });
        }
      }

      /* Apply batched style writes */
      if (navProgressEl) {
        navProgressEl.style.setProperty('--scroll-progress', navRatio.toFixed(4));
      }
      for (var r = 0; r < toReveal.length; r++) {
        var item = toReveal[r];
        item.node.classList.add('is-revealed');
        if (revealIO) revealIO.unobserve(item.node);
        unrevealed.splice(item.index, 1);
      }
      for (var pu = 0; pu < parallaxUpdates.length; pu++) {
        var pItem = parallaxUpdates[pu];
        pItem.el.style.setProperty('--parallax-y', pItem.yStr);
        if ('translate' in pItem.el.style) pItem.el.style.translate = '0px ' + pItem.yStr;
      }
      for (var wu = 0; wu < wordmarkUpdates.length; wu++) {
        var wItem = wordmarkUpdates[wu];
        wItem.el.style.setProperty('--scroll-p', wItem.prog.toFixed(3));
      }
    }

    function scheduleScrollUpdate() {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScrollFX);
    }

    if (parallaxNodes.length || wordmarkNodes.length || unrevealed.length || navProgressEl) {
      window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
      window.addEventListener('resize', scheduleScrollUpdate, { passive: true });
      updateScrollFX();
    }

    var clockHandle = mountColomboClock(opts && opts.clockEl ? opts.clockEl : null);

    return {
      update: updateScrollFX,
      clock: clockHandle
    };
  }

  function boot(opts) {
    var options = opts || {};
    var hero = mountVolumetricHero(options.heroCanvas, options.heroContainer, options.heroOpts);
    var chroma = mountChromaArtFrames(options.root);
    var spotlight = mountSpotlightCards(options.spotlightSelector, options.root);
    var scroll = mountScrollChoreography(options);
    return {
      hero: hero,
      chroma: chroma,
      spotlight: spotlight,
      scroll: scroll
    };
  }

  window.__studioFX = {
    mountVolumetricHero: mountVolumetricHero,
    mountChromaArtFrames: mountChromaArtFrames,
    mountSpotlightCards: mountSpotlightCards,
    mountScrollChoreography: mountScrollChoreography,
    mountColomboClock: mountColomboClock,
    boot: boot
  };
})();
