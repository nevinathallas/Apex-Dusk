// Ultra graphics, the land: road and run-off, kerbs, barriers, hills, forest and grass, built from the game's own track data
(window.ApexUltraParts = window.ApexUltraParts || []).push(function (UL) {
  'use strict';
  var T = window.THREE, api, U, noise, tiles = null, tilesN = null, G = null, g = null, sm = function (a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  UL.world = function () { api = UL.api(); U = UL.U(); noise = U.uCloud.value; noise.anisotropy = UL.aniso(8); noise.needsUpdate = true; tiles = UL.texArray(['asphalt_a', 'gravel_a', 'grass_a', 'forest_a'], 1024); tilesN = UL.texArray(['asphalt_n', 'gravel_n', 'grass_n', 'forest_n'], 1024); if (UL.lite) NEAR = 26; else if (UL.touch) NEAR = 40; else if (UL.weak) NEAR = 42; makeForestMats(); };

  // ---------------------------------------------------------------- one material for all ground: it decides what lies where from the distance to the road
  var GROUND_V = 'attribute vec4 aA, aB; attribute vec2 aD; varying vec4 vA, vB; varying vec2 vDd; varying vec3 vP;\n';
  var GROUND_F = 'precision mediump sampler2DArray; uniform sampler2D nz; uniform sampler2DArray tA, tN; uniform float uWet; varying vec4 vA, vB; varying vec2 vDd; varying vec3 vP; float gR, gVd; vec3 gN; float gMir = 0.0; float gAO;\n' +
    'vec2 gX, gY; vec4 tl(sampler2DArray t, float L, vec2 p, float S, float k) {\n#ifdef LITE\n return textureGrad(t, vec3(p / S, L), gX / S, gY / S);\n#endif\n if (k <= 0.001) return textureGrad(t, vec3(p / S, L), gX / S, gY / S);\n vec2 q = mat2(0.788, 0.616, -0.616, 0.788) * p;\n if (k >= 0.999) return textureGrad(t, vec3(q / (S * 1.27) + 0.37, L), gX / (S * 1.27), gY / (S * 1.27));\n vec4 a = textureGrad(t, vec3(p / S, L), gX / S, gY / S), b = textureGrad(t, vec3(q / (S * 1.27) + 0.37, L), gX / (S * 1.27), gY / (S * 1.27)); return mix(a, b, k); }\n' +
    'float ln(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }\n';
  var GROUND_M = 'vec2 p = vP.xz; gX = dFdx(p); gY = dFdy(p); vec4 n1 = texture2D(nz, p * 0.0041), n2 = texture2D(nz, p * 0.027), n3 = texture2D(nz, p * 0.21); float vd = length(cameraPosition - vP); gVd = vd; float mixk = smoothstep(0.38, 0.62, n2.g) * (1.0 - smoothstep(TL_NEAR, TL_FAR, vd));\n' +
    'float wA = 0.0, wV = 0.0, wG = 0.0, wF = 0.0, wR = 0.0; vec3 col = vec3(0.0); vec2 tilt = vec2(0.0); gR = 0.0; gAO = 1.0; float ao = 0.0;\n' +
    '#ifdef LAND\n float fo = vA.x; float f2 = smoothstep(0.35, 0.65, fo + (n2.g - 0.5) * 0.9 + (n3.g - 0.5) * 0.4); wF = f2; wG = 1.0 - f2; float sd = 1.0, e = 50.0, d = 50.0, lt = 0.0;\n' +
    '#else\n float l = abs(vA.x), e = l - vA.z, d = e - 1.2, lt = vA.x, bn = (n2.b - 0.5) * 0.9 + (n3.g - 0.5) * 0.8; float as = vB.x, ro = vB.y;\n' +
    '  float off = smoothstep(-0.05, 0.14, d + bn * 0.45); float run = as > 0.25 ? 1.0 - smoothstep(as - 0.2, as + 0.2, d + bn * 0.7) : 0.0; wA = 1.0 - off; wR = off * run;\n' +
    '  float gv = vB.z * smoothstep(-0.15, 0.25, d - max(as + 0.2, 1.7) + bn) * (1.0 - smoothstep(ro - 1.1, ro - 0.6, d + bn)); wV = off * (1.0 - run) * smoothstep(0.4, 0.6, gv); wG = off * (1.0 - run) - wV;\n#endif\n' +
    // asphalt: old and new patches, long streaks, a dark polished line where the cars run
    'if (wA + wR > 0.01) { vec4 a = tl(tA, 0.0, p, 0.9, mixk); float far = smoothstep(8.0, 60.0, vd); vec4 b = far < 0.99 ? tl(tN, 0.0, p, 0.9, mixk) : vec4(0.5, 0.5, 0.85, 1.0); vec3 c = a.rgb; c = mix(c, vec3(0.262, 0.262, 0.268), far * 0.5);\n' +
    '#ifndef LAND\n  float s1 = texture2D(nz, vec2(lt * 0.055, vA.y * 0.0016)).g, s2 = texture2D(nz, vec2(lt * 0.11 + 0.3, vA.y * 0.0011)).b, x = lt - vDd.x; float ln1 = exp(-x * x / 5.5), tr = exp(-pow((abs(x) - 0.8) / 0.5, 2.0));\n' +
    '  float patchy = smoothstep(0.52, 0.56, texture2D(nz, vec2(floor(lt / 3.6) * 0.37 + 0.13, floor(vA.y / 46.0) * 0.171)).a); float k = 1.62 + (s1 - 0.5) * 0.65 + (s2 - 0.5) * 0.30 + (n1.r - 0.5) * 0.5 - 0.12 * patchy;\n' +
    '  k *= 1.0 - 0.34 * ln1 * (0.6 + 0.4 * tr) * (0.8 + 0.5 * s2); float sk = texture2D(nz, vec2(lt * 0.16 + 0.1, vA.y * 0.0007 + 0.4)).b; k *= 1.0 - (0.03 + vDd.y * 0.24) * ln1 * smoothstep(0.46, 0.76, sk);\n' +
    '  k *= 1.0 - 0.30 * ln(abs(fract(lt / 3.65 + 0.5) - 0.5) * 3.65, -1.0, 0.018, 0.012) * step(l, vA.z) * (1.0 - far);\n' +
    '  gR = mix(0.84, 0.60, ln1 * 0.85) ; c = c * k; vec3 r = a.rgb * (2.0 + (n1.g - 0.5) * 0.7 + (n2.g - 0.5) * 0.3); r = mix(r, vec3(0.42, 0.42, 0.43), far * 0.35); c = mix(c, r, wR / max(wA + wR, 1e-3)); gR = mix(gR, 0.9, wR / max(wA + wR, 1e-3));\n' +
    '  float w = fwidth(e) * 0.7 + 0.008, wear = smoothstep(0.30, 0.42, n3.b * 0.6 + n2.b * 0.5) , pt = ln(e, -0.42, -0.12, w) * (0.55 + 0.45 * wear); pt = max(pt, wR * vB.w * 0.0);\n' +
    '  c = mix(c, vec3(0.86, 0.86, 0.84) * (0.86 + 0.2 * n3.g), pt); gR = mix(gR, 0.6, pt);\n#endif\n' +
    '  float pud = uWet * smoothstep(0.50, 0.62, n2.r * 0.75 + n1.g * 0.3 + (wR > 0.5 ? 0.02 : 0.0)); c *= 1.0 - uWet * 0.42; gR = mix(gR, mix(0.34, 0.06, pud), uWet); float q = wA + wR; gMir = uWet * q * (0.42 + 0.58 * pud); col += c * q; tilt += (b.rg - 0.5) * 1.5 * (1.0 - far) * (1.0 - pud) * q; ao += mix(1.0, b.b, 0.7) * q; gR *= q; }\n' +
    'if (wV > 0.01) { vec4 a = tl(tA, 1.0, p, 1.2, mixk), b = tl(tN, 1.0, p, 1.2, mixk); vec3 c = a.rgb * vec3(1.02, 0.95, 0.82) * (0.98 + (n1.r - 0.5) * 0.5 + (n2.g - 0.5) * 0.25);\n#ifndef LAND\n float fu = sin(vA.y * 5.2 + n2.r * 5.0); c *= 1.0 + 0.05 * fu * (1.0 - smoothstep(20.0, 70.0, vd));\n#endif\n c *= 1.0 - uWet * 0.3; col += c * wV; tilt += (b.rg - 0.5) * 1.6 * wV; ao += b.b * wV; gR += mix(0.95, 0.5, uWet) * wV; }\n' +
    // grass: mown bands by the road, longer and drier away from it
    'if (wG > 0.01) { vec4 a = tl(tA, 2.0, p, 1.6, mixk), b = tl(tN, 2.0, p, 1.6, mixk); vec3 c = a.rgb * 1.30; float far = smoothstep(6.0, 45.0, vd); c = mix(c, vec3(0.300, 0.385, 0.165), far * 0.75);\n' +
    '  vec3 tone = mix(vec3(0.86, 0.97, 0.88), vec3(1.20, 1.07, 0.84), smoothstep(0.30, 0.70, n1.r * 0.6 + n1.g * 0.4)); tone *= 0.82 + 0.36 * n2.r + 0.18 * (n3.g - 0.5); c *= tone;\n' +
    '#ifndef LAND\n  c *= 1.0 + 0.055 * (smoothstep(-0.25, 0.25, sin(vA.y * 0.42)) * 2.0 - 1.0); c = mix(c, c * vec3(1.12, 1.0, 0.8), 1.0 - smoothstep(0.0, 1.2, d)); \n#endif\n' +
    '  c *= 1.0 - uWet * 0.16; col += c * wG; tilt += (b.rg - 0.5) * 0.9 * (1.0 - far * 0.7) * wG; ao += mix(b.b, 0.85, far) * wG; gR += mix(0.93, 0.62, uWet) * wG; }\n' +
    'if (wF > 0.01) {\n#ifdef FARLAND\n float cv = texture2D(nz, p * 0.055).g, cw = texture2D(nz, p * 0.017).g; vec3 c = mix(vec3(0.120, 0.180, 0.100), vec3(0.225, 0.300, 0.140), cv * 0.7 + cw * 0.5 - 0.1); vec4 b = vec4(0.5, 0.5, 0.85, 1.0);\n#else\n vec4 a = tl(tA, 3.0, p, 2.4, mixk), b = tl(tN, 3.0, p, 2.4, mixk); vec3 c = a.rgb * (0.80 + 0.35 * n2.r);\n#endif\n c *= 1.0 - uWet * 0.2; col += c * wF; tilt += (b.rg - 0.5) * 1.2 * wF; ao += b.b * wF; gR += 0.95 * wF; }\n' +
    'gAO = clamp(ao, 0.0, 1.0); gN = vec3(tilt.x, 0.0, -tilt.y); diffuseColor.rgb = col * (0.55 + 0.45 * gAO);\n';
  function groundMat(def) {
    var m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); m.userData.keep = 1; m.defines = Object.assign(m.defines || {}, def || {}, { TL_NEAR: UL.touch ? '24.0' : '28.0', TL_FAR: UL.touch ? '38.0' : '44.0' }, UL.lite ? { LITE: '' } : {});
    m.onBeforeCompile = function (sh) {
      UL.share(sh); sh.uniforms.nz = { value: noise }; sh.uniforms.tA = { value: tiles }; sh.uniforms.tN = { value: tilesN };
      sh.vertexShader = GROUND_V + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vA = aA; vB = aB; vDd = aD; vP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = GROUND_F + sh.fragmentShader.replace('#include <map_fragment>', GROUND_M).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gR, 0.04, 1.0);')
        .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(gN, 0.0)).xyz);').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gAO; reflectedLight.indirectSpecular *= gAO * gAO;').replace('#include <premultiplied_alpha_fragment>', '#include <premultiplied_alpha_fragment>\n gl_FragColor.a = 1.0 - 0.9 * gMir;');
    };
    m.customProgramCacheKey = function () { return 'ug' + Object.keys(def || {}).join(); }; return m;
  }
  // a growing mesh with named attributes
  function Buf(names) { this.d = {}; this.i = []; this.n = 0; this.s = names; for (var k in names) this.d[k] = []; }
  Buf.prototype.v = function (o) { for (var k in this.s) { var a = o[k], t = this.d[k]; for (var q = 0; q < this.s[k]; q++) t.push(a[q]); } return this.n++; };
  Buf.prototype.quad = function (a, b, c, d) { this.i.push(a, b, c, a, c, d); };
  Buf.prototype.geo = function (norm) { var o = new T.BufferGeometry(); for (var k in this.s) o.setAttribute(k, new T.Float32BufferAttribute(this.d[k], this.s[k])); o.setIndex(this.i); if (norm !== false) o.computeVertexNormals(); return o; };
  function add(geo, mat, o) { var m = new T.Mesh(geo, mat); m.userData.keep = 1; m.receiveShadow = true; if (o && o.cast) m.castShadow = true; G.add(m); return m; }

  // ---------------------------------------------------------------- road and run-off
  var road = null, lineRef = null;
  function buildRoad() {
    var N = g.N, W = g.W, K = g.K, st = g.LEN / N, B = new Buf({ position: 3, aA: 4, aB: 4, aD: 2 });
    for (var s = 1; s >= -1; s -= 2) {
      var ring = [], cols = 0;
      for (var q = 0; q <= N; q++) {
        var i = q % N, hw = g.WA ? g.WA[i] : W, as = s > 0 ? g.ASP[i] : g.ASN[i], ro = s > 0 ? g.ROP[i] : g.RON[i], outer = g.OUTS[i] === s, gr = outer && g.GRVL[i] ? 1 : 0, pit = s * g.PS < 0 && g.inPitR(i, 2);
        var e = W + K, o = [0, W * 0.5, W, e, e + Math.max(0.4, Math.min(as, ro) * 0.5), e + Math.max(0.8, Math.min(as + 1.8, ro * 0.6)), e + ro * 0.8, e + ro + 0.4, e + ro + 1.6], row = []; cols = o.length;
        for (var k = 0; k < cols; k++) { if (k && o[k] < o[k - 1]) o[k] = o[k - 1]; var x = g.sideX(i, s * o[k]), z = g.sideZ(i, s * o[k]), re = o[k] <= W ? o[k] * hw / W : o[k] - W + hw;
          row.push(B.v({ position: [x, g.PY[i] + (k < 4 ? 0 : k === cols - 1 ? -0.7 : pit ? -0.03 : -0.004), z], aA: [s * re, q * st, hw, s], aB: [pit ? 0 : as, ro, pit ? 0 : gr, g.KERB[i]], aD: [0, 0] })); }
        ring.push(row);
      }
      for (q = 0; q < N; q++) for (k = 0; k < cols - 1; k++) { var a = ring[q][k], b = ring[q + 1][k], c = ring[q + 1][k + 1], d = ring[q][k + 1]; if (s > 0) B.quad(a, b, c, d); else B.quad(a, d, c, b); }
      road = road || {}; road['c' + s] = [ring[0][0], cols];
    }
    var geo = B.geo(); road.geo = geo; road.N = N; lineRef = null; add(geo, groundMat()).name = 'road';
  }
  function paintLine() { // where the rubber lies: the game works out its racing line a little later than the road
    var L = g.LINE; if (!road || !L || !L.off || L.off.length !== g.N || lineRef === L.off) return; lineRef = L.off;
    var a = road.geo.attributes.aD, N = g.N, brk = new Float32Array(N), i, q; for (i = 0; i < N; i++) { var v = L.vt[i], w = L.vt[(i + 6) % N]; brk[i] = v - w > 1.2 ? 1 : 0; }
    for (var p = 0; p < 3; p++) { var c = brk.slice(); for (i = 0; i < N; i++) { var t = 0; for (q = -5; q <= 5; q++) t += c[(i + q + N) % N]; brk[i] = t / 11; } }
    [1, -1].forEach(function (s) { var b = road['c' + s]; for (var q = 0; q <= N; q++) for (var k = 0; k < b[1]; k++) a.setXY(b[0] + q * b[1] + k, g.wx && g.WA ? g.wx(q % N, L.off[q % N]) : L.off[q % N], brk[q % N]); });
    a.needsUpdate = true;
  }

  // ---------------------------------------------------------------- kerbs, painted concrete with ribs, and the yellow sausages behind them
  function kerbMat() {
    var m = new T.MeshStandardMaterial({ roughness: 0.7, metalness: 0 }); m.userData.keep = 1;
    m.onBeforeCompile = function (sh) {
      UL.share(sh); sh.uniforms.nz = { value: noise };
      sh.vertexShader = 'attribute vec4 aA; varying vec4 vA; varying vec3 vP;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vA = aA; vP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform sampler2D nz; uniform float uWet; varying vec4 vA; varying vec3 vP;\n' + sh.fragmentShader.replace('#include <map_fragment>',
        'vec4 n2 = texture2D(nz, vP.xz * 0.09), n3 = texture2D(nz, vP.xz * 0.55); float w = fwidth(vA.x) + 0.004, sq = abs(fract(vA.x / vA.z) - 0.5) * vA.z, k = smoothstep(-w, w, sq - vA.z * 0.25);\n' +
        'vec3 a = vA.w > 0.5 ? vec3(0.90, 0.68, 0.10) : vec3(0.74, 0.11, 0.09), b = vA.w > 0.5 ? vec3(0.13, 0.13, 0.14) : vec3(0.88, 0.87, 0.84); vec3 c = mix(a, b, k); c *= 0.80 + 0.32 * n2.g;\n' +
        'float worn = smoothstep(0.60, 0.72, n3.b * 0.55 + n2.b * 0.55); c = mix(c, vec3(0.52, 0.50, 0.47) * (0.8 + 0.4 * n3.g), worn * 0.7); float rub = smoothstep(0.46, 0.70, texture2D(nz, vec2(vA.y * 0.21, vA.x * 0.011)).b) * (1.0 - vA.w); c *= 1.0 - 0.45 * rub * smoothstep(1.25, 0.1, vA.y); c *= 1.0 - 0.3 * uWet; diffuseColor.rgb = c;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.66, 0.22, uWet);').replace('#include <normal_fragment_maps>', 'float rb = cos(vA.x * 25.13) * (1.0 - vA.w) * step(0.05, vA.y) * (1.0 - smoothstep(14.0, 50.0, length(vViewPosition))); normal = normalize(normal + dFdx(vA.x) * vec3(0.0) + normalize(dFdx(vViewPosition) * dFdy(vA.x) - dFdy(vViewPosition) * dFdx(vA.x) + 1e-6) * rb * 0.0 + vec3(0.0, rb * 0.10, 0.0));');
    }; m.customProgramCacheKey = function () { return 'uk'; }; return m;
  }
  function buildKerbs() {
    var N = g.N, W = g.W, K = g.K, st = g.LEN / N, B = new Buf({ position: 3, aA: 4 }), e = W + K, h = g.KERB_H, sh = g.SAUS_H;
    function strip(on, prof, blk, kind, s) {
      for (var i = 0; i < N; i++) { if (!on(i)) continue; var j = (i + 1) % N, r = [];
        [i, j].forEach(function (q, n) { var full = on(q) && on((q - 1 + N) % N) && (n || on((i - 1 + N) % N)) && !(n && !on(j)) ? 1 : 0.0; r.push(prof.map(function (p) { return B.v({ position: [g.sideX(q, s * p[0]), g.PY[q] + (p[1] > 0 ? p[1] * full + 0.006 : p[1]), g.sideZ(q, s * p[0])], aA: [(i + n) * st, p[0] - W, blk, kind] }); })); });
        for (var k = 0; k < prof.length - 1; k++) if (s > 0) B.quad(r[0][k], r[1][k], r[1][k + 1], r[0][k + 1]); else B.quad(r[0][k], r[0][k + 1], r[1][k + 1], r[1][k]); }
    }
    var a = e + g.SAUS_IN, b = e + g.SAUS_OUT, m = (a + b) / 2, w = (b - a) / 2, arc = [0, 0.18, 0.4, 0.7, 1, 1.3, 1.6, 1.82, 2].map(function (t) { return [a + w * t, sh * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t - 1), 2.6)), 0.6) + (t === 0 || t === 2 ? -0.05 : 0)]; });
    [1, -1].forEach(function (s) {
      strip(function (i) { return g.KERB[i]; }, [[W, 0.001], [W + 0.16, h * 0.42], [W + 0.45, h], [e - 0.1, h], [e - 0.02, h * 0.75], [e + 0.01, -0.06]], 2.4, 0, s);
      strip(function (i) { return g.SAUS[i] & (s > 0 ? 1 : 2); }, arc, 1.9, 1, s);
    });
    add(B.geo(), kerbMat(), { cast: UL.touch ? 0 : 1 });
  }

  // ---------------------------------------------------------------- barriers: three-beam steel rail on posts; tyre walls behind the gravel
  function buildBarriers() {
    var N = g.N, e = g.W + g.K, st = g.LEN / N, B = new Buf({ position: 3, uv: 2 }), Ty = new Buf({ position: 3, uv: 2 }), posts = [];
    var prof = []; [0.16, 0.47, 0.78].forEach(function (y) { [[0.0, 0.0], [0.045, 0.04], [0.045, 0.10], [0.0, 0.145], [0.045, 0.19], [0.045, 0.25], [0.0, 0.29]].forEach(function (p) { prof.push([p[0], y + p[1]]); }); });
    [1, -1].forEach(function (s) {
      var run = 0, last = null, tl = null, trun = 0;
      for (var q = 0; q <= N; q += 2) { var i = q % N, ro = s > 0 ? g.ROP[i] : g.RON[i], pit = s * g.PS < 0 && g.inPitR(i, 4), o = e + ro + 0.10, x = g.sideX(i, s * o), z = g.sideZ(i, s * o), nx = g.sideX(i, s * (o - 1)) - x, nz = g.sideZ(i, s * (o - 1)) - z, y = g.PY[i];
        if (last && Math.hypot(x - last.x, z - last.z) > 12) last = null; if (last) run += Math.hypot(x - last.x, z - last.z);
        var row = prof.map(function (p, k) { return B.v({ position: [x + nx * p[0], y + p[1], z + nz * p[0]], uv: [run, p[1]] }); });
        if (last && !(pit && last.pit)) for (var k = 0; k < prof.length - 1; k++) { if (k % 7 === 6) continue; if (s > 0) B.quad(last.row[k], last.row[k + 1], row[k + 1], row[k]); else B.quad(last.row[k], row[k], row[k + 1], last.row[k + 1]); }
        if (!pit) posts.push([x - nx * 0.09, y + 0.42, z - nz * 0.09, Math.atan2(nx, nz)]);
        last = { x: x, z: z, row: row, pit: pit };
        // tyres: two rows deep, wavy like the stacks they are
        var on = g.OUTS[i] === s && g.GRVL[i] && !pit;
        if (on) { var ro2 = s > 0 ? g.ROP[(i + 2) % N] : g.RON[(i + 2) % N], xb = g.sideX((i + 2) % N, s * (e + ro2 + 0.1)), zb = g.sideZ((i + 2) % N, s * (e + ro2 + 0.1)), len = Math.hypot(xb - x, zb - z); if (len > 12) continue; var n = Math.max(1, Math.round(len / 0.66)), yb = g.PY[(i + 2) % N];
          for (var c = 0; c < n; c++) { var pr = null; for (var t = 0; t <= 5; t++) { var f = (c + t / 5) / n, bul = 0.36 + 0.30 * Math.sqrt(Math.max(0, 1 - Math.pow(t / 2.5 - 1, 2))), px = x + (xb - x) * f + nx * bul, pz = z + (zb - z) * f + nz * bul, py = y + (yb - y) * f, u = (trun + c + t / 5) / 4;
              var r2 = [Ty.v({ position: [px, py - 0.05, pz], uv: [u, 0] }), Ty.v({ position: [px, py + 1.02, pz], uv: [u, 0.9] }), Ty.v({ position: [px - nx * (bul - 0.02), py + 1.02, pz - nz * (bul - 0.02)], uv: [u, 1] })];
              if (pr) for (var h2 = 0; h2 < 2; h2++) if (s > 0) Ty.quad(pr[h2], pr[h2 + 1], r2[h2 + 1], r2[h2]); else Ty.quad(pr[h2], r2[h2], r2[h2 + 1], pr[h2 + 1]); pr = r2; } } trun += n; }
      }
    });
    var steel = new T.MeshStandardMaterial({ color: 0xb4bac0, roughness: 0.46, metalness: 0.72, side: T.DoubleSide }); dirty(steel, 'st'); add(B.geo(), steel, { cast: 1 });
    var pg = new T.BoxGeometry(0.1, 1.2, 0.08), pm = new T.InstancedMesh(pg, new T.MeshStandardMaterial({ color: 0x8d9398, roughness: 0.6, metalness: 0.5 }), posts.length), M = new T.Matrix4(), Q = new T.Quaternion(), S1 = new T.Vector3(1, 1, 1), Yv = new T.Vector3(0, 1, 0);
    posts.forEach(function (p, k) { M.compose(new T.Vector3(p[0], p[1], p[2]), Q.setFromAxisAngle(Yv, p[3]), S1); pm.setMatrixAt(k, M); }); pm.frustumCulled = false; pm.userData.keep = 1; pm.castShadow = !UL.touch; pm.receiveShadow = true; G.add(pm);
    if (Ty.n) { var ta = UL.tex('tyres_a', { rs: 1 }), tn = UL.tex('tyres_n', { rs: 1 }); add(Ty.geo(), new T.MeshStandardMaterial({ map: ta.image ? ta : null, normalMap: tn.image ? tn : null, color: ta.image ? 0xffffff : 0x222226, roughness: 0.86 }), { cast: 1 }); }
  }
  function dirty(m, key) { // grime that gathers low down and in streaks
    m.onBeforeCompile = function (sh) { UL.share(sh); sh.uniforms.nz = { value: noise }; sh.vertexShader = 'varying vec2 vRu; varying vec3 vP;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vRu = uv; vP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform sampler2D nz; varying vec2 vRu; varying vec3 vP;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'float gm = texture2D(nz, vec2(vRu.x * 0.31, vRu.y * 0.12)).g, gq = texture2D(nz, vec2(vRu.x * 0.02, 0.3)).g; diffuseColor.rgb *= 0.66 + 0.5 * gm; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.27, 0.22), 0.55 * smoothstep(0.55, 0.0, vRu.y) * (0.4 + gm)); diffuseColor.rgb *= 1.0 - 0.6 * smoothstep(0.985, 1.0, abs(fract(vRu.x / 4.0) * 2.0 - 1.0));')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * (0.8 + 0.5 * gm);'); };
    if (!m.map) m.defines = Object.assign(m.defines || {}, { USE_UV: '' }); m.userData.keep = 1; m.customProgramCacheKey = function () { return 'ud' + key; };
  }

  // ---------------------------------------------------------------- where things are: distance to the circuit, forest or meadow
  var F = null;
  function hash(x, y) { var s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x, y) { var a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v; }
  function fbm(x, y) { return vnoise(x, y) * 0.5 + vnoise(x * 2.1 + 5, y * 2.1) * 0.28 + vnoise(x * 4.3, y * 4.3 + 9) * 0.15 + vnoise(x * 9, y * 9) * 0.07; }
  function field() { // nearest point of the circuit for every 12 m of land
    var Tr = g.TERR, C = 12, x0 = Tr.x0, z0 = Tr.z0, nx = Math.ceil((Tr.nx - 1) * Tr.cell / C) + 1, nz = Math.ceil((Tr.nz - 1) * Tr.cell / C) + 1, id = new Int16Array(nx * nz), N = g.N;
    for (var b = 0; b < nz; b++) for (var a = 0; a < nx; a++) { var x = x0 + a * C, z = z0 + b * C, m = 1e12, mi = 0; for (var q = 0; q < N; q += 5) { var dx = x - g.PX[q], dz = z - g.PZ[q], d = dx * dx + dz * dz; if (d < m) { m = d; mi = q; } } id[b * nx + a] = mi; }
    F = { x0: x0, z0: z0, C: C, nx: nx, nz: nz, id: id, stands: (g.ENV.stands || []).map(function (s) { var i = Math.round(s[0] * N) % N; return [g.PX[i], g.PZ[i], s[1], i]; }) };
  }
  function nearTo(x, z) { // [distance past the barrier, index, side offset]
    var a = Math.max(0, Math.min(F.nx - 1, Math.round((x - F.x0) / F.C))), b = Math.max(0, Math.min(F.nz - 1, Math.round((z - F.z0) / F.C))), i0 = F.id[b * F.nx + a], m = 1e12, mi = 0, N = g.N;
    for (var k = -9; k <= 9; k++) { var q = (i0 + k + N) % N, dx = x - g.PX[q], dz = z - g.PZ[q], d = dx * dx + dz * dz; if (d < m) { m = d; mi = q; } }
    var lat = g.lateral(mi, x, z); return [Math.sqrt(m) - g.envEdge(mi, lat), mi, lat];
  }
  function wood(x, z, out) { // 0 meadow to 1 forest; out is how far it lies past the barrier
    var n = fbm(x * 0.0062 + 3.1, z * 0.0062 + 7.7), edge = sm(4, 13, out + (vnoise(x * 0.05, z * 0.05) - 0.5) * 9);
    return edge * sm(0.40, 0.50, n + 0.10 * sm(140, 20, out) );
  }

  // ---------------------------------------------------------------- the land: the game's terrain, resurfaced, and wooded hills out to the horizon
  var farH = null;
  function buildLand() {
    var tm = null; G.traverse(function (o) { if (o.isMesh && o.geometry.attributes.position.count === g.TERR.nx * g.TERR.nz) tm = o; });
    if (tm) { var p = tm.geometry.attributes.position, n = p.count, a = new Float32Array(n * 4); for (var i = 0; i < n; i++) { var x = p.getX(i), z = p.getZ(i), r = nearTo(x, z); a[i * 4] = wood(x, z, r[0]) > 0.4 ? 1 : 0; }
      var sN = []; tm.geometry.setAttribute('aA', new T.BufferAttribute(a, 4)); tm.geometry.setAttribute('aB', new T.BufferAttribute(new Float32Array(n * 4), 4)); tm.geometry.setAttribute('aD', new T.BufferAttribute(new Float32Array(n * 2), 2)); tm.geometry.deleteAttribute('color'); tm.material = groundMat({ LAND: '' }); tm.userData.keep = 1; tm.name = 'land'; }
    api.ground.visible = false; api.hills.visible = false;
    var Tr = g.TERR, x0 = Tr.x0, z0 = Tr.z0, x1 = x0 + (Tr.nx - 1) * Tr.cell, z1 = z0 + (Tr.nz - 1) * Tr.cell, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, G0 = Tr.out;
    farH = function (x, z) { var ox = Math.max(x0 - x, x - x1, 0), oz = Math.max(z0 - z, z - z1, 0), o = Math.hypot(ox, oz); if (o <= 0) return G0 + 0.1; var r = sm(0, 620, o), k = fbm(x * 0.00105 + 4, z * 0.00105 + 2), q = fbm(x * 0.0042, z * 0.0042); return G0 + 0.1 + r * (18 + 235 * Math.pow(k, 1.5) + 26 * q) * (1 - 0.35 * sm(1800, 4200, o)); };
    var A = 160, rs = [], R0 = 60; for (var q = 0; q < 46; q++) rs.push(R0 * Math.pow(5600 / R0, q / 45)); var B = new Buf({ position: 3, aA: 4, aB: 4, aD: 2 }), Z4 = [0, 0, 0, 0], Z2 = [0, 0];
    for (q = 0; q < rs.length; q++) for (var j = 0; j < A; j++) { var an = j / A * 6.2831853, sx = (x1 - x0) / 2 / 400, sz = (z1 - z0) / 2 / 400, fx = cx + Math.cos(an) * rs[q] * Math.max(1, sx * (1 - sm(500, 3000, rs[q]))+0.0), fz = cz + Math.sin(an) * rs[q] * Math.max(1, sz * (1 - sm(500, 3000, rs[q]))); var ins = fx > x0 + 12 && fx < x1 - 12 && fz > z0 + 12 && fz < z1 - 12;
      B.v({ position: [fx, ins ? G0 - 9 : farH(fx, fz) - 0.6, fz], aA: [farWood(fx, fz) > 0.5 ? 1 : 0, 0, 0, 0], aB: Z4, aD: Z2 }); }
    for (q = 0; q < rs.length - 1; q++) for (j = 0; j < A; j++) { var a0 = q * A + j, b0 = q * A + (j + 1) % A; B.quad(a0, b0, b0 + A, a0 + A); }
    var fm = add(B.geo(), groundMat({ LAND: '', FARLAND: '' })); fm.frustumCulled = false; fm.receiveShadow = true;
  }
  function farWood(x, z) { return sm(0.40, 0.46, fbm(x * 0.0031 + 11, z * 0.0031 + 3) + 0.04); }

  // ---------------------------------------------------------------- the forest: full trees close by, pictures of trees beyond
  var trees = null, imp = null, impS = null, near = [], NEAR = 58, leafTex, impA, impN, leafMat, leafDepth, impMat, impDepth, KIND = ['spruceA', 'spruceB', 'beech'];
  var LEAF = 'reflectedLight.directDiffuse += directLight.color * material.diffuseColor * vec3(0.90, 1.05, 0.50) * (0.70 * pow(max(dot(-geometry.viewDir, directLight.direction), 0.0), 2.5) + 0.06);';
  function makeForestMats() {
    leafTex = UL.tex('leaves', { an: 4 }); impA = UL.tex('imp_a', { an: 2 }); impN = UL.tex('imp_n', { an: 2 });
    var SW = ' vec3 iw = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float swy = color.a * 0.010; transformed.x += swy * sin(uTime * 1.3 + iw.x * 0.3 + position.y * 3.0); transformed.z += swy * sin(uTime * 1.7 + iw.z * 0.3 + position.x * 9.0);\n';
    leafMat = new T.MeshStandardMaterial({ map: leafTex, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.82, envMapIntensity: 0.9 }); leafMat.userData.keep = 1; leafMat.defines = Object.assign(leafMat.defines || {}, { ULTRA_LEAF: LEAF });
    leafMat.onBeforeCompile = function (sh) { UL.share(sh); sh.uniforms.uNear = { value: NEAR };
      sh.vertexShader = 'attribute vec4 color; attribute vec3 iTint; varying vec4 vLc; varying float vFd; uniform float uTime, uNear;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SW + ' vLc = vec4(color.r * iTint, color.r); vFd = distance(iw.xz, cameraPosition.xz);').replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\n worldPosition.xyz += uSunW * length(instanceMatrix[0].xyz) * 0.21;\n#endif\n#include <shadowmap_vertex>').replace('void main() {', 'uniform vec3 uSunW;\nvoid main() {');
      sh.fragmentShader = 'varying vec4 vLc; varying float vFd; uniform float uNear;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n { vec2 ts = vUv * 1024.0; float lod = 0.5 * log2(max(dot(dFdx(ts), dFdx(ts)), dot(dFdy(ts), dFdy(ts))) + 1e-6); diffuseColor.a *= 1.0 + max(lod, 0.0) * 0.28; diffuseColor.a = clamp((diffuseColor.a - 0.42) / max(fwidth(diffuseColor.a), 0.02) + 0.55, 0.0, 1.0); } diffuseColor.rgb *= pow(vLc.rgb, vec3(0.55)); { float dz = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if ((uNear - vFd) / 4.0 < dz) discard; }')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= 0.45 + 0.60 * vLc.a; reflectedLight.indirectSpecular *= vLc.a * 0.5; reflectedLight.directDiffuse *= 0.60 + 0.45 * vLc.a;'); };
    leafDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: leafTex, alphaTest: 0.42, side: T.DoubleSide }); leafDepth.userData.keep = 1;
    // pictures of trees: a quad that turns to the viewer and picks the two nearest views
    var IV = 'attribute vec4 iP, iQ; varying vec2 vU1, vU2; varying float vMx, vFd; varying vec3 vTi; varying vec3 vRr; varying vec3 vFf; varying float vHh;\n' +
      'vec3 bill(vec3 toward) { vec3 F = vec3(toward.x, 0.0, toward.z); F = normalize(F + vec3(1e-4, 0.0, 0.0)); vec3 R = vec3(F.z, 0.0, -F.x); vRr = R; vFf = F; float ty = iQ.y, wd = ty > 1.5 ? 1.0 : 0.52, vw = ty > 1.5 ? 4.0 : 8.0; float a = atan(F.x, F.z) - iQ.x; float t = fract(a / 6.2831853 + 2.0) * vw; float i0 = floor(t); vMx = t - i0; float i1 = mod(i0 + 1.0, vw);\n' +
      ' vec2 q = position.xy; float cw = 1.0 / vw; float r0 = ty > 1.5 ? 0.0 : ty > 0.5 ? 1.0 : 2.0; vec2 v = vec2((q.x * 0.996 + 0.5), (r0 + 0.002 + q.y * 0.996) / 3.0); vU1 = vec2((i0 + v.x) * cw, v.y); vU2 = vec2((i1 + v.x) * cw, v.y); vHh = q.y; float sp = ty > 1.5 ? 1.0 : 1.04; return iP.xyz + (R * q.x * wd * sp + vec3(0.0, (q.y - 0.5) * sp + 0.5, 0.0)) * iP.w; }\n';
    impMat = new T.MeshStandardMaterial({ alphaTest: 0.4, side: T.DoubleSide, roughness: 0.85, envMapIntensity: 0.9 }); impMat.userData.keep = 1; impMat.defines = Object.assign(impMat.defines || {}, { ULTRA_LEAF: LEAF });
    impMat.onBeforeCompile = function (sh) { UL.share(sh); sh.uniforms.iA = { value: impA }; sh.uniforms.iN = { value: impN }; sh.uniforms.uNear = { value: NEAR };
      sh.vertexShader = IV + 'uniform float uNear; uniform vec3 uSunW;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vFd = distance(iP.xz, cameraPosition.xz); vec3 transformed = bill(cameraPosition - iP.xyz); vTi = vec3(iQ.z, iQ.w, 1.0); if (vFd < uNear - 9.0) transformed = vec3(0.0, -1e4, 0.0);').replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\n worldPosition.xyz += uSunW * iP.w * 0.22;\n#endif\n#include <shadowmap_vertex>');
      sh.fragmentShader = 'uniform sampler2D iA, iN; uniform float uNear; varying vec2 vU1, vU2; varying float vMx, vFd; varying vec3 vTi, vRr, vFf; varying float vHh; float iAo;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'float dz = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); float mx = smoothstep(0.38, 0.62, vMx); vec2 gx = dFdx(vU1), gy = dFdy(vU1); vec4 ic = mix(textureGrad(iA, vU1, gx, gy), textureGrad(iA, vU2, gx, gy), mx), im = mix(textureGrad(iN, vU1, gx, gy), textureGrad(iN, vU2, gx, gy), mx); float lod = 0.5 * log2(max(dot(gx, gx), dot(gy, gy)) * 4.0e6 + 1e-6); ic.a *= 1.0 + max(lod, 0.0) * 0.16; ic.a = clamp((ic.a - 0.40) / max(fwidth(ic.a), 0.02) + 0.55, 0.0, 1.0); diffuseColor = vec4(pow(ic.rgb, vec3(0.92)) * vec3(vTi.x * 0.93, 0.96, vTi.y), ic.a); if ((uNear - vFd) / 4.0 > dz) discard; iAo = 0.45 + 0.55 * vHh;')
        .replace('#include <normal_fragment_begin>', 'vec3 nn = im.xyz * 2.0 - 1.0; vec3 nw = normalize(vRr * nn.x + vec3(0.0, nn.y, 0.0) + vFf * nn.z); vec3 normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz); vec3 geometryNormal = normal;').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= iAo; reflectedLight.indirectSpecular *= iAo * 0.4;'); };
    impMat.customProgramCacheKey = function () { return 'ui'; }; leafMat.customProgramCacheKey = function () { return 'ul'; };
    impDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, alphaTest: 0.4, side: T.DoubleSide }); impDepth.userData.keep = 1;
    impDepth.onBeforeCompile = function (sh) { UL.share(sh); sh.uniforms.iA = { value: impA }; sh.vertexShader = IV + 'uniform vec3 uSunW;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = bill(uSunW);'); sh.fragmentShader = 'uniform sampler2D iA; varying vec2 vU1;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a = texture2D(iA, vU1).a;'); };
    impDepth.customProgramCacheKey = function () { return 'uid'; };
  }
  UL.hooks.theme = function () { var on = U.uWet.value < 0.5; if (leafMat) leafMat.alphaToCoverage = impMat.alphaToCoverage = on; };
  function plant() {
    var r = UL.rng(9173), list = [], Tr = g.TERR, x0 = Tr.x0, z0 = Tr.z0, x1 = x0 + (Tr.nx - 1) * Tr.cell, z1 = z0 + (Tr.nz - 1) * Tr.cell, C = 5.2, x, z;
    for (z = z0 + 6; z < z1 - 6; z += C) for (x = x0 + 6; x < x1 - 6; x += C) {
      var px = x + r() * C, pz = z + r() * C, q = nearTo(px, pz), o = q[0], w = o > 3.5 ? wood(px, pz, o) : 0, lone = r();
      var keep = w > 0.35 ? (o < 34 ? 0.86 : o < 80 ? 0.52 : 0.28) * w * (UL.lite ? 0.62 : 1) : o > 7 && o < 120 && lone < 0.012 ? 1 : 0; if (r() > keep) continue;
      if (g.inPitR(q[1], 10) && q[2] * g.PS < 0 && -q[2] * g.PS < -g.PAD_OUT + 40) continue;
      if (F.stands.some(function (s) { return Math.hypot(px - s[0], pz - s[1]) < s[2] / 2 + 30 && o < 32; })) continue;
      var t = r(), sp = fbm(px * 0.02 + 40, pz * 0.02), ty = sp > 0.52 || lone < 0.012 && w < 0.35 ? (t < 0.62 ? 2 : t < 0.8 ? 0 : 1) : (t < 0.08 ? 2 : t < 0.55 ? 0 : 1), h = (ty === 2 ? 9 + 6.5 * r() : 11 + 9.5 * r()) * (o < 12 ? 0.62 + 0.3 * r() : 1);
      list.push([px, g.terrainAt(px, pz) - 0.15, pz, h, r() * 6.283, ty, 0.86 + 0.34 * r(), 0.8 + 0.4 * r()]);
    }
    var inner = list.length, M = 1050; for (var k = 0; k < (UL.lite ? 11000 : UL.touch ? 16000 : 26000); k++) { x = x0 - M + r() * (x1 - x0 + 2 * M); z = z0 - M + r() * (z1 - z0 + 2 * M); if (x > x0 && x < x1 && z > z0 && z < z1) continue; var d = Math.max(x0 - x, x - x1, z0 - z, z - z1); if (r() > 1.05 - d / 1300 || farWood(x, z) < 0.5) continue; ty = r() < 0.3 ? 2 : r() < 0.5 ? 0 : 1; list.push([x, farH(x, z) - 1.2, z, (14 + 9 * r()) * (1 + d / 1600), r() * 6.283, ty, 0.86 + 0.34 * r(), 0.8 + 0.4 * r()]); }
    trees = list; UL.stats.trees = [inner, list.length];
    var quad = new T.PlaneGeometry(1, 1); quad.translate(0, 0.5, 0);
    function makeGeo(Pa, Qa, count) { var ge = new T.InstancedBufferGeometry(); ge.index = quad.index; ge.attributes.position = quad.attributes.position; ge.attributes.normal = quad.attributes.normal; ge.attributes.uv = quad.attributes.uv; ge.setAttribute('iP', new T.InstancedBufferAttribute(Pa, 4)); ge.setAttribute('iQ', new T.InstancedBufferAttribute(Qa, 4)); ge.instanceCount = count; return ge; }
    var CELL = 420, chunks = {};
    list.forEach(function (t, i) { var ck = Math.floor(t[0] / CELL) + ',' + Math.floor(t[2] / CELL); (chunks[ck] = chunks[ck] || []).push(i); });
    imp = []; Object.keys(chunks).forEach(function (ck) {
      var idxs = chunks[ck], cn = idxs.length, cP = new Float32Array(cn * 4), cQ = new Float32Array(cn * 4);
      var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9, maxH = 0;
      for (var q = 0; q < cn; q++) {
        var t = list[idxs[q]], tx = t[0], ty0 = t[1], tz = t[2], th = t[3];
        cP.set([tx, ty0, tz, th], q * 4); cQ.set([t[4], t[5], t[6], t[7]], q * 4);
        if (tx < minX) minX = tx; if (tx > maxX) maxX = tx;
        if (ty0 < minY) minY = ty0; if (ty0 > maxY) maxY = ty0;
        if (tz < minZ) minZ = tz; if (tz > maxZ) maxZ = tz;
        if (th > maxH) maxH = th;
      }
      var ge = makeGeo(cP, cQ, cn);
      var cx = (minX + maxX) * 0.5, cy = (minY + maxY + maxH) * 0.5, cz = (minZ + maxZ) * 0.5;
      var rad = Math.hypot((maxX - minX) * 0.5, (maxY - minY + maxH) * 0.5, (maxZ - minZ) * 0.5) + maxH * 0.6;
      ge.boundingSphere = new T.Sphere(new T.Vector3(cx, cy, cz), rad);
      var cm = new T.Mesh(ge, impMat); cm.frustumCulled = true; cm.receiveShadow = true; cm.userData.keep = 1; G.add(cm); imp.push(cm);
    });
    var sP = new Float32Array(inner * 4), sQ = new Float32Array(inner * 4);
    for (k = 0; k < inner; k++) { var it = list[k]; sP.set([it[0], it[1], it[2], it[3]], k * 4); sQ.set([it[4], it[5], it[6], it[7]], k * 4); }
    impS = new T.Mesh(makeGeo(sP, sQ, inner), impMat); impS.frustumCulled = false; impS.castShadow = true; impS.customDepthMaterial = impDepth; impS.visible = false; impS.userData.keep = 1; G.add(impS);
    var mod = UL.model('trees') || {}, cap = nearCap = UL.touch ? 260 : 420; near = KIND.map(function (k) { var ge = mod[k]; if (!ge) return null; ge.setAttribute('iTint', new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3)); var m = new T.InstancedMesh(ge, leafMat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = leafDepth; m.userData.keep = 1; G.add(m); return m; });
    cells = {}; for (k = 0; k < inner; k++) { var key = Math.floor(list[k][0] / 40) + ',' + Math.floor(list[k][2] / 40); (cells[key] = cells[key] || []).push(k); } nearAt.set(1e9, 0, 0);
  }
  var cells = {}, nearCap = 420, nearAt = new T.Vector3(), M4 = new T.Matrix4(), Q4 = new T.Quaternion(), YY = new T.Vector3(0, 1, 0), S3 = new T.Vector3(), P3 = new T.Vector3();
  function pickNear(cam) { // which trees stand close enough to be drawn whole
    if (!trees || nearAt.distanceTo(cam.position) < (UL.touch ? 4.5 : 3)) return; nearAt.copy(cam.position); var cx = cam.position.x, cz = cam.position.z, n = [0, 0, 0], a = Math.floor((cx - NEAR) / 40), b = Math.floor((cx + NEAR) / 40), c = Math.floor((cz - NEAR) / 40), d = Math.floor((cz + NEAR) / 40), R2 = (NEAR + 3) * (NEAR + 3);
    for (var i = a; i <= b; i++) for (var j = c; j <= d; j++) (cells[i + ',' + j] || []).forEach(function (k) { var t = trees[k], dx = t[0] - cx, dz = t[2] - cz; if (dx * dx + dz * dz > R2) return; var m = near[t[5]]; if (!m || n[t[5]] >= nearCap) return; Q4.setFromAxisAngle(YY, t[4]); M4.compose(P3.set(t[0], t[1], t[2]), Q4, S3.set(t[3], t[3], t[3])); m.setMatrixAt(n[t[5]], M4); m.geometry.attributes.iTint.setXYZ(n[t[5]], t[6], 1, t[7]); n[t[5]]++; });
    near.forEach(function (m, k) { if (m) { m.count = n[k]; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.iTint.needsUpdate = true; } }); UL.stats.near = n;
  }

  // ---------------------------------------------------------------- the catch fence, drawn as fine wire that fades with distance
  function fence() {
    var S = 64, d = new Uint8Array(S * S * 4); for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) { var a = Math.min(Math.abs(((x + y) % 32) - 16), Math.abs(((x - y + 64) % 32) - 16)), o = (y * S + x) * 4, v = Math.max(0, 1 - a / 1.5); d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = 255 * v; }
    var t = new T.DataTexture(d, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = UL.aniso(8); t.needsUpdate = true; t.repeat.set(1.6, 1.6);
    var m = new T.MeshStandardMaterial({ map: t, color: 0x9aa2a8, transparent: true, depthWrite: false, side: T.DoubleSide, roughness: 0.5, metalness: 0.4 }); m.userData.keep = 1; return m;
  }
  function join() {
    var by = {}; G.children.slice().forEach(function (o) { if (!o.isMesh || o.isInstancedMesh || o.userData.keep || o.renderOrder || Array.isArray(o.material) || o.material.transparent && o.material.depthWrite) return; var a = o.geometry.attributes, k = o.material.uuid + (o.castShadow ? 1 : 0) + (a.color ? 1 : 0); (by[k] = by[k] || []).push(o); });
    Object.keys(by).forEach(function (k) { var l = by[k]; if (l.length < 2) return; var P = [], N = [], V = [], C = [], I = [], n = 0, v = new T.Vector3(), nm = new T.Matrix3();
      l.forEach(function (o) { o.updateMatrix(); nm.getNormalMatrix(o.matrix); var a = o.geometry.attributes, i, c = a.position.count; for (i = 0; i < c; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(o.matrix); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); if (a.uv) V.push(a.uv.getX(i), a.uv.getY(i)); else V.push(0, 0); if (a.color) C.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); } var x = o.geometry.index; if (x) for (i = 0; i < x.count; i++) I.push(n + x.getX(i)); else for (i = 0; i < c; i++) I.push(n + i); n += c; G.remove(o); o.geometry.dispose(); });
      var b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); if (C.length) b.setAttribute('color', new T.Float32BufferAttribute(C, 3)); b.setIndex(I); var m = new T.Mesh(b, l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = true; m.userData.keep = 1; G.add(m); });
  }
  UL.full = function (def) { return def.id === 'ardennes'; }; // the circuits whose land has been rebuilt; the others get the new light only
  UL.track = function (group, def) {
    G = group; g = api.get(); road = null; trees = null; near = []; impS = null; if (UL.placesClear) UL.placesClear(); var t0 = performance.now();
    if (!UL.full(def)) { UL.convert(G); join(); UL.dirty(); return; }
    var fm = fence(); G.traverse(function (o) { if (o.isMesh && o.material && o.material.alphaTest === 0.45) { o.material = fm; o.userData.keep = 1; o.renderOrder = 3; } });
    g.treeMeshes.forEach(function (m) { G.remove(m); m.geometry.dispose(); }); g.treeMeshes.length = 0;
    field(); buildRoad(); buildKerbs(); buildBarriers(); buildLand(); plant(); if (UL.places) UL.places(G, g, { Buf: Buf, add: add, dirty: dirty, noise: noise, groundMat: groundMat, nearTo: nearTo });
    UL.convert(G); join(); UL.dirty(); UL.stats.build = Math.round(performance.now() - t0);
  };
  UL.hooks.view = function (cam, dt, still) { g = api.get(); if (road && road.N === g.N) paintLine(); if (trees) pickNear(cam); if (UL.placesView) UL.placesView(cam, dt); };
  UL.hooks.shadowFar = function (on) { if (!impS) return; impS.visible = on; near.forEach(function (m) { if (m) m.visible = !on; }); };
});

