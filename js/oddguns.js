// DEAD HOURS — the odd guns: six things nobody should be able to shoot with. Every map's Mystery Box can give them.
//   The Jackpot        a slot machine with a barrel: what the three reels stop on is what comes out next
//   Say Cheese         an instant camera: whoever is in the picture stands still, and when the picture is done they die
//   Dead Beat          a record player: shoot on the beat and every hit makes the next one harder and the song bigger
//   The Claw           the claw machine from the arcade: it comes down on them, lifts them up, lets go, and pays out a prize
//   Dear John          a typewriter: every bullet types one letter of a letter; the end of a line sweeps the room
//   Catch of the Day   a fishing rod: hook one, reel it in through all the others, weigh it
// They fire through js/wonder.js (SS.ODD.kinds[kind] = { fire, remote, tick }); their models are SS.ODD.guns[type].
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2, UP = new V3(0, 1, 0), rand = SS.rand;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = (v) => Math.round(v * 100) / 100, pick = (a) => a[Math.floor(Math.random() * a.length)];
  const arr = (v) => [r2(v.x), r2(v.y), r2(v.z)], vec = (a) => new V3(a[0], a[1], a[2]);
  const rndDir = () => new V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), ease = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const KIND = SS.WKIND, kinds = {}, guns = {}, ODD = (SS.ODD = { kinds, guns });
  Object.assign(SS.WCOLORS, { slot: 0xffc83c, photo: 0xffffff, vinyl: 0xff2a4a, claw: 0xff4aa0, type: 0xf0e6d0, hook: 0x9ad8ff });

  // ======================= small tools =======================
  const later = (W, t, fn) => W.fx.push({ update: (dt) => { t -= dt; if (t <= 0) { fn(); return false; } } });
  const run = (W, dur, upd, end) => { let t = 0; W.fx.push({ update: (dt) => { t += dt; if (t >= dur || upd(t, dt) === false) { if (end) end(); return false; } } }); };
  const boom = (W, name, p, k = 1) => SS.Audio.wBoom(name, W.vol(p) * k, { x: p.x, y: p.y === undefined ? 1 : p.y, z: p.z });
  const part = (z, name) => { const v = new V3(); (z.J && z.J[name] ? z.J[name] : z.root).getWorldPosition(v); return v; };
  const flat = (v) => { const f = new V3(v.x, 0, v.z); return f.lengthSq() < 1e-5 ? new V3(0, 0, 1) : f.normalize(); };
  const byId = (W, ids) => (ids || []).map((i) => W.g.zmap ? W.g.zmap[i] : W.g.zombies.find((z) => z.id === i)).filter(Boolean);
  const find = (W, id) => (W.g.zmap && W.g.zmap[id]) || W.g.zombies.find((z) => z.id === id);
  const push = (W, z, x, y) => { const s = W.g.specials; if (s && s.push) s.push(z, x, y); };
  const owner = (W, by) => { const g = W.g; if (by === undefined || by === g.myId) return g.player.pos; const r = g.remotes[by]; return r ? r.pos : null; };
  // what one bullet runs into: a zombie, or a wall
  function ray(W, o, d, range) {
    const g = W.g, wall = g.rayWall(o, d, range), hb = []; for (const z of W.alive()) hb.push(...z.hit);
    g.rc.set(o, d); g.rc.far = wall.dist; const it = g.rc.intersectObjects(hb, false).find((i) => i.object.zref && i.distance > 0.3);
    return it ? { z: it.object.zref, part: it.object.part, point: it.point, dist: it.distance, wall } : { point: wall.point, dist: wall.dist, wall };
  }
  // the dead in front of you: within R, inside a cone (dot), with nothing in the way; the nearest first
  function cone(W, o, f, R, dot) {
    const L = []; for (const z of W.alive()) { const dx = z.pos.x - o.x, dz = z.pos.z - o.z, d = Math.hypot(dx, dz); if (d > R + 0.3) continue; if (d > 0.7 && (dx * f.x + dz * f.z) / d < dot) continue; if (!W.g.clearLine(o.x, o.z, z.pos.x, z.pos.z)) continue; L.push({ z, d }); }
    return L.sort((a, b) => a.d - b.d);
  }
  const once = {}, lazy = (k, f) => once[k] || (once[k] = f());
  const std = (c, r = 0.5, m = 0, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o || {})), solid = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false });
  const addM = (c, o = 0.5, x) => new THREE.MeshBasicMaterial(Object.assign({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }, x || {}));
  const ctex = (w, h, f) => { const t = new THREE.CanvasTexture(SS.canvas(w, h, f)); t.anisotropy = 4; return t; };
  const env = () => (SS.meleeMats ? SS.meleeMats().edge.envMap : null), shiny = (c, r, m, k) => std(c, r, m, { envMap: env(), envMapIntensity: k }); // (metal and lacquer with something to reflect)
  const M = () => lazy('mats', () => ({
    red: shiny(0x8e1016, 0.2, 0.25, 0.5), redD: std(0x4c080c, 0.35, 0.2), black: shiny(0x121214, 0.28, 0.3, 0.45), blackM: std(0x18181a, 0.75, 0.1), gold: shiny(0xe0ac48, 0.22, 0.95, 0.9), goldD: shiny(0x94692a, 0.38, 0.85, 0.7), chrome: shiny(0xd4dae0, 0.12, 0.95, 0.95), steel: shiny(0x767c84, 0.34, 0.85, 0.7),
    cream: std(0xd8ccae, 0.5, 0.02), leather: std(0x241a16, 0.85, 0), leatherR: std(0x6a1218, 0.7, 0), rubber: std(0x101010, 0.95, 0), walnut: std(0x4a2a18, 0.5, 0.02), cork: std(0xb08a58, 0.92, 0), bone: std(0xd8ccb0, 0.7, 0), glass: new THREE.MeshStandardMaterial({ color: 0xcfe4ea, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.4, depthWrite: false }),
    lens: std(0x101a30, 0.05, 0.6, { emissive: 0x18264a, emissiveIntensity: 0.6 }), white: std(0xf0ece2, 0.5, 0), on: solid(0xffd070), onR: solid(0xff3a24), off: std(0x3a1a10, 0.5, 0.1), pink: std(0xc02868, 0.3, 0.1), line: solid(0xd8e4ea),
  }));

  // ---- gold coins: one instanced mesh, thrown, bouncing and spinning ----
  class Coins {
    constructor(scene) {
      const n = (this.max = SS.mobile ? 70 : 160); this.q = []; this.o = new THREE.Object3D();
      this.m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.007, 12), lazy('coin', () => std(0xf0b83a, 0.25, 0.9, { emissive: 0x5a3800, emissiveIntensity: 0.7 })), n);
      this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.m.frustumCulled = false; this.m.count = 0; this.m.visible = false; this.m.userData.noCollide = this.m.userData.noFuse = true; scene.add(this.m);
    }
    add(p, v, life = 2.2) { if (this.q.length >= this.max) this.q.shift(); this.q.push({ p: p.clone(), v, t: life, a: rand(0, 6), b: rand(0, 6), s: rand(8, 22), k: rand(0.85, 1.3) }); }
    burst(p, n, f, up = 2.5) { for (let i = 0; i < n; i++) { const v = rndDir().multiplyScalar(rand(0.3, 1) * f); v.y = Math.abs(v.y) * 0.5 + rand(0.4, 1) * up; this.add(p, v, rand(1.4, 2.6)); } }
    update(dt) {
      if (!this.q.length) { if (this.m.visible) { this.m.visible = false; this.m.count = 0; } return; }
      this.q = this.q.filter((c) => (c.t -= dt) > 0); this.m.visible = true; let i = 0; const o = this.o;
      for (const c of this.q) {
        c.v.y -= 11 * dt; c.p.addScaledVector(c.v, dt); if (c.p.y < 0.015) { c.p.y = 0.015; if (c.v.y < -1) { c.v.y *= -0.42; c.s *= 0.7; } else { c.v.y = 0; c.s = 0; c.a = 0; } c.v.x *= 0.6; c.v.z *= 0.6; }
        c.a += c.s * dt; o.position.copy(c.p); o.rotation.set(c.a, c.b, 0); o.scale.setScalar(c.k * Math.min(1, c.t * 4)); o.updateMatrix(); this.m.setMatrixAt(i++, o.matrix);
      }
      this.m.count = i; this.m.instanceMatrix.needsUpdate = true;
    }
  }
  const coins = (W) => W.coins || (W.coins = new Coins(W.g.scene));

  // ---- a word beside the crosshair, for a moment ----
  let tagT = 0;
  ODD.say = (big, small, col) => {
    const el = document.getElementById('oddTag'); if (!el) return; el.children[0].textContent = big; el.children[1].textContent = small || ''; el.style.setProperty('--c', col || '#e8dcc8');
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(tagT); tagT = setTimeout(() => el.classList.remove('on'), 1500);
  };
  const say = ODD.say, best = (k, v, dp = 1) => { const D = SS.Save && SS.Save.data; if (!D) return false; const B = D.odd || (D.odd = {}); if (!(v > (B[k] || 0))) return false; const first = !B[k]; B[k] = Math.round(v * 10 ** dp) / 10 ** dp; if (SS.Save.save) SS.Save.save(); return !first; };
  ODD.best = best;

  // ---- the state of the odd gun in your hands (it stays with the gun) ----
  const state = (w) => { if (!w.odd || w.odd.k !== w.type) { const f = kinds[SS.WEAPONS[w.type].wonder]; w.odd = Object.assign({ k: w.type, t: 0, shot: 9 }, f.init ? f.init() : {}); } return w.odd; };

  // ======================= building the models =======================
  // everything on a gun that never moves becomes one mesh per material (parts marked live, and each hinged group, stay their own)
  const merge = (L) => { // [[geometry, matrix], ...] → one indexed geometry with positions, normals and uvs
    let nv = 0, ni = 0; for (const [q] of L) { nv += q.attributes.position.count; ni += q.index ? q.index.count : q.attributes.position.count; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), v = new V3(), nm = new THREE.Matrix3(); let a = 0, b = 0;
    for (const [q, m] of L) { const p = q.attributes.position, n = q.attributes.normal, u = q.attributes.uv; nm.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, (a + i) * 3); if (n) v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, (a + i) * 3); if (u) { U[(a + i) * 2] = u.getX(i); U[(a + i) * 2 + 1] = u.getY(i); } } if (q.index) for (let i = 0; i < q.index.count; i++) I[b++] = q.index.getX(i) + a; else for (let i = 0; i < p.count; i++) I[b++] = i + a; a += p.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
  };
  const bake = (root, name) => {
    let gi = 0; const go = (o) => { const id = gi++, sets = new Map(); for (const c of [...o.children]) { if (c.isMesh) { if (c.userData.live || c.isInstancedMesh || Array.isArray(c.material)) continue; c.updateMatrix(); if (!sets.has(c.material)) sets.set(c.material, []); sets.get(c.material).push(c); } else go(c); }
      let mi = 0; for (const [mat, L] of sets) { const k = mi++; if (L.length < 2) continue; const geo = SS.geo(`ogm_${name}_${id}_${k}`, () => merge(L.map((c) => [c.geometry, c.matrix]))), me = new THREE.Mesh(geo, mat); me.castShadow = true; for (const c of L) o.remove(c); o.add(me); } }; go(root); return root;
  };
  function rig() {
    const g = new THREE.Group(), k = SS.gunKit(g), m = M(), anim = [];
    const mesh = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, p = g) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; p.add(o); return o; };
    const G = (key, f) => SS.geo('og' + key, f);
    const box = (w, h, d, x, y, z, mat, p, rx = 0, ry = 0, rz = 0) => mesh(G(`b${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d)), mat, x, y, z, rx, ry, rz, p);
    const cyl = (a, b, h, x, y, z, mat, p, ax = 'y', seg = 16) => mesh(G(`c${a}_${b}_${h}_${ax}_${seg}`, () => { const q = new THREE.CylinderGeometry(a, b, h, seg); return ax === 'x' ? q.rotateZ(PI / 2) : ax === 'z' ? q.rotateX(PI / 2) : q; }), mat, x, y, z, 0, 0, 0, p);
    const ball = (r, x, y, z, mat, p, sx = 1, sy = 1, sz = 1) => { const o = mesh(G(`s${r}`, () => new THREE.SphereGeometry(r, 16, 11)), mat, x, y, z, 0, 0, 0, p); o.scale.set(sx, sy, sz); return o; };
    const ring = (R, r, x, y, z, mat, p, rx = 0, ry = 0, rz = 0, arc = TAU) => mesh(G(`t${R}_${r}_${arc.toFixed(2)}`, () => new THREE.TorusGeometry(R, r, 7, 24, arc)), mat, x, y, z, rx, ry, rz, p);
    const live = (...L) => { for (const o of L) o.userData.live = true; return L[0]; }, sets = (n, L) => { const S = []; for (let i = 0; i < n; i++) { const q = L.filter((_, j) => j % n === i), o = grp(0, 0, 0, q[0].parent); for (const b of q) o.add(b); S.push(o); } return S; }; // (sets: lamps that light in turns, n groups of them)
    const grp = (x, y, z, p = g) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
    const done = (type, sight, fore, mag, muz, ej) => {
      bake(g, type);
      g.userData.sight = new V3(...sight); g.userData.fore = new V3(...fore); g.userData.mag = new V3(...mag); k.point('muzzle', ...muz); k.point('eject', ...(ej || [0.03, 0.05, 0]));
      g.userData.type = type; g.userData.wonder = true; g.userData.tick = (dt, t) => { const st = g.userData.st; for (const f of anim) f(dt, t, st); }; return g;
    };
    return { g, k, m, anim, mesh, G, box, cyl, ball, ring, grp, live, sets, done };
  }

  // ------------------------------------------------------------------------------------------------------------------
  // THE JACKPOT
  // ------------------------------------------------------------------------------------------------------------------
  const SYM = ['CHERRY', 'BELL', 'SKULL', 'SEVEN', 'COFFIN'], STRIP = [0, 2, 1, 0, 3, 2, 1, 4], DUR = [0.2, 0.34, 0.48];
  const drawSym = (x, k, cx, cy, s) => {
    x.save(); x.translate(cx, cy); x.scale(s / 100, s / 100); x.lineCap = x.lineJoin = 'round';
    if (k === 0) { x.strokeStyle = '#2c5a24'; x.lineWidth = 6; x.beginPath(); x.moveTo(-18, 14); x.quadraticCurveTo(-8, -26, 16, -36); x.moveTo(20, 10); x.quadraticCurveTo(18, -18, 16, -36); x.stroke(); x.fillStyle = '#3a7a2c'; x.beginPath(); x.ellipse(28, -34, 15, 7, 0.4, 0, 7); x.fill(); for (const [a, b] of [[-20, 24], [21, 22]]) { x.fillStyle = '#7a0a14'; x.beginPath(); x.arc(a, b, 19, 0, 7); x.fill(); x.fillStyle = '#c81828'; x.beginPath(); x.arc(a - 2, b - 3, 15, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(a - 7, b - 9, 5, 3, -0.6, 0, 7); x.fill(); } }
    if (k === 1) { x.fillStyle = '#6a4408'; x.beginPath(); x.moveTo(-36, 24); x.quadraticCurveTo(-24, 14, -24, -8); x.quadraticCurveTo(-22, -34, 0, -36); x.quadraticCurveTo(22, -34, 24, -8); x.quadraticCurveTo(24, 14, 36, 24); x.closePath(); x.fill(); x.fillStyle = '#e8ac2c'; x.beginPath(); x.moveTo(-30, 21); x.quadraticCurveTo(-19, 12, -19, -8); x.quadraticCurveTo(-18, -30, 0, -31); x.quadraticCurveTo(18, -30, 19, -8); x.quadraticCurveTo(19, 12, 30, 21); x.closePath(); x.fill(); x.fillStyle = '#6a4408'; x.beginPath(); x.arc(0, 32, 8, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(-12, -20, 5, 26); }
    if (k === 2) { x.fillStyle = '#141014'; x.beginPath(); x.arc(0, -8, 34, 0, 7); x.fill(); x.fillRect(-19, 14, 38, 26); x.fillStyle = '#e8dfc8'; x.beginPath(); x.arc(0, -8, 29, 0, 7); x.fill(); x.fillRect(-15, 14, 30, 21); x.fillStyle = '#141014'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 12, -6, 8.5, 10, s * 0.2, 0, 7); x.fill(); } x.beginPath(); x.moveTo(0, 5); x.lineTo(-5, 15); x.lineTo(5, 15); x.fill(); for (const a of [-7, 0, 7]) x.fillRect(a - 1.3, 22, 2.6, 13); x.fillStyle = '#c01018'; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 12, -5, 2.6, 0, 7); x.fill(); } }
    if (k === 3) { x.font = '900 88px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = '#2a0608'; x.strokeText('7', 0, 4); x.lineWidth = 5; x.strokeStyle = '#f0c040'; x.strokeText('7', 0, 4); x.fillStyle = '#d00f1c'; x.fillText('7', 0, 4); }
    if (k === 4) { x.fillStyle = '#1a0f0a'; x.beginPath(); x.moveTo(-13, -40); x.lineTo(13, -40); x.lineTo(25, -16); x.lineTo(15, 40); x.lineTo(-15, 40); x.lineTo(-25, -16); x.closePath(); x.fill(); x.strokeStyle = '#8a5a30'; x.lineWidth = 4; x.stroke(); x.strokeStyle = '#d8b060'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, -24); x.lineTo(0, 16); x.moveTo(-10, -11); x.lineTo(10, -11); x.stroke(); }
    x.restore();
  };
  const reelGeo = () => SS.geo('ogReel', () => { // a drum round x; round it runs a strip of eight pictures (v goes up the front)
    const R = 0.031, w = 0.0335, n = 40, P = [], N = [], U = [], I = []; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, s = Math.sin(a), c = Math.cos(a); for (const q of [0, 1]) { P.push(w / 2 - q * w, R * s, -R * c); N.push(0, s, -c); U.push(q, i / n); } if (i < n) { const b = i * 2; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
  });
  const reelMat = () => lazy('reel', () => new THREE.MeshStandardMaterial({ roughness: 0.4, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.42, map: ctex(128, 1024, (x, w, h) => { x.fillStyle = '#efe4cc'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(90,60,30,.28)'; x.fillRect(0, h - i * 128 - 2, w, 4); drawSym(x, STRIP[i], 64, h - (i + 0.5) * 128, 104); } for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(80,50,20,${Math.random() * 0.09})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 3); } const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(40,20,10,.35)'); g.addColorStop(0.14, 'rgba(0,0,0,0)'); g.addColorStop(0.86, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,20,10,.35)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) }));
  reelMat.fix = () => { const m = reelMat(); if (!m.emissiveMap) m.emissiveMap = m.map; return m; };
  const marq = () => lazy('marq', () => { const c = SS.canvas(256, 48, () => {}), t = new THREE.CanvasTexture(c); return { c, t, m: new THREE.MeshBasicMaterial({ map: t }), last: '' }; });
  const marquee = (txt, hot) => { const q = marq(), key = txt + (hot ? 1 : 0); if (q.last === key) return; q.last = key; const x = q.c.getContext('2d'); x.fillStyle = '#120404'; x.fillRect(0, 0, 256, 48); x.font = '900 32px Oswald, Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = hot ? '#ffb020' : '#ff2a1a'; x.shadowBlur = 9; x.fillStyle = hot ? '#ffe49a' : '#ff6a4a'; x.fillText(txt, 128, 26); x.shadowBlur = 0; x.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < 256; i += 4) x.fillRect(i, 0, 1, 48); q.t.needsUpdate = true; };
  guns.jackpot = () => {
    const { g, k, m, anim, mesh, G, box, cyl, ball, ring, grp, live, sets, done } = rig(), rm = reelMat.fix(); if (!marq().last) marquee('DEAD MAN\'S LUCK', true);
    k.grip(m.black, -0.036, -0.03, { w: 0.034, h: 0.1 }); k.guard(0.018, 0, 0.004, 0.028); k.trig(0.03, 0.005, m.gold);
    k.stock(m.redD, { w: 0.036, zf: -0.07, zb: -0.27, yt: 0.03, ytb: 0.028, yb: -0.004, ybb: -0.05 }); box(0.04, 0.078, 0.016, 0, -0.011, -0.272, m.gold);
    k.rbox(0.13, 0.052, 0.13, 0.008, 0, 0.034, -0.01, m.red); box(0.134, 0.006, 0.134, 0, 0.012, -0.01, m.gold); box(0.134, 0.005, 0.134, 0, 0.057, -0.01, m.gold);
    // the head: leaned back so you can read it over the gun
    const f = grp(0, 0.098, -0.03); f.rotation.x = 0.42;
    box(0.134, 0.084, 0.052, 0, 0, 0.022, m.red, f); mesh(G('arch', () => new THREE.CylinderGeometry(0.067, 0.067, 0.052, 28, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2).scale(1, 0.42, 1)), m.red, 0, 0.042, 0.022, 0, 0, 0, f);
    box(0.124, 0.068, 0.004, 0, -0.003, -0.0055, m.gold, f); box(0.114, 0.056, 0.004, 0, -0.003, -0.0072, m.blackM, f);
    const reels = [0.0365, 0, -0.0365].map((x) => live(mesh(reelGeo(), rm, x, -0.003, 0.0165, 0, 0, 0, f)));
    for (const x of [0.0182, -0.0182]) box(0.0028, 0.056, 0.006, x, -0.003, -0.0135, m.gold, f); box(0.114, 0.0016, 0.001, 0, -0.003, -0.0162, m.onR, f); // the line you win on
    box(0.114, 0.012, 0.012, 0, 0.0255, -0.011, m.black, f); box(0.114, 0.012, 0.012, 0, -0.0315, -0.011, m.black, f);
    const mq = mesh(G('mq', () => new THREE.PlaneGeometry(0.1, 0.0188).rotateY(PI)), marq().m, 0, 0.0525, -0.0055, 0, 0, 0, f); void mq;
    const bulbs = []; for (let i = 0; i < 11; i++) { const a = (i / 10) * PI; bulbs.push(ball(0.0042, Math.cos(a) * 0.063, 0.044 + Math.sin(a) * 0.0245, -0.0045, i % 2 ? m.on : m.off, f)); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) bulbs.push(ball(0.0038, s * 0.064, 0.024 - i * 0.018, -0.0055, m.off, f));
    // the arm on its right side
    const arm = grp(-0.072, 0.075, -0.01); cyl(0.013, 0.013, 0.016, 0.0, 0, 0, m.gold, arm, 'x', 16); cyl(0.0042, 0.0052, 0.085, -0.006, 0.044, 0, m.chrome, arm); ball(0.0135, -0.006, 0.09, 0, m.red, arm);
    // the barrel it pays out of, a tray under it, a stack of gold
    cyl(0.03, 0.03, 0.05, 0, 0.04, 0.075, m.gold, g, 'z', 20); cyl(0.022, 0.022, 0.24, 0, 0.04, 0.2, m.goldD, g, 'z', 18); for (const z of [0.13, 0.19, 0.25]) ring(0.0235, 0.003, 0, 0.04, z, m.gold);
    cyl(0.038, 0.024, 0.06, 0, 0.04, 0.345, m.gold, g, 'z', 22); cyl(0.031, 0.031, 0.002, 0, 0.04, 0.3752, m.rubber, g, 'z', 22); ring(0.0375, 0.0036, 0, 0.04, 0.374, m.gold);
    const mb = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; mb.push(ball(0.005, Math.cos(a) * 0.0445, 0.04 + Math.sin(a) * 0.0445, 0.362, m.off)); }
    k.rbox(0.046, 0.02, 0.14, 0.006, 0, 0.012, 0.19, m.black); for (let i = 0; i < 9; i++) cyl(0.0125, 0.0125, 0.0036, 0.033 + (i % 2) * 0.0008, 0.0 + i * 0.0041, 0.04, i % 3 ? m.gold : m.goldD, g, 'y', 14);
    const at = [0, 0, 0], idle = [4, 4, 4], bs = sets(3, bulbs), ms = sets(4, mb), lit = (o, on) => { for (const c of o.children) c.material = on ? m.on : m.off; };
    anim.push((dt, t, st) => {
      reels.forEach((r, i) => { // spinning down onto the picture it will stop at
        if (!st) { r.rotation.x = -((idle[i] + 0.5) / 8) * TAU; return; }
        const D = st.dur ? st.dur[i] : DUR[i], k2 = clamp(st.spin / D, 0, 1), to = -((st.stop[i] + 0.5) / 8) * TAU, from = to + TAU * (2 + i), e = 1 - Math.pow(1 - k2, 1.7), bump = st.spin > D ? Math.sin(Math.min(1, (st.spin - D) / 0.16) * PI) * -0.12 : 0;
        at[i] = from + (to - from) * e + bump; r.rotation.x = at[i];
      });
      const hot = st && st.win > 0, sp = st && st.spin < 1, ph = Math.floor(t * (hot ? 16 : sp ? 12 : 3));
      bs.forEach((b, i) => lit(b, (i + ph) % (hot ? 2 : 3) === 0)); ms.forEach((b, i) => lit(b, (i + ph) % 4 === 0 || (hot && ph % 2 === 1)));
      const a = st ? st.shot : 9; arm.rotation.x = -1.25 * smooth(0, 0.09, a) * (1 - smooth(0.16, 0.42, a));
    });
    return done('jackpot', [0, 0.178, -0.06], [0, 0.004, 0.19], [0.03, 0.02, 0.04], [0, 0.04, 0.385], [0.04, 0.05, 0.05]);
  };
  // what the reels say: [picture, how many of it]
  const outcome = (r) => { const n = {}; for (const k of r) n[k] = (n[k] || 0) + 1; let b = [-1, 1]; for (const k in n) if (n[k] > b[1]) b = [+k, n[k]]; return b; };
  const NAMES = { '3,3': 'JACKPOT', '3,2': 'SO CLOSE', '2,3': 'SIX HEADS', '2,2': 'TWO HEADS', '1,3': 'LAST CALL', '1,2': 'DING DING', '0,3': 'CHERRY BOMBS', '0,2': 'CHERRY BOMB', '4,3': 'THE HOUSE WINS', '4,2': 'SMALL CHANGE' };
  function spin(st) {
    const odds = [[3, 3, Math.min(0.14, 0.04 + st.dry * 0.005)], [2, 3, 0.08], [1, 3, 0.09], [0, 3, 0.11], [4, 3, 0.06], [3, 2, 0.1], [2, 2, 0.14], [1, 2, 0.13], [0, 2, 0.16]]; let r = Math.random(), o = null; for (const q of odds) { r -= q[2]; if (r < 0) { o = q; break; } }
    if (!o) { const s = [0, 1, 2, 4].sort(() => Math.random() - 0.5); st.res = [s[0], s[1], s[2]]; }
    else if (o[1] === 3) st.res = [o[0], o[0], o[0]];
    else { const x = pick([0, 1, 2, 4].filter((k) => k !== o[0])), at = o[0] === 3 ? 2 : (Math.random() * 3) | 0; st.res = [0, 1, 2].map((i) => (i === at ? x : o[0])); } // (two sevens: it is always the last reel that lets you down)
    st.stop = st.res.map((k) => pick(STRIP.map((s, i) => (s === k ? i : -1)).filter((i) => i >= 0)));
    st.spin = 0; st.tick = 0; st.win = 0; st.dur = st.res[0] === 3 && st.res[1] === 3 ? [0.2, 0.34, 1.05] : DUR; st.dry++;
  }
  const goldShot = (W, mz, fwd, mine, big) => { // a handful of gold, fired flat
    const g = W.g, o = mine ? g.camera.position : mz, hits = new Map(), n = big ? 11 : 7;
    for (let i = 0; i < n; i++) {
      const d = fwd.clone().add(new V3(rand(-1, 1), rand(-0.6, 0.6), rand(-1, 1)).multiplyScalar(0.06)).normalize(), h = mine ? ray(W, o, d, 32) : { point: g.rayWall(o, d, 32).point };
      if (i < 5) g.fx.tracer(mz, h.point, 0xffc040); coins(W).add(mz, d.clone().multiplyScalar(rand(11, 17)).add(new V3(0, rand(0, 1.4), 0)), rand(0.9, 1.6));
      if (h.z) { const q = hits.get(h.z) || { dmg: 0, point: h.point, part: h.part }; q.dmg += (h.part === 'head' ? 2 : 1) * (big ? 80 : 62) * W.mul(); if (h.part === 'head') q.part = 'head'; hits.set(h.z, q); }
    }
    if (mine) for (const [z, q] of hits) { W.hit(z, q.dmg, q.point, fwd, null, q.part); push(W, z, fwd.x * 3, fwd.z * 3); coins(W).burst(q.point, 4, 2.4); }
  };
  const jackpot = (W, P, mine) => { // three sevens: it pays out
    const g = W.g, o = new V3(P.x, 0, P.z); boom(W, 'jackpot', new V3(P.x, 1.2, P.z)); for (let i = 0; i < 4; i++) later(W, i * 0.16, () => W.ring(o, i % 2 ? 0xff3a2a : 0xffc83c, 7 + i * 3));
    let acc = 0; run(W, 2.4, (t, dt) => { acc += dt * (SS.mobile ? 22 : 46) * (1 - t / 3); while (acc > 1) { acc--; const a = rand(0, TAU), v = rand(1.4, 4.2); coins(W).add(new V3(P.x + Math.cos(a) * 0.3, 1.3, P.z + Math.sin(a) * 0.3), new V3(Math.cos(a) * v, rand(4, 7.5), Math.sin(a) * v), 2.4); } if (Math.random() < 0.5) W.flash(new V3(P.x, 2, P.z), Math.sin(t * 22) > 0 ? 0xffc040 : 0xff2a1a, 7, 0.08); });
    for (const { z, d } of W.alive().map((z) => ({ z, d: Math.hypot(z.pos.x - P.x, z.pos.z - P.z) })).filter((q) => q.d < 17)) later(W, 0.12 + d / 20, () => {
      if (z.state === 'dead') return; const c = W.center(z); coins(W).burst(c, SS.mobile ? 4 : 9, 3.4, 4); W.burst(c, 0xffc83c, 14, 3.5, 0.3, 0.6);
      if (mine) W.hit(z, z.boss ? 2400 * W.mul() : 99999, c, new V3(z.pos.x - P.x, 1.5, z.pos.z - P.z).normalize(), null, 'body', 2);
    });
    if (mine) { g.shake = Math.max(g.shake, 0.7); g.message('JACKPOT', 'The house is not happy.', true); g.addPoints(777); const D = SS.Save && SS.Save.data; if (D) { D.odd = D.odd || {}; D.odd.jackpots = (D.odd.jackpots || 0) + 1; } }
  };
  const coffinM = () => lazy('coffin', () => { const s = new THREE.Shape(); [[-0.28, 0], [0.28, 0], [0.5, 1.45], [0.3, 2.05], [-0.3, 2.05], [-0.5, 1.45]].forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); s.closePath(); const body = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 2 }).translate(0, -1, -0.21).rotateX(-PI / 2), cr = [new THREE.BoxGeometry(0.07, 0.03, 0.9).translate(0, 0.26, 0), new THREE.BoxGeometry(0.42, 0.03, 0.07).translate(0, 0.26, -0.22)]; return { body, cr, wood: std(0x2a160c, 0.45, 0.05), gold: std(0xc89a3c, 0.3, 0.8) }; });
  const coffin = (W, x, z, yaw, mine) => { // three coffins: one comes down
    const g = W.g, C = coffinM(), o = new THREE.Group(); o.add(new THREE.Mesh(C.body, C.wood)); for (const q of C.cr) o.add(new THREE.Mesh(q, C.gold)); o.position.set(x, 9, z); o.rotation.y = yaw; o.scale.setScalar(1.25); o.traverse((q) => { q.castShadow = true; q.userData.noCollide = true; }); g.scene.add(o); boom(W, 'fall', o.position); let hit = false;
    run(W, 6.2, (t) => {
      const y = 9 - 0.5 * 90 * t * t; if (!hit) { o.position.y = Math.max(0.27, y); o.rotation.z = Math.max(0, 0.25 - t) * 1.2; } else o.position.y = t > 5 ? 0.27 - (t - 5) * 0.8 : 0.27;
      if (!hit && y <= 0.27) { hit = true; const P = new V3(x, 0.2, z); boom(W, 'coffin', P); g.fx.dirtBurst(P, 50); W.ring(P, 0xffc83c, 4); W.burst(P, 0xffb030, 26, 5, 0.3, 0.6); W.flash(new V3(x, 1.4, z), 0xffb040, 6, 0.14); const d = Math.hypot(x - g.camera.position.x, z - g.camera.position.z); g.shake = Math.max(g.shake, clamp(1.3 - d / 14, 0, 1)); if (mine) for (const q of W.alive()) { const dd = Math.hypot(q.pos.x - x, q.pos.z - z); if (dd < 3.3 + 0.3 * (q.scale || 1)) W.hit(q, (dd < 1.7 ? 1500 : 620) * W.mul(), W.center(q), new V3(q.pos.x - x, 0.8, q.pos.z - z).normalize(), 'daze', 'body', 1.5); } }
    }, () => g.scene.remove(o));
  };
  KIND.cherry = { speed: 15, grav: 1.15, life: 1.2, r: 0.24, color: 0xff2434, boom: { r: 3.2, dmg: 330, n: 48, light: 6 }, odd: {
    mesh: () => { const o = new THREE.Group(), c = new THREE.Mesh(SS.geo('ogCh', () => new THREE.SphereGeometry(0.11, 14, 10)), lazy('chM', () => std(0xb01020, 0.15, 0.1, { emissive: 0x500008 }))), s = new THREE.Mesh(SS.geo('ogChS', () => new THREE.TorusGeometry(0.12, 0.009, 5, 10, 1.5).rotateY(0.3).translate(-0.1, 0.1, 0)), lazy('chS', () => std(0x3a5a20, 0.8))); o.add(c, s); return o; },
    vis: (W, p, dt) => { p.mesh.rotation.x += dt * 9; p.mesh.rotation.z += dt * 5; if (Math.random() < 0.8) W.glow.emit(p.pos.clone().add(new V3(0, 0.16, 0)), rndDir().multiplyScalar(0.8), 0.22, 0.09, pick([0xffd060, 0xff7030]), { g: 0.4 }); },
    zombie: (W, p, z, pt) => { W.blast('cherry', pt, p.mine); return 'stop'; }, end: (W, p) => W.blast('cherry', p.pos.clone().setY(Math.max(0.3, p.pos.y)), p.mine),
    wall: (W, p, w) => { const n = w.normal || UP, v = p.vel; v.addScaledVector(n, -2 * v.dot(n)).multiplyScalar(0.55); p.pos.copy(w.point).addScaledVector(n, 0.12); boom(W, 'tick', p.pos, 0.5); return 'go'; },
  } };
  KIND.deathhead = { speed: 17, grav: 0, life: 3.6, r: 0.34, color: 0xfff0c8, home: 6, dmg: 1, odd: {
    mesh: (W) => { const o = W.makeMesh('skull'); o.scale.setScalar(0.85); return o; },
    vis: (W, p, dt, dir) => { p.mesh.quaternion.setFromUnitVectors(new V3(0, 0, 1), dir); if (p.mesh.children[0].userData.jaw) p.mesh.children[0].userData.jaw.rotation.x = Math.max(0, Math.sin(p.t * 22)) * 0.6; for (let i = 0; i < 2; i++) W.glow.emit(p.pos.clone().addScaledVector(dir, -0.1), rndDir().multiplyScalar(0.4), rand(0.2, 0.4), rand(0.12, 0.24), pick([0xffd060, 0xfff0c0]), { drag: 2 }); },
    zombie: (W, p, z, pt, dir) => { const h = part(z, 'head'); W.burst(h, 0xffe0a0, 14, 3, 0.2, 0.4); boom(W, 'bite', h); if (p.mine) W.hit(z, z.boss ? 560 * W.mul() : 99999, h, dir, null, 'head', 2); return 'stop'; },
    wall: (W, p, w) => { W.burst(w.point, 0xffe0a0, 12, 2, 0.16, 0.35); return 'stop'; },
  } };
  const pay = (W, mz, fwd, mine, x, by) => { // x: [picture, how many, and for a coffin where]
    const [k, n] = x, g = W.g, P = mine ? g.player.pos : owner(W, by) || mz; coins(W).burst(mz, 5, 1.6, 1.6);
    if (k === 3 && n === 3) { jackpot(W, P.clone(), mine); return; }
    if (k === 0) { const c = n === 3 ? 4 : 2; for (let i = 0; i < c; i++) W.spawn('cherry', mz, fwd.clone().applyAxisAngle(UP, (i - (c - 1) / 2) * 0.14).add(new V3(0, 0.16 + (i % 2) * 0.05, 0)), mine, i); return; }
    if (k === 1) { const R = n === 3 ? 14 : 8, o = new V3(P.x, 0, P.z); for (let i = 0; i < 3; i++) later(W, i * 0.15 + 0.001, () => { W.ring(o, i % 2 ? 0xfff0c0 : 0xffc83c, R * (0.8 + i * 0.1)); boom(W, 'ding', o); }); if (mine) { g.shake = Math.max(g.shake, 0.4); for (const { z, d } of cone(W, P, fwd, R, -2)) W.hit(z, (n === 3 ? 320 : 180) * W.mul() * (1.2 - 0.6 * d / R), W.center(z), new V3(z.pos.x - P.x, 0.2, z.pos.z - P.z).normalize(), 'daze', 'body', 2); } return; }
    if (k === 2) { const c = n === 3 ? 6 : 2, L = cone(W, P, flat(fwd), 24, n === 3 ? -0.2 : 0.3).slice(0, c); for (let i = 0; i < c; i++) { const p = W.spawn('deathhead', mz, fwd.clone().applyAxisAngle(UP, (i - (c - 1) / 2) * 0.3).add(new V3(0, 0.12 + (i % 2) * 0.12, 0)), mine, i); if (p && L.length) p.tg = L[i % L.length].z; } boom(W, 'heads', mz); return; }
    if (k === 4 && n === 3) { if (x[2] !== undefined) coffin(W, x[2], x[3], x[4], mine); return; }
    goldShot(W, mz, fwd, mine, k === 3);
  };
  kinds.slot = {
    init: () => { const st = { dry: 0, spin: 9, win: 0, res: [2, 2, 1], stop: [1, 1, 2], tick: 3 }; return st; },
    fire: (W, mz, dir, fwd) => {
      const g = W.g, st = state(g.weapon), [k, n] = outcome(st.res), x = [k, n]; if (st.spin < (st.dur || DUR)[2]) st.spin = 9;
      if (k === 4 && n === 3) { const t = W.firstTarget(g.camera.position, fwd, 24), q = t.z ? t.z.pos : t.wall.point; x.push(r2(q.x), r2(q.z), r2(Math.atan2(fwd.x, fwd.z))); }
      pay(W, mz, dir, true, x); if (k === 3) { if (n === 3) st.dry = 0; else { g.addPoints(77); say('SO CLOSE', '+77', '#ffc83c'); } }
      st.shot = 0; spin(st); return x;
    },
    remote: (W, mz, dir, m) => pay(W, mz, dir, false, m.x || [4, 1], m.by),
    tick: (W, st, dt) => {
      const D = st.dur || DUR, was = st.spin; st.spin += dt; for (let i = 0; i < 3; i++) if (was < D[i] && st.spin >= D[i] && was < 8) SS.Audio.wBoom(i === 1 && st.res[0] === 3 && st.res[1] === 3 ? 'nearly' : 'reel', 0.8, 0);
      if (was < D[2] && st.spin >= D[2] && was < 8) { const [k, n] = outcome(st.res), nm = NAMES[[k, n]] || 'SMALL CHANGE', hot = n === 3; marquee(nm, hot); if (hot) { st.win = 1; SS.Audio.wBoom(k === 3 ? 'sevens' : 'win', 0.9, 0); say(k === 3 ? '7 7 7' : nm, k === 3 ? 'pull it' : 'loaded', k === 3 ? '#ffd060' : '#e8dcc8'); } }
      else if (st.spin < D[2]) marquee(st.spin < 0.06 ? '- - -' : 'GOOD LUCK');
    },
  };

  // ------------------------------------------------------------------------------------------------------------------
  // SAY CHEESE
  // ------------------------------------------------------------------------------------------------------------------
  const photoMat = () => lazy('photo', () => new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, dev: { value: 0 }, cut: { value: 0 }, burn: { value: 0 }, n: { value: 0 } }, transparent: true, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform float dev, cut, burn; varying vec2 v;
      float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float scr(vec2 p, vec2 a, vec2 b, float w) { vec2 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); return t > cut ? 0.0 : smoothstep(w, w * 0.4, length(p - a - d * t) + (ns(p * 70.0) - 0.5) * 0.012); }
      void main() {
        vec3 col = vec3(0.86, 0.83, 0.76) * (0.93 + 0.07 * ns(v * 60.0)); vec2 q = (v - vec2(0.07, 0.24)) / vec2(0.86, 0.69);
        if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) { vec3 t = texture2D(map, q).rgb; t = pow(t * 1.45, vec3(0.86)); float g = dot(t, vec3(0.35, 0.5, 0.15)); t = mix(vec3(g), t, 0.55) * vec3(1.08, 0.98, 0.82); vec3 raw = vec3(0.12, 0.13, 0.12) + 0.05 * ns(q * 8.0); float k = clamp(dev * 1.6 - ns(q * 5.0) * 0.6, 0.0, 1.0); col = mix(raw, t, k); col *= 0.75 + 0.25 * smoothstep(0.75, 0.3, length(q - 0.5));
          float s = max(max(scr(q, vec2(0.2, 1.02), vec2(0.52, -0.02), 0.035), scr(q, vec2(0.42, 1.02), vec2(0.72, -0.02), 0.045)), scr(q, vec2(0.64, 1.02), vec2(0.93, -0.02), 0.03)); col = mix(col, vec3(0.42, 0.0, 0.02), s); }
        float b = burn * 1.5 - (ns(v * 7.0) * 0.5 + ns(v * 22.0) * 0.2 + v.y * 0.5) ; if (b > 0.0) discard; col = mix(col, vec3(0.05, 0.03, 0.02), smoothstep(-0.14, -0.05, b)); col += vec3(1.6, 0.5, 0.08) * smoothstep(-0.05, -0.005, b);
        gl_FragColor = vec4(col, 1.0);
      }` }));
  const glowT = () => lazy('glow', () => ctex(128, 128, (x) => { const q = x.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(0.25, 'rgba(255,255,255,.75)'); q.addColorStop(0.6, 'rgba(230,240,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }));
  const blank = () => lazy('blank', () => ctex(4, 4, (x) => { x.fillStyle = '#222'; x.fillRect(0, 0, 4, 4); }));
  guns.saycheese = () => {
    const { g, k, m, anim, mesh, G, box, cyl, ball, ring, grp, live, done } = rig();
    k.grip(m.leather, -0.036, -0.012, { w: 0.034, h: 0.1 }); k.guard(0.018, 0, 0.006, 0.045); k.trig(0.046, 0.007, m.chrome);
    k.rbox(0.142, 0.07, 0.062, 0.008, 0, 0.056, 0.005, m.leather); k.rbox(0.146, 0.034, 0.066, 0.008, 0, 0.106, 0.004, m.cream); box(0.147, 0.004, 0.067, 0, 0.0895, 0.004, m.chrome); box(0.147, 0.005, 0.067, 0, 0.021, 0.004, m.chrome);
    for (let i = 0; i < 3; i++) box(0.011, 0.0008, 0.066, -0.02 - i * 0.013, 0.1234, 0.004, [m.redD, m.red, m.pink][i]); // stripes over the top
    box(0.1, 0.0016, 0.008, 0.0, 0.1235, -0.017, m.rubber); // the slot
    // its back, the side you look at: a finder, a counter, a dial, one word scratched into it
    k.rbox(0.05, 0.03, 0.05, 0.006, 0.036, 0.139, 0.005, m.black); box(0.032, 0.016, 0.003, 0.036, 0.14, -0.0215, m.lens); ring(0.017, 0.0022, -0.045, 0.06, -0.0275, m.chrome); cyl(0.0155, 0.0155, 0.006, -0.045, 0.06, -0.027, m.black, g, 'z', 22);
    const needle = box(0.0016, 0.012, 0.001, -0.045, 0.064, -0.031, m.onR), back = mesh(G('scBack', () => new THREE.PlaneGeometry(0.07, 0.046).rotateY(PI)), lazy('scb', () => new THREE.MeshStandardMaterial({ roughness: 0.6, map: ctex(256, 168, (x, w, h) => { x.fillStyle = '#d8ccae'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(60,40,20,${Math.random() * 0.12})`; x.fillRect(Math.random() * w, Math.random() * h, 3, 2); } x.fillStyle = '#7a0c12'; x.font = 'italic 900 52px Georgia, serif'; x.textAlign = 'center'; x.fillText('smile', w / 2, 72); x.fillStyle = '#2a1a12'; x.font = '700 17px Oswald, sans-serif'; x.fillText('HOLD STILL. IT WON\'T TAKE LONG.', w / 2, 114, 226); x.strokeStyle = '#2a1a12'; x.lineWidth = 3; x.beginPath(); x.moveTo(40, 136); x.lineTo(216, 136); x.stroke(); }) })), 0.026, 0.06, -0.0268); void back;
    // bellows and lens
    for (let i = 0; i < 6; i++) { const s = 0.098 - i * 0.0072; k.rbox(s, s * 0.62, 0.011, 0.003, 0, 0.062, 0.043 + i * 0.013, i % 2 ? m.leather : m.leatherR); }
    k.rbox(0.07, 0.07, 0.014, 0.006, 0, 0.062, 0.124, m.chrome); cyl(0.032, 0.034, 0.05, 0, 0.062, 0.155, m.black, g, 'z', 26); ring(0.0315, 0.0026, 0, 0.062, 0.18, m.chrome); ring(0.0335, 0.0016, 0, 0.062, 0.15, m.onR); const eye = ball(0.0275, 0, 0.062, 0.171, m.lens, g, 1, 1, 0.5); ball(0.007, 0.01, 0.073, 0.182, m.white, g, 1, 1, 0.3); void eye;
    for (const s of [-1, 1]) cyl(0.003, 0.003, 0.09, s * 0.05, 0.034, 0.08, m.chrome, g, 'z', 8);
    // the flash: a dish with a bulb in it
    const dish = grp(-0.075, 0.148, 0.02); cyl(0.006, 0.006, 0.05, 0, -0.03, 0, m.chrome, dish); mesh(G('dish', () => new THREE.LatheGeometry([[0.004, 0], [0.018, 0.004], [0.034, 0.014], [0.046, 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 28).rotateX(PI / 2)), lazy('dishM', () => std(0xb8c0c8, 0.3, 0.45, { side: THREE.DoubleSide, emissive: 0x181a1e })), 0, 0, 0, 0, 0, 0, dish); const bulb = ball(0.0125, 0, 0, 0.014, lazy('bulbOff', () => std(0xe8eef4, 0.2, 0.1, { transparent: true, opacity: 0.6 })), dish), fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT(), color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); fl.position.z = 0.03; dish.add(fl);
    // the picture that comes out of the top
    const ph = grp(0, 0.09, -0.017), sheet = mesh(G('ph', () => new THREE.PlaneGeometry(0.084, 0.101).rotateY(PI)), photoMat(), 0, 0, 0, 0, 0, 0, ph); sheet.castShadow = false; sheet.userData.noProbe = true; ph.visible = false; live(needle, fl, bulb, sheet);
    anim.push((dt, t, st) => {
      const a = st ? st.shot : 9; fl.material.opacity = Math.max(0, 1 - a * 5) * 0.95; fl.scale.setScalar(0.2 + Math.max(0, 1 - a * 5) * 0.4); fl.visible = a < 0.2; bulb.material.opacity = 0.6 + 0.4 * smooth(0.5, 1, a); needle.rotation.z = st ? 0.9 - 1.8 * clamp(st.left || 0, 0, 1) : 0.4;
      const P = st && st.ph; ph.visible = !!(P && P.t < 2.35 && g.userData.first); if (!ph.visible) return;
      const q = P.t, up = ease(q / 0.28), out = smooth(0.26, 0.62, q), gone = smooth(1.75, 2.3, q); // out of the slot, up in front of you, and then it burns
      ph.position.set(0.052 * out, 0.085 + 0.07 * up + 0.02 * out + 0.03 * gone, -0.017 - 0.07 * out); ph.rotation.set(-0.12 * out + Math.sin(q * 9) * 0.03 * out, -0.2 * out, 0.1 * out + Math.sin(q * 6) * 0.02); ph.scale.setScalar(1 + 0.35 * out);
      const u = photoMat().uniforms; u.map.value = P.tex || blank(); u.dev.value = smooth(0.35, 1.05, q); u.cut.value = smooth(1.2, 1.34, q) * 1.02; u.burn.value = gone;
    });
    return done('saycheese', [0, 0.172, -0.02], [0, 0.03, 0.1], [0, 0.03, 0.03], [0, 0.062, 0.2], [0, 0.12, -0.02]);
  };
  // the picture is taken off the screen itself, right after the world is drawn and before your hands are (js/main.js)
  ODD.snap = (R, g) => {
    const st = ODD.wantSnap; if (!st) return; if (st.wait-- > 0) return; ODD.wantSnap = null; const v = R.getDrawingBufferSize(new THREE.Vector2()), s = Math.min(720, Math.floor(Math.min(v.x, v.y) * 0.72));
    let T = once.snapT; if (!T || T.image.width !== s) { if (T) T.dispose(); T = once.snapT = new THREE.DataTexture(new Uint8Array(s * s * 3), s, s, THREE.RGBFormat); T.minFilter = T.magFilter = THREE.LinearFilter; }
    try { R.copyFramebufferToTexture(new THREE.Vector2(Math.floor((v.x - s) / 2), Math.floor((v.y - s) / 2)), T); st.ph.tex = T; } catch (e) { st.ph.tex = null; } void g;
  };
  const expose = (W, mz, fwd, L, mine) => {
    const g = W.g; W.flash(mz, 0xffffff, 11, 0.2); W.glow.emit(mz, new V3(), 0.16, 1.7, 0xffffff, { s1: 0.6 }); for (let i = 0; i < 10; i++) W.glow.emit(mz, rndDir().multiplyScalar(3).addScaledVector(fwd, 5), 0.2, 0.14, 0xe8f0ff, { drag: 5 });
    if (mine) for (const z of L) W.hit(z, 24 * W.mul(), W.center(z), fwd, 'pose', 'body', undefined, true);
    later(W, 1.3, () => { // the picture is ready
      const V = L.filter((z) => z.state !== 'dead'), n = L.length; if (!V.length) return; boom(W, 'rip', W.center(V[0]));
      for (const z of V) {
        const c = W.center(z), s = z.scale || 1, r = new V3(-fwd.z, 0, fwd.x); for (let q = -1; q <= 1; q++) for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5; W.glow.emit(c.clone().addScaledVector(r, (q * 0.2 + u * 0.35) * s).add(new V3(0, (0.55 - u * 1.3) * s, 0)), rndDir().multiplyScalar(0.3), 0.3 + i * 0.012, 0.13, 0xff1a20, { drag: 2 }); }
        g.fx.bleed(c, fwd, 22, 4.5); if (mine) W.hit(z, 320 * W.mul() * (1 + 0.12 * (n - 1)), c, fwd, null, Math.random() < 0.3 ? 'head' : 'body', 2.5);
      }
      if (mine && n >= 3) { const v = n * 15; g.addPoints(v); const rec = best('photo', n, 0); say(`${n} SMILES`, rec ? `+${v} · your biggest yet` : `+${v}`, '#f4ecd8'); if (g.shake < 0.25) g.shake = 0.25; }
    });
  };
  kinds.photo = {
    init: () => ({ ph: null }),
    fire: (W, mz, dir, fwd) => {
      const g = W.g, st = state(g.weapon), L = cone(W, g.player.pos, flat(fwd), 18, 0.8).slice(0, 14).map((q) => q.z); st.shot = 0; st.ph = { t: 0, tex: null }; st.wait = 1; if (g.fp) ODD.wantSnap = st;
      expose(W, mz, fwd, L, true); return L.map((z) => z.id);
    },
    remote: (W, mz, dir, m) => expose(W, mz, dir, byId(W, m.x), false),
    tick: (W, st, dt) => { if (st.ph) { st.ph.t += dt; if (st.ph.t > 2.5) st.ph = null; } const w = W.g.weapon; st.left = w.mag / SS.wdef(w).mag; },
  };

  // ------------------------------------------------------------------------------------------------------------------
  // DEAD BEAT
  // ------------------------------------------------------------------------------------------------------------------
  const BPM = 124, B = 60 / BPM;
  const discTex = () => lazy('discT', () => ctex(256, 256, (x, s) => { const c = s / 2; x.fillStyle = '#0a0a0c'; x.beginPath(); x.arc(c, c, c, 0, 7); x.fill(); for (let r = 44; r < 124; r += 1.6) { x.strokeStyle = `rgba(${120 + Math.random() * 60 | 0},${110 + Math.random() * 60 | 0},${130 + Math.random() * 60 | 0},${0.06 + Math.random() * 0.14})`; x.lineWidth = 0.8; x.beginPath(); x.arc(c, c, r, 0, 7); x.stroke(); } for (const a of [0.5, 0.5 + PI]) { const g = x.createConicGradient ? x.createConicGradient(a, c, c) : null; if (g) { g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.05, 'rgba(255,240,250,.22)'); g.addColorStop(0.1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(c, c, 124, 0, 7); x.fill(); } } x.fillStyle = '#a00f1e'; x.beginPath(); x.arc(c, c, 42, 0, 7); x.fill(); x.fillStyle = '#e8d8c0'; x.font = '900 17px Georgia, serif'; x.textAlign = 'center'; x.fillText('DEAD BEAT', c, c - 16); x.font = '700 9px Oswald, sans-serif'; x.fillText('33⅓ · SIDE B', c, c + 24); x.fillStyle = '#0a0a0c'; x.beginPath(); x.arc(c, c, 5, 0, 7); x.fill(); }));
  const discMat = () => lazy('discM', () => new THREE.MeshStandardMaterial({ map: discTex(), roughness: 0.22, metalness: 0.35, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: discTex(), emissiveIntensity: 0.18 }));
  guns.deadbeat = () => {
    const { g, k, m, anim, mesh, G, box, cyl, ball, ring, grp, live, done } = rig();
    k.grip(m.black, -0.045, -0.035, { w: 0.034, h: 0.1 }); k.guard(0.018, 0, -0.006, 0.026); k.trig(0.028, -0.005, m.chrome);
    k.rbox(0.158, 0.05, 0.2, 0.01, 0, 0.034, 0.02, m.leatherR); box(0.161, 0.005, 0.203, 0, 0.0585, 0.02, m.chrome); for (const a of [-1, 1]) for (const b of [-0.076, 0.116]) for (const y of [0.013, 0.055]) ball(0.0105, a * 0.074, y, b, m.chrome);
    k.stock(m.black, { w: 0.03, zf: -0.075, zb: -0.26, yt: 0.036, ytb: 0.03, yb: 0.012, ybb: -0.04 });
    // the turntable
    cyl(0.074, 0.074, 0.007, 0, 0.0645, 0.022, m.steel, g, 'y', 40); const disc = grp(0, 0.0695, 0.022); mesh(G('disc', () => new THREE.CircleGeometry(0.071, 48).rotateX(-PI / 2)), discMat(), 0, 0, 0, 0, 0, 0, disc); cyl(0.071, 0.071, 0.0022, 0, -0.0014, 0, m.black, disc, 'y', 40); cyl(0.0022, 0.0022, 0.012, 0, 0.076, 0.022, m.chrome);
    const ta = grp(-0.066, 0.078, -0.058); cyl(0.01, 0.011, 0.014, 0, -0.004, 0, m.chrome, ta); box(0.0042, 0.0042, 0.088, 0, 0.004, 0.044, m.chrome, ta); box(0.01, 0.006, 0.018, 0, 0.001, 0.094, m.black, ta); ball(0.0075, 0, 0.004, -0.012, m.steel, ta);
    // its speaker faces you: cloth, eight lamps for the streak
    box(0.146, 0.036, 0.004, 0, 0.034, -0.0815, lazy('cloth', () => std(0xffffff, 0.95, 0, { map: ctex(128, 32, (x, w, h) => { x.fillStyle = '#2a1c14'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 2) for (let j = 0; j < h; j += 2) { x.fillStyle = (i + j) % 4 ? '#8a6a48' : '#4a3424'; x.fillRect(i, j, 1, 1); } }) })));
    const lamps = []; for (let i = 0; i < 8; i++) lamps.push(box(0.012, 0.0062, 0.004, 0.0595 - i * 0.017, 0.0535, -0.0838, m.off));
    const cone2 = [0.04, -0.04].map((x) => { ring(0.0145, 0.0016, x, 0.031, -0.084, m.chrome); return ball(0.0125, x, 0.031, -0.082, m.black, g, 1, 1, 0.5); });
    // the horn: records leave through it
    cyl(0.0165, 0.0165, 0.06, 0, 0.036, 0.145, m.goldD, g, 'z', 18); mesh(G('horn', () => new THREE.LatheGeometry([[0.016, 0], [0.018, 0.06], [0.026, 0.12], [0.044, 0.165], [0.072, 0.19]].map(([a, b]) => new THREE.Vector2(a, b)), 30).rotateX(PI / 2)), lazy('hornM', () => std(0xc89038, 0.24, 0.85, { side: THREE.DoubleSide })), 0, 0.036, 0.17); ring(0.072, 0.0028, 0, 0.036, 0.36, m.gold); const thr = ball(0.03, 0, 0.036, 0.29, addM(0xff2a4a, 0.25)); live(thr, ...lamps, ...cone2); k.rbox(0.04, 0.018, 0.1, 0.005, 0, 0.011, 0.19, m.black);
    anim.push((dt, t, st) => {
      const n = st ? st.n : 0, ph = st ? (st.t % B) / B : (t % B) / B, hit = Math.exp(-ph * 7), a = st ? st.shot : 9;
      disc.rotation.y -= dt * (3.5 + n * 0.9) * (a < 0.16 ? -2 : 1); disc.visible = !(a < 0.13); ta.rotation.y = 0.62 + Math.sin(t * 2.2) * 0.012 - 0.3 * Math.exp(-a * 9); ta.rotation.x = -0.14 * Math.exp(-a * 8);
      lamps.forEach((l, i) => { l.material = i < n ? (n >= 8 ? (hit > 0.4 ? m.on : m.onR) : m.onR) : m.off; }); for (const c of cone2) c.scale.z = 0.5 + hit * (0.5 + n * 0.12); thr.material.opacity = 0.12 + hit * (0.12 + n * 0.07); thr.scale.setScalar(1 + hit * 0.25);
    });
    return done('deadbeat', [0, 0.128, -0.07], [0, 0.002, 0.18], [0, 0.07, 0.02], [0, 0.036, 0.37]);
  };
  const HEAT = [0xb8c0d0, 0xe8d8c0, 0xffd080, 0xffb048, 0xff8a30, 0xff6028, 0xff3a30, 0xff2050, 0xff20a0];
  KIND.vinyl = { speed: 29, grav: 0, life: 2.6, r: 0.36, color: 0xff2a4a, dmg: 135, odd: {
    mesh: () => { const o = new THREE.Group(), d = new THREE.Mesh(SS.geo('ogVin', () => new THREE.CylinderGeometry(0.16, 0.16, 0.012, 26)), lazy('vinS', () => std(0x0c0c10, 0.25, 0.4))), t = new THREE.Mesh(SS.geo('ogVinT', () => new THREE.CircleGeometry(0.158, 26).rotateX(-PI / 2).translate(0, 0.0075, 0)), discMat()); o.add(d, t); return o; },
    vis: (W, p, dt, dir) => { p.mesh.rotation.y += dt * 32; p.mesh.rotation.z = Math.sin(p.t * 9) * 0.12; const c = HEAT[p.n || 0]; for (let i = 0; i < 1 + (p.n > 3 ? 1 : 0); i++) W.glow.emit(p.pos.clone().addScaledVector(dir, -0.12 - i * 0.12), rndDir().multiplyScalar(0.15), 0.22 + (p.n || 0) * 0.025, 0.12 + (p.n || 0) * 0.022, c, { drag: 2 }); },
    zombie: (W, p, z, pt, dir) => {
      p.k = (p.k || 0) + 1; const n = p.n || 0; if (p.mine) W.hit(z, (p.C.dmg + n * 38) * W.mul(), pt, dir, n >= 4 && !z.boss ? 'dance' : null, null, 3); W.burst(pt, HEAT[n], 10 + n * 2, 2.6, 0.18, 0.35); W.g.fx.bleed(pt, dir, 9, 3.5); SS.Audio.wBoom('disc' + ((p.k - 1 + n) % 10), W.vol(pt), { x: pt.x, y: pt.y, z: pt.z });
      if (--p.pierce <= 0) { shards(W, pt); return 'stop'; }
      let b = null, bd = 8; for (const q of W.alive()) { if (p.hit.has(q)) continue; const d = Math.hypot(q.pos.x - z.pos.x, q.pos.z - z.pos.z); if (d < bd && W.g.clearLine(z.pos.x, z.pos.z, q.pos.x, q.pos.z)) { bd = d; b = q; } } // it skips on to the next one
      if (b) { const c = W.center(b); c.y *= 1.35; p.vel.copy(c.sub(p.pos).normalize().multiplyScalar(p.C.speed)); p.t = Math.min(p.t, 1.2); } return 'go';
    },
    wall: (W, p, w) => { const n = w.normal || UP; if (p.bounce-- <= 0) { shards(W, w.point); return 'stop'; } p.vel.addScaledVector(n, -2 * p.vel.dot(n)); if (n.y > 0.5) p.vel.y = Math.abs(p.vel.y) * 0.4; p.pos.copy(w.point).addScaledVector(n, 0.08); W.g.fx.spark(w.point, n); boom(W, 'tick', p.pos, 0.6); return 'go'; }, end: (W, p) => shards(W, p.pos),
  } };
  const shards = (W, p) => { for (let i = 0; i < 9; i++) W.glow.emit(p, rndDir().multiplyScalar(rand(1, 3.5)), rand(0.3, 0.6), 0.06, pick([0x40384a, 0xff2a4a, 0x706880]), { g: 0.9 }); boom(W, 'snap', p, 0.6); };
  const press = (W, mz, dir, mine, x) => { const n = x[0], c = n >= 8 ? 3 : 1; for (let i = 0; i < c; i++) { const p = W.spawn('vinyl', mz, dir.clone().applyAxisAngle(UP, (i - (c - 1) / 2) * 0.13), mine, i); if (p) { p.n = n; p.pierce = 2 + Math.ceil(n / 2); p.bounce = 1 + Math.floor(n / 2); } } };
  kinds.vinyl = {
    init: () => ({ n: 0, last: -9, idle: 0, beat: -1, pop: 9, miss: 9 }),
    fire: (W, mz, dir) => {
      const st = state(W.g.weapon), i = Math.round(st.t / B), off = Math.abs(st.t - i * B), on = off < (SS.Touch && SS.Touch.enabled ? 0.16 : 0.12) && i !== st.last;
      if (on) { const was = st.n; st.n = Math.min(8, st.n + 1); st.last = i; st.pop = 0; if (st.n === 8 && was < 8) { say('FULL SWING', 'three at a time', '#ff4a9a'); SS.Audio.wBoom('swing8', 0.8, 0); } else if (off < 0.035) say('PERFECT', `×${st.n}`, '#ffd080'); }
      else { if (st.n > 1) say('OFF BEAT', `×${st.n >> 1}`, '#8a90a0'); st.n >>= 1; st.miss = 0; SS.Audio.wBoom('scratch', 0.6, 0); }
      st.idle = 0; st.shot = 0; const x = [st.n, on ? 1 : 0]; press(W, mz, dir, true, x); if (st.n > 3) best('beat', st.n, 0); return x;
    },
    remote: (W, mz, dir, m) => press(W, mz, dir, false, m.x || [0, 0]),
    tick: (W, st, dt) => {
      const g = W.g, p = g.player; st.pop += dt; st.miss += dt; const i = Math.floor((st.t + 0.09) / B); if (i !== st.beat) { st.beat = i; if (!g.over && !g.isOut() && SS.Audio.ctx) SS.Audio.deadbeat(i, st.n, Math.max(0, i * B - st.t), B); }
      if (p.reloadT > 0 || !W.alive().length) st.idle = 0; else if ((st.idle += dt) > B * 3.2 && st.n > 0) { st.n--; st.idle = B * 2; }
      hud(st, g);
    },
  };
  let beatEl = null, beatOn = false;
  const hud = (st, g) => {
    const el = beatEl || (beatEl = document.getElementById('beat')); if (!el) return; const show = !g.isOut() && !g.over && !(g.player.reloadT > 0) && !(g.player.switchT > 0); if (show !== beatOn) { beatOn = show; el.classList.toggle('on', show); } if (!show) return;
    const k = (st.t % B) / B, c = '#' + HEAT[st.n].toString(16).padStart(6, '0'); if (el._c !== c) { el._c = c; el.style.setProperty('--c', c); }
    el.children[0].style.transform = `scale(${(1 + (1 - k) * 1.5).toFixed(3)})`; el.children[0].style.opacity = (0.15 + k * 0.75).toFixed(2); el.children[1].style.transform = `scale(${(1 + Math.exp(-k * 8) * 0.14 + Math.exp(-st.pop * 9) * 0.35).toFixed(3)})`; el.children[1].style.opacity = st.miss < 0.3 ? 0.2 : (0.45 + Math.exp(-st.pop * 6) * 0.55).toFixed(2); const t = st.n ? '×' + st.n : ''; if (el._t !== t) el.children[2].textContent = el._t = t;
  };

  // ------------------------------------------------------------------------------------------------------------------
  // THE CLAW
  // ------------------------------------------------------------------------------------------------------------------
  const clawKit = () => lazy('claw', () => {
    const tine = new THREE.Group(), geo = new THREE.CatmullRomCurve3([[0, 0, 0], [0.34, -0.16, 0], [0.5, -0.52, 0], [0.4, -0.86, 0], [0.13, -1.04, 0]].map((a) => new V3(...a))); void tine;
    const g = new THREE.TubeGeometry(geo, 18, 0.045, 7), p = g.attributes.position, c = new V3(); for (let i = 0; i <= 18; i++) { geo.getPointAt(i / 18, c); const s = 1.25 - 0.85 * (i / 18); for (let j = 0; j <= 7; j++) { const q = i * 8 + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * s, c.y + (p.getY(q) - c.y) * s, c.z + (p.getZ(q) - c.z) * s * 1.6); } } g.computeVertexNormals();
    return { tine: g, hub: new THREE.SphereGeometry(0.24, 20, 10, 0, TAU, 0, PI / 2), cup: new THREE.CylinderGeometry(0.24, 0.2, 0.1, 20).translate(0, -0.05, 0), post: new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10).translate(0, 0.42, 0), rope: new THREE.CylinderGeometry(0.014, 0.014, 1, 6).translate(0, 0.5, 0), chrome: std(0xd0d6de, 0.16, 0.9, { emissive: 0x181a1e }), red: std(0xb01220, 0.3, 0.2) };
  });
  const clawMesh = () => { const K = clawKit(), o = new THREE.Group(), T = []; o.add(new THREE.Mesh(K.hub, K.red), new THREE.Mesh(K.cup, K.chrome), new THREE.Mesh(K.post, K.chrome)); const rope = new THREE.Mesh(K.rope, K.chrome); rope.position.y = 0.6; rope.scale.y = 12; o.add(rope); for (let i = 0; i < 3; i++) { const a = new THREE.Group(), b = new THREE.Group(); a.rotation.y = (i / 3) * TAU; b.position.set(0.12, -0.06, 0); b.add(new THREE.Mesh(K.tine, K.chrome)); a.add(b); o.add(a); T.push(b); } o.traverse((q) => { q.castShadow = true; q.userData.noCollide = q.userData.noFuse = true; }); return { o, set: (k) => { for (const b of T) b.rotation.z = k * 0.75; } }; }; // (k: how far open)
  guns.claw = () => {
    const { g, k, m, anim, mesh, G, box, cyl, ball, ring, grp, live, done } = rig();
    k.grip(m.black, -0.04, -0.035, { w: 0.034, h: 0.1 }); k.guard(0.018, 0, 0.0, 0.026); k.trig(0.028, 0.001, m.onR);
    k.rbox(0.13, 0.055, 0.12, 0.008, 0, 0.038, -0.02, m.black); box(0.133, 0.004, 0.123, 0, 0.066, -0.02, m.chrome); const deck = grp(0, 0.068, -0.02); // the panel you play it on
    mesh(G('deck', () => new THREE.PlaneGeometry(0.128, 0.118).rotateX(-PI / 2).rotateY(PI)), lazy('deckM', () => std(0xffffff, 0.4, 0.1, { emissive: 0xffffff, emissiveIntensity: 0.25, map: ctex(256, 236, (x, w, h) => { x.fillStyle = '#18060e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d8246a'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#d8246a'; for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(170, 96); const a = (i / 16) * TAU; x.arc(170, 96, 74, a, a + 0.18); x.fill(); } x.fillStyle = '#18060e'; x.beginPath(); x.arc(170, 96, 44, 0, 7); x.fill(); x.fillStyle = '#f0e0c8'; x.font = '900 25px Oswald, Impact, sans-serif'; x.textAlign = 'center'; x.fillText('EVERYBODY WINS', w / 2, 212); x.font = '700 15px Oswald, sans-serif'; x.fillText('1 PLAY', 62, 54); }) })), 0, 0.0008, 0, 0, 0, 0, deck).material.emissiveMap = lazy('deckM').map;
    const stick = grp(-0.021, 0, 0.011, deck); cyl(0.013, 0.016, 0.008, 0, 0.004, 0, m.rubber, stick); cyl(0.0042, 0.0042, 0.05, 0, 0.028, 0, m.chrome, stick); ball(0.0145, 0, 0.058, 0, m.red, stick); const btn = cyl(0.013, 0.013, 0.01, 0.034, 0.005, 0.004, addM(0xff3a6a, 0.9), deck); live(btn); btn.material.blending = THREE.NormalBlending; ring(0.0142, 0.002, 0.034, 0.002, 0.004, m.chrome, deck, PI / 2);
    // the glass case with the prizes
    box(0.114, 0.064, 0.1, 0, 0.074, 0.096, m.glass); for (const a of [-1, 1]) for (const b of [0.046, 0.146]) box(0.006, 0.066, 0.006, a * 0.056, 0.074, b, m.chrome); box(0.12, 0.008, 0.108, 0, 0.108, 0.096, m.red); box(0.12, 0.03, 0.108, 0, 0.028, 0.096, m.black);
    const cols = [0xc01828, 0xd8a020, 0x2a6ac0, 0x3a9a50, 0x8a3ab0, 0xe0dcd0]; for (let i = 0; i < 13; i++) { const x = -0.038 + (i % 4) * 0.0255 + ((i / 4) | 0) % 2 * 0.008, y = 0.054 + ((i / 8) | 0) * 0.019, z = 0.066 + (((i % 8) / 4) | 0) * 0.036 + (i % 3) * 0.006; ball(0.0125, x, y, z, lazy('cap' + (i % 6), () => std(cols[i % 6], 0.25, 0.05))); } ball(0.011, 0.012, 0.09, 0.09, m.bone, g, 1, 0.95, 1.05);
    // a crane arm for a barrel, a small claw on the end of it
    for (const [x, y] of [[-0.018, 0.016], [0.018, 0.016], [0, 0.046]]) cyl(0.0045, 0.0045, 0.24, x, y + 0.012, 0.26, m.chrome, g, 'z', 8); for (let i = 0; i < 7; i++) { const z = 0.16 + i * 0.034; box(0.0032, 0.0032, 0.05, 0.009, 0.043, z, m.steel, g, 0, i % 2 ? 0.0 : 0.0, 0); ring(0.022, 0.002, 0, 0.038, z, m.steel, g, 0, 0, 0, TAU); }
    cyl(0.02, 0.026, 0.03, 0, 0.038, 0.39, m.red, g, 'z', 16); const tn = []; for (let i = 0; i < 3; i++) { const a = grp(0, 0.038, 0.4); a.rotation.z = (i / 3) * TAU + PI / 2; const b = grp(0.014, 0, 0, a); mesh(G('tn', () => { const q = clawKit().tine.clone(); return q.rotateX(-PI / 2).scale(0.085, 0.085, 0.085); }), m.chrome, 0, 0, 0, 0, 0, 0, b); tn.push(b); }
    k.stock(m.redD, { w: 0.034, zf: -0.075, zb: -0.26, yt: 0.045, ytb: 0.034, yb: 0.014, ybb: -0.045 }); k.rbox(0.05, 0.02, 0.09, 0.005, 0, 0.006, 0.19, m.black);
    anim.push((dt, t, st) => { const a = st ? st.shot : 9; stick.rotation.x = 0.35 * Math.exp(-a * 5) + Math.sin(t * 1.7) * 0.03; stick.rotation.z = Math.sin(t * 1.1) * 0.05 + 0.3 * Math.exp(-a * 7); btn.material.color.setHex(Math.sin(t * 6) > 0 ? 0xff3a6a : 0x7a1030); btn.position.y = a < 0.15 ? 0.002 : 0.005; const o = a < 0.25 ? 0.7 : a < 1.2 ? -0.15 : 0.25 + Math.sin(t * 2) * 0.08; for (const b of tn) b.rotation.y += (-o * 0.7 - b.rotation.y) * Math.min(1, dt * 14); });
    return done('claw', [0, 0.152, -0.05], [0, -0.004, 0.19], [0.05, 0.06, 0.09], [0, 0.038, 0.46]);
  };
  const PRIZE = [ // [weight, colour, what it says, what it does]
    [34, 0xc02030, (g, n) => { g.addPoints(n); return `+${n}`; }, () => pick([80, 120, 160, 200, 250])], [10, 0xe0dcd0, (g) => { const p = g.player; p.hp = Math.min(p.maxHp, p.hp + 50); return '+50 HEALTH'; }], [16, 0x2a6ac0, (g) => { const w = g.weapon, d = SS.wdef(w); w.mag = Math.min(d.mag, w.mag + 2); w.reserve += 2; return 'TWO FREE PLAYS'; }],
    [14, 0x3a9a50, (g) => { for (const w of g.player.weapons) if (w && !SS.WEAPONS[w.type].melee) { const d = SS.wdef(w); w.reserve = Math.min(d.reserve, w.reserve + d.mag); } return 'AMMO FOR EVERYTHING'; }], [7, 0x8a3ab0, (g) => { g.fury = Math.max(g.fury || 0, 10); return 'DOUBLE DAMAGE'; }], [6, 0xd86a20, (g) => { g.bounty = Math.max(g.bounty || 0, 15); return 'DOUBLE POINTS'; }], [2.5, 0xffc83c, (g) => { g.addPoints(1000); return '+1000'; }]];
  const prize = (W, x, z) => { // a plastic ball falls out of the claw, hops over to you and pops open
    const g = W.g; let r = Math.random() * PRIZE.reduce((a, q) => a + q[0], 0), P = PRIZE[0]; for (const q of PRIZE) { r -= q[0]; if (r < 0) { P = q; break; } } const gold = P[1] === 0xffc83c;
    const o = new THREE.Group(), cg = SS.geo('ogCapT', () => new THREE.SphereGeometry(0.13, 18, 9, 0, TAU, 0, PI / 2)), a = new THREE.Mesh(cg, lazy('pz' + P[1], () => std(P[1], 0.2, gold ? 0.8 : 0.05, { emissive: P[1], emissiveIntensity: 0.3 }))), b = new THREE.Mesh(cg, lazy('pzc', () => std(0xeef2f4, 0.1, 0.1, { transparent: true, opacity: 0.6 }))); b.rotation.x = PI; o.add(a, b); o.position.set(x, 2.3, z); g.scene.add(o); let v = 0, hop = 0;
    run(W, 6, (t, dt) => {
      const p = g.player.pos, dx = p.x - o.position.x, dz = p.z - o.position.z, d = Math.hypot(dx, dz); v -= 14 * dt; o.position.y += v * dt; if (o.position.y < 0.13) { o.position.y = 0.13; v = hop++ < 1 ? 3.6 : 3.1; boom(W, 'tick', o.position, 0.7); }
      if (hop > 0) { const s = Math.min(d, (4 + t * 5) * dt); o.position.x += (dx / (d || 1)) * s; o.position.z += (dz / (d || 1)) * s; } o.rotation.x += dt * 7; o.rotation.z += dt * 4; if (Math.random() < 0.4) W.glow.emit(o.position, new V3(0, 0.4, 0), 0.4, 0.08, P[1], { drag: 1 });
      if (hop > 0 && d < 0.75) { const txt = P[2](g, P[3] ? P[3]() : 0); say(txt, gold ? 'the good one' : 'prize', '#' + P[1].toString(16).padStart(6, '0')); SS.Audio.wBoom(gold ? 'win' : 'prize', 0.9, 0); W.burst(o.position, P[1], 20, 2.4, 0.18, 0.5); return false; }
    }, () => g.scene.remove(o));
  };
  const drop = (W, x, mine) => { // x: [x, z, slipped, ids of the ones it got]
    const g = W.g, px = x[0], pz = x[1], L = byId(W, x.slice(3)), C = clawMesh(), hold = L.filter((z) => !z.boss), bossL = L.filter((z) => z.boss), off = hold.map((z, i) => ({ z, a: (i / Math.max(1, hold.length)) * TAU, r: hold.length > 1 ? 0.34 : 0, y: 0, v: 0, slip: i === x[2], down: false, sx: z.pos.x, sz: z.pos.z }));
    C.o.position.set(px, 8, pz); C.o.scale.setScalar(1.15); C.set(1); g.scene.add(C.o); const at = new V3(px, 1, pz); boom(W, 'clawDown', at); W.ring(at, 0xff4aa0, 1.6); let phase = 0, hy = 8;
    const slam = (q) => { q.down = true; const z = q.z, c = new V3(z.pos.x, 0.2, z.pos.z); boom(W, 'splatDown', c); g.fx.dirtBurst(c, 16); g.fx.floorSplat(c.x, c.z, 1.7); g.fx.bleed(new V3(c.x, 0.4, c.z), UP, 24, 5); const d = Math.hypot(c.x - g.camera.position.x, c.z - g.camera.position.z); g.shake = Math.max(g.shake, clamp(0.55 - d / 24, 0, 0.5)); if (!mine) return; const D = 560 * W.mul(); if (z.state !== 'dead') W.hit(z, D, c.clone().setY(1), new V3(rand(-0.3, 0.3), 1, rand(-0.3, 0.3)).normalize(), 'daze', 'body', 1.5); for (const o of W.alive()) if (!L.includes(o) && Math.hypot(o.pos.x - c.x, o.pos.z - c.z) < 1.7) W.hit(o, D * 0.55, W.center(o), new V3(o.pos.x - c.x, 0.5, o.pos.z - c.z).normalize(), 'stun', 'body', 2); };
    run(W, 2.6, (t, dt) => {
      if (t < 0.3) hy = 8 - ease(t / 0.3) * 6.1; else if (t < 0.42) { if (!phase) { phase = 1; boom(W, 'clawShut', at); g.fx.spark(new V3(px, 1.2, pz), UP); if (mine) { for (const q of off) W.hit(q.z, Math.min(60 * W.mul(), q.z.hp * 0.3), W.center(q.z), UP, 'claw', 'body', 3, true); for (const z of bossL) W.hit(z, 520 * W.mul(), part(z, 'chest'), UP, 'stun', 'head', 2); } } C.set(1 - ((t - 0.3) / 0.12) * 1.15); } else if (t < 1.42) hy = 1.9 + smooth(0.42, 1.05, t) * 2.15 + Math.sin(t * 26) * 0.02; else { if (phase === 1) { phase = 2; boom(W, 'clawOpen', at); if (mine && hold.length && Math.random() < 0.62) prize(W, px, pz); } C.set(clamp((t - 1.42) / 0.1, 0, 1)); hy = 4.05 + smooth(1.6, 2.4, t) * 7; }
      C.o.position.set(px + Math.sin(t * 5) * 0.06 * smooth(0.4, 1, t), hy, pz); C.o.rotation.y = smooth(0.4, 1.4, t) * 1.4;
      for (const q of off) { // the ones it holds hang from it; then they do not
        const z = q.z; if (q.gone) continue; const s = z.scale || 1, let1 = t > 1.45 || (q.slip && t > 0.86) || (z.state === 'dead' && !q.fall); if (t < 0.36) continue; if (!q.fall && let1) { q.fall = true; q.v = 0; if (q.slip) boom(W, 'oops', at); }
        if (!q.fall) { q.y = Math.max(0, hy - 0.95 - 1.3 * s); if (g.isHost && z.state !== 'dead') { z.pos.x += (px + Math.cos(q.a) * q.r - z.pos.x) * Math.min(1, dt * 9); z.pos.z += (pz + Math.sin(q.a) * q.r - z.pos.z) * Math.min(1, dt * 9); z.freezeT = Math.max(z.freezeT || 0, 0.2); } z.root.rotation.z = Math.sin(t * 13 + q.a * 3) * 0.16; if (z.J && z.J.thL) { z.J.thL.rotation.x = Math.sin(t * 17 + q.a) * 0.7; z.J.thR.rotation.x = -z.J.thL.rotation.x; } }
        else if (!q.down) { q.v += 26 * dt; q.y -= q.v * dt; z.root.rotation.x = Math.min(1.3, z.root.rotation.x + dt * 5); if (g.isHost && z.state !== 'dead') z.freezeT = Math.max(z.freezeT || 0, 0.2); if (q.y <= 0) { q.y = 0; slam(q); z.root.rotation.z = 0; if (z.state !== 'dead') z.root.rotation.x = 0; q.gone = true; z.root.position.y = 0; continue; } }
        z.root.position.y = q.y;
      }
    }, () => { for (const q of off) if (!q.gone) { q.z.root.position.y = 0; q.z.root.rotation.x = q.z.root.rotation.z = 0; } g.scene.remove(C.o); });
  };
  kinds.claw = {
    fire: (W, mz, dir, fwd) => {
      const g = W.g, st = state(g.weapon), { z, wall } = W.firstTarget(g.camera.position, fwd, 26), f = flat(fwd), q = z ? z.pos.clone() : wall.point.clone().addScaledVector(f, -0.6); st.shot = 0;
      const L = W.alive().map((o) => ({ o, d: Math.hypot(o.pos.x - q.x, o.pos.z - q.z) })).filter((a) => a.d < 1.75 && a.o.type !== 'hand').sort((a, b) => a.d - b.d).slice(0, 3).map((a) => a.o), n = L.filter((o) => !o.boss).length; if (L.length > 1 && z) { q.x = L.reduce((a, o) => a + o.pos.x, 0) / L.length; q.z = L.reduce((a, o) => a + o.pos.z, 0) / L.length; }
      const x = [r2(q.x), r2(q.z), n > 1 && Math.random() < 0.3 ? n - 1 : -1, ...L.map((o) => o.id)]; drop(W, x, true); W.muzzle(mz, dir, 0xff4aa0); return x;
    },
    remote: (W, mz, dir, m) => { if (m.x) drop(W, m.x, false); },
  };

  // ------------------------------------------------------------------------------------------------------------------
  // DEAR JOHN
  // ------------------------------------------------------------------------------------------------------------------
  const LETTERS = [
    ['Dear John,', 'I write because you', 'do not. They are at', 'the door again and', 'ask for you by name.', 'I said you moved.', 'They did not.', 'Yours, for now'],
    ['Dear John,', 'the neighbours wave', 'at me every night.', 'All of their hands,', 'and none of the rest.', 'Please bring milk.', 'Love, Mother'],
    ['Dear John,', 'you left a light on.', 'I know because I can', 'see you from here.', 'Do not turn round.', 'Warmly, me'],
    ['Dear John,', 'we regret to inform', 'you that you are not', 'dead enough for us.', 'Please try again.', 'Sincerely, The Dead'],
    ['Dear John,', 'the house is quiet', 'since the funeral.', 'It was a lovely one.', 'You looked well.', 'Supper is cold now', 'and so am I. Hurry.', 'Forever, Joan'],
    ['Dear John,', 'thank you for the', 'flowers. They grew', 'straight through me.', 'I can hear you walk', 'on top of us. Stop.', 'Below you, everyone'],
  ];
  const paper = () => lazy('paper', () => { const c = SS.canvas(256, 208, () => {}), t = new THREE.CanvasTexture(c); t.anisotropy = 4; return { c, t, m: new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.3 }) }; });
  const drawPaper = (L, ln, ch) => { // the last lines of the letter; the one being typed is at the bottom
    const P = paper(), x = P.c.getContext('2d'), w = 256, h = 208; x.fillStyle = '#e4d9bf'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(110,70,30,.1)'; x.beginPath(); x.arc(206, 40, 27, 0, 7); x.arc(206, 40, 22, 0, 7, true); x.fill(); x.fillStyle = 'rgba(110,10,14,.65)'; x.beginPath(); x.ellipse(22, 178, 9, 7, 0.5, 0, 7); x.fill(); x.beginPath(); x.arc(38, 190, 3, 0, 7); x.fill();
    x.font = '700 20.5px "Courier New", Courier, monospace'; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; for (let i = 0; i < 6; i++) { const q = ln - i; if (q < 0) break; const s = i ? L[q] : L[q].slice(0, ch), y = h - 22 - i * 30; x.fillStyle = q % 3 === 2 ? '#8a0e14' : '#1c1613'; for (let k = 0; k < s.length; k++) x.fillText(s[k], 8 + k * 11.7, y + ((k * 7 + q * 3) % 3) - 1); } P.t.needsUpdate = true;
  };
  guns.dearjohn = () => {
    const { g, k, m, anim, mesh, G, box, cyl, ball, ring, grp, live, done } = rig(); if (!once.paper) drawPaper(LETTERS[0], 2, 12);
    k.grip(m.walnut, -0.044, -0.03, { w: 0.034, h: 0.1 }); k.guard(0.018, 0, -0.004, 0.03); k.trig(0.032, -0.003, m.chrome); k.stock(m.walnut, { w: 0.036, zf: -0.08, zb: -0.28, yt: 0.03, ytb: 0.026, yb: 0.004, ybb: -0.05 });
    k.shape([[-0.095, 0.004], [0.08, 0.004], [0.08, 0.072, 0.012], [0.03, 0.078, 0.01], [-0.02, 0.05, 0.01], [-0.095, 0.03, 0.006]], 0.156, m.black, { b: 0.006 }); // the body, stepping up from you
    for (const s of [-1, 1]) box(0.003, 0.004, 0.16, s * 0.0795, 0.012, -0.008, m.gold); const nm = mesh(G('djN', () => new THREE.PlaneGeometry(0.08, 0.014).rotateY(PI)), lazy('djNm', () => new THREE.MeshBasicMaterial({ transparent: true, map: ctex(256, 45, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#d8aa48'; x.font = 'italic 900 34px Georgia, serif'; x.textAlign = 'center'; x.fillText('Dear John', w / 2, 34); }) })), 0, 0.0655, 0.012, -0.5); void nm;
    // thirty-six keys and thirteen type bars, instanced: only the one being struck moves
    const keys = [], inst = (geo, mat, n) => { const o = new THREE.InstancedMesh(geo, mat, n); o.castShadow = false; o.frustumCulled = false; o.userData.noProbe = true; g.add(o); return o; }, D = new THREE.Object3D();
    const caps = inst(G('djK', () => new THREE.CylinderGeometry(0.0058, 0.0058, 0.0034, 12)), lazy('keyM', () => std(0xffffff, 0.3, 0.1)), 36), rims = inst(G('djR', () => new THREE.TorusGeometry(0.0058, 0.0008, 5, 14).rotateX(PI / 2).translate(0, 0.0014, 0)), m.chrome, 36), kc = [new THREE.Color(0x15110f), new THREE.Color(0x7a0e14)];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { keys.push({ x: 0.0615 - i * 0.0148 - (r % 2) * 0.0045, y: 0.0395 + r * 0.0056, z: -0.088 + r * 0.0165, d: 0 }); caps.setColorAt(keys.length - 1, kc[(r * 9 + i) % 5 === 3 ? 1 : 0]); }
    const setKey = (i) => { const q = keys[i]; D.position.set(q.x, q.y - 0.0045 * q.d, q.z); D.rotation.set(0, 0, 0); D.updateMatrix(); caps.setMatrixAt(i, D.matrix); rims.setMatrixAt(i, D.matrix); }; keys.forEach((_, i) => setKey(i));
    const bars = [], bm = inst(G('djB', () => new THREE.BoxGeometry(0.0018, 0.0018, 0.034).translate(0, 0, 0.017)), m.steel, 13); for (let i = 0; i < 13; i++) { const a = (i / 12) * PI; bars.push({ x: Math.cos(a) * 0.034, z: 0.018 + Math.sin(a) * 0.018, r: -(Math.cos(a) * 0.9), d: 0 }); }
    const setBar = (i) => { const b = bars[i]; D.position.set(b.x, 0.066, b.z); D.rotation.set(-1.2 * Math.sin(Math.min(1, b.d) * PI * 0.5), b.r, 0, 'YXZ'); D.updateMatrix(); bm.setMatrixAt(i, D.matrix); }; bars.forEach((_, i) => setBar(i));
    for (const s of [-1, 1]) { cyl(0.0195, 0.0195, 0.007, s * 0.055, 0.081, 0.032, m.blackM, g, 'y', 22); cyl(0.0205, 0.0205, 0.0014, s * 0.055, 0.0855, 0.032, m.chrome, g, 'y', 22); cyl(0.0035, 0.0035, 0.004, s * 0.055, 0.088, 0.032, m.red, g, 'y', 10); }
    const car = grp(0, 0.099, 0.058); cyl(0.0145, 0.0145, 0.178, 0, 0, 0, m.rubber, car, 'x', 22); for (const s of [-1, 1]) { cyl(0.0105, 0.0105, 0.014, s * 0.097, 0, 0, m.black, car, 'x', 16); cyl(0.017, 0.017, 0.006, s * 0.09, 0, 0, m.chrome, car, 'x', 18); } box(0.17, 0.007, 0.016, 0, -0.018, 0.004, m.steel, car); const lev = box(0.0035, 0.0035, 0.045, 0.092, 0.014, -0.02, m.chrome, car, 0.3);
    const pg = mesh(G('djP', () => { const q = new THREE.PlaneGeometry(0.142, 0.115, 1, 8).translate(0, 0.0575, 0), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, 0.006 + y * y * 2.6); } q.rotateY(PI); q.computeVertexNormals(); return q; }), paper().m, 0, 0.01, -0.0085, 0.24, 0, 0, car); pg.castShadow = false; pg.userData.noProbe = true; live(pg, lev); box(0.15, 0.0028, 0.0028, 0, 0.021, -0.013, m.chrome, car);
    // the barrel jacket
    cyl(0.021, 0.021, 0.3, 0, 0.036, 0.23, m.blackM, g, 'z', 18); for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + (r % 2) * 0.5; ball(0.0052, Math.cos(a) * 0.0198, 0.036 + Math.sin(a) * 0.0198, 0.12 + r * 0.043, m.rubber, g, 1, 1, 1.5); } cyl(0.012, 0.012, 0.04, 0, 0.036, 0.395, m.steel, g, 'z', 14); cyl(0.024, 0.021, 0.022, 0, 0.036, 0.378, m.gold, g, 'z', 18); k.rbox(0.042, 0.022, 0.11, 0.006, 0, 0.007, 0.19, m.walnut); ball(0.011, 0.07, 0.069, 0.066, m.gold, g); // the little bell
    let kk = 0; anim.push((dt, t, st) => {
      const a = st ? st.shot : 9, fresh = a < 0.05; if (fresh && st && st.nk !== kk) { kk = st.nk; keys[(kk * 7) % 36].d = 1; bars[(kk * 5) % 13].d = 1; } let mv = 0; keys.forEach((q, i) => { if (q.d > 0) { q.d = Math.max(0, q.d - dt * 11); setKey(i); mv = 1; } }); bars.forEach((q, i) => { if (q.d > 0) { q.d = Math.max(0, q.d - dt * 12); setBar(i); mv = 1; } }); if (mv) caps.instanceMatrix.needsUpdate = rims.instanceMatrix.needsUpdate = bm.instanceMatrix.needsUpdate = true;
      const cx = st ? (st.ret > 0 ? 0 : (st.ch || 0) / 20) * 0.056 - 0.028 : 0; car.position.x += (cx - car.position.x) * Math.min(1, dt * (st && st.ret > 0 ? 9 : 26)); if (st && st.ret > 0) lev.rotation.y = Math.sin(clamp(st.ret / 0.3, 0, 1) * PI) * 0.7; else lev.rotation.y = 0;
    });
    return done('dearjohn', [0, 0.232, -0.04], [0, -0.002, 0.19], [0.055, 0.086, 0.032], [0, 0.036, 0.42]);
  };
  const glyph = (c) => lazy('gl' + c, () => new THREE.SpriteMaterial({ transparent: true, depthWrite: false, map: ctex(64, 64, (x) => { x.font = '900 54px "Courier New", Courier, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = 'rgba(10,6,4,.85)'; x.strokeText(c, 32, 34); x.fillStyle = '#f4e8cc'; x.fillText(c, 32, 34); }) }));
  const letterAt = (W, c, p, v, life = 0.7, s = 0.24) => { const g = W.g, S = W.sprs || (W.sprs = []); let o = S.find((q) => !q.visible); if (!o) { if (S.length > (SS.mobile ? 40 : 90)) return; o = new THREE.Sprite(glyph(c)); o.userData.noCollide = o.userData.noFuse = true; g.scene.add(o); S.push(o); } o.material = glyph(c); o.visible = true; o.position.copy(p); run(W, life, (t, dt) => { v.y -= 2.4 * dt; o.position.addScaledVector(v, dt); o.scale.setScalar(s * Math.min(1, t * 14) * Math.min(1, (life - t) * 5) + 0.001); }, () => { o.visible = false; }); };
  const sweep = (W, P, f, mine, txt) => { // the carriage comes back: one line, straight through the room
    const g = W.g, o = new V3(P.x, 1.25, P.z), a0 = Math.atan2(f.x, f.z); boom(W, 'return', o); const R = 10, seen = new Set(); let next = 0;
    const sh = new THREE.Mesh(SS.geo('ogArc', () => new THREE.RingGeometry(0.965, 1, 60, 1, PI / 2 - 1.2, 2.4).rotateX(PI / 2)), addM(0xffe8c0, 0.95, { side: THREE.DoubleSide })); sh.position.copy(o); sh.rotation.y = a0 - 0; sh.userData.noCollide = true; g.scene.add(sh);
    run(W, 0.36, (t) => {
      const r = 0.6 + (t / 0.36) * R; sh.scale.set(r, 1, r); sh.material.opacity = 0.95 * (1 - t / 0.36); while (next < t * 60) { const u = (next++ % 22) / 21 - 0.5, a = a0 + u * 2.3; letterAt(W, txt[Math.floor(Math.random() * txt.length)] || 'x', new V3(o.x + Math.sin(a) * r, o.y + rand(-0.15, 0.15), o.z + Math.cos(a) * r), new V3(Math.sin(a) * 5, rand(0, 1), Math.cos(a) * 5), 0.5, 0.2); }
      if (mine) for (const { z, d } of cone(W, P, f, r, 0.32)) { if (seen.has(z)) continue; seen.add(z); const c = W.center(z); W.hit(z, 250 * W.mul(), c.setY(1.25 * (z.scale || 1)), f, 'stun', d < 5 && Math.random() < 0.35 ? 'head' : 'body', 2.5); push(W, z, (z.pos.x - P.x) / (d || 1) * 6, (z.pos.z - P.z) / (d || 1) * 6); }
    }, () => { g.scene.remove(sh); sh.material.dispose(); });
  };
  const post = (W, P, mine) => { // the letter is finished: a storm of paper
    const g = W.g, o = new V3(P.x, 0, P.z), n = SS.mobile ? 26 : 64, geo = SS.geo('ogSheet', () => new THREE.PlaneGeometry(0.2, 0.26)), mat = lazy('sheetM', () => std(0xe4d9bf, 0.9, 0, { side: THREE.DoubleSide, emissive: 0x3a3428 })), I = new THREE.InstancedMesh(geo, mat, n), T = new THREE.Object3D(), L = []; I.frustumCulled = false; I.userData.noCollide = I.userData.noFuse = true; g.scene.add(I); for (let i = 0; i < n; i++) L.push({ a: rand(0, TAU), r: rand(0.4, 1.4), h: rand(0.3, 2.4), w: rand(5, 11), s: rand(4, 13), k: rand(4, 9) });
    boom(W, 'posted', o); W.ring(o, 0xffe8c0, 11); const seen = new Set(); run(W, 2.0, (t) => { const e = ease(t / 0.9); L.forEach((q, i) => { const r = q.r + e * q.k * 1.3, a = q.a + t * q.w * (1 - e * 0.6); T.position.set(o.x + Math.cos(a) * r, Math.max(0.03, q.h + Math.sin(t * 5 + i) * 0.3 - Math.max(0, t - 1) * 2.2), o.z + Math.sin(a) * r); T.rotation.set(t * q.s, a, t * q.s * 0.7); T.scale.setScalar(Math.min(1, (2 - t) * 3)); T.updateMatrix(); I.setMatrixAt(i, T.matrix); }); I.instanceMatrix.needsUpdate = true; if (mine && t < 0.9) for (const z of W.alive()) { const d = Math.hypot(z.pos.x - o.x, z.pos.z - o.z); if (seen.has(z) || d > e * 12) continue; seen.add(z); g.fx.bleed(W.center(z), new V3(z.pos.x - o.x, 0.4, z.pos.z - o.z).normalize(), 20, 4.5); W.hit(z, (z.boss ? 1100 : 900) * W.mul(), W.center(z), new V3(z.pos.x - o.x, 0.3, z.pos.z - o.z).normalize(), 'daze', Math.random() < 0.4 ? 'head' : 'body', 2); } }, () => { g.scene.remove(I); I.dispose(); });
  };
  kinds.type = {
    init: () => ({ L: (Math.random() * LETTERS.length) | 0, ln: 0, ch: 0, nk: 0, ret: 0, sent: 0, fresh: true }),
    fire: (W, mz, dir, fwd) => {
      const g = W.g, st = state(g.weapon), T = LETTERS[st.L], cam = g.camera, sp = 0.016 * (g.ads > 0.5 ? 0.5 : 1) * (1 + g.player.bloom * 0.4), d = fwd.clone().add(new V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(sp)).normalize(), h = ray(W, cam.position, d, 55), x = [arr(h.point)]; st.shot = 0; st.nk++;
      while (T[st.ln][st.ch] === ' ') st.ch++; const c = T[st.ln][st.ch] || '.'; st.ch++; g.fx.tracer(mz, h.point, 0xf4e4c0); x.push(c); letterAt(W, c, h.point.clone().addScaledVector(d, -0.15), new V3(rand(-0.6, 0.6), rand(1, 1.9), rand(-0.6, 0.6)).addScaledVector(d, -0.8)); // the letter it typed
      if (h.z) W.hit(h.z, 58 * W.mul() * (h.part === 'head' ? 2.3 : 1), h.point, d, null, h.part); else if (h.wall.hit) { g.fx.decal('hole', h.point, h.wall.normal, rand(0.05, 0.08)); g.fx.spark(h.point, h.wall.normal); }
      if (st.ch >= T[st.ln].length) { // the end of the line
        const P = g.player.pos.clone(), f = flat(fwd); st.ret = 0.3; SS.Audio.wBoom('margin', 0.9, 0); x.push(1); sweep(W, P, f, true, T[st.ln].replace(/ /g, '')); g.shake = Math.max(g.shake, 0.3); g.player.fireCd = Math.max(g.player.fireCd, 0.2);
        if (++st.ln >= T.length) { st.sent++; x[2] = 2; later(W, 0.25, () => post(W, g.player.pos.clone(), true)); g.addPoints(200); const D = SS.Save && SS.Save.data; let tot = st.sent; if (D) { D.odd = D.odd || {}; tot = D.odd.letters = (D.odd.letters || 0) + 1; } say('LETTER SENT', `+200 · your ${tot}${tot % 10 === 1 && tot % 100 !== 11 ? 'st' : tot % 10 === 2 && tot % 100 !== 12 ? 'nd' : tot % 10 === 3 && tot % 100 !== 13 ? 'rd' : 'th'}`, '#f0e2c4'); st.ln = 0; st.L = (st.L + 1 + ((Math.random() * (LETTERS.length - 1)) | 0)) % LETTERS.length; }
        st.ch = 0;
      }
      drawPaper(LETTERS[st.L], st.ln, st.ch); return x;
    },
    remote: (W, mz, dir, m) => { const x = m.x; if (!x) return; const e = vec(x[0]); W.g.fx.tracer(mz, e, 0xf4e4c0); letterAt(W, x[1] || 'x', e, new V3(rand(-0.6, 0.6), rand(1, 1.9), rand(-0.6, 0.6))); if (x[2]) { const P = owner(W, m.by) || mz; sweep(W, P.clone(), flat(dir), false, 'dearjohn'); if (x[2] === 2) later(W, 0.25, () => post(W, P.clone(), false)); } },
    tick: (W, st, dt) => { st.ret = Math.max(0, st.ret - dt); if (st.fresh) { st.fresh = false; drawPaper(LETTERS[st.L], st.ln, st.ch); } },
  };

  // ------------------------------------------------------------------------------------------------------------------
  // CATCH OF THE DAY
  // ------------------------------------------------------------------------------------------------------------------
  const hookGeo = () => SS.geo('ogHook', () => { const c = new THREE.CatmullRomCurve3([[0, 0, -0.16], [0, 0, 0.05], [0, -0.03, 0.12], [0, -0.09, 0.13], [0, -0.13, 0.08], [0, -0.12, 0.02]].map((a) => new V3(...a))); return new THREE.TubeGeometry(c, 22, 0.011, 7); });
  guns.catchofday = () => {
    const { g, k, m, anim, mesh, G, box, cyl, ball, ring, grp, done } = rig();
    k.grip(m.cork, -0.04, -0.035, { w: 0.034, h: 0.1 }); k.guard(0.018, 0, 0.0, 0.026); k.trig(0.028, 0.001, m.red);
    cyl(0.0165, 0.0195, 0.2, 0, 0.032, -0.17, m.cork, g, 'z', 18); for (let i = 0; i < 6; i++) ring(0.0182, 0.0008, 0, 0.032, -0.26 + i * 0.034, m.walnut); ball(0.021, 0, 0.032, -0.275, m.rubber); k.rbox(0.036, 0.04, 0.13, 0.008, 0, 0.03, 0, m.black); cyl(0.0165, 0.0165, 0.12, 0, 0.032, 0.12, m.cork, g, 'z', 18); ring(0.0168, 0.002, 0, 0.032, 0.062, m.gold); ring(0.0168, 0.002, 0, 0.032, 0.18, m.gold);
    // the reel, on top where you can see it work
    const R = grp(0, 0.086, 0.0); for (const s of [-1, 1]) { cyl(0.036, 0.036, 0.006, s * 0.0235, 0, 0, m.gold, R, 'x', 26); cyl(0.028, 0.028, 0.0066, s * 0.0238, 0, 0, m.red, R, 'x', 26); } cyl(0.005, 0.005, 0.046, 0, 0.03, 0.012, m.gold, R, 'x', 8); cyl(0.005, 0.005, 0.046, 0, -0.03, 0.012, m.gold, R, 'x', 8); box(0.016, 0.026, 0.03, 0, -0.04, 0, m.gold, R);
    const dr = grp(0, 0, 0, R), spool = cyl(0.0265, 0.0265, 0.04, 0, 0, 0, lazy('spool', () => std(0xffffff, 0.6, 0.1, { map: ctex(64, 64, (x) => { x.fillStyle = '#a8bcc8'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 3) { x.fillStyle = i % 2 ? '#d8e6ee' : '#6a8494'; x.fillRect(0, i, 64, 1.6); } }) })), dr, 'x', 22); void spool; for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; ball(0.003, 0.0272, Math.cos(a) * 0.018, Math.sin(a) * 0.018, m.gold, dr); }
    const cr = grp(0.03, 0, 0, dr); box(0.004, 0.062, 0.009, 0.004, 0, 0, m.chrome, cr); for (const s of [-1, 1]) cyl(0.0068, 0.0068, 0.02, 0.016, s * 0.028, 0, m.cork, cr, 'x', 12);
    // the rod: six pieces, each hinged on the last, so it can bend
    const seg = []; let p = grp(0, 0.034, 0.17); p.rotation.x = -0.3; for (let i = 0; i < 6; i++) { const L = 0.1, a = 0.0092 - i * 0.00125, s = grp(0, 0, i ? L : 0, p); cyl(a - 0.0012, a, L, 0, 0, L / 2, i % 2 ? m.black : m.redD, s, 'z', 12); ring(0.0078 - i * 0.0006, 0.0011, 0, 0.0125 - i * 0.0006, L * 0.96, m.gold, s); seg.push(s); p = s; }
    const tip = grp(0, 0.009, 0.1, p), hang = grp(0, 0, 0, tip); cyl(0.0008, 0.0008, 0.05, 0, -0.025, 0, m.line, hang, 'y', 5); ball(0.0115, 0, -0.056, 0, m.white, hang); mesh(G('bobT', () => new THREE.SphereGeometry(0.0118, 14, 7, 0, TAU, 0, PI / 2)), m.red, 0, -0.056, 0, 0, 0, 0, hang); mesh(hookGeo(), m.chrome, 0, -0.115, 0, PI / 2, 0, 0, hang).scale.setScalar(0.32);
    for (const [z, y] of [[0.05, 0.078]]) box(0.004, 0.004, 0.004, 0, y, z, m.onR);
    anim.push((dt, t, st) => { const b = st ? st.bend || 0 : 0, a = st ? st.shot : 9, whip = Math.exp(-a * 7) * Math.sin(a * 22) * 0.16; seg.forEach((s, i) => { s.rotation.x = 0.02 + i * 0.012 + b * (0.035 + i * 0.034) + whip * (0.4 + i * 0.15) + Math.sin(t * 2.4 + i) * 0.003; }); dr.rotation.x += dt * (st && st.reel ? -26 : a < 0.25 ? 40 : 0); hang.visible = !(st && st.out); hang.rotation.x = Math.sin(t * 2.6) * 0.2 - b; hang.rotation.z = Math.sin(t * 1.9) * 0.12; });
    const out = done('catchofday', [0, 0.136, -0.04], [0, 0.018, 0.12], [0.03, 0.086, 0], [0, 0.04, 0.78]); tip.add(g.userData.muzzle); g.userData.muzzle.position.set(0, 0, 0); return out; // (the line leaves from wherever the tip is)
  };
  const KG = { runner: 54, brute: 148, riot: 121, stalker: 47, spitter: 63, bomber: 78, hand: 0.6, dummy: 21, digger: 88, stitcher: 72, vigil: 66, butcher: 262, screamer: 58, bloater: 310, abom: 345, bride: 49 };
  const NM = (z) => (z.t && z.t.name) || ({ walker: 'Shambler', runner: 'Runner', brute: 'Brute' })[z.type] || 'Something';
  const cast = (W, x, mine, by) => { // x: [id or 0, x, y, z]
    const g = W.g, z = x[0] ? find(W, x[0]) : null, end = new V3(x[1], x[2], x[3]), st = mine ? state(g.weapon) : null, hk = new THREE.Mesh(hookGeo(), M().chrome), ln = new THREE.Mesh(SS.geo('ogLine', () => new THREE.CylinderGeometry(0.0045, 0.0018, 1, 5).translate(0, 0.5, 0)), M().line); hk.scale.setScalar(1.5); hk.userData.noCollide = ln.userData.noCollide = hk.userData.noFuse = ln.userData.noFuse = true; g.scene.add(hk, ln);
    const from = () => { if (mine && g.fp && g.vm && g.vm.gun) return g.vmMuzzleWorld(); if (mine) { const v = new V3(); g.gunMesh.userData.muzzle.getWorldPosition(v); return v; } const r = g.remotes[by]; if (r && r.gun && r.gun.userData.muzzle) { const v = new V3(); r.gun.userData.muzzle.getWorldPosition(v); return v; } return end.clone(); };
    const a = from().clone(), D = Math.max(0.5, a.distanceTo(end)), tOut = clamp(D / 75, 0.05, 0.3), at = new V3(), seen = new Set([z]); let ph = 0, tr = 0, dist = 0; if (st) { st.out = true; st.bend = 0; }
    const line = () => { const f = from(), d = at.clone().sub(f), L = d.length(); ln.position.copy(f); ln.scale.set(1, L, 1); ln.quaternion.setFromUnitVectors(UP, d.divideScalar(L || 1)); hk.position.copy(at); hk.lookAt(at.clone().add(d)); };
    const fin = () => { g.scene.remove(hk, ln); if (st) { st.out = st.reel = false; st.bend = 0; } if (z && z.state !== 'dead') { z.root.rotation.x = 0; } };
    run(W, 3, (t, dt) => {
      if (ph === 0) { const k2 = t / tOut; at.lerpVectors(from(), end, Math.min(1, k2)); at.y += Math.sin(Math.min(1, k2) * PI) * D * 0.05; if (z && z.state !== 'dead') end.copy(part(z, 'chest')); line(); if (k2 >= 1) { ph = 1; tr = 0; if (z && z.state !== 'dead') { boom(W, 'hooked', at); g.fx.bleed(at, a.clone().sub(at).normalize(), 14, 3.5); if (mine) { st.reel = true; W.hit(z, z.boss ? 420 * W.mul() : Math.min(90 * W.mul(), z.hp * 0.3), at.clone(), at.clone().sub(a).normalize(), z.boss ? 'daze' : 'hook', 'body', 3); } } else { boom(W, 'tick', at, 0.8); W.burst(at, 0xc8dce8, 6, 1.4, 0.1, 0.3); } } return; }
      tr += dt; if (st) st.bend += ((z && z.state !== 'dead' ? 1 : 0.15) - st.bend) * Math.min(1, dt * 14);
      if (!z || z.boss || (z.state === 'dead' && !dist)) { const f = from(); at.lerp(f, Math.min(1, dt * 12)); line(); if (z && z.boss && tr < 0.35) return; return at.distanceTo(f) > 0.4 && tr < 0.6; } // nothing on it: the hook comes back
      const P = owner(W, by); if (!P) return false; const dx = P.x - z.pos.x, dz = P.z - z.pos.z, d = Math.hypot(dx, dz), sp = Math.min(22, 7 + tr * 46);
      if (z.state !== 'dead') { if (g.isHost) { z.freezeT = Math.max(z.freezeT || 0, 0.25); const s = Math.min(d - 0.9, sp * dt); if (s > 0) { const ox = z.pos.x, oz = z.pos.z; g.moveCircle(z.pos, (dx / d) * s, (dz / d) * s, 0.22); dist += Math.hypot(z.pos.x - ox, z.pos.z - oz); if (Math.hypot(z.pos.x - ox, z.pos.z - oz) < s * 0.15) z.snag = (z.snag || 0) + dt; } } else dist += sp * dt; z.root.rotation.x = 1.2; z.root.position.y = 0.24 + Math.abs(Math.sin(tr * 24)) * 0.12; if (Math.random() < 0.7) { g.fx.dirt.emit(new V3(z.pos.x, 0.05, z.pos.z), new V3(rand(-1, 1), rand(0.5, 2), rand(-1, 1)), 0.5, 0.03); g.fx.blood.emit(new V3(z.pos.x, 0.2, z.pos.z), new V3(rand(-1, 1), rand(0.5, 2), rand(-1, 1)), 0.6, 0.025); } }
      at.copy(part(z, 'chest')); line(); if (W.reelT === undefined || (W.reelT -= dt) <= 0) { W.reelT = 0.055; boom(W, 'zip', at, 0.5); }
      if (mine) for (const o of W.alive()) if (!seen.has(o) && Math.hypot(o.pos.x - z.pos.x, o.pos.z - z.pos.z) < 1.05) { seen.add(o); const u = new V3(o.pos.x - z.pos.x, 0, o.pos.z - z.pos.z).normalize(); W.hit(o, 270 * W.mul(), W.center(o), new V3(-dx, 0.4, -dz).normalize(), 'stun', 'body', 2); push(W, o, u.x * 11, u.z * 11); boom(W, 'bowl', o.pos); }
      if (d < 1.5 || z.snag > 0.18 || tr > 1.7 || z.state === 'dead') { // landed
        z.snag = 0; const c = part(z, 'chest'); if (z.state !== 'dead') { g.fx.bleed(c, UP, 44, 5.5, 0.03); g.fx.goreChunks(c, 7, 4.5, 'torso'); boom(W, 'gut', c); if (mine) { W.hit(z, z.boss ? 500 : 1400 * W.mul(), c, new V3(-dx, 0.6, -dz).normalize(), null, 'body', 1.2); g.shake = Math.max(g.shake, 0.4); if (d < 2) g.screenBlood(1); } }
        if (mine) { const kg = Math.round(((KG[z.type] || 71) * (0.82 + ((z.id * 37) % 41) / 100) * (z.scale || 1) + 0.1 * (z.id % 10)) * 10) / 10, rec = best('catch', kg, 1), n = seen.size - 1; g.addPoints(40 + n * 20); say(`${kg.toFixed(1)} KG`, `${NM(z)}${n ? ` · through ${n} more` : ''}${rec ? ' · NEW RECORD' : ''}`, rec ? '#ffd060' : '#bfe0f0'); if (rec) SS.Audio.wBoom('win', 0.7, 0); }
        return false;
      }
    }, fin);
  };
  kinds.hook = {
    init: () => ({ bend: 0 }),
    fire: (W, mz, dir, fwd) => { const g = W.g, st = state(g.weapon), { z, wall } = W.firstTarget(g.camera.position, fwd, 30), e = z ? part(z, 'chest') : wall.point; st.shot = 0; const x = [z ? z.id : 0, ...arr(e)]; cast(W, x, true, g.myId); return x; },
    remote: (W, mz, dir, m) => { if (m.x) cast(W, m.x, false, m.by); },
    tick: () => {},
  };

  ODD.rig = rig; ODD.bake = bake; ODD.mats = M; ODD.tools = { run, later, cone, part, flat, byId, push, owner, lazy, std, solid, addM, ctex, say, best }; // (js/oddmelee.js)

  // ======================= every frame =======================
  ODD.update = (W, dt) => {
    const g = W.g, w = g.weapon, d = w && SS.WEAPONS[w.type], K = d && d.odd ? kinds[d.wonder] : null; if (W.coins) W.coins.update(dt);
    if (K) { const st = state(w); st.t += dt; st.shot += dt; if (g.vm && g.vm.gun) { g.vm.gun.userData.st = st; g.vm.gun.userData.first = true; } if (g.gunMesh) g.gunMesh.userData.st = st; if (K.tick) K.tick(W, st, dt); }
    if (SS.ODDMELEE) SS.ODDMELEE.update(W, dt);
    if (beatOn && !(d && d.wonder === 'vinyl')) { beatOn = false; if (beatEl) beatEl.classList.remove('on'); }
  };
  ODD.quit = () => { beatOn = false; if (beatEl) beatEl.classList.remove('on'); const t = document.getElementById('oddTag'); if (t) t.classList.remove('on'); };
  // marks on the dead that are ours: posing for the picture, hanging in the claw, on the hook, stopped by a sign
  ODD.mark = (W, z, f, w) => { if (f === 'pose') w.pose = z.boss ? 0.7 : 1.55; else if (f === 'halt') w.pose = z.boss ? 0.7 : 2.2; else if (f === 'halt6') w.pose = z.boss ? 1.5 : 6; };
  ODD.wfx = (W, z, w, dt) => { if (w.pose > 0) { w.pose -= dt; if (z.state !== 'dead' && z.J && z.J.head && Math.random() < 0.55) { const h = part(z, 'head'), f = z.face || 0, s = z.scale || 1; for (const q of [-1, 1]) W.glow.emit(new V3(h.x + Math.sin(f) * 0.13 * s + Math.cos(f) * 0.045 * q * s, h.y + 0.1 * s, h.z + Math.cos(f) * 0.13 * s - Math.sin(f) * 0.045 * q * s), new V3(), 0.07, 0.075 * s, 0xff1a1a, { s1: 0.06 }); } } }; // (red-eye)
  // host: what the marks do ('' = handled)
  ODD.host = (z, f) => { const st = () => { if (z.state === 'attack' || z.state === 'charge') z.set('chase'); }; if (f === 'pose') { z.freezeT = Math.max(z.freezeT || 0, z.boss ? 0.7 : 1.55); st(); } else if (f === 'halt') { z.freezeT = Math.max(z.freezeT || 0, z.boss ? 0.7 : 2.2); st(); } else if (f === 'halt6') { z.freezeT = Math.max(z.freezeT || 0, z.boss ? 1.5 : 6); st(); } else if (f === 'claw') { z.freezeT = 1.9; st(); } else if (f === 'hook') { z.freezeT = 0.5; st(); } else return false; return true; };
  // everything the odd guns throw about, once, while the match loads
  ODD.warm = (W) => { const G = new THREE.Group(); coins(W); G.add(clawMesh().o); const C = coffinM(); G.add(new THREE.Mesh(C.body, C.wood)); for (const k of ['cherry', 'deathhead', 'vinyl']) G.add(W.makeMesh(k)); photoMat().uniforms.map.value = blank(); G.add(new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), photoMat())); G.add(new THREE.Mesh(hookGeo(), M().chrome)); G.add(new THREE.Sprite(glyph('e'))); G.traverse((o) => { o.frustumCulled = false; }); return G; };

  // ======================= sounds =======================
  const A = SS.Audio, SC = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22], nt = (n, b = 220) => b * Math.pow(2, n / 12);
  A.oddShot = function (kind, vol, pan) {
    const out = this.bus(pan, 0.4), O = (...a) => this.wosc(...a);
    switch (kind) {
      case 'slot': this.clack(0, 0.5 * vol, out, 1500); this.thump(0.01, 0.4 * vol, out, 95); this.burst(0.02, 0.2, 0.3 * vol, out, { color: 'pink', type: 'bandpass', f0: 1200, f1: 380, q: 1 }); for (let i = 0; i < 6; i++) this.clink(0.02 + i * 0.022, 0.13 * vol, out, rand(2600, 4400), 0.07); for (let i = 0; i < 9; i++) this.burst(0.05 + i * 0.03, 0.012, 0.09 * vol, out, { type: 'bandpass', f0: 2100, q: 4 }); return true;
      case 'photo': this.burst(0, 0.05, 0.75 * vol, out, { type: 'highpass', f0: 1800, q: 0.5, atk: 0.0004 }); this.sub(0, 140, 50, 0.16, 0.5 * vol, out, { drive: 3 }); this.clack(0.045, 0.5 * vol, out, 3000); this.clack(0.09, 0.35 * vol, out, 2200); for (let i = 0; i < 7; i++) this.burst(0.16 + i * 0.034, 0.03, 0.11 * vol, out, { type: 'bandpass', f0: 560 + i * 30, q: 7 }); O('sine', 1800, 7800, 1.1, 0.012 * vol, 0.25, out); return true;
      case 'vinyl': this.whoosh(0, 0.18, 0.3 * vol, out, 900, 3800, 1.4); this.thump(0, 0.42 * vol, out, 100); this.burst(0, 0.05, 0.3 * vol, out, { type: 'bandpass', f0: 2600, f1: 900, q: 3 }); return true;
      case 'claw': O('square', 520, 780, 0.09, 0.05 * vol, 0, out); O('square', 780, 1040, 0.1, 0.05 * vol, 0.09, out); this.clack(0, 0.35 * vol, out, 1800); return true;
      case 'type': { const f = rand(0.92, 1.1); this.burst(0, 0.012, 0.55 * vol, out, { type: 'bandpass', f0: 3300 * f, q: 1.4, atk: 0.0003 }); this.burst(0.003, 0.05, 0.42 * vol, out, { color: 'pink', type: 'bandpass', f0: 760 * f, f1: 300, q: 1.6, atk: 0.0006 }); this.thump(0, 0.36 * vol, out, 130 * f); this.clink(0.004, 0.05 * vol, out, 2100 * f, 0.03); return true; }
      case 'hook': this.whoosh(0, 0.24, 0.42 * vol, out, 500, 4600, 1.8); for (let i = 0; i < 12; i++) this.burst(0.03 + i * 0.012, 0.007, 0.13 * vol, out, { type: 'bandpass', f0: 3600, q: 5 }); return true;
    } return false;
  };
  A.oddBoom = function (kind, vol, pos) {
    const out = this.bus(pos, pos ? 0.5 : 0.2), O = (...a) => this.wosc(...a), bell = (d, f, v, l = 0.9) => [1, 2.01, 2.99, 4.2].forEach((r, i) => O('sine', f * r, f * r * 0.998, l / (1 + i * 0.6), v / (1 + i * 1.3), d, out));
    if (kind.startsWith('disc')) { const n = +kind.slice(4) || 0, f = nt(SC[n % 10], 330); this.burst(0, 0.03, 0.34 * vol, out, { type: 'bandpass', f0: 2400, f1: 900, q: 2 }); O('triangle', f, f, 0.32, 0.17 * vol, 0, out); O('sine', f * 2, f * 2, 0.24, 0.07 * vol, 0.01, out); this.splat(0.2 * vol, out); return true; }
    switch (kind) {
      case 'reel': this.clack(0, 0.55 * vol, out, 1700); this.thump(0, 0.22 * vol, out, 170); return true;
      case 'nearly': this.clack(0, 0.55 * vol, out, 1700); O('sawtooth', 220, 660, 0.72, 0.04 * vol, 0, out); for (let i = 0; i < 12; i++) this.burst(0.04 + i * i * 0.0045, 0.012, 0.2 * vol, out, { type: 'bandpass', f0: 2300, q: 4 }); return true;
      case 'win': [0, 4, 7, 12].forEach((n, i) => bell(i * 0.07, nt(n, 523), 0.09 * vol, 0.5)); return true;
      case 'sevens': [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => bell(i * 0.055, nt(n, 523), 0.1 * vol, 0.6)); this.sub(0, 60, 60, 0.6, 0.35 * vol, out); return true;
      case 'jackpot': for (let i = 0; i < 26; i++) bell(i * 0.075, nt([0, 7, 12, 16][i % 4], 660), 0.06 * vol, 0.3); for (let i = 0; i < 60; i++) this.clink(0.1 + i * 0.036 + rand(0, 0.02), rand(0.05, 0.14) * vol, out, rand(2200, 5200), 0.09); this.wobble(O('square', 880, 880, 2.0, 0.03 * vol, 0, out), 7, 220, 2.0); this.sub(0, 120, 34, 0.7, 0.8 * vol, out, { drive: 4 }); return true;
      case 'ding': bell(0, 1180, 0.17 * vol, 1.3); this.thump(0, 0.25 * vol, out, 100); return true;
      case 'heads': O('sawtooth', 190, 520, 0.4, 0.06 * vol, 0, out); O('sawtooth', 201, 560, 0.42, 0.06 * vol, 0.02, out); this.burst(0, 0.4, 0.2 * vol, out, { type: 'bandpass', f0: 700, f1: 2600, q: 3, atk: 0.05 }); return true;
      case 'bite': this.boneCrack(0.8 * vol, out); this.splat(0.6 * vol, out); this.clack(0, 0.4 * vol, out, 1400); return true;
      case 'cherry': this.sub(0, 170, 38, 0.4, 0.75 * vol, out, { drive: 5 }); this.burst(0, 0.3, 0.65 * vol, out, { color: 'pink', type: 'lowpass', f0: 2600, f1: 260, q: 0.8 }); this.splat(0.5 * vol, out); return true;
      case 'fall': O('sine', 900, 240, 0.42, 0.06 * vol, 0, out); this.whoosh(0, 0.42, 0.3 * vol, out, 300, 1600, 1.2); return true;
      case 'coffin': this.sub(0, 110, 26, 0.7, 1.0 * vol, out, { drive: 6 }); this.burst(0, 0.16, 0.8 * vol, out, { color: 'pink', type: 'bandpass', f0: 420, f1: 160, q: 1.4 }); this.thump(0.17, 0.5 * vol, out, 80); this.thump(0.27, 0.25 * vol, out, 90); bell(0.02, 98, 0.16 * vol, 1.8); return true;
      case 'tick': this.clack(0, 0.35 * vol, out, 2100); return true;
      case 'rip': for (let i = 0; i < 3; i++) this.burst(i * 0.055, 0.12, 0.5 * vol, out, { type: 'bandpass', f0: 1500 + i * 500, f1: 3600 + i * 400, q: 1.5, atk: 0.004 }); this.splat(0.8 * vol, out); this.boneCrack(0.4 * vol, out); return true;
      case 'scratch': for (const [d, a, b] of [[0, 700, 2600], [0.07, 2400, 600]]) this.burst(d, 0.08, 0.4 * vol, out, { type: 'bandpass', f0: a, f1: b, q: 5, atk: 0.006 }); return true;
      case 'snap': this.burst(0, 0.03, 0.5 * vol, out, { type: 'bandpass', f0: 3200, q: 1.6, atk: 0.0004 }); for (let i = 0; i < 4; i++) this.clack(0.02 + i * 0.03, 0.16 * vol, out, rand(2200, 4200)); return true;
      case 'swing8': [0, 3, 7, 10, 12, 15].forEach((n, i) => O('sawtooth', nt(n, 440), nt(n, 440), 0.3, 0.06 * vol, i * 0.05, out)); this.sub(0, 90, 45, 0.5, 0.6 * vol, out, { drive: 4 }); return true;
      case 'clawDown': O('sawtooth', 90, 150, 0.32, 0.12 * vol, 0, out); this.whoosh(0, 0.3, 0.32 * vol, out, 300, 1800, 1.3); return true;
      case 'clawShut': this.clack(0, 0.9 * vol, out, 1300); this.clink(0, 0.35 * vol, out, 900, 0.4, [1, 2.7, 5.2]); this.splat(0.4 * vol, out); this.sub(0, 130, 60, 0.14, 0.5 * vol, out); this.wobble(O('sawtooth', 130, 210, 0.95, 0.07 * vol, 0.12, out), 26, 14, 1.1); return true;
      case 'clawOpen': this.clack(0, 0.7 * vol, out, 1700); this.burst(0, 0.2, 0.16 * vol, out, { type: 'highpass', f0: 3000, q: 0.6 }); return true;
      case 'oops': [0, -1, -2, -5].forEach((n, i) => O('square', nt(n, 311), nt(n - 0.4, 311), 0.13, 0.035 * vol, i * 0.12, out)); return true;
      case 'splatDown': this.sub(0, 120, 30, 0.35, 0.85 * vol, out, { drive: 5 }); this.splat(0.95 * vol, out); this.boneCrack(0.9 * vol, out); return true;
      case 'prize': [0, 7, 12].forEach((n, i) => bell(i * 0.06, nt(n, 659), 0.09 * vol, 0.35)); this.clack(0, 0.35 * vol, out, 2600); return true;
      case 'margin': bell(0, 2350, 0.2 * vol, 1.1); return true;
      case 'return': this.burst(0, 0.26, 0.5 * vol, out, { type: 'bandpass', f0: 700, f1: 2600, q: 2.2, atk: 0.02 }); for (let i = 0; i < 14; i++) this.burst(i * 0.017, 0.009, 0.24 * vol, out, { type: 'bandpass', f0: 2500 + i * 60, q: 4 }); this.clack(0.26, 0.9 * vol, out, 1400); this.sub(0.24, 150, 45, 0.2, 0.6 * vol, out, { drive: 3 }); return true;
      case 'posted': for (let i = 0; i < 22; i++) this.burst(i * 0.05 + rand(0, 0.03), 0.09, rand(0.1, 0.28) * vol, out, { type: 'bandpass', f0: rand(1500, 4200), f1: rand(1200, 3000), q: 1.6, atk: 0.01 }); this.sub(0, 80, 32, 0.8, 0.8 * vol, out, { drive: 4 }); [0, 3, 7, 12].forEach((n) => O('triangle', nt(n, 220), nt(n, 220), 1.4, 0.06 * vol, 0.05, out)); return true;
      case 'hooked': this.splat(0.7 * vol, out); this.clink(0, 0.2 * vol, out, 2400, 0.12); this.boneCrack(0.4 * vol, out); return true;
      case 'zip': for (let i = 0; i < 3; i++) this.burst(i * 0.017, 0.008, 0.4 * vol, out, { type: 'bandpass', f0: 2900, q: 5 }); return true;
      case 'bowl': this.thump(0, 0.7 * vol, out, 90); this.boneCrack(0.6 * vol, out); return true;
      case 'gut': this.splat(1.0 * vol, out); this.splat(0.7 * vol, out); this.boneCrack(0.7 * vol, out); this.sub(0, 110, 40, 0.25, 0.6 * vol, out, { drive: 3 }); return true;
    } return false;
  };
  // the song Dead Beat plays: one beat at a time, a new instrument for every step of the streak
  const BASS = [0, 0, 3, 0, 5, 5, 3, -2], LEAD = [12, 15, 19, 15, 12, 10, 7, 10, 12, 15, 17, 19, 22, 19, 17, 15];
  A.deadbeat = function (i, n, d, B2) {
    const q = i & 7, r = nt(BASS[q], 55), v = 0.6; this.tone(118, 0.16, 'sine', (0.12 + n * 0.022) * v, 44, d); if (!n) { this.noise(0.02, 0.05 * v, 5200, 'bandpass', d, 0, 3); return; }
    this.noise(0.035, (0.05 + n * 0.006) * v, 8200, 'highpass', d + B2 / 2); if (n >= 2) this.tone(r, B2 * 0.8, 'sawtooth', 0.075 * v, null, d); if (n >= 3 && i & 1) this.noise(0.11, 0.13 * v, 1900, 'bandpass', d, 0, 0.9); if (n >= 4) this.tone(r * 2, B2 * 0.3, 'sawtooth', 0.06 * v, null, d + B2 / 2);
    if (n >= 5) for (const k of [0.25, 0.75]) this.noise(0.02, 0.035 * v, 9500, 'highpass', d + B2 * k); if (n >= 6) for (const k of [0, 3, 7]) this.tone(nt(BASS[q] + k, 220), 0.13, 'square', 0.022 * v, null, d + B2 / 2); if (n >= 8) for (let k = 0; k < 4; k++) this.tone(nt(LEAD[(i * 4 + k) & 15], 440), 0.12, 'triangle', 0.05 * v, null, d + (B2 * k) / 4); else if (n >= 7) this.tone(nt(LEAD[(i * 2) & 15], 440), 0.2, 'triangle', 0.05 * v, null, d);
  };
})(window.SS);
