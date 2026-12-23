// DEAD HOURS — Mythic weapon skins: one more skin in every collection, the rarest thing a chest holds (about 1 in 70).
// A Mythic skin is more than paint: it builds a model of its own round whichever gun wears it, fitted to that gun's
// barrel, muzzle, sights and sides (found by casting rays at the gun): an organ with a rose window, a living maw with an
// eye that watches you, fairy wings and a wishing star, a ghost lantern on chains, hologram rings, bubbling toxic
// canisters, the skull of an ice wyrm, a demon's skull with horns, a turning Ferris wheel. The parts move and answer
// every shot. Each one also has its own muzzle flash and tracer, a trail of sprites along every shot, a big kill effect
// and three sounds of its own. Melee weapons wear the paint, the aura and the effects without the model.
// Nothing here adds a light: the glow is emissive and additive materials only.
(function (SS) {
  'use strict';
  const K = SS.SkinKit; if (!K) return;
  const { P, SH, KILL, SND, NORM, osc, crush, whisp, geiger, now, rnd, pick, rdir, mul32, hash, env, STAINED } = K;
  const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2, NOOP = () => {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const JEWEL = STAINED.map((c) => parseInt(c.slice(1), 16));
  const PASTEL = [0xff8ad8, 0xffd860, 0x8ae0ff, 0xb48aff, 0x8affc0];
  const FAIR = [0xffd040, 0xff4060, 0x40c0ff, 0x60e070, 0xb060ff];

  SS.SKIN_RARITY.mythic = { id: 'mythic', name: 'Mythic', color: 0xff2a4a, css: '#ff3048', w: 1.5 };

  // ======================= geometry =======================
  const GEO = (k, fn) => SS.geo('myth_' + k, fn);
  function mergeG(parts) { // [[geometry, matrix?]] → one geometry (position, normal, uv)
    const gs = []; let n = 0;
    for (const [geo, m] of parts) { const q = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) q.applyMatrix4(m); if (!q.attributes.normal) q.computeVertexNormals(); gs.push(q); n += q.attributes.position.count; }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    for (const q of gs) { const A = q.attributes; pos.set(A.position.array, o * 3); nor.set(A.normal.array, o * 3); if (A.uv) uv.set(A.uv.array, o * 2); o += A.position.count; q.dispose(); }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.computeBoundingSphere(); return out;
  }
  // a tube along a curve that tapers from r0 to r1 (horns, tentacles, hoses)
  function tube(pts, r0, r1, seg = 16, rad = 8, pow = 1) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], p[2]))), fr = curve.computeFrenetFrames(seg, false), C = new V3();
    const pos = [], nor = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, r = r1 + (r0 - r1) * Math.pow(1 - t, pow), N = fr.normals[i], B = fr.binormals[i]; curve.getPointAt(t, C);
      for (let j = 0; j <= rad; j++) { const a = (j / rad) * TAU, c = Math.cos(a), s = Math.sin(a), nx = c * N.x + s * B.x, ny = c * N.y + s * B.y, nz = c * N.z + s * B.z; pos.push(C.x + r * nx, C.y + r * ny, C.z + r * nz); nor.push(nx, ny, nz); uv.push(t * 3, j / rad); }
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  }
  const mirror = (pts) => pts.map(([x, y, z]) => [-x, y, z]);
  const U = { // unit pieces, scaled where they are put
    box: () => GEO('box', () => new THREE.BoxGeometry(1, 1, 1)),
    sph: (a = 14, b = 10) => GEO(`sph${a}_${b}`, () => new THREE.SphereGeometry(1, a, b)),
    cyl: (n = 14, open = false) => GEO(`cyl${n}${open}`, () => new THREE.CylinderGeometry(1, 1, 1, n, 1, open)),
    cylZ: (n = 14) => GEO(`cylz${n}`, () => new THREE.CylinderGeometry(1, 1, 1, n).rotateX(PI / 2)),
    frustZ: (back, n = 16) => GEO(`frz${back}_${n}`, () => new THREE.CylinderGeometry(1, back, 1, n, 1, true).rotateX(PI / 2)), // front radius 1, back radius `back`
    cone: (n = 10) => GEO(`cone${n}`, () => new THREE.ConeGeometry(1, 1, n)),
    spikeZ: (n = 6) => GEO(`spk${n}`, () => new THREE.ConeGeometry(1, 1, n).rotateX(PI / 2).translate(0, 0, 0.5)), // base at z 0, point at z 1
    tor: (t, n = 24, rs = 6, arc = TAU) => GEO(`tor${t}_${n}_${rs}_${arc.toFixed(3)}`, () => new THREE.TorusGeometry(1, t, rs, n, arc)),
    plane: () => GEO('plane', () => new THREE.PlaneGeometry(1, 1)),
    link: () => GEO('link', () => new THREE.TorusGeometry(1, 0.24, 5, 12).rotateY(PI / 2).scale(1, 1, 1.45)), // a chain link, long along z
    crystal: () => GEO('crystal', () => { const g = mergeG([[new THREE.CylinderGeometry(1, 0.8, 0.72, 6, 1, true).translate(0, 0.36, 0)], [new THREE.ConeGeometry(1, 0.28, 6).translate(0, 0.86, 0)]]); g.rotateX(PI / 2); return g; }),
    lid: (low) => GEO('lid' + (low ? 'D' : 'U'), () => new THREE.SphereGeometry(1, 16, 8, 0, TAU, low ? PI / 2 : 0, PI / 2)),
    star: () => GEO('star', () => {
      const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.45 : 1, a = PI / 2 + (i / 10) * TAU; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath();
      const h = new THREE.Path(); h.absarc(0, 0, 0.2, 0, TAU, true); s.holes.push(h);
      return new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 2, curveSegments: 12 }).translate(0, 0, -0.11);
    }),
    heart: () => GEO('heart', () => { const s = new THREE.Shape(); s.moveTo(0, -0.9); s.bezierCurveTo(-1.5, 0.1, -0.8, 1.3, 0, 0.5); s.bezierCurveTo(0.8, 1.3, 1.5, 0.1, 0, -0.9); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.12, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -0.15); }),
    wing: () => GEO('wing', () => { // a fairy wing pair (fore and hind), flat: out along +x, back along -z, facing up
      const f = new THREE.Shape(); f.moveTo(0, 0.05); f.bezierCurveTo(0.25, -0.2, 0.85, -0.12, 1, 0.22); f.bezierCurveTo(1.02, 0.42, 0.55, 0.52, 0.12, 0.42); f.lineTo(0, 0.05);
      const h = new THREE.Shape(); h.moveTo(0.04, 0.4); h.bezierCurveTo(0.35, 0.45, 0.72, 0.62, 0.62, 0.92); h.bezierCurveTo(0.5, 1.05, 0.2, 0.9, 0.04, 0.55); h.lineTo(0.04, 0.4);
      return new THREE.ShapeGeometry([f, h], 10).rotateX(-PI / 2); // shape y → -z: the wing sweeps back
    }),
    bell: () => GEO('bell', () => new THREE.LatheGeometry([[0.0005, 0], [0.003, -0.0002], [0.0042, -0.0016], [0.0046, -0.005], [0.005, -0.0085], [0.0068, -0.0115], [0.0076, -0.0122]].map(([r, y]) => new THREE.Vector2(r, y)), 16)),
    horn: () => GEO('hornBell', () => { const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12; p.push(new THREE.Vector2(0.0062 + 0.0142 * t * t * t, t * 0.03)); } return new THREE.LatheGeometry(p, 20).rotateX(PI / 2); }),
  };

  // ======================= materials and textures =======================
  const MAT = {}, TEX = {};
  function tex(key, w, h, fn) { if (TEX[key]) return TEX[key]; const R = mul32(hash(key)), t = SS.tex(w, h, (x) => fn(x, w, h, R)); t.anisotropy = 4; return (TEX[key] = t); }
  function mat(key, o) {
    if (MAT[key]) return MAT[key];
    let m;
    if (o.basic) {
      m = new THREE.MeshBasicMaterial({ color: o.c, map: o.map || null, side: o.ds ? THREE.DoubleSide : THREE.FrontSide });
      if (o.add) { m.transparent = true; m.blending = THREE.AdditiveBlending; m.depthWrite = false; m.opacity = o.op === undefined ? 1 : o.op; }
      else if (o.op !== undefined) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
    } else {
      m = new THREE.MeshStandardMaterial({ color: o.c === undefined ? 0xffffff : o.c, roughness: o.r === undefined ? 0.5 : o.r, metalness: o.m || 0, map: o.map || null, side: o.ds ? THREE.DoubleSide : THREE.FrontSide, flatShading: !!o.flat });
      if (o.e !== undefined) { m.emissive.setHex(o.e); m.emissiveIntensity = o.ei === undefined ? 1 : o.ei; if (o.emap) m.emissiveMap = o.emap; }
      if (o.env) { m.envMap = env(); m.envMapIntensity = o.env; }
      if (o.op !== undefined) { m.transparent = true; m.opacity = o.op; m.depthWrite = o.op > 0.7; }
    }
    m.name = 'myth_' + key; return (MAT[key] = m);
  }
  const M = {
    silver: () => mat('silver', { c: 0xd8dae4, r: 0.16, m: 1, env: 1.25 }),
    gold: () => mat('gold', { c: 0xe8b84a, r: 0.22, m: 1, env: 1.15 }),
    iron: () => mat('iron', { c: 0x2c2f36, r: 0.5, m: 0.85, env: 0.5 }),
    black: () => mat('black', { c: 0x050406, r: 0.7, m: 0.1 }),
  };
  const beat = (t, r = 4.2) => Math.pow(Math.max(0, Math.sin(t * r)), 8) + Math.pow(Math.max(0, Math.sin(t * r - 0.7)), 10) * 0.6;
  const kick = (sa, d = 6) => (sa < 3 ? Math.exp(-sa * d) : 0); // 1 the instant you fire, fading out

  // small painters for the gun-body textures
  const rosette = (x, X, Y, r, a, f, glow) => {
    x.save(); x.translate(X, Y); x.rotate(a);
    for (let i = 0; i < 8; i++) { x.fillStyle = STAINED[i % 7]; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r, (i / 8) * TAU, ((i + 1) / 8) * TAU); x.closePath(); x.fill(); }
    x.strokeStyle = glow ? '#000' : '#c8c8d4'; x.lineWidth = Math.max(1, r * 0.14); x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); x.beginPath(); x.arc(0, 0, r * 0.35, 0, TAU); x.stroke();
    for (let i = 0; i < 4; i++) { const c = Math.cos((i * PI) / 4) * r, s = Math.sin((i * PI) / 4) * r; x.beginPath(); x.moveTo(c, s); x.lineTo(-c, -s); x.stroke(); }
    x.restore();
  };
  const hexo = (x, X, Y, r, a, f) => { x.strokeStyle = f; x.lineWidth = Math.max(1, r * 0.16); x.beginPath(); for (let i = 0; i <= 6; i++) { const q = (i / 6) * TAU + PI / 6; x.lineTo(X + Math.cos(q) * r, Y + Math.sin(q) * r); } x.stroke(); };

  // ======================= fitting a model to a gun =======================
  const RC = new THREE.Raycaster(), DN = new V3(0, -1, 0), UPD = new V3(0, 1, 0), LFT = new V3(-1, 0, 0), TV = new V3(), ZA = new V3(0, 0, 1), TQ = new THREE.Quaternion(), RQ = new THREE.Quaternion(), M4 = new THREE.Matrix4();
  function frame(g) {
    g.updateMatrixWorld(true); // (a gun is built at the origin, so world space is the gun's own space here)
    const box = new THREE.Box3().setFromObject(g), mo = g.userData.muzzle;
    const mz = mo ? mo.getWorldPosition(new V3()) : new V3(0, box.max.y - 0.02, box.max.z), s = g.userData.sight || new V3(0, box.max.y, 0);
    const L = Math.max(0.15, mz.z - box.min.z), k = clamp(L / 0.75, 0.42, 1.2), u = (0.62 + 0.38 * k) * 1.5; // (half again as big as life: anything smaller is a speck at the far end of the screen)
    const z0 = Math.max(box.min.z + L * 0.25, s.z), z1 = mz.z, my = mz.y;
    const hit = (o, d) => { RC.set(o, d); RC.far = 2; for (const i of RC.intersectObject(g, true)) if (i.object.isMesh) return i.point; return null; };
    const F = {
      box, mz, s, L, k, u, z0, z1, my, run: z1 - z0, type: g.userData.type || '', short: L < 0.4,
      top: (z, x = 0) => { const p = hit(new V3(x, box.max.y + 0.05, z), DN); return p ? p.y : null; },
      bot: (z, x = 0) => { const p = hit(new V3(x, box.min.y - 0.05, z), UPD); return p ? p.y : null; },
      side: (z, y) => { const p = hit(new V3(box.max.x + 0.05, y, z), LFT); return p ? p.x : null; },
    };
    F.mz = clamp((s.y - my + 0.01) / (0.028 * u), 0.65, 1); // muzzle pieces shrink on guns whose sights sit low over the bore
    F.sx = (z, y) => { const v = F.side(z, y); return v === null ? clamp(box.max.x * 0.7, 0.008, 0.03) : clamp(v, 0.004, 0.05); }; // the near side of the gun there
    F.bt = (z) => { const v = F.bot(z); return v === null || v < my - 0.05 ? my - 0.012 * u : v; }; // the underside there (not the magazine)
    F.tp = (z) => { const v = F.top(z); return v === null || v > s.y ? my + 0.012 * u : v; };
    F.edge = (z, sgn = 1) => { for (let x = 0.036; x > 0.007; x -= 0.003) { const y = F.top(z, sgn * x); if (y !== null && y < s.y + 0.03 && y > my - 0.012) return [sgn * Math.max(x, 0.02), y]; } return null; }; // the top corner of the gun's side there (kept clear of the sight line)
    return F;
  }
  const TM = new THREE.Object3D();
  function builder(g, id) {
    const F = frame(g), root = new THREE.Group(), buckets = new Map();
    root.name = 'mythic';
    const B = {
      F, root, buckets, gun: g, key: '', R: mul32(hash(id + '|' + F.type)), into: root, noClear: false,
      push(mt, geo, m) { let bk = buckets.get(B.into); if (!bk) buckets.set(B.into, (bk = new Map())); let l = bk.get(m); if (!l) bk.set(m, (l = [])); l.push([geo, mt, B.noClear]); },
      // a still piece (still relative to B.into): merged with the other still pieces of its material into one mesh
      put(geo, m, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { TM.position.set(x, y, z); TM.rotation.set(rx, ry, rz); TM.scale.set(sx, sy, sz); TM.updateMatrix(); B.push(TM.matrix.clone(), geo, m); },
      // the same, its +z turned to point along (dx, dy, dz), then rolled about that
      putDir(geo, m, x, y, z, dx, dy, dz, sx = 1, sy = sx, sz = sx, roll = 0) { TM.position.set(x, y, z); TM.quaternion.copy(dirQ(dx, dy, dz, roll)); TM.scale.set(sx, sy, sz); TM.updateMatrix(); B.push(TM.matrix.clone(), geo, m); },
      // a piece that moves: a mesh of its own
      mesh(geo, m, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, par = B.into) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); if (B.noClear) o.userData.noClear = true; par.add(o); return o; },
      meshDir(geo, m, x, y, z, dx, dy, dz, sx = 1, sy = sx, sz = sx, par = B.into) { const o = B.mesh(geo, m, x, y, z, 0, 0, 0, sx, sy, sz, par); o.quaternion.copy(dirQ(dx, dy, dz, 0)); return o; },
      group(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, par = B.into) { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); par.add(o); return o; },
    };
    return B;
  }
  function dirQ(dx, dy, dz, roll) { TV.set(dx, dy, dz).normalize(); TQ.setFromUnitVectors(ZA, TV); if (roll) TQ.multiply(RQ.setFromAxisAngle(ZA, roll)); return TQ; }
  const MERGED = new Map();
  function finish(g, B, key, upd) {
    const { F, root } = B; let gi = 0;
    for (const [grp, bk] of B.buckets) {
      let mi = 0;
      for (const [m, parts] of bk) {
        const k = key + '|' + gi + '|' + mi++; let geo = MERGED.get(k);
        if (!geo) { geo = mergeG(parts.map((p) => [p[0], p[1]])); MERGED.set(k, geo); }
        const o = new THREE.Mesh(geo, m); o.userData.parts = parts; grp.add(o);
      }
      gi++;
    }
    // aiming down the sights looks along the line from the sight forward: anything of the model in that line lifts the
    // sight above it (the gun then sits a little lower when you aim), so the model never blocks your view
    root.updateMatrixWorld(true);
    const s = F.s; let top = -Infinity;
    const scan = (geo, mw) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { TV.fromBufferAttribute(p, i).applyMatrix4(mw); if (TV.z > s.z + 0.004 && Math.abs(TV.x - s.x) < 0.016 && TV.y > top) top = TV.y; } };
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.userData.parts) { for (const [geo, mt, nc] of o.userData.parts) if (!nc) scan(geo, M4.multiplyMatrices(o.parent.matrixWorld, mt)); delete o.userData.parts; }
      else if (!o.userData.noClear) scan(o.geometry, o.matrixWorld);
      o.raycast = NOOP; o.castShadow = false; o.receiveShadow = false;
    });
    if (top > s.y - 0.003) s.y = top + 0.006;
    g.add(root);
    if (!upd) return;
    let drv = null; root.traverse((o) => { if (!drv && o.isMesh) drv = o; });
    if (!drv) return;
    drv.frustumCulled = false; let last = 0;
    drv.onBeforeRender = () => {
      const n = performance.now(); if (n === last) return;
      const dt = last ? Math.min(0.05, (n - last) / 1000) : 0.016; last = n;
      try { upd(n / 1000, dt, g.userData.shotT ? (n - g.userData.shotT) / 1000 : 99); } catch (e) { drv.onBeforeRender = NOOP; }
    };
  }

  // ======================= the nine models =======================
  // B.F: z0..z1 the run from the sight to the muzzle, my the barrel's height, u a size that grows with the gun,
  // k the gun's length relative to a rifle. Gun space: barrel +z, up +y, the side you see in first person +x.
  const MODELS = {
    // ---------------- Gothic: Requiem ----------------
    requiem(B) {
      const { F, R } = B, u = F.u, uh = F.u * F.mz, k = F.k, my = F.my, z0 = F.z0, z1 = F.z1, run = F.run;
      const silver = M.silver(), gold = M.gold();
      const glass = mat('rq_glass', { c: 0xffffff, map: roseTex(false), e: 0xffffff, emap: roseTex(true), ei: 1, r: 0.1, m: 0.1, env: 0.4 });
      const bellM = mat('rq_bell', { c: 0xd8dae4, r: 0.16, m: 1, env: 1.25, ds: true });
      // a façade of organ pipes standing on a gilded plinth, tallest in the middle
      const n = F.short ? 5 : 9, sp = 0.0105 * u, zc = z0 + run * 0.68, zA = zc - ((n - 1) / 2) * sp, yb = my - 0.012 * u, xb = Math.max(F.sx(zc, my) + 0.004 * u, 0.018), ph = F.short ? 0.7 : 1;
      B.put(U.box(), gold, xb + 0.004 * u, yb, zc, 0, 0, 0, 0.012 * u, 0.006 * u, n * sp + 0.006 * u);
      B.put(U.box(), gold, xb + 0.004 * u, yb - 0.0045 * u, zc, 0, 0, 0, 0.014 * u, 0.003 * u, n * sp + 0.01 * u);
      const mouths = [];
      for (let i = 0; i < n; i++) {
        const d = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2), h = (0.032 + 0.03 * (1 - d * d)) * u * ph, r = 0.0042 * u, z = zA + i * sp, x = xb + 0.0062 * u;
        B.put(U.cyl(12, true), silver, x, yb + h / 2, z, 0, 0, 0, r, h, r);
        B.put(U.cone(12), silver, x, yb + 0.003 * u, z, PI, 0, 0, r, 0.008 * u, r); // the pipe's foot
        B.put(U.tor(0.22, 14, 5), gold, x, yb + h * 0.86, z, PI / 2, 0, 0, r * 1.05);
        B.put(U.box(), M.black(), x + r * 0.78, yb + h * 0.22, z, 0, 0, 0, 0.0016, 0.0055 * u, r * 1.1); // the mouth
        const mm = mat('rq_mouth' + i, { basic: true, c: 0xffd890, add: true, op: 0 });
        mouths.push(B.mesh(U.box(), mm, x + r * 0.98, yb + h * 0.22, z, 0, 0, 0, 0.0012, 0.005 * u, r * 1.05));
      }
      // a rose window on the receiver
      const zr = z0 + run * 0.22, yr = my - 0.004 * u, xr = F.sx(zr, yr) + 0.0015, rr = 0.016 * u;
      B.put(U.cyl(28), glass, xr + 0.0015, yr, zr, 0, 0, PI / 2, rr, 0.003, rr);
      B.put(U.tor(0.1, 32, 6), silver, xr + 0.0032, yr, zr, 0, PI / 2, 0, rr);
      B.put(U.tor(0.16, 20, 5), silver, xr + 0.0032, yr, zr, 0, PI / 2, 0, rr * 0.36);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; B.put(U.box(), silver, xr + 0.0034, yr + Math.sin(a) * rr * 0.68, zr + Math.cos(a) * rr * 0.68, -a, 0, 0, 0.0014, 0.0011, rr * 0.62); }
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + PI / 8; B.put(U.sph(6, 4), gold, xr + 0.0034, yr + Math.sin(a) * rr * 1.08, zr + Math.cos(a) * rr * 1.08, 0, 0, 0, 0.0016 * u); }
      // a ring and four gothic pinnacles round the muzzle (on the diagonals, clear of the sight line)
      const mr = 0.0125 * uh;
      B.put(U.tor(0.22, 20, 6), silver, 0, my, z1 + 0.002, 0, 0, 0, mr);
      for (let i = 0; i < 4; i++) {
        const a = PI / 4 + (i * PI) / 2, x = Math.cos(a) * mr * 1.1, y = my + Math.sin(a) * mr * 1.1;
        B.putDir(U.spikeZ(4), silver, x, y, z1 - 0.002, Math.cos(a) * 0.25, Math.sin(a) * 0.25, 1, 0.0032 * uh, 0.0032 * uh, 0.018 * uh, PI / 4);
        B.put(U.sph(8, 6), gold, x, y, z1 - 0.003, 0, 0, 0, 0.0028 * uh);
      }
      // a bell under the barrel
      const zb = z1 - 0.032 * k, yB = F.bt(zb) - 0.001;
      B.put(U.box(), silver, 0, yB - 0.002 * u, zb, 0, 0, 0, 0.0022 * u, 0.004 * u, 0.0022 * u);
      const bell = B.group(0, yB - 0.004 * u, zb);
      B.mesh(U.bell(), bellM, 0, 0, 0, 0, 0, 0, u * 1.2, u * 1.2, u * 1.2, bell);
      B.mesh(U.sph(8, 6), M.gold(), 0, -0.0118 * u, 0, 0, 0, 0, 0.0021 * u, 0.0021 * u, 0.0021 * u, bell);
      // twin spires at the back of the receiver, either side of your sights
      const zsp = F.s.z + 0.05 * k;
      for (const sgn of [1, -1]) {
        const e = F.edge(zsp, sgn); if (!e) continue;
        const [x, y] = e, h = 0.03 * u * ph;
        B.put(U.box(), silver, x, y + 0.002 * u, zsp, 0, 0, 0, 0.0075 * u, 0.004 * u, 0.0075 * u);
        B.putDir(U.spikeZ(4), silver, x, y + 0.004 * u, zsp, 0, 1, 0, 0.0034 * u, 0.0034 * u, h, PI / 4);
        for (const dz of [-1, 1]) B.putDir(U.spikeZ(4), silver, x, y + 0.004 * u, zsp + dz * 0.0046 * u, 0, 1, 0, 0.0017 * u, 0.0017 * u, h * 0.45, PI / 4);
        B.put(U.sph(8, 6), gold, x, y + 0.004 * u + h * 0.5, zsp, 0, 0, 0, 0.0019 * u);
      }
      // a sleeve of black lacquer on the barrel, banded in silver
      if (!F.short) {
        const lacq = mat('rq_lacq', { c: 0x0e0b12, r: 0.18, m: 0.3, env: 0.9 }), zs0 = z1 - 0.17 * k, zs1 = z1 - 0.024 * k, zm = (zs0 + zs1) / 2, rs = clamp(F.tp(zm) - my, 0.006, 0.014) + 0.002 * u;
        B.put(U.cylZ(6), lacq, 0, my, zm, 0, 0, 0, rs, rs, zs1 - zs0);
        for (let i = 0; i <= 3; i++) B.put(U.tor(0.2, 6, 4), silver, 0, my, zs0 + ((zs1 - zs0) * i) / 3, 0, 0, PI / 6, rs * 1.06);
      }
      const mm = mouths.map((o) => o.material);
      return (t, dt, sa) => {
        for (let i = 0; i < mm.length; i++) { const q = sa - i * 0.035; mm[i].opacity = clamp(0.16 + 0.1 * Math.sin(t * 2 + i) + (q > 0 ? Math.exp(-q * 7) : 0), 0, 1); }
        glass.emissiveIntensity = 0.85 + 0.25 * Math.sin(t * 1.7) + 1.4 * kick(sa, 5);
        bell.rotation.x = 0.4 * Math.exp(-sa * 2.6) * Math.sin(sa * 15) + Math.sin(t * 1.3) * 0.05; bell.rotation.z = Math.sin(t * 0.9) * 0.05;
      };
    },

    // ---------------- Sinister: the Hungering Maw ----------------
    maw(B) {
      const { F, R } = B, u = F.u, uh = F.u * F.mz, k = F.k, my = F.my, z0 = F.z0, z1 = F.z1, run = F.run;
      const flesh = mat('mw_flesh', { c: 0xffffff, map: fleshTex(false), e: 0xff2010, emap: fleshTex(true), ei: 0.6, r: 0.3, m: 0.05, env: 0.3 });
      const bone = mat('mw_bone', { c: 0xe6dcc4, map: boneTex(), r: 0.55 });
      const tooth = mat('mw_tooth', { c: 0xf2ead2, r: 0.25, env: 0.3 });
      const gum = mat('mw_gum', { c: 0x6a0a14, r: 0.3, e: 0x300000, ei: 0.6 });
      const eyeM = mat('mw_eye', { c: 0xffffff, map: eyeTex(false), e: 0xffffff, emap: eyeTex(true), ei: 0.9, r: 0.1, env: 0.6 });
      // a mass of flesh grown over the front of the barrel (it breathes), left open on top so the sights stay clear
      const zf = z0 + run * 0.55, zfe = z1 - 0.012 * uh, fg = B.group(0, my, (zf + zfe) / 2), half = (zfe - zf) / 2;
      B.into = fg;
      const nl = Math.max(4, Math.round((zfe - zf) / (0.016 * uh)));
      for (let i = 0; i < nl; i++) for (let j = 0; j < 3; j++) {
        const a = -PI * 0.92 + R() * PI * 1.12, rr = (0.0105 + R() * 0.006) * uh, d = 0.0085 * uh;
        B.put(U.sph(12, 9), flesh, Math.cos(a) * d, Math.sin(a) * d, -half + (i / (nl - 1)) * half * 2 + (R() - 0.5) * 0.008, R() * 3, R() * 3, 0, rr * 1.1, rr * 0.85, rr * 1.4);
      }
      B.into = B.root;
      // bone ribs gripping it from below
      const nr = F.short ? 2 : 3;
      for (let i = 0; i < nr; i++) {
        const z = zf - 0.012 * u - i * 0.014 * u, cy = my - 0.004 * u, rx = Math.max(clamp(F.sx(z, my) + 0.004 * u, 0.012 * u, 0.03 * u), 0.022), ry = clamp((F.tp(z) - F.bt(z)) / 2 + 0.004 * u, 0.013 * u, 0.028 * u);
        for (const sg of [0, PI]) B.put(U.tor(0.12, 18, 6, PI * 0.72), bone, 0, cy, z, 0, sg, -PI * 0.5, ry, rx, rx); // (turned a quarter: its x is the height)
      }
      // teeth round the muzzle in two jaws that bite open with every shot
      const tr = 0.0118 * uh, jawU = B.group(0, my, z1 - 0.002), jawD = B.group(0, my, z1 - 0.002);
      B.put(U.tor(0.32, 18, 6), gum, 0, my, z1 - 0.004 * uh, 0, 0, 0, tr * 1.05, tr * 1.05, tr * 1.6);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + 0.26, c = Math.cos(a), s = Math.sin(a), L = (0.008 + R() * 0.006) * uh, r = 0.0021 * uh;
        B.meshDir(U.spikeZ(5), tooth, c * tr, s * tr, 0, -c * 0.55, -s * 0.55, 1, r, r, L, s > 0 ? jawU : jawD);
      }
      // an eye on the side, in a socket of flesh, with lids
      const ze = z0 + run * 0.26, ye = my - 0.004 * u, xe = F.sx(ze, ye) + 0.004 * u, er = 0.0105 * u;
      B.put(U.sph(12, 8), flesh, xe - er * 0.35, ye, ze, 0, 0, 0, er * 0.9, er * 1.45, er * 1.6);
      B.putDir(U.tor(0.32, 20, 8), flesh, xe + er * 0.15, ye, ze, 1, 0, 0, er * 1.12);
      const eye = B.group(xe + er * 0.22, ye, ze), lids = B.group(xe + er * 0.22, ye, ze);
      B.mesh(U.sph(18, 12), eyeM, 0, 0, 0, 0, PI / 2, 0, er, er, er, eye);
      const lidU = B.mesh(U.lid(false), flesh, 0, 0, 0, 0, 0, 0.7, er * 1.12, er * 1.12, er * 1.12, lids), lidD = B.mesh(U.lid(true), flesh, 0, 0, 0, 0, 0, -0.7, er * 1.12, er * 1.12, er * 1.12, lids);
      // tentacles hanging under the barrel
      const zt = z1 - 0.034 * k, ten = [];
      for (let i = 0; i < 2; i++) {
        const pts = [[0, 0, 0], [0.002, -0.01, 0.003], [0.006, -0.02, 0], [0.01, -0.027, -0.008], [0.008, -0.032, -0.016], [0.004, -0.033, -0.02]];
        const gq = B.group(i ? -0.003 * u : 0.004 * u, F.bt(zt - i * 0.012 * k) + 0.002, zt - i * 0.012 * k);
        B.mesh(GEO('mwTen' + i, () => tube(i ? mirror(pts) : pts, 0.0034, 0.0005, 18, 7, 1.3)), flesh, 0, 0, 0, 0, 0, 0, u * (1 - i * 0.2), u * (1 - i * 0.2), u * (1 - i * 0.2), gq);
        ten.push(gq);
      }
      const st = { next: 0, ty: 0, tz: 0, blink: 2, b0: -9 };
      return (t, dt, sa) => {
        const b = beat(t, 3.6), kk = kick(sa, 7);
        fg.scale.set(1 + b * 0.05 + kk * 0.07, 1 + b * 0.05 + kk * 0.07, 1 + b * 0.025);
        flesh.emissiveIntensity = 0.4 + b * 0.9 + kk * 0.8;
        const open = 0.06 + kk * 0.55; jawU.rotation.x = -open; jawD.rotation.x = open;
        if (t > st.next) { st.next = t + 0.7 + Math.random() * 2; st.ty = -0.9 + Math.random() * 1.6; st.tz = -0.45 + Math.random() * 0.9; }
        const fy = sa < 0.7 ? -0.7 : st.ty, fz = sa < 0.7 ? 0.05 : st.tz, e = Math.min(1, dt * 14);
        eye.rotation.y += (fy - eye.rotation.y) * e; eye.rotation.z += (fz - eye.rotation.z) * e;
        if (t > st.blink) { st.blink = t + 1.8 + Math.random() * 4; st.b0 = t; }
        const bk = t - st.b0 < 0.17 ? Math.sin(((t - st.b0) / 0.17) * PI) : 0;
        lidU.rotation.z = 0.7 - (PI / 2 + 0.7) * bk; lidD.rotation.z = -0.7 + (PI / 2 + 0.7) * bk;
        for (let i = 0; i < ten.length; i++) { ten[i].rotation.x = Math.sin(t * 1.7 + i * 2) * 0.25 - kk * 0.35; ten[i].rotation.z = Math.sin(t * 1.3 + i) * 0.2; }
      };
    },

    // ---------------- Cute: Wishmaker ----------------
    wishmaker(B) {
      const { F, R } = B, u = F.u, uh = F.u * F.mz, k = F.k, my = F.my, z0 = F.z0, z1 = F.z1, run = F.run;
      const gold = M.gold(), starM = mat('wm_star', { c: 0xffe070, e: 0xffb020, ei: 0.7, r: 0.22, m: 0.7, env: 1.1 });
      const heartM = mat('wm_heart', { c: 0xff5aa8, e: 0xff2a88, ei: 0.8, r: 0.08, m: 0.1, env: 1.2, op: 0.92 });
      const wingM = mat('wm_wing', { c: 0xffffff, map: wingTex(false), e: 0xffffff, emap: wingTex(true), ei: 1.1, r: 0.2, m: 0.05, env: 0.6, op: 0.62, ds: true });
      const candy = mat('wm_candy', { c: 0xffffff, map: candyTex(), r: 0.28, m: 0.05, env: 0.6 });
      const ribbon = mat('wm_ribbon', { c: 0xff7ac0, r: 0.45, m: 0.05, ds: true });
      const twinkle = mat('wm_twinkle', { basic: true, c: 0xfff4c0, add: true, op: 0.95 });
      // the wishing star on the muzzle (the shot comes out through the hole in its middle)
      const sg = B.group(0, my, z1 + 0.007 * uh);
      B.mesh(U.star(), starM, 0, 0, 0, 0, 0, 0, 0.021 * uh, 0.021 * uh, 0.021 * uh, sg);
      // fairy wings out of the gun's shoulders
      const zw = z0 + run * 0.3, wings = [], ws = 0.5 + 0.5 * k;
      B.noClear = true;
      for (const sgn of [1, -1]) {
        const e = F.edge(zw, sgn) || [sgn * Math.max(F.sx(zw, my), 0.02), my + 0.01 * u];
        const hinge = B.group(e[0], e[1] - 0.002 * u, zw), w = B.group(0, 0, 0, 0, 0, sgn > 0 ? 0 : PI, hinge);
        B.mesh(U.wing(), wingM, 0, 0, 0, 0, 0, 0, 0.1 * u * ws, 1, 0.085 * u * ws, w);
        wings.push([hinge, sgn]);
      }
      B.noClear = false;
      // a heart gem in a gold setting, three little stars going round it
      const zh = z0 + run * 0.42, yh = my - 0.006 * u, xh = F.sx(zh, yh) + 0.002, hg = B.group(xh, yh, zh, 0, PI / 2, 0);
      B.into = hg; B.put(U.heart(), gold, 0, 0, -0.0012, 0, 0, 0, 0.0135 * u, 0.0135 * u, 0.006 * u); B.into = B.root;
      const heart = B.mesh(U.heart(), heartM, 0, 0, 0.0018 * u, 0, 0, 0, 0.0112 * u, 0.0112 * u, 0.0112 * u, hg);
      const orb = B.group(xh + 0.006 * u, yh, zh); B.noClear = true;
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; B.mesh(U.star(), twinkle, 0, Math.sin(a) * 0.017 * u, Math.cos(a) * 0.017 * u, 0, PI / 2, 0, 0.0034 * u, 0.0034 * u, 0.0034 * u, orb); }
      B.noClear = false;
      // a candy-cane sleeve on the barrel, gold bands at its ends
      if (!F.short) {
        const zs0 = z1 - 0.13 * k, zs1 = z1 - 0.004, zc = (zs0 + zs1) / 2, rs = clamp(F.tp(zc) - my, 0.007, 0.016) + 0.0025;
        B.put(U.cylZ(20), candy, 0, my, zc, 0, 0, 0, rs, rs, zs1 - zs0);
        for (const z of [zs0, zs1]) B.put(U.tor(0.22, 20, 6), gold, 0, my, z, 0, 0, 0, rs * 1.04);
      }
      // a bow under the barrel, its tails blowing about
      const zb = z1 - 0.05 * k, yb = F.bt(zb) - 0.002;
      B.put(U.sph(10, 8), ribbon, 0.0062 * u, yb - 0.003 * u, zb, 0, 0, 0.5, 0.0065 * u, 0.0036 * u, 0.0034 * u);
      B.put(U.sph(10, 8), ribbon, -0.0062 * u, yb - 0.003 * u, zb, 0, 0, -0.5, 0.0065 * u, 0.0036 * u, 0.0034 * u);
      B.put(U.sph(8, 6), ribbon, 0, yb - 0.003 * u, zb, 0, 0, 0, 0.003 * u);
      const tails = [];
      for (const sgn of [1, -1]) { const tg = B.group(sgn * 0.002 * u, yb - 0.004 * u, zb); B.mesh(U.box(), ribbon, 0, -0.011 * u, 0, 0, 0, sgn * 0.25, 0.0042 * u, 0.022 * u, 0.0008, tg); tails.push(tg); }
      const st = { spin: 0 };
      return (t, dt, sa) => {
        const kk = kick(sa, 4), b = beat(t, 3);
        st.spin += dt * (1.1 + kk * 16); sg.rotation.z = st.spin; sg.scale.setScalar(1 + kk * 0.22);
        starM.emissiveIntensity = 0.6 + 0.2 * Math.sin(t * 3) + kk * 1.6;
        const th = 0.5 + 0.13 * Math.sin(t * 9) + kk * 0.35 * Math.sin(sa * 28);
        for (const [h, sgn] of wings) h.rotation.z = sgn * th;
        heart.scale.setScalar(0.0112 * u * (1 + b * 0.12 + kk * 0.25)); heartM.emissiveIntensity = 0.6 + b * 0.8 + kk;
        orb.rotation.x = t * 2.2;
        tails.forEach((g, i) => { g.rotation.x = Math.sin(t * 2.2 + i * 1.7) * 0.3 - kk * 0.3; g.rotation.z = Math.sin(t * 1.6 + i) * 0.12; });
      };
    },

    // ---------------- Spectral: Phantom Lantern ----------------
    phantom(B) {
      const { F, R } = B, u = F.u, uh = F.u * F.mz, k = F.k, my = F.my, z0 = F.z0, z1 = F.z1, run = F.run;
      const iron = M.iron(), flame = mat('ph_flame', { basic: true, c: 0x60ffd0, add: true, op: 0.9 }), core = mat('ph_core', { basic: true, c: 0xe8fff8, add: true, op: 0.9 });
      const glassM = mat('ph_glass', { c: 0x9affe8, e: 0x40ffc0, ei: 0.6, r: 0.05, m: 0.1, env: 1, op: 0.3 });
      const wispM = mat('ph_wisp', { basic: true, c: 0x80e8ff, add: true, op: 0.6 });
      // a lantern of ghost-fire hanging under the barrel on two links of chain
      const zl = z1 - 0.05 * k, yl = F.bt(zl) - 0.001;
      B.put(U.box(), iron, 0, yl - 0.0015 * u, zl, 0, 0, 0, 0.004 * u, 0.003 * u, 0.006 * u);
      const sw = B.group(0, yl - 0.003 * u, zl), ly = -0.012 * u, lh = 0.024 * u, lr = 0.0085 * u, gy = ly - 0.0075 * u;
      B.into = sw;
      B.put(U.link(), iron, 0, -0.0035 * u, 0, PI / 2, 0, 0, 0.0026 * u);
      B.put(U.link(), iron, 0, -0.0083 * u, 0, PI / 2, 0, PI / 2, 0.0026 * u);
      B.put(U.cone(6), iron, 0, ly - 0.0025 * u, 0, 0, 0, 0, lr * 1.25, 0.008 * u, lr * 1.25);
      B.put(U.tor(0.3, 10, 5), iron, 0, ly + 0.0028 * u, 0, PI / 2, 0, 0, 0.0018 * u);
      B.put(U.cyl(6), iron, 0, gy, 0, 0, 0, 0, lr * 1.15, 0.0016 * u, lr * 1.15);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; B.put(U.box(), iron, Math.cos(a) * lr * 1.02, gy - lh / 2, Math.sin(a) * lr * 1.02, 0, -a, 0, 0.0014 * u, lh, 0.0014 * u); }
      B.put(U.cyl(6), iron, 0, gy - lh, 0, 0, 0, 0, lr * 1.15, 0.0022 * u, lr * 1.15);
      B.put(U.cone(6), iron, 0, gy - lh - 0.003 * u, 0, PI, 0, 0, lr * 0.6, 0.004 * u, lr * 0.6);
      B.put(U.cyl(6), glassM, 0, gy - lh / 2, 0, 0, 0, 0, lr * 0.95, lh, lr * 0.95);
      B.into = B.root;
      const fl = B.mesh(U.sph(10, 8), flame, 0, gy - lh * 0.42, 0, 0, 0, 0, lr * 0.45, lh * 0.32, lr * 0.45, sw);
      const fc = B.mesh(U.sph(8, 6), core, 0, gy - lh * 0.56, 0, 0, 0, 0, lr * 0.22, lh * 0.15, lr * 0.22, sw);
      // chains draped over both sides
      const za = z0 + run * 0.08, zb = z0 + run * 0.5, ya = my + 0.004 * u, nL = Math.max(9, Math.round((zb - za) / (0.0056 * u)));
      for (const sgn of [1, -1]) {
        const xa = F.sx(za, ya), xb = F.sx(zb, ya);
        for (let i = 0; i <= nL; i++) {
          const t = i / nL, z = za + (zb - za) * t, sag = Math.sin(t * PI) * 0.024 * u, x = sgn * (xa + (xb - xa) * t + 0.003 * u + Math.sin(t * PI) * 0.004 * u), slope = -Math.cos(t * PI) * PI * 0.024 * u;
          B.putDir(U.link(), iron, x, ya - sag, z, 0, slope, zb - za, 0.0023 * u, 0.0023 * u, 0.0023 * u, i % 2 ? PI / 2 : 0);
        }
      }
      // three souls circling the barrel
      B.noClear = true;
      const wg = B.group(0, my, z1 - 0.02 * k), wisps = [];
      for (let i = 0; i < 3; i++) {
        const w = B.group(0, 0, 0, 0, 0, (i / 3) * TAU, wg);
        B.mesh(U.sph(8, 6), wispM, 0.021 * u, 0, 0, 0, 0, 0, 0.0034 * u, 0.0034 * u, 0.0034 * u, w);
        B.mesh(U.sph(8, 6), wispM, 0.021 * u, -0.0065 * u, 0, 0, 0, 0, 0.0022 * u, 0.0075 * u, 0.0022 * u, w);
        wisps.push(w);
      }
      B.noClear = false;
      // the gun's own ghost, a little bigger than the gun, drifting round it and lagging behind every shot
      let gg = MERGED.get(B.key + '|ghost');
      if (!gg) { const parts = []; B.gun.traverse((o) => { if (o.isMesh && o.visible && o.geometry && o.geometry.attributes.position) parts.push([o.geometry, o.matrixWorld]); }); gg = mergeG(parts); MERGED.set(B.key + '|ghost', gg); }
      const ghostM = mat('ph_ghost', { basic: true, c: 0x46ffc8, add: true, op: 0.14 }), gc = F.box.getCenter(new V3());
      B.noClear = true; const ghost = B.mesh(gg, ghostM, 0, 0, 0); ghost.renderOrder = 3; B.noClear = false;
      const f0 = fl.scale.clone(), c0 = fc.scale.clone();
      return (t, dt, sa) => {
        const kk = kick(sa, 4), fx = 0.86 + Math.sin(t * 13) * 0.08 + Math.sin(t * 29) * 0.06 + kk * 0.5;
        sw.rotation.x = Math.sin(t * 2.1) * 0.12 - kk * 0.45 * Math.cos(sa * 9); sw.rotation.z = Math.sin(t * 1.6) * 0.1;
        fl.scale.set(f0.x * (1 + kk * 0.3), f0.y * fx, f0.z * (1 + kk * 0.3)); fc.scale.set(c0.x, c0.y * fx, c0.z);
        flame.opacity = clamp(0.72 + 0.18 * Math.sin(t * 17) + kk * 0.3, 0, 1); glassM.emissiveIntensity = 0.5 + 0.2 * Math.sin(t * 7) + kk * 1.3;
        wg.rotation.z = t * 1.6 + kk * 1.5; wispM.opacity = clamp(0.45 + 0.15 * Math.sin(t * 3) + kk * 0.4, 0, 1);
        for (let i = 0; i < wisps.length; i++) wisps[i].position.z = Math.sin(t * 2.3 + i * 2) * 0.006 * u;
        const gs = 1.03 + 0.008 * Math.sin(t * 2.4) + kk * 0.05; ghost.scale.setScalar(gs);
        ghost.position.set(gc.x * (1 - gs) + Math.sin(t * 1.3) * 0.004, gc.y * (1 - gs) + Math.sin(t * 1.7) * 0.003 + 0.003, gc.z * (1 - gs) - kk * 0.035);
        ghostM.opacity = clamp(0.1 + 0.04 * Math.sin(t * 3.1) + (Math.sin(t * 23) > 0.9 ? 0.06 : 0) + kk * 0.2, 0, 1);
      };
    },

    // ---------------- Neon: Hyperdrive ----------------
    hyperdrive(B) {
      const { F, R } = B, u = F.u, uh = F.u * F.mz, k = F.k, my = F.my, z0 = F.z0, z1 = F.z1, run = F.run;
      const chrome = mat('hd_chrome', { c: 0xe4e8f4, r: 0.08, m: 1, env: 1.4 });
      const carbon = mat('hd_carbon', { c: 0xffffff, map: hexTex(false), e: 0xffffff, emap: hexTex(true), ei: 0.9, r: 0.3, m: 0.5, env: 0.7 });
      const cyan = mat('hd_cyan', { basic: true, c: 0x40e8ff }), ringC = mat('hd_ringC', { basic: true, c: 0x40e8ff, add: true, op: 0.8 }), ringM = mat('hd_ringM', { basic: true, c: 0xff40d0, add: true, op: 0.8 });
      const coreM = mat('hd_core', { basic: true, c: 0xff60e0, add: true, op: 1 }), tubeM = mat('hd_tube', { c: 0xa0c8ff, e: 0x2040ff, ei: 0.4, r: 0.05, env: 1.2, op: 0.3 });
      const panelM = mat('hd_panel', { basic: true, c: 0xffffff, map: panelTex(), add: true, op: 0.75, ds: true });
      // carbon rails down both sides of the barrel, past the muzzle, light running along them
      const zr0 = z0 + run * 0.45, zr1 = z1 + 0.03 * k, zc = (zr0 + zr1) / 2, len = zr1 - zr0, hr = 0.011 * u;
      for (const sgn of [1, -1]) {
        const x = sgn * (Math.max(F.sx(zc, my), 0.009) + 0.004 * u);
        B.put(U.box(), carbon, x, my, zc, 0, 0, 0, 0.0035 * u, hr, len);
        B.put(U.box(), cyan, x + sgn * 0.0019 * u, my, zc + 0.002, 0, 0, 0, 0.0006, 0.0018 * u, len * 0.9);
        for (const e of [1, -1]) B.put(U.box(), chrome, x, my + e * (hr / 2 + 0.0007), zc, 0, 0, 0, 0.0046 * u, 0.0014, len * 1.01);
        B.putDir(U.spikeZ(4), carbon, x, my, zr1 + len * 0.005, 0, 0, 1, 0.0028 * u, hr * 0.62, 0.012 * u);
      }
      // hologram rings round the line of fire
      B.noClear = true;
      const rings = [];
      for (let i = 0; i < 3; i++) {
        const rg = B.group(0, my, z1 - 0.01 * k + i * 0.016 * k), r = (0.0145 + i * 0.0022) * u, m = i === 1 ? ringM : ringC;
        B.mesh(U.tor(0.06, 36, 4), m, 0, 0, 0, 0, 0, 0, r, r, r, rg);
        for (let j = 0; j < 4; j++) { const a = (j / 4) * TAU; B.mesh(U.box(), m, Math.cos(a) * r * 1.14, Math.sin(a) * r * 1.14, 0, 0, 0, a, 0.0036 * u, 0.0009, 0.0009, rg); }
        rings.push(rg);
      }
      B.noClear = false;
      // an energy core in a glass tube on the side
      const zq = z0 + run * 0.2, yq = my - 0.008 * u, xq = F.sx(zq, yq) + 0.0075 * u, cl = Math.max(0.02, 0.042 * k), cr = 0.0062 * u;
      B.put(U.cylZ(16), tubeM, xq, yq, zq, 0, 0, 0, cr, cr, cl);
      for (const e of [-1, 1]) B.put(U.cylZ(12), chrome, xq, yq, zq + (e * cl) / 2, 0, 0, 0, cr * 1.2, cr * 1.2, 0.004 * u);
      for (let i = 0; i < 3; i++) B.put(U.tor(0.18, 16, 5), chrome, xq, yq, zq - cl * 0.25 + i * cl * 0.25, 0, 0, 0, cr * 1.08);
      B.put(U.box(), chrome, xq - cr * 0.9, yq, zq, 0, 0, 0, 0.003 * u, 0.004 * u, cl * 0.8);
      const coreO = B.mesh(U.sph(12, 8), coreM, xq, yq, zq, 0, 0, 0, cr * 0.55, cr * 0.55, cl * 0.42);
      // a hologram display floating over it
      B.noClear = true;
      const py = yq + 0.019 * u, panel = B.mesh(U.plane(), panelM, xq + 0.005 * u, py, zq, 0, 0, 0, Math.max(0.026, 0.034 * k), 0.018 * u, 1);
      panel.lookAt(TV.set(xq + 1, py + 0.55, zq - 0.7));
      B.noClear = false;
      // twin fins at the back of the receiver, light along their edges
      const zfn = F.s.z + 0.05 * k;
      for (const sgn of [1, -1]) {
        const e = F.edge(zfn, sgn); if (!e) continue;
        const fin = B.group(e[0], e[1] - 0.001, zfn, -0.55, 0, -sgn * 0.3), h = 0.026 * u * (0.6 + 0.4 * k);
        B.into = fin;
        B.put(U.box(), carbon, 0, h / 2, 0, 0, 0, 0, 0.0022 * u, h, 0.014 * u);
        B.put(U.box(), cyan, 0, h / 2, 0.0072 * u, 0, 0, 0, 0.003 * u, h, 0.0009);
        B.put(U.box(), cyan, 0, h + 0.0004, 0, 0, 0, 0, 0.003 * u, 0.0009, 0.014 * u);
        B.into = B.root;
      }
      const cs = coreO.scale.clone();
      return (t, dt, sa) => {
        const kk = kick(sa, 6);
        rings.forEach((r, i) => { r.rotation.z = t * (1.2 + i * 0.7) * (i % 2 ? -1 : 1); r.rotation.x = Math.sin(t * 0.9 + i) * 0.22; r.scale.setScalar(1 + kk * (0.35 + i * 0.15)); r.position.z = z1 - 0.01 * k + i * 0.016 * k + kk * 0.01 * (i + 1); });
        ringC.opacity = clamp(0.5 + 0.2 * Math.sin(t * 5) + kk * 0.5, 0, 1); ringM.opacity = clamp(0.5 + 0.2 * Math.sin(t * 5 + 2) + kk * 0.5, 0, 1);
        const p = 0.8 + 0.2 * Math.sin(t * 8) + kk * 0.5; coreO.scale.set(cs.x * p, cs.y * p, cs.z); coreM.opacity = clamp(0.7 + 0.3 * Math.sin(t * 8), 0, 1);
        panelM.opacity = (Math.sin(t * 37) > 0.93 ? 0.15 : 0.62) + kk * 0.3; panel.position.y = py + Math.sin(t * 1.4) * 0.0012;
        carbon.emissiveIntensity = 0.7 + 0.3 * Math.sin(t * 2.6) + kk * 1.2; cyan.color.setRGB(0.25 + 0.75 * kk, 0.91 + 0.09 * kk, 1);
      };
    },

    // ---------------- Toxic: Plague Reactor ----------------
    reactor(B) {
      const { F, R } = B, u = F.u, uh = F.u * F.mz, k = F.k, my = F.my, z0 = F.z0, z1 = F.z1, run = F.run;
      const metal = mat('rx_metal', { c: 0xffffff, map: grimeTex(), r: 0.55, m: 0.7, env: 0.5 });
      const glass = mat('rx_glass', { c: 0xd8ffe0, r: 0.04, env: 1.3, op: 0.26 });
      const goo = mat('rx_goo', { c: 0x7aff30, e: 0x5aff20, ei: 1, r: 0.15, op: 0.92 });
      const hose = mat('rx_hose', { c: 0xffffff, map: ribTex(), r: 0.75, m: 0.1 });
      const hazard = mat('rx_hazard', { c: 0xffffff, map: hazardTex(), r: 0.5, m: 0.2 });
      const bub = mat('rx_bub', { basic: true, c: 0xc8ff90, add: true, op: 0.85 });
      const cans = [];
      const can = (x, yb, z, h, r) => {
        for (const y of [yb + 0.002 * u, yb + h - 0.002 * u]) B.put(U.cyl(16), metal, x, y, z, 0, 0, 0, r * 1.2, 0.004 * u, r * 1.2);
        B.put(U.cyl(8), metal, x, yb + h + 0.002 * u, z, 0, 0, 0, r * 0.35, 0.004 * u, r * 0.35);
        B.put(U.cyl(16, true), glass, x, yb + h / 2, z, 0, 0, 0, r, h - 0.008 * u, r);
        for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; B.put(U.box(), metal, x + Math.cos(a) * r * 1.06, yb + h / 2, z + Math.sin(a) * r * 1.06, 0, -a, 0, 0.0015 * u, h - 0.008 * u, 0.0015 * u); }
        const lv = B.mesh(U.cyl(14), goo, x, yb + 0.004 * u + h * 0.35, z, 0, 0, 0, r * 0.86, h * 0.7, r * 0.86), bubs = [];
        for (let i = 0; i < 4; i++) bubs.push(B.mesh(U.sph(6, 5), bub, x + (R() - 0.5) * r, yb, z + (R() - 0.5) * r, 0, 0, 0, 0.0014 * u, 0.0014 * u, 0.0014 * u));
        cans.push({ lv, bubs, yb, h, ph: R() * 6 });
      };
      // a canister of glowing ooze on each side
      const r = 0.0066 * u, h = 0.034 * u, zA = z0 + run * 0.22, xA = Math.max(Math.max(F.sx(zA, my), F.sx(zA, my - 0.015)) + r * 1.2 + 0.002, 0.018 + r * 1.2), ybA = my - 0.016 * u;
      can(xA, ybA, zA, h, r);
      const zB = z0 + run * 0.4; can(-(Math.max(F.sx(zB, my), F.sx(zB, my - 0.015)) + r * 1.2 + 0.002), ybA, zB, h * 0.85, r * 0.9);
      // a hose from the near canister into a clamp on the barrel
      const hz1 = z1 - 0.03 * k, hx1 = F.sx(hz1, my) + 0.002, hy0 = ybA + h + 0.004 * u;
      const hg = tube([[xA, hy0, zA], [xA + 0.006 * u, hy0 + 0.007 * u, zA + (hz1 - zA) * 0.22], [hx1 + 0.012 * u, my + 0.011 * u, zA + (hz1 - zA) * 0.7], [hx1 + 0.003, my + 0.003, hz1]], 0.0022 * u, 0.0022 * u, 26, 7);
      B.put(hg, hose, 0, 0, 0);
      const cX = hx1 + 0.001, cY = clamp(F.tp(hz1) - my, 0.006, 0.02) + 0.002;
      for (const dz of [0, 0.004 * u]) B.put(U.tor(0.16, 20, 6), metal, 0, my, hz1 + dz, 0, 0, 0, cX, cY, cX);
      // a flared nozzle on the muzzle that drips
      B.put(U.frustZ(0.55), metal, 0, my, z1 + 0.005 * uh, 0, 0, 0, 0.011 * uh, 0.011 * uh, 0.012 * uh);
      B.put(U.tor(0.16, 20, 6), goo, 0, my, z1 + 0.011 * uh, 0, 0, 0, 0.011 * uh);
      const dy0 = my - 0.011 * uh, drip = B.mesh(U.sph(8, 6), goo, 0, dy0, z1 + 0.009 * uh, 0, 0, 0, 0.002 * uh, 0.0026 * uh, 0.002 * uh);
      // a hazard plate
      const zp = z0 + run * 0.52, yp = my - 0.008 * u; B.put(U.box(), hazard, F.sx(zp, yp) + 0.0012, yp, zp, 0, 0, 0, 0.0016, 0.012 * u, 0.022 * k);
      return (t, dt, sa) => {
        const kk = kick(sa, 5);
        goo.emissiveIntensity = 0.8 + 0.3 * Math.sin(t * 3.1) + kk * 1.4;
        for (const c of cans) {
          const lvl = (c.h - 0.012 * u) * (0.72 + 0.06 * Math.sin(t * 2.3 + c.ph) - kk * 0.12);
          c.lv.scale.y = lvl; c.lv.position.y = c.yb + 0.004 * u + lvl / 2;
          c.bubs.forEach((b, i) => { const p = (t * (0.55 + kk * 2) + i / c.bubs.length + c.ph) % 1; b.position.y = c.yb + 0.005 * u + p * lvl; b.visible = p < 0.97; });
        }
        const dp = (t * 0.7) % 1; drip.position.y = dy0 - (dp > 0.7 ? (dp - 0.7) * (dp - 0.7) * 0.3 : 0); drip.scale.setScalar(0.0022 * uh * (0.4 + Math.min(1, dp / 0.7) * 0.8)); drip.visible = dp < 0.95;
      };
    },

    // ---------------- Frostbite: Frostwyrm ----------------
    frostwyrm(B) {
      const { F, R } = B, u = F.u, uh = F.u * F.mz, k = F.k, my = F.my, z0 = F.z0, z1 = F.z1, run = F.run;
      const ice = mat('fw_ice', { c: 0xc8ecff, e: 0x3a90e0, ei: 0.45, r: 0.06, m: 0.1, env: 1.5, op: 0.85, flat: true });
      const deep = mat('fw_deep', { c: 0x7ac0f0, e: 0x2468c8, ei: 0.6, r: 0.08, m: 0.1, env: 1.3, op: 0.9, flat: true });
      const boneW = mat('fw_bone', { c: 0xe4f0fa, r: 0.4, m: 0.05, env: 0.6, flat: true });
      const eyeM = mat('fw_eye', { basic: true, c: 0x7af0ff });
      // the wyrm's skull round the muzzle: the shot comes out of its mouth
      B.put(U.sph(8, 6), boneW, 0, my + 0.0088 * uh, z1 - 0.006 * uh, 0, 0, 0, 0.0118 * uh, 0.0074 * uh, 0.028 * uh);
      B.put(U.sph(8, 6), boneW, 0, my + 0.0115 * uh, z1 - 0.024 * uh, 0, 0, 0, 0.0128 * uh, 0.0072 * uh, 0.014 * uh);
      for (const sgn of [1, -1]) {
        B.putDir(U.spikeZ(4), ice, sgn * 0.0072 * uh, my + 0.0135 * uh, z1 - 0.008 * uh, sgn * 0.35, 0.55, -1, 0.0022 * uh, 0.0022 * uh, 0.014 * uh);
        const hp = [[0, 0, 0], [0.006, 0.004, -0.012], [0.014, 0.008, -0.026], [0.022, 0.014, -0.036], [0.028, 0.024, -0.04]];
        B.put(GEO('fwHorn' + sgn, () => tube(sgn > 0 ? hp : mirror(hp), 0.0042, 0.0004, 18, 7, 1.1)), boneW, sgn * 0.007 * uh, my + 0.012 * uh, z1 - 0.026 * uh, 0, 0, 0, uh, uh, uh);
        B.put(U.sph(8, 6), eyeM, sgn * 0.0086 * uh, my + 0.0102 * uh, z1 + 0.0015 * uh, 0, 0, 0, 0.0021 * uh);
        for (let i = 0; i < 4; i++) B.putDir(U.spikeZ(4), ice, sgn * 0.0068 * uh, my + 0.003 * uh, z1 - 0.003 * uh + i * 0.006 * uh, 0, -1, 0.25, 0.0011 * uh, 0.0011 * uh, 0.0055 * uh);
        for (let i = 0; i < 3; i++) B.putDir(U.crystal(), i % 2 ? ice : deep, sgn * 0.009 * uh, my + 0.008 * uh - i * 0.004 * uh, z1 - 0.032 * uh - i * 0.004 * uh, sgn * 0.9, 0.15 - i * 0.3, -1, 0.003 * uh, 0.003 * uh, (0.016 - i * 0.003) * uh);
      }
      const jaw = B.group(0, my - 0.0062 * uh, z1 - 0.02 * uh);
      B.into = jaw;
      B.put(U.sph(8, 6), boneW, 0, -0.0028 * uh, 0.017 * uh, 0, 0, 0, 0.0102 * uh, 0.0048 * uh, 0.0225 * uh);
      for (const sgn of [1, -1]) for (let i = 0; i < 3; i++) B.putDir(U.spikeZ(4), ice, sgn * 0.0062 * uh, 0.0006 * uh, 0.02 * uh + i * 0.006 * uh, 0, 1, 0.2, 0.001 * uh, 0.001 * uh, 0.0045 * uh);
      B.into = B.root;
      // ice crystals growing out of both sides of the receiver
      const cluster = (x, y, z, sgn, n, size) => {
        for (let i = 0; i < n; i++) {
          const L = size * (0.5 + R() * 0.7), r = L * (0.16 + R() * 0.08);
          B.putDir(U.crystal(), R() < 0.5 ? ice : deep, x + sgn * R() * size * 0.15, y + (R() - 0.5) * size * 0.4, z + (R() - 0.5) * size * 0.7, sgn * (0.5 + R() * 0.8), R() * 1.1 - 0.25, -0.4 + R() * 0.6, r, r, L, R() * 3);
        }
      };
      const zq = z0 + run * 0.25; cluster(F.sx(zq, my), my - 0.002, zq, 1, 6, 0.028 * u);
      const zq2 = z0 + run * 0.4; cluster(-F.sx(zq2, my), my - 0.002, zq2, -1, 4, 0.024 * u);
      // more crystals standing up either side of the sights
      for (const sgn of [1, -1]) for (const [dz, L] of [[0.03, 0.024], [0.07, 0.03], [0.1, 0.02]]) {
        const z = F.s.z + dz * k, e = F.edge(z, sgn); if (!e) continue;
        B.putDir(U.crystal(), dz === 0.07 ? deep : ice, e[0], e[1] - 0.002, z, sgn * 0.45, 1, -0.35, 0.0042 * u, 0.0042 * u, L * u * (0.6 + 0.4 * k), R() * 3);
      }
      // icicles hanging under the barrel
      const ni = F.short ? 3 : 6;
      for (let i = 0; i < ni; i++) {
        const z = z0 + run * (0.45 + (0.42 * i) / ni), yb = F.bot(z); if (yb === null || yb < my - 0.045) continue;
        const L = (0.01 + R() * 0.018) * u, r = (0.0022 + R() * 0.0016) * u;
        B.putDir(U.spikeZ(6), ice, (R() - 0.5) * 0.006, yb + 0.001, z, (R() - 0.5) * 0.15, -1, (R() - 0.5) * 0.15, r, r, L);
      }
      return (t, dt, sa) => {
        const kk = kick(sa, 6);
        jaw.rotation.x = 0.1 + kk * 0.45 + Math.sin(t * 1.1) * 0.03;
        eyeM.color.setRGB(0.45 + 0.55 * kk, 0.85 + 0.15 * kk, 1);
        ice.emissiveIntensity = 0.4 + 0.15 * Math.sin(t * 2.2) + kk * 0.7; deep.emissiveIntensity = 0.55 + 0.2 * Math.sin(t * 1.7 + 1) + kk * 0.7;
      };
    },

    // ---------------- Infernal: Archfiend ----------------
    archfiend(B) {
      const { F, R } = B, u = F.u, uh = F.u * F.mz, k = F.k, my = F.my, z0 = F.z0, z1 = F.z1, run = F.run;
      const bone = mat('af_bone', { c: 0xa89482, map: scorchTex(), r: 0.6 });
      const horn = mat('af_horn', { c: 0xffffff, map: hornTex(), r: 0.4, m: 0.15, env: 0.4 });
      const iron = mat('af_iron', { c: 0x302824, r: 0.35, m: 0.9, env: 0.6 });
      const eyeF = mat('af_eye', { basic: true, c: 0xff4a00 }), dark = M.black();
      const fire = mat('af_fire', { basic: true, c: 0xff6a10, add: true, op: 0.85 }), sigil = mat('af_sigil', { basic: true, c: 0xff3a00, add: true, op: 0.9 });
      // a demon's skull bites down on the barrel
      B.put(U.sph(12, 9), bone, 0, my + 0.0072 * uh, z1 - 0.012 * uh, 0, 0, 0, 0.0145 * uh, 0.0122 * uh, 0.018 * uh);
      B.put(U.box(), bone, 0, my + 0.0108 * uh, z1 + 0.002 * uh, 0.3, 0, 0, 0.022 * uh, 0.0042 * uh, 0.006 * uh);
      for (const sgn of [1, -1]) {
        B.put(U.sph(8, 6), dark, sgn * 0.0058 * uh, my + 0.0072 * uh, z1 + 0.0032 * uh, 0, 0, 0, 0.0036 * uh, 0.003 * uh, 0.0026 * uh);
        B.put(U.sph(8, 6), eyeF, sgn * 0.0058 * uh, my + 0.0072 * uh, z1 + 0.0046 * uh, 0, 0, 0, 0.0018 * uh);
        B.putDir(U.spikeZ(5), bone, sgn * 0.0062 * uh, my + 0.0005 * uh, z1 + 0.0035 * uh, 0, -1, 0.12, 0.0017 * uh, 0.0017 * uh, 0.0095 * uh);
        for (let i = 0; i < 2; i++) B.putDir(U.spikeZ(4), bone, sgn * (0.0018 + i * 0.0018) * uh, my + 0.0012 * uh, z1 + 0.0045 * uh, 0, -1, 0.1, 0.0009 * uh, 0.0009 * uh, 0.004 * uh);
        const hp = [[0, 0, 0], [0.008, 0.006, -0.006], [0.018, 0.01, -0.016], [0.027, 0.016, -0.026], [0.032, 0.028, -0.03], [0.031, 0.04, -0.024]];
        B.put(GEO('afHorn' + sgn, () => tube(sgn > 0 ? hp : mirror(hp), 0.0055, 0.0005, 22, 8, 1.2)), horn, sgn * 0.0115 * uh, my + 0.0115 * uh, z1 - 0.016 * uh, 0, 0, 0, uh, uh, uh);
      }
      B.putDir(U.spikeZ(3), dark, 0, my + 0.0042 * uh, z1 + 0.005 * uh, 0, -1, 0.35, 0.0018 * uh, 0.0012 * uh, 0.0042 * uh);
      const jaw = B.group(0, my - 0.004 * uh, z1 - 0.018 * uh);
      B.into = jaw;
      B.put(U.box(), bone, 0, -0.0042 * uh, 0.0135 * uh, 0, 0, 0, 0.0175 * uh, 0.0042 * uh, 0.025 * uh);
      for (const sgn of [1, -1]) B.putDir(U.spikeZ(5), bone, sgn * 0.0064 * uh, -0.002 * uh, 0.0235 * uh, 0, 1, 0.1, 0.0015 * uh, 0.0015 * uh, 0.0075 * uh);
      B.into = B.root;
      // flames licking up out of the eyes
      B.noClear = true;
      const flames = [];
      for (const sgn of [1, -1]) { const f = B.mesh(U.sph(8, 6), fire, sgn * 0.0058 * uh, my + 0.0125 * uh, z1 + 0.0035 * uh, 0, 0, 0, 0.0022 * uh, 0.0065 * uh, 0.0022 * uh); f.userData.h = f.scale.y; flames.push(f); }
      // a sigil of fire turning on the side
      const zs = z0 + run * 0.3, ys = my - 0.004 * u, xs = F.sx(zs, ys) + 0.003 * u, sr = 0.017 * u, sg = B.group(xs, ys, zs, 0, PI / 2, 0);
      B.into = sg;
      B.put(U.tor(0.05, 40, 4), sigil, 0, 0, 0, 0, 0, 0, sr); B.put(U.tor(0.06, 32, 4), sigil, 0, 0, 0, 0, 0, 0, sr * 0.8);
      for (let i = 0; i < 5; i++) {
        const a1 = PI / 2 + (i * 2 * TAU) / 5, a2 = PI / 2 + ((i + 1) * 2 * TAU) / 5, x1 = Math.cos(a1) * sr * 0.8, y1 = Math.sin(a1) * sr * 0.8, x2 = Math.cos(a2) * sr * 0.8, y2 = Math.sin(a2) * sr * 0.8;
        B.put(U.box(), sigil, (x1 + x2) / 2, (y1 + y2) / 2, 0, 0, 0, Math.atan2(y2 - y1, x2 - x1), Math.hypot(x2 - x1, y2 - y1), 0.0011 * u, 0.0008);
      }
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; B.put(U.box(), sigil, Math.cos(a) * sr * 0.9, Math.sin(a) * sr * 0.9, 0, 0, 0, a, 0.0016 * u, 0.0034 * u, 0.0008); }
      B.into = B.root; B.noClear = false;
      // iron spikes along both sides
      const ns = F.short ? 3 : 5;
      for (let i = 0; i < ns; i++) {
        const z = z0 + run * (0.5 + (0.36 * i) / Math.max(1, ns - 1)), y = my + 0.002;
        for (const sgn of [1, -1]) B.putDir(U.spikeZ(5), iron, sgn * F.sx(z, y), y, z, sgn, 0.35, -0.7, 0.0028 * u, 0.0028 * u, 0.016 * u);
      }
      const nh = F.short ? 3 : 6;
      for (let i = 0; i < nh; i++) {
        const z = F.s.z + 0.02 + (z0 + run * 0.45 - F.s.z - 0.02) * (i / Math.max(1, nh - 1));
        for (const sgn of [1, -1]) { const e = F.edge(z, sgn); if (e) B.putDir(U.spikeZ(5), horn, e[0], e[1] - 0.001, z, sgn * 0.7, 1, -0.55, 0.0022 * u, 0.0022 * u, (0.011 + 0.005 * (i % 2)) * u); }
      }
      const st = { a: 0 };
      return (t, dt, sa) => {
        const kk = kick(sa, 6), fl = 0.8 + Math.sin(t * 11) * 0.1 + Math.sin(t * 23) * 0.08;
        jaw.rotation.x = 0.08 + kk * 0.5;
        eyeF.color.setRGB(1, 0.29 + 0.5 * kk, kk * 0.4);
        st.a += dt * (0.8 + kk * 8); sg.rotation.z = st.a;
        sigil.opacity = clamp(0.6 + 0.25 * Math.sin(t * 3) + kk * 0.5, 0, 1); fire.opacity = clamp(0.7 + 0.2 * Math.sin(t * 19) + kk * 0.3, 0, 1);
        flames.forEach((f, i) => { f.scale.y = f.userData.h * (fl + Math.sin(t * 17 + i * 3) * 0.15 + kk * 0.7); });
      };
    },

    // ---------------- Midway: Ringmaster ----------------
    ringmaster(B) {
      const { F, R } = B, u = F.u, uh = F.u * F.mz, k = F.k, my = F.my, z0 = F.z0, z1 = F.z1, run = F.run;
      const gold = M.gold(), brass = mat('rm_brass', { c: 0xe8b850, r: 0.18, m: 1, env: 1.2, ds: true });
      const bulbs = [0, 1, 2].map((i) => mat('rm_bulb' + i, { basic: true, c: 0xffe8a0 }));
      const cars = FAIR.concat([0xff8a20]).map((c, i) => mat('rm_car' + i, { c, r: 0.35, m: 0.2, env: 0.5 }));
      // a Ferris wheel turning on the side, its little cars hanging level
      const zh = z0 + run * 0.3, yh = my - 0.002 * u, Rw = 0.024 * u, xh = F.sx(zh, yh) + 0.012 * u;
      B.put(U.cyl(10), gold, (F.sx(zh, yh) + xh) / 2, yh, zh, 0, 0, PI / 2, 0.0022 * u, xh - F.sx(zh, yh), 0.0022 * u);
      const wheel = B.group(xh, yh, zh);
      B.into = wheel;
      for (const dx of [-0.0025 * u, 0.0025 * u]) B.put(U.tor(0.05, 40, 5), gold, dx, 0, 0, 0, PI / 2, 0, Rw);
      for (let i = 0; i < 4; i++) B.put(U.box(), gold, 0, 0, 0, (i * PI) / 4, 0, 0, 0.0012 * u, 0.0009 * u, Rw * 2);
      B.put(U.cyl(12), gold, 0, 0, 0, 0, 0, PI / 2, 0.0045 * u, 0.008 * u, 0.0045 * u);
      B.put(U.star(), cars[1], 0.0045 * u, 0, 0, 0, PI / 2, 0, 0.0062 * u);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; B.put(U.sph(6, 4), bulbs[i % 3], 0.0036 * u, Math.sin(a) * Rw, Math.cos(a) * Rw, 0, 0, 0, 0.0017 * u); }
      const gons = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU, gp = B.group(0, Math.sin(a) * Rw, Math.cos(a) * Rw, 0, 0, 0, wheel), m = cars[i];
        B.into = gp;
        B.put(U.box(), m, 0, -0.002 * u, 0, 0, 0, 0, 0.0008, 0.004 * u, 0.0008);
        B.put(U.cyl(8), m, 0, -0.0056 * u, 0, 0, 0, 0, 0.0034 * u, 0.0042 * u, 0.0034 * u);
        B.put(U.cone(8), m, 0, -0.0022 * u, 0, 0, 0, 0, 0.0037 * u, 0.0022 * u, 0.0037 * u);
        gons.push(gp);
      }
      B.into = B.root;
      // a brass horn on the muzzle
      const hornO = B.mesh(U.horn(), brass, 0, my, z1 - 0.004 * uh, 0, 0, 0, uh, uh, uh);
      B.put(U.tor(0.12, 28, 6), gold, 0, my, z1 - 0.004 * uh + 0.03 * uh, 0, 0, 0, 0.0208 * uh);
      // marquee bulbs along the near side, chasing
      const zb0 = z0 + run * 0.52, zb1 = z1 - 0.02 * k, nb = Math.max(5, Math.round((zb1 - zb0) / (0.011 * u))), yb = my + 0.0045 * u;
      for (let i = 0; i < nb; i++) { const z = zb0 + ((zb1 - zb0) * i) / (nb - 1), x = F.sx(z, yb) + 0.0018 * u; B.put(U.sph(6, 4), bulbs[i % 3], x, yb, z, 0, 0, 0, 0.0018 * u); B.put(U.box(), gold, x - 0.0012 * u, yb - 0.0026 * u, z, 0, 0, 0, 0.0012 * u, 0.0012 * u, 0.012 * u); }
      const st = { a: 0 };
      return (t, dt, sa) => {
        const kk = kick(sa, 4);
        st.a += dt * (0.7 + kk * 6); wheel.rotation.x = st.a;
        for (let i = 0; i < gons.length; i++) gons[i].rotation.x = -st.a + Math.sin(t * 2.4 + i) * 0.18 * (0.3 + kk);
        const ph = Math.floor(t * 7) % 3;
        for (let i = 0; i < 3; i++) bulbs[i].color.setHex(kk > 0.35 || i === ph ? 0xfff0b0 : 0x5a3c14);
        hornO.scale.setScalar(uh * (1 + kk * 0.16));
      };
    },
  };

  // ---- textures the models paint with ----
  function roseTex(glow) {
    return tex('rq_rose' + (glow ? 'g' : ''), 128, 128, (x, w) => {
      x.fillStyle = '#000'; x.fillRect(0, 0, w, w); const c = w / 2, RR = [0, 18, 38, 62], N = [6, 12, 16];
      for (let ring = 0; ring < 3; ring++) for (let i = 0; i < N[ring]; i++) {
        const a0 = (i / N[ring]) * TAU, a1 = ((i + 1) / N[ring]) * TAU; x.fillStyle = STAINED[(i + ring * 3) % STAINED.length]; x.globalAlpha = glow ? 1 : 0.8;
        x.beginPath(); x.arc(c, c, RR[ring + 1], a0, a1); x.arc(c, c, RR[ring], a1, a0, true); x.closePath(); x.fill();
      }
      x.globalAlpha = 1; x.strokeStyle = glow ? '#000' : '#1a1410'; x.lineWidth = 3;
      for (const r of [18, 38, 62]) { x.beginPath(); x.arc(c, c, r, 0, TAU); x.stroke(); }
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r0 = i % 2 ? 38 : 18; x.beginPath(); x.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); x.lineTo(c + Math.cos(a) * 62, c + Math.sin(a) * 62); x.stroke(); }
      x.fillStyle = glow ? '#fff4d0' : '#fff6d8'; x.beginPath(); x.arc(c, c, 7, 0, TAU); x.fill();
    });
  }
  function fleshTex(glow) { return tex('mw_flesh' + (glow ? 'g' : ''), 256, 256, (x, w, h, R) => { P.flesh(x, w, R, '#7a2026'); if (glow) P.fill(x, w, '#000'); P.cracks(x, w, R, glow ? '#ff2a10' : 'rgba(40,0,6,0.7)', 10, glow ? 1.6 : 1.2); }); }
  function boneTex() { return tex('mw_bone', 128, 128, (x, w, h, R) => P.bone(x, w, R)); }
  function eyeTex(glow) {
    return tex('mw_eye' + (glow ? 'g' : ''), 256, 128, (x, w, h, R) => {
      if (glow) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); }
      else {
        x.fillStyle = '#e8dcc8'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(170,20,20,0.6)';
        for (let i = 0; i < 28; i++) { let px = R() * w, py = R() * h; x.lineWidth = 0.6 + R(); x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 6; j++) { px += (R() - 0.5) * 22; py += (R() - 0.5) * 14; x.lineTo(px, py); } x.stroke(); }
        const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(90,0,0,0.55)'); gr.addColorStop(0.3, 'rgba(0,0,0,0)'); gr.addColorStop(0.7, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(90,0,0,0.55)'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      }
      const cx = w * 0.25, cy = h * 0.5, ri = h * 0.21, ig = x.createRadialGradient(cx, cy, 0, cx, cy, ri);
      ig.addColorStop(0, '#ffe060'); ig.addColorStop(0.6, glow ? '#ff7a00' : '#d06000'); ig.addColorStop(1, glow ? '#6a1000' : '#3a0800');
      x.fillStyle = ig; x.beginPath(); x.arc(cx, cy, ri, 0, TAU); x.fill();
      x.fillStyle = '#000'; x.beginPath(); x.ellipse(cx, cy, ri * 0.17, ri * 0.78, 0, 0, TAU); x.fill();
      if (!glow) { x.fillStyle = 'rgba(255,255,255,0.85)'; x.beginPath(); x.arc(cx - ri * 0.38, cy - ri * 0.38, ri * 0.13, 0, TAU); x.fill(); }
    });
  }
  function wingTex(glow) {
    return tex('wm_wing' + (glow ? 'g' : ''), 128, 128, (x, w, h, R) => {
      const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, glow ? '#3a68c8' : '#8ad0ff'); gr.addColorStop(0.5, glow ? '#b040c8' : '#ff9ae8'); gr.addColorStop(1, glow ? '#28a890' : '#90ffd8');
      x.fillStyle = gr; x.fillRect(0, 0, w, h); x.strokeStyle = glow ? '#b8e8ff' : 'rgba(255,255,255,0.95)'; x.lineWidth = 1.6;
      for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(0, h * 0.25); x.quadraticCurveTo(w * 0.4, h * (0.05 + i * 0.12), w, h * (i / 6)); x.stroke(); }
      for (let i = 0; i < 24; i++) { x.fillStyle = glow ? '#ffffff' : 'rgba(255,255,255,0.85)'; x.beginPath(); x.arc(R() * w, R() * h, 0.8 + R() * 1.4, 0, TAU); x.fill(); }
    });
  }
  function candyTex() { const t = tex('wm_candy', 128, 128, (x, w) => P.stripes(x, w, '#fff4f8', '#ff5aa0', 4)); t.repeat.set(1, 2); return t; }
  function hexTex(glow) { return tex('hd_hex' + (glow ? 'g' : ''), 128, 128, (x, w, h, R) => { P.fill(x, w, glow ? '#000' : '#121218'); P.noise(x, w, R, 700, glow ? 0 : 0.08); P.lattice(x, w, 8, 8.5, hexo, glow ? '#40e8ff' : '#2a3e50'); }); }
  function panelTex() {
    return tex('hd_panel', 128, 72, (x, w, h, R) => {
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.strokeStyle = '#40e8ff'; x.lineWidth = 2; x.strokeRect(3, 3, w - 6, h - 6);
      x.fillStyle = '#40e8ff'; for (let i = 0; i < 9; i++) { const bh = 8 + R() * 36; x.fillRect(10 + i * 8, h - 10 - bh, 5, bh); }
      x.fillStyle = '#ff40d0'; x.fillRect(86, 12, 32, 4); x.fillRect(86, 22, 22, 4); x.fillRect(86, 32, 28, 4);
      x.strokeStyle = '#ff40d0'; x.beginPath(); x.arc(101, 52, 9, 0, TAU * 0.75); x.stroke();
    });
  }
  function grimeTex() { return tex('rx_grime', 128, 128, (x, w, h, R) => { P.base(x, w, R, '#5c6058', 1200, 0.2); P.splatter(x, w, R, 'rgba(70,40,20,0.35)', 5); P.drips(x, w, R, 'rgba(110,220,50,0.5)', 4); }); }
  function ribTex() { const t = tex('rx_rib', 64, 64, (x, w, h, R) => { P.base(x, w, R, '#1a1c1e', 300, 0.1); x.fillStyle = 'rgba(0,0,0,0.6)'; for (let i = 0; i < 8; i++) x.fillRect((i / 8) * w, 0, 3, h); }); t.repeat.set(6, 1); return t; }
  function hazardTex() { return tex('rx_hazard', 128, 128, (x, w, h, R) => { P.stripes(x, w, '#e8c020', '#151515', 4); x.fillStyle = '#e8c020'; x.beginPath(); x.arc(w / 2, h / 2, 34, 0, TAU); x.fill(); SH.trefoil(x, w / 2, h / 2, 28, 0, '#151515'); P.noise(x, w, R, 600, 0.15); }); }
  function scorchTex() { return tex('af_scorch', 128, 128, (x, w, h, R) => { P.bone(x, w, R); P.soft(x, w, R, 'rgba(0,0,0,0)', 14, 'rgba(0,0,0,0)', 'rgba(30,10,0,0.45)', 10, 36); P.cracks(x, w, R, 'rgba(40,10,0,0.7)', 6, 1.2); }); }
  function hornTex() { const t = tex('af_horn', 64, 64, (x, w, h, R) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#3a2418'); g.addColorStop(0.7, '#1a0e0a'); g.addColorStop(1, '#0a0605'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 10; i++) x.fillRect((i / 10) * w, 0, 2, h); P.noise(x, w, R, 300, 0.12); }); return t; }

  // ======================= kill effects =======================
  const up = (y) => new V3(0, y, 0);
  const FX = {
    requiem(F, p) {
      F.glow(p, 0xfff0d0, 2.2, 0.5);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; F.emit(true, new V3(p.x + Math.cos(a) * 0.3, p.y + 0.2, p.z + Math.sin(a) * 0.3), new V3(Math.cos(a) * 1.7, rnd(0.2, 0.6), Math.sin(a) * 1.7), { life: rnd(0.8, 1.2), s0: 0.13, s1: 0.04, frame: 8, col: JEWEL[i % JEWEL.length], drag: 1.6, a: 0.95 }); }
      for (let i = 0; i < 10; i++) F.emit(true, new V3(p.x + rnd(-0.15, 0.15), p.y - 0.6 + i * 0.15, p.z + rnd(-0.15, 0.15)), up(rnd(1.2, 2.2)), { life: rnd(1.2, 1.8), s0: 0.16, s1: 0.1, frame: 12, col: 0xfff4d8, drag: 0.6, a: 0.85, rot: 0 });
      for (let i = 0; i < 18; i++) F.emit(true, p, rdir(rnd(2, 4.5)).add(up(1)), { life: rnd(0.6, 1.1), s0: rnd(0.04, 0.08), s1: 0.02, frame: 1, col: pick(JEWEL), grav: 4, drag: 0.6, spin: rnd(-8, 8) });
    },
    maw(F, p, sk, g) {
      if (g && g.fx && g.fx.bleed) g.fx.bleed(p, up(1), 48, 5, 0.035);
      F.glow(p, 0xff1010, 1.5, 0.3); F.smoke(p, 5, 0x3a0006, 0.5);
      for (let i = 0; i < 6; i++) F.emit(false, p, rdir(rnd(1.5, 3)).add(up(1.4)), { life: rnd(1, 1.6), s0: 0.11, s1: 0.13, frame: 13, col: 0xffe0c0, grav: 5, drag: 0.6, spin: rnd(-6, 6) });
      for (let i = 0; i < 16; i++) F.emit(false, p, rdir(rnd(2, 4)).add(up(1.6)), { life: rnd(0.7, 1.2), s0: rnd(0.04, 0.07), frame: 15, col: pick([0x8a0010, 0x5a0008, 0xc01828]), grav: 9, drag: 0.4 });
      for (let i = 0; i < 8; i++) F.emit(false, p, rdir(rnd(2, 3.5)).add(up(2)), { life: rnd(0.8, 1.3), s0: 0.05, s1: 0.04, frame: 2, col: 0xf0e6d0, grav: 8, drag: 0.4, spin: rnd(-10, 10) });
    },
    wishmaker(F, p) {
      F.glow(p, 0xffc0f0, 2.4, 0.45);
      for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; F.emit(true, p, new V3(Math.cos(a) * 2.6, rnd(-0.3, 0.3), Math.sin(a) * 2.6), { life: rnd(0.7, 1), s0: 0.1, s1: 0.03, frame: 14, col: PASTEL[i % PASTEL.length], drag: 2.2, a: 1, spin: rnd(-4, 4) }); }
      for (let i = 0; i < 14; i++) F.emit(true, p, rdir(rnd(1, 2.4)).add(up(1.4)), { life: rnd(1.2, 1.9), s0: 0.12, s1: 0.18, frame: 0, col: pick([0xff6ab0, 0xff9ad0, 0xffc0e0]), drag: 1.4, grav: -0.3, a: 0.95 });
      for (let i = 0; i < 24; i++) F.emit(false, p, rdir(rnd(1.5, 3.5)).add(up(1.8)), { life: rnd(1, 1.6), s0: 0.045, frame: 10, col: pick(PASTEL), grav: 5, drag: 0.8, spin: rnd(-8, 8) });
      F.emit(true, p, up(0.8), { life: 1.1, s0: 0.5, s1: 0.2, frame: 1, col: 0xffffff, a: 1, rot: 0, spin: 2 });
    },
    phantom(F, p) {
      F.glow(p, 0x60ffd0, 2, 0.5);
      F.emit(true, p, up(0.9), { life: 2.2, s0: 0.4, s1: 0.9, frame: 6, col: 0xb0fff0, drag: 0.4, a: 0.8, rot: 0 });
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; F.emit(true, new V3(p.x + Math.cos(a) * 0.3, p.y - 0.4 + i * 0.06, p.z + Math.sin(a) * 0.3), new V3(-Math.sin(a) * 1.2, rnd(0.8, 1.4), Math.cos(a) * 1.2), { life: rnd(1.2, 1.8), s0: 0.08, s1: 0.02, frame: 8, col: pick([0x60ffd0, 0x80d8ff, 0xe0fff8]), drag: 0.5, a: 0.9 }); }
      for (let i = 0; i < 8; i++) F.emit(false, new V3(p.x, p.y - 0.9, p.z), new V3(rnd(-1.4, 1.4), rnd(0.05, 0.2), rnd(-1.4, 1.4)), { life: rnd(1.5, 2.2), s0: 0.3, s1: 0.9, frame: 7, col: 0x8ab8c8, drag: 1.2, a: 0.4 });
    },
    hyperdrive(F, p) {
      F.glow(p, 0xff40d0, 2.2, 0.3);
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; F.emit(true, new V3(p.x, p.y - 0.5, p.z), new V3(Math.cos(a) * 3.4, 0, Math.sin(a) * 3.4), { life: 0.6, s0: 0.08, s1: 0.03, frame: 8, col: 0x40e8ff, drag: 2.5, a: 1 }); }
      for (let i = 0; i < 34; i++) F.emit(true, new V3(p.x + rnd(-0.3, 0.3), p.y + rnd(-1, 0.6), p.z + rnd(-0.3, 0.3)), new V3(rnd(-0.1, 0.1), rnd(0.6, 2.2), rnd(-0.1, 0.1)), { life: rnd(0.6, 1.2), s0: rnd(0.04, 0.08), frame: 10, col: pick([0xff40d0, 0x40e8ff, 0xffffff, 0x8a40ff]), drag: 0.6, a: 1, rot: 0 });
    },
    reactor(F, p, sk, g) {
      if (g && g.fx && g.fx.gasCloud) g.fx.gasCloud(p, 24);
      F.glow(p, 0x8aff30, 2.6, 0.45);
      F.emit(true, p, up(1.2), { life: 1.6, s0: 0.3, s1: 0.5, frame: 5, col: 0x9aff40, drag: 0.6, a: 0.9, rot: 0 });
      for (let i = 0; i < 22; i++) F.emit(true, p, rdir(rnd(2, 4.5)).add(up(2)), { life: rnd(0.7, 1.2), s0: rnd(0.04, 0.08), frame: 15, col: pick([0x8aff30, 0xb0ff50, 0x5ad020]), grav: 8, drag: 0.4 });
      for (let i = 0; i < 12; i++) F.emit(false, p, rdir(rnd(0.5, 1.2)).add(up(0.9)), { life: rnd(1, 1.8), s0: rnd(0.05, 0.1), s1: rnd(0.1, 0.16), frame: 11, col: 0xb0ff80, drag: 1.2, a: 0.8 });
    },
    frostwyrm(F, p) {
      F.glow(p, 0xd8f4ff, 2.4, 0.4);
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; F.emit(true, new V3(p.x, p.y - 0.85, p.z), new V3(Math.cos(a) * 3, 0.05, Math.sin(a) * 3), { life: rnd(0.8, 1.1), s0: 0.18, s1: 0.36, frame: 7, col: 0xc8ecff, drag: 2.2, a: 0.5 }); }
      for (let i = 0; i < 26; i++) F.emit(true, p, rdir(rnd(2.5, 5)), { life: rnd(0.6, 1.1), s0: rnd(0.05, 0.11), s1: 0.02, frame: 1, col: pick([0xe0f6ff, 0x9adcff, 0xffffff]), grav: 3, drag: 0.5, spin: rnd(-10, 10) });
      for (let i = 0; i < 16; i++) F.emit(false, p, rdir(rnd(0.6, 1.6)).add(up(0.6)), { life: rnd(1.6, 2.4), s0: 0.05, s1: 0.07, frame: 14, col: 0xffffff, grav: 0.4, drag: 1.6, spin: rnd(-2, 2) });
    },
    archfiend(F, p) {
      F.glow(p, 0xff4010, 2.6, 0.5);
      const y = p.y - 1.05, Rr = 0.75, pts = [];
      for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i * TAU) / 5; pts.push([p.x + Math.cos(a) * Rr, p.z + Math.sin(a) * Rr]); }
      for (let i = 0; i < 5; i++) { const A = pts[i], Bq = pts[(i + 2) % 5]; for (let j = 0; j <= 6; j++) { const t = j / 6; F.emit(true, new V3(A[0] + (Bq[0] - A[0]) * t, y, A[1] + (Bq[1] - A[1]) * t), up(rnd(0.2, 0.6)), { life: rnd(0.9, 1.4), s0: 0.14, s1: 0.05, frame: 8, col: pick([0xff3a00, 0xff6a10]), drag: 1, a: 1 }); } }
      for (const [x, z] of pts) for (let j = 0; j < 3; j++) F.emit(true, new V3(x, y, z), new V3(rnd(-0.2, 0.2), rnd(2, 3.4), rnd(-0.2, 0.2)), { life: rnd(0.5, 0.8), s0: 0.2, s1: 0.05, frame: 8, col: pick([0xff6a10, 0xffa030]), drag: 1.2 });
      F.emit(true, p, up(1.4), { life: 1.6, s0: 0.35, s1: 0.6, frame: 5, col: 0xff5a10, drag: 0.6, a: 0.9, rot: 0 });
      for (let i = 0; i < 20; i++) F.emit(true, p, rdir(rnd(1, 3)).add(up(1.8)), { life: rnd(1, 1.6), s0: 0.05, s1: 0.01, frame: 8, col: pick([0xff6a10, 0xffc040]), drag: 1.2, grav: -0.5 });
      F.smoke(p, 6, 0x1a1210, 0.7);
    },
    ringmaster(F, p) {
      for (let b = 0; b < 3; b++) {
        const c = new V3(p.x + rnd(-0.4, 0.4), p.y + 0.5 + b * 0.35, p.z + rnd(-0.4, 0.4)), col = FAIR[(b * 2 + Math.floor(Math.random() * 5)) % 5];
        F.glow(c, col, 1.2, 0.3); for (let i = 0; i < 16; i++) F.emit(true, c, rdir(rnd(2.4, 3)), { life: rnd(0.7, 1), s0: 0.06, s1: 0.015, frame: 1, col, grav: 2, drag: 1.4, a: 1 });
      }
      for (let i = 0; i < 30; i++) F.emit(false, p, rdir(rnd(1.5, 4)).add(up(2.2)), { life: rnd(1.4, 2.2), s0: 0.045, frame: 10, col: pick(FAIR.concat([0xffffff])), grav: 2.2, drag: 1.8, spin: rnd(-10, 10) });
      for (let i = 0; i < 6; i++) F.emit(true, p, rdir(rnd(0.8, 1.8)).add(up(1.4)), { life: rnd(1, 1.6), s0: 0.14, s1: 0.06, frame: 14, col: 0xffd040, drag: 1.5, spin: rnd(-3, 3) });
    },
  };

  // ======================= sounds: [shot layer, kill sting, equip flourish] =======================
  const SOUNDS = {
    requiem: { // a pipe organ, a choir and a bell
      fire(a, o) { const f = pick([110, 123.5, 130.8, 146.8]); for (const [r, v] of [[1, 0.02], [2, 0.016], [3, 0.008], [4, 0.006]]) osc(a, 0, f * r, 0.26, v, o, { type: 'square', lp: 2200, atk: 0.012 }); a.burst(0, 0.05, 0.04, o, { type: 'bandpass', f0: 3200, q: 1.2, atk: 0.003 }); a.sub(0, f, f, 0.2, 0.1, o); },
      kill(a, o) {
        for (const f of [73.42, 146.8, 174.6, 220, 293.7]) for (const [r, v] of [[1, 0.014], [2, 0.008], [4, 0.004]]) osc(a, 0, f * r, 1.9, v, o, { type: 'square', lp: 1600, atk: 0.04, det: rnd(-4, 4) });
        a.sub(0, 36.7, 36.7, 2, 0.16, o, { atk: 0.06 });
        for (const f of [293.7, 349.2, 440]) a.vox(0.05, 1.6, 0.03, o, { f0: f, f1: f, form: [[730, 1090, 2440], [700, 1150, 2500]], breath: 0.3, atk: 0.2, rel: 0.7, bright: 4000, vib: [5, 0.012], chest: 0.08, jitter: 0.01 });
        a.clink(0, 0.22, o, 392, 1.8, [1, 2.0, 2.76, 5.4]);
      },
      equip(a, o) {
        [1174.7, 1046.5, 1174.7, 880, 932.3, 784, 880, 698.5, 587.3].forEach((f, i) => osc(a, i * 0.065, f, 0.1, 0.02, o, { type: 'square', lp: 3200, atk: 0.005 }));
        for (const f of [73.42, 146.8, 220, 293.7, 349.2]) osc(a, 0.62, f, 1.5, 0.016, o, { type: 'sawtooth', lp: 1400, atk: 0.05 });
        a.sub(0.62, 36.7, 36.7, 1.5, 0.15, o, { atk: 0.08 }); a.clink(0.62, 0.2, o, 523, 1.4, [1, 2.0, 2.76, 5.4]);
      },
    },
    maw: { // wet flesh, a heartbeat, a roar
      fire(a, o) { a.burst(0, 0.14, 0.18, o, { color: 'pink', type: 'bandpass', f0: 1100, f1: 260, q: 2.2, atk: 0.004 }); osc(a, 0, 72, 0.2, 0.06, o, { type: 'sawtooth', to: 52, lp: 520 }); a.thump(0.01, 0.2, o, 70); },
      kill(a, o) {
        a.vox(0, 1.0, 0.2, o, { f0: 92, curve: [[0.25, 118], [1, 62]], form: [[560, 950, 2300], [720, 1150, 2500], [480, 860, 2200]], breath: 0.5, rough: 1, fry: true, drive: 30, atk: 0.04, rel: 0.45, bright: 2600, chest: 0.6 });
        for (let i = 0; i < 6; i++) a.burst(0.05 + i * 0.045 + Math.random() * 0.02, 0.03, 0.12, o, { type: 'bandpass', f0: rnd(900, 1800), q: 3, atk: 0.001 });
        a.burst(0.02, 0.5, 0.12, o, { color: 'pink', type: 'lowpass', f0: 900, f1: 300, q: 0.8, atk: 0.01 }); a.sub(0, 70, 30, 0.6, 0.2, o, { drive: 10 });
      },
      equip(a, o) {
        for (const t of [0, 0.2, 0.75, 0.95]) a.thump(t, 0.35, o, 58);
        a.whoosh(0.3, 0.45, 0.06, o, 300, 900, 0.8);
        a.vox(1.1, 0.8, 0.12, o, { f0: 80, f1: 64, form: [[500, 900, 2200], [650, 1050, 2400]], breath: 0.6, rough: 0.8, fry: true, atk: 0.1, rel: 0.4, bright: 2000, chest: 0.6 });
        a.burst(1.1, 0.4, 0.08, o, { color: 'pink', type: 'bandpass', f0: 700, f1: 300, q: 1.6, atk: 0.02 });
      },
    },
    wishmaker: { // twinkles, a harp, a music box
      fire(a, o) { const n = [1568, 1760, 2093, 2349, 2637], i = Math.floor(Math.random() * 3); osc(a, 0, n[i], 0.12, 0.02, o, { atk: 0.002 }); osc(a, 0.045, n[i + 2], 0.16, 0.016, o, { atk: 0.002 }); osc(a, 0, 1300, 0.09, 0.02, o, { to: 620, atk: 0.002 }); },
      kill(a, o) {
        [1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349, 2637].forEach((f, i) => a.tine(f, now(a, i * 0.045), 0.05, o, 1.1));
        a.vox(0.42, 0.28, 0.05, o, { f0: 560, curve: [[0.35, 840], [1, 760]], form: [[850, 1500, 3000], [700, 1900, 3100]], breath: 0.2, atk: 0.02, rel: 0.12, bright: 5200, chest: 0.04, vib: [7, 0.02] });
        a.burst(0.1, 0.9, 0.025, o, { type: 'highpass', f0: 6000, q: 0.7, atk: 0.2 });
      },
      equip(a, o) { [1318.5, 1568, 2093, 1975.5, 1568, 1318.5, 1174.7, 1568, 2093].forEach((f, i) => a.tine(f, now(a, i * 0.14), 0.06, o, 1.2)); for (let i = 0; i < 6; i++) a.burst(0.05 + i * 0.05, 0.03, 0.04, o, { color: 'pink', type: 'bandpass', f0: rnd(2500, 4000), q: 1, atk: 0.005 }); },
    },
    phantom: { // a cold rush, chains, a wail
      fire(a, o) { a.whoosh(0, 0.22, 0.05, o, 260, 1700, 1.4); osc(a, 0.02, 990, 0.32, 0.012, o, { to: 700, vib: [7, 0.02], atk: 0.04 }); a.clink(0.01, 0.05, o, rnd(2400, 3000), 0.06, [1, 1.47, 2.09]); },
      kill(a, o) {
        a.vox(0, 1.5, 0.11, o, { f0: 690, curve: [[0.15, 980], [0.55, 820], [1, 380]], form: [[820, 1250, 2800], [620, 1050, 2600], [420, 820, 2400]], breath: 0.6, vib: [6.5, 0.04], atk: 0.1, rel: 0.7, bright: 4600, chest: 0.04 });
        a.burst(0, 0.7, 0.08, o, { color: 'pink', type: 'bandpass', f0: 400, f1: 2600, q: 1, atk: 0.6 });
        for (let i = 0; i < 7; i++) a.clink(0.15 + i * 0.06 + Math.random() * 0.03, 0.05, o, rnd(2200, 3200), 0.07, [1, 1.47, 2.09]);
      },
      equip(a, o) { for (let i = 0; i < 10; i++) a.clink(i * rnd(0.04, 0.08), rnd(0.03, 0.06), o, rnd(1800, 3000), 0.06, [1, 1.47, 2.09]); whisp(a, 0.2, 0.9, 0.05, o); a.padNotes([55, 82.4, 110], 0.1, 1.8, 0.05, o, 700); osc(a, 0.6, 880, 1.2, 0.02, o, { curve: [[0.3, 1100], [1, 520]], vib: [6, 0.04], atk: 0.15 }); },
    },
    hyperdrive: { // a laser, a crushed arpeggio, a power-up
      fire(a, o) { osc(a, 0, 2600, 0.12, 0.03, o, { to: 260, glide: 0.1 }); const cr = crush(a, o, 6); osc(a, 0, 900, 0.09, 0.05, cr, { type: 'square', to: 110, lp: 4000 }); a.sub(0, 110, 45, 0.14, 0.14, o); },
      kill(a, o) { const cr = crush(a, o, 5); [523.3, 659.3, 784, 1046.5, 1318.5, 1568, 2093].forEach((f, i) => osc(a, i * 0.04, f, 0.07, 0.05, cr, { type: 'square', lp: 6000, atk: 0.002 })); a.burst(0.05, 0.5, 0.06, o, { type: 'bandpass', f0: 600, f1: 7000, q: 2, atk: 0.01 }); a.sub(0.02, 140, 30, 0.6, 0.18, o, { drive: 8 }); },
      equip(a, o) { osc(a, 0, 70, 1.1, 0.05, o, { type: 'sawtooth', to: 560, glide: 1.0, lp: 2400 }); [220, 277.2, 329.6, 440, 554.4, 659.3].forEach((f, i) => osc(a, 0.3 + i * 0.08, f * 2, 0.1, 0.025, o, { type: 'square', lp: 5000 })); a.padNotes([220, 277.2, 329.6, 440], 0.85, 1.2, 0.05, o, 3000); a.sub(0.85, 110, 55, 0.6, 0.15, o); },
    },
    reactor: { // ooze, bubbles, a geiger counter
      fire(a, o) { a.burst(0, 0.12, 0.12, o, { color: 'pink', type: 'bandpass', f0: 1400, f1: 320, q: 4, atk: 0.003 }); for (let i = 0; i < 3; i++) a.bubble(rnd(300, 700), 0.02 + i * 0.035, 0.05, o); a.burst(0.02, 0.16, 0.025, o, { type: 'highpass', f0: 4200, q: 0.7, atk: 0.01 }); geiger(a, 0, 0.18, 4, 0.08, o); },
      kill(a, o) {
        a.burst(0, 1.3, 0.06, o, { type: 'highpass', f0: 3500, q: 0.6, atk: 0.03, mid: [0.3, 0.6] });
        for (let i = 0; i < 10; i++) a.bubble(rnd(180, 520), 0.05 + Math.random() * 0.9, 0.07, o);
        geiger(a, 0, 0.7, 26, 0.1, o);
        a.vox(0.1, 0.9, 0.1, o, { f0: 120, f1: 66, form: [[450, 800, 2200], [380, 700, 2000]], breath: 0.5, rough: 1, atk: 0.08, rel: 0.4, bright: 1800, chest: 0.5 }); a.sub(0, 80, 35, 0.6, 0.12, o);
      },
      equip(a, o) { a.burst(0, 0.6, 0.1, o, { color: 'pink', type: 'bandpass', f0: 700, f1: 350, q: 1.6, atk: 0.04 }); for (let i = 0; i < 6; i++) a.bubble(rnd(200, 500), 0.05 + i * 0.08, 0.06, o); a.burst(0.6, 0.5, 0.05, o, { type: 'highpass', f0: 3800, q: 0.7, atk: 0.02 }); geiger(a, 0.2, 1.2, 30, 0.09, o); osc(a, 0.5, 60, 1.2, 0.05, o, { type: 'sawtooth', lp: 320, atk: 0.2 }); },
    },
    frostwyrm: { // crystal, ice breaking, a far-off roar
      fire(a, o) { for (const f of [3520, 4699, 5920]) osc(a, 0, f * rnd(0.98, 1.02), 0.16, 0.007, o, { atk: 0.002 }); a.burst(0, 0.025, 0.1, o, { type: 'highpass', f0: 3000, q: 0.8, atk: 0.0005 }); a.whoosh(0, 0.2, 0.035, o, 1600, 500, 1); },
      kill(a, o) {
        for (let i = 0; i < 14; i++) a.clink(Math.random() * 0.25, rnd(0.05, 0.12), o, rnd(2600, 6200), rnd(0.08, 0.25), [1, 2.32, 4.25]);
        a.burst(0, 0.45, 0.12, o, { type: 'highpass', f0: 2500, q: 0.6, atk: 0.001, mid: [0.05, 0.4] }); a.sub(0, 75, 28, 0.7, 0.2, o, { drive: 12 });
        a.vox(0.2, 1.2, 0.07, o, { f0: 78, f1: 58, form: [[500, 850, 2000], [600, 950, 2200]], breath: 0.8, rough: 0.8, atk: 0.2, rel: 0.6, bright: 1600, chest: 0.5 });
      },
      equip(a, o) { for (let i = 0; i < 16; i++) a.clink(Math.random() * 0.9, rnd(0.02, 0.05), o, rnd(3000, 7000), 0.05); a.whoosh(0, 1.4, 0.05, o, 300, 1200, 0.8); for (const f of [1318.5, 1760, 2349]) osc(a, 0.4, f, 1.2, 0.008, o, { atk: 0.3, vib: [4, 0.004] }); osc(a, 0.1, 220, 0.7, 0.012, o, { type: 'sawtooth', curve: [[0.5, 180], [1, 240]], lp: 900, vib: [11, 0.01] }); },
    },
    archfiend: { // fire, a growl, a demon's roar and a chant
      fire(a, o) { a.burst(0, 0.2, 0.22, o, { color: 'brown', type: 'lowpass', f0: 500, f1: 180, q: 0.8, atk: 0.006 }); a.sub(0, 72, 34, 0.22, 0.16, o, { drive: 10 }); osc(a, 0, 58, 0.16, 0.05, o, { type: 'sawtooth', to: 46, lp: 420 }); geiger(a, 0.02, 0.15, 3, 0.05, o); },
      kill(a, o) {
        a.vox(0, 1.2, 0.22, o, { f0: 66, curve: [[0.2, 84], [1, 44]], form: [[480, 880, 2100], [640, 1040, 2400], [420, 780, 2000]], breath: 0.6, rough: 1, fry: true, drive: 40, atk: 0.05, rel: 0.5, bright: 2300, chest: 0.8 });
        a.burst(0, 0.9, 0.16, o, { color: 'pink', type: 'bandpass', f0: 700, f1: 200, q: 0.9, atk: 0.02 }); a.sub(0, 58, 24, 1.3, 0.24, o, { drive: 20 });
      },
      equip(a, o) { for (const f of [65.4, 77.8, 98]) a.vox(0, 1.8, 0.06, o, { f0: f, f1: f * 0.97, form: [[420, 800, 2300], [520, 900, 2400]], breath: 0.4, rough: 0.6, drive: 20, atk: 0.3, rel: 0.6, bright: 1600, chest: 0.6 }); a.burst(0.3, 1.2, 0.1, o, { color: 'brown', type: 'lowpass', f0: 600, f1: 250, q: 0.7, atk: 0.3 }); a.clink(0.1, 0.18, o, 180, 1.6, [1, 2.32, 4.25, 6.63]); },
    },
    ringmaster: { // a calliope, a fanfare, a cheer
      fire(a, o) { const f = pick([523.3, 659.3, 784]); osc(a, 0, f, 0.13, 0.03, o, { type: 'square', lp: 2600, vib: [7, 0.012], atk: 0.006 }); osc(a, 0, f * 2, 0.1, 0.01, o, { type: 'square', lp: 4000 }); a.burst(0, 0.06, 0.06, o, { type: 'bandpass', f0: 2200, q: 0.9, atk: 0.001 }); },
      kill(a, o) {
        for (const f of [523.3, 659.3, 784]) osc(a, 0, f, 0.12, 0.022, o, { type: 'sawtooth', lp: 2800, atk: 0.008 });
        for (const f of [523.3, 659.3, 784, 1046.5]) osc(a, 0.16, f, 0.75, 0.022, o, { type: 'sawtooth', lp: 3200, atk: 0.01, vib: [5.5, 0.006] });
        a.burst(0.16, 1.2, 0.07, o, { type: 'highpass', f0: 5000, q: 0.5, atk: 0.002, mid: [0.1, 0.5] }); a.burst(0.25, 1.4, 0.05, o, { color: 'pink', type: 'bandpass', f0: 1300, q: 0.6, atk: 0.25 });
      },
      equip(a, o) { const mel = [784, 659.3, 784, 880, 784, 659.3, 587.3, 659.3, 523.3], bass = [130.8, 196, 196]; mel.forEach((f, i) => osc(a, i * 0.17, f, 0.16, 0.026, o, { type: 'square', lp: 2600, vib: [6, 0.01], atk: 0.008 })); for (let i = 0; i < 9; i++) osc(a, i * 0.17, bass[i % 3], 0.12, i % 3 ? 0.018 : 0.03, o, { type: 'triangle', atk: 0.004 }); },
    },
  };

  // ======================= the skins =======================
  const cyc = (cols) => { let i = 0; return () => cols[i++ % cols.length]; };
  const emblem = (draw) => (x) => { x.shadowColor = '#ff3048'; x.shadowBlur = 10; draw(x); x.shadowBlur = 0; x.strokeStyle = 'rgba(255,48,72,0.9)'; x.lineWidth = 2; x.strokeRect(2, 2, 196, 96); };
  const DEF = [
    { id: 'requiem', name: 'Requiem', cat: 'gothic',
      desc: 'A cathedral organ built onto the gun: silver pipes that sound a chord with every shot and light up in a run, a rose window glowing on the side, gothic spires round the muzzle and a bell that swings. Kills open a ring of coloured light, shatter it, and the organ answers with a choir.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, g ? '#000' : '#0b0a0e', 700, g ? 0 : 0.08); if (!g) P.filigree(x, s, R, 'rgba(210,210,225,0.55)', 1.1, 12); P.lattice(x, s, 2, 26, rosette, null, 0, g); }, glow: true, r: 0.16, m: 0.45, e: 0xffffff, ei: 0.9, env: 0.8, anim: 'breathe' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#c4c6d2'), r: 0.16, m: 1, env: 1.2 },
      furn: { tex: (x, s, R) => { P.velvet(x, s, R, '#120a16'); P.filigree(x, s, R, 'rgba(190,190,210,0.35)', 1, 8); }, r: 0.85, m: 0.05 },
      flash: () => pick(JEWEL), tracer: 0xfff0d0, gap: 120,
      trail: { frame: 1, col: JEWEL, s: [0.035, 0.01], life: [0.35, 0.7], n: 8, per: 1.2, spread: 0.25, drag: 2, spin: 4 },
      aura: [{ icon: 8, mode: 'rise', n: 8, col: JEWEL, size: [0.01, 0.018], life: [1.4, 2.4], blend: 'add', a: 0.9 }, { icon: 12, mode: 'orbit', n: 4, col: [0xe8e8ff], size: [0.016, 0.022], life: [2, 3], blend: 'add', a: 0.7 }],
      iconFx: emblem((x) => SH.cross(x, 182, 20, 12, 0, '#fff4d0')) },
    { id: 'maw', name: 'The Hungering Maw', cat: 'sinister',
      desc: 'The gun has grown flesh. Bone ribs grip it, a ring of teeth bites at the muzzle with every shot, tentacles hang under the barrel and an eye on the side watches everything, until you fire and it looks where you look. Kills tear the zombie apart and the thing roars.',
      body: { tex: (x, s, R, g) => { P.flesh(x, s, R, '#6e1c20'); if (g) P.fill(x, s, '#000'); P.cracks(x, s, R, g ? '#ff2010' : 'rgba(60,0,8,0.8)', 12, g ? 1.4 : 1.2); }, glow: true, r: 0.32, m: 0.05, e: 0xff2010, ei: 0.8, env: 0.25, anim: 'beat' },
      parts: { tex: (x, s, R) => P.bone(x, s, R), r: 0.55, m: 0 },
      furn: { tex: (x, s, R) => P.sinew(x, s, R), r: 0.45, m: 0 },
      flash: 0xff2a1a, tracer: 0xc01018,
      trail: { frame: 15, col: [0x8a0010, 0x5a0008, 0xb01020], s: [0.035, 0.03], life: [0.4, 0.8], grav: 6, n: 7, add: false, a: 1, spread: 0.4, drag: 1 },
      aura: [{ icon: 15, mode: 'drip', n: 5, col: [0x8a0010, 0x5a0008], size: [0.012, 0.018], life: [1.2, 2], blend: 'normal', a: 1 }, { icon: 13, mode: 'blink', n: 3, col: [0xffd040], size: [0.02, 0.028], life: [2, 3.2], blend: 'normal', a: 0.9 }],
      iconFx: emblem((x) => SH.eye(x, 182, 20, 13, 0, '#f0e0c8', '#ffb020')) },
    { id: 'wishmaker', name: 'Wishmaker', cat: 'cute',
      desc: 'A magical wand of a gun: a golden wishing star spinning on the muzzle, fluttering fairy wings, a heart gem that beats, a candy-cane barrel and a bow. Shots twinkle and leave stars and hearts behind; kills burst into a ring of stars, floating hearts and sprinkles.',
      body: { tex: (x, s, R, g) => { P.soft(x, s, R, g ? '#000' : '#fbe8f6', 30, g ? 'rgba(0,0,0,0)' : 'rgba(200,230,255,0.5)', g ? 'rgba(0,0,0,0)' : 'rgba(255,200,240,0.5)', 20, 60); P.scatter(x, s, R, 14, 4, 8, SH.star, g ? '#ffe080' : '#ffd860'); P.scatter(x, s, R, 10, 3, 6, SH.heart, g ? '#ff80c0' : '#ff8ac8'); }, glow: true, r: 0.25, m: 0.2, e: 0xffffff, ei: 0.6, env: 0.9, anim: 'hue' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#f0c860'), r: 0.22, m: 1, env: 1.1 },
      furn: { tex: (x, s, R) => P.fluff(x, s, R, '#c8a8f0'), r: 0.9, m: 0 },
      flash: cyc(PASTEL), tracer: cyc(PASTEL),
      trail: [{ frame: 14, col: PASTEL, s: [0.04, 0.02], life: [0.5, 0.9], n: 6, spread: 0.3, drag: 2, spin: 3 }, { frame: 0, col: [0xff8ad8, 0xffb0e0], s: [0.03, 0.04], life: [0.5, 0.8], n: 3, spread: 0.3, drag: 2, v: [0, 0.3, 0] }],
      aura: [{ icon: 14, mode: 'orbit', n: 6, col: PASTEL, size: [0.012, 0.018], life: [1.6, 2.6], blend: 'add', a: 0.9, spin: 1 }, { icon: 0, mode: 'rise', n: 5, col: [0xff8ac8, 0xffb0e0], size: [0.012, 0.018], life: [1.6, 2.4], blend: 'add', a: 0.8 }],
      iconFx: emblem((x) => SH.star(x, 182, 20, 12, 0, '#ffd860')) },
    { id: 'phantom', name: 'Phantom Lantern', cat: 'spectral',
      desc: 'A gun that is half a ghost: steel you can almost see through, glowing from inside, chains draped over it, souls circling the barrel and a lantern of ghost-fire swinging underneath. Shots leave spirits in the air; a kill rips the soul out of the zombie with a wail.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, g ? '#000' : '#0c1c20', 600, g ? 0 : 0.08); P.mist(x, s, R, g ? '#60ffd0' : 'rgba(120,255,220,0.5)', 30); P.scatter(x, s, R, 6, 6, 10, SH.ghost, g ? '#a0fff0' : 'rgba(160,255,240,0.55)', true); }, glow: true, r: 0.3, m: 0.2, e: 0xffffff, ei: 0.9, env: 0.5, anim: 'breathe', opacity: 0.82 },
      parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#8a9aa2'); P.scratches(x, s, R, 'rgba(20,40,40,0.35)', 40); }, r: 0.3, m: 0.9, env: 0.9 },
      furn: { tex: (x, s, R) => P.wood(x, s, R, '#1c1816', '6,4,4'), r: 0.7, m: 0 },
      flash: 0x80ffe0, tracer: 0xa0fff0,
      trail: { frame: 6, col: [0xa0ffe0, 0x80d8ff], s: [0.05, 0.09], life: [0.6, 1.1], n: 4, add: true, a: 0.5, drag: 1, v: [0, 0.5, 0], spread: 0.2 },
      aura: [{ icon: 6, mode: 'rise', n: 5, col: [0xa0fff0, 0x80d8ff], size: [0.02, 0.03], life: [2, 3], blend: 'add', a: 0.55 }, { icon: 7, mode: 'rise', n: 6, col: [0x60c8b0], size: [0.03, 0.05], life: [1.6, 2.6], blend: 'add', a: 0.3, speed: 0.03 }],
      iconFx: emblem((x) => SH.ghost(x, 182, 20, 13, 0, '#c0fff0')) },
    { id: 'hyperdrive', name: 'Hyperdrive', cat: 'neon',
      desc: 'A hard-light rail gun: carbon blades with light running down them, hologram rings that spin round the barrel and kick forward with every shot, a pink energy core in a glass tube and a floating hologram display. Kills de-rez into flying pixels.',
      body: { tex: (x, s, R, g) => { P.fill(x, s, g ? '#000' : '#111118'); P.noise(x, s, R, 900, g ? 0 : 0.08); P.lattice(x, s, 8, 9, hexo, g ? '#40e8ff' : '#26384a'); P.circuit(x, s, R, g ? '#ff40d0' : '#3a1838', 5, 1.4); }, glow: true, r: 0.28, m: 0.5, e: 0xffffff, ei: 1, env: 0.8, anim: 'surge' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#d8dce8'), r: 0.1, m: 1, env: 1.3 },
      furn: { tex: (x, s, R, g) => { P.base(x, s, R, g ? '#000' : '#121214', 900, g ? 0 : 0.1); P.bands(x, s, g ? '#ff40d0' : '#5a1848', 4, 0.12); }, glow: true, e: 0xffffff, ei: 0.8, r: 0.7, m: 0.05 },
      flash: cyc([0xff40d0, 0x40e8ff]), tracer: cyc([0x40e8ff, 0xff40d0]),
      trail: { frame: 10, col: [0x40e8ff, 0xff40d0, 0xffffff], s: [0.025, 0.01], life: [0.25, 0.5], n: 10, per: 2, spread: 0.15, drag: 3 },
      aura: [{ icon: 10, mode: 'glitch', n: 8, col: [0x40e8ff, 0xff40d0, 0xffffff], size: [0.006, 0.01], life: [0.4, 0.9], blend: 'add', a: 0.9 }, { icon: 8, mode: 'orbit', n: 4, col: [0xff40d0, 0x40e8ff], size: [0.014, 0.02], life: [1.5, 2.5], blend: 'add', a: 0.8 }],
      iconFx: emblem((x) => SH.diamond(x, 182, 20, 12, 0, '#40e8ff')) },
    { id: 'reactor', name: 'Plague Reactor', cat: 'toxic',
      desc: 'A gun fed by its own poison: glass canisters of glowing green ooze that slosh and bubble, a hose into the barrel, a nozzle on the muzzle that drips. Shots spit acid and gas; kills melt into a toxic cloud with a grinning skull rising out of it.',
      body: { tex: (x, s, R, g) => { P.rust(x, s, R); if (g) P.fill(x, s, '#000'); P.cracks(x, s, R, g ? '#8aff30' : 'rgba(120,255,60,0.55)', 10, 1.6); P.drips(x, s, R, g ? '#5ad020' : 'rgba(110,220,50,0.6)', 8); }, glow: true, r: 0.6, m: 0.5, e: 0xffffff, ei: 1, anim: 'breathe' },
      parts: { tex: (x, s, R) => { P.stripes(x, s, '#e8c020', '#151515', 6); P.noise(x, s, R, 900, 0.15); }, r: 0.5, m: 0.3 },
      furn: { tex: (x, s, R) => { P.base(x, s, R, '#17191b', 1200, 0.1); P.grid(x, s, 'rgba(0,0,0,0.5)', 16, 1.5, false, true); }, r: 0.85, m: 0 },
      flash: 0x8aff30, tracer: 0x9aff40,
      trail: [{ frame: 15, col: [0x8aff30, 0x5ad020], s: [0.03, 0.025], life: [0.4, 0.8], grav: 5, n: 5, a: 0.9 }, { frame: 7, col: [0x6ac030, 0x90e050], s: [0.06, 0.16], life: [0.6, 1.1], n: 3, add: false, a: 0.35, drag: 1.2 }],
      aura: [{ icon: 11, mode: 'rise', n: 7, col: [0xb0ff80, 0x8aff30], size: [0.008, 0.014], life: [1.2, 2], blend: 'add', a: 0.8 }, { icon: 7, mode: 'rise', n: 5, col: [0x6ac030], size: [0.03, 0.05], life: [1.6, 2.4], blend: 'add', a: 0.25 }, { icon: 15, mode: 'drip', n: 3, col: [0x8aff30], size: [0.01, 0.014], life: [1.4, 2], blend: 'add', a: 0.9 }],
      iconFx: emblem((x) => { x.fillStyle = '#e8c020'; x.beginPath(); x.arc(182, 20, 12, 0, TAU); x.fill(); SH.trefoil(x, 182, 20, 10, 0, '#151515'); }) },
    { id: 'frostwyrm', name: 'Frostwyrm', cat: 'frost',
      desc: 'The skull of an ice wyrm round the muzzle: swept-back horns, eyes glowing blue, a jaw that snaps open when you fire. Clusters of ice crystals and icicles grow out of the gun. Kills flash-freeze and shatter, and somewhere far off the wyrm roars.',
      body: { tex: (x, s, R, g) => { P.soft(x, s, R, g ? '#000' : '#163a5c', 20, g ? 'rgba(0,0,0,0)' : 'rgba(120,200,255,0.25)', g ? 'rgba(0,0,0,0)' : 'rgba(0,20,50,0.3)', 20, 60); P.frost(x, s, R, g ? '#7ad8ff' : 'rgba(225,245,255,0.85)', 7); P.scatter(x, s, R, 5, 5, 8, SH.snowflake, g ? '#c8f0ff' : '#ffffff'); }, glow: true, r: 0.12, m: 0.2, e: 0xffffff, ei: 0.55, env: 1.2, anim: 'breathe' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#dce8f2'), r: 0.15, m: 1, env: 1.3 },
      furn: { tex: (x, s, R) => P.fluff(x, s, R, '#e6eef8'), r: 0.95, m: 0 },
      flash: 0xd0f4ff, tracer: 0xa8e4ff,
      trail: [{ frame: 1, col: [0xe0f6ff, 0x9adcff], s: [0.035, 0.01], life: [0.5, 0.9], n: 8, spin: 4, drag: 2 }, { frame: 7, col: [0xc8e8ff], s: [0.05, 0.14], life: [0.5, 0.9], n: 3, a: 0.25 }],
      aura: [{ icon: 1, mode: 'fall', n: 8, col: [0xffffff, 0xc8ecff], size: [0.008, 0.014], life: [2, 3], blend: 'add', a: 0.9, spin: 1 }, { icon: 7, mode: 'rise', n: 4, col: [0xc8e8ff], size: [0.03, 0.05], life: [1.6, 2.6], blend: 'add', a: 0.3, speed: 0.02 }],
      iconFx: emblem((x) => SH.snowflake(x, 182, 20, 12, 0, '#e0f6ff')) },
    { id: 'archfiend', name: 'Archfiend', cat: 'infernal',
      desc: 'A demon\'s skull bites down on the barrel, horns curling back, fire licking out of its eyes, its jaw snapping with every shot. A sigil of fire turns on the side and the steel is cracked open to the lava underneath. Kills burn a pentagram into the floor.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, g ? '#000' : '#120a08', 800, g ? 0 : 0.1); P.cracks(x, s, R, g ? '#ff5a10' : '#ff4a10', 14, 2.2); P.scatter(x, s, R, 5, 9, 14, SH.sigil, g ? '#ff3a00' : 'rgba(255,70,20,0.85)'); }, glow: true, r: 0.22, m: 0.35, e: 0xffffff, ei: 1.3, env: 0.6, anim: 'surge' },
      parts: { tex: (x, s, R) => { P.brushed(x, s, R, '#3a322e'); P.scratches(x, s, R, 'rgba(255,120,60,0.15)', 30); }, r: 0.35, m: 0.9, env: 0.7 },
      furn: { tex: (x, s, R) => { P.leather(x, s, R, '#2a0a06'); P.scatter(x, s, R, 10, 2, 4, SH.dot, 'rgba(0,0,0,0.5)'); }, r: 0.7, m: 0 },
      flash: 0xff4a10, tracer: 0xff5a14,
      trail: [{ frame: 8, col: [0xff6a10, 0xffa030, 0xff3a00], s: [0.025, 0.008], life: [0.4, 0.9], n: 10, v: [0, 0.6, 0], drag: 1.5 }, { frame: 7, col: [0x2a1a14, 0x3a2418], s: [0.05, 0.14], life: [0.6, 1.1], n: 3, add: false, a: 0.4, v: [0, 0.4, 0] }],
      aura: [{ icon: 8, mode: 'rise', n: 10, col: [0xff6a10, 0xffa030, 0xff3a00], size: [0.005, 0.01], life: [0.8, 1.6], blend: 'add', a: 1, speed: 0.08 }, { icon: 7, mode: 'rise', n: 4, col: [0x2a1a14], size: [0.03, 0.05], life: [1.6, 2.4], blend: 'normal', a: 0.35 }],
      iconFx: emblem((x) => SH.sigil(x, 182, 20, 12, 0, '#ff5a10')) },
    { id: 'ringmaster', name: 'Ringmaster', cat: 'carnival',
      desc: 'The greatest show on earth, on a gun: a Ferris wheel turning on the side with its little cars, a brass horn on the muzzle and marquee bulbs that chase. Shots toot and throw confetti; kills go off like fireworks to a fanfare and a cheering crowd.',
      body: { tex: (x, s, R, g) => { P.base(x, s, R, g ? '#000' : '#8a0c18', 700, g ? 0 : 0.08); if (!g) P.filigree(x, s, R, 'rgba(240,200,90,0.7)', 1.2, 10); P.lattice(x, s, 8, 3, SH.dot, g ? '#ffe8a0' : '#ffe090'); }, glow: true, r: 0.25, m: 0.3, e: 0xffffff, ei: 1, env: 0.8, anim: 'flicker' },
      parts: { tex: (x, s, R) => P.brushed(x, s, R, '#ecc458'), r: 0.2, m: 1, env: 1.2 },
      furn: { tex: (x, s, R) => { P.base(x, s, R, '#0c0a08', 600, 0.08); P.filigree(x, s, R, 'rgba(230,190,80,0.6)', 1.2, 10); }, r: 0.2, m: 0.3, env: 0.8 },
      flash: cyc(FAIR), tracer: cyc(FAIR),
      trail: { frame: 10, col: FAIR.concat([0xffffff]), s: [0.022, 0.022], life: [0.8, 1.3], n: 8, add: false, grav: 2.5, drag: 1.8, spin: 8, a: 1, spread: 0.5 },
      aura: [{ icon: 14, mode: 'orbit', n: 5, col: [0xffd040, 0xffffff], size: [0.012, 0.018], life: [1.6, 2.4], blend: 'add', a: 0.9, spin: 1 }, { icon: 10, mode: 'fall', n: 8, col: FAIR, size: [0.006, 0.009], life: [2, 3], blend: 'normal', a: 1 }],
      iconFx: emblem((x) => SH.ticket(x, 182, 20, 12, -0.2, '#ffe8b0')) },
  ];
  // measured like the others (js/skins.js), in the loudest quarter second (a shot: 80 ms), against the middle of the other skins
  const LOUD = { requiem: [0.7, 0.67, 0.97], maw: [0.59, 0.33, 1.33], wishmaker: [3.16, 1.24, 1.9], phantom: [4.36, 2.97, 3.33], hyperdrive: [0.71, 0.74, 1.69], reactor: [2, 1.59, 5], frostwyrm: [6.38, 0.51, 9.48], archfiend: [0.29, 0.18, 1.14], ringmaster: [2.64, 5.79, 8.33] }; // (a touch louder than the rest: they are Mythic)
  function reg(d, model, fx, snd, loud) {
    const sk = Object.assign({ rar: 'mythic', charm: null, kill: 'm_' + d.id, snd: 'm_' + d.id, model: true, gap: 100 }, d);
    if (model) MODELS[d.id] = model;
    KILL[sk.kill] = fx; SND[sk.snd] = snd; NORM[d.id] = loud;
    SS.WSKINS.push(sk); SS.WSKIN[d.id] = sk; return sk;
  }
  for (const d of DEF) reg(d, null, FX[d.id], SOUNDS[d.id], LOUD[d.id]);

  SS.Mythic = {
    ids: DEF.map((d) => d.id),
    // for other files (js/skins3.js): the pieces a model is built from, and a way to add one more Mythic skin
    kit: { U, M, mat, tex, tube, mergeG, mirror, GEO, kick, beat, clamp, emblem, dirQ },
    add(d, model, fx, snd, loud) { this.ids.push(d.id); return reg(d, model, fx, snd, loud); },
    build(g, sk, ctx) {
      const fn = MODELS[sk.id]; if (!fn) return;
      try {
        const B = builder(g, sk.id), F = B.F, key = sk.id + '|' + F.type + '|' + [F.box.min.y, F.box.max.y, F.box.min.z, F.box.max.z, F.box.max.x, F.mz.y, F.mz.z, F.s.y, F.s.z].map((v) => Math.round(v * 1000)).join(',') + (ctx === 'menu' ? '|menu' : '');
        B.key = key; B.ctx = ctx || 'world'; const upd = fn(B); B.into = B.root;
        finish(g, B, key, upd);
      } catch (e) { if (window.console) console.warn('mythic model', sk.id, e); }
    },
    // the model on a stand-in gun, tiny: for the loading screen to compile its materials
    warm(id) {
      const g = new THREE.Group(), mo = new THREE.Object3D(); mo.position.set(0, 0.06, 0.5); g.add(mo);
      const body = new THREE.Mesh(U.box()); body.scale.set(0.04, 0.06, 0.7); body.position.set(0, 0.04, 0.15); g.add(body);
      g.userData = { muzzle: mo, sight: new V3(0, 0.1, -0.05), fore: new V3(0, 0.01, 0.25), type: 'warm' };
      this.build(g, SS.WSKIN[id]); g.remove(body); g.scale.setScalar(0.001); return g;
    },
  };
})(window.SS);
