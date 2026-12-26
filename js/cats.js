// DEAD HOURS — Strays: eight cats who walk upright. Four girls, four boys: Bad Luck, Tortoiseshell, Bastet, Best in Show; Black Tie, Alley King, Blackout, 3 A.M.
// Ears that turn to whatever they heard, tails that never hold still (a chain of joints, each a little behind the one before it), claws, bells.
// Sewn with the tools of js/oneoffs.js (SS.OOK) and js/nightwear.js (SS.NWK). The weapon skins that go with them are in js/catskins.js.
(function (SS) {
  'use strict';
  const KIT = SS.OOK, NW = SS.NWK; if (!KIT || !NW) return;
  const { P, geo, merge, mat, std, metal, flat, put, grp, unit, ball, bead, disc, cyl, tor, hoop, wire, thin, rbox, front, halo, every, both, roll, specks, stain, C, SK, FAB, ADORN, rnd, clamp } = KIT;
  const { fur, fluffy, legs, boots, print, pom, necklace, silver, shape, two, sd } = NW;
  const PI = Math.PI, TAU = PI * 2, V3 = THREE.Vector3, lerp = (a, b, t) => a + (b - a) * t, gold = () => metal(0xd0a040, 0.26), L = [];
  const hair1 = () => geo('cthair', () => new THREE.ConeGeometry(1, 1, 4, 1, true).translate(0, 0.5, 0)), UP = new V3(0, 1, 0), Q = new THREE.Quaternion();
  const tuftAt = (x, y, z, dx, dy, dz, l, r = 0.0034) => { const e = new THREE.Euler().setFromQuaternion(Q.setFromUnitVectors(UP, new V3(dx, dy, dz).normalize())); return P(hair1(), x, y, z, e.x, e.y, e.z, r, l, r); };

  // ---------- the tail ----------
  // o: { n joints, len of one, r(t) thickness, fl how long the fur is, m(i) material, bend(i) how it curls, at: [x, y, z, rx], sway, speed, kink }
  const tail = (J, k, o) => {
    const n = o.n || 11, l = o.len || 0.058, S = [], at = o.at || [0, 0.035, -0.088, 1.2]; let p = grp(J.hips, at[0], at[1], at[2]);
    for (let i = 0; i < n; i++) {
      const g = grp(p, 0, i ? -l : 0, 0), r0 = o.r(i / n), r1 = o.r((i + 1) / n), fl = o.fl * (0.8 + 0.4 * Math.sin((i / n) * PI));
      const q = put(g, merge('ctt' + k + i, () => { const L2 = [P(new THREE.CylinderGeometry(r0, r1, l, 12, 1, true), 0, -l / 2, 0), P(ball(), 0, 0, 0, 0, 0, 0, r0), P(ball(), 0, -l, 0, 0, 0, 0, r1)], N = Math.round(26 + fl * 1900); for (let j = 0; j < N; j++) { const a = j * 2.39996 + i, t = (j + 0.5) / N, r = lerp(r0, r1, t) * 0.94; L2.push(tuftAt(Math.sin(a) * r, -t * l, Math.cos(a) * r, Math.sin(a) * (0.5 + 0.3 * sd(j)), -1, Math.cos(a) * (0.5 + 0.3 * sd(j + 7)), fl * (0.7 + 0.6 * sd(j + 3 + i)), 0.0026 + fl * 0.05)); } if (i === n - 1) for (let j = 0; j < 30; j++) { const a = j * 2.39996, w = 0.25 + 0.5 * (j / 30); L2.push(tuftAt(0, -l, 0, Math.sin(a) * w, -1, Math.cos(a) * w, r1 + fl * (0.9 + 0.5 * sd(j)), 0.003 + fl * 0.05)); } return L2; }), o.m(i, n));
      S.push(g); if (o.on) o.on(g, i, l, r0); p = g; q.castShadow = true;
    }
    const sd0 = o.side || 1, bend = o.bend || ((i) => (i < 2 ? 0.02 : 0.19)), sp = o.speed || 1.5, sw = o.sway || 0.13;
    every(S[0].children[0], (t) => { const f = t % 7.3, fk = f < 0.7 ? Math.sin(f / 0.7 * PI) * Math.sin(f * 26) * 0.3 : 0; for (let i = 0; i < n; i++) { const w = i / n; S[i].rotation.x = (i ? 0 : at[3]) + bend(i) + Math.sin(t * sp * 0.62 - i * 0.42) * 0.05 * w; S[i].rotation.z = (i ? (i < 5 ? 0.13 : -0.07) * sd0 : 0.62 * sd0) + Math.sin(t * sp - i * 0.5) * sw * (0.35 + w) + (i > n - 4 ? fk : 0) + (o.kink && i === o.kink ? 0.75 : 0); } });
    return S;
  };

  // ---------- the ears ----------
  const earG = (k, w, h, d, torn) => geo('cte' + k, () => { const g = new THREE.PlaneGeometry(1, 1, 14, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + 0.5; let hw = w * (1 - Math.pow(v, 1.45)) * (1 - 0.12 * v) + 0.0008, y = v * h; if (torn && u > 0.35 && v > 0.42 && v < 0.75) hw *= 0.52 + 0.4 * Math.abs(v - 0.585) / 0.165; p.setXYZ(i, u * hw, y - 0.006 * (1 - u * u) * (1 - v), -d * (1 - u * u) * (1 - v * 0.75) - v * v * 0.008); } g.computeVertexNormals(); return g; });
  // o: { c outside, i inside, w, h, x, y, lean, tuft colour, torn, c2 (the left one), rings }
  const ears = (J, k, o) => { const w = (o.w || 0.036) * 1.22, h = (o.h || 0.086) * 1.24, E = []; two((s) => {
    const e = grp(J.head, s * (o.x || 0.062), o.y || 0.113, o.z === undefined ? 0.004 : o.z, -0.06, s * 0.3, s * -(o.lean || 0.3)), c = s > 0 && o.c2 !== undefined ? o.c2 : o.c, mo = mat('ctear' + c, () => SS.std(c, null, 0.95, { plain: true, side: THREE.DoubleSide })), mi = mat('ctein' + o.i, () => SS.std(o.i, null, 0.8, { plain: true, side: THREE.DoubleSide }));
    const m = put(e, earG('o' + w + h + (o.torn && s > 0 ? 't' : ''), w, h, 0.02, o.torn && s > 0), mo); put(e, earG('i' + w + h + (o.torn && s > 0 ? 't' : ''), w * 0.76, h * 0.82, 0.016, o.torn && s > 0), mi, 0, 0.002, 0.0032);
    put(e, merge('ctef' + w + h, () => { const q = []; for (let i = 0; i < 46; i++) { const a = sd(i * 3) * 2 - 1, v = sd(i * 7 + 1) * 0.5; q.push(tuftAt(a * w * 0.86, v * h * 0.5, 0.0015 - 0.012 * (1 - a * a) * (1 - v), -a * 0.4, 1, 0.45 + 0.3 * sd(i), h * (0.24 + 0.2 * sd(i + 5)), 0.0021)); } for (let i = 0; i < 60; i++) { const a = i * 2.39996, r = 0.75 + 0.35 * sd(i); q.push(tuftAt(Math.sin(a) * w * 0.95 * r, -0.004, Math.cos(a) * 0.014 * r - 0.008, Math.sin(a) * 0.35, 1, Math.cos(a) * 0.3, h * (0.2 + 0.14 * sd(i + 2)), 0.003)); } return q; }), o.tuft !== undefined ? std(o.tuft, 0.95) : mo);
    if (o.rings && s > 0) for (let i = 0; i < o.rings; i++) put(e, tor(0.0062, 0.0011, 18, 6), o.ringM || gold(), w * (0.8 - i * 0.17), h * (0.24 + i * 0.2), 0.001, 0, 1.2, 0.3);
    E.push([e, s]); if (!E[1]) every(m, (t) => { for (const [q, d] of E) { const f = (t + (d > 0 ? 0 : 3.1)) % 6.7, tw = f < 0.42 ? Math.sin(f * 31) * (1 - f / 0.42) : 0; q.rotation.z = d * -((o.lean || 0.3) + tw * 0.17); q.rotation.y = d * (0.3 + 0.24 * Math.max(0, Math.sin(t * 0.7 + d * 1.6)) ** 6); } }); });
    return E; };


  // ---------- things around a neck, a wrist, a face ----------
  const choker = (J, m, k = 1) => put(J.chest, geo('ctchk', () => new THREE.CylinderGeometry(0.0492, 0.0508, 0.014, 28, 1, true)), m, 0, 0.13, 0, 0.08, 0, 0, k, 1, k); // (k: a man's neck is thicker)
  const bell = (p, x, y, z, k = 1, m = gold()) => { const g = grp(p, x, y, z), b = put(g, ball(), m, 0, -0.012 * k, 0, 0, 0, 0, 0.0118 * k); put(g, hoop(0.0119 * k, 0.0011 * k, 22, 5), m, 0, -0.012 * k, 0); put(g, rbox(0.014, 0.0022, 0.003, 0.001), std(0x0a0806, 0.8), 0, -0.0165 * k, 0.0105 * k, 0, 0, 0, k); put(g, tor(0.004 * k, 0.0011 * k, 12, 5), m, 0, 0.002 * k, 0); every(b, (t) => { g.rotation.z = Math.sin(t * 2.6) * 0.16; }); return g; };
  const whiskers = (J, c) => put(J.head, merge('ctwhi', () => [-1, 1].flatMap((s) => [0, 1, 2].map((i) => P(thin('ctw' + s + i, [[s * 0.041, -0.024 - i * 0.0062, 0.0985], [s * 0.074, -0.017 - i * 0.0085, 0.095], [s * 0.112, -0.018 - i * 0.013, 0.08]], 0.0009, 0.0003, 8, 4))))), std(c, 0.6));
  // ---------- slept in a hedge: four heads of hair nobody has combed (the tools of js/locks.js) ----------
  if (SS.Locks) { const S = SS.Locks.S, { V, dir, mane, bangs, bundle, crop, wisps, spike, band, gather, jit, from, CROWN } = SS.Locks.kit;
    // tufts that stand up all over the top: n of them, len long, up how steeply
    const tufts = (H, n, len, up, o = {}) => crop(H, n, { r: o.r || 0.0115, seg: 7, low: o.low || 0.4, tip: 0.28, fray: 0.4, flow: (d, a, q) => jit(from(CROWN)(d).add(V(0, -0.2, 0)), q, 1.7), len: (d, a, q) => len * (0.7 + q * 0.7), lift: (d, a, q) => up + q * 0.5, sag: o.sag || 0.3, lie: 0.85, skip: (d) => d.z > 0.72 });
    const ends = (H, n, y, o = {}) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.7 + PI, q = sd(i * 3 + n), x = Math.sin(a), z = Math.cos(a); spike(H, dir(x, -0.12 - q * 0.2, z), V(x * 0.55, -1 + q * 0.25, z * 0.55), y * (0.7 + q * 0.6), 0.0115, { n: 4, bend: V(x * 0.02, 0.012 + q * 0.02, z * 0.02) }); } }; // the layers that stick out below them
    S.alleyshag = (H) => { H.scalp({ vol: 1.08 }); mane(H, { n: 27, layers: 3, len: (A, l, q) => (Math.abs(A) > 1.9 ? 0.46 : 0.37) * [1, 0.68, 0.34][l], step: 0, uneven: 0.6, vol: 0.12, flare: 0.05, tip: 0.24, fray: 0.5, wave: 0.014, turn: -0.03, drift: 0.09, over: 1.2 }); tufts(H, 130, 0.1, 0.8); ends(H, 13, 0.12); bangs(H, 'choppy', { low: 0.03, vol: 0.075 }); wisps(H, 16, { len: 0.1 }); };
    S.nestmane = (H) => { H.scalp({ vol: 1.1 }); mane(H, { n: 29, layers: 3, len: (A, l, q) => (Math.abs(A) > 1.7 ? 0.42 : 0.36) * [1, 0.74, 0.44][l], step: 0, uneven: 0.42, vol: 0.17, flare: 0.075, belly: 0.03, tip: 0.3, fray: 0.45, wave: 0.03, freq: 14, drift: 0.11, over: 1.25, r: 1.05, part: 0.16 }); tufts(H, 120, 0.115, 0.65, { sag: 0.55, r: 0.013 }); bangs(H, 'far', { vol: 0.085 }); wisps(H, 20, { len: 0.12 }); };
    S.tombbob = (H) => { H.scalp({ vol: 1.09 }); mane(H, { n: 30, layers: 3, len: (A, l, q) => 0.3 * [1, 0.76, 0.46][l], step: 0, uneven: 0.38, vol: 0.13, flare: 0.085, tip: 0.42, fray: 0.5, wave: 0.012, freq: 26, drift: 0.05, over: 1.2 }); tufts(H, 90, 0.075, 0.6, { r: 0.0095 }); ends(H, 9, 0.09); bangs(H, 'choppy', { low: 0.036, vol: 0.065, w: 1.04 }); wisps(H, 14, { len: 0.085 }); };
    S.bedtails = (H) => { H.scalp({ vol: 1.06 }); two((s) => { gather(H, dir(s * 0.8, -0.18, -0.4), { vol: 0.07, n: 30, only: (A) => A * s >= -0.03 || Math.abs(A) > 3.12 }); for (const [k, w, l] of [[0, 1, 1], [1, 0.8, 0.8]]) bundle(H, [V(s * 0.094, -0.03, -0.05), V(s * (0.15 + k * 0.03), -0.04 + k * 0.03, -0.045), V(s * (0.19 + k * 0.05), -0.13 * l, -0.02 + k * 0.02), V(s * (0.17 + k * 0.06), -0.25 * l, 0.02), V(s * (0.2 + k * 0.06), -0.37 * l, 0.03 + k * 0.02)], { n: 17, R: 0.05 * w, wave: 0.024, freq: 13, uneven: 0.5, ph: s + k * 2, tip: 0.3 }); band(H, V(s * 0.104, -0.031, -0.05), V(s, -0.1, -0.1), 0.02); }); tufts(H, 95, 0.085, 0.75); bangs(H, 'choppy', { low: 0.03, vol: 0.07 }); mane(H, { n: 9, layers: 2, a0: 1.02, len: (A, l, q) => 0.2 + q * 0.1, vol: 0.07, uneven: 0.5, wave: 0.014, tip: 0.2, fray: 0.5, r: 0.55, skip: (A) => Math.abs(A) > 1.5 }); wisps(H, 18, { len: 0.1 }); };
  }
  const E = (o) => { o.cats = true; o.price = o.price || 1400; o.adorn = o.adorn || [o.id]; L.push(o); };

  // ---------- one small thing sewn on each shirt, and nothing else ----------
  // a, b: where it sits on the print (512 across, 26 cm of shirt); draw(x, f) round 0, 0, about 45 across; on(t): when the second picture shows
  const badge = (J, k, a, b, col, draw, on) => print(J, 'ctb' + k, 0.268, 0.265, (x, f) => { x.save(); x.translate(a, b); x.scale(1.3, 1.3); x.fillStyle = x.strokeStyle = col; x.lineWidth = 6; x.lineCap = x.lineJoin = 'round'; draw(x, f); x.restore(); x.save(); x.globalCompositeOperation = 'source-atop'; x.strokeStyle = 'rgba(0,0,0,0.28)'; x.lineWidth = 1.4; for (let i = -90; i < 90; i += 4) { x.beginPath(); x.moveTo(a + i - 24, b + 70); x.lineTo(a + i + 24, b - 70); x.stroke(); } x.restore(); }, on || (() => false)); // (the thread runs across it)
  const oval = (x, a, b, r, q, z = 0) => { x.beginPath(); x.ellipse(a, b, r, q, z, 0, 7); x.fill(); };

  // ==================== the girls ====================
  // BAD LUCK: she crossed the road and the road has not been the same since
  FAB.tale_cttee = (x, s) => { specks(x, s, 160, '110,100,120', 0.05, 2); roll(x); }; C.tale_cttee = { weave: 'cotton', fit: 'tee', cuff: 'hem', nk: 'snug', sew(t) { t.crew({ wide: 0.005, low: 0.003 }); } }; // plain, short in the arm: the ears and the tail are enough
  E({ id: 'ctluck', name: 'Bad Luck', low: 0.1, body: 'f', top: [0x0a090c, 'tale_cttee'], legs: [0x08070a, 'plain'], skirt: 0x0a090c, skirtLen: 0.26, skirtPat: 'pleats', shoes: 0x0a090b, skin: 0xe8d2c8, hair: [0x060508, 'alleyshag'], hair2: 0x4a0610, hairMix: 'under', sleeves: 'short', eyes: 0xa8c838, lips: 0x4a0e18, accent: 0x9a0e1e, adorn: ['ctluck', 'eyeliner'] });
  ADORN.ctluck = (J) => {
    const A = fur(0x0e0c10, 0x020102), B = fur(0x4a0812, 0x080102), rd = std(0x780c18, 0.5);
    ears(J, 'lk', { c: 0x0a090c, i: 0x3a0c14, tuft: 0x17151a, rings: 2, ringM: silver() }); legs(J, A, B, A);
    tail(J, 'lk', { r: (t) => 0.0175 - 0.004 * t, fl: 0.012, len: 0.062, m: (i, n) => (i > n - 3 ? B : A), on: (g, i) => { if (i !== 7) return; put(g, merge('ctbow', () => [-1, 1].flatMap((q) => [P(ball(), q * 0.026, 0.002, 0, 0, 0, q * 0.3, 0.025, 0.016, 0.008), P(thin('ctbt' + q, [[0, 0, 0], [q * 0.014, -0.026, 0.006], [q * 0.02, -0.058, 0.002]], 0.004, 0.006, 8, 5))]).concat([P(ball(), 0, 0, 0.003, 0, 0, 0, 0.009)])), rd, 0, -0.01, 0.021); bell(g, 0, -0.018, 0.03, 0.8); } });
    boots(J, 'ctl', { c: 0x0a090b, h: 0.12, laces: 0x780c18, deep: 0.05, sole: 0x060507, tread: 0x1c1a20, rough: 0.35 }); choker(J, rd); bell(J.chest, 0, 0.123, 0.056, 1.15);
    badge(J, 'lk', 362, 122, '#a01426', (x) => { x.font = '900 62px Georgia, serif'; x.textAlign = 'center'; x.fillText('13', 0, 22); x.lineWidth = 5; x.beginPath(); x.moveTo(-36, 36); x.lineTo(36, 32); x.stroke(); }); // of course
  };

  // TORTOISESHELL: somebody set fire to a black cat. It did not mind
  E({ id: 'ctcali', name: 'Tortoiseshell', low: 0.05, body: 'f', top: [0x1b0803, 'tale_cttee'], legs: [0x0e0d10, 'ripped'], shoes: 0x0c0a0b, skin: 0xe2bea4, hair: [0x070508, 'nestmane'], hair2: 0x3c1204, hairMix: 'split', sleeves: 'short', eyes: 0xc87818, lips: 0x5a1c18, accent: 0x8a3c10 });
  ADORN.ctcali = (J) => {
    const O = fur(0x3a1304, 0x0a0200), K = fur(0x0e0c0e, 0x020102), W = fur(0x1c0b05, 0x040100), T = [K, O, O, K, W, W, O, K, K, O, K];
    ears(J, 'ca', { c: 0x361104, c2: 0x0a080a, i: 0x4a2018, tuft: 0x1a1214, w: 0.038, h: 0.084 }); tail(J, 'ca', { r: (t) => 0.02 + 0.016 * Math.sin(t * PI * 0.9), fl: 0.03, m: (i) => T[i], sway: 0.17, speed: 2.1 }); whiskers(J, 0x2a2224);
    legs(J, K, O, K); boots(J, 'ctc', { c: 0x0e0c0d, h: 0.09, laces: 0x6a2a0c, deep: 0.05, sole: 0x080607, tread: 0x3a1608, rough: 0.6 });
    necklace(J, 'ctfish', 0.052, -0.09, 0.13, 0.0016, silver()); const f = grp(J.chest, 0, -0.098, 0.134); const b = put(f, merge('ctfishb', () => [P(rbox(0.05, 0.0034, 0.0034, 0.001)), P(ball(), -0.03, 0, 0, 0, 0, 0, 0.012, 0.0095, 0.004)].concat([0, 1, 2, 3].map((i) => P(rbox(0.0024, 0.022 - i * 0.0036, 0.003, 0.001), -0.011 + i * 0.0095, 0, 0, 0, 0, 0.18)), [-1, 1].map((s) => P(rbox(0.014, 0.003, 0.003, 0.001), 0.029, s * 0.0045, 0, 0, 0, s * 0.75)))), std(0xece4d0, 0.5)); put(f, bead(), std(0x120e0c, 0.5), -0.033, 0.0024, 0.0038, 0, 0, 0, 0.0024); every(b, (t) => { f.rotation.z = Math.sin(t * 2) * 0.13; }); // lunch, some time ago
    badge(J, 'ca', 372, 420, '#c0602a', (x) => { x.rotate(0.35); oval(x, 0, 12, 21, 17); for (const [a, b, z] of [[-27, -6, -0.5], [-10, -23, -0.15], [10, -23, 0.15], [27, -6, 0.5]]) oval(x, a, b, 7.5, 11, z); }); // one paw, down by the hem
  };

  // BASTET: they used to build temples. She has not forgotten
  E({ id: 'ctbast', name: 'Bastet', price: 1700, body: 'f', top: [0x0d0b08, 'tale_cttee'], legs: [0xa8743c, 'plain'], skirt: 0x09080b, skirtLen: 0.56, skirtPat: 'pleats', shoes: 0x3a2a10, skin: 0x9a663c, hair: [0x060507, 'tombbob'], sleeves: 'short', eyes: 0xd8a020, lips: 0x2e0a0c, accent: 0x9a7428, adorn: ['ctbast', 'eyeliner'] });
  ADORN.ctbast = (J) => {
    const G = metal(0x5a4214, 0.36), lap = std(0x050a20, 0.18), car = std(0x2c0404, 0.2), tq = std(0x051a18, 0.2), A = fur(0x0a090c, 0x020102);
    ears(J, 'ba', { c: 0x08070a, i: 0x24140c, w: 0.034, h: 0.112, lean: 0.17, y: 0.114, rings: 3, tuft: 0x121014 }); tail(J, 'ba', { r: (t) => 0.0135 - 0.0035 * t, fl: 0.005, n: 12, len: 0.06, speed: 1.0, m: () => A, on: (g, i, l, r) => { if (i % 3 === 1) for (let k = 0; k < 2; k++) put(g, hoop(r + 0.003, 0.0032, 20, 6), G, 0, -0.012 - k * 0.012, 0); } });
    put(J.chest, merge('ctbchk', () => [0, 1, 2].map((i) => P(hoop(0.0502 + (2 - i) * 0.0012, 0.0036, 34, 7), 0, 0.12 + i * 0.0105, 0, 0.08))), G); put(J.chest, ball(), car, 0, 0.115, 0.057, 0, 0, 0, 0.008, 0.0105, 0.005);
    both(J, 'el', (j) => { put(j, cyl(0.0425, 0.0375, 0.07, 22, true), G, 0, -0.17, 0); for (const y of [-0.137, -0.17, -0.203]) put(j, hoop(0.042 + (y + 0.137) * 0.07, 0.0034, 26, 6), y === -0.17 ? lap : G, 0, y, 0); });
    // the circlet, and an eye that opens on it
    put(J.head, geo('ctcirc', () => new THREE.TorusGeometry(0.1165, 0.0046, 8, 44).rotateX(PI / 2).scale(0.96, 1, 1.05)), G, 0, 0.074, 0, 0.12); const e = grp(J.head, 0, 0.069, 0.125, -0.15); put(e, ball(), G, 0, 0, 0, 0, 0, 0, 0.017, 0.0125, 0.005); const w = put(e, ball(), flat(0xffd050), 0, 0, 0.0035, 0, 0, 0, 0.012, 0.0085, 0.003), pu = put(e, ball(), std(0x080604, 0.4), 0, 0, 0.0056, 0, 0, 0, 0.0024, 0.008, 0.002); every(w, (t) => { const k = t % 4.6 > 4.35 ? 0.08 : 1; w.scale.y = 0.0085 * k; pu.scale.y = 0.0078 * k; pu.position.x = Math.sin(t * 0.8) * 0.0042; });
    put(J.hips, geo('ctsash', () => new THREE.CylinderGeometry(0.142, 0.152, 0.03, 34, 1, true).scale(1, 1, 0.76)), G, 0, 0.045, 0); put(J.hips, rbox(0.05, 0.26, 0.006, 0.004), lap, 0, -0.09, 0.128, -0.16); put(J.hips, merge('ctsashl', () => [0, 1, 2, 3, 4].map((i) => P(rbox(0.05, 0.006, 0.008, 0.002), 0, -i * 0.052, 0))), G, 0, 0.012, 0.114, -0.16);
    badge(J, 'ba', 256, 128, '#b08a34', (x, f) => { x.beginPath(); x.moveTo(-40, 0); if (f) x.quadraticCurveTo(0, 14, 40, 0); else { x.quadraticCurveTo(0, -32, 40, 0); x.quadraticCurveTo(0, 26, -40, 0); } x.stroke(); if (!f) oval(x, 0, -3, 5, 13); x.beginPath(); x.moveTo(12, 16); x.lineTo(16, 36); x.moveTo(-8, 16); x.quadraticCurveTo(-14, 42, -34, 34); x.stroke(); }, (t) => t % 5.3 > 5.1); // it blinks
  };

  // BEST IN SHOW: brushed for four hours, bit the judge
  E({ id: 'ctshow', name: 'Best in Show', price: 1500, low: 0.1, body: 'f', top: [0x130d16, 'tale_cttee'], legs: [0x0b080d, 'plain'], skirt: 0x160e18, skirtLen: 0.27, skirtPat: 'pleats', shoes: 0x0c090d, skin: 0xeedace, hair: [0x0a080c, 'bedtails'], hair2: 0x565060, hairMix: 'tips', sleeves: 'short', eyes: 0x5a94c8, lips: 0x4a1420, accent: 0x7a0c1c, adorn: ['ctshow', 'eyeliner'] });
  ADORN.ctshow = (J) => {
    const W = fur(0x2a2630, 0x050406), D = fur(0x0c0a0e, 0x020102), M = fur(0x1a171e, 0x030304), pearl = std(0x1a161c, 0.08), G = metal(0x7a5a1c, 0.34);
    ears(J, 'sh', { c: 0x0d0b10, i: 0x4a2c34, tuft: 0x3a3642, w: 0.039, h: 0.088 }); tail(J, 'sh', { r: (t) => 0.021 + 0.019 * Math.sin(t * PI * 0.86), fl: 0.042, m: (i, n) => (i < 6 ? W : i < 8 ? M : D), sway: 0.1, speed: 1.1 }); legs(J, W, D, D);
    boots(J, 'cts', { c: 0x0c090d, h: 0.12, laces: 0x5a0a16, deep: 0.045, sole: 0x070508, tread: 0x241c28, rough: 0.4 }); put(J.chest, merge('ctprl', () => [...Array(26)].map((_, i) => { const a = i / 26 * TAU; return P(ball(), Math.sin(a) * 0.053, 0.136 - Math.cos(a) * 0.004, Math.cos(a) * 0.053, 0, 0, 0, 0.0056); })), pearl);
    // the rosette, pinned in her hair: first place, whatever the others say
    const r = grp(J.head, 0.118, 0.062, 0.068, -0.1, 0.85, -0.12); r.scale.setScalar(0.92); put(r, geo('ctros', () => { const g = new THREE.CircleGeometry(0.031, 90, 0, TAU), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = Math.cos(a * 15); p.setZ(i, k * 0.0045); } g.computeVertexNormals(); return g; }), mat('ctrosm', () => SS.std(0x5a0813, null, 0.45, { plain: true, side: THREE.DoubleSide })), 0, 0, 0.002); put(r, cyl(0.0185, 0.0185, 0.004, 30), G, 0, 0, 0.0065, PI / 2);
    put(r, disc(), mat('ctros1', () => new THREE.MeshBasicMaterial({ map: SS.tex(64, 64, (x) => { x.fillStyle = '#b8a888'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#5a0813'; x.textAlign = 'center'; x.font = '900 46px Georgia, serif'; x.fillText('1', 32, 48); }) })), 0, 0, 0.0088, 0, 0, 0, 0.0155); const S = [-1, 1].map((s) => { const g = grp(r, s * 0.007, -0.02, 0, 0, 0, s * 0.14); put(g, geo('ctstr', () => { const s2 = new THREE.Shape(); s2.moveTo(-0.0085, 0); s2.lineTo(0.0085, 0); s2.lineTo(0.0085, -0.072); s2.lineTo(0, -0.062); s2.lineTo(-0.0085, -0.072); return new THREE.ShapeGeometry(s2); }), mat('ctrosm', () => null)); return [g, s]; }); every(S[0][0].children[0], (t) => S.forEach(([g, s]) => { g.rotation.z = s * 0.14 + Math.sin(t * 1.8 + s) * 0.06; }));
    put(J.head, merge('cttiara', () => { const q = [P(geo('cttb', () => new THREE.TorusGeometry(0.108, 0.0022, 6, 30, PI * 0.72).rotateZ(PI * 0.14).rotateX(-0.2)), 0, 0.034, 0.03)]; for (let i = -3; i <= 3; i++) { const a = i * 0.21; q.push(P(ball(), Math.sin(a) * 0.108, 0.036 + Math.cos(a) * 0.106 + 0.007 * (3 - Math.abs(i)) * 0.7, 0.012, 0, 0, 0, 0.0036, 0.0045 + 0.0024 * (3 - Math.abs(i)), 0.0036)); } return q; }), mat('ctdia', () => SS.std(0x6a6470, null, 0.08, { plain: true, metalness: 0.9 })));
    badge(J, 'sh', 362, 124, '#a8a0b4', (x) => { two((q) => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(q * 14, -30, q * 44, -28, q * 38, 0); x.bezierCurveTo(q * 42, 20, q * 16, 16, 0, 0); x.stroke(); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(q * 8, 20, q * 22, 38); x.stroke(); }); oval(x, 0, 0, 7, 7); });
  };

  // ==================== the boys ====================
  // BLACK TIE: he comes with the suit on
  E({ id: 'cttie', name: 'Black Tie', price: 1600, body: 'm', top: [0x160305, 'tale_cttee'], legs: [0x08070a, 'plain'], shoes: 0x070608, skin: 0xe8cfbe, hair: [0x070608, 'pompadour'], hair2: 0x35323a, hairMix: 'skunk', sleeves: 'short', eyes: 0x7ab83a, accent: 0x8a8690 });
  ADORN.cttie = (J) => {
    const K = fur(0x0c0a0e, 0x020102), W = fur(0x46424c, 0x08080a), G = metal(0x7a5a1c, 0.34);
    ears(J, 'ti', { c: 0x09080b, i: 0x3e2428, tuft: 0x4a4650, x: 0.079, y: 0.094, lean: 0.5, z: -0.012 }); tail(J, 'ti', { r: (t) => 0.0185 - 0.003 * t, fl: 0.012, len: 0.064, m: (i, n) => (i > n - 4 ? W : K), speed: 1.2 }); whiskers(J, 0x2c2a30);
    // a monocle on a chain
    const mo = grp(J.head, 0.037, 0.021, 0.113, 0, 0.18, 0); put(mo, tor(0.0225, 0.0021, 30, 7), G); put(mo, disc(), mat('ctglass', () => new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.16, depthWrite: false })), 0, 0, 0, 0, 0, 0, 0.0215); put(J.head, wire('ctmch', [[0.058, 0.012, 0.106], [0.074, -0.05, 0.08], [0.066, -0.11, 0.075], [0.075, -0.15, 0.085]], 0.0011, 24, 5), G);
    put(J.chest, merge('cttbow', () => [-1, 1].flatMap((q) => [P(ball(), q * 0.021, 0, 0, 0, 0, q * 0.12, 0.02, 0.0135, 0.0065)]).concat([P(rbox(0.012, 0.014, 0.012, 0.004))])), std(0x060507, 0.35), 0, 0.126, 0.063, 0.06); choker(J, std(0x060507, 0.5), 1.16); // the tie. He was told it was formal
    badge(J, 'ti', 362, 128, '#b4aeb0', (x) => { oval(x, 0, 6, 25, 15); oval(x, 20, 2, 14, 11, 0.3); oval(x, 14, -12, 8.5, 9); x.lineWidth = 4; x.beginPath(); x.moveTo(-24, 10); x.bezierCurveTo(-46, 14, -38, -14, -54, -12); x.stroke(); x.fillStyle = '#100406'; oval(x, 25, 0, 2.6, 2.6); }); // the one he let go
  };

  // ALLEY KING: one and a half ears, one kingdom, eleven bins
  E({ id: 'ctking', name: 'Alley King', price: 1400, body: 'm', top: [0x14100c, 'tale_cttee'], legs: [0x0f0f12, 'ripped'], shoes: 0x100d0b, skin: 0xceaa8e, hair: [0x120e0b, 'wolfcut'], hair2: 0x2e241a, hairMix: 'under', sleeves: 'short', eyes: 0xd89a28, accent: 0xd0a040 });
  ADORN.ctking = (J) => {
    const A = fur(0x241d17, 0x050403), B = fur(0x0d0b0a, 0x020101), tin = metal(0x6e5a34, 0.4), ban = std(0x6a6050, 0.95), bl = std(0x3a0606, 0.5);
    ears(J, 'ki', { c: 0x17120e, i: 0x4a2a24, tuft: 0x2a221b, torn: true, w: 0.04, h: 0.078 }); tail(J, 'ki', { r: () => 0.0195, fl: 0.017, kink: 7, m: (i) => (i % 2 ? B : A), speed: 2.3, sway: 0.15 });
    // the crown: a sardine tin, cut and bent; there is still a sardine
    const c = grp(J.head, 0.012, 0.146, 0.0, -0.1, 0.2, -0.13); put(c, geo('cttin', () => { const g = new THREE.CylinderGeometry(0.062, 0.057, 0.05, 40, 4, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { const a = Math.atan2(p.getX(i), p.getZ(i)), z = Math.abs(((a / TAU * 7 + 70) % 1) - 0.5) * 2; p.setY(i, p.getY(i) * (0.35 + z * 1.5)); } g.computeVertexNormals(); return g; }), mat('cttinm', () => SS.std(0x6a5428, null, 0.34, { plain: true, metalness: 0.8, side: THREE.DoubleSide }))); put(c, hoop(0.0585, 0.0036, 34, 6), tin, 0, -0.024, 0);
    const f = grp(c, 0.0, 0.045, -0.01, 0, 0.4, 0.2), sv = metal(0x9ab0bc, 0.3), b = put(f, merge('ctsard', () => [P(ball(), 0, 0, 0, 0, 0, 0, 0.0095, 0.03, 0.006), P(shape('cttailf', [[0, 0], [-0.013, -0.018], [0, -0.012], [0.013, -0.018]], 0.002), 0, -0.027, 0)]), sv); put(f, bead(), std(0x0a0a0a, 0.2), 0.003, 0.02, 0.0052, 0, 0, 0, 0.0022); every(b, (t) => { f.rotation.z = 0.2 + (t % 5 > 4.4 ? Math.sin(t * 40) * 0.22 : 0); });
    put(J.head, merge('ctplas', () => [P(rbox(0.036, 0.0125, 0.0022, 0.004), 0, 0, 0, 0, 0, 0.5), P(rbox(0.036, 0.0125, 0.0024, 0.004), 0, 0, 0.0005, 0, 0, -0.6)]), std(0xc89a78, 0.8), -0.052, -0.018, 0.0965, -0.05, -0.55, 0, 0.8); put(J.head, wire('ctscar', [[0.05, 0.062, 0.1005], [0.043, 0.04, 0.1095], [0.043, 0.0, 0.1045], [0.047, -0.016, 0.0995]], 0.0014, 16, 5), std(0xb06a60, 0.6)); // the other one looks worse
    both(J, 'el', (j, s) => { put(j, merge('ctband' + s, () => [...Array(6)].map((_, i) => P(hoop(0.0365 - i * 0.0012, 0.0062, 22, 6), 0, -0.13 - i * 0.0118, 0, 0.14 * (i % 2 ? 1 : -1)))), ban); if (s > 0) put(j, ball(), bl, 0.0235, -0.155, 0.0235, 0, 0, 0, 0.012, 0.016, 0.012); }); boots(J, 'ctk', { c: 0x110e0c, h: 0.11, laces: 0x5a4826, deep: 0.04, sole: 0x080706, tread: 0x241d18, rough: 0.8 });
    put(J.chest, merge('ctdog', () => [...Array(24)].map((_, i) => { const a = i / 24 * TAU; return P(tor(0.0066, 0.0018, 12, 5), Math.sin(a) * 0.0625, 0.12 - Math.max(0, Math.cos(a)) * 0.022, Math.cos(a) * 0.066 + 0.004, 0, a + (i % 2 ? PI / 2 : 0), 0); })), silver()); put(J.chest, cyl(0.0135, 0.0135, 0.003, 24), tin, 0, 0.083, 0.0765, PI / 2 - 0.2); // a dog's tag. Do not ask
    badge(J, 'ki', 256, 128, '#a8863c', (x) => { x.beginPath(); x.moveTo(-34, 22); x.lineTo(-38, -16); x.lineTo(-17, 4); x.lineTo(0, -26); x.lineTo(17, 4); x.lineTo(38, -16); x.lineTo(34, 22); x.closePath(); x.stroke(); });
  };

  // BLACKOUT: a black leopard. The spots are there; by the time you can see them it is too late to be useful
  E({ id: 'ctsnow', name: 'Blackout', price: 1650, body: 'm', top: [0x0d1117, 'tale_cttee'], legs: [0x0c0d11, 'cargo'], shoes: 0x0f1014, skin: 0xe4ccbe, hair: [0x08080b, 'bedhead'], hair2: 0x4a4e5a, hairMix: 'tips', sleeves: 'short', eyes: 0x8ac0d8, accent: 0x9ac8e0 });
  ADORN.ctsnow = (J) => {
    const W = fur(0x121217, 0x020203), G = fur(0x2c2d36, 0x050507); ears(J, 'sn', { c: 0x0c0c10, i: 0x2a2026, tuft: 0x2a2b33, w: 0.042, h: 0.07, lean: 0.42, x: 0.066 });
    tail(J, 'sn', { n: 12, len: 0.062, r: (t) => 0.026 + 0.02 * Math.sin(Math.min(1, t * 1.15) * PI * 0.62), fl: 0.04, m: (i, n) => (i % 3 === 2 || i === n - 1 ? G : W), speed: 0.95, sway: 0.1 }); choker(J, std(0x08080a, 0.5), 1.16); put(J.chest, geo('cttth', () => new THREE.ConeGeometry(0.0055, 0.032, 8).rotateX(PI)), std(0x9a8e74, 0.4), 0, 0.108, 0.063, 0.06); boots(J, 'ctn', { c: 0x0f1014, h: 0.13, laces: 0x3a4450, deep: 0.05, sole: 0x070709, tread: 0x2a4250, rough: 0.6 }); legs(J, W, G, null, -0.27);
    const h = [0, 1, 2].map(() => halo(J.head, 0xd8ecff, 0.2, 0, -0.06, 0.13, 0.05)).filter(Boolean); if (h[0]) every(h[0], (t) => h.forEach((q, i) => { const k = (t * 0.42 + i * 0.09) % 1, a = k < 0.5 ? k * 2 : 1; q.position.set(Math.sin(i * 2 + t * 0.4) * 0.012, -0.058 + a * 0.03, 0.12 + a * 0.12); const s = k < 0.5 ? 0.03 + a * 0.11 : 0.0001; q.scale.set(s, s, 1); })); // his breath
    badge(J, 'sn', 148, 330, '#86aec2', (x) => { for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(i * 19 + 13, -44 + Math.abs(i) * 9); x.quadraticCurveTo(i * 19 + 8, 4, i * 19 - 12, 44 - Math.abs(i) * 9); x.quadraticCurveTo(i * 19 - 2, 2, i * 19 + 13, -44 + Math.abs(i) * 9); x.fill(); } }); // three claws, on the ribs
  };

  // 3 A.M.: something is running up and down the stairs. It is him
  E({ id: 'ctthree', name: '3 A.M.', price: 1600, body: 'm', top: [0x0b0a0e, 'tale_cttee'], legs: [0x0b0a0e, 'cargo'], shoes: 0x08070a, skin: 0x0d0c12, hair: [0x0a090d, 'bald'], sleeves: 'short', eyes: 0xb8ff3a, accent: 0xb8ff3a });
  ADORN.ctthree = (J) => {
    const K = fur(0x0e0c13, 0x020103), eye = flat(0xc8ff40), pu = std(0x020203, 0.6), sk = mat('ctvoid', () => SS.std(0x0d0c12, null, 0.85, { plain: true })); for (const c of J.head.children) if (c.isMesh && !c.userData.hair) c.visible = false;
    put(J.head, geo('ctvhead', () => { const g = new THREE.SphereGeometry(1, 34, 26), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), m = z > 0 ? Math.exp(-((x / 0.4) ** 2) - (((y + 0.42) / 0.26) ** 2)) : 0; p.setXYZ(i, x * 0.1 * (1 - (y < 0 ? 0.24 * y * y : 0)), 0.018 + y * 0.117, z * 0.106 + m * 0.022); } g.computeVertexNormals(); return g; }), sk); put(J.head, ball(), std(0x2a2028, 0.4), 0, -0.026, 0.1265, 0, 0, 0, 0.0062, 0.0045, 0.004);
    ears(J, 'th', { c: 0x0c0b10, i: 0x3a2454, tuft: 0x17141e, h: 0.112, w: 0.042 }); put(J.head, merge('ctvfur', () => { const q = []; for (let i = 0; i < 520; i++) { const v = 1 - 2 * (i + 0.5) / 520, a = i * 2.39996, r = Math.sqrt(1 - v * v), x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 0.5 && v < 0.62) continue; const k = Math.abs(x) > 0.75 && v < 0 ? 1.5 : 1; q.push(tuftAt(x * 0.096 * (1 - (v < 0 ? 0.24 * v * v : 0)), 0.018 + v * 0.113, z * 0.102, x * 1.1, v * 0.4 - 0.75, z * 0.8 - 0.35, 0.03 * k * (0.7 + 0.6 * sd(i)), 0.0052)); } return q; }), K); const E2 = []; two((s) => { const e = grp(J.head, s * 0.041, 0.026, 0.0915, -0.04, s * 0.42, s * 0.2); put(e, ball(), eye, 0, 0, 0, 0, 0, 0, 0.0235, 0.0185, 0.0085); put(e, ball(), pu, 0, 0, 0.0065, 0, 0, 0, 0.0052, 0.0165, 0.0035); E2.push(e); }); every(E2[0].children[0], (t) => { const b = t % 4.1, k = b > 3.9 || (b > 3.62 && b < 3.74) ? 0.07 : 1, w = 0.0045 + 0.0085 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.55), 3); for (const e of E2) { e.scale.y = k; e.children[1].scale.x = w; e.children[1].position.x = Math.sin(t * 0.8) * 0.004; } });
    const h = halo(J.head, 0xa8ff30, 0.22, 0, 0.026, 0.12, 0.2, 0.11); const gr = put(J.head, merge('ctgrin', () => { const q = []; for (let i = -6; i <= 6; i++) { const a = i / 6; q.push(P(geo('cttth2', () => new THREE.ConeGeometry(0.0042, 0.0125, 4).rotateX(PI)), a * 0.043, -0.0525 + a * a * 0.018, 0.1075 - a * a * 0.028, -0.15, a * 0.7, 0)); } return q; }), flat(0xf2ffe0)); every(gr, (t) => { const k = t % 9 > 6.6 ? 1 : 0; gr.scale.y += ((k ? 1 : 0.001) - gr.scale.y) * 0.2; gr.position.y = (1 - gr.scale.y) * -0.05; }); // now and then he smiles
    const st = flat(0xc8a0ff), S = tail(J, 'th', { n: 13, len: 0.062, r: (t) => 0.02 - 0.004 * t, fl: 0.02, speed: 2.6, sway: 0.18, m: () => K, on: (g, i, l, r) => { for (let k = 0; k < 2; k++) { const a = sd(i * 5 + k) * TAU; put(g, bead(), st, Math.sin(a) * (r + 0.009), -l * sd(i + k * 3), Math.cos(a) * (r + 0.009), 0, 0, 0, 0.0022 + 0.0016 * sd(i * 3 + k)); } } }); // the night is still on it
    put(J.chest, cyl(0.052, 0.064, 0.1, 22, true), sk, 0, 0.105, 0.002);
    badge(J, 'th', 356, 124, '#a8e838', (x, f) => { x.font = '900 44px "Courier New", monospace'; x.textAlign = 'center'; x.fillText(f ? '3 00' : '3:00', 0, 14); }, (t) => t % 1 > 0.5); // it is always 3:00
  };

  // ---------- on the list: a collection of their own, first in the shop ----------
  for (const o of L) o.isNew = true;
  SS.OUTFITS.splice(SS.OUTFITS.length, 0, ...L);
  SS.COLLECTIONS.unshift({ id: 'cats', name: 'Strays', cls: 'cats', isNew: true, tip: 'Eight cats who walk upright. The ears listen, the tails never hold still, and nobody has ever come when they were called.' });
  const col0 = SS.colOf; SS.colOf = (it) => (it.cats ? 'cats' : col0(it)); SS.Cats = L.map((o) => o.id); SS.catKit = { earG, tuftAt };
})(window.SS);
