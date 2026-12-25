// DEAD HOURS - bangs, side-swept fringes and the hair that frames a face, laid in flat overlapping strands that follow the head.
// js/gfx.js asks for them when it builds a hairstyle of the living (the dead come in crowds and keep the light shapes).
//   SS.Bangs.bangs(n, len)        loose bangs            SS.Bangs.fringe(low, tips, w)  cut straight across at y = low
//   SS.Bangs.swept('far'|'near')  swept from a parting, over one eye or clear of both
//   SS.Bangs.side(s, sx, sy, sz, x, y, z)  the hair beside the face, filling the ellipsoid it replaces
//   SS.Bangs.streak(straight)     dyed strands on top
(function (SS) {
  'use strict';
  const K = SS.hairKit; if (!K) return;
  const { geo, P } = K, PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), D = (x, y, z) => V(x, y, z).normalize();
  const rnd = (n) => { const v = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
  const on = (d, m) => V(d.x * 0.097 * m, 0.02 + d.y * 0.119 * m, d.z * 0.108 * m); // a point over the skull
  // a flat strand along points C, up to r wide to each side: full at the root, thinning to a soft tip
  const strand = (key, points, r, thick = 0.0042, tip = 0.5) => P(geo('bng' + key, () => {
    const C = points(), N = C.length - 1, M = 6, pos = [], uv = [], idx = [], T = V(), O = V(), B = V(), u0 = rnd(r * 9000 + C[N].x * 700 + C[N].y * 300);
    for (let i = 0; i <= N; i++) {
      const t = i / N, c = C[i], w = r * (t < tip ? 0.78 + 0.22 * Math.sin((t / tip) * PI / 2) : Math.pow(Math.max(0, Math.cos(((t - tip) / (1 - tip)) * PI / 2)), 0.8)), h = thick * Math.min(1, w / r + 0.12);
      T.subVectors(C[Math.min(N, i + 1)], C[Math.max(0, i - 1)]).normalize(); O.set(c.x / 0.0094, Math.max(-0.02, c.y - 0.02) / 0.0142, c.z / 0.0117).normalize(); B.crossVectors(T, O).normalize(); O.crossVectors(B, T).normalize();
      for (let j = 0; j <= M; j++) { const q = (j / M) * PI * 2, u = Math.cos(q) * w, v = Math.sin(q) * h - u * u * 4; pos.push(c.x + B.x * u + O.x * v, c.y + B.y * u + O.y * v, c.z + B.z * u + O.z * v); uv.push(u0 + (j / M) * 0.36, t * 0.9); }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = i * (M + 1) + j, q = p + M + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }));
  // over the scalp from direction a to b, m0 at the root, m1 at its fullest, m2 at the tip; bend: a curve to the side
  const lay = (a, b, m0, m1, m2, bend) => () => { const C = []; for (let i = 0; i <= 10; i++) { const t = i / 10, d = a.clone().lerp(b, t), s = Math.sin(t * PI); d.x += s * bend; C.push(on(d.normalize(), t < 0.5 ? m0 + (m1 - m0) * s : m2 + (m1 - m2) * s)); } return C; };
  // where a strand ends on the forehead: ph round the head (0 = the middle), y its height
  const end = (ph, y, m) => { const u = Math.max(-0.95, Math.min(0.95, (y - 0.02) / (0.119 * m))), q = Math.sqrt(1 - u * u); return V(Math.sin(ph) * q, u, Math.cos(ph) * q); };

  // broad strands underneath, thin ones over them, none quite the same length
  const rows = (key, w, low, uneven, arc) => {
    const p = []; [[Math.round(w * 13), 0.0165, 1.05, 1.145, 1.115, 0], [Math.round(w * 15), 0.0085, 1.07, 1.165, 1.135, 40]].forEach(([n, r, m0, m1, m2, s], k) => {
      for (let i = 0; i < n; i++) { const t = ((i + (k ? 0.5 : 0)) / (n - (k ? 0 : 1))) * 2 - 1, q = rnd(i + s + n), ph = t * w + (q - 0.5) * 0.07, y = low - arc * t * t + (rnd(i * 3 + s) - 0.4) * uneven; p.push(strand(`${key}${k}_${i}`, lay(D(t * 0.46 + 0.02, 1, 0.12), end(ph, y, m2), m0, m1, m2, (q - 0.5) * 0.1), r * (0.85 + q * 0.3), k ? 0.003 : 0.0042, k ? 0.4 : 0.55)); }
    }); return p;
  };
  const bangs = (n, len) => rows(`b${n}_${len}_`, 0.98, 0.09 - len, 0.016, 0.03);
  const fringe = (low, tips, w) => rows(`f${low}_${tips}_${w}_`, w + 0.2, low - 0.004, 0.005, 0.006);

  // swept from a parting on one side. Where each strand ends, from the parting to the far temple
  const SW = { far: [[0.6, 0.044], [0.3, 0.049], [0.04, 0.047], [-0.2, 0.038], [-0.42, 0.021], [-0.66, 0.0], [-0.94, -0.03], [-1.24, -0.052]], near: [[0.6, 0.044], [0.3, 0.05], [0.0, 0.052], [-0.26, 0.05], [-0.52, 0.042], [-0.8, 0.024], [-1.06, -0.006], [-1.32, -0.045]] };
  const sweep = (kind, i, r, lift, key) => { const S = SW[kind], n = S.length - 1, a = Math.min(n - 1, Math.floor(i)), f = i - a, ph = S[a][0] + (S[a + 1][0] - S[a][0]) * f, y = S[a][1] + (S[a + 1][1] - S[a][1]) * f, k = i / n; return strand(`s${kind}${key}`, lay(D(0.5 - k * 0.1, 1, 0.34 - k * 0.62), end(ph, y, 1.13), 1.07 + lift, 1.16 + lift, 1.125 + lift, 0.13), r, r > 0.012 ? 0.0044 : 0.003, 0.5); };
  const swept = (kind) => {
    const p = []; for (let i = 0; i < 12; i++) p.push(sweep(kind, (i / 11) * 7, 0.0195, (i % 2) * 0.007, 'a' + i)); for (let i = 0; i < 13; i++) p.push(sweep(kind, 0.3 + (i / 12) * 6.6, 0.0085 + rnd(i) * 0.003, 0.018 + rnd(i + 9) * 0.01, 'b' + i));
    for (let i = 0; i < 5; i++) p.push(strand(`s${kind}c${i}`, lay(D(0.44, 1, 0.24 - i * 0.12), end(0.7 + i * 0.19, 0.04 - i * 0.021 + (i % 2) * 0.008, 1.12), 1.06, 1.15 + (i % 2) * 0.008, 1.12, 0.1), 0.0175, 0.0042, 0.55)); // the short side of the parting
    return p;
  };

  // beside the face: strands that leave the crown, hang where the old lump hung and end at different heights
  const side = (s, sx, sy, sz, x, y, z) => {
    const p = [], n = Math.max(3, Math.round(sz / 0.0085)), key = [s, sx, sy, sz, x, y, z].join('_'); x = Math.abs(x);
    for (let k = 0; k < 2; k++) for (let i = 0; i < n - k; i++) {
      const t = n - k > 1 ? (i / (n - k - 1)) * 2 - 1 : 0, q = rnd(i * 7 + k * 31 + n), zo = z + t * sz * 0.78, out = x + sx * (k ? 0.62 : 0.4) * (1 - t * t * 0.35), bot = y - sy * (0.86 + q * 0.26) + Math.abs(t) * sy * 0.08, root = on(D(s * 0.72, 0.8, (zo / 0.108) * 0.75), 1.06), top = Math.min(0.06, y + sy * 0.7);
      p.push(strand(`d${key}_${k}_${i}`, () => new THREE.CatmullRomCurve3([root, V(s * Math.max(out - 0.004, 0.1), Math.max(top, bot + 0.05), zo), V(s * (out + 0.002), (Math.max(top, bot + 0.05) + bot) / 2, zo + (q - 0.5) * 0.006), V(s * (out - 0.008), bot, zo * 0.96 + (q - 0.5) * 0.014)]).getPoints(12), (k ? 0.0085 : 0.0135) * (0.85 + q * 0.3), k ? 0.0035 : 0.005, 0.55));
    }
    return p;
  };
  const streak = (straight) => straight ? K.mergeParts('bngStreakB', () => [-0.42, -0.3, -0.2].map((ph, i) => strand('kb' + i, lay(D(ph * 0.7, 1, 0.14), end(ph, 0.041 + i * 0.004, 1.15), 1.09, 1.182, 1.152, 0), i === 1 ? 0.0095 : 0.007, 0.003, 0.5))) : K.mergeParts('bngStreakS', () => [2.7, 3.2, 5.1].map((i, j) => sweep('far', i, j === 2 ? 0.007 : 0.0095, 0.032, 'k' + j)));
  // hat hair: what is worn over the crown presses the hair under it flat (one pressed copy of each hairstyle, kept)
  const HATS = new Set(['cap', 'beanie', 'helmet', 'balaclava', 'fedora', 'buckethat', 'strawhat', 'santa', 'ushanka', 'cowboy', 'tophat', 'witchhat', 'nvg', 'riot', 'hardhat', 'curlers', 'nightcap', 'nightcapblack', 'nightcapgray', 'nursecap', 'wardencap', 'beret', 'piperhat']), FLAT = new WeakMap(), KNIT = new WeakMap();
  const pressed = (g, knit) => { // (knit: a woollen hat lies on the sides of the head too, nothing comes through it)
    const kept = knit ? KNIT : FLAT; if (kept.has(g)) return kept.get(g); const c = g.clone(), p = c.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.097, y = (p.getY(i) - 0.02) / 0.119, z = p.getZ(i) / 0.108, n = Math.hypot(x, y, z); if (n < 1.03 || (y <= 0 && !knit)) continue; const st = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, rim = 0.02 + (0.3 * z) / n, w = knit ? st(rim, rim + 0.16, y / n) * (1 - st(1.7, 2, n) * st(0.45, 0.65, Math.abs(x) / n)) : st(0.22, 0.48, y / n) * (1 - st(1.2, 1.5, n) * st(0.45, 0.65, Math.abs(x) / n)), k = 1 + (((1.03 + (n - 1.03) * 0.12) / n) - 1) * w; p.setXYZ(i, x * k * 0.097, 0.02 + y * k * 0.119, z * k * 0.108); }
    kept.set(g, c); return c; // the old normals stay: the merged shape has no shared corners to smooth over
  };
  const hat = (head, id) => { if (HATS.has(id)) for (const c of head.children) if (c.isMesh && c.userData.hair) c.geometry = pressed(c.geometry, id === 'beanie'); };
  SS.Bangs = { bangs, fringe, swept, side, streak, hat };
})(window.SS);