// Ultra graphics, what people built: pit building, tower, grandstands with a crowd, bridge, gantry, paddock and the grass at the roadside
(window.ApexUltraParts = window.ApexUltraParts || []).push(function (UL) {
  'use strict';
  var T = window.THREE, G, g, H, mod = null, mat = null, crowdMat = null, U = null, tuft = null;
  // one material for every building: the colour's fourth number says what it is made of
  function buildMat() {
    var m = new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide, roughness: 0.8, metalness: 0 }); m.userData.keep = 1;
    m.onBeforeCompile = function (sh) { UL.share(sh); sh.uniforms.nz = { value: H.noise };
      sh.vertexShader = 'attribute vec4 aCol; varying vec4 vCo; varying vec3 vP;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vCo = aCol; vec4 wq = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n wq = instanceMatrix * wq;\n#endif\n vP = (modelMatrix * wq).xyz;');
      sh.fragmentShader = 'uniform sampler2D nz; varying vec4 vCo; varying vec3 vP; float kM, kR, kL;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'float a = vCo.a; float pl = step(0.85, a), pm = step(0.55, a) * (1.0 - pl), bm = step(0.28, a) * (1.0 - pl - pm), lamp = 1.0 - step(0.07, a), gl = 1.0 - pl - pm - bm - lamp; kR = pl * 0.85 + pm * 0.42 + bm * 0.38 + gl * 0.06 + lamp; kM = bm * 0.75 + gl * 0.55; kL = lamp; float gr = texture2D(nz, vec2(vP.x + vP.z, vP.y) * 0.13).g; diffuseColor.rgb = vCo.rgb * mix(1.0, 0.80 + 0.40 * gr, pl + pm * 0.6 + bm * 0.6);')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kR * (0.85 + 0.3 * gr);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kM;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += kL * vec3(3.4, 3.2, 2.7);'); };
    m.customProgramCacheKey = function () { return 'ub'; }; return m;
  }
  function peopleMat() {
    var m = new T.MeshStandardMaterial({ map: UL.tex('crowd', { an: 4 }), alphaTest: 0.5, side: T.DoubleSide, roughness: 0.9 }); m.userData.keep = 1;
    m.onBeforeCompile = function (sh) { UL.share(sh); sh.vertexShader = 'attribute vec4 iC; attribute vec2 iD; uniform float uTime; varying float vTo;\n' + sh.vertexShader.replace('#include <uv_vertex>', 'float vr = floor(iD.x), ph = fract(iD.x) * 6.283; vUv = vec2((mod(vr, 8.0) + 0.01 + uv.x * 0.98) / 8.0, (1.0 - floor(vr / 8.0) + 0.01 + uv.y * 0.98) / 2.0);').replace('#include <begin_vertex>', 'vec3 F = cameraPosition - iC.xyz; F.y = 0.0; F = normalize(F); vec3 Rr = vec3(F.z, 0.0, -F.x); float hop = max(0.0, sin(uTime * 5.0 + ph) - 0.55) * 0.13 * step(0.7, fract(ph * 7.0)); vTo = 0.75 + 0.45 * fract(ph * 3.7); vec3 transformed = iC.xyz + Rr * position.x * iC.w * 0.947 * (fract(ph * 5.3) > 0.5 ? 1.0 : -1.0) + vec3(0.0, position.y * iC.w * 1.42 + hop, 0.0) + F * 0.12;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(cameraPosition.x - iC.x, 0.0, cameraPosition.z - iC.z) * vec3(0.02) + vec3(0.0, 0.55, 0.0));');
      sh.fragmentShader = 'varying float vTo;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= vTo; diffuseColor.a *= 1.15;').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;'); };
    m.customProgramCacheKey = function () { return 'uc'; }; return m;
  }
  function frameAt(i, s, off, y) { // a place beside the track: x along it, z away from it
    i = g.wrapI(i); var X = new T.Vector3(-s * g.TX[i], 0, -s * g.TZ[i]), Z = new T.Vector3(s * g.TZ[i], 0, -s * g.TX[i]);
    return new T.Matrix4().makeBasis(X, new T.Vector3(0, 1, 0), Z).setPosition(g.sideX(i, s * off), y === undefined ? g.PY[i] : y, g.sideZ(i, s * off));
  }
  function put(name, list, noShadow) { if (!mod[name] || !list.length) return; var m = new T.InstancedMesh(mod[name], mat, list.length); list.forEach(function (x, k) { m.setMatrixAt(k, x); }); m.frustumCulled = false; m.castShadow = !noShadow; m.receiveShadow = true; m.userData.keep = 1; m.name = name; G.add(m); return m; }
  function shift(m, x, y, z) { return m.clone().multiply(new T.Matrix4().makeTranslation(x, y, z)); }
  // small steel frames made on the spot
  function Frame() { this.p = []; this.c = []; }
  Frame.prototype.box = function (w, h, d, x, y, z, c, k, rot) { var b = new T.BoxGeometry(w, h, d); if (rot) b.applyMatrix4(rot); b.translate(x, y, z); this.p.push(b); this.c.push([c[0], c[1], c[2], k]); };
  Frame.prototype.bar = function (a, b, r, c, k) { var A = new T.Vector3().fromArray(a), B = new T.Vector3().fromArray(b), d = B.clone().sub(A), L = d.length(), q = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); this.box(r * 2, L, r * 2, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, c, k, q); };
  Frame.prototype.mesh = function () { var P = [], N = [], C = [], I = [], n = 0, me = this; this.p.forEach(function (b, k) { var p = b.attributes.position, q = b.attributes.normal, c = me.c[k]; for (var i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(q.getX(i), q.getY(i), q.getZ(i)); C.push(c[0], c[1], c[2], c[3]); } for (i = 0; i < b.index.count; i++) I.push(n + b.index.getX(i)); n += p.count; });
    var o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('aCol', new T.Float32BufferAttribute(C, 4)); o.setIndex(I); var m = new T.Mesh(o, mat); m.castShadow = m.receiveShadow = true; m.userData.keep = 1; return m; };
  var WH = [0.88, 0.88, 0.86], ST = [0.62, 0.64, 0.66], DK = [0.16, 0.17, 0.19];
  function truss(F, x0, x1, y, h, d, c) { // a box girder across the road
    [[0, 0], [h, 0], [0, d], [h, d]].forEach(function (q) { F.bar([x0, y + q[0], q[1] - d / 2], [x1, y + q[0], q[1] - d / 2], 0.06, c, 0.7); }); var n = Math.round((x1 - x0) / 1.4), s = (x1 - x0) / n;
    for (var i = 0; i < n; i++) { var a = x0 + i * s, b = a + s, u = i % 2; [-d / 2, d / 2].forEach(function (z) { F.bar([a, y + (u ? h : 0), z], [b, y + (u ? 0 : h), z], 0.035, c, 0.7); }); F.bar([a, y + h, u ? -d / 2 : d / 2], [b, y + h, u ? d / 2 : -d / 2], 0.03, c, 0.7); F.bar([a, y, -d / 2], [a, y, d / 2], 0.03, c, 0.7); }
  }
  function banner(text, w, h, bg, fg) { var cv = document.createElement('canvas'); cv.width = 2048; cv.height = Math.round(2048 * h / w); var x = cv.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = fg; x.font = 'italic 900 ' + Math.round(cv.height * 0.66) + 'px "Big Shoulders Display", Impact, "Arial Narrow", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, cv.width / 2, cv.height * 0.54, cv.width * 0.94); var t = new T.CanvasTexture(cv); t.anisotropy = UL.aniso(8); var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: 0.55 })); m.userData.keep = 1; m.receiveShadow = true; return m; }
  // the start lights' portal takes the place of the plain posts; the game's own banner stays on it
  UL.gantry = function (gr) {
    if (!mat) ready(); g = UL.api().get(); var e = g.W + g.K + 1; if (g.WA) e = g.WA[0] + g.K + 1; e += 0.6; var F = new Frame();
    gr.children.slice().forEach(function (c) { if (c.geometry.type === 'BoxGeometry') { gr.remove(c); c.geometry.dispose(); } else { c.position.set(0, 7.78, 0.76); c.rotation.y = 0; c.scale.set(0.92, 0.92, 1); } });
    [-e, e].forEach(function (x) { [[-0.5, -0.6], [0.5, -0.6], [-0.5, 0.6], [0.5, 0.6]].forEach(function (q) { F.bar([x + q[0], 0, q[1]], [x + q[0], 9.2, q[1]], 0.07, WH, 0.7); }); for (var y = 0; y < 9; y += 1.5) { [-0.6, 0.6].forEach(function (z) { F.bar([x - 0.5, y, z], [x + 0.5, y + 1.5, z], 0.035, WH, 0.7); }); [-0.5, 0.5].forEach(function (d) { F.bar([x + d, y, -0.6], [x + d, y + 1.5, 0.6], 0.035, WH, 0.7); }); } F.box(1.5, 0.5, 1.7, x, 0.05, 0, [0.6, 0.6, 0.58], 1); });
    truss(F, -e - 0.5, e + 0.5, 6.5, 2.6, 1.2, WH); F.box(7.4, 1.5, 0.3, 0, 5.75, 0.75, DK, 0.7);
    for (var k = 0; k < 5; k++) for (var r = 0; r < 2; r++) { var lx = -2.8 + k * 1.4; F.box(1.0, 0.62, 0.06, lx, 5.42 + r * 0.68, 0.93, [0.05, 0.05, 0.06], 0.7); }
    var me = F.mesh(); gr.add(me); var lg = new T.CircleGeometry(0.24, 18), lm = new T.MeshStandardMaterial({ color: 0x4a0d0a, roughness: 0.3, emissive: 0x200000 }); for (k = 0; k < 5; k++) for (r = 0; r < 2; r++) { var d = new T.Mesh(lg, lm); d.position.set(-2.8 + k * 1.4, 5.42 + r * 0.68, 0.97); d.userData.keep = 1; gr.add(d); } lm.userData.keep = 1;
  };
  function ready() { U = UL.U(); mod = UL.model('places') || {}; Object.keys(mod).forEach(function (k) { mod[k].setAttribute('aCol', mod[k].attributes.color); mod[k].deleteAttribute('color'); }); H = H || { noise: U.uCloud.value }; mat = buildMat(); crowdMat = peopleMat(); }

  UL.places = function (grp, geo, help) {
    G = grp; g = geo; H = help; if (!mat) ready(); var r = UL.rng(5517), N = g.N, st = g.LEN / N, ps = -g.PS, people = [], i, k;
    // ---- pits
    var pits = [], gF = Math.max(g.P0 + g.PTAP, g.PB - Math.round(330 / st)), gT = Math.min(g.P1 - g.PTAP, g.PB + Math.round(40 / st)), len = (gT - gF) * st, nb = Math.floor(len / 12), off = -g.PAD_OUT + 0.6;
    for (k = 0; k < nb; k++) { var fi = gF + (k + 0.5) * 12 / st; pits.push(frameAt(Math.round(fi), ps, off)); }
    put('pit', pits); if (nb) { var aM = pits[0], bM = pits[nb - 1], flip = g.PS > 0 ? 1 : 1, xa = shift(aM, -6, 0, 0), xb = shift(bM, 6.4, 0, 0), xc = shift(aM, 6.4, 0, 0), xd = shift(bM, -6, 0, 0); put('pitend', ps * 1 < 0 ? [xa, xb] : [xc, xd]);
      put('tower', [frameAt(Math.round(gT + 9 / st), ps, off + 1.5)]); }
    // people on the terrace and the balcony
    pits.forEach(function (m) { for (var q = 0; q < 11; q++) { var v = new T.Vector3(-5.6 + r() * 11.2, r() < 0.6 ? 7.85 : 4.38, 0); v.z = v.y > 6 ? -1.3 + r() * 1.6 : -1.15 + r() * 0.6; v.applyMatrix4(m); people.push([v.x, v.y + 0.32, v.z, 1.0]); } });
    // paddock behind: lorries nose to tail, tents
    var vans = [], tents = []; for (k = 0; k < nb; k++) { var f2 = Math.round(gF + (k + 0.5) * 12 / st); [27, 44].forEach(function (d, row) { var m = frameAt(f2, ps, off + d), p = new T.Vector3().setFromMatrixPosition(m), nn = help.nearTo(p.x, p.z); if (nn[0] < 14 || !g.inPitR(nn[1], 12)) return; p.y = g.terrainAt(p.x, p.z); m.setPosition(p.x, p.y + 0.05, p.z); if (row === 0 ? r() < 0.8 : r() < 0.3) vans.push(m.clone().multiply(new T.Matrix4().makeRotationY(Math.PI / 2))); else tents.push(m); }); }
    put('van', vans); 
    // ---- grandstands, on the same spots as the game's own
    var bays = [], ends = [], stands = [];
    (g.ENV.stands || []).forEach(function (sd) {
      var i = Math.round(sd[0] * N) % N, L = sd[1], D = 11.8; function so(s) { var ro = s > 0 ? g.ROP[i] : g.RON[i]; return g.W + g.K + (g.inPitR(i, 4) && s * g.PS < 0 ? ro + 14 : ro) + 5; }
      function fits(s, n) { var o = so(s), m = frameAt(i, s, o), v = new T.Vector3(); for (var x = -n * 4; x <= n * 4 + 0.1; x += 4) for (var z = -1; z <= 12; z += 3) { v.set(x, 0, z).applyMatrix4(m); if (help.nearTo(v.x, v.z)[0] < (z < 0 ? 1.2 : 3)) return false; } return true; }
      var want = Math.max(3, Math.round(L * 1.25 / 8)), n = want, s = 0, t = sd[2] ? [sd[2] * g.PS] : [g.OUTS[i], -g.OUTS[i]]; for (; n >= 3 && !s; n--) for (var q = 0; q < t.length; q++) if (fits(t[q], n)) { s = t[q]; n++; break; } if (!s) return;
      var base = frameAt(i, s, so(s), g.PY[i] - 0.35);
      stands.push([base, n]); for (var b = 0; b < n; b++) { var m = shift(base, (b - (n - 1) / 2) * 8, 0, 0); bays.push(m);
        for (var row = 0; row < 12; row++) for (var c = 0; c < 13; c++) { var x = -4 + 0.28 + c * 0.54; if (x > 3.05 || r() > 0.80 - 0.02 * row) continue; var v = new T.Vector3(x, 1.0 + row * 0.46 + 0.40, row * 0.84 + 0.42).applyMatrix4(m); people.push([v.x, v.y, v.z, 0.98 + 0.12 * r()]); } }
      ends.push(shift(base, -n * 4, 0, 0), shift(base, n * 4, 0, 0));
    });
    put('stand', bays); put('standend', ends);
    // ---- fans on the grass banks, camera towers at the corners, tents behind the fans
    var cams = [], RR = N / 100; [[11.4, 15], [16.5, 20], [33, 38], [40.5, 43], [52, 56], [61.5, 65], [71, 74], [81, 84], [93, 96.5]].forEach(function (z) { [1, -1].forEach(function (s) { for (var q = Math.round(z[0] * RR); q < z[1] * RR; q++) { var i = q % N, ro = s > 0 ? g.ROP[i] : g.RON[i], dens = 0.55 + 0.45 * Math.sin(q * 0.21 + s); for (var j = 0; j < 3; j++) { if (r() > dens * 0.75) continue; var o = g.W + g.K + ro + 2.2 + r() * r() * 7, x = g.sideX(i, s * o), zz = g.sideZ(i, s * o), nn = help.nearTo(x, zz); if (nn[0] < 1.6) continue; people.push([x + r() - 0.5, g.terrainAt(x, zz) + 0.36, zz + r() - 0.5, 1.12 + 0.14 * r()]); } } }); });
    [4.4, 13.0, 16.2, 33.4, 37.4, 53.6, 63, 72.4, 82.5, 95].forEach(function (f, n) { var i = Math.round(f * RR) % N, s = g.OUTS[i], ro = s > 0 ? g.ROP[i] : g.RON[i], o = g.W + g.K + ro + 3.6, m = frameAt(i, s, o), p = new T.Vector3().setFromMatrixPosition(m), nn = help.nearTo(p.x, p.z); if (nn[0] < 2.2 || stands.some(function (q) { return new T.Vector3().setFromMatrixPosition(q[0]).distanceTo(p) < 45; })) return; m.setPosition(p.x, g.terrainAt(p.x, p.z) - 0.05, p.z); cams.push(m); });
    put('camtower', cams); put('tent', tents);
    // ---- a bridge for the fans over the Kemmel straight
    (function () { var i = Math.round(0.245 * N), e = Math.max(g.ROP[i], g.RON[i]) + (g.WA ? g.WA[i] : g.W) + g.K + 1.5, F = new Frame(), y = 6.6; if (g.RAD[i] < 200) return;
      truss(F, -e, e, y, 2.9, 3.0, WH); F.box(2 * e, 0.16, 2.9, 0, y + 0.1, 0, [0.5, 0.5, 0.5], 1); F.box(2 * e + 0.6, 0.12, 3.5, 0, y + 3.0, 0, WH, 0.7); [-e, e].forEach(function (x) { F.box(0.6, y + 3, 0.6, x, (y + 3) / 2 - 1, -1.2, [0.7, 0.7, 0.68], 1); F.box(0.6, y + 3, 0.6, x, (y + 3) / 2 - 1, 1.2, [0.7, 0.7, 0.68], 1); var sx = x > 0 ? 1 : -1; for (var k = 0; k < 12; k++) F.box(0.62, 0.12, 2.2, x + sx * (0.6 + k * 0.6), y - 0.1 - k * 0.6, 0, ST, 0.4); F.bar([x + sx * 0.4, y, -1.1], [x + sx * 7.8, -0.8, -1.1], 0.1, WH, 0.7); F.bar([x + sx * 0.4, y, 1.1], [x + sx * 7.8, -0.8, 1.1], 0.1, WH, 0.7); });
      var gr = new T.Group(); gr.add(F.mesh()); [1, -1].forEach(function (s) { var b = banner('APEX DUSK GRAND PRIX', Math.min(2 * e - 1, 26), 2.0, s > 0 ? '#c8281e' : '#17326f', '#ffffff'); b.position.set(0, y + 1.4, s * 1.62); if (s < 0) b.rotation.y = Math.PI; gr.add(b); }); gr.position.set(g.PX[i], g.PY[i], g.PZ[i]); gr.rotation.y = g.headingAt(i); G.add(gr); })();
    // ---- crowd
    var n = people.length, C = new Float32Array(n * 4), D = new Float32Array(n * 2); people.forEach(function (p, i) { C.set(p, i * 4); D[i * 2] = Math.floor(r() * 16) + r() * 0.98; });
    var q = new T.PlaneGeometry(1, 1); q.translate(0, 0.27, 0); var ge = new T.InstancedBufferGeometry(); ge.index = q.index; ge.attributes.position = q.attributes.position; ge.attributes.normal = q.attributes.normal; ge.attributes.uv = q.attributes.uv; ge.setAttribute('iC', new T.InstancedBufferAttribute(C, 4)); ge.setAttribute('iD', new T.InstancedBufferAttribute(D, 2)); ge.instanceCount = n;
    var cm = new T.Mesh(ge, crowdMat); cm.frustumCulled = false; cm.receiveShadow = true; cm.userData.keep = 1; G.add(cm); UL.stats.people = n;
    // ---- flags on the stands and the pit roof
    var fl = []; stands.forEach(function (s) { for (var b = 0; b <= s[1]; b++) fl.push(new T.Vector3((b - s[1] / 2) * 8, 13.2, -2.9).applyMatrix4(s[0])); }); pits.forEach(function (m) { fl.push(new T.Vector3(0, 11.05, 3).applyMatrix4(m)); }); flags(fl);
    // ---- the pit lane's own surface
    G.traverse(function (o) { if (o.isMesh && o.receiveShadow && !o.userData.keep && o.material.vertexColors && o.material.isMeshLambertMaterial && !o.castShadow) { o.material = padMat(); o.userData.keep = 1; } });
    grass();
  };
  function flags(list) {
    var pole = new T.CylinderGeometry(0.035, 0.05, 4.2, 6); pole.translate(0, 2.1, 0); var pm = new T.InstancedMesh(pole, new T.MeshStandardMaterial({ color: 0xd8dadc, roughness: 0.4, metalness: 0.5 }), list.length), fg = new T.PlaneGeometry(1.9, 1.15, 10, 3); fg.translate(0.97, 3.55, 0); var cols = [[0.75, 0.05, 0.04], [0.95, 0.80, 0.08], [0.05, 0.05, 0.06], [0.08, 0.2, 0.6], [0.92, 0.92, 0.9]];
    var fm = new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide, roughness: 0.8 }); fm.userData.keep = pm.material.userData.keep = 1; fm.onBeforeCompile = function (sh) { UL.share(sh); sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 o = instanceMatrix[3].xyz; float k = position.x / 1.9, w = sin(uTime * 7.0 - k * 6.5 + o.x) * k; transformed.z += w * 0.20; transformed.y += -k * k * 0.18 + w * 0.05; objectNormal.x += cos(uTime * 7.0 - k * 6.5 + o.x) * k * 0.7; vNormal = normalize(normalMatrix * mat3(instanceMatrix) * objectNormal);'); }; fm.customProgramCacheKey = function () { return 'uf'; };
    var me = new T.InstancedMesh(fg, fm, list.length), M = new T.Matrix4(), c = new T.Color(); list.forEach(function (p, k) { M.makeRotationY(-0.6).setPosition(p.x, p.y - 0.4, p.z); pm.setMatrixAt(k, M); me.setMatrixAt(k, M); var q = cols[k % 5]; me.setColorAt(k, c.setRGB(Math.pow(q[0], 0.4545), Math.pow(q[1], 0.4545), Math.pow(q[2], 0.4545))); });
    [pm, me].forEach(function (m) { m.frustumCulled = false; m.userData.keep = 1; G.add(m); });
  }
  function padMat() {
    var m = H.groundMat({ PAD: '' }), f = m.onBeforeCompile; m.side = T.DoubleSide; // the pit lane keeps the game's painted colours, over real asphalt
    m.onBeforeCompile = function (sh) { f.call(m, sh); sh.vertexShader = 'attribute vec3 color; varying vec3 vPc;\n' + sh.vertexShader.replace('vA = aA; vB = aB; vDd = aD;', 'vPc = color; vA = vec4(0.0, position.x + position.z, 99.0, 1.0); vB = vec4(0.0); vDd = vec2(50.0, 0.0);').replace('attribute vec4 aA, aB; attribute vec2 aD;', ''); sh.fragmentShader = 'varying vec3 vPc;\n' + sh.fragmentShader.replace('diffuseColor.rgb = col * (0.55 + 0.45 * gAO);', 'float pw = smoothstep(0.35, 0.6, max(vPc.r, vPc.g)); diffuseColor.rgb = mix(col * 0.92, vPc * (0.8 + 0.3 * n3.g), pw) * (0.55 + 0.45 * gAO);'); };
    m.customProgramCacheKey = function () { return 'upad'; }; return m;
  }

  // ---------------------------------------------------------------- grass blades beside the road, only near the camera
  var CAP = 14000, tufts = null, tAt = new T.Vector3(1e9, 0, 0), tFwd = new T.Vector3(0, 0, -1), gFwd = new T.Vector3();
  function grass() {
    CAP = UL.lite ? 3000 : UL.touch ? 7000 : 14000;
    var BLADES = UL.lite ? 6 : UL.touch ? 8 : 11;
    var b = [], u = [], n = [], ix = [], r = UL.rng(77), c = 0; for (var k = 0; k < BLADES; k++) { var a = r() * 6.283, x = (r() - 0.5) * 0.42, z = (r() - 0.5) * 0.42, h = 0.10 + 0.12 * r(), w = UL.lite ? 0.011 + 0.005 * r() : UL.touch ? 0.008 + 0.004 * r() : 0.007 + 0.004 * r(), lx = Math.cos(a) * h * 0.55, lz = Math.sin(a) * h * 0.55, sx = -Math.sin(a) * w, sz = Math.cos(a) * w; b.push(x - sx, 0, z - sz, x + sx, 0, z + sz, x + lx * 0.4 + sx * 0.7, h * 0.62, z + lz * 0.4 + sz * 0.7, x + lx * 0.4 - sx * 0.7, h * 0.62, z + lz * 0.4 - sz * 0.7, x + lx, h, z + lz); [0, 0, 0.62, 0.62, 1].forEach(function (t) { u.push(k / BLADES, t); n.push(0, 1, 0); }); ix.push(c, c + 1, c + 2, c, c + 2, c + 3, c + 3, c + 2, c + 4); c += 5; }
    var ge = new T.InstancedBufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(b, 3)); ge.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); ge.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); ge.setIndex(ix); ge.setAttribute('iG', new T.InstancedBufferAttribute(new Float32Array(CAP * 4), 4)); ge.instanceCount = 0;
    if (!tuft) { tuft = new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide, roughness: 0.75 }); tuft.userData.keep = 1; tuft.defines = Object.assign(tuft.defines || {}, { USE_UV: '', ULTRA_LEAF: 'reflectedLight.directDiffuse += directLight.color * material.diffuseColor * vec3(0.9, 1.1, 0.4) * 0.35 * pow(max(dot(-geometry.viewDir, directLight.direction), 0.0), 2.0);' });
      tuft.onBeforeCompile = function (sh) { UL.share(sh); sh.uniforms.nz = { value: H.noise }; sh.vertexShader = 'attribute vec4 iG; uniform float uTime; varying vec2 vGu; varying vec3 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'float an = iG.w * 6.283, ca = cos(an), sa = sin(an); float fd = 1.0 - smoothstep(16.0, 26.0, distance(iG.xyz, cameraPosition)); vec3 transformed = vec3(position.x * ca - position.z * sa, position.y * (0.7 + 0.7 * fract(iG.w * 13.0)) * fd, position.x * sa + position.z * ca); transformed.x += sin(uTime * 2.3 + iG.x * 0.7) * 0.03 * uv.y; transformed += iG.xyz; vGu = uv; vP = transformed;');
        sh.fragmentShader = 'uniform sampler2D nz; varying vec2 vGu; varying vec3 vP;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec4 n1 = texture2D(nz, vP.xz * 0.0041), n2 = texture2D(nz, vP.xz * 0.027); vec3 tone = mix(vec3(0.86, 0.97, 0.88), vec3(1.20, 1.07, 0.84), smoothstep(0.30, 0.70, n1.r * 0.6 + n1.g * 0.4)) * (0.82 + 0.36 * n2.r); diffuseColor.rgb = mix(vec3(0.16, 0.22, 0.08), vec3(0.29, 0.37, 0.15), vGu.y) * tone * (0.85 + 0.3 * fract(vGu.x * 7.0));').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;'); };
      tuft.customProgramCacheKey = function () { return 'ut'; }; }
    tufts = new T.Mesh(ge, tuft); tufts.frustumCulled = false; tufts.receiveShadow = true; tufts.userData.keep = 1; G.add(tufts); tAt.set(1e9, 0, 0);
  }
  UL.placesClear = function () { tufts = null; };
  function sow(cam) { // blades stand on a fixed grid of spots, so they stay put as you drive past
    gFwd.set(0, 0, -1).applyQuaternion(cam.quaternion); gFwd.y = 0; if (gFwd.lengthSq() > 1e-4) gFwd.normalize();
    if (!tufts || (tAt.distanceTo(cam.position) < (UL.touch ? 5 : 4) && tFwd.dot(gFwd) > 0.96)) return; tAt.copy(cam.position); tFwd.copy(gFwd); var N = g.N, st = g.LEN / N, best = 1e12, bi = 0, i, k = 0, a = tufts.geometry.attributes.iG.array, cx = cam.position.x, cz = cam.position.z;
    for (i = 0; i < N; i += 3) { var dx = g.PX[i] - cx, dz = g.PZ[i] - cz, d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } } if (best > 60 * 60) { tufts.geometry.instanceCount = 0; return; }
    var span = Math.round(26 / st), PER = UL.lite ? 14 : UL.touch ? 36 : 60;
    for (var q = -span; q <= span && k < CAP; q++) { i = (bi + q + N) % N; for (var s = -1; s <= 1; s += 2) { if (s * g.PS < 0 && g.inPitR(i, 2)) continue; var ro = s > 0 ? g.ROP[i] : g.RON[i], as = s > 0 ? g.ASP[i] : g.ASN[i], gr = g.OUTS[i] === s && g.GRVL[i], lo = as > 0.25 ? as + 0.25 : 0.12, hi = gr ? Math.min(ro, Math.max(lo, 1.7)) : ro + 1.2; if (hi - lo < 0.2) continue; var h = i * 7919 + (s > 0 ? 13 : 4001);
        for (var j = 0; j < PER && k < CAP; j++) { h = (h * 16807 + 11) % 2147483647; var u = h / 2147483647; h = (h * 16807) % 2147483647; var v = h / 2147483647, o = lo + (hi - lo) * Math.pow(u, 1.25), e = g.W + g.K + o; if ((g.SAUS[i] & (s > 0 ? 1 : 2)) && o < g.SAUS_OUT + 0.1) continue; var j2 = (i + 1) % N; var x = g.sideX(i, s * e) * (1 - v) + g.sideX(j2, s * e) * v, z = g.sideZ(i, s * e) * (1 - v) + g.sideZ(j2, s * e) * v, ddx = x - cx, ddz = z - cz; if (ddx * ddx + ddz * ddz > 676) continue; if (UL.touch && ddx * gFwd.x + ddz * gFwd.z < -8) continue; a[k * 4] = x; a[k * 4 + 1] = g.PY[i] * (1 - v) + g.PY[j2] * v - 0.01; a[k * 4 + 2] = z; a[k * 4 + 3] = (h % 1000) / 1000; k++; } } }
    tufts.geometry.instanceCount = k; tufts.geometry.attributes.iG.needsUpdate = true; UL.stats.tufts = k;
  }
  UL.placesView = function (cam) { g = UL.api().get(); sow(cam); };
});

