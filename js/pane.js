// DEAD HOURS: the start screen is a window. Frost grows over it, somebody writes the name of the game in it with a wet finger, and
// something stands on the other side. You can wipe the glass; where you wipe, nobody is there. Any key, and it comes through.
//   SS.Pane.start(host)          puts the glass into #title; false if this machine cannot draw it (the plain logo stays then)
//   SS.Pane.frame(canvas, dt)    called right after the menu scene was drawn: the scene shines through the ice
//   SS.Pane.wipe(x, y)           a finger or the pointer at x, y (page pixels)
//   SS.Pane.hit(x, y)            the hand, the cracks, the fall. Returns after how many ms the menu may come in
// The ice itself is one picture (img/title/frost.webp): how bright each crystal is above, when the frost got there below.
(function (SS) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rand = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let S = null; // everything while the window is up

  // ---------- the letters, as a finger draws them: strokes in a box of 0.72 by 1 ----------
  const ABC = {
    D: [[[0.12, -0.03], [0.1, 0.5], [0.15, 1.05]], [[0.0, 0.07], [0.3, 0.02], [0.63, 0.24], [0.69, 0.56], [0.5, 0.86], [0.03, 1.02]]],
    E: [[[0.14, -0.02], [0.11, 0.5], [0.15, 1.02]], [[0.05, 0.05], [0.68, -0.03]], [[0.1, 0.5], [0.56, 0.43]], [[0.06, 0.99], [0.72, 0.9]]],
    A: [[[0.37, -0.05], [0.2, 0.48], [-0.02, 1.06]], [[0.34, -0.03], [0.55, 0.5], [0.74, 1.08]], [[0.06, 0.7], [0.68, 0.6]]],
    H: [[[0.1, -0.04], [0.12, 0.5], [0.06, 1.06]], [[0.64, -0.07], [0.61, 0.5], [0.67, 1.08]], [[0.02, 0.56], [0.72, 0.43]]],
    O: [[[0.45, -0.02], [0.14, 0.13], [0.03, 0.5], [0.14, 0.87], [0.4, 1.02], [0.65, 0.76], [0.67, 0.36], [0.5, 0.05], [0.24, 0.03]]],
    U: [[[0.08, -0.05], [0.06, 0.56], [0.16, 0.92], [0.38, 0.99], [0.58, 0.8], [0.64, 0.4], [0.65, -0.07]]],
    R: [[[0.12, -0.03], [0.1, 0.5], [0.13, 1.07]], [[0.01, 0.06], [0.44, -0.01], [0.65, 0.2], [0.5, 0.44], [0.08, 0.56]], [[0.22, 0.52], [0.48, 0.78], [0.8, 1.12]]],
    S: [[[0.68, 0.13], [0.42, -0.02], [0.12, 0.1], [0.13, 0.35], [0.44, 0.5], [0.66, 0.7], [0.5, 0.97], [0.22, 1.02], [-0.02, 0.84]]],
  };
  const spline = (P, n) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, f = (q) => 0.5 * (2 * b[q] + 0.86 * (c[q] - a[q]) * t + (1.72 * a[q] - 5.14 * b[q] + 4.28 * c[q] - 0.86 * d[q]) * t * t + (-0.86 * a[q] + 3.14 * b[q] - 3.14 * c[q] + 0.86 * d[q]) * t * t * t); o.push([f(0), f(1)]); } } o.push(P[P.length - 1]); return o; };
  function layout(asp) { // where every stroke goes: two lines, a little crooked. All lengths in screen heights
    const lh = Math.min(0.285, 0.84 * asp / 4.5), out = [], y0 = (asp < 1 ? 0.4 : 0.455) - lh * 1.17;
    ['DEAD', 'HOURS'].forEach((w, l) => { const W = w.length * 0.72 + (w.length - 1) * 0.2, x0 = asp / 2 - W * lh / 2 + (l ? 0.03 : -0.05) * lh, a = l ? 0.018 : -0.026; [...w].forEach((c, i) => { const dx = i * 0.92, wob = [0.02, -0.035, 0.03, -0.01, 0.025][i] * (l ? -1 : 1); for (const s of ABC[c]) out.push(spline(s, Math.max(10, Math.round(84 / (s.length - 1)))).map(([x, y]) => { const X = (x + dx) * lh, Y = (y * (1 + wob) + wob + l * 1.2) * lh; return [x0 + X, y0 + Y + (X - W * lh / 2) * a]; })); }); });
    return { lh, S: out };
  }

  // ---------- stamps: red says how far the frost is gone, green how much blood is there ----------
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); if (f) f(x, w, h); return c; };
  const dot = (r, g) => cv(96, 96, (x) => { const I = x.createImageData(96, 96); for (let i = 0; i < 9216; i++) { const d = Math.hypot(i % 96 - 47.5, ((i / 96) | 0) - 47.5) / 47.5, q = i * 4; I.data[q] = 255 * r * clamp((1 - d) / 0.3, 0, 1); I.data[q + 1] = 255 * g * Math.sqrt(clamp(1 - (d / 0.86) ** 2, 0, 1)); I.data[q + 3] = d < 1 ? 255 : 0; } x.putImageData(I, 0, 0); });
  const palm = () => cv(300, 360, (x) => { // a left hand, pressed flat: pads with gaps between them, a hollow in the middle
    x.filter = 'blur(2.5px)'; const cap = (ax, ay, bx, by, w, a) => { x.strokeStyle = `rgb(${a * 0.8 | 0},${a},0)`; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); }; x.globalCompositeOperation = 'lighten';
    const fin = (bx, by, a, L, w) => { let p = 0; for (const [l, g] of [[0.36, 0.1], [0.24, 0.09], [0.22, 0]]) { const q = p + l; cap(bx + Math.cos(a) * p * L, by + Math.sin(a) * p * L, bx + Math.cos(a) * q * L, by + Math.sin(a) * q * L, w * (1 - p * 0.22), 235); p = q + g; } };
    fin(74, 172, -1.93, 118, 34); fin(120, 146, -1.67, 138, 37); fin(168, 146, -1.47, 132, 37); fin(212, 166, -1.2, 108, 32); fin(66, 262, -2.6, 82, 40);
    cap(84, 212, 214, 204, 46, 230); cap(94, 250, 112, 306, 62, 225); cap(204, 240, 184, 314, 60, 225); cap(116, 326, 176, 328, 46, 215); cap(140, 262, 158, 280, 44, 120);
    x.filter = 'none'; x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 150; i++) { x.globalAlpha = rand(0.2, 0.8); x.beginPath(); x.arc(rand(20, 280), rand(10, 350), rand(0.8, 3.4), 0, TAU); x.fill(); }
  });

  // ---------- the glass ----------
  const VS = `#version 300 es
  in vec2 aP; in vec2 aC; in vec3 aR; in float aE; uniform vec2 uI, uSh; uniform float uT, uA; out vec2 p; out float e, li;
  void main() {
    p = aP; e = aE; li = 0.; vec3 d = vec3(aP - aC, 0.); vec2 c = aC; float z = 0.;
    if (uT > 0.) { float L = distance(aC, uI), t = max(0., uT - L * .11 - aR.z * .05); vec3 ax = normalize(aR - .5); float an = t * (2.2 + 5. * aR.x), k = cos(an), s = sin(an);
      d = d * k + cross(ax, d) * s + ax * dot(ax, d) * (1. - k); vec2 dir = (aC - uI) / max(L, .02); c += dir * t * (.18 + .5 * aR.y) / (.5 + L) + vec2(0., 1.75 * t * t - .1 * t); z = t * (.95 * aR.y - .12) + d.z; li = abs(s) * (.4 + .6 * abs(ax.x)); }
    vec2 m = vec2(uA * .5, .5), q = (c + d.xy - m) / max(.25, 1. - z * .8) + m + uSh; gl_Position = vec4(q.x / uA * 2. - 1., 1. - q.y * 2., 0., 1.);
  }`;
  const FS = `#version 300 es
  precision highp float; in vec2 p; in float e, li; out vec4 o; uniform sampler2D uF, uS, uD, uB; uniform float uA, uGrow, uTime, uCrack, uT; uniform vec2 uI, uM; uniform vec4 uG;
  float hs(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
  float ns(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
  float H(vec2 u) { return texture(uF, vec2(u.x, clamp(u.y, .002, .998) * .5)).r; }
  float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
  vec3 B(vec2 u, float r) { return (texture(uB, u).rgb * 2. + texture(uB, u + vec2(r, r)).rgb + texture(uB, u + vec2(-r, r)).rgb + texture(uB, u + vec2(r, -r)).rgb + texture(uB, u - vec2(r, r)).rgb) / 6.; }
  void main() {
    const float K = 16. / 9.; vec2 s = p / vec2(uA, 1.), u = uA > K ? vec2(s.x, (p.y - .5) * K / uA + .5) : vec2((p.x - uA * .5) / K + .5, p.y);
    float h = H(u), at = texture(uF, vec2(u.x, .5 + clamp(u.y, .002, .998) * .5)).r; vec2 x = vec2(1. / 1280., 1. / 720.); vec2 n = vec2(H(u + vec2(x.x, 0.)) - H(u - vec2(x.x, 0.)), H(u + vec2(0., x.y)) - H(u - vec2(0., x.y)));
    vec4 st = texture(uS, s), dy = texture(uD, s); float w = max(st.r, dy.r); w = smoothstep(.34, .7, w - (h - .3) * .34);
    float ice = smoothstep(at - .02, at + .1, uGrow * 1.14) * (1. - w);
    vec2 q = abs(s - .5) * 2.; float ed = smoothstep(.35, 1.35, length(q));
    vec3 b = B(clamp(s - n * .05, .01, .99), .03); float lum = dot(b, vec3(.3, .55, .15));
    // the ice: dim and blue in the thin places, bright where the crystals stand
    float fog = .5 + .5 * ns(p * 5.); vec3 c = mix(vec3(.055, .078, .115), vec3(.6, .7, .83), pow(h, 1.25) * .82 + .05 * fog); c = c * (.34 + 1.75 * lum) + b * .4; c *= mix(1.02, .4, ed);
    vec3 N = normalize(vec3(-n * 2.6, 1.)); float sp = pow(max(0., dot(N, normalize(vec3((uM - p) * 1.1, .55) + vec3(0., 0., 1.)))), 36.); c += vec3(.75, .87, 1.) * sp * h * .34;
    vec2 gl = floor(p * 330.); float tw = hs(gl); c += step(.9965, tw) * h * (.5 + .5 * sin(uTime * (1. + 3. * hs(gl + 3.)) + tw * 900.)) * vec3(.8, .9, 1.) * .8;
    c += 4. * w * (1. - w) * vec3(.10, .12, .15);
    // whoever that is
    vec2 r = (p - uG.xy) / uG.z; r.x += .05 * sin(r.y * 2. + uTime * .5); float f = smin(length((r - vec2(.025, -.4)) * vec2(1.1, .92)) - .1, length(max(abs(r - vec2(0., .32)) - vec2(.105, .42), 0.)) - .1, .09);
    f = smoothstep(.12, -.1, f) * uG.w; c = mix(c, c * vec3(.14, .13, .15), f);
    float a = ice * clamp(mix(.83, .97, ed) + .16 * h, 0., .985); vec3 R = c * a;
    // snow that has blown up against the outside of the glass
    float sn = .03 + .03 * ns(vec2(p.x * 3.2, 1.)) + .012 * ns(vec2(p.x * 13., 4.)) + .1 * pow(q.x, 9.), sk = smoothstep(-.012, .012, p.y - 1. + sn); R = mix(R, (vec3(.34, .4, .5) + .1 * ns(p * 60.)) * (.5 + 1.7 * lum) * (1. - .5 * smoothstep(0., .09, p.y - 1. + sn)), sk * .97); a = mix(a, 1., sk * .97);
    // what it was written with
    float bl = max(st.g, dy.g), z2 = 1.6 / 640.; vec2 bn = vec2(texture(uS, s + vec2(z2 / uA, 0.)).g - texture(uS, s - vec2(z2 / uA, 0.)).g, texture(uS, s + vec2(0., z2)).g - texture(uS, s - vec2(0., z2)).g);
    float dry = ns(p * 150.) * .5 + h * .5, ba = smoothstep(.06, .46, bl + (dry - .55) * .22 * (1. - smoothstep(.4, .8, bl))); vec3 bc = mix(vec3(.44, .006, .012), vec3(.12, .0, .004), smoothstep(.25, .92, bl)) * (.86 + .28 * dry);
    bc = bc * (.8 + 1.1 * lum) + pow(max(0., dot(normalize(vec3(-bn * 5., 1.)), normalize(vec3(-.5, -.8, 1.1)))), 26.) * vec3(.62, .46, .46) * .4 * smoothstep(.6, .85, bl); R = mix(R, bc, ba * .95); a = mix(a, 1., ba * .95);
    // it gives
    if (uCrack > 0.) { float D = distance(p, uI), fw = fwidth(e), ln = (1. - smoothstep(0., fw * 1.7, e)) * step(D, uCrack), sh = (1. - smoothstep(fw * 1.5, fw * 7., e)) * step(D, uCrack); R = mix(R, R * .5, sh * .5); R = mix(R, vec3(.72, .82, .92) * (.45 + 1.6 * lum), ln * .85); a = max(a, max(ln * .85, sh * .2));
      float cr = smoothstep(.1, .0, D - .05 * ns(p * 40.)) * ns(p * 120.); R = mix(R, vec3(.7, .78, .86), cr * .8); a = max(a, cr * .8); }
    if (uT > 0.) { R += vec3(.55, .68, .82) * li * (.12 + .3 * h * ice); a = max(a, .16 + .2 * li); float go = 1. - smoothstep(.7, 1.1, uT); R *= go; a *= go; }
    o = vec4(R, a);
  }`;
  function glass(asp, I) { // the pane, already in the pieces it will break into: rings round the place it is hit, spokes between them
    const rings = [0, 0.05, 0.12, 0.22, 0.36, 0.56, 0.82, 1.2, 1.8, 3], n = 17, V = [], pt = rings.map((r, j) => Array.from({ length: n }, (_, i) => { const a = (i + (j ? rand(-0.32, 0.32) : 0) + (j % 2) * 0.35) / n * TAU, q = r * (j > 1 ? rand(0.86, 1.16) : 1); return [I[0] + Math.cos(a) * q, I[1] + Math.sin(a) * q]; }));
    const poly = (L) => { const c = [0, 1].map((k) => L.reduce((a, q) => a + q[k], 0) / L.length); if (c[0] < -0.4 || c[0] > asp + 0.4 || c[1] < -0.4 || c[1] > 1.4) { if (!L.some((q) => q[0] > 0 && q[0] < asp && q[1] > 0 && q[1] < 1) && Math.hypot(c[0] - asp / 2, c[1] - 0.5) > asp + 1) return; } const R = [Math.random(), Math.random(), Math.random()]; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; V.push(...c, ...c, ...R, 1, ...a, ...c, ...R, 0, ...b, ...c, ...R, 0); } };
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = pt[j][i], b = pt[j][k], c = pt[j + 1][k], d = pt[j + 1][i]; if (!j) poly([a, c, d]); else if ((i * 7 + j * 3) % 5 === 0) { poly([a, b, c]); poly([a, c, d]); } else poly([a, b, c, d]); }
    return new Float32Array(V);
  }

  function size() {
    const s = S, W = s.host.clientWidth || innerWidth, H = s.host.clientHeight || innerHeight; if (s.W === W && s.H === H) return; const first = !s.W; s.W = W; s.H = H; s.asp = W / H;
    const k = Math.min(Math.min(devicePixelRatio || 1, 1.5), Math.sqrt((SS.mobile ? 1.1e6 : 2.4e6) / (W * H))); s.cv.width = Math.round(W * k); s.cv.height = Math.round(H * k); s.gl.viewport(0, 0, s.cv.width, s.cv.height);
    const h = 640; s.ink = cv(Math.min(2048, Math.round(h * s.asp)), h); s.ix = s.ink.getContext('2d'); s.ix.fillRect(0, 0, s.ink.width, h); s.ix.globalCompositeOperation = 'lighten';
    s.wet = cv(Math.min(1200, Math.round(360 * s.asp)), 360); s.wx = s.wet.getContext('2d'); s.dirty = true; s.lay = layout(s.asp); s.at = 0; s.pq = s.pn = null; s.path = []; s.lay.S.forEach((L, i) => { const n = L.length; L.forEach((q, j) => s.path.push([q[0], q[1], i, j / (n - 1)])); s.path.push(null); }); s.drips = []; if (!first) { write(1e9); }
    mesh([s.asp * 0.6, 0.45]);
  }
  function mesh(I) { const s = S, gl = s.gl, V = glass(s.asp, I); s.I = I; s.n = V.length / 8; gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); gl.bufferData(gl.ARRAY_BUFFER, V, gl.DYNAMIC_DRAW); }

  // ---------- the finger, and what runs down from it ----------
  function put(x, y, r, a, img) { const s = S, k = s.ink.height; s.ix.globalAlpha = a; s.ix.drawImage(img, (x - r) * k, (y - r) * k, r * 2 * k, r * 2 * k); }
  function write(n) { // n points further along the letters
    const s = S; if (s.at >= s.path.length) return; const lh = s.lay.lh; s.dirty = true;
    while (n-- > 0 && s.at < s.path.length) {
      const q = s.path[s.at++]; if (!q) { s.pq = null; continue; } const e = q[3], r = lh * 0.1 * (1.12 - 0.42 * e * e) * (0.94 + 0.09 * Math.sin(e * 9 + q[2] * 1.7)), p = s.pq; put(q[0], q[1], r, 1, s.fDot);
      if (!p) { s.br = Array.from({ length: 17 }, (_, i) => { const o = i / 8 - 1; return [o * 0.8 + rand(-0.04, 0.04), 0.4 + 0.45 * Math.abs(o) ** 2.4 + rand(-0.12, 0.3), rand(0.45, 1.5), rand(0, 9)]; }); for (let i = 0; i < 4; i++) put(q[0] + rand(-0.4, 0.4) * r, q[1] + rand(-0.35, 0.35) * r, r * rand(0.35, 0.7), rand(0.5, 0.9), s.bDot); } // (a finger is a brush: every ridge of the skin leaves a line of its own, and runs dry in its own time)
      else { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, k = s.ink.height, x = s.ix, nx = -dy / L, ny = dx / L, m = s.pn || [nx, ny]; x.globalAlpha = 1; x.lineCap = 'round'; for (const [o, v, dry, ph] of s.br) { const w = v * clamp((dry - e * 0.86) * 4, 0.1, 1) * (0.8 + 0.3 * Math.sin(e * 26 + ph)); x.strokeStyle = `rgb(0,${(clamp(w, 0, 1) * 235) | 0},0)`; x.lineWidth = r * k * 0.17; x.beginPath(); x.moveTo((p[0] + m[0] * o * p[4]) * k, (p[1] + m[1] * o * p[4]) * k); x.lineTo((q[0] + nx * o * r) * k, (q[1] + ny * o * r) * k); x.stroke(); } s.pn = [nx, ny]; }
      s.pq = [q[0], q[1], 0, 0, r]; if (!p) s.pn = null; if (e > 0.99 && Math.random() < 0.75) for (let i = 0; i < 3; i++) put(q[0] + rand(-0.5, 0.5) * r, q[1] + rand(-0.2, 0.3) * r, r * rand(0.2, 0.5), 0.75, s.bDot);
      if ((e > 0.985 || e < 0.012 || Math.random() < 0.012) && s.drips.length < 26) { const m = Math.random() < 0.3; s.drips.push({ x: q[0] + rand(-0.3, 0.3) * r, y: q[1] + r * 0.4, r: lh * rand(0.016, 0.03), left: lh * (m ? rand(0.5, 1.1) : rand(0.12, 0.42)), v: lh * rand(0.05, 0.13), w: rand(0.2, 4), k: rand(0, 9) }); }
    }
  }
  function run(dt) {
    const s = S; for (const d of s.drips) { if (d.left <= 0 || (d.w -= dt) > 0) continue; let m = d.v * dt * (0.5 + 0.5 * Math.sin(s.t * 1.3 + d.k)) + d.v * dt * 0.3; m = Math.min(m, d.left); const st = d.r * 0.5; d.acc = (d.acc || 0) + m; if (d.acc < st) continue; s.dirty = true; while (d.acc >= st && d.left > 0) { d.acc -= st; d.left -= st; d.y += st; d.x += Math.sin(d.y * 90 + d.k) * d.r * 0.09; put(d.x, d.y, d.r * 1.25, 1, s.fDot); put(d.x, d.y, d.r, 0.95, s.bDot); if (d.left <= 0) put(d.x, d.y + d.r * 0.3, d.r * 1.35, 1, s.bDot); } }
    if (s.done > 3 && Math.random() < dt * 0.22) { const L = s.drips.filter((d) => d.left <= 0 && d.y < 0.86); if (L.length) { const d = L[(Math.random() * L.length) | 0]; d.left = s.lay.lh * rand(0.1, 0.35); d.w = 0; } } // one of them lets go again
  }

  // ---------- hands ----------
  function slap(x, y, k, big) { const s = S, tl = rand(-0.35, 0.35); s.hands.push({ x, y, k, tl, f: Math.random() < 0.5 ? -1 : 1, t: 0, big }); s.shake = big ? 0.022 : 0.006; }
  function wetLayer(dt) {
    const s = S, x = s.wx, k = s.wet.height; x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, s.wet.width, k); x.globalCompositeOperation = 'lighten';
    for (let i = s.wipes.length - 1; i >= 0; i--) { const w = s.wipes[i]; w.t += dt; const a = 1 - w.t / w.l; if (a <= 0) { s.wipes.splice(i, 1); continue; } x.globalAlpha = Math.min(1, a * 1.7); const r = w.r * (0.62 + 0.38 * Math.sqrt(a)); x.drawImage(s.fDot, (w.x - r) * k, (w.y - r) * k, r * 2 * k, r * 2 * k); }
    for (let i = s.hands.length - 1; i >= 0; i--) { const h = s.hands[i]; h.t += dt; const life = h.big ? 9 : 8.5; if (h.t > life) { s.hands.splice(i, 1); continue; } const slip = h.big ? 0 : 0.16 * h.k * Math.min(1, Math.max(0, h.t - 0.7) / 2.2) ** 1.6, a = Math.min(1, h.t / 0.05) * (1 - Math.max(0, h.t - life + 3) / 3), n = slip > 0.002 ? 7 : 1; for (let j = 0; j < n; j++) { const y = h.y + (n > 1 ? slip * 1.6 * j / (n - 1) : 0), last = j === n - 1; x.globalAlpha = a * (last ? 0.95 : 0.34); x.save(); x.translate(h.x * k, y * k); x.rotate(h.tl); const sc = h.k * k / 360 * (h.t < 0.05 ? 1.12 : 1); x.scale(sc * h.f, sc); x.drawImage(s.palm, -150, -190); x.restore(); } }
  }

  // ---------- whoever stands there: always a little nearer than the last time ----------
  function ghost(dt) {
    const g = S.g; g.t += dt; if (g.on) { g.a = Math.min(1, g.a + dt * 0.45); g.k = Math.min(g.max, g.k + dt * 0.006); g.x += g.vx * dt; if (g.seen > 0.12 || g.t > g.stay) { g.on = false; g.t = 0; g.wait = g.seen > 0.12 ? rand(1.6, 3) : rand(1, 2.2); } } else { g.a = Math.max(0, g.a - dt * 2.6); if (g.t > g.wait && g.a <= 0) { g.on = true; g.t = 0; g.seen = 0; g.n++; const asp = S.asp; g.k = Math.min(0.94, 0.4 + g.n * 0.085); g.max = g.k + 0.1; g.x = g.n % 2 ? rand(0.66, 0.9) * asp : rand(0.1, 0.34) * asp; g.vx = rand(-0.006, 0.006); g.stay = rand(9, 15); } }
  }

  const API = SS.Pane = {
    get on() { return !!S; }, get broken() { return !!(S && S.hitT >= 0); }, _: () => S,
    start(host) {
      if (S) return true; const c = document.createElement('canvas'); c.id = 'pane'; c.setAttribute('aria-hidden', 'true'); let gl = null; try { gl = c.getContext('webgl2', { alpha: true, antialias: true, depth: false, premultipliedAlpha: true, powerPreference: 'high-performance' }); } catch (e) { gl = null; } if (!gl) return false;
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('pane: ' + gl.getShaderInfoLog(o)); return o; };
      try { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('pane: ' + gl.getProgramInfoLog(p)); gl.useProgram(p);
        S = { host, cv: c, gl, p, u: {}, buf: gl.createBuffer(), t: 0, done: 0, grow: 0, crack: 0, hitT: -1, shake: 0, wipes: [], hands: [], fDot: dot(1, 0), bDot: dot(0.9, 0.86), palm: palm(), g: { on: false, t: 0, wait: 2.6, a: 0, k: 0.4, max: 0.5, x: 1, vx: 0, seen: 0, n: 0, stay: 9 }, mx: 0.5, my: 0.2, handT: 8, ready: false, fr: 0 };
      } catch (e) { console.error(e); S = null; return false; }
      const s = S; for (const n of ['uI', 'uSh', 'uT', 'uA', 'uGrow', 'uTime', 'uCrack', 'uM', 'uG', 'uF', 'uS', 'uD', 'uB']) s.u[n] = gl.getUniformLocation(s.p, n);
      gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); [['aP', 2, 0], ['aC', 2, 8], ['aR', 3, 16], ['aE', 1, 28]].forEach(([n, k, o]) => { const l = gl.getAttribLocation(s.p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 32, o); });
      s.tx = ['uF', 'uS', 'uD', 'uB'].map((n, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); gl.uniform1i(s.u[n], i); return t; });
      s.bg = cv(96, 54); s.bx = s.bg.getContext('2d'); gl.disable(gl.BLEND); host.prepend(c); size(); c.addEventListener('webglcontextlost', () => { if (S === s) { host.classList.remove('pane'); API.stop(); } });
      const im = new Image(); im.onload = () => { if (S !== s) return; gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); s.ready = true; }; im.onerror = () => { if (S === s) { host.classList.remove('pane'); API.stop(); } }; im.src = 'img/title/frost.webp'; return true;
    },
    stop() { if (!S) return; const s = S; S = null; s.cv.remove(); const x = s.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    wipe(cx, cy) {
      const s = S; if (!s || s.hitT >= 0 || !s.ready) return; const x = cx / s.H, y = cy / s.H, l = s.lw; s.mx = x; s.my = y; const r = s.asp < 1 ? 0.042 : 0.052; if (l && Math.hypot(x - l[0], y - l[1]) < r * 0.3) return;
      const n = l && s.t - l[2] < 0.25 ? Math.min(14, Math.ceil(Math.hypot(x - l[0], y - l[1]) / (r * 0.5))) : 1; for (let i = 1; i <= n; i++) s.wipes.push({ x: l && n > 1 ? lerp(l[0], x, i / n) : x, y: l && n > 1 ? lerp(l[1], y, i / n) : y, r: r * rand(0.9, 1.1), t: 0, l: rand(7, 11) }); if (s.wipes.length > 420) s.wipes.splice(0, s.wipes.length - 420); s.lw = [x, y, s.t];
      const g = s.g; if (g.on && Math.abs(x - g.x) < g.k * 0.2 && y > 0.5 - g.k * 0.45) g.seen += 0.022 * n; // you wiped where it stood
    },
    hit(cx, cy) {
      const s = S; if (!s || s.hitT >= 0) return 0; const g = s.g, x = cx === undefined ? (g.a > 0.4 ? g.x : s.asp * 0.6) : cx / s.H, y = cy === undefined ? 0.46 : cy / s.H; s.hitT = 0; mesh([clamp(x, 0.08, s.asp - 0.08), clamp(y, 0.1, 0.9)]); slap(s.I[0], s.I[1] + 0.02, 0.42, true); this.sound(); return 330;
    },
    sound() { // a fist on the glass, it cracks, it comes down
      const A = SS.Audio; if (!A.ctx) return; const o = A.bus ? A.bus(0, 0.35) : A.out(0); const T = (t, v) => { A.sub(t, 95, 34, 0.5, v, o, { drop: 0.12 }); A.burst(t, 0.09, v * 0.7, o, { color: 'pink', type: 'lowpass', f0: 700, q: 0.7, atk: 0.001 }); };
      T(0, 0.8); for (let i = 0; i < 9; i++) A.burst(0.02 + Math.random() * 0.24, 0.012, 0.3, o, { type: 'highpass', f0: rand(2600, 6000), q: 0.8, atk: 0.0003 }); T(0.27, 1); A.burst(0.29, 0.5, 0.55, o, { type: 'highpass', f0: 2200, f1: 5200, q: 0.5, atk: 0.001, mid: [0.07, 0.35] });
      for (let i = 0; i < 24; i++) { const t = 0.3 + Math.pow(Math.random(), 1.5) * 1.15; A.clink(t, 0.26 * (1 - (t - 0.3) * 0.55), o, rand(1900, 5600), rand(0.04, 0.16), [1, 2.71, 5.2]); } A.burst(0.95, 0.35, 0.16, o, { type: 'highpass', f0: 3400, q: 0.5, atk: 0.02 });
    },
    frame(scene, dt) {
      const s = S; if (!s) return; size(); s.t += dt; const gl = s.gl, u = s.u;
      if (s.ready) { s.grow = Math.min(1, s.grow + dt / (s.grow < 0.55 ? 2.7 : 4.6)); if (s.grow > 0.4) { if (s.at < s.path.length) { s.acc = (s.acc || 0) + dt * s.path.length / 2.9; const n = s.acc | 0; s.acc -= n; write(n); } else s.done += dt; run(dt); ghost(dt); } if (s.hitT < 0 && s.done > 2 && !calm && (s.handT -= dt) <= 0) { s.handT = rand(9, 15); const L = Math.random() < 0.5; slap(s.asp * (L ? rand(0.08, 0.16) : rand(0.84, 0.92)), rand(0.3, 0.62), rand(0.2, 0.27)); } }
      if (s.hitT >= 0) { s.hitT += dt; const t = s.hitT; if (t > 0.17 && !s.two) { s.two = 1; s.shake = 0.03; } s.crack = t < 0.17 ? 0.3 * Math.min(1, t / 0.06) : 0.3 + 3 * Math.min(1, (t - 0.17) / 0.13); if (t > 1.6) { API.stop(); return; } }
      wetLayer(dt); s.shake *= Math.exp(-dt * 11);
      const tex = (i, c) => { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); }; if (s.dirty) { tex(1, s.ink); s.dirty = false; } tex(2, s.wet); if (s.fr++ % 3 === 0 && scene.width) { s.bx.drawImage(scene, 0, 0, 96, 54); tex(3, s.bg); }
      const g = s.g, sh = calm ? 0 : s.shake; gl.uniform2f(u.uI, s.I[0], s.I[1]); gl.uniform2f(u.uSh, Math.sin(s.t * 91) * sh, Math.cos(s.t * 77) * sh); gl.uniform1f(u.uT, s.hitT > 0.32 ? s.hitT - 0.32 : 0); gl.uniform1f(u.uA, s.asp); gl.uniform1f(u.uGrow, s.grow); gl.uniform1f(u.uTime, s.t); gl.uniform1f(u.uCrack, s.crack); gl.uniform2f(u.uM, s.mx, s.my); gl.uniform4f(u.uG, g.x, 0.98 - g.k * 0.42, g.k, g.a * 0.9 * (s.hitT >= 0 ? Math.max(0, 1 - s.hitT * 4) : 1));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (s.hitT > 0.32) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } gl.drawArrays(gl.TRIANGLES, 0, s.n);
    },
  };
})(window.SS = window.SS || {});
