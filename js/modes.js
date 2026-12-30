// DEAD HOURS — modes with rules of their own.
// js/game.js makes one driver per match (g.md, or null for the plain modes) and asks it, where it matters:
//   start()              weapons in hand, the match begins            update(dt)     everyone, every frame (after the lights are set)
//   waves(dt)            host: true = it runs the waves itself        waveStart(n) / waveClear(n), waveMsg(n, count) / clearMsg(n) -> [big, small]
//   pick(w) boss(w) count(w) rate() scale()                           who comes, how many, how fast, how strong
//   kill(z, head)        a kill of yours                              hurt(dmg)      what gets through to you
//   hitDmg(z, h) shot()  a shot of yours: its damage, and where it ended
//   num() left() dial()  the corner of the screen                     onNet(m)       { t: 'mx' } from the host
//   light()              how much of the map's own light is left      row()          the first line of the results
// Everything the host decides is told to the others with one message; what is only yours (a candle, a clock, a bullet) stays yours.
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI, rand = SS.rand, pick = SS.pick, UP = new V3(0, 1, 0);
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k);
  const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // a small marker for something in the world: pinned over it, or at the edge of the screen with an arrow toward it
  const _v = new V3(), _w = new V3();
  class Mark {
    constructor(g, icon, cls = '') { this.g = g; const el = this.el = document.createElement('div'); el.className = 'wm ' + cls; el.innerHTML = `<b>${icon}</b><i></i><span></span>`; $('marks').appendChild(el); this.ar = el.querySelector('i'); this.tx = el.querySelector('span'); }
    at(x, y, z, text) {
      const g = this.g, cam = g.camera, el = this.el, off = g.over || g.deathCam || g.isOut(); if (el._off !== off) { el._off = off; el.style.display = off ? 'none' : ''; } if (off) return;
      const pc = _v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); let sx = 0, sy = -1, edge = true;
      if (pc.z < -0.2) { const nd = _w.copy(pc).applyMatrix4(cam.projectionMatrix); sx = nd.x; sy = nd.y; } else if (Math.hypot(pc.x, pc.y) > 1e-3) { sx = pc.x; sy = Math.min(pc.y, -Math.abs(pc.x) * 0.2); }
      const e = Math.hypot(sx / 0.84, sy / 0.72); if (pc.z < -0.2) edge = e > 1; if (edge) { sx /= Math.max(e, 1e-4); sy /= Math.max(e, 1e-4); }
      el.style.transform = `translate(${((sx * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((0.5 - sy * 0.5) * innerHeight).toFixed(1)}px)`;
      if (el._e !== edge) { el._e = edge; el.classList.toggle('edge', edge); } if (edge) this.ar.style.transform = `rotate(${Math.atan2(-sy, sx).toFixed(3)}rad)`;
      const t = text === undefined ? Math.round(Math.hypot(x - g.player.pos.x, z - g.player.pos.z)) + ' m' : text; if (el._t !== t) { el._t = t; this.tx.textContent = t; }
    }
    remove() { this.el.remove(); }
  }
  SS.HudMark = Mark;

  class Rule {
    constructor(g) { this.g = g; this.m = g.mode; this.els = []; }
    el(id, html) { const e = document.createElement('div'); e.id = id; e.innerHTML = html; $('hud').appendChild(e); this.els.push(e); return e; }
    send(k, o) { const g = this.g; if (g.net && g.isHost) g.net.send(Object.assign({ t: 'mx', k }, o || {})); }
    start() {} update() {} waveStart() {} waveClear() {} kill() {} onNet() {}
    // the lights of the map, times k (whatever the map itself does to them meanwhile)
    dim(k) {
      const g = this.g; if (!this.lights) { this.lights = []; g.scene.traverse((o) => { if (o.isLight && !o.isSpotLight && !o.isPointLight) this.lights.push(o); }); }
      for (const L of this.lights) { const u = L.userData; if (L.intensity !== u.mdLast) u.mdBase = L.intensity; L.intensity = u.mdLast = u.mdBase * k; }
    }
    // hands only what this mode allows
    keep(type, rar) {
      const p = this.g.player, w = p.weapons[0]; let bad = !w || w.type !== type; for (let i = 1; i < p.weapons.length; i++) if (p.weapons[i]) bad = true;
      if (bad) { for (let i = 0; i < p.weapons.length; i++) p.weapons[i] = null; p.weapons[0] = this.g.makeWeapon(type, rar || 0); p.cur = 0; p.reloadT = 0; p.switchT = 0.35; this.g.equipModel(); }
      return p.weapons[0];
    }
    dispose() { for (const e of this.els) e.remove(); this.els.length = 0; }
  }
  const R = {};

  // ====================================================================================================================
  // TILL DAWN — from midnight to six. Every hour is worse than the last one, and then the sun comes up.
  // ====================================================================================================================
  const HOUR = 72;
  const HOURS = [
    ['MIDNIGHT', 'They are waking up. Stay alive until six.'],
    ['1 A.M.', 'They have your scent. Now they run.'],
    ['2 A.M.', 'Something else got up with them.'],
    ['3 A.M.', "The devil's hour. The lights will not hold."],
    ['4 A.M.', 'It has gone quiet.'],
    ['5 A.M.', 'The last hour. All of them.'],
  ];
  const STRANGE = ['dummy', 'hand', 'digger', 'stitcher', 'vigil', 'stalker'];
  R.dawn = class extends Rule {
    constructor(g) { super(g); this.label = 'A.M.'; this.T = 0; this.h = -1; this.dawnT = -1; this.syncT = 0; }
    num() { return this.h < 0 ? '—' : this.dawnT >= 0 ? 6 : this.h === 0 ? 12 : this.h; }
    left() { return this.h < 0 ? `midnight in ${Math.ceil(this.g.phaseT)}` : this.dawnT >= 0 ? 'the sun is up' : `dawn in ${mmss(6 * HOUR - this.T)}`; }
    dial() { return this.h < 0 ? 0 : this.dawnT >= 0 ? 1 : (this.T % HOUR) / HOUR; }
    scale() { return 1 + Math.max(0, this.h) * 1.7; }
    row() { return ['The clock stopped at', this.g.won ? '6 A.M.' : this.h < 1 ? 'Midnight' : this.h + ' A.M.']; }
    where() { return this.g.won ? '6 A.M.' : this.h < 1 ? 'midnight' : this.h + ' A.M.'; }
    pick() {
      const h = this.h, r = Math.random(), g = this.g, here = (t) => g.zombies.filter((z) => z.type === t && z.state !== 'dead').length;
      if (h === 0) return r < 0.12 ? 'runner' : 'walker';
      if (h === 1) return r < 0.5 ? 'runner' : r < 0.6 ? 'spitter' : 'walker';
      if (h >= 2 && r < (h === 2 ? 0.42 : 0.16)) { const t = pick(STRANGE); if (here(t) < (t === 'hand' ? 7 : t === 'stitcher' || t === 'vigil' ? 1 : 3) && !(t === 'digger' && g.town && g.town.noDirt)) return t; }
      return null;
    }
    waves(dt) { // host
      const g = this.g; if (this.h < 0) { g.phaseT -= dt; if (g.phaseT <= 0) { this.hour(0); this.send('h', { h: 0 }); } return true; }
      if (this.dawnT >= 0) { this.dawnT += dt; for (const z of g.zombies) if (z.state !== 'dead' && !z.ally) { z.sunT = z.sunT === undefined ? rand(0.3, 3.4) : z.sunT - dt; if (z.sunT <= 0) z.damage(1e9, 'body', new V3(z.pos.x, 1.1, z.pos.z), UP, 1, 'expire', true); } if (this.dawnT > 5.2) { this.send('win'); this.won(); } return true; }
      const h = Math.floor(this.T / HOUR); if (h > this.h) { if (h >= 6) { this.dawn(); this.send('dawn'); return true; } this.hour(h); this.send('h', { h }); }
      this.syncT -= dt; if (this.syncT <= 0) { this.syncT = 4; this.send('T', { v: Math.round(this.T * 10) / 10 }); }
      const into = this.T - this.h * HOUR, alive = g.zombies.reduce((n, z) => n + (z.state !== 'dead' && !z.ally ? 1 : 0), 0);
      const cap = Math.round(([7, 11, 13, 14, 19, 22][this.h] + 3 * (g.players - 1)) * SS.qual().crowd); g.toSpawn = 0;
      if (this.bossAt !== undefined && into > this.bossAt) { this.bossAt = undefined; g.spawnZombie(g.nextBoss()); }
      if (this.h === 4 && into < 24) { if (!this.quiet) { this.quiet = 1; for (let i = 0; i < 3; i++) g.spawnZombie('dummy'); } return true; } // nothing... only things that stand there
      g.spawnT -= dt; if (alive < cap && g.spawnT <= 0) { const t = this.pick() || g.pickType(g.wave); g.spawnZombie(t); g.spawnT = [2.1, 1.45, 1.35, 1.25, 0.62, 0.72][this.h] * rand(0.6, 1.3) / Math.sqrt(g.players) * (into < 3 ? 1.6 : 1); }
      return true;
    }
    hour(h) { // everyone
      const g = this.g, p = g.player; this.h = h; this.T = Math.max(this.T, h * HOUR); g.wave = 1 + h * 2; g.phase = 'wave'; g.spawnT = 1.5; g.toSpawn = 0; this.bossAt = h === 3 ? 7 : h === 5 ? 9 : undefined;
      g.scene.fog.far = g.map.theme.fogFar - Math.min(6, g.wave * 0.35); g.message(HOURS[h][0], HOURS[h][1], true); SS.Audio.hourBell(h || 12);
      if (SS.Prog) { if (h) SS.Prog.waveClear(g, g.wave - 2); SS.Prog.waveStart(g, g.wave); }
      if (h) g.addPoints(200 + 100 * h, 'ONE HOUR LESS'); if (g.market) { g.market.waveStarted(g.wave); g.market.waveCleared(g.wave); }
      if (h && g.net && (p.down || p.dead) && !g.over) { p.dead = false; p.down = true; g.revived(); }
      if (h && !g.isOut()) { p.hp = Math.min(p.maxHp, p.hp + 40); const w = g.weapon; if (w && w.max) w.reserve = Math.min(w.max, w.reserve + Math.round(w.max * 0.4)); }
      if (h === 3) for (const L of g.lamps) L.off = rand(1, 5);
    }
    dawn() { if (this.dawnT >= 0) return; const g = this.g; this.dawnT = 0; this.T = 6 * HOUR; g.message('DAWN', 'They burn.', true); SS.Audio.hourBell(6); SS.Audio.sunrise(); for (const z of g.zombies) if (z.state !== 'dead') z.burnT = 9; }
    won() { this.g.winMatch('YOU LIVED', 'The sun is up. It is over.'); }
    update(dt) {
      const g = this.g; if (this.h >= 0 && this.dawnT < 0 && !g.over) this.T += dt; if (!g.isHost && this.dawnT >= 0) this.dawnT += dt;
      if (this.h === 3) for (const L of g.lamps) if (!(L.off > 0) && Math.random() < dt * 0.7) L.off = rand(0.3, 2.8);
      const k = clamp((this.T - 5.35 * HOUR) / (0.65 * HOUR), 0, 1), d = this.dawnT >= 0 || g.won ? Math.min(1, (this.dk = (this.dk || 0) + dt / 4)) : 0, s = k * 0.4 + d * 0.6; // the east goes pale first
      if (s > 0) {
        if (!this.sun) { this.sun = sunrise(g); this.fog0 = g.scene.fog.color.clone(); { const c = this.fog0, lit = c.r * 0.3 + c.g * 0.6 + c.b * 0.1 > 0.1; this.fogD = lit ? c.clone().lerp(new THREE.Color(0xffb080), 0.4) : new THREE.Color(0x1f110b); } /* past the edge of a map there is nothing but mist: it must not light up like a wall */ this.hemi0 = new THREE.Color(0xffc49a); }
        this.sun.k(s); g.scene.fog.color.copy(this.fog0).lerp(this.fogD, s * 0.85); g.hemi.color.lerp(this.hemi0, s * 0.8); this.dim(1 + s * (g.map.theme.ambient > 0.8 ? 0.9 : 0.5)); if (d > 0) g.scene.fog.far = Math.max(g.scene.fog.far, lerp(g.scene.fog.far, g.map.theme.fogFar * 1.3, 0.02));
      }
      if (this.dawnT >= 0 && !g.deathCam) { // the light eats them: flames and embers off every one, and they can only stand there
        const G = g.wonder && g.wonder.glow; this.sizT = (this.sizT || 0) - dt; if (this.sizT <= 0 && this.dawnT < 5) { this.sizT = 0.5; SS.Audio.burst && SS.Audio.ctx && SS.Audio.burst(0, 0.7, 0.16, SS.Audio.bus(rand(-0.7, 0.7), 0.4), { color: 'white', type: 'bandpass', f0: 2600, f1: 900, q: 0.6, atk: 0.1 }); }
        for (const z of g.zombies) { if (z.state === 'dead' || z.ally || z.dist > 30) continue; if (!z.boss) { z.stag = 0.3; z.slowT = 1; } const s = z.scale || 1; for (let i = 0; G && i < 2; i++) G.emit(_v.set(z.pos.x + rand(-0.24, 0.24) * s, rand(0.3, 1.75) * s, z.pos.z + rand(-0.24, 0.24) * s), _w.set(rand(-0.2, 0.2), rand(0.7, 2), rand(-0.2, 0.2)), rand(0.3, 0.75), rand(0.12, 0.3) * s, pick([0xff7a1c, 0xffb040, 0xff4410]), { s1: 0.02, drag: 1 }); }
      }
      if (d > 0 || g.won) { this.birdT = (this.birdT || 0.6) - dt; if (this.birdT <= 0) { this.birdT = rand(0.5, 1.6); SS.Audio.bird(rand(-0.8, 0.8), rand(0.4, 1)); } }
    }
    onNet(m) { if (m.k === 'h') this.hour(m.h); else if (m.k === 'T') { if (Math.abs(this.T - m.v) > 0.4) this.T = m.v; } else if (m.k === 'dawn') this.dawn(); else if (m.k === 'win') this.won(); }
  };
  // a glow that climbs in the east (outdoors; indoors the air itself turns warm)
  function sunrise(g) {
    if (g.indoor) return { k() {} };
    const M = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, f: { value: new THREE.Color(0) } }, transparent: true, depthWrite: false, depthTest: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 d; uniform float k; uniform vec3 f; void main() { vec3 v = normalize(d); vec3 S = normalize(vec3(0.86, -0.06 + 0.13 * k, -0.42)); float a = max(0.0, dot(normalize(vec3(v.x, 0.0, v.z)), normalize(vec3(S.x, 0.0, S.z)))); float g = exp(-abs(v.y - 0.01) * (7.5 - 3.5 * k)) * (0.16 + 0.84 * a * a * a); vec3 c = mix(vec3(1.0, 0.34, 0.14), vec3(1.0, 0.78, 0.5), clamp(k * 0.7 + v.y, 0.0, 1.0)); float s = dot(v, S), disc = smoothstep(0.9975, 0.9985, s) + 0.55 * pow(max(0.0, s), 90.0); float up = smoothstep(-0.03, 0.012, v.y); gl_FragColor = vec4(mix(f, c * g * k * 1.05 + vec3(1.0, 0.86, 0.62) * disc * smoothstep(0.35, 0.8, k), up), 1.0); }' }); // (under the horizon: only what the mist itself has gained)
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18), M); m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = -9e4; m.onBeforeRender = (r, s, cam) => { m.position.copy(cam.position); m.scale.setScalar((cam.far || 80) * 0.86); m.updateMatrixWorld(); }; g.scene.add(m);
    const f0 = g.scene.fog.color.clone(); return { k(v) { M.uniforms.k.value = v; const f = M.uniforms.f.value, c = g.scene.fog.color; f.setRGB(Math.max(0, c.r - f0.r), Math.max(0, c.g - f0.g), Math.max(0, c.b - f0.b)); } };
  }

  // ====================================================================================================================
  // FOLLOWED — something that looks exactly like you walks toward you. It never stops.
  // ====================================================================================================================
  R.followed = class extends Rule {
    waveStart(n) { const g = this.g; if (g.isHost && !this.z) { this.z = g.spawnZombie('double', this.far()); } }
    far() { // somewhere out of sight, a good way off
      const g = this.g, ts = g.targets(), ok = []; for (let k = 0; k < 80 && g.floors.length; k++) { const f = pick(g.floors), x = f.c * 2, z = f.r * 2, d = Math.min(...ts.map((t) => Math.hypot(t.pos.x - x, t.pos.z - z)), 99); if (d > 17 && d < 34) ok.push([Math.abs(d - 25), x, z]); }
      ok.sort((a, b) => a[0] - b[0]); return ok.length ? new V3(ok[0][1], 0, ok[0][2]) : new V3(g.spawns[0].c * 2, 0, g.spawns[0].r * 2);
    }
    it() { return this.g.zombies.find((z) => z.type === 'double' && z.state !== 'dead'); }
    left() { const z = this.it(); return this.g.phase === 'break' || !z ? null : `${this.g.isHost ? this.g.aliveCount() + this.g.toSpawn : this.g.leftCount} left · it is ${Math.round(z.dist)} m away`; }
    update(dt) {
      const g = this.g, z = this.it(); if (!z || g.over) return; const n = clamp(1 - (z.dist - 1.5) / 10, 0, 1), e = this.vg || (this.vg = this.el('dblVig', '')); const o = Math.round(n * n * 40) / 40; if (o !== this.o) { this.o = o; e.style.opacity = o; }
      this.beat = (this.beat || 0) - dt; if (n > 0.05 && this.beat <= 0 && !g.isOut()) { this.beat = lerp(1.15, 0.42, n); SS.Audio.heartbeat(0.25 + n * 0.6); }
    }
  };
  SS.ZKIND.double = {
    mute: true, noDirt: true,
    make() { // built from your own clothes: everyone sees their own
      const E = SS.Save.data.equip, h = SS.buildPlayer(E.outfit, E.gear, E.back, { fold: true }), cache = new Map(), black = new THREE.MeshStandardMaterial({ color: 0x020203, roughness: 0.12 }), Z = SS.zombieMats();
      h.root.traverse((o) => { if (!o.isMesh) return; const f = (m) => { if (!m || !m.color || m.isMeshBasicMaterial) return m; let c = cache.get(m); if (!c) { c = m.clone(); c.color.multiplyScalar(0.5); c.color.lerp(new THREE.Color(0x20242c), 0.18); if (c.roughness !== undefined) c.roughness = Math.min(1, c.roughness + 0.1); cache.set(m, c); } return c; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); });
      const hd = h.J.head, big = !!(SS.OUTFITS.find((x) => x.id === E.outfit) || {}).anime; for (const q of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0215, 14, 10), black); e.position.set(q * 0.037, big ? 0.02 : 0.024, big ? 0.098 : 0.0935); e.scale.set(big ? 1.36 : 1.12, big ? 1.62 : 1, big ? 0.72 : 0.7); hd.add(e); }
      const grin = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.0075, 6, 20, PI * 0.92).rotateZ(PI * 1.04), black); grin.position.set(0, -0.036, 0.0935); grin.scale.set(1.05, 0.72, 0.9); grin.rotation.x = 0.12; hd.add(grin); // it is glad to see you
      for (let i = -4; i <= 4; i++) { const a = i / 4.6, t = new THREE.Mesh(new THREE.BoxGeometry(0.0052, 0.0085, 0.003), Z.teeth); t.position.set(Math.sin(a * 1.35) * 0.0415, -0.036 - Math.cos(a * 1.35) * 0.0285, 0.0995 - Math.abs(a) * 0.006); t.rotation.z = a * 1.3; hd.add(t); }
      return h;
    },
    init(z) { z.root.position.y = 0; z.set('chase'); z.fast = 0; z.stopT = 0; z.stepT = 0; z.kb.set(0, 0, 0); },
    think(z, dt, tg, dx, dz, dist) {
      const g = z.g;
      if (z.state === 'stare') { if (z.st > 3.2) z.set('chase'); return true; } // it stands at the far end and looks at you
      z.face = z.face + Math.atan2(Math.sin(Math.atan2(dx, dz) - z.face), Math.cos(Math.atan2(dx, dz) - z.face)) * (1 - Math.exp(-6 * dt)); z.stopT -= dt; z.stag = 0; z.kb.set(0, 0, 0);
      if (z.state === 'attack') { if (z.st > 0.5) { if (dist < 1.7) { g.zfx(z, 'touch', { to: tg.id }); g.hurtTarget(tg.id, 62, 0, 0); } const p = g.md && g.md.far ? g.md.far() : z.pos; z.pos.copy(p); z.fast *= 0.5; z.set('stare'); } return true; }
      if (dist < 1.05) { z.set('attack'); return true; }
      if (dist > 46 && g.md && g.md.far) z.pos.copy(g.md.far()); // (another floor, the far side of the city: it does not keep you waiting)
      const v = (z.stopT > 0 ? 0 : 1) * Math.min(3.1, 0.95 + 0.055 * g.wave + z.fast) * (g.frozen > 0 ? 0.3 : 1); z.pos.x += (dx / (dist || 1)) * v * dt; z.pos.z += (dz / (dist || 1)) * v * dt; z.anim += dt * v * 2.3; // straight at you, through whatever is in the way
      return true;
    },
    hurt(z) { z.stopT = 0.55; z.fast = Math.min(1.5, z.fast + 0.014); return 0; },
    blockFx(z, p) { const g = z.g, G = g.wonder && g.wonder.glow; for (let i = 0; i < 6; i++) if (G) G.emit(p, new V3(rand(-0.8, 0.8), rand(-0.2, 1), rand(-0.8, 0.8)), rand(0.4, 0.9), rand(0.1, 0.2), 0x30343c, { drag: 2 }); if (!(z.whT > g.clock)) { z.whT = g.clock + 1.2; SS.Audio.whisper && SS.Audio.whisper(0.5, g.sp(z)); if (!z.told) { z.told = 1; g.toast('SHOOTING IT ONLY MAKES IT WALK FASTER'); } } },
    pose(z, J, r, dt) {
      r.position.set(z.pos.x, 0, z.pos.z); r.rotation.set(0, z.face, 0); const a = z.anim, s = Math.sin(a), c = Math.cos(a), mv = z.state === 'chase' && z.stopT <= 0 ? 1 : 0; z.mv = lerp(z.mv || 0, mv, 1 - Math.exp(-9 * dt)); const m = z.mv, near = clamp(1 - (z.dist - 1.5) / 9, 0, 1);
      J.hips.position.y = 0.95 - Math.abs(c) * 0.018 * m; J.thL.rotation.x = -s * 0.42 * m; J.thR.rotation.x = s * 0.42 * m; J.knL.rotation.x = Math.max(0, c) * 0.62 * m; J.knR.rotation.x = Math.max(0, -c) * 0.62 * m; J.ftL.rotation.x = -J.thL.rotation.x * 0.4; J.ftR.rotation.x = -J.thR.rotation.x * 0.4;
      J.spine.rotation.set(0.02, s * 0.05 * m, 0); J.shL.rotation.set(0.04 + s * 0.05 * m, 0, 0.09); J.shR.rotation.set(0.04 - s * 0.05 * m, 0, -0.09); J.elL.rotation.x = J.elR.rotation.x = -0.05; // it walks like you do. Only its arms do not swing
      J.head.rotation.set(0.05 * near, 0, 0.62 * ease(near)); if (z.state === 'attack') { const k = ease(clamp(z.st / 0.45, 0, 1)); J.shL.rotation.set(-1.5 * k, 0, 0.09 - 0.3 * k); J.shR.rotation.set(-1.5 * k, 0, -0.09 + 0.3 * k); }
      if (z.state === 'stare' && z.st < 0.1) z.root.visible = false; else z.root.visible = z.state !== 'stare' || z.st > 0.5; return true;
    },
    update(z, dt) { if (z.state !== 'chase' || z.stopT > 0) return; z.stepT -= dt; if (z.stepT <= 0) { z.stepT = PI / (2.3 * Math.min(3.1, 0.95 + 0.055 * z.g.wave + z.fast)); if (z.dist < 24) SS.Audio.doubleStep(clamp(1.15 - z.dist / 24, 0.05, 1), z.g.sp(z)); } },
    fx(z, k, m) { if (k !== 'touch') return false; const g = z.g; if (m.to === g.myId) { SS.Audio.doubleTouch(); g.shake = Math.max(g.shake, 1.2); g.message('IT TOUCHED YOU', 'It will be back.', true); const b = $('blackout'); if (b) { b.style.transition = 'none'; b.style.opacity = 1; setTimeout(() => { b.style.transition = 'opacity 1.4s'; b.style.opacity = 0; setTimeout(() => { b.style.transition = ''; }, 1500); }, 170); } } return true; },
  };

  // ====================================================================================================================
  // ONE BULLET — hit something and it comes back to you. Miss, and you go and get it.
  // ====================================================================================================================
  R.lastbullet = class extends Rule {
    start() { this.have = true; this.w = this.keep('revolver', 4); this.w.mag = 1; this.w.reserve = this.w.max = 0; this.t = 0; }
    hitDmg(z, h) { return z.t.ghost ? 0 : z.boss ? Math.max(h.dmg, z.maxHp * (h.head ? 0.17 : 0.11)) : 1e5; }
    shot(w, hits, end) {
      const g = this.g; if (g.bottomless > 0) return; this.have = false; const zs = [...hits.keys()].filter((z) => !z.t.ghost);
      if (zs.length) { this.t = zs.every((z) => z.boss) ? 0.9 : 0.22; this.lie = null; return; } // it did its work: back it comes
      const p = g.player, e = end ? new V3(end[0], end[1], end[2]) : p.pos.clone(), dx = p.pos.x - e.x, dz = p.pos.z - e.z, d = Math.hypot(dx, dz) || 1; let x = e.x, z = e.z;
      for (let k = 0.35; k < d; k += 0.3) { x = e.x + (dx / d) * k; z = e.z + (dz / d) * k; const f = g.flow ? g.flow[Math.round(z / 2) * g.cols + Math.round(x / 2)] : 0; if (g.canStand(x, z, 0.35) && f >= 0) break; }
      this.drop(x, z, clamp(e.y, 0.3, 2.4));
    }
    drop(x, z, y) {
      const g = this.g; if (!this.o) {
        const o = this.o = new THREE.Group(), M = SS.std(0xe0a848, null, 0.25, { metalness: 0.9, emissive: 0x5a3000 }), b = new THREE.Group(); b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 14), M)); const t = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 8, 0, PI * 2, 0, PI / 2).scale(1, 1.7, 1), SS.std(0xb86a3a, null, 0.3, { metalness: 0.8, emissive: 0x401400 })); t.position.y = 0.065; b.add(t); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.014, 14), M); r.position.y = -0.066; b.add(r); o.add(b); o.b = b;
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 10, 1, true).translate(0, 1.3, 0), new THREE.MeshBasicMaterial({ color: 0xffc050, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); o.add(beam); o.beam = beam; g.scene.add(o);
      }
      this.lie = { x, z, t: 0, y0: y }; this.o.visible = true; this.o.position.set(x, 0, z); if (!this.mark) this.mark = new Mark(g, '●', 'brass'); this.mark.el.style.display = ''; g.toast(pick(['YOU MISSED. GO AND GET IT', 'GO AND GET IT', 'IT IS OVER THERE'])); setTimeout(() => SS.Audio.bulletDrop(clamp(1.1 - Math.hypot(x - g.player.pos.x, z - g.player.pos.z) / 30, 0.15, 1), { x, y: 0.1, z }), 260);
    }
    back(msg) { const g = this.g; this.have = true; this.lie = null; this.t = 0; if (this.o) this.o.visible = false; if (this.mark) this.mark.el.style.display = 'none'; const w = this.keep('revolver', 4); w.mag = 1; g.player.reloadT = 0; g.player.fireCd = Math.min(g.player.fireCd, 0.12); SS.Audio.bulletCatch(0.8); if (msg) g.toast(msg); }
    kill() { if (!this.have && !this.lie && !(this.t > 0)) this.back(); if (this.lie && this.g.player.knifeT > 0) this.back('IT CAME BACK'); } // a kill with the knife calls it home
    update(dt) {
      const g = this.g, p = g.player, w = this.keep('revolver', 4); w.reserve = w.max = 0; w.mag = this.have ? 1 : 0; if (g.isOut() || g.over) { if (this.mark) this.mark.el.style.display = 'none'; return; }
      if (this.t > 0) { this.t -= dt; if (this.t <= 0) this.back(); }
      const L = this.lie; if (L) {
        L.t += dt; const o = this.o, f = Math.min(1, L.t / 0.45); o.b.position.y = lerp(L.y0, 0.32, f * f) + (f >= 1 ? Math.sin(L.t * 3) * 0.05 : 0); o.b.rotation.set(0.5, L.t * 3.4, 0.3); o.beam.material.opacity = 0.16 + Math.sin(L.t * 5) * 0.06; this.mark.at(L.x, 0.7, L.z);
        if (L.t > 0.35 && Math.hypot(p.pos.x - L.x, p.pos.z - L.z) < 1.15) this.back(); else if (L.t > 22) this.back('IT FOUND ITS WAY BACK');
      }
    }
  };

  // ====================================================================================================================
  // BORROWED TIME — sixty seconds to live. Kills add to it, wounds take from it.
  // ====================================================================================================================
  R.borrowed = class extends Rule {
    constructor(g) { super(g); this.T = 60; this.breakT = 5; this.noRegen = false; this.last = 61; }
    start() { const e = this.el('btime', '<b>1:00</b><span></span>'); this.b = e.querySelector('b'); this.pop = e.querySelector('span'); this.box = e; }
    add(s) { this.T = Math.min(99, this.T + s); const i = document.createElement('i'); i.textContent = (s > 0 ? '+' : '−') + Math.abs(Math.round(s * 10) / 10) + 's'; i.className = s > 0 ? 'up' : 'dn'; this.pop.appendChild(i); setTimeout(() => i.remove(), 900); }
    kill(z, head) { this.add(z.boss ? 30 : head ? 4 : 2.5); }
    hurt(d) { this.add(-Math.min(12, d * 0.16)); return d; }
    waveStart(n) { if (n > 1) this.add(12); }
    row() { return ['Wave reached', this.g.wave]; }
    update(dt) {
      const g = this.g, p = g.player; if (g.over) return; if (g.isOut()) { this.T = Math.max(this.T, 25); return; }
      if (g.phase === 'wave') this.T = Math.max(0, this.T - dt * Math.min(1.9, 1 + 0.045 * (g.wave - 1)) * (g.frozen > 0 ? 0 : 1)); // (a Stopped Clock stops this one too)
      const s = Math.ceil(this.T); if (s !== this.last) { this.last = s; this.b.textContent = mmss(this.T); this.box.classList.toggle('low', s <= 15); this.box.classList.toggle('out', s <= 0); if (g.phase === 'wave') SS.Audio.tickTock(s <= 10 ? 0.9 : s <= 20 ? 0.4 : 0.12, s % 2); }
      if (this.T <= 0) { this.dr = (this.dr || 0) - dt; if (this.dr <= 0) { this.dr = 0.5; if (!this.said) { this.said = 1; g.message('OUT OF TIME', 'Kill something. Quickly.', true); } const h = this.hurt; this.hurt = null; g.hurtPlayer(7); this.hurt = h; } } else this.said = 0;
    }
  };

  // ====================================================================================================================
  // CANDLELIGHT — one candle each. The dark is not empty.
  // ====================================================================================================================
  R.candle = class extends Rule {
    constructor(g) { super(g); this.f = 1; this.k = 1; this.fl = 1; }
    start() {
      const g = this.g, e = this.el('candle', '<div class="cd-f"><i></i></div><div class="cd-w"></div><div class="cd-b"></div>'); this.box = e; this.wax = e.querySelector('.cd-w'); g.scene.background = new THREE.Color(0x020102); this.fog = new THREE.Color(0x030202);
      if (g.sky && g.sky.dome) g.sky.dome.visible = false; const F = g.flashlight; this.F0 = F.intensity; F.angle = 0.98; F.penumbra = 1; F.distance = 16; F.decay = 1.3; if (g.fill) { g.fill.color.setRGB(1, 0.52, 0.2); g.fill.distance = 8; this.fill0 = g.fill.intensity; }
    }
    kill(z, head) { const was = this.f; this.f = Math.min(1, this.f + (z.boss ? 1 : head ? 0.17 : 0.11)); if (was <= 0) { this.g.toast('IT CAUGHT AGAIN'); } SS.Audio.flare(0.35); this.fl = 1.7; }
    update(dt) {
      const g = this.g, F = g.flashlight; if (g.phase === 'wave' && !g.over && !g.isOut()) this.f = Math.max(0, this.f - dt / Math.max(38, 78 - g.wave * 2.6)); if (g.isOut()) this.f = Math.max(this.f, 0.5);
      this.k = lerp(this.k, this.f > 0 ? 0.16 + 0.84 * Math.sqrt(this.f) : 0, 1 - Math.exp(-3 * dt)); this.fl = lerp(this.fl, 1 + Math.sin(g.clock * 11) * 0.05 + Math.sin(g.clock * 27) * 0.04 + (Math.random() < 0.05 ? rand(-0.22, 0) : 0), 1 - Math.exp(-14 * dt)); const L = this.k * this.fl;
      const fog = g.scene.fog; fog.color.copy(this.fog); fog.near = 0.5; fog.far = lerp(2.5, 13.5, Math.min(1.05, L)); F.color.setRGB(1, 0.6, 0.27); F.intensity = 5.4 * L; if (g.fill) g.fill.intensity = 1.5 * L; this.dim(0.04 + 0.1 * this.k); g.hemi.color.setRGB(1, 0.62, 0.36);
      for (const l of g.lamps) if (!l.fire) { l.l.intensity *= 0.12; l.bulb.visible = false; }
      const h = Math.round(this.f * 100); if (h !== this.h) { this.h = h; this.wax.style.height = 6 + h * 0.74 + 'px'; this.box.style.setProperty('--w', 6 + h * 0.74 + 'px'); this.box.classList.toggle('low', h <= 25 && h > 0); this.box.classList.toggle('out', h <= 0); }
      if (this.f <= 0 && !g.over && !g.isOut()) { if (!this.dark) { this.dark = 1; g.message('THE CANDLE IS OUT', 'Kill something before it finds you.', true); SS.Audio.snuff(1, 0); this.t = 2.2; } this.t -= dt; if (this.t <= 0) { this.t = 0.9; g.hurtPlayer(11); SS.Audio.whisper && SS.Audio.whisper(0.9, rand(-0.9, 0.9)); } } else this.dark = 0;
    }
  };

  // ====================================================================================================================
  // BOSS PARADE — seven of them, one after the other. Then you may go.
  // ====================================================================================================================
  const NTH = ['The first of seven.', 'Number two.', 'Number three.', 'Halfway through.', 'Number five.', 'Number six.', 'The last one.'];
  R.parade = class extends Rule {
    constructor(g) { super(g); this.label = 'BOSS'; this.breakT = 13; }
    boss() { return this.g.nextBoss(); }
    count(w) { return Math.round((3 + w * 1.6) * (1 + 0.5 * (this.g.players - 1))); }
    scale() { return 2 + this.g.wave * 1.8; }
    num() { return this.g.wave || '—'; }
    row() { return ['Bosses beaten', `${this.g.won ? 7 : Math.max(0, this.g.wave - 1)} of 7`]; }
    left() { const g = this.g; return g.phase !== 'break' || !g.wave ? null : g.wave >= 7 ? 'that was the last one' : `next one in ${Math.ceil(g.phaseT)}`; }
    where() { return this.g.won ? 'all seven' : `boss ${this.g.wave} of 7`; }
    waveMsg(n) { return [`${n} OF 7`, NTH[n - 1] || 'Another one.']; }
    clearMsg(n) { return n >= 7 ? ['THE PARADE IS OVER', 'You may go now.'] : [`${7 - n} TO GO`, 'Something was left for you. Pick it up.']; }
    waveStart(n) { const p = this.g.player; p.maxHp && !this.g.isOut() && (p.hp = p.maxHp); }
    waveClear(n) {
      const g = this.g, p = g.player; if (!g.isOut()) p.hp = p.maxHp; for (const w of p.weapons) if (w && w.max) w.reserve = w.max;
      if (n >= 7) { if (g.isHost) { this.send('win'); this.done(); } return; }
      if (g.isHost) for (const t of g.targets()) { const a = rand(0, 6.28); let x = t.pos.x, z = t.pos.z; for (let k = 0; k < 14; k++) { const b = a + k * 0.7, X = t.pos.x + Math.sin(b) * 1.5, Z = t.pos.z + Math.cos(b) * 1.5; if (g.canStand(X, Z, 0.3)) { x = X; z = Z; break; } } g.spawnLoot('weapon', x, z, { type: pick(SS.GUN_LADDER.filter((k) => k !== 'pistol')), rar: Math.min(4, Math.ceil(n * 0.7)), life: 60 }); }
    }
    done() { const g = this.g; g.phaseT = 99; setTimeout(() => { if (SS.debug && !g.over) g.winMatch('ALL SEVEN', 'Nobody has ever sat through the whole parade.'); }, 2600); }
    onNet(m) { if (m.k === 'win') this.done(); }
  };

  // ====================================================================================================================
  // BUTCHERY — no guns. Every wave puts another blade in your hands.
  // ====================================================================================================================
  R.butchery = class extends Rule {
    start() { this.list = shuffle(Object.keys(SS.WEAPONS).filter((k) => SS.WEAPONS[k].melee && k !== 'scythe' && k !== 'chainsaw')); const i = 2 + ((Math.random() * 3) | 0); this.list.splice(i, 0, 'chainsaw'); this.list.push('scythe'); this.i = 0; this.keep(this.list[0], 1); }
    rar() { return Math.min(4, 1 + Math.floor((Math.max(1, this.g.wave) - 1) / 3)); }
    count(w) { return Math.round(this.g.waveCount(w) * 1.15); }
    rate() { return 0.8; }
    waveStart(n) { if (n < 2) return; this.i = (n - 1) % this.list.length; this.keep(this.list[this.i], this.rar()); this.g.toast(SS.WEAPONS[this.list[this.i]].name.toUpperCase()); SS.Audio.power(); }
    kill(z, head) { const p = this.g.player; if (!this.g.isOut()) p.hp = Math.min(p.maxHp, p.hp + (z.boss ? 40 : 4)); }
    update() { this.keep(this.list[this.i], this.rar()); }
  };

  SS.ModeRun = { make(g) { const K = R[g.mode.id]; return K ? new K(g) : null; }, R, Rule, sunrise };
  // tonight's mode: another one every day, and it pays half as much again
  SS.modeTonight = () => { const L = SS.MODES.slice(1).filter((m) => !m.unranked && !m.online), d = new Date(), n = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return L[(n * 5 + 3) % L.length].id; };

  // ====================================================================================================================
  // Sounds
  // ====================================================================================================================
  Object.assign(SS.Audio, {
    hourBell(n) { if (!this.ctx) return; const o = this.bus(0, 0.9); for (let i = 0; i < Math.min(12, n); i++) { const t = i * (n > 6 ? 0.62 : 1.05); this.clink(t, 0.42, o, 147, 2.4, [1, 2.0, 2.41, 3.0, 4.18]); this.sub(t, 74, 73, 1.2, 0.16, o); } },
    victory() { // the night lets go of you: a slow warm chord that opens up, with bells over it
      if (!this.ctx) return; const o = this.bus(0, 0.85), N = [[[98, 196, 246.9, 293.7], 0], [[110, 220, 277.2, 329.6], 2.1], [[130.8, 261.6, 329.6, 392, 493.9], 4.2]];
      for (const [f, t] of N) { this.padNotes(f, t, 3.4, 0.13, o, 1500); this.sub(t, f[0] / 2, f[0] / 2, 2.6, 0.2, o, { atk: 0.3 }); } [784, 988, 1175, 1568].forEach((f, i) => this.clink(4.3 + i * 0.28, 0.16, o, f, 1.8, [1, 2.0, 3.01]));
    },
    sunrise() { if (!this.ctx) return; const o = this.bus(0, 0.8); this.padNotes && [[[196, 247, 294, 392], 0], [[220, 277, 330, 440], 3.2], [[247, 311, 370, 494, 622], 6.4]].forEach(([f, t]) => this.padNotes(f, t, 4.2, 0.09, o, 1)); },
    bird(pan, v) { if (!this.ctx) return; const c = this.ctx, o = this.bus(pan, 0.5), t0 = c.currentTime, f = rand(2300, 4200), n = 2 + ((Math.random() * 4) | 0); for (let i = 0; i < n; i++) { const s = c.createOscillator(), g = c.createGain(), t = t0 + i * rand(0.08, 0.14); s.type = 'sine'; s.frequency.setValueAtTime(f * rand(0.9, 1.15), t); s.frequency.exponentialRampToValueAtTime(f * rand(0.75, 1.4), t + 0.07); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.035 * v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085); s.connect(g); g.connect(o); s.start(t); s.stop(t + 0.1); } },
    doubleStep(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.35); this.thump(0, 0.34 * v, o, rand(78, 92)); this.burst(0.004, 0.06, 0.12 * v, o, { color: 'pink', type: 'lowpass', f0: 900, f1: 300, q: 0.7, atk: 0.002 }); if (Math.random() < 0.18) this.creak(0.03, 0.12 * v, o); },
    doubleTouch() { if (!this.ctx) return; const o = this.bus(0, 0.6); this.sub(0, 60, 28, 1.6, 1.0, o, { drive: 5 }); this.burst(0, 0.9, 0.5, o, { type: 'bandpass', f0: 5200, f1: 300, q: 0.8, atk: 0.002 }); this.vox(0.02, 1.3, 0.3, o, { f0: 520, f1: 140, form: [[900, 1700, 3200], [500, 1100, 2600]], rough: 1, breath: 0.9, drive: 9, bright: 5200 }); },
    bulletDrop(v, pos) { if (!this.ctx) return; const o = this.bus(pos, 0.5); for (const [t, k] of [[0, 1], [0.16, 0.55], [0.27, 0.3], [0.34, 0.18]]) this.clink(t, 0.3 * v * k, o, rand(2500, 2800), 0.14, [1, 2.7, 4.6]); },
    bulletCatch(v) { if (!this.ctx) return; const o = this.bus(0, 0.25); this.whoosh(0, 0.16, 0.16 * v, o, 900, 3200, 1.6); this.clink(0.13, 0.3 * v, o, 3100, 0.22, [1, 2.4, 3.9]); this.clack(0.17, 0.5 * v, o, 1900); this.clack(0.22, 0.35 * v, o, 1300); },
    tickTock(v, odd) { if (!this.ctx) return; const o = this.bus(0, 0.2); this.clack(0, 0.55 * v, o, odd ? 1500 : 1150); this.clink(0, 0.05 * v, o, odd ? 3300 : 2700, 0.05, [1, 2.1]); },
    flare(v) { if (!this.ctx) return; const o = this.bus(0, 0.3); this.burst(0, 0.35, 0.3 * v, o, { color: 'pink', type: 'bandpass', f0: 500, f1: 1800, q: 0.9, atk: 0.06 }); },
  });
})(window.SS);
