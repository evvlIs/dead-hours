// DEAD HOURS — Chaos. Every wave rolls its curses (one, later two, later three at once), and on top of them something goes wrong
// every few seconds: they dance, it rains people, left is right, the floor cooks you, your gun fires by itself.
// The host decides what and when and sends its name; everybody runs it on their own. What moves or kills the dead is the host's alone.
//   E[id] = { n, s: title and line, d: seconds, w: from this wave on, not: [cannot run beside], on / tick / off(M, e, dt) }
(function (SS) {
  'use strict';
  const RM = SS.ModeRun; if (!RM) return;
  const V3 = THREE.Vector3, UP = new V3(0, 1, 0), PI = Math.PI, TAU = PI * 2, S = 2, rand = SS.rand, pick = SS.pick, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sst = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  const hash = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), still = () => calm.matches || SS.settings().shake === false; // (whoever gets sick: the camera only leans a little)
  const crowd = (g, f) => { for (const z of g.zombies) if (z.state !== 'dead' && !z.boss && !z.ally && !z.q) f(z); };
  const free = (g) => !g.isOut() && !g.stair && !g.held && !(g.pact && g.pact.open);
  // a spot near one of the living that the dead can really walk from
  const near = (g, p, a, b) => { for (let i = 0; i < 24; i++) { const w = rand(0, TAU), d = rand(a, b), x = p.x + Math.sin(w) * d, z = p.z + Math.cos(w) * d, f = g.flow ? g.flow[Math.round(z / S) * g.cols + Math.round(x / S)] : 0; if (f >= 0 && f < 14 && g.canStand(x, z, 0.3)) return new V3(x, 0, z); } return null; };
  const alive = (g) => g.zombies.reduce((n, z) => n + (z.state !== 'dead' ? 1 : 0), 0), room = (g) => 32 - alive(g);

  const E = {
    dance: { n: 'DANCE FEVER', s: 'They still want to eat you. They just found the beat first.', d: 12, not: ['stampede'],
      tick(M, e, dt) { e.b = (e.b || 0) - dt; if (e.b <= 0) { e.b += 60 / 124 / 2; e.i = (e.i || 0) + 1; SS.Audio.chDisco(e.i); if (e.i % 2) M.tint(['255,40,120', '60,120,255', '255,190,40', '60,230,140', '180,70,255'][(e.i >> 1) % 5], 0.2); } }, off(M) { M.tint(); } },
    pogo: { n: 'POGO', s: 'Nobody is allowed on the ground. Not even you.', d: 11, not: ['sky', 'lava'],
      tick(M, e) { const g = M.g, p = g.player; crowd(g, (z) => { if (z.state !== 'rise' && !z.hidden) z.root.position.y = Math.abs(Math.sin(e.t * 4.6 + hash(z.id) * 6)) * 1.15; }); if (free(g)) { p.stamina = Math.max(p.stamina, 60); const up = p.jy > 0 || p.vy > 0; if (!up) g.jumpBuf = 0.15; else if (!e.up) SS.Audio.chBoing(); e.up = up; } },
      off(M) { crowd(M.g, (z) => { if (z.state !== 'rise') z.root.position.y = 0; }); } },
    ice: { n: 'SOMEBODY MOPPED', s: 'Everything slides. You too.', d: 12,
      tick(M, e, dt) { const g = M.g, p = g.player; if (e.x === undefined || !free(g)) { e.x = p.pos.x; e.z = p.pos.z; e.cx = e.cz = 0; } else {
        let vx = (p.pos.x - e.x) / dt, vz = (p.pos.z - e.z) / dt; if (Math.hypot(vx, vz) > 14) vx = vz = 0; const k = 1 - Math.exp(-1.15 * dt); e.cx += (vx * 0.72 - e.cx) * k; e.cz += (vz * 0.72 - e.cz) * k; g.moveCircle(p.pos, e.cx * dt, e.cz * dt, 0.3); e.x = p.pos.x; e.z = p.pos.z; }
        if (g.isHost && (e.k = (e.k || 0) - dt) <= 0) { e.k = 0.8; crowd(g, (z) => { const s = rand(-4, 4); z.kb.x += Math.sin(z.face) * 3 + Math.cos(z.face) * s; z.kb.z += Math.cos(z.face) * 3 - Math.sin(z.face) * s; }); } } },
    mirror: { n: 'LEFT IS RIGHT', s: 'Right is left. Good luck.', d: 9, not: ['flip'], on(M) { M.flipX = true; }, off(M) { M.flipX = false; } },
    drunk: { n: 'THE FLOOR IS DRUNK', s: 'You are fine. It is the floor.', d: 11, not: ['flip'], tick(M, e) { M.roll += Math.sin(e.t * 1.5) * (still() ? 0.07 : 0.34) * sst(e.t) * sst(e.d - e.t); M.fov += still() ? 0 : Math.sin(e.t * 2.3) * 9 * sst(e.d - e.t); } },
    flip: { n: 'UPSIDE DOWN', s: 'Hold on to something.', d: 8, w: 3, not: ['drunk', 'mirror'], tick(M, e) { M.roll += (still() ? 0.2 : PI) * sst(e.t / 0.7) * sst((e.d - e.t) / 0.7); } },
    sizes: { n: 'WRONG SIZES', s: 'Some of them shrank in the wash. Not all of them.', d: 14,
      tick(M, e) { const k = sst(e.t * 1.4) * sst((e.d - e.t) * 1.4); crowd(M.g, (z) => { if (z._cs === undefined) z._cs = z.scale; const h = hash(z.id + e.seed), f = h < 0.5 ? 0.45 + h * 0.5 : 1.3 + (h - 0.5) * 1.3; z.scale = z._cs * (1 + (f - 1) * k); z.root.scale.setScalar(z.scale); }); },
      off(M) { for (const z of M.g.zombies) if (z._cs !== undefined) { z.scale = z._cs; z.root.scale.setScalar(z.scale); z._cs = undefined; } } },
    split: { n: 'BUY ONE, GET TWO', s: 'Kill one and two small ones climb out.', d: 15, w: 2,
      fell(M, z) { const g = M.g; if (!g.isHost || z.kid || z.boss || z.q || z.t.extra || room(g) < 2) return; for (const s of [-1, 1]) { const x = z.pos.x + s * 0.45, zz = z.pos.z + rand(-0.3, 0.3), k = g.spawnZombie('walker', g.canStand(x, zz, 0.2) ? new V3(x, 0, zz) : z.pos.clone(), { sc: 0.55 }); k.kid = 1; k.hp = k.maxHp = Math.max(1, Math.round(k.maxHp * 0.35)); k.speed = Math.min(5, k.speed * 1.9); k.set('chase'); k.root.position.y = 0; } } },
    sky: { n: 'IT IS RAINING PEOPLE', s: 'Look up.', d: 6, w: 2, not: ['pogo'], on() { SS.Audio.chSlide(false, 1.3); },
      tick(M, e, dt) { const g = M.g; if (!g.isHost || e.t > 4.4 || (e.k = (e.k || 0.2) - dt) > 0) return; e.k = 3.6 / Math.min(12, 5 + g.wave * 0.6); const T = g.targets(); if (!T.length || room(g) < 1) return; const p = near(g, pick(T).pos, 2.5, 8); if (!p) return; const z = g.spawnZombie(Math.random() < 0.3 ? 'runner' : 'walker', p); M.sky(z.id); M.send('sky', { i: z.id }); } },
    gifts: { n: 'SPECIAL DELIVERY', s: 'Presents. And whoever carried them.', d: 5,
      on(M) { const g = M.g; SS.Audio.chHonk(1.3); if (!g.isHost) return; for (const t of g.targets()) for (let i = 0; i < 3; i++) { const p = near(g, t.pos, 1.5, 6); if (p) { g.spawnLoot(pick(['ammo', 'ammo', 'medkit', 'armor', 'adren', 'fury', 'bounty', 'mag']), p.x, p.z, { life: 20 }); const q = i && room(g) > 0 && near(g, t.pos, 5, 11); if (q) g.spawnZombie('runner', q); } } } },
    butter: { n: 'BUTTERFINGERS', s: 'You keep picking up the wrong gun.', d: 13, not: ['trigger'],
      tick(M, e, dt) { const g = M.g, p = g.player; if (g.isOut() || g.hexed('roulette') || p.forgeT > 0 || p.drinkT > 0) return; if (e.i === undefined) { e.i = p.cur; e.own = p.weapons[p.cur]; e.k = 0.3; } if ((e.k -= dt) > 0 || p.cur !== e.i || (e.mine && p.weapons[e.i] !== e.mine)) return;
        e.k = 2.3; const L = Object.keys(SS.WEAPONS).filter((k) => !SS.WEAPONS[k].wonder && !SS.WEAPONS[k].saw && (!e.mine || k !== e.mine.type)); e.mine = p.weapons[e.i] = g.makeWeapon(pick(L), Math.floor(rand(0, 4))); p.reloadT = 0; p.switchT = 0.18; g.equipModel(); SS.Audio.chBoing(); },
      off(M, e) { const p = M.g.player; if (e.mine && p.weapons[e.i] === e.mine) { p.weapons[e.i] = e.own; p.reloadT = 0; p.switchT = 0.25; M.g.equipModel(); } } },
    trigger: { n: 'ITCHY FINGER', s: 'Your gun has decided to help.', d: 9, not: ['butter'],
      tick(M, e, dt) { const g = M.g; if (!free(g) || g.over) return; g.bottomless = Math.max(g.bottomless || 0, 0.3); if ((e.k = (e.k || 0) - dt) > 0) return; e.k = 0.09; g.triggerFresh = true; g.firing = true; }, off(M) { M.g.firing = false; } },
    lava: { n: 'THE FLOOR IS HOT', s: 'Stand still and you cook.', d: 11, w: 2, not: ['pogo'], on(M) { M.tint('255,90,10', 0.26); },
      tick(M, e, dt) { const g = M.g, p = g.player, v = e.x === undefined ? 9 : Math.hypot(p.pos.x - e.x, p.pos.z - e.z) / Math.max(dt, 1e-3); e.x = p.pos.x; e.z = p.pos.z; e.hot = free(g) && v < 1.2 && !(p.jy > 0) ? (e.hot || 0) + dt : Math.max(0, (e.hot || 0) - dt * 3); if (e.hot > 0.9) { e.hot = 0.45; g.hurtPlayer(7); SS.Audio.chSizzle(); } },
      off(M) { M.tint(); } },
    stampede: { n: 'BLACK FRIDAY', s: 'The doors are open. All of them are running.', d: 9, w: 2, not: ['dance'],
      tick(M) { const g = M.g; g.shake = Math.max(g.shake, 0.12); if (g.isHost) crowd(g, (z) => { if (z._sp === undefined) { z._sp = z.speed; z.speed = clamp(z.speed * 2, 3.8, 5.4); } }); },
      off(M) { for (const z of M.g.zombies) if (z._sp !== undefined) { z.speed = z._sp; z._sp = undefined; } } },
    boss: { n: 'WRONG NUMBER', s: 'Somebody called a boss. Nobody will say who.', d: 5, w: 5, once: true, ok: (g) => !g.zombies.some((z) => z.boss && z.state !== 'dead') && !g.bossPending, on(M) { SS.Audio.chPhone(); if (M.g.isHost) M.later(1.6, () => M.g.spawnZombie(M.g.nextBoss())); } },
    grenade: { n: 'WHO ATE THE GRENADES?', s: 'That one. And that one.', d: 11,
      tick(M, e, dt) { const g = M.g; for (const z of g.zombies) if (z.boomy && z.state !== 'dead') { z.boomy += dt; const k = 1 + Math.sin(z.boomy * z.boomy * 34) * 0.13 + z.boomy * 0.14; z.root.scale.setScalar(z.scale * k); if (g.isHost && z.boomy > 1.9) z.damage(1e9, 'body', new V3(z.pos.x, 1.1, z.pos.z), UP, 1, 'blast', true); }
        if (!g.isHost || e.t > e.d - 2.2 || (e.k = (e.k || 0.4) - dt) > 0) return; e.k = 1.15; const L = g.zombies.filter((z) => z.state === 'chase' && !z.boss && !z.boomy && !z.ally && !z.q && z.dist < 22); if (L.length) { const z = pick(L); M.fuse(z.id); M.send('bm', { i: z.id }); } },
      off(M) { for (const z of M.g.zombies) if (z.boomy) { z.boomy = 0; z.root.scale.setScalar(z.scale); } } },
    swap: { n: 'TRADING PLACES', s: 'You were there. Now one of them is.', d: 7, w: 3,
      tick(M, e, dt) { const g = M.g; if (!g.isHost || (e.k = (e.k === undefined ? 0.8 : e.k) - dt) > 0) return; e.k = 2.4; for (const t of g.targets()) { if (t.id === 'npc' || (t.id === g.myId && !free(g))) continue; const L = g.zombies.filter((z) => { const d = Math.hypot(z.pos.x - t.pos.x, z.pos.z - t.pos.z), f = g.flow[Math.round(z.pos.z / S) * g.cols + Math.round(z.pos.x / S)]; return z.state === 'chase' && !z.boss && !z.ally && !z.q && d > 4 && d < 26 && f > 0 && f < 24 && g.canStand(z.pos.x, z.pos.z, 0.3); }); if (!L.length) continue;
        const z = pick(L), x = z.pos.x, zz = z.pos.z; z.pos.x = t.pos.x; z.pos.z = t.pos.z; if (t.id === g.myId) M.jump(x, zz); else M.send('sw', { i: t.id, x, z: zz }); } } },
    helium: { n: 'HELIUM', s: 'Big heads. Whoever dies floats away.', d: 14,
      tick(M, e) { const k = 1 + 1.15 * sst(e.t) * sst(e.d - e.t); crowd(M.g, (z) => { if (z._hd === undefined) z._hd = z.J.head.scale.x; z.J.head.scale.setScalar(Math.max(z._hd, k)); }); },
      fell(M, z) { if (!z.boss && !z.gone) { z._fl = 0.001; SS.Audio.chSlide(true, 1.1, 0.4); } },
      off(M) { for (const z of M.g.zombies) if (z._hd !== undefined) { z.J.head.scale.setScalar(z._hd); z._hd = undefined; } } },
    tax: { n: 'TAX SEASON', s: 'The dead took fifteen percent.', d: 5, w: 3, once: true, on(M) { const g = M.g; g.points = Math.max(0, Math.round(g.points * 0.85 / 10) * 10); SS.Audio.chTill(); } },
    nothing: { n: 'NOTHING HAPPENS', s: 'Really. Relax.', d: 3.5, w: 2, alone: true, off(M) { if (M.g.isHost) { M.go(true); M.go(true); } } },
  };
  SS.CHAOS = E;

  RM.R.chaos = class extends RM.Rule {
    constructor(g) { super(g); this.A = []; this.bag = []; this.next = 5; this.roll = 0; this.fov = 0; this.flipX = false; this.Q = []; this.used = {}; this.breakT = 8; }
    start() { this.box = this.el('chaosHud', ''); this.sheen = this.el('chaosTint', ''); }
    // ---- the wave ----
    mutator(w) { // host: what is wrong with this wave
      const g = this.g, n = w < 4 ? 1 : w < 9 ? 2 : 3, L = SS.MUTATORS.map((m) => m.id).filter((m) => m !== this.last).sort(() => Math.random() - 0.5), H = [];
      for (const m of L) { if (H.length >= n) break; if ((m === 'giants' && H.includes('tiny')) || (m === 'tiny' && H.includes('giants')) || (m === 'blackout' && w < 3)) continue; H.push(m); }
      this.last = H[0]; g.hexes = H.slice(1); this.send('hex', { h: g.hexes }); return H[0];
    }
    count(w) { return Math.min(130, Math.round(this.g.waveCount(w) * 1.3)); }
    rate() { return 0.66; }
    waveMsg(n) { const g = this.g, L = [g.mut, ...g.hexes].map((id) => SS.MUTATORS.find((m) => m.id === id)).filter(Boolean); return L.length < 2 ? null : [L.map((m) => m.name).join(' + '), `Wave ${n}. ${L.length === 2 ? 'Both' : 'All three'} at once.`]; }
    waveStart() { this.next = Math.max(2.5, 5 - this.g.wave * 0.3); this.used = {}; }
    // ---- what goes wrong ----
    go(extra) { // host: draw the next one
      const g = this.g, on = this.A.map((e) => e.id), ok = (id) => { const d = E[id]; return !on.includes(id) && (d.w || 1) <= g.wave && !(d.once && this.used[id]) && !(d.alone && (on.length || extra)) && !on.some((o) => (d.not || []).includes(o) || (E[o].not || []).includes(id) || E[o].alone) && !(d.ok && !d.ok(g)) && !(id === 'tax' && g.points < 400); };
      let i = this.bag.findIndex(ok); if (i < 0) { this.bag = [...this.bag, ...Object.keys(E).sort(() => Math.random() - 0.5)]; i = this.bag.findIndex(ok); } if (i < 0) return;
      const id = this.bag.splice(i, 1)[0], s = (Math.random() * 1000) | 0; if (this.bag.length > 40) this.bag.length = 20; this.used[id] = 1; this.send('go', { i: id, s }); this.begin(id, s);
    }
    begin(id, seed) {
      const d = E[id]; if (!d || !this.box || this.A.some((e) => e.id === id)) return; const e = { id, seed, t: 0, d: d.d, el: document.createElement('div') }; e.el.className = 'cz'; e.el.innerHTML = `<b>${d.n}</b><em>${d.s}</em><i><u style="animation-duration:${d.d}s"></u></i>`;
      this.box.appendChild(e.el); this.A.push(e); SS.Audio.chHonk(); this.g.shake = Math.max(this.g.shake, 0.5); if (d.on) d.on(this, e);
    }
    over(e) { this.A.splice(this.A.indexOf(e), 1); e.el.classList.add('out'); setTimeout(() => e.el.remove(), 400); if (E[e.id].off) E[e.id].off(this, e); }
    later(t, f) { this.Q.push([t, f]); }
    tint(rgb, a) { const s = this.sheen.style; if (rgb) { s.background = `radial-gradient(ellipse at 50% 45%, rgba(${rgb},${a * 0.25}) 20%, rgba(${rgb},${a}) 100%)`; s.opacity = 1; } else s.opacity = 0; }
    sky(id) { const z = this.g.zmap[id]; if (z) z.sky = 1; }
    fuse(id) { const z = this.g.zmap[id]; if (z && z.state !== 'dead') { z.boomy = 0.01; SS.Audio.chFuse(this.g.sp(z)); } }
    jump(x, z) { const g = this.g, p = g.player; if (!free(g)) return; g.fx.dirtBurst(new V3(p.pos.x, 0.1, p.pos.z), 24); p.pos.x = x; p.pos.z = z; p.knock.set(0, 0, 0); g.camFx.fovPunch = 26; g.fx.dirtBurst(new V3(x, 0.1, z), 24); SS.Audio.chPop(); for (const e of this.A) e.x = undefined; }
    overlay(z, J) { // (after its own pose: js/game.js) arms up, hips out, all of them on the beat
      if (!this.A.length || z.boss || z.crawler || z.quad || z.state !== 'chase' || !J.shL || !J.shR || !this.A.some((e) => e.id === 'dance')) return;
      const b = this.g.clock * TAU * 124 / 120, k = Math.floor(b / (TAU * 4) + hash(z.id) * 3) % 3, s = Math.sin(b), s2 = Math.sin(b * 2), y = z.id % 2 ? 1 : -1;
      if (k === 0) { J.shL.rotation.set(-2.7 + s * 0.35, 0, -0.35); J.shR.rotation.set(-2.7 - s * 0.35, 0, 0.35); if (J.elL) J.elL.rotation.x = -0.4; if (J.elR) J.elR.rotation.x = -0.4; }
      else if (k === 1) { const up = s > 0; J.shL.rotation.set(up ? -2.5 : -0.3, 0, up ? -0.7 : 0.4); J.shR.rotation.set(up ? -0.3 : -2.5, 0, up ? -0.4 : 0.7); if (J.elL) J.elL.rotation.x = up ? -0.1 : -1.4; if (J.elR) J.elR.rotation.x = up ? -1.4 : -0.1; }
      else { J.shL.rotation.set(-1.45, 0, s * 0.8); J.shR.rotation.set(-1.45, 0, s * 0.8); if (J.elL) J.elL.rotation.x = -1.3 + s2 * 0.4; if (J.elR) J.elR.rotation.x = -1.3 - s2 * 0.4; }
      if (J.spine) { J.spine.rotation.z = s * 0.26 * y; J.spine.rotation.x = 0.1 + s2 * 0.08; } if (J.hips) J.hips.rotation.y = s * 0.45 * y; if (J.head) { J.head.rotation.x = s2 * 0.32; J.head.rotation.z = -s * 0.3 * y; }
    }
    update(dt) {
      const g = this.g; if (!this.box) return; this.roll = 0; this.fov = 0;
      if (g.over) { while (this.A.length) this.over(this.A[0]); return; }
      for (let i = this.Q.length - 1; i >= 0; i--) if ((this.Q[i][0] -= dt) <= 0) this.Q.splice(i, 1)[0][1]();
      if (g.isHost && g.phase === 'wave' && g.wave > 0 && !(g.quest && g.quest.cam) && (this.next -= dt) <= 0) { const max = g.wave < 3 ? 1 : g.wave < 7 ? 2 : 3; if (this.A.length < max) { this.go(); this.next = Math.max(4.5, 11 - g.wave * 0.6) * rand(0.8, 1.2); } else this.next = 1; }
      for (const z of g.zombies) { // whoever has just gone down, whoever is still on the way down
        if (z.state === 'dead') { if (!z._cz) { z._cz = 1; for (const e of this.A) if (E[e.id].fell) E[e.id].fell(this, z); }
          if (z._fl && !z.gone) { z._fl += dt * (0.5 + z._fl * 0.35); z.root.position.y = 0.1 + z._fl; z.root.rotation.y += dt * 0.7; if (z._fl > 5.5) { const c = new V3(z.pos.x, z._fl + 0.3, z.pos.z); g.fx.chunks(c, 10, 4); g.fx.bleed(c, UP, 30, 4, 0.03); SS.Audio.chPop(g.sp(z)); z.root.visible = false; z.gone = true; } } }
        else if (z.sky) { if (z.state === 'rise') { const k = z.st / 1.5; z.root.position.y = 15 * (1 - k * k); } else { z.sky = 0; z.root.position.y = 0; g.fx.dirtBurst(new V3(z.pos.x, 0.05, z.pos.z), 34); SS.Audio.splat(clamp(1.1 - z.dist / 22, 0.1, 0.9), g.sp(z)); if (z.dist < 6) g.shake = Math.max(g.shake, 0.6 - z.dist * 0.08); } }
      }
      for (const e of this.A.slice()) { e.t += dt; if (E[e.id].tick) E[e.id].tick(this, e, dt); if (e.t >= e.d) this.over(e); }
      if ((this.roll || this.fov) && !g.deathCam && !g.spec && !g.isOut()) { const c = g.camera; c.rotation.z += this.roll; if (this.fov) { c.fov += this.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); }
    }
    onNet(m) { const g = this.g; if (g.isHost) return; if (m.k === 'hex') g.hexes = m.h || []; else if (m.k === 'go') this.begin(m.i, m.s); else if (m.k === 'sky') this.sky(m.i); else if (m.k === 'bm') this.fuse(m.i); else if (m.k === 'sw' && m.i === g.myId) this.jump(m.x, m.z); }
  };

  // ---------- the band ----------
  Object.assign(SS.Audio, {
    chHonk(f = 1) { if (!this.ctx) return; for (const [t, k] of [[0, 1], [0.13, 0.8]]) { this.tone(311 * f * k, 0.12, 'sawtooth', 0.1, 285 * f * k, t); this.tone(392 * f * k, 0.12, 'square', 0.05, 350 * f * k, t); } },
    chBoing() { if (!this.ctx) return; const f = rand(120, 160); this.tone(f, 0.16, 'triangle', 0.2, f * 3.1); this.tone(f * 2.6, 0.2, 'sine', 0.12, f * 1.3, 0.09); },
    chSlide(up, d = 1, v = 1) { if (!this.ctx) return; this.tone(up ? 420 : 1700, d, 'sine', 0.11 * v, up ? 1500 : 260); this.tone(up ? 424 : 1712, d, 'triangle', 0.05 * v, up ? 1512 : 263); },
    chPop(pos) { if (!this.ctx) return; const o = this.bus(pos || 0, 0.2); this.sub(0, 520, 90, 0.08, 0.5, o, { drop: 0.05 }); this.burst(0, 0.05, 0.5, o, { type: 'highpass', f0: 1800, q: 0.6, atk: 0.0004 }); },
    chFuse(pos) { if (!this.ctx) return; const o = this.bus(pos, 0.2); this.burst(0, 1.8, 0.3, o, { type: 'bandpass', f0: 3600, f1: 7800, q: 1.4, atk: 0.05 }); for (let i = 0; i < 9; i++) this.clack(1.7 * Math.pow(i / 9, 0.7), 0.24, o, 2400 + i * 120); },
    chSizzle() { if (!this.ctx) return; this.burst(0, 0.5, 0.32, this.bus(0, 0.1), { type: 'highpass', f0: 3200, f1: 6500, q: 0.5, atk: 0.01 }); },
    chPhone() { if (!this.ctx) return; for (const t of [0, 0.75]) for (let i = 0; i < 8; i++) this.tone(i % 2 ? 1180 : 940, 0.05, 'triangle', 0.13, null, t + i * 0.055); },
    chTill() { if (!this.ctx) return; const o = this.bus(0, 0.3); this.clack(0, 0.6, o, 1500); this.clack(0.09, 0.5, o, 1100); this.clink(0.2, 0.55, o, 1960, 0.7, [1, 2.0, 3.01]); },
    chDisco(i) { // one eighth at a time: four on the floor, an open hat between, a bass that walks
      if (!this.ctx) return; const o = this.bus(0, 0.08), b = [55, 55, 65.4, 55, 73.4, 65.4, 49, 49][(i >> 2) % 8];
      if (i % 2) { this.sub(0, 150, 46, 0.2, 0.5, o, { drop: 0.06 }); if (i % 4 === 3) this.burst(0, 0.13, 0.26, o, { type: 'bandpass', f0: 1700, q: 0.7, atk: 0.001 }); } else this.burst(0, 0.09, 0.12, o, { type: 'highpass', f0: 7500, q: 0.5, atk: 0.001 });
      this.tone(i % 2 ? b : b * 2, 0.15, 'sawtooth', 0.12); if (i % 8 === 4 || i % 8 === 7) for (const k of [4, 4.76, 5.99]) this.tone(b * k, 0.12, 'square', 0.022);
    },
  });
})(window.SS);
