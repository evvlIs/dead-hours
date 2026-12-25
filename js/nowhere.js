// DEAD HOURS - Nowhere. Flat ground, snow, fog and trees, and it does not stop. No houses, no props, nothing on the ground.
// There is no edge: this map has no grid. Whether a tree stands somewhere is worked out from the spot itself (treeIn below), so it is the
// same for everybody in the room and never runs out. Only the trees the fog lets you see are drawn, and they move along with you.
// Everything js/game.js usually reads off its grid (what is solid, what a bullet hits, the way to the living, where the dead come from)
// is answered here instead, on the match itself: SS.buildNowhere puts its own versions over the usual ones.
(function (SS) {
  const V3 = THREE.Vector3, S = 2, PI = Math.PI, TAU = PI * 2, UP = new V3(0, 1, 0), rand = SS.rand, pick = SS.pick, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const CELL = 4.4, HOME = { x: 8, z: 8 }, BASE = 0.265; // one tree at most in every square of this size; where you start (the middle of the little grid in js/data.js)

  // ---------- where the trees are ----------
  const hash = (i, j, k) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const soft = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, r) => hash(i + p, j + r, 9); return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b; };
  const KIND = [{ r: 0.25, h: 14 }, { r: 0.21, h: 12 }, { r: 0.2, h: 8.5 }, { r: 0.2, h: 7 }, { r: 0.09, h: 9 }]; // two tall pines, a fir, a dead one, a thin one: how thick at chest height, how high
  const KEEP = new Array(4096); // the squares looked at last
  function treeIn(i, j) {
    const k = ((i & 63) << 6) | (j & 63), c = KEEP[k]; if (c && c.i === i && c.j === j) return c.t;
    let t = null; if (hash(i, j, 1) < 0.3 + 0.62 * soft(i / 5.3, j / 5.3)) { // (thicker in some places, open in others)
      const x = (i + 0.5 + (hash(i, j, 2) - 0.5) * 0.72) * CELL, z = (j + 0.5 + (hash(i, j, 3) - 0.5) * 0.72) * CELL, a = hash(i, j, 4), v = a < 0.32 ? 0 : a < 0.62 ? 1 : a < 0.74 ? 2 : a < 0.84 ? 3 : 4, s = 0.82 + hash(i, j, 5) * 0.5;
      if (Math.hypot(x - HOME.x, z - HOME.z) > 3.4) t = { x, z, v, s, r: KIND[v].r * s, h: KIND[v].h * s, yaw: hash(i, j, 6) * TAU, lean: (hash(i, j, 7) - 0.5) * 0.09, p: v === 3 && Math.hypot(x - HOME.x, z - HOME.z) < 15 ? 0 : 0.72 * soft(i / 2.7 + 70, j / 2.7 + 70) + 0.28 * hash(i, j, 8) }; /* (p: how soon it turns pink; the lowest always are, in little groves, and so is a bare one near the start) */
    }
    KEEP[k] = { i, j, t }; return t;
  }
  const nearest = (x, z) => { // metres to the closest trunk (never more than 2.4: further off nobody asks)
    const a = Math.floor(x / CELL), b = Math.floor(z / CELL); let d = 2.4;
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const t = treeIn(i, j); if (t) { const q = Math.hypot(x - t.x, z - t.z) - t.r; if (q < d) d = q; } } return d;
  };

  // ---------- what they look like: five shapes, all grey, bark and needles, and snow on whatever faces the sky or the wind ----------
  const SNOW = new THREE.Color(1.5, 1.53, 1.55), GREY = new THREE.Color(0.72, 0.74, 0.76); // (over the bark's own picture)
  const barkTex = () => { const t = SS.tex(256, 512, (x, w) => { const h = 512; x.fillStyle = '#5d6164'; x.fillRect(0, 0, w, h); const line = (px, f) => { for (const o of [-w, 0, w]) f(px + o); };
    for (let i = 0; i < 260; i++) { const px = rand(0, w), y = rand(-60, h), l = rand(30, 150), q = rand(1, 5), c = pick(['#33373a', '#7b8084', '#44494c', '#8d9396', '#292c2f']), k = rand(-6, 6); line(px, (X) => { x.strokeStyle = c; x.globalAlpha = 0.55; x.lineWidth = q; x.beginPath(); x.moveTo(X, y); x.bezierCurveTo(X + k, y + l * 0.3, X - k, y + l * 0.6, X + k * 0.5, y + l); x.stroke(); }); }
    for (let i = 0; i < 150; i++) { const px = rand(0, w), y = rand(0, h), l = rand(8, 26), q = rand(5, 13); line(px, (X) => { x.globalAlpha = 0.35; x.fillStyle = '#1f2224'; x.fillRect(X, y, q, 1.6); x.fillStyle = '#a2a8ab'; x.fillRect(X + 1, y + 2, q - 1, 1.2); x.globalAlpha = 0.14; x.fillRect(X, y, q, l); }); } x.globalAlpha = 1; }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const needleTex = () => { const t = SS.tex(256, 512, (x, w) => { // one bough from above, its foot at the bottom of the picture: twigs, needles, and the snow it carries
    const h = 512, m = w / 2; x.clearRect(0, 0, w, h); x.lineCap = 'round'; const twig = (x0, y0, x1, y1, len, q) => {
      x.strokeStyle = '#3c4043'; x.lineWidth = q; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); const L = Math.hypot(x1 - x0, y1 - y0), n = Math.round(L / 2.1), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
      for (let i = 0; i < n; i++) { const k = i / n, px = x0 + (x1 - x0) * k, py = y0 + (y1 - y0) * k, l = len * (1 - k * 0.45) * rand(0.7, 1.15); for (const s of [-1, 1]) { const f = rand(0.45, 0.8); x.strokeStyle = pick(['#4a4f52', '#5c6265', '#3a3e41', '#6b7174', '#7f868a']); x.lineWidth = rand(1.5, 2.7); x.beginPath(); x.moveTo(px, py); x.lineTo(px + (ux * f - uy * s) * l, py + (uy * f + ux * s) * l); x.stroke(); } }
    };
    for (let j = 0; j < 15; j++) for (const s of [-1, 1]) { const k = j / 14, y = h - 34 - k * (h - 80) + rand(-8, 8), l = (0.32 + 0.68 * Math.sin(Math.min(1, k * 1.25 + 0.12) * PI * 0.72)) * 104 * (1.12 - k * 0.72) * rand(0.8, 1.1); twig(m, y, m + s * l, y - l * rand(0.5, 0.8), 17, 2.4); } twig(m, h - 4, m, 14, 18, 5);
    x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 95; i++) { const k = Math.random(), y = h - 20 - k * (h - 50), px = m + rand(-1, 1) * 92 * (1.05 - k * 0.8), q = rand(7, 24), g = x.createRadialGradient(px, y, 0, px, y, q); g.addColorStop(0, 'rgba(240,244,246,0.95)'); g.addColorStop(0.55, 'rgba(228,233,236,0.7)'); g.addColorStop(1, 'rgba(220,226,230,0)'); x.fillStyle = g; x.fillRect(px - q, y - q, q * 2, q * 2); } x.globalCompositeOperation = 'source-over';
  }); t.anisotropy = 4; return t; };
  const petal = (x, a, b, q, c, m) => { x.save(); x.translate(a, b); x.rotate(rand(0, TAU)); x.scale(1, rand(0.55, 1)); for (let k = 0; k < 5; k++) { x.rotate(TAU / 5); const g = x.createRadialGradient(0, -q * 0.15, 0, 0, -q * 0.6, q * 0.75); g.addColorStop(0, m); g.addColorStop(0.45, c); g.addColorStop(1, '#fff2f6'); x.fillStyle = g; x.beginPath(); x.ellipse(0, -q * 0.56, q * 0.36, q * 0.5, 0, 0, TAU); x.fill(); } x.fillStyle = '#c8386a'; x.beginPath(); x.arc(0, 0, q * 0.13, 0, TAU); x.fill(); x.restore(); };
  const PINKS = [['#f7a8c4', '#e0648e'], ['#fbc4d6', '#ea7ea2'], ['#f08fb2', '#cf4c7c'], ['#ffdbe6', '#ef92b0']];
  const bloomTex = () => { const t = SS.tex(256, 256, (x, s) => { x.clearRect(0, 0, s, s); x.strokeStyle = '#4a3a40'; x.lineWidth = 2.4; for (let i = 0; i < 6; i++) { const a = rand(0, TAU); x.beginPath(); x.moveTo(128, 128); x.quadraticCurveTo(128 + Math.cos(a) * 40, 128 + Math.sin(a) * 40 - 8, 128 + Math.cos(a + 0.3) * 96, 128 + Math.sin(a + 0.3) * 96); x.stroke(); } for (let i = 0; i < 74; i++) { const k = Math.sqrt(Math.random()), a = rand(0, TAU), d = k * 106, c = pick(PINKS); x.globalAlpha = 1 - k * 0.45; petal(x, 128 + Math.cos(a) * d, 128 + Math.sin(a) * d, rand(11, 20) * (1 - k * 0.3), c[0], c[1]); } x.globalAlpha = 1; }); t.anisotropy = 4; return t; }; // (fainter towards its rim: it opens from the middle)
  const fallTex = () => SS.tex(512, 512, (x, s) => { x.clearRect(0, 0, s, s); for (let i = 0; i < 620; i++) { const k = Math.pow(Math.random(), 0.62), a = rand(0, TAU), d = k * 246, q = rand(3.2, 6.2); x.fillStyle = pick(['#f3a2bf', '#f9c2d4', '#e983a6', '#ffdce7']); x.save(); x.translate(256 + Math.cos(a) * d, 256 + Math.sin(a) * d); x.rotate(rand(0, TAU)); x.beginPath(); x.ellipse(0, 0, q, q * rand(0.45, 0.75), 0, 0, TAU); x.fill(); x.restore(); } }); // petals on the snow
  function shape(v) { // [what is wood, what is needles or null, what is blossom or null]
    const TIP = []; let n = v * 97 + 5; const r = () => hash(n++, v, 31), W = { p: [], n: [], u: [], c: [] }, F = { p: [], n: [], u: [], c: [] }, B = new V3(), c = new THREE.Color();
    const geo = (o) => { const g = new THREE.BufferGeometry(); for (const [k, a, q] of [['position', 'p', 3], ['normal', 'n', 3], ['uv', 'u', 2], ['color', 'c', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(o[a], q)); return g; };
    const limb = (a, b, r0, r1, seg, snow = 0.85) => { // a round piece of wood from a to b
      const d = B.subVectors(b, a).clone(), l = d.length() + r0 * 0.3 + r1 * 0.45, g0 = new THREE.CylinderGeometry(r1, r0, l, seg, 1, true); g0.translate(0, l / 2 - r0 * 0.3, 0); /* (a little long at both ends, so no gap shows where two meet at an angle) */ g0.applyMatrix4(new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new V3(1, 1, 1))); const g = g0.toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, wrap = Math.max(1, Math.round(r0 * 7));
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i); W.p.push(x, y, z); W.n.push(nx, ny, N.getZ(i)); W.u.push(U.getX(i) * wrap, y / 2.2); const k = snow * clamp(Math.max(ny * 1.7 - 0.25, nx * 1.9 - 1.02 + Math.sin(y * 5.1 + v) * 0.22), 0, 1); c.copy(GREY).lerp(SNOW, k); W.c.push(c.r, c.g, c.b); }
    };
    const trunk = (h, r0, r1, seg = 10, bend = 0.1) => { const K = 7, at = (k) => new V3(Math.sin(k * 0.9 + v) * bend * (k / K), (k / K) * h, Math.cos(k * 1.3 + v) * bend * (k / K)), q = (k) => r0 + (r1 - r0) * Math.pow(k / K, 0.85); limb(new V3(0, -0.1, 0), new V3(0, 0.12, 0), r0 * 1.5, r0 * 1.24, seg, 1); limb(new V3(0, 0.12, 0), new V3(0, 0.42, 0), r0 * 1.24, r0 * 1.03, seg, 0.95); for (let k = 0; k < K; k++) { const a = at(k); if (!k) a.y = 0.42; limb(a, at(k + 1), q(k), q(k + 1), seg); } };
    const bough = (y, a, len, wid, drop, roll) => { // a strip that bends down under its snow; lit from above, darker towards the trunk
      const ca = Math.cos(a), sa = Math.sin(a), K = 3, pt = (k, s) => { const t = k / K, out = len * t * Math.cos(drop * (0.5 + t * 0.5)), w = wid * 0.5 * s, dy = -len * t * Math.sin(drop * (0.35 + t * 0.65)) + w * Math.sin(roll); return [ca * out - sa * w * Math.cos(roll), y + dy, sa * out + ca * w * Math.cos(roll)]; };
      for (let k = 0; k < K; k++) for (const [e, s] of [[0, -1], [0, 1], [1, 1], [0, -1], [1, 1], [1, -1]]) { const q = pt(k + e, s), t = (k + e) / K, g = 0.62 + 0.5 * t; F.p.push(...q); F.n.push(ca * 0.35, 0.93, sa * 0.35); F.u.push(s * 0.5 + 0.5, t); F.c.push(g, g, g * 1.01); }
    };
    const crown = (y0, h, R, rows, per, drop) => { for (let i = 0; i < rows; i++) { const k = i / (rows - 1), y = y0 + (h - y0) * Math.pow(k, 0.92), l = R * (1 - Math.pow(k, 1.15) * 0.9) * (k < 0.08 ? 0.75 : 1), m = Math.max(3, Math.round(per * (1 - k * 0.35))), o = r() * TAU; for (let j = 0; j < m; j++) { const L = l * (0.75 + r() * 0.45); bough(y + (r() - 0.5) * 0.35, o + (j / m) * TAU + (r() - 0.5) * 0.5, L, Math.max(0.5, L * 0.66), drop * (0.7 + r() * 0.6), (r() - 0.5) * 1.1); } } };
    const stubs = (y0, y1, m) => { for (let i = 0; i < m; i++) { const y = y0 + (y1 - y0) * (i / m) + r() * 0.3, a = r() * TAU, l = 0.35 + r() * 0.95, b = new V3(Math.cos(a) * l * 0.55, y + 0.05 - r() * 0.12, Math.sin(a) * l * 0.55); limb(new V3(Math.cos(a) * 0.1, y, Math.sin(a) * 0.1), b, 0.022, 0.014, 5); limb(b, new V3(Math.cos(a + 0.25) * l, b.y - r() * 0.3, Math.sin(a + 0.25) * l), 0.014, 0.005, 4); } };
    if (v < 2) { const h = KIND[v].h; trunk(h * 0.98, 0.25 - v * 0.04, 0.035, 11, 0.16); stubs(2, h * 0.46, 11); crown(h * (0.42 + v * 0.06), h, 2.5 - v * 0.35, 15, 6, 0.62); } // a tall pine: a bare trunk, the crown up where the fog has it
    else if (v === 2) { trunk(8.3, 0.2, 0.03, 10, 0.05); stubs(1.5, 2.4, 3); crown(2.5, 8.5, 2.15, 17, 7, 0.68); } // a fir (its lowest branches over your head, so nothing hides in it)
    else if (v === 3) { // a dead one
      const grow = (a, d, l, q, k) => { const m = a.clone().addScaledVector(d, l * 0.5).add(new V3((r() - 0.5) * l * 0.1, 0, (r() - 0.5) * l * 0.1)), b = a.clone().addScaledVector(d, l); limb(a, m, q, q * 0.84, k > 2 ? 9 : 5); limb(m, b, q * 0.84, q * 0.66, k > 2 ? 9 : 5); if (k < 3) TIP.push([b, k ? 0.7 : 0.95]); if (k < 2) TIP.push([m, 0.62]); if (k) for (let i = 0; i < (k > 3 ? 3 : 2); i++) grow(b, d.clone().add(new V3((r() - 0.5) * 1.5, r() * 0.6 - 0.05, (r() - 0.5) * 1.5)).normalize(), l * (0.55 + r() * 0.28), q * 0.62, k - 1); };
      limb(new V3(0, -0.1, 0), new V3(0, 0.12, 0), 0.44, 0.3, 10, 1); limb(new V3(0, 0.12, 0), new V3(0, 0.42, 0), 0.3, 0.215, 10, 0.95); grow(new V3(0, 0.42, 0), new V3(0.05, 1, 0.03).normalize(), 2.5, 0.21, 5);
    } else { trunk(9, 0.09, 0.012, 8, 0.24); for (let i = 0; i < 17; i++) { const y = 2.6 + i * 0.36, a = r() * TAU, l = (0.5 + r() * 0.9) * (1.2 - i / 18), b = new V3(Math.cos(a) * l * 0.5, y + 0.3, Math.sin(a) * l * 0.5); TIP.push([b, 0.42], [new V3(Math.cos(a + 0.3) * l, y + 0.5, Math.sin(a + 0.3) * l), 0.5], [new V3(Math.cos(a - 0.5) * l * 0.9, y + 0.6, Math.sin(a - 0.5) * l * 0.9), 0.44]); limb(new V3(0, y, 0), b, 0.016, 0.01, 4); limb(b, new V3(Math.cos(a + 0.3) * l, y + 0.45 + r() * 0.35, Math.sin(a + 0.3) * l), 0.01, 0.003, 3); limb(b, new V3(Math.cos(a - 0.5) * l * 0.9, y + 0.5 + r() * 0.2, Math.sin(a - 0.5) * l * 0.9), 0.007, 0.003, 3); } } // a thin one
    let O = null; if (TIP.length) { O = { p: [], n: [], u: [], c: [] }; let m = 1; const e = new THREE.Euler(), X = new V3(), q = () => hash(m++, v, 77); for (const [at, s] of TIP) for (let k = 0; k < 2; k++) { e.set(q() * PI, q() * TAU, k * 1.4 + q()); const w = s * (0.8 + q() * 0.5), g = 0.86 + q() * 0.26; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { X.set(a * w * 0.5, b * w * 0.5, 0).applyEuler(e); O.p.push(at.x + X.x, at.y + X.y, at.z + X.z); O.n.push(X.x * 0.5, 0.9, X.z * 0.5); O.u.push(a * 0.5 + 0.5, b * 0.5 + 0.5); O.c.push(g, g, g); } } }
    return [geo(W), F.p.length ? geo(F) : null, O && geo(O)];
  }
  const mound = (w) => { // the snow that has blown up against the foot of a trunk: flat at its rim, so it runs into the ground without a line
    const R = 5, P = [], I = []; for (let i = 0; i <= R; i++) for (let j = 0; j < 20; j++) { const k = i / R, a = (j / 20) * TAU, d = w * (0.1 + 0.85 * k) * (1 + 0.16 * Math.sin(a * 2 + 1) + 0.1 * Math.sin(a * 5)); P.push(Math.cos(a) * d, (0.12 + 0.22 * w) * Math.pow(Math.cos(k * PI / 2), 1.7) * (1 + 0.3 * Math.sin(a + 0.6)) + 0.004 * (1 - k), Math.sin(a) * d); }
    for (let i = 0; i < R; i++) for (let j = 0; j < 20; j++) { const a = i * 20 + j, b = i * 20 + (j + 1) % 20; I.push(a, b, a + 20, b, b + 20, a + 20); } const o = new THREE.BufferGeometry(), U = []; for (let i = 0; i < P.length; i += 3) U.push(P[i] / 216, P[i + 2] / 216); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.setIndex(I); o.computeVertexNormals(); return o;
  };
  const snowTex = () => { // wind-packed snow: hardly anything on it. (Everything is drawn again past the edges, so it repeats without a seam.)
    const t = SS.tex(512, 512, (x, s) => {
      x.fillStyle = '#d9dcde'; x.fillRect(0, 0, s, s); const at = (px, py, m, f) => { for (const a of [-s, 0, s]) for (const b of [-s, 0, s]) if (px + a > -m && px + a < s + m && py + b > -m && py + b < s + m) f(px + a, py + b); };
      for (let i = 0; i < 70; i++) { const q = rand(30, 110), lit = Math.random() < 0.5; at(rand(0, s), rand(0, s), q, (a, b) => { const g = x.createRadialGradient(a, b, 0, a, b, q); g.addColorStop(0, lit ? 'rgba(240,243,245,0.3)' : 'rgba(184,189,193,0.26)'); g.addColorStop(1, lit ? 'rgba(240,243,245,0)' : 'rgba(184,189,193,0)'); x.fillStyle = g; x.fillRect(a - q, b - q, q * 2, q * 2); }); }
      for (let i = 0; i < 90; i++) { const l = rand(20, 80), w = rand(0.6, 2.2), k = rand(0.1, 0.26); at(rand(0, s), rand(0, s), 90, (a, b) => { x.strokeStyle = `rgba(166,172,177,${k})`; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + l * 0.5, b + 5, a + l, b + 1); x.stroke(); x.strokeStyle = `rgba(250,252,253,${k})`; x.beginPath(); x.moveTo(a, b - w); x.quadraticCurveTo(a + l * 0.5, b + 5 - w, a + l, b + 1 - w); x.stroke(); }); }
      for (let i = 0; i < 5200; i++) { x.fillStyle = Math.random() < 0.55 ? 'rgba(255,255,255,0.4)' : 'rgba(150,156,161,0.24)'; x.fillRect(rand(0, s), rand(0, s), 1.4, 1.4); }
    }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };

  SS.NowhereKit = { shape, mound, barkTex, needleTex, bloomTex, snowTex, fallTex }; // (the menu has some of these trees behind it: js/backdrops.js)

  // ====================================================================================================================
  SS.buildNowhere = function (g) {
    const sc = g.scene, res = [], keep = (o) => { res.push(o); return o; }, T = { surface: () => 'snow', bare: () => true };
    g.hemi.groundColor.setHex(0x8d9296); g.fx.dirt.mesh.material.color.setHex(0xdfe3e6); // (what they dig themselves out of is snow)

    // ---------- the ground, and the trees round you ----------
    const REP = 9, SIZE = REP * 24, tex = keep(snowTex()); tex.repeat.set(24, 24); tex.anisotropy = 8;
    const ground = new THREE.Mesh(keep(new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-PI / 2)), keep(new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }))); ground.receiveShadow = true; ground.frustumCulled = false; ground.userData.noFuse = ground.userData.noCollide = true; sc.add(ground);
    const wood = keep(new THREE.MeshStandardMaterial({ map: keep(barkTex()), vertexColors: true, roughness: 1 })), leaf = keep(new THREE.MeshStandardMaterial({ map: keep(needleTex()), vertexColors: true, roughness: 1, alphaTest: 0.38, side: THREE.DoubleSide })), MAX = 420;
    const uB = { value: BASE }, pinks = (m, kind, body) => { m.onBeforeCompile = (s) => { s.uniforms.uB = uB; s.vertexShader = 'attribute float aP; uniform float uB; varying float vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = smoothstep(aP - 0.035, aP + 0.035, uB);' + (kind === 'leaf' ? '' : ' transformed *= step(0.02, vP);')); s.fragmentShader = 'varying float vP;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + body); }; m.customProgramCacheKey = () => 'nowhere-' + kind; return m; };
    pinks(leaf, 'leaf', 'float pL = dot(diffuseColor.rgb, vec3(0.3333)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.34, 0.05, 0.15), vec3(1.25, 0.66, 0.84), smoothstep(0.03, 0.75, pL)), vP);');
    const bloom = keep(pinks(new THREE.MeshStandardMaterial({ map: keep(bloomTex()), vertexColors: true, roughness: 1, alphaTest: 0.42, side: THREE.DoubleSide }), 'bloom', 'diffuseColor.a *= vP;')), fall = keep(pinks(new THREE.MeshStandardMaterial({ map: keep(fallTex()), roughness: 1, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'fall', 'diffuseColor.a *= vP;'));
    const FALL = 900, fallen = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2)), fall, FALL), fP = new THREE.InstancedBufferAttribute(new Float32Array(FALL), 1); fallen.geometry.setAttribute('aP', fP); fallen.instanceMatrix.setUsage(THREE.DynamicDrawUsage); fallen.frustumCulled = false; fallen.receiveShadow = true; fallen.userData.noFuse = fallen.userData.noCollide = true; fallen.count = 0; sc.add(fallen); /* the petals under them */
    const IM = KIND.map((k, v) => { const [a, b, o] = shape(v), L = []; L.aP = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1); for (const q of [b, o]) if (q) q.setAttribute('aP', L.aP); for (const [q, mat] of [[a, wood], [b, leaf], [o, bloom], [mound(v === 4 ? 0.42 : v < 2 ? 0.9 : 0.78), ground.material]]) { if (!q) continue; const m = new THREE.InstancedMesh(q, mat, MAX); if (L.length) m.instanceMatrix = L[0].instanceMatrix; else m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = mat === wood; m.receiveShadow = true; m.userData.noFuse = m.userData.noCollide = true; m.count = 0; sc.add(m); L.push(m); } return L; });
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), p3 = new V3(), s3 = new V3(); let ci = 1e9, cj = 1e9, cr = 0;
    const plant = (x, z) => { // (fog is measured straight ahead, so the corners of the screen see half as far again)
      const R = Math.min(82, Math.ceil((sc.fog.far * (SS.mobile || SS.settings().quality === 'low' ? 1.12 : 1.5) + 5) / 4) * 4), i0 = Math.floor(x / CELL), j0 = Math.floor(z / CELL); if (i0 === ci && j0 === cj && R === cr) return; ci = i0; cj = j0; cr = R;
      let nf = 0; const n = [0, 0, 0, 0, 0], q = Math.ceil(R / CELL), R2 = R * R; for (let i = i0 - q; i <= i0 + q; i++) for (let j = j0 - q; j <= j0 + q; j++) {
        const t = treeIn(i, j); if (!t || (t.x - x) ** 2 + (t.z - z) ** 2 > R2 || n[t.v] >= MAX) continue; if (nf < FALL && (t.x - x) ** 2 + (t.z - z) ** 2 < 1300) { fP.array[nf] = t.p; const w = (t.v === 3 ? 6.4 : t.v === 4 ? 3.4 : 5) * t.s; fallen.setMatrixAt(nf++, M.compose(p3.set(t.x, 0.012, t.z), Q.setFromAxisAngle(UP, t.yaw), s3.set(w, 1, w))); } IM[t.v].aP.array[n[t.v]] = t.p; E.set(t.lean, t.yaw, t.lean * 0.6); IM[t.v][0].setMatrixAt(n[t.v]++, M.compose(p3.set(t.x, 0, t.z), Q.setFromEuler(E), s3.setScalar(t.s)));
      }
      IM.forEach((L, v) => { for (const m of L) m.count = n[v]; L[0].instanceMatrix.needsUpdate = L.aP.needsUpdate = true; }); fallen.count = nf; fallen.instanceMatrix.needsUpdate = fP.needsUpdate = true; ground.position.set(Math.round(x / REP) * REP, 0, Math.round(z / REP) * REP);
    };

    // ---------- instead of the grid ----------
    const inBlock = (x, z, r) => !!g.blockers && g.blockers.some((b) => (x - b.x) ** 2 + (z - b.z) ** 2 < (b.r + r) ** 2);
    g.buildCollision = () => { g.cg = { res: 8, open: true }; }; g.cgTile = g.cgDist = () => {};
    g.tile = () => '.'; g.isRoofed = () => false; g.wallAt = () => false; g.walk = g.nav = (c, r) => nearest(c * S, r * S) > 0.3;
    g.clearance = nearest; g.blocked = (x, z) => nearest(x, z) < 0 || inBlock(x, z, 0); g.camBlocked = (x, z) => nearest(x, z) < -0.08; g.canStand = (x, z, r) => nearest(x, z) >= r && !inBlock(x, z, r);
    g.rayWall = (o, d, range) => { // the ground, or the first trunk in the way
      let best = d.y < -1e-5 && o.y > 0 ? -o.y / d.y : range + 1, hit = null; const L = Math.hypot(d.x, d.z);
      if (L > 1e-4) for (let t = 0, end = Math.min(range, best); t <= end + CELL / L; t += CELL / L) {
        const a = Math.floor((o.x + d.x * t) / CELL), b = Math.floor((o.z + d.z * t) / CELL);
        for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) {
          const q = treeIn(i, j); if (!q) continue; const fx = o.x - q.x, fz = o.z - q.z, A = L * L, B = fx * d.x + fz * d.z, C = fx * fx + fz * fz - q.r * q.r; if (C < 0) continue; /* (from inside one: the camera) */ const D = B * B - A * C; if (D < 0) continue;
          const s = (-B - Math.sqrt(D)) / A; if (s > 0 && s < best && o.y + d.y * s < q.h * 0.9) { best = s; hit = q; }
        }
        if (hit && best < t) break;
      }
      if (best > range) return { dist: range, point: o.clone().addScaledVector(d, range), hit: false }; const pt = o.clone().addScaledVector(d, best);
      return { dist: best, point: pt, normal: hit ? new V3(pt.x - hit.x, 0, pt.z - hit.z).normalize() : UP, hit: true };
    };
    // the way to the living: straight there, round whatever stands in between
    const field = (to) => new Proxy([], { get: (t, k) => (k === 'to' ? to : typeof k === 'string' && /^-?\d+$/.test(k) ? 8 : t[k]) }); // (for those who ask how far a spot is: near enough, from anywhere)
    g.flow = field(null); g.computeFlow = () => { g.flow = field(Object.prototype.hasOwnProperty.call(g, 'targets') ? g.targets().map((t) => ({ x: t.pos.x, z: t.pos.z })) : null); };
    g.pathPoint = (x, z, r) => {
      const L = (g.flow && g.flow.to) || g.targets().map((t) => t.pos); let to = null, bd = 1e9; for (const t of L) { const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; to = t; } } if (!to) return null;
      const st = Math.min(bd, 5), a = Math.atan2(to.x - x, to.z - z); for (const k of [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.4, -1.4]) { const l = k ? Math.min(st, 3.2) : st, X = x + Math.sin(a + k) * l, Z = z + Math.cos(a + k) * l; if (g.clearPath(x, z, X, Z, r)) return { x: X, z: Z }; } return { x: to.x, z: to.z };
    };
    // the places round everybody: open ground, and where they come out of the fog
    const people = () => { const L = g.targets(); return L.length ? L.map((t) => t.pos) : g.player ? [g.player.pos] : [HOME]; };
    const round = (r0, r1, clear) => { let key = '', L = []; return () => {
      const P = people(), k = P.map((p) => Math.round(p.x / 3) + ',' + Math.round(p.z / 3)).join(';'); if (k === key) return L; key = k; L = [];
      for (const p of P) { const a = Math.round(p.x / S), b = Math.round(p.z / S), n = Math.ceil(r1 / S); for (let c = a - n; c <= a + n; c++) for (let r = b - n; r <= b + n; r++) { const d = Math.min(...P.map((q) => Math.hypot(q.x - c * S, q.z - r * S))); if (d >= r0 && d <= r1 && nearest(c * S, r * S) > clear) L.push({ c, r }); } } return L.length ? L : [{ c: Math.round(P[0].x / S), r: Math.round(P[0].z / S) }];
    }; };
    Object.defineProperty(g, 'floors', { configurable: true, get: round(0, 26, 0.45), set() {} }); Object.defineProperty(g, 'spawns', { configurable: true, get: round(19, 25, 0.9), set() {} });

    // ---------- wind ----------
    let wind = null; const blow = (dt) => {
      const A = SS.Audio, c = A && A.ctx; if (!c) return; if (!wind) { const n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), D = b.getChannelData(0); let y = 0; for (let i = 0; i < n; i++) { y = y * 0.985 + (Math.random() * 2 - 1) * 0.09; D[i] = y * Math.min(1, i / 4000, (n - i) / 4000); }
        wind = [[260, 0.7, 0], [760, 3.5, 2.1]].map(([f, q, ph]) => { const s = c.createBufferSource(), k = c.createBiquadFilter(), v = c.createGain(); s.buffer = b; s.loop = true; s.playbackRate.value = 0.9 + ph * 0.06; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; v.gain.value = 0.0001; s.connect(k); k.connect(v); v.connect(A.master || c.destination); s.start(); return { s, k, v, f, ph }; }); }
      T.wt = (T.wt || 0) - dt; if (T.wt > 0) return; T.wt = 0.4; const amb = SS.settings().ambience, t = g.clock; for (const w of wind) { const k = 0.55 + 0.45 * Math.sin(t * 0.21 + w.ph) * Math.sin(t * 0.083 + w.ph * 2); w.v.gain.setTargetAtTime(Math.max(0.0001, (g.paused || g.over ? 0.3 : 1) * amb * (w.ph ? 0.05 * k * k : 0.13 * k)), c.currentTime, 0.7); w.k.frequency.setTargetAtTime(w.f * (0.8 + k * 0.5), c.currentTime, 0.9); }
    };

    // ---------- now and then every tree is pink, and every fifth wave the moon comes up red. (Worked out from the wave, so everybody in the room sees the same.) ----------
    const RED = new THREE.Color(0x8a0f0a), ROSE = new THREE.Color(0xd3b4c0), SKY0 = new THREE.Color(g.map.theme.sky), SKYR = new THREE.Color(0xff3a26), SKYP = new THREE.Color(0xf6dfe8), GND0 = g.hemi.groundColor.clone(), GNDR = new THREE.Color(0x8a1c12), hemiC = new THREE.Color(), ease = (k) => k * k * (3 - 2 * k);
    const isRed = (w) => w > 0 && w % 5 === 0, isPink = (w) => w % 5 === 2; let kr = 0, kp = 0, rose = false, base = null, said = 0; T.red = T.pink = 0;
    const moonTex = keep(SS.tex(512, 512, (x, s) => { x.clearRect(0, 0, s, s); const R = 250; x.save(); x.beginPath(); x.arc(256, 256, R, 0, TAU); x.clip(); const g0 = x.createRadialGradient(205, 190, 20, 256, 256, R); g0.addColorStop(0, '#ff9a58'); g0.addColorStop(0.42, '#ff5a22'); g0.addColorStop(0.85, '#e0330f'); g0.addColorStop(1, '#b01c08'); x.fillStyle = g0; x.fillRect(0, 0, s, s);
      const sea = (a, b, q, k) => { for (let i = 0; i < 26; i++) { const t = rand(0, TAU), d = rand(0, q), w = rand(q * 0.25, q * 0.6), G = x.createRadialGradient(a + Math.cos(t) * d, b + Math.sin(t) * d, 0, a + Math.cos(t) * d, b + Math.sin(t) * d, w); G.addColorStop(0, `rgba(74,8,6,${k})`); G.addColorStop(1, 'rgba(74,8,6,0)'); x.fillStyle = G; x.fillRect(0, 0, s, s); } }; sea(190, 170, 62, 0.15); sea(300, 150, 44, 0.14); sea(330, 230, 52, 0.13); sea(170, 290, 70, 0.12); sea(285, 330, 40, 0.1);
      for (let i = 0; i < 120; i++) { const a = rand(0, TAU), d = Math.sqrt(Math.random()) * 240, q = rand(2, 13) * (Math.random() < 0.12 ? 1.9 : 1), X = 256 + Math.cos(a) * d, Y = 256 + Math.sin(a) * d; x.fillStyle = 'rgba(80,10,6,0.22)'; x.beginPath(); x.arc(X, Y, q, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,190,140,0.24)'; x.lineWidth = Math.max(1, q * 0.18); x.beginPath(); x.arc(X, Y, q, 2.2, 5); x.stroke(); }
      for (let i = 0; i < 9; i++) { const t = i * 0.7 + rand(-0.2, 0.2); x.strokeStyle = 'rgba(255,196,150,0.14)'; x.lineWidth = rand(1, 3); x.beginPath(); x.moveTo(236, 395); x.lineTo(236 + Math.cos(t) * rand(60, 190), 395 + Math.sin(t) * rand(60, 190)); x.stroke(); } x.restore(); x.globalCompositeOperation = 'destination-in'; const E2 = x.createRadialGradient(256, 256, 240, 256, 256, 252); E2.addColorStop(0, '#fff'); E2.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = E2; x.fillRect(0, 0, s, s); })), glowTex = keep(SS.tex(128, 128, (x, s) => { const G = x.createRadialGradient(64, 64, 0, 64, 64, 64); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(0.28, 'rgba(255,255,255,.6)'); G.addColorStop(0.6, 'rgba(255,255,255,.16)'); G.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = G; x.fillRect(0, 0, s, s); }));
    const sky = (o) => keep(new THREE.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, fog: false, opacity: 0 }, o))), moon = new THREE.Group(), mHalo = new THREE.Mesh(keep(new THREE.PlaneGeometry(58, 58)), sky({ map: glowTex, color: 0xff3a14, blending: THREE.AdditiveBlending })), mDisc = new THREE.Mesh(keep(new THREE.PlaneGeometry(21, 21)), sky({ map: moonTex, color: new THREE.Color(1.5, 1.02, 0.86) })); mHalo.renderOrder = -9; mDisc.renderOrder = -8; for (const m of [mHalo, mDisc]) { m.frustumCulled = false; m.userData.noFuse = m.userData.noCollide = true; m.raycast = () => {}; moon.add(m); } moon.visible = false; sc.add(moon);
    // their eyes, which you see before you see them
    const EYES = 40, eG = keep(new THREE.BufferGeometry()), eP = new THREE.BufferAttribute(new Float32Array(EYES * 6), 3); eP.setUsage(THREE.DynamicDrawUsage); eG.setAttribute('position', eP); const eM = keep(new THREE.PointsMaterial({ map: glowTex, color: 0xff2408, size: 0.13, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })), eyes = new THREE.Points(eG, eM); eyes.frustumCulled = false; eyes.visible = false; eyes.userData.noFuse = eyes.userData.noCollide = true; eyes.raycast = () => {}; sc.add(eyes);
    const stare = () => { let n = 0; for (const z of g.zombies) { if (n >= EYES || z.state === 'dead' || z.hidden || z.ally || z.type === 'hand' || z.type === 'dummy' || !z.J || !z.J.head || z.pos.distanceTo(g.camera.position) > 34) continue; z.J.head.updateWorldMatrix(true, false); for (const s of [-1, 1]) { p3.set(s * 0.037, 0.022, 0.118).applyMatrix4(z.J.head.matrixWorld); eP.setXYZ(n * 2 + (s > 0 ? 1 : 0), p3.x, p3.y, p3.z); } n++; } eG.setDrawRange(0, n * 2); eP.needsUpdate = true; };
    const rage = (on) => { for (const z of g.zombies) { if (z.state === 'dead' || z.ally || !!z.moon === on) continue; const s = z.boss ? 1.18 : 1.42; if (on) { z.moon = [z.speed, z.dmg]; z.speed = Math.min(Math.max(4.9, z.speed), z.speed * s); z.dmg = Math.round(z.dmg * 1.35); const h = z.boss ? 1.2 : 1.5; z.hp *= h; z.maxHp *= h; } else { z.speed *= z.moon[0] / Math.min(Math.max(4.9, z.moon[0]), z.moon[0] * s); z.dmg = z.moon[1]; z.moon = null; } } }; // (host: they are faster, hit harder and take more, for as long as it is up)
    T.waveMsg = (n) => { if (!isRed(n)) return null; said = n; return ['BLOOD MOON', `Wave ${n}. They are faster now, and stronger.`]; }; T.clearMsg = (n) => (isRed(n) ? [`WAVE ${n} SURVIVED`, 'The moon goes down. For now.'] : null);
    const heavens = (dt, up) => {
      const w = g.wave, red = isRed(w) && g.phase === 'wave', pink = isPink(w); if (red && !T.on) { T.on = true; if (g.clock > 2) { SS.Audio.stinger(); setTimeout(() => { if (T.on && !g.over) SS.Audio.scream(); }, 2600); } if (said !== w) g.toast('BLOOD MOON'); } else if (!red && T.on) T.on = false; if (pink && !rose && g.clock > 2) g.toast('THE TREES ARE TURNING PINK'); rose = pink;
      kr = clamp(kr + (red ? dt / 7 : -dt / 9), 0, 1); kp = clamp(kp + (pink ? dt / 16 : -dt / 14), 0, 1); const R = T.red = ease(kr), P = T.pink = ease(kp); uB.value = BASE + (1.06 - BASE) * P; if (SS.Audio) SS.Audio.redMoon = R; if (g.isHost) rage(red); const css = R > 0.3 && !g.grave; if (css !== T.css) { T.css = css; document.body.classList.toggle('redsky', css); }
      const own = !!(g.md && g.md.wax); if (R > 0 || P > 0 || base) { // (by candlelight the air stays what it is: black)
        const F = sc.fog.color; if (!base) base = F.clone(); hemiC.copy(SKY0).lerp(SKYP, P * 0.8).lerp(SKYR, R); T.hemiCol = hemiC; g.hemi.groundColor.copy(GND0).lerp(GNDR, R); T.dayAmb = 1 - R * 0.12; if (!own) { F.copy(base).lerp(ROSE, P * 0.55).lerp(RED, R); if (sc.background && sc.background.isColor) sc.background.copy(F); } if (R <= 0 && P <= 0) { base = null; T.hemiCol = null; T.dayAmb = 1; }
      }
      const c = g.camera.position, el = 0.06 + 0.35 * R, az = 0.42; moon.visible = R > 0.01 && !up && !own; if (moon.visible) { moon.position.set(c.x + Math.sin(az) * Math.cos(el) * 68, c.y + Math.sin(el) * 68, c.z - Math.cos(az) * Math.cos(el) * 68); moon.lookAt(c); mDisc.material.opacity = Math.min(1, R * 1.25) * 0.96; mHalo.material.opacity = R * (0.62 + 0.05 * Math.sin(g.clock * 0.8)); }
      eyes.visible = R > 0.02; if (eyes.visible) { eM.opacity = R * (0.85 + 0.15 * Math.sin(g.clock * 5)); stare(); }
    };

    // ---------- there is nothing to buy out here: after every wave something is lying in the snow (host) ----------
    let given = -1; const GUNS = [['smg', 'shotgun', 'revolver'], ['rifle', 'dbarrel', 'smg', 'shotgun'], ['rifle', 'battle', 'lmg', 'sniper'], ['battle', 'lmg', 'sniper']], WON = Object.keys(SS.WEAPONS).filter((k) => SS.WEAPONS[k].wonder && k !== 'wonder');
    const spot = (r0, r1) => { const p = pick(people()); for (let k = 0; k < 40; k++) { const a = rand(0, TAU), d = rand(r0, r1), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (g.canStand(x, z, 0.6)) return [x, z]; } return [p.x + 1.5, p.z]; };
    const gift = (n) => {
      const m = g.mode; if (g.over || ['gungame', 'lastbullet', 'butchery', 'grave', 'borrowed'].includes(m.id)) return; const put = (k, o, a, b) => { const [x, z] = spot(a, b); g.spawnLoot(k, x, z, o); };
      if (!m.noBox && !m.noWall) { const won = n >= 7 && n % 4 === 3 && WON.length, red = n > 0 && isRed(n); put('weapon', { type: won ? pick(WON) : pick(GUNS[n < 2 ? 0 : n < 5 ? 1 : n < 9 ? 2 : 3]), rar: won ? 0 : Math.max((n > 7 ? 2 : n > 2 ? 1 : 0) + (red ? 1 : 0), SS.rollRarity(Math.max(1, n), 4)), life: 90 }, n ? 6 : 5, n ? 10 : 7); }
      if (n) { put('ammo', { life: 75 }, 5, 9); if (n % 2 === 0 || isRed(n)) put('medkit', { life: 75 }, 5, 9); } g.toast(n && isRed(n) ? 'THE MOON LEFT SOMETHING IN THE SNOW' : n ? 'SOMETHING IS LYING IN THE SNOW' : 'SOMEBODY LEFT A GUN HERE');
    };

    let back = 1; T.update = (dt) => {
      const c = g.camera.position; plant(c.x, c.z); blow(dt); const f = sc.fog.color, p = f.r + f.g + f.b > 1.35 && !g.grave, up = !!(g.md && g.md.ui && !g.md.in); if (up !== T.up) { T.up = up; for (const L of IM) for (const m of L) if (m.material === leaf || m.material === bloom) m.visible = !up; } heavens(dt, up); /* (the dead look down on it: without the crowns) */ if (p !== T.pale) { T.pale = p; document.body.classList.toggle('pale', p); } /* (ui.css: dark ink on the screen while everything is this light) */ if (!g.isHost || g.over) return;
      if (given < 0 && g.clock > 1.5) { given = 0; gift(0); } else if (given >= 0 && g.wave > given && (g.phase === 'break' || g.wave > given + 1)) { given = g.phase === 'break' ? g.wave : g.wave - 1; gift(given); }
      if ((back -= dt) > 0 || g.grave) return; back = 0.8; const P = g.targets(); if (!P.length) return; // you walked away from them, and there is no corner to wait in: they come out of the fog again, ahead of you
      for (const z of g.zombies) { if (z.state !== 'chase' || z.ally) continue; const d = Math.min(...P.map((t) => Math.hypot(t.pos.x - z.pos.x, t.pos.z - z.pos.z))); if (d < 40) continue; const s = pick(g.spawns); z.pos.x = s.c * S; z.pos.z = s.r * S; z.navP = null; z.root.position.x = z.pos.x; z.root.position.z = z.pos.z; }
    };
    T.dispose = () => { document.body.classList.remove('pale', 'redsky'); if (SS.Audio) SS.Audio.redMoon = 0; if (wind) for (const w of wind) { try { w.s.stop(); w.s.disconnect(); w.v.disconnect(); } catch (e) { /* already quiet */ } } wind = null; for (const o of res) o.dispose(); };
    plant(HOME.x, HOME.z); return T;
  };

  // ====================================================================================================================
  // What falls: snow in the air round you, and slow banks of fog between the trees
  // ====================================================================================================================
  (SS.AMBIENCE = SS.AMBIENCE || {}).nowhere = (A, g) => {
    const low = SS.mobile || SS.settings().quality === 'low', n = low ? 650 : 1700, W = 26, H = 11, C = A.cloud(n, 0.085, { color: 0xffffff, opacity: 0.95 }), X = new Float32Array(n * 3), F = new Float32Array(n), O = new Float32Array(n), wrap = (v, w) => v - Math.floor(v / w) * w;
    for (let i = 0; i < n; i++) { X[i * 3] = rand(0, W); X[i * 3 + 1] = rand(0, H); X[i * 3 + 2] = rand(0, W); F[i] = rand(0.75, 1.5); O[i] = rand(0, 9); } let gx = 0, gz = 0;
    const B = low ? 0 : 26, puff = B && A.keep(SS.tex(128, 128, (x, s) => { x.clearRect(0, 0, s, s); for (let i = 0; i < 16; i++) { const a = rand(24, 104), b = rand(40, 88), q = rand(16, 38), G = x.createRadialGradient(a, b, 0, a, b, q); G.addColorStop(0, 'rgba(255,255,255,0.13)'); G.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = G; x.fillRect(0, 0, s, s); } })), K = [];
    for (let i = 0; i < B; i++) { const m = A.keep(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff, fog: true })), s = new THREE.Sprite(m); s.scale.set(rand(9, 15), rand(3.2, 5), 1); s.userData.noFuse = true; s.raycast = () => {}; A.add(s); K.push({ s, m, x: rand(0, 60), z: rand(0, 60), y: rand(0.6, 2), p: rand(0, 9), k: rand(0.45, 0.85) }); }
    A.every((dt, cam, t) => {
      const fog = g.scene.fog.color, dark = Math.min(1, (fog.r + fog.g + fog.b) / 1.4); // (by candlelight there is nothing to light it)
      const w = 0.9 + 0.7 * Math.sin(t * 0.17) + 0.4 * Math.sin(t * 0.53); gx += dt * w; gz += dt * w * 0.4; const P = C.pos, L = C.col, c = 0.35 + 0.65 * dark, T = g.town || {}, red = T.red || 0, pk = T.pink || 0, cr = c + (1 - c) * red * 0.9, cg = c * (1 - red * 0.72), cb = c * (1 - red * 0.8);
      for (let i = 0; i < n; i++) { const j = i * 3; X[j + 1] -= dt * F[i]; P[j] = cam.x - W / 2 + wrap(X[j] + gx * F[i] + Math.sin(t * 1.3 + O[i]) * 0.25 - cam.x, W); P[j + 1] = wrap(X[j + 1], H); P[j + 2] = cam.z - W / 2 + wrap(X[j + 2] + gz * F[i] + Math.cos(t * 1.1 + O[i]) * 0.25 - cam.z, W); if (i % 5 < 2 && pk > 0) { L[j] = cr; L[j + 1] = cg * (1 - 0.42 * pk); L[j + 2] = cb * (1 - 0.2 * pk); } else { L[j] = cr; L[j + 1] = cg; L[j + 2] = cb; } } C.flush();
      for (const b of K) { const x = cam.x - 30 + wrap(b.x + gx * 0.35 - cam.x, 60), z = cam.z - 30 + wrap(b.z + gz * 0.35 - cam.z, 60), d = Math.hypot(x - cam.x, z - cam.z); b.s.position.set(x, b.y, z); b.m.color.copy(fog); b.m.opacity = b.k * clamp((d - 3) / 5, 0, 1) * clamp((29 - d) / 8, 0, 1) * (0.75 + 0.25 * Math.sin(t * 0.3 + b.p)); }
    });
  };
})(window.SS);
