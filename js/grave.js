// DEAD HOURS — Be the Dead: one player is the horde.
// Whoever draws the short straw looks down on the map with the roofs off, spends blood on what crawls out of the ground and where,
// lays traps, and climbs into a body to finish it by hand. The others have to live until six in the morning.
//   SS.Grave.draw(net)     host: who is the dead this time, and who fills up the team (goes out with the 'start' message as the rules)
//   g.md (R.grave)         one per match on every machine; g.grave is true for whoever is the dead
// Alone, three others (class Mate) try to get through the night, and in a small room they fill the team up to three.
// The host decides everything: guests ask with { t: 'mx', k } and are told the same way.
(function (SS) {
  'use strict';
  if (!SS.ModeRun) return;
  const V3 = THREE.Vector3, PI = Math.PI, S = 2, rand = SS.rand, pick = SS.pick, UP = new V3(0, 1, 0);
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, r2 = (n) => Math.round(n * 100) / 100;
  const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const esc = (s) => String(s === undefined ? '' : s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

  const HOUR = 60, HOURS = 6, FULL = 100, CUT = 3.02;
  // what blood buys. at: from which hour on. n: how many get up
  const CARDS = [
    { id: 'walker',  name: 'Walkers',  n: 3, cost: 10, cd: 1.6 },
    { id: 'runner',  name: 'Runners',  n: 2, cost: 14, cd: 3 },
    { id: 'stalker', name: 'Stalker',  n: 1, cost: 11, cd: 3 },
    { id: 'spitter', name: 'Spitter',  n: 1, cost: 12, cd: 4 },
    { id: 'bomber',  name: 'Bomber',   n: 1, cost: 15, cd: 5 },
    { id: 'brute',   name: 'Brute',    n: 1, cost: 24, cd: 8 },
    { id: 'boss',    name: 'Boss',     n: 1, cost: 70, cd: 45, at: 1 },
    { id: 'jaws',    name: 'Jaws',     trap: true, cost: 12, cd: 4 },
    { id: 'gas',     name: 'Grave gas', trap: true, cost: 18, cd: 10 },
    { id: 'dark',    name: 'Lights out', trap: true, cost: 26, cd: 35, now: true },
  ];
  const BOSSES = ['butcher', 'bloater', 'screamer', 'abom', 'bride'];
  const SVG = {
    jaws: '<svg viewBox="0 0 64 64"><path d="M8 34c2-14 12-22 24-22s22 8 24 22l-7 3-3-9-5 8-4-10-5 9-5-9-4 10-5-8-3 9z"/><path d="M8 38c2 9 12 15 24 15s22-6 24-15l-7-1-3 7-5-6-4 8-5-8-5 8-4-8-5 6-3-7z" opacity=".72"/></svg>',
    gas: '<svg viewBox="0 0 64 64"><path d="M14 44c-7 0-9-10-2-12-1-9 10-13 15-6 5-9 20-6 19 4 9-1 11 13 2 14z"/><path d="M12 51h26M22 57h28M30 13c2-4 7-4 8-8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>',
    dark: '<svg viewBox="0 0 64 64"><path d="M32 7c12 0 20 8 20 19 0 9-6 13-8 20H20c-2-7-8-11-8-20C12 15 20 7 32 7z" opacity=".5"/><path d="M22 50h20v3H22zM25 56h14l-3 4h-8z"/><path d="M9 57 55 9" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>',
  };
  // how a body moves while you are in it, and what the right mouse button does
  const BODY = {
    walker: [3.3, 'Lunge'], runner: [5.2, 'Lunge'], stalker: [5.5, 'Pounce'], spitter: [3.5, 'Spit'], bomber: [4.6, 'Go off'], brute: [3.7, 'Lunge'], riot: [3.2, 'Lunge'],
    butcher: [3.5, 'Charge'], screamer: [4.4, 'Scream'], bloater: [2.9, 'Spit bile'], abom: [3.3, 'Leap'], bride: [3.9, 'Appear behind them'],
  };
  const PEOPLE = [['Marlow', 'hunter'], ['Dutch', 'biker'], ['Cole', 'mechanic'], ['Fenn', 'officer'], ['Ines', 'f'], ['Petra', 'f'], ['Yara', 'f'], ['Odile', 'f']];

  // how good the three others are, and how fast the blood comes back
  const TUNE = { aim: 0.575, react: 0.41, slow: 1.25, hurt: 0.95, regen: 9.5, wait: 5, blood: 1, hp: 112 };

  SS.Grave = {
    CARDS, BODY, TUNE,
    draw(net) {
      const ids = net ? Object.keys(net.players) : ['h']; let who = ids[0];
      if (net) { const T = net.graveT || (net.graveT = {}), low = Math.min(...ids.map((i) => T[i] || 0)); who = pick(ids.filter((i) => (T[i] || 0) === low)); T[who] = (T[who] || 0) + 1; } // everybody gets a turn
      const need = Math.max(0, 3 - (ids.length - 1)), girls = SS.OUTFITS.filter((o) => o.body === 'f' && o.price > 0 && o.price < 900 && !o.way && !o.prestige).map((o) => o.id), P = PEOPLE.slice().sort(() => Math.random() - 0.5);
      return { who, mates: P.slice(0, need).map(([n, o]) => ({ n, o: o === 'f' ? pick(girls) || 'survivor' : o })) };
    },
  };

  let ironM = null, boneM = null, ringT = null, gasT = null;
  const iron = () => ironM || (ironM = new THREE.MeshStandardMaterial({ color: 0x3a3230, roughness: 0.55, metalness: 0.75 }));
  const bone = () => boneM || (boneM = new THREE.MeshStandardMaterial({ color: 0xb8ab94, roughness: 0.6, metalness: 0.25 }));
  function jawModel() { // two half rings of teeth, standing open around a plate
    const g = new THREE.Group(), sides = [];
    const plate = new THREE.Mesh(SS.geo('gvPlate', () => new THREE.CylinderGeometry(0.13, 0.15, 0.03, 12)), iron()); plate.position.y = 0.03; g.add(plate);
    for (const s of [1, -1]) {
      const j = new THREE.Group(), arc = new THREE.Mesh(SS.geo('gvArc', () => new THREE.TorusGeometry(0.42, 0.026, 6, 18, PI)), iron()); j.add(arc);
      for (let i = 0; i < 7; i++) { const a = ((i + 0.5) / 7) * PI, t = new THREE.Mesh(SS.geo('gvTooth', () => new THREE.ConeGeometry(0.03, 0.15, 5)), bone()); t.position.set(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.05); t.rotation.x = PI / 2 - 0.35; j.add(t); }
      j.rotation.x = s > 0 ? PI / 2 - 0.22 : -PI / 2 + 0.22; if (s < 0) j.scale.z = -1; j.position.y = 0.05; g.add(j); sides.push(j);
    }
    const bar = new THREE.Mesh(SS.geo('gvBar', () => new THREE.BoxGeometry(1.02, 0.03, 0.06)), iron()); bar.position.y = 0.025; g.add(bar);
    g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.userData.sides = sides; g.userData.noFuse = true; g.visible = false; return g;
  }

  // ====================================================================================================================
  // One of the others: keeps to a place, keeps away from teeth, shoots what comes, gets you back on your feet
  // ====================================================================================================================
  const KIT = [['pistol', 0], ['smg', 0], ['shotgun', 1], ['rifle', 1], ['battle', 1], ['rifle', 2]];
  class Mate {
    constructor(md, id, i) {
      const g = md.g; this.md = md; this.g = g; this.id = id; this.i = i; this.max = this.hp = TUNE.hp; this.regenT = 9; this.down = false; this.dead = false; this.bleed = 0;
      this.pos = new V3(); this.v = { x: 0, z: 0 }; this.yaw = rand(0, 6.28); this.pitch = 0; this.dir = 0; this.thinkT = rand(0, 0.2); this.reT = 0; this.cd = 0; this.mag = 12; this.aimT = 0; this.knT = 0; this.revT = 0; this.root = 0; this.stam = 100; this.sprint = false; this.run = false;
      this.kit = 0; this.aim = TUNE.aim + i * 0.05; this.fear = rand(3.6, 5); this.off = { x: rand(-1.4, 1.4), z: rand(-1.4, 1.4) };
      const s = g.spawnPos('h'); for (let k = 0; k < 30; k++) { const a = i * 2.1 + k * 0.7, d = 0.9 + k * 0.05, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; if (g.canStand(x, z, 0.3)) { this.pos.set(x, 0, z); break; } if (k === 29) this.pos.copy(s); }
      const r = g.addRemote(id); r.pos.copy(this.pos); this.push();
    }
    get out() { return this.down || this.dead; }
    get gun() { return SS.WEAPONS[KIT[this.kit][0]]; }
    hurt(dmg, kx, kz) {
      if (this.out || this.g.over) return; this.hp -= dmg * TUNE.hurt * [0.6, 0.75, 0.88, 1, 1.05, 1.1][clamp(this.md.h, 0, 5)]; this.regenT = 0; if (kx || kz) { this.v.x += kx * 0.6; this.v.z += kz * 0.6; }
      const g = this.g; g.fx.bleed(new V3(this.pos.x, 1.3, this.pos.z), new V3(rand(-1, 1), 0.5, rand(-1, 1)), 10, 2);
      if (this.hp <= 0) { this.hp = 0; this.down = true; this.bleed = 26; this.revT = 0; this.md.fell(this.id); }
    }
    up(k = 0.5) { this.down = this.dead = false; this.hp = this.max * k; this.regenT = 0; }
    update(dt) {
      const g = this.g; if (this.dead) { this.push(); return; }
      if (this.down) { this.bleed -= dt; if (this.bleed <= 0) { this.down = false; this.dead = true; } this.push(); return; }
      this.regenT += dt; if (this.regenT > TUNE.wait) this.hp = Math.min(this.max, this.hp + TUNE.regen * dt); this.root = Math.max(0, this.root - dt); this.knT = Math.max(0, this.knT - dt); this.cd -= dt;
      if (this.reT > 0 && (this.reT -= dt) <= 0) this.mag = this.gun.mag;
      if ((this.thinkT -= dt) <= 0) { this.thinkT = 0.14; this.look(); this.where(); }
      // legs
      const w = this.want, sp = this.root > 0 ? 0 : w ? (this.run && this.stam > 0 ? 5.4 : 3.6) : 0; this.sprint = sp > 5; this.stam = clamp(this.stam + (this.sprint ? -17 : 13) * dt, -12, 100);
      const k = 1 - Math.exp(-9 * dt); this.v.x += ((w ? w.x * sp : 0) - this.v.x) * k; this.v.z += ((w ? w.z * sp : 0) - this.v.z) * k;
      const ox = this.pos.x, oz = this.pos.z; g.moveCircle(this.pos, this.v.x * dt, this.v.z * dt, 0.3); this.mv = Math.hypot(this.pos.x - ox, this.pos.z - oz) / Math.max(dt, 1e-4);
      if (g.links && this.F) { const i = Math.round(this.pos.z / S) * g.cols + Math.round(this.pos.x / S), L = g.links[i]; if (L !== undefined && this.F[L] >= 0 && (this.F[i] < 0 || this.F[L] < this.F[i])) { const a = g.arrive[L]; this.pos.set(a.x + rand(-0.2, 0.2), 0, a.z + rand(-0.2, 0.2)); } }
      // eyes and hands
      const z = this.tgt && this.tgt.state !== 'dead' ? this.tgt : null; let yaw = this.yaw, pit = 0;
      if (z) { const dx = z.pos.x - this.pos.x, dz = z.pos.z - this.pos.z; yaw = Math.atan2(-dx, -dz); pit = z.crawler || z.quad ? -0.24 : -0.03; } else if (this.mv > 0.6) yaw = Math.atan2(-this.v.x, -this.v.z);
      const da = angle(this.yaw, yaw), mx = 7.5 * dt; this.yaw += clamp(da * (1 - Math.exp(-11 * dt)), -mx, mx); this.pitch = lerp(this.pitch, pit, 1 - Math.exp(-8 * dt));
      if (z) this.shoot(z, Math.abs(da), dt); else this.aimT = 0; if (!z && this.mag < this.gun.mag * 0.5 && this.reT <= 0) this.reT = this.gun.reload;
      this.help(dt); const me = g.remotes[this.id]; if (me && me.kick > 0) me.kick = Math.max(0, me.kick - dt * 2); this.push();
    }
    look() { // who is closest and can be seen
      const g = this.g; let best = null, bd = 1e9; this.near = [];
      for (const z of g.zombies) {
        if (z.state === 'dead' || z.ally || z.hidden) continue; const d = Math.hypot(z.pos.x - this.pos.x, z.pos.z - this.pos.z); if (d > 20) continue;
        if (d < 9) this.near.push([z.pos.x, z.pos.z, z.boss ? d - 1.6 : d]); if (z.state === 'rise' && z.st < 0.8) continue;
        const s = d - (z === this.tgt ? 1.2 : 0) - (z.drv ? 1.5 : 0) + (z.boss ? 1.5 : 0); if (s < bd && g.clearLine(this.pos.x, this.pos.z, z.pos.x, z.pos.z)) { bd = s; best = z; }
      }
      if (best !== this.tgt) { this.tgt = best; this.aimT = 0; }
      for (const t of this.md.traps) if (t.on && t.k === 'gas' && Math.hypot(t.x - this.pos.x, t.z - this.pos.z) < 3.4) this.near.push([t.x, t.z, 1.4]); else if (t.on && t.k === 'jaws' && (t.id + this.i) % 5 < 2 && Math.hypot(t.x - this.pos.x, t.z - this.pos.z) < 2) this.near.push([t.x, t.z, 2.2]); // (two in five are seen in time)
    }
    where() { // away from teeth first, then to whoever is down, then to where the others are going
      const g = this.g, md = this.md, P = this.pos; this.run = false; this.want = null; this.going = null; let d1 = 99; for (const n of this.near) d1 = Math.min(d1, n[2]);
      const fallen = md.fallen(P), mine = fallen && md.nearestTo(fallen.pos) === this.id;
      if (d1 < (mine ? 2.3 : this.fear)) { // the direction with the most room
        let best = -1e9, bx = 0, bz = 0; const home = md.camp(this);
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * PI * 2, dx = Math.sin(a), dz = Math.cos(a); let far = 0; for (const st of [0.9, 1.8, 2.8]) { if (!g.canStand(P.x + dx * st, P.z + dz * st, 0.3)) break; far = st; } if (!far) continue;
          const x = P.x + dx * far, z = P.z + dz * far; let s = far * 0.9 + (this.ld !== undefined ? Math.cos(a - this.ld) * 0.5 : 0) - Math.hypot(x - home.x, z - home.z) * 0.1; for (const n of this.near) { const q = Math.hypot(x - n[0], z - n[1]); s += Math.min(q, 6) * 0.55 - (q < 1.5 ? 5 : 0); }
          if (s > best) { best = s; bx = dx; bz = dz; this.la = a; }
        }
        if (best > -1e9) { this.ld = this.la; this.want = { x: bx, z: bz }; this.run = d1 < 3; } return;
      }
      this.ld = undefined; let to = null, close = 1.1;
      if (mine) { to = fallen.pos; close = 1.15; this.going = fallen; this.run = true; } else if (md.crowd(this)) return; else { const c = md.camp(this), o = md.beside || this.off; to = { x: c.x + o.x, z: c.z + o.z }; if (md.beside && !this.far) { if (Math.hypot(to.x - P.x, to.z - P.z) < 3.4) return; this.far = true; } else if (Math.hypot(to.x - P.x, to.z - P.z) < 1) this.far = false; if (!g.canStand(to.x, to.z, 0.3)) to = c; close = 0.8; this.run = Math.hypot(to.x - P.x, to.z - P.z) > 9; }
      const dx = to.x - P.x, dz = to.z - P.z, d = Math.hypot(dx, dz); if (d < close) return;
      if (d < 7 && g.clearPath(P.x, P.z, to.x, to.z, 0.28)) { this.want = { x: dx / d, z: dz / d }; return; }
      if (!this.F || this.fx !== Math.round(to.x) || this.fz !== Math.round(to.z)) { this.fx = Math.round(to.x); this.fz = Math.round(to.z); this.F = SS.fieldTo(g, this.F, to.x, to.z); }
      const p = SS.along(g, this.F, P.x, P.z, 0.28); if (p) { const l = Math.hypot(p.x - P.x, p.z - P.z) || 1; this.want = { x: (p.x - P.x) / l, z: (p.z - P.z) / l }; }
    }
    shoot(z, off, dt) {
      const g = this.g, w = this.gun, d = Math.hypot(z.pos.x - this.pos.x, z.pos.z - this.pos.z); this.aimT += dt;
      if (d < 1.35 && this.knT <= 0) { this.knT = 0.95; const p = new V3(z.pos.x, 1.2, z.pos.z), dir = new V3(z.pos.x - this.pos.x, 0, z.pos.z - this.pos.z).normalize(); z.damage(70 + this.kit * 22, 'body', p, dir, d, this.id); if (!z.boss) z.kb.add(dir.multiplyScalar(4)); return; }
      if (this.reT > 0 || this.cd > 0 || off > 0.22 || d > Math.min(w.range, 19) || this.aimT < TUNE.react || this.knT > 0.5) return;
      if (this.mag <= 0) { this.reT = w.reload * 1.15; return; } this.mag--; this.cd = (60 / w.rpm) * (w.auto ? 1.35 : 1.7) * TUNE.slow * rand(0.9, 1.3);
      const head = Math.random() < 0.13, part = head ? 'head' : Math.random() < 0.8 ? 'body' : pick(['armL', 'armR', 'legL', 'legR']), at = new V3(); (head ? z.J.head : z.J.chest).getWorldPosition(at);
      const from = new V3(this.pos.x - Math.sin(this.yaw) * 0.55 + Math.cos(this.yaw) * 0.16, 1.34, this.pos.z - Math.cos(this.yaw) * 0.55 - Math.sin(this.yaw) * 0.16), dir = at.clone().sub(from).normalize(), hit = Math.random() < clamp(this.aim - Math.max(0, d - 4) * 0.028 - (this.mv > 2 ? 0.14 : 0), 0.12, 0.95);
      const end = hit ? at : at.clone().add(new V3(rand(-0.7, 0.7), rand(-0.4, 0.6), rand(-0.7, 0.7))).addScaledVector(dir, 3), m = { t: 'sh', by: this.id, m: [r2(from.x), r2(from.y), r2(from.z)], e: [[r2(end.x), r2(end.y), r2(end.z)]], s: w.sound }; g.remoteShot(m); if (g.net) g.net.send(m); const r = g.remotes[this.id]; if (r) r.kick = Math.min(0.35, (r.kick || 0) + w.recoil * 2);
      if (hit) z.damage(w.dmg * (w.pellets > 1 ? clamp(w.pellets * (1 - d / 16), 1.5, w.pellets) : 1) * SS.RARITY[KIT[this.kit][1]].mult * (head ? 2.5 : 1), part, at, dir, d, this.id);
    }
    help(dt) { // kneeling next to somebody who is down
      const f = this.going; if (!f || Math.hypot(f.pos.x - this.pos.x, f.pos.z - this.pos.z) > 1.5) { this.revT = 0; return; } this.revT += dt; if (this.revT > 3) { this.revT = 0; this.md.raise(f.id); }
    }
    push() { // what everybody else sees of it
      const w = KIT[this.kit], s = { x: r2(this.pos.x), z: r2(this.pos.z), y: r2(this.yaw), p: r2(this.pitch), mv: this.out ? 0 : r2(clamp((this.mv || 0) / 3.4, 0, 1)), sp: this.sprint ? 1 : 0, w: w[0], r: w[1], rl: this.reT > 0 ? 1 : 0, kn: this.knT > 0.7 ? 1 : 0, sw: 0, dn: this.down ? 1 : 0, dd: this.dead ? 1 : 0, h: Math.round((100 * this.hp) / this.max) };
      if (this.down) s.bl = r2(this.bleed); if (this.revT > 0) s.cr = 1; this.g.applyRemoteState(this.id, s);
    }
  }

  // ====================================================================================================================
  // The rules
  // ====================================================================================================================
  const R = SS.ModeRun.R;
  R.grave = class extends SS.ModeRun.Rule {
    constructor(g) {
      super(g); const ru = g.opts.rules || SS.Grave.draw(null); this.ru = ru; this.who = ru.who; this.label = 'A.M.'; this.T = 0; this.h = -1; this.dawnT = -1; this.syncT = 0;
      this.mine = g.grave = this.who === g.myId; this.names = {}; ru.mates.forEach((m, i) => { this.names['m' + i] = m; });
      this.blood = 35; this.cd = {}; this.traps = []; this.tid = 1; this.own = null; this.ownCd = 0; this.darkT = 0; this.rootT = 0; this.trickT = 9; this.autoT = 2; this.mates = []; this.st = { n: 0, dn: 0, dm: 0 }; this.bossI = (Math.random() * BOSSES.length) | 0; this.campT = 0;
      this.inp = { x: 0, y: 0, yaw: 0, a: 0, s: 0 }; this.stale = 0;
      this.jaws = Array.from({ length: 5 }, () => { const m = jawModel(); g.scene.add(m); return m; });
      if (this.mine) this.overhead();
    }
    get heads() { return Math.max(1, (this.g.net ? Object.keys(this.g.net.players).length - 1 : 0) + this.ru.mates.length); }
    get lord() { const p = this.g.net && this.g.net.players[this.who]; if (p) this.lordN = p.name; return this.mine ? 'You' : this.lordN || 'Somebody'; } // (still known after they have left)
    info(id) { const m = this.names[id]; return m ? { name: m.n, outfit: m.o, gear: 'none', back: 'none' } : null; }
    hide(id) { return id === this.who; }
    start() {
      const g = this.g, p = g.player; g.phaseT = 9;
      if (this.mine) { p.dead = true; p.deadT = 0; g.message('YOU ARE THE DEAD', this.ru.mates.length === 3 ? 'Three of them. Do not let them see the morning.' : 'Do not let the others see the morning.', true); this.hud(); }
      else g.message(`${String(this.lord).toUpperCase()} IS THE DEAD`, 'They see everything from above. Live until six.', true);
      if (g.isHost) this.ru.mates.forEach((m, i) => { this.mates.push(new Mate(this, 'm' + i, i)); });
      const c = g.spawnPos(g.myId); this.F = { x: c.x, z: c.z }; this.Ft = { x: c.x, z: c.z }; if (this.mine) this.next();
      if (this.mine && g.pets && g.pets.mine) { g.pets.mine.dispose(); delete g.pets.all.me; g.pets.mine = null; } // (nobody follows the dead around)
      if (this.mine) this.cam(0); // (the match may start paused, waiting for a click)
    }
    num() { return this.h < 0 ? '—' : this.dawnT >= 0 ? 6 : this.h === 0 ? 12 : this.h; }
    left() { return this.h < 0 ? `midnight in ${Math.ceil(this.g.phaseT)}` : this.dawnT >= 0 ? 'the sun is up' : `dawn in ${mmss(HOURS * HOUR - this.T)}`; }
    dial() { return this.h < 0 ? 0 : this.dawnT >= 0 ? 1 : (this.T % HOUR) / HOUR; }
    scale() { return 1 + Math.max(0, this.h) * 1.25; }
    where() { return this.dawnT >= 0 ? '6 A.M.' : this.h < 1 ? 'midnight' : this.h + ' A.M.'; }
    slow() { return this.rootT > 0 ? 0 : 1; }

    // ---------- the night (host) ----------
    waves(dt) {
      const g = this.g; if (this.h < 0) { g.phaseT -= dt; if (g.phaseT <= 0) { this.hour(0); this.send('h', { h: 0 }); } return true; }
      if (this.dawnT >= 0) { this.dawnT += dt; for (const z of g.zombies) if (z.state !== 'dead') { z.sunT = z.sunT === undefined ? rand(0.3, 3) : z.sunT - dt; if (z.sunT <= 0) z.damage(1e9, 'body', new V3(z.pos.x, 1.1, z.pos.z), UP, 1, 'expire', true); } if (this.dawnT > 4.6) { this.send('win'); this.saved(); } return true; }
      const h = Math.floor(this.T / HOUR); if (h > this.h) { if (h >= HOURS) { this.dawn(); this.send('dawn'); return true; } this.hour(h); this.send('h', { h }); }
      if ((this.syncT -= dt) <= 0) { this.syncT = 4; this.send('T', { v: Math.round(this.T * 10) / 10 }); }
      g.toSpawn = 0; const here = !g.net || this.mine || !!g.remotes[this.who];
      this.blood = Math.min(FULL, this.blood + dt * [2.9, 3.4, 3.9, 4.5, 5.2, 6][this.h] * TUNE.blood * (this.g.map.bare ? 1.2 : 1) * (0.58 + 0.14 * this.heads)); for (const k in this.cd) this.cd[k] -= dt; this.ownCd -= dt;
      if ((this.trickT -= dt) <= 0) { this.trickT = 7; if (this.alive() < 3) g.spawnZombie(this.h > 2 && Math.random() < 0.4 ? 'runner' : 'walker'); } // a few always come on their own
      if ((!here || this.auto) && (this.autoT -= dt) <= 0) { this.autoT = rand(1, 2.4); this.play(); } // the dead has left the room: the night goes on without them
      this.trapTick(dt); if (this.own) this.ownTick(dt); this.camps(dt);
      if (!g.net && this.mates.every((m) => m.out)) g.endMatch(); // (in a room js/game.js looks after that)
      return true;
    }
    alive() { let n = 0; for (const z of this.g.zombies) if (z.state !== 'dead') n++; return n; }
    hour(h) { // everyone
      const g = this.g, p = g.player; this.h = h; this.T = Math.max(this.T, h * HOUR); g.wave = 1 + h; g.phase = 'wave'; g.toSpawn = 0; SS.Audio.hourBell(h || 12);
      const n = CARDS.filter((c) => c.at === h)[0];
      if (h || !this.mine) g.message(h ? h + ' A.M.' : 'MIDNIGHT', this.mine ? (n ? 'You are strong enough now to raise something big.' : h === 5 ? 'The last hour. Give them everything.' : 'Your blood comes back faster.') : h ? (h === 5 ? 'One more hour.' : 'Still here. Keep it that way.') : 'They are getting up. Stay together.', true);
      else g.message('MIDNIGHT', `Pick something below and ${SS.Touch.enabled ? 'tap' : 'click'} where it should crawl out.`, true);
      if (!this.mine) { if (h) g.addPoints(250, 'ONE HOUR LESS'); if (h && (p.down || p.dead) && !g.over) { p.dead = false; p.down = true; g.revived(); } if (h && !g.isOut()) { const w = g.weapon; if (w && w.max) w.reserve = Math.min(w.max, w.reserve + Math.round(w.max * 0.35)); } }
      if (g.isHost) {
        for (const m of this.mates) { if (h && m.dead) m.up(0.6); m.kit = Math.min(KIT.length - 1, h); m.mag = m.gun.mag; m.reT = 0; }
        if (h && this.ru.mates.length === this.heads) { const c = this.center(), d = g.doors.filter((q) => !q.open).sort((a, b) => Math.hypot(a.c * S - c.x, a.r * S - c.z) - Math.hypot(b.c * S - c.x, b.r * S - c.z))[0]; if (d) { g.openDoor(d.i); if (g.net) g.net.send({ t: 'door', i: d.i }); } this.campT = 0; } // nobody there to pay for doors: they break one down every hour
      }
    }
    dawn() { if (this.dawnT >= 0) return; const g = this.g; this.dawnT = 0; this.T = HOURS * HOUR; this.letGo(); g.message('DAWN', this.mine ? 'It burns.' : 'They burn.', true); SS.Audio.hourBell(6); SS.Audio.sunrise(); for (const z of g.zombies) if (z.state !== 'dead') z.burnT = 9; }
    saved() { const g = this.g; if (g.over) return; this.lost = true; if (this.mine) g.endMatch(); else g.winMatch('YOU LIVED', `The sun is up. ${this.lord} goes back into the ground.`); }
    // js/game.js endMatch asks: whoever is the dead has won when nobody is left
    end() { const g = this.g; if (!this.mine || g.quit || g.hostLeft || this.lost || this.h < 0) return false; g.winMatch('NOBODY LEFT', this.h < 1 ? 'They did not even last an hour.' : `The last one fell at ${this.where().replace(/\.$/, '')}.`); return true; }
    endText() { return this.g.hostLeft ? ['HOST LEFT', 'The room was closed.'] : this.mine ? (this.g.quit ? ['YOU LET THEM GO', 'They will never know how close it was.'] : ['THEY GOT AWAY', 'The sun is up, and they are still breathing.']) : ['NOBODY LEFT', `${this.lord} got every one of you. It was ${this.where().replace(/\.$/, '')}.`]; }
    row() { return this.mine ? (this.g.won ? ['The last one fell at', this.h < 1 ? 'Midnight' : this.where()] : ['They were still alive at', this.h < 1 ? 'Midnight' : this.where()]) : ['The clock stopped at', this.g.won ? '6 A.M.' : this.h < 1 ? 'Midnight' : this.where()]; }
    rows() { return this.mine ? [['Let loose', this.st.n], ['Brought down', this.st.dn], ['Damage done', Math.round(this.st.dm)]] : null; }
    pay() { // coins for a night like this (the mode leaves nothing else in the save but how often you won)
      const g = this.g, s = SS.Save.data, B = s.mbest || (s.mbest = {}), b = B.grave || (B.grave = { n: 0, w: 0 }); if (g.won) b.w++; if (this.h + 1 > b.n) { b.n = this.h + 1; b.t = this.where(); }
      if (g.quit || this.h < 1 && !g.won) return 0; return this.mine ? (g.won ? 250 : 60) + Math.min(120, this.st.dn * 15) : (g.won ? 300 : this.h * 30) + Math.min(100, g.kills);
    }

    // ---------- the others (host) ----------
    team() { const g = this.g, L = []; if (!this.mine) L.push({ id: g.myId, pos: g.player.pos, dn: g.player.down, dd: g.player.dead }); for (const id in g.remotes) if (id !== this.who) { const r = g.remotes[id]; L.push({ id, pos: r.pos, dn: r.dn, dd: r.dd, name: r.name, hp: r.hp }); } return L; }
    center() { const L = this.team().filter((t) => !t.dn && !t.dd), T = L.length ? L : this.team(); let x = 0, z = 0; for (const t of T) { x += t.pos.x; z += t.pos.z; } const n = T.length || 1; return { x: x / n, z: z / n }; }
    fallen(P) { let b = null, bd = 26; for (const t of this.team()) if (t.dn) { const d = Math.hypot(t.pos.x - P.x, t.pos.z - P.z); if (d < bd) { bd = d; b = t; } } return b; }
    nearestTo(P) { let b = null, bd = 1e9; for (const m of this.mates) if (!m.out) { const d = Math.hypot(m.pos.x - P.x, m.pos.z - P.z); if (d < bd) { bd = d; b = m.id; } } return b; }
    raise(id) { const g = this.g, m = this.mates.find((q) => q.id === id); if (m) { if (m.down) m.up(); } else if (id === g.myId) g.revived(); else if (g.net) g.net.sendTo(id, { t: 'rev', id }); }
    bite(id, dmg, kx, kz) { // every bite goes through here (js/game.js hurtTarget): it feeds whoever is the dead
      if (this.own && this.ownHit) dmg *= 1.25; this.blood = Math.min(FULL, this.blood + Math.min(6, dmg * 0.13)); this.st.dm += dmg; const m = this.mates.find((q) => q.id === id); if (m) { m.hurt(dmg, kx, kz); return true; } return false;
    }
    fell() { this.st.dn++; this.blood = Math.min(FULL, this.blood + 12); } // somebody goes down: that is worth something
    crowd(m) { // too close to somebody real: make room, nobody wants a back in front of the gun
      for (const t of this.team()) { if (this.names[t.id] || t.dn || t.dd) continue; const dx = m.pos.x - t.pos.x, dz = m.pos.z - t.pos.z, d = Math.hypot(dx, dz); if (d < 1.9) { const yaw = t.id === this.g.myId ? this.g.player.yaw : this.g.remotes[t.id].yaw || 0, rx = Math.cos(yaw), rz = -Math.sin(yaw), s = dx * rx + dz * rz >= 0 ? 1 : -1; m.want = { x: rx * s, z: rz * s }; return true; } } return false;
    }
    camp(m) { // with people in the team the others stay close to one of them, a few steps to the side
      this.beside = null; const H = this.team().filter((t) => !this.names[t.id] && !t.dd); if (H.length) { let b = H[0], bd = 1e9; for (const t of H) { const d = Math.hypot(t.pos.x - m.pos.x, t.pos.z - m.pos.z); if (d < bd) { bd = d; b = t; } } if ((m.sideT = (m.sideT || 0) - 0.14) <= 0) { m.sideT = 4; const yaw = b.id === this.g.myId ? this.g.player.yaw : this.g.remotes[b.id].yaw || 0, a = yaw + (m.i % 2 ? 1 : -1) * (1.7 + (m.i >> 1) * 0.6), r = 2.7; m.side = { x: -Math.sin(a) * r, z: -Math.cos(a) * r }; } this.beside = m.side; return b.pos; } return this.spot || this.center();
    }
    camps(dt) { // a place to hold, and after a while another one
      if (this.ru.mates.length !== this.heads || (this.campT -= dt) > 0) return; this.campT = rand(17, 28); const g = this.g, c = this.center(), F = SS.fieldTo(g, null, c.x, c.z); let best = null, bs = -1;
      for (let k = 0; k < 70; k++) { const f = pick(g.floors), v = F[f.r * g.cols + f.c]; if (v < 5 || v > 17 || !g.canStand(f.c * S, f.r * S, 0.5)) continue; let s = 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (g.nav(f.c + x, f.r + y)) s++; for (const z of g.zombies) if (z.state !== 'dead' && Math.hypot(z.pos.x - f.c * S, z.pos.z - f.r * S) < 7) s -= 5; if (s > bs) { bs = s; best = f; } }
      if (best) this.spot = { x: best.c * S, z: best.r * S };
    }

    // ---------- spending (host) ----------
    why(c, x, z) { // null: fine. Otherwise the reason (asked on both sides: the pointer shows it before you click)
      const g = this.g; if (c.at && this.h < c.at) return `not before ${c.at} A.M.`; if (this.blood < c.cost) return 'not enough blood'; if (this.cd[c.id] > 0) return `ready in ${Math.ceil(this.cd[c.id])}`; if (c.now) return null;
      const tc = Math.round(x / S), tr = Math.round(z / S); if (!g.nav(tc, tr) || !g.canStand(x, z, 0.25)) return 'nothing can get out here'; if (!g.flow || g.flow[tr * g.cols + tc] < 0) return 'it could not reach them from here';
      let d = 1e9; for (const t of this.team()) if (!t.dn && !t.dd) d = Math.min(d, Math.hypot(t.pos.x - x, t.pos.z - z)); if (d < (c.trap ? 2.4 : c.id === 'boss' ? 8 : 6)) return 'too close to them';
      if (c.id === 'jaws' && this.traps.filter((t) => t.k === 'jaws' && t.on).length >= 5) return 'five is all there are'; if (!c.trap && this.alive() + c.n > Math.round(24 * SS.qual().crowd)) return 'there are enough of them up'; if (c.id === 'boss' && g.zombies.some((q) => q.boss && q.state !== 'dead')) return 'one of those at a time'; return null;
    }
    put(id, x, z) { // host
      const g = this.g, c = CARDS.find((q) => q.id === id); if (!c || this.h < 0 || this.dawnT >= 0 || g.over || !isFinite(x) || !isFinite(z) || this.why(c, x, z)) return false; this.blood -= c.cost; this.cd[c.id] = c.cd; this.st.n += c.n || 1;
      if (c.id === 'jaws' || c.id === 'gas') { const m = { id: this.tid++, y: c.id, x: r2(x), z: r2(z) }; this.trap(m); this.send('trap', m); } else if (c.id === 'dark') { this.dark(7.5); this.send('dark', { d: 7.5 }); }
      else for (let i = 0; i < c.n; i++) { let px = x, pz = z; if (i) for (let k = 0; k < 10; k++) { const a = rand(0, 6.28), d = rand(0.7, 1.4); if (g.canStand(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.3)) { px = x + Math.cos(a) * d; pz = z + Math.sin(a) * d; break; } } g.spawnZombie(c.id === 'boss' ? BOSSES[this.bossI++ % BOSSES.length] : c.id, new V3(px, 0, pz)); }
      this.syncB = 0; return true;
    }
    play() { // nobody at the table: the night plays its own cards
      const g = this.g, L = this.team().filter((t) => !t.dn && !t.dd); if (!L.length) return; const C = CARDS.filter((c) => this.blood >= c.cost && !(this.cd[c.id] > 0) && !(c.at > this.h)); if (!C.length) return; if (this.blood < 66 && this.h > 1 && Math.random() < 0.3) return;
      const c = pick(C); for (let k = 0; k < 24; k++) { const t = pick(L), a = rand(0, 6.28), d = c.trap ? rand(2.6, 5) : rand(6.2, 12); if (this.put(c.id, t.pos.x + Math.cos(a) * d, t.pos.z + Math.sin(a) * d)) return; }
    }

    // ---------- traps ----------
    trap(m) { // everyone
      const g = this.g, t = { id: m.id, k: m.y, x: m.x, z: m.z, on: true, t: 0, tick: 0 }; this.traps.push(t);
      if (t.k === 'jaws') { t.m = this.jaws.find((q) => !q.visible) || this.jaws[0]; t.m.visible = true; t.m.position.set(t.x, 0, t.z); t.m.rotation.y = rand(0, 3.1); this.jaw(t.m, 0); SS.Audio.boneCrack(0.25, g.sp({ pos: t })); }
      else { t.life = 11; const a = new V3(t.x, 0.1, t.z); g.fx.gasCloud(a, 40); SS.Audio.vanish(0.5, g.sp({ pos: t })); if (!gasT) gasT = SS.tex(128, 128, (x, s) => { const q = x.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2); q.addColorStop(0, 'rgba(190,205,120,.75)'); q.addColorStop(0.7, 'rgba(120,140,70,.4)'); q.addColorStop(1, 'rgba(90,110,50,0)'); x.fillStyle = q; x.fillRect(0, 0, s, s); }); t.m = new THREE.Mesh(SS.geo('gvGas', () => new THREE.PlaneGeometry(5.2, 5.2).rotateX(-PI / 2)), new THREE.MeshBasicMaterial({ map: gasT, transparent: true, depthWrite: false, opacity: 0 })); t.m.position.set(t.x, 0.05, t.z); t.m.renderOrder = 2; g.scene.add(t.m); }
    }
    jaw(m, k) { const [a, b] = m.userData.sides, q = PI / 2 - 0.22; a.rotation.x = q * (1 - k) + 0.06 * k; b.rotation.x = -q * (1 - k) - 0.06 * k; }
    trapTick(dt) { // host: who is standing in it
      const g = this.g; for (const t of this.traps) {
        if (!t.on) continue; const T = g.targets();
        if (t.k === 'jaws') { if (t.t < 1) continue; const v = T.find((q) => Math.hypot(q.pos.x - t.x, q.pos.z - t.z) < 0.5 && !(q.id === g.myId && g.player.jy > 0.25)); if (v) { this.snap(t.id, v.id); this.send('tx', { id: t.id, w: v.id }); g.hurtTarget(v.id, 26); const m = this.mates.find((q) => q.id === v.id); if (m) m.root = 2.4; } }
        else if ((t.tick -= dt) <= 0) { t.tick = 0.45; for (const q of T) if (Math.hypot(q.pos.x - t.x, q.pos.z - t.z) < 2.4) g.hurtTarget(q.id, 5); }
      }
    }
    snap(id, who) { const g = this.g, t = this.traps.find((q) => q.id === id); if (!t || !t.on) return; t.on = false; t.st = 0; SS.Audio.boneCrack(0.9, g.sp({ pos: t })); SS.Audio.slam && SS.Audio.slam(0.5, g.sp({ pos: t })); g.fx.bleed(new V3(t.x, 0.3, t.z), UP, 26, 3); if (who === g.myId && !this.mine) { this.rootT = 2.4; if (g.endSlide) g.endSlide(); g.shake = Math.max(g.shake, 0.8); g.message('JAWS', 'It has your leg.', true); } }
    dark(d) { const g = this.g; this.darkT = d; for (const L of g.lamps) L.off = Math.max(L.off || 0, d * rand(0.85, 1.1)); SS.Audio.vanish(0.8, 0); SS.Audio.whisper(0.5, 0); if (!this.mine) g.message('LIGHTS OUT', '', true); }

    // ---------- in a body (host) ----------
    seize(id, by) {
      const g = this.g, z = g.zmap[id]; if (this.own || this.ownCd > 0 || !z || z.state === 'dead' || z.state === 'rise' || z.hidden || z.ally || !BODY[z.type]) return; z.drv = true; if (!z.boss && !z.fed) { z.fed = true; z.maxHp *= 4.5; z.hp = z.maxHp; } z.crawler || (z.stag = 0); z.set('chase');
      this.own = { z, id, t: z.boss ? 13 : 16, spT: 0, atT: 0 }; this.own.max = this.own.t; this.inp = { x: 0, y: 0, yaw: z.face + PI, a: 0, s: 0 }; this.stale = 0; const m = { id, d: this.own.t }; this.taken(m); this.send('own', m); void by;
    }
    ownTick(dt) { const o = this.own; o.t -= dt; o.spT -= dt; o.atT -= dt; this.stale += dt; if (this.stale > 1.5) { this.inp.x = this.inp.y = 0; } if (o.z.state === 'dead' || o.t <= 0 || !this.g.zmap[o.id]) this.free(o.z.state === 'dead'); }
    free(died) { const o = this.own; if (!o) return; o.z.drv = false; if (o.z.state !== 'dead' && o.z.state !== 'rise') o.z.set('chase'); this.own = null; this.ownCd = died ? 9 : 6; const m = { id: 0, x: died ? 1 : 0, c: this.ownCd }; this.taken(m); this.send('own', m); }
    letGo() { if (this.own && this.g.isHost) this.free(false); }
    drive(z, dt) { // instead of thinking (js/game.js Zombie.think)
      const o = this.own, I = this.inp, g = this.g; if (!o || o.z !== z) { z.drv = false; return false; }
      const free = z.state === 'chase' || z.state === 'lunge' || z.state === 'stare' || z.state === 'getup'; if (!free && z.state !== 'attack') return z.state === 'dead'; // (a charge, a leap, a scream: they run their course)
      const face = I.yaw + PI, l = Math.min(1, Math.hypot(I.x, I.y)); z.face += angle(z.face, face) * (1 - Math.exp(-13 * dt));
      const sp = BODY[z.type][0] * (z.crawler ? 0.5 : 1) * (z.enrageApplied ? 1.15 : 1) * (z.state === 'attack' ? 0.6 : 1) * (z.slowT > 0 ? 0.6 : 1) * (g.frozen > 0 ? 0.5 : 1) * (I.y < -0.1 ? 0.7 : 1);
      if (l > 0.05) { const sy = Math.sin(I.yaw), cy = Math.cos(I.yaw); g.moveCircle(z.pos, (-sy * I.y + cy * I.x) * sp * dt, (-cy * I.y - sy * I.x) * sp * dt, z.rad || 0.25); z.anim += dt * sp * l * (z.runGait ? 2 : 3.2); }
      if (g.links) { const i = Math.round(z.pos.z / S) * g.cols + Math.round(z.pos.x / S), L = g.links[i]; if (L !== undefined) { const a = g.arrive[L]; z.pos.x = a.x; z.pos.z = a.z; z.face = a.yaw; } }
      if (z.state === 'attack') {
        if (!z.attackHit && z.st > 0.26) { z.attackHit = true; for (const t of g.targets()) { const dx = t.pos.x - z.pos.x, dz = t.pos.z - z.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 1.55 + 0.45 * z.scale && (dx * Math.sin(z.face) + dz * Math.cos(z.face)) / d > 0.25) { this.ownHit = true; g.hurtTarget(t.id, z.dmg * (z.type === 'bomber' ? 1 : 1.2) || 14, (dx / d) * (z.boss ? 5 : 1.5), (dz / d) * (z.boss ? 5 : 1.5)); this.ownHit = false; } } }
        if (z.st > 0.6 || (I.s && z.attackHit && o.spT <= 0)) z.set('chase'); return true;
      }
      if (I.s) { I.s = 0; if (o.spT <= 0) { this.special(z, o); return true; } }
      if (I.a && o.atT <= 0) { o.atT = 0.78; z.set('attack'); z.attackHit = false; SS.Audio.screech(0.3, g.sp(z)); } return true;
    }
    special(z, o) {
      const g = this.g, fx = Math.sin(z.face), fz = Math.cos(z.face), k = z.type; let cd = 3;
      if (k === 'butcher') { z.chargeDir.set(fx, 0, fz); z.set('charge'); g.zfx(z, 'charge'); cd = 4.5; }
      else if (k === 'screamer') { g.bossScream(z); cd = 7; }
      else if (k === 'bloater' || k === 'spitter') { z.spat = false; z.set('spit'); cd = 2.6; }
      else if (k === 'abom') { let d = 7; while (d > 1.5 && !(g.canStand(z.pos.x + fx * d, z.pos.z + fz * d, 0.4) && g.clearLine(z.pos.x, z.pos.z, z.pos.x + fx * d, z.pos.z + fz * d))) d -= 0.5; z.leapFrom = z.pos.clone(); z.leapTo = new V3(z.pos.x + fx * d, 0, z.pos.z + fz * d); z.set('leap'); g.zfx(z, 'leap'); cd = 4.5; }
      else if (k === 'bride') { z.set('blink'); g.zfx(z, 'vanish'); cd = 5; }
      else if (k === 'bomber') { const c = new V3(); z.J.chest.getWorldPosition(c); z.damage(z.hp + 99999, 'body', c, UP, 1, 'self'); }
      else { z.chargeDir.set(fx, 0, fz); z.set('pounce'); SS.Audio.screech(0.4, g.sp(z)); cd = 2.6; }
      o.spT = cd; o.spM = cd; this.syncB = 0;
    }
    taken(m) { // everyone: somebody is in there now
      const g = this.g, z = m.id ? g.zmap[m.id] : null;
      if (z) { if (!this.halo) { this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: SS.DECAL_TEX && SS.DECAL_TEX.flash, color: 0xff1a10, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 })); this.halo.scale.setScalar(0.7); } z.J.head.add(this.halo); this.haloOn = z; SS.Audio.bossRoar(0.5, g.sp(z)); if (!this.mine && z.dist < 26) g.toast('Something is looking back at you'); }
      else if (this.haloOn) { this.halo.parent && this.halo.parent.remove(this.halo); this.haloOn = null; }
      if (this.mine) { if (z) this.into(z, m.d); else this.outOf(m.x, m.c); }
    }

    onNet(m, from) {
      const g = this.g;
      if (g.isHost) { // a guest who is the dead asks
        if (from !== this.who) return; if (m.k === 'put') this.put(m.c, +m.x, +m.z); else if (m.k === 'take') this.seize(m.id, from); else if (m.k === 'off') this.letGo();
        else if (m.k === 'drv') { this.stale = 0; const I = this.inp; I.x = clamp(+m.x || 0, -1, 1); I.y = clamp(+m.y || 0, -1, 1); I.yaw = +m.w || 0; if (m.a) I.a = 1; else I.a = 0; if (m.s) I.s = 1; } return;
      }
      if (m.k === 'h') this.hour(m.h); else if (m.k === 'T') this.T = m.v; else if (m.k === 'dawn') this.dawn(); else if (m.k === 'win') this.saved(); else if (m.k === 'trap') this.trap(m); else if (m.k === 'tx') this.snap(m.id, m.w); else if (m.k === 'dark') this.dark(m.d);
      else if (m.k === 'own') { if (!m.id) this.ownCd = m.c; this.taken(m); } else if (m.k === 'b') { this.blood = m.v; this.cd = m.c; this.st = m.s; if (this.in && m.o) { this.in.spT = m.o[0]; this.in.spM = m.o[1]; } }
    }

    // ---------- every frame, everyone ----------
    update(dt) {
      const g = this.g; if (this.h >= 0 && this.dawnT < 0 && !g.over) this.T += dt; if (!g.isHost && this.dawnT >= 0) this.dawnT += dt; this.rootT = Math.max(0, this.rootT - dt);
      if (g.isHost && !g.over) { for (const m of this.mates) m.update(dt); for (const t of this.team()) if (!this.names[t.id]) { const D = this.dnW || (this.dnW = {}); if (t.dn && !D[t.id]) this.fell(); D[t.id] = t.dn; } }
      for (let i = this.traps.length - 1; i >= 0; i--) {
        const t = this.traps[i]; t.t += dt;
        if (t.k === 'jaws') { if (!t.on) { t.st += dt; this.jaw(t.m, Math.min(1, t.st / 0.07)); if (t.st > 5) { t.m.visible = false; this.traps.splice(i, 1); } } else { this.jaw(t.m, 0); t.m.position.y = -0.2 * (1 - Math.min(1, t.t / 0.8)); } }
        else { const k = Math.min(1, t.t / 1.2, (t.life - t.t) / 1.5); t.m.material.opacity = Math.max(0, k) * 0.8; t.m.rotation.y += dt * 0.15; t.puff = (t.puff || 0) - dt; if (t.puff <= 0 && k > 0.3) { t.puff = 0.16; const a = rand(0, 6.28), d = rand(0, 2); g.fx.gasPuff(new V3(t.x + Math.cos(a) * d, 0, t.z + Math.sin(a) * d), 1); } if (t.t > t.life) { g.scene.remove(t.m); t.m.material.dispose(); this.traps.splice(i, 1); } }
      }
      if (this.haloOn) { const k = 0.6 + Math.sin(g.clock * 9) * 0.12; this.halo.scale.setScalar(k); if (this.haloOn.state === 'dead') { this.halo.parent && this.halo.parent.remove(this.halo); this.haloOn = null; } }
      const w = g.remotes[this.who]; if (w) { w.root.visible = false; w.ring.visible = false; }
      if (this.darkT > 0) { this.darkT -= dt; if (!this.mine) { g.flashlight.color.setHex(this.darkT > 0.5 || Math.random() < 0.5 ? 0 : 0xfff0d8); g.hemi.intensity *= 0.4; if (this.darkT <= 0) g.applyFlash(); } }
      if (this.dawnT >= 0) { this.dk = Math.min(1, (this.dk || 0) + dt / 4); g.hemi.intensity *= 1 + this.dk * 1.6; }
      if (this.mine) this.reign(dt);
    }

    // ====================================================================================================================
    // Only on the machine of whoever is the dead: the view from above, the hand of cards, the ride in a body
    // ====================================================================================================================
    overhead() { // the roofs come off: everything above the walls is cut away while you look down
      const g = this.g; this.cut = new THREE.Plane(new V3(0, -1, 0), CUT); g.renderer.clippingPlanes = [this.cut]; g.renderer.render(new THREE.Scene(), g.camera); // (once, so the shaders are built with the cut in them)
      this.H = this.Ht = 17; this.sel = 0; this.cx = innerWidth / 2; this.cy = innerHeight / 2; this.bl = 1; this.yaw = 0; this.pit = -0.12; this.marks = {}; this.flT = 0; this.sendT = 0; this.syncB = 0; document.body.classList.add('gv');
      if (!ringT) ringT = SS.tex(256, 256, (x, s) => { x.translate(s / 2, s / 2); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, s * 0.45, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(0, 0, s * 0.38, 0, 7); x.stroke(); for (let i = 0; i < 24; i++) { x.save(); x.rotate((i / 24) * PI * 2); x.fillStyle = '#fff'; x.fillRect(-1.5, -s * 0.45, 3, i % 6 ? s * 0.035 : s * 0.12); x.restore(); } });
      this.ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: ringT, transparent: true, depthWrite: false, depthTest: false, color: 0xe6dccb })); this.ring.renderOrder = 6; this.ring.position.y = 0.06; g.scene.add(this.ring);
    }
    hud() {
      const e = this.el('gv', `<div id="gvLb"></div><div id="gvBar"><div class="gv-b"><b>35</b><span>blood</span><i><s></s></i></div><div class="gv-c">${CARDS.map((c, i) => `<button data-c="${i}" class="${c.trap ? 'tr' : ''}"><kbd>${(i + 1) % 10}</kbd><span class="gv-p">${SVG[c.id] || `<img alt="" data-d="${c.id}">`}</span><b>${c.name}</b><small>${c.cost}</small><u></u></button>`).join('')}</div></div>
        <div id="gvTip"></div><div id="gvCur"><i></i><span></span></div>
        <div id="gvOwn"><b></b><i class="t"><s></s></i><i class="h"><s></s></i><span></span></div><button id="gvOut">Let go</button>`);
      this.ui = { root: e, b: e.querySelector('.gv-b b'), bw: e.querySelector('.gv-b s'), cards: [...e.querySelectorAll('[data-c]')], tip: e.querySelector('#gvTip'), cur: e.querySelector('#gvCur'), curT: e.querySelector('#gvCur span'), own: e.querySelector('#gvOwn'), lb: e.querySelector('#gvLb'), bar: e.querySelector('#gvBar'), out: e.querySelector('#gvOut') };
      e.querySelectorAll('[data-d]').forEach((im) => { const id = im.dataset.d === 'boss' ? BOSSES[this.bossI % BOSSES.length] : im.dataset.d; if (SS.Pics) SS.Pics.get('dead', id, (u) => { im.src = u; im.classList.add('on'); }, true); });
      this.ui.cards.forEach((b, i) => b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); this.choose(i); })); this.ui.out.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); this.leave(); }); this.pad();
      this.tip(); $('hud').classList.add('gvh');
    }
    get keys() { return [['WASD', 'Look around, walk in a body'], ['Space', 'Find the next survivor'], ['1', 'to', '0', 'Pick a card'], ['Wheel', 'Closer, further'], ['LMB', 'Raise it there, strike in a body'], ['RMB', 'Climb into a body, its special move'], ['E', 'Let go of the body'], ['Shift', 'Look around faster'], ['Enter', 'Chat (online)'], ['Esc', 'Pause']].map((k) => `<span>${k.length > 2 ? `<kbd>${k[0]}</kbd>${k[1]} <kbd>${k[2]}</kbd>${k[3]}` : `<kbd>${k[0]}</kbd>${k[1]}`}</span>`).join(''); }
    tip() { const t = SS.Touch.enabled; this.ui.tip.innerHTML = this.in ? '' : t ? 'Pick something, then tap where it should crawl out. Tap one of the dead to climb into it.' : [['Click', 'raise it there'], ['Right click', 'climb into a body'], ['W A S D', 'look around'], ['Wheel', 'closer, further'], ['Space', 'find the next one']].map(([a, b]) => `<span><b>${a}</b>${b}</span>`).join(''); }
    pad() { // fingers: drag to move, pinch to come closer, tap to act
      const el = document.createElement('div'); el.id = 'gvPad'; this.ui.root.prepend(el); const P = {}; let moved = 0, pin = 0;
      const pt = (e) => { for (const t of e.changedTouches) P[t.identifier] = { x: t.clientX, y: t.clientY }; };
      el.addEventListener('touchstart', (e) => { e.preventDefault(); if (this.g.paused) return; SS.Audio.init(); if (!Object.keys(P).length) moved = 0; pt(e); const k = Object.values(P); pin = k.length > 1 ? Math.hypot(k[0].x - k[1].x, k[0].y - k[1].y) : 0; }, { passive: false });
      el.addEventListener('touchmove', (e) => { e.preventDefault(); const n = Object.keys(P).length; for (const t of e.changedTouches) { const o = P[t.identifier]; if (!o) continue; if (n === 1) { const dx = t.clientX - o.x, dy = t.clientY - o.y, s = this.perPx(); moved += Math.abs(dx) + Math.abs(dy); this.pan(-dx * s, -dy * s); } o.x = t.clientX; o.y = t.clientY; } if (n > 1) { moved = 99; const k = Object.values(P), d = Math.hypot(k[0].x - k[1].x, k[0].y - k[1].y); if (pin > 0 && d > 0) this.Ht = clamp(this.Ht * (pin / d), 8, 25); pin = d; } }, { passive: false });
      const end = (e) => { e.preventDefault(); for (const t of e.changedTouches) { const o = P[t.identifier]; delete P[t.identifier]; if (o && moved < 12 && !Object.keys(P).length && e.type === 'touchend') { this.cx = t.clientX; this.cy = t.clientY; this.point(); this.act(this.hov && Math.hypot(this.hov.pos.x - this.gx, this.hov.pos.z - this.gz) < 1.3 ? 2 : 0); } } }; el.addEventListener('touchend', end, { passive: false }); el.addEventListener('touchcancel', end, { passive: false });
    }
    perPx() { return (2 * this.H * Math.tan((50 * PI) / 360) * 1.08) / innerHeight; }
    pan(x, z) { const g = this.g; if (g.map.bare) { const c = this.center(), X = this.Ft.x + x - c.x, Z = this.Ft.z + z - c.z, k = Math.min(1, 46 / (Math.hypot(X, Z) || 1)); this.Ft.x = c.x + X * k; this.Ft.z = c.z + Z * k; this.follow = null; return; } /* (no edges: stay near them) */ this.Ft.x = clamp(this.Ft.x + x, 0, (g.cols - 1) * S); this.Ft.z = clamp(this.Ft.z + z, 0, (g.rows - 1) * S); this.follow = null; }
    choose(i) { if (this.in) return; this.sel = i; SS.Audio.uiClick(); if (CARDS[i].now && SS.Touch.enabled) this.act(0); }
    // from js/main.js: the mouse, the keys, the wheel (true: it was ours)
    look(dx, dy) { if (!this.mine) return false; const s = SS.settings(); if (this.in) { const k = 0.0021 * s.mouseSens; this.yaw -= dx * k; this.pit = clamp(this.pit - dy * k * (s.invertY ? -1 : 1), -0.75, 0.5); } else { this.cx = clamp(this.cx + dx, 0, innerWidth - 1); this.cy = clamp(this.cy + dy, 0, innerHeight - 1); } return true; }
    fire(on) { if (!this.mine) return false; if (this.in) this.hit = on; else if (on) { const el = document.elementFromPoint(this.cx, this.cy), c = !SS.Touch.enabled && this.overBar() !== null ? this.overBar() : null; void el; if (c !== null) this.choose(c); else this.act(0); } return true; }
    alt() { if (this.in) this.spec = 1; else this.act(2); } // the right button (a finger on AIM comes in through adsHeld)
    overBar() { for (let i = 0; i < this.ui.cards.length; i++) { const r = this.ui.cards[i].getBoundingClientRect(); if (this.cx >= r.left && this.cx <= r.right && this.cy >= r.top && this.cy <= r.bottom) return i; } return null; }
    key(code) {
      if (!this.mine) return false; const d = /^Digit(\d)$/.exec(code); if (d) { this.choose((+d[1] + 9) % 10); return true; }
      if (code === 'Space') { if (this.in) this.spec = 1; else this.next(); } else if (code === 'KeyE' || code === 'KeyF') { if (this.in) this.leave(); else this.act(2); } else if (code === 'KeyQ' && this.in) this.leave(); return true; // (nothing of what a survivor does with the keyboard)
    }
    wheel(dy) { if (!this.mine) return false; if (!this.in) this.Ht = clamp(this.Ht * (dy > 0 ? 1.12 : 0.89), 8, 25); return true; }
    next() { const L = this.team().filter((t) => !t.dd); if (!L.length) return; this.ni = ((this.ni === undefined ? -1 : this.ni) + 1) % L.length; const t = L[this.ni]; this.Ft.x = t.pos.x; this.Ft.z = t.pos.z; this.follow = t.id; if (Math.hypot(this.F.x - t.pos.x, this.F.z - t.pos.z) > 24) { this.F.x = t.pos.x; this.F.z = t.pos.z; this.blink(); } }
    blink() { const b = this.ui.root; b.classList.remove('gv-bk'); void b.offsetWidth; b.classList.add('gv-bk'); if (this.g.onViewChange) this.g.onViewChange(); }
    act(btn) {
      const g = this.g; if (g.over || this.in || this.h < 0 || this.dawnT >= 0) { if (this.h < 0) SS.Audio.deny(); return; }
      if (btn === 2) { const z = this.hov; if (!z || this.ownCd > 0) { SS.Audio.deny(); this.say(this.ownCd > 0 ? `you are still dizzy: ${Math.ceil(this.ownCd)}` : 'point at one of the dead'); return; } if (g.isHost) this.seize(z.id, g.myId); else g.net.send({ t: 'mx', k: 'take', id: z.id }); return; }
      const c = CARDS[this.sel], w = this.why(c, this.gx, this.gz); if (w) { SS.Audio.deny(); this.say(w); return; } SS.Audio.whisper(0.5, 0); this.pop = 1;
      if (g.isHost) this.put(c.id, this.gx, this.gz); else { this.blood -= c.cost; this.cd[c.id] = c.cd; g.net.send({ t: 'mx', k: 'put', c: c.id, x: r2(this.gx), z: r2(this.gz) }); }
    }
    say(t) { this.sayT = 1.4; this.sayS = t; }
    leave() { const g = this.g; if (!this.in) return; if (g.isHost) this.letGo(); else g.net.send({ t: 'mx', k: 'off' }); }
    into(z, d) { const g = this.g; this.in = { z, t: d, max: d, spT: 0, spM: 1 }; this.yaw = z.face + PI; this.pit = -0.12; this.hit = false; this.spec = 0; g.firing = false; g.adsHeld = false; this.from = [g.camera.position.clone(), g.camera.quaternion.clone()]; this.bl = 0; document.body.classList.add('gv-in'); this.tip(); this.blink(); const B = BODY[z.type]; this.ui.own.querySelector('b').textContent = z.t.name || { walker: 'Walker', runner: 'Runner', brute: 'Brute' }[z.type] || 'The dead'; this.ui.own.querySelector('span').innerHTML = SS.Touch.enabled ? `AIM: ${B[1]}` : `<kbd>LMB</kbd>Strike<kbd>RMB</kbd>${B[1]}<kbd>E</kbd>Let go`; }
    outOf(died, cd) { const g = this.g, o = this.in; if (!o) return; this.F.x = this.Ft.x = o.z.pos.x; this.F.z = this.Ft.z = o.z.pos.z; this.in = null; this.ownCd = cd || 6; this.from = [g.camera.position.clone(), g.camera.quaternion.clone()]; this.bl = 0; document.body.classList.remove('gv-in'); this.tip(); this.blink(); if (died) { g.message('', 'They killed that one.'); SS.Audio.splat(0.6, 0); } g.keys = {}; g.stick = null; }

    point() { // what the pointer is over: a spot on the floor, or one of the dead
      const g = this.g, cam = g.camera, n = new V3((this.cx / innerWidth) * 2 - 1, 1 - (this.cy / innerHeight) * 2, 0.5).unproject(cam).sub(cam.position), t = n.y < -0.01 ? -cam.position.y / n.y : 0; this.gx = cam.position.x + n.x * t; this.gz = cam.position.z + n.z * t;
      let b = null, bd = 1.5; for (const z of g.zombies) { if (z.state === 'dead' || z.state === 'rise' || z.hidden || !BODY[z.type]) continue; const d = Math.min(Math.hypot(z.pos.x - this.gx, z.pos.z - this.gz), Math.hypot(z.pos.x - this.gx, z.pos.z - 0.8 - this.gz)); if (d < bd) { bd = d; b = z; } } this.hov = b;
    }
    reign(dt) {
      const g = this.g, k = g.paused ? {} : g.keys, U = this.ui; if (!U) return; g.pRoot.visible = false; g.fury = 0;
      if (!g.isHost) { if ((this.flT -= dt) <= 0) { this.flT = 0.3; g.computeFlow(); } if (this.h >= 0 && this.dawnT < 0) this.blood = Math.min(FULL, this.blood + dt * 3.6); for (const c in this.cd) this.cd[c] -= dt; this.ownCd -= dt; }
      if (g.adsHeld) { g.adsHeld = false; if (this.in) this.spec = 1; else this.act(2); }
      if (this.in) {
        const o = this.in, z = o.z; o.t -= dt; o.spT -= dt; const st = g.stick, x = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + (st && !g.paused ? st.x : 0), y = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0) + (st && !g.paused ? st.y : 0);
        if (g.isHost) { const I = this.inp; this.stale = 0; I.x = clamp(x, -1, 1); I.y = clamp(y, -1, 1); I.yaw = this.yaw; I.a = this.hit ? 1 : 0; if (this.spec) { I.s = 1; this.spec = 0; } if (this.own) { o.spT = this.own.spT; o.spM = this.own.spM || 1; } }
        else if ((this.sendT -= dt) <= 0 || this.spec) { this.sendT = 1 / 20; g.net.send({ t: 'mx', k: 'drv', x: r2(clamp(x, -1, 1)), y: r2(clamp(y, -1, 1)), w: r2(this.yaw), a: this.hit ? 1 : 0, s: this.spec ? 1 : 0 }); this.spec = 0; }
        g.player.pos.set(z.pos.x, 0, z.pos.z);
      } else {
        const v = (this.H * 1.05 + 3) * dt * (k.ShiftLeft ? 1.8 : 1); let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0);
        if (!SS.Touch.enabled && !g.paused && document.pointerLockElement) { const e = 6; if (this.cx < e) x -= 1; if (this.cx > innerWidth - 1 - e) x += 1; if (this.cy < e) y -= 1; if (this.cy > innerHeight - 1 - e) y += 1; }
        if (x || y) { this.follow = null; this.pan(x * v, y * v); } else if (this.follow) { const t = this.team().find((q) => q.id === this.follow); if (t && !t.dd) { this.Ft.x = t.pos.x; this.Ft.z = t.pos.z; } else this.follow = null; }
        const e = 1 - Math.exp(-11 * dt); this.F.x += (this.Ft.x - this.F.x) * e; this.F.z += (this.Ft.z - this.F.z) * e; g.player.pos.set(this.F.x, 0, this.F.z); this.point();
      }
      this.H += (this.Ht - this.H) * (1 - Math.exp(-9 * dt));
      // light: the cold of the grave, and one red eye where you look
      const up = !this.in, th = g.map.theme; g.hemi.intensity = Math.max(g.hemi.intensity, 0.32) * (g.map.bare ? (up ? 0.62 : 0.85) : up ? 1.75 : 1.4); /* (Nowhere is white and bright enough as it is) */ g.scene.fog.far = up ? this.H + 46 : Math.max(26, th.fogFar); if (g.scene.fog.near !== undefined) { if (this.fn === undefined) this.fn = g.scene.fog.near; g.scene.fog.near = up ? this.H + 12 : this.fn; } g.flashlight.color.setHex(up ? 0xffb8a0 : 0xff6a50);
      this.paint(dt);
    }
    // host, when a guest is the dead: how much blood is left (called from tick below)
    sync(dt) { const g = this.g; if (!g.net || !g.isHost || this.mine) return; if ((this.syncB = (this.syncB || 0) - dt) > 0) return; this.syncB = 0.4; const c = {}; for (const k in this.cd) if (this.cd[k] > 0) c[k] = r2(this.cd[k]); g.net.sendTo(this.who, { t: 'mx', k: 'b', v: r2(this.blood), c, s: { n: this.st.n, dn: this.st.dn, dm: Math.round(this.st.dm) }, o: this.own ? [r2(this.own.spT), this.own.spM || 1] : 0 }); }

    cam(dt) { // js/game.js asks before its own camera
      if (!this.mine) { this.sync(dt); return false; } const g = this.g, cam = g.camera, set = SS.settings(); let pos, qu, fov;
      if (this.in) {
        const z = this.in.z, s = z.scale || 1, yaw = this.yaw, pit = this.pit, dir = new V3(-Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)), h = z.quad ? 1.05 : z.crawler ? 0.7 : 1.62 * s; let pv = new V3(z.pos.x + Math.cos(yaw) * 0.42 * s, h, z.pos.z - Math.sin(yaw) * 0.42 * s); if (g.camBlocked(pv.x, pv.z)) pv.set(z.pos.x, h, z.pos.z);
        const want = 1.5 + 1.25 * s; let d = want; for (let q = 0.2; q <= want; q += 0.08) { const x = pv.x - dir.x * q, y = pv.y - dir.y * q, w = pv.z - dir.z * q; if (g.camBlocked(x, w) || y < 0.15 || (g.isRoofed(x, w) && y > 3.08)) { d = Math.max(0.15, q - 0.25); break; } }
        pos = pv.addScaledVector(dir, -d); qu = new THREE.Quaternion().setFromEuler(new THREE.Euler(pit, yaw, 0, 'YXZ')); fov = set.fov; this.cut.constant = this.bl > 0.75 ? 1000 : CUT; this.dir = dir;
        g.flashlight.position.set(z.pos.x, h, z.pos.z); g.flashTarget.position.copy(g.flashlight.position).addScaledVector(dir, 14); g.fill.position.copy(pos).y += 0.3;
      } else {
        const T = 0.44; pos = new V3(this.F.x, this.H, this.F.z + this.H * Math.tan(T)); qu = new THREE.Quaternion().setFromEuler(new THREE.Euler(-(PI / 2 - T), 0, 0, 'YXZ')); fov = 50; this.cut.constant = CUT;
        const x = SS.Touch.enabled ? this.F.x : lerp(this.F.x, this.gx || this.F.x, 0.8), z = SS.Touch.enabled ? this.F.z : lerp(this.F.z, this.gz || this.F.z, 0.8); g.flashlight.position.set(x, 9, z + 0.8); g.flashTarget.position.set(x, 0, z); g.fill.position.set(x, 2.6, z);
      }
      if (this.bl < 1) { this.bl = Math.min(1, this.bl + dt / 0.55); const k = this.bl * this.bl * (3 - 2 * this.bl); pos.lerpVectors(this.from[0], pos, k); qu = this.from[1].clone().slerp(qu, k); fov = lerp(this.in ? 50 : set.fov, fov, k); }
      const sh = set.shake ? g.shake * (this.in ? 0.5 : 0.25) : 0; cam.position.copy(pos); if (sh > 0) { cam.position.x += rand(-1, 1) * sh * 0.06; cam.position.y += rand(-1, 1) * sh * 0.06; } cam.quaternion.copy(qu); cam.fov = fov; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      SS.Audio.setListener(this.in ? cam : { position: new V3(this.F.x, 3.5, this.F.z + 3), matrixWorld: cam.matrixWorld }); return true;
    }

    paint(dt) { // the ring on the floor, the pointer, the cards, the names
      const g = this.g, U = this.ui, up = !this.in && !g.over, c = CARDS[this.sel]; this.pop = Math.max(0, (this.pop || 0) - dt * 4); if (this.sayT > 0) this.sayT -= dt;
      const why = up && this.h >= 0 ? this.why(c, this.gx, this.gz) : null, bar = up && !SS.Touch.enabled ? this.overBar() !== null : false;
      this.ring.visible = up && !SS.Touch.enabled && !bar; if (this.ring.visible) { const z = this.hov, s = (z ? 1.5 * (z.scale || 1) : c.id === 'gas' ? 4.8 : c.id === 'jaws' ? 1.1 : c.now ? 0.8 : c.n > 1 ? 2.8 : 1.8) * (1 + this.pop * 0.35); this.ring.position.x = z ? z.pos.x : this.gx; this.ring.position.z = z ? z.pos.z : this.gz; this.ring.scale.setScalar(s); this.ring.rotation.y += dt * 0.5; this.ring.material.color.setHex(z ? 0xff2a1a : why ? 0x5a4a44 : 0xe6dccb); }
      const set = (el, key, v, f) => { if (el['_' + key] !== v) { el['_' + key] = v; f(v); } };
      const txt = this.sayT > 0 ? this.sayS : this.hov && !bar ? (this.ownCd > 0 ? `you can climb in again in ${Math.ceil(this.ownCd)}` : SS.Touch.enabled ? '' : 'right click: climb in') : why && this.h >= 0 && !/blood|ready|before/.test(why) && !bar ? why : '';
      set(U.cur, 'off', !up || (SS.Touch.enabled && !(this.sayT > 0)), (v) => { U.cur.style.display = v ? 'none' : ''; }); U.cur.style.transform = `translate(${this.cx.toFixed(0)}px,${this.cy.toFixed(0)}px)`; set(U.curT, 't', txt, (v) => { U.curT.textContent = v; }); set(U.cur, 'l', this.cx > innerWidth - 240, (v) => U.cur.classList.toggle('l', v));
      set(U.b, 't', Math.floor(this.blood), (v) => { U.b.textContent = v; U.bw.style.width = v + '%'; });
      CARDS.forEach((q, i) => { const b = U.cards[i], cd = Math.max(0, this.cd[q.id] || 0), late = q.at > this.h; set(b, 'cls', `${i === this.sel ? 'on ' : ''}${this.blood < q.cost ? 'poor ' : ''}${late ? 'late ' : ''}${cd > 0 ? 'cd ' : ''}${q.trap ? 'tr' : ''}`, (v) => { b.className = v; }); set(b, 'k', Math.round((cd / q.cd) * 40) / 40, (v) => b.style.setProperty('--k', v)); });
      const o = this.in; if (o) { const E = U.own; set(E, 'w', Math.round((o.t / o.max) * 200) / 2, (v) => { E.querySelector('.t s').style.width = Math.max(0, v) + '%'; }); set(E, 'h', Math.round(o.z.hpPct * 100), (v) => { E.querySelector('.h s').style.width = v + '%'; }); set(E, 's', o.spT > 0 ? 1 : 0, (v) => E.classList.toggle('wait', !!v)); }
      this.names3(up);
    }
    names3(up) { // who is where, through the walls and past the edge of the screen
      const g = this.g, cam = g.camera, seen = {}, set = []; if (up) for (const t of this.team()) {
        if (t.dd) continue; seen[t.id] = 1; let el = this.marks[t.id]; if (!el) { el = this.marks[t.id] = document.createElement('div'); el.className = 'gv-n'; el.innerHTML = `<b>${esc(t.name || '')}</b><i><s></s></i><u></u>`; this.ui.lb.appendChild(el); }
        const v = new V3(t.pos.x, 2.1, t.pos.z).project(cam); let x = v.x, y = v.y; const e = Math.max(Math.abs(x) / 0.94, Math.abs(y) / 0.8, v.z > 1 ? 9 : 0), off = e > 1; if (off) { x /= e; y /= e; } const px = (x * 0.5 + 0.5) * innerWidth; let py = (0.5 - y * 0.5) * innerHeight; for (let n = 0; n < 3; n++) for (const q of set) if (Math.abs(q[0] - px) < 62 && Math.abs(q[1] - py) < 25) py = q[1] - 25; set.push([px, py]); /* names never lie on top of each other */
        el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
        const cls = 'gv-n' + (off ? ' off' : '') + (t.dn ? ' dn' : ''); if (el._c !== cls) { el._c = cls; el.className = cls; } const h = t.dn ? 0 : Math.round(clamp(t.hp, 0, 100)); if (el._h !== h) { el._h = h; el.querySelector('s').style.width = h + '%'; }
      }
      for (const id in this.marks) if (!seen[id]) { this.marks[id].remove(); delete this.marks[id]; }
      for (const id in g.remotes) { const r = g.remotes[id]; if (r.tag) r.tag.visible = false; }
    }
    dispose() {
      super.dispose(); const g = this.g; if (this.mine) { g.renderer.clippingPlanes = []; document.body.classList.remove('gv', 'gv-in'); $('hud').classList.remove('gvh'); this.ring.geometry.dispose(); this.ring.material.dispose(); }
      if (this.halo) this.halo.material.dispose(); for (const t of this.traps) if (t.k === 'gas') t.m.material.dispose();
    }
  };
})(window.SS);
