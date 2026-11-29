// DEAD HOURS — the horde's nastier tricks.
// Acid spit and puddles (Spitters and the Bloater), Bomber explosions, the Butcher's meat hook, the Bride's wail,
// enraged bosses. Everything you see runs on every client; damage is decided by the host (or in solo).
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, rand = SS.rand;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = (n) => Math.round(n * 100) / 100;
  const vec = (a) => new V3(a[0], a[1], a[2]);

  let HM = null;
  function mats() {
    if (HM) return HM;
    const acidTex = SS.tex(64, 64, (x, s) => { for (let i = 0; i < 7; i++) { const g = x.createRadialGradient(s / 2 + rand(-10, 10), s / 2 + rand(-10, 10), 0, s / 2, s / 2, rand(14, 30)); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); } });
    HM = {
      globGeo: new THREE.SphereGeometry(0.11, 10, 8), glob: new THREE.MeshBasicMaterial({ color: 0x9aff3a }),
      poolGeo: new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2),
      ringGeo: new THREE.RingGeometry(0.9, 1, 48).rotateX(-PI / 2),
      acidTex, chain: new THREE.LineBasicMaterial({ color: 0x8a8a8a }),
    };
    return HM;
  }

  class Horde {
    constructor(g) { this.g = g; this.globs = []; this.pools = []; this.effects = []; this.beepT = 0; }
    glow() { return this.g.wonder && this.g.wonder.glow; }
    vol(p) { const c = this.g.camera.position; return clamp(1.25 - Math.hypot(p.x - c.x, p.z - c.z) / 28, 0.05, 1); }

    // ---------- acid spit ----------
    spit(z, tg, big) { // host: aim, tell everyone, throw it
      const s = z.scale || 1, f = new V3(z.pos.x + Math.sin(z.face) * 0.35 * s, 1.55 * s, z.pos.z + Math.cos(z.face) * 0.35 * s);
      const d = Math.hypot(tg.pos.x - f.x, tg.pos.z - f.z), lead = big ? 0.9 : 0.6;
      const m = { t: 'spit', id: z.id, f: [r2(f.x), r2(f.y), r2(f.z)], to: [r2(tg.pos.x + rand(-lead, lead)), r2(tg.pos.z + rand(-lead, lead))], tt: r2(clamp(d / 11, 0.4, 1.2)), b: big ? 1 : 0 };
      if (this.g.net) this.g.net.send(m);
      this.launch(m);
    }
    launch(m) { // every client: the glob arcs through the air, then splashes into a pool of acid
      const g = this.g, H = mats(), big = !!m.b, glob = new THREE.Mesh(H.globGeo, H.glob);
      glob.scale.setScalar(big ? 1.9 : 1); glob.position.set(m.f[0], m.f[1], m.f[2]); g.scene.add(glob);
      this.globs.push({ glob, from: vec(m.f), to: new V3(m.to[0], 0.05, m.to[1]), tt: m.tt, t: 0, big });
      SS.Audio.spit(this.vol(glob.position), { x: m.f[0], y: m.f[1], z: m.f[2] });
    }
    land(b) {
      const g = this.g, H = mats(), R = b.big ? 2.1 : 1.3, p = b.to;
      const mat = new THREE.MeshBasicMaterial({ color: 0x6aff2a, map: H.acidTex, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending });
      const pool = new THREE.Mesh(H.poolGeo, mat); pool.position.set(p.x, 0.04, p.z); pool.scale.setScalar(0.2); g.scene.add(pool);
      this.pools.push({ pool, R, life: b.big ? 6 : 4.5, t: 0, tick: 0.2, x: p.x, z: p.z, big: b.big });
      const G = this.glow(); if (G) for (let i = 0; i < (b.big ? 40 : 22); i++) G.emit(new V3(p.x, 0.1, p.z), new V3(rand(-3, 3), rand(1, 3.5), rand(-3, 3)), rand(0.3, 0.7), rand(0.06, 0.14), 0x9aff3a, { g: 0.5 });
      g.fx.decal('splat' + Math.floor(Math.random() * 3), new V3(p.x, 0, p.z), new V3(0, 1, 0), R * 1.2);
      SS.Audio.acid(this.vol(p), { x: p.x, y: 0.2, z: p.z });
      if (g.isHost) for (const t of g.targets()) if (Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < R * 0.8) g.hurtTarget(t.id, b.big ? 22 : 14); // a direct hit
    }

    // ---------- the bomber ----------
    boom(z) { // every client: a wet, fiery burst
      const g = this.g, c = new V3(z.pos.x, 1.0 * (z.scale || 1), z.pos.z), G = this.glow();
      g.fx.chunks(c, 26, 7); g.fx.bleed(c, new V3(0, 1, 0), 80, 6, 0.03); g.fx.floorSplat(z.pos.x, z.pos.z, 3.4, 'pool');
      for (let i = 0; i < 6; i++) g.fx.floorSplat(z.pos.x + rand(-2.5, 2.5), z.pos.z + rand(-2.5, 2.5), rand(0.5, 1.2));
      if (G) { for (let i = 0; i < 50; i++) G.emit(c, new V3(rand(-1, 1), rand(-0.3, 1), rand(-1, 1)).normalize().multiplyScalar(rand(2, 7)), rand(0.3, 0.7), rand(0.2, 0.5), [0xff8a1a, 0xffc040, 0xff4a10][i % 3], { drag: 2.5 }); }
      g.fx.flashLight.color.setHex(0xff8a30); g.fx.flashLight.position.copy(c); g.fx.flashLight.intensity = 7; g.fx.flashT = 0.15;
      SS.Audio.explode(clamp(1.3 - z.dist / 25, 0.2, 1), g.sp(z));
      if (z.dist < 9) { g.shake = Math.max(g.shake, 1.2 - z.dist / 8); if (z.dist < 4) g.screenBlood(3); }
    }
    blast(z) { // host: it hurts everyone close, players and zombies
      const g = this.g, R = 3.4, c = new V3();
      for (const t of g.targets()) {
        const d = Math.hypot(t.pos.x - z.pos.x, t.pos.z - z.pos.z);
        if (d < R) { const k = 1 - d / R, ux = (t.pos.x - z.pos.x) / (d || 1), uz = (t.pos.z - z.pos.z) / (d || 1); g.hurtTarget(t.id, Math.round(18 + 42 * k), ux * 9 * k, uz * 9 * k); }
      }
      for (const o of g.zombies) {
        if (o === z || o.state === 'dead') continue;
        const d = Math.hypot(o.pos.x - z.pos.x, o.pos.z - z.pos.z);
        if (d < R) { o.J.chest.getWorldPosition(c); o.damage(o.boss ? 160 : 380, 'body', c, new V3(o.pos.x - z.pos.x, 0.5, o.pos.z - z.pos.z).normalize(), d, 'blast'); }
      }
    }

    // ---------- boss tricks ----------
    hook(z, tg) { // host: the Butcher throws a meat hook on a chain and drags you in
      const g = this.g, dx = z.pos.x - tg.pos.x, dz = z.pos.z - tg.pos.z, d = Math.hypot(dx, dz) || 1;
      g.zfx(z, 'hook', { tx: r2(tg.pos.x), tz: r2(tg.pos.z) });
      const pull = Math.min(16, 4 + d * 1.1);
      setTimeout(() => g.hurtTarget(tg.id, Math.round(z.dmg * 0.45), (dx / d) * pull, (dz / d) * pull), 260);
    }
    hookFx(z, tx, tz) { // every client: the chain flies out and snaps back
      const g = this.g, H = mats(), hand = new V3(); z.J.handR.getWorldPosition(hand);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([hand.x, hand.y, hand.z, hand.x, hand.y, hand.z], 3));
      const line = new THREE.Line(geo, H.chain); line.frustumCulled = false; g.scene.add(line);
      const end = new V3(tx, 1.2, tz); let t = 0;
      this.effects.push({ update: (dt) => {
        t += dt; const out = t < 0.25 ? t / 0.25 : Math.max(0, 1 - (t - 0.25) / 0.35), P = geo.attributes.position;
        z.J.handR.getWorldPosition(hand); const tip = hand.clone().lerp(end, out);
        P.setXYZ(0, hand.x, hand.y, hand.z); P.setXYZ(1, tip.x, tip.y, tip.z); P.needsUpdate = true;
        if (t > 0.6) { g.scene.remove(line); geo.dispose(); return false; }
      } });
      SS.Audio.hookThrow(clamp(1.3 - z.dist / 25, 0.15, 1), g.sp(z));
    }
    wailFx(z) { // every client: rings of grief roll out from the Bride
      const g = this.g, H = mats();
      for (let i = 0; i < 3; i++) {
        const m = new THREE.Mesh(H.ringGeo, new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        m.position.set(z.pos.x, 0.08 + i * 0.5, z.pos.z); g.scene.add(m); let t = -i * 0.25;
        this.effects.push({ update: (dt) => { t += dt; if (t < 0) return; const k = Math.min(1, t / 1.1); m.scale.setScalar(0.5 + 8 * k); m.material.opacity = 0.7 * (1 - k); if (k >= 1) { g.scene.remove(m); m.material.dispose(); return false; } } });
      }
      SS.Audio.wail(clamp(1.3 - z.dist / 25, 0.2, 1), g.sp(z));
      if (z.dist < 8 && !g.isOut()) { g.screamFx = Math.max(g.screamFx, 2.2); g.message('', 'Her wail is draining you...'); }
    }
    wail(z) { // host: five pulses, each drains everyone close and heals her
      const g = this.g; g.zfx(z, 'wail');
      for (let i = 0; i < 5; i++) setTimeout(() => {
        if (z.state === 'dead' || g.over) return;
        let drained = 0;
        for (const t of g.targets()) if (Math.hypot(t.pos.x - z.pos.x, t.pos.z - z.pos.z) < 8) { g.hurtTarget(t.id, 6); drained++; }
        if (drained) { z.hp = Math.min(z.maxHp, z.hp + z.maxHp * 0.025 * drained); z.hpPct = z.hp / z.maxHp; }
      }, 200 + i * 380);
    }
    summon(z, n, type) { // host: an enraged boss calls more of the dead
      const g = this.g;
      for (let i = 0; i < n; i++) {
        const a = rand(0, PI * 2), at = new V3(z.pos.x + Math.sin(a) * 2, 0, z.pos.z + Math.cos(a) * 2);
        if (g.canStand(at.x, at.z, 0.3)) g.spawnZombie(type, at);
      }
    }

    update(dt) {
      const g = this.g, G = this.glow();
      for (const b of [...this.globs]) { // flying acid
        b.t += dt; const k = Math.min(1, b.t / b.tt);
        b.glob.position.set(b.from.x + (b.to.x - b.from.x) * k, b.from.y + (b.to.y - b.from.y) * k + Math.sin(k * PI) * (1.2 + b.tt), b.from.z + (b.to.z - b.from.z) * k);
        if (G && Math.random() < 0.8) G.emit(b.glob.position, new V3(rand(-0.3, 0.3), rand(-0.6, 0), rand(-0.3, 0.3)), 0.4, b.big ? 0.22 : 0.13, 0x8aff2a, { g: 0.3 });
        if (k >= 1) { g.scene.remove(b.glob); this.globs.splice(this.globs.indexOf(b), 1); this.land(b); }
      }
      for (const p of [...this.pools]) { // acid puddles: grow in, fizz, fade, burn whoever stands in them
        p.t += dt; const k = p.t / p.life;
        p.pool.scale.setScalar(p.R * 2 * Math.min(1, p.t / 0.25)); p.pool.material.opacity = 0.75 * (1 - Math.max(0, (k - 0.75) / 0.25)) * (0.85 + Math.sin(p.t * 9) * 0.15);
        if (G && Math.random() < 0.4) G.emit(new V3(p.x + rand(-p.R, p.R) * 0.7, 0.05, p.z + rand(-p.R, p.R) * 0.7), new V3(0, rand(0.3, 0.9), 0), rand(0.4, 0.8), rand(0.05, 0.1), 0x9aff3a, { s1: 0.02 });
        if (g.isHost) { p.tick -= dt; if (p.tick <= 0) { p.tick = 0.5; for (const t of g.targets()) if (Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < p.R) g.hurtTarget(t.id, p.big ? 7 : 5); } }
        if (k >= 1) { g.scene.remove(p.pool); p.pool.material.dispose(); this.pools.splice(this.pools.indexOf(p), 1); }
      }
      this.effects = this.effects.filter((e) => e.update(dt) !== false);
      this.beepT -= dt;
      for (const z of g.zombies) {
        if (z.state === 'dead') continue;
        if (z.type === 'bomber') { // its belly glows brighter as it gets close, and it beeps on the fuse
          const fuse = z.state === 'windup', mat = z.belly;
          if (mat) mat.emissiveIntensity = fuse ? (Math.sin(g.clock * 30) > 0 ? 3 : 0.4) : 0.8 + Math.sin(g.clock * 4 + z.id) * 0.3;
          if (fuse && this.beepT <= 0) { this.beepT = 0.12; SS.Audio.tone(1900, 0.05, 'square', 0.03 * this.vol(z.pos), null, 0, g.sp(z)); }
        }
        if (z.boss && z.hpPct < 0.4 && !z.enraged) { z.enraged = true; this.enrageFx(z); } // (the host also sets this, with the stat changes)
        if (z.enraged && G && Math.random() < 0.5) { const s = z.scale || 1; G.emit(new V3(z.pos.x + rand(-0.4, 0.4) * s, rand(0.2, 1.9) * s, z.pos.z + rand(-0.4, 0.4) * s), new V3(rand(-0.3, 0.3), rand(0.8, 1.8), rand(-0.3, 0.3)), rand(0.4, 0.7), rand(0.1, 0.22) * s, Math.random() < 0.5 ? 0xff2a10 : 0x8a0000, { drag: 1 }); }
      }
    }
    enrageFx(z) {
      const g = this.g; SS.Audio.bossRoar(1, g.sp(z)); g.shake = Math.max(g.shake, 0.6);
      g.message(`${z.t.name.toUpperCase()} IS ENRAGED`, 'Faster, stronger, and calling for help.', true);
    }
  }
  SS.Horde = Horde;

  Object.assign(SS.Audio, {
    spit(vol, pos) { // a wet hock (a zombie sound) and the slap of the glob leaving
      if (!this.ctx) return; const out = this.bus(pos, 0.25);
      if (this.zOn && this.zOn()) { this.noise(0.18, 0.18 * vol, 900, 'bandpass', 0, out, 2, 2400); this.tone(220, 0.12, 'sawtooth', 0.02 * vol, 120, 0, out); }
      this.noise(0.08, 0.2 * vol, 1500, 'bandpass', 0.12, out, 3, 600);
    },
    acid(vol, pos) { // splash, then a fizzing hiss
      if (!this.ctx) return; const out = this.bus(pos, 0.3);
      this.noise(0.1, 0.3 * vol, 800, 'bandpass', 0, out, 2, 300);
      this.noise(1.6, 0.08 * vol, 6000, 'highpass', 0.05, out, 0.7);
      for (let i = 0; i < 4; i++) this.bubble(rand(500, 1100), rand(0.05, 0.6), 0.04 * vol, out);
    },
    hookThrow(vol, pos) { // a chain rattling out and a hook biting
      if (!this.ctx) return; const out = this.bus(pos, 0.3);
      for (let i = 0; i < 8; i++) this.noise(0.02, rand(0.15, 0.3) * vol, rand(2500, 5000), 'bandpass', i * 0.03, out, 4);
      this.tone(320, 0.2, 'triangle', 0.05 * vol, 180, 0.25, out); this.noise(0.08, 0.3 * vol, 1200, 'bandpass', 0.25, out, 2);
    },
    wail(vol, pos) { // a long, sobbing, ghostly cry
      if (!this.ctx || (this.zOn && !this.zOn())) return; const c = this.ctx, t = c.currentTime, out = this.bus(pos, 0.8);
      for (const [f, d] of [[660, 0], [990, 0.05], [740, 0.12]]) {
        const o = c.createOscillator(), g = c.createGain(), bp = c.createBiquadFilter(); o.type = 'sawtooth'; bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 2;
        o.frequency.setValueAtTime(f, t + d); o.frequency.linearRampToValueAtTime(f * 1.25, t + d + 0.6); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + d + 2.2);
        const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.5; lg.gain.value = f * 0.03; l.connect(lg); lg.connect(o.frequency);
        g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.035 * vol, t + d + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 2.3);
        o.connect(bp); bp.connect(g); g.connect(out); o.start(t + d); l.start(t + d); o.stop(t + d + 2.4); l.stop(t + d + 2.4);
      }
    },
  });
})(window.SS);
