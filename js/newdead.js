// DEAD HOURS — the stranger dead.
// Every kind lives here in one piece: how it looks, how it thinks, how it moves, how it dies, how it sounds. The zombie class
// in js/game.js asks SS.ZKIND[type] at a few places (all optional):
//   look(Z)                 materials for the body that js/gfx.js builds      build(h, Z)      what is added to that body
//   make()                  builds the whole body itself instead              hitboxes(z, hb)  its own hit shapes
//   init(z, o)              once, when it appears                             place(g)         where it appears
//   think(z, dt, tg, ...)   host: true = it did its own thing this frame      update(z, dt)    everyone, every frame
//   pose(z, J, r, dt)       true = posed completely                           overlay(z, J)    on top of the usual walk
//   hurt(z, dmg, part, ...) host: the damage that gets through                hitFx(z, p, d)   what a hit looks like
//   kill(z, head, over, d)  true = it died its own way                        fx(z, k, m)      an effect everyone sees
// SS.NewDead (one per match, g.nd) keeps what they share: bodies that get up again, strings, wards, coffins, what is on your face.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, rand = SS.rand, pick = SS.pick, geo = SS.geo, UP = new V3(0, 1, 0);
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, r2 = (n) => Math.round(n * 100) / 100;
  const ease = (k) => k * k * (3 - 2 * k);
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  const std = (c, map, rough = 0.8, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: c, map: map || null, roughness: rough, metalness: 0 }, extra || {}));
  const mk = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o; };
  const P = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => [g, x, y, z, rx, ry, rz, sx, sy, sz];
  const BOX = () => geo('ndBox', () => new THREE.BoxGeometry(1, 1, 1)), CYL = () => geo('ndCyl', () => new THREE.CylinderGeometry(1, 1, 1, 12)), BALL = () => geo('ndBall', () => new THREE.SphereGeometry(1, 12, 9)), CONE = () => geo('ndCone', () => new THREE.ConeGeometry(1, 1, 7));
  const RING = () => geo('ndRing', () => new THREE.TorusGeometry(1, 0.07, 6, 22).rotateX(PI / 2));
  const KIND = SS.ZKIND = {};
  const glow = (g) => g.wonder && g.wonder.glow;
  const _a = new V3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

  // ---------- helpers for thinking (host) ----------
  const los = (g, a, b) => g.clearLine(a.x, a.z, b.x, b.z);
  function walk(z, dt, tx, tz, spd, rate = 6) { // toward a spot, steering round what is in the way
    const g = z.g, d = Math.hypot(tx - z.pos.x, tz - z.pos.z), ang = g.steer(z, Math.atan2(tx - z.pos.x, tz - z.pos.z), z.rad, d);
    z.face = turn(z.face, ang, 1 - Math.exp(-rate * dt));
    const s = Math.min(d / Math.max(dt, 1e-3), spd * (z.stag > 0 ? 0.15 : 1) * (z.slowT > 0 ? 0.3 : 1) * (g.frozen > 0 ? 0.35 : 1));
    g.moveCircle(z.pos, Math.sin(ang) * s * dt, Math.cos(ang) * s * dt, z.rad); z.anim += dt * s * 3.4;
    if (z.sideT > 0) z.sideT -= dt;
    return d;
  }
  function hunt(z, dt, p, dist, spd, rate) { // after someone: straight when the way is clear, else the way the horde goes
    const g = z.g; let tx = p.x, tz = p.z;
    if (!(dist < 9 && g.clearPath(z.pos.x, z.pos.z, p.x, p.z, z.rad * 0.8))) {
      z.navT = (z.navT || 0) - dt;
      if (z.navT <= 0 || !z.navP) { z.navT = 0.2; z.navP = g.pathPoint(z.pos.x, z.pos.z, z.rad * 0.8); }
      if (z.navP) { tx = z.navP.x; tz = z.navP.z; }
    }
    return walk(z, dt, tx, tz, spd, rate);
  }
  function seen(g, x, z, far = 34) { // is any of the living looking at this spot?
    for (const t of g.targets()) {
      const dx = t.pos.x - x, dz = t.pos.z - z, d = Math.hypot(dx, dz) || 1e-3;
      if (d < far && (dx * Math.sin(t.yaw) + dz * Math.cos(t.yaw)) / d > 0.52 && g.clearLine(t.pos.x, t.pos.z, x, z)) return true;
    }
    return false;
  }
  const alive = (g, type) => g.zombies.reduce((n, z) => n + (z.type === type && z.state !== 'dead' ? 1 : 0), 0);

  // ====================================================================================================================
  // THE SHOP DUMMY — it stands there. It only moves while nobody is looking.
  // ====================================================================================================================
  let DM = null;
  const dummyMats = () => DM || (DM = {
    shells: [0xa89a88, 0xaca8a2, 0x94897a, 0x86827c].map((c) => std(c, null, 0.3)), dark: std(0x17130f, null, 0.7), string: std(0xd8ccb0, null, 0.9), steel: std(0x9aa0a6, null, 0.3, { metalness: 0.8 }),
    cloth: [[0x5a1822, 'plain'], [0x243648, 'plain'], [0x6a5a3a, 'plaid'], [0x1c1c22, 'plain'], [0x7a8a6a, 'plain']].map(([c, p]) => std(0xffffff, SS.fabricTex(c, p, 0, 1), 0.9)),
    skirts: [[0x5a1822, 'plain'], [0x2a2a34, 'plaid'], [0x8a7a5a, 'plain']].map(([c, p]) => std(0xffffff, SS.fabricTex(c, p, 0, 1), 0.9, { side: THREE.DoubleSide })),
    tags: ['SOLD', '−70%', 'LAST ONE', 'RETURNED', 'DO NOT TOUCH'].map((t) => std(0xffffff, SS.tex(128, 64, (x, w, h) => {
      x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(90,60,20,0.25)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(rand(0, w), rand(0, h), rand(3, 12), 0, 7); x.fill(); }
      x.strokeStyle = '#8a1016'; x.lineWidth = 3; x.strokeRect(5, 5, w - 10, h - 10); x.fillStyle = '#8a1016'; x.font = `900 ${t.length > 8 ? 15 : t.length > 5 ? 21 : 30}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2 + 2);
    }), 0.9)),
  });
  // where a crack runs over the face, on the skull's own curve
  const crackGeo = () => SS.mergeParts('ndCrack', () => {
    const pts = [[-0.75, 0.95], [-0.45, 0.62], [-0.62, 0.4], [-0.3, 0.16], [-0.42, -0.1], [-0.18, -0.34], [-0.3, -0.52]], at = (u, v) => new V3(Math.sin(u) * Math.cos(v) * 0.0985, Math.sin(v) * 0.12, Math.cos(u) * Math.cos(v) * 0.1095), out = [];
    const seg = (a, b, w) => { const m = a.clone().add(b).multiplyScalar(0.5), d = b.clone().sub(a), q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q); out.push(P(new THREE.BoxGeometry(w, d.length() * 1.05, 0.004), m.x, m.y, m.z, e.x, e.y, e.z)); };
    for (let i = 1; i < pts.length; i++) seg(at(...pts[i - 1]), at(...pts[i]), 0.0055 - i * 0.0005);
    seg(at(-0.45, 0.62), at(-0.1, 0.5), 0.0035); seg(at(-0.3, 0.16), at(0.02, 0.05), 0.003); seg(at(-0.42, -0.1), at(-0.75, -0.2), 0.003);
    return out;
  });
  // poses: [shL, shR] eulers, [elL, elR] x, [thL, thR] x, [knL, knR] x, spine, head
  const SHOP = [
    { s: [[0.05, 0, 0.12], [-0.35, 0, -0.75]], e: [-0.15, -1.75], t: [-0.12, 0.06], k: [0.1, 0.02], sp: [0, 0.12, 0.03], h: [0, 0.55, 0] },   // a hand on the hip
    { s: [[-0.9, 0, 0.35], [0.12, 0, -0.1]], e: [-0.9, -0.1], t: [0.02, -0.18], k: [0.02, 0.18], sp: [0, -0.1, 0], h: [0.05, -0.5, 0.06] },    // an arm held out for a handbag
    { s: [[0.1, 0, 0.16], [0.1, 0, -0.16]], e: [-0.25, -0.25], t: [0, -0.05], k: [0.02, 0.06], sp: [0, 0, 0], h: [-0.05, 0.1, 0] },              // arms at its sides
    { s: [[-2.4, 0, 0.35], [-0.1, 0, -0.3]], e: [-1.1, -1.2], t: [-0.1, 0.1], k: [0.12, 0.02], sp: [-0.04, 0.1, 0.05], h: [-0.1, -0.3, 0.1] },  // a hand behind its head
  ];
  const NEAR = [
    { s: [[-1.25, 0, 0.1], [-0.4, 0, -0.25]], e: [-0.3, -0.7], t: [-0.45, 0.35], k: [0.4, 0.3], sp: [0.16, -0.15, 0], h: [-0.1, 0.15, 0.12] },
    { s: [[-0.3, 0, 0.3], [-1.35, 0, -0.1]], e: [-0.8, -0.25], t: [0.35, -0.45], k: [0.3, 0.4], sp: [0.16, 0.15, 0], h: [-0.1, -0.15, -0.12] },
    { s: [[-0.9, 0, 0.5], [-0.9, 0, -0.5]], e: [-1.0, -1.0], t: [-0.3, 0.3], k: [0.3, 0.3], sp: [0.22, 0, 0], h: [-0.2, 0, 0.5] },
  ];
  const TOUCH = [
    { s: [[-1.5, 0, -0.1], [-1.6, 0, 0.1]], e: [-0.2, -0.12], t: [-0.4, 0.3], k: [0.35, 0.25], sp: [0.3, 0, 0], h: [-0.25, 0, 0.35] },
    { s: [[-1.7, 0, -0.25], [-2.6, 0, 0.2]], e: [-0.4, -0.7], t: [0.3, -0.4], k: [0.25, 0.35], sp: [0.25, 0.2, 0], h: [-0.2, 0, -0.45] },
  ];
  KIND.dummy = {
    mute: true, dry: true, noDirt: true,
    make() {
      const M = dummyMats(), sh = pick(M.shells), fem = Math.random() < 0.55, r = Math.random(), top = r < 0.6 ? pick(M.cloth) : sh, skirt = fem && top !== sh && Math.random() < 0.7 ? pick(M.skirts) : null;
      const h = SS.buildHuman({ skin: sh, top, sleeve: top, fore: top, legs: top === sh || skirt ? sh : pick(M.cloth), shoe: SS.zombieMats().shoe, shoeColor: top === sh ? sh.color.getHex() : pick([0x14100e, 0x3a1a14]), hand: sh, hair: sh, hairStyle: 'none', eyeWhite: sh, mouth: sh, dummy: true, female: fem, sleeves: top === sh ? 'none' : 'long', poseL: 'relax', poseR: 'relax', skirt, skirtLen: skirt ? rand(0.4, 0.7) : undefined });
      const J = h.J, q = fem ? 0.84 : 0.93, ring = (p, y, r, k = 1) => mk(p, RING(), M.dark, 0, y, 0, 0, 0, 0, r, r * 0.8, r * k).castShadow = false; // the seams where it was screwed together
      ring(J.neck, 0.075, 0.05 * q); for (const s of ['L', 'R']) { ring(J['hand' + s], 0.004, 0.03 * q); if (top === sh) { ring(J['sh' + s], -0.075, 0.053 * q); ring(J['el' + s], 0.0, 0.043 * q); } if (top === sh || skirt) { ring(J['th' + s], -0.1, 0.086 * (fem ? 0.98 : 0.95)); ring(J['kn' + s], 0.0, 0.059 * (fem ? 0.93 : 0.98)); } }
      if (top === sh) ring(J.spine, 0.12, 0.145, 0.66);
      if (Math.random() < 0.6) mk(J.head, crackGeo(), M.dark, 0, fem ? -0.002 : 0, 0, 0, 0, 0, Math.random() < 0.5 ? 1 : -1, 1, 1).castShadow = false;
      // a price tag on a string
      const tg = new THREE.Group(); (Math.random() < 0.5 ? J.neck : J.handL).add(tg); const onNeck = tg.parent === J.neck; tg.position.set(onNeck ? 0.03 : 0.0, onNeck ? 0.05 : 0.01, onNeck ? 0.055 : 0.03);
      mk(tg, CYL(), M.string, 0.004, -0.04, onNeck ? 0.03 : 0.004, onNeck ? -0.5 : 0, 0, 0, 0.0012, 0.1, 0.0012).castShadow = false;
      mk(tg, geo('ndTag', () => new THREE.BoxGeometry(0.086, 0.044, 0.002)), pick(M.tags), 0.008, -0.1, onNeck ? 0.072 : 0.01, onNeck ? -0.18 : 0, 0, rand(-0.25, 0.25));
      h.shell = sh; return h;
    },
    place(g) { // somewhere nobody is looking: you will find it standing there
      const ts = g.targets(); if (!ts.length || !g.floors.length) return null;
      for (let k = 0; k < 40; k++) {
        const f = pick(g.floors), x = f.c * 2 + rand(-0.4, 0.4), z = f.r * 2 + rand(-0.4, 0.4), d = Math.min(...ts.map((t) => Math.hypot(t.pos.x - x, t.pos.z - z)));
        if (d < 9 || d > 26 || !g.canStand(x, z, 0.3) || (g.flow && g.flow[f.r * g.cols + f.c] < 0) || seen(g, x, z, 60)) continue;
        return new V3(x, 0, z);
      }
      return null;
    },
    init(z, o) { z.root.position.y = 0; z.set('still'); z.shell = null; z.root.traverse((m) => { if (!z.shell && m.isMesh && dummyMats().shells.includes(m.material)) z.shell = m.material; }); z.seenT = 0; z.lookT = rand(0, 0.07); z.pz = pick(SHOP); z.snapT = 0; z.scrT = 0; },
    think(z, dt, tg, dx, dz, dist) {
      z.lookT -= dt; z.seenT -= dt;
      if (z.lookT <= 0) { z.lookT = 0.06; if (seen(z.g, z.pos.x, z.pos.z)) z.seenT = 0.16; }
      if (z.seenT > 0) { if (z.state !== 'still') z.set('still'); return true; }
      if (z.state === 'still') { if (z.st < 0.12) return true; z.set('chase'); }
      return false;
    },
    update(z, dt) {
      if (z.state === 'dead') return;
      const near = clamp(1 - z.dist / 16, 0, 1), was = z.wasSt; z.wasSt = z.state;
      if (was && was !== 'still' && z.state === 'still') { // caught: it stops in the middle of whatever it was doing
        z.pz = z.dist < 2.6 ? pick(TOUCH) : z.dist < 7 ? pick(NEAR) : pick(SHOP);
        if (z.dist < 12) SS.Audio.dummyClack(0.25 + 0.6 * near, z.g.sp(z)); if (z.dist < 2.4 && !z.g.isOut()) { SS.Audio.stinger && SS.Audio.stinger(0.5); z.g.shake = Math.max(z.g.shake, 0.35); }
      }
      if (z.state !== 'still') { z.scrT -= dt; if (z.scrT <= 0) { z.scrT = rand(0.28, 0.5); if (near > 0) SS.Audio.dummyStep(0.2 + 0.8 * near, z.g.sp(z)); } }
    },
    pose(z, J, r, dt) {
      if (z.state === 'dead') return true;
      r.position.set(z.pos.x, 0, z.pos.z); r.rotation.set(0, z.face, 0);
      if (z.state !== 'still') { z.snapT -= dt; if (z.snapT <= 0) { z.snapT = rand(0.07, 0.15); z.pz = z.state === 'attack' ? pick(TOUCH) : pick(NEAR); } } // moving: from pose to pose, nothing in between
      const p = z.pz || SHOP[2], wob = z.state === 'still' ? 0 : rand(-0.05, 0.05);
      J.shL.rotation.set(...p.s[0]); J.shR.rotation.set(...p.s[1]); J.elL.rotation.x = p.e[0]; J.elR.rotation.x = p.e[1];
      J.thL.rotation.x = p.t[0]; J.thR.rotation.x = p.t[1]; J.knL.rotation.x = p.k[0]; J.knR.rotation.x = p.k[1]; J.ftL.rotation.x = -p.t[0] - p.k[0]; J.ftR.rotation.x = -p.t[1] - p.k[1];
      const leg = (a, b) => 0.43 * Math.cos(a) + 0.43 * Math.cos(a + b); J.hips.position.y = Math.max(leg(p.t[0], p.k[0]), leg(p.t[1], p.k[1])) + 0.09; // the standing foot on the floor
      J.spine.rotation.set(p.sp[0] + wob, p.sp[1], p.sp[2]); J.head.rotation.set(p.h[0], p.h[1], p.h[2] + wob);
      return true;
    },
    hurt(z, dmg, part) { return part === 'head' ? dmg : dmg * 0.4; },
    hitFx(z, p, d) { const g = z.g, m = z.shell || dummyMats().shells[0]; for (let i = 0; i < 2; i++) g.nd.shard(m, p, d.clone().negate().multiplyScalar(rand(1, 2.5)).add(new V3(rand(-1, 1), rand(0.5, 2), rand(-1, 1))), 0.6); SS.Audio.dummyClack(0.5 * clamp(1.2 - z.dist / 22, 0.1, 1), g.sp(z)); },
    kill(z, head, over, dir) { // it comes apart like what it is
      const g = z.g, J = z.J, nd = g.nd, m = z.shell || dummyMats().shells[0], c = new V3(); J.chest.getWorldPosition(c);
      const v = () => dir.clone().multiplyScalar(rand(1, 2.6)).add(new V3(rand(-1.6, 1.6), rand(1.5, 3.6), rand(-1.6, 1.6)));
      for (const n of ['head', 'elL', 'elR', 'shL', 'shR', 'knL', 'knR', 'thL', 'thR', 'spine']) nd.breakOff(J[n], v());
      for (let i = 0; i < 12; i++) nd.shard(m, c, v(), rand(0.6, 1.5));
      z.root.visible = false; z.gone = true; SS.Audio.dummyBreak(clamp(1.25 - z.dist / 26, 0.15, 1), g.sp(z)); return true;
    },
  };

  // ====================================================================================================================
  // LOOSE HANDS — a pack of them, scuttling. They want your face.
  // ====================================================================================================================
  const handParts = (s) => { // a hand taken apart, so its fingers can walk: the palm, and each finger turning at its knuckle
    const key = 'ndHand' + s, seg = geo('ndSeg', () => new THREE.SphereGeometry(1, 8, 6)), out = { palm: null, f: [] }, M = SS.handMats('claw');
    out.palm = SS.mergeM(key + 'p', () => M.slice(0, 4).map(([k, m]) => [seg, m]), s > 0);
    const F = SS.HAND_FINGERS, base = [...F.map((f) => f.b), [0.012, -0.022, 0.03]], at = [4, 8, 12, 16, 20], n = [4, 4, 4, 4, 3];
    for (let i = 0; i < 5; i++) { const b = new V3(...base[i]); if (s > 0) b.x = -b.x; out.f.push({ b, g: geo(key + 'f' + i, () => { const g = SS.mergeM(key + 'ff' + i, () => M.slice(at[i], at[i] + n[i]).map(([k, m]) => [seg, m]), s > 0).clone(); g.translate(-b.x, -b.y, -b.z); return g; }) }); }
    return out;
  };
  const JN = ['spine', 'chest', 'neck', 'head', 'shL', 'shR', 'elL', 'elR', 'handL', 'handR', 'thL', 'thR', 'knL', 'knR', 'ftL', 'ftR'];
  KIND.hand = {
    mute: true, noDirt: true,
    make() {
      const Z = SS.zombieMats(), s = Math.random() < 0.5 ? 1 : -1, H = handParts(s), skin = pick(Z.skins), root = new THREE.Group(), J = {}; root.rotation.order = 'YXZ';
      const hips = new THREE.Group(); root.add(hips); J.hips = hips; for (const n of JN) { const g = new THREE.Group(); hips.add(g); J[n] = g; }
      const h = new THREE.Group(); h.rotation.set(0, 0, 0); h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, s > 0 ? 1 : -1, 0), new V3(0, 0, -1), new V3(s > 0 ? -1 : 1, 0, 0))); hips.add(h); // palm to the floor, fingers ahead
      mk(h, H.palm, skin); J.fingers = H.f.map((f) => { const p = mk(h, f.g, skin, f.b.x, f.b.y, f.b.z); return p; });
      mk(h, SS.limb(0.034, 0.026, 0.05), skin, 0, 0.055, 0); mk(h, BALL(), Z.meat, 0, 0.062, 0, 0, 0, 0, 0.033, 0.014, 0.031); mk(h, CYL(), Z.bone, 0.006, 0.082, 0.006, 0.15, 0, 0.1, 0.0085, 0.055, 0.0085); mk(h, CYL(), Z.bone, -0.008, 0.074, -0.008, -0.1, 0, -0.15, 0.007, 0.035, 0.007); // torn off at the wrist
      for (let i = 0; i < 5; i++) { const a = i * 1.3; mk(h, BOX(), Z.meat, Math.cos(a) * 0.029, 0.068, Math.sin(a) * 0.027, rand(-0.5, 0.5), -a, rand(0.2, 0.7), 0.012, 0.028, 0.003); }
      return { root, J, skin };
    },
    hitboxes(z, hb) { const m = hb(z.J.hips, geo('ndHandHit', () => new THREE.BoxGeometry(0.2, 0.2, 0.26)), 'body'); m.position.set(0, 0.02, 0.03); },
    init(z) { z.root.position.y = 0; z.set('chase'); z.popCd = rand(0.3, 1.4); z.tapT = 0; z.hop = 0; z.rad = 0.16; },
    think(z, dt, tg, dx, dz, dist) {
      const g = z.g; z.popCd -= dt;
      if (z.state === 'pounce') {
        const sp = 7.2 * dt; g.moveCircle(z.pos, z.chargeDir.x * sp, z.chargeDir.z * sp, 0.14);
        for (const t of g.targets()) if (Math.hypot(t.pos.x - z.pos.x, t.pos.z - z.pos.z) < 0.62) { g.nd.grab(z, t.id); return true; }
        if (z.st > 0.46) { z.set('chase'); z.popCd = rand(0.9, 1.8); }
        return true;
      }
      if (z.state === 'attack') z.set('chase');
      if (z.popCd <= 0 && dist < 2.9 && los(g, z.pos, tg.pos)) { z.face = Math.atan2(dx, dz); z.chargeDir.set(dx / dist, 0, dz / dist); z.set('pounce'); g.zfx(z, 'hop'); return true; }
      const zig = Math.sin(z.anim * 0.35 + z.id * 1.7) * clamp(dist / 5, 0, 1) * 1.1, nx = -dz / (dist || 1), nz = dx / (dist || 1); // it never comes in a straight line
      if (dist < 9 && g.clearPath(z.pos.x, z.pos.z, tg.pos.x, tg.pos.z, 0.14)) walk(z, dt, tg.pos.x + nx * zig, tg.pos.z + nz * zig, z.speed, 12); else hunt(z, dt, tg.pos, dist, z.speed, 12);
      return true;
    },
    pose(z, J, r, dt) {
      if (z.state === 'dead') return true;
      const a = z.anim * 1.7 + z.id, jump = z.state === 'pounce', k = clamp(z.st / 0.46, 0, 1), y = jump ? 0.1 + Math.sin(k * PI) * 0.5 + k * 1.15 : 0.085 + Math.abs(Math.sin(a)) * 0.012;
      r.position.set(z.pos.x, 0, z.pos.z); r.rotation.set(0, z.face, 0); J.hips.position.set(0, y, 0); J.hips.rotation.set(jump ? -1.2 * k : 0.14 + Math.sin(a * 0.5) * 0.05, Math.sin(a * 0.5) * 0.16, Math.sin(a) * 0.09);
      J.fingers.forEach((f, i) => { const w = Math.sin(a * 1.0 + i * 1.9); f.rotation.z = jump ? (0.55 + (i === 4 ? -0.2 : 0)) * 0.9 : w * 0.42; f.rotation.x = jump ? (i - 1.5) * 0.12 : Math.cos(a + i * 1.9) * 0.1; });
      return true;
    },
    update(z, dt) {
      if (z.state === 'dead') return; z.tapT -= dt;
      if (z.tapT <= 0) { z.tapT = rand(0.16, 0.3); if (z.dist < 12) SS.Audio.handTaps((1 - z.dist / 12) * 0.8, z.g.sp(z)); if (Math.random() < 0.18 && z.dist < 14) z.g.fx.floorSplat(z.pos.x, z.pos.z, rand(0.05, 0.12)); }
    },
    fx(z, k, m, near, pan) { if (k !== 'hop') return false; SS.Audio.handHop(near, pan); return true; },
    kill(z, head, over, dir) {
      const g = z.g, fx = g.fx, Z = SS.zombieMats(), c = new V3(z.pos.x, 0.14, z.pos.z);
      fx.bleed(c, UP, 16, 2.6); fx.chunks(c, 3, 2.4); fx.floorSplat(z.pos.x, z.pos.z, rand(0.3, 0.5));
      if (z.J.fingers) for (const f of z.J.fingers) { f.updateWorldMatrix(true, false); g.nd.breakOff(f, new V3(rand(-1.6, 1.6), rand(1.5, 3), rand(-1.6, 1.6)), true); }
      z.root.visible = false; z.gone = true; SS.Audio.splat(0.4 * clamp(1.2 - z.dist / 18, 0.1, 1), g.sp(z)); return true;
    },
  };

  // ====================================================================================================================
  // THE STITCHER — it stays back and sews the dead together again.
  // ====================================================================================================================
  let SM = null;
  const stitchMats = () => SM || (SM = {
    skin: std(0x7e747c, SS.skinTex(0xffffff, true), 0.6), shirt: std(0xa8a8a8, SS.fabricTex(0xb8b0a0, 'plain', 1.4), 0.9), dark: std(0xffffff, SS.fabricTex(0x17151a, 'plain', 0, 1), 0.9),
    apron: std(0xffffff, SS.fabricTex(0x4a2c1c, 'leather', 1.2, 1), 0.55), thread: std(0xff2a30, null, 0.4, { emissive: 0xff1018, emissiveIntensity: 1.6 }), steel: std(0xb8bec6, null, 0.22, { metalness: 0.9 }), wood: std(0x5a3a22, null, 0.7), cushion: std(0x8a1820, null, 0.85),
  });
  const xGeo = (n, w, h) => SS.mergeParts(`ndX${n}_${w}`, () => { const o = []; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w; for (const s of [-1, 1]) o.push(P(new THREE.BoxGeometry(0.0032, h, 0.0032), x, 0, 0, 0, 0, s * 0.5)); } return o; }); // a row of cross stitches
  KIND.stitcher = {
    look(Z) { const M = stitchMats(); return { skin: M.skin, top: M.shirt, legs: M.dark, hairStyle: 'bald', eye: Z.mouth, pupil: Z.pupil, faceVar: 0, long: true }; },
    build(h) {
      const M = stitchMats(), J = h.J, Z = SS.zombieMats();
      J.spine.children[0].scale.x = 0.86; for (const s of ['L', 'R']) J['el' + s].scale.set(1, 1.16, 1);
      mk(J.spine, geo('ndApron1', () => new THREE.CylinderGeometry(0.17, 0.175, 0.34, 14, 1, true, -0.95, 1.9).scale(1, 1, 0.72)), M.apron, 0, 0.18, 0.004); M.apron.side = THREE.DoubleSide;
      mk(J.hips, geo('ndApron2', () => new THREE.CylinderGeometry(0.175, 0.25, 0.62, 14, 1, true, -0.95, 1.9).scale(1, 1, 0.78)), M.apron, 0, -0.27, 0.004);
      for (const s of [-1, 1]) mk(J.spine, BOX(), M.apron, s * 0.085, 0.42, 0.085, -0.5, 0, s * 0.18, 0.018, 0.16, 0.004); // the straps
      mk(J.head, xGeo(6, 0.0125, 0.026), M.thread, 0, -0.056, 0.1, -0.12); mk(J.head, xGeo(3, 0.011, 0.03), M.thread, 0.037, 0.024, 0.103, 0.05, 0.3); // the mouth and one eye sewn shut
      mk(J.neck, xGeo(5, 0.016, 0.03), M.thread, 0, 0.07, 0.055); mk(J.head, geo('ndEyeRag', () => new THREE.SphereGeometry(0.026, 10, 8).scale(1.1, 0.85, 0.35)), M.skin, 0.037, 0.024, 0.094, 0, 0.3);
      const hip = new THREE.Group(); hip.position.set(0.17, 0.02, 0.03); J.hips.add(hip); // a spool of the thread on its belt
      mk(hip, CYL(), M.thread, 0, 0, 0, 0, 0, 0, 0.03, 0.05, 0.03); for (const y of [-0.03, 0.03]) mk(hip, CYL(), M.wood, 0, y, 0, 0, 0, 0, 0.038, 0.01, 0.038);
      const pc = new THREE.Group(); pc.position.set(0, -0.2, 0); J.elL.add(pc); mk(pc, BALL(), M.cushion, 0.03, 0, 0, 0, 0, 0, 0.03, 0.036, 0.034); // the pincushion on its wrist
      for (let i = 0; i < 9; i++) { const a = rand(-1.2, 1.2), b = rand(-1.2, 1.2); mk(pc, CYL(), M.steel, 0.04 + Math.cos(a) * 0.02, Math.sin(b) * 0.026, Math.sin(a) * 0.024, 0, -a, -PI / 2 + b * 0.6, 0.0011, 0.05, 0.0011).castShadow = false; }
      for (const s of ['L', 'R']) for (let i = 0; i < 4; i++) mk(J['hand' + s], CONE(), M.steel, 0.02, -0.155 - (i % 2) * 0.012, (1.5 - i) * 0.019, PI + 0.06 * (i - 1.5), 0, 0.35, 0.0036, 0.15, 0.0036); // needles for fingers
      const nd = new THREE.Group(); nd.position.set(0.035, -0.12, 0.05); nd.rotation.set(0.3, 0.5, 0.4); J.handR.add(nd); mk(nd, geo('ndNeedle', () => new THREE.TorusGeometry(0.13, 0.0052, 6, 26, PI * 1.05)), M.steel); h.needle = nd; // and one great curved one
      const c = new THREE.CatmullRomCurve3([new V3(-0.13, 0, 0), new V3(-0.15, -0.16, 0.02), new V3(-0.06, -0.3, 0.05), new V3(-0.13, -0.42, 0.0), new V3(-0.08, -0.52, 0.03)]);
      mk(nd, geo('ndThread', () => new THREE.TubeGeometry(c, 22, 0.0032, 5)), M.thread).castShadow = false;
    },
    init(z) { z.sews = 0; z.sewT = 0; z.corpse = null; z.armsUp = false; z.gait = 'none'; z.limp = false; },
    find(z) { // the nearest body it can still use
      let best = null, bd = 13; for (const o of z.g.zombies) { if (o.state !== 'dead' || o.gone || o.boss || o.deadT < 0.7 || o.deadT > 9 || o.fake > 0 || (o.kind && !o.kind.sew) || (o.risen || 0) > 1 || o.sewBy && o.sewBy !== z.id) continue; const d = Math.hypot(o.pos.x - z.pos.x, o.pos.z - z.pos.z); if (d < bd && los(z.g, z.pos, o.pos)) { bd = d; best = o; } }
      return best;
    },
    think(z, dt, tg, dx, dz, dist) {
      const g = z.g;
      if (z.state === 'sew') {
        const o = z.corpse; if (!o || o.state !== 'dead' || o.gone || !o.root.parent) { z.corpse = null; z.set('chase'); return true; }
        z.face = turn(z.face, Math.atan2(o.pos.x - z.pos.x, o.pos.z - z.pos.z), 1 - Math.exp(-8 * dt)); o.deadT = Math.min(o.deadT, 6);
        if (z.st > 2.1) { z.sews++; o.sewBy = 0; g.nd.raise(o, { sewn: true, hp: 0.7 }); z.corpse = null; z.set('chase'); z.sewT = 0.6; }
        return true;
      }
      if (z.state !== 'chase') return false;
      z.sewT -= dt;
      if (z.sews < 6 && z.sewT <= 0) { z.sewT = 0.35; const o = KIND.stitcher.find(z); if (z.corpse && z.corpse !== o) z.corpse.sewBy = 0; z.corpse = o; if (o) o.sewBy = z.id; }
      const o = z.corpse;
      if (o && o.state === 'dead' && !o.gone) { const d = walk(z, dt, o.pos.x, o.pos.z, 2.6); if (d < 1.05) { z.set('sew'); z.corpseId = o.id; g.zfx(z, 'sew', { o: o.id }); } return true; }
      if (dist < 5 && los(g, z.pos, tg.pos)) { // too close: it backs away, facing you
        const ux = -dx / (dist || 1), uz = -dz / (dist || 1), sd = z.id % 2 ? 0.7 : -0.7; g.moveCircle(z.pos, (ux - uz * sd) * 1.9 * dt, (uz + ux * sd) * 1.9 * dt, 0.25); z.anim += dt * 6; z.face = turn(z.face, Math.atan2(dx, dz), 1 - Math.exp(-7 * dt));
        return dist > 1.5;
      }
      if (dist < 9 && los(g, z.pos, tg.pos)) { z.face = turn(z.face, Math.atan2(dx, dz), 1 - Math.exp(-5 * dt)); z.anim += dt * 0.4; return true; }
      return false;
    },
    overlay(z, J) {
      const t = z.jawT; J.spine.rotation.x += 0.12; J.head.rotation.z = Math.sin(t * 0.8) * 0.12;
      if (z.state === 'sew') { // bent over the body, the needle in and out, the thread pulled tight
        const q = z.st * 5.2, up = Math.max(0, Math.sin(q));
        J.hips.position.y = 0.52; J.thL.rotation.x = -1.35; J.knL.rotation.x = 1.55; J.thR.rotation.x = -0.1; J.knR.rotation.x = 1.7; J.ftR.rotation.x = 0.5; J.spine.rotation.x = 0.8; J.head.rotation.x = 0.1;
        J.shR.rotation.set(-0.75 - up * 1.35, 0, -0.1 - up * 0.35); J.elR.rotation.x = -0.45 - up * 0.7; J.shL.rotation.set(-0.8, 0, -0.12); J.elL.rotation.x = -0.35 + Math.sin(q * 2) * 0.1;
      } else if (z.state === 'chase') { J.shL.rotation.set(-0.55 + Math.sin(t * 1.3) * 0.05, 0, 0.2); J.elL.rotation.x = -1.35; J.shR.rotation.set(-0.7 + Math.sin(t * 1.7) * 0.06, 0, -0.15); J.elR.rotation.x = -1.5; } // hands up in front of it, working at nothing
    },
    update(z, dt) {
      if (z.state !== 'sew') return; const g = z.g, o = z.corpse || g.zmap[z.corpseId], G = glow(g); if (!o) return;
      z.zipT = (z.zipT || 0) - dt; if (z.zipT <= 0) { z.zipT = 0.6; SS.Audio.sewPull(clamp(1.1 - z.dist / 20, 0.05, 1), g.sp(z)); }
      const a = new V3(), b = new V3(o.pos.x + Math.sin(z.st * 7) * 0.25, 0.2, o.pos.z + Math.cos(z.st * 9) * 0.3); z.J.handR.getWorldPosition(a);
      g.nd.line(a, b, 1, 0.16, 0.18); g.nd.line(b, new V3(o.pos.x - Math.sin(z.st * 5) * 0.3, 0.12, o.pos.z - Math.cos(z.st * 6) * 0.3), 1, 0.1, 0.12);
      if (G && Math.random() < 0.6) G.emit(b, new V3(rand(-0.3, 0.3), rand(0.3, 1), rand(-0.3, 0.3)), rand(0.25, 0.5), rand(0.04, 0.09), 0xff2028, { g: 0.3 });
    },
    fx(z, k, m) { if (k !== 'sew') return false; z.corpseId = m.o; if (z.puppet) z.corpse = null; return true; },
  };

  // ====================================================================================================================
  // THE VIGIL — candles on its head, and a circle of light the dead are safe in.
  // ====================================================================================================================
  const WARD_R = 6;
  let VM = null;
  const vigilMats = () => VM || (VM = {
    skin: std(0xa89a7e, SS.skinTex(0xffffff, true), 0.45), robe: std(0xffffff, SS.fabricTex(0x1b1216, 'plain', 0.5, 1), 0.95), robeSkirt: std(0xffffff, SS.fabricTex(0x1b1216, 'plain', 0.6, 1), 0.95, { side: THREE.DoubleSide }), wax: std(0xe6d9ba, null, 0.34, { emissive: 0x2a1c08, emissiveIntensity: 0.6 }), wick: std(0x120c08, null, 0.9), gold: std(0xc89a3a, null, 0.3, { metalness: 0.85, emissive: 0x1a1000 }),
    ring: new THREE.MeshBasicMaterial({ color: 0xffb648, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, map: SS.tex(512, 512, (x, s) => {
      const c = s / 2; x.clearRect(0, 0, s, s); x.translate(c, c); x.strokeStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 12; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, c - 14, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(0, 0, c - 42, 0, 7); x.stroke(); x.shadowBlur = 5;
      x.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 48; i++) { x.save(); x.rotate((i / 48) * PI * 2); x.translate(0, -(c - 28)); const k = i % 6; if (k === 0) { x.fillRect(-2, -11, 4, 22); x.fillRect(-7, -5, 14, 3.5); } else if (k === 3) { x.beginPath(); x.arc(0, 0, 5.5, 0, 7); x.lineWidth = 2.4; x.stroke(); } else x.fillRect(-1.4, -5 - (i * 7 % 4), 2.8, 10); x.restore(); }
      const g = x.createRadialGradient(0, 0, c * 0.45, 0, 0, c - 6); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.34)'); x.shadowBlur = 0; x.fillStyle = g; x.beginPath(); x.arc(0, 0, c - 14, 0, 7); x.fill();
    }) }),
  });
  KIND.vigil = {
    look(Z) { const M = vigilMats(); return { skin: M.skin, top: M.robe, legs: M.robe, hair: M.robe, hairStyle: 'hood', eye: M.wax, pupil: M.wax, skirt: M.robeSkirt, skirtLen: 0.86, faceVar: 0, long: true }; },
    build(h) {
      const M = vigilMats(), J = h.J, fl = h.flames = [], top = new THREE.Group(); J.head.add(top);
      const candle = (p, x, y, z, ht, r) => { mk(p, CYL(), M.wax, x, y + ht / 2, z, 0, 0, 0, r, ht, r); mk(p, BALL(), M.wax, x, y + ht, z, 0, 0, 0, r * 1.02, r * 0.5, r * 1.02); mk(p, CYL(), M.wick, x, y + ht + 0.008, z, 0, 0, 0, 0.0016, 0.014, 0.0016).castShadow = false; for (let i = 0; i < 2; i++) { const a = rand(0, 6.3); mk(p, BALL(), M.wax, x + Math.cos(a) * r * 0.85, y + ht * rand(0.3, 0.8), z + Math.sin(a) * r * 0.85, 0, 0, 0, r * 0.4, rand(0.01, 0.022), r * 0.4).castShadow = false; } fl.push(SS.flame(p, x, y + ht + 0.012, z, 1.25)); };
      mk(top, geo('ndCrown', () => new THREE.TorusGeometry(0.1, 0.011, 7, 28).rotateX(PI / 2)), M.gold, 0, 0.095, -0.008, 0.08);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + 0.2; candle(top, Math.sin(a) * 0.1, 0.1 - Math.cos(a) * 0.006, Math.cos(a) * 0.1 - 0.008, 0.06 + ((i * 5) % 4) * 0.018, 0.0125); }
      mk(top, BALL(), M.wax, 0, 0.128, -0.01, 0, 0, 0, 0.07, 0.022, 0.07); candle(top, 0, 0.135, -0.01, 0.12, 0.019);
      for (const [x, y, z, l] of [[-0.036, 0.03, 0.106, 0.034], [0.036, 0.03, 0.106, 0.03], [-0.034, -0.008, 0.106, 0.04], [0.04, -0.004, 0.102, 0.034], [-0.062, 0.05, 0.1, 0.05], [0.066, 0.056, 0.095, 0.055], [0.004, 0.07, 0.118, 0.026], [-0.03, 0.085, 0.112, 0.035], [0.034, 0.088, 0.11, 0.03], [-0.032, -0.052, 0.094, 0.018]]) mk(J.head, BALL(), M.wax, x, y, z, 0, x * 5, 0, 0.0125, l, 0.0075).castShadow = false; // wax run down over the eyes
      for (const s of ['L', 'R']) { mk(J['sh' + s], BALL(), M.wax, 0, 0.052, 0, 0, 0, 0, 0.055, 0.02, 0.05); candle(J['sh' + s], 0.012, 0.058, 0.01, 0.055, 0.014); candle(J['sh' + s], -0.022, 0.055, -0.014, 0.035, 0.012); }
      const pal = new THREE.Group(); pal.position.set(0, 0.24, 0.27); J.spine.add(pal); candle(pal, 0, 0, 0, 0.13, 0.022); h.palm = pal;
      const ring = new THREE.Mesh(geo('ndWard', () => new THREE.PlaneGeometry(WARD_R * 2, WARD_R * 2).rotateX(-PI / 2)), M.ring.clone()); ring.position.y = 0.06; ring.renderOrder = 2; h.root.add(ring); h.ring = ring; J.ring = ring; J.flames = fl; J.palmC = pal;
    },
    init(z) { z.armsUp = false; z.gait = 'none'; z.limp = false; z.lit = 1; z.J.ring.scale.setScalar(1 / z.scale); },
    think(z, dt, tg, dx, dz, dist) {
      const g = z.g; z.wT = (z.wT || 0) - dt;
      if (z.wT <= 0) { z.wT = 0.25; for (const o of g.zombies) if (o !== z && o.state !== 'dead' && o.type !== 'vigil' && !o.ally && Math.hypot(o.pos.x - z.pos.x, o.pos.z - z.pos.z) < WARD_R) o.wardT = 0.45; }
      if (z.state === 'chase' && dist < 6.5 && dist > 1.6 && los(g, z.pos, tg.pos)) { z.face = turn(z.face, Math.atan2(dx, dz), 1 - Math.exp(-3 * dt)); z.anim += dt * 0.3; return true; }
      return false;
    },
    overlay(z, J) {
      if (z.state === 'attack' || z.state === 'rise') return; const b = Math.sin(z.jawT * 1.1) * 0.025;
      J.spine.rotation.x = 0.06 + b; J.head.rotation.x = 0.16 + b; J.head.rotation.z = Math.sin(z.jawT * 0.6) * 0.08; // head bowed, the light held in both hands
      J.shL.rotation.set(-0.62, 0, -0.18); J.shR.rotation.set(-0.62, 0, 0.18); J.elL.rotation.x = J.elR.rotation.x = -1.5;
    },
    update(z, dt) {
      const R = z.J.ring; if (z.state === 'dead') { if (R) R.visible = false; return; }
      R.rotation.y += dt * 0.12; R.material.opacity = 0.72 + Math.sin(z.jawT * 2.1) * 0.12; R.visible = z.state !== 'rise';
      const g = z.g, G = glow(g); if (G && Math.random() < dt * 9) { const a = rand(0, 6.28), r = WARD_R * Math.sqrt(Math.random()); G.emit(new V3(z.pos.x + Math.sin(a) * r, 0.06, z.pos.z + Math.cos(a) * r), new V3(0, rand(0.25, 0.7), 0), rand(1, 1.8), rand(0.03, 0.06), 0xffb040, { g: -0.02, s1: 0.01 }); }
    },
    kill(z) { // the lights go out
      const g = z.g, c = new V3(); z.J.head.getWorldPosition(c); for (const f of z.J.flames) f.parent.children.forEach((o) => { if (o === f || o.isSprite) o.visible = false; });
      const G = glow(g); for (let i = 0; i < 18; i++) if (G) G.emit(new V3(c.x + rand(-0.15, 0.15), c.y + 0.15, c.z + rand(-0.15, 0.15)), new V3(rand(-0.2, 0.2), rand(0.4, 1.1), rand(-0.2, 0.2)), rand(0.8, 1.6), rand(0.08, 0.18), 0x6a6460, { g: -0.05 });
      z.J.ring.visible = false; SS.Audio.snuff(clamp(1.2 - z.dist / 24, 0.1, 1), g.sp(z)); return false;
    },
    sew: true,
  };

  // ====================================================================================================================
  // THE DIGGER — no eyes, a nose like a flower, and it comes up right under you.
  // ====================================================================================================================
  let GM = null;
  const digMats = () => GM || (GM = {
    skin: std(0x6a5444, SS.skinTex(0xffffff, true), 0.7), rag: std(0xffffff, SS.fabricTex(0x3a2e22, 'burlap', 0.7, 1), 1), star: std(0xe08a92, null, 0.35, { emissive: 0x3a0810, emissiveIntensity: 0.7 }), claw: std(0xd8c8a4, null, 0.4), soil: std(0x2a1d13, null, 1),
  });
  const moundGeo = () => SS.mergeParts('ndMound', () => { // a heap of broken earth, pushed up from below
    const o = [P(new THREE.SphereGeometry(0.42, 12, 6, 0, PI * 2, 0, PI / 2), 0, -0.03, 0, 0, 0, 0, 1, 0.42, 1)];
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.12 + (i % 9) * 0.046; o.push(P(new THREE.IcosahedronGeometry(0.05 + (i % 4) * 0.018, 0), Math.cos(a) * r, 0.16 - r * 0.3 + (i % 3) * 0.012, Math.sin(a) * r, i, i * 1.3, i * 0.7, 1, 0.8, 1.1)); }
    return o;
  });
  KIND.digger = {
    noDirt: true,
    look(Z) { const M = digMats(); return { skin: M.skin, top: M.rag, legs: M.rag, hairStyle: 'bald', eye: M.skin, pupil: M.skin, faceVar: 0 }; },
    build(h) {
      const M = digMats(), J = h.J, st = new THREE.Group(); st.position.set(0, -0.008, 0.108); J.head.add(st); J.star = st;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2 + 0.1, L = i % 2 ? 0.05 : 0.066, g = new THREE.Group(); g.rotation.z = a; st.add(g); mk(g, geo('ndRay', () => new THREE.CylinderGeometry(0.0035, 0.0088, 1, 6).translate(0, 0.5, 0)), M.star, 0, 0.014, 0.004, 0.55 + (i % 2) * 0.2, 0, 0, 1, L, 1).castShadow = false; }
      mk(st, BALL(), M.star, 0, 0, 0.006, 0, 0, 0, 0.018, 0.018, 0.014); for (const s of [-1, 1]) mk(st, BALL(), SS.zombieMats().mouth, s * 0.0065, 0.001, 0.0175, 0, 0, 0, 0.0036).castShadow = false;
      for (const s of ['L', 'R']) { J['hand' + s].scale.setScalar(1.5); J['sh' + s].scale.set(1.18, 1, 1.18); for (let i = 0; i < 4; i++) mk(J['hand' + s], geo('ndSpade', () => new THREE.ConeGeometry(0.0135, 0.13, 6).scale(1, 1, 0.5)), M.claw, 0.012, -0.135, (1.5 - i) * 0.02, PI + (i - 1.5) * 0.08, 0, 0.3); }
      for (let i = 0; i < 12; i++) { const p = pick([J.chest, J.spine, J.shL, J.shR, J.head]), a = rand(PI * 0.6, PI * 1.4), r = p === J.spine || p === J.chest ? 0.15 : 0.07; mk(p, geo('ndClod', () => new THREE.IcosahedronGeometry(0.03, 0)), M.soil, Math.sin(a) * r, p === J.head ? 0.06 : rand(-0.05, 0.16), Math.cos(a) * r * 0.8, rand(0, 6), rand(0, 6), 0, rand(0.6, 1.5)); }
      const md = mk(h.root, moundGeo(), M.soil); md.visible = false; J.mound = md;
    },
    init(z) { z.root.position.y = 0; z.set('dig'); z.gait = 'none'; z.armsUp = false; z.limp = false; z.upT = 6; z.popped = false; },
    think(z, dt, tg, dx, dz, dist) {
      const g = z.g;
      if (z.state === 'dig') {
        if (dist > 0.4) hunt(z, dt, tg.pos, dist, 4.1, 9);
        if (dist < 1.9 && z.st > 1.1 && !g.isRoofed2) { z.bx = tg.pos.x; z.bz = tg.pos.z; z.set('burst'); g.zfx(z, 'rumble'); }
        return true;
      }
      if (z.state === 'burst') {
        if (z.st < 0.62) walk(z, dt, z.bx, z.bz, 4, 12);
        else if (!z.popped) {
          z.popped = true; g.zfx(z, 'erupt');
          for (const t of g.targets()) { const ex = t.pos.x - z.pos.x, ez = t.pos.z - z.pos.z, d = Math.hypot(ex, ez); if (d < 1.45) g.hurtTarget(t.id, z.dmg, (ex / (d || 1)) * 7, (ez / (d || 1)) * 7); }
        }
        if (z.st > 1.05) { z.popped = false; z.upT = rand(5, 8); z.set('chase'); }
        return true;
      }
      if (z.state === 'chase') { z.upT -= dt; if (z.upT <= 0 && (dist > 2.2 || z.upT < -3) && z.stag <= 0 && !z.crawler) { z.set('dig'); g.zfx(z, 'digin'); return true; } }
      return false;
    },
    overlay(z, J) {
      const m = J.mound, s = z.state; J.hips.visible = !(s === 'dig' && z.st > 0.55) && !(s === 'burst' && z.st < 0.56); m.visible = s === 'dig' || (s === 'burst' && z.st < 0.8);
      if (m.visible) { const k = s === 'burst' ? 1 + z.st * 0.9 : Math.min(1, z.st * 2.5) * (0.85 + Math.sin(z.jawT * 13) * 0.06); m.scale.set(k / z.scale, k * (s === 'burst' ? 1.2 : 1) / z.scale, k / z.scale); m.rotation.y = -z.face + z.jawT * 1.5; m.position.y = s === 'burst' && z.st > 0.62 ? -(z.st - 0.62) * 1.2 : 0; }
      if (s === 'dig') { const k = Math.min(1, z.st / 0.5); J.hips.position.y -= 2.0 * k * k; J.shL.rotation.set(-2.7, 0, 0.4); J.shR.rotation.set(-2.7, 0, -0.4); J.spine.rotation.x = 0.7; J.head.rotation.x = 0.3; } // head first into the ground
      else if (s === 'burst') { const k = clamp((z.st - 0.58) / 0.22, 0, 1), dn = clamp((z.st - 0.8) / 0.25, 0, 1); J.hips.position.y += -2 * (1 - k) + Math.sin(dn * PI) * 0.25; J.shL.rotation.set(-3.0 + dn * 1.4, 0, 0.3); J.shR.rotation.set(-3.0 + dn * 1.4, 0, -0.3); J.elL.rotation.x = J.elR.rotation.x = -0.2; J.head.rotation.x = -0.6 + dn * 0.6; }
      else if (s === 'chase') { J.spine.rotation.x += 0.38; J.head.rotation.x -= 0.35; J.head.rotation.y = Math.sin(z.jawT * 5) * 0.25; J.head.rotation.z = Math.sin(z.jawT * 3.1) * 0.2; const a = Math.sin(z.anim); J.shL.rotation.set(-0.7 + a * 0.35, 0, 0.35); J.shR.rotation.set(-0.7 - a * 0.35, 0, -0.35); J.elL.rotation.x = J.elR.rotation.x = -0.7; } // sniffing for you
      if (J.star) J.star.children.forEach((r, i) => { if (r.isGroup) r.rotation.x = Math.sin(z.jawT * 9 + i * 1.9) * 0.22; }); // the nose never keeps still
    },
    update(z, dt) {
      if (z.state !== 'dig' && !(z.state === 'burst' && z.st < 0.6)) return; const g = z.g, D = g.fx.dirt;
      for (let i = 0; i < 2; i++) if (Math.random() < 0.5) D.emit(new V3(z.pos.x + rand(-0.3, 0.3), 0.1, z.pos.z + rand(-0.3, 0.3)), new V3(rand(-0.9, 0.9), rand(0.8, 2.2), rand(-0.9, 0.9)), rand(0.35, 0.7), rand(0.015, 0.035));
      z.rumT = (z.rumT || 0) - dt; if (z.rumT <= 0) { z.rumT = 0.42; if (z.dist < 14) { SS.Audio.dig((1 - z.dist / 14) * 0.9, g.sp(z)); if (z.dist < 4) g.shake = Math.max(g.shake, 0.12 * (1 - z.dist / 4) + 0.05); } }
    },
    fx(z, k, m, near, pan) {
      const g = z.g, at = new V3(z.pos.x, 0.05, z.pos.z);
      if (k === 'rumble') { SS.Audio.rumble(near, pan); if (z.dist < 5) g.shake = Math.max(g.shake, 0.45); g.fx.dirtBurst(at, 14); return true; }
      if (k === 'erupt') { SS.Audio.erupt(near, pan); g.fx.dirtBurst(at, 80); for (let i = 0; i < 7; i++) g.nd.shard(digMats().soil, at, new V3(rand(-2.4, 2.4), rand(2.5, 5), rand(-2.4, 2.4)), rand(1, 2.2)); if (z.dist < 6) g.shake = Math.max(g.shake, 1 - z.dist / 7); return true; }
      if (k === 'digin') { SS.Audio.dig(near, pan); g.fx.dirtBurst(at, 40); return true; }
      return false;
    },
    kill(z) { z.J.hips.visible = true; z.J.mound.visible = false; return false; },
    sew: true,
  };

  // ====================================================================================================================
  // THE PALLBEARER (boss) — a coffin chained to his back. There is room in it.
  // ====================================================================================================================
  let CM = null;
  const coffinMats = () => CM || (CM = {
    wood: std(0x8f857c, SS.tex(128, 256, (x, w, h) => { x.fillStyle = '#2a170d'; x.fillRect(0, 0, w, h); for (let p = 0; p < 4; p++) { x.fillStyle = ['#33200f', '#2b190c', '#382312', '#26160b'][p]; x.fillRect(p * 32 + 1, 0, 30, h); for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(${10 + rand(0, 30) | 0},6,2,${rand(0.2, 0.6)})`; x.lineWidth = rand(0.5, 1.6); x.beginPath(); const u = p * 32 + rand(2, 30); x.moveTo(u, 0); x.bezierCurveTo(u + rand(-4, 4), h * 0.3, u + rand(-4, 4), h * 0.7, u + rand(-2, 2), h); x.stroke(); } } }), 0.5),
    brass: std(0xb08a3a, null, 0.32, { metalness: 0.85 }), inside: std(0x3a0c12, null, 0.9), dark: new THREE.MeshBasicMaterial({ color: 0x040203 }), chain: std(0x6a6e74, null, 0.35, { metalness: 0.85 }),
    suit: std(0xffffff, SS.fabricTex(0x101014, 'plain', 0.3, 1), 0.85), suit2: std(0xffffff, SS.fabricTex(0x101014, 'plain', 0.2, 1), 0.85, { side: THREE.DoubleSide }), shirt: std(0xffffff, SS.fabricTex(0xc8c2b4, 'plain', 0.8, 1), 0.9), glove: std(0x9a968e, null, 0.7), hat: std(0x0c0c10, null, 0.5), crape: std(0x08080a, null, 0.95, { side: THREE.DoubleSide }), skin: std(0x8c8a88, SS.skinTex(0xffffff, true), 0.55), eye: new THREE.MeshBasicMaterial({ color: 0x9fd8c0 }),
    fog: new THREE.MeshBasicMaterial({ color: 0x5affa0, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  });
  const coffinShape = (k) => { const s = new THREE.Shape(), p = [[-0.15, 0.7], [0.15, 0.7], [0.27, 0.36], [0.17, -0.7], [-0.17, -0.7], [-0.27, 0.36]]; p.forEach(([x, y], i) => (i ? s.lineTo(x * k, y * (1 + (k - 1) * 0.5)) : s.moveTo(x * k, y * (1 + (k - 1) * 0.5)))); s.closePath(); return s; };
  const boxUv = (g) => { g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y)); return g; };
  function coffin(glowing) { // origin: the middle of its back; the lid faces +z
    const M = coffinMats(), g = new THREE.Group();
    mk(g, geo('ndCofBack', () => boxUv(new THREE.ExtrudeGeometry(coffinShape(1), { depth: 0.03, bevelEnabled: false }))), M.wood);
    mk(g, geo('ndCofWall', () => { const s = coffinShape(1); s.holes.push(new THREE.Path(coffinShape(0.88).getPoints())); return boxUv(new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false })); }), M.wood);
    mk(g, geo('ndCofIn', () => new THREE.ShapeGeometry(coffinShape(0.9)).translate(0, 0, 0.034)), M.inside).castShadow = false;
    const hinge = new THREE.Group(); hinge.position.set(-0.27, 0, 0.24); g.add(hinge); const lid = new THREE.Group(); lid.position.set(0.27, 0, 0); hinge.add(lid); g.lid = hinge;
    mk(lid, geo('ndCofLid', () => boxUv(new THREE.ExtrudeGeometry(coffinShape(1.05), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }))), M.wood, 0, 0, 0.004);
    mk(lid, BOX(), M.brass, 0, 0.2, 0.054, 0, 0, 0, 0.034, 0.52, 0.016); mk(lid, BOX(), M.brass, 0, 0.3, 0.054, 0, 0, 0, 0.23, 0.034, 0.016); // the cross
    mk(lid, geo('ndPlate', () => new THREE.CylinderGeometry(0.06, 0.06, 0.012, 20).rotateX(PI / 2).scale(1.25, 0.7, 1)), M.brass, 0, -0.28, 0.052);
    for (const s of [-1, 1]) for (const y of [0.22, -0.1, -0.42]) { const w = s * (y > 0.3 ? 0.27 : 0.27 - (0.36 - y) * 0.094); mk(g, geo('ndHandle', () => new THREE.TorusGeometry(0.045, 0.008, 6, 14, PI).rotateY(PI / 2)), M.brass, w + s * 0.006, y, 0.12, 0, 0, PI); }
    if (glowing) { const f = new THREE.Mesh(geo('ndCofFog', () => new THREE.ShapeGeometry(coffinShape(0.86)).translate(0, 0, 0.06)), M.fog); g.add(f); g.fog = f; }
    return g;
  }
  SS.buildCoffin = coffin;
  KIND.bearer = {
    look(Z) { const M = coffinMats(); return { skin: M.skin, top: M.suit, legs: M.suit, hairStyle: 'short', hair: Z.hair[0], eye: Z.mouth, pupil: M.eye, hand: M.glove, faceVar: 0, long: true, clean: true }; },
    build(h) {
      const M = coffinMats(), J = h.J;
      if (!h.made) { /* (h.made: his body comes from js/bosses.js; the hat, the coffin and what it does are here) */
      J.spine.children[0].scale.set(1.12, 1.02, 1.16); for (const s of ['L', 'R']) { J['sh' + s].position.x *= 1.1; J['sh' + s].scale.set(1.12, 1.03, 1.12); }
      mk(J.spine, geo('ndShirtF', () => new THREE.CylinderGeometry(0.17, 0.14, 0.32, 10, 1, true, -0.3, 0.6).scale(1.13, 1, 0.75)), M.shirt, 0, 0.33, 0.012); mk(J.spine, BOX(), M.crape, 0, 0.36, 0.146, -0.1, 0, 0, 0.03, 0.2, 0.01); // shirt front and black tie
      for (const s of [-1, 1]) { mk(J.spine, geo('ndLapel' + s, () => new THREE.ShapeGeometry((() => { const q = new THREE.Shape(); q.moveTo(0, 0); q.lineTo(s * 0.075, 0.17); q.lineTo(s * 0.03, 0.26); q.lineTo(-s * 0.012, 0.24); q.closePath(); return q; })())), M.suit2, s * 0.022, 0.2, 0.142, -0.1, s * 0.35); mk(J.hips, geo('ndTail' + s, () => new THREE.CylinderGeometry(0.17, 0.27, 0.72, 10, 1, true, s < 0 ? PI + 0.06 : PI - 1.06, 1.0).scale(1, 1, 0.8)), M.suit2, 0, -0.3, -0.01); } // the tail coat
      }
      const hat = new THREE.Group(); hat.position.set(0, 0.075, -0.012); hat.rotation.x = -0.1; J.head.add(hat); // a tall hat, its crape band trailing
      mk(hat, geo('ndHatBrim', () => new THREE.CylinderGeometry(0.175, 0.175, 0.01, 28).scale(1, 1, 1.12)), M.hat); mk(hat, geo('ndHatTop', () => new THREE.CylinderGeometry(0.118, 0.106, 0.21, 24)), M.hat, 0, 0.105, 0); mk(hat, geo('ndHatBand', () => new THREE.CylinderGeometry(0.1105, 0.109, 0.05, 24, 1, true)), M.crape, 0, 0.03, 0);
      for (const s of [-1, 1]) mk(hat, geo('ndCrape' + s, () => { const g = new THREE.PlaneGeometry(0.075, 0.62, 1, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, Math.sin((0.31 - y) * 7 + s) * 0.02 - (0.31 - y) * 0.12); } g.translate(0, -0.31, 0); g.computeVertexNormals(); return g; }), M.crape, s * 0.03, 0.04, -0.12, 0, 0, s * 0.08);
      if (!h.made) for (const s of [-1, 1]) { const g = new THREE.Group(); g.rotation.z = s * 0.62; g.position.set(0, 0.24, 0); J.spine.add(g); for (let i = -5; i <= 5; i++) { const y = i * 0.052, d = Math.sqrt(Math.max(0, 1 - (y / 0.33) ** 2)) * 0.05 + 0.108; mk(g, geo('ndLink', () => new THREE.TorusGeometry(0.02, 0.0062, 6, 12).scale(0.75, 1.3, 1)), M.chain, 0, y, d + (s > 0 ? 0.008 : 0), 0, i % 2 ? 1.1 : -0.2, 0); } } // chains across his chest
      const cb = coffin(); cb.scale.setScalar(0.94); cb.position.set(0, -0.1, -0.16); cb.rotation.set(-0.1, PI, 0.03); J.chest.add(cb); J.cofB = cb;
      const sw = new THREE.Group(); sw.position.set(0, 1.0, 0); h.root.add(sw); const cs = coffin(); cs.scale.setScalar(0.94); cs.rotation.set(PI / 2, 0, PI, 'YXZ'); cs.position.set(0, -0.1, 1.35); sw.add(cs); sw.visible = false; J.cofS = sw;
      h.jawBase = 0.05;
    },
    hitboxes(z, hb, G) { z.stdHit(hb, G); const c = hb(z.J.cofB, geo('ndCofHit', () => new THREE.BoxGeometry(0.52, 1.36, 0.26).translate(0, 0, 0.13)), 'coffin'); z.cofHit = c; },
    init(z) { z.gait = 'none'; z.armsUp = false; z.abT = 3.5; z.buryT = 6; z.plants = 0; },
    think(z, dt, tg, dx, dz, dist) {
      const g = z.g, st = z.state, to = Math.atan2(dx, dz); z.buryT -= dt; if (st === 'chase' || st === 'attack') z.abT -= dt * (z.enrageApplied ? 1.6 : 1);
      if (st === 'chase') {
        if (z.abT > 0) return false;
        if (dist < 3.7) { z.set('swing'); z.did = false; z.abT = rand(3, 4.5); g.zfx(z, 'chains'); return true; }
        if (z.buryT <= 0 && dist < 13 && los(g, z.pos, tg.pos)) { z.set('lid'); z.did = false; z.buryT = rand(16, 22); z.abT = rand(3, 5); z.lidId = tg.id; g.zfx(z, 'point', { to: tg.id }); return true; }
        if (z.plants < 5 && g.zombies.filter((o) => o.state !== 'dead').length < 26) { // sets the coffin down in front of him, and it is not empty
          const cx = z.pos.x + Math.sin(to) * 1.5, cz = z.pos.z + Math.cos(to) * 1.5; z.plants++; z.face = to; z.set('plant'); z.did = 0; z.cx = g.canStand(cx, cz, 0.3) ? cx : z.pos.x; z.cz = g.canStand(cx, cz, 0.3) ? cz : z.pos.z; z.abT = rand(6, 9); g.zfx(z, 'plant', { cx: r2(z.cx), cz: r2(z.cz), ry: r2(to) }); return true;
        }
        z.abT = 1.2; return false;
      }
      if (st === 'swing') {
        if (z.st < 0.7) z.face = turn(z.face, to, 1 - Math.exp(-7 * dt));
        if (!z.did && z.st > 0.86) { z.did = true; g.zfx(z, 'swing'); for (const t of g.targets()) { const ex = t.pos.x - z.pos.x, ez = t.pos.z - z.pos.z, d = Math.hypot(ex, ez) || 1; if (d < 4.1 && (ex * Math.sin(z.face) + ez * Math.cos(z.face)) / d > -0.25) g.hurtTarget(t.id, Math.round(z.dmg * 1.1), (ex / d) * 13, (ez / d) * 13); } }
        if (z.st > 1.5) z.set('chase'); return true;
      }
      if (st === 'plant') {
        const k = Math.floor((z.st - 1.1) / 0.55); if (z.st > 1.1 && k >= z.did && z.did < (z.enrageApplied ? 4 : 3)) { z.did++; const c = g.spawnZombie(z.did === 2 && g.wave > 5 ? 'runner' : 'walker', new V3(z.cx + rand(-0.25, 0.25), 0, z.cz + rand(-0.25, 0.25))); c.set('chase'); c.root.position.y = 0; c.buff = 2; }
        if (z.st > 3.4) z.set('chase'); return true;
      }
      if (st === 'lid') { z.face = turn(z.face, to, 1 - Math.exp(-8 * dt)); if (!z.did && z.st > 1.0) { z.did = true; if (los(g, z.pos, tg.pos) && z.lidId === tg.id) g.nd.bury(tg.id); } if (z.st > 1.5) z.set('chase'); return true; }
      return false;
    },
    overlay(z, J) {
      const s = z.state, t = z.st; J.cofB.visible = !(s === 'swing' && t > 0.3) && s !== 'plant'; J.cofS.visible = s === 'swing' && t > 0.3; if (z.cofHit) z.cofHit.layers.mask = J.cofB.visible ? 1 : 0;
      if (s === 'chase') { J.spine.rotation.x += 0.14; J.shL.rotation.set(-0.35, 0, 0.1); J.shR.rotation.set(-0.35, 0, -0.1); J.elL.rotation.x = J.elR.rotation.x = -1.7; J.head.rotation.x -= 0.1; } // both hands on the chains
      if (s === 'swing') { const w = ease(clamp(t / 0.7, 0, 1)), h = ease(clamp((t - 0.72) / 0.26, 0, 1)), a = lerp(-0.2, -2.1, w) + h * 3.9; J.cofS.rotation.y = a; J.spine.rotation.y = clamp(a * 0.42, -0.9, 0.8); J.spine.rotation.x = 0.2; J.shL.rotation.set(-1.5, 0, -0.2 + a * 0.12); J.shR.rotation.set(-1.5, 0, 0.2 + a * 0.12); J.elL.rotation.x = J.elR.rotation.x = -0.15; }
      if (s === 'plant') { const k = Math.sin(clamp(t / 1.0, 0, 1) * PI); J.shL.rotation.set(-1.5 - k * 1.2, 0, 0); J.shR.rotation.set(-1.5 - k * 1.2, 0, 0); J.elL.rotation.x = J.elR.rotation.x = -0.3; J.spine.rotation.x = 0.35 - k * 0.5; J.head.rotation.x = 0.1; if (t > 1.1) { J.shR.rotation.set(-0.5, 0, 0.15); J.elR.rotation.x = -1.9; J.shL.rotation.set(0.1, 0, 0.1); J.elL.rotation.x = -0.1; J.spine.rotation.x = 0.35 * Math.min(1, (t - 1.1) * 2); J.head.rotation.x = 0.5; } } // then he bows, his hand on his heart
      if (s === 'lid') { const k = ease(clamp(t / 0.6, 0, 1)); J.shR.rotation.set(-1.55 * k, 0, 0.05); J.elR.rotation.x = -0.05; J.shL.rotation.set(0.05, 0, 0.12); J.elL.rotation.x = -0.15; J.head.rotation.x = 0.1; J.head.rotation.z = 0.25 * k; J.spine.rotation.x = 0.02; } // he points at you
    },
    hurt(z, dmg, part) { return part === 'coffin' ? 0 : dmg; },
    blockFx(z, p, d) { z.g.fx.spark(p, d.clone().negate()); SS.Audio.coffinKnock(0.6 * clamp(1.2 - z.dist / 22, 0.1, 1), z.g.sp(z)); },
    fx(z, k, m, near, pan) {
      const g = z.g;
      if (k === 'chains') { SS.Audio.chains(near, pan); SS.Audio.whoosh && SS.Audio.bus && SS.Audio.ctx && SS.Audio.whoosh(0.7, 0.4, 0.5 * near, SS.Audio.bus(pan, 0.2), 150, 700, 1); return true; }
      if (k === 'swing') { SS.Audio.slam(near * 0.8, pan); if (z.dist < 8) g.shake = Math.max(g.shake, 0.7); return true; }
      if (k === 'point') { SS.Audio.deathBell(near, pan); if (m.to === g.myId) g.message('', 'He is pointing at you. Get out of his sight.'); return true; }
      if (k === 'plant') { g.nd.plant(m.cx, m.cz, m.ry, z.scale); return true; }
      return false;
    },
    kill(z) { z.J.cofB.visible = true; z.J.cofS.visible = false; const g = z.g; setTimeout(() => { if (!g.over && z.root.parent) SS.Audio.coffinDrop(clamp(1.2 - z.dist / 25, 0.1, 1), g.sp(z)); }, 700); return false; },
  };

  // ====================================================================================================================
  // THE PUPPETEER (boss) — the strings go up into the dark, and something up there is holding them.
  // ====================================================================================================================
  let PM = null;
  const pupMats = () => PM || (PM = {
    coat: std(0xffffff, SS.fabricTex(0x4a0f1a, 'plain', 0.2, 1), 0.6), coat2: std(0xffffff, SS.fabricTex(0x4a0f1a, 'plain', 0.2, 1), 0.6, { side: THREE.DoubleSide }), pants: std(0xffffff, SS.fabricTex(0x17141a, 'stripes:#2c2832', 0, 1), 0.85), gold: std(0xc8a040, null, 0.3, { metalness: 0.85 }), lace: std(0xa8a294, null, 0.85, { side: THREE.DoubleSide }),
    mask: std(0xb4aca2, null, 0.26), rouge: std(0xb02a34, null, 0.5), black: std(0x0a0808, null, 0.6), wood: std(0x3f2a1c, null, 0.6), hair: std(0x8a847a, SS.hairTex(), 0.8), skin: std(0xa89a90, SS.skinTex(0xffffff, true), 0.6), eye: new THREE.MeshBasicMaterial({ color: 0xffe08a }), cord: std(0xd8d0c4, null, 0.8),
  });
  KIND.puppeteer = {
    look(Z) { const M = pupMats(); return { skin: M.skin, top: M.coat, legs: M.pants, hair: M.hair, hairStyle: 'long', eye: Z.mouth, pupil: M.eye, faceVar: 0, long: true, clean: true }; },
    build(h) {
      const M = pupMats(), J = h.J, Z = SS.zombieMats(); if (!h.made) { /* (h.made: js/bosses.js) */ J.spine.children[0].scale.set(0.84, 1.06, 0.86);
      for (const s of ['L', 'R']) { J['el' + s].scale.set(0.92, 1.2, 0.92); J['kn' + s].scale.set(0.9, 1, 0.9); J['th' + s].scale.set(0.86, 1, 0.86); }
      // a glazed white mask with a jaw of its own, like a ventriloquist's doll
      mk(J.head, geo('ndMask', () => new THREE.SphereGeometry(0.1185, 22, 16, PI * 0.12, PI * 0.76, PI * 0.12, PI * 0.5).scale(0.93, 1.12, 1)), M.mask, 0, 0.004, 0.004);
      mk(J.jaw, geo('ndMaskJaw', () => new THREE.SphereGeometry(0.083, 16, 10, PI * 0.2, PI * 0.6, PI * 0.46, PI * 0.4).scale(0.98, 0.95, 1.12)), M.mask, 0, -0.03, 0.026);
      for (const s of [-1, 1]) {
        mk(J.head, geo('ndMEye', () => new THREE.SphereGeometry(0.0205, 12, 9).scale(1.05, 0.8, 0.35)), M.black, s * 0.038, 0.026, 0.1085, 0, s * 0.35).castShadow = false; mk(J.head, geo('ndMIris', () => new THREE.SphereGeometry(0.006, 8, 6)), M.eye, s * 0.038, 0.026, 0.1165).castShadow = false;
        mk(J.head, geo('ndMRouge', () => new THREE.SphereGeometry(0.017, 12, 8).scale(1, 1, 0.22)), M.rouge, s * 0.062, -0.012, 0.0985, 0, s * 0.6).castShadow = false; mk(J.head, geo('ndMBrow', () => new THREE.TorusGeometry(0.022, 0.0026, 5, 12, PI * 0.8)), M.black, s * 0.04, 0.045, 0.1055, -0.25, s * 0.35, 0.3).castShadow = false;
        mk(J.head, BOX(), M.black, s * 0.034, -0.07, 0.096, 0.25, s * 0.3, 0, 0.0028, 0.05, 0.004).castShadow = false; mk(J.head, BOX(), M.black, s * 0.038, -0.004, 0.113, -0.06, s * 0.35, 0, 0.0022, 0.024, 0.003).castShadow = false; // the lines beside the mouth, a painted tear
      }
      mk(J.jaw, geo('ndMLip', () => new THREE.SphereGeometry(0.02, 12, 8).scale(1, 0.32, 0.4)), M.rouge, 0, -0.033, 0.108).castShadow = false;
      for (let r = 0; r < 2; r++) mk(J.chest, geo('ndJabot' + r, () => { const g = new THREE.TorusGeometry(0.085 + r * 0.02, 0.028, 8, 64), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = Math.atan2(p.getY(i), p.getX(i)), k = 0.75 + 0.35 * Math.abs(Math.sin(u * 11 + r)); p.setZ(i, p.getZ(i) * k); } g.rotateX(PI / 2); g.computeVertexNormals(); return g; }), M.lace, 0, 0.09 - r * 0.026, 0.005); // a ruffled collar
      for (const s of [-1, 1]) mk(J.hips, geo('ndPTail' + s, () => new THREE.CylinderGeometry(0.15, 0.3, 0.86, 10, 1, true, s < 0 ? PI + 0.05 : PI - 1.05, 1.0).scale(1, 1, 0.85)), M.coat2, 0, -0.36, -0.01);
      for (const y of [0.12, 0.2, 0.28]) for (const s of [-1, 1]) mk(J.spine, geo('ndBtn', () => new THREE.SphereGeometry(0.0115, 8, 6)), M.gold, s * 0.045, y, 0.099);
      }
      for (const s of ['L', 'R']) { // the crosses he works them with
        const c = new THREE.Group(); c.position.set(0, -0.09, 0.02); c.rotation.set(0, 0, 0); J['hand' + s].add(c); mk(c, BOX(), M.wood, 0, 0, 0, 0, 0, 0, 0.022, 0.022, 0.34); mk(c, BOX(), M.wood, 0, -0.001, 0.05, 0, 0, 0, 0.26, 0.02, 0.022); mk(c, BOX(), M.wood, 0, -0.001, -0.09, 0, 0, 0, 0.18, 0.02, 0.02); J['cross' + s] = c;
        if (s === 'R') { // a little wooden doll dances on one of them
          const d = new THREE.Group(); d.position.set(0, -0.36, 0.03); c.add(d); J.doll = d; mk(d, BALL(), M.mask, 0, 0.075, 0, 0, 0, 0, 0.032, 0.036, 0.032); for (const q of [-1, 1]) mk(d, BALL(), M.black, q * 0.011, 0.079, 0.029, 0, 0, 0, 0.0055).castShadow = false; mk(d, CYL(), M.coat, 0, 0.012, 0, 0, 0, 0, 0.026, 0.085, 0.022);
          d.limbs = [[-0.032, 0.045, 0.3], [0.032, 0.045, -0.3], [-0.014, -0.03, 0], [0.014, -0.03, 0]].map(([x, y, a], i) => { const g = new THREE.Group(); g.position.set(x, y, 0); g.rotation.z = -a; d.add(g); mk(g, CYL(), i < 2 ? M.coat : M.pants, 0, -0.03, 0, 0, 0, 0, 0.0085, 0.06, 0.0085); mk(g, BALL(), i < 2 ? M.mask : M.black, 0, -0.064, 0, 0, 0, 0, 0.0115); return g; });
          for (const [x, z2, y] of [[-0.1, 0.05, 0.04], [0.1, 0.05, 0.04], [0, -0.09, 0.11]]) mk(c, CYL(), M.cord, x * 0.72, -0.17 + y * 0.4, z2 * 0.6 + 0.012, z2 * 0.7, 0, x * 1.1, 0.0012, 0.34 - y, 0.0012).castShadow = false;
        }
      }
      h.jawBase = 0.12;
    },
    init(z) { z.gait = 'none'; z.armsUp = false; z.abT = 3; z.strT = 2; z.act = 1; z.fly = 0; },
    think(z, dt, tg, dx, dz, dist) {
      const g = z.g, st = z.state, to = Math.atan2(dx, dz);
      if (st === 'limp') { // cut down... and pulled up again
        if (z.st > 1.5 && !z.did) { z.did = true; g.zfx(z, 'encore'); } if (z.st > 1.5) { z.hp = Math.min(z.maxHp * 0.6, z.hp + z.maxHp * 0.6 * dt / 1.6); z.hpPct = z.hp / z.maxHp; } if (z.st > 3.2) { z.act = 2; z.speed *= 1.35; z.abT = 1; z.set('chase'); } return true;
      }
      if (st === 'yank') {
        z.face = turn(z.face, to, 1 - Math.exp(-9 * dt)); if (!los(g, z.pos, tg.pos)) { z.set('chase'); return true; }
        if (!z.did && z.st > 0.85) { z.did = true; const f = Math.min(19, 5 + dist * 1.25); g.zfx(z, 'yank', { to: tg.id }); g.hurtTarget(tg.id, Math.round(z.dmg * 0.4), (-dx / (dist || 1)) * f, (-dz / (dist || 1)) * f); }
        if (z.st > 1.3) z.set('chase'); return true;
      }
      const k = z.act > 1 || z.enrageApplied ? 1.6 : 1; if (st === 'chase' || st === 'attack') { z.strT -= dt * k; z.abT -= dt * k; }
      if (st !== 'chase') return false;
      if (z.strT <= 0) { // he takes up more strings: the ones near him move faster, and wrong
        z.strT = 7; const ids = []; for (const o of g.zombies) if (o !== z && !o.boss && !o.ally && o.state !== 'dead' && o.type !== 'hand' && !(o.strung > 0) && ids.length < (z.act > 1 ? 8 : 5) && Math.hypot(o.pos.x - z.pos.x, o.pos.z - z.pos.z) < 16) { o.buff = 9; ids.push(o.id); }
        if (ids.length) g.zfx(z, 'string', { ids }); else if (z.act > 1 || g.wave > 5) g.horde.summon(z, 2, 'walker');
      }
      if (z.abT <= 0 && dist > 2.6 && dist < 17 && los(g, z.pos, tg.pos)) { z.set('yank'); z.did = false; z.yankId = tg.id; z.abT = rand(5, 7.5); g.zfx(z, 'cast', { to: tg.id }); return true; }
      return false;
    },
    hurt(z, dmg, part) {
      if (z.state === 'limp') return 0;
      if (z.act === 1 && z.hp - dmg <= 0) { z.hp = 1; z.did = false; z.set('limp'); z.g.zfx(z, 'cut'); return 0; } // the first time he falls does not count
      return dmg;
    },
    overlay(z, J, dt) {
      const s = z.state, t = z.jawT, r = z.root; z.fly = lerp(z.fly, z.act > 1 || (s === 'limp' && z.st > 1.5) ? 1 : 0, 1 - Math.exp(-3 * dt)); const f = z.fly;
      if (s === 'limp') { // every joint gives way at once; then the strings go tight, one after another
        const d = ease(clamp(z.st / 0.35, 0, 1)) * (1 - ease(clamp((z.st - 1.5) / 1.5, 0, 1)));
        J.hips.position.y = lerp(J.hips.position.y, 0.34, d); J.thL.rotation.x = lerp(J.thL.rotation.x, -1.4, d); J.thR.rotation.x = lerp(J.thR.rotation.x, -0.9, d); J.knL.rotation.x = lerp(J.knL.rotation.x, 2.2, d); J.knR.rotation.x = lerp(J.knR.rotation.x, 2.0, d); J.spine.rotation.x = lerp(J.spine.rotation.x, 1.0, d); J.spine.rotation.z = 0.3 * d; J.head.rotation.x = lerp(J.head.rotation.x, 0.7, d); J.head.rotation.z = -0.5 * d; J.shL.rotation.set(-0.2 * d, 0, 0.2); J.shR.rotation.set(-0.4 * d, 0, -0.1); J.elL.rotation.x = J.elR.rotation.x = -0.1; J.jaw.rotation.x = 0.5 * d + 0.1;
        if (z.st > 1.5) { const j = 1 - d; J.shR.rotation.x = -2.6 * j * clamp((z.st - 1.6) * 4, 0, 1); J.shL.rotation.x = -2.4 * j * clamp((z.st - 2.0) * 4, 0, 1); }
      } else { // walking on strings: arms high, everything dangling a beat late
        const q = z.anim * 0.5; J.shL.rotation.set(-1.25 + Math.sin(q) * 0.3, 0, 0.5 + Math.sin(q * 1.3) * 0.1); J.elL.rotation.x = -0.9 + Math.cos(q) * 0.25; J.shR.rotation.set(-1.25 - Math.sin(q) * 0.3, 0, -0.5 - Math.sin(q * 1.1) * 0.1); J.elR.rotation.x = -0.9 - Math.cos(q) * 0.25;
        J.head.rotation.z = Math.sin(t * 1.9) * 0.28; J.head.rotation.x = 0.05 + Math.sin(t * 2.7) * 0.08; J.spine.rotation.z += Math.sin(q) * 0.08; J.thL.rotation.x -= Math.max(0, -Math.sin(z.anim)) * 0.35; J.thR.rotation.x -= Math.max(0, Math.sin(z.anim)) * 0.35;
        if (s === 'yank') { const k = clamp(z.st / 0.35, 0, 1), y = clamp((z.st - 0.8) / 0.15, 0, 1); J.shL.rotation.set(-1.6 + y * 0.9, 0, -0.1 + y * 0.5); J.shR.rotation.set(-1.6 + y * 0.9, 0, 0.1 - y * 0.5); J.elL.rotation.x = J.elR.rotation.x = -0.1 - y * 1.6 * k; J.spine.rotation.x = 0.25 - y * 0.55; }
        if (s === 'attack') { const k = Math.sin(clamp(z.st / 0.6, 0, 1) * PI); J.shL.rotation.x = -2.6 + k * 1.6; J.shR.rotation.x = -2.6 + k * 1.6; J.elL.rotation.x = J.elR.rotation.x = -0.3; }
      }
      if (f > 0.01 && s !== 'dead') { r.position.y = (0.34 + Math.sin(t * 1.6) * 0.08) * f; if (s !== 'limp') { J.thL.rotation.x = lerp(J.thL.rotation.x, 0.1 + Math.sin(t * 2.1) * 0.12, f); J.thR.rotation.x = lerp(J.thR.rotation.x, 0.05 - Math.sin(t * 1.8) * 0.12, f); J.knL.rotation.x = lerp(J.knL.rotation.x, 0.35, f); J.knR.rotation.x = lerp(J.knR.rotation.x, 0.25, f); J.ftL.rotation.x = J.ftR.rotation.x = 0.8 * f; } } // the second act: his feet do not touch the floor
      for (const n of ['L', 'R']) { const c = J['cross' + n], h = J['hand' + n]; r.updateMatrixWorld(true); h.getWorldQuaternion(_q).invert(); c.quaternion.setFromEuler(_e.set(0.12 * Math.sin(t * 3 + (n === 'L' ? 1 : 0)), z.face, 0.1 * Math.sin(t * 2.3))).premultiply(_q); } // the crosses stay level, whatever his hands do
      if (J.doll) { J.doll.rotation.y = Math.sin(t * 3) * 0.6; J.doll.position.y = -0.36 + Math.abs(Math.sin(t * 6)) * 0.02; J.doll.limbs.forEach((l, i) => { l.rotation.x = Math.sin(t * 7 + i * 2.1) * 0.8; }); }
    },
    update(z, dt) { // his own strings
      if (z.state === 'dead' || z.state === 'rise' || (z.state === 'limp' && z.st < 1.45)) return; const nd = z.g.nd, a = new V3(), J = z.J, top = 6.5;
      for (const n of ['handL', 'handR', 'knL', 'knR', 'head']) { J[n].getWorldPosition(a); if (n === 'head') a.y += 0.2; nd.line(a, new V3(lerp(a.x, z.pos.x, 0.5), top, lerp(a.z, z.pos.z, 0.5)), 0.72, 0.68, 0.62); }
      if (z.state === 'yank' && z.st < 1.05) { const p = nd.who(z.yankId); if (p) { const k = clamp(z.st / 0.3, 0, 1); for (const n of ['handL', 'handR']) { J[n].getWorldPosition(a); for (const y of [1.45, 1.05, 0.7]) { const e = new V3(p.x, y, p.z); nd.line(a, a.clone().lerp(e, k), 1, 0.35, 0.3); } } } }
    },
    fx(z, k, m, near, pan) {
      const g = z.g;
      if (k === 'cast') { z.yankId = m.to; SS.Audio.strings(near, pan); if (m.to === g.myId) g.message('', 'Strings. Break his line of sight.'); return true; }
      if (k === 'yank') { SS.Audio.twang(near, pan); if (m.to === g.myId) { g.shake = Math.max(g.shake, 0.6); g.camFx.kickP -= 0.1; } return true; }
      if (k === 'string') { for (const id of m.ids || []) { const o = g.zmap[id]; if (o) { o.strung = 9; o.buff = Math.max(o.buff, 9); } } SS.Audio.strings(near * 0.7, pan); return true; }
      if (k === 'cut') { z.act = 1; SS.Audio.twang(1, pan); SS.Audio.dummyBreak(near * 0.5, pan); g.message('THE STRINGS ARE CUT', '...for now.', true); return true; }
      if (k === 'encore') { SS.Audio.strings(1, pan); SS.Audio.bossRoar(1, pan); g.shake = Math.max(g.shake, 0.8); g.message('THE SHOW GOES ON', 'Second act. He is faster now.', true); return true; }
      return false;
    },
    kill(z) { SS.Audio.twang(1, z.g.sp(z)); z.root.position.y = 0; for (const o of z.g.zombies) if (o.strung > 0) { o.strung = 0; o.buff = 0; o.stag = 1.6; } return false; }, // and everything he held up sags
  };

  // ====================================================================================================================
  // What they share: one per match (g.nd)
  // ====================================================================================================================
  class NewDead {
    constructor(g) { this.g = g; this.props = []; this.n = 0; this.face = null; this.tomb = null; this.keyWas = false; faceImg(); lidImg(); } // (both pictures now, behind the loading screen)
    // ---------- strings and threads: one object for all of them ----------
    line(a, b, r, gg, bb) {
      if (!this.ls) {
        const G = new THREE.BufferGeometry(), N = 200; G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); this.max = N;
        this.ls = new THREE.LineSegments(G, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false })); this.ls.frustumCulled = false; this.g.scene.add(this.ls);
      }
      if (this.n >= this.max) return; const p = this.ls.geometry.attributes.position.array, c = this.ls.geometry.attributes.color.array, i = this.n++ * 6;
      p[i] = a.x; p[i + 1] = a.y; p[i + 2] = a.z; p[i + 3] = b.x; p[i + 4] = b.y; p[i + 5] = b.z; c[i] = c[i + 3] = r; c[i + 1] = c[i + 4] = gg; c[i + 2] = c[i + 5] = bb;
    }
    who(id) { const g = this.g; if (id === g.myId) return g.player.pos; const r = g.remotes[id]; return r ? r.pos : null; }
    // ---------- things that break ----------
    shard(mat, pos, vel, k = 1) {
      const g = this.g, m = g.fx.gib(geo('ndShard' + (this.sh = ((this.sh || 0) + 1) % 3), () => { const q = new THREE.TetrahedronGeometry(0.05, 0); q.scale(1, 0.35 + Math.random() * 0.4, 0.8); return q; }), mat, pos, vel, 14, rand(4, 8)), b = g.fx.gibs[g.fx.gibs.length - 1];
      m.scale.setScalar(k); if (b && b.m === m) { b.bleed = 0; b.dry = true; b.r = 0.02; }
    }
    breakOff(part, vel, wet) { // a piece flies off (no blood unless it is wet)
      if (!part || !part.visible) return; part.updateWorldMatrix(true, true); const c = part.clone(true), fx = this.g.fx; part.matrixWorld.decompose(c.position, c.quaternion, c.scale);
      c.traverse((o) => { if (o.userData.zb) { o.layers.mask = o.userData.zbMask || 1; delete o.userData.zb; } }); part.visible = false; this.g.scene.add(c);
      fx.gibs.push({ m: c, v: vel, w: new V3(rand(-7, 7), rand(-7, 7), rand(-7, 7)), life: rand(7, 11), bleed: wet ? 0.8 : 0, dry: !wet, r: 0.06 }); if (fx.gibs.length > 60) this.g.scene.remove(fx.gibs.shift().m);
    }
    // ---------- getting up again ----------
    mayRise(z, head, over, by) { // host: was that enough?
      const g = this.g; if (head || over || z.boss || z.gone || z.risen || z.crawler || g.wave < 4 || !['walker', 'runner', 'brute'].includes(z.type) || by === 'blast' || by === 'expire' || (z.wfx && z.wfx.freeze > 0) || z.burnT > 0) return;
      if (Math.random() < Math.min(0.16, 0.06 + g.wave * 0.008)) z.fake = rand(2.4, 5.5);
    }
    raise(z, o = {}) { // host: this body stands up. Everyone sees it
      z.maxHp = Math.max(1, Math.round(z.maxHp * (o.hp || 0.6))); z.hp = z.maxHp; if (this.g.net) this.g.net.send({ t: 'zup', id: z.id, s: o.sewn ? 1 : 0 }); this.stand(z, !!o.sewn);
    }
    stand(z, sewn) {
      if (!z || z.state !== 'dead' || z.gone) return; const g = this.g, J = z.J, S = {};
      z.fake = 0; z.risen = (z.risen || 0) + 1; z.hpPct = 1; z.hit = z.hitWas || z.hit; z.deadT = 0; z.pool = null; z.burnT = 0; z.fl = 0; z.stag = 0; z.starer = false; z.limp = false; for (const k in z.partDmg) z.partDmg[k] = 0;
      if (z.capSt && z.capSt.parent) { z.capSt.parent.remove(z.capSt); z.bleeders = z.bleeders.filter((b) => b !== z.capSt); } z.capSt = null; z.bisected = false; J.head.visible = true; J.spine.visible = true; z.root.visible = true;
      for (const n in J) if (J[n] && J[n].isGroup && J[n].quaternion) S[n] = [J[n].quaternion.clone(), J[n].position.y]; S.root = [z.root.quaternion.clone(), z.root.position.y]; z.from = S; z.set('getup');
      if (sewn) { const M = stitchMats(); if (!z.sewn) { z.sewn = true; mk(J.neck, xGeo(7, 0.0165, 0.03), M.thread, 0, 0.075, 0.056).castShadow = false; mk(J.spine, xGeo(9, 0.02, 0.05), M.thread, 0, 0.26, 0.106, 0, 0, 1.2).castShadow = false; mk(J.head, xGeo(5, 0.018, 0.028), M.thread, 0, 0.07, 0.097, -0.5, 0, 0.3).castShadow = false; } z.speed *= 1.15; }
      const near = clamp(1.2 - z.dist / 20, 0.08, 1); SS.Audio.getUp(near, g.sp(z)); if (!sewn && z.dist < 14 && !g.isOut()) { if (!g.seenTypes.undead) { g.seenTypes.undead = 1; g.message('NOT DEAD YET', 'Some get up again. Take the head off to be sure.'); } }
    }
    poseUp(z, J, dt) { // from however it lay to standing: jerked upright, chest first
      const F = z.from; if (!F) return; const k0 = clamp(z.st / 1.25, 0, 1), k = clamp(ease(k0) + Math.sin(k0 * 34) * 0.018 * (1 - k0), 0, 1), late = ease(clamp((k0 - 0.35) / 0.65, 0, 1)), r = z.root;
      for (const n in F) { if (n === 'root') continue; const j = J[n]; if (!j) continue; const kk = n === 'head' || n === 'neck' ? late : n[0] === 's' && n !== 'spine' ? late : k; _q.copy(j.quaternion); j.quaternion.copy(F[n][0]).slerp(_q, kk); if (n === 'hips') j.position.y = lerp(F[n][1], j.position.y, k); }
      _q.copy(r.quaternion); r.quaternion.copy(F.root[0]).slerp(_q, k); r.position.y = lerp(F.root[1], 0, k);
      J.head.rotation.x += Math.sin(k0 * PI) * 0.7; // the head comes last, hanging back
    }
    // ---------- a hand on your face ----------
    grab(z, id) { // host: it has you
      const g = this.g; if (g.net) g.net.send({ t: 'zgone', id: z.id }); this.vanish(z); if (id === 'npc') g.hurtTarget(id, 24); else if (id === g.myId) this.onFace(); else if (g.net) g.net.sendTo(id, { t: 'grab' });
    }
    vanish(z) { if (!z || z.state === 'dead') return; z.set('dead'); z.hit = []; z.root.visible = false; z.gone = true; }
    onFace() {
      const g = this.g; if (g.isOut() || g.over || (g.specials && g.specials.inv > 0)) return;
      if (this.face) { this.face.t = Math.max(this.face.t, 2); this.face.n = Math.min(3, this.face.n + 1); return; }
      const el = document.createElement('div'); el.id = 'faceHand'; el.innerHTML = `<div class="fhImg" style="background-image:url(${faceImg()})"></div><b>${SS.Touch && SS.Touch.enabled ? 'KNIFE' : 'V'} — KNIFE IT OFF</b>`; $('hud').appendChild(el);
      this.face = { el, t: 2.8, tick: 0.5, n: 1, arm: g.player.knifeT }; SS.Audio.handGrab(1, 0); SS.Audio.scream && SS.Audio.hurt(g.isGirl()); g.shake = Math.max(g.shake, 0.6); if (g.talk) g.talk.ev('face');
    }
    offFace(cut) {
      const f = this.face, g = this.g; if (!f) return; this.face = null; f.el.classList.add('off'); setTimeout(() => f.el.remove(), 260);
      if (cut) { const p = g.player, c = new V3(p.pos.x - Math.sin(p.yaw) * 0.5, 1.5, p.pos.z - Math.cos(p.yaw) * 0.5); g.fx.bleed(c, UP, 16, 2.4); g.fx.chunks(c, 3, 2.5); SS.Audio.splat(0.5, c); g.screenBlood(1); g.kills++; g.addPoints(60, 'GET OFF ME'); } else SS.Audio.handHop(0.6, 0);
    }
    // ---------- buried alive ----------
    bury(id) { const g = this.g; if (id === 'npc') g.hurtTarget(id, 60); else if (id === g.myId) this.inTomb(); else if (g.net) g.net.sendTo(id, { t: 'bury' }); }
    inTomb() {
      const g = this.g, touch = SS.Touch && SS.Touch.enabled; if (g.isOut() || g.over || this.tomb || (g.specials && g.specials.inv > 0)) return;
      const el = document.createElement('div'); el.id = 'buried'; el.innerHTML = `<div class="lid" style="background-image:url(${lidImg()})"></div><div class="slit"></div><div class="bmsg"><b>BURIED ALIVE</b><span>${touch ? 'TAP TO BREAK OUT' : 'MASH SPACE TO BREAK OUT'}</span><i><u></u></i></div>`; $('hud').appendChild(el);
      this.tomb = { el, bar: el.querySelector('u'), t: 0, k: 0, tick: 1, beat: 0.2 }; el.addEventListener('pointerdown', () => this.kick()); g.held = true; g.firing = false; g.adsHeld = false; g.player.knock.set(0, 0, 0); SS.Audio.coffinShut(1, 0); g.shake = Math.max(g.shake, 0.9);
    }
    kick() { const T = this.tomb, g = this.g; if (!T || T.t < 0.35) return; T.k += 1 / 9; g.shake = Math.max(g.shake, 0.35); SS.Audio.coffinKnock(1, 0); const L = T.el.firstChild; L.style.transform = `translate(${rand(-7, 7)}px,${rand(-7, 7)}px) scale(${1.02 + T.k * 0.03})`; T.bar.style.width = Math.min(100, T.k * 100) + '%'; T.el.style.setProperty('--slit', (0.12 + T.k * 0.88).toFixed(2)); if (T.k >= 0.99) this.unbury(true); }
    unbury(broke) { const T = this.tomb, g = this.g; if (!T) return; this.tomb = null; g.held = false; T.el.classList.add('open'); setTimeout(() => T.el.remove(), 420); if (broke) { SS.Audio.coffinBreak(1, 0); const p = g.player, m = coffinMats().wood; for (let i = 0; i < 14; i++) this.shard(m, new V3(p.pos.x - Math.sin(p.yaw) * 0.7, 1.4, p.pos.z - Math.cos(p.yaw) * 0.7), new V3(-Math.sin(p.yaw) * rand(1, 4) + rand(-1, 1), rand(1, 3), -Math.cos(p.yaw) * rand(1, 4) + rand(-1, 1)), rand(1, 2.4)); if (g.isHost) for (const z of g.zombies) if (!z.boss && z.state !== 'dead' && Math.hypot(z.pos.x - p.pos.x, z.pos.z - p.pos.z) < 2.6) { z.stag = 1.2; z.kb.set((z.pos.x - p.pos.x) * 4, 0, (z.pos.z - p.pos.z) * 4); } } }
    // ---------- the coffin he sets down ----------
    plant(x, z, ry, sc) {
      const g = this.g, c = coffin(true), G = glow(g), S = sc * 0.98; c.scale.setScalar(S); c.position.set(x, 0.72 * S + 2.2, z); c.rotation.y = ry; g.scene.add(c); let t = 0, hit = false, open = false; c.fog.visible = false;
      this.props.push({ o: c, update: (dt) => {
        t += dt; const base = 0.72 * S; if (t < 0.9) c.position.y = base + 1.6 * (1 - ease(clamp((t - 0.55) / 0.3, 0, 1))) * (t < 0.55 ? 1 : 1); c.visible = t > 0.4;
        const near = clamp(1.25 - Math.hypot(x - g.player.pos.x, z - g.player.pos.z) / 24, 0.05, 1), at = { x, y: 1, z };
        if (!hit && t >= 0.85) { hit = true; c.position.y = base; SS.Audio.coffinDrop(near, at); g.fx.dirtBurst(new V3(x, 0.05, z), 40); if (near > 0.6) g.shake = Math.max(g.shake, 0.7); }
        if (!open && t >= 1.0) { open = true; c.fog.visible = true; SS.Audio.coffinCreak(near, at); }
        if (open) { c.lid.rotation.y = -2.1 * ease(clamp((t - 1.0) / 0.5, 0, 1)) * (1 - ease(clamp((t - 2.9) / 0.3, 0, 1))); c.fog.material.opacity = 0.45 + Math.sin(t * 9) * 0.12; if (G && Math.random() < 0.7) G.emit(new V3(x + rand(-0.2, 0.2) * S, rand(0.1, 1.2) * S, z + rand(-0.2, 0.2) * S).addScaledVector(new V3(Math.sin(ry), 0, Math.cos(ry)), 0.2), new V3(Math.sin(ry) * rand(0.4, 1.4) + rand(-0.3, 0.3), rand(0, 0.5), Math.cos(ry) * rand(0.4, 1.4) + rand(-0.3, 0.3)), rand(0.5, 1), rand(0.12, 0.3), 0x3aff90, { drag: 1 }); }
        if (t > 3.2) { c.fog.visible = false; c.position.y = base - ease(clamp((t - 3.2) / 0.5, 0, 1)) * 2.4 * S; if (t < 3.5 && Math.random() < 0.5) g.fx.dirtBurst(new V3(x, 0.05, z), 4); }
        return t < 3.8;
      } });
    }
    // ---------- every frame ----------
    update(dt) {
      const g = this.g, p = g.player;
      for (const z of g.zombies) {
        if (g.isHost && z.fake > 0 && z.state === 'dead') { z.fake -= dt; z.deadT = Math.min(z.deadT, 7); if (z.fake <= 0) this.raise(z); }
        if (z.wardT > 0) z.wardT -= dt;
        if (z.strung > 0 && z.state !== 'dead') { z.strung -= dt; const J = z.J; for (const n of ['handL', 'handR', 'head']) { J[n].getWorldPosition(_a); this.line(_a, { x: _a.x, y: 6.5, z: _a.z }, 0.62, 0.58, 0.54); } }
      }
      if (this.props.length) this.props = this.props.filter((q) => { if (q.update(dt) === false) { g.scene.remove(q.o); return false; } return true; });
      const f = this.face;
      if (f) { f.t -= dt; f.tick -= dt; if (f.tick <= 0) { f.tick = 0.55; g.hurtPlayer(3 * f.n); } if (p.knifeT > 0 && !(f.arm > 0)) this.offFace(true); else if (f.t <= 0 || g.isOut() || g.over) this.offFace(false); f.arm = Math.max(0, (f.arm || 0) - dt); }
      const T = this.tomb;
      if (T) {
        T.t += dt; T.tick -= dt; T.beat -= dt; const k = g.keys, down = !!(k.Space || k.KeyE || k.KeyF || k.KeyV || k.KeyW || g.firing || p.knifeT > 0.3); if (down && !this.keyWas) this.kick(); this.keyWas = down; g.jumpBuf = 0;
        if (T.beat <= 0) { T.beat = 0.62; SS.Audio.heartbeat(0.8); } if (T.tick <= 0) { T.tick = 0.7; const inv = g.held; g.held = false; g.hurtPlayer(5); g.held = inv && !!this.tomb; }
        if (this.tomb && (T.t > 7 || g.isOut() || g.over)) this.unbury(T.t > 7);
      }
      if (this.ls) { const G = this.ls.geometry; G.setDrawRange(0, this.n * 2); this.ls.visible = this.n > 0; if (this.n) { G.attributes.position.needsUpdate = true; G.attributes.color.needsUpdate = true; } this.n = 0; }
    }
    onNet(m) {
      const g = this.g, z = g.zmap[m.id];
      if (m.t === 'zup') { if (z) this.stand(z, !!m.s); } else if (m.t === 'zgone') this.vanish(z); else if (m.t === 'grab') this.onFace(); else if (m.t === 'bury') this.inTomb();
    }
    dispose() { if (this.face) this.face.el.remove(); if (this.tomb) this.tomb.el.remove(); this.face = this.tomb = null; }
  }
  SS.NewDead = NewDead;
  // a palm pressed over your eyes, seen from much too close
  let FI = null, LI = null;
  function faceImg() { // the same hand your own arms end in, dead for a while: photographed once from much too close
    if (FI) return FI; const W = 900, H = 660;
    try {
      SS.HAND_POSES.splay = SS.HAND_POSES.splay || { f: [[0.12, 0.42, 0.3], [0.06, 0.4, 0.28], [0.1, 0.42, 0.3], [0.16, 0.46, 0.34]], th: [[0.3, -0.45, 0.84], [0.42, -0.6, 0.68], [0.5, -0.7, 0.5]], spread: 2.7 };
      const r = new THREE.WebGLRenderer({ alpha: true, antialias: true }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, W / H, 0.01, 5); r.setSize(W, H, false);
      const m = new THREE.Mesh(SS.Hands.hand(-1, 'splay', { skin: 0x7c7468 }), SS.Hands.skinMat(0xffffff)), g = new THREE.Group(); g.add(m); m.position.set(0, 0.085, 0); g.rotation.set(PI, 0, 0.0); g.rotation.x = PI - 0.16; sc.add(g);
      const Z = SS.zombieMats(); for (const [y, z, k] of [[-0.05, 0.004, 0.011], [-0.072, -0.016, 0.006], [-0.034, 0.02, 0.005]]) { const w = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), Z.meat); w.position.set(0.0125, y, z); w.scale.set(0.003, k * 1.5, k); m.add(w); }
      sc.add(new THREE.HemisphereLight(0x8a93a8, 0x1a0c08, 0.32)); const k = new THREE.DirectionalLight(0xffe4c4, 1.0); k.position.set(0.9, 1.4, 1.5); sc.add(k); const q = new THREE.DirectionalLight(0xc01a1a, 0.7); q.position.set(0.1, -1, -1.4); sc.add(q);
      cam.position.set(0.225, 0.006, 0); cam.lookAt(0, 0.002, 0); r.render(sc, cam);
      FI = SS.canvas(W, H, (x) => {
        x.drawImage(r.domElement, 0, 0, W, H); x.globalCompositeOperation = 'source-atop';
        for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${rand(60, 120) | 0},2,4,${rand(0.12, 0.6)})`; x.beginPath(); x.ellipse(rand(0, W), rand(0, H), rand(1, 9), rand(1, 5), rand(0, 3), 0, 7); x.fill(); }
        x.lineCap = 'round'; for (let i = 0; i < 7; i++) { let u = rand(W * 0.32, W * 0.66), v = rand(H * 0.42, H * 0.62), w = rand(3, 7); const n = 6 + (rand(0, 12) | 0); for (let q = 0; q < n; q++) { x.strokeStyle = `rgba(${84 - q * 2},2,6,0.75)`; x.lineWidth = w; x.beginPath(); x.moveTo(u, v); u += rand(-3, 3); v += rand(9, 16); x.lineTo(u, v); x.stroke(); w = Math.max(1.6, w * 0.93); } }
        const v = x.createRadialGradient(W / 2, H * 0.5, H * 0.12, W / 2, H * 0.5, H * 0.85); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.62)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
      }).toDataURL();
      r.dispose(); r.forceContextLoss && r.forceContextLoss();
    } catch (e) { FI = ''; }
    return FI;
  }
  const lidImg = () => LI || (LI = SS.canvas(960, 540, (x, w, h) => { // the inside of the lid
    x.fillStyle = '#150b06'; x.fillRect(0, 0, w, h);
    for (let p = 0; p < 6; p++) { const y = p * 90; x.fillStyle = ['#20120a', '#1b0f08', '#24150c', '#1a0e07', '#21130a', '#1d1009'][p]; x.fillRect(0, y + 2, w, 86); for (let i = 0; i < 46; i++) { x.strokeStyle = `rgba(${rand(4, 50) | 0},${rand(2, 26) | 0},8,${rand(0.2, 0.55)})`; x.lineWidth = rand(0.6, 2.4); const u = y + rand(4, 86); x.beginPath(); x.moveTo(0, u); x.bezierCurveTo(w * 0.3, u + rand(-9, 9), w * 0.7, u + rand(-9, 9), w, u + rand(-4, 4)); x.stroke(); } }
    for (let i = 0; i < 9; i++) { const a = rand(240, 720), b = rand(120, 420); x.strokeStyle = 'rgba(150,120,90,0.4)'; x.lineWidth = 2; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(a + k * 11, b); x.lineTo(a + k * 11 + rand(-16, 16), b + rand(50, 120)); x.stroke(); } } // someone was in here before you
    const g = x.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.6); g.addColorStop(0, 'rgba(0,0,0,0.1)'); g.addColorStop(1, 'rgba(0,0,0,0.96)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  }).toDataURL('image/jpeg', 0.8));

  // ====================================================================================================================
  // Sounds
  // ====================================================================================================================
  Object.assign(SS.Audio, {
    dummyClack(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.25); this.clack(0, 0.5 * v, o, rand(1100, 1700)); this.burst(0.012, 0.05, 0.25 * v, o, { color: 'pink', type: 'bandpass', f0: rand(500, 800), q: 5, atk: 0.001 }); },
    dummyStep(v, pos) { // hard feet dragged over the floor, joints knocking
      if (!this.ctx) return; const o = this.bus(pos, 0.3); this.burst(0, rand(0.12, 0.2), 0.16 * v, o, { color: 'pink', type: 'bandpass', f0: rand(700, 1000), f1: rand(1300, 1900), q: 3.5, atk: 0.03 }); this.clack(rand(0.1, 0.17), 0.36 * v, o, rand(900, 1500)); if (Math.random() < 0.3) this.creak(0.02, 0.1 * v, o);
    },
    dummyBreak(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.35); this.burst(0, 0.16, 0.7 * v, o, { type: 'bandpass', f0: 2600, f1: 900, q: 0.7, atk: 0.0008 }); for (let i = 0; i < 9; i++) this.clack(rand(0, 0.5) * (i / 9 + 0.2), rand(0.15, 0.45) * v, o, rand(800, 2600)); for (let i = 0; i < 4; i++) this.clink(rand(0.1, 0.6), 0.07 * v, o, rand(1500, 2800), 0.05, [1, 1.7, 2.9]); this.thump(0.03, 0.35 * v, o, 140); },
    handTaps(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.15); for (let i = 0; i < 4; i++) this.burst(i * rand(0.028, 0.045), 0.012, rand(0.08, 0.16) * v, o, { type: 'bandpass', f0: rand(1800, 3400), q: 2.5, atk: 0.0004 }); },
    handHop(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.2); this.whoosh(0, 0.22, 0.12 * v, o, 500, 2200, 1.4); this.burst(0, 0.05, 0.2 * v, o, { color: 'pink', type: 'bandpass', f0: 700, q: 2 }); },
    handGrab(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.1); this.thump(0, 0.8 * v, o, 150); this.burst(0, 0.12, 0.6 * v, o, { color: 'pink', type: 'bandpass', f0: 900, f1: 300, q: 1.2, atk: 0.001 }); for (let i = 0; i < 4; i++) this.bubble(rand(200, 500), 0.05 + i * 0.05, 0.1 * v, o); },
    sewPull(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.25); this.burst(0, 0.02, 0.2 * v, o, { type: 'highpass', f0: 4200, q: 0.7, atk: 0.0004 }); this.burst(0.05, 0.3, 0.13 * v, o, { color: 'pink', type: 'bandpass', f0: 700, f1: 3400, q: 6, atk: 0.06 }); this.clink(0, 0.05 * v, o, 5200, 0.12, [1, 2.7]); },
    getUp(v, pos) { // the breath goes back in, and the bones find their places
      if (!this.ctx) return; const o = this.bus(pos, 0.4); for (let i = 0; i < 4; i++) this.boneCrack && this.boneCrack(rand(0.15, 0.35) * v, pos); if (this.zOn && !this.zOn()) return;
      this.burst(0, 0.85, 0.22 * v, o, { color: 'pink', type: 'bandpass', f0: 500, f1: 1900, q: 1.6, atk: 0.75 }); this.vox(0.1, 0.8, 0.13 * v, o, { f0: 70, f1: 210, form: [[320, 900, 2300], [640, 1500, 2600]], breath: 1.6, rough: 0.8, atk: 0.55, rel: 0.12, bright: 2600, drive: 5 });
    },
    ward(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.5); this.clink(0, 0.16 * v, o, rand(1500, 1900), 0.35, [1, 2.01, 3.02, 4.2]); this.burst(0, 0.05, 0.1 * v, o, { type: 'highpass', f0: 5000, q: 0.6 }); },
    snuff(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.4); this.burst(0, 0.5, 0.2 * v, o, { type: 'highpass', f0: 3800, f1: 1600, q: 0.6, atk: 0.01 }); this.whoosh(0, 0.45, 0.16 * v, o, 900, 200, 0.9); },
    dig(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.1); this.burst(0, 0.36, 0.4 * v, o, { color: 'brown', type: 'lowpass', f0: 260, f1: 140, q: 0.8, atk: 0.08 }); for (let i = 0; i < 3; i++) this.burst(rand(0, 0.3), 0.04, 0.12 * v, o, { color: 'pink', type: 'bandpass', f0: rand(300, 900), q: 1.5 }); },
    rumble(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.1); this.sub(0, 48, 34, 0.75, 0.6 * v, o, { atk: 0.15, drive: 4 }); this.burst(0, 0.7, 0.55 * v, o, { color: 'brown', type: 'lowpass', f0: 160, f1: 420, q: 0.9, atk: 0.5 }); },
    erupt(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.3); this.sub(0, 110, 36, 0.4, 0.9 * v, o, { drive: 5 }); this.burst(0, 0.5, 0.8 * v, o, { color: 'brown', type: 'lowpass', f0: 1800, f1: 200, q: 0.7, atk: 0.003 }); for (let i = 0; i < 8; i++) this.burst(0.15 + rand(0, 0.7), 0.05, rand(0.06, 0.2) * v, o, { color: 'pink', type: 'bandpass', f0: rand(400, 1500), q: 1.2 }); if (!this.zOn || this.zOn()) this.vox(0.04, 0.6, 0.18 * v, o, { f0: 190, f1: 120, form: [[700, 1300, 2600], [450, 1000, 2300]], rough: 1, breath: 0.6, drive: 8, bright: 3200 }); },
    chains(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.3); for (let i = 0; i < 12; i++) this.clink(i * rand(0.03, 0.055), rand(0.06, 0.13) * v, o, rand(900, 2300), 0.08, [1, 2.4, 4.1]); },
    deathBell(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.9); this.clink(0, 0.9 * v, o, 196, 2.6, [1, 2.0, 2.4, 3.0, 4.2]); this.sub(0, 98, 97, 1.6, 0.3 * v, o); },
    coffinKnock(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.2); this.thump(0, 0.8 * v, o, rand(95, 125)); this.burst(0, 0.05, 0.45 * v, o, { color: 'pink', type: 'bandpass', f0: rand(380, 560), q: 2.4, atk: 0.001 }); },
    coffinDrop(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.4); this.sub(0, 90, 34, 0.4, 1.0 * v, o, { drive: 5 }); this.burst(0, 0.2, 0.7 * v, o, { color: 'pink', type: 'lowpass', f0: 1200, f1: 240, q: 0.8, atk: 0.001 }); this.clack(0.04, 0.6 * v, o, 700); for (let i = 0; i < 5; i++) this.clink(0.03 + i * 0.05, 0.12 * v, o, rand(1100, 2200), 0.08); },
    coffinCreak(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.4); this.creak(0, 0.5 * v, o); this.creak(0.28, 0.4 * v, o); this.burst(0.1, 1.4, 0.12 * v, o, { color: 'pink', type: 'bandpass', f0: 300, f1: 700, q: 1.2, atk: 0.4 }); },
    coffinShut(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.1); this.sub(0, 80, 30, 0.6, 1.1 * v, o, { drive: 6 }); this.burst(0, 0.22, 0.9 * v, o, { color: 'pink', type: 'lowpass', f0: 900, f1: 150, q: 0.8, atk: 0.001 }); for (let i = 0; i < 3; i++) this.thump(0.45 + i * 0.22, 0.5 * v, o, 90); for (let i = 0; i < 6; i++) this.burst(0.7 + i * 0.16, 0.12, 0.2 * v, o, { color: 'brown', type: 'lowpass', f0: 700, f1: 300, q: 0.7 }); }, // the lid, the nails, the first of the earth
    coffinBreak(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.3); this.burst(0, 0.3, 1.0 * v, o, { type: 'bandpass', f0: 1600, f1: 400, q: 0.6, atk: 0.001 }); for (let i = 0; i < 8; i++) { this.clack(rand(0, 0.35), rand(0.2, 0.5) * v, o, rand(500, 1500)); } this.sub(0, 120, 40, 0.3, 0.7 * v, o); this.breathe && this.breathe(0.7, 0); },
    strings(v, pos) { // gut strings drawn tight, one after another
      if (!this.ctx) return; const o = this.bus(pos, 0.7), c = this.ctx, t0 = c.currentTime; [311, 415, 587, 784].forEach((f, i) => { const s = c.createOscillator(), g = c.createGain(), bp = c.createBiquadFilter(), t = t0 + i * 0.09; s.type = 'sawtooth'; s.frequency.setValueAtTime(f * 0.7, t); s.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.75); bp.type = 'bandpass'; bp.frequency.value = f * 2.2; bp.Q.value = 3; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07 * v, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85); s.connect(bp); bp.connect(g); g.connect(o); s.start(t); s.stop(t + 0.9); });
      this.creak(0.1, 0.2 * v, o);
    },
    twang(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.6); this.clink(0, 0.35 * v, o, 392, 0.7, [1, 1.99, 3.02, 4.1, 5.3]); this.clink(0.03, 0.25 * v, o, 277, 0.8, [1, 2.02, 2.98, 4.05]); this.burst(0, 0.05, 0.3 * v, o, { type: 'highpass', f0: 2500, q: 0.7, atk: 0.0005 }); this.whoosh(0, 0.3, 0.2 * v, o, 500, 1800, 1.2); },
  });
})(window.SS);
