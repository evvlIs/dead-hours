// DEAD HOURS — Do Us Part, the mode you can only play with somebody else.
// Everyone in the room is chained to the next one by the wrist. The chain is the weapon: pulled tight it goes through them, and
// when you run apart and it snaps straight it cracks like a whip. Every wave takes a link away.
// Everybody works out the chain for themselves (it hangs between two players everyone can see) and is held back by it on their own
// screen; the host decides what it cuts, how hot it is, and tells the others: { t: 'mx', k: 'cut' | 'crack' | 'hot' | 'heat' }.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, rand = SS.rand, pick = SS.pick, R = SS.ModeRun.R, UP = new V3(0, 1, 0);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const A = () => (SS.Audio && SS.Audio.ctx ? SS.Audio : null);
  const LONG = 9.2, SHORT = 4.6, WHITE = 9; // the chain in the first wave, the shortest it gets, seconds of white heat
  const LINK = `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="2" y="8.4" width="11.5" height="7.2" rx="3.6"/><rect x="10.5" y="8.4" width="11.5" height="7.2" rx="3.6"/></svg>`;

  // ====================================================================================================================
  // One chain between two hands: a rope of points, with links laid along it
  // ====================================================================================================================
  const N = SS.mobile ? 15 : 22, PITCH = 0.112, _a = new V3(), _b = new V3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new V3(), Z = new V3(0, 0, 1);
  let GEO = null;
  function geo() {
    if (GEO) return GEO; const c = []; // a flattened ring, long the way the chain runs
    class Oval extends THREE.Curve { getPoint(t, o = new V3()) { const a = t * PI * 2, s = Math.sin(a), k = Math.cos(a); return o.set(s * 0.034, 0, k * 0.036 + Math.sign(k) * 0.034 * Math.min(1, Math.abs(k) * 2.4)); } }
    return (GEO = new THREE.TubeGeometry(new Oval(), SS.mobile ? 10 : 16, 0.0135, SS.mobile ? 5 : 7, true));
  }
  class Tie {
    constructor(md, a, b) {
      this.md = md; this.a = a; this.b = b; const g = md.g, max = Math.ceil((LONG + 5) / PITCH);
      this.p = Array.from({ length: N }, () => new V3()); this.o = Array.from({ length: N }, () => new V3()); this.fresh = true; this.d = 0; this.d0 = 0; this.taut = 0; this.v = 0; this.cd = 0; this.flash = 0; this.los = true; this.losT = 0; this.far = 0; this.rat = 0;
      this.mat = new THREE.MeshStandardMaterial({ color: 0x84868e, metalness: 0.75, roughness: 0.38, emissive: 0x000000 }); const env = SS.meleeMats && SS.meleeMats().edge.envMap; if (env) { this.mat.envMap = env; this.mat.envMapIntensity = 0.9; }
      this.hotM = new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      this.im = new THREE.InstancedMesh(geo(), this.mat, max); this.gl = new THREE.InstancedMesh(geo(), this.hotM, max); this.gl.instanceMatrix = this.im.instanceMatrix; this.gl.scale.setScalar(1);
      for (const m of [this.im, this.gl]) { m.frustumCulled = false; m.count = 0; m.userData.noCollide = true; g.scene.add(m); } this.im.castShadow = !SS.mobile; this.gl.renderOrder = 4;
    }
    // where both ends are, and what hangs between them
    step(dt, A0, B0, len, taut = 0) {
      const P = this.p, O = this.o, n = N - 1;
      if (this.fresh || P[0].distanceTo(A0) > 6 || (B0 && P[n].distanceTo(B0) > 6)) { this.fresh = false; for (let i = 0; i < N; i++) { P[i].copy(A0).lerp(B0 || _a.copy(A0).setY(0.1), i / n); if (B0) P[i].y -= Math.sin((i / n) * PI) * 0.5; O[i].copy(P[i]); } }
      const seg = len / n, k = Math.exp(-(2.6 + taut * 22) * dt), gy = 11 * dt * dt;
      for (let i = 1; i < N; i++) { const p = P[i], o = O[i], vx = (p.x - o.x) * k, vy = (p.y - o.y) * k, vz = (p.z - o.z) * k; o.copy(p); p.x += vx; p.y += vy - gy; p.z += vz; if (p.y < 0.03) { p.y = 0.03; o.x = lerp(o.x, p.x, 0.5); o.z = lerp(o.z, p.z, 0.5); } }
      for (let it = 0; it < (SS.mobile ? 10 : 16); it++) {
        P[0].copy(A0); if (B0) P[n].copy(B0);
        for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1]; _a.subVectors(b, a); const d = _a.length() || 1e-4; if (d <= seg) continue; _a.multiplyScalar(((d - seg) / d) * 0.5); if (i > 0) a.add(_a); else b.sub(_a); if (i + 1 < n || !B0) b.sub(_a); else a.add(_a); }
      }
      for (let i = 1; i < N; i++) if (P[i].y < 0.03) P[i].y = 0.03; P[0].copy(A0); if (B0) P[n].copy(B0);
    }
    draw(heat, blood, t) {
      const P = this.p, im = this.im, max = im.instanceMatrix.count; let c = 0, left = 0;
      for (let i = 0; i < N - 1 && c < max; i++) {
        const a = P[i], b = P[i + 1]; _a.subVectors(b, a); const d = _a.length(); if (d < 1e-4) continue; _a.divideScalar(d); _q.setFromUnitVectors(Z, _a); let s = left;
        for (; s < d && c < max; s += PITCH) { _r.setFromAxisAngle(Z, (c % 2) * PI / 2 + 0.3); _m.compose(_b.copy(a).addScaledVector(_a, s), _r.premultiply(_q), _s.set(1, 1, 1)); im.setMatrixAt(c++, _m); }
        left = s - d;
      }
      im.count = this.gl.count = c; im.instanceMatrix.needsUpdate = true;
      const h = heat, f = this.flash, w = clamp((h - 0.8) / 0.2, 0, 1); this.mat.color.setRGB(lerp(0.5, 0.3, blood), lerp(0.51, 0.05, blood), lerp(0.55, 0.04, blood)).multiplyScalar(1 - Math.min(1, h * 1.3) * 0.85); this.mat.envMapIntensity = 0.9 * (1 - Math.min(1, h * 1.3)); // blood stays on it for a while
      this.mat.emissive.setRGB(h * 1.15 + f, h * h * 0.36 + w * 0.5 + f, w * 0.42 + f * 0.9); const g = h * h * 0.75 + this.taut * 0.06 + f; this.hotM.opacity = clamp(g * (0.9 + Math.sin(t * 17) * 0.1), 0, 1); this.gl.visible = this.hotM.opacity > 0.02; this.hotM.color.setRGB(1, 0.3 + w * 0.5 + f * 0.6, 0.08 + w * 0.5 + f * 0.7);
    }
    gone() { const s = this.md.g.scene; s.remove(this.im, this.gl); this.im.dispose(); this.mat.dispose(); this.hotM.dispose(); }
  }

  // ====================================================================================================================
  // The rules
  // ====================================================================================================================
  R.tied = class extends SS.ModeRun.Rule {
    constructor(g) { super(g); this.ties = {}; this.heat = 0; this.white = 0; this.blood = 0; this.n = 0; this.len = LONG; this.jump = {}; this.was = {}; this.combo = 0; this.comboT = 0; this.t = 0; this.syncT = 0; this.marks = {}; this.alone = false; this.top = 0; this.reel = 0; }
    start() {
      const g = this.g; g.phaseT = Math.max(g.phaseT, 9); g.message('DO US PART', 'Chained at the wrist. Pull it tight and walk it through them.', true);
      this.hud = this.el('tie', `<div class="ti-c">${'<i></i>'.repeat(11)}</div><p></p>`); this.bits = [...this.hud.querySelectorAll('i')]; this.cap = this.hud.querySelector('p');
      const m = this.cuff = new THREE.Group(), iron = SS.meleeMats ? SS.meleeMats().satin : new THREE.MeshStandardMaterial({ color: 0x777777 }); const r = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.009, 8, 22), iron), r2 = r.clone(); r.scale.z = r2.scale.z = 1.7; r.position.z = -0.009; r2.position.z = 0.013; const b = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.03, 0.04), iron); b.position.set(0, 0.052, 0); m.add(r, r2, b); m.traverse((o) => { o.userData.noProbe = true; }); if (g.vmScene) g.vmScene.add(m);
    }
    row() { return ['Cut down together', this.n]; }
    count(w) { return Math.round(this.g.waveCount(w) * 1.2); }
    rate() { return 0.82; }
    clearMsg(n) { return [`WAVE ${n} SURVIVED`, this.lenAt(n + 1) < this.lenAt(n) - 0.01 ? 'The chain is a link shorter.' : 'It does not get any shorter than this.']; }
    lenAt(w) { return Math.max(SHORT, LONG - 0.46 * (Math.max(1, w) - 1)); }

    // everybody who is still in it, always in the same order
    order() { const g = this.g; return [g.myId, ...Object.keys(g.remotes)].sort((a, b) => (a === 'h' ? -1 : b === 'h' ? 1 : (parseInt(a.slice(1)) || 0) - (parseInt(b.slice(1)) || 0))); }
    st(id) { const g = this.g; if (id === g.myId) return { p: g.player.pos, down: g.player.down, dead: g.player.dead && !g.player.down, me: true }; const r = g.remotes[id]; return r ? { p: r.pos, down: r.dn, dead: r.dd && !r.dn, r } : null; }
    // the wrist the chain hangs from
    wrist(id, out) {
      const g = this.g, me = id === g.myId, vm = g.vm;
      if (me && g.fp && vm && vm.gun && g.vmCam && !g.isOut()) { // your own, as you see it: taken out of the picture of your hands and put into the world
        vm.handL.getWorldPosition(out); g.vmCam.updateMatrixWorld(); out.applyMatrix4(_m.copy(g.vmCam.matrixWorld).invert()); const k = Math.tan(THREE.MathUtils.degToRad(g.camera.fov) / 2) / Math.tan(THREE.MathUtils.degToRad(g.vmCam.fov) / 2); out.x *= k; out.y *= k; if (out.z > -0.12) out.z = -0.12; return out.applyMatrix4(g.camera.matrixWorld);
      }
      const J = me ? g.pJ : g.remotes[id] && g.remotes[id].J; if (J && J.handL) { J.handL.getWorldPosition(out); if (isFinite(out.x)) return out; } const s = this.st(id); return out.set(s.p.x, 1, s.p.z);
    }

    update(dt) {
      const g = this.g; if (!(dt > 0)) return; this.t += dt; const ids = this.order(), live = ids.filter((id) => { const s = this.st(id); return s && !s.dead; }), pairs = {};
      this.len += (this.lenAt(g.wave || 1) - this.len) * Math.min(1, dt * 0.8);
      // who has just been somewhere else altogether (stairs, a ladder): the others are pulled after them
      for (const id of ids) { const s = this.st(id), w = this.was[id]; if (s && w && Math.hypot(s.p.x - w.x, s.p.z - w.z) > 5) this.jump[id] = this.t; if (s) this.was[id] = { x: s.p.x, z: s.p.z }; }
      for (let i = 0; i + 1 < live.length; i++) { const k = live[i] + '|' + live[i + 1]; pairs[k] = 1; if (!this.ties[k]) { this.ties[k] = new Tie(this, live[i], live[i + 1]); if (this.t > 2) this.rattle(1); } }
      // nobody left to be chained to: the loose end drags along behind you
      const solo = live.length === 1 && live[0] === g.myId && !g.over; if (solo) { const k = g.myId + '|'; pairs[k] = 1; if (!this.ties[k]) this.ties[k] = new Tie(this, g.myId, null); }
      if (solo !== this.alone) { this.alone = solo; if (solo && ids.length > 1) { g.message('WIDOWED', 'Nobody on the other end. You hit twice as hard until they are back.', true); this.toll(); } else if (solo && this.t > 2) { g.message('NOBODY LEFT', 'You are on your own now. You hit twice as hard.', true); this.toll(); } else if (!solo && this.t > 2) g.toast('TOGETHER AGAIN'); }
      for (const k in this.ties) if (!pairs[k]) { this.ties[k].gone(); delete this.ties[k]; }
      let my = 0; this.blood = Math.max(0, this.blood - dt * 0.07); this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
      if (this.white > 0) { this.white -= dt; this.heat = 1; if (this.white <= 0) { this.heat = 0.2; this.hiss(); } } else this.heat = Math.max(0, this.heat - dt * 0.006);
      for (const k in this.ties) {
        const T = this.ties[k], a = this.st(T.a), b = T.b && this.st(T.b); T.cd -= dt; T.flash = Math.max(0, T.flash - dt * 5);
        const wa = this.wrist(T.a, new V3()), wb = b ? this.wrist(T.b, new V3()) : null; T.wa = wa; T.wb = wb;
        if (b) {
          const d = Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z); if ((T.losT -= dt) <= 0) { T.losT = 0.15; T.los = d < 30 && g.clearLine(a.p.x, a.p.z, b.p.x, b.p.z); }
          const v = T.fresh ? 0 : (d - T.d0) / dt; T.v += ((Math.abs(v) > 40 ? 0 : v) - T.v) * Math.min(1, dt * 12); T.d0 = d; T.d = d; const t0 = T.taut; T.taut = T.los ? clamp((d / this.len - 0.55) / 0.4, 0, 1) : 0; my = a.me || b.me ? Math.max(my, T.taut) : my;
          if (T.taut > 0.6 && t0 <= 0.6 && T.v > 1) this.rattle(0.6); T.rat -= dt; if (T.rat <= 0 && T.taut < 0.5 && Math.abs(T.v) > 1.5) { T.rat = rand(0.18, 0.4); this.rattle(0.22); }
          if ((a.me || b.me) && !g.over) this.hold(T, a.me ? a : b, a.me ? b : a, a.me ? T.b : T.a, d, dt);
          if (g.isHost && !g.over) this.cut(T, a, b, dt);
        }
        T.step(Math.min(dt, 0.033), wa, wb, b ? lerp(Math.max(this.len, 0.4), wa.distanceTo(wb) * 1.004, clamp(T.taut * 1.15, 0, 1) ** 2) : 2.4, T.taut); /* (pulled tight it is as long as the way between you, and dead straight) */ T.draw(this.heat, this.blood, this.t);
        if (this.heat > 0.45 && g.wonder && g.wonder.glow && Math.random() < dt * this.heat * 40) { const p = T.p[(Math.random() * N) | 0]; g.wonder.glow.emit(_a.copy(p), _b.set(rand(-0.4, 0.4), rand(0.1, 1), rand(-0.4, 0.4)), rand(0.3, 0.8), rand(0.03, 0.08), this.white > 0 ? 0xffe0a0 : 0xff6a1a, { g: -2, drag: 1 }); }
      }
      if (g.isHost && (this.syncT -= dt) <= 0) { this.syncT = 0.7; this.send('heat', { v: Math.round(this.heat * 100) / 100, n: this.n }); }
      this.show(my, live, dt); this.wear();
    }
    // the shackle on your own wrist
    wear() { const g = this.g, vm = g.vm, c = this.cuff; if (!c || !vm) return; c.visible = !!(g.fp && vm.gun && vm.handL.visible); if (!c.visible) return; if (c.parent !== vm.handL.parent && vm.handL.parent) vm.handL.parent.add(c); c.position.copy(vm.handL.position); _a.copy(vm.foreL.position).sub(vm.handL.position); if (_a.lengthSq() < 1e-6) return; _a.normalize(); c.quaternion.setFromUnitVectors(Z, _a); c.position.addScaledVector(_a, 0.026); }
    // it holds you back. Whoever pulls harder takes the other one along, and somebody who is down comes along whatever they want
    hold(T, me, you, id, d, dt) {
      const g = this.g, p = g.player, idle = !me.down && !you.down && p.move < 0.25, max = this.len * (T.los ? 1 : 1.55) - (me.down ? 0.7 : idle ? 0.35 : 0), over = d - max; /* (standing still, you give way first) */ if (g.stair || p.dead) return;
      if (d > max + 5.5) { // the other one is somewhere else altogether
        this.reel += dt; const mine = (this.jump[g.myId] || 0), yours = this.jump[id] || 0, i = yours > mine || (yours === mine && this.order().indexOf(g.myId) > this.order().indexOf(id));
        if (i && this.reel > 0.9) { this.reel = 0; p.pos.x = you.p.x + rand(-0.2, 0.2); p.pos.z = you.p.z + rand(-0.2, 0.2); g.camFx.follow.copy(p.pos); this.was[g.myId] = { x: p.pos.x, z: p.pos.z }; g.computeFlow && g.isHost && g.computeFlow(); g.toast('PULLED ALONG'); this.rattle(1.2); g.camFx.fovPunch += 10; T.fresh = true; }
        return;
      }
      this.reel = 0; if (over <= 0) return; const ux = (you.p.x - me.p.x) / (d || 1), uz = (you.p.z - me.p.z) / (d || 1), share = you.down ? (over > 1.2 ? 1 : 0.75) : me.down ? 1 : over > 1.4 ? 1 : 0.5, k = Math.min(over * share, (me.down ? 3.4 : over > 1.4 ? 9 : idle ? 2.8 : 5.2) * dt);
      g.moveCircle(p.pos, ux * k, uz * k, 0.3); if (!me.down) g.shake = Math.max(g.shake || 0, Math.min(0.12, over * 0.1));
    }

    // ---------- what it does to them (host) ----------
    near(z, a, b) { const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1, t = clamp(((z.pos.x - a.x) * dx + (z.pos.z - a.z) * dz) / L, 0, 1); this.at = t; return Math.hypot(z.pos.x - a.x - dx * t, z.pos.z - a.z - dz * t); }
    cut(T, a, b, dt) {
      const g = this.g; if (!T.los || a.down && b.down) return; const A0 = a.p, B0 = b.p, hot = this.heat, white = this.white > 0;
      // it snaps straight: everything along it gets it at once
      if (T.taut > 0.9 && T.cd <= 0 && T.v > 3.4 && !a.down && !b.down) {
        T.cd = 1.9; let n = 0, hit = 0; const L = g.zombies.filter((z) => z.state !== 'dead' && z.state !== 'rise' && !z.hidden && !z.ally && this.near(z, A0, B0) < 2.1);
        for (const z of L) { this.near(z, A0, B0); const cx = lerp(A0.x, B0.x, this.at), cz = lerp(A0.z, B0.z, this.at), dir = new V3(z.pos.x - cx, 0.15, z.pos.z - cz); if (dir.lengthSq() < 0.05) dir.set(-(B0.z - A0.z), 0.15, B0.x - A0.x); dir.normalize(); hit++; if (!z.boss && z.kb) z.kb.addScaledVector(dir, 5); this.gash(z, z.maxHp * (z.boss ? 0.035 : 1.25), dir, T); if (z.state === 'dead') n++; }
        if (hit) this.warm(0.05 + 0.02 * n); this.crack(T.a, T.b, n); this.send('crack', { a: T.a, b: T.b, n });
      }
      for (const z of g.zombies) {
        if (z.state === 'dead' || z.state === 'rise' || z.hidden || z.ally) continue; z.tieT = (z.tieT || 0) - dt; if (z.tieT > 0) continue; const d = this.near(z, A0, B0); if (d > (white ? 0.75 : 0.5) + (z.scale > 1.2 ? 0.2 : 0) || this.at < 0.04 || this.at > 0.96) continue;
        const dx = B0.x - A0.x, dz = B0.z - A0.z, side = Math.sign((z.pos.x - A0.x) * dz - (z.pos.z - A0.z) * dx) || 1, l = Math.hypot(dx, dz) || 1, dir = new V3((dz / l) * side, 0.1, (-dx / l) * side);
        if (T.taut > 0.22 || white) { z.tieT = 0.24; this.gash(z, z.maxHp * (z.boss ? 0.006 + hot * 0.008 : 0.2 + 0.42 * T.taut + 0.4 * hot) * (white && !z.boss ? 3 : 1), dir, T); if (z.state !== 'dead' && !z.boss) { z.stag = Math.max(z.stag || 0, 0.2); if (white) g.applyWfx(z, 'burn', T.a); } }
        else if (!z.boss) { z.tieT = 1.4; z.stag = Math.max(z.stag || 0, 0.55); z.slowT = Math.max(z.slowT || 0, 0.9); } // lying slack, it is still something to fall over
      }
    }
    gash(z, dmg, dir, T) {
      const g = this.g; T.turn = !T.turn; const by = T.turn ? T.a : T.b, pt = new V3(z.pos.x, 1.05 * (z.scale || 1), z.pos.z); this.blood = 1; z.damage(dmg, 'body', pt, dir, 2, by);
      if (z.state === 'dead') { this.warm(0.04); const o = by === T.a ? T.b : T.a; this.together(T.a, T.b, o); this.send('cut', { a: T.a, b: T.b, o }); }
    }
    warm(v) { if (this.white > 0) return; this.heat = Math.min(1, this.heat + v); if (this.heat >= 1) { this.white = WHITE; this.hot(); this.send('hot'); } }
    hot() { this.white = WHITE; this.heat = 1; const g = this.g; g.message('WHITE HOT', 'Nothing gets through it now.', true); const a = A(); if (a) { const o = a.bus(0, 0.5); a.sub(0, 60, 180, 0.9, 0.4, o); a.burst(0, 0.9, 0.3, o, { color: 'white', type: 'bandpass', f0: 900, f1: 5200, q: 0.8, atk: 0.3 }); a.clink(0.35, 0.4, o, 320, 1.6, [1, 1.5, 2.02, 2.99]); } }
    together(a, b, o) { const g = this.g; this.n++; this.combo++; this.comboT = 2.6; this.top = Math.max(this.top, this.combo); this.blood = 1; if (a !== g.myId && b !== g.myId) return; const m = Math.min(8, this.combo); if (!g.isOut()) g.player.hp = Math.min(g.player.maxHp, g.player.hp + 2); g.addPoints((o === g.myId ? 60 : 20) + 10 * m, this.combo > 1 ? `TOGETHER ×${this.combo}` : 'TOGETHER'); }
    crack(a, b, n) {
      const g = this.g, T = this.ties[a + '|' + b]; this.blood = Math.max(this.blood, n ? 1 : 0); if (T) { T.flash = 1; const G = g.wonder && g.wonder.glow; for (let i = 1; i < N - 1; i++) { T.o[i].y -= rand(0.02, 0.06); if (G) for (let k = 0; k < 2; k++) G.emit(_a.copy(T.p[i]), _b.set(rand(-3, 3), rand(0, 3), rand(-3, 3)), rand(0.12, 0.4), rand(0.03, 0.09), pick([0xfff0d0, 0xffb060]), { g: 6, drag: 2 }); } }
      const me = a === g.myId || b === g.myId, A1 = A(), s = this.st(a), far = me || !s ? 0 : Math.hypot(s.p.x - g.player.pos.x, s.p.z - g.player.pos.z), v = me ? 1 : clamp(1 - far / 30, 0.1, 0.7);
      if (A1) { const o = A1.bus(0, 0.35); A1.burst(0, 0.05, 0.9 * v, o, { color: 'white', type: 'highpass', f0: 2400, f1: 1200, q: 0.5 }); A1.clink(0.004, 0.5 * v, o, 540, 0.7, [1, 1.47, 2.09, 2.56, 3.4]); A1.thump(0, 0.6 * v, o, 90); for (let i = 0; i < 5; i++) A1.clack(0.05 + i * 0.035, 0.16 * v, o, 1900 - i * 160); }
      if (me) { g.shake = Math.max(g.shake || 0, 0.45); g.camFx.fovPunch += 5; if (n > 1) g.toast(`CRACK · ${n} AT ONCE`); }
    }
    hitDmg(z, h) { return this.alone ? h.dmg * 2 : h.dmg; }
    onNet(m) {
      if (this.g.isHost) return;
      if (m.k === 'cut') this.together(m.a, m.b, m.o); else if (m.k === 'crack') this.crack(m.a, m.b, m.n | 0); else if (m.k === 'hot') this.hot();
      else if (m.k === 'heat') { if (this.white <= 0 || m.v < 0.9) { this.heat = m.v; if (m.v < 0.9) this.white = 0; } this.n = Math.max(this.n, m.n | 0); }
    }
    // ---------- the corner of the eye ----------
    show(taut, live, dt) {
      const g = this.g, h = this.hud; if (!h) return; const on = !g.over && !g.deathCam && live.length > 1 && live.includes(g.myId); if (h._on !== on) { h._on = on; h.classList.toggle('on', on); }
      if (on) {
        const q = Math.round(this.heat * 11), tt = Math.round(taut * 20) / 20, w = this.white > 0; if (h._q !== q) { h._q = q; this.bits.forEach((b, i) => b.classList.toggle('h', i < q)); } if (h._t !== tt) { h._t = tt; h.style.setProperty('--t', tt); h.classList.toggle('tight', tt > 0.55); } if (h._w !== w) { h._w = w; h.classList.toggle('white', w); }
        const s = w ? `White hot ${Math.ceil(this.white)}` : this.combo > 1 ? `Together ×${this.combo}` : tt > 0.55 ? 'Tight' : `${this.len.toFixed(1)} m`; if (h._s !== s) { h._s = s; this.cap.textContent = s; }
      }
      const i = live.indexOf(g.myId), want = {}; if (i >= 0) for (const id of [live[i - 1], live[i + 1]]) if (id) want[id] = 1;
      for (const id in want) { const s = this.st(id); if (!s) continue; const M = this.marks[id] || (this.marks[id] = new SS.HudMark(g, LINK, 'tied')), d = Math.hypot(s.p.x - g.player.pos.x, s.p.z - g.player.pos.z); M.at(s.p.x, s.down ? 0.9 : 2.35, s.p.z, s.down ? 'down: drag them' : `${d.toFixed(0)} m`); M.el.classList.toggle('help', !!s.down); }
      for (const id in this.marks) if (!want[id]) { this.marks[id].remove(); delete this.marks[id]; }
    }
    rattle(v) { const a = A(); if (!a) return; const o = a.bus(rand(-0.3, 0.3), 0.15); for (let i = 0; i < 4; i++) a.clack(i * rand(0.025, 0.06), 0.1 * v, o, rand(1300, 2600)); a.clink(0.01, 0.05 * v, o, rand(700, 1100), 0.25, [1, 1.7, 2.6]); }
    hiss() { const a = A(); if (a) a.burst(0, 1.1, 0.2, a.bus(0, 0.3), { color: 'white', type: 'highpass', f0: 3000, f1: 900, q: 0.4, atk: 0.05 }); }
    toll() { const a = A(); if (a) a.clink(0, 0.5, a.bus(0, 0.8), 131, 3, [1, 2, 2.4, 3, 4.2]); }
    dispose() { super.dispose(); for (const k in this.ties) this.ties[k].gone(); for (const id in this.marks) this.marks[id].remove(); this.ties = {}; this.marks = {}; if (this.cuff && this.cuff.parent) this.cuff.parent.remove(this.cuff); }
  };

  // a room with at least two people in it, or it cannot be played
  SS.needsMates = (id) => { const m = SS.MODES.find((x) => x.id === id), N1 = SS.Net; return !!(m && m.online && !(N1 && N1.active && N1.count() > 1)); };
})(window.SS);
