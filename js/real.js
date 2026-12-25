// DEAD HOURS - what makes a room look built instead of painted. Three things live here:
//  1. SS.realMat(): close-up grain for any material (wood fibre, brushed metal, weave, plaster, stone), dust on top, dirt near the
//     floor; and for brick, tile, stone and boards real depth: the joints sink in and slide behind the bricks as you walk past.
//  2. rounded edges: every box a map is furnished with gets a small bevel, so edges catch the light (SS.bevelBox).
//  3. SS.Relief(): skirting boards, wainscot with raised panels, rails, cornices, door casings, ceiling beams and coffers, rows of
//     books, and the shade that gathers in corners and under furniture. All of it modelled, gathered by material into a few draws.
// Low quality and phones keep the plain look (SS.realLevel: 0 plain, 1 mouldings, 2 everything).
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, S = 2, WH = 3.2, rand = SS.rand;
  SS.realLevel = () => { const q = SS.qual(); return SS.mobile || q.res < 0.7 ? 0 : q.res < 1 ? 1 : 2; };

  // ---------- grain: height, roughness and colour in one small repeating picture ----------
  const DET = {}, at = (t, u, v) => t[((v * 256) & 255) * 256 + ((u * 256) & 255)];
  const GRAIN = { // each gives [height, roughness, colour], all round 0.5
    plaster: (t, u, v) => { const f = at(t.fine, u * 2, v * 2) - 0.5, m = at(t.mid, u, v) - 0.5; return [0.5 + f * 0.5 + m * 0.5, 0.5 + m * 0.6, 0.5 + m * 0.3 + f * 0.14]; },
    wood: (t, u, v) => { const f = at(t.fine, u * 11, v) - 0.5, g = at(t.mid, u * 12, v) - 0.5, r = Math.sin((u * 21 + at(t.big, u, v) * 2.2) * PI * 2), p = at(t.streak, u * 17, v) > 0.82 ? -0.16 : 0; return [0.5 + f * 0.5 + r * 0.06 + p, 0.5 + f * 0.5 - r * 0.06, 0.5 + r * 0.045 + g * 0.22 + f * 0.2 + p * 0.6]; },
    metal: (t, u, v) => { const f = at(t.fine, u, v * 7) - 0.5, m = at(t.mid, u, v) - 0.5, b = at(t.big, u * 2, v * 2), w = b > 0.72 ? (b - 0.72) * 2 : 0; return [0.5 + f * 0.24 + w * 0.5, 0.5 + m * 0.9 + f * 0.24 + w, 0.5 + m * 0.18 - w * 0.5 + f * 0.1]; },
    cloth: (t, u, v) => { const a = Math.sin(u * PI * 96), b = Math.sin(v * PI * 96), w = ((u * 48 | 0) + (v * 48 | 0)) % 2 ? Math.abs(a) : Math.abs(b), m = at(t.mid, u, v) - 0.5; return [0.25 + w * 0.5 + m * 0.2, 0.5 + m * 0.2, 0.42 + w * 0.14 + m * 0.3]; },
    stone: (t, u, v) => { const f = at(t.fine, u * 2, v * 2) - 0.5, m = at(t.mid, u * 2, v * 2) - 0.5, b = at(t.big, u, v) - 0.5; return [0.5 + f * 0.6 + m * 0.6, 0.5 + m * 0.5, 0.5 + b * 0.4 + f * 0.3 + (f < -0.3 ? -0.12 : 0)]; },
    leather: (t, u, v) => { const a = Math.abs(at(t.mid, u * 4, v * 4) - 0.5) * 2, b = Math.abs(at(t.fine, u * 2, v * 2) - 0.5) * 2, w = Math.min(1, a * 2.2) * Math.min(1, 0.5 + b); return [0.2 + w * 0.6, 0.75 - w * 0.4, 0.36 + w * 0.2 + (at(t.big, u, v) - 0.5) * 0.2]; },
  };
  //            repeats a metre, depth, roughness, colour
  const HOW = { plaster: [1.1, 0.0035, 0.5, 0.5], wood: [0.85, 0.003, 0.7, 0.95], metal: [1.0, 0.0016, 0.9, 0.7], cloth: [3.2, 0.0022, 0.3, 0.8], stone: [0.8, 0.0085, 0.5, 0.9], leather: [2.6, 0.0026, 1.1, 0.8] };
  const detTex = (k) => {
    if (DET[k]) return DET[k]; const n = 256, t = SS.noiseTiles(), c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data, f = GRAIN[k];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = f(t, i / n, j / n), o = (j * n + i) * 4; d[o] = q[0] * 255; d[o + 1] = q[1] * 255; d[o + 2] = q[2] * 255; d[o + 3] = 255; }
    x.putImageData(im, 0, 0); const T = new THREE.CanvasTexture(c); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.anisotropy = 8; return (DET[k] = T);
  };
  // what a surface drawn by SS.surf is made of, and how deep its joints are (metres)
  const KIND = { plaster: ['plaster', 0], wallpaper: ['plaster', 0], brick: ['stone', 0.02], concrete: ['stone', 0], tile: ['plaster', 0.007], floor: ['plaster', 0.006], wood: ['wood', 0.007], woodV: ['wood', 0.007], metal: ['metal', 0], asphalt: ['stone', 0], ground: ['stone', 0.03], stone: ['stone', 0.022], fabric: ['cloth', 0], ceiling: ['plaster', 0], bark: ['wood', 0.03] };
  // a plain colour does not say what it is, but it gives hints: shiny metal, rough cloth, brown wood
  const guess = (m) => { const c = m.color, r = m.roughness; if (m.metalness > 0.25) return 'metal'; if (r >= 0.94) return 'cloth'; if (c.r > c.g * 1.25 && c.g > c.b * 1.2 && r > 0.4) return 'wood'; return r > 0.86 ? 'stone' : 'plaster'; };

  const CH = THREE.ShaderChunk, uv = (s) => s.replace(/\bvUv\b/g, 'rUv');
  const PARS = `
    uniform sampler2D tDet; uniform vec4 uDet; uniform float uPom, uDirt; varying vec3 vRP, vRN, vRW; vec2 rUv; float rCav = 1.0; vec3 rD;
    uniform float uAx; vec2 rTri(vec3 p, vec3 n) { if (uAx > 1.5) return n.y >= n.x ? p.xz : p.yz; if (uAx > 0.5) return n.y >= n.z ? p.zx : p.yx; return n.y >= n.x && n.y >= n.z ? p.zx : n.x > n.z ? p.zy : p.xy; }
    vec3 rPert(vec3 P, vec3 N, vec2 dH) { vec3 sx = vec3(dFdx(P.x), dFdx(P.y), dFdx(P.z)), sy = vec3(dFdy(P.x), dFdy(P.y), dFdy(P.z)); vec3 r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1) * (gl_FrontFacing ? 1.0 : -1.0); vec3 q = abs(det) * N - sign(det) * (dH.x * r1 + dH.y * r2); float l = length(q); return l > 1e-20 ? q / l : N; }`;
  const POM = `
    #if defined( R_POM ) && defined( USE_BUMPMAP )
    { vec3 V = cameraPosition - vRW; float ds = length(V); V /= ds; if (ds < 8.5) {
      vec3 p1 = dFdx(vRW), p2 = dFdy(vRW), N = normalize(cross(p1, p2)); vec2 u1 = dFdx(vUv), u2 = dFdy(vUv); if (dot(N, V) < 0.0) N = -N; float vn = max(dot(V, N), 0.2); vec3 Vt = V - N * dot(V, N);
      float a = dot(p1, p1), b = dot(p1, p2), c = dot(p2, p2), d = dot(Vt, p1), e = dot(Vt, p2), D = a * c - b * b; if (D > 0.0) {
        vec2 st = -((c * d - b * e) * u1 + (a * e - b * d) * u2) / D / vn * uPom * smoothstep(8.5, 4.5, ds), px = st / max(vec2(1e-9), abs(u1) + abs(u2)); /* (how many pixels it moves: below one, do not bother) */ if (max(abs(px.x), abs(px.y)) > 0.7) { st /= 8.0; float h = 1.0, ph = 1.0, q = 1.0, pq = 1.0; vec2 w = vUv;
        for (int i = 0; i < 8; i++) { q = smoothstep(0.12, 0.62, texture2DGradEXT(bumpMap, w, u1, u2).x); if (q >= h) break; ph = h; pq = q; h -= 0.125; w += st; }
        float k = (ph - pq) / max(0.0001, (ph - pq) + (q - h)); rUv = h < 1.0 ? mix(w - st, w, clamp(k, 0.0, 1.0)) : vUv; rCav = 1.0 - (1.0 - mix(ph, h, k)) * 0.42 * smoothstep(8.5, 4.5, ds); } } } }
    #endif`;
  const compile = function (sh) {
    const o = this.userData.real; sh.uniforms.tDet = { value: detTex(o.kind) }; sh.uniforms.uDet = { value: new THREE.Vector4(...o.how) }; sh.uniforms.uPom = { value: o.pom }; sh.uniforms.uDirt = { value: o.dirt }; sh.uniforms.uAx = { value: o.ax };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP, vRN, vRW;\n#ifndef USE_INSTANCING\nattribute vec3 aRP, aRN;\n#endif').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 rp = vec4(position, 1.0); vec3 rn = normal;
      #ifdef USE_INSTANCING
        rp = instanceMatrix * rp; rn = mat3(instanceMatrix) * rn; vRP = rp.xyz;
      #else
        vRP = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)); if (dot(aRN, aRN) > 0.01) { vRP = aRP; rn = aRN; } /* baked by SS.Fuse: it brings its own axes along */
      #endif
      #ifdef USE_SKINNING
        rp = boneMatX * rp; /* riding on something that moves */
      #endif
        vRN = rn; vRW = (modelMatrix * rp).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + PARS)
      .replace('#include <bumpmap_pars_fragment>', uv(CH.bumpmap_pars_fragment).replace('dFdx( rUv )', 'dFdx( vUv )').replace('dFdy( rUv )', 'dFdy( vUv )'))
      .replace('#include <map_fragment>', `
      #ifdef USE_UV
        rUv = vUv;
      #endif
      ${POM}
      ${uv(CH.map_fragment)}
      vec3 rAn = abs(normalize(vRN)); vec2 rT = rTri(vRP, rAn) * uDet.x; rD = texture2D(tDet, rT).xyz; { float far = texture2D(tDet, rT * 0.17 + 0.31).z; diffuseColor.rgb *= max(0.2, 1.0 + (rD.z - 0.5) * 2.0 * uDet.w + (far - 0.5) * 0.7 * uDet.w) * rCav; }
      if (uDirt > 0.0) { float lo = smoothstep(0.55, 0.0, vRW.y) * (vRW.y > -0.4 ? 1.0 : 0.0); diffuseColor.rgb *= 1.0 - lo * 0.42 * uDirt * (0.6 + rD.x * 0.8); float up = smoothstep(0.75, 0.98, normalize(vRN).y) * smoothstep(0.35, 0.75, texture2D(tDet, rT * 0.23).x) * uDirt; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.105, 0.098, 0.085) + diffuseColor.rgb * 0.45, up * 0.3); }`)
      .replace('#include <roughnessmap_fragment>', uv(CH.roughnessmap_fragment) + '\nroughnessFactor = mix(1.0, clamp(roughnessFactor * (1.0 + (rD.y - 0.5) * uDet.z), 0.06, 1.0), smoothstep(0.62, 0.96, rCav)); /* nothing shines at the bottom of a joint */')
      .replace('#include <normal_fragment_maps>', uv(CH.normal_fragment_maps) + '\n{ vec2 gx = dFdx(rT), gy = dFdy(rT); float h0 = rD.x, ok = smoothstep(0.12, 0.05, length(gx) + length(gy)); if (ok > 0.0) normal = rPert(-vViewPosition, normal, vec2(texture2D(tDet, rT + gx).x - h0, texture2D(tDet, rT + gy).x - h0) * uDet.y * ok); }');
  };
  SS.realMat = (m, o = {}) => {
    if (SS.realLevel() < 2 || !m || !m.isMeshStandardMaterial || m.userData.real || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return m; const sk = m.map && m.map.surfKind, k = sk && KIND[sk], kind = o.kind || (k ? k[0] : m.map ? 'plaster' : guess(m)), how = HOW[kind].slice(); if (m.map) { how[3] *= 0.45; how[1] *= 0.8; }
    m.userData.real = { kind, how, pom: o.pom !== undefined ? o.pom : k ? k[1] : 0, dirt: m.map ? 0 : o.dirt === undefined ? 1 : o.dirt, ax: o.grain || 0 }; m.onBeforeCompile = compile; if (m.userData.real.pom && m.bumpMap) { m.defines = Object.assign({}, m.defines, { R_POM: 1 }); m.bumpScale *= 0.6; } return m;
  };

  // ---------- a box with rounded edges ----------
  SS.bevelBox = (w, h, d) => {
    const mn = Math.min(w, h, d); if (mn < 0.024) return new THREE.BoxGeometry(w, h, d); const c = Math.min(0.014, mn * 0.2), H = [w / 2, h / 2, d / 2], D = [w, h, d], P = [], N = [], U = [];
    const nrm = (a, s) => { const n = [0, 0, 0]; n[a] = s; return n; }, pt = (a, s, o) => { const p = [0, 0, 0]; for (let i = 0; i < 3; i++) p[i] = i === a ? s * H[i] : o[i] * (H[i] - c); return p; };
    const uvOf = (p, a, s) => (a === 0 ? [-s * p[2] / D[2] + 0.5, p[1] / D[1] + 0.5] : a === 1 ? [p[0] / D[0] + 0.5, -s * p[2] / D[2] + 0.5] : [s * p[0] / D[0] + 0.5, p[1] / D[1] + 0.5]);
    const tri = (A, B, C, out) => { const e = B[0].map((v, i) => v - A[0][i]), f = C[0].map((v, i) => v - A[0][i]), x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const v of x[0] * out[0] + x[1] * out[1] + x[2] * out[2] >= 0 ? [A, B, C] : [A, C, B]) { P.push(...v[0]); N.push(...v[1]); U.push(...v[2]); } };
    const v = (a, s, o) => { const p = pt(a, s, o); return [p, nrm(a, s), uvOf(p, a, s)]; }, q = (A, B, C, E, out) => { tri(A, B, C, out); tri(A, C, E, out); };
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, e = (a + 2) % 3; for (const s of [-1, 1]) { const o = (i, j) => { const r = [0, 0, 0]; r[a] = s; r[b] = i; r[e] = j; return r; }; q(v(a, s, o(-1, -1)), v(a, s, o(1, -1)), v(a, s, o(1, 1)), v(a, s, o(-1, 1)), nrm(a, s)); for (const s2 of [-1, 1]) { const l = (k) => { const r = [0, 0, 0]; r[a] = s; r[b] = s2; r[e] = k; return r; }, out = l(0); q(v(a, s, l(-1)), v(a, s, l(1)), v(b, s2, l(1)), v(b, s2, l(-1)), out); } } }
    for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { const o = [i, j, k]; tri(v(0, i, o), v(1, j, o), v(2, k, o), o); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
  };

  // ---------- mouldings, panels, beams, books and shade for a map made with js/rooms.js ----------
  const hex = (c, k = 1) => { const q = new THREE.Color(c); return q.multiplyScalar(k).getHex(); };
  SS.Relief = function (T, H) {
    const K = SS.VesperKit, { std } = K, { open, isGap, topOf, Zo, tile, cols, rows, lvAt, lvG, secret, cfg } = H, RL = SS.realLevel(), B = new Map(), DIRS = K.DIRS;
    const bat = (mat, x, z) => { const lv = lvAt(x, z), k = mat.uuid + lv; let b = B.get(k); if (!b) B.set(k, (b = { mat, lv, p: [], n: [] })); return b; };
    const Q = (b, a, c, d, e, n) => { for (const p of [a, c, d, a, d, e]) { b.p.push(p[0], p[1], p[2]); b.n.push(n[0], n[1], n[2]); } };
    // a profile drawn out along a wall, from s0 to s1 (metres from its middle), mitred where it goes round a corner
    const sweep = (mat, w, prof, s0 = -1, s1 = 1) => {
      const b = bat(mat, w.x + w.dc, w.zz + w.dr), tx = w.dr, tz = -w.dc, end = (s) => { if (Math.abs(s) < 1) return 0; const g = Math.sign(s), a = w.a + tx * g, r = w.b + tz * g; if (!open(a, r)) return -g; const c = w.c + tx * g, q = w.r + tz * g; return open(c, q) && !isGap(c, q) ? g : 0; }, e0 = end(s0), e1 = end(s1), P = (s, e, o) => { const l = s + e * o[0]; return [w.x + tx * l + w.dc * o[0], o[1], w.zz + tz * l + w.dr * o[0]]; };
      for (let i = 0; i < prof.length - 1; i++) { const p = prof[i], q = prof[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, n = [w.dc * dy / l, -dx / l, w.dr * dy / l]; Q(b, P(s0, e0, p), P(s1, e1, p), P(s1, e1, q), P(s0, e0, q), n); }
    };
    const face = (mat, w, s0, s1, y0, y1, o) => { const b = bat(mat, w.x + w.dc, w.zz + w.dr), tx = w.dr, tz = -w.dc, P = (s, y) => [w.x + tx * s + w.dc * o, y, w.zz + tz * s + w.dr * o]; Q(b, P(s0, y0), P(s1, y0), P(s1, y1), P(s0, y1), [w.dc, 0, w.dr]); };
    // one raised and fielded panel
    const panel = (mat, w, s0, s1, y0, y1) => {
      const b = bat(mat, w.x + w.dc, w.zz + w.dr), tx = w.dr, tz = -w.dc, R = [[0, 0.012], [0.012, 0.032], [0.03, 0.034], [0.046, 0.012], [0.085, 0.012], [0.135, 0.03]], P = (s, y, o) => [w.x + tx * s + w.dc * o, y, w.zz + tz * s + w.dr * o];
      for (let i = 0; i < R.length - 1; i++) { const [a, o] = R[i], [c, u] = R[i + 1], l = Math.hypot(c - a, u - o), k = (c - a) / l, m = -(u - o) / l; const A = [P(s0 + a, y0 + a, o), P(s1 - a, y0 + a, o), P(s1 - a, y1 - a, o), P(s0 + a, y1 - a, o)], C = [P(s0 + c, y0 + c, u), P(s1 - c, y0 + c, u), P(s1 - c, y1 - c, u), P(s0 + c, y1 - c, u)], N = (sx, sy) => [w.dc * k + tx * sx * -m * -1, sy * m, w.dr * k + tz * sx * -m * -1];
        Q(b, A[0], A[1], C[1], C[0], N(0, 1)); Q(b, A[1], A[2], C[2], C[1], N(-1, 0)); Q(b, A[2], A[3], C[3], C[2], N(0, -1)); Q(b, A[3], A[0], C[0], C[3], N(1, 0)); }
      const [a, o] = R[R.length - 1]; Q(b, P(s0 + a, y0 + a, o), P(s1 - a, y0 + a, o), P(s1 - a, y1 - a, o), P(s0 + a, y1 - a, o), [w.dc, 0, w.dr]);
    };
    const inst = new Map(), boxG = new THREE.BoxGeometry(1, 1, 1), put = (mat, lv, x, y, z, sx, sy, sz, ry = 0) => { const k = mat.uuid + lv; let l = inst.get(k); if (!l) inst.set(k, (l = { mat, lv, m: [] })); l.m.push(T.M4(x, y, z, ry, sx, sy, sz)); };
    const SK = (h, o) => [[o, 0], [o, h * 0.72], [o * 0.62, h * 0.86], [o * 0.5, h * 0.94], [0.004, h]], CR = (y, k = 1) => [[0.002, y - 0.055 * k], [0.018 * k, y - 0.05 * k], [0.024 * k, y - 0.02 * k], [0.046 * k, y - 0.008 * k], [0.046 * k, y + 0.014 * k], [0.03 * k, y + 0.026 * k], [0.002, y + 0.034 * k]], CO = (h, k = 1) => [[0.002, h - 0.24 * k], [0.02 * k, h - 0.235 * k], [0.026 * k, h - 0.2 * k], [0.05 * k, h - 0.13 * k], [0.095 * k, h - 0.075 * k], [0.13 * k, h - 0.055 * k], [0.134 * k, h - 0.03 * k], [0.16 * k, h - 0.02 * k], [0.16 * k, h]];

    // the wall's own skin says what it wants (K.panelWall and friends leave a note on their texture)
    const rel = (w) => { const m = T.wallMat(w.Z.wallf ? w.Z.wallf(w.a, w.b, w.dc, w.dr) : w.Z.wall), t = m && m.map; return (t && t.rel) || { type: t && t.surfKind === 'brick' ? 'brick' : t && t.surfKind === 'stone' ? 'brick' : t && t.surfKind === 'floor' ? 'tile' : 'none' }; };
    const gr0 = (w) => (w.dr ? 1 : 2), face0 = new Map(); T.faceAt = (x, y, z, nx, nz) => { const f = face0.get(Math.round((x - nx * 0.5) / S) + ',' + Math.round((z - nz * 0.5) / S) + ',' + Math.round(nx) + ',' + Math.round(nz)); return f && y < f[0] ? f[1] : 0; };
    if (cfg.relief !== false) for (const w of T.walls) {
      if (isGap(w.a, w.b) || tile(w.a, w.b) === '^' || w.Z.rough) continue; const R = rel(w), Z = w.Z, h = w.h, lo = Math.min(h, WH), y0 = (f) => lo - f * WH, up = Z.up || 0x4a3c34, W = w.win, cut = (y) => (W && y > W[0] - 0.12 && y < W[1] + 0.05 ? [[-1, W[2] - W[3] / 2 - 0.06], [W[2] + W[3] / 2 + 0.06, 1]] : [[-1, 1]]), along = (m, prof, y) => { for (const [a, b] of cut(y)) if (b - a > 0.05) sweep(m, w, prof, a, b); };
      if (Z.out && R.type === 'siding') { /* lapped boards you can see the edges of, a corner post where the house turns, a frieze under the eaves */
        const M = std(R.col, null, 0.75, { kind: 'wood', grain: gr0(w) }), TR = std(R.trim || 0xcfc6b2, null, 0.7), n = 15, y1 = 0.3, st = (h - y1 - 0.2) / n; if (RL) { const p = []; for (let i = 0; i < n; i++) p.push([0.012, y1 + i * st], [0.05, y1 + i * st], [0.014, y1 + (i + 1) * st]); sweep(M, w, p); face0.set([w.c, w.r, w.dc, w.dr].join(), [h, 0.04]); } sweep(std(0x3c3834, null, 0.95), w, [[0.07, 0], [0.07, 0.27], [0.002, 0.3]]); sweep(TR, w, [[0.002, h - 0.22], [0.06, h - 0.22], [0.075, h - 0.05], [0.1, h], [0.002, h]]);
        for (const s of [-1, 1]) { const a = w.a + w.dr * s, r = w.b - w.dc * s; if (open(a, r) && open(w.c + w.dr * s, w.r - w.dc * s)) put(TR, lvAt(w.x, w.zz), w.x + w.dr * s * 0.97 + w.dc * 0.02, h / 2, w.zz - w.dc * s * 0.97 + w.dr * 0.02, 0.16, h, 0.1, Math.atan2(w.dc, w.dr)); } continue; }
      if (Z.out) { if (RL && h > 2) { const st = std(0x3a3835, null, 0.9); sweep(st, w, [[0.06, 0], [0.06, 0.3], [0.02, 0.36], [0.002, 0.37]]); sweep(st, w, [[0.002, h - 0.2], [0.09, h - 0.14], [0.09, h - 0.02], [0.002, h]]); if (h > WH + 1.4) sweep(st, w, [[0.002, WH - 0.05], [0.05, WH - 0.02], [0.05, WH + 0.07], [0.002, WH + 0.1]]); } const F = Z.upTex && T.wallMat(Z.upTex).map.rel; // windows painted on the house get sills, lintels and bars you can see the side of
        if (RL && F && F.type === 'facade' && h > WH + 1) { const [l, t, r, b] = F.px, st = std(hex(F.col || 0x6a665a, 0.8), null, 0.9), fr = std(0x1c1a18, null, 0.6), wd = (r - l) / 64, tx = w.dr, tz = -w.dc, c0 = w.x * tx + w.zz * tz, cx = (l + r) / 128, s = (((cx - c0 + 1) % 4) + 4) % 4 - 1, lv = lvAt(w.x + w.dc, w.zz + w.dr), ry = Math.atan2(w.dc, w.dr); if (s < 1) for (let k = 0; k < 3; k++) { const y0 = WH + k * 4 + (256 - b) / 64, y1 = WH + k * 4 + (256 - t) / 64; if (y0 > h - 0.5) break; const y2 = Math.min(y1, h - 0.24), at = (m, o, y, d, sx, sy, sz) => put(m, lv, w.x + tx * (s + o) + w.dc * d, y, w.zz + tz * (s + o) + w.dr * d, sx, sy, sz, ry); at(st, 0, y0 - 0.06, 0.12, wd + 0.42, 0.12, 0.28); if (y1 < h - 0.3) at(st, 0, y1 + 0.1, 0.07, wd + 0.4, 0.2, 0.16); for (const q of [-1, 1]) at(st, q * (wd / 2 + 0.07), (y0 + y2) / 2, 0.05, 0.15, y2 - y0, 0.12); for (const q of [-1, 0, 1]) at(fr, q * wd * 0.33 * (q ? 1.42 : 1), (y0 + y2) / 2, 0.03, 0.05, y2 - y0, 0.05); for (const q of [0.33, 0.66]) at(fr, 0, y0 + (y1 - y0) * q > y2 ? y2 : y0 + (y1 - y0) * q, 0.03, wd, 0.05, 0.05); } }
        continue; }
      const gr = w.dr ? 1 : 2, dado = std(hex(R.dado || 0x2a1c12, 0.85), null, 0.55), rail = std(hex(R.rail || R.dado || 0x2a1c12, R.rail ? 0.7 : 1.15), null, 0.5, { grain: gr });
      if (R.type === 'panel' && !w.shelf) { const y = y0(R.y || 0.64), top = W && W[0] < y + 0.1 ? Math.min(y, W[0] - 0.14) : y; sweep(dado, w, SK(0.2, 0.036)); if (RL) { face(dado, w, -1, 1, 0.18, top, 0.01); face0.set([w.c, w.r, w.dc, w.dr].join(), [y, 0.034]); if (top > 0.7) for (const a of [-1, 0]) panel(dado, w, a + 0.09, a + 0.91, 0.27, top - 0.11); } along(rail, CR(y), y); if (h > 3) along(rail, CR(2.62, 0.6), 2.62); }
      else if (R.type === 'full' && !w.shelf) { sweep(dado, w, SK(0.22, 0.04)); if (RL) { face(dado, w, -1, 1, 0.2, lo, 0.01); face0.set([w.c, w.r, w.dc, w.dr].join(), [lo, 0.034]); for (const a of [-1, 0]) for (const [p, q] of [[0.29, 0.98], [1.1, 2.1], [2.22, 3.04]]) if (!W || q < W[0] - 0.1) panel(dado, w, a + 0.08, a + 0.92, p, Math.min(q, lo - 0.1)); } along(rail, CR(1.04, 0.8), 1.04); }
      else if (R.type === 'logs') { if (RL) { const n = 8, st = lo / n, M = [std(0x34200f, null, 0.85, { kind: 'wood', grain: gr }), std(0x2a190c, null, 0.85, { kind: 'wood', grain: gr })]; for (let i = 0; i < n; i++) { const p = []; for (let k = 0; k <= 6; k++) { const a = -PI / 2 + PI * k / 6; p.push([0.004 + Math.cos(a) * 0.13, (i + 0.5) * st + Math.sin(a) * st * 0.49]); } sweep(M[K.hsh(w.c, w.r, i) % 2], w, p); } face0.set([w.c, w.r, w.dc, w.dr].join(), [lo, 0.13]); } }
      else if (R.type === 'two') { sweep(std(0x15120f, null, 0.5), w, SK(0.17, 0.026)); along(std(hex(R.rail || 0x2a3428, 0.6), null, 0.45), CR(y0(R.y || 0.56), 0.85), y0(R.y || 0.56)); }
      else if (R.type === 'tile') { sweep(std(hex(R.rail || 0x59625f, 0.8), null, 0.25), w, [[0.05, 0], [0.036, 0.02], [0.016, 0.06], [0.014, 0.15], [0.002, 0.16]]); }
      else if (R.type === 'books' && !w.busy) { const B2 = std(0x1c100a, null, 0.6); w.shelf = 1; if (RL) { face(std(0x070403, null, 0.95), w, -1, 1, 0, lo, 0.02); const n = 6, st = (lo - 0.12) / n, x = w.x + w.dc * 0.14, z = w.zz + w.dr * 0.14, ry = Math.atan2(w.dc, w.dr), lv = lvAt(w.x + w.dc, w.zz + w.dr); for (let i = 0; i <= n; i++) put(B2, lv, x, 0.06 + i * st, z, 2, i ? 0.035 : 0.12, 0.27, ry); for (const s of [-1, 0]) put(B2, lv, x + w.dr * s, lo / 2, z - w.dc * s, 0.05, lo, 0.28, ry); for (let i = 0; i < n; i++) for (const s of [-0.5, 0.5]) T.bookRow(w.x + w.dc * 0.13 + w.dr * s, 0.06 + i * st + 0.018, w.zz + w.dr * 0.13 - w.dc * s, ry, 0.93, st - 0.05); } }
      else if (R.type === 'none' && !Z.rough) { if (RL) sweep(std(hex(up, 0.4), null, 0.6), w, SK(0.14, 0.024)); }
      if (Z.ceil !== 'none' && h > 2.75 && R.type !== 'brick' && !(W && W[1] > h - 0.3)) { const wood = Z.ceil === 'coffer' || Z.ceil === 'beams'; sweep(wood ? std(Z.beamCol || hex(0x5a3a22, 0.62), null, 0.6, { kind: 'wood', grain: gr }) : std(hex(up, 0.95), null, 0.85), w, CO(h, h > 4.4 ? 1.35 : h > 3.3 ? 1 : 0.62)); }
    }
    // door casings, on both sides of every way through (but not round a wall that is meant to look whole)
    if (cfg.relief !== false) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (!open(c, r) || !isGap(c, r) || secret(c, r)) continue; const gh = topOf(c, r), lv = lvAt(c * S, r * S);
      for (const [dc, dr] of DIRS) { const a = c + dc, b = r + dr; if (!open(a, b) || isGap(a, b)) continue; const Z = Zo(a, b); if (Z.nowall || Z.rough || tile(a, b) === '^') continue; const h2 = topOf(a, b), R = rel({ Z, a, b, dc: -dc, dr: -dr }), M = Z.out || Z.casing ? std(Z.casing || 0x3a3835, null, 0.9) : R.type === 'panel' || R.type === 'full' || R.type === 'books' ? std(hex(R.dado || 0x24160d, 1), null, 0.5) : R.type === 'two' ? std(hex(R.low || 0x24303a, 0.55), null, 0.4) : std(0x24282a, null, 0.5, R.type === 'brick' ? {} : { metalness: 0.3 }), x = c * S + dc * 1.03, z = r * S + dr * 1.03, tx = Math.abs(dr), tz = Math.abs(dc), hh = Math.min(gh, h2 - 0.02), ry = tz ? PI / 2 : 0; let l = 2, off = 0;
        for (const s of [-1, 1]) if (!open(c + tx * s, r + tz * s)) { const p = 1.075; put(M, lv, x + tx * s * p, hh / 2, z + tz * s * p, 0.17, hh, 0.09, ry); if (RL) { put(M, lv, x + dc * 0.045 + tx * s * (p + 0.055), hh / 2, z + dr * 0.045 + tz * s * (p + 0.055), 0.05, hh, 0.03, ry); put(M, lv, x + dc * 0.01 + tx * s * p, 0.13, z + dr * 0.01 + tz * s * p, 0.2, 0.26, 0.11, ry); } l += 0.16; off += s * 0.08; }
        if (h2 > gh + 0.24) { put(M, lv, x + tx * off, gh + 0.075, z + tz * off, l, 0.17, 0.09, ry); if (RL) put(M, lv, x + dc * 0.03 + tx * off, gh + 0.185, z + dr * 0.03 + tz * off, l + 0.08, 0.05, 0.15, ry); } }
    }
    // ceilings: beams that are there, coffers you could hide something in
    if (RL && cfg.relief !== false) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (!open(c, r) || isGap(c, r) || tile(c, r) === '^') continue; const Z = Zo(c, r); if (Z.out || (Z.ceil !== 'beams' && Z.ceil !== 'coffer')) continue; const h = topOf(c, r), x = c * S, z = r * S, lv = lvAt(x, z), M = std(Z.beamCol || hex(0x5a3a22, Z.ceil === 'beams' ? 0.5 : 0.62), null, 0.6, { kind: 'wood', grain: 1 }), M2 = std(Z.beamCol || hex(0x5a3a22, Z.ceil === 'beams' ? 0.5 : 0.62), null, 0.6, { kind: 'wood', grain: 2 }), big = h > 4 ? 1 : 0.65;
      if (Z.ceil === 'beams') { put(M, lv, x, h - 0.13 * big, z, 2, 0.26 * big, 0.2 * big + 0.04); if (c % 4 === 0) put(M2, lv, x, h - 0.19 * big, z, 0.3 * big, 0.38 * big, 2); }
      else { if (c % 2 === 0) { put(M2, lv, x, h - 0.12 * big, z, 0.4, 0.24 * big, 2); if (RL > 1) for (const s of [-1, 1]) put(M2, lv, x + s * 0.27, h - 0.06 * big, z, 0.14, 0.12 * big, 2); } if (r % 2 === 0) { put(M, lv, x, h - 0.12 * big, z, 2, 0.24 * big, 0.4); if (RL > 1) for (const s of [-1, 1]) put(M, lv, x, h - 0.06 * big, z + s * 0.27, 2, 0.12 * big, 0.14); } }
    }
    for (const l of inst.values()) { const m = T.inst(boxG, l.mat, l.m, { level: l.lv, shadow: false }); if (m) m.userData.noCollide = true; }
    for (const b of B.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(b.p.length / 3 * 2), 2)); g.computeBoundingSphere(); const q = new THREE.Mesh(g, b.mat); q.receiveShadow = true; q.matrixAutoUpdate = false; q.userData.noCollide = true; lvG(b.lv).add(q); }

    // ---- books: a few different shelves of them, used again and again ----
    if (T._rows.length) {
      const M = SS.realMat(SS.std(0xffffff, null, 0.75, { vertexColors: true, plain: true }), { kind: 'cloth', dirt: 0 }), COL = [0x34100c, 0x101a26, 0x14200f, 0x36220c, 0x241420, 0x54482e, 0x181510, 0x2c180c, 0x122220, 0x40200f, 0x2a2018, 0x3e3420].map((c) => new THREE.Color(c)), gold = new THREE.Color(0x4a340e), pg = new THREE.Color(0x4a4230), V = [];
      for (let k = 0; k < 6; k++) { const p = [], n = [], c = [], box = (x0, x1, y0, y1, z0, z1, col, tilt, top) => { const F = [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], col], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], top || col], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], col]]; for (const f of F) for (const i of [0, 1, 2, 0, 2, 3]) { const v = f[i], y = v[1]; p.push(v[0] + tilt * y, y, v[2]); n.push(...f[4]); c.push(f[5].r, f[5].g, f[5].b); } };
        let x = -0.5; while (x < 0.47) { if (Math.random() < 0.05) { x += rand(0.04, 0.14); continue; } const w = Math.min(0.5 - x, rand(0.022, 0.062)), h = rand(0.6, 0.94), z = rand(0.03, 0.075), col = COL[Math.floor(rand(0, COL.length))].clone().multiplyScalar(rand(0.35, 0.8)), t = Math.random() < 0.07 ? rand(0.03, 0.1) : 0; box(x + 0.0015, x + w - 0.0015, 0, h, -0.09, z, col, t, pg); if (w > 0.034 && Math.random() < 0.6) for (const y of [0.16, 0.78]) box(x + 0.001, x + w - 0.001, h * y, h * y + 0.025, z - 0.004, z + 0.0015, gold, t); x += w; }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); V.push(g); }
      const by = {}; T._rows.forEach((q, i) => { const k = q.lv * 6 + (K.hsh(q.x * 7 | 0, q.z * 7 | 0, i) % 6); (by[k] = by[k] || []).push(q.m); }); for (const k in by) T.inst(V[k % 6], M, by[k], { level: Math.floor(k / 6), shadow: false });
    }

    // ---- shade: where floor meets wall, where wall meets ceiling, and under whatever stands about ----
    if (RL) {
      const A = {}, card = (P, u, k, x, z) => { const lv = lvAt(x, z), b = A[lv] || (A[lv] = { p: [], u: [] }); for (const i of [0, 1, 2, 0, 2, 3]) { b.p.push(...P[i]); b.u.push(u[i][0], u[i][1], k); } }, flatC = (x, z, w, d, k, y = 0.014) => card([[x - w, y, z + d], [x + w, y, z + d], [x + w, y, z - d], [x - w, y, z - d]], [[0, 0], [1, 0], [1, 1], [0, 1]], k, x, z);
      if (cfg.relief !== false) for (const w of T.walls) { const o = w.Z.out, tx = w.dr, tz = -w.dc, x = w.x + w.dc, z = w.zz + w.dr, st = (o0, y0, o1, y1, k) => card([[w.x - tx + w.dc * o0, y0, w.zz - tz + w.dr * o0], [w.x + tx + w.dc * o0, y0, w.zz + tz + w.dr * o0], [w.x + tx + w.dc * o1, y1, w.zz + tz + w.dr * o1], [w.x - tx + w.dc * o1, y1, w.zz - tz + w.dr * o1]], [[0.5, 0.5], [0.5, 0.5], [0.5, 1], [0.5, 1]], k, x, z); if (tile(w.a, w.b) === '^') continue; st(0, 0.013, o ? 1.1 : 0.75, 0.013, 0.62); if (!o && w.Z.ceil !== 'none') { st(0.004, w.h, 0.004, w.h - 0.75, 0.5); }
        for (const s of [-1, 1]) if (!open(w.a + tx * s, w.b + tz * s)) { const e = 0.005, P = (l, y) => [w.x + tx * s * l + w.dc * e, y, w.zz + tz * s * l + w.dr * e], q = [P(1, 0), P(0.35, 0), P(0.35, w.h), P(1, w.h)], u = [[0.5, 0.5], [0.5, 1], [0.5, 1], [0.5, 0.5]]; if (s > 0) { q.reverse(); u.reverse(); } card(q, u, 0.42, x, z); } }
      for (const q of T._shade) flatC(q[0], q[1], q[2], q[3], q[4]);
      const M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: 'attribute vec3 aU; varying vec3 vU; varying float vD; void main(){ vU = aU; vec4 m = modelViewMatrix * vec4(position, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec3 vU; varying float vD; void main(){ vec2 e = smoothstep(0.0, 0.5, vU.xy) * smoothstep(1.0, 0.5, vU.xy); float a = e.x * e.y * vU.z * smoothstep(34.0, 12.0, vD); if (a < 0.004) discard; gl_FragColor = vec4(0.0, 0.0, 0.0, a); }' });
      for (const lv in A) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A[lv].p, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(A[lv].u, 3)); g.computeBoundingSphere(); const q = new THREE.Mesh(g, M); q.userData.noCollide = true; q.renderOrder = -1; q.raycast = () => {}; lvG(+lv).add(q); }
    }
  };
})(window.SS);
