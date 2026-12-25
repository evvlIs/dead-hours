// DEAD HOURS — melee specials: every wall weapon fills up with the kills you make while holding it,
// then you hold right mouse (the aim button on a phone) to unleash its own special.
// The player who unleashes it works out the hits (sent to the host like any melee hit); everyone sees the show.
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = (v) => Math.round(v * 100) / 100, HOLD = 0.6;

  // need = kills to fill it; c = its colour on the HUD
  SS.SPECIALS = {
    machete: { name: 'Red Mile', need: 20, c: '#ff3b3b', desc: 'You blink from zombie to zombie, up to seven of them, cutting each one down, untouchable while it lasts' },
    bat: { name: 'Grand Slam', need: 22, c: '#ffcf5a', desc: 'One huge swing sends everything in front of you flying, and every body that flies bowls over the dead behind it' },
    crowbar: { name: 'Pry the Gate', need: 25, c: '#ff5a1e', desc: 'You lever the floor open: a burning fissure tears forward and swallows whatever stands on it, and stays open for a while' },
    pipe: { name: 'Death Knell', need: 22, c: '#9fd8ff', desc: 'You ring the pipe on the floor like a bell: three waves of sound hurt and daze everything nearby' },
    cleaver: { name: 'Return to Sender', need: 24, c: '#ff6a6a', desc: 'You hurl a giant spinning cleaver that carves a lane out and then comes back to your hand, cutting again' },
    axe: { name: 'Backdraft', need: 28, c: '#ff8a2a', desc: 'The axe hits the floor and a wall of fire rolls forward, setting the dead alight and leaving the ground burning' },
    katana: { name: 'Quiet Moon', need: 30, c: '#e8ecff', desc: 'The world goes still and pale while you mark every zombie in sight. When the blade clicks home, they all fall apart at once' },
    sledge: { name: 'Meteor', need: 30, c: '#d8b088', desc: 'You leap high and come down like a falling star: rock spikes burst from the floor, crushing the dead around you' },
    scythe: { name: 'Danse Macabre', need: 35, c: '#c070ff', desc: 'Three spectral scythes circle you for eight seconds, reaping everything they touch. Each reaped soul flies into you and heals you' },
  };

  let GLOW = null, RUNE = null, CRACK = null;
  const glowTex = () => GLOW || (GLOW = SS.tex(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  }));
  const runeTex = () => RUNE || (RUNE = SS.tex(256, 256, (c) => { // a reaper's circle: two rings, glyphs between them, a star inside
    c.translate(128, 128); c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 5;
    c.beginPath(); c.arc(0, 0, 120, 0, Math.PI * 2); c.stroke(); c.lineWidth = 3;
    c.beginPath(); c.arc(0, 0, 96, 0, Math.PI * 2); c.stroke();
    c.font = 'bold 18px serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const gl = '†ᚱ✠ᛉ☾ᛟ⸸ᚦ✟ᛞ☽ᚹ';
    for (let i = 0; i < 12; i++) { c.save(); c.rotate((i / 12) * Math.PI * 2); c.fillText(gl[i], 0, -108); c.restore(); }
    c.lineWidth = 2.5; c.beginPath();
    for (let i = 0; i <= 5; i++) { const a = (i * 2 * (Math.PI * 2)) / 5 - Math.PI / 2; const x = Math.cos(a) * 90, y = Math.sin(a) * 90; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
  }));
  const crackTex = () => CRACK || (CRACK = SS.tex(64, 256, (c) => { // a jagged split, white-hot in the middle
    const g = c.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.42, 'rgba(255,255,255,.7)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(0.58, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(32, 0);
    for (let y = 0; y <= 256; y += 16) c.lineTo(32 + rand(6, 26), y);
    for (let y = 256; y >= 0; y -= 16) c.lineTo(32 - rand(6, 26), y);
    c.fill();
  }));

  SS.Specials = class Specials {
    constructor(g) {
      this.g = g; this.kills = {}; this.hold = 0; this.inv = 0; this.busy = 0;
      this.live = []; this.pool = []; this.cut = null;
      this.el = document.getElementById('relic'); this._h = '';
      // a fixed set of lights, always in the scene: adding or removing a light makes every material recompile (a freeze)
      // (every light costs every pixel on screen, lit or not: fewer on the lower settings)
      this.lights = []; const nL = ({ low: 2, medium: 3 })[SS.settings().quality] || 4; for (let i = 0; i < nL; i++) { const l = new THREE.PointLight(0xffffff, 0, 9, 2); l.userData.busy = false; g.scene.add(l); this.lights.push(l); }
    }
    warm() { // a hidden sample of every look the specials use, handed to the renderer's compile once at load
      const g = this.g, grp = new THREE.Group(), add = (o) => { grp.add(o); return o; };
      const addM = (side, map) => new THREE.MeshBasicMaterial({ map: map || null, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side });
      add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), addM(THREE.DoubleSide)));
      add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), addM(THREE.FrontSide)));
      add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), addM(THREE.FrontSide, crackTex())));
      add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), addM(THREE.FrontSide, runeTex())));
      add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.8, depthWrite: false })));
      add(new THREE.Mesh(new THREE.ConeGeometry(0.3, 1, 5), new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.95, flatShading: true })));
      add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
      add(SS.buildMelee('cleaver'));
      const sc = add(SS.buildMelee('scythe')); sc.traverse((q) => { if (q.isMesh) q.material = addM(THREE.DoubleSide); });
      return grp;
    }
    type() { const w = this.g.weapon; return w && SS.SPECIALS[w.type] && SS.WEAPONS[w.type] && SS.WEAPONS[w.type].melee ? w.type : null; }
    ready(t) { return t && (this.kills[t] || 0) >= SS.SPECIALS[t].need; }
    // a kill you made while holding a melee weapon charges that weapon's special
    onKill() {
      const t = this.type(); if (!t || this.quiet > 0) return; // kills made by a special do not charge the next one
      const S = SS.SPECIALS[t], was = this.ready(t);
      this.kills[t] = Math.min(S.need, (this.kills[t] || 0) + 1);
      if (!was && this.ready(t)) {
        this.g.toast(S.name.toUpperCase() + ' READY — ' + (SS.Touch.enabled ? 'hold AIM' : 'hold RIGHT MOUSE'));
        if (SS.Audio.ctx) { SS.Audio.power(); }
      }
    }
    mult() { const g = this.g, w = g.weapon; return (1 + 0.12 * Math.max(0, g.wave - 1)) * (g.fury > 0 ? 2 : 1) * (w && w.forged ? 1.6 : 1); } // (a forged blade: harder specials)
    alive() { return this.g.zombies.filter((z) => z.state !== 'dead' && z.state !== 'rise' && !z.hidden); }
    hit(z, dmg, f, part, from) { // one blow, through the same path as a melee hit (the host owns the damage)
      const g = this.g, c = new V3(), o = from || g.player.pos;
      (part === 'head' ? z.J.head : z.J.chest).getWorldPosition(c);
      const dir = new V3(z.pos.x - o.x, 0.25, z.pos.z - o.z).normalize();
      g.dealDamage(z, Math.round(dmg), part || 'body', c, dir, 2, f || null);
      g.addPoints(10);
    }
    kill(z, bossDmg, f, part, from) { this.hit(z, z.boss ? bossDmg * this.mult() : 1e5, f, part, from); }
    push(z, x, zz) { // knockback: the host moves the dead
      const g = this.g; if (z.boss) { x *= 0.15; zz *= 0.15; }
      if (g.isHost) z.kb.add(new V3(x, 0, zz));
      else if (g.net) g.net.send({ t: 'mkb', id: z.id, x: r2(x), z: r2(zz) });
    }
    dmg(t) { return SS.WEAPONS[t].dmg * this.mult(); }
    limb() { return ['armL', 'armR', 'legL', 'legR'][Math.floor(Math.random() * 4)]; }
    ownerPos(m) { // where the one who unleashed it stands now
      if (m.by === this.g.myId) return this.g.player.pos;
      const r = this.g.remotes[m.by]; return r ? r.pos : new V3(m.x, 0, m.z);
    }

    // ---------------- every frame ----------------
    update(dt) {
      const g = this.g, p = g.player, t = this.type();
      this.inv = Math.max(0, this.inv - dt); this.busy = Math.max(0, this.busy - dt); this.quiet = Math.max(0, (this.quiet || 0) - dt);
      if (t && this.ready(t) && g.adsHeld && this.busy <= 0 && !g.isOut() && !g.over && !(p.switchT > 0)) {
        if (this.hold === 0 && SS.Audio.ctx) SS.Audio.tone(90, HOLD, 'sawtooth', 0.05, 360);
        this.hold += dt; g.shake = Math.max(g.shake, 0.05 + this.hold * 0.35);
        if (this.hold >= HOLD) { this.hold = 0; g.adsHeld = false; this.unleash(t); }
      } else this.hold = 0;
      for (const e of [...this.live]) {
        e.t += dt;
        if (e.upd(dt, e.t) === false || e.t >= e.dur) { if (e.end) e.end(); this.live.splice(this.live.indexOf(e), 1); }
      }
      for (const s of this.pool) if (s.visible) this.tickSprite(s, dt);
      this.hud(t);
    }
    hud(t) {
      const el = this.el; if (!el) return;
      const show = !!t && !this.g.isOut();
      if (!show) { if (this._h !== '-') { this._h = '-'; el.style.display = 'none'; } return; }
      const S = SS.SPECIALS[t], k = this.kills[t] || 0, rd = k >= S.need;
      const key = t + k + (rd ? 'r' : '') + Math.round(this.hold * 20);
      if (key === this._h) return; this._h = key;
      el.style.display = ''; el.style.setProperty('--c', S.c);
      el.style.setProperty('--f', (k / S.need).toFixed(3)); el.style.setProperty('--h', (this.hold / HOLD).toFixed(3));
      el.classList.toggle('ready', rd);
      el.querySelector('b').textContent = S.name;
      el.querySelector('small').textContent = rd ? (SS.Touch.enabled ? 'HOLD AIM' : 'HOLD RMB') : k + ' / ' + S.need;
    }

    // ---------------- unleash ----------------
    unleash(t) {
      const g = this.g, p = g.player, d = SS.WEAPONS[t];
      this.kills[t] = 0; this.busy = 1;
      this.quiet = { machete: 2.6, bat: 1.8, crowbar: 5, pipe: 2.4, cleaver: 3, axe: 7, katana: 2, sledge: 3.6, scythe: 8.3 }[t] || SS.SPECIALS[t].quiet || 2;
      p.swingT = p.swingMax = d.swing; p.fireCd = Math.max(p.fireCd || 0, 0.5); p.sprint = false;
      const m = { t: 'msp', k: t, x: r2(p.pos.x), z: r2(p.pos.z), y: Math.round(p.yaw * 1000) / 1000, by: g.myId };
      if (t === 'katana') m.ids = this.katanaTargets().map((z) => z.id);
      this.play(m, true);
      if (g.net) g.net.send(m);
    }
    play(m, mine) { // runs on every client: the visuals, and on the owner's the hits too
      const fn = this['s_' + m.k]; if (!fn) return;
      const o = new V3(m.x, 0, m.z), fwd = new V3(-Math.sin(m.y), 0, -Math.cos(m.y));
      fn.call(this, m, o, fwd, mine);
    }
    add(e) { e.t = 0; this.live.push(e); return e; }
    later(d, fn) { return this.add({ dur: d, upd: () => {}, end: fn }); } // on the game clock: pausing holds it too
    near(m) { const p = this.g.player.pos; return clamp(1.3 - Math.hypot(p.x - m.x, p.z - m.z) / 30, 0.15, 1); }

    // ---------------- little visual helpers ----------------
    sprite(color, pos, vel, life, s0, s1, grav = 0, op = 1) { // a pooled additive glow
      let s = this.pool.find((q) => !q.visible);
      if (!s) {
        if (this.pool.length >= 360) s = this.pool.reduce((a, b) => (a.u.life < b.u.life ? a : b));
        else { s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); this.g.scene.add(s); this.pool.push(s); }
      }
      s.material.color.set(color); s.position.copy(pos); s.visible = true;
      s.u = { v: vel || new V3(), life, max: life, s0, s1, grav, op };
      s.scale.setScalar(s0); s.material.opacity = op; return s;
    }
    tickSprite(s, dt) {
      const u = s.u; u.life -= dt;
      if (u.life <= 0) { s.visible = false; return; }
      const k = 1 - u.life / u.max;
      u.v.y += u.grav * dt; s.position.addScaledVector(u.v, dt);
      s.scale.setScalar(u.s0 + (u.s1 - u.s0) * k); s.material.opacity = u.op * Math.min(1, (1 - k) * 2.2);
    }
    ring(x, z, color, R, dur, y = 0.06, width = 0.12) { // a flat ring that spreads out and fades
      const mesh = new THREE.Mesh(new THREE.RingGeometry(1 - width, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      mesh.position.set(x, y, z); this.g.scene.add(mesh);
      return this.add({ dur, upd: (dt, t) => { const k = t / dur, e = 1 - Math.pow(1 - k, 3); mesh.scale.setScalar(0.2 + R * e); mesh.material.opacity = 0.95 * (1 - k); }, end: () => this.drop(mesh) });
    }
    lamp(color, I, dist) { // borrow a light from the pool (null when all are lit)
      const l = this.lights.find((q) => !q.userData.busy); if (!l) return null;
      l.userData.busy = true; l.color.set(color); l.intensity = I; l.distance = dist; return l;
    }
    free(l) { if (l) { l.intensity = 0; l.userData.busy = false; } }
    light(color, pos, I, dist, dur, follow) {
      const l = this.lamp(color, I, dist); if (!l) return null; l.position.copy(pos);
      return this.add({ dur, upd: (dt, t) => { if (follow) l.position.copy(follow()); l.intensity = I * (1 - t / dur); }, end: () => this.free(l) });
    }
    drop(o) { this.g.scene.remove(o); o.traverse((q) => { if (q.isMesh) { if (q.geometry && !q.userData.shared) q.geometry.dispose(); const ms = Array.isArray(q.material) ? q.material : [q.material]; for (const mm of ms) if (mm && !mm.userData.shared) mm.dispose(); } }); }
    flash(color, x, z, I = 6) { const f = this.g.fx; f.flashLight.color.set(color); f.flashLight.position.set(x, 1.2, z); f.flashLight.intensity = I; f.flashT = 0.15; this.later(0.2, () => f.flashLight.color.set(0xffb060)); }
    wallLen(o, fwd, max) { const w = this.g.rayWall(new V3(o.x, 0.6, o.z), fwd, max); return w.hit ? Math.max(1, w.dist - 0.3) : max; }

    // ================= MACHETE: Red Mile =================
    // blink to the nearest zombie, cut it down, blink to the next one: a red line drawn through the horde
    s_machete(m, o, fwd, mine) {
      const g = this.g, pos = () => this.ownerPos(m);
      let last = pos().clone(), acc = 0;
      this.add({ dur: 1.7, upd: () => { // the trail: a ribbon of red glow wherever they went
        const c = pos(); let d = Math.hypot(c.x - last.x, c.z - last.z);
        while (d > 0.25) { last.lerp(c, 0.25 / d); d -= 0.25; this.sprite(0xff1a1a, new V3(last.x, 1.15 + rand(-0.15, 0.15), last.z), new V3(0, 0.2, 0), 0.55, 0.55, 0.15); }
      } });
      SS.Audio.swing(false, this.near(m), 0);
      if (!mine) return;
      const p = g.player, hitIds = new Set(); this.inv = 2.2; this.busy = 2.2;
      const st = { n: 0, cd: 0.05, dash: null };
      this.add({ dur: 2.2, upd: (dt) => {
        if (g.isOut()) return false;
        if (st.dash) { // flying to the next one
          const D = st.dash; D.t += dt; const k = Math.min(1, D.t / 0.09);
          const tx = D.a.x + (D.b.x - D.a.x) * k, tz = D.a.z + (D.b.z - D.a.z) * k;
          g.moveCircle(p.pos, tx - p.pos.x, tz - p.pos.z, 0.3);
          if (k >= 1) {
            const z = D.z; st.dash = null; st.cd = 0.13;
            if (z.state !== 'dead') {
              this.kill(z, SS.WEAPONS.machete.dmg * 4, null, Math.random() < 0.4 ? 'head' : this.limb());
              const c = new V3(); z.J.chest.getWorldPosition(c); g.fx.bleed(c, fwd.clone(), 22, 5);
              SS.Audio.meleeHit('m_blade', 1, 0); g.hitmark(true);
            }
            p.swingT = p.swingMax = 0.26; g.camFx.kickY += rand(-0.03, 0.03);
          }
          return;
        }
        st.cd -= dt; if (st.cd > 0) return;
        if (st.n >= 7) return false;
        let best = null, bd = 12;
        for (const z of this.alive()) {
          if (hitIds.has(z.id)) continue;
          const dd = Math.hypot(z.pos.x - p.pos.x, z.pos.z - p.pos.z);
          if (dd < bd && g.clearLine(p.pos.x, p.pos.z, z.pos.x, z.pos.z)) { bd = dd; best = z; }
        }
        if (!best) return false;
        hitIds.add(best.id); st.n++;
        const dx = best.pos.x - p.pos.x, dz = best.pos.z - p.pos.z, L = Math.hypot(dx, dz) || 1, stop = Math.max(0, L - 0.85);
        p.yaw = Math.atan2(-dx, -dz);
        st.dash = { t: 0, a: p.pos.clone(), b: new V3(p.pos.x + (dx / L) * stop, 0, p.pos.z + (dz / L) * stop), z: best };
        SS.Audio.swing(false, 0.9, 0); g.camFx.fovPunch = (g.camFx.fovPunch || 0) + 4;
      } });
    }

    // ================= NAIL BAT: Grand Slam =================
    s_bat(m, o, fwd, mine) {
      const g = this.g, side = new V3(-fwd.z, 0, fwd.x);
      // a wide golden arc in front of you
      const arc = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 48, 1, -Math.PI * 0.42, Math.PI * 0.84).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd070, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      arc.position.set(o.x, 1.0, o.z); arc.rotation.y = m.y + Math.PI / 2; g.scene.add(arc);
      this.add({ dur: 0.45, upd: (dt, t) => { const k = t / 0.45; arc.scale.setScalar(1 + 6 * (1 - Math.pow(1 - k, 3))); arc.material.opacity = 0.9 * (1 - k); }, end: () => this.drop(arc) });
      for (let i = 0; i < 40; i++) { // the nails come off in a spray
        const a = rand(-1.2, 1.2), v = fwd.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)).multiplyScalar(rand(7, 14)); v.y = rand(0.5, 3);
        g.fx.sparks.emit(new V3(o.x, 1.1, o.z), v, rand(0.3, 0.6), 0.025, 0.4);
      }
      this.flash(0xffd070, o.x, o.z, 4);
      SS.Audio.slam(this.near(m), 0); SS.Audio.boneCrack(0.6 * this.near(m), 0);
      if (!mine) return;
      g.shake = Math.max(g.shake, 0.8); g.camFx.kickP += 0.06;
      const D = this.dmg('bat'), fly = []; let n = 0;
      for (const z of this.alive()) {
        const dx = z.pos.x - o.x, dz = z.pos.z - o.z, d = Math.hypot(dx, dz);
        if (d > 7.5 || (d > 0.6 && (dx * fwd.x + dz * fwd.z) / d < 0.25) || !g.clearLine(o.x, o.z, z.pos.x, z.pos.z)) continue;
        const ux = dx / (d || 1), uz = dz / (d || 1);
        this.hit(z, D * 4, 'stun'); this.push(z, ux * 30, uz * 30);
        fly.push({ z, ux, uz, t: 0 }); n++;
      }
      if (n) { g.hitmark(true); SS.Audio.meleeHit('m_blunt', 1, 0); }
      const bowled = new Set(fly.map((f) => f.z.id));
      this.add({ dur: 1.4, upd: (dt) => { // every flying body knocks down the dead it hits
        for (const f of [...fly]) {
          f.t += dt; if (f.t > 0.9) { fly.splice(fly.indexOf(f), 1); continue; }
          for (const z of this.alive()) {
            if (bowled.has(z.id) || Math.hypot(z.pos.x - f.z.pos.x, z.pos.z - f.z.pos.z) > 1.2) continue;
            bowled.add(z.id); this.hit(z, D * 1.8, 'stun', 'body', f.z.pos); this.push(z, f.ux * 20, f.uz * 20);
            fly.push({ z, ux: f.ux, uz: f.uz, t: 0.3 });
            SS.Audio.gibSlap(0.5, 0); g.fx.dirtBurst(new V3(z.pos.x, 0.1, z.pos.z), 14);
          }
        }
      } });
    }

    // ================= CROWBAR: Pry the Gate =================
    s_crowbar(m, o, fwd, mine) {
      const g = this.g, L = this.wallLen(o, fwd, 15), W = 2.2, OPEN = 4.5;
      const start = o.clone().addScaledVector(fwd, 0.8), len = Math.max(1, L - 0.8);
      const mat = new THREE.MeshBasicMaterial({ map: crackTex(), color: 0xff4a14, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      const dark = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.85, depthWrite: false });
      const grp = new THREE.Group(); grp.position.set(start.x, 0.03, start.z); grp.rotation.y = m.y; g.scene.add(grp);
      const pit = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.55, len).rotateX(-Math.PI / 2), dark); pit.position.z = -len / 2; pit.scale.set(1, 0.001, 1);
      const glowM = new THREE.Mesh(new THREE.PlaneGeometry(W, len).rotateX(-Math.PI / 2), mat); glowM.position.set(0, 0.01, -len / 2); glowM.scale.set(1, 0.001, 1);
      const core = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.3, len).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: crackTex(), color: 0xffd890, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      core.position.set(0, 0.025, -len / 2); core.scale.set(1, 0.001, 1);
      pit.renderOrder = 1; glowM.renderOrder = 2; core.renderOrder = 3; glowM.position.y = 0.02; grp.add(pit, glowM, core); // the glow always draws over the dark
      const lt = this.lamp(0xff3a10, 0, 9) || new THREE.Object3D(), ltp = new V3();
      let front = 0;
      this.add({ dur: OPEN + 0.8, upd: (dt, t) => {
        const k = Math.min(1, t / 0.6); // tearing open forward, then closing at the end
        const close = t > OPEN ? 1 - (t - OPEN) / 0.8 : 1, wk = Math.min(1, t * 4) * close;
        for (const q of [pit, glowM, core]) { q.scale.set(Math.max(0.001, wk), 1, k); q.position.z = -len * k / 2; }
        mat.opacity = (0.85 + Math.sin(t * 13) * 0.15) * close; core.material.opacity = (0.8 + Math.sin(t * 21) * 0.2) * close; lt.intensity = 5 * close; lt.position.copy(start).addScaledVector(fwd, len * k * 0.6).setY(0.8);
        const nf = len * k;
        while (front < nf) { // dirt and embers burst out along the line as it opens
          front += 0.7; const p = start.clone().addScaledVector(fwd, front);
          g.fx.dirtBurst(new V3(p.x, 0.05, p.z), 10);
          for (let i = 0; i < 3; i++) this.sprite(i ? 0xff5a14 : 0xffc060, new V3(p.x + rand(-0.4, 0.4), 0.2, p.z + rand(-0.4, 0.4)), new V3(rand(-0.4, 0.4), rand(2, 4), rand(-0.4, 0.4)), rand(0.5, 0.9), 0.35, 0.1, -2);
        }
        if (Math.random() < dt * 20 * close) { const p = start.clone().addScaledVector(fwd, rand(0, nf)); this.sprite(0xff4010, new V3(p.x + rand(-0.3, 0.3), 0.15, p.z + rand(-0.3, 0.3)), new V3(0, rand(1, 2.5), 0), rand(0.6, 1.1), 0.28, 0.06); }
      }, end: () => { this.drop(grp); this.free(lt.isLight ? lt : null); } });
      SS.Audio.slam(this.near(m), 0); SS.Audio.boneCrack(0.7 * this.near(m), 0); SS.Audio.explode(0.35 * this.near(m), 0);
      if (!mine) return;
      g.shake = Math.max(g.shake, 1);
      const eaten = new Set(); let tick = 0;
      this.add({ dur: OPEN, upd: (dt, t) => { // anything standing on the open crack falls in
        tick -= dt; if (tick > 0) return; tick = 0.1;
        const reach = len * Math.min(1, t / 0.6);
        for (const z of this.alive()) {
          if (eaten.has(z.id)) continue;
          const dx = z.pos.x - start.x, dz = z.pos.z - start.z, along = dx * fwd.x + dz * fwd.z, across = Math.abs(dx * -fwd.z + dz * fwd.x);
          if (along < -0.3 || along > reach + 0.3 || across > W * 0.5 + 0.35 * (z.scale || 1)) continue;
          eaten.add(z.id); this.kill(z, SS.WEAPONS.crowbar.dmg * 5, 'slow');
          g.fx.dirtBurst(new V3(z.pos.x, 0.05, z.pos.z), 26); g.hitmark(true);
        }
      } });
    }

    // ================= LEAD PIPE: Death Knell =================
    s_pipe(m, o, fwd, mine) {
      const g = this.g, R = 15;
      for (let i = 0; i < 3; i++) this.later(i * 0.42 + 0.001, () => {
        this.ring(o.x, o.z, 0x9fd8ff, R, 0.8, 0.08, 0.07); this.ring(o.x, o.z, 0xffffff, R * 0.92, 0.8, 0.1, 0.03);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 3.2, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        col.position.set(o.x, 1.6, o.z); g.scene.add(col);
        this.add({ dur: 0.8, upd: (dt, t) => { const k = t / 0.8; col.scale.set(0.2 + R * (1 - Math.pow(1 - k, 3)), 1 - k * 0.6, 0.2 + R * (1 - Math.pow(1 - k, 3))); col.material.opacity = 0.32 * (1 - k); }, end: () => this.drop(col) });
        SS.Audio.bell(); if (this.near(m) > 0.6) g.shake = Math.max(g.shake, 0.35);
        if (mine) {
          const D = this.dmg('pipe'), seen = new Set();
          this.add({ dur: 0.8, upd: (dt, t) => { // the wave hits whatever it passes over
            const r = 0.2 + R * (1 - Math.pow(1 - t / 0.8, 3));
            for (const z of this.alive()) {
              if (seen.has(z.id)) continue;
              const d = Math.hypot(z.pos.x - o.x, z.pos.z - o.z); if (d > r) continue;
              seen.add(z.id); if (d > R) continue;
              this.hit(z, D * (i === 2 ? 1.6 : 0.9), 'daze', Math.random() < 0.5 ? 'head' : 'body', o);
              this.push(z, ((z.pos.x - o.x) / (d || 1)) * 6, ((z.pos.z - o.z) / (d || 1)) * 6);
            }
          } });
        }
      });
      this.light(0x9fd8ff, new V3(o.x, 1.5, o.z), 4, 16, 1.4);
    }

    // ================= CLEAVER: Return to Sender =================
    s_cleaver(m, o, fwd, mine) {
      const g = this.g, L = this.wallLen(o, fwd, 15), owner = () => this.ownerPos(m);
      const piv = new THREE.Group(), cl = SS.buildMelee('cleaver'), S = 2.6;
      cl.scale.setScalar(S); cl.rotation.x = Math.PI / 2; cl.position.set(0, 0, 0.32 * S); // lying flat, spinning around its middle
      cl.traverse((q) => { if (q.isMesh) { q.userData.shared = true; q.castShadow = false; } });
      piv.add(cl); g.scene.add(piv);
      const lt = this.lamp(0xff3030, 2.2, 6);
      const pos = new V3(o.x, 1.15, o.z), out = o.clone().addScaledVector(fwd, L);
      let leg = 0, t0 = 0, from = pos.clone(), hits = new Set(), sw = 0;
      const D = this.dmg('cleaver');
      SS.Audio.swing(true, this.near(m), 0);
      this.add({ dur: 3, upd: (dt, t) => {
        piv.rotation.y += dt * 26; sw -= dt;
        if (sw <= 0) { sw = 0.16; SS.Audio.swing(false, 0.3 * clamp(1.3 - Math.hypot(pos.x - g.player.pos.x, pos.z - g.player.pos.z) / 20, 0.1, 1), 0); }
        const lt2 = t - t0;
        if (leg === 0) { const k = Math.min(1, lt2 / 0.55), e = 1 - Math.pow(1 - k, 2); pos.set(o.x + (out.x - o.x) * e, 1.15, o.z + (out.z - o.z) * e); if (k >= 1) { leg = 1; t0 = t; from = pos.clone(); hits = new Set(); } }
        else { const k = Math.min(1, lt2 / 0.6), e = k * k, ow = owner(); pos.set(from.x + (ow.x - from.x) * e, 1.15, from.z + (ow.z - from.z) * e); if (k >= 1) { if (m.by === g.myId) SS.Audio.pickup(); return false; } }
        piv.position.copy(pos); if (lt) lt.position.copy(pos);
        if (Math.random() < 0.8) this.sprite(0xff2a2a, pos.clone().add(new V3(rand(-0.3, 0.3), rand(-0.1, 0.1), rand(-0.3, 0.3))), new V3(), 0.35, 0.5, 0.1);
        if (!mine) return;
        for (const z of this.alive()) {
          if (hits.has(z.id) || Math.hypot(z.pos.x - pos.x, z.pos.z - pos.z) > 1.35 + 0.3 * (z.scale || 1)) continue;
          hits.add(z.id); this.hit(z, D * 2.6, null, Math.random() < 0.2 ? 'head' : this.limb(), pos);
          const c = new V3(); z.J.chest.getWorldPosition(c); g.fx.bleed(c, new V3(rand(-1, 1), 0.5, rand(-1, 1)).normalize(), 16, 4);
          SS.Audio.meleeHit('m_blade', 0.7, 0); g.hitmark(false);
        }
      }, end: () => { g.scene.remove(piv); this.free(lt); } });
    }

    // ================= FIRE AXE: Backdraft =================
    s_axe(m, o, fwd, mine) {
      const g = this.g, L = this.wallLen(o, fwd, 13), HALF = 0.55, side = new V3(-fwd.z, 0, fwd.x);
      let fired = 0;
      this.add({ dur: 0.45, upd: (dt, t) => { const want = Math.min(110, Math.round((t / 0.44) * 110)); for (; fired < want; fired++) { // the fire rolls out in a widening wedge
        const a = rand(-HALF, HALF), v = fwd.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)).multiplyScalar(rand(10, 15) * (L / 13));
        v.y = rand(0.3, 1.5);
        this.sprite(Math.random() < 0.35 ? 0xffd060 : Math.random() < 0.6 ? 0xff6a18 : 0xd8300a, new V3(o.x + fwd.x * 0.8, rand(0.3, 1.1), o.z + fwd.z * 0.8), v, rand(0.7, 0.95), rand(0.4, 0.7), rand(1.4, 2.4), 1.2);
      } } });
      const patches = [];
      for (let i = 0; i < 9; i++) { const along = 2 + (i / 8) * (L - 2.5), off = rand(-1, 1) * along * Math.tan(HALF) * 0.6; patches.push(o.clone().addScaledVector(fwd, along).addScaledVector(side, off)); }
      this.light(0xff6a18, o.clone().addScaledVector(fwd, L / 2).setY(1.2), 6, 14, 1.2);
      this.add({ dur: 6.5, upd: (dt, t) => { // the floor keeps burning
        if (t < 0.5) return; const fade = t > 5.5 ? 6.5 - t : 1;
        for (const p of patches) if (Math.random() < dt * 14 * fade) this.sprite(Math.random() < 0.4 ? 0xffb040 : 0xff4a10, new V3(p.x + rand(-0.6, 0.6), 0.1, p.z + rand(-0.6, 0.6)), new V3(rand(-0.2, 0.2), rand(1.2, 2.4), rand(-0.2, 0.2)), rand(0.5, 0.9), 0.45, 0.1);
      } });
      SS.Audio.explode(0.55 * this.near(m), 0); SS.Audio.slam(0.6 * this.near(m), 0);
      if (!mine) return;
      g.shake = Math.max(g.shake, 0.8);
      const D = this.dmg('axe'), seen = new Set();
      this.add({ dur: 1, upd: (dt, t) => {
        const r = Math.min(L, t * 14);
        for (const z of this.alive()) {
          if (seen.has(z.id)) continue;
          const dx = z.pos.x - o.x, dz = z.pos.z - o.z, d = Math.hypot(dx, dz);
          if (d > r + 0.4 || (d > 0.8 && Math.acos(clamp((dx * fwd.x + dz * fwd.z) / d, -1, 1)) > HALF + 0.15)) continue;
          seen.add(z.id); this.hit(z, D * 1.9, 'burn', 'body', o); this.push(z, (dx / (d || 1)) * 8, (dz / (d || 1)) * 8);
        }
      } });
      let tick = 0;
      this.add({ dur: 6.5, upd: (dt) => { tick -= dt; if (tick > 0) return; tick = 0.5;
        for (const z of this.alive()) for (const p of patches) if (Math.hypot(z.pos.x - p.x, z.pos.z - p.z) < 1.3) { this.hit(z, 25 * this.mult(), 'burn', 'legL', p); break; }
      } });
    }

    // ================= KATANA: Quiet Moon =================
    katanaTargets() {
      const g = this.g, p = g.player, fwd = new V3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)), out = [];
      for (const z of this.alive()) {
        const dx = z.pos.x - p.pos.x, dz = z.pos.z - p.pos.z, d = Math.hypot(dx, dz);
        if (d > 20 || (d > 1.5 && (dx * fwd.x + dz * fwd.z) / d < -0.1) || !g.clearLine(p.pos.x, p.pos.z, z.pos.x, z.pos.z)) continue;
        out.push({ z, d });
      }
      return out.sort((a, b) => a.d - b.d).slice(0, 24).map((q) => q.z);
    }
    s_katana(m, o, fwd, mine) {
      const g = this.g, zs = (m.ids || []).map((id) => g.zmap[id]).filter(Boolean), N = zs.length;
      const me = Math.hypot(g.player.pos.x - m.x, g.player.pos.z - m.z) < 22;
      if (me) document.body.classList.add('moon');
      SS.Audio.clink(0, 0.4, SS.Audio.ctx ? SS.Audio.bus(0, 0.6) : null, 3200, 0.5, [1, 2.4, 3.9]);
      const cuts = zs.map((z, i) => { // a thin white line appears across each marked zombie, one after another
        const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        const ln = new THREE.Mesh(new THREE.PlaneGeometry(2.2 * (z.scale || 1), 0.035), mat);
        const c = new V3(); z.J.chest.getWorldPosition(c); ln.position.copy(c).add(new V3(0, rand(-0.35, 0.45), 0));
        ln.rotation.set(0, Math.atan2(-(z.pos.x - m.x), -(z.pos.z - m.z)), (Math.random() < 0.5 ? 1 : -1) * rand(0.35, 0.9)); // facing back at the one who cut it, slanted ln.scale.x = 0.001;
        g.scene.add(ln); return { z, ln, at: 0.08 + (i / Math.max(1, N)) * 0.8 };
      });
      if (mine) { this.inv = 1.6; this.busy = 1.6; for (const z of zs) this.hit(z, 1, 'daze'); }
      let done = false;
      this.add({ dur: 1.9, upd: (dt, t) => {
        for (const c of cuts) {
          const k = clamp((t - c.at) / 0.1, 0, 1); c.ln.scale.x = Math.max(0.001, k);
          if (c.z.state !== 'dead') { const p = new V3(); c.z.J.chest.getWorldPosition(p); c.ln.position.x = p.x; c.ln.position.z = p.z; }
          if (k > 0 && !c.s) { c.s = 1; SS.Audio.knife(); }
          if (t > 1.25) c.ln.material.opacity = Math.max(0, 0.95 * (1 - (t - 1.25) / 0.4));
        }
        if (!done && t >= 1.2) { // the blade clicks home: everything marked comes apart together
          done = true; if (me) document.body.classList.remove('moon');
          this.flash(0xe8ecff, m.x, m.z, 5); g.shake = Math.max(g.shake, me ? 0.7 : 0.2);
          SS.Audio.clink(0, 0.6, SS.Audio.ctx ? SS.Audio.bus(0, 0.5) : null, 1900, 0.8, [1, 2.76, 5.4]); SS.Audio.splat(0.7, 0);
          for (const c of cuts) { const p = new V3(); c.z.J.chest.getWorldPosition(p); for (let i = 0; i < 6; i++) this.sprite(0xffffff, p, new V3(rand(-2, 2), rand(0, 2), rand(-2, 2)), 0.35, 0.3, 0.05); }
          if (mine) { for (const c of cuts) if (c.z.state !== 'dead') this.kill(c.z, SS.WEAPONS.katana.dmg * 7, null, Math.random() < 0.5 ? 'head' : this.limb(), o); if (N) g.hitmark(true); }
        }
      }, end: () => { document.body.classList.remove('moon'); for (const c of cuts) this.drop(c.ln); } });
    }

    // ================= SLEDGEHAMMER: Meteor =================
    s_sledge(m, o, fwd, mine) {
      const g = this.g;
      g.fx.dirtBurst(new V3(o.x, 0.05, o.z), 40); SS.Audio.jump && SS.Audio.jump(g.surfaceAt(o.x, o.z));
      if (!mine) return;
      const p = g.player; p.vy = 9.2 * (g.mut === 'lowgrav' ? 0.7 : 1); p.jy = Math.max(p.jy, 0.01); p.knock.copy(fwd).multiplyScalar(7);
      this.inv = 3; this.busy = 3;
      this.add({ dur: 3, upd: (dt, t) => {
        if (p.vy < 0) { // falling: a comet's tail
          for (let i = 0; i < 2; i++) this.sprite(i ? 0xffa040 : 0xffe0a0, new V3(p.pos.x + rand(-0.3, 0.3), p.jy + 1.2, p.pos.z + rand(-0.3, 0.3)), new V3(0, 2, 0), 0.4, 0.6, 0.2);
          g.camFx.fovPunch = Math.min(12, (g.camFx.fovPunch || 0) + dt * 30);
        }
        if (t > 0.2 && p.jy <= 0 && p.vy <= 0) { // touch down
          p.swingT = p.swingMax = 0.5; this.inv = 0.4; this.busy = 0.5;
          const mm = { t: 'msp', k: 'sledgeLand', x: r2(p.pos.x), z: r2(p.pos.z), y: m.y, by: g.myId };
          this.play(mm, true); if (g.net) g.net.send(mm);
          return false;
        }
      } });
    }
    s_sledgeLand(m, o, fwd, mine) {
      const g = this.g, rock = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.95, flatShading: true });
      const spikes = new THREE.Group(); spikes.position.set(o.x, 0, o.z); g.scene.add(spikes);
      const rings = [[1.6, 9], [3, 14], [4.5, 19], [6, 24]], list = [];
      rings.forEach(([r, n], ri) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + rand(-0.12, 0.12), h = rand(0.8, 1.7) * (1 - ri * 0.12);
          const s = new THREE.Mesh(new THREE.ConeGeometry(rand(0.22, 0.4), h, 5), rock);
          s.position.set(Math.cos(a) * r * rand(0.9, 1.1), -h, Math.sin(a) * r * rand(0.9, 1.1));
          s.rotation.set(rand(-0.3, 0.3) + Math.sin(a) * 0.35, rand(0, 6), rand(-0.3, 0.3) - Math.cos(a) * 0.35); s.castShadow = true;
          spikes.add(s); list.push({ s, h, at: ri * 0.07 });
        }
      });
      this.add({ dur: 2.6, upd: (dt, t) => {
        for (const q of list) {
          const up = clamp((t - q.at) / 0.12, 0, 1), down = clamp((t - 1.8) / 0.7, 0, 1);
          q.s.position.y = -q.h + q.h * 0.55 * (1 - Math.pow(1 - up, 3)) - q.h * 0.6 * down;
        }
      }, end: () => { g.scene.remove(spikes); spikes.traverse((q) => { if (q.isMesh) q.geometry.dispose(); }); rock.dispose(); } });
      this.ring(o.x, o.z, 0xffa040, 10, 0.6, 0.06, 0.18); this.ring(o.x, o.z, 0xd8b088, 7, 0.9, 0.08, 0.3);
      g.fx.dirtBurst(new V3(o.x, 0.05, o.z), 160); g.fx.chunks(new V3(o.x, 0.2, o.z), 24, 7);
      this.flash(0xffa040, o.x, o.z, 8);
      SS.Audio.slam(1, 0); SS.Audio.explode(0.6 * this.near(m), 0);
      const nr = this.near(m); g.shake = Math.max(g.shake, 1.4 * nr);
      if (!mine) return;
      const D = this.dmg('sledge'); let n = 0;
      for (const z of this.alive()) {
        const dx = z.pos.x - o.x, dz = z.pos.z - o.z, d = Math.hypot(dx, dz), ux = dx / (d || 1), uz = dz / (d || 1);
        if (d < 5.2) { this.kill(z, SS.WEAPONS.sledge.dmg * 4, 'stun', 'body', o); n++; }
        else if (d < 10) { this.hit(z, D * 1.4, 'daze', 'body', o); this.push(z, ux * 18, uz * 18); n++; }
      }
      if (n) g.hitmark(true);
    }

    // ================= SCYTHE: Danse Macabre =================
    s_scythe(m, o, fwd, mine) {
      const g = this.g, owner = () => this.ownerPos(m), DUR = 8, R = 2.7;
      const ghost = new THREE.MeshBasicMaterial({ color: 0xb050ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const root = new THREE.Group(); g.scene.add(root);
      const circle = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: runeTex(), color: 0xa040ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
      circle.position.y = 0.05; circle.scale.setScalar(R * 2.4); root.add(circle);
      const blades = [];
      for (let i = 0; i < 3; i++) {
        const sc = SS.buildMelee('scythe'); sc.scale.setScalar(1.45);
        sc.traverse((q) => { if (q.isMesh) { q.material = ghost; q.castShadow = false; } });
        const arm = new THREE.Group(); arm.add(sc); sc.position.set(0, 0, 0.75); sc.rotation.z = -Math.PI / 2; root.add(arm); // the snath points out from you, the blade lies flat and leads
        blades.push({ arm, sc, a: (i / 3) * Math.PI * 2 });
      }
      const lt = this.lamp(0xa040ff, 3, 9) || { intensity: 0, position: new V3() };
      SS.Audio.boxGone(0); if (SS.Audio.ctx) SS.Audio.tone(55, 1.6, 'sine', 0.25, 40);
      const cd = {}, D = this.dmg('scythe'); let spin = 0, hum = 0;
      this.add({ dur: DUR, upd: (dt, t) => {
        const c = owner(); root.position.set(c.x, 0, c.z);
        const grow = Math.min(1, t * 3), fade = t > DUR - 0.6 ? (DUR - t) / 0.6 : 1, rr = R * grow * (fade < 1 ? 1 + (1 - fade) * 1.5 : 1);
        spin += dt * 4.4; circle.rotation.y -= dt * 0.8; circle.material.opacity = 0.75 * fade * (0.8 + Math.sin(t * 6) * 0.2);
        ghost.opacity = 0.7 * fade; lt.intensity = 3 * fade; lt.position.set(c.x, 1.4, c.z);
        hum -= dt; if (hum <= 0) { hum = 0.42; SS.Audio.swing(true, 0.35 * this.near({ x: c.x, z: c.z }), 0); }
        for (const b of blades) { // each scythe sweeps around you, blade first
          const a = b.a + spin, bx = Math.sin(a) * rr, bz = Math.cos(a) * rr, sk = rr / R;
          b.arm.position.y = 1.0 + Math.sin(t * 3 + b.a) * 0.15; b.arm.rotation.set(Math.sin(t * 2 + b.a) * 0.08, a, 0); b.arm.scale.setScalar(Math.max(0.05, sk));
          if (Math.random() < 0.7) this.sprite(0x9030ff, new V3(c.x + bx, 1 + rand(-0.3, 0.3), c.z + bz), new V3(0, 0.4, 0), 0.5, 0.45, 0.1);
          if (!mine || g.isOut()) continue;
          for (const z of this.alive()) {
            const dx = z.pos.x - c.x, dz = z.pos.z - c.z, d = Math.hypot(dx, dz);
            if ((cd[z.id] || 0) > t || d > rr + 0.6 + 0.35 * (z.scale || 1)) continue;
            let da = Math.atan2(dx, dz) - a; da = Math.atan2(Math.sin(da), Math.cos(da));
            if (Math.abs(da) > (d < 1.2 ? 1.2 : 0.5)) continue;
            cd[z.id] = t + 0.45;
            this.hit(z, D * 1.25, null, Math.random() < 0.3 ? 'head' : this.limb(), c);
            this.soul(z, true); SS.Audio.meleeHit('m_blade', 0.55, 0); g.hitmark(false);
          }
        }
      }, end: () => { g.scene.remove(root); circle.geometry.dispose(); circle.material.dispose(); ghost.dispose(); this.free(lt.isLight ? lt : null); } });
    }
    soul(z, mine) { // a wisp tears out of the body and flies into you
      const g = this.g, s = new V3(); z.J.chest.getWorldPosition(s);
      const w = this.sprite(0xd090ff, s, new V3(), 2, 0.5, 0.5);
      this.add({ dur: 0.7, upd: (dt, t) => { const p = g.player.pos, tg = new V3(p.x, 1.3 + p.jy || 1.3, p.z); w.position.lerp(tg, Math.min(1, dt * 8 + t * 0.2)); w.u.life = 1; },
        end: () => { w.visible = false; if (mine && !g.isOut()) { const p = g.player; p.hp = Math.min(p.maxHp, p.hp + 3); } } });
    }
  };
})(window.SS);
