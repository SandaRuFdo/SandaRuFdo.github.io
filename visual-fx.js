(function () {
  'use strict';

  var prefersReduced = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  var HERO_DEFAULTS = {
    variant: 'executive',
    focusX: 0.68,
    focusY: 0.60,
    beamAngle: -0.48,
    emberBoost: 0.92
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
     1. Volumetric Darkroom Hero Engine (WebGL2 #version 300 es + Canvas 2D)
     Liquid-obsidian studio light beams, smoked-glass caustics, restrained
     #E84A1B vermilion filament + brushed-titanium edge glow, parallax &
     multi-shockwave ripples on desktop clicks & mobile pointerdown taps.
     ========================================================================== */
  var VOLUMETRIC_HERO_FS =
    '#version 300 es\n' +
    'precision highp float;\n' +
    '\n' +
    'uniform vec2  uRes;\n' +
    'uniform float uTime;\n' +
    'uniform vec3  uMouse;\n' +
    'uniform vec4  uShocks[3];\n' +
    'uniform float uIntro;\n' +
    'uniform vec2  uFocus;\n' +
    'uniform float uBeamAngle;\n' +
    'uniform float uEmber;\n' +
    '\n' +
    'out vec4 outColor;\n' +
    '\n' +
    'float hash21(vec2 p) {\n' +
    '  p = fract(p * vec2(123.34, 456.21));\n' +
    '  p += dot(p, p + 45.32);\n' +
    '  return fract(p.x * p.y);\n' +
    '}\n' +
    '\n' +
    'float vnoise(vec2 p) {\n' +
    '  vec2 i = floor(p);\n' +
    '  vec2 f = fract(p);\n' +
    '  vec2 u = f * f * (3.0 - 2.0 * f);\n' +
    '  float a = hash21(i);\n' +
    '  float b = hash21(i + vec2(1.0, 0.0));\n' +
    '  float c = hash21(i + vec2(0.0, 1.0));\n' +
    '  float d = hash21(i + vec2(1.0, 1.0));\n' +
    '  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);\n' +
    '}\n' +
    '\n' +
    'float fbm(vec2 p) {\n' +
    '  float v = 0.0;\n' +
    '  float amp = 0.5;\n' +
    '  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);\n' +
    '  for (int i = 0; i < 3; i++) {\n' +
    '    v += amp * vnoise(p);\n' +
    '    p = rot * p * 2.02 + vec2(13.7, 29.1);\n' +
    '    amp *= 0.5;\n' +
    '  }\n' +
    '  return v;\n' +
    '}\n' +
    '\n' +
    'void main() {\n' +
    '  vec2 uv = gl_FragCoord.xy / max(uRes, vec2(1.0));\n' +
    '  float aspect = uRes.x / max(uRes.y, 1.0);\n' +
    '  vec2 asp = vec2(aspect, 1.0);\n' +
    '  float isPortrait = smoothstep(0.95, 0.70, aspect);\n' +
    '\n' +
    '  float t = uTime;\n' +
    '  vec2 mouseOffset = (uMouse.xy - vec2(0.5)) * uMouse.z;\n' +
    '  vec2 focus = mix(uFocus, vec2(0.56, 0.68), isPortrait) + mouseOffset * vec2(0.11, 0.08);\n' +
    '\n' +
    '  // Radial smoked-glass shockwaves on click / tap (razor-crisp optical wavefront)\n' +
    '  vec2 shockWarp = vec2(0.0);\n' +
    '  float shockTitanium = 0.0;\n' +
    '  float shockVermilion = 0.0;\n' +
    '  for (int i = 0; i < 3; i++) {\n' +
    '    vec4 sh = uShocks[i];\n' +
    '    if (sh.z >= 0.0) {\n' +
    '      float age = sh.z;\n' +
    '      float life = clamp(1.0 - age / 1.55, 0.0, 1.0);\n' +
    '      float easeLife = life * life;\n' +
    '      vec2 d = (uv - sh.xy) * asp;\n' +
    '      float r = length(d);\n' +
    '      vec2 dir = r > 1e-4 ? d / r : vec2(0.0);\n' +
    '      float front = age * 0.82;\n' +
    '      float crest = exp(-pow((r - front) * 74.0, 2.0)) * easeLife * sh.w;\n' +
    '      float trail = exp(-pow((r - (front - 0.016)) * 64.0, 2.0)) * easeLife * sh.w;\n' +
    '      float wake  = exp(-pow((r - (front - 0.044)) * 34.0, 2.0)) * easeLife * 0.22 * sh.w;\n' +
    '      shockWarp += dir * (crest - trail * 0.5) * 0.016;\n' +
    '      shockTitanium += crest * 0.42 + wake * 0.16;\n' +
    '      shockVermilion += trail * 0.40;\n' +
    '    }\n' +
    '  }\n' +
    '\n' +
    '  vec2 wuv = uv + shockWarp;\n' +
    '  vec2 centered = (wuv - focus) * asp;\n' +
    '\n' +
    '  // Diagonal architectural studio light beams (sleek, deep obsidian chiaroscuro)\n' +
    '  float ang = uBeamAngle + mouseOffset.x * 0.065;\n' +
    '  float ca = cos(ang);\n' +
    '  float sa = sin(ang);\n' +
    '  vec2 bCoord = mat2(ca, -sa, sa, ca) * centered;\n' +
    '\n' +
    '  float silkA = fbm(vec2(bCoord.x * 2.5 + t * 0.048, bCoord.y * 0.65 - t * 0.025));\n' +
    '  float silkB = fbm(vec2(bCoord.x * 4.4 - t * 0.036, bCoord.y * 1.15 + silkA * 0.65 + t * 0.022));\n' +
    '\n' +
    '  float beamKey  = exp(-pow((bCoord.x - 0.02 + (silkA - 0.5) * 0.16) * 3.45, 2.0));\n' +
    '  float beamRim  = exp(-pow((bCoord.x + 0.34 + (silkB - 0.5) * 0.12) * 6.20, 2.0)) * 0.54;\n' +
    '  float beamSlit = exp(-pow((bCoord.x - 0.19 + (silkA - 0.5) * 0.06) * 16.5, 2.0)) * 0.40;\n' +
    '  float axialFade = smoothstep(-1.15, 0.14, bCoord.y) * smoothstep(1.32, -0.08, bCoord.y);\n' +
    '  float volumetric = (beamKey * (0.64 + 0.46 * silkB) + beamRim * (0.58 + 0.52 * silkA) + beamSlit) * axialFade;\n' +
    '\n' +
    '  // Refractive smoked dark-glass caustic ribbons (jewel-sharp optical ridges)\n' +
    '  vec2 cUv = centered * 2.45;\n' +
    '  vec2 q = vec2(\n' +
    '    fbm(cUv + vec2(t * 0.040, -t * 0.028)),\n' +
    '    fbm(cUv + vec2(4.2 - t * 0.032, 1.8 + t * 0.035))\n' +
    '  );\n' +
    '  float ribbon = fbm(cUv + 1.55 * q + vec2(t * 0.022, t * 0.015));\n' +
    '  float causticRidge = pow(clamp(1.0 - abs(ribbon * 2.0 - 1.0), 0.0, 1.0), 5.2);\n' +
    '  float causticSoft  = smoothstep(0.38, 0.88, ribbon);\n' +
    '  float focusWindow  = exp(-dot(centered * vec2(0.92, 1.08), centered * vec2(0.92, 1.08)) * 1.65);\n' +
    '  float caustics = (causticRidge * 0.54 + causticSoft * 0.14) * focusWindow;\n' +
    '\n' +
    '  // Subtle brushed-titanium top architectural rim glow\n' +
    '  float upperGlow = exp(-pow((uv.y - 0.94) * 4.2, 2.0)) * smoothstep(0.18, 0.84, uv.x) * 0.18;\n' +
    '\n' +
    '  // Ultra-restrained surgical vermilion (#E84A1B) internal optical filament\n' +
    '  vec2 emberDelta = (wuv - (focus + vec2(0.05, -0.06))) * asp;\n' +
    '  float emberHalo = exp(-dot(emberDelta, emberDelta) * 6.8);\n' +
    '  float emberFilament = pow(clamp(1.0 - abs((ribbon + silkB * 0.45) - 0.78) * 4.4, 0.0, 1.0), 4.8) * emberHalo;\n' +
    '\n' +
    '  // Fluid mouse specular sheen\n' +
    '  vec2 mDelta = (wuv - uMouse.xy) * asp;\n' +
    '  float mouseSheen = exp(-dot(mDelta, mDelta) * 8.5) * uMouse.z * 0.11;\n' +
    '\n' +
    '  // Keep left typography column deep #050709 obsidian & crystal clear\n' +
    '  float leftProtect = mix(\n' +
    '    smoothstep(0.14, 0.60, uv.x),\n' +
    '    smoothstep(0.06, 0.52, 1.0 - uv.y * 0.52),\n' +
    '    isPortrait\n' +
    '  );\n' +
    '  float typoCalm = mix(0.14, 1.0, leftProtect);\n' +
    '  float bottomMelt = smoothstep(0.0, 0.18, uv.y);\n' +
    '  float edgeVignette = smoothstep(1.36, 0.18, length((uv - vec2(0.58, 0.52)) * vec2(1.06, 1.16)));\n' +
    '\n' +
    '  vec3 slateMist = vec3(0.092, 0.124, 0.172);\n' +
    '  vec3 titanium  = vec3(0.755, 0.812, 0.888);\n' +
    '  vec3 vermilion = vec3(0.910, 0.255, 0.082);\n' +
    '\n' +
    '  vec3 light = vec3(0.0);\n' +
    '  light += slateMist * (volumetric * 0.44 + caustics * 0.42 + upperGlow * 0.36);\n' +
    '  light += titanium  * (volumetric * 0.135 + caustics * 0.14 + upperGlow * 0.17 + mouseSheen * 0.45);\n' +
    '  light += vermilion * (emberHalo * 0.06 + emberFilament * 0.28 + causticRidge * emberHalo * 0.16) * uEmber;\n' +
    '\n' +
    '  light *= typoCalm * edgeVignette;\n' +
    '\n' +
    '  // Razor-crisp optical shockwaves cut cleanly across the darkroom glass\n' +
    '  light += titanium  * shockTitanium  * 0.36;\n' +
    '  light += vermilion * shockVermilion * 0.42;\n' +
    '\n' +
    '  light *= bottomMelt * uIntro;\n' +
    '\n' +
    '  // Anti-banding dither in lit regions\n' +
    '  float peak = max(light.r, max(light.g, light.b));\n' +
    '  float dither = peak > 0.003 ? (hash21(gl_FragCoord.xy + fract(t * 17.3)) - 0.5) / 255.0 : 0.0;\n' +
    '  light = max(vec3(0.0), light + dither);\n' +
    '  float alpha = clamp(max(light.r, max(light.g, light.b)) * 1.55, 0.0, 0.92);\n' +
    '  vec3 premul = min(light, vec3(alpha));\n' +
    '  outColor = vec4(premul, alpha);\n' +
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
      focusX: opts && typeof opts.focusX === 'number' ? opts.focusX : HERO_DEFAULTS.focusX,
      focusY: opts && typeof opts.focusY === 'number' ? opts.focusY : HERO_DEFAULTS.focusY,
      beamAngle: opts && typeof opts.beamAngle === 'number' ? opts.beamAngle : HERO_DEFAULTS.beamAngle,
      emberBoost: opts && typeof opts.emberBoost === 'number' ? opts.emberBoost : HERO_DEFAULTS.emberBoost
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

    var pointer = {
      x: cfg.focusX,
      y: cfg.focusY,
      tx: cfg.focusX,
      ty: cfg.focusY,
      strength: 0,
      targetStrength: 0
    };

    // Ring buffer of 3 simultaneous radial shockwaves
    var shocks = [
      { x: 0.5, y: 0.5, start: -1, power: 0 },
      { x: 0.5, y: 0.5, start: -1, power: 0 },
      { x: 0.5, y: 0.5, start: -1, power: 0 }
    ];
    var shockIdx = 0;
    var shockUniformData = new Float32Array(12);

    // Attempt WebGL2 first; fall back cleanly to volumetric Canvas 2D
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
      program = createProgram(gl, FULLSCREEN_VS, VOLUMETRIC_HERO_FS);
      quad = program ? createFullscreenQuad(gl) : null;
      if (program && quad) {
        engine = 'webgl2';
        uniforms = {
          uRes: gl.getUniformLocation(program, 'uRes'),
          uTime: gl.getUniformLocation(program, 'uTime'),
          uMouse: gl.getUniformLocation(program, 'uMouse'),
          uShocks: gl.getUniformLocation(program, 'uShocks[0]'),
          uIntro: gl.getUniformLocation(program, 'uIntro'),
          uFocus: gl.getUniformLocation(program, 'uFocus'),
          uBeamAngle: gl.getUniformLocation(program, 'uBeamAngle'),
          uEmber: gl.getUniformLocation(program, 'uEmber')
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

    function triggerShock(nx, ny, power) {
      if (prefersReduced || destroyed) return;
      var slot = shocks[shockIdx];
      shockIdx = (shockIdx + 1) % shocks.length;
      slot.x = Math.max(0, Math.min(1, nx));
      slot.y = Math.max(0, Math.min(1, ny));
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
      if (prefersReduced) {
        renderFrame(performance.now(), true);
      }
    }

    function renderWebGL2(now, isStatic) {
      if (!gl || gl.isContextLost()) return;
      var elapsed = isStatic ? 2.4 : (now - t0) * 0.001;
      var intro = isStatic ? 1.0 : Math.min(1.0, 0.78 + 0.22 * (1 - Math.pow(1 - Math.min(1, elapsed / 0.85), 3)));

      for (var i = 0; i < shocks.length; i++) {
        var s = shocks[i];
        var base = i * 4;
        if (!isStatic && s.start >= 0) {
          var age = (now - s.start) * 0.001;
          if (age > 1.75) {
            s.start = -1;
            shockUniformData[base + 2] = -1.0;
            shockUniformData[base + 3] = 0.0;
          } else {
            shockUniformData[base] = s.x;
            shockUniformData[base + 1] = 1.0 - s.y; // GL bottom-up
            shockUniformData[base + 2] = age;
            shockUniformData[base + 3] = s.power;
          }
        } else {
          shockUniformData[base] = 0.5;
          shockUniformData[base + 1] = 0.5;
          shockUniformData[base + 2] = -1.0;
          shockUniformData[base + 3] = 0.0;
        }
      }

      gl.viewport(0, 0, targetCanvas.width, targetCanvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(quad.vao);

      gl.uniform2f(uniforms.uRes, targetCanvas.width, targetCanvas.height);
      gl.uniform1f(uniforms.uTime, elapsed);
      gl.uniform3f(uniforms.uMouse, pointer.x, 1.0 - pointer.y, isStatic ? 0.0 : pointer.strength);
      gl.uniform4fv(uniforms.uShocks, shockUniformData);
      gl.uniform1f(uniforms.uIntro, intro);
      gl.uniform2f(uniforms.uFocus, cfg.focusX, cfg.focusY);
      gl.uniform1f(uniforms.uBeamAngle, cfg.beamAngle);
      gl.uniform1f(uniforms.uEmber, cfg.emberBoost);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    }

    function renderCanvas2D(now, isStatic) {
      if (!ctx2d) return;
      var elapsed = isStatic ? 1.8 : (now - t0) * 0.00045;
      ctx2d.clearRect(0, 0, width, height);

      var fx = width * (cfg.focusX + (isStatic ? 0 : Math.sin(elapsed) * 0.03 + (pointer.x - 0.5) * 0.09 * pointer.strength));
      var fy = height * (1 - cfg.focusY + (isStatic ? 0 : Math.cos(elapsed * 0.8) * 0.025 + (pointer.y - 0.5) * 0.06 * pointer.strength));

      // Diagonal darkroom architectural light shafts (no cheap dots)
      ctx2d.save();
      ctx2d.translate(fx, fy);
      ctx2d.rotate(cfg.beamAngle);
      var shaftW = Math.max(width, height) * 0.42;
      var shaftH = Math.max(width, height) * 1.45;
      var shaftGrad = ctx2d.createLinearGradient(-shaftW, 0, shaftW, 0);
      shaftGrad.addColorStop(0, 'rgba(5, 7, 9, 0)');
      shaftGrad.addColorStop(0.32, 'rgba(130, 152, 180, 0.055)');
      shaftGrad.addColorStop(0.50, 'rgba(202, 214, 230, 0.13)');
      shaftGrad.addColorStop(0.68, 'rgba(130, 152, 180, 0.045)');
      shaftGrad.addColorStop(1, 'rgba(5, 7, 9, 0)');
      ctx2d.fillStyle = shaftGrad;
      ctx2d.fillRect(-shaftW, -shaftH * 0.5, shaftW * 2, shaftH);
      ctx2d.restore();

      // Focal dark-glass titanium caustic bloom + restrained vermilion filament
      var radius = Math.max(width, height) * 0.48;
      var coolGrad = ctx2d.createRadialGradient(fx, fy, 0, fx, fy, radius);
      coolGrad.addColorStop(0, 'rgba(186, 200, 218, 0.145)');
      coolGrad.addColorStop(0.45, 'rgba(66, 86, 112, 0.075)');
      coolGrad.addColorStop(1, 'rgba(5, 7, 9, 0)');
      ctx2d.fillStyle = coolGrad;
      ctx2d.fillRect(0, 0, width, height);

      var emberGrad = ctx2d.createRadialGradient(
        fx + width * 0.05,
        fy + height * 0.05,
        0,
        fx + width * 0.05,
        fy + height * 0.05,
        radius * 0.56
      );
      emberGrad.addColorStop(0, 'rgba(232, 74, 27, ' + (0.13 * cfg.emberBoost).toFixed(3) + ')');
      emberGrad.addColorStop(0.5, 'rgba(232, 74, 27, 0.032)');
      emberGrad.addColorStop(1, 'rgba(5, 7, 9, 0)');
      ctx2d.fillStyle = emberGrad;
      ctx2d.fillRect(0, 0, width, height);

      // Tactile shockwave rings
      if (!isStatic) {
        for (var i = 0; i < shocks.length; i++) {
          var s = shocks[i];
          if (s.start < 0) continue;
          var age = (now - s.start) * 0.001;
          if (age > 1.65) {
            s.start = -1;
            continue;
          }
          var life = 1 - age / 1.65;
          var ease = life * life;
          var r = age * Math.max(width, height) * 0.58;
          var sx = s.x * width;
          var sy = s.y * height;

          ctx2d.beginPath();
          ctx2d.arc(sx, sy, Math.max(2, r), 0, Math.PI * 2);
          ctx2d.strokeStyle = 'rgba(205, 216, 232, ' + (ease * 0.42 * s.power).toFixed(3) + ')';
          ctx2d.lineWidth = 1.4;
          ctx2d.stroke();

          if (r > 12) {
            ctx2d.beginPath();
            ctx2d.arc(sx, sy, r - 8, 0, Math.PI * 2);
            ctx2d.strokeStyle = 'rgba(232, 74, 27, ' + (ease * 0.36 * s.power).toFixed(3) + ')';
            ctx2d.lineWidth = 1.1;
            ctx2d.stroke();
          }
        }
      }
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

      pointer.x += (pointer.tx - pointer.x) * 0.055;
      pointer.y += (pointer.ty - pointer.y) * 0.055;
      pointer.strength += (pointer.targetStrength - pointer.strength) * 0.05;

      renderFrame(now, false);
      rafId = requestAnimationFrame(loop);
    }

    function ensureRunning() {
      if (!destroyed && active && visible && !prefersReduced && !rafId) {
        rafId = requestAnimationFrame(loop);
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
      triggerShock(nx, ny, e.pointerType === 'touch' ? 1.05 : 0.92);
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
      program = createProgram(gl, FULLSCREEN_VS, VOLUMETRIC_HERO_FS);
      quad = program ? createFullscreenQuad(gl) : null;
      if (program && quad) {
        uniforms = {
          uRes: gl.getUniformLocation(program, 'uRes'),
          uTime: gl.getUniformLocation(program, 'uTime'),
          uMouse: gl.getUniformLocation(program, 'uMouse'),
          uShocks: gl.getUniformLocation(program, 'uShocks[0]'),
          uIntro: gl.getUniformLocation(program, 'uIntro'),
          uFocus: gl.getUniformLocation(program, 'uFocus'),
          uBeamAngle: gl.getUniformLocation(program, 'uBeamAngle'),
          uEmber: gl.getUniformLocation(program, 'uEmber')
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
      // Render immediate first frame so fast captures always see full darkroom depth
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
     2. Interactive Monochrome -> Studio-Chroma WebGL2 Ripple Reveal Frames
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
    '  float ring = exp(-pow((r - front) * 14.0, 2.0)) * 0.026 * decay;\n' +
    '  float micro = sin(r * 36.0 - uTime * 7.2) * 0.0026 * exp(-r * 3.0) * sin(uProg * 3.14159265);\n' +
    '  vec2 displaced = clamp(uv - (dirTD * (ring + micro) / asp) * s, vec2(0.001), vec2(0.999));\n' +
    '\n' +
    '  // Subtle optical chromatic dispersion right along the wavefront\n' +
    '  vec2 caShift = dirTD * (ring * 0.42) / asp * s;\n' +
    '  float cr = texture(uTex, clamp(displaced + caShift, vec2(0.001), vec2(0.999))).r;\n' +
    '  float cg = texture(uTex, displaced).g;\n' +
    '  float cb = texture(uTex, clamp(displaced - caShift, vec2(0.001), vec2(0.999))).b;\n' +
    '  vec3 chroma = vec3(cr, cg, cb);\n' +
    '\n' +
    '  // Silver-obsidian darkroom print matching resting CSS monochrome filter\n' +
    '  float luma = dot(chroma, vec3(0.299, 0.587, 0.114));\n' +
    '  vec3 mono = mix(vec3(luma), chroma, 0.12) * vec3(0.91, 0.93, 0.96);\n' +
    '  mono = (mono - 0.5) * 1.06 + 0.5;\n' +
    '  mono *= 0.90;\n' +
    '\n' +
    '  float inside = smoothstep(front + 0.04, front - 0.18, r);\n' +
    '  vec3 col = mix(mono, chroma, inside);\n' +
    '\n' +
    '  // Brushed-titanium specular crest + surgical vermilion (#E84A1B) rim glint\n' +
    '  float crest = exp(-pow((r - front) * 24.0, 2.0)) * 0.24 * decay;\n' +
    '  float glint = exp(-pow((r - (front - 0.024)) * 28.0, 2.0)) * 0.28 * decay;\n' +
    '  col += vec3(0.84, 0.88, 0.94) * crest;\n' +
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

    // Enforce <= 1 active chroma WebGL2 context globally
    disposeChromaSession();

    var imgRect = img.getBoundingClientRect();
    if (imgRect.width < 8 || imgRect.height < 8) {
      setFrameLit(frame, true);
      return;
    }

    var canvas = document.createElement('canvas');
    canvas.className = 'chroma-fx-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.position = 'absolute';
    canvas.style.left = img.offsetLeft + 'px';
    canvas.style.top = img.offsetTop + 'px';
    canvas.style.width = imgRect.width + 'px';
    canvas.style.height = imgRect.height + 'px';
    canvas.style.pointerEvents = 'none';
    canvas.style.display = 'block';
    canvas.style.zIndex = '1';
    canvas.style.transition = 'opacity 140ms ease';
    canvas.style.opacity = '1';
    if (window.getComputedStyle) {
      var imgRadius = window.getComputedStyle(img).borderRadius;
      if (imgRadius && imgRadius !== '0px') {
        canvas.style.borderRadius = imgRadius;
      }
    }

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
      // Cross-origin or tainted image fallback -> clean CSS chroma reveal
      gl.deleteTexture(texture);
      gl.deleteBuffer(quad.vbo);
      gl.deleteVertexArray(quad.vao);
      gl.deleteProgram(program);
      var loseTainted = gl.getExtension('WEBGL_lose_context');
      if (loseTainted) loseTainted.loseContext();
      setFrameLit(frame, true);
      return;
    }

    // Place directly after img so glass overlays & badges remain above the shader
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
    var oy = Math.max(0, Math.min(1, 1 - originY)); // GL bottom-up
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
      // Cubic ease-out wavefront expansion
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

      // Reveal underlying CSS chroma seamlessly before disposing canvas
      if (linear >= 0.72) {
        setFrameLit(frame, true);
      }

      if (linear < 1) {
        session.rafId = requestAnimationFrame(tick);
      } else {
        setFrameLit(frame, true);
        canvas.style.opacity = '0';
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
              runChromaRipple(el, img, 0.5, 0.48);
            } else {
              (function (targetFrame, targetImg) {
                targetImg.addEventListener(
                  'load',
                  function () {
                    runChromaRipple(targetFrame, targetImg, 0.5, 0.48);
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
     Throttled single rAF pass, cached rects (zero forced layout per move),
     brief mobile tap sheen, strict reduced-motion respect.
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
        ? 'UTC+05:30 · COLOMBO, LK · ' + formatter.format(new Date())
        : 'UTC+05:30 · COLOMBO, LK';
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

    // 4a. Staggered reveal choreography ([data-reveal])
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

    // 4b. Kinetic metric digit scramble ([data-scramble])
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

    // 4c. Subtle GPU-only vertical parallax ([data-parallax], clamped <= 24px)
    //     + Scroll-lit footer wordmark (#scrollWordmark / [data-scroll-wordmark])
    //     + Razor-thin 1px navbar scroll-progress beam (#navProgress)
    var parallaxNodes = Array.prototype.slice.call(scope.querySelectorAll('[data-parallax]'));
    var wordmarkNodes = Array.prototype.slice.call(
      scope.querySelectorAll('#scrollWordmark, [data-scroll-wordmark]')
    );
    var navProgressEl = document.getElementById('navProgress');
    var scrollRaf = 0;

    function updateScrollFX() {
      scrollRaf = 0;
      var vh = window.innerHeight || 900;

      if (navProgressEl) {
        var scrollTop = window.scrollY || window.pageYOffset || 0;
        var docH = Math.max(1, document.documentElement.scrollHeight - vh);
        var ratio = Math.max(0, Math.min(1, scrollTop / docH));
        navProgressEl.style.setProperty('--scroll-progress', ratio.toFixed(4));
      }

      // Safety sweep: ensure no reveal node scrolled past/into viewport stays hidden
      for (var i = unrevealed.length - 1; i >= 0; i--) {
        var node = unrevealed[i];
        if (node.classList.contains('is-revealed')) {
          unrevealed.splice(i, 1);
          continue;
        }
        var nr = node.getBoundingClientRect();
        if (nr.top < vh * 0.98) {
          node.classList.add('is-revealed');
          if (revealIO) revealIO.unobserve(node);
          unrevealed.splice(i, 1);
        }
      }

      if (!prefersReduced) {
        for (var p = 0; p < parallaxNodes.length; p++) {
          var pel = parallaxNodes[p];
          var prect = pel.getBoundingClientRect();
          if (prect.bottom < -120 || prect.top > vh + 120) continue;
          var rawAmp = parseFloat(pel.getAttribute('data-parallax'));
          var amp = isNaN(rawAmp) ? 14 : Math.max(-24, Math.min(24, rawAmp));
          var norm = ((prect.top + prect.height * 0.5) / vh - 0.5) * 2;
          norm = Math.max(-1, Math.min(1, norm));
          var y = Math.max(-24, Math.min(24, norm * amp));
          var yStr = y.toFixed(2) + 'px';
          pel.style.setProperty('--parallax-y', yStr);
          if ('translate' in pel.style) {
            pel.style.translate = '0px ' + yStr;
          }
        }
      }

      for (var w = 0; w < wordmarkNodes.length; w++) {
        var wel = wordmarkNodes[w];
        if (prefersReduced) {
          wel.style.setProperty('--fill-pos', '0%');
          wel.style.setProperty('--scroll-p', '1');
          continue;
        }
        var wrect = wel.getBoundingClientRect();
        var prog = Math.max(0, Math.min(1, (vh - wrect.top) / (vh * 0.85 + wrect.height)));
        wel.style.setProperty('--fill-pos', (100 - prog * 100).toFixed(1) + '%');
        wel.style.setProperty('--scroll-p', prog.toFixed(3));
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

    // 4d. Live Colombo UTC+05:30 telemetry clock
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