// Ultra graphics, the cars: same shapes and liveries, with paint, carbon, rubber and metal that answer to the light
(window.ApexUltraParts = window.ApexUltraParts || []).push(function (UL) {
  'use strict';
  var T = window.THREE;
  // dark parts seen edge-on mirror the bright sky as if nothing stood in its way, which drew a white line round the car
  function rim(m) {
    if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) return;
    m.onBeforeCompile = function (sh) { UL.share(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n { float ed = 1.0 - max(dot(geometry.normal, geometry.viewDir), 0.0); reflectedLight.indirectSpecular *= 1.0 - 0.72 * ed * ed * ed; }'); };
    m.customProgramCacheKey = function () { return 'rim'; };
  }
  function tune(m, kind) {
    var c = m && m.color;
    if (kind === 'satin') { m.userData.tuned = 1; m.roughness = 0.46; m.envMapIntensity = 0.8; m.clearcoat = 0.25; m.clearcoatRoughness = 0.3; if (c) c.setRGB(1.7, 1.7, 1.75); rim(m); m.needsUpdate = true; return; }
    if (kind === 'cloth') { m.userData.tuned = 1; m.roughness = 0.95; m.envMapIntensity = 0.9; if (c) c.setRGB(1.9, 1.9, 1.9); rim(m); m.needsUpdate = true; return; }
    if (!m || m.userData.tuned) return; m.userData.tuned = 1;
    if (kind === 'paint') { m.metalness = 0.22; m.roughness = 0.36; m.envMapIntensity = 1; if (m.clearcoat !== undefined) { m.clearcoat = 1; m.clearcoatRoughness = 0.035; } if (m.map) { m.map.anisotropy = UL.aniso(16); } }
    else if (kind === 'trim') {  m.metalness = 0.0; m.roughness = 0.5; m.envMapIntensity = 0.75; rim(m); if (c) c.setRGB(2.0, 2.0, 2.05); }
    else if (kind === 'glass') { m.metalness = 0.6; m.roughness = 0.04; m.envMapIntensity = 1.2; }
    else if (kind === 'rubber') { m.metalness = 0; m.roughness = 0.82; m.envMapIntensity = 0.55; rim(m); if (c) c.setRGB(1.5, 1.5, 1.5); }
    else if (kind === 'metal') { m.metalness = 0.75; m.roughness = 0.30; m.envMapIntensity = 1; if (c) c.setRGB(1.25, 1.25, 1.25); }
    m.needsUpdate = true;
  }
  var blobT = null; // the soft dark patch a car has under it even when the sun is hidden
  function blob(def) {
    if (!blobT) { var S = 64, d = new Uint8Array(S * S * 4); for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) { var a = Math.abs(x / 31.5 - 1), b = Math.abs(y / 31.5 - 1), q = Math.max(0, 1 - Math.pow(Math.pow(a, 3.2) + Math.pow(b, 3.2), 0.5)), o = (y * S + x) * 4; d[o + 3] = 255 * q * q * (3 - 2 * q); } blobT = new T.DataTexture(d, S, S, T.RGBAFormat); blobT.magFilter = blobT.minFilter = T.LinearFilter; blobT.needsUpdate = true; }
    var g = new T.PlaneGeometry((def && def.wid || 1.95) * 1.28, (def && def.len || 5) * 1.16); g.rotateX(-Math.PI / 2); var m = new T.Mesh(g, new T.MeshBasicMaterial({ map: blobT, color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.position.y = 0.022; m.renderOrder = 1; m.material.userData.keep = 1; return m;
  }
  UL.cars = [];
  UL.car = function (car, def) {
    UL.cars = UL.cars.filter(function (g) { return g.parent; }); UL.cars.push(car.group);
    UL.convert(car.group);
    car.group.traverse(function (o) {
      if (!o.isMesh || !o.material) return; var m = o.material; o.castShadow = o.castShadow || !!(m.isMeshStandardMaterial && !m.transparent); o.receiveShadow = !!m.isMeshStandardMaterial;
      var vc = o.geometry.attributes.color; if (vc && !o.geometry.userData.mr) { o.geometry.userData.mr = 1; for (var i = 0; i < vc.count; i++) if (Math.abs(vc.getX(i) - 0.6235) < 0.004 && Math.abs(vc.getZ(i) - 0.7843) < 0.004) vc.setXYZ(i, 0.24, 0.29, 0.34); } // mirror glass is darker than the sky it shows
      if (!m.isMeshStandardMaterial || m.userData.tuned) return;
      if (m.userData.kind) { if (m.userData.kind !== 'as is') tune(m, m.userData.kind); return; }
      if (m.isMeshPhysicalMaterial) tune(m, m.map || !m.metalness || m.metalness < 0.3 ? 'paint' : 'glass'); else if (m.vertexColors) tune(m, m.metalness >= 0.5 ? 'metal' : m.roughness > 0.75 ? 'rubber' : 'trim');
    });
    car.group.add(blob(def)); return car;
  };
});

// Apex Dusk, "Ultra" graphics: everything here runs only when the graphics level is Ultra.
// The game keeps its own world, rules and code; this file relights it, resurfaces it and finishes the picture.
//   ApexUltra.preload(done)  unpack the pictures and models, then start the game
//   ApexUltra.init(api)      patch the shaders, make the lights, sky and picture passes; gives back the hooks the game calls
window.ApexUltraMake = function () {
  'use strict';
  var T = window.THREE, A = {}, U = null, api = null, R = null, on = false;
  var isSoft = false;

  // ---------------------------------------------------------------- shared numbers every shader can read
  function makeUniforms() {
    return {
      uSunV: { value: new T.Vector3(0, 1, 0) }, uUpV: { value: new T.Vector3(0, 1, 0) }, uSunW: { value: new T.Vector3(0, 1, 0) },
      uCam: { value: new T.Vector3() }, uFogC: { value: new T.Color(0.6, 0.7, 0.8) }, uFogS: { value: new T.Color(1, 0.8, 0.5) },
      uFogP: { value: new T.Vector4(0.0011, 0.012, 0, 0.5) },          // density, fall with height, base height, sun glow
      uWet: { value: 0 }, uTime: { value: 0 }, uCloud: { value: null }, uCloudP: { value: new T.Vector4(0, 0, 1 / 900, 0.55) }, uLow: { value: 0 },
      uSunC: { value: new T.Color(3, 2.8, 2.4) }, uSkyA: { value: new T.Color(0.5, 0.6, 0.8) }
    };
  }

  // ---------------------------------------------------------------- shader edits that reach every material in the game
  function patchChunks() {
    var C = T.ShaderChunk;
    // the game's colours are authored by eye, in display values: turn them into light before lighting them
    C.alphatest_fragment += '\n#ifndef ULTRA_RAW\n  diffuseColor.rgb = pow(max(diffuseColor.rgb, 0.0), vec3(2.2));\n#endif\n';
    // haze: thicker low down, warmer toward the sun
    C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogV;\n#endif\n';
    C.fog_vertex = '#ifdef USE_FOG\n vFogV = mvPosition.xyz;\n#endif\n';
    C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; varying vec3 vFogV;\n' +
      ' uniform vec3 uSunV, uUpV, uCam, uFogC, uFogS; uniform vec4 uFogP;\n' +
      ' vec3 ultraFog(vec3 c, vec3 v) { float d = length(v); vec3 r = v / max(d, 1e-3); float dy = dot(r, uUpV) * d, h0 = uCam.y - uFogP.z;\n' +
      '   float k = uFogP.y * dy, f = abs(k) < 1e-3 ? 1.0 : (1.0 - exp(-k)) / k; float od = uFogP.x * d * exp(-uFogP.y * max(h0, 0.0)) * clamp(f, 0.0, 8.0);\n' +
      '   float s = max(dot(r, uSunV), 0.0); vec3 fc = uFogC + uFogS * (0.55 * pow(s, 5.0) + 0.9 * pow(s, 40.0)) * uFogP.w; return mix(fc, c, exp(-od)); }\n#endif\n';
    C.fog_fragment = '#ifdef USE_FOG\n #ifdef ULTRA_FOG0\n  gl_FragColor.rgb *= exp(-uFogP.x * length(vFogV));\n #else\n  gl_FragColor.rgb = ultraFog(gl_FragColor.rgb, vFogV);\n #endif\n#endif\n';
    // sunlight: a sharp shadow map round the car, a wide one beyond it, and cloud shadows that drift over the land
    C.shadowmap_pars_vertex += '\n#ifdef USE_SHADOWMAP\n varying vec3 vUW;\n#endif\n';
    C.shadowmap_vertex += '\n#ifdef USE_SHADOWMAP\n vUW = worldPosition.xyz;\n#endif\n';
    C.shadowmap_pars_fragment += '\n#ifdef USE_SHADOWMAP\n varying vec3 vUW; uniform sampler2D uCloud; uniform vec4 uCloudP; uniform float uLow;\n float ultraCloud() { float c = texture2D(uCloud, (vUW.xz + uCloudP.xy) * uCloudP.z).r; return 1.0 - uCloudP.w * smoothstep(0.50, 0.68, c); }\n' +
      ' #if NUM_DIR_LIGHT_SHADOWS > 1\n float ultraSun() { if (!receiveShadow) return ultraCloud(); vec3 c = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w; vec2 q = abs(c.xy - 0.5); float e = max(q.x, q.y);\n' +
      '   float n = 1.0, f = 1.0; if (e < 0.5) n = getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowBias, 1.0, vDirectionalShadowCoord[0]);\n' +
      '   if (e > 0.42 || uLow > 0.5) f = getShadow(directionalShadowMap[1], directionalLightShadows[1].shadowMapSize, directionalLightShadows[1].shadowBias, 1.0, vDirectionalShadowCoord[1]);\n' +
      '   return mix(min(n, max(f, 1.0 - uLow)), f, smoothstep(0.42, 0.495, e)) * ultraCloud(); }\n #else\n float ultraSun() { return 1.0; }\n #endif\n#endif\n';
    C.shadowmask_pars_fragment = 'float getShadowMask() {\n#ifdef USE_SHADOWMAP\n return ultraSun();\n#else\n return 1.0;\n#endif\n}\n';
    var a = C.lights_fragment_begin.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), b = C.lights_fragment_begin.indexOf('#if ( NUM_RECT_AREA_LIGHTS');
    C.lights_fragment_begin = C.lights_fragment_begin.slice(0, a) +
      '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )\n  DirectionalLight directionalLight = directionalLights[ 0 ];\n  getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );\n' +
      '  #ifdef USE_SHADOWMAP\n   directLight.color *= ultraSun();\n  #endif\n  #ifdef ULTRA_LEAF\n   ULTRA_LEAF\n  #endif\n  RE_Direct( directLight, geometry, material, reflectedLight );\n#endif\n' + C.lights_fragment_begin.slice(b);
    C.lights_fragment_maps = C.lights_fragment_maps.replace('iblIrradiance += getLightProbeIndirectIrradiance( geometry, maxMipLevel );', 'iblIrradiance += 1.3 * getLightProbeIndirectIrradiance( geometry, maxMipLevel );');
    // smoke and spray: lift them toward the viewer in depth, so the road doesn't cut them off in a hard line
    T.ShaderLib.sprite.vertexShader = T.ShaderLib.sprite.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', 'gl_Position = projectionMatrix * mvPosition; vec4 zq = projectionMatrix * (mvPosition + vec4(0.0, 0.0, min(2.2, -mvPosition.z * 0.4), 0.0)); gl_Position.z = zq.z / zq.w * gl_Position.w;');
    // give every material the shared numbers
    var P = T.Material.prototype; P.onBeforeCompile = function (sh) { share(sh); };
  }
  function share(sh) { for (var k in U) sh.uniforms[k] = U[k]; }
  function wrap(m) { // a material with its own shader edits keeps them and gets the shared numbers too
    if (!m || m.userData.ultra || !Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) return;
    var f = m.onBeforeCompile; m.userData.ultra = 1; m.onBeforeCompile = function (sh, r) { f.call(m, sh, r); share(sh); };
  }

  // ---------------------------------------------------------------- pictures and models packed into the page
  function preload(done, note) {
    var src = window.ULTRA_ASSETS || {}, names = Object.keys(src), left = names.length, bad = false;
    if (!left) return done(false);
    names.forEach(function (n) {
      var s = src[n];
      function ok() { if (!--left) done(!bad); else if (note) note(1 - left / names.length); }
      if (s.slice(0, 5) === 'data:') { var im = new Image(); im.onload = function () { A[n] = im; ok(); }; im.onerror = function () { bad = true; ok(); }; im.src = s; }
      else { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); A[n] = u.buffer; setTimeout(ok, 0); }
    });
  }
  // a model file: a JSON head (its length in the first four bytes) and then the packed arrays it points to
  function model(name) {
    var buf = A[name]; if (!buf) return null;
    var n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n + ((4 - ((4 + n) & 3)) & 3), out = {};
    var K = { f: Float32Array, H: Uint16Array, h: Int16Array, b: Int8Array, B: Uint8Array, I: Uint32Array };
    Object.keys(h).forEach(function (k) {
      var g = new T.BufferGeometry(); Object.keys(h[k].a).forEach(function (q) {
        var d = h[k].a[q], arr = new K[d[0]](buf.slice(base + d[1], base + d[1] + d[2] * K[d[0]].BYTES_PER_ELEMENT));
        if (q === 'position' && d[0] === 'h') { var s = h[k].s, o = h[k].o, f = new Float32Array(arr.length); for (var i = 0; i < f.length; i++) f[i] = arr[i] / 32767 * s[i % 3] + o[i % 3]; arr = f; d = ['f', 0, 0, 3, 0]; }
        if (q === 'index') g.setIndex(new T.BufferAttribute(arr, 1)); else g.setAttribute(q, new T.BufferAttribute(arr, d[3], !!d[4]));
      });
      out[k] = g;
    });
    return out;
  }
  function aniso(n) { var m = R ? R.capabilities.getMaxAnisotropy() : 1; return Math.min(self.lite ? Math.min(n, 4) : self.touch ? Math.min(n, 8) : n, m); }
  function tex(name, o) {
    o = o || {}; var t = new T.Texture(A[name] || null); t.needsUpdate = !!A[name];
    t.wrapS = o.rs ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.wrapT = o.rt ? T.RepeatWrapping : T.ClampToEdgeWrapping;
    if (o.nomip) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; } else t.anisotropy = aniso(o.an || 8);
    if (o.noflip) t.flipY = false; return t;
  }
  function pixels(img, w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; }
  function texArray(names, S) {
    if (self.lite) S = S / 2; // several tiles in one texture, so the ground needs only two of them
    var d = new Uint8Array(S * S * 4 * names.length); names.forEach(function (n, k) { if (A[n]) d.set(pixels(A[n], S, S), k * S * S * 4); });
    var t = new T.DataTexture2DArray(d, S, S, names.length); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping;
    t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso(8); t.needsUpdate = true; return t;
  }
  function rng(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function noiseTex(S) { // tiling noise: r soft hills, g finer, b finest, a white
    var d = new Uint8Array(S * S * 4), r = rng(7321);
    function oct(n) { var a = new Float32Array(n * n); for (var i = 0; i < a.length; i++) a[i] = r(); return function (x, y) { x *= n / S; y *= n / S; var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); var X1 = (x0 + 1) % n, Y1 = (y0 + 1) % n; x0 %= n; y0 %= n; return (a[y0 * n + x0] * (1 - fx) + a[y0 * n + X1] * fx) * (1 - fy) + (a[Y1 * n + x0] * (1 - fx) + a[Y1 * n + X1] * fx) * fy; }; }
    var o = [oct(4), oct(8), oct(16), oct(32), oct(64), oct(128)];
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) { var v = o.map(function (f) { return f(x, y); }), i = (y * S + x) * 4;
      d[i] = 255 * (v[0] * 0.42 + v[1] * 0.28 + v[2] * 0.17 + v[3] * 0.13); d[i + 1] = 255 * (v[2] * 0.45 + v[3] * 0.33 + v[4] * 0.22); d[i + 2] = 255 * (v[4] * 0.55 + v[5] * 0.45); d[i + 3] = 255 * r(); }
    var t = new T.DataTexture(d, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }

  // ---------------------------------------------------------------- the skies: colours by hand, clouds from the packed cloud maps
  // zen, hor: sky overhead and at the horizon; sun: sunlight; amb: light inside the clouds; all as light, not display values
  var SKIES = {
    day:  { map: 'cloud_day', el: 30, az: -35, zen: [0.075, 0.19, 0.50], hor: [0.50, 0.68, 0.90], sun: [1.50, 1.36, 1.10], amb: [0.50, 0.60, 0.76], I: 3.3, env: 1.0, gnd: [0.20, 0.20, 0.13], fog: [0.50, 0.63, 0.80], fd: 0.00085, fh: 0.010, glow: 0.5, exp: 0.86, shade: 0.62, grade: [1.02, 1.0, 0.98] },
    gold: { map: 'cloud_gold', el: 10, az: -28, zen: [0.10, 0.17, 0.38], hor: [0.95, 0.56, 0.33], sun: [1.9, 1.02, 0.46], amb: [0.42, 0.38, 0.50], I: 3.2, env: 1.05, gnd: [0.20, 0.13, 0.08], fog: [0.62, 0.42, 0.33], fd: 0.0012, fh: 0.012, glow: 0.8, exp: 0.98, shade: 0.4, grade: [1.04, 1.0, 0.95] },
    wet:  { map: 'cloud_wet', el: 40, az: -35, zen: [0.24, 0.28, 0.34], hor: [0.42, 0.47, 0.52], sun: [0.42, 0.44, 0.46], amb: [0.36, 0.41, 0.47], I: 0.55, env: 1.05, gnd: [0.10, 0.11, 0.09], fog: [0.40, 0.45, 0.50], fd: 0.0030, fh: 0.004, glow: 0.05, exp: 1.12, shade: 0, grade: [0.97, 1.0, 1.03] }
  };
  var sky = null, skyMat = null, envScene = null, envDome = null, envRT = null, pmrem = null, cur = SKIES.day, clouds = {};
  function V3(a) { return new T.Vector3(a[0], a[1], a[2]); }
  function skyDir(s) { var e = s.el * Math.PI / 180, z = s.az * Math.PI / 180; return new T.Vector3(Math.cos(z) * Math.cos(e), Math.sin(e), Math.sin(z) * Math.cos(e)); }
  function makeSky() {
    skyMat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { zen: { value: new T.Vector3() }, hor: { value: new T.Vector3() }, sunC: { value: new T.Vector3() }, amb: { value: new T.Vector3() }, sunD: { value: new T.Vector3(0, 1, 0) }, cl: { value: null }, disc: { value: 1 }, gnd: { value: new T.Vector3(0.17, 0.17, 0.12) }, over: { value: 0 }, fogC: { value: new T.Vector3() } },
      vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p; }',
      fragmentShader: 'varying vec3 vD; uniform vec3 zen, hor, sunC, amb, sunD, gnd, fogC; uniform sampler2D cl; uniform float disc, over;\n' +
        'void main() { vec3 d = normalize(vD); float y = max(d.y, 0.0), mu = max(dot(d, sunD), 0.0);\n' +
        ' vec3 s = mix(zen, hor, exp(-y * 5.0)); s = mix(s, hor * 1.12, exp(-y * 22.0) * 0.6); s += sunC * (0.10 * pow(mu, 6.0) + 0.22 * pow(mu, 48.0)) * (1.0 - over * 0.7);\n' +
        ' vec2 uv = vec2(atan(d.z, d.x) / 6.2831853, sqrt(asin(clamp(y, 0.0, 1.0)) / 1.5707963)); if (uv.x < 0.0) uv.x += 1.0;\n' +
        ' vec3 c = texture2D(cl, uv).rgb; float L = c.r * c.r * 1.6, Am = c.g * c.g;\n' +
        ' if (disc > 0.5) s += sunC * (60.0 * smoothstep(0.99990, 0.99996, mu) + 5.0 * pow(mu, 3000.0) + 0.9 * pow(mu, 380.0)) * (1.0 - over);\n' +
        ' s = s * c.b + sunC * L * 2.1 + amb * Am * 1.45; s = mix(s, fogC, exp(-y * 26.0) * 0.75);\n' +
        ' if (d.y < 0.0) s = mix(s, gnd, smoothstep(0.0, -0.06, d.y));\n gl_FragColor = vec4(min(s, vec3(90.0)), 1.0);\n #include <encodings_fragment>\n }'
    });
    sky = new T.Mesh(new T.SphereGeometry(1, 48, 32), skyMat); sky.scale.setScalar(4000); sky.frustumCulled = false; sky.renderOrder = -20; sky.userData.keep = 1; api.scene.add(sky);
    envScene = new T.Scene(); envDome = new T.Mesh(sky.geometry, skyMat.clone()); envDome.scale.setScalar(50); envScene.add(envDome);
    pmrem = new T.PMREMGenerator(R);
  }
  function setSky(s) {
    cur = s; if (!clouds[s.map]) { clouds[s.map] = tex(s.map, { nomip: 1, rs: 1 }); }
    var dir = skyDir(s);
    [skyMat, envDome.material].forEach(function (m, k) {
      var u = m.uniforms; u.zen.value.fromArray(s.zen); u.hor.value.fromArray(s.hor); u.sunC.value.fromArray(s.sun); u.amb.value.fromArray(s.amb); u.sunD.value.copy(dir); u.cl.value = clouds[s.map]; u.over.value = s === SKIES.wet ? 1 : 0; u.disc.value = k ? 0 : 1; if (s.gnd) u.gnd.value.fromArray(s.gnd); u.fogC.value.fromArray(s.fog);
    });
    U.uFogC.value.fromArray(s.fog); U.uFogS.value.fromArray(s.sun); U.uFogP.value.set(s.fd, s.fh, -10, s.glow);
    U.uSunW.value.copy(dir); U.uSunC.value.fromArray(s.sun).multiplyScalar(s.I / 1.5); U.uSkyA.value.fromArray(s.amb); U.uCloudP.value.w = s.shade; U.uWet.value = s === SKIES.wet ? 1 : 0; U.uLow.value = s.el < 20 ? 1 : 0; // a low sun throws the shadows of far trees into the near map, which doesn't hold them
    api.sunLight.color.fromArray(s.sun); api.sunLight.intensity = s.I / 1.5; api.hemiLight.intensity = 0;
    var old = envRT; envRT = pmrem.fromScene(envScene, 0, 0.1, 100); if (old) old.dispose(); api.scene.environment = envRT.texture;
  }

  // ---------------------------------------------------------------- picture passes
  var rt = null, half = null, half2 = null, mips = [], rays = null, rays2 = null, passes = {}, qs, qc, qm, scale = 1, W = 0, H = 0, maxW = 0, maxH = 0, curW = 0, curH = 0, FX = { ao: 1, mb: 1, rays: 1 };
  var uvS = new T.Vector2(1, 1), uvMin = new T.Vector2(), uvMax = new T.Vector2(1, 1), uvMinH = new T.Vector2(), uvMaxH = new T.Vector2(1, 1), unitS = new T.Vector2(1, 1), mipMin = new T.Vector2(), mipMax = new T.Vector2(1, 1);
  var stats = { scale: 1, calls: 0, tris: 0 };
  function pass(fs, u, defs) {
    if (self.touch) fs = 'precision highp sampler2D;\n' + fs; // phones read depth too coarsely unless told
    return new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, defines: defs || {}, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'varying vec2 vUv;\n' + fs });
  }
  function draw(m, target) { qm.material = m; R.setRenderTarget(target || null); R.render(qs, qc); }
  function RT(w, h, o) { return new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), Object.assign({ type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false }, o || {})); }
  var DEPTH = 'uniform sampler2D tD; uniform mat4 pInv; uniform vec2 uScale, uMin, uMax; vec3 vpos(vec2 u) { float z = texture2D(tD, clamp(u * uScale, uMin, uMax)).x; vec4 p = pInv * vec4(vec3(u, z) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }\n';
  function makePasses() {
    qs = new T.Scene(); qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    qm = new T.Mesh(g); qm.frustumCulled = false; qs.add(qm);
    var P = passes, v2 = function () { return { value: new T.Vector2() }; }, t = function () { return { value: null }; }, m4 = function () { return { value: new T.Matrix4() }; };
    var su = { value: uvS }, sMn = { value: uvMin }, sMx = { value: uvMax }, sMnH = { value: uvMinH }, sMxH = { value: uvMaxH };
    // contact shade: how closed-in each spot is, from the depth picture, at half size
    // (every depth reading is tied to the middle of its own pixel: half a pixel off, and flat ground shades itself in bands)
    var aoA = self.touch ? 2 : 3, aoStep = self.touch ? 3 : 4, aoRot = self.touch ? '1.5707963' : '3.14159', aoDa = self.touch ? '1.5707963' : '1.0472', aoDiv = self.touch ? '4.0' : '6.0';
    P.ao = pass(DEPTH + 'uniform vec2 px; uniform float fr; uniform float pk;\nvec3 vp(vec2 u) { return vpos((floor(u / px) + 0.5) * px); }\nfloat ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }\n' +
      'void main() { vec2 o = (floor(vUv / px - 0.25) + 0.5) * px; float z0 = texture2D(tD, clamp(o * uScale, uMin, uMax)).x; if (z0 >= 1.0) { gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0); return; } vec3 P = vp(o); float dist = -P.z; if (dist > 220.0) { gl_FragColor = vec4(1.0, dist, 0.0, 1.0); return; }\n' +
      ' vec3 r = vp(o + vec2(px.x, 0.0)) - P, l = P - vp(o - vec2(px.x, 0.0)), u = vp(o + vec2(0.0, px.y)) - P, d = P - vp(o - vec2(0.0, px.y));\n' +
      ' vec3 dx = abs(r.z) < abs(l.z) ? r : l, dy = abs(u.z) < abs(d.z) ? u : d; vec3 N = normalize(cross(dx, dy)), V = -normalize(P);\n' +
      ' float rad = mix(0.55, 2.4, clamp(dist / 60.0, 0.0, 1.0)), sr = min(rad * pk / dist, 0.16), rot = ign(gl_FragCoord.xy) * ' + aoRot + ', j = ign(gl_FragCoord.yx + 7.0), occ = 0.0;\n' +
      ' for (int a = 0; a < ' + aoA + '; a++) { float an = rot + float(a) * ' + aoDa + '; vec2 dr = vec2(cos(an), sin(an)) * vec2(px.x / px.y, 1.0);\n' +
      '  for (int s = -1; s <= 1; s += 2) { float h = 0.0; for (int i = 0; i < ' + aoStep + '; i++) { float q = (float(i) + 0.3 + 0.7 * j) / ' + aoStep + '.0; q *= q; vec3 S = vp(o + dr * float(s) * (sr * q + 1.5 * px.y)) - P; float L = length(S); float c = dot(S, N) / max(L, 1e-4); h = max(h, (c - 0.06 - 0.0012 * dist) * (1.0 - smoothstep(rad * 0.35, rad, L))); } occ += h; } }\n' +
      ' float ao = clamp(1.0 - occ / ' + aoDiv + ' * 1.55, 0.0, 1.0); gl_FragColor = vec4(ao, dist, 0.0, 1.0); }', { tD: t(), pInv: m4(), px: v2(), fr: { value: 0 }, pk: { value: 1 }, uScale: su, uMin: sMn, uMax: sMx });
    var bR = self.touch ? 2 : 3, bK = self.touch ? '0.22' : '0.12';
    P.blur = pass('uniform sampler2D tA; uniform vec2 dir, uScale, uMinH, uMaxH;\nvoid main() { vec2 c = texture2D(tA, clamp(vUv * uScale, uMinH, uMaxH)).rg; float s = c.r, w = 1.0; for (int i = -' + bR + '; i <= ' + bR + '; i++) { if (i == 0) continue; vec2 q = texture2D(tA, clamp((vUv + dir * float(i)) * uScale, uMinH, uMaxH)).rg; float k = exp(-float(i * i) * ' + bK + ') * exp(-abs(q.g - c.g) / (0.03 * c.g + 0.05)); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }', { tA: t(), dir: v2(), uScale: su, uMinH: sMnH, uMaxH: sMxH });
    // movement blur: where was this spot one frame ago? cars carry their own movement
    var mbTaps = self.touch ? 7 : 11, ssrSteps = self.lite ? 13 : self.touch ? 20 : 26, ssrGrow = self.lite ? '1.38' : self.touch ? '1.21' : '1.17';
    P.mb = pass(DEPTH + 'uniform mat4 pMat; uniform sampler2D tC, tA; uniform mat4 vInv, prevVP; uniform mat4 cInv[6]; uniform mat4 cPrev[6]; uniform vec4 cBox[6]; uniform float amt, aoK, wet, t; uniform vec2 size, uMinH, uMaxH; uniform vec3 upV;\n' +
      'float ign(vec2 p);\nvec2 cu(vec2 u) { return clamp(u * uScale, uMin, uMax); }\n' +
      'vec3 mirror(vec3 c, float m, vec3 wp, vec3 P) { vec3 V = normalize(P); vec2 rp = wp.xz * 2.2; vec3 n = normalize(upV + 0.012 * vec3(sin(rp.x * 5.0 + t * 9.0) + sin(rp.y * 7.0 - t * 7.0), 0.0, sin(rp.y * 6.0 + t * 8.0)) ); vec3 r = reflect(V, n); if (r.z > 0.0) return c; float fr = 0.05 + 0.95 * pow(1.0 - max(dot(-V, n), 0.0), 4.0); float j = ign(gl_FragCoord.xy), s = 0.25 + 0.012 * -P.z; vec3 hit = vec3(0.0); float ok = 0.0; vec3 q = P;\n' +
      '  for (int i = 0; i < ' + ssrSteps + '; i++) { q += r * s * (i == 0 ? j : 1.0); s *= ' + ssrGrow + '; vec4 pr = pMat * vec4(q, 1.0); vec2 u = pr.xy / pr.w * 0.5 + 0.5; if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) break; float z = vpos(u).z; if (q.z < z - 0.02 && q.z > z - s * 2.2 - 0.4) { hit = min(texture2D(tC, cu(u)).rgb, vec3(4.0)); ok = 1.0 - smoothstep(0.75, 1.0, abs(u.x * 2.0 - 1.0)); break; } }\n' +
      '  return mix(c, hit, ok * m * clamp(fr * 1.6 + 0.10, 0.0, 0.85)); }\n' +
      'float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }\nfloat ink(vec2 u, vec3 c) { float a = texture2D(tA, clamp(u * uScale, uMinH, uMaxH)).r; float l = dot(c, vec3(0.3, 0.6, 0.1)); return mix(1.0, a, aoK * (1.0 - 0.55 * smoothstep(0.3, 1.6, l))); }\n' +
      'void main() { vec4 c4 = texture2D(tC, cu(vUv)); vec3 c = c4.rgb; c *= ink(vUv, c); vec3 P0 = vpos(vUv); if (wet > 0.5 && c4.a < 0.97) { vec4 wq = vInv * vec4(P0, 1.0); c = mirror(c, (1.0 - c4.a) / 0.9, wq.xyz, P0); } if (amt <= 0.0) { gl_FragColor = vec4(c, 1.0); return; }\n' +
      ' vec4 w = vInv * vec4(P0, 1.0); vec4 q = w; for (int i = 0; i < 6; i++) { if (cBox[i].w < 0.5) continue; vec3 l = (cInv[i] * w).xyz; if (abs(l.x) < cBox[i].x && l.y > -0.08 && l.y < cBox[i].y && abs(l.z) < cBox[i].z) { q = cPrev[i] * vec4(l, 1.0); break; } }\n' +
      ' vec4 p = prevVP * q; vec2 v = (vUv - (p.xy / p.w * 0.5 + 0.5)) * amt; float m = length(v * size); if (p.w <= 0.0 || m < 0.6) { gl_FragColor = vec4(c, 1.0); return; } float mx = size.y * 0.022; if (m > mx) v *= mx / m;\n' +
      ' float j = ign(gl_FragCoord.xy) - 0.5; vec3 s = c; float n = 1.0, z0 = -P0.z, top = max(max(c.r, max(c.g, c.b)) * 3.0, 1.2); for (int i = 0; i < ' + mbTaps + '; i++) { vec2 u = vUv + v * ((float(i) + j * 0.8 + 0.5) / ' + mbTaps + '.0 - 0.5); float zs = -vpos(u).z, same = max(smoothstep(0.90, 0.97, zs / z0), smoothstep(22.0, 50.0, zs)); vec3 k = texture2D(tC, cu(u)).rgb; k = min(k, vec3(top)); s += k * ink(u, k) * same; n += same; } gl_FragColor = vec4(s / n, 1.0); }',
      { tD: t(), tC: t(), tA: t(), pInv: m4(), vInv: m4(), prevVP: m4(), cInv: { value: [0, 1, 2, 3, 4, 5].map(function () { return new T.Matrix4(); }) }, cPrev: { value: [0, 1, 2, 3, 4, 5].map(function () { return new T.Matrix4(); }) }, cBox: { value: [0, 1, 2, 3, 4, 5].map(function () { return new T.Vector4(); }) }, amt: { value: 0 }, aoK: { value: 1 }, size: v2(), wet: { value: 0 }, t: { value: 0 }, upV: { value: new T.Vector3() }, pMat: m4(), uScale: su, uMin: sMn, uMax: sMx, uMinH: sMnH, uMaxH: sMxH });
    var D13 = 'vec3 S(vec2 o) { return min(texture2D(tC, vUv + o * px).rgb, vec3(40.0)); }\n';
    P.down = pass('uniform sampler2D tC; uniform vec2 px, uInScale, uInMin, uInMax; uniform float first;\n' +
      'vec3 S(vec2 o) { return min(texture2D(tC, clamp(vUv * uInScale + o * px, uInMin, uInMax)).rgb, vec3(40.0)); }\n' +
      'float kw(vec3 c) { return 1.0 / (1.0 + first * max(c.r, max(c.g, c.b))); }\n' +
      'void main() { vec3 c0 = S(vec2(0.0)), t0 = S(vec2(-1.0, 1.0)), t1 = S(vec2(1.0, 1.0)), t2 = S(vec2(-1.0, -1.0)), t3 = S(vec2(1.0, -1.0)), e0 = S(vec2(0.0, 2.0)), e1 = S(vec2(-2.0, 0.0)), e2 = S(vec2(2.0, 0.0)), e3 = S(vec2(0.0, -2.0)), k0 = S(vec2(-2.0, 2.0)), k1 = S(vec2(2.0, 2.0)), k2 = S(vec2(-2.0, -2.0)), k3 = S(vec2(2.0, -2.0));\n' +
      ' vec3 a = (t0 + t1 + t2 + t3) * 0.25, b = (k0 + e0 + e1 + c0) * 0.25, c = (k1 + e0 + e2 + c0) * 0.25, d = (k2 + e3 + e1 + c0) * 0.25, e = (k3 + e3 + e2 + c0) * 0.25;\n' +
      ' float wa = 0.5 * kw(a), wb = 0.125 * kw(b), wc = 0.125 * kw(c), wd = 0.125 * kw(d), we = 0.125 * kw(e); gl_FragColor = vec4((a * wa + b * wb + c * wc + d * wd + e * we) / (wa + wb + wc + wd + we), 1.0); }',
      { tC: t(), px: v2(), first: { value: 0 }, uInScale: v2(), uInMin: v2(), uInMax: v2() });
    P.up = pass('uniform sampler2D tC, tB; uniform vec2 px; uniform float k;\n' + D13 + 'void main() { vec3 s = S(vec2(0)) * 4.0 + (S(vec2(1, 0)) + S(vec2(-1, 0)) + S(vec2(0, 1)) + S(vec2(0, -1))) * 2.0 + S(vec2(1, 1)) + S(vec2(-1, 1)) + S(vec2(1, -1)) + S(vec2(-1, -1)); gl_FragColor = vec4(mix(texture2D(tB, vUv).rgb, s / 16.0, k), 1.0); }', { tC: t(), tB: t(), px: v2(), k: { value: 0.6 } });
    // light shafts: smear the bright sky away from the sun
    var rSteps = self.touch ? 14 : 20, rFade = self.touch ? '0.93' : '0.95';
    P.rays = pass('uniform sampler2D tC, tD; uniform vec2 sun, uScale, uMin, uMax; uniform float asp;\nfloat ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }\n' +
      'void main() { vec2 d = (sun - vUv) / ' + rSteps + '.0; float j = ign(gl_FragCoord.xy); vec3 s = vec3(0.0); float w = 1.0; for (int i = 0; i < ' + rSteps + '; i++) { vec2 u = vUv + d * (float(i) + j) * 0.92; if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) continue; vec2 q = (u - sun) * vec2(asp, 1.0); float sk = step(0.99999, texture2D(tD, clamp(u * uScale, uMin, uMax)).x) * smoothstep(0.55, 0.0, length(q)); s += min(texture2D(tC, u).rgb, vec3(3.0)) * sk * w; w *= ' + rFade + '; } gl_FragColor = vec4(s / ' + rSteps + '.0, 1.0); }', { tC: t(), tD: t(), sun: v2(), asp: { value: 1.7 }, uScale: su, uMin: sMn, uMax: sMx });
    P.soft = pass('uniform sampler2D tC; uniform vec2 dir;\nvoid main() { vec3 s = texture2D(tC, vUv).rgb * 0.18186; s += (texture2D(tC, vUv + dir * 1.4231).rgb + texture2D(tC, vUv - dir * 1.4231).rgb) * 0.28433; s += (texture2D(tC, vUv + dir * 3.3267).rgb + texture2D(tC, vUv - dir * 3.3267).rgb) * 0.10661; s += (texture2D(tC, vUv + dir * 5.2427).rgb + texture2D(tC, vUv - dir * 5.2427).rgb) * 0.01813; gl_FragColor = vec4(s, 1.0); }', { tC: t(), dir: v2() });
    // the finish: sharpen, glow, shafts, film curve, grade, edges, grain
    P.out = pass('uniform sampler2D tC, tB, tR, tD, tA; uniform float nearP, aoK; uniform vec2 px, sun, uScale, uMin, uMax, uMinH, uMaxH; uniform float expo, rayK, asp, t, flare, wet; uniform vec3 grade, sunC;\n' +
      'vec2 cu(vec2 u) { return clamp(u * uScale, uMin, uMax); }\n' +
      'float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n' +
      'vec3 film(vec3 c) { mat3 a = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777), b = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602); c = a * c; c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(b * c, 0.0, 1.0); }\n' +
      'void main() { vec3 c = texture2D(tC, cu(vUv)).rgb; vec3 n = texture2D(tC, cu(vUv + vec2(px.x, 0.0))).rgb + texture2D(tC, cu(vUv - vec2(px.x, 0.0))).rgb + texture2D(tC, cu(vUv + vec2(0.0, px.y))).rgb + texture2D(tC, cu(vUv - vec2(0.0, px.y))).rgb; vec3 av = n * 0.25; vec3 sh = (c - av) * 0.35; float lm = dot(c, vec3(0.3, 0.6, 0.1)) + 0.02; sh = clamp(sh, -0.22 * lm, 0.22 * lm); c = max(c + sh, 0.0);\n' +
      ' if (aoK > 0.0) { float a = texture2D(tA, clamp(vUv * uScale, uMinH, uMaxH)).r; float lm0 = dot(c, vec3(0.3, 0.6, 0.1)); c *= mix(1.0, a, aoK * (1.0 - 0.55 * smoothstep(0.3, 1.6, lm0))); }\n' +
      ' vec3 gl = texture2D(tB, vUv).rgb; c = mix(c, gl, 0.075 + 0.03 * wet) + max(gl - 1.0, 0.0) * 0.06; float dz = nearP / max(1.0 - texture2D(tD, cu(vUv)).x, 1e-6); c += texture2D(tR, vUv).rgb * rayK * sunC * mix(0.16, 1.0, smoothstep(1.2, 9.0, dz));\n' +
      ' if (flare > 0.0) { vec2 a = vec2(asp, 1.0), dv = vec2(0.5) - sun; vec3 f = vec3(0.0); for (int i = 0; i < 4; i++) { float k = i == 0 ? 0.62 : i == 1 ? 1.35 : i == 2 ? 1.72 : 2.2, r = i == 0 ? 0.035 : i == 1 ? 0.07 : i == 2 ? 0.028 : 0.13; float q = length((vUv - (sun + dv * k)) * a); f += smoothstep(r, r * 0.55, q) * (0.4 + 0.6 * smoothstep(r * 0.5, r, q)) * (i == 1 ? vec3(0.5, 0.8, 1.0) : i == 2 ? vec3(1.0, 0.7, 0.4) : vec3(0.7, 0.9, 0.6)) * (i == 3 ? 0.35 : 1.0); } c += f * flare * 0.022 * sunC; }\n' +
      ' vec2 e = (vUv - 0.5) * vec2(1.0, 0.9); float vg = 1.0 - 0.42 * smoothstep(0.32, 0.86, length(e)); c *= expo * vg * grade;\n' +
      ' c = film(c * 1.18); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 1.14); c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.30);\n' +
      ' c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); c += (h(vUv + fract(t)) - 0.5) / 160.0; gl_FragColor = vec4(c, 1.0); }',
      { tC: t(), tB: t(), tR: t(), tD: t(), tA: t(), aoK: { value: 0 }, nearP: { value: 0.1 }, px: v2(), sun: v2(), expo: { value: 1 }, rayK: { value: 0 }, asp: { value: 1.7 }, t: { value: 0 }, flare: { value: 0 }, wet: { value: 0 }, grade: { value: new T.Vector3(1, 1, 1) }, sunC: { value: new T.Vector3(1, 1, 1) }, uScale: su, uMin: sMn, uMax: sMx, uMinH: sMnH, uMaxH: sMxH });
  }
  // phones and tablets: edges are smoothed in the finished picture, because the usual way costs too much memory there
  var ldr = null;
  function makeSmooth() {
    passes.fx = pass('uniform sampler2D tC; uniform vec2 px, uScale, uMin, uMax;\nfloat L(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }\nvec3 S(vec2 o) { return texture2D(tC, clamp((vUv + o * px) * uScale, uMin, uMax)).rgb; }\n' +
      'void main() { vec3 m = S(vec2(0.0)); float M = L(m), a = L(S(vec2(-0.75, -0.75))), b = L(S(vec2(0.75, -0.75))), c = L(S(vec2(-0.75, 0.75))), d = L(S(vec2(0.75, 0.75))); float lo = min(M, min(min(a, b), min(c, d))), hi = max(M, max(max(a, b), max(c, d)));\n' +
      ' if (hi - lo < max(0.045, hi * 0.10)) { gl_FragColor = vec4(m, 1.0); return; }\n' +
      ' vec2 r = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); float k = max((a + b + c + d) * 0.03, 0.008); r = clamp(r / (min(abs(r.x), abs(r.y)) + k), -6.0, 6.0);\n' +
      ' vec3 A = 0.5 * (S(r * -0.1667) + S(r * 0.1667)), B = A * 0.5 + 0.25 * (S(r * -0.5) + S(r * 0.5)); float q = L(B); gl_FragColor = vec4(q < lo || q > hi ? A : B, 1.0); }', { tC: { value: null }, px: { value: new T.Vector2() }, uScale: { value: uvS }, uMin: { value: uvMin }, uMax: { value: uvMax } });
  }
  function sizeTargets(w, h) {
    if (rt && maxW === w && maxH === h) return;
    mips.forEach(function (m) { if (m.b) m.b.dispose(); }); [rt, half, half2, rays, rays2, ldr].concat(mips).forEach(function (x) { if (x) { if (x.depthTexture) x.depthTexture.dispose(); x.dispose(); } });
    maxW = w; maxH = h; curW = 0; curH = 0; var dt = new T.DepthTexture(w, h, T.UnsignedIntType);
    var o = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: true, stencilBuffer: false, depthTexture: dt };
    if (self.flat) { rt = new T.WebGLRenderTarget(w, h, o); ldr = RT(w, h, { type: T.UnsignedByteType }); } else { rt = new T.WebGLMultisampleRenderTarget(w, h, o); rt.samples = (self.weak || self.touch) ? 2 : 4; } rt.depthTexture = dt;
    half = RT(w / 2, h / 2); half2 = RT(w / 2, h / 2); rays = RT(w / 4, h / 4); rays2 = RT(w / 4, h / 4); passes.lit = passes.lit || null; if (sizeTargets.lit) sizeTargets.lit.dispose(); sizeTargets.lit = RT(w, h);
    mips = []; var a = w, b = h, lim = self.touch ? 4 : 6; for (var i = 0; i < lim; i++) { a = a / 2; b = b / 2; if (b < 6) break; mips.push(RT(a, b)); }
  }
  function applyScale() {
    var nw = Math.max(320, Math.min(maxW, Math.round(maxW * scale / 2) * 2)), nh = Math.max(180, Math.min(maxH, Math.round(maxH * scale / 2) * 2));
    if (nw === curW && nh === curH) return;
    curW = W = nw; curH = H = nh;
    uvS.set(curW / maxW, curH / maxH);
    uvMin.set(0.5 / maxW, 0.5 / maxH); uvMax.set(uvS.x - uvMin.x, uvS.y - uvMin.y);
    uvMinH.set(1.0 / maxW, 1.0 / maxH); uvMaxH.set(uvS.x - uvMinH.x, uvS.y - uvMinH.y);
    var sc = curW < maxW || curH < maxH;
    [rt, sizeTargets.lit, ldr].forEach(function (x) { if (!x) return; x.viewport.set(0, 0, curW, curH); x.scissor.set(0, 0, curW, curH); x.scissorTest = sc; });
    [half, half2].forEach(function (x) { if (!x) return; x.viewport.set(0, 0, curW >> 1, curH >> 1); x.scissor.set(0, 0, curW >> 1, curH >> 1); x.scissorTest = sc; });
  }
  var prevVP = new T.Matrix4(), vp = new T.Matrix4(), prevCam = new T.Vector3(), tmpM = new T.Matrix4(), tmpV = new T.Vector3(), carPrev = [], sunS = new T.Vector3(), flareK = 0;
  function finish(dt, still) {
    var cam = api.camera, P = passes, lit = sizeTargets.lit, o = P.out.uniforms;
    vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (FX.ao) {
      P.ao.uniforms.tD.value = rt.depthTexture; P.ao.uniforms.pInv.value.copy(cam.projectionMatrixInverse); P.ao.uniforms.px.value.set(1 / W, 1 / H); P.ao.uniforms.pk.value = 0.5 / Math.tan(cam.fov * Math.PI / 360); draw(P.ao, half);
      P.blur.uniforms.tA.value = half.texture; P.blur.uniforms.dir.value.set(2 / W, 0); draw(P.blur, half2);
      P.blur.uniforms.tA.value = half2.texture; P.blur.uniforms.dir.value.set(0, 2 / H); draw(P.blur, half);
    }
    // cars near the camera, with where they were a frame ago
    var g = api.get(), cars = [g.carObj].concat(g.rivals.map(function (r) { return r.obj; })), u = P.mb.uniforms, k = 0;
    cars.forEach(function (c) { if (!c || !c.group) return; var m = c.group.matrixWorld, pm = c.group.userData.pm; if (k < 6 && c.group.visible && tmpV.setFromMatrixPosition(m).distanceTo(cam.position) < 60) { u.cInv.value[k].copy(m).invert(); u.cPrev.value[k].copy(pm || m); u.cBox.value[k].set(1.12, 1.6, 2.95, 1); k++; } });
    for (; k < 6; k++) u.cBox.value[k].w = 0;
    var jump = prevCam.distanceTo(cam.position) > 7 || still;
    var needMb = (FX.mb && !jump) || U.uWet.value > 0.5;
    if (needMb) {
      u.tC.value = rt.texture; u.tD.value = rt.depthTexture; u.tA.value = half.texture; u.pInv.value.copy(cam.projectionMatrixInverse); u.vInv.value.copy(cam.matrixWorld); u.prevVP.value.copy(prevVP); u.size.value.set(W, H); u.aoK.value = FX.ao ? 0.92 : 0; u.amt.value = FX.mb && !jump ? 0.55 * Math.min(1.5, 0.0167 / Math.max(dt, 0.004)) : 0;
      u.wet.value = U.uWet.value; u.t.value = U.uTime.value % 100; u.upV.value.copy(U.uUpV.value); u.pMat.value.copy(cam.projectionMatrix);
      draw(P.mb, lit);
      o.aoK.value = 0;
    } else {
      lit = rt;
      o.aoK.value = FX.ao ? 0.92 : 0;
    }
    prevVP.copy(vp); prevCam.copy(cam.position); cars.forEach(function (c) { if (c && c.group) (c.group.userData.pm = c.group.userData.pm || new T.Matrix4()).copy(c.group.matrixWorld); });
    var src = lit;
    mips.forEach(function (m, i) {
      var du = P.down.uniforms;
      du.tC.value = src.texture; du.first.value = i ? 0 : 1;
      if (i === 0) { du.px.value.set(1 / maxW, 1 / maxH); du.uInScale.value.copy(uvS); du.uInMin.value.copy(uvMin); du.uInMax.value.copy(uvMax); }
      else { du.px.value.set(1 / src.width, 1 / src.height); du.uInScale.value.copy(unitS); du.uInMin.value.set(0.5 / src.width, 0.5 / src.height); du.uInMax.value.set(1 - 0.5 / src.width, 1 - 0.5 / src.height); }
      draw(P.down, m); src = m;
    });
    for (var i = mips.length - 2; i >= 0; i--) { if (!mips[i].b) mips[i].b = RT(mips[i].width, mips[i].height); P.up.uniforms.tC.value = src.texture; P.up.uniforms.tB.value = mips[i].texture; P.up.uniforms.px.value.set(1 / src.width, 1 / src.height); P.up.uniforms.k.value = 0.62; draw(P.up, mips[i].b); src = mips[i].b; }
    // where the sun stands on the screen
    sunS.copy(U.uSunW.value).multiplyScalar(3000).add(cam.position).project(cam); var ahead = U.uSunV.value.z < 0, sx = sunS.x * 0.5 + 0.5, sy = sunS.y * 0.5 + 0.5, asp = W / H;
    var vis = ahead ? Math.max(0, 1 - Math.max(Math.abs(sx - 0.5), Math.abs(sy - 0.5)) * 0.9) : 0, rk = FX.rays && cur !== SKIES.wet ? vis : 0;
    if (rk > 0.01) { var r = P.rays.uniforms; r.tC.value = mips[0].texture; r.tD.value = rt.depthTexture; r.sun.value.set(sx, sy); r.asp.value = asp; draw(P.rays, rays); P.soft.uniforms.tC.value = rays.texture; P.soft.uniforms.dir.value.set(1 / rays.width, 0); draw(P.soft, rays2); P.soft.uniforms.tC.value = rays2.texture; P.soft.uniforms.dir.value.set(0, 1 / rays.height); draw(P.soft, rays); }
    o.tD.value = rt.depthTexture; o.tA.value = half.texture; o.nearP.value = cam.near;
    o.tC.value = lit.texture; o.tB.value = src.texture; o.tR.value = rays.texture; o.px.value.set(1 / W, 1 / H); o.sun.value.set(sx, sy); o.asp.value = asp; o.expo.value = cur.exp; o.rayK.value = rk * 0.55; o.t.value = still ? 0.5 : U.uTime.value % 1; o.wet.value = U.uWet.value;
    o.flare.value = 0; o.grade.value.fromArray(cur.grade); o.sunC.value.fromArray(cur.sun);
    if (rk > 0.05 && sx > -0.1 && sx < 1.1 && sy > -0.1 && sy < 1.1) o.flare.value = rk * FX.flareVis;
    draw(P.out, ldr);
    if (ldr) { P.fx.uniforms.tC.value = ldr.texture; P.fx.uniforms.px.value.set(1 / W, 1 / H); draw(P.fx, null); }
  }

  // ---------------------------------------------------------------- lights: one sun, two shadow maps
  var far = null, farAt = new T.Vector3(1e9, 0, 0), NEARW = 34, FARW = 260;
  var SM = 2048, FSM = 1024;
  function makeLights() {
    if (self.lite) { SM = 1024; FSM = 512; NEARW = 25; } else if (self.touch) { SM = 2048; FSM = 1024; NEARW = 30; }
    var L = api.sunLight; L.shadow.mapSize.set(SM, SM); if (L.shadow.map) { L.shadow.map.dispose(); L.shadow.map = null; }
    var c = L.shadow.camera; c.left = c.bottom = -NEARW; c.right = c.top = NEARW; c.near = 1; c.far = 420; c.updateProjectionMatrix(); L.shadow.bias = -0.00006; L.shadow.normalBias = 0.028;
    far = new T.DirectionalLight(0xffffff, 0); far.castShadow = true; far.shadow.mapSize.set(FSM, FSM); far.shadow.bias = -0.0012; far.shadow.normalBias = 0.45; far.shadow.autoUpdate = false;
    c = far.shadow.camera; c.left = c.bottom = -FARW; c.right = c.top = FARW; c.near = 1; c.far = 1600; c.updateProjectionMatrix(); api.scene.add(far); api.scene.add(far.target);
  }
  var bx = new T.Vector3(), by = new T.Vector3(), ctr = new T.Vector3();
  function aim(L, p, halfW, res, back) { // keep the map still in its own grid of texels, so shadows don't crawl
    var d = U.uSunW.value; bx.set(0, 1, 0).cross(d).normalize(); by.copy(d).cross(bx).normalize(); var q = 2 * halfW / res * 1;
    var a = p.dot(bx), b = p.dot(by), c = p.dot(d); a = Math.round(a / q) * q; b = Math.round(b / q) * q;
    ctr.set(0, 0, 0).addScaledVector(bx, a).addScaledVector(by, b).addScaledVector(d, c); L.target.position.copy(ctr); L.position.copy(ctr).addScaledVector(d, back); L.updateMatrixWorld(); L.target.updateMatrixWorld();
  }
  var kick = null, kickRT = null; // three.js can fill a shadow map only while it is drawing something: draw one pixel, and fill the wide map from there
  function shadowNow(cam) {
    if (!kick) { kick = new T.Scene(); var m = new T.Mesh(qm.geometry, new T.MeshBasicMaterial({ depthTest: false })); m.frustumCulled = false; m.onBeforeRender = function () { R.shadowMap.render([far], api.scene, kick.cam); }; kick.add(m); kickRT = RT(1, 1); }
    kick.cam = cam; var t = R.getRenderTarget(); R.setRenderTarget(kickRT); R.render(kick, qc); R.setRenderTarget(t);
  }
  function lights() {
    var g = api.get(), cam = api.camera, fwd = tmpV.set(0, 0, -1).applyQuaternion(cam.quaternion); fwd.y = 0; fwd.normalize();
    var c = new T.Vector3(g.car.x, g.car.y, g.car.z), dc = cam.position.distanceTo(c); var p = dc < 30 ? c.clone().addScaledVector(fwd, 17) : cam.position.clone().addScaledVector(fwd, 24); p.y = c.y;
    aim(api.sunLight, p, NEARW, SM, 180);
    if (farAt.distanceTo(cam.position) > (self.touch ? 110 : 95) || lights.dirty) { lights.dirty = false; farAt.copy(cam.position); var q = cam.position.clone().addScaledVector(fwd, 120); q.y = c.y; aim(far, q, FARW, FSM, 800); far.shadow.needsUpdate = true;
      if (hooks.shadowFar) { api.scene.updateMatrixWorld(); hooks.shadowFar(true); var gone = (self.cars || []).filter(function (g) { return g.visible; }); gone.forEach(function (g) { g.visible = false; }); // cars move on: the wide map is drawn too seldom for them
        shadowNow(cam); gone.forEach(function (g) { g.visible = true; }); hooks.shadowFar(false); } }
  }

  // ---------------------------------------------------------------- the game's plain materials, turned into ones that take real light
  var seen = null;
  function std(m, o) {
    if (!m || m.userData.keep || m.isMeshStandardMaterial || m.isShaderMaterial || m.isSpriteMaterial || m.isLineBasicMaterial || m.fog === false) { wrap(m); return m; }
    if (m.userData.std) return m.userData.std;
    var s = new T.MeshStandardMaterial({ color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, vertexColors: m.vertexColors, side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, depthWrite: m.depthWrite, roughness: m.isMeshBasicMaterial ? 0.55 : 0.78, metalness: 0 });
    if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') && !m.userData.detail) { s.onBeforeCompile = m.onBeforeCompile; s.customProgramCacheKey = m.customProgramCacheKey; wrap(s); }
    if (m.map) m.map.anisotropy = aniso(8); m.userData.std = s; return s;
  }
  function convert(root) { root.traverse(function (o) { if (!o.isMesh || o.userData.keep) return; o.material = Array.isArray(o.material) ? o.material.map(function (m) { return std(m); }) : std(o.material); o.receiveShadow = o.receiveShadow || !o.material.transparent; }); }

  // ---------------------------------------------------------------- frame
  var hooks = {}, slow = { t: 0, n: 0, wait: 2.5, up: 0, low: 0 };
  function adapt(dt) { // hold frame rate smoothly while protecting Ultra sharpness
    if (isSoft || dt > 0.5 || dt <= 0) return; slow.t += dt; slow.n++; if (slow.t < 1.0) return; var f = slow.n / slow.t; slow.t = slow.n = 0; if (slow.wait > 0) { slow.wait -= 1.0; return; }
    var cap = api.get().fpsCap, lowG, hiG, minS;
    if (self.lite) { lowG = cap === 30 ? 27 : 52; hiG = cap === 30 ? 29.2 : 57; minS = 0.65; }
    else { lowG = cap === 30 ? 27 : self.touch ? 48 : 50; hiG = cap === 30 ? 29.2 : self.touch ? 55 : 57; minS = self.touch ? 0.82 : 0.72; }
    if (f < lowG) {
      slow.up = 0;
      if (scale > minS + 0.005) { var step = f < lowG * 0.75 ? 0.06 : 0.04; scale = Math.max(minS, Math.round((scale - step) * 100) / 100); slow.low = 0; }
      else {
        slow.low++;
        if (slow.low >= 3 && f < lowG * 0.9) {
          if (FX.mb) FX.mb = 0;
          else if (FX.ao && (self.lite ? f < lowG * 0.78 : f < 34)) FX.ao = 0;
          else if (FX.rays && (self.lite || f < 30)) FX.rays = 0;
          else slow.spent = 1;
          slow.low = 0; slow.wait = 1.5;
        }
      }
    } else if (f >= hiG && scale < 1.0) {
      slow.low = 0; slow.up++;
      if (slow.up >= 3) { scale = Math.min(1.0, Math.round((scale + 0.04) * 100) / 100); slow.up = 0; }
    } else { slow.low = 0; slow.up = 0; }
    stats.scale = scale; stats.fps = Math.round(f);
  }
  function warmUp() { // pre-compile every post-processing shader pass so sun shafts and rain never hitch mid-race
    if (!rt) return;
    try {
      if (!kickRT) kickRT = RT(1, 1);
      var P = passes, tLit = sizeTargets.lit || rt, tM0 = mips[0] || rt, tR0 = rays || rt, tL = ldr || rt;
      var prevT = R.getRenderTarget(), sm = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
      P.ao.uniforms.tD.value = rt.depthTexture;
      P.blur.uniforms.tA.value = half.texture;
      P.mb.uniforms.tD.value = rt.depthTexture; P.mb.uniforms.tC.value = rt.texture; P.mb.uniforms.tA.value = half.texture;
      P.down.uniforms.tC.value = tLit.texture; P.down.uniforms.uInScale.value.copy(uvS); P.down.uniforms.uInMin.value.copy(uvMin); P.down.uniforms.uInMax.value.copy(uvMax);
      P.up.uniforms.tC.value = tM0.texture; P.up.uniforms.tB.value = tM0.texture;
      P.rays.uniforms.tC.value = tM0.texture; P.rays.uniforms.tD.value = rt.depthTexture;
      P.soft.uniforms.tC.value = tR0.texture;
      P.out.uniforms.tC.value = tLit.texture; P.out.uniforms.tB.value = tM0.texture; P.out.uniforms.tR.value = tR0.texture; P.out.uniforms.tD.value = rt.depthTexture; P.out.uniforms.tA.value = half.texture;
      [P.ao, P.blur, P.mb, P.down, P.up, P.rays, P.soft, P.out].forEach(function (m) { draw(m, kickRT); });
      if (P.fx) { P.fx.uniforms.tC.value = tL.texture; draw(P.fx, kickRT); }
      R.shadowMap.autoUpdate = sm; R.setRenderTarget(prevT || null);
    } catch (e) {}
  }
  var ds = new T.Vector2();
  function frame(dt, still) {
    if (!still) adapt(dt); U.uTime.value += still ? 0 : dt; R.info.reset();
    R.getDrawingBufferSize(ds); var mw = Math.max(320, Math.round(ds.x / 4) * 4), mh = Math.max(180, Math.round(ds.y / 4) * 4); sizeTargets(mw, mh); applyScale();
    var cam = api.camera; if (cam.far !== 6000) { cam.far = 6000; } cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    U.uFogP.value.x = api.scene.fog && api.scene.fog.far <= 80 ? 0.03 : cur.fd; sky.position.copy(cam.position); U.uCam.value.copy(cam.position); U.uSunV.value.copy(U.uSunW.value).transformDirection(cam.matrixWorldInverse); U.uUpV.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse);
    U.uCloudP.value.x = U.uTime.value * 6; U.uCloudP.value.y = U.uTime.value * 2.5;
    if (hooks.view) hooks.view(cam, dt, still); lights(); 
    var ac = R.autoClear; R.setRenderTarget(rt); R.render(api.scene, cam); stats.calls = R.info.render.calls; stats.tris = R.info.render.triangles;
    var sm = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; finish(dt, still); R.shadowMap.autoUpdate = sm; R.setRenderTarget(null); if (!still) stats.n = (stats.n || 0) + 1;
  }
  // some phone browsers can't finish a many-sample picture that also keeps its depth: try a tiny one, and look at what comes out
  function edges() {
    var gl = R.getContext(), ok = false, S = 8, x = [];
    function keep(k, o) { x.push([k, o]); return o; }
    try {
      while (gl.getError()) if (gl.isContextLost()) return false;
      function buf(f) { var r = keep('Renderbuffer', gl.createRenderbuffer()); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, self.touch ? 2 : 4, f, S, S); return r; }
      function pic(f, a, b) { var t = keep('Texture', gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f, S, S, 0, a, b, null); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); }); return t; }
      function fb() { var f = keep('Framebuffer', gl.createFramebuffer()); gl.bindFramebuffer(gl.FRAMEBUFFER, f); return f; }
      gl.activeTexture(gl.TEXTURE0); var A = fb(); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, buf(gl.RGBA16F)); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, buf(gl.DEPTH_COMPONENT24));
      var good = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.disable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.viewport(0, 0, S, S); gl.clearColor(0.25, 0.5, 0.75, 1); gl.clearDepth(0.25); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var B = fb(), tc = pic(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), td = pic(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tc, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, td, 0); good = good && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, A); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, B); gl.blitFramebuffer(0, 0, S, S, 0, 0, S, S, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      var P = keep('Program', gl.createProgram()); [[gl.VERTEX_SHADER, 'void main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, 'precision highp float; precision highp sampler2D; uniform sampler2D c, d; out vec4 o; void main() { ivec2 p = ivec2(gl_FragCoord.xy); o = vec4(texelFetch(c, p, 0).rg, texelFetch(d, p, 0).r, 1.0); }']].forEach(function (s) { var h = keep('Shader', gl.createShader(s[0])); gl.shaderSource(h, '#version 300 es\n' + s[1]); gl.compileShader(h); gl.attachShader(P, h); });
      gl.linkProgram(P); gl.useProgram(P); gl.uniform1i(gl.getUniformLocation(P, 'c'), 0); gl.uniform1i(gl.getUniformLocation(P, 'd'), 1); gl.bindVertexArray(null);
      var C = fb(), t8 = pic(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t8, 0); gl.bindTexture(gl.TEXTURE_2D, tc); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, td);
      gl.drawArrays(gl.TRIANGLES, 0, 3); var q = new Uint8Array(4); gl.readPixels(4, 4, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q);
      ok = good && !gl.getError() && Math.abs(q[0] - 64) < 4 && Math.abs(q[1] - 128) < 4 && Math.abs(q[2] - 64) < 4; stats.edges = [good, q[0], q[1], q[2]].join(' ');
    } catch (e) { ok = false; stats.edges = String(e); }
    x.forEach(function (k) { gl['delete' + k[0]](k[1]); }); while (!gl.isContextLost() && gl.getError()) {} R.resetState(); return ok;
  }
  function init(a) {
    api = a; R = a.renderer; if (!R.capabilities.isWebGL2 || !(R.extensions.get('EXT_color_buffer_float') || R.extensions.get('EXT_color_buffer_half_float'))) throw new Error('Ultra needs WebGL 2 with half-float targets'); var gn = String(a.gpuName || ''); self.weak = /intel|iris|uhd|hd graphics|vega|radeon\(tm\) graphics|radeon graphics|adreno|mali|apple/i.test(gn) && !/arc\(tm\) [ab]\d|nvidia|geforce|rtx|gtx/i.test(gn); T = window.THREE; U = makeUniforms(); U.uCloud.value = noiseTex(256); isSoft = !!a.softGpu; FX.flareVis = 1;
    R.info.autoReset = false; R.outputEncoding = T.LinearEncoding; R.toneMapping = T.NoToneMapping; R.setPixelRatio(1);
    self.touch = !!a.touch; self.lite = !!a.lite; if (self.touch) self.weak = false; if (self.lite) { self.weak = true; FX.ao = FX.mb = 0; } else if (self.weak) { scale = 0.8; }
    self.flat = self.lite || self.touch && !edges(); stats.flat = self.flat; patchChunks(); makePasses(); if (self.flat) makeSmooth(); makeSky(); makeLights(); a.skyGroup.visible = false; on = true; self.on = true;
    if (self.world) self.world(); return self;
  }
  function theme(look, wet) { setSky(wet ? SKIES.wet : look === 'golden' || look === 'classic' ? SKIES.gold : SKIES.day); api.skyGroup.visible = false; lights.dirty = true; if (hooks.theme) hooks.theme(); }

  var self = { on: false, preload: preload, init: init, theme: theme, frame: frame, warmUp: warmUp, aniso: aniso, stats: stats, FX: FX, hooks: hooks, convert: convert, std: std, wrap: wrap, share: share, tex: tex, texArray: texArray, noiseTex: noiseTex, rng: rng, model: model, assets: A, SKIES: SKIES, setSky: setSky,
    U: function () { return U; }, spent: function () { return !!slow.spent; }, api: function () { return api; }, dirty: function () { lights.dirty = true; }, setScale: function (s) { scale = s; stats.scale = s; }, lite: false, track: function () {}, car: function (c) { convert(c.group); return c; } };
  (window.ApexUltraParts || []).forEach(function (f) { f(self); });
  return self;
};

