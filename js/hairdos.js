// Dead Hours: sixteen niche hairstyles, a boy's and a girl's for every collection (worn by the skins in js/data.js).
// Built from the same parts as the hairstyles in gfx.js (SS.hairKit); head space: the skull is centred at y 0.02,
// the face looks down +z, the eyes sit at y 0.022, the ears at x ±0.094 and the shoulders about 0.23 below.
(function () {
  'use strict';
  const K = SS.hairKit; if (!K) return;
  const { HAIR, HAIR_ACC, cap, drape, bangs, fringe, spike, E, P, both, geo, tube } = K;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), UP = V(0, 1, 0), FWD = V(0, 0, 1);
  const dir = (x, y, z) => V(x, y, z).normalize();
  // a point on a hair cap of size m (an ellipsoid round the skull), in the direction d
  const scalp = (d, m = 1.08) => [d.x * 0.097 * m, 0.02 + d.y * 0.119 * m, d.z * 0.108 * m];
  // Euler angles that turn a part's y axis along t and its z axis out along n, leaned by tilt round n
  const frame = (t, n, tilt = 0) => {
    const Y = t.clone().normalize(), Z = n.clone().sub(Y.clone().multiplyScalar(n.dot(Y))).normalize(), X = V().crossVectors(Y, Z);
    const Y2 = Y.clone().multiplyScalar(Math.cos(tilt)).add(X.multiplyScalar(Math.sin(tilt))), X2 = V().crossVectors(Y2, Z);
    _e.setFromRotationMatrix(_m.makeBasis(X2, Y2, Z)); return [_e.x, _e.y, _e.z];
  };
  // Euler angles that turn a part's z axis to face along n (something flat lying on the scalp)
  const facing = (n) => { _e.setFromQuaternion(_q.setFromUnitVectors(FWD, n.clone().normalize())); return [_e.x, _e.y, _e.z]; };
  // smaller lumps need fewer faces
  const MID = () => geo('hd_midSph', () => new THREE.SphereGeometry(1, 10, 8));
  const LOW = () => geo('hd_lowSph', () => new THREE.SphereGeometry(1, 8, 6));
  const M = (sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) => P(MID(), x, y, z, rx, ry, rz, sx, sy, sz);
  const L = (sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) => P(LOW(), x, y, z, rx, ry, rz, sx, sy, sz);
  const T = (key, pts, r0, r1, seg = 20, rad = 6) => P(geo('hd_' + key, () => tube(pts, r0, r1, seg, rad))); // a tapering strand
  // a plait along a curve: lumps leaning left and right in turn; out(q) says which way is away from the head
  const plait = (curve, n, w, h, out, taper = 0, lump = M) => {
    const p = [];
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, q = curve.getPointAt(t), k = 1 - taper * t; p.push(lump(w * k, h * (1 - taper * t * 0.5), w * 0.8 * k, q.x, q.y, q.z, ...frame(curve.getTangentAt(t), out(q), i % 2 ? 0.6 : -0.6))); }
    return p;
  };
  // a corkscrew curl hanging from (x, y0, z)
  const helix = (key, x, y0, z, len, R, turns, r0, r1, ph = 0) => P(geo('hd_' + key, () => {
    const pts = [];
    for (let i = 0; i <= 36; i++) { const t = i / 36, a = ph + t * turns * Math.PI * 2, rr = R * (0.75 + t * 0.45); pts.push([x + Math.cos(a) * rr, y0 - t * len, z + Math.sin(a) * rr]); }
    return tube(pts, r0, r1, 72, 6);
  }));
  // a five-petal flower at p, facing out along n
  const flower = (p, n, r = 0.011) => {
    const N = n.clone().normalize(), A = V().crossVectors(N, Math.abs(N.y) > 0.9 ? FWD : UP).normalize(), B = V().crossVectors(N, A), out = [];
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3, q = V().addScaledVector(A, Math.cos(a)).addScaledVector(B, Math.sin(a)); out.push(L(r * 0.4, r * 0.58, r * 0.2, p[0] + q.x * r * 0.62, p[1] + q.y * r * 0.62, p[2] + q.z * r * 0.62, ...frame(q, N))); }
    out.push(L(r * 0.3, r * 0.3, r * 0.22, p[0] + N.x * 0.0025, p[1] + N.y * 0.0025, p[2] + N.z * 0.0025));
    return out;
  };
  // a bow of ribbon at p: two loops and a knot, facing along n, the loops spread along a
  const bow = (p, n, a, r = 0.014) => {
    const N = n.clone().normalize(), A = a.clone().normalize(), out = [];
    for (const s of [-1, 1]) { const c = V(...p).addScaledVector(A, s * r * 0.95); out.push(M(r * 0.42, r * 0.9, r * 0.32, c.x, c.y, c.z, ...frame(A.clone().multiplyScalar(s).add(V(0, 0.35, 0)), N))); }
    for (const s of [-1, 1]) { const c = V(...p).addScaledVector(A, s * r * 0.45).add(V(0, -r * 0.9, 0)); out.push(L(r * 0.22, r * 0.75, r * 0.12, c.x, c.y, c.z, ...frame(V(s * 0.35, -1, 0), N))); } // the tails
    out.push(L(r * 0.36, r * 0.36, r * 0.3, ...p));
    return out;
  };

  // ======================= Ward 13 =======================
  // the boy's: every hair on end after the treatment, a frizz standing straight out of the scalp, longest on top
  HAIR.shockfrizz = () => {
    const p = [cap(1.1, -0.6)], N = 110;
    for (let i = 0; i < N; i++) {
      const y = 1 - ((i + 0.5) / N) * 1.3; if (y < -0.3) break;
      const r = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.sin(a) * r, y, Math.cos(a) * r);
      if (d.z > 0.3 && d.y < 0.66) continue; // the face stays clear
      if (d.y < 0.05 && d.z > -0.45) continue; // nothing round the ears
      const k = (i * 7) % 5, len = 0.055 + k * 0.013 + Math.max(0, d.y) * 0.06, o = dir(d.x, d.y + 0.75, d.z);
      p.push(spike(...scalp(d, 1.06), o.x + (k - 2) * 0.09, o.y, o.z + ((i * 3) % 5 - 2) * 0.07, len, 0.009 + (k % 2) * 0.003));
      if (i % 3 === 0) p.push(spike(...scalp(d, 1.04), o.x, o.y, o.z, len * 0.45, 0.02)); // the frizz near the scalp
    }
    return p;
  };
  // the girl's: hacked off with blunt scissors, by her own hand: cropped to the scalp in places, ragged hanks where she missed
  HAIR.selfcut = () => {
    const p = [cap(1.06, -0.62),
      E(0.03, 0.15, 0.056, 0.091, -0.075, 0.0, 0, 0, 0.05), // the side she missed: a hank down to the collarbone
      E(0.07, 0.1, 0.048, 0.03, -0.06, -0.086, 0, 0.2, 0.1)]; // the back, long on that side, hacked short on the other
    for (const [z, len] of [[0.042, 0.06], [0.016, 0.03], [-0.014, 0.085], [-0.042, 0.045]]) p.push(spike(0.095, -0.2, z, 0.12, -1, 0.04, len, 0.018)); // its ragged ends
    for (const [z, len] of [[0.035, 0.022], [0.005, 0.03], [-0.03, 0.018]]) p.push(spike(-0.097, 0.02, z, -0.3, -1, 0, len, 0.014)); // the short side: stubs above the ear
    [0.02, 0.035, 0.015, 0.05, 0.09, 0.06, 0.12].forEach((len, i) => { const x = (i / 6 - 0.5) * 0.15; p.push(spike(x, -0.07 - Math.max(0, x) * 0.6, -0.097 + Math.abs(x) * 0.25, x * 1.2, -1, -0.15, len, 0.017)); });
    for (let i = 0; i < 6; i++) { const x = (i / 5 - 0.5) * 0.11; p.push(spike(x, 0.082 - Math.abs(x) * 0.2, 0.094 - Math.abs(x) * 0.25, x * 1.4, -1, 0.35, 0.016 + (i / 5) * 0.036 + (i % 2) * 0.008, 0.014)); } // a crooked fringe, cut on a slant
    p.push(spike(-0.05, 0.12, -0.03, -1, 0.5, -0.2, 0.03, 0.013)); // where the scissors snagged
    return p;
  };
  HAIR_ACC.selfcut = { mat: 'skin', parts: () => [[dir(-0.55, 0.6, -0.35), 0.028, 0.021], [dir(0.25, 0.78, -0.45), 0.021, 0.017], [dir(-0.9, 0.2, -0.25), 0.019, 0.025], [dir(0.55, 0.15, -0.8), 0.017, 0.014]]
    .map(([d, a, b]) => E(a, b, 0.005, ...scalp(d, 1.062), ...facing(d))) }; // patches shaved to the skin

  // ======================= Menacing =======================
  // the boy's: a buzz cut and one long thin plait left growing from the nape
  HAIR.rattail = () => {
    const c = new THREE.CatmullRomCurve3([V(0, -0.035, -0.1), V(0, -0.085, -0.094), V(0.004, -0.15, -0.104), V(0.01, -0.2, -0.13), V(0.014, -0.26, -0.155), V(0.012, -0.31, -0.168)]);
    return [cap(1.04, -0.82), ...plait(c, 14, 0.0115, 0.017, (q) => V(0, 0, -1), 0.45)];
  };
  HAIR_ACC.rattail = { col: 0x8a0a14, rough: 0.35, parts: () => [P(geo('hd_rtBead', () => new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 10)), 0.0125, -0.29, -0.163, -0.4, 0, 0)] }; // a bead at the end
  // the girl's: the Chelsea, the crown cropped to the scalp, a long fringe and long feathered wisps left at the front and the nape
  HAIR.chelsea = () => {
    const p = [cap(1.035, -0.78), ...fringe(1.1, 0.052, 13, 0.7)];
    for (const s of [-1, 1]) {
      if (SS.Bangs && !SS.lean) { p.push(...SS.Bangs.side(s, 0.015, 0.11, 0.026, 0.097, -0.03, 0.05)); continue; }
      p.push(E(0.015, 0.085, 0.026, s * 0.097, -0.012, 0.05, 0.05, 0, s * -0.05));
      for (const [dz, len] of [[0.01, 0.075], [-0.01, 0.05]]) p.push(spike(s * 0.099, -0.088, 0.05 + dz, s * 0.1, -1, 0.1, len, 0.012));
    }
    for (const x of [-0.05, -0.025, 0, 0.025, 0.05]) p.push(spike(x, -0.05, -0.1 + Math.abs(x) * 0.3, x * 1.2, -1, -0.12, 0.055 + Math.round(Math.abs(x) * 80) * 0.01, 0.013)); // the nape fringe
    return p;
  };

  // ======================= Carnival =======================
  // the boy's: a greaser's pompadour, the front rolled up high and forward, the sides combed back into a duck's tail, one curl on the brow
  HAIR.pompadour = () => [cap(1.06, -0.7),
    E(0.08, 0.048, 0.105, 0, 0.128, 0.0, -0.28, 0, 0),  // the body of it, swept up and back
    E(0.074, 0.036, 0.036, 0, 0.152, 0.083, 0.2, 0, 0),  // the roll out over the brow
    E(0.06, 0.026, 0.024, 0, 0.118, 0.1, 0.5, 0, 0),     // its underside, curling back in to the hairline
    ...both((s) => E(0.016, 0.07, 0.022, s * 0.024, -0.015, -0.097, 0.15, s * 0.45, 0)), // the duck's tail: the sides meet in a seam down the back
    T('kissCurl', [[0, 0.135, 0.118], [0.004, 0.1, 0.126], [0.014, 0.08, 0.122], [0.007, 0.07, 0.116], [-0.003, 0.078, 0.117]], 0.0075, 0.003, 16, 6)];
  // the girl's: 1940s victory rolls, two hollow rolls pinned high at the front, the rest set in a rolled curl round the back
  HAIR.victoryrolls = () => {
    const roll = geo('hd_vRoll', () => new THREE.TorusGeometry(0.033, 0.016, 10, 22));
    return [cap(1.1, -0.48),
      ...both((s) => P(roll, s * 0.06, 0.112, 0.042, 0.42, s * 0.42, 0, 1, 1, 2.5)), // you look into each roll from the front
      P(geo('hd_vBack', () => new THREE.TorusGeometry(0.1, 0.027, 8, 28, Math.PI * 1.2).rotateX(-Math.PI / 2).rotateY(-Math.PI * 0.1).scale(1, 1, 1.08)), 0, -0.066, -0.01),
      ...drape(0.03, 0.08, 0.06, 0.092, -0.01, -0.02)];
  };
  HAIR_ACC.victoryrolls = { col: 0xc0142a, rough: 0.45, parts: () => flower([0.094, 0.07, 0.03], dir(1, 0.3, 0.25), 0.021) }; // a flower over one ear

  // ======================= Gothic =======================
  // the boy's: the deathrock 'hawk, the sides shaved, a wide crest backcombed into a thicket from brow to nape, a hank over one eye
  HAIR.deathhawk = () => {
    const p = [cap(1.02, -0.88), E(0.05, 0.055, 0.115, 0, 0.12, -0.012)];
    for (let i = 0; i < 9; i++) {
      const t = i / 8, a = -0.42 + t * 2.15, y = 0.02 + Math.cos(a) * 0.118, z = -Math.sin(a) * 0.106, len = 0.15 - Math.abs(t - 0.35) * 0.09;
      p.push(spike(0, y, z, ((i * 5) % 3 - 1) * 0.12, Math.cos(a), -Math.sin(a) - 0.15, len, 0.03));
      for (const s of [-1, 1]) p.push(spike(s * 0.03, y - 0.006, z, s * 0.75, Math.cos(a), -Math.sin(a), len * (0.68 + ((i + s) % 3) * 0.06), 0.024));
    }
    p.push(spike(0.012, 0.11, 0.085, 0.15, -1, 0.45, 0.1, 0.02), spike(0.03, 0.105, 0.08, 0.3, -1, 0.4, 0.08, 0.016)); // the hank over one eye
    return p;
  };
  // the girl's: Victorian mourning ringlets, parted in the middle, smoothed over the ears into a low knot, corkscrew curls by the cheeks
  HAIR.ringlets = () => {
    const p = [cap(1.09, -0.42), ...both((s) => E(0.055, 0.038, 0.1, s * 0.046, 0.117, 0.008)), ...drape(0.03, 0.07, 0.075, 0.092, 0.012, -0.004),
      E(0.05, 0.04, 0.036, 0, -0.046, -0.118), M(0.036, 0.03, 0.028, 0, -0.05, -0.146)];
    for (const s of [-1, 1]) [[0.0, 0.045, 0.16, 0], [0.012, 0.012, 0.2, 1.5], [0.006, -0.022, 0.17, 3]].forEach(([dx, z, len, ph], i) => p.push(helix(`ringlet${s}_${i}`, s * (0.103 + dx), -0.005, z, len, 0.011, 4.2, 0.009, 0.0055, ph)));
    return p;
  };
  HAIR_ACC.ringlets = { col: 0x0c0a0e, rough: 0.35, parts: () => [ // a black velvet band over the crown, and a bow above each cluster of curls
    P(geo('hd_rgBand', () => new THREE.TorusGeometry(0.112, 0.0055, 5, 30, Math.PI).scale(1.04, 1.17, 1).rotateX(-0.32)), 0, 0.018, -0.012),
    ...bow([0.105, 0.012, 0.03], dir(1, 0.1, 0.25), V(0, 0, 1), 0.013), ...bow([-0.105, 0.012, 0.03], dir(-1, 0.1, 0.25), V(0, 0, 1), 0.013)] };

  // ======================= Sinister =======================
  // the boy's: a monk's tonsure, the crown shaved bare, a ring of hair left round the head and a short fringe on the brow
  const tonsureRing = (th) => { const pts = []; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, u = V(Math.sin(th) * Math.sin(a), Math.cos(th), Math.sin(th) * Math.cos(a)).applyAxisAngle(V(1, 0, 0), -0.3); pts.push(V(u.x * 0.097 * 1.1, 0.02 + u.y * 0.119 * 1.1, u.z * 0.108 * 1.1)); } return pts; };
  HAIR.tonsure = () => {
    const band = geo('hd_tnBand', () => new THREE.SphereGeometry(1, 28, 6, 0, Math.PI * 2, Math.PI * 0.27, Math.PI * 0.28).rotateX(-0.3).scale(0.097 * 1.1, 0.119 * 1.1, 0.108 * 1.1).translate(0, 0.02, 0));
    const rim = geo('hd_tnRim', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tonsureRing(Math.PI * 0.27), true), 48, 0.0085, 6, true));
    const p = [P(band), P(rim)];
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.5, x = Math.sin(a) * 0.098, z = Math.cos(a) * 0.1; p.push(spike(x, 0.07 - Math.abs(a) * 0.012, z, x * 2, -1, 0.3, 0.022 + (i % 2) * 0.006, 0.012)); }
    return p;
  };
  // the girl's: the May Queen's crown braid, parted in the middle, a thick plait wound round the head like a halo, wisps at the temples
  HAIR.crownbraid = () => {
    const pts = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; pts.push(V(Math.sin(a) * 0.1, 0.097 + Math.cos(a) * 0.016, Math.cos(a) * 0.109 - 0.008)); }
    const c = new THREE.CatmullRomCurve3(pts, true);
    return [cap(1.09, -0.5), ...both((s) => E(0.05, 0.034, 0.1, s * 0.045, 0.116, 0.002)),
      ...plait(c, 30, 0.02, 0.025, (q) => V(q.x, q.y - 0.02, q.z)),
      ...both((s) => spike(s * 0.086, 0.06, 0.07, s * 0.25, -1, 0.12, 0.075, 0.008)), ...both((s) => spike(s * 0.07, 0.07, 0.082, s * 0.1, -1, 0.15, 0.05, 0.007))];
  };
  HAIR_ACC.crownbraid = { col: 0xf2ecd8, rough: 0.7, parts: () => {
    const p = [];
    for (const a of [-1.15, -0.55, 0, 0.55, 1.15, 2.2, -2.2]) { const x = Math.sin(a) * 0.119, z = Math.cos(a) * 0.128 - 0.008, y = 0.098 + Math.cos(a) * 0.016; p.push(...flower([x, y + 0.004, z], dir(x, 0.35, z), 0.0115)); }
    return p;
  } }; // little white flowers tucked into the plait

  // ======================= Nightmares =======================
  // the boy's: slept on, flattened on one side, the other side and the crown sticking up in clumps, a cowlick that will not lie down
  HAIR.bedhead = () => {
    const p = [cap(1.1, -0.6)];
    for (const [dx, dy, dz, len] of [[0.6, 0.6, 0.2, 0.08], [0.85, 0.3, -0.3, 0.07], [0.3, 0.9, -0.3, 0.09], [0.1, 0.8, 0.5, 0.06], [0.5, 0.4, -0.75, 0.075], [-0.2, 0.75, -0.6, 0.085], [-0.4, 0.9, 0.1, 0.05], [0.7, -0.05, -0.65, 0.06], [-0.1, 0.35, -0.95, 0.07]]) {
      const d = dir(dx, dy, dz); p.push(spike(...scalp(d, 1.05), d.x + 0.3, d.y + 0.5, d.z, len, 0.032));
    }
    for (let i = 0; i < 5; i++) { const a = i * 1.257; p.push(spike(Math.cos(a) * 0.012, 0.14, -0.035 + Math.sin(a) * 0.012, Math.cos(a + 1.2), 0.9, Math.sin(a + 1.2), 0.045, 0.016)); } // the cowlick
    for (let i = 0; i < 4; i++) { const x = (i / 3 - 0.5) * 0.09; p.push(spike(x, 0.09, 0.09 - Math.abs(x) * 0.2, 0.5 + x * 3, 0.4, 1, 0.045 + (i % 2) * 0.015, 0.02)); } // the fringe, pushed up and over
    return p;
  };
  // the girl's: weightless, as if under water, long strands rising off her head and drifting up round it, never falling
  HAIR.floating = () => {
    const p = [cap(1.12, -0.45), ...bangs(6, 0.04)], S = 22;
    for (let i = 0; i < S; i++) {
      const a = 0.8 + (i / (S - 1)) * (Math.PI * 2 - 1.6), ox = Math.sin(a), oz = Math.cos(a), ph = i * 2.3, lo = i % 2, L0 = 0.8 + ((i * 7) % 4) * 0.12;
      const b = scalp(dir(ox * 0.9, lo ? 0.05 : 0.42, oz * 0.9), 1.08), pts = [];
      for (let k = 0; k <= 8; k++) { const t = k / 8, out = (0.03 + t * 0.13 - t * t * 0.04) * L0, up = (t * t * 0.13 + t * 0.03) * L0 + (lo ? t * 0.02 : 0), w = Math.sin(t * 7 + ph) * 0.028 * t; pts.push([b[0] + ox * out + oz * w, b[1] + up, b[2] + oz * out - ox * w]); }
      p.push(T('float' + i, pts, 0.014, 0.002, 24, 5));
    }
    return p;
  };

  // ======================= Everyday =======================
  // the boy's: the mullet, short and spiky on top, long and feathered from the nape to the shoulders
  HAIR.mullet = () => {
    const p = [cap(1.08, -0.68), ...bangs(4, 0.03),
      E(0.088, 0.13, 0.045, 0, -0.1, -0.088, 0.12), ...both((s) => E(0.028, 0.095, 0.045, s * 0.07, -0.1, -0.078, 0, 0, s * 0.12))];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, d = dir(Math.sin(a) * 0.45, 1, Math.cos(a) * 0.45 - 0.1); p.push(spike(...scalp(d, 1.05), d.x, d.y, d.z - 0.25, 0.038, 0.024)); } // short and spiky on top
    for (let i = 0; i < 8; i++) { const x = (i / 7 - 0.5) * 0.17; p.push(spike(x, -0.2, -0.09 + Math.abs(x) * 0.35, x * 1.5, -1, -0.35, 0.05 + (i % 3) * 0.015, 0.022)); }
    return p;
  };
  // the girl's: a messy twist up the back of the head in a big claw clip, the ends fanning out above it, curtain bangs and loose strands
  HAIR.clawclip = () => [cap(1.1, -0.48),
    ...both((s) => E(0.048, 0.03, 0.016, s * 0.036, 0.072, 0.1, 0.25, 0, s * 0.55)),   // curtain bangs, parted in the middle
    ...drape(0.014, 0.085, 0.022, 0.092, -0.035, 0.058), // loose strands by the face
    E(0.038, 0.075, 0.036, 0, 0.03, -0.112, -0.15),                                        // the twist
    ...[[0, 1, -0.3, 0.07], [0.5, 0.8, -0.4, 0.06], [-0.5, 0.8, -0.3, 0.065], [0.25, 0.9, 0.2, 0.05], [-0.3, 0.85, 0.15, 0.055]].map(([dx, dy, dz, len]) => spike(dx * 0.02, 0.1, -0.12 + dz * 0.01, dx, dy, dz, len, 0.022))];
  HAIR_ACC.clawclip = { col: 0xc8883a, rough: 0.3, parts: () => {
    const jaw = geo('hd_ccJaw', () => new THREE.TorusGeometry(0.036, 0.0075, 6, 16, Math.PI).rotateX(-Math.PI / 2));
    const p = [P(jaw, 0, 0.072, -0.112), P(jaw, 0, 0.05, -0.112), M(0.008, 0.016, 0.008, 0, 0.061, -0.149)];
    for (let i = 0; i < 6; i++) { const a = (i / 5) * Math.PI, x = Math.cos(a) * 0.036, z = -0.112 - Math.sin(a) * 0.036; p.push(spike(x, 0.068, z, -x, -0.6, -(z + 0.112), 0.02, 0.004)); }
    return p;
  } };

  // ======================= Anime =======================
  // the boy's: a wolf cut, choppy shag layers, wispy bangs over the eyes, a short mullet at the nape and one strand sticking up
  HAIR.wolfcut = () => {
    const p = [cap(1.13, -0.5), ...bangs(5, 0.075)];
    for (let ring = 0; ring < 3; ring++) {
      const el = 0.35 + ring * 0.38, n = 7 + ring * 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.3; if (Math.cos(a) > 0.55 && ring > 0) continue; // the face stays open
        const d = dir(Math.sin(a) * Math.sin(el), Math.cos(el), Math.cos(a) * Math.sin(el) - 0.15);
        p.push(spike(...scalp(d, 1.1), d.x * 1.2, d.y - 0.8, d.z * 1.2, 0.06 + ring * 0.016, 0.03));
      }
    }
    for (let i = 0; i < 5; i++) { const x = (i / 4 - 0.5) * 0.12; p.push(spike(x, -0.06, -0.105 + Math.abs(x) * 0.3, x * 1.2, -1, -0.25, 0.1 + (i % 2) * 0.025, 0.024)); } // the tail at the nape
    p.push(T('ahoge', [[0, 0.14, 0.0], [0.004, 0.185, 0.0], [0.016, 0.21, 0.018], [0.03, 0.2, 0.04]], 0.008, 0.0015, 14, 5));
    return p;
  };
  // the girl's: hair pinned up into two pointed cat ears on top, full bangs, the rest long and straight
  HAIR.catears = () => {
    const ear = geo('hd_catEar', () => new THREE.ConeGeometry(0.042, 0.075, 10).scale(1, 1, 0.55));
    return [cap(1.11, -0.48), ...bangs(7, 0.048), E(0.112, 0.26, 0.06, 0, -0.13, -0.08), ...drape(0.026, 0.17, 0.035, 0.094, -0.07, 0.02),
      ...both((s) => P(ear, s * 0.06, 0.165, -0.005, -0.1, 0, s * -0.38))];
  };
  HAIR_ACC.catears = { col: 0xffc8dc, rough: 0.6, parts: () => { const inner = geo('hd_catEarIn', () => new THREE.ConeGeometry(0.024, 0.045, 8).scale(1, 1, 0.3)); return both((s) => P(inner, s * 0.057, 0.158, 0.014, -0.1, 0, s * -0.38)); } }; // the pink inside of each ear
})();
