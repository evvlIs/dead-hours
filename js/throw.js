// DEAD HOURS - things you throw (X, or the hand button on phones; N or a long press picks another).
// Widow's Cocktail: a bottle with a burning rag, and a floor on fire. Dinner Bell: it rings, the dead come to the table, and then
// it goes off. Grave Salt: a circle poured round your feet that the dead cannot cross. Everyone sees the same throw; the host
// decides what it does to the dead.
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand, PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = (v) => Math.round(v * 100) / 100;
  const ORDER = ['m', 'b', 's'], KINDS = {
    m: { name: "Widow's Cocktail", max: 4, start: 2, col: '#ff8a3a', svg: '<path d="M10 2h4v5l2.2 3.4V21a1 1 0 0 1-1 1H8.800a1 1 0 0 1-1-1V10.400L10 7z"/><path d="M12 2c-2-1.500 1-2.500 0-4.500 2.600 1.300 2.800 3.200 1.500 4.500" class="f"/>' },
    b: { name: 'Dinner Bell', max: 2, start: 1, col: '#ffd060', svg: '<path d="M12 3a1.500 1.500 0 0 1 1.500 1.500C17 5.600 18 9 18 13l2 4H4l2-4c0-4 1-7.400 4.500-8.500A1.500 1.500 0 0 1 12 3z"/><circle cx="12" cy="19.500" r="2"/>' },
    s: { name: 'Grave Salt', max: 2, start: 1, col: '#e8f0ff', svg: '<path d="M8 8h8l1.500 13h-11z"/><path d="M8.500 7a3.500 3.500 0 0 1 7 0z"/><circle cx="10.500" cy="4.800" r=".6" class="f"/><circle cx="13.500" cy="4.800" r=".6" class="f"/>' },
  };
  const std = (c, r, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r === undefined ? 0.7 : r }, o || {}));
  let MT = null; const mats = () => MT || (MT = {
    glass: std(0x3a1c0c, 0.12, { metalness: 0.2 }), rag: std(0xc8b898, 0.95), brass: std(0xc89a3c, 0.25, { metalness: 0.8 }), wood: std(0x4a2814, 0.6), red: std(0x7a1018, 0.5),
    salt: new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, map: SS.tex(256, 256, (x, s) => { x.clearRect(0, 0, s, s); for (let i = 0; i < 5200; i++) { const a = rand(0, TAU), r = s * (0.44 + (Math.random() + Math.random() - 1) * 0.045), v = 200 + rand(0, 55) | 0; x.fillStyle = `rgba(${v},${v},${v},${rand(0.4, 1)})`; x.fillRect(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r, 1.6, 1.6); } }) }),
    saltG: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.4, map: SS.tex(128, 128, (x, s) => { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); x.strokeStyle = 'rgba(150,180,255,0.35)'; for (const w of [16, 9, 4]) { x.lineWidth = w; x.beginPath(); x.arc(s / 2, s / 2, s * 0.44, 0, 7); x.stroke(); } }) }),
    fire: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: SS.tex(128, 128, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, '#ffb050'); g.addColorStop(0.45, '#b8440c'); g.addColorStop(0.8, '#300800'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, s, s); x.globalCompositeOperation = 'multiply'; for (let i = 0; i < 50; i++) { x.fillStyle = `rgba(${rand(40, 255) | 0},${rand(20, 120) | 0},20,0.35)`; x.beginPath(); x.arc(rand(0, s), rand(0, s), rand(4, 16), 0, 7); x.fill(); } }) }),
    scorch: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -2, map: SS.tex(128, 128, (x, s) => { x.clearRect(0, 0, s, s); for (let i = 0; i < 60; i++) { const a = rand(0, TAU), d = rand(0, 0.36) * s, g = x.createRadialGradient(0, 0, 0, 0, 0, 14); g.addColorStop(0, 'rgba(6,4,3,0.4)'); g.addColorStop(1, 'rgba(6,4,3,0)'); x.save(); x.translate(s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d); x.fillStyle = g; x.fillRect(-14, -14, 28, 28); x.restore(); } }) }),
  });
  const mesh = (p, g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const model = (k) => {
    const g = new THREE.Group(), M = mats(); g.userData.noCollide = true;
    if (k === 'm') { mesh(g, SS.geo('thBot', () => new THREE.LatheGeometry([[0, 0], [0.042, 0], [0.045, 0.01], [0.045, 0.13], [0.016, 0.18], [0.016, 0.24], [0.02, 0.245]].map(([a, b]) => new THREE.Vector2(a, b)), 16).translate(0, -0.1, 0)), M.glass); mesh(g, SS.geo('thRag', () => new THREE.ConeGeometry(0.02, 0.09, 7).rotateX(PI)), M.rag, 0, 0.17, 0); }
    else if (k === 'b') { mesh(g, SS.geo('thBell', () => new THREE.LatheGeometry([[0.12, 0], [0.115, 0.015], [0.085, 0.05], [0.07, 0.12], [0.045, 0.16], [0, 0.17]].map(([a, b]) => new THREE.Vector2(a, b)), 22)), M.brass); mesh(g, SS.geo('thHan', () => new THREE.CylinderGeometry(0.014, 0.02, 0.13, 10)), M.wood, 0, 0.235, 0); mesh(g, SS.geo('thKnob', () => new THREE.SphereGeometry(0.024, 10, 8)), M.wood, 0, 0.31, 0); mesh(g, SS.geo('thClap', () => new THREE.SphereGeometry(0.03, 10, 8)), M.brass, 0, 0.01, 0); mesh(g, SS.geo('thBow', () => new THREE.TorusGeometry(0.05, 0.01, 6, 18).rotateX(PI / 2)), M.red, 0, 0.165, 0); }
    return g;
  };

  class Throw {
    constructor(g) {
      this.g = g; this.n = {}; for (const k of ORDER) this.n[k] = KINDS[k].start; this.cur = 'm'; this.cd = 0; this.air = []; this.fires = []; this.salts = []; this.bell = null; this.wave = 0; this.off = g.mode && g.mode.id === 'lastbullet'; this.key = '';
      const w = document.querySelector('.wbox'); this.el = document.getElementById('thr'); if (!this.el && w) { this.el = document.createElement('div'); this.el.id = 'thr'; w.appendChild(this.el); } if (this.el) this.el.style.display = this.off ? 'none' : '';
      const tb = document.querySelector('#touchLayer [data-act="throw"]'); if (tb) tb.style.display = this.off ? 'none' : ''; this.hud();
    }
    svg(k) { return `<svg viewBox="0 -3 24 26" aria-hidden="true">${KINDS[k].svg}</svg>`; }
    hud() {
      const key = this.cur + ORDER.map((k) => this.n[k]).join(); if (key === this.key) return; this.key = key;
      if (this.el) this.el.innerHTML = ORDER.map((k) => `<span class="${k === this.cur ? 'on' : ''}${this.n[k] ? '' : ' no'}" style="--c:${KINDS[k].col}">${this.svg(k)}<b>${this.n[k]}</b></span>`).join('') + '<kbd>X</kbd>';
      const tb = document.querySelector('#touchLayer [data-act="throw"]'); if (tb) tb.innerHTML = this.svg(this.cur) + `<b>${this.n[this.cur]}</b>`;
    }
    pick() { if (this.off) return; let i = ORDER.indexOf(this.cur); for (let k = 1; k <= 3; k++) { const n = ORDER[(i + k) % 3]; if (this.n[n] || k === 3) { this.cur = n; break; } } this.g.toast(KINDS[this.cur].name.toUpperCase()); if (SS.Audio.ctx) SS.Audio.clink(0, 0.12, SS.Audio.bus(0, 0.05), 2600); this.hud(); }
    give(k, n = 1) { this.n[k] = Math.min(KINDS[k].max, this.n[k] + n); this.hud(); }
    refill() { for (const k of ORDER) this.give(k, 1); } // an ammo box
    use() {
      const g = this.g, p = g.player; if (this.off || g.isOut() || g.over || this.cd > 0 || g.stair || g.held) return;
      if (!this.n[this.cur]) { const o = ORDER.find((k) => this.n[k]); SS.Audio.deny(); if (o) { this.cur = o; this.hud(); g.toast('OUT · ' + KINDS[o].name.toUpperCase() + ' NEXT'); } else g.toast('NOTHING LEFT TO THROW'); return; }
      const k = this.cur; this.n[k]--; this.cd = 0.7; p.switchT = Math.max(p.switchT || 0, 0.3); let m;
      if (k === 's') m = { t: 'thr', k, x: r2(p.pos.x), z: r2(p.pos.z), by: g.myId };
      else { const f = new V3(0, 0, -1).applyQuaternion(g.camera.quaternion), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw), sp = k === 'm' ? 14 : 11.5; m = { t: 'thr', k, x: r2(p.pos.x + rx * 0.25), y: r2((p.y || 0) + 1.45), z: r2(p.pos.z + rz * 0.25), v: [r2(f.x * sp), r2(f.y * sp + 3.2), r2(f.z * sp)], by: g.myId }; }
      this.start(m); if (g.net) g.net.send(m); if (!this.n[k]) { const o = ORDER.find((q) => this.n[q]); if (o) this.cur = o; } this.hud();
      if (SS.Prog) SS.Prog.ev(g, { k: 'throw' });
    }
    start(m) { // every client
      const a = SS.Audio, g = this.g; if (!KINDS[m.k]) return;
      if (m.k === 's') { this.pour(m); return; }
      const o = model(m.k); o.position.set(m.x, m.y, m.z); g.scene.add(o); this.air.push({ k: m.k, o, by: m.by, v: new V3(...m.v), t: 0, b: 0 });
      if (a.ctx) a.whoosh(0, 0.3, 0.16, a.bus({ x: m.x, y: m.y, z: m.z }, 0.1), 500, 1500);
    }
    land(q, pt) { const g = this.g; g.scene.remove(q.o); if (q.k === 'm') this.burn(pt, q.by); else this.ring(pt, q.by, q.o); }
    // ---- fire ----
    burn(pt, by) {
      const g = this.g, a = SS.Audio, M = mats(), R = 2.5, f = new THREE.Mesh(SS.geo('thPool', () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2)), M.fire.clone()), s = new THREE.Mesh(f.geometry, M.scorch); f.position.set(pt.x, 0.03, pt.z); s.position.set(pt.x, 0.02, pt.z); s.scale.setScalar(R * 2.1); f.userData.noCollide = s.userData.noCollide = true; f.scale.setScalar(0.1); g.scene.add(f); g.scene.add(s);
      const pts = []; for (let i = 0; i < 40 && pts.length < 22; i++) { const an = rand(0, TAU), d = Math.sqrt(Math.random()) * R * 0.9, x = pt.x + Math.cos(an) * d, z = pt.z + Math.sin(an) * d; if (g.canStand(x, z, 0.05)) pts.push([x, z]); }
      this.fires.push({ x: pt.x, z: pt.z, R, t: 0, len: 7.5, by, f, s, pts, dt: 0, e: 0, cr: 0 }); const G = g.wonder && g.wonder.glow; if (G) for (let i = 0; i < 46; i++) G.emit(new V3(pt.x, 0.3, pt.z), new V3(rand(-1, 1), rand(0.1, 1.2), rand(-1, 1)).multiplyScalar(rand(2, 6)), rand(0.3, 0.8), rand(0.2, 0.5), [0xff8a1a, 0xffc040, 0xff4a10][i % 3], { drag: 2.5, g: 0.3 });
      g.fx.flashLight.color.setHex(0xff8a30); g.fx.flashLight.position.set(pt.x, 1, pt.z); g.fx.flashLight.intensity = 6; g.fx.flashT = 0.25;
      if (a.ctx) { const o = a.bus({ x: pt.x, y: 0.3, z: pt.z }, 0.25); for (let i = 0; i < 7; i++) a.clink(i * 0.018 + rand(0, 0.02), 0.22, o, rand(2600, 6000), 0.09); a.burst(0.03, 0.9, 0.5, o, { color: 'brown', type: 'lowpass', f0: 900, f1: 180, q: 0.5 }); a.whoosh(0.02, 0.6, 0.3, o, 200, 900); }
    }
    // ---- the bell ----
    ring(pt, by, o) {
      const g = this.g; if (this.bell) this.toll(true); o.position.set(pt.x, 0, pt.z); o.rotation.set(0, rand(0, 6), 0); g.scene.add(o); this.bell = g.lure = { x: pt.x, z: pt.z, t: 7.5, by, o, next: 0.15, n: 0, near: Math.hypot(pt.x - g.player.pos.x, pt.z - g.player.pos.z) < 14 };
    }
    toll(cut) { // it stops ringing: grace
      const g = this.g, B = this.bell; if (!B) return; g.scene.remove(B.o); this.bell = g.lure = null; for (const z of g.zombies) z.greedy = z.atCash = false; if (cut === 'gone') return;
      const c = new V3(B.x, 0.5, B.z), G = g.wonder && g.wonder.glow, d = Math.hypot(B.x - g.camera.position.x, B.z - g.camera.position.z); if (G) for (let i = 0; i < 60; i++) G.emit(c, new V3(rand(-1, 1), rand(-0.1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(3, 9)), rand(0.3, 0.8), rand(0.2, 0.55), [0xffd060, 0xffa030, 0xfff0c0][i % 3], { drag: 2.4 });
      if (g.wonder) g.wonder.ring(new V3(B.x, 0, B.z), 0xffc050, 4.2); g.fx.flashLight.color.setHex(0xffc060); g.fx.flashLight.position.copy(c); g.fx.flashLight.intensity = 8; g.fx.flashT = 0.16; SS.Audio.explode(clamp(1.25 - d / 28, 0.15, 1), { x: B.x, y: 0.5, z: B.z }); if (d < 12) g.shake = Math.max(g.shake, 1 - d / 12);
      if (g.isHost) this.hurt(B.x, B.z, 4.4, (z, k) => (z.boss ? z.maxHp * 0.05 : z.maxHp * (0.55 + 0.7 * k)) + 120, B.by, 6);
    }
    hurt(x, z0, R, dmg, by, kb) { const g = this.g, c = new V3(); for (const z of [...g.zombies]) { if (z.state === 'dead' || z.hidden || z.state === 'rise') continue; const dx = z.pos.x - x, dz = z.pos.z - z0, d = Math.hypot(dx, dz); if (d > R) continue; z.J.chest.getWorldPosition(c); if (kb && z.kb && !z.boss) z.kb.set(dx / (d || 1), 0, dz / (d || 1)).multiplyScalar(kb); z.damage(Math.round(dmg(z, 1 - d / R)), 'body', c, new V3(dx / (d || 1), 0.4, dz / (d || 1)).normalize(), d, by); } }
    // ---- the circle ----
    pour(m) {
      const g = this.g, M = mats(), a = SS.Audio, R = 2.3, geo = SS.geo('thPool', () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2)), s = new THREE.Mesh(geo, M.salt), h = new THREE.Mesh(geo, M.saltG.clone()); s.position.set(m.x, 0.025, m.z); h.position.set(m.x, 0.035, m.z); s.receiveShadow = true; s.userData.noCollide = h.userData.noCollide = true; s.scale.setScalar(0.1); g.scene.add(s); g.scene.add(h); this.salts.push({ x: m.x, z: m.z, R, t: 0, len: 13, s, h, hit: 0 });
      if (a.ctx) { const o = a.bus({ x: m.x, y: 0.4, z: m.z }, 0.15); for (let i = 0; i < 5; i++) a.burst(i * 0.1, 0.16, 0.12, o, { type: 'highpass', f0: 4200 + i * 300, q: 0.5, atk: 0.04 }); [523, 784, 1175].forEach((f, i) => a.tone(f, 1.2, 'sine', 0.03, null, 0.35 + i * 0.08, o)); }
    }
    update(dt) {
      const g = this.g, G = g.wonder && g.wonder.glow, a = SS.Audio; this.cd -= dt;
      if (g.wave !== this.wave) { if (this.wave) { this.give('m'); if (g.wave % 2 === 0) this.give('b'); if (g.wave % 3 === 0) this.give('s'); } this.wave = g.wave; }
      for (const q of [...this.air]) {
        q.t += dt; q.v.y -= 13 * dt; const len = q.v.length() * dt, d = q.v.clone().normalize(), w = g.rayWall(q.o.position, d, len + 0.06); q.o.rotation.x += dt * 9; q.o.rotation.z += dt * 4;
        if (q.k === 'm' && G) G.emit(q.o.position.clone().add(new V3(0, 0.12, 0)), new V3(rand(-0.3, 0.3), 0.6, rand(-0.3, 0.3)), 0.35, 0.2, q.t * 20 % 2 < 1 ? 0xff8a20 : 0xffd060);
        let hit = null; if (q.k === 'm' && !w.hit) for (const z of g.zombies) if (z.state !== 'dead' && !z.hidden && Math.hypot(z.pos.x - q.o.position.x, z.pos.z - q.o.position.z) < 0.5 && q.o.position.y < 1.9 * (z.scale || 1)) { hit = q.o.position.clone(); break; }
        if (!hit && w.hit) { const nr = w.normal; if (q.k === 'b' && nr && nr.y < 0.5 && q.b++ < 3) { q.v.addScaledVector(nr, -1.6 * q.v.dot(nr)).multiplyScalar(0.55); q.o.position.addScaledVector(nr, 0.05); if (a.ctx) a.clink(0, 0.2, a.bus(q.o.position, 0.2), 1700, 0.3); continue; } hit = w.point.clone(); if (nr && nr.y < 0.5) hit.addScaledVector(nr, 0.35); }
        if (!hit && (q.o.position.y < 0.02 || q.t > 4)) hit = q.o.position.clone();
        if (hit) { this.air.splice(this.air.indexOf(q), 1); let n = 0; while (!g.canStand(hit.x, hit.z, 0.12) && n++ < 14) { hit.x -= d.x * 0.15; hit.z -= d.z * 0.15; } hit.y = 0; this.land(q, hit); } else q.o.position.addScaledVector(d, len);
      }
      for (const F of [...this.fires]) {
        F.t += dt; const k = Math.min(1, F.t * 5) * Math.min(1, (F.len - F.t) / 1.2); F.f.scale.setScalar(Math.max(0.01, F.R * 2.3 * (0.4 + 0.6 * k))); F.f.material.opacity = Math.max(0, k * (0.75 + Math.random() * 0.25)); F.e -= dt;
        if (G && F.e <= 0 && F.pts.length) { F.e = SS.mobile ? 0.05 : 0.022; const [x, z] = F.pts[Math.floor(Math.random() * F.pts.length)]; G.emit(new V3(x, 0.12, z), new V3(rand(-0.2, 0.2), rand(1.0, 2.4), rand(-0.2, 0.2)), rand(0.35, 0.8), rand(0.3, 0.62) * (0.4 + 0.6 * k), [0xff7a18, 0xffb030, 0xff4a10, 0xffe080][Math.floor(Math.random() * 4)], { s1: 0.05 }); }
        if ((F.cr -= dt) <= 0 && a.ctx) { F.cr = rand(0.05, 0.16); a.burst(0, rand(0.02, 0.07), rand(0.04, 0.14) * k, a.bus({ x: F.x, y: 0.4, z: F.z }, 0.12), { type: 'bandpass', f0: rand(900, 3200), q: 1.4 }); }
        if (g.isHost && (F.dt -= dt) <= 0) { F.dt = 0.4; this.hurt(F.x, F.z, F.R, (z) => { if (g.applyWfx) g.applyWfx(z, 'burn', F.by); return z.boss ? 40 + z.maxHp * 0.004 : 24 + z.maxHp * 0.09; }, F.by, 0); const p = g.player; for (const t of g.targets()) if (t.id === F.by && Math.hypot(t.pos.x - F.x, t.pos.z - F.z) < F.R * 0.8 && F.t > 0.8) g.hurtTarget(t.id, 3); void p; } // (your own fire is still a fire)
        if (F.t > F.len) { g.scene.remove(F.f); F.f.material.dispose(); this.fires.splice(this.fires.indexOf(F), 1); const s = F.s; setTimeout(() => g.scene.remove(s), 14000); }
      }
      const B = this.bell; if (B) { B.t -= dt; B.o.rotation.z = Math.sin(B.t * 22) * 0.3 * Math.min(1, B.t); B.o.position.y = Math.abs(Math.sin(B.t * 11)) * 0.04; if ((B.next -= dt) <= 0) { B.next = B.t < 1.6 ? 0.14 : 0.5; if (a.ctx) { const o = a.bus({ x: B.x, y: 0.4, z: B.z }, 0.35); a.clink(0, 0.5, o, 1180, 0.55, [1, 2.02, 2.98, 4.2]); } if (G) for (let i = 0; i < 5; i++) G.emit(new V3(B.x, 0.25, B.z), new V3(rand(-1, 1), rand(0.4, 1.4), rand(-1, 1)), 0.6, 0.12, 0xffd870, { drag: 1 }); } if (B.t <= 0) this.toll(); }
      for (const C of [...this.salts]) {
        C.t += dt; const e = 1 - Math.pow(1 - Math.min(1, C.t / 0.5), 3), out = Math.min(1, (C.len - C.t) / 1); C.s.scale.setScalar(C.R * 2 / 0.88 * e); C.h.scale.copy(C.s.scale); C.hit = Math.max(0, C.hit - dt * 3); C.h.material.opacity = (0.28 + 0.1 * Math.sin(C.t * 3) + C.hit * 0.7) * out;
        for (const z of g.zombies) { if (z.state === 'dead' || z.hidden || z.state === 'rise' || z.boss) continue; const dx = z.pos.x - C.x, dz = z.pos.z - C.z, d = Math.hypot(dx, dz) || 0.01, lim = (C.R + 0.18) * e; if (d >= lim) continue; if (C.hit < 0.2 && G) for (let i = 0; i < 8; i++) G.emit(new V3(C.x + dx / d * C.R, rand(0.05, 1.3), C.z + dz / d * C.R), new V3(rand(-0.4, 0.4), rand(0.4, 1.2), rand(-0.4, 0.4)), 0.4, 0.12, 0xc8d8ff); if (C.hit < 0.2 && a.ctx) a.burst(0, 0.25, 0.14, a.bus({ x: z.pos.x, y: 0.6, z: z.pos.z }, 0.2), { type: 'highpass', f0: 3600, q: 0.6 }); C.hit = 1; if (g.isHost) { const s = Math.min(lim - d, dt * 9); g.moveCircle(z.pos, dx / d * s, dz / d * s, z.rad || 0.25); if (z.state === 'attack' || z.state === 'lunge') z.set('chase'); } }
        if (C.t > C.len) { g.scene.remove(C.s); g.scene.remove(C.h); C.h.material.dispose(); this.salts.splice(this.salts.indexOf(C), 1); if (G) for (let i = 0; i < 26; i++) { const an = rand(0, TAU); G.emit(new V3(C.x + Math.cos(an) * C.R, 0.05, C.z + Math.sin(an) * C.R), new V3(0, rand(0.3, 1), 0), 0.8, 0.1, 0xdde6ff); } }
      }
    }
  }
  SS.Throw = Throw; SS.THROWS = KINDS;
})(window.SS);
