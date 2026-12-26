// DEAD HOURS — the faces and wounds of the ordinary dead (walkers, runners, brutes and the special ones that still have a face).
// SS.buildZombie (js/gfx.js) builds the body; this gives it a sculpted skull with sunken eyes under a heavy brow, a mouth that is really
// open, long uneven teeth, and one of six ruined faces; then a wound worth looking at, stripped arms, torn hems, wet hair.
// Every shape is built once and shared, and all the gore is one material, so the horde still draws in batches (js/zbatch.js).
// Hoshikawa Academy keeps its own dead: buildZombie does not call this there.
(function (SS) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), geo = SS.geo, pick = SS.pick, rand = SS.rand;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
  const rng = (s) => () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };
  const h2 = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const ns = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = sm(0, 1, x - i), v = sm(0, 1, y - j); return mix(mix(h2(i, j, s), h2(i + 1, j, s), u), mix(h2(i, j + 1, s), h2(i + 1, j + 1, s), u), v) * 2 - 1; };
  const fb = (x, y, s) => ns(x, y, s) * 0.65 + ns(x * 2.3, y * 2.3, s + 3) * 0.35;
  const dent = (x, y, cx, cy, rx, ry = rx) => Math.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2);
  // colours (linear, they multiply the skin or stand alone in the gore)
  const BLOOD = [0.17, 0.005, 0.004], DARK = [0.035, 0.002, 0.002], MEAT = [0.23, 0.02, 0.015], BONE = [0.46, 0.36, 0.22], TOOTH = [0.5, 0.37, 0.17], GUT = [0.27, 0.052, 0.042];
  const mc = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

  // ---------- a small modeller: tubes, blobs and patches with a colour in every corner ----------
  class Mold {
    constructor() { this.p = []; this.c = []; this.u = []; this.i = []; }
    v(p, c, u = 0, w = 0) { this.p.push(p.x, p.y, p.z); this.c.push(c[0], c[1], c[2]); this.u.push(u, w); return this.p.length / 3 - 1; }
    grid(n, m, f, loop) { const b = this.p.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j < m + (loop ? 0 : 1); j++) { const q = f(i / n, j / m, i, j); this.v(q[0], q[1], q[2] || 0, q[3] || 0); } const w = m + (loop ? 0 : 1); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b + i * w + j, d = b + i * w + ((j + 1) % w), e = a + w, g = d + w; this.i.push(a, e, d, d, e, g); } return this; }
    tube(pts, r, col, seg = 10, rad = 6) { const C = new THREE.CatmullRomCurve3(pts), F = C.computeFrenetFrames(seg, false), P = V(); return this.grid(seg, rad, (t, k, i) => { C.getPoint(t, P); const a = k * TAU, q = typeof r === 'function' ? r(t) : r, n = F.normals[i], b = F.binormals[i], c = Math.cos(a) * q, s = Math.sin(a) * q; return [V(P.x + n.x * c + b.x * s, P.y + n.y * c + b.y * s, P.z + n.z * c + b.z * s), typeof col === 'function' ? col(t, k) : col]; }, true); }
    blob(x, y, z, sx, sy, sz, col, n = 6, m = 8) { return this.grid(n, m, (t, k) => { const a = t * PI, b = -k * TAU, s = Math.sin(a) + 1e-4; return [V(x + sx * s * Math.cos(b), y + sy * Math.cos(a), z + sz * s * Math.sin(b)), typeof col === 'function' ? col(t, k) : col]; }, true); }
    // a ragged sheet laid over a surface: map(u, v, height) -> point; rag: how torn its edge is
    patch(map, u, v, ru, rv, seed, colr, high, rag = 0.3, rings = 5, seg = 20) { const b = this.p.length / 3; this.v(map(u, v, high(0, 0)), colr(0, 0)); for (let i = 1; i <= rings; i++) for (let j = 0; j < seg; j++) { const k = i / rings, a = (j / seg) * TAU, q = k * (1 - rag * k * (0.5 + 0.5 * fb(Math.cos(a) * 2.6 + 9, Math.sin(a) * 2.6 + 9, seed)) - (i === rings ? rag * 0.6 * h2(j, seed, 5) : 0)); this.v(map(u + Math.cos(a) * ru * q, v + Math.sin(a) * rv * q, high(k, a)), colr(k, a)); } const S = Math.sign(ru) || 1; for (let j = 0; j < seg; j++) { const n = (j + 1) % seg, T = (x, y, z) => (S > 0 ? this.i.push(x, y, z) : this.i.push(x, z, y)); T(b, b + 1 + j, b + 1 + n); for (let i = 0; i < rings - 1; i++) { const x = b + 1 + i * seg; T(x + j, x + seg + j, x + n); T(x + n, x + seg + j, x + seg + n); } } return this; }
    // a ribbon along a surface (blood running, a slash): f(t) -> [u, v, half width], in the surface's own measure
    run(map, f, col, seg = 10, h = 0.0012) { return this.grid(seg, 2, (t, k) => { const [u, v, w] = f(t); return [map(u + (k - 0.5) * 2 * w, v, h * (1 - Math.abs(k - 0.5) * 1.6)), typeof col === 'function' ? col(t, k) : col]; }); }
    done(flip) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeVertexNormals(); const N = g.attributes.normal, at = new Map(), n = this.p.length / 3; // (points that lie on each other share their light: no seams)
      for (let i = 0; i < n; i++) { const k = Math.round(this.p[i * 3] * 2e4) + '_' + Math.round(this.p[i * 3 + 1] * 2e4) + '_' + Math.round(this.p[i * 3 + 2] * 2e4), a = at.get(k); if (a) a.push(i); else at.set(k, [i]); } for (const L of at.values()) if (L.length > 1) { let x = 0, y = 0, z = 0; for (const i of L) { x += N.getX(i); y += N.getY(i); z += N.getZ(i); } const l = Math.hypot(x, y, z); if (l > 0.3) for (const i of L) N.setXYZ(i, x / l, y / l, z / l); } g.computeBoundingSphere(); return g; }
  }

  // ---------- the skull ----------
  // six faces: 0 starved, 1 no nose, 2 an eye hanging out, 3 a cheek torn open to the ear, 4 scalped, 5 old and dried up
  const FACES = 6;
  const baseZ = (x, y) => { const t = (y - 0.02) / 0.119, r = 0.097 * (1 - (t < 0 ? 0.2 * t * t : 0)); return 0.108 * Math.sqrt(Math.max(0, 1 - (x / r) ** 2 - t * t)); };
  const gone = (v, x, y) => (v === 3 ? sm(1, 0.55, Math.hypot((x - 0.062) / 0.036, (y + 0.05) / 0.026) + fb(x * 90, y * 90, 4) * 0.22) : 0); // the torn cheek
  const scalp = (v, x, y) => (v === 4 ? sm(1, 0.7, Math.hypot((x + 0.045) / 0.05, (y - 0.098) / 0.036) + fb(x * 70, y * 70, 8) * 0.25) : 0); // the bare bone
  const inMouth = (x, y) => sm(-0.046, -0.056, y) * (1 - sm(0.03, 0.046, Math.abs(x)));
  function disp(v, x, y) {
    let d = 0; const ax = Math.abs(x), thin = v === 5 ? 1.35 : 1;
    for (const s of [-1, 1]) {
      d -= (v === 2 && s > 0 ? 0.03 : 0.022) * dent(x, y, s * 0.036, 0.018, 0.0175, 0.0145);       // the sockets
      d += 0.0095 * thin * dent(x, y, s * 0.057, -0.012, 0.017, 0.0095);                             // cheekbones
      d -= 0.018 * thin * dent(x, y, s * 0.053, -0.046, 0.017, 0.021);                               // hollow cheeks
      d -= 0.009 * dent(x, y, s * 0.08, 0.046, 0.017, 0.022);                                        // temples
      d -= 0.0035 * dent(ax, y, 0.0225 + (-0.012 - y) * 0.35, -0.026, 0.0035, 0.013);                // the folds beside the nose
    }
    const yb = 0.034 + (ax - 0.01) * 0.36; d += 0.0125 * Math.exp(-(((y - yb) / 0.0085) ** 2)) * sm(0.002, 0.014, ax) * (1 - sm(0.055, 0.08, ax)); // a brow pulled down in the middle
    d -= 0.005 * dent(ax, y, 0.0055, 0.044, 0.0028, 0.011);                                          // and the furrow between
    d += 0.007 * dent(x, y, 0, -0.035, 0.031, 0.015);                                                // the teeth push the lip out
    const nx = x - (v === 5 ? 0.004 : v === 0 ? -0.003 : 0) * sm(0.02, -0.01, y);
    if (v === 1 || v === 5) { d += 0.009 * Math.exp(-((nx / 0.0075) ** 2)) * sm(0.034, 0.02, y) * sm(0.0, 0.012, y); for (const s of [-1, 1]) d -= 0.02 * dent(nx, y, s * 0.0062, -0.008, 0.0056, 0.012); }
    else { const k = sm(0.036, -0.01, y) * sm(-0.026, -0.014, y); d += 0.021 * k * Math.exp(-((nx / (0.006 + 0.007 * k)) ** 2)); for (const s of [-1, 1]) d -= 0.006 * dent(nx, y, s * 0.0068, -0.0185, 0.0035, 0.004); }
    d += 0.0016 * thin * Math.sin(y * 560 + x * x * 1500 + fb(x * 40, y * 40, v) * 1.5) * sm(0.052, 0.062, y) * sm(0.108, 0.09, y); // a lined forehead
    d += 0.0036 * fb(x * 55 + 7, y * 55, v * 9 + 1);
    d -= 0.014 * gone(v, x, y) + 0.0035 * scalp(v, x, y); return d - 0.055 * inMouth(x, y);
  }
  const surf = (v) => (x, y, h = 0) => V(x, y, baseZ(x, y) + disp(v, x, y) + h);
  function paint(v, x, y, z) {
    const f = sm(-0.01, 0.04, z); let c = [1, 1, 1], n = fb(x * 38 + 3, y * 38, v * 5 + z * 20);
    c = mc(c, [0.5, 0.42, 0.5], cl(0.25 + n * 0.75, 0, 0.75)); // blotches where the blood has settled
    let e = 0; for (const s of [-1, 1]) e = Math.max(e, dent(x, y, s * 0.037, 0.015, 0.026, 0.021)); c = mc(c, [0.09, 0.03, 0.035], cl(e * 1.35, 0, 1) * f);
    for (const s of [-1, 1]) c = mc(c, [0.4, 0.26, 0.28], 0.75 * dent(x, y, s * 0.053, -0.044, 0.018, 0.02) * f);
    const m = Math.hypot(x / 0.05, (y + 0.056) / 0.026) + fb(x * 80, y * 80, v + 2) * 0.5; c = mc(c, BLOOD, sm(1.15, 0.7, m) * f);
    if (v === 1 || v === 5) c = mc(c, DARK, cl(1.5 * (dent(x, y, 0.0062, -0.008, 0.007, 0.013) + dent(x, y, -0.0062, -0.008, 0.007, 0.013)), 0, 1) * f);
    const g = gone(v, x, y) * f; c = mc(c, MEAT, cl(g * 1.6, 0, 1)); c = mc(c, DARK, sm(0.75, 1, g) * 0.8);
    const b = scalp(v, x, y); c = mc(c, BLOOD, cl(b * 2.4, 0, 1)); c = mc(c, [1.5, 1.35, 1.0], sm(0.55, 0.85, b));
    return mc(c, [0.03, 0.002, 0.002], inMouth(x, y) * f);
  }
  const skull = (v) => geo('fl_skull' + v, () => {
    const M = new Mold(), warp = (t, k) => t * (1 - k + k * t * t);
    M.grid(38, 46, (t, k) => {
      const a = warp(k * 2 - 1, 0.42) * PI, b = PI / 2 + warp(t * 2 - 1, 0.3) * PI / 2 * (1 / 1), s = Math.sin(b), q = Math.cos(b), y = 0.02 + q * 0.119, r = 0.097 * (1 - (q < 0 ? 0.2 * q * q : 0));
      const x = Math.sin(a) * s * r; let z = Math.cos(a) * s * 0.108; if (z > 0) z += disp(v, x, y) * sm(0, 0.045, z); else { const bb = scalp(v, x, y); z += 0.002 * bb; }
      return [V(x, y, z), paint(v, x, y, z), 0.25 + a / TAU, 1 - t];
    });
    // ears (one of them half gone), lids that hang over the eyes, and the raw rim under them
    for (const s of [-1, 1]) { const torn = (v === 2 && s < 0) || (v === 5 && s > 0); M.blob(s * 0.096, torn ? -0.012 : 0.004, -0.006, 0.011, torn ? 0.012 : 0.027, 0.018, torn ? BLOOD : (t) => mc([0.8, 0.66, 0.66], [0.35, 0.2, 0.2], t), 6, 8); if (v === 2 && s > 0) continue;
      const q = new THREE.Matrix4().compose(V(s * 0.036, 0.0195, 0.0785), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0, s * 0.3)), V(1, 1, 1)); M.grid(5, 12, (t, k) => { const a = t * PI * 0.43, b = -k * TAU, R = 0.0166; return [V(Math.sin(a) * Math.cos(b) * R, Math.cos(a) * R, Math.sin(a) * Math.sin(b) * R).applyMatrix4(q), [0.3 - t * 0.12, 0.17 - t * 0.12, 0.18 - t * 0.12], k, t]; }, true); }
    return M.done();
  });
  const arcTeeth = (M, o) => { const R = rng(o.seed); for (let i = 0; i < o.n; i++) { const a = mix(o.a0, o.a1, i / (o.n - 1)), l = o.len * (0.55 + R() * 0.8) * (o.fang && Math.abs(Math.abs(a) - 0.55) < 0.14 ? 1.22 : 1); if (R() < o.miss) continue; const x = Math.sin(a) * o.rx, z = o.z + Math.cos(a) * o.rz, y = o.y(a), d = o.up ? -1 : 1, bx = (R() - 0.5) * 0.007, w = 0.0032 + R() * 0.0013, k = 0.6 + R() * 0.5; M.tube([V(x, y - d * 0.003, z), V(x + bx * 0.4, y + d * l * 0.5, z + 0.0008), V(x + bx, y + d * l, z - 0.001)], (t) => w * (1.1 - t * 0.55) * (t > 0.98 ? 0.35 : 1), (t) => mc([0.16, 0.03, 0.015], [TOOTH[0] * k, TOOTH[1] * k, TOOTH[2] * k], sm(0, 0.35, t)), 4, 5); } };
  // upper teeth and gums, blood running, whatever hangs off this face
  const faceGore = (v) => geo('fl_face' + v, () => {
    const M = new Mold(), S = surf(v), R = rng(31 + v * 17), a1 = v === 3 ? 1.5 : 0.98, GR = (t, a) => mc([0.3, 0.03, 0.028], [0.12, 0.008, 0.008], h2(Math.round(t * 20), 1, v));
    const P = (a, y) => V(Math.sin(a) * 0.036, y, 0.054 + Math.cos(a) * 0.039); M.tube([-0.98, -0.5, 0, 0.5, a1].map((a) => P(a, -0.0445)), 0.0062, GR, 14, 6);
    arcTeeth(M, { seed: 5 + v * 7, n: v === 3 ? 15 : 11, a0: -0.95, a1, rx: 0.036, rz: 0.0405, z: 0.054, y: () => -0.0465, len: v === 1 || v === 5 ? 0.019 : 0.0155, up: 1, miss: 0.13, fang: 1 });
    for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, x = s * (0.036 + R() * 0.006), l = 0.02 + R() * 0.03; M.tube([V(x, -0.042, 0.074), V(x + s * 0.002, -0.042 - l * 0.5, 0.076), V(x * 0.95, -0.042 - l, 0.072)], (t) => 0.0022 - t * 0.0013, MEAT, 5, 5); } // strings of flesh still holding the jaw
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x0 = s * (0.027 + i * 0.0085), l = 0.022 + R() * 0.045, w = 0.0011 + R() * 0.0013, q = R() * 9; M.run(S, (t) => [x0 + Math.sin(t * 5 + q) * 0.0018 + s * t * 0.003, 0.006 - t * l, w * (t > 0.9 ? 1.5 : 1.15 - t * 0.5)], BLOOD, 9); }
    for (const s of [-1, 1]) M.tube([-1.25, -0.6, 0, 0.6, 1.25].map((a) => V(s * 0.036 + Math.sin(a) * 0.0158, 0.0205 - Math.cos(a) * 0.0135, 0.0805 + Math.cos(a) * 0.007)), 0.0017, [0.36, 0.03, 0.025], 8, 5); // red rims
    if (v === 2) { const z = 0.074; M.blob(0.036, 0.0185, z, 0.0165, 0.014, 0.007, DARK); M.tube([V(0.036, 0.016, 0.082), V(0.04, 0.004, 0.107), V(0.045, -0.022, 0.108), V(0.047, -0.044, 0.099)], (t) => 0.0032 - t * 0.0008, MEAT, 10, 5); M.blob(0.0475, -0.057, 0.098, 0.0135, 0.0135, 0.0135, (t, k) => (t > 0.2 ? [0.55, 0.45, 0.34] : MEAT), 8, 10); M.blob(0.0485, -0.0605, 0.1095, 0.0052, 0.0052, 0.0028, [0.012, 0.012, 0.014]); }
    if (v === 3) for (let i = 0; i < 6; i++) { const x = 0.036 + i * 0.008, z = baseZ(x, -0.03) - 0.002; M.tube([V(x, -0.03 + R() * 0.004, z), V(x + 0.002, -0.05, z + 0.003), V(x - 0.001, -0.064 - R() * 0.014, z - 0.004)], (t) => 0.0021 - t * 0.0006, MEAT, 5, 5); }
    if (v === 4) for (let i = 0; i < 4; i++) { const x = -0.024 - i * 0.012, w = 0.0014 + R() * 0.001; M.run(S, (t) => [x + Math.sin(t * 6 + i) * 0.002, 0.075 - t * (0.03 + i * 0.012), w], BLOOD, 8); }
    if (v === 1 || v === 5) M.tube([V(0, 0.018, S(0, 0.018).z + 0.001), V(0, 0.008, S(0, 0.008).z + 0.0015), V(0, -0.002, S(0, -0.002).z + 0.002)], 0.0022, BONE, 4, 5);
    return M.done();
  });
  const eyeballs = (v) => geo('fl_eyes' + (v === 2 ? 1 : 0), () => SS.mergeParts('fl_eyesM' + (v === 2 ? 1 : 0), () => (v === 2 ? [-1] : [-1, 1]).map((s) => [geo('fl_eye', () => new THREE.SphereGeometry(0.0146, 16, 12)), s * 0.036, 0.0195, 0.0785, 0, 0, 0, 1, 1, 1])));
  const points = (v) => SS.mergeParts('fl_pup' + (v === 2 ? 1 : 0), () => (v === 2 ? [-1] : [-1, 1]).map((s) => [geo('fl_pupil', () => new THREE.SphereGeometry(0.005, 10, 8)), s * 0.0352, 0.0168, 0.0915, 0, 0, 0, 1, 1, 0.55]));
  const throat = () => geo('fl_throat', () => new Mold().blob(0, -0.05, 0.03, 0.03, 0.022, 0.03, DARK).done());
  // the jaw: a bow of bone and skin, wet inside (its hinge is at 0, -0.012: the numbers here are measured from there)
  const jawBow = (a) => V(Math.sin(a) * 0.062, -0.071 + 0.03 * Math.pow(Math.abs(a) / 1.55, 1.6), 0.004 + Math.cos(a) * 0.082);
  const jaw = (v) => geo('fl_jaw' + v, () => {
    const M = new Mold();
    M.grid(24, 12, (t, k) => { const a = (t * 2 - 1) * 1.55, c = jawBow(a), b = k * TAU, out = Math.cos(b), up = Math.sin(b), chin = Math.exp(-((a / 0.42) ** 2)), hh = 0.0175 + 0.006 * sm(0.8, 1.5, Math.abs(a)), w = 0.0105 + chin * 0.005 * sm(0.4, -0.6, up); const dir = V(Math.sin(a), 0, Math.cos(a)), n = fb(a * 4, b, v + 40) * 0.0022;
      const p = c.clone().addScaledVector(dir, out * (w + n) - (up > 0.2 ? 0.003 : 0)); p.y += up * (hh + n) - chin * 0.004; const wet = sm(0.35, 0.8, up) + sm(-0.1, -0.7, out), drip = sm(0.15, -0.35, Math.abs(a) - 0.35 + fb(a * 7, b * 2, v + 6) * 0.45 - up * 0.2);
      return [p, mc(mc([0.62, 0.52, 0.52], BLOOD, cl(drip, 0, 1)), DARK, cl(wet, 0, 0.85)), 0.25 + a * 0.1, 0.2 + k * 0.2]; }, true);
    M.grid(6, 14, (t, k) => { const a = (k * 2 - 1) * 1.5, c = jawBow(a), q = 1 - t * 0.98; return [V(c.x * q, c.y - 0.006 - Math.sin(t * PI) * 0.012 - t * 0.006, 0.004 + (c.z - 0.004) * q), mc([0.4, 0.28, 0.28], BLOOD, 0.5 * q), k, t]; }); // under the chin
    M.grid(4, 14, (t, k) => { const a = (k * 2 - 1) * 1.5, c = jawBow(a), q = 1 - t * 0.98; return [V(c.x * q, c.y + 0.004 - t * 0.012, 0.004 + (c.z - 0.004) * q), DARK, k, t]; }); // the floor of the mouth
    M.i.push(...M.i.slice(-4 * 14 * 6).reverse()); return M.done();
  });
  const jawGore = (v) => geo('fl_jawg' + v, () => { const M = new Mold(), y = (a) => jawBow(a).y + 0.0135; M.tube([-1, -0.5, 0, 0.5, 1].map((a) => { const c = jawBow(a); return V(c.x * 0.93, c.y + 0.014, c.z * 0.95); }), 0.0052, [0.24, 0.02, 0.02], 12, 6); arcTeeth(M, { seed: 91 + v * 5, n: 10, a0: -0.8, a1: 0.8, rx: 0.056, rz: 0.077, z: 0.003, y, len: 0.0135, miss: 0.16, fang: 1 });
    M.grid(8, 8, (t, k) => { const b = k * TAU; return [V(Math.cos(b) * 0.017 * (1 - t * 0.35) + 0.006 * t * (v % 2 ? 1 : -1), -0.056 + Math.sin(b) * 0.005 + Math.sin(t * PI) * 0.01, 0.022 + t * 0.06), [0.2, 0.025, 0.03]]; }, true); // a tongue
    const R = rng(7 + v); for (let i = 0; i < 5; i++) { const a = (R() - 0.5) * 1.1, c = jawBow(a), l = 0.012 + R() * 0.038; M.tube([V(c.x * 1.13, c.y - 0.004, c.z + 0.011), V(c.x * 1.12, c.y - 0.02, c.z + 0.009), V(c.x * 1.1, c.y - 0.018 - l, c.z + 0.006)], (t) => 0.0016 + 0.0012 * t, BLOOD, 5, 5); } return M.done(); });

  // ---------- the body ----------
  const PR = [[-0.1, 0.18], [-0.03, 0.17], [0.05, 0.155], [0.15, 0.143], [0.24, 0.153], [0.34, 0.172], [0.42, 0.186], [0.465, 0.176], [0.5, 0.132], [0.525, 0.072], [0.53, 0.05]];
  const rad = (y) => { for (let i = 1; i < PR.length; i++) if (y <= PR[i][0]) return mix(PR[i - 1][1], PR[i][1], cl((y - PR[i - 1][0]) / (PR[i][0] - PR[i - 1][0]), 0, 1)); return 0; };
  // cloth hangs in folds: they pull from the armpits and pile up above the belt
  const ridge = (x, y, s) => 1 - Math.abs(ns(x, y, s)) * 2, fold = (a, y) => { const c = Math.cos(a), q = Math.sin(a), k = 0.0035 + 0.0065 * sm(0.22, -0.02, y) + 0.003 * sm(0.5, 1, Math.abs(q)) * sm(0.2, 0.36, y); return k * (ridge(q * 2.1 + y * 5, y * 13 - Math.abs(q) * 3 + c, 5) * 0.7 + ridge(q * 4 - y * 8, y * 21 + c * 2, 9) * 0.3) * sm(0.52, 0.47, y); };
  const back = (a, y) => 0.024 * Math.exp(-(((PI - Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))) / 1.1) ** 2)) * dent(0, y, 0, 0.39, 1, 0.11) - 0.009 * Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / 0.6) ** 2)) * dent(0, y, 0, 0.27, 1, 0.1); // a bent back, a sunken chest
  const torso = (a, y, h) => { const r = rad(y), q = 0.62 + 0.13 * sm(0.1, -0.06, y), n = V(Math.sin(a) * q, 0, Math.cos(a)).normalize(), H = h + fold(a, y) + back(a, y); return V(Math.sin(a) * r + n.x * H, y, Math.cos(a) * r * q + n.z * H); };
  const bare = (a, y) => { const c = Math.atan2(Math.sin(a), Math.cos(a)), f = Math.abs(c); return 0.0045 * Math.sin(y * 185 + f * 1.5) * sm(0.13, 0.2, y) * sm(0.43, 0.36, y) * sm(0.12, 0.4, f) * sm(2.9, 2.2, f) - 0.016 * dent(0, y, 0, 0.09, 1, 0.07) * sm(1.5, 0.6, f) - 0.004 * Math.exp(-((c / 0.09) ** 2)) * sm(0.12, 0.2, y); }; // ribs under the skin
  const limb = (rr, amp, s) => (a, y, h) => { const r = rr(y) + h + (amp ? amp * (ridge(Math.sin(a) * 1.7 + y * 9, y * 24 + Math.cos(a) * 1.8, s) * 0.8 + 0.2 * ns(Math.sin(a) * 5, y * 50, s)) : 0); return V(Math.sin(a) * r, y, Math.cos(a) * r); };
  const curve = (L) => (y) => { for (let i = 1; i < L.length; i++) if (y >= L[i][0]) return mix(L[i - 1][1], L[i][1], sm(0, 1, (y - L[i - 1][0]) / (L[i][0] - L[i - 1][0]))); return L[L.length - 1][1]; };
  const RR = { sleeve: curve([[0.06, 0.03], [0.045, 0.052], [0, 0.066], [-0.1, 0.0605], [-0.22, 0.056], [-0.3, 0.054]]), arm: curve([[0.03, 0.045], [-0.02, 0.05], [-0.1, 0.045], [-0.18, 0.037], [-0.26, 0.036], [-0.3, 0.03]]), cuff: curve([[0.03, 0.05], [-0.06, 0.051], [-0.16, 0.046], [-0.24, 0.047]]), fore: curve([[0.035, 0.03], [0.012, 0.0385], [-0.05, 0.0435], [-0.13, 0.034], [-0.2, 0.026], [-0.26, 0.0265]]), thigh: curve([[0.05, 0.07], [0, 0.091], [-0.12, 0.084], [-0.3, 0.071], [-0.4, 0.07], [-0.46, 0.063]]), calf: curve([[0.05, 0.055], [0, 0.068], [-0.12, 0.066], [-0.26, 0.06], [-0.42, 0.062]]), shin: curve([[0.03, 0.04], [0, 0.05], [-0.1, 0.052], [-0.24, 0.038], [-0.37, 0.031], [-0.43, 0.034]]), neck: curve([[0.11, 0.043], [0.05, 0.042], [0.0, 0.05], [-0.04, 0.062]]) };
  const SLV = limb(RR.sleeve, 0.0042, 11), CUF = limb(RR.cuff, 0.004, 12), FOR = limb(RR.fore, 0.0014, 13), ARM = limb(RR.arm, 0.0012, 14), THI = limb(RR.thigh, 0.0052, 15), CAL = limb(RR.calf, 0.0058, 16), SHI = limb(RR.shin, 0.0012, 17);
  const NEK = (a, y, h) => { const t = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), r = RR.neck(y) + h + 0.0045 * Math.exp(-(((t - 0.55) / 0.16) ** 2)) - 0.003 * Math.exp(-((t / 0.2) ** 2)); return V(Math.sin(a) * r, y, Math.cos(a) * r); };
  const DIRT = [0.34, 0.27, 0.2], SOAK = [0.13, 0.008, 0.007], SKIN = [0.95, 0.9, 0.88];
  const cloth = (a, y, s, f, dirt, soak) => { const n = fb(Math.sin(a) * 3 + s, y * 12 + Math.cos(a) * 2, s); let c = mc([0.95, 0.95, 0.95], [0.42, 0.4, 0.4], cl(0.5 - f * 0.9, 0, 1)); c = mc(c, DIRT, cl(dirt + n * 0.5, 0, 0.8)); return mc(c, SOAK, sm(0.35, 0.62, soak + n * 0.45)); }; // folds, dirt, what has soaked in
  const fl = (amp, s) => (a, y) => ridge(Math.sin(a) * 1.7 + y * 9, y * 24 + Math.cos(a) * 1.8, s);
  // a tube of cloth or skin along -y from y0 to y1, its lower end torn by "rag"
  const sheath = (key, map, y0, y1, n, m, rag, colr, uv = [1, 1, 0]) => geo('fl_sh' + key, () => { const M = new Mold(), sd = key.length * 3 + key.charCodeAt(key.length - 1); M.grid(n, m, (t, k, i, j) => { const a = k * TAU, tear = rag * (0.75 * h2((j % m) * 0.7, 2, sd) + 0.25 * h2(j % m, 7, sd)), y = mix(y0, y1 + tear, t); return [map(a, y, i === n && rag ? 0.004 : 0), colr(a, y, t), k * uv[0], uv[2] + (1 - t) * uv[1]]; }); return M.done(); });
  const G = {
    torso: (v) => geo('fl_torso' + v, () => { const M = new Mold(); M.grid(34, 36, (t, k, i, j) => { const a = k * TAU, y0 = mix(0.53, -0.1, t), y = i === 34 ? y0 + 0.055 * h2((j % 36) * 0.6, 1, v) : i === 33 ? y0 + 0.02 * h2(j % 36, 3, v) : y0, c = Math.atan2(Math.sin(a), Math.cos(a)); let q = 1; while (q < 10 && y > PR[q][0]) q++; const w = (q - 1 + cl((y - PR[q - 1][0]) / (PR[q][0] - PR[q - 1][0]), 0, 1)) / 10;
        const soak = v === 0 ? sm(0.12, 0.5, y) * sm(1.35, 0.3, Math.abs(c)) * 0.95 : v === 1 ? 0.95 * dent(c, y, 1, 0.2, 0.9, 0.16) : v === 2 ? 0.8 * sm(0.14, -0.08, y) + 0.5 * dent(c, y, -0.6, 0.46, 0.7, 0.1) : 0.75 * dent(c, y, 0, 0.44, 0.8, 0.09) + 0.5 * dent(Math.abs(c), y, 2.6, 0.3, 0.7, 0.14);
        return [torso(a, y, 0), cloth(a, y, v + 1, fold(a, y) / 0.008, 0.18 + 0.4 * sm(0.12, -0.08, y) + 0.45 * dent(Math.abs(c), y, 1.57, 0.36, 0.35, 0.08), soak), k, w]; }); const ring = []; for (let i = 0; i <= 14; i++) { const a = 0.25 + (i / 14) * (TAU - 0.5); ring.push(V(Math.sin(a) * 0.076, 0.505 - 0.02 * Math.cos(a) * (Math.cos(a) > 0 ? 1.4 : 0.4), Math.cos(a) * 0.068)); } M.tube(ring, (t) => 0.012 * Math.sin(cl(t, 0.02, 0.98) * PI) ** 0.25, mc([0.6, 0.58, 0.58], SOAK, 0.35), 26, 6); return M.done(); }),
    chest: () => geo('fl_chest', () => { const M = new Mold(); M.grid(38, 36, (t, k) => { const a = k * TAU, y = mix(0.53, -0.08, t), b = bare(a, y), n = fb(Math.sin(a) * 4 + 2, y * 14 + Math.cos(a) * 2, 6), P = torso(a, y, -0.008 + b), f = fold(a, y), r = V(Math.sin(a), 0, Math.cos(a)); P.addScaledVector(r, -f); let c = mc(SKIN, [0.45, 0.36, 0.42], cl(0.2 + n * 0.8 - b * 90, 0, 0.85)); c = mc(c, SOAK, sm(0.35, 0.6, dent(Math.atan2(Math.sin(a), Math.cos(a)), y, 0, 0.48, 1, 0.12) * 0.9 + n * 0.4)); return [P, c, k, 1 - t]; }); return M.done(); }),
    hips: () => geo('fl_hips', () => { const M = new Mold(); M.grid(12, 24, (t, k) => { const a = k * TAU, y = mix(0.1, -0.15, t), r = [0.128, 0.14, 0.15, 0.153, 0.142, 0.1][Math.min(5, Math.floor(t * 5))], r2 = [0.128, 0.14, 0.15, 0.153, 0.142, 0.1][Math.min(5, Math.floor(t * 5) + 1)], q = mix(r, r2, t * 5 - Math.floor(t * 5)) + 0.004 * ridge(Math.sin(a) * 3, y * 26, 21); return [V(Math.sin(a) * q, y - (t === 1 ? 0.0 : 0) + 0.03 * sm(0.5, 1, t) * Math.abs(Math.sin(a)), Math.cos(a) * q * 0.66), cloth(a, y, 3, ridge(Math.sin(a) * 3, y * 26, 21), 0.3, 0.12), k, 1 - t * 0.6]; }); return M.done(); }),
    slv: (long, v) => (long ? sheath('slvL' + v, SLV, 0.06, -0.29, 13, 14, 0, (a, y) => cloth(a, y, v + 2, fl(1, 11)(a, y), 0.25, v ? 0.45 * sm(-0.05, -0.28, y) + 0.15 : 0.1)) : sheath('slvS' + v, SLV, 0.06, -0.2, 9, 16, 0.075, (a, y) => cloth(a, y, v + 2, fl(1, 11)(a, y), 0.2 + 0.5 * sm(-0.08, -0.18, y), v ? 0.5 * sm(-0.02, -0.16, y) : 0.1))),
    arm: () => sheath('arm', ARM, 0.02, -0.29, 9, 12, 0, (a, y) => { const n = fb(Math.sin(a) * 3, y * 20, 8); return mc(mc(SKIN, [0.45, 0.36, 0.44], cl(0.3 + n * 0.8, 0, 0.8)), SOAK, sm(0.5, 0.75, 0.35 + n * 0.5)); }),
    fore: (long, v) => (long ? sheath('foL' + v, CUF, 0.035, -0.245, 11, 16, 0.045, (a, y) => cloth(a, y, v + 4, fl(1, 12)(a, y), 0.2 + 0.4 * sm(-0.12, -0.22, y), (v ? 0.95 : 0.55) * sm(-0.04, -0.22, y))) : sheath('foS' + v, FOR, 0.035, -0.262, 13, 12, 0, (a, y) => { const n = fb(Math.sin(a) * 3 + v, y * 18 + Math.cos(a), v + 8); return mc(mc(SKIN, [0.42, 0.33, 0.42], cl(0.3 + n * 0.8, 0, 0.85)), BLOOD, sm(0.4, 0.62, (v ? 1.0 : 0.62) * sm(0.02, -0.2, y) + n * 0.4)); })),
    thigh: (v) => sheath('thi' + v, THI, 0.05, -0.455, 15, 16, 0, (a, y) => cloth(a, y, v + 5, fl(1, 15)(a, y), 0.22 + 0.45 * dent(Math.atan2(Math.sin(a), Math.cos(a)), y, 0, -0.42, 1, 0.07), v ? 0.7 * dent(Math.atan2(Math.sin(a), Math.cos(a)), y, 0.3, -0.13, 1, 0.13) : 0.12), [1, 1.2, 0]),
    calf: (v) => (v === 2 ? sheath('calT', CAL, 0.05, -0.27, 10, 18, 0.13, (a, y) => cloth(a, y, 9, fl(1, 16)(a, y), 0.35, 0.5 * sm(-0.05, -0.2, y)), [1, 0.8, 0.2]) : sheath('cal' + v, CAL, 0.05, -0.425, 14, 18, 0.05, (a, y) => cloth(a, y, v + 7, fl(1, 16)(a, y), 0.2 + 0.7 * sm(-0.2, -0.42, y), v ? 0.55 * dent(0, y, 0, -0.1, 1, 0.12) : 0.05), [1, 1.1, 0])),
    shin: () => sheath('shin', SHI, 0.02, -0.43, 12, 12, 0, (a, y) => { const n = fb(Math.sin(a) * 3 + 5, y * 16, 12); return mc(mc(SKIN, [0.4, 0.3, 0.36], cl(0.35 + n * 0.8, 0, 0.85)), BLOOD, sm(0.45, 0.65, 0.62 * sm(-0.1, -0.26, y) + n * 0.45)); }),
    neck: () => sheath('neck', NEK, 0.115, -0.045, 8, 18, 0, (a, y) => { const n = fb(Math.sin(a) * 3 + 1, y * 30, 14), f = Math.cos(a); return mc(mc(SKIN, [0.42, 0.33, 0.38], cl(0.35 + n * 0.7, 0, 0.8)), BLOOD, sm(0.35, 0.6, 0.62 * sm(0.2, 0.9, f) + n * 0.4)); }),
    hand: (s) => geo('fl_hand' + s, () => { const g = SS.handGeo(s, 'claw').clone(), p = g.attributes.position, c = new Float32Array(p.count * 3); g.computeBoundingBox(); const lo = g.boundingBox.min.y, hi = g.boundingBox.max.y; for (let i = 0; i < p.count; i++) { const y = (p.getY(i) - lo) / (hi - lo), n = fb(p.getX(i) * 70, p.getZ(i) * 70 + y * 5, 15); const q = mc(mc([0.8, 0.7, 0.7], BLOOD, sm(0.3, 0.6, 1.05 - y + n * 0.5)), [0.05, 0.02, 0.02], sm(0.22, 0.0, y) * 0.7); c.set(q, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }),
  };

  const hole = (M, map, u, v, ru, rv, seed, o = {}) => M.patch(map, u, v, ru, rv, seed, (k, a) => { const n = h2(Math.round(a * 9), Math.round(k * 5), seed) * 0.3; return k < 0.62 ? mc(o.in || DARK, MEAT, n + k * 0.25) : k < 0.95 ? mc(MEAT, BLOOD, n * 2) : [0.09, 0.004, 0.004]; }, (k, a) => (k > 0.98 ? 0.0012 : 0.004 + (o.rim || 0.011) * Math.exp(-(((k - 0.8) / 0.14) ** 2)) * (0.6 + 0.6 * h2(Math.round(a * 6), 2, seed))), o.rag || 0.32, 7, o.seg || 26);
  const flesh = (M, map, u, v, ru, rv, seed, n = 6) => { const R = rng(seed + 3); for (let i = 0; i < n; i++) { const a = R() * TAU, x = u + Math.cos(a) * ru * 0.72, y = v + Math.sin(a) * rv * 0.72, l = 0.02 + R() * 0.05; M.tube([map(x, y, 0.004), map(x, y - l * 0.4, 0.014), map(x, y - l, 0.007)], (t) => 0.0042 - t * 0.0026, mc(MEAT, BLOOD, R()), 5, 5); } };
  const BODY = {
    ribs: (s) => { const M = new Mold(), u = s * 0.62, v = 0.27; hole(M, torso, u, v, 0.56, 0.135, 11); for (let i = 0; i < 6; i++) { const y = v - 0.075 + i * 0.034, br = i === 2, q = (t) => u - s * 0.42 + s * t * (br ? 0.4 : 0.92), P = [0, 0.33, 0.66, 1].map((t) => torso(q(t), y - t * 0.045 + 0.02 - i * i * 0.0012, 0.004 + Math.sin(t * PI) * 0.012 + (br ? t * t * 0.045 : 0))); M.tube(P, (t) => (br && t > 0.95 ? 0.002 : 0.0072 - 0.0022 * t), (t, k) => mc(BONE, BLOOD, cl(0.3 + 0.75 * h2(Math.round(t * 9), i, 3) * (0.5 + 0.5 * Math.cos(k * TAU)) + (br ? t * 0.7 : 0), 0, 1)), 10, 6); } flesh(M, torso, u, v - 0.02, 0.5, 0.12, 8, 9); return M; },
    belly: (s) => { const M = new Mold(); hole(M, torso, s * 0.1, 0.09, 0.62, 0.09, 23); const R = rng(77 + s), col = (t, k) => mc(GUT, BLOOD, 0.25 + 0.55 * h2(Math.round(t * 26), 1, 2) * (k > 0.5 ? 1 : 0.4)); for (let j = 0; j < 3; j++) { const pts = []; for (let i = 0; i <= 9; i++) pts.push(torso(s * 0.1 + Math.sin(i * 1.5 + j * 2) * (0.42 - j * 0.07), 0.13 - j * 0.035 - i * 0.004 + Math.cos(i * 2.2 + j) * 0.014, 0.015 + j * 0.006 + R() * 0.012)); M.tube(pts, (t) => 0.0135 + 0.0022 * Math.sin(t * 60), col, 34, 7); }
      for (let j = 0; j < 3; j++) { const x = (j - 1) * 0.052 + s * 0.012, l = [0.17, 0.3, 0.12][j], w = [0.02, -0.03, 0.022][j]; M.tube([V(x, 0.075, 0.105), V(x + w, 0.02, 0.137), V(x + w * 0.4, -l * 0.5, 0.142), V(x + w * 1.4, -l, 0.136), V(x + w * 1.4 + 0.026, -l * 0.8, 0.144), V(x + w + 0.03, -l * 0.35, 0.142)].slice(0, j === 1 ? 6 : 4), (t) => 0.0125 + 0.002 * Math.sin(t * 40), col, 24, 7); } return M; },
    slash: (s) => { const M = new Mold(); for (let j = 0; j < 4; j++) { const o = j * 0.052, w = [0.05, 0.075, 0.07, 0.045][j]; const at = (t) => [s * (0.72 - t * 1.25), 0.42 - o - t * 0.2 + Math.sin(t * 3) * 0.01]; M.grid(18, 6, (t, k) => { const [a, y] = at(t), e = Math.pow(Math.sin(Math.min(1, t * 1.02) * PI), 0.6) * w * 0.2, c = Math.abs(k - 0.5) * 2; return [torso(a, y + (k - 0.5) * 2 * e, 0.0015 + (c > 0.5 && c < 0.9 ? 0.006 : 0)), c < 0.4 ? DARK : c < 0.9 ? MEAT : BLOOD]; }); for (let i = 0; i < 3; i++) { const [a, y] = at(0.2 + i * 0.27); M.run(torso, (t) => [a + Math.sin(t * 4 + i) * 0.012, y - t * (0.05 + h2(i, j, 1) * 0.09), 0.014 - t * 0.006], BLOOD, 6, 0.002); } } M.i = s > 0 ? M.i : M.i; return M; },
    bite: (s) => { const M = new Mold(), u = s * 0.95, v = 0.4; hole(M, torso, u, v, 0.6, 0.095, 41, { rim: 0.016 }); M.tube([torso(s * 0.25, 0.475, 0.006), torso(s * 0.6, 0.455, 0.016), torso(s * 1.0, 0.44, 0.018), torso(s * 1.35, 0.43, 0.008)], 0.0085, (t, k) => mc(BONE, BLOOD, 0.2 + 0.6 * h2(Math.round(t * 8), Math.round(k * 4), 4)), 10, 6); for (let i = 0; i < 5; i++) { const y = v - 0.055 + i * 0.022; M.tube([torso(u - s * 0.35, y, 0.006), torso(u, y - 0.008, 0.012), torso(u + s * 0.32, y + 0.004, 0.006)], 0.0052, mc(MEAT, BLOOD, i * 0.2), 8, 5); } flesh(M, torso, u, v - 0.03, 0.55, 0.09, 12, 12); return M; },
    stake: (s) => { const M = new Mold(), P = V(s * 0.07, 0.3, 0), wood = (t, k) => mc([0.1, 0.055, 0.03], BLOOD, sm(0.45, 0.7, t) * 0.9); hole(M, torso, s * 0.62, 0.3, 0.27, 0.06, 57, { rim: 0.018 }); M.tube([V(P.x + s * 0.05, 0.42, -0.3), V(P.x + s * 0.02, 0.35, -0.1), V(P.x, 0.29, 0.12), V(P.x - s * 0.03, 0.22, 0.36)], (t) => 0.017 * (t > 0.9 ? (1 - t) * 9 + 0.1 : 1) * (0.9 + 0.2 * h2(Math.round(t * 12), 1, 1)), wood, 12, 5); for (let i = 0; i < 4; i++) { const a = s * (0.5 + i * 0.09); M.run(torso, (t) => [a + Math.sin(t * 5 + i) * 0.015, 0.25 - t * (0.12 + i * 0.02), 0.02 - t * 0.008], BLOOD, 7, 0.002); } return M; },
  };
  const NB = Object.keys(BODY), body = (k, s) => geo('fl_' + k + s, () => { const g = BODY[k](s).done(); return g; });
  const spineG = () => geo('fl_spine', () => { const M = new Mold(); M.patch(torso, PI, 0.27, 0.3, 0.24, 3, (k, a) => mc(DARK, k > 0.6 ? BLOOD : MEAT, 0.3 + k * 0.6), (k) => 0.0015 + 0.006 * (1 - k), 0.35, 5, 24); for (let i = 0; i < 9; i++) { const y = 0.08 + i * 0.045, p = torso(PI, y, 0.006); M.blob(p.x, p.y, p.z, 0.014, 0.0135, 0.011, (t, k) => mc(BONE, BLOOD, 0.25 + 0.4 * h2(i, Math.round(k * 5), 2)), 5, 7); M.tube([p, V(0, y - 0.008, p.z - 0.014), V(0, y - 0.018, p.z - 0.03)], (t) => 0.0062 - t * 0.0042, mc(BONE, BLOOD, 0.25), 4, 5); if (i > 2) for (const s of [-1, 1]) M.tube([p, torso(PI - s * 0.22, y - 0.004, 0.007), torso(PI - s * 0.42, y - 0.018, 0.002)], (t) => 0.0052 - t * 0.0015, mc(BONE, BLOOD, 0.45), 6, 5); } return M.done(); });
  const armG = (s, long) => geo('fl_armw' + s + (long ? 'l' : ''), () => { const M = new Mold(), L = long ? CUF : FOR; hole(M, L, s * 0.5, -0.12, 1.25, 0.095, 63, { rim: 0.006, seg: 22 }); for (const k of [-1, 1]) M.tube([L(s * 0.5 + k * 0.4, -0.04, 0.001), L(s * 0.5 + k * 0.28, -0.12, 0.009), L(s * 0.5 + k * 0.36, -0.205, 0.002)], (t) => 0.0068 + 0.002 * Math.abs(t - 0.5), (t, q) => mc(BONE, BLOOD, 0.15 + 0.6 * h2(Math.round(t * 9), Math.round(q * 4), k + 5)), 10, 6); flesh(M, L, s * 0.5, -0.12, 1.1, 0.08, 19, 7); return M.done(); });
  const neckG = (s) => geo('fl_neck' + s, () => { const M = new Mold(), L = NEK; hole(M, L, s * 0.5, 0.05, 0.85, 0.042, 71, { rim: 0.007 }); for (let i = 0; i < 5; i++) M.tube([L(s * 0.5 + (i - 2) * 0.22, 0.09, 0.003), L(s * 0.5 + (i - 2) * 0.2, 0.05, 0.009), L(s * 0.5 + (i - 2) * 0.24, 0.008, 0.003)], 0.0038, mc(MEAT, BLOOD, i * 0.2), 7, 5); return M.done(); });
  const nails = (s) => geo('fl_nails' + s, () => { const M = new Mold(), tip = []; for (const [k, m] of SS.handMats('claw')) if (k) { const e = m.elements, a = V(e[12], e[13], e[14]), u = V(e[4], e[5], e[6]), L = u.length(); u.normalize(); if (u.y > 0) u.negate(); tip.push({ p: a.addScaledVector(u, L * 0.85), u, y: a.y }); }
    tip.sort((a, b) => a.y - b.y); const got = []; for (const t of tip) { if (got.length >= 5 || got.some((g) => Math.abs(g.p.x - t.p.x) < 0.011 && Math.abs(g.p.z - t.p.z) < 0.03)) continue; got.push(t); } for (const t of got) { const p = t.p, q = p.clone().addScaledVector(t.u, 0.019), r = q.clone().addScaledVector(t.u, 0.017).add(V(0, 0, 0.006)); if (s > 0) for (const k of [p, q, r]) k.x *= -1; M.tube([p, q, r], (k) => 0.0056 * (1 - k * 0.88), (k) => mc([0.2, 0.02, 0.014], [0.1, 0.075, 0.045], k), 5, 5); } return M.done(); });
  // torn cloth: strips hanging off the hem of the shirt and the ends of the sleeves (in the cloth's own material)
  const shreds = (k, n, R, y0, len, fl, zs, seed) => geo(`fl_shred${k}${seed}`, () => { const M = new Mold(), q = rng(seed * 13 + 5), W = [0.42, 0.36, 0.32]; for (let i = 0; i < n; i++) { if (q() < 0.16) continue; const a0 = (i / n) * TAU, w = (TAU / n) * (0.36 + q() * 0.2), l = len * (0.3 + q()), tw = (q() - 0.5) * 0.3, top = V(0, 0, 0); for (const f of [1, -1]) M.grid(4, 2, (t, j) => { const e = (j - 0.5) * 2 * w * (1 - t * (0.35 + 0.5 * h2(i, seed, 1))) * f, a = a0 + e + tw * t, r = R + fl * t + (f > 0 ? 0.002 : 0.0005) + Math.sin(t * 3 + i) * 0.004; return [V(Math.sin(a) * r, y0 - l * t + (t === 1 ? (j - 0.5) * 0.02 : 0), Math.cos(a) * r * zs), W, a0 / TAU * 2 + e, 0.1 - t * 0.12]; }); } return M.done(); });
  // wet hair fallen over the face
  const strands = (n) => geo('fl_hair' + n, () => { const M = new Mold(), R = rng(17 + n * 29), W = [1, 1, 1]; for (let i = 0; i < 11; i++) { const s = i % 2 ? 1 : -1, x = s * (0.012 + R() * 0.075), l = 0.03 + R() * 0.13, x1 = x * (1.02 + R() * 0.15), top = 0.1 - R() * 0.02, z = (X, y, h) => (y > -0.05 ? Math.max(baseZ(X, y), 0.02) + h : Math.max(baseZ(X, -0.05), 0.02) + h - 0.004); const P = [V(x * 0.5, 0.139, 0.012)]; for (let k = 0; k <= 4; k++) { const y = top - (k / 4) * (0.05 + l), X = mix(x * 0.9, x1, k / 4) + Math.sin(k * 1.7 + i) * 0.003; P.push(V(X, y, z(X, y, 0.0095 + (k === 1 ? 0.004 : 0)))); } M.tube(P, (t) => 0.0042 * (1 - t * 0.8), W, 12, 4); } return M.done(); });

  // ---------- materials ----------
  let GORE = null; const CL = new Map(); const gore = () => GORE || (GORE = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.34, metalness: 0, side: THREE.DoubleSide }));
  const of = (m, k, o) => { const id = m.uuid + k; let r = CL.get(id); if (!r) { r = m.clone(); Object.assign(r, o); CL.set(id, r); } return r; };

  SS.Flesh = {
    FACES, last: null,
    apply(h, o) { // o: { type, plain, top, legs, skin, hair, style, skirt, short, corpse }
      const J = h.J, H = J.head, K = H.children, v = o.face !== undefined ? o.face : (Math.random() * FACES) | 0, add = (p, g, m, sh = false) => { const x = new THREE.Mesh(g, m); x.castShadow = sh; p.add(x); return x; };
      const [head, eyes, pup, cav, teeth, jw] = K; if (!jw || jw !== J.jaw) return; const skin = of(o.skin, 'v', { vertexColors: true, side: THREE.FrontSide });
      head.geometry = skull(v); head.material = skin; eyes.geometry = eyeballs(v); pup.geometry = points(v); cav.geometry = throat(); cav.material = gore(); teeth.geometry = faceGore(v); teeth.material = gore();
      const [jm, jt, jc] = jw.children; jm.position.set(0, 0, 0); jm.geometry = jaw(v); jm.material = of(o.skin, 'j', { vertexColors: true, side: THREE.DoubleSide }); jt.geometry = jawGore(v); jt.material = gore(); if (jc) jw.remove(jc);
      if (o.style !== 'bald' && o.style !== 'buzz' && v !== 4 && Math.random() < 0.55) add(H, strands((Math.random() * 4) | 0), of(o.hair, 'w', { map: null, alphaTest: 0, roughness: 0.45, side: THREE.FrontSide }));
      const low = SS.realLevel && SS.realLevel() < 1, s = Math.random() < 0.5 ? -1 : 1; for (const q of [-1, 1]) { const hd = J['hand' + (q < 0 ? 'R' : 'L')]; if (hd) add(hd, nails(q), gore()); }
      // the clothes, or the skin where there are none
      const naked = o.top === o.skin, tm = naked ? skin : of(o.top, 'c', { vertexColors: true }), lm = of(o.legs, 'c', { vertexColors: true }), r2 = () => (Math.random() * 2) | 0, first = (p) => p.children.find((c) => c.isMesh), put = (m, g, mat) => { if (m) { m.geometry = g; m.material = mat; m.position.set(0, 0, 0); m.scale.set(1, 1, 1); } }, sc = J.spine.children[0].scale.clone(), hs = J.hips.children[0].scale.clone();
      put(J.spine.children[0], naked ? G.chest() : G.torso((Math.random() * 4) | 0), tm); J.spine.children[0].scale.copy(sc); put(J.hips.children[0], G.hips(), lm); J.hips.children[0].scale.copy(hs); put(first(J.neck), G.neck(), skin);
      for (const n of ['L', 'R']) { const q = n === 'R' ? -1 : 1, sh = J['sh' + n], el = J['el' + n], [ball, up] = sh.children.filter((c) => c.isMesh), v = r2(), long = !o.short;
        if (up) { ball.visible = false; ball.castShadow = false; if (naked) { put(up, G.arm(), skin); ball.visible = true; ball.material = skin; ball.geometry = G.arm(); ball.scale.set(1.12, 0.35, 1.12); ball.position.y = 0.012; } else { put(up, G.slv(long, v), tm); if (!long) add(sh, G.arm(), skin, true); } }
        put(first(el), G.fore(long, v), long ? tm : skin); const hd = first(J['hand' + n]); if (hd && hd.material === o.skin) put(hd, G.hand(q), skin); if (long) add(el, G.fore(false, v), skin);
        const w = Math.random() < 0.22 ? 2 : r2(); put(first(J['th' + n]), G.thigh(r2()), lm); put(first(J['kn' + n]), G.calf(w), lm); if (w === 2) add(J['kn' + n], G.shin(), skin, true); }
      if (!o.plain) return;
      const k = o.body || (Math.random() < 0.14 ? null : pick(NB)); if (k) add(J.spine, body(k, s), gore(), k === 'stake');
      if (Math.random() < 0.3) add(J.spine, spineG(), gore()); if (Math.random() < 0.45) { const q = Math.random() < 0.5 ? -1 : 1; add(J['el' + (q < 0 ? 'R' : 'L')], armG(q, !o.short), gore()); } if (Math.random() < 0.4) add(J.neck, neckG(-s), gore());
      if (low || o.top === o.skin) return; if (!o.skirt) add(J.spine, shreds('hem', 19, 0.176, -0.05, 0.13, 0.012, 0.76, 1 + ((Math.random() * 3) | 0)), tm);
      if (o.short) for (const n of ['shL', 'shR']) add(J[n], shreds('slv', 7, 0.057, -0.13, 0.09, 0.004, 1, 4 + ((Math.random() * 3) | 0)), tm);
    },
  };
})(window.SS);
