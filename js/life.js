// DEAD HOURS — everything that lives here besides you, and the bad habits of the dead.
//   · Small animals that go about their business: rats along the walls, crows on the ground, pale crabs in the deep, skulls on
//     legs in hell. They come for the bodies you leave, and they are gone when you get close or fire a gun.
//   · Flies over what has been lying there for a while.
//   · Habits (g.life.think / overlay, asked by the zombie class in js/game.js): the dead kneel down to eat what you shot, throw
//     an arm over their eyes when your flashlight hits them, snap at each other in a crowd, fall over bodies when they run,
//     and the last one of a wave stops walking and runs.
// The animals and the flies are yours alone (nothing is sent); what the dead do is decided by the host like everything else.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, rand = SS.rand, pick = SS.pick, geo = SS.geo, S = 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k);
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  const std = (c, map, rough = 0.8, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: c, map: map || null, roughness: rough, metalness: 0 }, extra || {}));
  const mk = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.castShadow = false; p.add(o); return o; };
  const BALL = () => geo('lfBall', () => new THREE.SphereGeometry(1, 10, 8)), CONE = () => geo('lfCone', () => new THREE.ConeGeometry(1, 1, 7)), CYL = () => geo('lfCyl', () => new THREE.CylinderGeometry(1, 1, 1, 6));
  const _a = new V3(), _b = new V3();
  const WHO = { vesper: 'rat', mansion: 'rat', school: 'rat', asylum: 'rat', abattoir: 'rat', carnival: 'rat', nattmark: 'rat', bayou: 'rat', forest: 'crow', town: 'crow', sakura: 'crow', harvest: 'crow', ravenmoor: 'crow', kaltenberg: 'crow', juniper: 'crow', gakuen: 'crow', tasogare: 'crow', hadal: 'crab', hellmouth: 'skull', gehenna: 'skull' };
  const NOFLY = { kaltenberg: 1, hadal: 1, hellmouth: 1, gehenna: 1 };

  let M = null; const mats = () => M || (M = { fur: std(0x3a3029, null, 0.95), fur2: std(0x57493c, null, 0.95), pink: std(0xb07f74, null, 0.6), eye: std(0x050505, null, 0.1), black: std(0x0f1014, null, 0.42, { side: THREE.DoubleSide }), beak: std(0x23211f, null, 0.4), shell: std(0xc9bfb6, null, 0.35), shell2: std(0x9d8f88, null, 0.4), bone: std(0xc6b999, null, 0.6), dark: std(0x120a08, null, 1), coal: new THREE.MeshBasicMaterial({ color: 0xff7a20 }) });

  // ---------- bodies ----------
  function rat() {
    const M = mats(), root = new THREE.Group(), b = new THREE.Group(), fur = Math.random() < 0.6 ? M.fur : M.fur2, tail = [], legs = []; root.add(b); b.position.y = 0.048;
    mk(b, BALL(), fur, 0, 0.006, -0.03, 0, 0, 0, 0.04, 0.04, 0.072); mk(b, BALL(), fur, 0, -0.002, 0.035, 0, 0, 0, 0.031, 0.032, 0.045); const h = new THREE.Group(); h.position.set(0, 0.004, 0.078); b.add(h); mk(h, CONE(), fur, 0, 0, 0.022, PI / 2, 0, 0, 0.023, 0.066, 0.024); mk(h, BALL(), fur, 0, 0.002, -0.006, 0, 0, 0, 0.024, 0.024, 0.026); mk(h, BALL(), M.pink, 0, -0.001, 0.056, 0, 0, 0, 0.0045);
    for (const s of [-1, 1]) { mk(h, BALL(), M.pink, s * 0.018, 0.023, -0.008, 0, s * 0.4, 0, 0.0125, 0.014, 0.004); mk(h, BALL(), M.eye, s * 0.0135, 0.009, 0.021, 0, 0, 0, 0.0038); for (const z of [-0.055, 0.045]) legs.push(mk(b, CYL(), M.pink, s * 0.028, -0.03, z, 0, 0, 0, 0.0055, 0.034, 0.0055)); }
    let p = b; for (let i = 0; i < 5; i++) { const t = new THREE.Group(); t.position.set(0, i ? 0 : -0.004, i ? -0.034 : -0.098); p.add(t); mk(t, CYL(), M.pink, 0, 0, -0.017, PI / 2, 0, 0, 0.0052 - i * 0.0008, 0.036, 0.0052 - i * 0.0008); tail.push(t); p = t; }
    root.scale.setScalar(rand(1.05, 1.5)); return { root, b, h, tail, legs };
  }
  function crab(skull) {
    const M = mats(), root = new THREE.Group(), b = new THREE.Group(), legs = [], tail = []; root.add(b); b.position.y = skull ? 0.1 : 0.06; const A = skull ? M.bone : M.shell, B = skull ? M.dark : M.shell2, h = new THREE.Group(); b.add(h);
    if (skull) { mk(b, BALL(), A, 0, 0.03, -0.01, 0, 0, 0, 0.066, 0.068, 0.078); mk(b, BALL(), A, 0, -0.018, 0.034, 0, 0, 0, 0.042, 0.034, 0.042); for (const s of [-1, 1]) { mk(b, BALL(), B, s * 0.026, 0.022, 0.052, 0, 0, 0, 0.0185, 0.02, 0.018); mk(b, BALL(), M.coal, s * 0.026, 0.021, 0.063, 0, 0, 0, 0.0055); } mk(b, CONE(), B, 0, 0, 0.072, 0, 0, 0, 0.008, 0.016, 0.005); }
    else { mk(b, BALL(), A, 0, 0, 0, 0, 0, 0, 0.085, 0.032, 0.06); mk(b, BALL(), B, 0, -0.012, 0, 0, 0, 0, 0.078, 0.022, 0.054); for (const s of [-1, 1]) { mk(b, CYL(), B, s * 0.024, 0.032, 0.05, 0.3, 0, 0, 0.0036, 0.03, 0.0036); mk(b, BALL(), M.eye, s * 0.024, 0.048, 0.055, 0, 0, 0, 0.0075); const c = new THREE.Group(); c.position.set(s * 0.082, 0.004, 0.05); b.add(c); mk(c, BALL(), A, 0, 0, 0.022, 0, 0, 0, 0.022, 0.017, 0.032); mk(c, CONE(), A, s * 0.007, 0.002, 0.063, PI / 2, 0, 0, 0.009, 0.046, 0.007); mk(c, CONE(), A, -s * 0.009, 0.002, 0.058, PI / 2, 0, 0, 0.007, 0.036, 0.006); } }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const l = new THREE.Group(); l.position.set(s * (skull ? 0.045 : 0.07), skull ? -0.02 : -0.004, (1.5 - i) * 0.026); l.rotation.set(0, s * (i - 1.5) * -0.3, 0); b.add(l); const L = skull ? 0.1 : 0.075; mk(l, CYL(), A, s * L * 0.42, L * 0.14, 0, 0, 0, s * -1.2, 0.0052, L, 0.0052); mk(l, CYL(), A, s * L * 0.98, -L * 0.33, 0, 0, 0, s * 0.42, 0.004, L * 1.02, 0.004); legs.push(l); }
    root.scale.setScalar(rand(0.9, 1.4)); return { root, b, h, tail, legs, crab: true, skull };
  }
  function crow() {
    const M = mats(), root = new THREE.Group(), b = new THREE.Group(), legs = [], W = []; root.add(b); b.position.y = 0.135; const B = M.black;
    mk(b, BALL(), B, 0, 0, 0, 0.35, 0, 0, 0.056, 0.06, 0.112); mk(b, geo('lfTail', () => { const s = new THREE.Shape(); s.moveTo(-0.02, 0); s.lineTo(0.02, 0); s.lineTo(0.042, -0.15); s.lineTo(0, -0.165); s.lineTo(-0.042, -0.15); return new THREE.ShapeGeometry(s).rotateX(PI / 2); }), B, 0, 0.026 - 0.05, -0.085, 0.12, 0, 0);
    const h = new THREE.Group(); h.position.set(0, 0.068, 0.082); b.add(h); mk(h, BALL(), B, 0, 0, 0, 0, 0, 0, 0.037, 0.036, 0.042); mk(h, CONE(), M.beak, 0, -0.006, 0.062, PI / 2, 0, 0, 0.0125, 0.068, 0.0145); for (const s of [-1, 1]) { const e = mk(h, BALL(), M.eye, s * 0.026, 0.009, 0.02, 0, 0, 0, 0.0056); e.renderOrder = 0; legs.push(mk(b, CYL(), M.beak, s * 0.022, -0.1, 0.01, 0.1, 0, 0, 0.0042, 0.085, 0.0042)); mk(b, CYL(), M.beak, s * 0.022, -0.14, 0.024, PI / 2, 0, 0, 0.0035, 0.05, 0.0035); }
    const wing = (s, k) => geo('lfWing' + s + k, () => { const q = new THREE.Shape(); if (k) { q.moveTo(0, 0.05); q.lineTo(0.16, 0.055); q.lineTo(0.31, 0.0); for (let i = 0; i < 5; i++) { q.lineTo(0.31 - i * 0.03, -0.085 - (i % 2 ? 0.0 : 0.028)); } q.lineTo(0.15, -0.085); } else { q.moveTo(0, 0.05); q.lineTo(0.2, 0.05); q.lineTo(0.2, -0.085); q.lineTo(0, -0.07); } const g = new THREE.ShapeGeometry(q).rotateX(PI / 2); if (s < 0) g.scale(-1, 1, 1); return g; });
    for (const s of [-1, 1]) { const w = new THREE.Group(), o = new THREE.Group(); w.position.set(s * 0.04, 0.035, 0.02); b.add(w); mk(w, wing(s, 0), B); o.position.x = s * 0.2; w.add(o); mk(o, wing(s, 1), B); W.push([w, o, s]); }
    root.scale.setScalar(rand(1.1, 1.35)); return { root, b, h, legs, W, tail: [] };
  }

  class Life {
    constructor(g) {
      this.g = g; this.all = []; this.t = 0; const kind = this.kind = WHO[g.map.id] || (g.indoor ? 'rat' : 'crow'), n = SS.mobile ? 3 : kind === 'crow' ? 7 : 5; this.fear = 0; const fg = g.map.theme.fog || 0; this.dark = (fg >> 16) + ((fg >> 8) & 255) + (fg & 255) < 300; // (a flashlight dazzles nobody in daylight)
      for (let i = 0; i < n; i++) { const m = kind === 'rat' ? rat() : kind === 'crow' ? crow() : crab(kind === 'skull'); m.root.visible = false; g.scene.add(m.root); if (g.zbatch) g.zbatch.add({ root: m.root }); this.all.push({ m, pos: new V3(0, 0, 0), yaw: rand(0, 6.28), st: 'away', t: rand(0, 4), ph: rand(0, 9), v: 0, tx: 0, tz: 0, y: 0, go: 0 }); }
      if (!NOFLY[g.map.id]) { const N = this.nf = SS.mobile ? 16 : 40, P = this.fp = new Float32Array(N * 3).fill(-99), B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.flies = new THREE.Points(B, new THREE.PointsMaterial({ color: 0x0a0908, size: 0.017, fog: true })); this.flies.frustumCulled = false; g.scene.add(this.flies); this.fs = []; for (let i = 0; i < N; i++) this.fs.push([rand(0, 9), rand(3, 7), rand(0, 9), rand(0.15, 0.5)]); }
    }
    body(pos, R, min = 2) { let best = null, bd = R; for (const z of this.g.zombies) if (z.state === 'dead' && !z.gone && !z.fake && z.deadT > min && z.deadT < 8.6) { const d = Math.hypot(z.pos.x - pos.x, z.pos.z - pos.z); if (d < bd) { bd = d; best = z; } } return best; }
    bang() { this.fear = 0.35; } // a shot: everything small runs
    // somewhere near you, but not where you would see it pop up
    settle(c) {
      const g = this.g, p = g.player; for (let k = 0; k < 14; k++) { const a = rand(0, 6.28), d = rand(8, 17), x = p.pos.x + Math.sin(a) * d, z = p.pos.z + Math.cos(a) * d; if (!g.canStand(x, z, 0.14)) continue; const front = (-Math.sin(p.yaw) * Math.sin(a) - Math.cos(p.yaw) * Math.cos(a)) > 0.35, see = front && g.clearLine(p.pos.x, p.pos.z, x, z); if (this.kind === 'crow') { if (g.isRoofed(x, z)) continue; c.pos.set(x, 0, z); c.fx = x + rand(-9, 9); c.fz = z + rand(-9, 9); c.st = 'land'; c.t = 0; c.y = 9; c.m.root.visible = true; return; } if (see) continue; c.pos.set(x, 0, z); c.st = 'idle'; c.t = rand(0.5, 3); c.v = 0; c.m.root.visible = true; return; } c.t = 2;
    }
    update(dt) {
      const g = this.g, p = g.player.pos; this.t += dt; this.fear = Math.max(0, this.fear - dt); for (const c of this.all) { c.t -= dt; const d = Math.hypot(c.pos.x - p.x, c.pos.z - p.z); if (c.st === 'away') { c.m.root.visible = false; if (c.t <= 0) this.settle(c); continue; } if (d > 26 && c.st !== 'fly' && c.st !== 'land') { c.st = 'away'; c.t = rand(1, 5); continue; } if (this.kind === 'crow') this.bird(c, dt, d); else this.scurry(c, dt, d); }
      if (this.flies) this.buzz(dt);
    }
    scurry(c, dt, d) {
      const g = this.g, m = c.m, p = g.player.pos, crab = m.crab, R = 0.09;
      const flee = d < 2.9 || (this.fear > 0 && d < 9); if (flee && c.st !== 'run') { c.st = 'run'; c.t = rand(1.1, 2.2); let best = null, bs = -9; for (let k = 0; k < 9; k++) { const a = Math.atan2(c.pos.x - p.x, c.pos.z - p.z) + rand(-1.4, 1.4), L = rand(3, 6), x = c.pos.x + Math.sin(a) * L, z = c.pos.z + Math.cos(a) * L; if (!g.clearPath(c.pos.x, c.pos.z, x, z, R)) continue; const s = Math.hypot(x - p.x, z - p.z) - g.clearance(x, z) * 0.8; if (s > bs) { bs = s; best = [x, z]; } } if (best) { c.tx = best[0]; c.tz = best[1]; } else { c.tx = c.pos.x + (c.pos.x - p.x); c.tz = c.pos.z + (c.pos.z - p.z); } if (!crab && Math.random() < 0.5) SS.Audio.squeak(0.35 * clamp(1.2 - d / 10, 0, 1), { x: c.pos.x, y: 0.1, z: c.pos.z }); }
      else if (c.t <= 0) { // what next: the nearest body, a wall to run along, a bit of sniffing
        const B = Math.random() < 0.75 && this.body(c.pos, 13); if (c.st === 'eat' && Math.random() < 0.6) c.t = rand(1, 3); else if (B && Math.hypot(B.pos.x - p.x, B.pos.z - p.z) > 3.2) { const a = rand(0, 6.28); c.tx = B.pos.x + Math.sin(a) * 0.3; c.tz = B.pos.z + Math.cos(a) * 0.3; c.st = 'go'; c.t = 6; c.bd = B; } else if (Math.random() < 0.6) { for (let k = 0; k < 6; k++) { const a = rand(0, 6.28), L = rand(1.2, 4.5), x = c.pos.x + Math.sin(a) * L, z = c.pos.z + Math.cos(a) * L; if (g.clearPath(c.pos.x, c.pos.z, x, z, R) && g.clearance(x, z) < 0.9) { c.tx = x; c.tz = z; c.st = 'go'; c.t = 4; c.bd = null; break; } } if (c.st !== 'go') c.t = 0.6; } else { c.st = 'idle'; c.t = rand(0.7, 2.4); }
      }
      const run = c.st === 'run', mv = run || c.st === 'go', want = mv ? (run ? 4.1 : c.bd ? 1.9 : 2.5) : 0; if (mv) { const dx = c.tx - c.pos.x, dz = c.tz - c.pos.z, L = Math.hypot(dx, dz); if (L < 0.12) { if (run) { if (d < 6) c.t = 0; c.st = 'idle'; c.t = rand(0.3, 1); } else if (c.bd && c.bd.state === 'dead') { c.st = 'eat'; c.t = rand(2, 5); } else { c.st = 'idle'; c.t = rand(0.5, 2); } } else c.yaw = turn(c.yaw, Math.atan2(dx, dz), 1 - Math.exp(-(run ? 14 : 8) * dt)); }
      c.v = lerp(c.v, want * (0.72 + 0.28 * Math.sin(this.t * 6 + c.ph)), 1 - Math.exp(-12 * dt)); const ox = c.pos.x, oz = c.pos.z; if (c.v > 0.03) { _a.set(c.pos.x, 0, c.pos.z); g.moveCircle(_a, Math.sin(c.yaw) * c.v * dt, Math.cos(c.yaw) * c.v * dt, R); c.pos.x = _a.x; c.pos.z = _a.z; } const moved = Math.hypot(c.pos.x - ox, c.pos.z - oz); if (mv && moved < c.v * dt * 0.3) { c.stk = (c.stk || 0) + dt; if (c.stk > 0.3) { c.stk = 0; c.t = 0; c.st = 'idle'; } } else c.stk = 0; c.go += moved;
      const r = m.root, t = this.t + c.ph, a = c.go * (crab ? 46 : 38); r.position.set(c.pos.x, 0, c.pos.z); r.rotation.y = c.yaw + (crab && !m.skull ? PI / 2 : 0); // (crabs go sideways)
      if (crab) { m.legs.forEach((l, i) => { l.rotation.z = (i < 4 ? -1 : 1) * Math.max(0, Math.sin(a + i * 1.7 + (i % 2) * PI)) * 0.32; l.position.z += 0; }); m.b.position.y = (m.skull ? 0.1 : 0.06) + Math.abs(Math.sin(a)) * 0.006; m.b.rotation.z = Math.sin(a * 0.5) * 0.06; m.b.rotation.x = c.st === 'eat' ? 0.25 + Math.sin(t * 9) * 0.06 : 0; return; }
      const eat = c.st === 'eat', idle = c.st === 'idle'; m.b.position.y = 0.048 + Math.abs(Math.sin(a)) * 0.008 * Math.min(1, c.v); m.b.rotation.x = idle && Math.sin(t * 0.7) > 0.2 ? -0.42 : eat ? 0.14 : 0; m.h.rotation.x = eat ? 0.35 + Math.sin(t * 17) * 0.12 : Math.sin(t * 13) * 0.07; m.h.rotation.y = idle ? Math.sin(t * 1.9) * 0.5 : 0; m.legs.forEach((l, i) => { l.rotation.x = Math.sin(a + (i % 3 ? PI : 0)) * 0.8 * Math.min(1, c.v); }); m.tail.forEach((q, i) => { q.rotation.y = Math.sin(t * (c.v > 0.5 ? 9 : 1.6) - i * 0.8) * (0.16 + i * 0.05); q.rotation.x = i ? 0.03 : -0.05; });
      if (eat && Math.random() < dt * 0.5) SS.Audio.squeak(0.14 * clamp(1.1 - d / 9, 0, 1), { x: c.pos.x, y: 0.1, z: c.pos.z });
    }
    bird(c, dt, d) {
      const g = this.g, m = c.m, p = g.player.pos, r = m.root, t = this.t + c.ph; let fl = 0, glide = 0;
      if (c.st === 'land' || c.st === 'fly') {
        c.k = (c.k || 0) + dt; if (c.st === 'land') { const k = clamp(c.k / 2.4, 0, 1), e = 1 - Math.pow(1 - k, 2), x = lerp(c.fx, c.pos.x, e), z = lerp(c.fz, c.pos.z, e); c.yaw = turn(c.yaw, Math.atan2(c.pos.x - c.fx, c.pos.z - c.fz), 0.2); r.position.set(x, 9 * (1 - k) * (1 - k * 0.5), z); fl = k > 0.72 ? 1 : 0.35; glide = k < 0.72 ? 1 : 0; if (k >= 1) { c.st = 'idle'; c.k = 0; c.t = rand(0.5, 2); } }
        else { c.vy = lerp(c.vy, 2.6, 1 - Math.exp(-1.5 * dt)); c.pos.x += Math.sin(c.yaw) * c.v * dt; c.pos.z += Math.cos(c.yaw) * c.v * dt; c.y += c.vy * dt; c.yaw += c.crv * dt; r.position.set(c.pos.x, c.y, c.pos.z); fl = 1; if (c.k > 5.5) { c.st = 'away'; c.k = 0; c.t = rand(2, 7); return; } }
      } else {
        let scare = d < 4.6 || (this.fear > 0 && d < 15); if (!scare && (c.chk = (c.chk || 0) - dt) <= 0) { c.chk = 0.25; for (const z of g.zombies) if (z.state !== 'dead' && Math.hypot(z.pos.x - c.pos.x, z.pos.z - c.pos.z) < 1.5) { scare = true; break; } }
        if (scare) { c.st = 'fly'; c.k = 0; c.y = 0; c.vy = rand(3.4, 5); c.v = rand(4.5, 6.8); c.crv = rand(-0.5, 0.5); c.yaw = Math.atan2(c.pos.x - p.x, c.pos.z - p.z) + rand(-0.8, 0.8); const v = clamp(1.2 - d / 16, 0, 1), at = { x: c.pos.x, y: 1, z: c.pos.z }; SS.Audio.flap(0.6 * v, at); if (Math.random() < 0.45) SS.Audio.caw(0.5 * v, at); return; }
        if (c.t <= 0) { const B = Math.random() < 0.7 && this.body(c.pos, 11); if (B && Math.hypot(B.pos.x - p.x, B.pos.z - p.z) > 5.2 && c.st !== 'eat') { const a = rand(0, 6.28); c.tx = B.pos.x + Math.sin(a) * 0.34; c.tz = B.pos.z + Math.cos(a) * 0.34; c.bd = B; c.st = 'go'; c.t = 5; } else if (c.st !== 'eat' && Math.random() < 0.5) { const a = rand(0, 6.28), L = rand(0.4, 1.8); c.tx = c.pos.x + Math.sin(a) * L; c.tz = c.pos.z + Math.cos(a) * L; c.bd = null; c.st = 'go'; c.t = 2.5; } else { if (c.st !== 'eat') c.st = 'idle'; c.t = rand(1, 3); if (Math.random() < 0.12) SS.Audio.caw(0.3 * clamp(1.1 - d / 24, 0, 1), { x: c.pos.x, y: 0.3, z: c.pos.z }); if (c.st === 'eat' && Math.random() < 0.3) c.st = 'idle'; } }
        let hop = 0; if (c.st === 'go') { const dx = c.tx - c.pos.x, dz = c.tz - c.pos.z, L = Math.hypot(dx, dz); if (L < 0.1) { c.st = c.bd && c.bd.state === 'dead' ? 'eat' : 'idle'; c.t = rand(1.5, 4); if (c.st === 'eat') c.yaw = Math.atan2(c.bd.pos.x - c.pos.x, c.bd.pos.z - c.pos.z); } else { c.yaw = turn(c.yaw, Math.atan2(dx, dz), 1 - Math.exp(-8 * dt)); const h = (t * 2.6) % 1; hop = h < 0.6 ? Math.sin((h / 0.6) * PI) : 0; if (h < 0.6) { _a.set(c.pos.x, 0, c.pos.z); g.moveCircle(_a, Math.sin(c.yaw) * 1.5 * dt, Math.cos(c.yaw) * 1.5 * dt, 0.12); c.pos.x = _a.x; c.pos.z = _a.z; } } }
        r.position.set(c.pos.x, hop * 0.07, c.pos.z); const pk = c.st === 'eat' ? Math.max(0, Math.sin(t * 7)) : Math.max(0, Math.sin(t * 1.1) - 0.86) * 7; m.b.rotation.x = 0.1 + pk * 0.55; m.h.rotation.set(pk * 0.5, c.st === 'idle' ? Math.round(Math.sin(t * 1.3) * 1.6) * 0.45 : 0, Math.round(Math.sin(t * 0.9 + 1)) * 0.25);
      }
      r.rotation.y = c.yaw; if (fl) { m.b.rotation.x = glide ? 0.05 : -0.35; m.h.rotation.set(0.2, 0, 0); } const w = Math.sin(t * 24); for (const [a, o, s] of m.W) { if (fl) { a.rotation.set(0, 0, s * (glide ? 0.16 : 0.2 + w * 0.85)); o.rotation.set(0, 0, s * (glide ? -0.1 : -0.15 + Math.sin(t * 24 - 0.9) * 0.55)); a.scale.setScalar(1); o.visible = true; } else { a.rotation.set(0.12, s * 1.32, s * -0.75); a.scale.set(0.82, 1, 0.8); o.rotation.set(0, 0, 0); o.visible = false; } }
      for (const l of m.legs) l.visible = !fl || !glide;
    }
    buzz(dt) { // flies: three bodies at most, whichever have been lying there longest
      const g = this.g, P = this.fp, B = []; for (const z of g.zombies) if (z.state === 'dead' && !z.gone && z.deadT > 3 && z.deadT < 9.4 && z.dist < 16 && !(z.t.extra)) { B.push(z); if (B.length > 2) break; } const t = this.t;
      for (let i = 0; i < this.nf; i++) { const f = this.fs[i], z = B.length ? B[i % B.length] : null, j = i * 3; if (!z) { P[j + 1] = -99; continue; } const k = Math.min(1, (z.deadT - 3) / 1.5) * f[3]; P[j] = z.pos.x + Math.sin(t * f[1] + f[0]) * k + Math.sin(t * 17 + f[2]) * 0.03; P[j + 1] = 0.3 + Math.abs(Math.sin(t * f[1] * 0.7 + f[2])) * 0.45; P[j + 2] = z.pos.z + Math.cos(t * f[1] * 0.9 + f[2]) * k + Math.cos(t * 19 + f[0]) * 0.03; } this.flies.geometry.attributes.position.needsUpdate = true;
      if (B.length && (this.bz = (this.bz || 0) - dt) <= 0) { this.bz = rand(1.2, 2.6); const z = B[0]; SS.Audio.flyBuzz(0.3 * clamp(1 - z.dist / 6, 0, 1), { x: z.pos.x, y: 0.5, z: z.pos.z }); }
    }

    // ================= the habits of the dead =================
    // host. True = it did its own thing this frame
    think(z, dt, tg, dist) {
      const g = this.g; if (z.gait === 'none' || z.crawler || z.quad) { if (z.state === 'trip' || z.state === 'feed') z.set('chase'); return false; }
      if (z.state === 'trip') { const v = z.tripV * Math.max(0, 1 - z.st / 0.55); if (v > 0.05) g.moveCircle(z.pos, Math.sin(z.face) * v * dt, Math.cos(z.face) * v * dt, 0.25); if (z.st > 1.45) z.set('chase'); return true; }
      if (z.state === 'feed') {
        const b = z.feedB; if (b && b.state === 'dead') { b.deadT = Math.min(b.deadT, 6.5); z.face = turn(z.face, Math.atan2(b.pos.x - z.pos.x, b.pos.z - z.pos.z), 1 - Math.exp(-6 * dt)); } z.feedT -= dt;
        if (!b || b.state !== 'dead' || b.gone || z.feedT <= 0 || z.hp < z.feedHp || dist < 4.3 || (g.lastShot > g.clock - 0.2 && dist < 12)) { z.feedCd = rand(9, 18); z.feedB = null; z.set(dist < 14 ? 'stare' : 'chase'); z.stareT = rand(0.45, 0.8); } return true;
      }
      if (z.state !== 'chase') return false; if (g.cash) { z.feedB = null; return false; } // (money first)
      // something is lying there. It smells good
      z.feedCd = (z.feedCd === undefined ? rand(0.3, 3) : z.feedCd) - dt;
      if (z.feedB) { const b = z.feedB, dx = b.pos.x - z.pos.x, dz = b.pos.z - z.pos.z, d = Math.hypot(dx, dz); z.feedWT -= dt; if (b.state !== 'dead' || b.gone || dist < 4.6 || z.feedWT <= 0 || z.hp < z.feedHp) { z.feedB = null; z.feedCd = rand(8, 15); return false; } if (d < 0.5) { z.set('feed'); z.feedT = rand(4, 8.5); return true; } const a = g.steer(z, Math.atan2(dx, dz), z.rad, d), v = z.speed * (z.runGait ? 0.6 : 1.15); z.face = turn(z.face, a, 1 - Math.exp(-5 * dt)); g.moveCircle(z.pos, Math.sin(a) * v * dt, Math.cos(a) * v * dt, z.rad); z.anim += dt * v * 3.4; if (z.sideT > 0) z.sideT -= dt; return true; }
      if (z.feedCd <= 0) { z.feedCd = rand(1.2, 3.2); if (dist > 6.4 && !g.md && this.busyN() < 3 && g.aliveCount() + g.toSpawn > 4 && !(g.frozen > 0)) { const b = this.body(z.pos, 6, 0.8); if (b && b !== z && !b.boss && g.clearPath(z.pos.x, z.pos.z, b.pos.x, b.pos.z, 0.2)) { z.feedB = b; z.feedWT = 6; z.feedHp = z.hp; return true; } } }
      // runners do not look where they put their feet
      if (z.runGait && !(z.tripC > 0)) { z.tripC = 0.2; const b = this.body(z.pos, 0.42, 0); if (b && b !== z.over) { z.over = b; if (Math.random() < 0.16 && dist > 2.2) { z.tripV = z.speed * 1.1; z.set('trip'); g.zfx(z, 'trip'); return true; } } else if (!b) z.over = null; } else if (z.tripC > 0) z.tripC -= dt;
      // the last one left stops, looks at you, and stops walking
      if (!z.rage && g.phase === 'wave' && g.toSpawn <= 0 && !g.md && g.wave > 1 && !(g.frozen > 0) && g.aliveCount() === 1) { z.lastT = (z.lastT || 0) + dt; if (z.lastT > 2.5 && dist > 4 && !g.cash) { z.rage = true; z.speed = Math.max(z.speed, 2.9 + Math.min(1, g.wave * 0.04)); z.limp = false; z.set('stare'); z.stareT = 1.15; g.zfx(z, 'last'); return true; } }
      return false;
    }
    busyN() { let n = 0; for (const z of this.g.zombies) if (z.state === 'feed' || (z.feedB && z.state === 'chase')) n++; return n; }
    // everyone, every frame, on top of the walk
    overlay(z, J, dt) {
      if (z.gait === 'none' || z.crawler || z.quad || z.state === 'rise' || z.state === 'getup') return; const g = this.g, r = z.root, t = z.jawT, L = (j, x, y, q, k) => { j.rotation.x = lerp(j.rotation.x, x, k); j.rotation.y = lerp(j.rotation.y, y, k); j.rotation.z = lerp(j.rotation.z, q, k); };
      // on its knees, both hands in it
      z.fdK = lerp(z.fdK || 0, z.state === 'feed' ? 1 : 0, 1 - Math.exp(-7 * dt)); if (z.fdK > 0.01) {
        const k = z.fdK, pull = Math.max(0, Math.sin(t * 2.7)), tug = Math.sin(t * 21) * 0.05 * pull; J.hips.position.y = lerp(J.hips.position.y, 0.4, k); L(J.thL, -1.15, 0, 0.32, k); L(J.thR, -1.05, 0, -0.3, k); L(J.knL, 2.25, 0, 0, k); L(J.knR, 2.2, 0, 0, k); L(J.spine, 0.92 - pull * 0.34 + tug, 0, 0, k); L(J.head, 0.42 - pull * 0.75, Math.sin(t * 2.7) * 0.2 * pull, 0.2 * Math.sin(t * 1.3), k); L(J.shL, -0.98 + pull * 0.28, 0, 0.12, k); L(J.shR, -1.05 + pull * 0.34 + tug, 0, -0.12, k); L(J.elL, -0.5 - pull * 1.15, 0, 0, k); L(J.elR, -0.5 - pull * 1.25, 0, 0, k); if (J.neck) J.neck.rotation.y *= 1 - k; if (J.jaw) J.jaw.rotation.x = 0.12 + Math.abs(Math.sin(t * 8)) * 0.35;
        if (z.state === 'feed' && (z.chT = (z.chT || 0) - dt) <= 0) { z.chT = rand(0.35, 0.7); const x = z.pos.x + Math.sin(z.face) * 0.45, y = z.pos.z + Math.cos(z.face) * 0.45; for (let i = 0; i < 4; i++) g.fx.blood.emit(_a.set(x + rand(-0.1, 0.1), rand(0.3, 0.6), y + rand(-0.1, 0.1)), _b.set(rand(-0.7, 0.7), rand(0.2, 1.2), rand(-0.7, 0.7)), 0.5, rand(0.012, 0.022)); if (z.dist < 13) SS.Audio.chew(0.5 * clamp(1 - z.dist / 13, 0, 1), { x, y: 0.4, z: y }); } return; }
      // flat on its face, then up on its hands
      if (z.state === 'trip') { const s = z.st, dn = ease(clamp(s / 0.32, 0, 1)), up = ease(clamp((s - 0.85) / 0.6, 0, 1)), k = dn * (1 - up); r.rotation.x = 1.42 * k; r.position.y = 0.14 * k * z.scale; J.shL.rotation.set(-2.6 * dn + 1.5 * up, 0, 0.45); J.shR.rotation.set(-2.5 * dn + 1.4 * up, 0, -0.45); J.elL.rotation.x = J.elR.rotation.x = -0.25 - up * 0.6; J.head.rotation.x = -0.75 * k; J.thL.rotation.x = 0.1 + Math.sin(s * 16) * 0.35 * (1 - dn) - 0.7 * up * (1 - up) * 2; J.thR.rotation.x = -0.1; J.knL.rotation.x = 0.3 + 1.6 * up * (1 - up) * 2; J.knR.rotation.x = 0.5 * k; J.spine.rotation.x = 0.1; return; }
      // your flashlight, right in the eyes
      if (z.glare > 0) z.glare -= dt; const lit = g.flashOn && this.dark && z.dist < 8.5 && z.dist > 1.4 && (z.state === 'chase' || z.state === 'stare') && !g.isOut() && !(z.glare > 0) && !(z.glCd > g.clock); if (lit) { const p = g.player, dx = (z.pos.x - p.pos.x) / z.dist, dz = (z.pos.z - p.pos.z) / z.dist, on = -Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz, faces = -(Math.sin(z.face) * dx + Math.cos(z.face) * dz); if (on > 0.982 && faces > 0.6) { z.glT = (z.glT || 0) + dt; if (z.glT > 0.28) { z.glT = 0; z.glCd = g.clock + rand(6, 12); if (Math.random() < 0.6) { z.glare = rand(0.8, 1.5); z.glS = Math.random() < 0.5 ? 'L' : 'R'; if (Math.random() < 0.5) SS.Audio.groan(0.3, g.sp(z), 1.25); } } } else z.glT = 0; }
      z.glK = lerp(z.glK || 0, z.glare > 0 ? 1 : 0, 1 - Math.exp(-11 * dt)); if (z.glK > 0.01) { const k = z.glK, s = z.glS === 'L' ? 1 : -1, sh = J['sh' + (s > 0 ? 'L' : 'R')], el = J['el' + (s > 0 ? 'L' : 'R')]; L(sh, -1.75 + Math.sin(t * 15) * 0.03, 0, -s * 0.62, k); L(el, -1.72, 0, 0, k); L(J.head, 0.35, -s * 0.5, s * 0.3, k); L(J.spine, -0.14, -s * 0.22, s * 0.1, k); }
      // too close to the next one: a snap, an elbow
      if (z.snarl > 0) { z.snarl -= dt; const k = Math.sin(clamp(1 - z.snarl / 0.75, 0, 1) * PI), s = z.snS; J.neck.rotation.y = lerp(J.neck.rotation.y, s * 1.25, k); J.head.rotation.x -= 0.2 * k; J.spine.rotation.y += s * 0.4 * k; J['sh' + (s > 0 ? 'L' : 'R')].rotation.set(-0.6 * k, 0, s * 1.0 * k); if (J.jaw) J.jaw.rotation.x = 0.65 * k; }
      else if (z.state === 'chase' && z.dist < 15 && (z.snT = (z.snT === undefined ? rand(1, 6) : z.snT) - dt) <= 0) { z.snT = rand(2.5, 7); for (const o of g.zombies) { if (o === z || o.state !== 'chase' || o.gait === 'none' || o.snarl > 0) continue; const dx = o.pos.x - z.pos.x, dz = o.pos.z - z.pos.z; if (dx * dx + dz * dz > 1) continue; const a = Math.atan2(dx, dz); z.snarl = o.snarl = 0.75; z.snS = Math.sin(a - z.face) > 0 ? 1 : -1; o.snS = Math.sin(a + PI - o.face) > 0 ? 1 : -1; SS.Audio.snap(0.4 * clamp(1.1 - z.dist / 15, 0, 1), g.sp(z)); break; } }
    }
    fx(z, k, near, pan) { if (k === 'trip') { SS.Audio.fallOver(near, pan); return true; } if (k === 'last') { z.rage = true; SS.Audio.screech(0.6 * near, pan); return true; } return false; }
    dispose() { for (const c of this.all) this.g.scene.remove(c.m.root); if (this.flies) { this.g.scene.remove(this.flies); this.flies.geometry.dispose(); this.flies.material.dispose(); } this.all.length = 0; }
  }
  SS.Life = Life;

  Object.assign(SS.Audio, {
    slowDown() { if (!this.ctx) return; const o = this.bus(0, 0.5); this.sub(0, 96, 34, 0.9, 0.7, o, {}); this.burst(0, 0.8, 0.16, o, { color: 'pink', type: 'lowpass', f0: 2400, f1: 160, q: 0.8, atk: 0.01 }); this.thump(0.02, 0.6, o, 60); },
    squeak(v, pos) { if (!this.ctx || v < 0.03) return; const o = this.bus(pos, 0.2); for (let i = 0, n = 1 + ((Math.random() * 3) | 0); i < n; i++) { const f = rand(2600, 3600); this.tone(f, rand(0.03, 0.06), 'triangle', 0.09 * v, f * rand(1.1, 1.35), i * 0.07, o); } },
    caw(v, pos) { if (!this.ctx || v < 0.03) return; const o = this.bus(pos, 0.45); for (let i = 0, n = 2 + ((Math.random() * 2) | 0); i < n; i++) this.vox(i * 0.36, 0.24, 0.3 * v, o, { f0: 430, f1: 340, form: [[1150, 1900, 3100], [900, 1650, 2900]], rough: 1, breath: 0.5, bright: 5200, atk: 0.02, chest: 0.05, drive: 5 }); },
    flap(v, pos) { if (!this.ctx || v < 0.03) return; const o = this.bus(pos, 0.2); for (let i = 0; i < 7; i++) this.burst(i * 0.085, 0.07, 0.24 * v * (1 - i * 0.1), o, { color: 'pink', type: 'bandpass', f0: 520, f1: 1100, q: 0.8, atk: 0.02 }); },
    flyBuzz(v, pos) { if (!this.ctx || v < 0.03) return; const o = this.bus(pos, 0.05), f = rand(170, 230); this.tone(f, rand(0.4, 0.9), 'sawtooth', 0.045 * v, f * rand(0.86, 1.15), 0, o); },
    chew(v, pos) { if (!this.ctx || v < 0.03) return; const o = this.bus(pos, 0.15); this.burst(0, 0.09, 0.4 * v, o, { color: 'pink', type: 'lowpass', f0: 1500, f1: 420, q: 2.2, atk: 0.01 }); this.burst(0.07, 0.07, 0.26 * v, o, { color: 'pink', type: 'bandpass', f0: 800, f1: 1700, q: 1.6, atk: 0.02 }); if (Math.random() < 0.3 && this.boneCrack) this.boneCrack(0.22 * v, pos); },
    snap(v, pos) { if (!this.ctx || v < 0.03) return; const o = this.bus(pos, 0.2); this.vox(0, 0.34, 0.5 * v, o, { f0: 128, f1: 92, form: [[640, 1150, 2400], [420, 980, 2300]], rough: 1, breath: 0.5, drive: 6, atk: 0.012 }); this.clack(0.2, 0.35 * v, o, 2100); },
    fallOver(v, pos) { if (!this.ctx || v < 0.03) return; const o = this.bus(pos, 0.25); this.thump(0.26, 0.9 * v, o, 75); this.burst(0.26, 0.16, 0.4 * v, o, { color: 'pink', type: 'lowpass', f0: 900, f1: 260, q: 0.8 }); this.vox(0.02, 0.26, 0.35 * v, o, { f0: 170, f1: 120, form: [[620, 1200, 2400], [400, 900, 2200]], rough: 0.7, breath: 0.4 }); this.clack(0.34, 0.25 * v, o, 1300); },
  });
})(window.SS);
