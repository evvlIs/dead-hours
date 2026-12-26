// DEAD HOURS — arms you can believe.
// A hand is no longer a bundle of capsules. Each one is a single surface: a distance field of the palm and its pads, the
// knuckles, three bones and three pads per finger, the thumb with the web of skin to the index finger, the tendons and the
// veins on the back of the hand and the nails, turned into a mesh with surface nets and coloured vertex by vertex: paler
// palms, redder knuckles and fingertips, nails with a dirty free edge, blue veins, grime, a fleck of old blood, and soft
// shadow wherever fingers press together. Forearms are shaped like forearms (a flat oval wrist, the knob of the ulna, the
// muscle swelling toward the elbow), and a sleeve hangs over them with a cuff and the folds a sleeve bunches into above it.
// Skin lets a little red light through at its edges and carries pores and fine creases in a bump map that follows the
// surface, so it needs no seams. Characters seen in third person get the same hands and arms, coarser.
// Canonical frame (a right hand, as in gfx.js): the wrist at the origin, the fingers along -y, the palm facing +x, the thumb
// on the +z side. Left hands and arms are mirror images.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const gauss = (x, w) => Math.exp(-(x * x) / (w * w));
  const angD = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; else if (d < -PI) d += TAU; return d; };
  const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash3 = (i, j, k) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const noise3 = (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = x - i, fy = y - j, fz = z - k;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
    const c00 = lerp(hash3(i, j, k), hash3(i + 1, j, k), u), c10 = lerp(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), u);
    const c01 = lerp(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), u), c11 = lerp(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), u);
    return lerp(lerp(c00, c10, v), lerp(c01, c11, v), w);
  };
  // a smooth curve through [u, value] pairs (cubic, with slopes from the neighbours)
  const spline = (pts) => (u) => {
    const n = pts.length; if (u <= pts[0][0]) return pts[0][1]; if (u >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 1; while (pts[i][0] < u) i++;
    const u0 = pts[i - 1][0], v0 = pts[i - 1][1], u1 = pts[i][0], v1 = pts[i][1], h = u1 - u0, t = (u - u0) / h, t2 = t * t, t3 = t2 * t;
    const m = (k) => (k <= 0 || k >= n - 1 ? 0 : (pts[k + 1][1] - pts[k - 1][1]) / (pts[k + 1][0] - pts[k - 1][0]));
    return (2 * t3 - 3 * t2 + 1) * v0 + (t3 - 2 * t2 + t) * m(i - 1) * h + (-2 * t3 + 3 * t2) * v1 + (t3 - t2) * m(i) * h;
  };
  const segD = (x, y, z, a, b) => {
    const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, px = x - a.x, py = y - a.y, pz = z - a.z;
    const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1), dx = px - bx * t, dy = py - by * t, dz = pz - bz * t;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  };
  const XA = new V3(1, 0, 0), YA = new V3(0, 1, 0), ZA = new V3(0, 0, 1);
  const perp = (v, d) => v.clone().addScaledVector(d, -v.dot(d)).normalize();
  const CACHE = {};
  // how much paler a palm is than the back of the hand (a lot on dark skin), and a nail's colour, both relative to the skin
  function skinTones(hex) {
    const sk = new THREE.Color(hex), lum = sk.r * 0.3 + sk.g * 0.59 + sk.b * 0.11, dark = clamp((0.7 - lum) / 0.42, 0, 1);
    const rel = (r, g, b) => [r / Math.max(sk.r, 0.05), g / Math.max(sk.g, 0.05), b / Math.max(sk.b, 0.05)];
    return {
      palm: [1.05 + 0.42 * dark, 1.03 + 0.36 * dark, 1.0 + 0.3 * dark],
      nail: rel(lerp(sk.r * 1.12, 0.84, 0.55), lerp(sk.g * 1.08, 0.68, 0.55), lerp(sk.b * 1.06, 0.63, 0.55)),
      dirt: rel(0.4, 0.34, 0.28),
      rel, hex: (h) => { const c = new THREE.Color(h); return rel(c.r, c.g, c.b); }, // any colour, as a tint of this skin
    };
  }

  // ---------------- distance field primitives (metres) ----------------
  // t 0: a cone with round ends, 1: an ellipsoid in its own frame, 2: the palm (a slab with rounded edges, narrower toward
  // the wrist), 3: a ball. All share one shape, so the field stays fast. sx..sr bound each one for the per-cell short lists.
  const PR = (o) => Object.assign({ t: 0, ax: 0, ay: 0, az: 0, bax: 0, bay: 0, baz: 0, l2: 1, rr: 0, a2: 1, il2: 1, r1: 0, r2: 0, cx: 0, cy: 0, cz: 0,
    e0: 0, e1: 0, e2: 0, e3: 0, e4: 0, e5: 0, e6: 0, e7: 0, e8: 0, ra: 1, rb: 1, rc: 1, bx: 0, by: 0, bz0: 0, bz1: 0, y0: 0, y1: 0, rad: 0, k: 0,
    sx: 0, sy: 0, sz: 0, sr: 0, lx: 0, hx: 0, ly: 0, hy: 0, lz: 0, hz: 0 }, o);
  const box = (cx, cy, cz, r) => ({ sx: cx, sy: cy, sz: cz, sr: r, lx: cx - r, hx: cx + r, ly: cy - r, hy: cy + r, lz: cz - r, hz: cz + r });
  const cone = (a, b, r1, r2, k) => {
    const bax = b.x - a.x, bay = b.y - a.y, baz = b.z - a.z, l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, R = Math.max(r1, r2);
    return PR(Object.assign({ t: 0, ax: a.x, ay: a.y, az: a.z, bax, bay, baz, l2, rr, a2: l2 - rr * rr, il2: 1 / l2, r1, r2, k },
      box((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, Math.sqrt(l2) / 2 + R),
      { lx: Math.min(a.x, b.x) - R, hx: Math.max(a.x, b.x) + R, ly: Math.min(a.y, b.y) - R, hy: Math.max(a.y, b.y) + R, lz: Math.min(a.z, b.z) - R, hz: Math.max(a.z, b.z) + R }));
  };
  const ell = (c, u1, u2, u3, ra, rb, rc, k) => PR(Object.assign({ t: 1, cx: c.x, cy: c.y, cz: c.z, e0: u1.x, e1: u1.y, e2: u1.z, e3: u2.x, e4: u2.y, e5: u2.z,
    e6: u3.x, e7: u3.y, e8: u3.z, ra, rb, rc, k }, box(c.x, c.y, c.z, Math.max(ra, rb, rc))));
  const ball = (c, r, k) => PR(Object.assign({ t: 3, cx: c.x, cy: c.y, cz: c.z, rad: r, k }, box(c.x, c.y, c.z, r)));
  function evalP(P, x, y, z) {
    const t = P.t;
    if (t === 0) { // a cone with round ends (exact)
      const pax = x - P.ax, pay = y - P.ay, paz = z - P.az, l2 = P.l2, rr = P.rr;
      const yy = pax * P.bax + pay * P.bay + paz * P.baz, zz = yy - l2;
      const qx = pax * l2 - P.bax * yy, qy = pay * l2 - P.bay * yy, qz = paz * l2 - P.baz * yy;
      const x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2, k = (rr > 0 ? 1 : rr < 0 ? -1 : 0) * rr * rr * x2;
      if ((zz > 0 ? 1 : zz < 0 ? -1 : 0) * P.a2 * z2 > k) return Math.sqrt(x2 + z2) * P.il2 - P.r2;
      if ((yy > 0 ? 1 : yy < 0 ? -1 : 0) * P.a2 * y2 < k) return Math.sqrt(x2 + y2) * P.il2 - P.r1;
      return (Math.sqrt(x2 * P.a2 * P.il2) + yy * rr) * P.il2 - P.r1;
    }
    if (t === 3) { const dx = x - P.cx, dy = y - P.cy, dz = z - P.cz; return Math.sqrt(dx * dx + dy * dy + dz * dz) - P.rad; }
    if (t === 1) { // an ellipsoid (a close bound)
      const dx = x - P.cx, dy = y - P.cy, dz = z - P.cz;
      const qx = (dx * P.e0 + dy * P.e1 + dz * P.e2) / P.ra, qy = (dx * P.e3 + dy * P.e4 + dz * P.e5) / P.rb, qz = (dx * P.e6 + dy * P.e7 + dz * P.e8) / P.rc;
      const k0 = Math.sqrt(qx * qx + qy * qy + qz * qz), ux = qx / P.ra, uy = qy / P.rb, uz = qz / P.rc, k1 = Math.sqrt(ux * ux + uy * uy + uz * uz);
      return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(P.ra, P.rb, P.rc);
    }
    const px = Math.abs(x - P.cx) - P.bx, py = Math.abs(y - P.cy) - P.by, tt = clamp((P.y0 - y) / (P.y0 - P.y1), 0, 1); // the palm
    const pz = Math.abs(z - P.cz) - (P.bz0 + (P.bz1 - P.bz0) * tt * tt * (3 - 2 * tt));
    const mx = px > 0 ? px : 0, my = py > 0 ? py : 0, mz = pz > 0 ? pz : 0, mm = px > py ? (px > pz ? px : pz) : py > pz ? py : pz;
    return Math.sqrt(mx * mx + my * my + mz * mz) + (mm < 0 ? mm : 0) - P.rad;
  }
  const smin = (a, b, k) => { const m = a < b ? a : b; if (k <= 0) return m; const h = k - (a > b ? a - b : b - a); return h > 0 ? m - (h * h) / (4 * k) : m; };

  // ---------------- the hand as a field ----------------
  // The palm's parts melt into each other; every finger (and the thumb) melts into the palm but never into the next finger,
  // so fingers pressed together keep the crease between them.
  // lk: { fem (a girl's hand: slimmer, tapering fingers, small knuckles, smooth backs, her nails laid on afterwards as
  // plates), nails (a polish on the nails melted into a boy's hand) }
  function handModel(pose, glove, skinHex, lk = {}) {
    const H = SS.HAND_POSES[pose] || SS.HAND_POSES.relax, FG = SS.HAND_FINGERS, fem = !!lk.fem;
    const P = [], palm = [], digits = [], bones = [], joints = [], nails = [], veins = [], nailD = [];
    let ringD = null;
    const add = (p, list) => { list.push(P.length); P.push(p); return p; };
    // the palm: a slab with rounded edges; the back arches over the bones; the ball of the thumb, the pad under the little
    // finger, the pad along the bases of the fingers; the wrist (short: the forearm carries on from it)
    add(PR(Object.assign({ t: 2, cx: 0.0005, cy: -0.049, cz: 0, bx: 0.0042, by: 0.0355, bz0: 0.017, bz1: 0.0305, y0: -0.004, y1: -0.074, rad: 0.0105, k: 0 },
      box(0.0005, -0.049, 0, 0.065), { lx: -0.015, hx: 0.016, ly: -0.096, hy: -0.002, lz: -0.042, hz: 0.042 })), palm);
    add(ell(new V3(-0.0035, -0.054, 0), XA, YA, ZA, 0.0115, 0.04, 0.031, 0.006), palm);
    const tz = 0.12;
    add(ell(new V3(0.0085, -0.036, 0.0245), new V3(Math.cos(tz), Math.sin(tz), 0), new V3(-Math.sin(tz), Math.cos(tz), 0), ZA, 0.0135, 0.03, 0.0175, 0.008), palm);
    add(ell(new V3(0.0065, -0.052, -0.0275), XA, YA, ZA, 0.0115, 0.036, 0.0135, 0.007), palm);
    add(ell(new V3(0.0095, -0.083, 0), XA, YA, ZA, 0.0085, 0.011, 0.036, 0.006), palm);
    add(ell(new V3(-0.0005, 0.002, 0), XA, YA, ZA, 0.0172, 0.022, 0.0262, 0.009), palm);
    // tendons fanning from the wrist to the knuckles, and the veins over them (a glove hides both): low ridges raised on the
    // back of the hand along paths laid on its surface (raised, not melted on, so they stay as subtle as they really are)
    const palmF = (x, y, z) => { let d = 1e9; for (const id of palm) d = smin(d, evalP(P[id], x, y, z), P[id].k); return d; };
    const back = (y, z) => { let a = -0.045, b = 0; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (palmF(m, y, z) > 0) a = m; else b = m; } return new V3((a + b) / 2, y, z); };
    const ridges = [];
    const ridge = (a, b, w, A0, A1) => {
      const bax = b.x - a.x, bay = b.y - a.y, baz = b.z - a.z;
      ridges.push(PR({ t: 4, ax: a.x, ay: a.y, az: a.z, bax, bay, baz, il2: 1 / (bax * bax + bay * bay + baz * baz), rad: w, r1: A0, r2: A1,
        lx: Math.min(a.x, b.x) - w, hx: Math.max(a.x, b.x) + w, ly: Math.min(a.y, b.y) - w, hy: Math.max(a.y, b.y) + w, lz: Math.min(a.z, b.z) - w, hz: Math.max(a.z, b.z) + w }));
    };
    const path = (pts, w, amp) => { const Q = pts.map(([y, z]) => back(y, z)), n = Q.length - 1; for (let i = 0; i < n; i++) ridge(Q[i], Q[i + 1], w, amp(i / n), amp((i + 1) / n)); return Q; };
    if (!glove) { // (a girl's tendons barely show, her veins not at all)
      for (const F of FG) {
        const z0 = F.b[2] * 0.42, z1 = F.b[2], y0 = -0.012, y1 = F.b[1] + 0.006, ta = fem ? 0.3 : 1;
        path([0, 0.25, 0.5, 0.75, 1].map((s) => [lerp(y0, y1, s), lerp(z0, z1, s * 0.7 + s * s * 0.3)]), 0.0042, (s) => ta * 0.00072 * (0.25 + 0.75 * sstep(0, 0.35, s)) * (1 - 0.45 * sstep(0.7, 1, s)));
      }
      const vein = (pts, amp) => veins.push(path(pts, 0.0026, amp || ((s) => 0.00052 * (0.35 + 0.65 * sstep(0, 0.3, s)))));
      if (!fem) {
        vein([[-0.071, 0.017], [-0.054, 0.012], [-0.034, 0.016], [-0.014, 0.021], [0.004, 0.022]]);
        vein([[-0.072, -0.015], [-0.053, -0.011], [-0.032, -0.016], [-0.012, -0.02], [0.004, -0.021]]);
        vein([[-0.054, 0.012], [-0.059, 0.006], [-0.062, -0.001], [-0.06, -0.007], [-0.053, -0.011]], () => 0.00042);
      }
    }
    // the fingers: a knuckle, three bones that get thinner, rounded joints, a pad under every bone, a nail (a girl's taper
    // more, with smaller knuckles and joints)
    FG.forEach((F, i) => {
      const curl = H.f[i], sp = F.sp * (H.spread || 1), d = new V3(0, -Math.cos(sp), Math.sin(sp)), axis = new V3().crossVectors(d, XA).normalize();
      const J = [new V3(F.b[0], F.b[1], F.b[2])], D = [], PAL = [];
      for (let k = 0; k < 3; k++) { d.applyAxisAngle(axis, curl[k]); D.push(d.clone()); PAL.push(new V3().crossVectors(axis, d).normalize()); J.push(J[k].clone().addScaledVector(d, F.L[k])); }
      const R = fem ? F.R.map((r) => r * 0.97) : F.R, rr = fem ? [R[0] * 0.92, R[1] * 0.86, R[2] * 0.8] : [R[0] * 0.93, R[1] * 0.9, R[2] * 0.86], rt = R[2] * (fem ? 0.7 : 0.74), ch = [];
      add(ball(J[0].clone().add(new V3(-0.0012, 0.001, 0)), R[0] * (fem ? 0.98 : 1.08), fem ? 0.006 : 0.005), ch);
      add(cone(J[0], J[1], rr[0], rr[1], 0.0045), ch);
      add(ball(J[1], R[1] * (fem ? 0.9 : 0.97), 0.0018), ch);
      add(cone(J[1], J[2], rr[1] * 0.97, rr[2], 0.0018), ch);
      add(ball(J[2], R[2] * (fem ? 0.84 : 0.93), 0.0016), ch);
      add(cone(J[2], J[2].clone().addScaledVector(D[2], F.L[2] - R[2] * 0.04), rr[2] * 0.98, rt, 0.0016), ch);
      for (let k = 0; k < 3; k++) {
        const tip = k === 2, r0 = tip ? rr[2] * 0.98 : rr[k], c = J[k].clone().addScaledVector(D[k], F.L[k] * (tip ? 0.6 : 0.5)).addScaledVector(PAL[k], r0 * (tip ? 0.3 : 0.36));
        add(ell(c, PAL[k], D[k], axis, r0 * (tip ? 0.66 : 0.6), F.L[k] * (tip ? 0.45 : 0.42), r0 * (tip ? 0.84 : 0.8), 0.0025), ch);
        bones.push({ a: J[k], d: D[k], L: F.L[k], r0, r1: tip ? rt : rr[k + 1], pal: PAL[k], ax: axis, tip });
      }
      joints.push({ c: J[0], r: R[0], pal: PAL[0] }, { c: J[1], r: R[1], pal: PAL[0].clone().add(PAL[1]).normalize() }, { c: J[2], r: R[2], pal: PAL[1].clone().add(PAL[2]).normalize() });
      if (fem && !glove) { // her nail: laid on later (plates()), along the last bone; her ring round the ring finger's first bone
        nailD.push({ dig: i, J: J[2], D: D[2], dor: PAL[2].clone().negate(), side: axis.clone(), L: F.L[2], Lc: F.L[2] - R[2] * 0.04, rt, phi: 0.86, ext: 0.0034, acc: i === 2 });
        if (i === 2) ringD = { dig: i, J: J[0], D: D[0], dor: PAL[0].clone().negate(), side: axis.clone(), s: F.L[0] * 0.46 };
      } else if (!glove) { // a curved plate half sunk into the fingertip, standing a little proud of it
        const rn = lerp(rr[2] * 0.98, rt, 0.62), dor = PAL[2].clone().negate(), c = J[2].clone().addScaledVector(D[2], F.L[2] * 0.64).addScaledVector(dor, rn - 0.0021);
        nails.push(add(ell(c, dor, D[2], axis, 0.0026, F.L[2] * 0.38, rn * 0.74, 0.0008), ch));
      }
      digits.push(ch);
    });
    // the thumb: its long bone buried in the ball of the thumb, the web of skin to the index finger, two bones, a nail
    {
      const TL = [0.036, 0.03, 0.026], TR = fem ? [0.0122, 0.0106, 0.0089] : [0.0128, 0.0114, 0.0098], J = [new V3(0.012, -0.022, 0.03)], D = H.th.map((v) => new V3(v[0], v[1], v[2]).normalize());
      for (let k = 0; k < 3; k++) J.push(J[k].clone().addScaledVector(D[k], TL[k]));
      const ref = new V3(-0.45, 0, 0.9).normalize(), DOR = D.map((d) => perp(ref, d)), PAL = DOR.map((v) => v.clone().negate()), AX = D.map((d, k) => new V3().crossVectors(PAL[k], d).normalize());
      const ch = [], ib = new V3(FG[0].b[0], FG[0].b[1], FG[0].b[2]), e2 = ib.clone().sub(J[1]).normalize(), e1 = perp(XA, e2), e3 = new V3().crossVectors(e1, e2);
      add(cone(J[0], J[1], TR[0] * 0.95, TR[1] * 0.98, 0.009), ch);
      add(ell(J[1].clone().lerp(ib, 0.36).add(new V3(-0.001, 0.006, 0)), e1, e2, e3, 0.0055, J[1].distanceTo(ib) * 0.36, 0.0075, 0.004), ch);
      add(ball(J[1], TR[1] * (fem ? 0.96 : 1), 0.002), ch);
      add(cone(J[1], J[2], TR[1] * 0.92, TR[2] * 0.92, 0.002), ch);
      add(ball(J[2], TR[2] * (fem ? 0.92 : 0.96), 0.0018), ch);
      const rt = TR[2] * (fem ? 0.72 : 0.76);
      add(cone(J[2], J[2].clone().addScaledVector(D[2], TL[2] - TR[2] * 0.05), TR[2] * 0.9, rt, 0.0018), ch);
      bones.push({ a: J[0], d: D[0], L: TL[0], r0: TR[0] * 0.95, r1: TR[1] * 0.98, pal: PAL[0], ax: AX[0], tip: false });
      for (let k = 1; k < 3; k++) {
        const r0 = k === 1 ? TR[1] * 0.92 : TR[2] * 0.9, c = J[k].clone().addScaledVector(D[k], TL[k] * (k === 2 ? 0.58 : 0.5)).addScaledVector(PAL[k], r0 * 0.32);
        add(ell(c, PAL[k], D[k], AX[k], r0 * 0.64, TL[k] * 0.44, r0 * 0.84, 0.0025), ch);
        bones.push({ a: J[k], d: D[k], L: TL[k], r0, r1: k === 1 ? TR[2] * 0.92 : rt, pal: PAL[k], ax: AX[k], tip: k === 2 });
      }
      joints.push({ c: J[1], r: TR[1], pal: PAL[1] }, { c: J[2], r: TR[2], pal: PAL[2] });
      if (fem && !glove) nailD.push({ dig: FG.length, J: J[2], D: D[2], dor: DOR[2].clone(), side: AX[2].clone(), L: TL[2], Lc: TL[2] - TR[2] * 0.05, rt, phi: 0.92, ext: 0.003, acc: false });
      else if (!glove) {
        const rn = lerp(TR[2] * 0.9, rt, 0.6), c = J[2].clone().addScaledVector(D[2], TL[2] * 0.64).addScaledVector(DOR[2], rn - 0.0021);
        nails.push(add(ell(c, DOR[2], D[2], AX[2], 0.0026, TL[2] * 0.38, rn * 0.74, 0.0008), ch));
      }
      digits.push(ch);
    }
    const infl = glove ? 0.0007 : 0; // leather over the skin
    // the field, over a short list of primitives (a cell's own, or all of them)
    const FULL = { palm: palm.map((id) => P[id]), digits: digits.map((ch) => ch.map((id) => P[id])), ridge: ridges };
    const ridgeH = (R, x, y, z) => {
      const px = x - R.ax, py = y - R.ay, pz = z - R.az, t = clamp((px * R.bax + py * R.bay + pz * R.baz) * R.il2, 0, 1);
      const dx = px - R.bax * t, dy = py - R.bay * t, dz = pz - R.baz * t, q = 1 - (dx * dx + dy * dy + dz * dz) / (R.rad * R.rad);
      return q > 0 ? (R.r1 + (R.r2 - R.r1) * t) * q * q : 0;
    };
    const f = (x, y, z, L) => {
      const S = L || FULL, pl = S.palm, dg = S.digits, rg = S.ridge;
      let dp = 1e9;
      for (let q = 0; q < pl.length; q++) { const p = pl[q]; dp = smin(dp, evalP(p, x, y, z), p.k); }
      if (rg.length) { let m = 0; for (let q = 0; q < rg.length; q++) { const v = ridgeH(rg[q], x, y, z); if (v > m) m = v; } dp -= m; }
      let d = dp;
      for (let c = 0; c < dg.length; c++) { const ch = dg[c]; let dc = dp; for (let q = 0; q < ch.length; q++) { const p = ch[q]; dc = smin(dc, evalP(p, x, y, z), p.k); } if (dc < d) d = dc; }
      return d - infl;
    };
    // ---- colour, vertex by vertex (relative to the skin or glove colour) ----
    const T = skinTones(skinHex), polish = !fem && !glove && lk.nails != null ? T.hex(lk.nails) : null; // (a boy's black polish)
    const colour = (x, y, z, nx, ny, nz, mA, out) => {
      let r = 1, g = 1, b = 1;
      const mul = (cr, cg, cb, w) => { if (w > 0) { r *= 1 + (cr - 1) * w; g *= 1 + (cg - 1) * w; b *= 1 + (cb - 1) * w; } };
      let bd = 1e9, B = null, bt = 0; // the nearest finger bone
      for (let q = 0; q < bones.length; q++) {
        const o = bones[q], dx = x - o.a.x, dy = y - o.a.y, dz = z - o.a.z;
        let t = (dx * o.d.x + dy * o.d.y + dz * o.d.z) / o.L; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = dx - o.d.x * o.L * t, ey = dy - o.d.y * o.L * t, ez = dz - o.d.z * o.L * t, dd = Math.sqrt(ex * ex + ey * ey + ez * ez) - (o.r0 + (o.r1 - o.r0) * t);
        if (dd < bd) { bd = dd; B = o; bt = t; }
      }
      const onF = B && bd < 0.003;
      // the palm and the insides of the fingers are paler (much paler on dark skin)
      const pal = onF ? clamp((nx * B.pal.x + ny * B.pal.y + nz * B.pal.z) * 1.4 - 0.15, 0, 1) : clamp(nx * 1.6 - 0.3, 0, 1) * sstep(0.006, -0.01, y);
      if (!glove) mul(T.palm[0], T.palm[1], T.palm[2], pal);
      // knuckles and finger joints: redder and darker on the back (leather wears pale there instead)
      let kn = 0;
      for (let q = 0; q < joints.length; q++) {
        const J = joints[q], dx = x - J.c.x, dy = y - J.c.y, dz = z - J.c.z, dd = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dd > J.r * 2.4) continue;
        kn = Math.max(kn, gauss(dd, J.r * 1.3) * clamp(0.25 - (nx * J.pal.x + ny * J.pal.y + nz * J.pal.z), 0, 1));
      }
      if (glove) mul(1.2, 1.17, 1.12, kn * 0.6); else if (fem) mul(1.0, 0.84, 0.87, kn * 0.75); else mul(0.96, 0.8, 0.78, kn * 0.9); // (a girl's go rosy, not raw)
      if (onF && B.tip) { const w = sstep(0.4, 1, bt) * 0.8; if (glove) mul(1.12, 1.1, 1.07, w); else if (fem) mul(1.0, 0.86, 0.89, w); else mul(1.0, 0.87, 0.85, w); } // fingertips: flushed, or scuffed
      if (glove) { // stitching down the sides of the fingers and three lines over the back of the hand
        if (onF) mul(0.6, 0.58, 0.56, sstep(0.86, 0.96, Math.abs(nx * B.ax.x + ny * B.ax.y + nz * B.ax.z)));
        else if (nx < -0.4) for (const zl of [-0.0095, 0.0095, 0.0275]) mul(0.68, 0.66, 0.64, gauss(z - zl, 0.0008) * sstep(-0.03, -0.045, y) * sstep(-0.085, -0.07, y));
      }
      if (veins.length && nx < -0.15) { // blue under the skin where the veins run
        let vd = 1e9; for (const pts of veins) for (let q = 0; q + 1 < pts.length; q++) vd = Math.min(vd, segD(x, y, z, pts[q], pts[q + 1]));
        mul(0.84, 0.88, 1.04, gauss(vd, 0.0026) * clamp(-nx * 1.5, 0, 1) * 0.6);
      }
      // soft shadow where the hand closes on itself
      const s2 = 0.0045, ao = clamp(f(x + nx * s2, y + ny * s2, z + nz * s2, mA) / s2, 0, 1);
      if (glove) { const k = lerp(0.5, 1, ao); r *= k; g *= k; b *= k; } else { r *= lerp(0.56, 1, ao); g *= lerp(0.42, 1, ao); b *= lerp(0.4, 1, ao); }
      // mottling, grime, and flecks of dried blood over the knuckles (a girl's skin: even, and only a little grime)
      const n1 = noise3(x * 160, y * 160, z * 160) - 0.5, mk = fem ? 0.5 : 1;
      r *= 1 + n1 * 0.09 * mk; g *= 1 + n1 * 0.13 * mk; b *= 1 + n1 * 0.13 * mk;
      mul(0.8, 0.74, 0.68, sstep(0.6, 0.78, noise3(x * 70 + 11, y * 70, z * 70)) * (0.4 + 0.6 * kn) * (fem ? 0.15 : 0.55));
      if (!glove && !fem && kn > 0.05) mul(0.5, 0.17, 0.15, sstep(0.78, 0.9, noise3(x * 280 + 37, y * 280, z * 280)) * sstep(0.5, 0.65, noise3(x * 45 + 5, y * 45, z * 45)) * clamp(kn * 1.6, 0, 1) * 0.85);
      let gls = 0; // how glossy (polish)
      if (onF && B.tip) for (let q = 0; q < nails.length; q++) { // nails: a pale half-moon at the base, a grimy free edge (or painted, and shiny)
        const N = nails[q], dn = evalP(N, x, y, z); if (dn > 0.0008) continue;
        const w = 1 - sstep(0.0001, 0.0008, dn), al = ((x - N.cx) * N.e3 + (y - N.cy) * N.e4 + (z - N.cz) * N.e5) / N.rb;
        const lu = sstep(-0.45, -0.75, al) * 0.5, fe = sstep(0.55, 0.85, al), k = lerp(0.7, 1, ao);
        if (polish) { const ed = 1 - 0.25 * fe; r = lerp(r, polish[0] * k * ed, w); g = lerp(g, polish[1] * k * ed, w); b = lerp(b, polish[2] * k * ed, w); gls = Math.max(gls, w); continue; }
        const cr = lerp(lerp(T.nail[0], T.nail[0] * 1.14, lu), T.dirt[0], fe), cg = lerp(lerp(T.nail[1], T.nail[1] * 1.16, lu), T.dirt[1], fe), cb = lerp(lerp(T.nail[2], T.nail[2] * 1.16, lu), T.dirt[2], fe);
        r = lerp(r, cr * k, w); g = lerp(g, cg * k, w); b = lerp(b, cb * k, w);
      }
      out[0] = r; out[1] = g; out[2] = b; out[3] = gls;
    };
    return { P, FULL, f, colour, infl, nailD, ringD, T };
  }

  // ---------------- surface nets ----------------
  // The field is sampled on a coarse grid first; only the coarse cells near the surface (and their neighbours) are sampled
  // finely, each with a short list of the primitives that can reach it. One vertex per fine cell the surface passes through,
  // pulled onto the surface along the gradient; one quad per grid edge the surface crosses.
  const EDG = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
  const OFF = [[-1, -1], [0, -1], [0, 0], [-1, 0]];
  function polygonise(M, h, withColour) {
    const P = M.P, f = M.f;
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (const p of P) { x0 = Math.min(x0, p.lx); y0 = Math.min(y0, p.ly); z0 = Math.min(z0, p.lz); x1 = Math.max(x1, p.hx); y1 = Math.max(y1, p.hy); z1 = Math.max(z1, p.hz); }
    const pad = 0.004 + M.infl; x0 -= pad; y0 -= pad; z0 -= pad; x1 += pad; y1 += pad; z1 += pad;
    const hc = 4 * h, NX = Math.ceil((x1 - x0) / hc), NY = Math.ceil((y1 - y0) / hc), NZ = Math.ceil((z1 - z0) / hc);
    const nx = NX * 4 + 1, ny = NY * 4 + 1, nz = NZ * 4 + 1, val = new Float32Array(nx * ny * nz).fill(NaN);
    const cx1 = NX + 1, cy1 = NY + 1, cz1 = NZ + 1, cv = new Float32Array(cx1 * cy1 * cz1);
    for (let k = 0; k < cz1; k++) for (let j = 0; j < cy1; j++) for (let i = 0; i < cx1; i++) {
      const v = f(x0 + i * hc, y0 + j * hc, z0 + k * hc, null);
      cv[(k * cy1 + j) * cx1 + i] = v; val[(k * 4 * ny + j * 4) * nx + i * 4] = v;
    }
    // a coarse cell can hold surface only if no corner is farther from the surface than the cell's diagonal
    const act = [], far = hc * 2.0;
    for (let K = 0; K < NZ; K++) for (let J = 0; J < NY; J++) for (let I = 0; I < NX; I++) {
      let neg = 0, mx = 0;
      for (let c = 0; c < 8; c++) { const v = cv[((K + (c >> 2)) * cy1 + J + ((c >> 1) & 1)) * cx1 + I + (c & 1)]; if (v < 0) neg++; const a = v < 0 ? -v : v; if (a > mx) mx = a; }
      if ((neg > 0 && neg < 8) || mx < far) act.push((K * NY + J) * NX + I);
    }
    // each coarse cell's short lists: the primitives whose boxes come near it (a longer one for the shadow samples)
    const R0 = hc * 0.87 + 1.8 * h + 0.0005, RA = R0 + 0.0048;
    let mask = null, maskA = null;
    const setMask = (cx, cy, cz) => {
      const near = (p, R) => { const dx = cx < p.lx ? p.lx - cx : cx > p.hx ? cx - p.hx : 0, dy = cy < p.ly ? p.ly - cy : cy > p.hy ? cy - p.hy : 0, dz = cz < p.lz ? p.lz - cz : cz > p.hz ? cz - p.hz : 0; return Math.sqrt(dx * dx + dy * dy + dz * dz) - p.k < R; };
      const list = (R) => ({ palm: M.FULL.palm.filter((p) => near(p, R)), digits: M.FULL.digits.map((ch) => ch.filter((p) => near(p, R))).filter((ch) => ch.length), ridge: M.FULL.ridge.filter((p) => near(p, R)) });
      mask = list(R0); maskA = list(RA);
    };
    const node = (i, j, k, m) => { const id = (k * ny + j) * nx + i; let v = val[id]; if (v !== v) v = val[id] = f(x0 + i * h, y0 + j * h, z0 + k * h, m); return v; };
    const cnx = nx - 1, cny = ny - 1, cnz = nz - 1, cellV = new Int32Array(cnx * cny * cnz).fill(-1);
    const pos = [], nor = [], col = [], shine = [], cvv = new Float64Array(8), g3 = [0, 0, 0], rgb = [1, 1, 1, 0], E = h * 0.3, iE = 1 / (4 * E);
    const grad = (x, y, z, m) => {
      const a = f(x + E, y - E, z - E, m), b = f(x - E, y - E, z + E, m), c = f(x - E, y + E, z - E, m), d = f(x + E, y + E, z + E, m);
      g3[0] = (a - b - c + d) * iE; g3[1] = (-a - b + c + d) * iE; g3[2] = (-a + b - c + d) * iE;
    };
    const vert = (i, j, k, m, mA) => {
      const cid = (k * cny + j) * cnx + i; if (cellV[cid] >= 0) return cellV[cid];
      let neg = 0;
      for (let c = 0; c < 8; c++) { const v = node(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2), m); cvv[c] = v; if (v < 0) neg++; }
      if (neg === 0 || neg === 8) return -1;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (let e = 0; e < 12; e++) {
        const a = EDG[e * 2], b = EDG[e * 2 + 1], va = cvv[a], vb = cvv[b];
        if ((va < 0) === (vb < 0)) continue;
        const t = va / (va - vb), ax = a & 1, ay = (a >> 1) & 1, az = a >> 2;
        sx += ax + t * ((b & 1) - ax); sy += ay + t * (((b >> 1) & 1) - ay); sz += az + t * ((b >> 2) - az); n++;
      }
      let px = x0 + (i + sx / n) * h, py = y0 + (j + sy / n) * h, pz = z0 + (k + sz / n) * h;
      grad(px, py, pz, m); // one gradient: it pulls the vertex onto the surface and gives the normal
      const dv = f(px, py, pz, m), gl = g3[0] * g3[0] + g3[1] * g3[1] + g3[2] * g3[2];
      if (gl > 1e-10) { let s = dv / gl; const mv = Math.abs(s) * Math.sqrt(gl); if (mv > 0.6 * h) s *= (0.6 * h) / mv; px -= g3[0] * s; py -= g3[1] * s; pz -= g3[2] * s; }
      const l = Math.sqrt(gl) || 1, vx = g3[0] / l, vy = g3[1] / l, vz = g3[2] / l, id = pos.length / 3;
      pos.push(px, py, pz); nor.push(vx, vy, vz);
      if (withColour) { M.colour(px, py, pz, vx, vy, vz, mA, rgb); col.push(rgb[0], rgb[1], rgb[2]); shine.push(rgb[3]); }
      cellV[cid] = id; return id;
    };
    for (const id of act) {
      const I = id % NX, J = ((id / NX) | 0) % NY, K = (id / (NX * NY)) | 0;
      setMask(x0 + (I + 0.5) * hc, y0 + (J + 0.5) * hc, z0 + (K + 0.5) * hc);
      for (let o = 0; o < 8; o++) { // each eighth of the cell: sampled finely only if the surface can reach it
        const oi = 4 * I + (o & 1) * 2, oj = 4 * J + ((o >> 1) & 1) * 2, ok = 4 * K + (o >> 2) * 2;
        let neg = 0, mx = 0;
        for (let c = 0; c < 8; c++) { const v = node(oi + 2 * (c & 1), oj + 2 * ((c >> 1) & 1), ok + 2 * (c >> 2), mask); if (v < 0) neg++; const a = v < 0 ? -v : v; if (a > mx) mx = a; }
        if (!((neg > 0 && neg < 8) || mx < 4 * h)) continue;
        for (let k = ok; k < ok + 2; k++) for (let j = oj; j < oj + 2; j++) for (let i = oi; i < oi + 2; i++) vert(i, j, k, mask, maskA);
      }
    }
    const idx = [], cell = [0, 0, 0], q = [0, 0, 0, 0];
    const d2 = (a, b) => { const dx = pos[a * 3] - pos[b * 3], dy = pos[a * 3 + 1] - pos[b * 3 + 1], dz = pos[a * 3 + 2] - pos[b * 3 + 2]; return dx * dx + dy * dy + dz * dz; };
    const quad = (a, b, c, d) => { if (d2(a, c) <= d2(b, d)) idx.push(a, b, c, a, c, d); else idx.push(a, b, d, b, c, d); };
    for (const id of act) {
      const I = id % NX, J = ((id / NX) | 0) % NY, K = (id / (NX * NY)) | 0;
      for (let k = 4 * K; k < 4 * K + 4; k++) for (let j = 4 * J; j < 4 * J + 4; j++) for (let i = 4 * I; i < 4 * I + 4; i++) {
        const v0 = val[(k * ny + j) * nx + i]; if (v0 !== v0) continue;
        for (let a = 0; a < 3; a++) {
          const v1 = val[((k + (a === 2 ? 1 : 0)) * ny + j + (a === 1 ? 1 : 0)) * nx + i + (a === 0 ? 1 : 0)];
          if (v1 !== v1 || (v0 < 0) === (v1 < 0)) continue;
          const b = (a + 1) % 3, c = (a + 2) % 3; let ok = true;
          for (let s = 0; s < 4 && ok; s++) {
            cell[0] = i; cell[1] = j; cell[2] = k; cell[b] += OFF[s][0]; cell[c] += OFF[s][1];
            if (cell[0] < 0 || cell[1] < 0 || cell[2] < 0 || cell[0] >= cnx || cell[1] >= cny || cell[2] >= cnz) { ok = false; break; }
            let vi = cellV[(cell[2] * cny + cell[1]) * cnx + cell[0]];
            if (vi < 0) vi = vert(cell[0], cell[1], cell[2], null, null);
            if (vi < 0) ok = false; else q[s] = vi;
          }
          if (!ok) continue;
          if (v0 < 0) quad(q[0], q[1], q[2], q[3]); else quad(q[3], q[2], q[1], q[0]);
        }
      }
    }
    const geo = new THREE.BufferGeometry(), nv = pos.length / 3;
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    if (withColour) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('gloss', new THREE.Float32BufferAttribute(withColour ? shine : new Float32Array(nv), 1));
    geo.setAttribute('uv', new THREE.BufferAttribute(boxUV(pos, nor), 2));
    geo.setIndex(idx); geo.computeBoundingSphere();
    return geo;
  }
  // box-projected uvs (25 to the metre) for materials with a plain texture map
  function boxUV(pos, nor) {
    const nv = pos.length / 3, uv = new Float32Array(nv * 2);
    for (let v = 0; v < nv; v++) {
      const ax = Math.abs(nor[v * 3]), ay = Math.abs(nor[v * 3 + 1]), az = Math.abs(nor[v * 3 + 2]);
      const U = ax >= ay && ax >= az ? pos[v * 3 + 2] : pos[v * 3], V = ax >= ay && ax >= az ? pos[v * 3 + 1] : ay >= az ? pos[v * 3 + 2] : pos[v * 3 + 1];
      uv[v * 2] = U * 25; uv[v * 2 + 1] = V * 25;
    }
    return uv;
  }

  // ---------------- nails a girl can paint, and her ring ----------------
  // Her nails are real plates laid over the fingertips, not melted into the field: longer and almond-shaped, standing free
  // past the tips, sunk at the cuticle and down the sides, painted in her colour (the ring finger in her second one) and
  // shiny; or bare, clean and pink with a pale free edge. Her ring is a thin band round the ring finger's first bone.
  function plates(M, lk) {
    const T = M.T, B = { pos: [], nor: [], col: [], gl: [], idx: [] };
    const fieldOf = (dig) => { const L = { palm: [], digits: [M.FULL.digits[dig]], ridge: [] }; return (x, y, z) => M.f(x, y, z, L); };
    const surfR = (fn, c, d) => { // from the bone straight out to the skin
      let a = 0, b = 0;
      for (let i = 1; i <= 64; i++) { b = i * 0.0004; if (fn(c.x + d.x * b, c.y + d.y * b, c.z + d.z * b) > 0) break; a = b; }
      for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (fn(c.x + d.x * m, c.y + d.y * m, c.z + d.z * m) > 0) b = m; else a = m; }
      return (a + b) / 2;
    };
    const vtx = (p, n, c, g) => { B.pos.push(p.x, p.y, p.z); B.nor.push(n.x, n.y, n.z); B.col.push(c[0], c[1], c[2]); B.gl.push(g); return B.pos.length / 3 - 1; };
    const tri = (a, b, c) => { // wound to face the way its vertex normals do
      const P = B.pos, N = B.nor, ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
      const s = (uy * vz - uz * vy) * (N[a * 3] + N[b * 3] + N[c * 3]) + (uz * vx - ux * vz) * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) + (ux * vy - uy * vx) * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]);
      if (s >= 0) B.idx.push(a, b, c); else B.idx.push(a, c, b);
    };
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    // the outline, as a fraction of the full width along the nail: a rounded cuticle, straight sides, an almond tip
    const wid = (a) => (a < 0.16 ? 0.42 + 0.58 * Math.sqrt(1 - ((0.16 - a) / 0.16) ** 2) : a < 0.58 ? 1 : Math.pow(Math.max(0, 1 - Math.pow((a - 0.58) / 0.42, 2.2)), 0.6));
    const white = T.rel(0.95, 0.92, 0.89), under = T.rel(0.9, 0.84, 0.82);
    for (const N of M.nailD) {
      const fn = fieldOf(N.dig), NA = 14, NB = 9, s0 = N.L * 0.28, sK = N.Lc, s1 = N.Lc + N.rt * 0.45 + N.ext, th = 0.00045;
      const pc = N.acc && lk.nails2 != null ? lk.nails2 : lk.nails, C = pc != null ? T.hex(pc) : null, g0 = C ? 1 : 0.55;
      const dirAt = (phi) => N.dor.clone().multiplyScalar(Math.cos(phi)).addScaledVector(N.side, Math.sin(phi));
      const top = [], nrm = [], cm = new V3();
      for (let i = 0; i < NA; i++) {
        const a = i / (NA - 1), s = s0 + (s1 - s0) * a, w = Math.max(0.06, wid(a)), row = [], on = 1 - sstep(sK - 0.0015, sK + 0.0015, s);
        for (let j = 0; j < NB; j++) {
          const b = -1 + (2 * j) / (NB - 1), d = dirAt(b * N.phi * w);
          const lift = -0.00032 + 0.0007 * sstep(0, 0.12, a) - 0.00045 * sstep(0.7, 1, Math.abs(b)) * on; // sunk at the cuticle and the sides
          const c = N.J.clone().addScaledVector(N.D, Math.min(s, sK)), p = c.clone().addScaledVector(d, surfR(fn, c, d) + lift);
          if (s > sK) { const e = (s - sK) / (s1 - sK); p.addScaledVector(N.D, s - sK).addScaledVector(N.dor, -0.0008 * e * e); } // past the tip it carries on, curving down a little
          row.push(p); cm.add(p);
        }
        top.push(row);
      }
      cm.divideScalar(NA * NB);
      for (let i = 0; i < NA; i++) {
        const r = [];
        for (let j = 0; j < NB; j++) {
          const pa = top[Math.min(NA - 1, i + 1)][j], pb = top[Math.max(0, i - 1)][j], qa = top[i][Math.min(NB - 1, j + 1)], qb = top[i][Math.max(0, j - 1)];
          const n = new V3().crossVectors(pa.clone().sub(pb), qa.clone().sub(qb)), out = dirAt((-1 + (2 * j) / (NB - 1)) * N.phi);
          if (n.lengthSq() < 1e-14) n.copy(out); n.normalize(); if (n.dot(out) < 0) n.negate();
          r.push(n);
        }
        nrm.push(r);
      }
      const colAt = (i, j) => {
        const a = i / (NA - 1), b = -1 + (2 * j) / (NB - 1), s = s0 + (s1 - s0) * a, k = 1 - 0.14 * sstep(0.55, 1, Math.abs(b));
        let c = C;
        if (!c) { const e = sstep(sK + 0.0002, sK + 0.0014, s); c = [lerp(T.nail[0] * 1.06, white[0], e), lerp(T.nail[1] * 0.98, white[1], e), lerp(T.nail[2] * 1.02, white[2], e)]; }
        return [c[0] * k, c[1] * k, c[2] * k];
      };
      const it = [], ib = [];
      for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) it.push(vtx(top[i][j], nrm[i][j], colAt(i, j), g0));
      for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) ib.push(vtx(top[i][j].clone().addScaledVector(nrm[i][j], -th), nrm[i][j].clone().negate(), C ? [C[0] * 0.8, C[1] * 0.8, C[2] * 0.8] : under, 0.25));
      for (let i = 0; i + 1 < NA; i++) for (let j = 0; j + 1 < NB; j++) {
        const q = i * NB + j;
        quad(it[q], it[q + 1], it[q + NB + 1], it[q + NB]); quad(ib[q], ib[q + NB], ib[q + NB + 1], ib[q + 1]);
      }
      // the rim, all the way round its edge
      const loop = [];
      for (let j = 0; j < NB; j++) loop.push([0, j]);
      for (let i = 1; i < NA; i++) loop.push([i, NB - 1]);
      for (let j = NB - 2; j >= 0; j--) loop.push([NA - 1, j]);
      for (let i = NA - 2; i >= 1; i--) loop.push([i, 0]);
      const rt = [], rb = [];
      for (const [i, j] of loop) {
        const p = top[i][j], n = nrm[i][j], o = p.clone().sub(cm); o.addScaledVector(n, -o.dot(n)); if (o.lengthSq() < 1e-14) o.copy(N.D); o.normalize();
        const c = colAt(i, j);
        rt.push(vtx(p, o, [c[0] * 0.92, c[1] * 0.92, c[2] * 0.92], g0)); rb.push(vtx(p.clone().addScaledVector(n, -th), o, [c[0] * 0.85, c[1] * 0.85, c[2] * 0.85], g0));
      }
      for (let k = 0; k < loop.length; k++) { const k1 = (k + 1) % loop.length; quad(rt[k], rt[k1], rb[k1], rb[k]); }
    }
    const R = M.ringD;
    if (R && lk.ring != null) { // a thin band, rounded on top, its inside pressed into the finger
      const fn = fieldOf(R.dig), NR = 30, prof = [[-1, -0.5], [-1, 0.45], [-0.62, 1], [0.62, 1], [1, 0.45], [1, -0.5]], hw = 0.0014, ht = 0.00095, C = T.hex(lk.ring);
      const c0 = R.J.clone().addScaledVector(R.D, R.s), rows = [];
      for (let k = 0; k < NR; k++) {
        const ph = (k / NR) * TAU, d = R.dor.clone().multiplyScalar(Math.cos(ph)).addScaledVector(R.side, Math.sin(ph)), r = surfR(fn, c0, d);
        rows.push(prof.map(([u, v]) => vtx(c0.clone().addScaledVector(R.D, u * hw).addScaledVector(d, r + v * ht), R.D.clone().multiplyScalar(u * 0.9).addScaledVector(d, v * 0.9 + 0.25).normalize(),
          [C[0] * (0.9 + 0.1 * v), C[1] * (0.9 + 0.1 * v), C[2] * (0.9 + 0.1 * v)], 1)));
      }
      for (let k = 0; k < NR; k++) { const A = rows[k], Bq = rows[(k + 1) % NR]; for (let q = 0; q + 1 < prof.length; q++) quad(A[q], A[q + 1], Bq[q + 1], Bq[q]); }
    }
    return B;
  }
  // add the plates to a hand's surface
  function addPlates(g, B) {
    if (!B.idx.length) return g;
    const n0 = g.attributes.position.count;
    const cat = (name, add, k) => { const a = g.attributes[name].array, o = new Float32Array(a.length + add.length); o.set(a); o.set(add, a.length); g.setAttribute(name, new THREE.BufferAttribute(o, k)); };
    cat('position', B.pos, 3); cat('normal', B.nor, 3); cat('color', B.col, 3); cat('gloss', B.gl, 1); cat('uv', boxUV(B.pos, B.nor), 2);
    const ix = Array.from(g.index.array); for (const i of B.idx) ix.push(i + n0);
    g.setIndex(ix); g.computeBoundingSphere(); return g;
  }
  // a girl's hand is smaller and slimmer than a boy's: the fingers and palm scaled about the point the hand holds things by
  // (inside the curled fingers, where the game puts the grip, the bottle or the handguard), so it still closes round them,
  // and the wrist about the wrist, so it still meets the forearm; the two blend over the palm
  // (the wrist a little fuller than the rest, so a bent wrist still hides the end of the forearm)
  const FEM = [0.89, 0.92, 0.86], FEM_W = [0.93, 0.93, 0.89], PIVOT = { grip: [0.03, -0.066, 0], cup: [0.036, -0.08, 0], fist: [0.026, -0.08, 0], support: [0.0165, -0.09, 0] };
  function femScale(g, S, Sw, c) {
    const p = g.attributes.position.array, n = g.attributes.normal.array, A = [0, 0, 0], d = [0, 0, 0], s = [0, 0, 0];
    for (let i = 0; i < p.length; i += 3) {
      const y = p[i + 1], t = c[1] < 0 ? clamp((y - c[1]) / -c[1], 0, 1) : 1, w = t * t * (3 - 2 * t), w1 = c[1] < 0 ? (6 * t * (1 - t)) / -c[1] : 0;
      for (let k = 0; k < 3; k++) { A[k] = c[k] + (p[i + k] - c[k]) * S[k]; const B = p[i + k] * Sw[k]; d[k] = (B - A[k]) * w1; s[k] = S[k] + (Sw[k] - S[k]) * w; p[i + k] = A[k] + (B - A[k]) * w; }
      // normals through the same stretch: diagonal s, plus the change along y where the two scalings meet
      const nx = n[i] / s[0], nz = n[i + 2] / s[2], ny = (n[i + 1] - d[0] * nx - d[2] * nz) / (s[1] + d[1]), l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      n[i] = nx / l; n[i + 1] = ny / l; n[i + 2] = nz / l;
    }
    g.computeBoundingSphere(); return g;
  }
  // scale by (sx, sy, sz) and move by ty; a mirror turns the triangles round so they still face out
  function xform(g, sx, sy, ty, sz = 1) {
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) {
      p[i] *= sx; p[i + 1] = p[i + 1] * sy + ty; p[i + 2] *= sz;
      const a = n[i] / sx, b = n[i + 1] / sy, c = n[i + 2] / sz, l = Math.sqrt(a * a + b * b + c * c) || 1; n[i] = a / l; n[i + 1] = b / l; n[i + 2] = c / l;
    }
    if (sx * sy * sz < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
    g.computeBoundingSphere(); return g;
  }

  // ---------------- tubes: forearms, sleeves, upper arms ----------------
  // A tube is a list of rings along the arm (y = -u, u measured from the wrist toward the elbow); normals come from the
  // neighbouring points, so every fold and bump shades. A ring with scale 0 closes the tube.
  // (a ring may give every point its own height, yv, and its own shine, g)
  const newG = () => ({ pos: [], nor: [], col: [], uv: [], gl: [], idx: [], groups: [] });
  function tube(G, rings, NT, mat) {
    const base = G.pos.length / 3, nr = rings.length, W = NT + 1, Q = [];
    for (let i = 0; i < nr; i++) { const R = rings[i]; for (let j = 0; j <= NT; j++) { const jj = j % NT; Q.push(R.x[jj], R.yv ? R.yv[jj] : R.y, R.z[jj]); } }
    const at = (i, j) => (i * W + j) * 3;
    for (let i = 0; i < nr; i++) for (let j = 0; j <= NT; j++) {
      const jm = j === 0 ? NT - 1 : j - 1, jp = j === NT ? 1 : j + 1, a = at(i, jp), b = at(i, jm), c = at(Math.min(nr - 1, i + 1), j), d = at(Math.max(0, i - 1), j);
      const tx = Q[a] - Q[b], ty = Q[a + 1] - Q[b + 1], tz = Q[a + 2] - Q[b + 2], sx = Q[c] - Q[d], sy = Q[c + 1] - Q[d + 1], sz = Q[c + 2] - Q[d + 2];
      let nx = ty * sz - tz * sy, ny = tz * sx - tx * sz, nz = tx * sy - ty * sx, l = Math.sqrt(nx * nx + ny * ny + nz * nz);
      const o = at(i, j);
      if (l < 1e-12) { const e = at(i === 0 ? 1 : nr - 2, j); nx = 0; nz = 0; ny = Q[o + 1] - Q[e + 1]; l = Math.abs(ny) || 1; } // a pole: along the axis
      G.pos.push(Q[o], Q[o + 1], Q[o + 2]); G.nor.push(nx / l, ny / l, nz / l);
      const R = rings[i], cc = R.c ? R.c(j % NT) : null;
      G.col.push(cc ? cc[0] : 1, cc ? cc[1] : 1, cc ? cc[2] : 1); G.uv.push(j / NT, R.v); G.gl.push(R.g || 0);
    }
    const start = G.idx.length;
    for (let i = 0; i + 1 < nr; i++) for (let j = 0; j < NT; j++) { const a = base + i * W + j, b = a + W; G.idx.push(a, a + 1, b, a + 1, b + 1, b); }
    G.groups.push([start, G.idx.length - start, mat]);
  }
  function toGeo(G, groups) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(G.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(G.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(G.uv, 2));
    g.setAttribute('gloss', new THREE.Float32BufferAttribute(G.gl, 1));
    g.setIndex(G.idx);
    if (groups) { // (runs in the same material drawn at once: a string of beads is one draw, not twenty)
      let last = null;
      for (const [s, c, m] of G.groups) { if (last && last.materialIndex === m && last.start + last.count === s) last.count += c; else { g.addGroup(s, c, m); last = g.groups[g.groups.length - 1]; } }
    }
    g.computeBoundingSphere(); return g;
  }
  // a rounded-off end: from a pole to a full ring (in), or from a full ring to a pole (out)
  const capIn = (u0, rc, fn) => { const r = []; for (let q = 0; q <= 5; q++) { const a = (q / 5) * (PI / 2); r.push(fn(u0 - rc * Math.cos(a), Math.sin(a))); } return r; };
  const capOut = (u1, rc, fn) => { const r = []; for (let q = 1; q <= 5; q++) { const a = (q / 5) * (PI / 2); r.push(fn(u1 + rc * Math.sin(a), Math.cos(a))); } return r; };
  const span = (u0, u1, step, fn) => { const r = []; let u = u0; while (u < u1 - 1e-6) { r.push(fn(u)); u += step(u); } r.push(fn(u1)); return r; };
  // a superellipse round the arm: t 0 the palm side (+x), PI/2 the thumb side (+z), PI the back, 3PI/2 the little-finger side
  const sec = (a, b, n, t, out) => { const c = Math.cos(t), s = Math.sin(t), e = 2 / n; out[0] = b * (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), e); out[1] = a * (s < 0 ? -1 : 1) * Math.pow(Math.abs(s), e); };
  const push = (out, d) => { const l = Math.sqrt(out[0] * out[0] + out[1] * out[1]) || 1; out[0] += (out[0] / l) * d; out[1] += (out[1] / l) * d; };
  // the forearm: half its width (thumb to little finger) and half its depth (palm to back), from the wrist to the elbow
  const FA = spline([[0, 0.0272], [0.03, 0.0282], [0.08, 0.0312], [0.15, 0.0368], [0.22, 0.0418], [0.28, 0.043], [0.34, 0.0405]]);
  const FB = spline([[0, 0.0186], [0.03, 0.0201], [0.08, 0.0236], [0.15, 0.029], [0.22, 0.0342], [0.28, 0.0358], [0.34, 0.035]]);
  const FN = spline([[0, 2.7], [0.06, 2.45], [0.14, 2.1], [0.3, 2.0]]); // flat-sided at the wrist, round toward the elbow
  const RIB = ['hoodie', 'track', 'varsity', 'windbreaker', 'knit', 'sweater', 'fleece', 'jersey', 'cathoodie', 'xmas', 'tale_hdplain', 'tale_hdclock', 'tale_hdbolt', 'tale_hdgrin', 'tale_hdcat', 'tale_hdzip', 'tale_gohood', 'tale_goknit', 'tale_crhoodie', 'tale_crvoid'];
  // bare skin: the flat oval wrist, the knob of the ulna, the muscles toward the elbow (a girl's narrower at the wrist, the
  // muscles and the wrist bone softer)
  const scA = (fem, u) => (fem ? 0.85 + 0.05 * sstep(0, 0.14, u) : 1);
  const skinShape = (fem) => {
    const m = fem ? 0.6 : 1, kb = fem ? 0.0017 : 0.0026;
    return (u, t, out) => { // (a girl's tapers into her slimmer hand, so its end stays inside it when the wrist bends)
      const sc = scA(fem, u) * (fem ? 1 - 0.18 * (1 - sstep(-0.004, 0.014, u)) : 1);
      sec(FA(u) * sc, FB(u) * sc, FN(u), t, out);
      push(out, sc * (kb * gauss(angD(t, 3.95), 0.45) * gauss(u - 0.006, 0.01) + m * 0.0055 * gauss(angD(t, 1.95), 0.7) * sstep(0.1, 0.26, u)
        + m * 0.0035 * gauss(angD(t, 0.15), 0.85) * sstep(0.12, 0.28, u) - m * 0.0014 * gauss(angD(t, 4.35), 0.32) * sstep(0.06, 0.2, u)));
    };
  };
  // o: { sleeves: 'long' | 'bare', glove, rib (a knitted cuff), fem, skin, tp (third person: elbow at the top, 25 cm long),
  // paws (a girl's knitted sleeves come down further), wrist (what she wears round a bare wrist: wristBits) }
  // First person: the wrist at the origin and the elbow 34 cm down -y, the palm side +x and the thumb side -z (a right arm; a
  // left one is its mirror image), so turned to follow the hand it is the same arm; groups 0 skin, 1 sleeve, 2 glove, 3 what
  // she wears round her wrist. Third person: in the hand's own frame (the elbow above), one material, no groups.
  function forearm(side, o = {}) {
    const tp = !!o.tp, fem = !!o.fem, long = o.sleeves === 'long', glove = !!o.glove && !tp, rib = !!o.rib, paws = !!o.paws && long && !tp && !glove;
    const wr = !tp && !long && !glove && o.wrist ? o.wrist : null;
    const key = ['fa', side < 0 ? 0 : 1, tp ? 1 : 0, fem ? 1 : 0, long ? 1 : 0, glove ? 1 : 0, rib ? 1 : 0, tp ? 0 : o.skin, paws ? 1 : 0, wr ? wr.kind + ':' + wr.c.join(',') : ''].join('|');
    if (CACHE[key]) return CACHE[key];
    const sc = fem ? 0.9 : 1, NT = tp ? 28 : 72, dens = tp ? 2.6 : 1, c0 = tp ? 0.018 : paws ? 0.011 : 0.024, cw = rib ? 0.026 : 0.02, g1 = 0.05;
    const G = newG(), tmp = [0, 0], T = skinTones(o.skin === undefined ? 0xc8a080 : o.skin);
    const ang = (j) => (j / NT) * TAU;
    const skinPt = skinShape(fem);
    const skinCol = (u, t, x, y, z) => {
      let r = 1, g = 1, b = 1;
      const pal = clamp(Math.cos(t) * 1.4 - 0.3, 0, 1) * (1 - sstep(0.015, 0.09, u)) * 0.6; // the inside of the wrist is paler
      r *= lerp(1, T.palm[0], pal); g *= lerp(1, T.palm[1], pal); b *= lerp(1, T.palm[2], pal);
      const v1 = gauss(angD(t, 0.62 + 0.2 * Math.sin(u * 24)), 0.11) * sstep(-0.005, 0.03, u) * (1 - sstep(0.14, 0.24, u)); // veins up the inside of the wrist
      const v2 = gauss(angD(t, 2.45 + 0.25 * Math.sin(u * 17 + 1)), 0.12) * sstep(0.005, 0.035, u) * (1 - sstep(0.12, 0.2, u)) * 0.8; // and over the back
      const vv = Math.max(v1, v2) * (fem ? 0.3 : 0.7); r *= 1 - 0.16 * vv; g *= 1 - 0.11 * vv; b *= 1 + 0.03 * vv;
      if (!fem) { const hz = sstep(0.025, 0.08, u) * clamp(-Math.cos(t) * 1.3 - 0.1, 0, 1) * (0.4 + 0.6 * noise3(x * 300, y * 300, z * 300)); r *= 1 - 0.1 * hz; g *= 1 - 0.12 * hz; b *= 1 - 0.13 * hz; } // hair
      const n1 = noise3(x * 150 + 3, y * 150, z * 150) - 0.5; r *= 1 + n1 * 0.08; g *= 1 + n1 * 0.11; b *= 1 + n1 * 0.11;
      const gr = sstep(0.62, 0.8, noise3(x * 60 + 9, y * 60, z * 60)); r *= 1 - 0.2 * gr; g *= 1 - 0.25 * gr; b *= 1 - 0.3 * gr;
      let sh = 1; // the shadow under a cuff
      if (long) sh = 1 - 0.45 * sstep(c0 - 0.016, c0 + 0.001, u);
      if (glove) sh *= 1 - 0.4 * (1 - sstep(g1, g1 + 0.012, u));
      return [r * sh, g * sh, b * sh];
    };
    const skinRing = (u, s) => {
      const x = new Float64Array(NT), z = new Float64Array(NT), up = clamp(u, 0, 0.34);
      for (let j = 0; j < NT; j++) { skinPt(up, ang(j), tmp); x[j] = tmp[0] * s; z[j] = tmp[1] * s; }
      return { y: -u, x, z, v: 1 - u / 0.36, c: tp ? null : (j) => skinCol(up, ang(j), x[j], -u, z[j]) };
    };
    // ---- the sleeve: ease over the arm, a cuff (knitted ribs, or a stitched hem), the folds it bunches into above it ----
    const R = rng(side < 0 ? 11 : 23), folds = [];
    let uf = c0 + cw + 0.008;
    for (let i = 0; i < (tp ? 3 : 5); i++) { folds.push({ u: uf, w: 0.0042 + R() * 0.002, A: (0.0024 + R() * 0.0012) * (tp ? 1.3 : 1), th: R() * TAU, span: 2.4 + R() * 1.8, wav: 0.003 + R() * 0.004, ph: R() * TAU, sl: (R() - 0.5) * 0.012 }); uf += 0.013 + R() * 0.008; }
    for (let i = 0; i < (tp ? 1 : 3); i++) folds.push({ u: 0.13 + i * 0.055 + R() * 0.02, w: 0.0065, A: 0.002, th: R() * TAU, span: 1.5 + R() * 0.8, wav: 0, ph: 0, sl: 0.03 + R() * 0.02 });
    const foldF = (u, t) => {
      let s = 0;
      for (const F of folds) {
        const dt = angD(t, F.th), win = Math.exp(-Math.pow(Math.abs(dt) / (F.span / 2), 4)); if (win < 0.01) continue;
        s += F.A * win * gauss(u - (F.u + F.sl * dt + F.wav * Math.sin(2 * t + F.ph)), F.w);
      }
      return s * sc * sstep(c0 + cw - 0.004, c0 + cw + 0.006, u);
    };
    const e0 = rib ? 0.0045 : 0.0062, e1 = rib ? 0.0098 : 0.0092;
    const sleevePt = (u, t, off, withFolds, out) => {
      const ease = e0 + (e1 - e0) * sstep(c0 + cw - 0.004, c0 + cw + 0.045, u) + 0.003 * sstep(0.12, 0.3, u), k = scA(fem, u);
      sec(FA(u) * k + (ease + off) * sc, FB(u) * k + (ease * 0.92 + off) * sc, 2.0, t, out);
      let d = withFolds ? foldF(u, t) : 0;
      if (rib && u < c0 + cw + 0.002) d += 0.00055 * sc * Math.cos(44 * t) * sstep(c0 + cw + 0.002, c0 + cw - 0.003, u);
      if (d) push(out, d);
    };
    const sleeveCol = (u, t, part, x, y, z) => {
      if (part === 0) return [0.3, 0.29, 0.28]; // the dark inside
      if (part === 1) return [0.74, 0.74, 0.74]; // the rolled edge
      let c = 0.83 + 0.17 * clamp(foldF(u, t) / (0.0026 * sc), 0, 1);
      if (!rib) c *= 1 - 0.3 * gauss(u - (c0 + 0.017), 0.0008); else if (u < c0 + cw) c *= 0.92 + 0.08 * Math.cos(44 * t);
      c *= 0.94 + 0.12 * noise3(x * 90 + 1, y * 90, z * 90);
      return [c, c, c];
    };
    const sleeveRing = (u, off, s, part) => {
      const x = new Float64Array(NT), z = new Float64Array(NT), up = Math.min(u, 0.34);
      for (let j = 0; j < NT; j++) { sleevePt(up, ang(j), off, part === 2, tmp); x[j] = tmp[0] * s; z[j] = tmp[1] * s; }
      return { y: -u, x, z, v: 1 - u / 0.36, c: tp ? null : (j) => sleeveCol(up, ang(j), part, x[j], -u, z[j]) };
    };
    const sleeveRings = () => {
      const r = [];
      for (let q = 0; q < 4; q++) r.push(sleeveRing(c0 + 0.026 - q * 0.008, -0.0019, 1, 0)); // the lining, up inside
      for (let q = 0; q <= 4; q++) { const a = -PI / 2 - (q / 4) * PI; r.push(sleeveRing(c0 + 0.001 + 0.001 * Math.cos(a), -0.00095 + 0.00095 * Math.sin(a), 1, 1)); } // round the edge
      return r.concat(span(c0 + 0.0025, 0.34, (u) => (u < c0 + 0.15 ? 0.0016 : 0.0016 + 0.04 * (u - c0 - 0.15)) * dens, (u) => sleeveRing(u, 0, 1, 2)),
        capOut(0.34, tp ? 0.04 : 0.02, (u, s) => sleeveRing(u, 0, s, 2))); // third person: a round elbow, so a bent arm shows no flat end
    };
    // ---- a glove's gauntlet over the wrist ----
    const glovePt = (u, t, off, out) => { skinPt(clamp(u, 0, 0.34), t, out); push(out, 0.0019 * sc + off + 0.0011 * sstep(g1 - 0.014, g1 - 0.002, u)); };
    const gloveRing = (u, off, s, part) => {
      const x = new Float64Array(NT), z = new Float64Array(NT);
      for (let j = 0; j < NT; j++) { glovePt(u, ang(j), off, tmp); x[j] = tmp[0] * s; z[j] = tmp[1] * s; }
      const c = (j) => { if (part === 0) return [0.32, 0.32, 0.32]; const k = (part === 1 ? 1.15 : 1) * (0.92 + 0.14 * noise3(x[j] * 120, -u * 120, z[j] * 120)) * (1 - 0.25 * gauss(u - 0.004, 0.006) * clamp(Math.cos(ang(j)), 0, 1)); return [k, k, k]; };
      return { y: -u, x, z, v: 1 - u / 0.36, c };
    };
    const step = (u) => (0.0022 + 0.03 * Math.max(0, u)) * dens;
    if (tp) {
      if (long) tube(G, sleeveRings(), NT, 0);
      else tube(G, [...capIn(0, 0.011, (u, s) => skinRing(u, s)), ...span(0.0022, 0.34, step, (u) => skinRing(u, 1)), ...capOut(0.34, 0.036, (u, s) => skinRing(u, s))], NT, 0);
    } else {
      if (glove) {
        const gr = [...capIn(0, 0.011, (u, s) => gloveRing(u, 0, s, 2)), ...span(0.0022, long ? g1 + 0.004 : g1 - 0.001, step, (u) => gloveRing(u, 0, 1, 2))];
        if (!long) { for (let q = 1; q <= 4; q++) { const a = PI / 2 - (q / 4) * PI; gr.push(gloveRing(g1 - 0.001 + 0.001 * Math.cos(a), -0.00095 + 0.00095 * Math.sin(a), 1, 1)); } gr.push(gloveRing(g1 - 0.012, -0.0019, 1, 0)); }
        tube(G, gr, NT, 2);
        if (!long) tube(G, [...span(g1 - 0.014, 0.34, step, (u) => skinRing(u, 1)), ...capOut(0.34, 0.016, (u, s) => skinRing(u, s))], NT, 0);
      } else tube(G, [...capIn(0, fem ? 0.007 : 0.011, (u, s) => skinRing(u, s)), ...span(0.0022, long ? c0 + 0.03 : 0.34, step, (u) => skinRing(u, 1)), ...(long ? [] : capOut(0.34, 0.016, (u, s) => skinRing(u, s)))], NT, 0);
      if (long) tube(G, sleeveRings(), NT, 1);
      if (wr) wristBits(G, wr, fem, false, 3);
    }
    const g = toGeo(G, !tp);
    if (tp) xform(g, side > 0 ? -1 : 1, -0.25 / 0.34, -0.25); // the elbow at the top, the wrist 25 cm below
    else xform(g, side > 0 ? -1 : 1, 1, 0, -1);
    return (CACHE[key] = g);
  }
  // What she wears round a bare wrist, coloured as it is (not as a tint of the skin): a scrunchie (a fat ring of gathered
  // fabric that swells and pinches all the way round), a hair tie, a string of beads, or striped knitted arm warmers.
  // w: { kind: 'scrunchie' | 'tie' | 'beads' | 'warmers', c: [colours] }. Built in the first-person frame, before the turn.
  function wristBits(G, w, fem, tp, mat) {
    const skinPt = skinShape(fem), ky = tp ? 0.34 / 0.25 : 1, tmp = [0, 0];
    const cols = w.c.map((h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; });
    const at = (u, t) => { skinPt(u, t, tmp); const l = Math.hypot(tmp[0], tmp[1]) || 1; return [tmp[0], tmp[1], tmp[0] / l, tmp[1] / l]; };
    if (w.kind === 'scrunchie' || w.kind === 'tie') {
      const scr = w.kind === 'scrunchie', u0 = scr ? 0.024 : 0.016, rs = scr ? 0.0056 : 0.0011, NA = tp ? 48 : scr ? 160 : 64, NC = tp ? 8 : scr ? 18 : 8, C = cols[0], lb = tp ? 8 : 13;
      const base = []; for (let j = 0; j < NA; j++) base.push(at(u0, (j / NA) * TAU));
      const rings = [];
      for (let q = 0; q <= NC; q++) {
        const a = PI + (q / NC) * TAU, ca = Math.cos(a), sa = Math.sin(a), x = new Float64Array(NA), z = new Float64Array(NA), yv = new Float64Array(NA), cc = [];
        for (let j = 0; j < NA; j++) {
          const t = (j / NA) * TAU, [bx, bz, nx, nz] = base[j];
          // gathered on the elastic: broad puffs of fabric with narrow creases between them, twisting round the tube
          const cr = scr ? Math.pow(0.5 + 0.5 * Math.cos(lb * t + 0.8 * Math.sin(2 * t + 0.5) + 0.6 * Math.sin(a)), tp ? 4 : 8) : 0;
          const puff = scr ? (1 + 0.07 * Math.cos(5 * t + 1) - 0.22 * cr) * (1 + 0.07 * Math.cos(2 * a + 0.5 * Math.sin(lb * t))) : 1;
          const r = rs * puff, off = rs * (scr ? 0.7 : 0.55), wob = scr ? 0.0014 * Math.sin(5 * t + 1.3) : 0;
          x[j] = bx + nx * (off + r * ca); z[j] = bz + nz * (off + r * ca); yv[j] = -(u0 + wob + r * sa * 1.1) * ky;
          const k = (0.5 + 0.5 * (0.5 + 0.5 * ca)) * (1 - 0.4 * cr); // shade in its creases and against the skin
          cc.push([C[0] * k, C[1] * k, C[2] * k]);
        }
        rings.push({ y: 0, yv, x, z, v: q / NC, c: (j) => cc[j], g: scr ? 0 : 0.35 });
      }
      tube(G, rings, NA, mat);
    } else if (w.kind === 'beads') {
      const u0 = w.at || 0.017, rb = 0.0029, NU = tp ? 6 : 12, NV = tp ? 4 : 8, M = 256, pts = [];
      for (let j = 0; j <= M; j++) pts.push(at(u0, (j / M) * TAU));
      let per = 0; for (let j = 0; j < M; j++) per += Math.hypot(pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1]);
      const nb = Math.max(8, Math.round(per / (rb * 2.06)));
      let run = 0, k = 0;
      for (let j = 0; j < M && k < nb; j++) {
        if (run >= (k * per) / nb) {
          const [bx, bz, nx, nz] = pts[j], C = cols[k % cols.length], cx = bx + nx * rb * 0.9, cz = bz + nz * rb * 0.9, base = G.pos.length / 3, start = G.idx.length;
          for (let i = 0; i <= NV; i++) for (let q = 0; q <= NU; q++) {
            const th = (i / NV) * PI, ph = (q / NU) * TAU, sx = Math.sin(th) * Math.cos(ph), sy = Math.cos(th), sz = Math.sin(th) * Math.sin(ph);
            const sh = 0.62 + 0.38 * sstep(-0.7, 0.3, sx * nx + sz * nz); // darker where it sits on the skin
            G.pos.push(cx + sx * rb, -(u0 * ky) + sy * rb * ky, cz + sz * rb); G.nor.push(sx, sy / ky, sz); G.col.push(C[0] * sh, C[1] * sh, C[2] * sh); G.uv.push(q / NU, i / NV); G.gl.push(0.85);
          }
          for (let i = 0; i < NV; i++) for (let q = 0; q < NU; q++) { const a = base + i * (NU + 1) + q, b = a + NU + 1; G.idx.push(a, a + 1, b, a + 1, b + 1, b); }
          G.groups.push([start, G.idx.length - start, mat]);
          k++;
        }
        run += Math.hypot(pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1]);
      }
    } else if (w.kind === 'fluff') { // a cuff of long fur in two stripes, and her beads below it. c: [fur, fur, ...beads]
      const NA = tp ? 20 : 44, NR = tp ? 6 : 11, ua = 0.03, ub = 0.088, rnd = rng(11), th = 0.004, NT = tp ? 20 : 48, body = [];
      for (let q = 0; q <= 8; q++) { const v = q / 8, u = lerp(ua, ub, v), x = new Float64Array(NT), z = new Float64Array(NT), C = cols[Math.floor(v * 3.99) % 2]; for (let j = 0; j < NT; j++) { const p = at(u, (j / NT) * TAU), o = q % 8 ? th : -0.001; x[j] = p[0] + p[2] * o; z[j] = p[1] + p[3] * o; } body.push({ y: -u * ky, x, z, v, c: () => [C[0] * 0.62, C[1] * 0.62, C[2] * 0.62] }); }
      tube(G, body, NT, mat); const start = G.idx.length;
      for (let r = 0; r < NR; r++) for (let i = 0; i < NA; i++) {
        const v = r / (NR - 1), a = ((i + (r % 2) * 0.5 + rnd() * 0.4) / NA) * TAU, u = lerp(ua + 0.003, ub - 0.002, v), [bx, bz, nx, nz] = at(u, a), C = cols[Math.floor(v * 3.99) % 2], len = 0.012 + rnd() * 0.009, w0 = tp ? 0.0046 : 0.0026, dn = 0.55 + rnd() * 0.7, sw = (rnd() - 0.5) * 0.6, n = Math.hypot(1, dn, sw), tx = -nz, tz = nx, base = G.pos.length / 3;
        for (let k = 0; k < 4; k++) { const g = (k / 4) * TAU, ct = Math.cos(g) * w0, cy = Math.sin(g) * w0; G.pos.push(bx + nx * th * 0.6 + tx * ct, -u * ky + cy * ky, bz + nz * th * 0.6 + tz * ct); G.nor.push(nx * 0.8 + tx * Math.cos(g) * 0.6, Math.sin(g) * 0.6, nz * 0.8 + tz * Math.cos(g) * 0.6); G.col.push(C[0] * 0.7, C[1] * 0.7, C[2] * 0.7); G.uv.push(0, 0); G.gl.push(0); }
        G.pos.push(bx + (nx + tx * sw) * len / n, (-u + dn * len / n) * ky, bz + (nz + tz * sw) * len / n); G.nor.push(nx, 0.3, nz); G.col.push(...C); G.uv.push(0, 1); G.gl.push(0);
        for (let k = 0; k < 4; k++) { const p = base + k, q = base + (k + 1) % 4, t = base + 4; G.idx.push(p, t, q); }
      }
      G.groups.push([start, G.idx.length - start, mat]); if (w.c.length > 2) wristBits(G, { kind: 'beads', c: w.c.slice(2), at: 0.016 }, fem, tp, mat);
    } else if (w.kind === 'warmers') { // from the wrist halfway up the forearm, ribbed, in stripes, a rolled edge at each end
      const ua = 0.006, ub = 0.165, th = 0.0017, NT = tp ? 24 : 72, A = cols[0], K = cols[1] || [0.04, 0.04, 0.045];
      const ring = (u, off, part) => {
        const x = new Float64Array(NT), z = new Float64Array(NT), cc = [];
        const sp = 0.5 + 0.5 * Math.cos(((u - ua) / 0.0135) * PI), st = sstep(0.3, 0.7, sp);
        for (let j = 0; j < NT; j++) {
          const t = (j / NT) * TAU; skinPt(u, t, tmp); push(tmp, th + off + 0.0004 * Math.cos(40 * t)); x[j] = tmp[0]; z[j] = tmp[1];
          const k = part === 0 ? 0.35 : (0.88 + 0.12 * Math.cos(40 * t)) * (part === 1 ? 1.05 : 1);
          cc.push([lerp(K[0], A[0], st) * k, lerp(K[1], A[1], st) * k, lerp(K[2], A[2], st) * k]);
        }
        return { y: -u * ky, x, z, v: 1 - u / 0.36, c: (j) => cc[j] };
      };
      const r = [];
      for (let q = 0; q < 3; q++) r.push(ring(ua + 0.012 - q * 0.005, -0.0016, 0)); // the inside, at the wrist end
      for (let q = 0; q <= 4; q++) { const a = -PI / 2 - (q / 4) * PI; r.push(ring(ua + 0.0008 + 0.0008 * Math.cos(a), -0.0008 + 0.0008 * Math.sin(a), 1)); }
      for (let u = ua + 0.002; u < ub - 0.0015; u += 0.0016 * (tp ? 2.5 : 1)) r.push(ring(u, 0, 2));
      for (let q = 0; q <= 4; q++) { const a = PI / 2 - (q / 4) * PI; r.push(ring(ub - 0.0008 + 0.0008 * Math.cos(a), -0.0008 + 0.0008 * Math.sin(a), 1)); }
      for (let q = 1; q <= 3; q++) r.push(ring(ub - 0.0008 - q * 0.005, -0.0016, 0)); // and back inside at the top
      tube(G, r, NT, mat);
    }
  }
  // third person: what a girl wears round her wrist, as its own mesh on the forearm (in the forearm's frame)
  function wristAcc(side, o = {}) {
    const w = o.wrist, fem = !!o.fem; if (!w || w.kind === 'warmers') return null; // (third person has its own arm warmers)
    const key = ['wa', side < 0 ? 0 : 1, fem ? 1 : 0, w.kind, w.c.join(',')].join('|');
    if (CACHE[key]) return CACHE[key];
    const G = newG(); wristBits(G, w, fem, true, 0);
    return (CACHE[key] = xform(toGeo(G, false), side > 0 ? -1 : 1, -0.25 / 0.34, -0.25));
  }
  // Third person only: the upper arm from the shoulder (y 0) to the elbow (y -0.27). Sleeved: ease and folds at the inside
  // of the elbow; bare: the deltoid on the outside, the biceps in front, the triceps behind.
  function upperArm(side, o = {}) {
    const fem = !!o.fem, sleeved = o.sleeved !== false, key = ['ua', side < 0 ? 0 : 1, fem ? 1 : 0, sleeved ? 1 : 0].join('|');
    if (CACHE[key]) return CACHE[key];
    const sc = fem ? 0.86 : 1, NT = 28, L = 0.27, G = newG(), tmp = [0, 0], mus = fem ? 0.55 : 1; // (a girl's arms: softer muscles)
    const RZ = sleeved ? spline([[0, 0.058], [0.07, 0.057], [0.15, 0.0535], [0.22, 0.0495], [0.27, 0.047]]) : spline([[0, 0.052], [0.05, 0.053], [0.12, 0.05], [0.2, 0.0445], [0.27, 0.041]]);
    const R = rng(side < 0 ? 5 : 9), folds = [];
    for (let i = 0; i < 3; i++) folds.push({ u: 0.205 + i * 0.022 + R() * 0.006, w: 0.007, A: 0.0032, th: PI / 2 + (R() - 0.5) * 0.6, span: 2.0 + R(), sl: (R() - 0.5) * 0.02 });
    folds.push({ u: 0.1 + R() * 0.04, w: 0.012, A: 0.0022, th: R() * TAU, span: 1.6, sl: 0.04 });
    const out = PI; // the outside of the arm (a right arm: the left one is its mirror image)
    const ring = (v, s) => {
      const x = new Float64Array(NT), z = new Float64Array(NT), vp = clamp(v, 0, L), rz = RZ(vp) * sc, rx = rz * (sleeved ? 0.94 : 0.9);
      for (let j = 0; j < NT; j++) {
        const t = (j / NT) * TAU; sec(rz, rx, 2, t, tmp);
        let d = 0;
        if (sleeved) for (const F of folds) { const dt = angD(t, F.th); d += F.A * Math.exp(-Math.pow(Math.abs(dt) / (F.span / 2), 4)) * gauss(vp - (F.u + F.sl * dt), F.w); }
        else d = mus * (0.005 * gauss(angD(t, PI / 2), 0.7) * gauss(vp - 0.13, 0.05) + 0.004 * gauss(angD(t, -PI / 2), 0.8) * gauss(vp - 0.09, 0.06) + 0.0035 * gauss(angD(t, out), 0.8) * gauss(vp - 0.035, 0.035));
        push(tmp, d * sc); x[j] = tmp[0] * s; z[j] = tmp[1] * s;
      }
      return { y: -v, x, z, v: 1 - (v + 0.05) / (L + 0.1), c: null };
    };
    const r0 = RZ(0) * sc, r1 = RZ(L) * sc;
    tube(G, [...capIn(0, r0, ring), ...span(0.006, L, () => 0.012, (v) => ring(v, 1)), ...capOut(L, r1, ring)], NT, 0);
    const g = toGeo(G, false);
    if (side > 0) xform(g, -1, 1, 0);
    return (CACHE[key] = g);
  }

  // ---------------- materials ----------------
  // Bump maps that wrap round the hand by its own position and normal (no uvs, no seams), the same texture tinting the skin a
  // touch (pores darker), and on skin, light bleeding red at the edges where it passes through.
  const wrapAt = (w) => (px, py, m, fn) => { for (let ox = -w; ox <= w; ox += w) for (let oy = -w; oy <= w; oy += w) { const X = px + ox, Y = py + oy; if (X > -m && X < w + m && Y > -m && Y < w + m) fn(X, Y); } };
  let SKIN_BUMP = null, LEATHER_BUMP = null;
  const skinBump = () => SKIN_BUMP || (SKIN_BUMP = SS.tex(256, 256, (x, w) => {
    x.fillStyle = 'rgb(140,140,140)'; x.fillRect(0, 0, w, w);
    const R = rng(7), at = wrapAt(w);
    for (let i = 0; i < 40; i++) { const px = R() * w, py = R() * w, r = 12 + R() * 30, v = R() < 0.5 ? 0 : 255; at(px, py, r, (X, Y) => { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(${v},${v},${v},0.07)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); }); }
    x.lineCap = 'round';
    for (let i = 0; i < 700; i++) { // the fine criss-cross creases of skin
      const px = R() * w, py = R() * w, a = (R() < 0.5 ? 0.6 : -0.6) + (R() - 0.5) * 0.5, l = 6 + R() * 16, al = 0.12 + R() * 0.12, lw = 0.8 + R() * 0.8;
      at(px, py, l + 2, (X, Y) => { x.strokeStyle = `rgba(40,40,40,${al})`; x.lineWidth = lw; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke(); });
    }
    for (let i = 0; i < 1400; i++) { const px = R() * w, py = R() * w, r = 0.7 + R() * 0.9, al = 0.25 + R() * 0.35; at(px, py, 3, (X, Y) => { x.fillStyle = `rgba(30,30,30,${al})`; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); }); } // pores
    for (let i = 0; i < 900; i++) { const px = R() * w, py = R() * w, al = 0.08 + R() * 0.1; at(px, py, 2, (X, Y) => { x.fillStyle = `rgba(255,255,255,${al})`; x.fillRect(X, Y, 1.5, 1.5); }); }
  }));
  const leatherBump = () => LEATHER_BUMP || (LEATHER_BUMP = SS.tex(256, 256, (x, w) => {
    x.fillStyle = 'rgb(110,110,110)'; x.fillRect(0, 0, w, w);
    const R = rng(3), at = wrapAt(w);
    for (let i = 0; i < 2600; i++) { const px = R() * w, py = R() * w, r = 1.5 + R() * 2.2, v = (150 + R() * 60) | 0; at(px, py, r + 1, (X, Y) => { x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); }); } // pebbled grain
    x.lineCap = 'round';
    for (let i = 0; i < 50; i++) { const px = R() * w, py = R() * w, a = R() * PI, l = 20 + R() * 50, b = (R() - 0.5) * 20; at(px, py, l + 20, (X, Y) => { x.strokeStyle = 'rgba(30,30,30,0.5)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * l / 2 - Math.sin(a) * b, Y + Math.sin(a) * l / 2 + Math.cos(a) * b, X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke(); }); } // creases
  }));
  const TRI = `
#ifdef USE_BUMPMAP
uniform float triS;
float triH(vec3 p, vec3 w) { return texture2D(bumpMap, p.zy * triS).x * w.x + texture2D(bumpMap, p.xz * triS).x * w.y + texture2D(bumpMap, p.xy * triS).x * w.z; }
vec3 triW() { vec3 w = pow(abs(normalize(vLN)), vec3(4.0)); return w / (w.x + w.y + w.z); }
vec2 dHdxy_tri() { vec3 w = triW(); float h0 = triH(vLP, w); return ARM_K * bumpScale * vec2(triH(vLP + dFdx(vLP), w) - h0, triH(vLP + dFdy(vLP), w) - h0); }
#endif
`;
  // gloss: the geometry carries a 'gloss' per vertex (painted nails, a ring, beads): smooth and shiny there, no pores, no
  // light through it
  function patch(m, triS, sss, cacheKey, gloss) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.triS = { value: triS };
      if (sss) sh.uniforms.sssCol = { value: sss };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLP;\nvarying vec3 vLN;' + (gloss ? '\nattribute float gloss;\nvarying float vGl;' : ''))
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position; vLN = normal;' + (gloss ? ' vGl = gloss;' : ''));
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLP;\nvarying vec3 vLN;' + (sss ? '\nuniform vec3 sssCol;' : '') + (gloss ? '\nvarying float vGl;\n#define ARM_K (1.0 - vGl)' : '\n#define ARM_K 1.0'))
        .replace('#include <bumpmap_pars_fragment>', '#include <bumpmap_pars_fragment>\n' + TRI)
        .replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_BUMPMAP\ndiffuseColor.rgb *= mix(1.0, 0.9 + 0.2 * triH(vLP, triW()), ARM_K);\n#endif')
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('dHdxy_fwd()', 'dHdxy_tri()'));
      if (gloss) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.13, vGl);');
      // strong light rolls off instead of clipping: bright skin under the flashlight stays skin-coloured, not white
      sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', '{ float pk = max(max(gl_FragColor.r, gl_FragColor.g), gl_FragColor.b);\n'
        + '  if (pk > 0.7) gl_FragColor.rgb *= (0.7 + 0.3 * (1.0 - exp((0.7 - pk) / 0.3))) / pk; }\n#include <tonemapping_fragment>');
      if (sss) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n'
        + '{ float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); vec3 lit = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;\n'
        + '  reflectedLight.directDiffuse += lit * sssCol * pow(1.0 - nv, 2.2) * ARM_K; }');
    };
    m.customProgramCacheKey = () => cacheKey;
    return m;
  }
  const skinMat = (hex) => patch(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.56, metalness: 0, vertexColors: true, bumpMap: skinBump(), bumpScale: 0.0003,
    emissive: new THREE.Color(hex).multiplyScalar(0.04) }), 40, new THREE.Color(0.95, 0.3, 0.16), 'arm-skin-g', true);
  const gloveMat = (hex) => patch(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.5, metalness: 0, vertexColors: true, bumpMap: leatherBump(), bumpScale: 0.0002 }), 30, null, 'arm-glove');
  let ACC = null; // what she wears round her wrist: coloured vertex by vertex, beads shiny
  const accMat = () => ACC || (ACC = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0, vertexColors: true }), 30, null, 'arm-acc', true));

  // o: { glove, skin (hex, for the colours), lo (third person: coarser, no colours), fem (a girl's hand), nails (her polish:
  // null for bare nails; on a boy's hand, painted over his own nails), nails2 (her ring finger), ring (its colour) }
  function hand(side, pose = 'relax', o = {}) {
    const lo = !!o.lo, glove = !!o.glove, fem = !!o.fem, skin = o.skin === undefined ? 0xc8a080 : o.skin;
    const paint = glove || lo ? '' : [o.nails, o.nails2, o.ring].map((v) => (v == null ? '-' : v)).join(',');
    const key = ['h', pose, glove ? 1 : 0, lo ? 1 : 0, lo ? 0 : skin, fem ? 1 : 0, paint].join('|');
    let g = CACHE[key];
    if (!g) {
      const low = SS.mobile || (SS.Save && SS.Save.data && SS.Save.data.settings && SS.Save.data.settings.quality === 'low');
      const M = handModel(pose, glove, skin, { fem, nails: glove || lo ? null : o.nails });
      g = polygonise(M, lo ? 0.004 : low ? 0.002 : 0.0017, !lo);
      if (fem && !lo && !glove) addPlates(g, plates(M, o));
      if (fem) femScale(g, FEM, FEM_W, PIVOT[pose] || [0, 0, 0]);
      CACHE[key] = g;
    }
    if (side < 0) return g;
    return CACHE[key + '|m'] || (CACHE[key + '|m'] = xform(g.clone(), -1, 1, 0));
  }
  // build every first-person grip now (at the start of a match), not the first time a gun is drawn mid-fight
  const warm = (o) => { for (const [s, p] of [[-1, 'grip'], [-1, 'fist'], [1, 'support'], [1, 'cup'], [1, 'fist'], [1, 'relax']]) hand(s, p, o); };

  // ---------------- how each girl wears her hands ----------------
  // n: her polish (null: bare, clean nails), a: her ring finger in a second colour, w: what she wears round a bare wrist (s a
  // scrunchie, t a hair tie, b beads, then its colours), r: a ring. Striped arm warmers come with the outfit's own (adorn).
  const GOLD = 0xe2b048, SILVER = 0xd4d8de;
  const LOOK = {
    medic: { n: 0xe8909c }, ranger: { n: 0xc8603c, w: ['s', 0x5a6a34] }, finalgirl: { n: 0xc0142a, w: ['t', 0x16161a] },
    nurse: { n: 0xf4b0c0, w: ['t', 0xf080a0] }, rocker: { n: 0xff3a9a, a: 0x121216, r: SILVER }, witch: { n: 0x3a1650, r: SILVER },
    prom: { n: 0xf27aaa, a: 0xf6eef0, w: ['b', 0xf6f0e8, 0xf6f0e8, 0xf2dce2], r: SILVER }, jogger: { n: 0xff6a6a },
    waitress: { n: 0xd81c32, w: ['s', 0x7aa8a0] }, cheer: { n: 0xd0182c, a: 0xf6f2ec, w: ['s', 0xf6f2ec] },
    sweater: { n: 0xc81c26, a: 0xf6f6f2 },
    farmhand: { n: 0xf07850 }, sailor: { n: 0xf6a8c8, a: 0xf4f2ee }, miko: { n: 0xd8202e },
    maid: { n: 0xf8c4d0, a: 0xfaf8f4, w: ['s', 0xfaf8f4] }, starlit: { n: 0xa878f8, a: 0xf4d470, w: ['b', 0xd8c8f8, 0xf4d470, 0xb070ff, 0xf8f0ff] },
    festival: { n: 0xe85a8a, a: 0xf6e8f0 }, kitty: { n: 0xf6a8cc, a: 0xc8b0f4 }, doll: { n: 0xc87a8a }, crowmother: { n: 0x0e0e10, r: SILVER },
    sister: { n: null }, banshee: { n: null }, countess: { n: 0x6a0a16, r: GOLD }, drowned: { n: null }, mothqueen: { n: 0x7a6a58 },
    medium: { n: 0x3a1a2c, r: GOLD }, lamb: { n: 0xf6d0d6 }, nightlight: { n: 0x121014, a: 0xc0102a }, velvetcrush: { n: 0x121014, a: 0xe8407a },
    paperhearts: { n: 0xe85a96, a: 0x121014 }, gofreeze: { n: 0x58b8e6, a: 0xffffff, w: ['f', 0x5cc4f4, 0xf6fbff, 0x5cc4f4, 0xf6fbff, 0x2a78c0] }, gobad: { n: 0x141016, a: 0xc8182c, w: ['f', 0x2a252c, 0xd81e34, 0x18151a, 0xd81e34] }, gosnooze: { n: 0xc8b0f0 }, golow: { n: 0x7ff0c8 }, gocherry: { n: 0xd41a30, a: 0xfaf0e0, w: ['f', 0xd41a30, 0xfaf0e0, 0xd41a30, 0xfaf0e0] }, goporch: { n: 0x8c6a4a }, goporchb: { n: 0x141216 }, goporchg: { n: 0x8a8a94 }, goporchr: { n: 0x6a101c }, goporchn: { n: 0x24382c }, gohello: { n: 0x3c2a56 }, gotypeo: { n: 0x8c0c1c }, goplus: { n: 0xff4fae, a: 0xfaf2f6, w: ['f', 0xff78be, 0xfff2f8, 0xff5ab4, 0xfff2f8, 0xffe27a, 0x86e4dc, 0xc49aff] },
    ctluck: { n: 0x0a090c, a: 0x780c18, w: ['f', 0x0a090c, 0x780c18, 0x0a090c, 0x0a090c, 0x780c18] }, ctcali: { n: 0x0c0a0c, a: 0x6a2408, w: ['f', 0x6a2408, 0x0c0a0c, 0x6a2408, 0x0c0a0c, 0x0c0a0c] }, ctbast: { n: 0x5a4214, a: 0x0a090c, w: ['t', 0x0a090c] }, ctshow: { n: 0x4a0813, a: 0x565060, w: ['t', 0x565060] }, cttie: { n: null }, ctking: { n: null }, ctsnow: { n: 0x0c0d10 }, ctthree: { n: null },
    heartbreak: { n: 0x121014 }, // (the emo boys paint theirs black)
    belle: { n: 0x5a0614, a: 0x0c0c0e, w: ['s', 0x0c0c0e], r: SILVER }, seamstress: { n: 0x121014, w: ['t', 0xe8c840] }, mannequin: { n: null },
    babysitter: { n: 0xf6b8c8, w: ['s', 0x8a6aa8] }, archer: { n: 0xe8d8d0, w: ['t', 0x1a1e3a] }, fortune: { n: 0x5a1a6a, a: 0xd8b04a, w: ['b', 0xd8b04a, 0x5a1a6a, 0xd8b04a], r: GOLD },
    trapeze: { n: 0xe02a6a, a: 0xe8c860, w: ['s', 0xe8c860] }, ticket: { n: 0xc81a2a, a: 0xfaf6f0, w: ['s', 0xfaf6f0] },
  };
  const KIND = { s: 'scrunchie', t: 'tie', b: 'beads', f: 'fluff' };
  function look(o) {
    const L = LOOK[o.id] || (o.body === 'f' ? { n: o.accent !== undefined ? o.accent : 0xe8889c } : {});
    return {
      nails: L.n, nails2: L.a, ring: L.r,
      wrist: L.w ? { kind: KIND[L.w[0]], c: L.w.slice(1) } : null,
      warm: (o.adorn || []).includes('warmers') ? { kind: 'warmers', c: [o.accent || 0xc0102a, 0x0c0c0e] } : null,
    };
  }
  SS.Hands = { hand, forearm, upperArm, wristAcc, skinMat, gloveMat, accMat, warm, look, RIB };
})(window.SS);
