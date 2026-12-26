// DEAD HOURS — one match: endless zombie waves, loot, guns, gore. Solo or online co-op.
// In co-op the host simulates zombies, waves and loot; guests run "puppet" zombies from snapshots.
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand, pick = SS.pick;
  const S = 2, WALL_H = 3.2;
  const MELEE_POSE = SS.MELEE_POSE; // a melee weapon at rest in first person: held up and across the body, the edge facing away from you (js/guns.js)
  const UP = new V3(0, 1, 0), DOWN = new V3(0, -1, 0);
  const $ = (id) => document.getElementById(id);
  const SLOT_IDS = ['slot0', 'slot1', 'slot2'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
  const r2 = (v) => Math.round(v * 100) / 100;
  const RAIN_COST = 300; // Make It Rain
  // ---- third person: arms that reach for the weapon (two bones, in the chest's space) ----
  const XAX = new V3(1, 0, 0), IKT = { u: new V3(), n: new V3(), dU: new V3(), E: new V3(), W: new V3(), f: new V3(), z: new V3(), y: new V3(), x: new V3(), m: new THREE.Matrix4(), q: new THREE.Quaternion() };
  function armIK(sh, el, hd, W, pole, Qh) { // the wrist to W, the elbow out toward pole, the hand turned to Qh (all in the shoulder's parent's space)
    const T = IKT, S = sh.position, a = el.position.length(), b = hd.position.length();
    const u = T.u.subVectors(W, S); let d = u.length(); u.divideScalar(d || 1); d = clamp(d, Math.abs(a - b) + 0.002, a + b - 0.002);
    const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
    const n = T.n.copy(pole).addScaledVector(u, -pole.dot(u)); if (n.lengthSq() < 1e-8) n.set(0, -1, 0).addScaledVector(u, -u.y); n.normalize();
    const dU = T.dU.copy(u).multiplyScalar(ca).addScaledVector(n, sa), E = T.E.copy(S).addScaledVector(dU, a), Wc = T.W.copy(S).addScaledVector(u, d);
    const f = T.f.subVectors(Wc, E).normalize(), z = T.z.copy(f).addScaledVector(dU, -f.dot(dU));
    if (z.lengthSq() < 1e-8) z.copy(n).negate(); z.normalize();
    const y = T.y.copy(dU).negate(), x = T.x.crossVectors(y, z);
    sh.quaternion.setFromRotationMatrix(T.m.makeBasis(x, y, z)); // the upper arm runs down the shoulder's -y and the elbow bends toward its +z
    el.rotation.set(-Math.acos(clamp(f.dot(dU), -1, 1)), 0, 0);
    hd.quaternion.copy(T.q.copy(sh.quaternion).multiply(el.quaternion).invert().multiply(Qh));
  }
  const TPV = { O: new V3(), G: new V3(), D: new V3(), P: new V3(), Z: new V3(), W: new V3(), qc: new THREE.Quaternion(), qg: new THREE.Quaternion(), qh: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YZX') };
  const TP = { pocket: new V3(-0.115, 0.06, 0.085), pistol: new V3(-0.04, -0.02, 0.45), pivot: new V3(0, -0.02, 0), shL: new V3(0.19, -0.02, 0), reach: 0.5 }; // (the chest's space) a long gun's butt in the right shoulder; a handgun held out
  const POLE = { rifleR: new V3(-0.8, -1, -0.3), rifleL: new V3(0.3, -1, -0.1), pistolR: new V3(-0.4, -1, -0.1), pistolL: new V3(0.4, -1, -0.1), meleeR: new V3(-0.7, -1, -0.3), meleeL: new V3(0.6, -1, -0.2) };
  // a melee weapon in third person (the chest's space: +z ahead, -x its right): the right fist, the swing angle (the head from straight
  // ahead up and over; the edge leads the swing), the tilt of the swing across the body and its turn, at rest, wound up and at the end of the blow
  const MELEE_TP = { rest: [new V3(-0.16, -0.17, 0.24), 1.75, 0.35, -0.12], up: [new V3(-0.2, 0.12, 0.06), 2.55, 0.1, -0.35], hit: [new V3(0.02, -0.3, 0.38), -0.7, 0.15, 0.35] }; // (at rest: up past the right shoulder, so it shows from behind)
  const SAW_TP = { rest: MELEE_TP.rest, up: MELEE_TP.up, hit: [new V3(-0.1, -0.24, 0.36), -0.12, 0.08, 0.12] }; // the chainsaw revved: at the hip, the bar ahead
  const arr = (v) => [r2(v.x), r2(v.y), r2(v.z)];
  const vec = (a) => new V3(a[0], a[1], a[2]);
  const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const HITMAT = new THREE.MeshBasicMaterial();
  const STATES = ['rise', 'chase', 'attack', 'windup', 'charge', 'stun', 'blink', 'spit', 'pounce', 'leap', 'wail', 'stare', 'lunge', 'getup', 'still', 'sew', 'dig', 'burst', 'plant', 'swing', 'lid', 'yank', 'limp', 'feed', 'trip'];
  const SOLID = '#hjkg';    // full-height walls: block movement, bullets, line of sight and the camera
  // desks, cars, pumps, sandbags, fences, debris, water tower, carcasses, tables, grinders/drawers, beds, wheelchairs,
  // electroshock chairs, the mystery box, sofas, TVs and wardrobes: block movement only...
  const LOW = 'dcvpbfxwqtoyre?Dais';
  // how far from the tile centre each prop really reaches (walking and bullets); props not listed fill the tile
  const PROP_R = { T: 0.42, q: 0.42, t: 0.6, o: 0.72, y: 0.62, r: 0.42, e: 0.5, x: 0.58, '?': 0.8, d: 0.55, p: 0.5, D: 1.7, a: 0.75, i: 0.5, s: 0.6 };
  const DEATH_WAIT = 1.6, DEATH_SHOT = 2.5; // death slideshow: wait for the fall, then 4 shots of 2.5 s
  const LOW_H = { d: 0.78, c: 1.25, v: 1.25, p: 1.5, b: 0.85, x: 0.45, q: 1.9, t: 0.9, o: 1.9, y: 0.7, r: 0.6, e: 1.2, '?': 1.0, D: 3.5, a: 0.9, i: 1.1, s: 2.0 }; // ...and stop bullets below this height
  // collision: 8 cells a metre; what stands between knee and shoulder height blocks you (see buildCollision)
  const CG_RES = 8, CG_Y0 = 0.36, CG_Y1 = 1.45, CG_WHOLE = 'w'; // ...and lava or water always fills its whole tile
  const NAV_R = 0.24, OPP8 = [1, 0, 3, 2, 7, 6, 5, 4]; // the room a zombie needs to get through; DIR8's opposite ways
  const BIG = 1e20;
  function edt1d(f, n, d, v, zz) { // squared distance transform of one row (Felzenszwalb & Huttenlocher)
    let k = 0; v[0] = 0; zz[0] = -BIG; zz[1] = BIG;
    for (let q = 1; q < n; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= zz[k]) { k--; s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; zz[k] = s; zz[k + 1] = BIG;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (zz[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
  }
  function edt2d(feat, W, H, out) { // squared distance (in cells) from every cell to the nearest cell where feat is 1
    const L = Math.max(W, H), f = new Float64Array(L), d = new Float64Array(L), v = new Int32Array(L), zz = new Float64Array(L + 1);
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) f[i] = feat[j * W + i] ? 0 : BIG;
      edt1d(f, W, d, v, zz);
      for (let i = 0; i < W; i++) out[j * W + i] = d[i];
    }
    for (let i = 0; i < W; i++) {
      for (let j = 0; j < H; j++) f[j] = out[j * W + i];
      edt1d(f, H, d, v, zz);
      for (let j = 0; j < H; j++) out[j * W + i] = d[j];
    }
  }
  const STAIR_OUT = 0.32, STAIR_IN = 0.5; // taking the stairs: fade to black, move, fade back in
  const JUMP_V = 4.3, GRAV = 13.5, JUMP_COST = 8; // a short hop: about 0.7 m up and 0.65 s in the air
  const SLIDE_T = 0.85, SLIDE_V = 9.2, SLIDE_COST = 10, SLIDE_CD = 0.45; // a slide: how long, how fast at the start (a sprint is 6), its breath, the pause after
  const rarityCss = (r) => SS.css(SS.RARITY[r].color);
  const esc = (s) => String(s).replace(/[<>&"']/g, '');

  function rollRarity(wave, luck) {
    const w = SS.RARITY.map((r, i) => r.w * (i === 0 ? 1 : 1 + (wave * 0.12 + luck * 0.4) * i));
    let x = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return i; }
    return 0;
  }
  SS.rollRarity = rollRarity;

  // =========================== Zombie ===========================
  class Zombie {
    constructor(g, type, pos, wave, o = {}) {
      this.g = g; this.type = type; this.t = SS.ZOMBIES[type]; if (o.q && SS.Quest) { this.q = o.q; this.t = SS.Quest.body(g, type, o.q) || this.t; } const KD = this.kind = (SS.ZKIND && SS.ZKIND[type]) || null; // (its own look and habits: js/newdead.js)
      this.id = o.id; this.puppet = !!o.puppet; this.boss = !!this.t.boss;
      const mu = g.mut, small = !this.t.boss; // Chaos curses change the dead as they rise
      const CU = g.cu; this.maxHp = this.hp = Math.max(1, Math.round(g.zombieHp(wave) * this.t.hp * (small && g.hexed('giants') ? 2.2 : small && g.hexed('tiny') ? 0.5 : 1) * (CU ? CU.hp : 1)));
      this.dmg = Math.round(Math.min(60, 22 + wave * 2) * this.t.dmg);
      this.speed = this.t.speed * (this.boss ? 1 : rand(0.85, 1.15)) * Math.min(1.5, 1 + 0.035 * (wave - 1)) * (small && g.hexed('sprint') ? Math.max(1, 2.6 / this.t.speed) : small && g.hexed('tiny') ? 1.25 : small && g.hexed('giants') ? 0.85 : 1); if (CU && CU.spd !== 1) this.speed = Math.min(5.7, this.speed * (small ? CU.spd : Math.sqrt(CU.spd)));
      const h = SS.buildZombie(type, false, g.map.id); this.J = h.J; this.root = h.root; // each map has its own kind of dead
      this.scale = o.sc || this.t.scale * (this.boss ? 1 : rand(0.95, 1.05)) * (small && g.hexed('giants') ? 1.45 : small && g.hexed('tiny') ? 0.62 : 1) * (!CU ? 1 : small ? CU.size || rand(0.5, 1.75) : clamp(CU.size || rand(0.7, 1.2), 0.7, 1.2)); this.root.scale.setScalar(this.scale);
      if (g.hexed('bigheads') || (CU && CU.head)) this.J.head.scale.setScalar(2.2); // the head hitbox swells with it
      this.rad = Math.min(0.5, 0.25 * Math.max(1, this.scale)); // the body's footprint (a big boss needs more room)
      this.pos = pos.clone(); this.tx = pos.x; this.tz = pos.z; this.face = o.f !== undefined ? o.f : rand(0, 6.28); this.tf = this.face;
      this.root.position.set(pos.x, -1.8, pos.z);
      g.scene.add(this.root);
      this.state = 'rise'; this.st = 0; this.anim = rand(0, 6);
      this.tilt = o.tl !== undefined ? o.tl : rand(-0.4, 0.4); this.armsUp = o.au !== undefined ? o.au : Math.random() < 0.7;
      this.limbs = { armL: 1, armR: 1 }; this.partDmg = { armL: 0, armR: 0, legL: 0, legR: 0 };
      this.crawler = false; this.groanT = rand(0.5, 4); this.stag = 0; this.attackHit = false; this.deadT = 0; this.gone = false;
      this.dist = 99; this.hit = []; this.abT = rand(1.2, 2.2); this.buff = 0; this.hpPct = 1; this.chargeDir = new V3();
      // unnatural movement: a snapping jaw, sudden twitches, and a dragged leg on some walkers
      this.jawBase = h.jawBase || 0.08; this.limp = !this.boss && type === 'walker' && Math.random() < 0.4;
      this.twT = rand(0.4, 2.5); this.tw = 0; this.twx = 0; this.twz = 0; this.twArm = 'L'; this.jawT = rand(0, 9);
      this.kb = new V3(); // knockback (Shockwave)
      // how this one walks: each of the dead moves wrong in its own way
      const walkerish = !this.boss && !this.quad && type !== 'bride' && !KD;
      this.gait = walkerish ? pick(['shamble', 'shamble', 'reach', 'broken', 'broken', 'hunch', 'jerk', 'jerk', 'stagger']) : 'none';
      if (this.gait === 'reach') this.armsUp = true; else if (this.gait !== 'none') this.armsUp = false;
      if (this.gait !== 'shamble' && this.gait !== 'reach') this.limp = false;
      this.runStyle = pick(['flail', 'feral', 'pump']); this.neckSide = Math.random() < 0.5 ? -1 : 1; this.lookY = 0; this.snapK = 0; this.reachK = 0;
      this.convT = rand(4, 12); this.conv = 0; this.stumT = rand(3, 7); this.stum = 0; this.fl = 0; this.seed = rand(0, 50);
      this.starer = walkerish && (type === 'walker' || type === 'riot') && Math.random() < 0.3; this.stareCd = rand(3, 8);
      this.bleeders = [];
      this.floats = !!h.floats; this.shed = type === 'abom' ? 2 : 0; // the bride hovers; the abomination tears off crawlers twice
      this.quad = type === 'stalker'; this.belly = h.belly || null; this.spitCd = rand(1.5, 3); this.pounceCd = rand(1, 2.5); // the new species
      if (this.t.intro && !g.seenTypes[type]) { g.seenTypes[type] = 1; g.message(this.t.name.toUpperCase(), this.t.intro.split('— ')[1] || this.t.intro); } // the first one you meet
      if (type === 'bride') this.armsUp = true;
      const G = SS.G, J = this.J;
      const hb = (parent, geom, part, y = 0) => { const m = new THREE.Mesh(geom, HITMAT); m.visible = false; m.position.y = y; m.zref = this; m.part = part; parent.add(m); this.hit.push(m); return m; };
      if (KD && KD.hitboxes) KD.hitboxes(this, hb, G); else this.stdHit(hb, G);
      if (type === 'bloater' || type === 'abom') {
        const torso = this.hit[1], pelvis = this.hit[2];
      if (type === 'bloater') { torso.scale.set(1.7, 1.1, 1.9); pelvis.scale.set(1.5, 1, 1.6); }
      if (type === 'abom') { torso.scale.set(1.45, 1.1, 1.5); pelvis.scale.set(1.2, 1, 1.2); }
      }
      if (type === 'bride') { const dress = hb(J.hips, G.hitTorso(), 'body', -0.62); dress.scale.set(1.1, 1.1, 1.0); } // the gown takes hits too
      if (!(KD && KD.noDirt)) g.fx.dirtBurst(new V3(pos.x, 0.05, pos.z), this.boss ? 70 : 30);
      if (this.boss) g.bossIntro(this);
      else if (type === 'runner' && Math.random() < 0.7) SS.Audio.shriek(0.35 * clamp(1 - pos.distanceTo(g.player.pos) / 26, 0.1, 1), { x: pos.x, y: 1.5, z: pos.z });
      else if (Math.random() < 0.5 && !(KD && KD.mute)) SS.Audio.groan(0.25 * clamp(1 - pos.distanceTo(g.player.pos) / 22, 0, 1), { x: pos.x, y: 1.5, z: pos.z }, 0.9);
      if (KD && KD.init) KD.init(this, o);
      if (this.q && SS.Quest) SS.Quest.dress(this); // whoever stands in the door at the end of the Way Out (js/quest.js)
      if (g.zbatch) g.zbatch.add(this); // drawn with the rest of the horde from now on
    }
    set(s) { this.state = s; this.st = 0; }
    get hidden() { return this.state === 'blink' || this.state === 'dig' || (this.state === 'burst' && this.st < 0.5); } // nothing there to hit: the bride between two places, a digger under the floor
    stdHit(hb, G) { // the hit shapes of a body with a head, two arms and two legs
      const J = this.J; hb(J.head, G.hitHead(), 'head', 0.02); hb(J.spine, G.hitTorso(), 'body'); hb(J.hips, G.hitPelvis(), 'body');
      for (const s of ['L', 'R']) { hb(J['sh' + s], G.hitArm(), 'arm' + s); hb(J['el' + s], G.hitArm(), 'arm' + s); hb(J['th' + s], G.hitLeg(), 'leg' + s); hb(J['kn' + s], G.hitLeg(), 'leg' + s); }
    }
    get runGait() { return this.type === 'runner' || this.type === 'screamer' || this.state === 'charge' || this.state === 'lunge'; }
    // which half of a limb a point is on: 'sh'/'el' for arms, 'th'/'kn' for legs
    segAt(part, p) {
      const s = part.slice(-1), arm = part[0] === 'a', J = this.J, a = new V3(), b = new V3(), c = new V3();
      (arm ? J['sh' + s] : J['th' + s]).getWorldPosition(a); (arm ? J['el' + s] : J['kn' + s]).getWorldPosition(b); (arm ? J['hand' + s] : J['ft' + s]).getWorldPosition(c);
      const seg = (x, y) => { const d = y.clone().sub(x), t = clamp(p.clone().sub(x).dot(d) / (d.lengthSq() || 1), 0, 1); return p.distanceTo(x.clone().addScaledVector(d, t)); };
      return seg(a, b) < seg(b, c) ? (arm ? 'sh' : 'th') : (arm ? 'el' : 'kn');
    }
    flinch(part, dir) { this.fl = 1; this.flPart = part; this.flSide = Math.sign(dir.x * Math.cos(this.face) - dir.z * Math.sin(this.face)) || 1; }
    dropHitboxesUnder(obj) {
      this.hit = this.hit.filter((h) => { for (let p = h.parent; p; p = p.parent) if (p === obj) return false; return true; });
    }

    // Authoritative damage (solo or host). `by` = id of the shooter.
    damage(dmg, part, point, dir, dist, by, quiet) { // quiet: burn ticks (no blood spray, no hit sound)
      if (this.state === 'dead') return;
      if (this.ally && by !== 'expire') return; // a bribed one is on your side: nothing touches it until the coin runs out
      const g = this.g;
      if (this.state === 'stun') dmg *= 1.5; // bosses are vulnerable after slamming into something
      const armored = this.type === 'riot' && part !== 'head'; // riot armor: bullets and blades mostly glance off the body
      if (armored) dmg *= 0.3;
      const KD = this.kind, ward = this.wardT > 0; let block = false;
      if (KD && KD.hurt) { dmg = KD.hurt(this, dmg, part, by, quiet); if (!(dmg > 0)) { block = true; dmg = 0; } }
      if (ward) dmg *= 0.25; // inside a Vigil's circle of light bullets hardly bite
      if (block) { if (!quiet) { if (KD.blockFx) KD.blockFx(this, point, dir); if (g.net) g.net.send({ t: 'zd', id: this.id, pt: part, p: arr(point), d: arr(dir), by, a: 3 }); } return; }
      if ((g.mode.id === 'headhunter' || (g.cu && g.cu.hit === 'head')) && part !== 'head' && by !== 'blast' && !quiet) dmg *= 0.12; else if (g.cu && g.cu.hit === 'body' && part === 'head') dmg = Math.min(dmg, 1); // Headhunter: only the head counts
      if (!quiet) {
        if (armored) { g.fx.spark(point, dir.clone().negate()); SS.Audio.meleeWall && SS.Audio.meleeWall(0.35, g.sp(this)); }
        else g.hitFx(point, dir, part, this);
        if (ward) g.wardFx(point);
        if (g.net) g.net.send({ t: 'zd', id: this.id, pt: part, p: arr(point), d: arr(dir), by, a: armored ? 1 : ward ? 2 : 0 });
      }
      const before = this.hp;
      this.hp -= dmg; this.hpPct = Math.max(0, this.hp / this.maxHp);
      if (this.partDmg[part] !== undefined) this.partDmg[part] += dmg;
      if (this.hp <= 0) {
        const head = part === 'head';
        const overkill = !this.boss && ((dmg >= this.maxHp * 1.1 && before - dmg < -0.45 * this.maxHp && dist < 7) || (dmg > 260 && dist < 4));
        const ex = SS.settings().gore === 'extreme', v = head ? Math.random() < (ex ? 0.55 : 0.4) : overkill ? Math.random() < (ex ? 0.6 : 0.5) : false; // the head comes off whole / the body comes apart in two
        if (g.net) g.net.send({ t: 'zk', id: this.id, h: head, o: overkill, d: arr(dir), by, v: v ? 1 : 0 });
        this.kill(head, overkill, dir, v);
        g.onKill(this, head, overkill, by);
        if (g.nd) g.nd.mayRise(this, head, overkill, by); // some of them are not done yet
        return;
      }
      if (!quiet) { // a headshot cracks and spits blood; anything else is a wet thwack
        if (part === 'head') SS.Audio.headHit(g.sp(this), 0.7 * clamp(1.2 - this.dist / 24, 0.15, 1));
        else if (!armored) SS.Audio.fleshHit(0.42, g.sp(this));
      }
      if (this.shed > 0 && this.hpPct < this.shed / 3) { this.shed--; g.abomShed(this); } // the abomination tears crawlers out of itself
      if (this.boss) return; // bosses don't lose limbs and don't stagger
      if ((part === 'armL' || part === 'armR') && this.limbs[part] && this.partDmg[part] > this.maxHp * 0.3) {
        const s = part.slice(-1), at = this.segAt(part, point);
        if (g.net) g.net.send({ t: 'zsv', id: this.id, s, d: arr(dir), at });
        this.sever(s, dir, at);
        if (by === g.myId) { g.addPoints(20, 'DISMEMBER'); if (SS.Prog) SS.Prog.ev(g, { k: 'gore' }); }
      }
      if ((part === 'legL' || part === 'legR') && !this.crawler && this.type !== 'brute' && this.partDmg[part] > this.maxHp * 0.42) {
        const s = part.slice(-1), at = this.segAt(part, point);
        if (g.net) g.net.send({ t: 'zcr', id: this.id, s, at, d: arr(dir) });
        this.cripple(s, at, dir);
        if (by === g.myId) { g.addPoints(30, 'CRIPPLED'); if (SS.Prog) SS.Prog.ev(g, { k: 'gore' }); }
      }
      if (dmg > this.maxHp * 0.22) this.stag = 0.35;
    }
    sever(s, dir, at = 'el') {
      if (!this.limbs['arm' + s]) return;
      const fx = this.g.fx, cut = this.J[at + s] || this.J['el' + s], r = at === 'sh' ? 0.06 : 0.048; this.limbs['arm' + s] = 0;
      this.dropHitboxesUnder(cut);
      fx.sever(cut, dir.clone().multiplyScalar(3).add(new V3(0, 2, 0)), { cap: r });
      const st = fx.stump(cut.parent, cut.position, new V3(0, -1, 0), r); this.bleeders.push(st);
      fx.fountain(st, 2.2, true); SS.Audio.splat(0.5, this.g.sp(this)); SS.Audio.boneCrack(0.55, this.g.sp(this));
    }
    cripple(side, at = 'kn', dir) {
      if (this.crawler) return;
      this.crawler = true;
      for (const s of side ? [side] : ['L', 'R']) { // one leg torn off (or both, when the abomination sheds a crawler)
        const cut = this.J[at + s] || this.J['kn' + s], r = at === 'th' ? 0.09 : 0.062;
        this.dropHitboxesUnder(cut); this.g.fx.sever(cut, (dir ? dir.clone().multiplyScalar(2) : new V3()).add(new V3(rand(-2, 2), 2, rand(-2, 2))), { cap: r });
        const st = this.g.fx.stump(cut.parent, cut.position, new V3(0, -1, 0), r); this.bleeders.push(st); this.g.fx.fountain(st, 2, true);
      }
      SS.Audio.splat(0.6, this.g.sp(this)); SS.Audio.boneCrack(0.7, this.g.sp(this));
      if (this.state === 'attack') this.set('chase');
    }
    // Death visuals (runs on every client)
    kill(head, overkill, dir, v) {
      if (this.state === 'dead') return;
      const g = this.g, fx = g.fx, J = this.J;
      this.was = this.state; this.set('dead'); if (this.hit.length) this.hitWas = this.hit; this.hit = []; this.hpPct = 0; this.capSt = null;
      if (g.forge) g.forge.zdied(this); // The Witching Hour hungers for souls (js/forge.js)
      if (g.quest) g.quest.died(this);
      if (this.wfx && this.wfx.freeze > 0 && g.wonder) { g.wonder.shatter(this); this.wfx.freeze = 0; } // killed while frozen: it shatters
      if (this.type === 'bride') this.root.visible = true;
      this.fallDir = Math.random() < 0.6 ? -1 : 1; if (SS.ZAnim) SS.ZAnim.pickDeath(this, head, dir); // which way it goes down (js/zanims.js)
      if (this.boss) g.message(`${this.t.name.toUpperCase()} IS DEAD`, 'It dropped a medkit, ammo and Blood Money.', true);
      if (this.kind && this.kind.kill && this.kind.kill(this, head, overkill, dir)) return; // it goes its own way (js/newdead.js)
      if (this.type === 'bomber' || this.boomy || (g.hexed('volatile') && !this.boss && this.id % 4 === 1)) { // it goes off: fire, flesh and blood everywhere, and everyone close gets hurt
        this.root.visible = false; this.gone = true;
        if (g.horde) { g.horde.boom(this); if (g.isHost) g.horde.blast(this); }
        return;
      }
      if (this.type === 'bloater') { // bursts in a shower of blood and bile
        const c = new V3(); J.chest.getWorldPosition(c);
        fx.chunks(c, 34, 8); fx.bleed(c, UP, 110, 7, 0.035); fx.gasCloud(c, 60);
        fx.floorSplat(this.pos.x, this.pos.z, 4.2, 'pool');
        for (let i = 0; i < 8; i++) fx.floorSplat(this.pos.x + rand(-3, 3), this.pos.z + rand(-3, 3), rand(0.6, 1.4));
        this.root.visible = false; this.gone = true;
        SS.Audio.explode(clamp(1.3 - this.dist / 25, 0.2, 1), g.sp(this));
        if (this.dist < 8) { g.shake = Math.max(g.shake, 1.2 - this.dist / 8); g.screenBlood(this.dist < 5 ? 4 : 2); }
        if (g.isHost) g.bloaterBlast(this);
        return;
      }
      if (overkill && v && !this.crawler) { // torn in two: the upper body flies, the legs stand a moment and fold
        const chest = new V3(); J.chest.getWorldPosition(chest);
        fx.sever(J.spine, dir.clone().multiplyScalar(2.5).add(new V3(0, 4.2, 0)), { cap: 0.14, down: true, r: 0.14, tumble: 1.9 });
        const st = fx.stump(J.hips, J.spine.position, new V3(0, 1, 0), 0.14, 'waist'); this.capSt = st; fx.fountain(st, 2.6, true);
        fx.goreChunks(chest, 12, 5, 'torso'); fx.chunks(chest, 8, 5); fx.bleed(chest, UP, 70, 5, 0.03); fx.mistPuff(chest, dir);
        fx.floorSplat(this.pos.x, this.pos.z, 2.4, 'pool'); this.bisected = true;
        { const hv = clamp(1.25 - this.dist / 26, 0.15, 1); SS.Audio.splat(0.9 * hv, g.sp(this)); SS.Audio.boneCrack(0.7 * hv, g.sp(this)); }
        if (this.dist < 4) g.screenBlood(2);
        return;
      }
      if (overkill) {
        const chest = new V3(); J.chest.getWorldPosition(chest);
        fx.chunks(chest, 24, 6); fx.bleed(chest, UP, 60, 5, 0.03);
        const push = dir.clone().multiplyScalar(4);
        fx.sever(J.head, push.clone().add(new V3(0, 5, 0)));
        for (const s of ['L', 'R']) {
          if (this.limbs['arm' + s]) fx.sever(J['sh' + s], push.clone().add(new V3(rand(-3, 3), 4, rand(-3, 3))));
          if (!this.crawler) fx.sever(J['th' + s], push.clone().add(new V3(rand(-3, 3), 3, rand(-3, 3))));
        }
        this.root.visible = false; this.gone = true;
        fx.floorSplat(this.pos.x, this.pos.z, 2.2, 'pool');
        { const hv = clamp(1.25 - this.dist / 26, 0.15, 1); SS.Audio.headPop(g.sp(this), hv, false); SS.Audio.splat(0.9 * hv, g.sp(this)); } // the whole body bursts: no neck left to pump
        return;
      }
      if (head) {
        const hp = new V3(); J.head.getWorldPosition(hp);
        if (v) fx.sever(J.head, dir.clone().multiplyScalar(2.5).add(new V3(0, 3.2, 0)), { cap: 0.05, down: true, r: 0.11 }); // off at the neck, whole
        else { J.head.visible = false; fx.chunks(hp, 12, 3.5); fx.goreChunks(hp, 10, 3.5, 'head'); } // burst: skull and brain everywhere
        fx.bleed(hp, UP, 44, 4, 0.025); fx.mistPuff(hp, dir);
        const st = fx.stump(J.neck, J.head.position, new V3(0, 1, 0), 0.05, 'neck'); this.bleeders.push(st); this.capSt = st;
        fx.fountain(st, 3, true);
        if (this.dist < 3.5) g.screenBlood(1);
        SS.Audio.headPop(g.sp(this), clamp(1.25 - this.dist / 26, 0.15, 1)); // quieter the further away it happens
      } else SS.Audio.splat(0.5, g.sp(this));
      this.pool = fx.floorSplat(this.pos.x, this.pos.z, this.boss ? 0.6 : 0.3, 'pool');
    }

    update(dt) {
      const g = this.g, lp = g.player.pos;
      this.dist = Math.hypot(lp.x - this.pos.x, lp.z - this.pos.z);
      this.st += dt;
      this.stag = Math.max(0, this.stag - dt);
      this.buff = Math.max(0, this.buff - dt);
      if (this.kind && this.kind.update) this.kind.update(this, dt);
      if (this.state !== 'dead' && !(this.kind && this.kind.mute)) {
        this.groanT -= dt;
        if (this.groanT <= 0) {
          this.groanT = rand(2.5, 7);
          const pitch = this.boss ? 0.55 : this.type === 'brute' ? 0.65 : this.type === 'runner' ? 1.3 : 1;
          SS.Audio.groan(clamp(1 - this.dist / 22, 0, 1) * (this.boss ? 0.6 : 0.4), g.sp(this), pitch);
        }
        if (this.dist < 5 && this.state !== 'rise') { // close enough to hear it breathing
          this.breathT = (this.breathT === undefined ? rand(0.3, 1.5) : this.breathT) - dt;
          if (this.breathT <= 0) { this.breathT = rand(1.8, 3.6); const v = 0.3 * (1 - this.dist / 5), r = Math.random(); if (r < 0.45) SS.Audio.breathe(v, g.sp(this)); else if (r < 0.75) SS.Audio.whisper(v * 1.2, g.sp(this)); else SS.Audio.clicks(v * 1.4, g.sp(this)); }
        }
      }
      if (this.state !== 'dead') {
        if (this.type === 'bloater' && Math.random() < dt * 6) g.fx.gasPuff(this.pos, this.scale); // leaks foul gas
        if (this.boss && !this.puppet && !this.enrageApplied && this.hpPct < 0.4) { // host: below 40% a boss turns faster, hits harder and calls help
          this.enrageApplied = true; this.speed *= 1.3; this.dmg = Math.round(this.dmg * 1.25); this.abT = Math.min(this.abT, 1.5);
          if (g.horde) g.horde.summon(this, 3, g.wave >= 6 ? 'runner' : 'walker');
        }
        if (!this.puppet) { // wonder weapon effects (host): roots hold it, fire eats it
          if (this.slowT > 0) this.slowT -= dt;
          if (this.burnT > 0) {
            this.burnT -= dt; this.burnAcc = (this.burnAcc || 0) + dt;
            if (this.burnAcc >= 0.5) { this.burnAcc = 0; const c = new V3(); this.J.chest.getWorldPosition(c); this.damage(Math.round(g.zombieHp(g.wave) * 0.12 + 8), 'body', c, UP, 3, this.burnBy, true); }
          }
        }
      }
      if (this.state === 'dead') {
        this.deadT += dt;
        if (this.pool && this.pool.scale.x < (this.boss ? 2.6 : 1.7)) this.pool.scale.multiplyScalar(1 + dt * 0.5);
        if (this.deadT > 9) this.root.position.y -= dt * 0.25;
      } else if (this.state === 'rise') {
        this.root.position.y = -1.8 * this.scale + Math.min(1, this.st / 1.5) * 1.8 * this.scale;
        if (!(g.town && g.town.noDirt) && Math.random() < 0.3) g.fx.dirt.emit(new V3(this.pos.x + rand(-0.3, 0.3), 0.02, this.pos.z + rand(-0.3, 0.3)), new V3(rand(-1, 1), rand(1, 3), rand(-1, 1)), 0.6, 0.03);
        if (!this.puppet) {
          const tg = g.targetFor(this.pos);
          if (tg) this.face = lerpAngle(this.face, Math.atan2(tg.pos.x - this.pos.x, tg.pos.z - this.pos.z), dt * 2);
          if (this.st >= 1.5) { this.root.position.y = 0; this.set('chase'); }
        }
      } else if (this.puppet) {
        // follow the host's snapshots (a jump of several meters is a staircase: no sliding through walls)
        if (Math.abs(this.tx - this.pos.x) + Math.abs(this.tz - this.pos.z) > 5) { this.pos.x = this.tx; this.pos.z = this.tz; }
        const k = 1 - Math.exp(-12 * dt), ox = this.pos.x, oz = this.pos.z;
        this.pos.x += (this.tx - this.pos.x) * k; this.pos.z += (this.tz - this.pos.z) * k;
        this.face = lerpAngle(this.face, this.tf, k);
        this.anim += Math.hypot(this.pos.x - ox, this.pos.z - oz) * (this.runGait ? 2.0 : 3.4);
      } else if (this.freezeT > 0) this.freezeT -= dt; // frozen: no thinking, no walking, no biting
      else { this.think(dt); if (g.links && this.state === 'chase') g.zombieStairs(this); }
      this.twT -= dt; this.jawT += dt;
      if (this.twT <= 0) { // a sudden jerk of the head and one arm
        this.twT = this.gait === 'jerk' ? rand(0.15, 0.9) : rand(0.35, 2.6); this.tw = 1;
        this.twx = rand(-0.55, 0.45); this.twz = rand(-0.8, 0.8) * (Math.random() < 0.5 ? 1 : 0.4); this.twArm = Math.random() < 0.5 ? 'L' : 'R';
      }
      this.tw = Math.max(0, this.tw - dt * 6);
      if (this.state !== 'dead' && this.kb.lengthSq() > 0.0004) { // thrown back by a Shockwave
        if (!this.puppet) g.moveCircle(this.pos, this.kb.x * dt, this.kb.z * dt, 0.25);
        this.kb.multiplyScalar(Math.exp(-5 * dt));
      }
      const frozen = this.wfx && (this.wfx.freeze > 0 || (this.wfx.pose > 0 && this.state !== 'dead')); // frozen in ice: the body stops dead in its pose
      if (!this.gone && !frozen) this.pose(dt);
      if (!this.gone && (this.state !== 'dead' || this.deadT < 6) && SS.settings().gore !== 'low') { // wounds and stumps drip as it walks: a trail of blood behind it
        const src = this.bleeders.length + (this.wounds ? this.wounds.length * 0.5 : 0);
        if (src && Math.random() < dt * Math.min(3, 0.4 + src * 0.35)) {
          const b = Math.random() < this.bleeders.length / src ? pick(this.bleeders) : pick(this.wounds || this.bleeders);
          if (b && b.parent) { const w = new V3(); b.getWorldPosition(w); if (w.y > 0.05) g.fx.blood.emit(w, new V3(rand(-0.2, 0.2), -0.5, rand(-0.2, 0.2)), 1.2, rand(0.012, 0.02)); }
        }
      }
    }

    // Zombie AI (solo / host only)
    think(dt) {
      if (this.drv && this.g.md && this.g.md.drive(this, dt)) return; // somebody is in there (Be the Dead, js/grave.js)
      if (this.ally && this.g.market) { this.g.market.allyThink(this, dt); return; } // bribed by the Night Peddler's coin: it fights on your side (js/market.js)
      const g = this.g, tg = g.targetFor(this.pos);
      if (!tg) { this.anim += dt; if (this.state !== 'chase' && this.st > 1.2) this.set('chase'); return; }
      const p = tg.pos, dx = p.x - this.pos.x, dz = p.z - this.pos.z, dist = Math.hypot(dx, dz);
      const toTarget = Math.atan2(dx, dz);
      if (this.state === 'getup') { if (this.st > 1.3) this.set('chase'); return; } // back on its feet
      if (g.hap && g.hap.think(this, dt)) return; // they dance, they kneel, they bow (js/happenings.js)
      if (g.emo && this.state === 'chase' && g.emo.think(this, dt)) return; // it copies you (js/emotes.js)
      if (this.kind && this.kind.think && this.state !== 'rise' && this.kind.think(this, dt, tg, dx, dz, dist)) return;
      if (g.life && g.life.think(this, dt, tg, dist)) return; // it eats, it trips, it is the last one (js/life.js)
      switch (this.state) {
        case 'stare': // it stops dead, turns its head... and then it runs at you
          this.face = lerpAngle(this.face, toTarget, 1 - Math.exp(-3 * dt));
          if (dist < 2.4 || this.st > (this.stareT || 1.2)) { this.set('lunge'); SS.Audio.screech(0.4 * clamp(1 - dist / 20, 0.2, 1), g.sp(this)); }
          break;
        case 'lunge':
        case 'chase': {
          const los = () => g.clearLine(this.pos.x, this.pos.z, p.x, p.z);
          if (this.state === 'lunge' && this.st > 1.4) this.state = 'chase';
          if (g.cash || g.lure ? this.greed(dt, dist) : (this.greedy = this.atCash = false)) break; // Make It Rain: it forgets you and goes for the money
          if (this.starer && this.state === 'chase' && (this.stareCd -= dt) <= 0 && dist > 4.5 && dist < 16) { // you are looking right at it
            const ly = tg.yaw || 0; this.stareCd = rand(1, 2);
            if ((dx * Math.sin(ly) + dz * Math.cos(ly)) / dist > 0.92 && los()) { this.set('stare'); this.stareT = rand(0.9, 1.7); this.stareCd = rand(9, 15); SS.Audio.clicks(0.35 * clamp(1 - dist / 16, 0.2, 1), g.sp(this)); return; }
          }
          if (this.boss) {
            this.abT -= dt * (this.enrageApplied ? 1.7 : 1); // enraged bosses use their tricks far more often
            if (this.abT <= 0 && this.type === 'butcher' && dist > 3 && dist < 15 && los()) { // a charge, or the meat hook from further away
              this.ability = dist > 5 && Math.random() < 0.5 ? 'hook' : 'charge';
              this.set('windup'); this.abT = rand(5, 8); g.zfx(this, 'roar'); return;
            }
            if (this.abT <= 0 && this.type === 'screamer' && dist < 13) { this.set('windup'); this.abT = rand(7, 10); return; }
            if (this.abT <= 0 && this.type === 'bloater' && dist > 3.5 && dist < 14 && los()) { this.set('spit'); this.abT = rand(4.5, 7); return; } // bile from afar
            if (this.abT <= 0 && this.type === 'abom') {
              if (dist < 3.6) { this.ability = 'slam'; this.set('windup'); this.abT = rand(5, 7); g.zfx(this, 'roar'); return; }
              if (dist > 6 && dist < 16 && los()) { this.ability = 'leap'; this.set('windup'); this.abT = rand(6, 9); g.zfx(this, 'roar'); return; } // it jumps at you
            }
            if (this.abT <= 0 && this.type === 'bride') {
              if (dist < 7 && Math.random() < 0.5) { this.set('wail'); this.abT = rand(6, 9); return; } // her wail drains your life
              if (dist > 3.5 && dist < 40) { this.set('blink'); this.abT = rand(5, 8); g.zfx(this, 'vanish'); return; }
            }
          } else if (this.type === 'spitter') {
            this.spitCd -= dt;
            if (this.spitCd <= 0 && dist > 3 && dist < 10 && los()) { this.set('spit'); this.spitCd = rand(3, 4.5); return; }
          } else if (this.type === 'stalker') {
            this.pounceCd -= dt;
            if (this.pounceCd <= 0 && dist > 1.8 && dist < 5.5 && los()) { this.set('windup'); this.pounceCd = rand(3, 5); SS.Audio.screech(0.35, g.sp(this)); return; }
          } else if (this.type === 'bomber' && dist < 1.9) { this.set('windup'); return; } // the fuse
          const hold = this.type === 'spitter' && dist < 6.5 && dist > 1.5 && los(); // spitters keep their distance
          let tx = p.x, tz = p.z;
          const rad = this.rad || 0.25;
          if (this.stuckT > 0) this.stuckT -= dt;
          if (this.sideT > 0) this.sideT -= dt;
          const direct = dist < 9 && (g.clearPath(this.pos.x, this.pos.z, p.x, p.z, rad * 0.8) || (dist < 3.5 && g.clearPath(this.pos.x, this.pos.z, p.x, p.z, 0.12))); // right next to you a thin gap is enough: no wandering off round the tiles
          if (this.stuckT > 0 || !direct) { // no straight way: follow the flow field
            this.navT = (this.navT || 0) - dt;
            if (this.navT <= 0 || !this.navP) { this.navT = 0.2; this.navP = g.pathPoint(this.pos.x, this.pos.z, rad * 0.8); }
            if (this.navP) { tx = this.navP.x; tz = this.navP.z; }
          } else this.navP = null;
          let ang = Math.atan2(tx - this.pos.x, tz - this.pos.z);
          ang = g.steer(this, ang, rad, Math.hypot(tx - this.pos.x, tz - this.pos.z));
          { // turn like a body, not a turret: a capped turn rate, and slowing to turn round instead of walking sideways
            const dA = Math.atan2(Math.sin(ang - this.face), Math.cos(ang - this.face)), mx = (this.runGait ? 6 : 3.5) * dt;
            this.face += clamp(dA * (1 - Math.exp(-7 * dt)), -mx, mx);
            this.turnK = clamp(1 - (Math.abs(dA) - 0.6) / 1.4, 0.25, 1);
          }
          const spd = this.turnK * this.speed * (this.state === 'lunge' ? 1.85 : 1) * (this.crawler ? 0.45 : 1) * (this.stag > 0 ? 0.15 : 1) * (this.glare > 0 ? 0.42 : 1) * (this.buff > 0 ? 1.5 : 1) * (this.slowT > 0 ? (this.boss ? 0.6 : 0.25) : 1) * (g.frozen > 0 ? (this.boss ? 0.6 : 0.3) : 1); // held by roots, or the Stopped Clock
          if (hold) this.face = lerpAngle(this.face, toTarget, 1 - Math.exp(-7 * dt));
          else if (dist > 0.75 * this.scale) g.moveCircle(this.pos, Math.sin(ang) * spd * dt, Math.cos(ang) * spd * dt, rad);
          this.anim += dt * spd * (this.runGait ? 2.0 : 3.4);
          this.stuckAcc = (this.stuckAcc || 0) + dt; // hardly moved for a while although it is trying to: go round the long way
          if (this.stuckAcc > 0.8) {
            if (this.lastX !== undefined && !hold && dist > 1.6 && spd > 0.4 && Math.hypot(this.pos.x - this.lastX, this.pos.z - this.lastZ) < 0.2) { this.stuckT = 1.8; this.side = -(this.side || 1); this.sideT = 1.8; this.navT = 0; }
            this.lastX = this.pos.x; this.lastZ = this.pos.z; this.stuckAcc = 0;
          }
          if (dist < 1.2 * this.scale && this.stag <= 0) { this.set('attack'); this.attackHit = false; if (Math.random() < 0.5) SS.Audio.screech(0.3, g.sp(this)); }
          break;
        }
        case 'attack':
          this.face = lerpAngle(this.face, toTarget, 1 - Math.exp(-10 * dt));
          if (!this.attackHit && this.st > 0.38) { this.attackHit = true; if (dist < 1.65 * this.scale) g.hurtTarget(tg.id, this.dmg, Math.sin(this.face) * (this.boss ? 4 : 0), Math.cos(this.face) * (this.boss ? 4 : 0)); }
          if (this.st > 0.85) this.set('chase');
          break;
        case 'windup': // telegraph before a boss ability
          this.face = lerpAngle(this.face, toTarget, 1 - Math.exp(-8 * dt));
          if (this.type === 'butcher' && this.ability === 'hook' && this.st > 0.75) { if (g.horde) g.horde.hook(this, tg); this.set('chase'); }
          else if (this.type === 'butcher' && this.st > 0.9) {
            this.chargeDir.set(Math.sin(this.face), 0, Math.cos(this.face)); this.set('charge'); g.zfx(this, 'charge');
          } else if (this.type === 'screamer' && this.st > 1.1) { g.bossScream(this); this.set('chase'); }
          else if (this.type === 'abom' && this.ability === 'leap' && this.st > 0.7) { // jump: land right next to the target
            const lx = p.x - (dx / (dist || 1)) * 1.1, lz = p.z - (dz / (dist || 1)) * 1.1;
            this.leapFrom = this.pos.clone(); this.leapTo = g.canStand(lx, lz, 0.4) ? new V3(lx, 0, lz) : new V3(p.x, 0, p.z);
            this.set('leap'); g.zfx(this, 'leap');
          } else if (this.type === 'abom' && this.st > 1.0) { g.abomSlam(this); this.set('stun'); }
          else if (this.type === 'stalker' && this.st > 0.35) { this.chargeDir.set(Math.sin(this.face), 0, Math.cos(this.face)); this.set('pounce'); }
          else if (this.type === 'bomber' && this.st > 0.65) { const c = new V3(); this.J.chest.getWorldPosition(c); this.damage(this.hp + 99999, 'body', c, UP, 1, 'self'); }
          break;
        case 'spit': // rear back and spit a glob of acid
          this.face = lerpAngle(this.face, toTarget, 1 - Math.exp(-10 * dt));
          if (!this.spat && this.st > 0.55) { this.spat = true; if (g.horde) g.horde.spit(this, tg, this.type === 'bloater'); }
          if (this.st > 0.95) { this.spat = false; this.set('chase'); }
          break;
        case 'pounce': { // a short, fast leap at you
          const sp = 9.5 * dt; g.moveCircle(this.pos, this.chargeDir.x * sp, this.chargeDir.z * sp, 0.25); this.anim += dt * 14;
          for (const t of g.targets()) if (Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z) < 1.15) { g.hurtTarget(t.id, Math.round(this.dmg * 1.2), this.chargeDir.x * 4, this.chargeDir.z * 4); this.set('attack'); this.attackHit = true; return; }
          if (this.st > 0.5) this.set('chase');
          break;
        }
        case 'leap': { // through the air...
          const k = Math.min(1, this.st / 0.65);
          this.pos.x = this.leapFrom.x + (this.leapTo.x - this.leapFrom.x) * k; this.pos.z = this.leapFrom.z + (this.leapTo.z - this.leapFrom.z) * k;
          if (k >= 1) { g.abomSlam(this); this.set('stun'); } // ...and the ground shakes where it lands
          break;
        }
        case 'wail':
          this.face = lerpAngle(this.face, toTarget, 1 - Math.exp(-6 * dt));
          if (!this.wailed && this.st > 0.7) { this.wailed = true; if (g.horde) g.horde.wail(this); }
          if (this.st > 2.6) { this.wailed = false; this.set('chase'); }
          break;
        case 'blink': // the bride is gone... and then she is right behind you
          if (this.st > 1.1) {
            const yaw = tg.yaw || 0, bx = Math.sin(yaw), bz = Math.cos(yaw); // the target looks along (-sin, -cos): behind is (+sin, +cos)
            for (let k = 0; k < 12; k++) {
              const a = k === 0 ? 0 : rand(-1.8, 1.8), d = rand(1.3, 2.0), ca = Math.cos(a), sa = Math.sin(a);
              const cx = p.x + (bx * ca - bz * sa) * d, cz = p.z + (bx * sa + bz * ca) * d;
              if (g.canStand(cx, cz, 0.3) && g.clearLine(p.x, p.z, cx, cz)) { this.pos.x = cx; this.pos.z = cz; break; }
            }
            this.face = Math.atan2(p.x - this.pos.x, p.z - this.pos.z);
            this.set('attack'); this.attackHit = false; g.zfx(this, 'appear');
          }
          break;
        case 'charge': { // straight-line dash; slams into walls, smashes into players
          const sp = 9 * dt, ox = this.pos.x, oz = this.pos.z;
          g.moveCircle(this.pos, this.chargeDir.x * sp, this.chargeDir.z * sp, 0.3);
          this.anim += dt * 18;
          for (const t of g.targets()) {
            if (Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z) < 1.35 * this.scale) {
              g.hurtTarget(t.id, Math.round(this.dmg * 1.5), this.chargeDir.x * 9, this.chargeDir.z * 9);
              this.set('stun'); g.zfx(this, 'slam'); return;
            }
          }
          if (Math.hypot(this.pos.x - ox, this.pos.z - oz) < sp * 0.3) { this.set('stun'); g.zfx(this, 'slam'); }
          else if (this.st > 1.4) this.set('chase');
          break;
        }
        case 'stun':
          if (this.st > 1.4) this.set('chase');
          break;
        default: this.set('chase');
      }
    }

    // Make It Rain (host): a zombie that sees money on the floor goes for it, drops to its knees and scrabbles for the coins
    greed(dt, dist) {
      const g = this.g, C = g.lure || g.cash; // (or the Dinner Bell: js/throw.js)
      this.atCash = false;
      if (C.t <= 0.4 || this.boss || this.crawler || this.quad || this.type === 'bride' || dist < 1.3) { this.greedy = false; return false; } // right next to you it bites instead
      const a = this.id * 2.4, ring = 0.55 + (this.id % 3) * 0.35, sx = C.x + Math.sin(a) * ring, sz = C.z + Math.cos(a) * ring, d = Math.hypot(sx - this.pos.x, sz - this.pos.z);
      if (!this.greedy) { if (d > 15 || !g.clearLine(this.pos.x, this.pos.z, C.x, C.z)) return false; this.greedy = true; }
      if (d < 0.3) { this.atCash = true; this.face = lerpAngle(this.face, Math.atan2(C.x - this.pos.x, C.z - this.pos.z), 1 - Math.exp(-5 * dt)); this.anim += dt; return true; }
      const rad = this.rad || 0.25, ang = g.steer(this, Math.atan2(sx - this.pos.x, sz - this.pos.z), rad, d);
      const dA = Math.atan2(Math.sin(ang - this.face), Math.cos(ang - this.face)), mx = (this.runGait ? 6 : 3.5) * dt;
      this.face += clamp(dA * (1 - Math.exp(-7 * dt)), -mx, mx);
      const spd = Math.min(d / Math.max(dt, 1e-3), this.speed * (this.runGait ? 1.1 : 1.5) * clamp(1 - (Math.abs(dA) - 0.6) / 1.4, 0.25, 1) * (this.stag > 0 ? 0.15 : 1) * (this.slowT > 0 ? 0.25 : 1));
      g.moveCircle(this.pos, Math.sin(ang) * spd * dt, Math.cos(ang) * spd * dt, rad);
      this.anim += dt * spd * (this.runGait ? 2.0 : 3.4);
      return true;
    }
    // Body pose, then the creepy extras on top: jaw, twitches, limp
    pose(dt = 0) { // (whatever it was doing melts into what it does now: js/blend.js)
      const J = this.J; if (!SS.Blend) return this.pose0(dt);
      SS.Blend.pre(J); this.pose0(dt);
      SS.Blend.post(J, this.root, this.state, (this.crawler ? 1 : 0) + (this.runGait ? 2 : 0) + (this.quad ? 4 : 0), this.gait === 'jerk' ? 0.08 : this.state === 'dead' ? 0.13 : this.state === 'attack' ? 0.16 : this.state === 'pounce' || this.state === 'charge' ? 0.12 : 0.28, dt);
    }
    pose0(dt) {
      if (this.basePose(dt) || this.state === 'dead') return;
      const g = this.g; if (g.life) g.life.overlay(this, this.J, dt); if (g.hap) g.hap.overlay(this, this.J, dt); if (g.emo) g.emo.overlay(this, this.J, dt); if (g.md && g.md.overlay) g.md.overlay(this, this.J, dt);
    }
    basePose(dt) { // (true: nothing goes on top of this one)
      if (this.kind && this.kind.pose && this.kind.pose(this, this.J, this.root, dt)) return true;
      if (this.gait === 'jerk' && this.state !== 'dead' && this.state !== 'rise' && !this.crawler) { // stop-motion: the body glides, the limbs snap from pose to pose
        this.holdT = (this.holdT || 0) - dt;
        if (this.holdT > 0) { const r = this.root; r.rotation.y = this.face; r.position.x = this.pos.x; r.position.z = this.pos.z; return true; }
        this.holdT = rand(0.05, 0.17) * (this.dist < 6 ? 0.7 : 1);
        if (this.dist < 7 && Math.random() < 0.12) SS.Audio.boneCrack(0.12, this.g.sp(this));
      }
      this.poseBody(dt);
      const J = this.J, alive = this.state !== 'dead';
      if (alive && this.kind && this.kind.overlay) this.kind.overlay(this, J, dt);
      if (alive) {
        const C = this.g.cash, on = !!(C && C.t > 0.4 && this.state === 'chase' && !this.boss && !this.crawler && !this.quad && (this.puppet ? Math.hypot(C.x - this.pos.x, C.z - this.pos.z) < 1.5 : this.atCash)); // (a co-op client goes by where it is)
        this.scrK = (this.scrK || 0) + ((on ? 1 : 0) - (this.scrK || 0)) * (1 - Math.exp(-9 * dt));
        if (this.scrK > 0.01) { // down on its knees, both hands clawing coins off the floor
          const k = this.scrK, t = this.jawT;
          J.hips.position.y = lerp(J.hips.position.y, 0.5, k); J.thL.rotation.x = lerp(J.thL.rotation.x, -0.15, k); J.thR.rotation.x = lerp(J.thR.rotation.x, -0.05, k);
          J.knL.rotation.x = lerp(J.knL.rotation.x, 1.75, k); J.knR.rotation.x = lerp(J.knR.rotation.x, 1.6, k);
          J.spine.rotation.x = lerp(J.spine.rotation.x, 0.75 + Math.sin(t * 6) * 0.05, k); J.head.rotation.x = lerp(J.head.rotation.x, 0.25, k);
          J.shL.rotation.x = lerp(J.shL.rotation.x, -0.55 + Math.sin(t * 13) * 0.45, k); J.shR.rotation.x = lerp(J.shR.rotation.x, -0.55 + Math.sin(t * 13 + 2.2) * 0.45, k);
          J.shL.rotation.z = lerp(J.shL.rotation.z, 0.15, k); J.shR.rotation.z = lerp(J.shR.rotation.z, -0.15, k);
          J.elL.rotation.x = lerp(J.elL.rotation.x, -0.5 - Math.max(0, Math.sin(t * 13)) * 0.4, k); J.elR.rotation.x = lerp(J.elR.rotation.x, -0.5 - Math.max(0, Math.sin(t * 13 + 2.2)) * 0.4, k);
        }
        this.fl = Math.max(0, this.fl - dt * 6); const f = this.fl * this.fl, P = this.flPart || 'body';
        if (f > 0.001) { // a hit knocks the part it struck
          if (P === 'head') { J.head.rotation.x -= 0.7 * f; J.head.rotation.z += 0.35 * f * this.flSide; }
          else if (P[0] === 'a') { const sh = J['sh' + P.slice(-1)]; sh.rotation.x += 0.6 * f; }
          else if (P[0] === 'l') J['th' + P.slice(-1)].rotation.x += 0.45 * f;
          else { J.spine.rotation.x -= 0.4 * f; J.spine.rotation.y += 0.35 * f * this.flSide; }
        }
        if (SS.ZAnim && !this.crawler && !this.quad && this.state !== 'rise') SS.ZAnim.stagger(this, J, dt); // a heavy hit: it reels its own way
        if (!this.quad && this.state !== 'rise' && this.state !== 'getup') { // the head turns to keep staring at you, further than a neck should go
          const lp = this.g.player.pos; let rel = Math.atan2(lp.x - this.pos.x, lp.z - this.pos.z) - this.face;
          rel = Math.atan2(Math.sin(rel), Math.cos(rel));
          const lim = this.gait === 'broken' || this.gait === 'jerk' ? 1.5 : this.gait === 'hunch' ? 0.6 : 1.1;
          const want = this.dist < 16 ? clamp(rel, -lim, lim) : 0;
          this.lookY += (want - this.lookY) * (1 - Math.exp(-(this.gait === 'jerk' ? 40 : 5) * dt));
          J.neck.rotation.y = this.lookY;
        }
        if (this.gait !== 'none' && !this.crawler && (this.state === 'chase' || this.state === 'stare')) { // seizures: the whole body shakes for a moment
          this.convT -= dt; if (this.convT <= 0) { this.convT = rand(5, 14); this.conv = rand(0.35, 0.7); }
          if (this.conv > 0) { this.conv -= dt; const t = this.jawT;
            J.spine.rotation.x += Math.sin(t * 47) * 0.1; J.spine.rotation.z += Math.sin(t * 39) * 0.08; J.head.rotation.x += Math.sin(t * 53) * 0.28; J.head.rotation.z += Math.sin(t * 61) * 0.22;
            J.shL.rotation.z += Math.sin(t * 43) * 0.3; J.shR.rotation.z += Math.sin(t * 37) * 0.3; }
        }
      }
      if (J.jaw) {
        let open = this.jawBase;
        if (!alive) open = 0.45;
        else if (this.state === 'stare') open = Math.min(0.75, 0.15 + this.st * 0.4); // the mouth slowly falls open
        else if (this.state === 'attack' || this.state === 'windup' || this.state === 'charge' || this.state === 'rise') open = Math.max(open, 0.5 + Math.sin(this.jawT * 30) * 0.05);
        else if (this.dist < 7) open += Math.max(0, Math.sin(this.jawT * 16)) * 0.3; // teeth snapping as it closes in
        else open += (Math.sin(this.jawT * 1.3) * 0.5 + 0.5) * 0.14;
        this.jawO = this.jawO === undefined || !dt ? open : lerp(this.jawO, open, 1 - Math.exp(-24 * dt)); J.jaw.rotation.x = this.jawO;
      }
      if (alive && this.state === 'getup') { this.g.nd.poseUp(this, J, dt); return; }
      if (!alive || this.crawler || this.quad || (this.kind && !this.kind.sew)) return;
      if (this.type === 'spitter' && this.state !== 'spit') J.spine.rotation.x += 0.3; // hunched over its swollen throat
      const tw = this.tw * this.tw;
      if (tw > 0.001) {
        const tk = this.gait === 'jerk' || this.gait === 'broken' ? 1.8 : 1;
        J.head.rotation.x += this.twx * tw * tk; J.head.rotation.z += this.twz * tw * tk;
        const sh = J['sh' + this.twArm]; sh.rotation.x -= 0.5 * tw; sh.rotation.z += (this.twArm === 'L' ? 0.3 : -0.3) * tw;
        J.spine.rotation.z += this.twz * 0.2 * tw;
      }
      if (this.limp && this.state === 'chase' && !this.runGait) { // drags its left leg behind
        const s = Math.sin(this.anim);
        J.thL.rotation.x *= 0.35; J.knL.rotation.x = 0.12; J.ftL.rotation.x = 0.22;
        J.hips.position.y -= Math.max(0, -s) * 0.05;
        J.hips.rotation.z += 0.07 + Math.max(0, -s) * 0.06; J.spine.rotation.z -= 0.1;
        J.head.rotation.z -= 0.15;
      }
      if (this.type === 'bride') { // hovering, head lolled to one side, gone when she blinks
        this.root.visible = this.state !== 'blink' || (this.st < 0.35 && Math.sin(this.st * 60) > 0);
        if (this.state !== 'rise') this.root.position.y = (0.14 + Math.sin(this.jawT * 1.7) * 0.05) * this.scale;
        J.head.rotation.z += 0.55; J.head.rotation.x += 0.15; if (J.veil) J.veil.rotation.set(-J.head.rotation.x * 0.8, 0, -J.head.rotation.z * 0.85 + Math.sin(this.jawT * 1.3) * 0.05);
        J.thL.rotation.x = 0.12; J.thR.rotation.x = 0.05; J.knL.rotation.x = 0.3; J.knR.rotation.x = 0.2;
        J.ftL.rotation.x = J.ftR.rotation.x = 0.8; // toes pointing down, legs dangling under the gown
      }
      if (this.type === 'abom' && J.xaL) { // the extra arms claw at the air, and rise with the others before a slam
        const up = this.state === 'windup' ? Math.min(1, this.st / 0.6) : 0;
        if (up > 0) { J.shL.rotation.set(-2.9 * up, 0, 0.35); J.shR.rotation.set(-2.9 * up, 0, -0.35); J.elL.rotation.x = J.elR.rotation.x = -0.3; }
        J.xaL.rotation.z = 2.0 + up * 0.5 + Math.sin(this.jawT * 3.1) * 0.25; J.xaR.rotation.z = -2.0 - up * 0.5 - Math.sin(this.jawT * 3.1 + 2) * 0.25;
        J.xeL.rotation.z = -1.69 + up * 0.9 + Math.sin(this.jawT * 4.3) * 0.4; J.xeR.rotation.z = 1.69 - up * 0.9 - Math.sin(this.jawT * 4.3 + 1.5) * 0.4;
        if (this.state === 'stun') { J.spine.rotation.x = 0.7; J.shL.rotation.set(-1.0, 0, 0.2); J.shR.rotation.set(-1.0, 0, -0.2); } // fists in the floor
      }
    }

    poseBody(dt = 0) {
      const J = this.J, r = this.root, a = this.anim, s = Math.sin(a), c = Math.cos(a);
      r.rotation.y = this.face;
      r.position.x = this.pos.x; r.position.z = this.pos.z;
      J.neck.rotation.set(0, 0, 0); J.chest.rotation.set(0, 0, 0); J.hips.position.x = 0; J.spine.rotation.y = 0; J.spine.rotation.z = 0; if (this.risen && this.state !== 'dead') r.rotation.z = 0;
      for (const k of ['L', 'R']) { J['ft' + k].rotation.set(0, 0, 0); J['th' + k].rotation.z = 0; J['th' + k].rotation.y = 0; }
      if (this.state === 'dead' && this.bisected) { // only the legs are left: they stand a moment, then fold
        const t = this.st, k = clamp((t - 0.5) / 0.6, 0, 1), e = k * k;
        J.thL.rotation.x = Math.sin(t * 9) * 0.06 * (1 - k); J.thR.rotation.x = -J.thL.rotation.x;
        J.knL.rotation.x = 1.2 * k; J.knR.rotation.x = 0.9 * k;
        r.rotation.x = this.fallDir * 1.4 * e; if (this.deadT <= 9) r.position.y = -0.35 * e * this.scale;
        return;
      }
      if (this.state === 'dead') {
        if (SS.ZAnim && SS.ZAnim.death(this, J, r)) return; // its own way of dying (js/zanims.js)
        const k = Math.min(1, this.st / 0.75), e = k * k;
        if (!this.crawler) { r.rotation.x = this.fallDir * 1.5 * e; if (this.deadT <= 9) r.position.y = 0.1 * e * this.scale; }
        J.shL.rotation.set(-0.4 * k, 0, 1.1 * k); J.shR.rotation.set(-0.4 * k, 0, -1.1 * k);
        J.elL.rotation.x = J.elR.rotation.x = -0.4 * k;
        J.thL.rotation.x = -0.2 * k; J.thR.rotation.x = 0.15 * k; J.knL.rotation.x = 0.3 * k; J.knR.rotation.x = 0.1 * k;
        J.head.rotation.z = 0.6 * k;
        J.knL.rotation.x += Math.sin(Math.min(1, this.st / 0.5) * Math.PI) * 0.7; // the knees go first
        if (this.st > 0.75) { const q = this.st - 0.75; J.head.rotation.x = Math.sin(q * 18) * Math.exp(-q * 6) * 0.35; } // the head bounces off the floor
        if (this.st > 1 && this.st < 8) { // nerves still firing: a leg kicks, a hand claws, the head jerks
          const fade = 1 - (this.st - 1) / 7, t = this.st + this.seed, g1 = Math.max(0, Math.sin(t * 1.7) - 0.75) * 4 * fade, g2 = Math.max(0, Math.sin(t * 2.3 + 1) - 0.8) * 5 * fade;
          J.thL.rotation.x += g1 * Math.sin(t * 31) * 0.3; J.knR.rotation.x += g1 * Math.sin(t * 27) * 0.3;
          J.shR.rotation.z -= g2 * Math.sin(t * 29) * 0.35; J.elL.rotation.x -= g2 * Math.abs(Math.sin(t * 23)) * 0.5; J.head.rotation.z += g2 * Math.sin(t * 41) * 0.15;
        }
        return;
      }
      if (this.state !== 'rise') r.position.y = 0;
      if (this.state === 'leap') r.position.y = Math.sin(clamp(this.st / 0.65, 0, 1) * Math.PI) * 2.6; // the abomination's jump
      if (this.quad && !this.crawler && this.state !== 'rise') { // the stalker: low on all fours, crouching before it pounces
        const crouch = this.state === 'windup' ? Math.min(1, this.st / 0.3) : 0, lunge = this.state === 'pounce';
        r.rotation.x = lunge ? 1.15 : 1.35 + crouch * 0.1; r.position.y = (0.22 - crouch * 0.08 + (lunge ? Math.sin(Math.min(1, this.st / 0.5) * Math.PI) * 0.5 : 0)) * this.scale;
        J.shL.rotation.set(lunge ? -3.0 : -2.5 + s * 0.7, 0, 0.3); J.shR.rotation.set(lunge ? -3.0 : -2.5 - s * 0.7, 0, -0.3);
        J.elL.rotation.x = -0.3 + Math.max(0, c) * 0.6; J.elR.rotation.x = -0.3 + Math.max(0, -c) * 0.6;
        J.head.rotation.x = -1.1; J.spine.rotation.x = 0;
        J.thL.rotation.x = 1.2 + s * 0.5; J.thR.rotation.x = 1.2 - s * 0.5; J.knL.rotation.x = 1.4 - Math.max(0, c) * 0.6; J.knR.rotation.x = 1.4 - Math.max(0, -c) * 0.6;
        if (this.state === 'attack' && SS.ZAnim) SS.ZAnim.attack(this, J, r); // rears up and rakes
        return;
      }
      if (this.crawler) {
        r.rotation.x = 1.3; r.position.y = 0.2 * this.scale;
        J.shL.rotation.set(-2.65 + s * 0.85, 0, 0.25); J.shR.rotation.set(-2.65 - s * 0.85, 0, -0.25); // one hand claws ahead, then drags the body after it
        J.elL.rotation.x = -0.35 + Math.max(0, c) * 0.8; J.elR.rotation.x = -0.35 + Math.max(0, -c) * 0.8;
        J.head.rotation.x = -1.0 + Math.sin(a * 0.5) * 0.08; J.head.rotation.z = this.tilt * 0.8; J.spine.rotation.x = 0; J.spine.rotation.z = s * 0.12; J.hips.rotation.z = -s * 0.08;
        J.thL.rotation.x = 0.2 + s * 0.15; J.thR.rotation.x = 0.2 - s * 0.15;
        if (this.state === 'attack') { const k = Math.sin(clamp(this.st / 0.6, 0, 1) * Math.PI); J.shL.rotation.x = J.shR.rotation.x = -2.6 + k * 0.8; }
        return;
      }
      r.rotation.x = 0;
      const run = this.runGait, still = this.state === 'windup' || this.state === 'stun' || this.state === 'spit' || this.state === 'wail';
      if (this.state === 'stare') { // stock-still, staring, the head tipping further and further over
        J.thL.rotation.x = J.thR.rotation.x = 0; J.knL.rotation.x = J.knR.rotation.x = 0.08; J.hips.position.y = 0.92; J.hips.rotation.set(0, 0, 0);
        J.spine.rotation.x = 0.1 + Math.sin(this.st * 1.3) * 0.02; J.spine.rotation.z = this.tilt * 0.3;
        J.head.rotation.x = 0.05; J.head.rotation.z = this.tilt + (this.tilt >= 0 ? 1 : -1) * Math.min(1.1, 0.2 + this.st * 0.45);
        J.shL.rotation.set(0.05, 0, 0.06); J.shR.rotation.set(0.05, 0, -0.06); J.elL.rotation.x = J.elR.rotation.x = -0.08;
        return;
      }
      if (this.state === 'spit') { // throat swells, head back... then forward
        const k = this.st, back = k < 0.5;
        J.spine.rotation.x = back ? -0.35 * (k / 0.5) : 0.45; J.head.rotation.x = back ? -0.7 : 0.55; J.head.rotation.z = this.tilt;
        J.shL.rotation.set(0.1, 0, 0.25); J.shR.rotation.set(0.1, 0, -0.25); J.elL.rotation.x = J.elR.rotation.x = -0.3;
        J.thL.rotation.x = J.thR.rotation.x = 0; J.knL.rotation.x = J.knR.rotation.x = 0.1; return;
      }
      if (this.state === 'wail') { // arms flung up, head thrown back, screaming at the ceiling
        const k = Math.min(1, this.st / 0.5), shiver = Math.sin(this.st * 40) * 0.05;
        J.shL.rotation.set(-2.5 * k, 0, 0.7 * k); J.shR.rotation.set(-2.5 * k, 0, -0.7 * k); J.elL.rotation.x = J.elR.rotation.x = -0.25;
        J.spine.rotation.x = -0.3 * k + shiver; J.head.rotation.x = -0.8 * k; J.head.rotation.z = shiver; return;
      }
      if (this.state === 'windup' && this.type === 'bomber') { // arms out, shaking, about to go off
        const k = Math.min(1, this.st / 0.3), shake = Math.sin(this.st * 60) * 0.08;
        J.shL.rotation.set(-0.7, 0, 1.3 * k); J.shR.rotation.set(-0.7, 0, -1.3 * k); J.elL.rotation.x = J.elR.rotation.x = -0.2;
        J.spine.rotation.x = -0.25 + shake; J.head.rotation.x = -0.6 + shake; J.thL.rotation.x = J.thR.rotation.x = 0; return;
      }
      const stride = still ? 0 : run ? (this.state === 'charge' ? 1.15 : 0.95) : 0.42, knee = run ? 1.5 : 0.7;
      J.thL.rotation.x = -s * stride; J.thR.rotation.x = s * stride;
      J.knL.rotation.x = Math.max(0, c) * knee * (still ? 0 : 1) + 0.08; J.knR.rotation.x = Math.max(0, -c) * knee * (still ? 0 : 1) + 0.08;
      J.hips.position.y = 0.95 - (run ? 0.07 : 0.03) + c * c * 0.03;
      J.hips.rotation.z = -c * 0.025; J.hips.rotation.y = -s * 0.04; J.hips.position.x = -c * 0.008; J.spine.rotation.y = s * 0.04; // weight over the planted leg, shoulders against the hips
      J.ftL.rotation.x = -s * stride * 0.7; J.ftR.rotation.x = s * stride * 0.7; // heel down, toes push off
      J.spine.rotation.x = (run ? 0.45 : 0.18) - (SS.ZAnim ? 0 : this.stag * 1.2); // (js/zanims.js poses the hit reactions)
      J.spine.rotation.z = this.tilt * 0.3 + s * 0.015;
      J.head.rotation.z = this.tilt; J.head.rotation.x = run ? -0.35 : -0.16 + Math.sin(a * 0.5) * 0.04;
      if (this.state === 'rise') { const q = this.st * 9; J.shL.rotation.set(-2.9 + Math.sin(q) * 0.45, 0, 0.3); J.shR.rotation.set(-2.7 - Math.sin(q) * 0.45, 0, -0.3); J.head.rotation.z = Math.sin(this.st * 7) * 0.4; J.head.rotation.x = -0.4; J.elL.rotation.x = J.elR.rotation.x = -0.3; return; }
      if (this.state === 'windup') {
        const k = Math.min(1, this.st / 0.5), shake = Math.sin(this.st * 50) * 0.04;
        if (this.type === 'screamer') { // arms flung wide, head thrown back
          J.shL.rotation.set(-1.3 * k, 0, 1.2 * k); J.shR.rotation.set(-1.3 * k, 0, -1.2 * k); J.elL.rotation.x = J.elR.rotation.x = -0.2;
          J.spine.rotation.x = -0.25 * k; J.head.rotation.x = -0.7 * k + shake; J.head.rotation.z = shake;
        } else { // cleaver raised high
          J.shR.rotation.set(-2.9 * k, 0, 0.2); J.elR.rotation.x = -0.8 * k; J.shL.rotation.set(-1.1 * k, 0, -0.3); J.elL.rotation.x = -0.4;
          J.spine.rotation.x = -0.15 * k + shake; J.head.rotation.x = -0.3 * k;
        }
        return;
      }
      if (this.state === 'charge') { J.spine.rotation.x = 0.65; J.head.rotation.x = -0.6; J.shL.rotation.set(0.7, 0, 0.3); J.shR.rotation.set(-1.6, 0, -0.2); J.elL.rotation.x = J.elR.rotation.x = -0.6; return; }
      if (this.state === 'stun') {
        J.spine.rotation.x = 0.55 + Math.sin(this.st * 3) * 0.05; J.head.rotation.x = 0.6; J.head.rotation.z = Math.sin(this.st * 2) * 0.3;
        J.shL.rotation.set(0.15, 0, 0.1); J.shR.rotation.set(0.15, 0, -0.1); J.elL.rotation.x = J.elR.rotation.x = -0.1; return;
      }
      if (this.state === 'attack') {
        if (SS.ZAnim && SS.ZAnim.attack(this, J, r)) return; // each kind attacks its own way (js/zanims.js)
        const t = this.st, x = t < 0.3 ? lerp(-1.4, -2.6, t / 0.3) : t < 0.48 ? lerp(-2.6, -0.6, (t - 0.3) / 0.18) : lerp(-0.6, -1.3, Math.min(1, (t - 0.48) / 0.37));
        J.shL.rotation.set(x, 0, -0.15); J.shR.rotation.set(x - 0.15, 0, 0.15); J.elL.rotation.x = J.elR.rotation.x = -0.2;
        J.spine.rotation.x = 0.25 + (t > 0.3 && t < 0.5 ? 0.25 : 0);
        J.head.rotation.x = t > 0.28 && t < 0.55 ? 0.45 : -0.15; // the head darts in to bite
        return;
      }
      if (run) {
        if (this.runStyle === 'flail') { // arms thrown out ahead, clawing the air, head thrashing
          J.shL.rotation.set(-1.6 + s * 1.0, 0, 0.35 + Math.sin(a * 1.7) * 0.25); J.shR.rotation.set(-1.6 - s * 1.0, 0, -0.35 - Math.sin(a * 1.3) * 0.25); J.elL.rotation.x = -0.4 + c * 0.3; J.elR.rotation.x = -0.4 - c * 0.3;
          J.head.rotation.z += Math.sin(a * 2.3) * 0.35; J.head.rotation.x = -0.2 + Math.sin(a * 3.1) * 0.15;
        } else if (this.runStyle === 'feral') { // low, bent over, arms trailing, face up at you
          J.spine.rotation.x = 0.85; J.head.rotation.x = -1.0; J.shL.rotation.set(0.7 + s * 0.5, 0, 0.3); J.shR.rotation.set(0.7 - s * 0.5, 0, -0.3); J.elL.rotation.x = J.elR.rotation.x = -0.5;
          J.knL.rotation.x += 0.25; J.knR.rotation.x += 0.25; J.hips.position.y -= 0.08;
        } else { J.shL.rotation.set(s * 0.9 - 0.2, 0, 0.15); J.shR.rotation.set(-s * 0.9 - 0.2, 0, -0.15); J.elL.rotation.x = J.elR.rotation.x = -1.3; J.head.rotation.z += Math.sin(a * 2.7) * 0.2; }
      }
      else if (this.armsUp && this.type !== 'butcher') { J.shL.rotation.set(-1.35 + Math.sin(a * 0.5) * 0.04, 0, -0.08); J.shR.rotation.set(-1.42 - Math.sin(a * 0.5 + 1) * 0.04, 0, 0.08); J.elL.rotation.x = -0.25; J.elR.rotation.x = -0.12; }
      else { J.shL.rotation.set(s * 0.1 + 0.1, 0, 0.1); J.shR.rotation.set(-s * 0.1 + 0.1, 0, -0.1); J.elL.rotation.x = -0.2 - Math.max(0, -s) * 0.08; J.elR.rotation.x = -0.2 - Math.max(0, s) * 0.08; } // arms hanging dead, barely moving
      if (!run && this.state === 'chase') this.gaitPose(J, a, s, c, dt);
    }
    // the ways the dead walk
    gaitPose(J, a, s, c, dt) {
      const G = this.gait, close = this.dist < 3.2;
      J.head.rotation.z += -c * 0.02; J.head.rotation.x += Math.abs(c) * 0.02; // the head lolls with each step
      if (G === 'broken') { // a snapped neck: the head hangs on its shoulder... until you come close and it snaps up to look at you
        const want = this.dist < 4.5 ? 1 : 0;
        if (want && this.snapK < 0.15 && !this.snapped) { this.snapped = true; SS.Audio.boneCrack(0.4, this.g.sp(this)); }
        if (!want) this.snapped = false;
        this.snapK += (want - this.snapK) * (1 - Math.exp(-(want ? 14 : 1.5) * dt));
        const hang = 1 - this.snapK;
        J.neck.rotation.z = this.neckSide * 0.25 * hang; J.head.rotation.z = this.neckSide * (0.7 * hang + 0.15) + s * 0.05 * hang; J.head.rotation.x = 0.35 * hang + Math.abs(c) * 0.15 * hang;
        const lim = this.neckSide > 0 ? 'L' : 'R', sh = J['sh' + lim]; // the arm on that side hangs out of its socket, swinging like a pendulum
        sh.rotation.set(Math.sin(a + 0.8) * 0.12, 0, (lim === 'L' ? 1 : -1) * 0.04); J['el' + lim].rotation.x = -0.05;
        J.ftR.rotation.y = 0.5; J.thR.rotation.z = 0.1; // walking on a turned-in foot
      } else if (G === 'hunch') { // folded over at the waist, arms dragging, face craned up at you
        J.spine.rotation.x = 0.95 + Math.abs(c) * 0.05; J.chest.rotation.x = 0.3; J.neck.rotation.x = -0.35; J.head.rotation.x = -1.15;
        J.knL.rotation.x += 0.35; J.knR.rotation.x += 0.35; J.thL.rotation.x -= 0.3; J.thR.rotation.x -= 0.3; J.hips.position.y -= 0.1;
        J.shL.rotation.set(-1.2 + s * 0.12, 0, 0.12); J.shR.rotation.set(-1.2 - s * 0.12, 0, -0.12); J.elL.rotation.x = J.elR.rotation.x = -0.1;
      } else if (G === 'stagger') { // knock-kneed, one foot twisted under, lurching from side to side
        J.hips.rotation.z = -c * 0.06; J.spine.rotation.z += c * 0.07; J.head.rotation.z += -c * 0.08;
        J.thL.rotation.z = -0.1; J.thR.rotation.z = 0.12; J.ftL.rotation.y = 0.6; J.ftL.rotation.z = 0.3; J.thL.rotation.x *= 0.6;
        J.shL.rotation.z = 0.5 + Math.sin(a * 1.3) * 0.05; J.shR.rotation.z = -0.45 - Math.sin(a * 1.1) * 0.05; J.shL.rotation.x = -0.4 + Math.sin(a * 2.1) * 0.05; J.shR.rotation.x = -0.35;
        this.stumT -= dt; if (this.stumT <= 0) { this.stumT = rand(3, 7); this.stum = 0.6; }
        if (this.stum > 0) { this.stum -= dt; const k = Math.sin((1 - this.stum / 0.6) * Math.PI); J.spine.rotation.x += 0.6 * k; J.knL.rotation.x += 0.9 * k; J.shL.rotation.x -= 1.2 * k; J.shR.rotation.x -= 1.0 * k; }
      } else if (G === 'jerk') { J.spine.rotation.y += Math.sin(a * 0.7 + this.seed) * 0.1; J.shL.rotation.x -= Math.max(0, Math.sin(a * 0.3 + this.seed)) * 1.2; }
      else if (G === 'reach') { J.shL.rotation.x += Math.sin(this.jawT * 23) * 0.03; J.shR.rotation.x += Math.sin(this.jawT * 19) * 0.03; } // hands trembling
      // close enough to grab: the arms come up for you, clawing
      this.reachK += ((close && G !== 'hunch' ? 1 : 0) - this.reachK) * (1 - Math.exp(-5 * dt));
      if (this.reachK > 0.01) {
        const k = this.reachK, t = this.jawT;
        J.shL.rotation.x = lerp(J.shL.rotation.x, -1.45 + Math.sin(t * 7) * 0.18, k); J.shR.rotation.x = lerp(J.shR.rotation.x, -1.5 + Math.sin(t * 7 + 2) * 0.18, k);
        J.shL.rotation.z = lerp(J.shL.rotation.z, -0.12, k); J.shR.rotation.z = lerp(J.shR.rotation.z, 0.12, k); J.elL.rotation.x = lerp(J.elL.rotation.x, -0.3, k); J.elR.rotation.x = lerp(J.elR.rotation.x, -0.3, k);
      }
    }
  }

  // =========================== Match ===========================
  class Game {
    constructor(renderer, map, opts) {
      this.renderer = renderer; this.map = map; this.opts = opts || {};
      this.net = this.opts.net || null; this.isHost = !this.net || this.net.isHost; this.myId = this.net ? this.net.myId : 'h';
      this.sv = SS.Save.data; this.upg = this.sv.upg;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.05, 80);
      this.camera.rotation.order = 'YXZ';
      this.indoor = map.theme.style === 'indoor';
      this.fx = new SS.FX(this.scene, this);
      this.zbatch = SS.ZBatch ? new SS.ZBatch(this) : null; // the dead are drawn in batches (js/zbatch.js)
      this.skinFx = SS.SkinFX ? new SS.SkinFX(this) : null; // weapon-skin kill effects (js/skins.js)
      this.wonder = SS.Wonder ? new SS.Wonder(this) : null; // wonder weapon shots and effects
      SS.Audio.setRoom(map.theme.style === 'indoor' ? 'indoor' : 'outdoor');
      this.rc = new THREE.Raycaster();
      this.keys = {}; this.zombies = []; this.zmap = {}; this.loot = []; this.lamps = []; this.remotes = {};
      this.seenTypes = {}; this.zid = 1; this.lid = 1; this.sendT = 0; this.snapT = 0; this.reviveT = 0;
      this.marks = {}; this.spec = null; this.specT = 0; this._mk = new V3(); this._mk2 = new V3(); // co-op: revive markers, spectating
      this.wave = 0; this.phase = 'break'; this.phaseT = 7; this.toSpawn = 0; this.spawnT = 0; this.leftCount = 0;
      this.kills = 0; this.headshots = 0; this.points = 0;
      this.mode = SS.modeFor(this.opts, this.net); this.cu = this.mode.cu || null; this.mut = null; this.hexes = []; /* cu: what a custom game multiplies (js/custom.js) */ this.rouletteT = 15; this.ggLevel = 0; this.ggKills = 0;
      this.fury = 0; this.bounty = 0; this.frozen = 0; this.bottomless = 0; this.ads = 0; this.adsHeld = false; this.firing = false; this.triggerFresh = false;
      this.shake = 0; this.hurtFx = 0; this.paused = false; this.over = false; this.endT = 0; this.reported = false;
      this.clock = 0; this.flowT = 0; this.screamT = rand(15, 30); this.heartT = 0; this.screamFx = 0;
      this.view = SS.settings().view === 'first' ? 'first' : 'third';
      // camera feel: bob amplitude, roll, recoil kick springs, fov punch, smoothed follow, weapon sway
      this.camFx = { amp: 0, roll: 0, kickP: 0, kickY: 0, kickR: 0, fovPunch: 0, sprint: 0, lastYaw: 0, follow: new V3(), swayX: 0, swayY: 0, lookDX: 0, lookDY: 0, vmKick: 0, vmKickR: 0, landY: 0, landV: 0, vmJump: 0 };
      this.pulseCd = 0; this.pulses = [];
      this.specials = SS.Specials ? new SS.Specials(this) : null; // melee specials (js/specials.js)
      this.parse(); const pre = new Set(this.scene.children); this.buildWorld(); this.buildPlayer(); this.buildDecor(); this.buildCollision(pre); this.buildViewmodel();
      this.lod = SS.Lod ? new SS.Lod(this, pre) : null; // far-off small things: no shadow, and on lower settings not drawn (js/lod.js)
      this.amb = SS.Ambience ? new SS.Ambience(this) : null; // small touches on every map, in the air and on the floor (js/ambience.js)
      this.box = this.boxSpots.length && SS.MysteryBox && !this.mode.noBox ? new SS.MysteryBox(this) : null; // the Mystery Box
      const BARE = !!map.bare; /* (Nowhere: nothing is sold there, hidden there or walks about there: js/nowhere.js) */ this.wallbuys = SS.WallBuys && !this.mode.noWall && !BARE ? new SS.WallBuys(this) : null; // melee weapons on the walls
      this.eggs = SS.Eggs && !BARE ? new SS.Eggs(this) : null; // one small secret hidden on every map (js/eggs.js)
      this.perks = SS.Perks && !BARE ? new SS.Perks(this) : null; // perk drink machines (js/perks.js)
      this.forge = SS.Forge && !BARE ? new SS.Forge(this) : null; // The Witching Hour: every map's quest, and the machine that forges weapons once it is done (js/forge.js)
      this.quest = SS.Quest && !BARE ? new SS.Quest(this) : null; // the Way Out: every map's long quest, its boss and its ending (js/quest.js, js/ways.js)
      this.points += 500 * (this.upg.nest || 0); // Nest Egg (menu perk): you start with points in your pocket
      this.charm = SS.Market && !this.mode.unranked ? SS.Market.takeCharm() : null; // the omamori you carry is used up now (js/market.js)
      if (this.charm === 'choju') { this.player.maxHp += 50; this.player.hp += 50; }
      this.market = SS.MatchMarket && !BARE ? new SS.MatchMarket(this) : null; // the Night Peddler, his wares, spray tags (js/market.js)
      this.horde = SS.Horde ? new SS.Horde(this) : null; // acid spit, bomber blasts, boss tricks
      this.nd = SS.NewDead ? new SS.NewDead(this) : null; // bodies that get up again, strings, wards, coffins (js/newdead.js)
      this.pact = this.mode.id === 'pact' && SS.Pacts ? new SS.Pacts(this) : null; // Blood Pact mode: pacts and the kill combo (js/pacts.js)
      this.sky = SS.Sky ? SS.Sky.build(this) : null; // every map's own sky, and windows onto it indoors (js/skies.js; after the wall weapons and perks, so windows keep clear of them)
      this.md = SS.ModeRun ? SS.ModeRun.make(this) : null; // Till Dawn, Followed, One Bullet... modes with rules of their own (js/modes.js)
      this.hap = SS.Happen && !BARE ? new SS.Happen(this) : null; // doors, funerals, a fiddler, somebody who calls for help (js/happenings.js)
      this.life = SS.Life && !BARE ? new SS.Life(this) : null; // rats, crows, flies, and the bad habits of the dead (js/life.js)
      this.thr = SS.Throw ? new SS.Throw(this) : null; // what you throw (js/throw.js)
      this.talk = SS.Talk ? new SS.Talk(this) : null; // what you say, and how you sound (js/chatter.js)
      this.pets = SS.Pets ? new SS.Pets(this) : null; // whoever follows you around (js/pets.js)
      this.emo = SS.Emotes ? new SS.Emotes(this) : null; // the emote wheel (js/emotes.js)
      this.won = null; { const l = document.querySelector('#hud .wave .wl'); if (l) l.textContent = (this.md && this.md.label) || 'WAVE'; }
      this.fuse = SS.Fuse && SS.Fuse.enabled ? new SS.Fuse(this) : null; // the map's small things, baked together (js/turbo.js)
      this.camFx.follow.copy(this.player.pos); this.camFx.lastYaw = this.player.yaw;
      if (this.net) for (const id in this.net.players) if (id !== this.myId) this.addRemote(id);
      this.computeFlow();
      $('popups').innerHTML = ''; $('screenBlood').innerHTML = ''; $('toast').classList.remove('show'); // (its animation starts over when the HUD comes back)
      this.message(map.name, (this.mode.id !== 'classic' ? this.mode.name.toUpperCase() + ' · ' : '') + (this.net ? `Co-op · ${Object.keys(this.net.players).length} players · stay together.` : 'Survive as long as you can.'));
      if (map.home) this.message(map.name, 'Nothing gets in here.');
      if (this.mode.id === 'gungame') this.gunGame(0);
      if (this.md) this.md.start();
      const ranked = !this.mode.unranked; if (SS.Almost && ranked) SS.Almost.start(this); // how your records stood before this match (js/almost.js)
      if (SS.Prog && ranked) SS.Prog.start(this); // rank, contracts and medals (js/progress.js)
      if (SS.Boards) SS.Boards.start(this); // a place on the leaderboards, if you are signed in (js/boards.js)
      if (SS.Mastery && ranked) SS.Mastery.start(this); if (SS.Chain) SS.Chain.start(this); // weapon levels and camos (js/mastery.js), the kill chain (js/chain.js)
      if (this.charm) { const k = SS.Market.charm(this.charm); setTimeout(() => { if (!this.over && k) this.toast(k.kanji + ' Omamori · ' + k.name + ': ' + k.desc); }, 4200); }
    }
    get players() { return this.md && this.md.heads ? this.md.heads : this.net ? Math.max(1, Object.keys(this.net.players).length) : 1; }

    // ---------------- grid helpers ----------------
    parse() {
      const rows = this.map.grid, cols = Math.max(...rows.map((r) => r.length));
      this.grid = rows.map((r) => r.padEnd(cols, '#')); this.cols = cols; this.rows = rows.length;
      this.spawns = []; this.items = []; this.floors = []; this.boxSpots = []; this.start = { c: 1, r: 1 };
      this.lowX = this.map.low || {}; // a map's own blocking props: { char: [bullet height, radius or null for the whole tile] }
      for (let r = 0; r < this.rows; r++) for (let c = 0; c < cols; c++) {
        const ch = this.grid[r][c];
        if (ch === 'P') this.start = { c, r };
        if (ch === 'G') this.spawns.push({ c, r });
        if (ch === '?') this.boxSpots.push({ c, r });
        if ('FHLSdTG#hjkgcvpbfxwml'.includes(ch)) this.items.push({ ch, c, r });
        if ('.PG=-,'.includes(ch)) this.floors.push({ c, r });
      }
      // locked doors ('O') and cracked walls ('Q') are solid until they are bought open or broken down
      this.doors = []; this.secrets = [];
      for (let r = 0; r < this.rows; r++) for (let c = 0; c < cols; c++) {
        const ch = this.grid[r][c];
        if (ch === 'O') { const d = (this.map.doors || []).find((x) => x[0] === c && x[1] === r) || [c, r, 750, 'Door']; this.doors.push({ i: this.doors.length, c, r, cost: d[2], name: d[3], area: d[4] || '', open: false }); this.setTile(c, r, '#'); }
        else if (ch === 'Q') { this.secrets.push({ i: this.secrets.length, c, r, hp: 450, broken: false }); this.setTile(c, r, '#'); }
      }
      // Which tiles are under a roof (house and shop interiors)
      this.interior = new Uint8Array(this.rows * cols);
      for (let r = 0; r < this.rows; r++) for (let c = 0; c < cols; c++) if (!SOLID.includes(this.grid[r][c]) && this.floorType(c, r) === ',') this.interior[r * cols + c] = 1;
      // stairs and ladders ('^'): step onto one and you come out at the other end of its pair (another floor, or under the street)
      this.links = null; this.arrive = {}; this.stairUp = {};
      if (this.map.links) {
        this.links = {};
        for (const [c1, r1, c2, r2, dir] of this.map.links) {
          const a = r1 * cols + c1, b = r2 * cols + c2;
          this.links[a] = b; this.links[b] = a; this.stairUp[a] = dir === 'u'; this.stairUp[b] = dir !== 'u';
        }
        for (const k in this.links) this.arrive[k] = this.stairExit(k % cols, Math.floor(k / cols));
      }
    }
    setTile(c, r, ch) { this.grid[r] = this.grid[r].slice(0, c) + ch + this.grid[r].slice(c + 1); }
    // what your feet are on, for the sound of your footsteps
    surfaceAt(x, z) {
      const c = Math.round(x / S), r = Math.round(z / S), fl = this.map.theme.floor;
      if (this.tile(c, r) === 'n') return 'metal';
      const own = this.town && this.town.surface && this.town.surface(c, r); if (own) return own;
      if (this.isRoofed(x, z)) return fl === 'wood' ? 'wood' : fl === 'abattoir' || fl === 'hadal' ? 'wet' : 'tile';
      const ft = this.floorType(c, r);
      if (ft === '=' || ft === '-') return 'stone';
      return fl === 'grass' ? 'dirt' : 'gravel';
    }
    // where you step off a staircase, facing away from it (the open tile in front of it)
    stairExit(c, r) {
      let best = null;
      for (const [dc, dr] of DIR4) {
        const nc = c + dc, nr = r + dr; if (!this.walk(nc, nr) || this.tile(nc, nr) === '^') continue;
        const back = SOLID.includes(this.tile(c - dc, r - dr)); // the wall the stairs run into
        if (!best || (back && !best.back)) best = { nc, nr, dc, dr, back };
      }
      if (!best) best = { nc: c, nr: r + 1, dc: 0, dr: 1 };
      return { x: best.nc * S, z: best.nr * S, yaw: Math.atan2(-best.dc, -best.dr), dc: best.dc, dr: best.dr };
    }
    // opening a locked door or breaking a cracked wall turns that tile into floor
    clearTile(c, r) {
      const roofed = DIR4.some(([dc, dr]) => this.interior[(r + dr) * this.cols + c + dc]);
      this.setTile(c, r, roofed ? ',' : '.'); this.interior[r * this.cols + c] = roofed ? 1 : 0;
      if (this.cg) { this.cgTile(c, r, 0); this.cgDist(); this.navAround(c, r); }
      if (this.isHost) this.flowT = 0; // the horde finds the new way at once
    }
    // taking the stairs: the screen goes black while the view sinks (or rises), then you are on the other floor
    useStairs(i) {
      this.player.jy = this.player.vy = 0;
      this.stair = { t: 0, from: i, to: this.links[i], up: !!this.stairUp[i], moved: false };
      this.firing = false; this.adsHeld = false;
      SS.Audio.stairs(this.stair.up, this.tile(Math.round(this.player.pos.x / S), Math.round(this.player.pos.z / S)) === '^' && !this.isRoofed(this.player.pos.x, this.player.pos.z));
    }
    updateStairs(dt) {
      const s = this.stair, p = this.player; s.t += dt;
      if (!s.moved && s.t >= STAIR_OUT) {
        s.moved = true; const a = this.arrive[s.to];
        p.pos.set(a.x, 0, a.z); p.yaw = a.yaw; p.pitch = 0; p.knock.set(0, 0, 0);
        this.camFx.follow.copy(p.pos); this.camFx.lastYaw = p.yaw;
        if (this.onViewChange) this.onViewChange(); // a hard cut: no motion blur across it
        if (this.isHost) this.flowT = 0;
      }
      const k = s.t < STAIR_OUT ? s.t / STAIR_OUT : Math.max(0, 1 - (s.t - STAIR_OUT) / STAIR_IN);
      $('blackout').style.opacity = k.toFixed(3);
      if (s.t >= STAIR_OUT + STAIR_IN) { this.stair = null; $('blackout').style.opacity = 0; }
    }
    // ---------------- locked doors (pay to open) and cracked walls (break them) ----------------
    updateDoors() {
      this.doorNear = null; if (!this.doors.length || this.isOut()) return;
      const p = this.player; let bd = 2.1; // standing right in front of it, on either side
      for (const d of this.doors) { if (d.open) continue; const dist = Math.hypot(d.c * S - p.pos.x, d.r * S - p.pos.z); if (dist < bd) { bd = dist; this.doorNear = d; } }
    }
    buyDoor(d) {
      if (this.points < d.cost) { this.toast(`NEED ${d.cost} POINTS`); SS.Audio.dry(); return; }
      this.points -= d.cost; this.openDoor(d.i); if (SS.Prog) SS.Prog.ev(this, { k: 'door' });
      if (this.net) this.net.send({ t: 'door', i: d.i });
    }
    openDoor(i) {
      const d = this.doors[i]; if (!d || d.open) return;
      if (d.area) { // an area is paid for once: every door into it opens (the ones far off without a sound)
        this.toast(`${d.area.toUpperCase()} IS OPEN`);
        for (const q of this.doors) if (q !== d && q.area === d.area && !q.open) { q.open = true; this.clearTile(q.c, q.r); if (this.town && this.town.openDoor) this.town.openDoor(q); }
      }
      d.open = true; this.clearTile(d.c, d.r);
      if (this.town && this.town.openDoor) this.town.openDoor(d);
      if (SS.WorldFx) SS.WorldFx.doorOpen(this, d); // dust from the frame
      const p = this.player; SS.Audio.doorOpen(clamp(1.2 - Math.hypot(d.c * S - p.pos.x, d.r * S - p.pos.z) / 30, 0.1, 1), { x: d.c * S, y: 1.4, z: d.r * S });
    }
    hitWall(point, normal, dmg) { // bullets, swings and stabs wear a cracked wall down
      const c = Math.round((point.x - normal.x * 0.35) / S), r = Math.round((point.z - normal.z * 0.35) / S);
      const s = this.secrets.find((q) => !q.broken && q.c === c && q.r === r); if (!s) return;
      s.hp -= dmg;
      if (this.town && this.town.crackSecret) this.town.crackSecret(s, point, normal);
      if (s.hp <= 0) { this.breakSecret(s.i); if (this.net) this.net.send({ t: 'sec', i: s.i }); }
    }
    breakSecret(i) {
      const s = this.secrets[i]; if (!s || s.broken) return;
      s.broken = true; this.clearTile(s.c, s.r);
      if (this.town && this.town.breakSecret) this.town.breakSecret(s);
      const p = this.player, near = Math.hypot(s.c * S - p.pos.x, s.r * S - p.pos.z) < 14;
      SS.Audio.crumble(near ? 1 : 0.3, { x: s.c * S, y: 1.4, z: s.r * S });
      if (near) { this.toast('A HIDDEN ROOM'); this.shake = Math.max(this.shake, 0.35); }
    }
    // Ground type of a tile; props and spawns take the ground of their neighbours
    floorType(c, r) {
      const ch = this.tile(c, r);
      if ('.=-,'.includes(ch)) return ch;
      const w = {};
      for (const [dc, dr] of DIR4) { const n = this.tile(c + dc, r + dr); if ('.=-,'.includes(n)) w[n] = (w[n] || 0) + (n === '.' ? 1 : 2.1); }
      let best = '.', bw = 0;
      for (const k in w) if (w[k] > bw) { bw = w[k]; best = k; }
      return best;
    }
    isRoofed(x, z) {
      if (this.indoor) return true;
      const c = Math.round(x / S), r = Math.round(z / S);
      return r >= 0 && c >= 0 && r < this.rows && c < this.cols && this.interior[r * this.cols + c] === 1;
    }
    tile(c, r) { return r < 0 || c < 0 || r >= this.rows || c >= this.cols ? '#' : this.grid[r][c]; }
    tileAt(x, z) { return this.tile(Math.round(x / S), Math.round(z / S)); }
    walk(c, r) { const ch = this.tile(c, r); return !SOLID.includes(ch) && !LOW.includes(ch) && ch !== 'T' && !this.lowX[ch]; }
    blocked(x, z) { // is this spot inside something solid?
      const g = this.cg;
      if (g) {
        const i = Math.floor((x - g.x0) * g.res), j = Math.floor((z - g.z0) * g.res);
        if (i < 0 || j < 0 || i >= g.w || j >= g.h || g.solid[j * g.w + i]) return true;
      } else { // (only while the map is still being built) walls block their whole tile, props a circle round the tile centre
        const c = Math.round(x / S), r = Math.round(z / S), ch = this.tile(c, r);
        if (SOLID.includes(ch)) return true;
        const X = this.lowX[ch];
        if (LOW.includes(ch) || ch === 'T' || X) { const R = X ? X[1] : PROP_R[ch]; if (R == null || Math.hypot(x - c * S, z - r * S) < R) return true; }
      }
      if (this.blockers) for (const b of this.blockers) if ((x - b.x) ** 2 + (z - b.z) ** 2 < b.r * b.r) return true; // a secret's prop stands in the way
      return false;
    }
    wallAt(x, z) { return SOLID.includes(this.tileAt(x, z)); }
    camBlocked(x, z) { // walls, trees, and anything as tall as you: soda machines, cupboards, lockers (js: cgTall)
      const t = this.tileAt(x, z); if (SOLID.includes(t) || t === 'T') return true;
      if (this.perks && this.perks.list) for (const m of this.perks.list) { if (Math.abs(m.x - x) < (m.fx ? 0.5 : 0.72) && Math.abs(m.z - z) < (m.fx ? 0.72 : 0.5)) return true; } /* (these are put down after the grid is made) */
      const g = this.cg; if (!g || !g.tall) return false; const i = Math.floor((x - g.x0) * g.res), j = Math.floor((z - g.z0) * g.res); return i >= 0 && j >= 0 && i < g.w && j < g.h && g.tall[j * g.w + i] === 1;
    }

    // ---------------- collision ----------------
    // Hitboxes come from what is really drawn. When a map is built, every solid surface between knee and shoulder
    // height is flattened onto a fine grid (8 cells a metre), small closed pockets inside props are filled in, and a
    // signed distance field over the grid says how far any spot is from the nearest solid thing. Players and zombies
    // are circles pushed back out along that field, so they slide round props, trees and wall corners instead of
    // sticking to them, and zombies can feel a prop coming before they walk into it.
    buildCollision(pre) {
      const R = CG_RES, per = S * R, W = this.cols * per, H = this.rows * per, N = W * H, x0 = -S / 2, z0 = -S / 2, hc = 0.5 / R;
      const solid = new Uint8Array(N), tall = new Uint8Array(N), T0 = 1.35, T1 = 1.85; // tall: what stands in the way of a camera at head height
      this.cg = { res: R, per, w: W, h: H, x0, z0, solid, dist: new Float32Array(N), sq: new Float32Array(N) };
      for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) if (SOLID.includes(this.grid[r][c])) this.cgTile(c, r, 1);
      // 1. the props: every triangle of every solid mesh, clipped to the band a body takes up, flattened onto the grid
      const PX = new Float64Array(8), PY = new Float64Array(8), PZ = new Float64Array(8), QX = new Float64Array(8), QY = new Float64Array(8), QZ = new Float64Array(8);
      const clip = (n, lim, above) => { // Sutherland-Hodgman against one horizontal plane
        let m = 0;
        for (let a = 0; a < n; a++) {
          const b = (a + 1) % n, ia = above ? PY[a] >= lim : PY[a] <= lim, ib = above ? PY[b] >= lim : PY[b] <= lim;
          if (ia) { QX[m] = PX[a]; QY[m] = PY[a]; QZ[m] = PZ[a]; m++; }
          if (ia !== ib) { const t = (lim - PY[a]) / (PY[b] - PY[a]); QX[m] = PX[a] + (PX[b] - PX[a]) * t; QY[m] = lim; QZ[m] = PZ[a] + (PZ[b] - PZ[a]) * t; m++; }
        }
        for (let k = 0; k < m; k++) { PX[k] = QX[k]; PY[k] = QY[k]; PZ[k] = QZ[k]; }
        return m;
      };
      const raster = (n, solid) => { // mark every cell the flattened polygon touches (an upright wall flattens to a line: still marked)
        let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
        for (let k = 0; k < n; k++) { if (PX[k] < minx) minx = PX[k]; if (PX[k] > maxx) maxx = PX[k]; if (PZ[k] < minz) minz = PZ[k]; if (PZ[k] > maxz) maxz = PZ[k]; }
        let i0 = Math.floor((minx - x0) * R), i1 = Math.floor((maxx - x0) * R), j0 = Math.floor((minz - z0) * R), j1 = Math.floor((maxz - z0) * R);
        if (i1 < 0 || j1 < 0 || i0 >= W || j0 >= H) return;
        i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(W - 1, i1); j1 = Math.min(H - 1, j1);
        if (i1 - i0 <= 1 && j1 - j0 <= 1) { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) solid[j * W + i] = 1; return; }
        let area = 0; for (let k = 0; k < n; k++) { const b = (k + 1) % n; area += PX[k] * PZ[b] - PX[b] * PZ[k]; }
        const sg = area > 0 ? 1 : -1, flat = Math.abs(area) < 1e-4, nr2 = hc * hc * 1.2;
        for (let j = j0; j <= j1; j++) {
          const cz = z0 + (j + 0.5) / R;
          for (let i = i0; i <= i1; i++) {
            const id = j * W + i; if (solid[id]) continue;
            const cx = x0 + (i + 0.5) / R;
            let inside = !flat, hit = false;
            for (let k = 0; k < n; k++) {
              const b = (k + 1) % n, ex = PX[b] - PX[k], ez = PZ[b] - PZ[k], wx = cx - PX[k], wz = cz - PZ[k];
              if (inside && (ex * wz - ez * wx) * sg < 0) inside = false;
              const L = ex * ex + ez * ez, t = L > 0 ? Math.max(0, Math.min(1, (wx * ex + wz * ez) / L)) : 0, dx = wx - ex * t, dz = wz - ez * t;
              if (dx * dx + dz * dz < nr2) { hit = true; break; }
            }
            if (inside || hit) solid[id] = 1;
          }
        }
      };
      // only what you could really bump into: not glows, flames, glass, fog, decals, leaves or light shafts
      const solidMat = (m) => !!m && m.visible !== false && !m.transparent && m.depthWrite !== false && !(m.alphaTest > 0) && m.blending === THREE.NormalBlending && !m.isMeshBasicMaterial && m.colorWrite !== false;
      const mw = new THREE.Matrix4(), mi = new THREE.Matrix4(), sph = new THREE.Sphere(), XW = x0 + W / R, ZH = z0 + H / R;
      let buf = new Float32Array(3 * 4096);
      const put = (a, b, c, lo, hi, y0, y1, out) => { // one triangle, cut to a band of heights and flattened
        PX[0] = buf[a]; PY[0] = buf[a + 1]; PZ[0] = buf[a + 2]; PX[1] = buf[b]; PY[1] = buf[b + 1]; PZ[1] = buf[b + 2]; PX[2] = buf[c]; PY[2] = buf[c + 1]; PZ[2] = buf[c + 2];
        let m = 3; if (lo < y0) m = clip(m, y0, true); if (m && hi > y1) m = clip(m, y1, false); if (m) raster(m, out);
      };
      const addMesh = (o) => {
        const g = o.geometry, pa = g && g.attributes && g.attributes.position; if (!pa || pa.itemSize !== 3 || pa.isInterleavedBufferAttribute) return;
        const mats = Array.isArray(o.material) ? o.material : null, idx = g.index ? g.index.array : null, n = idx ? idx.length : pa.count;
        let ranges;
        if (mats) { ranges = (g.groups || []).filter((gr) => solidMat(mats[gr.materialIndex])).map((gr) => [gr.start, Math.min(n, gr.start + gr.count)]); if (!ranges.length) return; }
        else { if (!solidMat(o.material)) return; ranges = [[0, n]]; }
        if (!g.boundingSphere) g.computeBoundingSphere();
        const P = pa.array, vc = pa.count, inst = o.isInstancedMesh ? o.count : 1;
        if (buf.length < vc * 3) buf = new Float32Array(vc * 3);
        for (let q = 0; q < inst; q++) {
          if (o.isInstancedMesh) { o.getMatrixAt(q, mi); mw.multiplyMatrices(o.matrixWorld, mi); } else mw.copy(o.matrixWorld);
          sph.copy(g.boundingSphere).applyMatrix4(mw);
          const sc = sph.center, sr = sph.radius;
          if (sc.y + sr < CG_Y0 || sc.y - sr > T1 || sc.x + sr < x0 || sc.z + sr < z0 || sc.x - sr > XW || sc.z - sr > ZH) continue;
          const e = mw.elements;
          for (let v = 0; v < vc; v++) {
            const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
            buf[v * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; buf[v * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; buf[v * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          }
          for (const [s0, s1] of ranges) for (let t = s0; t + 2 < s1; t += 3) {
            const a = (idx ? idx[t] : t) * 3, b = (idx ? idx[t + 1] : t + 1) * 3, c = (idx ? idx[t + 2] : t + 2) * 3;
            const ya = buf[a + 1], yb = buf[b + 1], yc = buf[c + 1];
            const lo = ya < yb ? (ya < yc ? ya : yc) : yb < yc ? yb : yc, hi = ya > yb ? (ya > yc ? ya : yc) : yb > yc ? yb : yc;
            if (hi >= CG_Y0 && lo <= CG_Y1) put(a, b, c, lo, hi, CG_Y0, CG_Y1, solid);
            if (hi >= T0 && lo <= T1) put(a, b, c, lo, hi, T0, T1, tall);
          }
        }
      };
      this.scene.updateMatrixWorld(true);
      const walkO = (o) => {
        if (!o.visible || o.userData.noCollide || o === this.pRoot) return; // (figures that come and go are marked noCollide)
        if (o.isMesh && !o.isSkinnedMesh) addMesh(o);
        for (const ch of o.children) walkO(ch);
      };
      for (const o of this.scene.children) if (!pre.has(o)) walkO(o);
      // stairs and ladders stay clear (you step onto them to use them)
      for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) if (this.grid[r][c] === '^') this.cgTile(c, r, 0);
      // 2. small closed pockets (inside a car, a cupboard, a trunk drawn only as its outline) are filled in
      {
        const seen = new Uint8Array(N), q = new Int32Array(N), keep = new Uint8Array(N), POCKET = 2 * R * R;
        for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) if ('PG^FH'.includes(this.grid[r][c])) keep[(r * per + per / 2) * W + c * per + per / 2] = 1;
        for (let s0 = 0; s0 < N; s0++) {
          if (solid[s0] || seen[s0]) continue;
          let h = 0, t = 0, kept = 0; q[t++] = s0; seen[s0] = 1;
          while (h < t) {
            const k = q[h++], i = k % W; kept |= keep[k];
            if (i > 0 && !solid[k - 1] && !seen[k - 1]) { seen[k - 1] = 1; q[t++] = k - 1; }
            if (i < W - 1 && !solid[k + 1] && !seen[k + 1]) { seen[k + 1] = 1; q[t++] = k + 1; }
            if (k >= W && !solid[k - W] && !seen[k - W]) { seen[k - W] = 1; q[t++] = k - W; }
            if (k < N - W && !solid[k + W] && !seen[k + W]) { seen[k + W] = 1; q[t++] = k + W; }
          }
          if (t < POCKET && !kept) for (let k = 0; k < t; k++) solid[q[k]] = 1;
        }
      }
      this.cgTall(solid, tall, W, H);
      // 3. the map's own rules: lava and water fill their tile; a prop with nothing drawn at body height keeps its old circle
      const count = (c, r) => { let n = 0; for (let j = r * per; j < (r + 1) * per; j++) for (let i = c * per; i < (c + 1) * per; i++) n += solid[j * W + i]; return n; };
      const disc = (x, z, rad) => {
        const i0 = Math.max(0, Math.floor((x - rad - x0) * R)), i1 = Math.min(W - 1, Math.floor((x + rad - x0) * R)), j0 = Math.max(0, Math.floor((z - rad - z0) * R)), j1 = Math.min(H - 1, Math.floor((z + rad - z0) * R));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const cx = x0 + (i + 0.5) / R - x, cz = z0 + (j + 0.5) / R - z; if (cx * cx + cz * cz < rad * rad) solid[j * W + i] = 1; }
      };
      for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
        const ch = this.grid[r][c]; if (SOLID.includes(ch)) continue;
        const X = this.lowX[ch]; if (!X && !LOW.includes(ch) && ch !== 'T') continue;
        const rad = X ? X[1] : PROP_R[ch], n = count(c, r);
        if (ch === '?') disc(c * S, r * S, 0.72);                                // where the Mystery Box stands (or will)
        else if (CG_WHOLE.includes(ch) || (rad == null && !n)) this.cgTile(c, r, 1); // lava, water, anything drawn flat: the whole tile
        else if (rad != null && n < 6) disc(c * S, r * S, rad * 0.85);            // nothing drawn at body height: the old circle
      }
      this.cgDist();
      this.buildNav();
    }
    // what is as tall as a head was only drawn as its outline: fill it (as far as it is solid), then take a cell off all round,
    // so posts, lamps and other thin things do not make the camera jump
    cgTall(solid, tall, W, H) {
      const f = new Uint8Array(W * H), run = (at, n) => { let a = -1, b = -1; for (let k = 0; k <= n; k++) { const id = k < n ? at(k) : -1; if (id >= 0 && solid[id]) { if (tall[id]) { if (a < 0) a = k; b = k; } } else { if (a >= 0) for (let q = a; q <= b; q++) f[at(q)] = 1; a = b = -1; } } };
      for (let j = 0; j < H; j++) run((k) => j * W + k, W); for (let i = 0; i < W; i++) run((k) => k * W + i, H);
      const out = this.cg.tall = new Uint8Array(W * H); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (f[k] && f[k - 1] && f[k + 1] && f[k - W] && f[k + W] && f[k - W - 1] && f[k - W + 1] && f[k + W - 1] && f[k + W + 1]) out[k] = 1; }
    }
    cgTile(c, r, v) { const g = this.cg; if (!g || c < 0 || r < 0 || c >= this.cols || r >= this.rows) return; for (let j = r * g.per; j < (r + 1) * g.per; j++) g.solid.fill(v, j * g.w + c * g.per, j * g.w + (c + 1) * g.per); }
    cgDist() { // the signed distance field: metres to the nearest solid cell outside things, negative inside them
      const g = this.cg, N = g.w * g.h, hc = 0.5 / g.res, out = g.sq, D = g.dist, free = new Uint8Array(N);
      edt2d(g.solid, g.w, g.h, out);
      for (let k = 0; k < N; k++) { D[k] = Math.sqrt(out[k]) / g.res - hc; free[k] = g.solid[k] ? 0 : 1; }
      edt2d(free, g.w, g.h, out);
      for (let k = 0; k < N; k++) if (g.solid[k]) D[k] = hc - Math.sqrt(out[k]) / g.res;
    }
    clearance(x, z) { // how far (m) from (x, z) to the nearest solid thing; negative inside one
      const g = this.cg; if (!g) return this.blocked(x, z) ? -0.1 : 1;
      const fx = (x - g.x0) * g.res - 0.5, fz = (z - g.z0) * g.res - 0.5, i = Math.floor(fx), j = Math.floor(fz);
      if (i < 0 || j < 0 || i >= g.w - 1 || j >= g.h - 1) return -1;
      const u = fx - i, v = fz - j, D = g.dist, k = j * g.w + i;
      return (D[k] * (1 - u) + D[k + 1] * u) * (1 - v) + (D[k + g.w] * (1 - u) + D[k + g.w + 1] * u) * v;
    }
    canStand(x, z, r) {
      if (this.blockers) for (const b of this.blockers) if ((x - b.x) ** 2 + (z - b.z) ** 2 < (b.r + r) * (b.r + r)) return false;
      if (!this.cg) return !this.blocked(x - r, z - r) && !this.blocked(x + r, z - r) && !this.blocked(x - r, z + r) && !this.blocked(x + r, z + r);
      return this.clearance(x, z) >= r;
    }
    // Move a circle of radius r: in small steps, and after each one push it back out of anything it ran into, along the
    // distance field. Running into something at an angle turns into sliding along it.
    moveCircle(pos, mx, mz, r) {
      if (!this.cg) { if (this.canStand(pos.x + mx, pos.z, r)) pos.x += mx; if (this.canStand(pos.x, pos.z + mz, r)) pos.z += mz; return; }
      const len = Math.hypot(mx, mz); if (len < 1e-7) return;
      const n = Math.ceil(len / 0.1), sx = mx / n, sz = mz / n, e = 0.04;
      for (let s = 0; s < n; s++) {
        let x = pos.x + sx, z = pos.z + sz;
        for (let it = 0; it < 4; it++) {
          let d = this.clearance(x, z) - r, push = false;
          if (d < 0) {
            const gx = this.clearance(x + e, z) - this.clearance(x - e, z), gz = this.clearance(x, z + e) - this.clearance(x, z - e), gl = Math.hypot(gx, gz);
            if (gl > 1e-6) { x += (gx / gl) * (0.002 - d); z += (gz / gl) * (0.002 - d); push = true; }
          }
          if (this.blockers) for (const b of this.blockers) {
            const dx = x - b.x, dz = z - b.z, dd = Math.hypot(dx, dz), m = b.r + r;
            if (dd < m && dd > 1e-6) { x = b.x + (dx / dd) * m; z = b.z + (dz / dd) * m; push = true; }
          }
          if (!push) break;
        }
        const now = this.clearance(x, z), was = this.clearance(pos.x, pos.z);
        if (now < r - 0.02 && now < was + 0.005) break; // wedged: stay put (but anything that gets you out is allowed)
        pos.x = x; pos.z = z;
      }
    }
    // the player: slide along what you walk into, and when you walk head-on into something narrow (a post, a trunk,
    // a stake), step round it on the side where the way is open. A wall stays a wall.
    slideMove(pos, mx, mz, r) {
      const ox = pos.x, oz = pos.z, L = Math.hypot(mx, mz); if (L < 1e-7) return;
      this.moveCircle(pos, mx, mz, r);
      if (!this.cg) return;
      const fx = mx / L, fz = mz / L;
      if ((pos.x - ox) * fx + (pos.z - oz) * fz > L * 0.4) return;
      let best = -1, side = 0;
      for (const sd of [1, -1]) for (const w of [0.55, 0.95]) {
        const c = this.clearance(pos.x - fz * sd * w + fx * 0.5, pos.z + fx * sd * w + fz * 0.5);
        if (c >= r + 0.02 && c - w * 0.1 > best) { best = c - w * 0.1; side = sd; }
      }
      if (!side) return;
      pos.x = ox; pos.z = oz;
      const dx = fx * 0.35 - fz * side, dz = fz * 0.35 + fx * side, dl = Math.hypot(dx, dz);
      this.moveCircle(pos, (dx / dl) * L, (dz / dl) * L, r);
    }
    clearLine(x1, z1, x2, z2) {
      const d = Math.hypot(x2 - x1, z2 - z1), n = Math.ceil(d / 0.4);
      for (let i = 1; i < n; i++) { const k = i / n; if (this.blocked(x1 + (x2 - x1) * k, z1 + (z2 - z1) * k)) return false; }
      return true;
    }
    clearPath(x1, z1, x2, z2, r) { // could a body of radius r walk straight from one spot to the other?
      const d = Math.hypot(x2 - x1, z2 - z1), n = Math.ceil(d / 0.25);
      for (let i = 1; i <= n; i++) { const k = i / n; if (this.clearance(x1 + (x2 - x1) * k, z1 + (z2 - z1) * k) < r) return false; }
      return true;
    }
    // Where in each tile a zombie can best stand. A tile crowded with props is routed round; one with room only
    // down one side is walked through on that side.
    buildNav() {
      const n = this.rows * this.cols; this.navOK = new Uint8Array(n); this.navPt = new Float32Array(n * 2); this.navLnk = new Uint8Array(n);
      for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) this.navTile(c, r);
      for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) this.navLinks(c, r, true);
    }
    navAround(c, r) { // a tile changed (a door opened, a wall came down): its neighbours and the ways between them again
      for (const [dc, dr] of [[0, 0], ...DIR8]) this.navTile(c + dc, r + dr);
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) this.navLinks(c + a, r + b, false);
    }
    // Which of the tiles round this one a body can really walk to. Two open tiles side by side can still have
    // something thin between them (a horn, a chain, a rail, a fallen beam), and the horde must not be sent into it.
    navLinks(c, r, half) { // half: only the four ways not already worked out from a tile before it (building them all)
      if (!this.navLnk || c < 0 || r < 0 || c >= this.cols || r >= this.rows) return;
      const i = r * this.cols + c, L = this.navLnk, P = this.navPt;
      for (let k = 0; k < 8; k++) {
        if (half && (k & 1)) continue; // E, S, SE and SW
        const nc = c + DIR8[k][0], nr = r + DIR8[k][1]; if (nc < 0 || nr < 0 || nc >= this.cols || nr >= this.rows) continue;
        const j = nr * this.cols + nc, ax = P[i * 2], az = P[i * 2 + 1], bx = P[j * 2], bz = P[j * 2 + 1];
        const ok = this.navOK[i] && this.navOK[j] && (this.clearPath(ax, az, bx, bz, NAV_R) ||
          !!this.cellRoute(ax, az, bx, bz, NAV_R, Math.min(c, nc), Math.min(r, nr), Math.max(c, nc), Math.max(r, nr), false));
        if (ok) { L[i] |= 1 << k; L[j] |= 1 << OPP8[k]; } else { L[i] &= ~(1 << k); L[j] &= ~(1 << OPP8[k]); }
      }
    }
    // A way for a body of radius r from (ax, az) to (bx, bz) over the collision grid's cells, staying inside tiles
    // c0..c1, r0..r1: true (or, with path, the cells along it from this end) if there is one, else null
    cellRoute(ax, az, bx, bz, r, c0, r0, c1, r1, path) {
      const g = this.cg; if (!g) return true;
      const per = g.per, W = (c1 - c0 + 1) * per, H = (r1 - r0 + 1) * per, N = W * H, i0 = c0 * per, j0 = r0 * per, D = g.dist;
      if (!this.cPrev || this.cPrev.length < N) { this.cPrev = new Int32Array(N); this.cQ = new Int32Array(N); }
      const prev = this.cPrev, q = this.cQ;
      const cell = (x, z) => { const i = Math.floor((x - g.x0) * g.res) - i0, j = Math.floor((z - g.z0) * g.res) - j0; return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
      const s = cell(ax, az), t = cell(bx, bz); if (s < 0 || t < 0) return null;
      prev.fill(-2, 0, N); prev[s] = -1;
      let h = 0, n = 0; q[n++] = s;
      while (h < n) {
        const k = q[h++]; if (k === t) break;
        const i = k % W, j = (k - i) / W;
        for (let d = 0; d < 4; d++) {
          const ni = d === 0 ? i + 1 : d === 1 ? i - 1 : i, nj = d === 2 ? j + 1 : d === 3 ? j - 1 : j;
          if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
          const nk = nj * W + ni; if (prev[nk] !== -2) continue;
          if (nk !== t && D[(nj + j0) * g.w + ni + i0] < r) continue;
          prev[nk] = k; q[n++] = nk;
        }
      }
      if (prev[t] === -2) return null;
      if (!path) return true;
      const out = []; for (let k = t; k >= 0; k = prev[k]) out.push(g.x0 + (k % W + i0 + 0.5) / g.res, g.z0 + (((k / W) | 0) + j0 + 0.5) / g.res);
      const fw = []; for (let k = out.length - 2; k >= 0; k -= 2) fw.push(out[k], out[k + 1]);
      return fw;
    }
    navTile(c, r) {
      if (!this.navOK || c < 0 || r < 0 || c >= this.cols || r >= this.rows) return;
      const i = r * this.cols + c; this.navOK[i] = 0; this.navPt[i * 2] = c * S; this.navPt[i * 2 + 1] = r * S;
      if (!this.walk(c, r)) return;
      // the tile's best open patch, the one that opens onto the most ground round it: a point in a little pocket
      // among clutter would link to nothing
      const g = this.cg, per = g ? g.per : 0, lab = g ? new Int16Array(per * per).fill(-1) : null;
      let big = -1;
      if (g) {
        const q = new Int16Array(per * per), i0 = c * per, j0 = r * per, E = per - 1; let most = 0, L = 0;
        const open = (k) => g.dist[((k / per) | 0) * g.w + j0 * g.w + (k % per) + i0] >= NAV_R;
        const side = [this.walk(c - 1, r), this.walk(c + 1, r), this.walk(c, r - 1), this.walk(c, r + 1)];
        for (let s = 0; s < per * per; s++) {
          if (lab[s] >= 0 || !open(s)) continue;
          let h = 0, n = 0, edge = 0; q[n++] = s; lab[s] = L;
          while (h < n) {
            const k = q[h++], x = k % per, y = (k - x) / per;
            edge += (x === 0 && side[0]) + (x === E && side[1]) + (y === 0 && side[2]) + (y === E && side[3]);
            if (x > 0 && lab[k - 1] < 0 && open(k - 1)) { lab[k - 1] = L; q[n++] = k - 1; }
            if (x < E && lab[k + 1] < 0 && open(k + 1)) { lab[k + 1] = L; q[n++] = k + 1; }
            if (y > 0 && lab[k - per] < 0 && open(k - per)) { lab[k - per] = L; q[n++] = k - per; }
            if (y < E && lab[k + per] < 0 && open(k + per)) { lab[k + per] = L; q[n++] = k + per; }
          }
          if (n + edge * 4 > most) { most = n + edge * 4; big = L; }
          L++;
        }
      }
      let best = -1e9, bx = c * S, bz = r * S;
      for (let pass = big >= 0 ? 0 : 1; pass < 2 && best === -1e9; pass++) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
        const x = c * S + a * 0.4, z = r * S + b * 0.4;
        if (!pass && lab[Math.floor((z - g.z0) * g.res - r * per) * per + Math.floor((x - g.x0) * g.res - c * per)] !== big) continue;
        const sc = Math.min(this.clearance(x, z), 0.55) - 0.05 * Math.hypot(a, b);
        if (sc > best) { best = sc; bx = x; bz = z; }
      }
      if (this.clearance(bx, bz) < NAV_R) return; // nowhere in it a body fits
      this.navOK[i] = 1; this.navPt[i * 2] = bx; this.navPt[i * 2 + 1] = bz;
    }
    nav(c, r) { return c >= 0 && r >= 0 && c < this.cols && r < this.rows && (this.navOK ? this.navOK[r * this.cols + c] === 1 : this.walk(c, r)); }
    // Everyone a zombie can chase (alive, not downed)
    targets() {
      const t = [], p = this.player;
      if (!p.down && !p.dead && !(p.ghostT > 0) && !(this.emo && this.emo.hidden)) t.push({ id: this.myId, pos: p.pos, yaw: p.yaw }); // (faded with Phantom Phosphate: they lose you)
      for (const id in this.remotes) { const r = this.remotes[id]; if (!r.dn && !r.dd && !r.gh) t.push({ id, pos: r.pos, yaw: (r.last && r.last.y) || 0 }); }
      const n = this.hap && this.hap.target(); if (n) t.push({ id: 'npc', pos: n.pos, yaw: n.yaw }); // somebody you found alive
      return t;
    }
    targetFor(pos) {
      let best = null, bd = 1e9;
      for (const t of this.targets()) { const d = Math.hypot(t.pos.x - pos.x, t.pos.z - pos.z); if (d < bd) { bd = d; best = t; } }
      return best;
    }
    // Multi-source BFS: distance from every tile to the nearest living player
    computeFlow() {
      const N = this.rows * this.cols;
      if (!this.flow) { this.flow = new Int16Array(N); this.q = new Int32Array(N); }
      this.flow.fill(-1);
      let h = 0, t = 0; const lk = this.navLnk;
      for (const tg of this.targets()) {
        const sc = Math.round(tg.pos.x / S), sr = Math.round(tg.pos.z / S);
        const seeds = this.nav(sc, sr) ? [[sc, sr]] : DIR8.map(([dc, dr]) => [sc + dc, sr + dr]).filter(([c, r]) => this.nav(c, r)); // standing among props: start from the tiles round you
        for (const [c, r] of seeds) { const si = r * this.cols + c; if (this.flow[si] === 0) continue; this.flow[si] = 0; this.q[t++] = si; }
      }
      while (h < t) {
        const i = this.q[h++], c = i % this.cols, r = (i / this.cols) | 0, d = this.flow[i];
        for (let k = 0; k < 4; k++) { // (DIR4 is DIR8's first four)
          const nc = c + DIR4[k][0], nr = r + DIR4[k][1]; if (!this.nav(nc, nr) || (lk && !(lk[i] & (1 << k)))) continue;
          const ni = nr * this.cols + nc; if (this.flow[ni] >= 0) continue;
          this.flow[ni] = d + 1; this.q[t++] = ni;
        }
        const L = this.links && this.links[i]; // the far end of a staircase is one step away
        if (L !== undefined && L !== null && this.flow[L] < 0) { this.flow[L] = d + 1; this.q[t++] = L; }
      }
    }
    // a zombie standing on a staircase takes it when that is the shorter way to the living (host)
    zombieStairs(z) {
      const c = Math.round(z.pos.x / S), r = Math.round(z.pos.z / S), i = r * this.cols + c, L = this.links[i];
      if (L === undefined) return;
      const fi = this.flow[i], fl = this.flow[L];
      if (fl < 0 || (fi >= 0 && fl >= fi)) return;
      const a = this.arrive[L]; z.pos.x = a.x + rand(-0.25, 0.25); z.pos.z = a.z + rand(-0.25, 0.25); z.face = a.yaw;
    }
    nextTile(c, r) { // the neighbouring tile one step closer to the living (that you can really get to from this one)
      const here = this.nav(c, r), cur = here ? this.flow[r * this.cols + c] : 9999;
      if (cur < 0) return null;
      const lk = here && this.navLnk ? this.navLnk[r * this.cols + c] : 255;
      let best = null, bd = cur;
      for (let k = 0; k < 8; k++) {
        const dc = DIR8[k][0], dr = DIR8[k][1], nc = c + dc, nr = r + dr; if (!this.nav(nc, nr) || !(lk & (1 << k))) continue;
        if (dc && dr && (!this.nav(c + dc, r) || !this.nav(c, r + dr))) continue;
        const v = this.flow[nr * this.cols + nc];
        if (v >= 0 && v < bd) { bd = v; best = { c: nc, r: nr, i: nr * this.cols + nc }; }
      }
      return best;
    }
    nextStep(x, z) { const n = this.nextTile(Math.round(x / S), Math.round(z / S)); return n && { x: this.navPt[n.i * 2], z: this.navPt[n.i * 2 + 1] }; }
    // the furthest point down the flow field a zombie can walk to in a straight line (so it cuts corners like a person
    // would, instead of zigzagging from tile to tile)
    pathPoint(x, z, r) {
      let c = Math.round(x / S), rr = Math.round(z / S), first = null, best = null;
      for (let k = 0; k < 4; k++) {
        const n = this.nextTile(c, rr); if (!n) break;
        const p = { x: this.navPt[n.i * 2], z: this.navPt[n.i * 2 + 1] };
        if (!first) first = p;
        if (this.clearPath(x, z, p.x, p.z, r)) best = p; else if (best) break;
        c = n.c; rr = n.r;
      }
      if (best || !first) return best || first;
      // the next tile can't be seen from here (something thin in the way, or this is the far side of a prop): find
      // the way to it through the cells round about, and make for the furthest point along that you can see
      const tc = Math.round(first.x / S), tr = Math.round(first.z / S), c0 = Math.round(x / S), r0 = Math.round(z / S);
      const way = this.cellRoute(x, z, first.x, first.z, Math.max(NAV_R, r), Math.max(0, Math.min(c0, tc) - 1), Math.max(0, Math.min(r0, tr) - 1), Math.min(this.cols - 1, Math.max(c0, tc) + 1), Math.min(this.rows - 1, Math.max(r0, tr) + 1), true);
      if (!way || way === true) return first;
      let k = 2, see = null;
      for (; k < way.length && k < 80; k += 4) { if (this.clearPath(x, z, way[k], way[k + 1], r)) see = { x: way[k], z: way[k + 1] }; else if (see) break; }
      return see || { x: way[Math.min(2, way.length - 2)], z: way[Math.min(3, way.length - 1)] };
    }
    // look a step ahead: if something is in the way, turn to the side with more room (and keep to that side a while)
    steer(zb, ang, r, reach) {
      const look = Math.min(0.65, reach), x = zb.pos.x, z = zb.pos.z, here = this.clearance(x, z), need = Math.min(r + 0.04, here - 0.03);
      const ok = (a) => this.clearance(x + Math.sin(a) * look, z + Math.cos(a) * look) >= need;
      if (ok(ang)) return ang;
      if (!zb.side || zb.sideT <= 0) zb.side = this.clearance(x + Math.sin(ang + 0.9) * look, z + Math.cos(ang + 0.9) * look) >= this.clearance(x + Math.sin(ang - 0.9) * look, z + Math.cos(ang - 0.9) * look) ? 1 : -1;
      zb.sideT = 1.2;
      for (const k of [0.45, 0.9, 1.35, 1.8, 2.3]) {
        if (ok(ang + zb.side * k)) return ang + zb.side * k;
        if (ok(ang - zb.side * k)) { zb.side = -zb.side; return ang + zb.side * k; }
      }
      return ang;
    }
    // March a ray through the grid; returns first wall/floor/ceiling hit
    rayWall(o, d, range) {
      let lc = Math.round(o.x / S), lr = Math.round(o.z / S);
      let inside = SOLID.includes(this.tile(lc, lr)); // camera clipping a wall: ignore that wall until the ray leaves it
      for (let t = 0; t < range; t += 0.05) {
        const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
        if (y <= 0) return { dist: t, point: new V3(x, 0, z), normal: UP, hit: true };
        if (y >= WALL_H && this.isRoofed(x, z)) { const top = this.town && this.town.ceil ? this.town.ceil(x, z) : WALL_H; if (y >= top) return { dist: t, point: new V3(x, top, z), normal: DOWN, hit: true }; } // a tall nave has its ceiling higher up
        const c = Math.round(x / S), r = Math.round(z / S), ch = this.tile(c, r);
        if (inside) { if (SOLID.includes(ch)) { lc = c; lr = r; continue; } inside = false; }
        let solid = SOLID.includes(ch) && (this.indoor || y < (ch === '#' ? 4 : WALL_H + 1.2));
        if (ch === 'T' && Math.hypot(x - c * S, z - r * S) < 0.25 && y < 1.3) solid = true;
        const X = this.lowX[ch], lh = X ? X[0] : LOW_H[ch], pr = X ? X[1] : PROP_R[ch]; // (pr, not lr: lr is the last row the ray was in)
        if (lh && y < lh && Math.hypot(x - c * S, z - r * S) < (pr != null ? pr : 0.85)) solid = true; // props stop bullets only where they really are
        if (solid) {
          const n = c !== lc ? new V3(Math.sign(lc - c) || 1, 0, 0) : new V3(0, 0, Math.sign(lr - r) || 1);
          const back = Math.max(0, t - 0.05);
          return { dist: back, point: new V3(o.x + d.x * back, o.y + d.y * back, o.z + d.z * back), normal: n, hit: true };
        }
        lc = c; lr = r;
      }
      return { dist: range, point: o.clone().addScaledVector(d, range), hit: false };
    }
    // where a zombie's voice comes from (3D, at head height)
    sp(z) { return { x: z.pos.x, y: 1.5 * (z.scale || 1), z: z.pos.z }; }
    panOf(pos) {
      const p = this.player, dx = pos.x - p.pos.x, dz = pos.z - p.pos.z;
      const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
      return clamp((dx * rx + dz * rz) / (Math.hypot(dx, dz) + 0.01), -1, 1) * 0.8;
    }
    zombieHp(w) { return Math.round(100 * (w <= 9 ? 1 + 0.28 * (w - 1) : 3.24 * Math.pow(1.1, w - 9)) * this.map.hpMul * (1 + 0.25 * (this.players - 1))); }

    // ---------------- world ----------------
    instanced(geom, mat, mats, shadow = true) {
      if (!mats.length) return null;
      const im = new THREE.InstancedMesh(geom, mat, mats.length);
      mats.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true; im.frustumCulled = false;
      im.castShadow = shadow; im.receiveShadow = true;
      this.scene.add(im);
      return im;
    }
    buildWorld() {
      const th = this.map.theme, sc = this.scene;
      sc.background = new THREE.Color(th.fog);
      sc.fog = new THREE.Fog(th.fog, th.fogNear, th.fogFar);
      this.hemi = new THREE.HemisphereLight(th.sky, 0x050303, th.ambient); sc.add(this.hemi);
      if (th.style === 'nowhere' || th.style === 'suburb' || th.style === 'midnight' || th.style === 'meat' || th.style === 'town' || th.style === 'sakura' || th.style === 'hell' || th.style === 'city' || th.style === 'nordic' || th.style === 'carnival' || th.style === 'river' || th.style === 'harvest' || th.style === 'gakuen' || th.style === 'tasogare' || th.style === 'vesper' || th.style === 'manor' || th.style === 'home' || th.style === 'woods' || th.style === 'ward' || th.style === 'station') { // outdoor maps with their own builders
        this.town = th.style === 'nowhere' ? SS.buildNowhere(this) : th.style === 'suburb' ? SS.buildJuniper(this) : th.style === 'station' ? SS.buildStation(this) : th.style === 'midnight' ? SS.buildMidnight(this) : th.style === 'meat' ? SS.buildMeat(this) : th.style === 'manor' ? SS.buildManor(this) : th.style === 'home' ? SS.buildHome(this) : th.style === 'woods' ? SS.buildWoods(this) : th.style === 'ward' ? SS.buildWard(this) : th.style === 'vesper' ? SS.buildVesper(this) : th.style === 'tasogare' ? SS.buildTasogare(this) : th.style === 'gakuen' ? SS.buildGakuen(this) : th.style === 'harvest' ? SS.buildHarvest(this) : th.style === 'river' ? SS.buildBayou(this) : th.style === 'carnival' ? SS.buildCarnival(this) : th.style === 'sakura' ? SS.buildSakura(this) : th.style === 'hell' ? SS.buildHell(this) : th.style === 'city' ? SS.buildCity(this) : th.style === 'nordic' ? SS.buildNattmark(this) : SS.buildTown(this); this.addFlashlight(); return;
      }
      const W = this.cols * S, D = this.rows * S;
      const ft = SS.floorTex(th.floor); ft.repeat.set(this.cols / 2, this.rows / 2);
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), SS.std(0xffffff, ft, 0.8));
      floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2 - S / 2, 0, D / 2 - S / 2); floor.receiveShadow = true; sc.add(floor);
      if (this.indoor) {
        const ct = SS.surf('ceiling', 128, 128, (x, s) => { x.fillStyle = '#1a1614'; x.fillRect(0, 0, s, s); for (let i = 0; i < 6; i++) { x.fillStyle = `rgba(60,40,20,${rand(0.1, 0.3)})`; x.beginPath(); x.arc(rand(0, s), rand(0, s), rand(8, 30), 0, 7); x.fill(); } });
        ct.repeat.set(this.cols / 2, this.rows / 2);
        const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), SS.std(0xffffff, ct, 1));
        ceil.rotation.x = Math.PI / 2; ceil.position.set(W / 2 - S / 2, WALL_H, D / 2 - S / 2); sc.add(ceil);
      }
      const M = (x, y, z, s = 1, ry = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new V3(s, s, s));
      const walls = [[], [], []], trees = [], desks = [];
      for (const it of this.items) {
        const x = it.c * S, z = it.r * S;
        if (it.ch === '#') {
          if (this.indoor) walls[Math.random() < 0.6 ? 0 : Math.random() < 0.6 ? 1 : 2].push(M(x, 0, z));
          else trees.push(M(x + rand(-0.4, 0.4), 0, z + rand(-0.4, 0.4), rand(1.1, 1.5), rand(0, 6)));
        } else if (it.ch === 'T') trees.push(M(x + rand(-0.15, 0.15), 0, z + rand(-0.15, 0.15), rand(0.9, 1.2), rand(0, 6)));
        else if (it.ch === 'd') desks.push(M(x, 0, z, 1, rand(-0.25, 0.25)));
        else if (it.ch === 'L') this.addLamp(x, z, th);
        else if (it.ch === 'S') this.addShrine(x, z);
      }
      const wg = new THREE.BoxGeometry(S, WALL_H, S); wg.translate(0, WALL_H / 2, 0);
      walls.forEach((list, v) => this.instanced(wg, SS.std(0xffffff, SS.wallTex(th.wall, v), 0.9), list));
      if (trees.length) {
        const trunk = new THREE.CylinderGeometry(0.12, 0.24, 2.2, 7); trunk.translate(0, 1.1, 0);
        const c1 = new THREE.ConeGeometry(1.1, 2.4, 8); c1.translate(0, 2.6, 0);
        const c2 = new THREE.ConeGeometry(0.8, 2.0, 8); c2.translate(0, 3.8, 0);
        const bark = SS.surf('bark', 64, 64, (x, s) => { x.fillStyle = '#2a1c12'; x.fillRect(0, 0, s, s); for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(0,0,0,0.4)'; x.fillRect(rand(0, s), 0, 2, s); } });
        this.instanced(trunk, SS.std(0xffffff, bark, 1), trees);
        for (const [cg, col] of [[c1, 0x15241a], [c2, 0x1a2c1e]]) this.instanced(cg, SS.std(col, null, 1), trees).userData.noCollide = true; // (you walk under the branches: only the trunk stops you)
      }
      if (desks.length) {
        const wood = SS.std(0x5a4028, null, 0.7), metal = SS.std(0x3a3e44, null, 0.5, { metalness: 0.4 });
        this.instanced(new THREE.BoxGeometry(1.1, 0.05, 0.7).translate(0, 0.74, -0.1), wood, desks);
        this.instanced(new THREE.BoxGeometry(1.0, 0.7, 0.04).translate(0, 0.38, -0.42), metal, desks);
        this.instanced(new THREE.BoxGeometry(0.45, 0.04, 0.45).translate(0, 0.45, 0.55), wood, desks);
        this.instanced(new THREE.BoxGeometry(0.45, 0.45, 0.04).translate(0, 0.7, 0.78), wood, desks);
      }
      if (th.props && SS.dressHorror) SS.dressHorror(this); // slaughterhouse / asylum set dressing
      this.addFlashlight();
    }
    addFlashlight() {
      const sc = this.scene;
      const fl = new THREE.SpotLight(0xfff0d8, 3.4, 30, 0.6, 0.5, 1.1);
      fl.castShadow = SS.settings().shadows; fl.shadow.mapSize.setScalar(SS.qual().shadowSize); fl.shadow.camera.near = 0.4; fl.shadow.camera.far = 26; fl.shadow.bias = -0.0015;
      this.flashlight = fl; this.flashTarget = new THREE.Object3D(); fl.target = this.flashTarget;
      sc.add(fl, this.flashTarget);
      this.fill = new THREE.PointLight(0x9aa0c0, 0.9, 6, 1.5); sc.add(this.fill);
      if (this.map.bare) { fl.intensity = 0.9; this.fill.intensity = 0.35; } // (white ground in daylight: a torch hardly shows)
      this.applyFlash();
    }
    // Settings / L: the flashlight on or off (the light stays in the scene, only dark: no shader rebuilds)
    applyFlash() { this.flashOn = SS.settings().flashlight !== false; if (this.flashlight) this.flashlight.color.setHex(this.flashOn ? 0xfff0d8 : 0x000000); }
    toggleFlash() { const s = SS.settings(); s.flashlight = !(s.flashlight !== false); SS.Save.save(); this.applyFlash(); SS.Audio.meleeWall && SS.Audio.meleeWall(0.08, 0); }
    addLamp(x, z, th, inside = this.indoor, color = th.lamp, kind = '') { // kind (city): 'alarm' red wall light, 'flood' military floodlight
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color }));
      let pulse = false;
      if (!inside && th.style === 'city') { // Ravenmoor: broken street lamps, red alarm lights in the alleys, floodlights at the base
        const metal = this._lampMetal || (this._lampMetal = SS.std(0x24262a, null, 0.5, { metalness: 0.6 }));
        if (kind === 'alarm') { // a caged red emergency light bolted to the nearest wall, slowly pulsing
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]], c = Math.round(x / S), r = Math.round(z / S);
          const d = dirs.find(([dc, dr]) => SOLID.includes(this.tile(c + dc, r + dr))) || [0, -1];
          const box = new THREE.Mesh(SS.geo('alarmBox', () => new THREE.BoxGeometry(0.26, 0.2, 0.16)), metal); box.position.set(d[0] * 0.9, 2.55, d[1] * 0.9); g.add(box);
          bulb.geometry = SS.geo('alarmDome', () => new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)); bulb.position.set(d[0] * 0.8, 2.47, d[1] * 0.8); bulb.rotation.set(d[1] * -Math.PI / 2, 0, d[0] * Math.PI / 2);
          const cage = new THREE.Mesh(SS.geo('alarmCage', () => new THREE.TorusGeometry(0.12, 0.012, 4, 12)), metal); cage.position.copy(bulb.position); cage.rotation.set(d[1] ? Math.PI / 2 : 0, d[0] ? Math.PI / 2 : 0, 0); g.add(cage);
          pulse = true;
        } else if (kind === 'flood') { // a military floodlight on a tripod mast
          for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2, leg = new THREE.Mesh(SS.geo('floodLeg', () => new THREE.CylinderGeometry(0.03, 0.04, 3.6, 6)), metal); leg.position.set(Math.cos(a) * 0.35, 1.75, Math.sin(a) * 0.35); leg.rotation.set(Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1); g.add(leg); }
          const head = new THREE.Mesh(SS.geo('floodHead', () => new THREE.BoxGeometry(0.7, 0.5, 0.3)), metal); head.position.y = 3.6; head.rotation.x = 0.35; g.add(head);
          bulb.geometry = SS.geo('floodLens', () => new THREE.PlaneGeometry(0.6, 0.4)); bulb.position.set(0, 3.55, 0.16); bulb.rotation.x = 0.35;
          g.rotation.y = rand(0, 6.28);
        } else { // a bent, rusted street lamp
          const lean = rand(-0.12, 0.12);
          const pole = new THREE.Mesh(SS.geo('cityPole', () => new THREE.CylinderGeometry(0.06, 0.1, 4.4, 8)), metal); pole.position.y = 2.2; pole.rotation.z = lean; pole.castShadow = true; g.add(pole);
          const arm = new THREE.Mesh(SS.geo('cityArm', () => new THREE.BoxGeometry(1.2, 0.06, 0.08)), metal); arm.position.set(0.55 - Math.sin(lean) * 4.3, 4.35, 0); arm.rotation.z = -0.12; g.add(arm);
          const head = new THREE.Mesh(SS.geo('cityHead', () => new THREE.BoxGeometry(0.5, 0.12, 0.26)), metal); head.position.set(1.05 - Math.sin(lean) * 4.3, 4.25, 0); g.add(head);
          bulb.geometry = SS.geo('cityLens', () => new THREE.BoxGeometry(0.4, 0.03, 0.2)); bulb.position.set(1.05 - Math.sin(lean) * 4.3, 4.18, 0);
          g.rotation.y = rand(0, 6.28);
        }
      } else if (!inside && th.style === 'town') { // curved street lamp
        const metal = SS.std(0x2a2c30, null, 0.5, { metalness: 0.6 });
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 4.2, 8), metal); pole.position.y = 2.1; pole.castShadow = true; g.add(pole);
        const arm = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 6, 12, Math.PI / 2), metal); arm.position.set(0.5, 4.2, 0); arm.rotation.z = Math.PI / 2; g.add(arm);
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 12, 1, true), SS.std(0x3a3c40, null, 0.4, { side: THREE.DoubleSide })); head.position.set(1.0, 4.55, 0); g.add(head);
        bulb.position.set(1.0, 4.45, 0); bulb.scale.setScalar(1.6);
        g.rotation.y = rand(0, 6.28);
      } else if (!inside && th.style === 'carnival') { // a striped carnival pole with a crown of coloured bulbs
        const pole = new THREE.Mesh(SS.geo('carnPole', () => new THREE.CylinderGeometry(0.07, 0.1, 4.2, 8)), this._carnPole || (this._carnPole = SS.std(0xe8e0d0, SS.tex(16, 64, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#c81e2a' : '#ece2cc'; x.fillRect(0, i * 8, w, 8); } }), 0.6)));
        pole.position.y = 2.1; pole.castShadow = true; g.add(pole);
        const cap = new THREE.Mesh(SS.geo('carnCap', () => new THREE.SphereGeometry(0.22, 10, 8)), this._carnGold || (this._carnGold = SS.std(0xd8a838, null, 0.35, { metalness: 0.7 }))); cap.position.y = 4.3; g.add(cap);
        const cols = [0xffd040, 0xff3a4a, 0x40d0ff, 0x7aff5a];
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, b2 = new THREE.Mesh(SS.geo('carnBulb', () => new THREE.SphereGeometry(0.07, 8, 6)), (this._carnB || (this._carnB = cols.map((c) => new THREE.MeshBasicMaterial({ color: c }))))[i % 4]); b2.position.set(Math.cos(a) * 0.35, 4.05, Math.sin(a) * 0.35); g.add(b2); }
        bulb.position.y = 4.5; bulb.scale.setScalar(1.4);
      } else if (!inside && th.style === 'sakura') { // stone lantern: base, pillar, glowing fire box, curved cap
        const part = (geom, x, y, z) => [geom, x, y, z, 0, 0, 0, 1, 1, 1];
        const toro = SS.mergeParts('toro', () => [
          part(new THREE.CylinderGeometry(0.34, 0.4, 0.16, 6), 0, 0.08, 0), part(new THREE.CylinderGeometry(0.12, 0.15, 0.75, 8), 0, 0.53, 0),
          part(new THREE.CylinderGeometry(0.32, 0.24, 0.14, 6), 0, 0.97, 0),
          ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => part(new THREE.BoxGeometry(0.07, 0.34, 0.07), a * 0.17, 1.21, b * 0.17)),
          part(new THREE.CylinderGeometry(0.06, 0.48, 0.3, 6), 0, 1.53, 0), part(new THREE.SphereGeometry(0.08, 8, 6), 0, 1.74, 0),
        ]);
        this.toroMat = this.toroMat || SS.std(0xa29e94, null, 0.95);
        const st = new THREE.Mesh(toro, this.toroMat); st.castShadow = true; st.receiveShadow = true; g.add(st);
        const glow = new THREE.Mesh(SS.geo('toroGlow', () => new THREE.BoxGeometry(0.28, 0.28, 0.28)), this.toroGlow || (this.toroGlow = new THREE.MeshBasicMaterial({ color: 0xffd8a0 }))); glow.position.y = 1.21; g.add(glow);
        bulb.position.y = 1.21; g.rotation.y = rand(0, 6.28);
      } else if (!inside && th.style === 'hell') { // an iron brazier on a tripod, burning
        const iron = this._iron || (this._iron = SS.std(0x1a1614, null, 0.5, { metalness: 0.6, side: THREE.DoubleSide }));
        const fm = this._fireMats || (this._fireMats = [0xffc040, 0xff7a1a].map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })));
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2, leg = new THREE.Mesh(SS.geo('brzLeg', () => new THREE.CylinderGeometry(0.03, 0.035, 1.2, 6)), iron);
          leg.position.set(Math.cos(a) * 0.2, 0.58, Math.sin(a) * 0.2); leg.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22); leg.castShadow = true; g.add(leg);
        }
        const bowl = new THREE.Mesh(SS.geo('brzBowl', () => new THREE.CylinderGeometry(0.42, 0.24, 0.3, 14, 1, true)), iron); bowl.position.y = 1.18; bowl.castShadow = true; g.add(bowl);
        const coals = new THREE.Mesh(SS.geo('brzCoal', () => new THREE.CylinderGeometry(0.37, 0.37, 0.06, 14)), this._coal || (this._coal = new THREE.MeshBasicMaterial({ color: 0xff3a08 }))); coals.position.y = 1.26; g.add(coals);
        for (let i = 0; i < 3; i++) {
          const fl = new THREE.Mesh(SS.geo('brzFlame', () => new THREE.ConeGeometry(0.17, 0.65, 8).translate(0, 0.32, 0)), fm[i ? 1 : 0]);
          fl.position.set(rand(-0.1, 0.1), 1.26, rand(-0.1, 0.1)); fl.scale.setScalar(i ? 0.8 : 1); g.add(fl); (this.fires || (this.fires = [])).push(fl);
        }
        bulb.position.y = 1.6; bulb.scale.setScalar(0.01);
      } else if (inside && th.tubes) { // a grimy fluorescent tube hanging on two chains
        const housing = new THREE.Mesh(SS.geo('tubeH', () => new THREE.BoxGeometry(1.3, 0.07, 0.22)), SS.std(0x5a5c58, null, 0.6, { metalness: 0.4 })); housing.position.y = WALL_H - 0.42; g.add(housing);
        bulb.geometry = SS.geo('tubeB', () => new THREE.CylinderGeometry(0.035, 0.035, 1.2, 8).rotateZ(Math.PI / 2)); bulb.position.y = WALL_H - 0.48;
        for (const s of [-1, 1]) { const ch = new THREE.Mesh(SS.geo('tubeC', () => new THREE.CylinderGeometry(0.006, 0.006, 0.4, 4)), SS.std(0x2a2a2a)); ch.position.set(s * 0.55, WALL_H - 0.2, 0); g.add(ch); }
        g.rotation.y = Math.random() < 0.5 ? 0 : Math.PI / 2; g.rotation.z = rand(-0.06, 0.06);
      } else if (!inside && th.style === 'harvest') { // Scarecrow Hollow: a farm lantern hanging off a crooked post
        const wood = this._hvWood || (this._hvWood = SS.std(0x4a3626, null, 0.95)), iron = this._hvIron || (this._hvIron = SS.std(0x26221e, null, 0.5, { metalness: 0.6 }));
        const post = new THREE.Mesh(SS.geo('hvLPost', () => new THREE.CylinderGeometry(0.07, 0.1, 2.9, 6)), wood); post.position.y = 1.45; post.rotation.z = rand(-0.05, 0.05); post.castShadow = true; g.add(post);
        const arm = new THREE.Mesh(SS.geo('hvLArm', () => new THREE.BoxGeometry(0.75, 0.08, 0.08)), wood); arm.position.set(0.32, 2.75, 0); g.add(arm);
        const hook = new THREE.Mesh(SS.geo('hvLHook', () => new THREE.CylinderGeometry(0.008, 0.008, 0.2, 4)), iron); hook.position.set(0.6, 2.62, 0); g.add(hook);
        const cap = new THREE.Mesh(SS.geo('hvLCap', () => new THREE.ConeGeometry(0.14, 0.13, 4)), iron); cap.position.set(0.6, 2.46, 0); cap.rotation.y = Math.PI / 4; g.add(cap);
        const foot = new THREE.Mesh(SS.geo('hvLFoot', () => new THREE.BoxGeometry(0.2, 0.04, 0.2)), iron); foot.position.set(0.6, 2.1, 0); g.add(foot);
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const rod = new THREE.Mesh(SS.geo('hvLRod', () => new THREE.CylinderGeometry(0.008, 0.008, 0.32, 4)), iron); rod.position.set(0.6 + a * 0.085, 2.27, b * 0.085); g.add(rod); }
        bulb.position.set(0.6, 2.26, 0); bulb.scale.set(1.1, 1.5, 1.1);
        g.rotation.y = rand(0, 6.28);
      } else if (inside && th.style === 'gakuen') { // Hoshikawa Academy: a twin-tube ceiling light, or a high-bay lamp in the gym
        const gym = kind === 'gym', hy = gym ? 8.4 : WALL_H - 0.04, body = this._gkLampM || (this._gkLampM = SS.std(0xf4f4f0, null, 0.5, { side: THREE.DoubleSide }));
        const housing = new THREE.Mesh(gym ? SS.geo('gkBay', () => new THREE.CylinderGeometry(0.16, 0.42, 0.4, 14, 1, true)) : SS.geo('gkTubeH', () => new THREE.BoxGeometry(1.4, 0.06, 0.36)), body); housing.position.y = hy; g.add(housing);
        if (gym) { const rod = new THREE.Mesh(SS.geo('gkBayRod', () => new THREE.CylinderGeometry(0.015, 0.015, 0.4, 4)), body); rod.position.y = hy + 0.4; g.add(rod); }
        bulb.geometry = gym ? SS.geo('gkBayB', () => new THREE.CircleGeometry(0.4, 14).rotateX(Math.PI / 2)) : SS.geo('gkTubeB', () => new THREE.CylinderGeometry(0.028, 0.028, 1.3, 8).rotateZ(Math.PI / 2));
        bulb.position.set(0, gym ? hy - 0.2 : hy - 0.06, gym ? 0 : -0.09);
        if (!gym) { const b2 = new THREE.Mesh(bulb.geometry, bulb.material); b2.position.set(0, hy - 0.06, 0.09); g.add(b2); }
      } else if (inside) {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 4), SS.std(0x111111)); cord.position.y = WALL_H - 0.45; g.add(cord);
        bulb.position.y = WALL_H - 0.95;
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.15, 12, 1, true), SS.std(0x2a2a2a, null, 0.6, { side: THREE.DoubleSide })); shade.position.y = WALL_H - 0.88; g.add(shade);
      } else {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.0, 6), SS.std(0x5a5a5e)); post.position.y = 0.5; g.add(post);
        const top = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), SS.std(0x6a6a6e)); top.position.y = 1.15; g.add(top);
        bulb.position.y = 1.15;
      }
      g.add(bulb); this.scene.add(g);
      const lm = SS.settings().lampsMax;
      if (this.lamps.length < (lm && lm !== 'auto' ? +lm : SS.qual().lamps)) {
        const base = kind === 'flood' ? 2.6 : pulse ? 2.2 : th.style === 'gakuen' ? 0.5 : 1.6; // (a school in daylight: the tubes only add a little)
        const l = new THREE.PointLight(color, base, kind === 'flood' ? 16 : 10, 1.8); g.updateMatrixWorld(true); bulb.getWorldPosition(l.position); this.scene.add(l);
        this.lamps.push({ l, base, bulb, ph: rand(0, 10), off: 0, fire: th.style === 'hell', pulse }); // braziers flicker like fire; alarm lights pulse
      }
    }
    addShrine(x, z) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2;
      const red = SS.std(0x4a0e0a, null, 0.8), dark = SS.std(0x120a08);
      const add = (geom, mat, px, py) => { const m = new THREE.Mesh(geom, mat); m.position.set(px, py, 0); m.castShadow = true; g.add(m); };
      for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.12, 0.14, 2.8, 10), red, s * 0.95, 1.4);
      add(new THREE.BoxGeometry(2.9, 0.2, 0.3), dark, 0, 2.85); add(new THREE.BoxGeometry(2.6, 0.15, 0.26), red, 0, 2.65); add(new THREE.BoxGeometry(2.2, 0.12, 0.18), red, 0, 2.1);
      this.scene.add(g);
      this.fx.decal('write0', new V3(x, 0, z), UP, 2.4, 0.9, 0, true);
    }

    // Blood on walls, corpses, writing — set dressing
    bareAt(c, r) { return !!(this.town && this.town.bare && this.town.bare(c, r)); }
    bareHit(p, n) { return Math.abs(n.y) < 0.5 && this.bareAt(Math.round((p.x + n.x * 0.3) / S), Math.round((p.z + n.z * 0.3) / S)); }
    buildDecor() {
      if (this.map.home || this.map.bare) return; // (your own safe room: nobody has bled in here. And Nowhere: snow, and nothing on it)
      const fx = this.fx, faces = [];
      for (const it of this.items) {
        if (!SOLID.includes(it.ch) || (this.town && it.ch === '#') || (this.indoor && it.ch !== '#')) continue; // blood goes on house walls, not the town's outer fence
        for (const [dc, dr] of DIR4) {
          const nc = it.c + dc, nr = it.r + dr;
          if (nr < 0 || nc < 0 || nr >= this.rows || nc >= this.cols || !this.walk(nc, nr) || this.bareAt(nc, nr)) continue;
          faces.push({ x: it.c * S + dc * (S / 2), z: it.r * S + dr * (S / 2), n: new V3(dc, 0, dr) });
        }
      }
      if (this.indoor || this.town) {
        for (let i = 0; i < 26 && faces.length; i++) {
          const f = pick(faces), along = new V3(f.n.z, 0, -f.n.x).multiplyScalar(rand(-0.7, 0.7));
          const key = pick(['splat0', 'splat1', 'splat2', 'drip', 'drip', 'hand', 'hand', 'smear']);
          const y = key === 'hand' ? rand(0.6, 1.7) : rand(0.3, 2.4);
          const s = key === 'smear' ? rand(1.2, 2) : rand(0.4, 1.2);
          fx.decal(key, new V3(f.x, y, f.z).add(along), f.n, s, key === 'smear' ? s * 0.25 : s, key === 'hand' || key === 'drip' ? 0 : rand(0, 6.28), true);
        }
        for (let i = 0; i < 4 && faces.length; i++) {
          const f = pick(faces);
          fx.decal('write' + Math.floor(Math.random() * ((SS.WRITINGS && SS.WRITINGS.length) || 6)), new V3(f.x, rand(1.3, 1.9), f.z), f.n, rand(1.6, 1.9), 0.62, rand(-0.06, 0.06), true);
        }
      }
      const pFar = this.floors.filter((t) => Math.hypot(t.c - this.start.c, t.r - this.start.r) > 2);
      for (let i = 0; i < 18; i++) {
        const t = pick(this.floors), key = pick(['pool', 'splat0', 'splat1', 'smear', 'splat2']);
        fx.decal(key, new V3(t.c * S + rand(-0.7, 0.7), 0, t.r * S + rand(-0.7, 0.7)), UP, key === 'smear' ? rand(1.5, 2.5) : rand(0.6, 1.6), key === 'smear' ? 0.5 : undefined, rand(0, 6.28), true);
      }
      const decor = new THREE.Group(); // corpses and gore never move: merged below to save draw calls
      for (let i = 0; i < 6 && pFar.length; i++) {
        const t = pick(pFar), h = SS.buildZombie('walker', true, this.map.id);
        const x = t.c * S + rand(-0.5, 0.5), z = t.r * S + rand(-0.5, 0.5), J = h.J;
        h.root.position.set(x, 0.12, z); h.root.rotation.y = rand(0, 6.28); h.root.rotation.x = Math.random() < 0.5 ? -1.52 : 1.52;
        J.shL.rotation.set(rand(-2, 0.5), 0, rand(0.2, 1.4)); J.shR.rotation.set(rand(-2, 0.5), 0, -rand(0.2, 1.4));
        J.thL.rotation.x = rand(-0.4, 0.2); J.thR.rotation.x = rand(-0.2, 0.4); J.knL.rotation.x = rand(0, 1); J.head.rotation.z = rand(-0.8, 0.8);
        if (Math.random() < 0.4) J.head.visible = false;
        if (Math.random() < 0.3) J.elL.visible = false;
        decor.add(h.root);
        fx.decal('pool', new V3(x, 0, z), UP, rand(1.6, 2.4), undefined, rand(0, 6.28), true);
        for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(pick(fx.chunkGeo), Math.random() < 0.3 ? fx.bone : fx.meat); m.position.set(x + rand(-0.8, 0.8), 0.03, z + rand(-0.8, 0.8)); m.rotation.set(rand(0, 6), rand(0, 6), 0); decor.add(m); }
      }
      decor.traverse((o) => { o.userData.noCollide = true; }); // you step over them: a raised knee must never shut a stairway
      SS.mergeStatic(decor, this.scene);
      const stone = SS.std(0x4a4a4e, null, 0.95);
      for (const sp of this.spawns) {
        const x = sp.c * S, z = sp.r * S;
        if (this.map.theme.style === 'forest' || (this.town && this.town.headstone && this.town.headstone(sp.c, sp.r))) {
          const hs = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.8, 0.14), stone); hs.position.set(x, 0.4, z - 0.7); hs.rotation.set(rand(-0.15, 0.1), rand(-0.3, 0.3), rand(-0.12, 0.12)); hs.castShadow = true; this.scene.add(hs);
        }
        fx.decal('hole', new V3(x, 0, z), UP, 1.5, undefined, rand(0, 6.28), true);
      }
      if (this.isHost) for (const it of this.items) { // starting loot (host decides, guests get it over the network)
        if (it.ch === 'F') { const stash = (this.map.stash || []).some(([c, r]) => c === it.c && r === it.r); this.spawnLoot('weapon', it.c * S, it.r * S, { type: pick(SS.WEAPON_LOOT.slice(stash ? 4 : 1)), rar: stash ? 3 + (Math.random() < 0.35 ? 1 : 0) : rollRarity(1, 0), life: stash ? 9999 : undefined }); } // hidden rooms hold the good stuff
        if (it.ch === 'H') this.spawnLoot(Math.random() < 0.5 ? 'ammo' : 'medkit', it.c * S, it.r * S, { life: 9999 });
      }
    }

    // ---------------- players ----------------
    makeWeapon(type, rar) {
      const d = SS.WEAPONS[type], max = Math.round(d.reserve * (1 + 0.3 * this.upg.ammo));
      return { type, rar, mag: d.mag, reserve: max, max };
    }
    spawnPos(id) {
      const ids = this.net ? Object.keys(this.net.players).sort() : [id];
      const i = Math.max(0, ids.indexOf(id)), off = [[0, 0], [0.9, 0], [0, 0.9], [0.9, 0.9]][i % 4];
      const p = new V3(this.start.c * S + off[0], 0, this.start.r * S + off[1]);
      if (!this.canStand(p.x, p.z, 0.3)) p.set(this.start.c * S, 0, this.start.r * S);
      return p;
    }
    buildPlayer() {
      const u = this.upg, pos = this.spawnPos(this.myId);
      const cx = ((this.cols - 1) * S) / 2, cz = ((this.rows - 1) * S) / 2;
      const yaw = Math.atan2(-(cx - pos.x), -(cz - pos.z));
      const second = [null, 'revolver', 'smg', 'rifle'][u.start];
      this.player = {
        pos, yaw, pitch: -0.05, hp: 100, maxHp: 100, stamina: 100, regenT: 0,
        walkT: 0, move: 0, dirSign: 1, sprint: false, kick: 0, bloom: 0, jy: 0, vy: 0, cr: 0, sl: 0, slideT: 0, slideCd: 0, slideX: 0, slideZ: 0, slideV: 0,
        weapons: [this.makeWeapon('pistol', 0), second ? this.makeWeapon(second, 0) : null], cur: second ? 1 : 0,
        reloadT: 0, reloadMax: 1, switchT: 0, fireCd: 0, knifeCd: 0, knifeT: 0, dead: false, down: false, bleed: 0, deadT: 0,
        knock: new V3(),
      };
      const h = SS.buildPlayer(this.sv.equip.outfit, this.sv.equip.gear, this.sv.equip.back, { fold: true }); h.root.traverse((q) => { if (q.userData.own) q.userData.own(q); }); // (what is too big to stand behind)
      this.pRoot = h.root; this.pJ = h.J;
      this.pRoot.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      this.scene.add(this.pRoot);
      this.equipModel();
    }
    skinFor(type) { return SS.Skins ? SS.Skins.forType(this.sv.equip.wskins, type) : null; } // the weapon skin this weapon wears
    equipModel() {
      const w = this.player.weapons[this.player.cur];
      if (this.gunMesh) { this.pJ.handR.remove(this.gunMesh); if (SS.Skins) SS.Skins.free(this.gunMesh); }
      this.curSkin = w.forged ? null : this.skinFor(w.type); // (a forged weapon is a new weapon: it wears no skin)
      this.gunMesh = SS.buildGun(w.type, w.rar, this.curSkin, 'world', !!w.forged);
      this.gunMesh.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      SS.seatGun(this.gunMesh);
      this.pJ.handR.add(this.gunMesh);
      if (this.vm) this.equipViewmodel();
    }

    // ---------------- first-person viewmodel (arms + gun drawn on top of the world) ----------------
    buildViewmodel() {
      const th = this.map.theme, o = SS.OUTFITS.find((x) => x.id === this.sv.equip.outfit) || SS.OUTFITS[0];
      const sc = this.vmScene = new THREE.Scene();
      this.vmCam = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.01, 10);
      this.vmHemi = new THREE.HemisphereLight(th.sky, 0x0a0606, th.ambient * 0.85); sc.add(this.vmHemi);
      const key = new THREE.PointLight(0xfff0d8, 1.6, 3, 1.2); key.position.set(0.35, 0.45, -0.15); sc.add(key); // flashlight spill from above
      const back = new THREE.PointLight(0xc8c0ff, 0.7, 2.5, 1.5); back.position.set(-0.2, 0.1, 0.25); sc.add(back);
      this.vmMuzzleLight = new THREE.PointLight(0xffb060, 0, 2.5, 2); sc.add(this.vmMuzzleLight);
      const root = new THREE.Group(); sc.add(root);
      // the arms (js/hands.js): one-surface hands coloured vertex by vertex, shaped forearms, sleeves with a cuff and folds
      const W = o.anime ? 0.25 : 1, grit = (c) => SS.grit(o, c), fine = SS.realLevel ? SS.realLevel() : 1; SS.clothRes = fine >= 2 ? 4 : fine ? 2 : 1; // the sleeves as the body wears them (two-tone jackets too)
      const sleeve = o.plainSleeves ? SS.std(0xffffff, SS.fabricTex(grit(o.top[0]), o.plainSleeves === true ? 'plain' : o.plainSleeves, 0, W), 0.8)
        : o.sleeveColor ? SS.std(0xffffff, SS.fabricTex(grit(o.sleeveColor), o.sleevePat || 'plain', 0, W), o.sleevePat ? 0.85 : 0.6)
        : SS.std(0xffffff, SS.fabricTex(grit(o.top[0]), o.top[1], 0, W), 0.85);
      this.vmSleeve = sleeve; SS.clothRes = 1; if (SS.Clothes && SS.clothMat) SS.clothMat(sleeve, SS.Clothes.armOf(o), 0.3, 0.36); // the weave and the creases, close up
      sleeve.vertexColors = true; // the dark lining, the rolled edge, the shade in the folds
      const fem = o.body === 'f', lk = SS.Hands.look(o), rib = SS.Hands.RIB.includes(String(o.top[1]).split(':')[0]);
      const skinHex = o.anime ? o.skin : new THREE.Color(o.skin).lerp(new THREE.Color(0xa8987f), fem ? 0.06 : 0.1).getHex(); // a little sallow, like the body
      const skin = SS.Hands.skinMat(skinHex), glove = o.gloves ? SS.Hands.gloveMat(o.gloves) : null;
      // a girl's hands: slimmer, her nails painted (her ring finger in a second colour), maybe a ring, and round a bare wrist a
      // scrunchie, a hair tie or beads; knitted sleeves come down over her wrists; arm warmers if the outfit has them
      this.vmArm = { skin: skinHex, glove: !!o.gloves, sleeves: o.sleeves === 'long' ? 'long' : 'bare', rib, fem, paws: fem && rib,
        nails: lk.nails, nails2: lk.nails2, ring: lk.ring, wrist: o.sleeves !== 'long' && !o.gloves ? lk.warm || lk.wrist : null };
      SS.Hands.warm(this.vmArm); // every grip now, not when a gun is first drawn mid-fight
      const mats = [skin, sleeve, glove || skin, SS.Hands.accMat()];
      const fore = (s) => new THREE.Mesh(SS.Hands.forearm(s, this.vmArm), mats);
      const hand = (s) => new THREE.Mesh(SS.Hands.hand(s, s < 0 ? 'grip' : 'support', this.vmArm), glove || skin);
      const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: SS.DECAL_TEX.flash, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      flash.visible = false; flash.scale.setScalar(0.13);
      this.vm = { root, foreR: fore(-1), foreL: fore(1), handR: hand(-1), handL: hand(1), flash, gun: null, flashT: 0 }; SS.Stab.build(this); // (the knife: js/knife.js)
      this.equipViewmodel();
    }
    equipViewmodel() {
      const vm = this.vm, w = this.weapon;
      if (vm.gun) { vm.root.remove(vm.gun); if (SS.Skins) SS.Skins.free(vm.gun); }
      this.curSkin = w.forged ? null : this.skinFor(w.type);
      const g = vm.gun = SS.buildGun(w.type, w.rar, this.curSkin, 'vm', !!w.forged);
      g.rotation.y = Math.PI; // barrel points away from the camera
      g.add(vm.foreR, vm.foreL, vm.handR, vm.handL);
      g.userData.muzzle.add(vm.flash);
      vm.root.add(g);
      // hip and aim positions: when aiming, the sight sits exactly on the screen centre
      const d = SS.WEAPONS[w.type], s = g.userData.sight, long = d.wonder || ['shotgun', 'rifle', 'lmg', 'dbarrel', 'sniper', 'battle'].includes(w.type);
      vm.hip = new V3(long ? 0.15 : 0.13, long ? -0.14 : -0.12, long ? -0.44 : -0.36);
      vm.adsDist = g.userData.scope || (w.rar >= 2 && !d.wonder && !['pistol', 'revolver', 'shotgun', 'dbarrel'].includes(w.type)) ? 0.2 : 0.27;
      const sf = this.curSkin ? SS.Skins.flash(this.curSkin) : null; // a skin flashes in its own colour
      const fc = w.forged && !d.wonder ? SS.FORGE_COLOR : null; // a forged gun flashes witch-fire
      vm.flash.material.color.setHex(fc !== null ? fc : d.wonder ? d.color : sf !== null ? sf : 0xffffff); this.vmMuzzleLight.color.setHex(fc !== null ? fc : d.wonder ? d.color : sf !== null ? sf : 0xffb060); // wonder weapons flash in their own color
      vm.ads = new V3(s.x, -s.y, -vm.adsDist + s.z);
      vm.foreGrip = g.userData.fore.clone(); vm.magPt = g.userData.mag.clone();
      vm.melee = !!d.melee; vm.saw = !!d.saw; vm.handL.visible = vm.foreL.visible = true; // both hands on every weapon
      if (d.melee) { const hs = g.userData.hands || [0, 0.2]; vm.hip = hs[1] < hs[0] ? new V3(0.24, -0.25, -0.56) : new V3(0.25, -0.31, -0.56); vm.ads = vm.hip.clone(); vm.flash.visible = false; } // further out and to the right: the hands keep to the corner
      if (d.saw) { vm.hip = new V3(0.27, -0.33, -0.66); vm.ads = vm.hip.clone(); } // the chainsaw is big: a little further off
      this.seatHands(g, w.type, !!d.melee);
      vm.handLq0 = vm.handL.quaternion.clone(); vm.handLpose = vm.handLcur = d.melee ? 'fist' : w.type === 'pistol' || w.type === 'revolver' ? 'cup' : 'support'; // the left hand at rest
      if (!this.anim && SS.WeaponAnim) this.anim = new SS.WeaponAnim(this); // every weapon moves its own way (js/anims.js)
      if (this.anim) this.anim.equip(g, w);
    }
    // Put the hands on the gun the way you really hold one (gun space: barrel +z, up +y, your right is -x).
    // Each hand model has a "closed" point inside its curled fingers; that point goes on the grip, the handguard or the handle.
    seatHands(g, type, melee) {
      const vm = this.vm, B = (x, y, z) => new THREE.Matrix4().makeBasis(x, y, z), q = new THREE.Quaternion();
      const place = (mesh, R, inHand, onGun) => { q.setFromRotationMatrix(R); mesh.quaternion.copy(q); mesh.position.copy(onGun).sub(inHand.clone().applyQuaternion(q)); return mesh.position.clone(); };
      const tilt = 0.15, Rgrip = B(new V3(1, 0, 0), new V3(0, Math.sin(tilt), -Math.cos(tilt)), new V3(0, Math.cos(tilt), Math.sin(tilt))); // palm on the grip's right side, knuckles forward
      const Rpole = B(new V3(-1, 0, 0), new V3(0, -1, 0), new V3(0, 0, 1)); // round a handle that points forward, the wrist under it
      const gz = melee ? 0 : this.probeGrip(g, g.userData.grip ? g.userData.grip.z : -0.012), pistol = type === 'pistol' || type === 'revolver';
      vm.handR.geometry = SS.Hands.hand(-1, melee ? 'fist' : 'grip', this.vmArm);
      vm.handL.geometry = SS.Hands.hand(1, melee ? 'fist' : pistol ? 'cup' : 'support', this.vmArm);
      if (melee) { // both fists on the handle, held up and across the body, the forearms coming up from below the screen:
        // both hands grip the same way: the thumb up the handle toward the head and the fingers wrapping round the front
        // (the left hand is a mirror image, so its x is turned the other way to show the same side of the fist)
        const [zR, zL] = g.userData.hands || [0, 0.2], MP = MELEE_POSE;
        const toGun = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, MP.lean)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(MP.pitch, Math.PI, MP.roll))).invert(); // screen → weapon, at rest
        const gunDir = (x, y, z) => new V3(x, y, z).normalize().applyQuaternion(toGun);
        const frame = (xs) => { // a fist round the handle (its z, thumb side toward the head), its x turned toward (xs = 1) or away from the screen
          const z = new V3(0, 0, 1), x = gunDir(0, 0.2 * xs, xs);
          x.addScaledVector(z, -x.dot(z)).normalize();
          return B(x, new V3().crossVectors(z, x), z);
        };
        vm.wristR = place(vm.handR, frame(1), new V3(0.026, -0.08, 0), new V3(0, 0, zR));
        vm.elbowR = vm.wristR.clone().addScaledVector(gunDir(0.35, -0.86, 0.36), 0.32); // the forearm comes up from the bottom right; the wrist bends
        vm.lAt = vm.foreGrip = new V3(0, 0, zL);
        vm.wristL = place(vm.handL, frame(-1), new V3(-0.026, -0.08, 0), vm.lAt); // the same grip as the right hand, mirrored
        vm.elbowLd = gunDir(0.06, -0.92, 0.38).multiplyScalar(0.32); // straight up from the bottom, right of centre
        return;
      }
      vm.wristR = place(vm.handR, Rgrip, new V3(0.03, -0.066, 0), new V3(0, -0.025, gz));
      vm.elbowR = vm.wristR.clone().add(new V3(-0.05, -0.13, -0.3));
      if (pistol) { // the other hand wraps round the shooting hand from the left
        vm.lAt = new V3(0.006, -0.058, gz + 0.004);
        vm.wristL = place(vm.handL, Rgrip, new V3(-0.036, -0.08, 0), vm.lAt);
        vm.elbowLd = new V3(0.17, -0.16, -0.24);
      } else { // under the handguard: the palm cupped up against it, the fingers up the far side and over the top, the thumb forward along the near side.
        // The hand is turned a little toward the gun (its palm up and in) and a little forward, and the forearm comes up from the lower left
        // and back toward you: the wrist bends about as far as a real one does. (Straight up from below, it bent 90°: a lump at the heel of the hand.)
        const Rfore = B(new V3(0, -1, 0), new V3(1, 0, 0), new V3(0, 0, 1)), f = vm.foreGrip, hg = this.probeHandguard(g, f), Q = THREE.Quaternion;
        const qL = new Q().setFromAxisAngle(new V3(0, 1, 0), 0.15).multiply(new Q().setFromAxisAngle(new V3(0, 0, 1), 0.25)).multiply(new Q().setFromRotationMatrix(Rfore));
        vm.handL.quaternion.copy(qL);
        vm.lAt = f.clone();
        vm.wristL = new V3(hg.far + 0.006, hg.bottom - 0.012, f.z).sub(new V3(-0.0165, -0.09, 0).applyQuaternion(qL)); // the base of the fingers (on the palm side) at the far bottom edge
        vm.handL.position.copy(vm.wristL);
        vm.elbowLd = new V3(0.2, -0.24, -0.2).setLength(0.37); // (its end stays below the screen, even at a wide weapon field of view)
      }
    }
    // Cast a ray at the gun model itself (gun space in and out), ignoring the arms and hands on it
    gunRay(g) {
      const vm = this.vm, parts = [], rc = new THREE.Raycaster();
      g.traverse((o) => { if (o.isMesh && o !== vm.handR && o !== vm.handL && o !== vm.foreR && o !== vm.foreL && !o.userData.noProbe) parts.push(o); });
      g.updateMatrixWorld(true);
      const M = g.matrixWorld, inv = M.clone().invert();
      return (o, d) => { rc.set(o.clone().applyMatrix4(M), d.clone().transformDirection(M)); rc.far = 1; const h = rc.intersectObjects(parts, false)[0]; return h ? h.point.applyMatrix4(inv) : null; };
    }
    // Where the grip really is: scan along the gun at grip height for the solid column closest to where it should be
    probeGrip(g, guess) {
      const cast = this.gunRay(g), hits = [];
      for (let z = -0.14; z <= 0.06; z += 0.004) { const h = cast(new V3(-0.3, -0.05, z), new V3(1, 0, 0)); hits.push(!!(h && h.x < 0.03)); }
      let best = null;
      for (let i = 0; i < hits.length;) { // runs of solid samples: the grip is the run nearest the guess
        if (!hits[i]) { i++; continue; }
        let j = i; while (j < hits.length && hits[j]) j++;
        const z0 = -0.14 + i * 0.004, z1 = -0.14 + (j - 1) * 0.004, mid = (z0 + z1) / 2;
        if (z1 - z0 < 0.12 && (best === null || Math.abs(mid - guess) < Math.abs(best - guess))) best = mid;
        i = j;
      }
      return best !== null && Math.abs(best - guess) < 0.06 ? best : guess;
    }
    // Where the handguard really is at the support hand: every gun is built differently, so look (cast rays at the model)
    // for its underside straight below the hand and for its far side (your right) just above that.
    probeHandguard(g, f) {
      const cast = this.gunRay(g);
      const up = cast(new V3(0, f.y - 0.25, f.z), new V3(0, 1, 0));
      const bottom = up && Math.abs(up.y - f.y) < 0.06 ? up.y : f.y;
      const side = cast(new V3(-0.3, bottom + 0.016, f.z), new V3(1, 0, 0));
      const far = side && side.x < -0.006 && side.x > -0.07 ? side.x : -0.024;
      return { bottom, far };
    }
    // Point a forearm from the wrist toward the elbow, turned about its length to go on from the hand (handQ: the hand's
    // turn): the forearm's palm side under the palm, its thumb side (its -z) on the thumb's side of the hand
    vmLimb(mesh, wrist, elbow, handQ) {
      const d = elbow.clone().sub(wrist), len = d.length() || 1; d.divideScalar(len);
      mesh.position.copy(wrist);
      const z = new V3(0, 0, -1).applyQuaternion(handQ); z.addScaledVector(d, -z.dot(d));
      if (z.lengthSq() < 1e-6) mesh.quaternion.setFromUnitVectors(new V3(0, -1, 0), d);
      else { const y = d.clone().negate(); z.normalize(); mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3().crossVectors(y, z), y, z)); }
      mesh.scale.set(1, len / 0.34, 1);
    }
    setView(v) {
      this.view = v === 'first' ? 'first' : 'third'; if (this.view === 'third') this.camFx.dist = 0.5; else this.camFx.fovPunch += 9; // (the camera pulls back out of the head, or dives in)
      SS.settings().view = this.view; SS.Save.save();
      if (this.onViewChange) this.onViewChange();
    }
    get fp() { return this.view === 'first' && !this.isOut() && !(this.emo && this.emo.on); }
    updateViewmodel(dt) {
      const vm = this.vm, p = this.player, C = this.camFx, set = SS.settings();
      vm.root.visible = this.fp;
      this.vmCam.aspect = innerWidth / innerHeight; this.vmCam.updateProjectionMatrix();
      if (!this.fp) { if (this.anim && this.anim.def) { this.anim.pose(dt, new V3(), new V3()); this.anim.hands(vm); this.anim.update(dt); } return; } // (its reload still sounds)
      this.vmHemi.intensity = this.hemi.intensity * 0.85; this.vmHemi.color.copy(this.hemi.color);
      const g = vm.gun, ads = this.ads, bob = set.bob ? C.amp : 0, ph = p.walkT;
      // weapon sway follows the mouse with a little lag
      { const f = 1 / Math.max(0.25, dt * 60), tx = clamp(-C.lookDX * 0.0009 * f, -0.05, 0.05), ty = clamp(C.lookDY * 0.0009 * f, -0.05, 0.05), n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; // it swings after the mouse on a soft spring and settles
        for (let i = 0; i < n; i++) { C.swVX = (C.swVX || 0) + ((tx - C.swayX) * 190 - (C.swVX || 0) * 19) * h; C.swayX += C.swVX * h; C.swVY = (C.swVY || 0) + ((ty - C.swayY) * 190 - (C.swVY || 0) * 19) * h; C.swayY += C.swVY * h; } }
      C.lookDX = 0; C.lookDY = 0;
      C.vmKick *= Math.exp(-14 * dt); C.vmKickR *= Math.exp(-12 * dt);
      const pos = vm.hip.clone().lerp(vm.ads, ads);
      const rot = new V3(0, 0.03 * (1 - ads), 0);
      const k = 1 - ads * 0.85;
      pos.x += (Math.sin(ph) * 0.014 * bob + C.swayX) * k;
      pos.y += (-Math.sqrt(Math.cos(ph) ** 2 + 0.05) * 0.012 * bob + C.swayY + Math.sin(this.clock * 1.6) * 0.0025) * k;
      rot.z += (Math.sin(ph) * 0.025 * bob - (this.strafeInput || 0) * 0.07) * k;
      rot.y += C.swayX * 1.6 * k; rot.x += C.swayY * 1.6 * k; rot.z += C.swayX * 1.1 * k; pos.x += Math.sin(this.clock * 0.83) * 0.0016 * k;
      pos.z += C.vmKick; rot.x += C.vmKickR;
      C.vmJump = lerp(C.vmJump, clamp(-(p.vy || 0) * 0.006, -0.026, 0.026), 1 - Math.exp(-10 * dt)); // the gun lags behind a jump
      pos.y += (C.vmJump + C.landY * 0.35) * k; rot.x -= C.vmJump * 1.4 * k;
      // sprint: gun swings down and to the side
      const sp = C.sprint;
      pos.x += 0.04 * sp; pos.y -= 0.05 * sp; pos.z += 0.03 * sp;
      rot.x -= 0.45 * sp; rot.y += 0.55 * sp; rot.z += 0.25 * sp;
      const sl = C.slide || 0; if (sl > 0.001) { pos.x -= 0.014 * sl * k; pos.y -= 0.02 * sl * k; rot.z += 0.3 * sl * k; } // sliding: the gun cants over, still pointed ahead
      // reload / weapon switch / knife (a weapon that moves its own way does its own: js/anims.js)
      const A = this.anim && this.anim.def ? this.anim : null;
      let handL = vm.foreGrip.clone();
      if (p.reloadT > 0 && !(A && A.L.reload)) {
        const t = 1 - p.reloadT / p.reloadMax, e = Math.sin(t * Math.PI);
        rot.z += e * 0.6; rot.x += e * 0.3; pos.y -= e * 0.05; pos.x -= e * 0.03;
        const m = clamp((t - 0.15) / 0.25, 0, 1) * (1 - clamp((t - 0.6) / 0.25, 0, 1)); // hand goes to the magazine and back
        handL = vm.foreGrip.clone().lerp(vm.magPt.clone().add(new V3(0, -0.06 - Math.sin(t * Math.PI * 2) * 0.04, 0)), m);
      }
      if (p.switchT > 0 && !(A && A.L.draw)) { let e = p.switchT / 0.45; e = e * e * (3 - 2 * e); pos.y -= e * 0.25; rot.x -= e * 0.7; }
      const dl = Math.max(this.perks ? this.perks.vmLower() : 0, this.forge ? this.forge.vmLower() : 0); // drinking a perk: the gun goes down out of sight
      if (dl > 0) { pos.y -= dl * 0.34; pos.x += dl * 0.05; rot.x -= dl * 0.9; rot.z -= dl * 0.3; }
      const dr = rot.clone(); if (A) A.pose(dt, pos, rot, dl); dr.subVectors(rot, dr); // how far its own moves turn it
      SS.Stab.body(this, dt, pos, rot); // the knife: the gun goes out of the way (js/knife.js)
      if (vm.melee) { // first person: held up over the shoulder, then a wind-up and a diagonal chop across the view
        rot.x += MELEE_POSE.pitch; rot.z += MELEE_POSE.roll; let lean = MELEE_POSE.lean; // rolled half a turn: blades and edges face away from you
        if (vm.saw && SS.Chainsaw) { const o = SS.Chainsaw.vmPose(p); rot.x += o.rx; lean += o.lean; pos.x += o.x; pos.y += o.y; pos.z += o.z; } // the chainsaw: brought down and juddering while revved
        else if (SS.ODDMELEE) { const o = SS.ODDMELEE.vmPose(this); if (o) { rot.x += o.rx; lean += o.lean; pos.x += o.x; pos.y += o.y; pos.z += o.z; } }
        else if ((p.swingT || 0) > 0 && !(A && A.L.fire && A.L.fire.kind === 'swing')) { // (a weapon with its own swings: js/anims2.js)
          const t = 1 - p.swingT / p.swingMax, sm = (a, b, x) => { const kk = clamp((x - a) / (b - a), 0, 1); return kk * kk * (3 - 2 * kk); };
          const up = sm(0, 0.22, t) * (1 - sm(0.22, 0.42, t)), strike = sm(0.22, 0.42, t) * (1 - sm(0.58, 1, t));
          rot.x += up * 0.55 - strike * 2.0; lean += -up * 0.45 + strike * 1.0;
          pos.x += up * 0.05 - strike * 0.32; pos.y += up * 0.06 - strike * 0.12; pos.z -= strike * 0.1;
        }
        vm.root.rotation.z = lean + (A ? A.lean || 0 : 0);
      } else vm.root.rotation.z = 0;
      g.position.copy(pos); g.rotation.set(rot.x, Math.PI + rot.y, rot.z);
      // while a weapon is turned in the hands the elbows stay about where they were on screen: the wrists do the turning
      let fixE = (e) => e;
      if (A && (dr.x || dr.y || dr.z)) {
        const qf = g.quaternion.clone().invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rot.x - dr.x, Math.PI + rot.y - dr.y, rot.z - dr.z)));
        fixE = (e) => e.clone().lerp(e.clone().applyQuaternion(qf), 0.75);
      }
      this.vmLimb(vm.foreR, vm.wristR, fixE(vm.elbowR), vm.handR.quaternion); vm.handR.position.copy(vm.wristR);
      const H = A ? A.hands(vm) : null; // the left hand: on a part, a fresh magazine, a shell... (js/anims.js)
      if (H) {
        vm.handL.quaternion.copy(H.q); if (vm.handLcur !== H.h) { vm.handL.geometry = SS.Hands.hand(1, H.h, this.vmArm); vm.handLcur = H.h; }
        this.vmLimb(vm.foreL, H.p, fixE(H.e), H.q); vm.handL.position.copy(H.p);
      } else {
        if (vm.handLq0) vm.handL.quaternion.copy(vm.handLq0);
        if (vm.handLpose && vm.handLcur !== vm.handLpose) { vm.handL.geometry = SS.Hands.hand(1, vm.handLpose, this.vmArm); vm.handLcur = vm.handLpose; }
        const wl = vm.wristL.clone().add(handL.sub(vm.foreGrip)); // the left hand travels with the reload (to the magazine and back)
        this.vmLimb(vm.foreL, wl, fixE(wl.clone().add(vm.elbowLd)), vm.handL.quaternion); vm.handL.position.copy(wl);
      }
      SS.Stab.hand(this); // the knife, in the left hand
      if (A) A.update(dt);
      vm.flashT -= dt; vm.flash.visible = vm.flashT > 0; this.vmMuzzleLight.intensity = vm.flashT > 0 ? 2.5 : 0;
      if (vm.flashT > 0) { g.userData.muzzle.getWorldPosition(this.vmMuzzleLight.position); }
      if (this.perks) this.perks.updateVM(); // the hand and the bottle
    }
    // World position of the muzzle as seen in first person (viewmodel space → world)
    vmMuzzleWorld() {
      const v = new V3(); this.vm.gun.userData.muzzle.getWorldPosition(v);
      // the viewmodel has its own lens: put the point where it shows on screen, a little nearer than it would be in the world
      const k = 0.55 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) / Math.tan(THREE.MathUtils.degToRad(this.vmCam.fov) / 2);
      v.z *= 0.55; v.x *= k; v.y *= k;
      return v.applyMatrix4(this.camera.matrixWorld);
    }
    get weapon() { return this.player.weapons[this.player.cur]; }
    isGirl() { const o = SS.OUTFITS.find((x) => x.id === (this.sv && this.sv.equip && this.sv.equip.outfit)); return !!(o && o.body === 'f'); } // a girl's outfit cries out in a girl's voice
    isOut() { return this.player.down || this.player.dead; }
    perk(id) { return !!(this.perks && this.perks.has(id)); } // do you hold this perk drink?
    reviveTime() { return this.perks ? this.perks.reviveTime() : 3; }

    addRemote(id) {
      if (this.remotes[id] || id === this.myId) return this.remotes[id];
      const info = (this.net && this.net.players[id]) || (this.md && this.md.info && this.md.info(id)) || { name: 'Survivor', outfit: 'survivor', gear: 'none', back: 'none' };
      const h = SS.buildPlayer(info.outfit, info.gear, info.back);
      this.scene.add(h.root);
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: SS.tex(256, 64, (x, w, hh) => {
        x.font = '600 34px Oswald, Arial Narrow, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        if (info.pr && SS.Prestige) { SS.Prestige.paint(x, esc(info.name).toUpperCase(), w / 2, hh / 2 + 1, 34, info.pr); return; } // prestige: black and gold
        x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, 8, w, hh - 16);
        x.fillStyle = '#e8e2d4'; x.fillText(esc(info.name).toUpperCase(), w / 2, hh / 2 + 2);
      }), depthTest: false, transparent: true }));
      tag.scale.set(0.9, 0.22, 1); tag.position.y = 2.05; tag.renderOrder = 5; h.root.add(tag);
      // a red ring pulses on the floor around a downed teammate, with a ping rolling outward
      const ring = new THREE.Group(), ringMat = (op) => new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const ringA = new THREE.Mesh(SS.geo('rvRingA', () => new THREE.RingGeometry(0.62, 0.72, 40).rotateX(-Math.PI / 2)), ringMat(0.5));
      const ringB = new THREE.Mesh(SS.geo('rvRingB', () => new THREE.RingGeometry(0.3, 0.36, 32).rotateX(-Math.PI / 2)), ringMat(0.5));
      ring.add(ringA, ringB); ring.visible = false; this.scene.add(ring);
      const pos = this.spawnPos(id);
      const r = {
        id, name: info.name, pr: info.pr || 0, root: h.root, J: h.J, free: h.free, tag, ring, ringA, ringB, pos, tx: pos.x, tz: pos.z, yaw: 0, pitch: 0, walkT: 0, move: 0, dirSign: 1,
        sprint: false, kick: 0, reloadT: 0, reloadMax: 1, switchT: 0, knifeT: 0, w: '', rar: 0, dn: false, dd: false, deadT: 0, hp: 100, bleed: 0, last: null,
      };
      this.remotes[id] = r;
      this.setRemoteGun(r, 'pistol', 0);
      return r;
    }
    setRemoteGun(r, type, rar, fg) {
      fg = !!fg; // forged (js/forge.js): its own model, no skin
      const info = this.net && this.net.players[r.id], sk = !fg && SS.Skins && info ? SS.Skins.forType(SS.Skins.clean(info.ws), type) : null; // the skins they wear
      if (r.w === type && r.rar === rar && r.sk === sk && r.fg === fg) return;
      r.w = type; r.rar = rar; r.sk = sk; r.fg = fg;
      if (r.gun) { r.J.handR.remove(r.gun); if (SS.Skins) SS.Skins.free(r.gun); }
      r.gun = SS.seatGun(SS.buildGun(type, rar, sk, 'world', fg));
      r.J.handR.add(r.gun);
    }
    applyRemoteState(id, s) {
      const r = this.addRemote(id); if (!r) return;
      r.last = s; r.tx = s.x; r.tz = s.z; r.ty = s.y; r.tp = s.p; if (!r.seen) { r.yaw = s.y; r.pitch = s.p; } r.move = s.mv; r.sprint = !!s.sp; r.tj = s.j || 0; r.tcr = s.cr || 0; r.tsl = s.sl || 0;
      r.reloading = !!s.rl; if (s.kn && r.knifeT <= 0 && !SS.Stab.on(r)) { r.knifeT = 0.35; r.knA = 0; r.knV = ((r.knV === undefined ? -1 : r.knV) + 1) % 3; }
      r.dk = s.dk || 0; r.gh = !!s.gh; if (this.emo) this.emo.remote(r, s); // drinking a perk; faded with Phantom Phosphate; an emote
      r.wType = s.w; const wd = s.fg ? SS.wdef({ type: s.w, forged: true }) : SS.WEAPONS[s.w];
      if (s.sw && !(r.swingT > 0) && wd && wd.melee) { r.swingMax = r.swingT = wd.swing; const d = Math.hypot(r.pos.x - this.player.pos.x, r.pos.z - this.player.pos.z); (wd.saw && SS.Chainsaw ? SS.Chainsaw : SS.Audio).swing(wd.heavy, clamp(1.2 - d / 25, 0.1, 1), { x: r.pos.x, y: 1.4, z: r.pos.z }); } // a teammate swings (or revs a chainsaw)
      if (s.dn && !r.dn) r.deadT = 0;
      if (s.dd && !r.dd && !r.dn) r.deadT = 0;
      const wasDn = r.dn;
      r.dn = !!s.dn; r.dd = !!s.dd; r.hp = s.h; r.bleed = s.bl || 0;
      if (r.seen && !this.over) { // tell the team when someone falls, bleeds out or gets back up
        if (r.dn && !wasDn) { this.toast(`${r.name.toUpperCase()} IS DOWN`); SS.Audio.teamDown(); if (this.talk) this.talk.ev('mate'); }
        else if (wasDn && !r.dn) this.toast(r.dd ? `${r.name.toUpperCase()} BLED OUT` : `${r.name.toUpperCase()} IS BACK UP`);
      }
      r.seen = true;
      this.setRemoteGun(r, s.w, s.r, s.fg);
    }
    removeRemote(id) {
      const r = this.remotes[id]; if (!r) return;
      this.scene.remove(r.root); this.scene.remove(r.ring); if (r.free) r.free(); delete this.remotes[id];
      this.toast(`${r.name} left the game`);
    }
    myState() {
      const p = this.player, w = this.weapon;
      const s = { x: r2(p.pos.x), z: r2(p.pos.z), y: r2(p.yaw), p: r2(p.pitch), mv: r2(p.move), sp: p.sprint ? 1 : 0, w: w.type, r: w.rar,
        rl: p.reloadT > 0 ? 1 : 0, kn: p.knifeT > 0 ? 1 : 0, sw: p.swingT > 0 ? 1 : 0, dn: p.down ? 1 : 0, dd: p.dead ? 1 : 0, h: Math.round((100 * p.hp) / p.maxHp) };
      if (p.jy > 0) s.j = r2(p.jy); // mid-jump
      if (p.cr > 0.02) s.cr = r2(p.cr); // crouching
      if (p.sl > 0.02) s.sl = r2(p.sl); // sliding
      if (p.down) s.bl = r2(p.bleed); // seconds left before you bleed out (the team's revive marker shows it)
      if (p.drinkT > 0 && this.perks && this.perks.drink) s.dk = this.perks.drink.k.i + 1; // drinking a perk (which one)
      if (p.ghostT > 0 || (this.emo && this.emo.hidden)) s.gh = 1; // faded (or lying among the dead): the host's zombies lose you
      if (this.emo && this.emo.on) s.em = this.emo.i + 1; // which emote
      if (w.forged) s.fg = 1; // forged in The Witching Hour
      return s;
    }
    updateRemotes(dt) {
      for (const id in this.remotes) {
        const r = this.remotes[id], k = 1 - Math.exp(-14 * dt);
        if (Math.abs(r.tx - r.pos.x) + Math.abs(r.tz - r.pos.z) > 5) { r.pos.x = r.tx; r.pos.z = r.tz; } // they took the stairs: no sliding through walls
        const ox = r.pos.x, oz = r.pos.z;
        r.pos.x += (r.tx - r.pos.x) * k; r.pos.z += (r.tz - r.pos.z) * k; r.jy = lerp(r.jy || 0, r.tj || 0, k); r.cr = lerp(r.cr || 0, r.tcr || 0, k); r.sl = lerp(r.sl || 0, r.tsl || 0, k); if (r.ty !== undefined) { r.yaw = lerpAngle(r.yaw, r.ty, 1 - Math.exp(-18 * dt)); r.pitch = lerp(r.pitch, r.tp, 1 - Math.exp(-18 * dt)); } r.tag.position.y = 2.05 - 0.55 * r.cr;
        const mx = r.pos.x - ox, mz = r.pos.z - oz, moved = Math.hypot(mx, mz);
        r.walkT += moved * 2.3;
        r.dirSign = (mx * -Math.sin(r.yaw) + mz * -Math.cos(r.yaw)) < -0.001 ? -1 : 1;
        r.knifeT = Math.max(0, r.knifeT - dt); if (r.knA < 9) r.knA += dt; r.swingT = Math.max(0, (r.swingT || 0) - dt);
        r.reloadMax = 1; r.reloadT = r.reloading ? 1 - ((this.clock * 0.7) % 1) : 0;
        if (r.dn || r.dd) r.deadT += dt;
        if (r.dn) r.bleed = Math.max(0, r.bleed - dt); // counts down between network updates
        r.tag.visible = !r.dn && !r.dd && !(this.spec && this.spec.id === id); // (a body on the floor has the revive marker instead)
        r.ring.visible = r.dn && !this.over;
        if (r.ring.visible) {
          const t = this.clock, ping = (t * 0.8) % 1;
          r.ring.position.set(r.pos.x, 0.04, r.pos.z);
          r.ringA.scale.setScalar(1 + Math.sin(t * 5) * 0.06); r.ringA.material.opacity = 0.42 + Math.sin(t * 5) * 0.14;
          r.ringB.scale.setScalar(1 + ping * 3.4); r.ringB.material.opacity = 0.6 * (1 - ping);
        }
        this.poseAvatar(r, r.J, r.root, r.dn || r.dd, r.dn); if (this.emo && !r.dn && !r.dd) this.emo.body(r, r.J, r.root, id, dt);
      }
    }
    // A marker over every downed teammate: seen through walls, pinned to the screen edge with an arrow when they are off screen,
    // with the distance and a ring that runs out with their bleed-out time.
    updateMarks() {
      const box = $('marks'), cam = this.camera, W = innerWidth, H = innerHeight, seen = {};
      const sr = this.spec && this.remotes[this.spec.id], from = sr ? sr.pos : this.player.pos;
      for (const id in this.remotes) {
        const r = this.remotes[id];
        if (!r.dn || this.over || this.deathCam || (sr && sr === r)) continue;
        seen[id] = 1;
        let el = this.marks[id];
        if (!el) {
          el = this.marks[id] = document.createElement('div'); el.className = 'rv';
          el.innerHTML = '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="tm" cx="22" cy="22" r="19"/></svg><b>✚</b><i class="ar"></i><div class="lb"><span class="nm"></span><span class="ds"></span></div>';
          el.querySelector('.nm').textContent = r.name;
          el._tm = el.querySelector('.tm'); el._ds = el.querySelector('.ds'); el._ar = el.querySelector('.ar');
          box.appendChild(el);
        }
        const pc = this._mk.set(r.pos.x, 0.9, r.pos.z).applyMatrix4(cam.matrixWorldInverse); // in camera space: -z is ahead
        let sx = 0, sy = -1, edge = true;
        if (pc.z < -0.2) { const nd = this._mk2.copy(pc).applyMatrix4(cam.projectionMatrix); sx = nd.x; sy = nd.y; }
        else if (Math.hypot(pc.x, pc.y) > 1e-3) { sx = pc.x; sy = Math.min(pc.y, -Math.abs(pc.x) * 0.2); } // behind you: lean to the bottom edge
        const e = Math.hypot(sx / 0.86, sy / 0.76); // an oval keeps the marker off the HUD in the corners
        if (pc.z < -0.2) edge = e > 1;
        if (edge) { sx /= Math.max(e, 1e-4); sy /= Math.max(e, 1e-4); }
        el.style.transform = `translate(${((sx * 0.5 + 0.5) * W).toFixed(1)}px, ${((0.5 - sy * 0.5) * H).toFixed(1)}px)`;
        if (el._edge !== edge) { el._edge = edge; el.classList.toggle('edge', edge); }
        if (edge) el._ar.style.transform = `rotate(${Math.atan2(-sy, sx).toFixed(3)}rad)`;
        const ds = Math.round(Math.hypot(r.pos.x - from.x, r.pos.z - from.z)) + ' m';
        if (el._dv !== ds) { el._dv = ds; el._ds.textContent = ds; }
        el._tm.style.strokeDashoffset = (119.4 * (1 - clamp(r.bleed / 30, 0, 1))).toFixed(1);
        el.classList.toggle('urgent', r.bleed < 10);
        el.classList.toggle('near', this.reviveTarget === r);
      }
      for (const id in this.marks) if (!seen[id]) { this.marks[id].remove(); delete this.marks[id]; }
    }

    // ---------------- spectating: dead in co-op, you watch a teammate until the wave is cleared ----------------
    pickSpec(dir = 0, dt = 0) { // standing teammates first, then downed ones; the dead only if nobody else is left
      const ids = Object.keys(this.remotes).sort();
      if (!ids.length) { if (this.spec) this.stopSpec(); return; }
      const rank = (id) => (this.remotes[id].dd ? 0 : this.remotes[id].dn ? 1 : 2);
      let id = this.spec && this.remotes[this.spec.id] ? this.spec.id : null;
      if (dir) {
        const i0 = id ? ids.indexOf(id) : -1;
        for (let n = 1; n <= ids.length; n++) { const c = ids[(i0 + dir * n + ids.length * 4) % ids.length]; if (rank(c) > 0 || n === ids.length) { id = c; break; } }
      } else if (!id || (rank(id) === 0 && (this.spec.lost += dt) > 1.6)) { // the one you watched died: move on after a beat
        id = ids.reduce((b, c) => (rank(c) > rank(b) ? c : b), ids[0]);
      }
      if (!this.spec || this.spec.id !== id) this.startSpec(id, !!dir);
    }
    startSpec(id, click) {
      const r = this.remotes[id]; if (!r) return;
      if (this.spec) { const o = this.remotes[this.spec.id]; if (o) o.tag.visible = true; }
      this.spec = { id, yaw: r.yaw, pitch: r.pitch, lost: 0 };
      this.firing = false; this.adsHeld = false; this._specNm = '';
      document.body.classList.add('spectating');
      const n = Object.keys(this.remotes).length;
      $('specHint').textContent = (n > 1 ? (SS.Touch.enabled ? 'Tap FIRE to switch · ' : 'Click or ◀ ▶ to switch · ') : '') + 'you get back up when the wave is cleared';
      if (click) SS.Audio.uiHover();
      if (this.onViewChange) this.onViewChange(); // a hard cut: no motion blur across it
    }
    stopSpec() {
      if (this.spec) { const o = this.remotes[this.spec.id]; if (o) o.tag.visible = true; }
      this.spec = null; document.body.classList.remove('spectating');
      if (this.onViewChange) this.onViewChange();
    }
    updateSpecCam(dt) { // over their shoulder, looking where they look (a slow circle around them when they are on the floor)
      const S = this.spec, r = this.remotes[S.id], cam = this.camera, set = SS.settings();
      if (!r) { this.stopSpec(); this.updateCamera(dt); return; }
      const ease = (k) => 1 - Math.exp(-k * dt), out = r.dn || r.dd;
      if (out) S.yaw += dt * 0.22; else S.yaw = lerpAngle(S.yaw, r.yaw, ease(9));
      S.pitch = lerp(S.pitch, out ? -0.5 : clamp(r.pitch, -0.9, 0.75), ease(6));
      const yaw = S.yaw, pitch = S.pitch;
      const dir = new V3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      const right = new V3(Math.cos(yaw), 0, -Math.sin(yaw));
      const head = new V3(r.pos.x, out ? 0.7 : 1.62 - 0.55 * (r.cr || 0), r.pos.z);
      let pivot = out ? head.clone() : head.clone().addScaledVector(right, 0.5); pivot.y += 0.08;
      if (this.camBlocked(pivot.x, pivot.z)) pivot = head.clone();
      const want = out ? 3.2 : 2.5; let dist = want;
      for (let d = 0.2; d <= want; d += 0.08) {
        const q = pivot.clone().addScaledVector(dir, -d);
        if (this.camBlocked(q.x, q.z) || q.y < 0.15 || (this.isRoofed(q.x, q.z) && q.y > WALL_H - 0.12)) { dist = Math.max(0.15, d - 0.25); break; }
      }
      cam.position.copy(pivot).addScaledVector(dir, -dist);
      const shake = set.shake ? this.shake * 0.5 : 0;
      if (shake > 0) { cam.position.x += rand(-1, 1) * shake * 0.06; cam.position.y += rand(-1, 1) * shake * 0.06; }
      cam.rotation.set(pitch, yaw, 0);
      cam.fov = set.fov; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      // their flashlight, so you see what they see
      const aim = out ? dir : new V3(-Math.sin(r.yaw) * Math.cos(r.pitch), Math.sin(r.pitch), -Math.cos(r.yaw) * Math.cos(r.pitch));
      this.flashlight.position.set(r.pos.x, out ? 0.8 : 1.4, r.pos.z).addScaledVector(new V3(Math.cos(r.yaw), 0, -Math.sin(r.yaw)), out ? 0 : 0.25);
      if (out) this.flashlight.position.copy(cam.position);
      this.flashTarget.position.copy(this.flashlight.position).addScaledVector(aim, 14);
      this.fill.position.copy(cam.position).y += 0.3;
      this.pRoot.visible = true; // your own body stays where you fell
      SS.Audio.setListener(cam); if (!this.indoor) SS.Audio.setSpace(this.isRoofed(cam.position.x, cam.position.z));
    }

    // ---------------- input ----------------
    look(dx, dy) {
      if (this.grave && !this.paused) { this.md.look(dx, dy); return; }
      if (this.paused || this.isOut()) return;
      if (this.emo && this.emo.open) { this.emo.nudge(dx, dy); return; } if (this.emo && this.emo.on) { this.emo.look(dx, dy); return; } // the emote wheel; walking the camera round yourself
      const p = this.player, s = SS.settings();
      const sens = 0.0021 * s.mouseSens * (this.ads > 0.5 ? s.adsSens : 1);
      p.yaw -= dx * sens; p.pitch = clamp(p.pitch - dy * sens * (s.invertY ? -1 : 1), -1.1, 1.0);
      this.camFx.lookDX += dx * s.mouseSens; this.camFx.lookDY += dy * s.mouseSens * (s.invertY ? -1 : 1); // weapon sway
    }
    setTrigger(on) {
      if (this.grave) { this.md.fire(on); return; }
      if (on && this.spec) { this.pickSpec(1); return; } // spectating: the trigger (or FIRE on a phone) switches who you watch
      this.firing = on; if (on) this.triggerFresh = true;
    }
    // Touch aim assist: gently pull the aim toward the zombie nearest the crosshair
    assist(strength, cone = 0.2) {
      const cam = this.camera, p = this.player, fwd = new V3(0, 0, -1).applyQuaternion(cam.quaternion);
      let best = null, ba = cone;
      const c = new V3();
      for (const z of this.zombies) {
        if (z.state === 'dead' || z.state === 'rise' || z.hidden || z.t.ghost) continue;
        z.J.chest.getWorldPosition(c);
        const d = c.clone().sub(cam.position), dist = d.length();
        if (dist > 25 || dist < 0.5) continue;
        const a = d.normalize().angleTo(fwd);
        if (a < ba && this.rayWall(cam.position, d, dist).dist >= dist - 0.3) { ba = a; best = c.clone(); }
      }
      if (!best) return;
      const d = best.sub(cam.position);
      const ty = Math.atan2(-d.x, -d.z), tp = Math.atan2(d.y, Math.hypot(d.x, d.z));
      const k = Math.min(1, strength);
      p.yaw = lerpAngle(p.yaw, ty, k); p.pitch = clamp(lerp(p.pitch, tp, k), -1.1, 1.0);
    }
    snapAssist() { this.assist(1, 0.32); }
    reload() {
      const p = this.player, w = this.weapon, d = SS.wdef(w);
      if (p.reloadT > 0 || w.mag >= d.mag || w.reserve <= 0 || this.isOut() || p.drinkT > 0 || p.forgeT > 0) return;
      p.reloadMax = p.reloadT = d.reload * (this.perk('quick') ? 0.5 : 1) * (this.pact ? this.pact.reload() : 1); // Quicksilver Soda
      if (!(this.anim && this.anim.def && this.anim.w === w && this.anim.reload(p.reloadT, w.mag === 0))) SS.Audio.reload(p.reloadT, d.sound === 'magnum' ? 'revolver' : w.type); // (its own reload makes its own sounds)
    }
    inspect() { if (this.anim && !this.paused) this.anim.inspect(); } // I: turn the weapon over in your hands and look at it
    switchWeapon(i) {
      const p = this.player;
      if (i === undefined) { const n = p.weapons.length; for (let k = 1; k < n; k++) { const j = (p.cur + k) % n; if (p.weapons[j]) { i = j; break; } } } // the next gun you carry (two, or three with Third Hand Tonic)
      if (this.isOut() || i === undefined || i === p.cur || !p.weapons[i] || p.drinkT > 0 || p.forgeT > 0) return;
      p.cur = i; p.reloadT = 0; p.switchT = 0.45; SS.Audio.swap(); this.equipModel();
      if (this.curSkin && SS.WSKIN[this.curSkin].rar !== 'rare') SS.Skins.equipSound(this.curSkin, 0.3); // the better skins announce themselves
    }
    knife() {
      const p = this.player;
      if (this.isOut() || p.knifeCd > 0 || p.drinkT > 0 || p.forgeT > 0) return;
      p.knifeCd = 0.75 - 0.08 * (this.upg.edge || 0); p.knifeT = 0.35; SS.Audio.knife(); SS.Stab.start(this); // Butcher's Edge (menu perk): a quicker knife
      setTimeout(() => {
        if (this.over || this.isOut()) return;
        const fwd = new V3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
        let best = null;
        for (const z of this.zombies) {
          if (z.state === 'dead' || z.state === 'rise' || z.hidden) continue;
          const to = new V3(z.pos.x - p.pos.x, 0, z.pos.z - p.pos.z), d = to.length();
          if (d < 1.9 && to.normalize().dot(fwd) > 0.45 && (!best || d < best.d)) best = { z, d };
        }
        if (best) {
          const c = new V3(); best.z.J.chest.getWorldPosition(c);
          this.dealDamage(best.z, 150 * (1 + 0.5 * (this.upg.edge || 0)) * (this.fury > 0 ? 2 : 1), 'body', c, fwd, best.d); // Butcher's Edge: +50% a level
          this.hitmark(best.z.state === 'dead'); SS.Stab.hit(this, best.z);
        } else if (this.secrets.length || (this.eggs && this.eggs.shootable) || (this.forge && this.forge.shootable) || (this.quest && this.quest.shootable)) { // a stab at a cracked wall (or at a secret, or a ghost clock)
          const f3 = new V3(0, 0, -1).applyQuaternion(this.camera.quaternion), w = this.rayWall(this.camera.position, f3, 2.2);
          if (this.eggs && this.eggs.shootable) this.eggs.shot(this.camera.position, f3, w.dist);
          if (this.forge && this.forge.shootable) this.forge.shot(this.camera.position, f3, w.dist);
          if (this.quest && this.quest.shootable) this.quest.shot(this.camera.position, f3, w.dist);
          if (this.secrets.length && w.hit && w.normal) { this.fx.spark(w.point, w.normal); this.hitWall(w.point, w.normal, 90); SS.Stab.hit(this, null, true); }
        }
      }, 120);
    }
    // ---------------- melee weapons (bought from the walls): hold fire to keep swinging ----------------
    swing(d) {
      const p = this.player;
      if ((p.swingT || 0) > 0 || p.switchT > 0 || p.fireCd > 0 || this.isOut() || p.knifeT > 0 || p.drinkT > 0 || p.forgeT > 0) return;
      const om = d.odd ? SS.ODDMELEE.of(this.weapon) : null, sw = om && om.speed ? d.swing / om.speed(SS.ODDMELEE.state(this.weapon)) : d.swing; // (Snip Snap gets quicker: js/oddmelee.js)
      p.swingT = p.swingMax = sw; p.fireCd = sw; p.sprint = false; p.sprintLock = 0.3;
      SS.Audio.swing(d.heavy, 0.8, 0);
      if (this.anim && this.anim.w === this.weapon) this.anim.swing(); // its own swing (js/anims2.js)
      if (this.curSkin) SS.Skins.fireSound(this.curSkin, 0.7);
      this.camFx.kickY += (Math.random() < 0.5 ? -1 : 1) * 0.015;
      setTimeout(() => { if (!this.over && !this.isOut() && SS.wdef(this.weapon) === d) this.meleeHit(d); }, sw * 330); // the blow lands mid-swing
    }
    // the chainsaw: hold fire to rev it; once it is up to speed every tick cuts whatever is in front of it (a few at once),
    // holds them while it bites, or throws sparks off a wall
    sawCut(d) {
      const p = this.player;
      if (p.switchT > 0 || this.isOut() || p.knifeT > 0 || p.drinkT > 0 || p.forgeT > 0) return;
      p.sawHeld = 0.12; p.sprint = false; p.sprintLock = 0.25;
      if (p.fireCd > 0 || (p.sawRev || 0) < 0.55) return;
      p.fireCd = d.tick; p.swingT = p.swingMax = d.swing; // (teammates see and hear it revving)
      const fwd = new V3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)), t = this.clock;
      const mult = (1 + 0.12 * Math.max(0, this.wave - 1)) * (this.fury > 0 ? 2 : 1) * (this.pact ? this.pact.dmg() : 1), cands = [];
      for (const z of this.zombies) {
        if (z.state === 'dead' || z.state === 'rise' || z.hidden) continue;
        const to = new V3(z.pos.x - p.pos.x, 0, z.pos.z - p.pos.z), dist = to.length();
        if (dist > d.reach + 0.35 * (z.scale || 1) || (dist > 0.45 && to.normalize().dot(fwd) < d.arc)) continue;
        if (!this.clearLine(p.pos.x, p.pos.z, z.pos.x, z.pos.z)) continue;
        cands.push({ z, dist });
      }
      cands.sort((a, b) => a.dist - b.dist);
      let killed = false, n = 0;
      for (const { z } of cands.slice(0, d.hits)) {
        const c = new V3(), r = Math.random(); let part = 'body', pm = 1;
        if (p.pitch > 0.2 || r < d.head) { part = 'head'; pm = 1.4; z.J.head.getWorldPosition(c); }
        else { z.J.chest.getWorldPosition(c); if (r < d.head + d.limbs) part = pick(['armL', 'armR', 'legL', 'legR']); }
        const dir = new V3(z.pos.x - p.pos.x, 0.1, z.pos.z - p.pos.z).normalize(), md = d.dmg * mult * pm;
        this.dealDamage(z, Math.round(this.pact ? this.pact.execute(z, md) : md), part, c, dir, 1);
        if (this.isHost && !z.boss && z.state !== 'dead' && Math.random() < 0.55) z.stag = Math.max(z.stag || 0, 0.14); // it holds them while it bites
        if (z.state === 'dead') killed = true;
        if (!(z.sawPts > t)) { z.sawPts = t + 0.3; this.addPoints(10); }
        n++;
      }
      if (n) {
        this.hitmark(killed); p.sawLoad = 1; this.shake = Math.max(this.shake, 0.12); this.camFx.kickP += 0.004;
        if (!(this.sawSnd > t)) { this.sawSnd = t + 0.22; SS.Audio.meleeHit(killed ? 'm_heavy' : 'm_blade', 0.4, 0); }
      } else { // nothing alive in reach: into a wall?
        const f3 = new V3(0, 0, -1).applyQuaternion(this.camera.quaternion), w = this.rayWall(this.camera.position, f3, d.reach + 0.4);
        if (this.quest && this.quest.shootable) this.quest.shot(this.camera.position, f3, w.dist);
        if (this.eggs && this.eggs.shootable) this.eggs.shot(this.camera.position, f3, w.dist);
        if (w.hit && w.dist > 0.3) { this.fx.spark(w.point, w.normal || UP); p.sawLoad = Math.max(p.sawLoad || 0, 0.5); if (!(this.sawSnd > t)) { this.sawSnd = t + 0.16; SS.Audio.meleeWall(0.35, 0); } }
      }
    }
    meleeHit(d) {
      const om = d.odd ? SS.ODDMELEE.of(this.weapon) : null, ost = om ? SS.ODDMELEE.state(this.weapon) : null, OL = [], cutL = []; // the odd ones' own tricks (js/oddmelee.js)
      const p = this.player, fwd = new V3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
      const mult = (1 + 0.12 * Math.max(0, this.wave - 1)) * (this.fury > 0 ? 2 : 1) * (this.pact ? this.pact.dmg() : 1), cands = [];
      for (const z of this.zombies) {
        if (z.state === 'dead' || z.state === 'rise' || z.hidden) continue;
        const to = new V3(z.pos.x - p.pos.x, 0, z.pos.z - p.pos.z), dist = to.length();
        if (dist > d.reach + 0.35 * (z.scale || 1) || (dist > 0.45 && to.normalize().dot(fwd) < d.arc)) continue;
        if (!this.clearLine(p.pos.x, p.pos.z, z.pos.x, z.pos.z)) continue;
        cands.push({ z, dist });
      }
      cands.sort((a, b) => a.dist - b.dist);
      let killed = false, n = 0;
      for (const { z } of cands.slice(0, d.hits)) { // one swing cuts through several
        const c = new V3(), r = Math.random(); let part = 'body', pm = 1;
        if (p.pitch > 0.2 || r < d.head) { part = 'head'; pm = 1.6; z.J.head.getWorldPosition(c); }
        else { z.J.chest.getWorldPosition(c); if (d.limbs && r < d.head + d.limbs) part = pick(['armL', 'armR', 'legL', 'legR']); }
        const dir = new V3(z.pos.x - p.pos.x, 0.25, z.pos.z - p.pos.z).normalize();
        let md = d.dmg * mult * pm * (n ? 0.8 : 1); if (this.pact) md = this.pact.execute(z, md);
        if (om) { const b = om.blow && om.blow(this, z, ost); if (b && b.kill) { md = 1e5; part = 'head'; z.J.head.getWorldPosition(c); cutL.push(z); } if (om.dmg) md = om.dmg(z, md, ost); OL.push(z); }
        this.dealDamage(z, Math.round(md), part, c, dir, d.heavy ? 1 : 2.5, om && om.flag ? om.flag() : d.stun ? 'stun' : null);
        if (this.isHost && d.kb && !z.boss && z.state !== 'dead') z.kb.add(new V3(dir.x, 0, dir.z).multiplyScalar(d.kb));
        if (z.state === 'dead') killed = true;
        this.addPoints(10); n++;
      }
      if (n) {
        this.hitmark(killed); SS.Audio.meleeHit(d.sound, 0.9, 0);
        this.shake = Math.max(this.shake, d.heavy ? 0.4 : 0.18); this.camFx.kickP += d.heavy ? 0.03 : 0.015;
      } else { // nothing alive in reach: maybe it hit a wall
        const f3 = new V3(0, 0, -1).applyQuaternion(this.camera.quaternion), w = this.rayWall(this.camera.position, f3, d.reach + 0.6);
        if (this.quest && this.quest.shootable) this.quest.shot(this.camera.position, f3, w.dist);
        if (this.eggs && this.eggs.shootable) this.eggs.shot(this.camera.position, f3, w.dist);
        if (w.hit && w.dist > 0.3) { this.fx.spark(w.point, w.normal || UP); SS.Audio.meleeWall(0.7, 0); if (w.normal) this.hitWall(w.point, w.normal, d.dmg); }
      }
      if (om && om.hit) om.hit(this, d, { n, killed, L: OL, cuts: cutL.length, cutL }, ost);
    }
    poseMelee(p, J, type) { // third person: carried low, raised over the shoulder, then brought down across the body
      const one = false; // every melee weapon is held with both hands now
      const sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
      let up = 0, strike = 0;
      if (type === 'chainsaw') strike = p.sawRev || 0; // (revved: down at the hip, pointing ahead)
      else if (p.whirl > 0) up = Math.min(1, p.whirl); // The Carousel, going round over your head
      else if ((p.swingT || 0) > 0) { const t = 1 - p.swingT / (p.swingMax || 0.5); up = sm(0, 0.22, t) * (1 - sm(0.22, 0.42, t)); strike = sm(0.22, 0.42, t) * (1 - sm(0.6, 1, t)); }
      const L = (a, b, c) => a + (b - a) * up + (c - a) * strike; // idle → wind-up → strike
      const g = this.tpGun(J);
      if (g && g.userData.melee) { // the weapon swings (one angle, so it goes up and over), the chest turns with it, both fists stay on the handle
        const t = this.tpInfo(g), V = TPV, K = type === 'chainsaw' ? SAW_TP : MELEE_TP, Li = (i) => L(K.rest[i], K.up[i], K.hit[i]);
        J.spine.rotation.y = Li(3); J.spine.rotation.x += L(0, -0.12, 0.22);
        V.G.copy(K.rest[0]).lerp(K.up[0], up).addScaledVector(V.P.subVectors(K.hit[0], K.rest[0]), strike);
        if (type === 'chainsaw') V.G.y += (Math.random() - 0.5) * 0.005 * (0.4 + strike); // the engine shakes it
        V.e.set(-Li(1), 0, Li(2)); // up and over, then tilted across the body (Y→Z→X: the swing angle innermost)
        V.qg.setFromEuler(V.e).multiply(V.qh.setFromAxisAngle(V.Z.set(0, 0, 1), Math.PI)); // the weapon's +z the head, its +y the edge (down when it points ahead)
        V.O.set(0, 0, t.zR).applyQuaternion(V.qg).negate().add(V.G);
        this.tpReach(J, t, V.O, V.qg, POLE.meleeR, POLE.meleeL, true);
        return;
      }
      J.shR.rotation.set(L(-0.4, -2.75, -0.75), 0, L(0.2, 0.35, -0.3)); J.elR.rotation.x = L(-0.95, -1.35, -0.15);
      J.spine.rotation.y = L(0, 0.4, -0.45); J.spine.rotation.x += L(0, -0.1, 0.25);
      if (one) { J.shL.rotation.set(L(-0.3, -0.6, -0.9), 0, L(-0.25, -0.5, -0.1)); J.elL.rotation.x = -0.5; }
      else { J.shL.rotation.set(L(-0.55, -2.6, -0.85), 0, L(-0.55, -0.1, 0.25)); J.elL.rotation.x = L(-1.1, -1.5, -0.35); }
    }
    // ---------------- Shockwave ability (perk) ----------------
    ability() {
      const P = SS.PULSE[this.upg.pulse || 0];
      if (!P) { this.toast('Buy the Shockwave perk to use this'); SS.Audio.deny(); return; }
      if (this.isOut()) return;
      if (this.pulseCd > 0) { SS.Audio.deny(); return; }
      this.pulseCd = P.cd;
      const p = this.player, m = { t: 'pulse', x: r2(p.pos.x), z: r2(p.pos.z), r: P.r, d: P.dmg, by: this.myId };
      this.pulseFx(m.x, m.z, m.r, true);
      if (this.isHost) { this.applyPulse(m); if (this.net) this.net.send(m); }
      else this.net.send(m);
    }
    // Make It Rain (B, or ¥ on phones): throw a fistful of coins. The dead can't resist: they go down on their knees
    // for it, and a kill on one that is grabbing at your money pays double.
    makeItRain() {
      if (this.isOut() || this.over) return;
      if (this.rainCd > 0) { SS.Audio.deny(); this.toast('Your pockets are empty for ' + Math.ceil(this.rainCd) + 's'); return; }
      if (this.points < RAIN_COST) { SS.Audio.deny(); this.toast('Make It Rain costs ' + RAIN_COST); return; }
      this.points -= RAIN_COST; this.rainCd = 18;
      const p = this.player, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
      let d = 5.5; while (d > 1 && !this.clearPath(p.pos.x, p.pos.z, p.pos.x + fx * d, p.pos.z + fz * d, 0.25)) d -= 0.5;
      const m = { t: 'cash', x: r2(p.pos.x + fx * d), z: r2(p.pos.z + fz * d), ox: r2(p.pos.x + fx * 0.4), oz: r2(p.pos.z + fz * 0.4), by: this.myId };
      this.startCash(m); if (this.net) this.net.send(m);
      this.toast('MAKE IT RAIN  −' + RAIN_COST); if (SS.Prog) SS.Prog.ev(this, { k: 'rain' });
    }
    spray() { if (this.market) this.market.spray(); } // T: your spray tag on the wall in front of you (js/market.js)
    startCash(m) {
      if (this.cash) this.endCash();
      if (!this._coinMat) { this._coinMat = SS.std(0xe0b040, null, 0.3, { plain: true }); this._coinMat.metalness = 0.85; this._billMat = SS.std(0x9fb58a, null, 0.8, { plain: true }); this._billMat.side = THREE.DoubleSide; }
      const geo = SS.geo('rainCoin', () => new THREE.CylinderGeometry(0.03, 0.03, 0.006, 12)), bgeo = SS.geo('rainBill', () => new THREE.PlaneGeometry(0.15, 0.07));
      const grp = new THREE.Group(); this.scene.add(grp); const bits = [];
      for (let i = 0; i < 34; i++) {
        const bill = i % 5 === 4, mesh = new THREE.Mesh(bill ? bgeo : geo, bill ? this._billMat : this._coinMat); mesh.castShadow = false; grp.add(mesh);
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 1.1, tx = m.x + Math.sin(a) * r, tz = m.z + Math.cos(a) * r, T = rand(0.45, 0.7) * (bill ? 1.6 : 1);
        mesh.position.set(m.ox + rand(-0.1, 0.1), 1.35 + rand(-0.1, 0.1), m.oz + rand(-0.1, 0.1));
        const vy = (-mesh.position.y + 0.5 * 9.8 * (bill ? 0.25 : 1) * T * T) / T;
        bits.push({ mesh, bill, vx: (tx - mesh.position.x) / T, vz: (tz - mesh.position.z) / T, vy, sx: rand(-14, 14), sz: rand(-14, 14), down: false, y0: 0.004 + Math.random() * 0.004 });
      }
      this.cash = { x: m.x, z: m.z, t: 10, grp, bits, clink: 0.35, near: Math.hypot(m.x - this.player.pos.x, m.z - this.player.pos.z) < 30 };
      if (this.cash.near) SS.Audio.coin();
    }
    updateCash(dt) {
      const C = this.cash; C.t -= dt;
      if (C.t <= 0) { this.endCash(); return; }
      let landing = false;
      for (const b of C.bits) {
        const o = b.mesh;
        if (!b.down) {
          b.vy -= 9.8 * (b.bill ? 0.25 : 1) * dt; if (b.bill) { b.vx *= 1 - dt * 1.5; b.vz *= 1 - dt * 1.5; }
          o.position.x += b.vx * dt; o.position.y += b.vy * dt; o.position.z += b.vz * dt; o.rotation.x += b.sx * dt * (b.bill ? 0.4 : 1); o.rotation.z += b.sz * dt * (b.bill ? 0.4 : 1);
          if (o.position.y <= b.y0) { b.down = true; landing = true; o.position.y = b.y0; o.rotation.set(b.bill ? -Math.PI / 2 : 0, Math.random() * Math.PI * 2, 0); }
        } else if (C.t < 0.8) o.scale.setScalar(Math.max(0.01, C.t / 0.8)); // grabbed up / gone
      }
      C.clink -= dt; if (landing && C.near && C.clink <= 0) { C.clink = 0.12; SS.Audio.coin(); }
    }
    endCash() {
      const C = this.cash; if (!C) return; this.scene.remove(C.grp); this.cash = null;
      for (const z of this.zombies) z.greedy = z.atCash = false;
    }
    applyPulse(m) { // host: damage falls off with distance; zombies are thrown back and stagger
      const c = new V3();
      for (const z of this.zombies) {
        if (z.state === 'dead' || z.hidden || z.state === 'rise') continue;
        const dx = z.pos.x - m.x, dz = z.pos.z - m.z, d = Math.hypot(dx, dz);
        if (d > m.r) continue;
        const k = 1 - d / m.r, ux = dx / (d || 1), uz = dz / (d || 1);
        z.kb.set(ux, 0, uz).multiplyScalar((z.boss ? 3.5 : 10) * (0.45 + k));
        if (!z.boss) { z.stag = 1.3; if (z.state === 'attack') z.set('chase'); }
        z.J.chest.getWorldPosition(c);
        z.damage(Math.round(m.d * (0.45 + 0.55 * k)), 'body', c, new V3(ux, 0.35, uz).normalize(), d, m.by);
      }
    }
    pulseFx(x, z, R, mine) { // an expanding ring of fire on the floor, a flash, dust and a boom
      const mk = (color, inner) => {
        const ring = new THREE.Mesh(new THREE.RingGeometry(inner, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        ring.position.set(x, 0.06, z); this.scene.add(ring); return ring;
      };
      this.pulses.push({ a: mk(0xff5a1a, 0.82), b: mk(0xffd080, 0.94), t: 0, R });
      this.fx.dirtBurst(new V3(x, 0.05, z), 70);
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; this.fx.sparks.emit(new V3(x, 0.4, z), new V3(Math.sin(a) * 7, rand(0.5, 2), Math.cos(a) * 7), rand(0.25, 0.45), 0.03, 0.3); }
      this.fx.flashLight.position.set(x, 1.2, z); this.fx.flashLight.intensity = 6; this.fx.flashT = 0.12;
      SS.Audio.pulse();
      if (mine) this.shake = Math.max(this.shake, 0.55);
    }
    updatePulses(dt) {
      for (const p of [...this.pulses]) {
        p.t += dt; const k = Math.min(1, p.t / 0.42), e = 1 - Math.pow(1 - k, 3);
        p.a.scale.setScalar(0.3 + p.R * e); p.b.scale.setScalar(0.2 + p.R * 0.92 * e);
        p.a.material.opacity = 0.9 * (1 - k); p.b.material.opacity = 0.7 * (1 - k);
        if (k >= 1) { for (const m of [p.a, p.b]) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } this.pulses.splice(this.pulses.indexOf(p), 1); }
      }
    }
    // Send damage to the authority (or apply it directly when we are the authority)
    dealDamage(z, dmg, part, point, dir, dist, f) { // f: wonder weapon effect ('burn' | 'slow' | 'stun')
      if (this.isHost) { z.damage(dmg, part, point, dir, dist, this.myId); if (f) this.applyWfx(z, f, this.myId); return; }
      this.hitFx(point, dir, part, z);
      const m = { t: 'hit', id: z.id, dmg: Math.round(dmg), pt: part, p: arr(point), d: arr(dir), ds: r2(dist) };
      if (f) m.f = f;
      this.net.send(m);
    }
    applyWfx(z, f, by) { // host: the effect itself, plus its visuals on every client
      if (!z || z.state === 'dead') return;
      if (SS.ODD && SS.ODD.host(z, f)) { /* the odd guns' own (js/oddguns.js) */ }
      else if (f === 'slow') z.slowT = 3.5;
      else if (f === 'stun') { if (!z.boss) { z.stag = Math.max(z.stag, 0.9); if (z.state === 'attack') z.set('chase'); } }
      else if (f === 'daze') { z.stag = Math.max(z.stag, z.boss ? 0.6 : 3.5); if (z.state === 'attack') z.set('chase'); } // rung like a bell (melee specials)
      else if (f === 'burn') { z.burnT = 4; z.burnBy = by; }
      else if (f === 'freeze') { z.freezeT = z.boss ? 1.2 : 3; if (z.state === 'attack' || z.state === 'charge') z.set('chase'); } // frozen solid: no moving, no attacking
      else if (f === 'lift') { if (z.boss) z.stag = Math.max(z.stag, 0.9); else z.freezeT = 2.4; if (z.state === 'attack' || z.state === 'charge') z.set('chase'); } // carried up on balloons: its feet off the ground
      else if (f === 'dance') { z.stag = Math.max(z.stag, z.boss ? 0.6 : 3.5); if (z.state === 'attack') z.set('chase'); } // the Calliope's tune: it dances instead of biting
      else if (f === 'peck') { if (!z.boss) { z.stag = Math.max(z.stag, 0.5); if (z.state === 'attack' && Math.random() < 0.6) z.set('chase'); } } // the Rookery's crows: it cannot see for wings
      else if (f === 'drown') { z.slowT = Math.max(z.slowT || 0, 0.7); if (!z.boss) { z.stag = Math.max(z.stag, 0.6); if (z.state === 'attack' || z.state === 'charge') z.set('chase'); } } // the Undertow: held by the legs
      else if (f === 'scald') { z.stag = Math.max(z.stag, z.boss ? 0.6 : 2.4); if (z.state === 'attack' || z.state === 'charge') z.set('chase'); } // the Banshee Whistle's steam: it reels back blind
      if (this.wonder) this.wonder.mark(z, f);
      if (this.net) this.net.send({ t: 'zf', id: z.id, f });
    }
    wardFx(p) { const G = this.wonder && this.wonder.glow, near = clamp(1.2 - p.distanceTo(this.player.pos) / 24, 0.1, 1); if (G) for (let i = 0; i < 7; i++) G.emit(p, new V3(rand(-1.6, 1.6), rand(-0.6, 1.8), rand(-1.6, 1.6)), rand(0.2, 0.45), rand(0.04, 0.09), 0xffb840, { drag: 2 }); if (!(this._wardS > this.clock)) { this._wardS = this.clock + 0.08; SS.Audio.ward && SS.Audio.ward(0.7 * near, p); } }
    hitFx(point, dir, part, z) {
      if (z && z.kind && z.kind.hitFx) { z.kind.hitFx(z, point, dir); return; } // (plastic does not bleed)
      if (z) { this.fx.wound(z, point, dir); z.flinch(part, dir); this.fx.mistPuff(point, dir); }
      this.fx.bleed(point, dir, part === 'head' ? 18 : 12, 3.8);
      this.fx.bleed(point, dir.clone().negate(), 4, 1.5);
      this.splatterBehind(point, dir);
    }
    interact() {
      if (this.isOut() || this.reviveTarget || this.stair || this.player.forgeT > 0) return;
      if (this.town && this.town.use && this.town.use.near()) { this.town.use.act(); return; } // something of the map's own: a bell, a valve
      if (this.hap && this.hap.can && this.hap.interact()) return; // a door that was not there before, a fiddler, somebody on the floor
      if (this.doorNear) { this.buyDoor(this.doorNear); return; } // a locked door: pay to open it for everyone
      if (this.wallbuys && this.wallbuys.near && this.wallbuys.interact()) return; // a melee weapon on the wall
      if (this.quest && this.quest.near && this.quest.interact()) return; // the Way Out
      if (this.eggs && this.eggs.near && this.eggs.interact()) return; // a secret
      if (this.forge && this.forge.near && this.forge.interact()) return; // The Witching Hour: its quest, or forging a weapon
      if (this.perks && this.perks.near && this.perks.interact()) return; // a perk machine
      if (this.market && this.market.near && this.market.interact()) return; // the Night Peddler's cart
      if (this.box && this.box.near && (!this.nearLoot || this.box.state !== 'idle' || this.points >= SS.BOX.cost)) { this.box.interact(); return; }
      if (this.nearLoot) { this.requestTake(this.nearLoot); return; }
      if (this.pets && this.pets.near) this.pets.interact(); // nothing else to do: pet it
    }

    // ---------------- shooting ----------------
    fire() {
      const p = this.player, w = this.weapon, d = SS.wdef(w);
      if (d.saw) { this.sawCut(d); return; } // the chainsaw: held down, it cuts
      if (d.odd && d.melee) { const om = SS.ODDMELEE.of(w); if (om && om.fire) { om.fire(this, d, SS.ODDMELEE.state(w)); return; } } // thrown or whirled, not swung (js/oddmelee.js)
      if (d.melee) { this.swing(d); return; } // a melee weapon swings instead of firing
      if (p.reloadT > 0 || p.switchT > 0 || p.fireCd > 0 || this.isOut() || p.knifeT > 0 || p.drinkT > 0 || p.forgeT > 0) return;
      if (!d.auto && !this.triggerFresh) return;
      this.triggerFresh = false;
      if (w.mag <= 0) { SS.Audio.dry(); p.fireCd = 0.25; if (w.reserve <= 0 && this.talk) this.talk.ev('dry'); if (w.reserve > 0) this.reload(); return; }
      const lucky = this.perks ? this.perks.luckyShot() : false; // Lucky Seven: every 7th shot is free and hits three times as hard
      if (!(this.bottomless > 0) && !lucky) w.mag--; // Bottomless Mag: the magazine never empties
      p.fireCd = 60 / d.rpm / (this.perk('hammer') ? 1.33 : 1) / (this.pact ? this.pact.rate() : 1); p.sprint = false; p.sprintLock = 0.35; // Hammerfall Ale: a third faster
      if (this.anim && this.anim.w === w) this.anim.shot(w, p.fireCd); // the slide, the pump, the bolt, the hammer (js/anims.js)
      SS.Audio.shot(d.sound); this.lastShot = this.clock; if (this.hap) this.hap.shot(); if (this.life) this.life.bang(); if (this.quest) this.quest.fired();
      const sk = d.wonder ? null : this.curSkin, fcol = sk ? SS.Skins.flash(sk) : w.forged && !d.wonder ? SS.FORGE_COLOR : undefined; // a weapon skin: its own flash, tracer and shot layer
      if (sk) { SS.Skins.fireSound(sk, 0.75); const T = performance.now(); if (this.vm && this.vm.gun) this.vm.gun.userData.shotT = T; if (this.gunMesh) this.gunMesh.userData.shotT = T; } // (Mythic models answer the shot)
      this.pRoot.updateMatrixWorld(true);
      let mz = new V3();
      if (this.fp) { // first person: flash on the viewmodel, tracers start where the barrel appears
        this.vm.root.updateMatrixWorld(true);
        mz = this.vmMuzzleWorld(); this.vm.flashT = d.wonder && SS.WKIND.quiet[d.wonder] ? 0 : 0.05; this.vm.flash.material.rotation = rand(0, 6.28);
        if (sk) { this.vm.flash.material.color.setHex(fcol); this.vmMuzzleLight.color.setHex(fcol); }
        this.fx.flashLight.color.setHex(d.wonder ? d.color : fcol !== undefined ? fcol : 0xffb060);
        this.fx.flashLight.position.copy(mz); this.fx.flashLight.intensity = 3.5; this.fx.flashT = 0.05;
      } else { this.gunMesh.userData.muzzle.getWorldPosition(mz); if (!d.wonder) this.fx.muzzle(mz, fcol); }
      this.scene.updateMatrixWorld();
      // spent casing flies out to the right (no casings from the revolver, the double barrel or a wonder weapon)
      if (d.sound !== 'magnum' && !d.noEject && !d.wonder) {
        const right = new V3(Math.cos(p.yaw), 0, -Math.sin(p.yaw)), ej = new V3();
        if (this.fp) ej.copy(this.camera.position).addScaledVector(right, 0.12).add(new V3(0, -0.12, 0)).addScaledVector(new V3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)), 0.35);
        else this.gunMesh.userData.eject.getWorldPosition(ej);
        this.fx.shell(ej, right.multiplyScalar(rand(1.5, 2.6)).add(new V3(rand(-0.3, 0.3), rand(1.4, 2.4), rand(-0.3, 0.3))));
      }
      if (d.wonder && this.wonder) this.wonder.fire(d, mz); // wonder weapons: their own projectiles and beams (js/wonder.js)
      else {
      const cam = this.camera, fwd = new V3(0, 0, -1).applyQuaternion(cam.quaternion);
      const base = d.hip && this.ads < 0.5 ? d.hip : d.spread; // the marksman rifle is only precise when aiming
      const spread = base * (1 + p.bloom) * (this.ads > 0.5 ? 0.45 : 1) * (p.move > 0.2 ? 1.4 : 1) * (p.jy > 0.05 ? 1.8 : 1) * (1 - 0.3 * p.cr); // crouched: steadier
      const mult = SS.RARITY[w.rar].mult * (this.fury > 0 ? 2 : 1) * (lucky ? 3 : 1) * (this.pact ? this.pact.dmg() : 1);
      const hitboxes = []; for (const z of this.zombies) if (z.state !== 'dead' && !z.hidden && !z.ally) hitboxes.push(...z.hit); // (shots pass through a bribed one)
      const hits = new Map(), ends = [];
      for (let i = 0; i < d.pellets; i++) {
        const dir = fwd.clone().add(new V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(spread)).normalize();
        const wall = this.rayWall(cam.position, dir, d.range);
        if (this.eggs && this.eggs.shootable) this.eggs.shot(cam.position, dir, wall.dist);
        if (this.quest && this.quest.shootable) this.quest.shot(cam.position, dir, wall.dist);
        if (this.forge && this.forge.shootable) this.forge.shot(cam.position, dir, wall.dist); // The Witching Hour's ghost clocks
        this.rc.set(cam.position, dir); this.rc.far = wall.dist;
        const ints = this.rc.intersectObjects(hitboxes, false);
        let pen = d.pen, end = wall.point; const seen = new Set();
        for (const it of ints) {
          const z = it.object.zref; if (!z || seen.has(z)) continue;
          if (it.distance < 0.5) continue;
          seen.add(z);
          const part = it.object.part;
          const pm = part === 'head' ? 2.5 * (this.pact ? this.pact.head() : 1) : part === 'body' ? 1 : 0.75;
          const fall = it.distance > d.range * 0.5 ? 0.75 : 1;
          const h = hits.get(z) || { dmg: 0, part, head: false, point: it.point, dist: it.distance };
          h.dmg += d.dmg * mult * pm * fall;
          if (part === 'head') h.head = true; else if (!h.head) h.part = part;
          hits.set(z, h);
          if (--pen <= 0) { end = it.point; break; }
        }
        if (pen > 0 && wall.hit) { if (!this.bareHit(wall.point, wall.normal)) this.fx.decal('hole', wall.point, wall.normal, rand(0.06, 0.1)); this.fx.spark(wall.point, wall.normal); if (this.secrets.length) this.hitWall(wall.point, wall.normal, d.dmg * mult); }
        if (i < 3) { this.fx.tracer(mz, end, lucky ? 0x40fff0 : sk ? SS.Skins.tracer(sk) : w.forged ? SS.FORGE_COLOR : undefined); ends.push(arr(end)); }
      }
      if (this.net) this.net.send({ t: 'sh', by: this.myId, m: arr(mz), e: ends, s: d.sound, k: sk || undefined, fg: w.forged ? 1 : undefined });
      if (sk) SS.Skins.trail(sk, this, mz, ends); // Mythic skins leave something along the shot
      let killed = false;
      for (const [z, h] of hits) {
        if (this.pact) h.dmg = this.pact.execute(z, h.dmg);
        if (this.md && this.md.hitDmg) h.dmg = this.md.hitDmg(z, h);
        this.dealDamage(z, Math.round(h.dmg), h.head ? 'head' : h.part, h.point, fwd, h.dist);
        if (z.state === 'dead') killed = true;
        this.addPoints(10);
      }
      if (hits.size) { this.hitmark(killed); SS.Audio.hitmark(); if (this.pact) this.pact.chain(hits); }
      if (this.md && this.md.shot) this.md.shot(w, hits, ends[0]);
      }
      p.pitch = clamp(p.pitch + d.recoil * rand(0.7, 1.2) * (this.ads > 0.5 ? 0.6 : 1) * (1 - 0.25 * p.cr), -1.1, 1.0);
      p.yaw += rand(-0.5, 0.5) * d.recoil * 0.4;
      p.kick = Math.min(0.4, p.kick + d.recoil * 2);
      p.bloom = Math.min(2.5, p.bloom + (d.auto ? 0.25 : 0.5));
      // camera + weapon kick that springs back (felt recoil, on top of the aim recoil above)
      const C = this.camFx, heavy = d.pellets > 1 || d.sound === 'magnum';
      C.kickP += d.recoil * (this.fp ? 0.55 : 0.35); C.kickY += rand(-1, 1) * d.recoil * 0.15; C.kickR += rand(-1, 1) * d.recoil * (heavy ? 0.6 : 0.3);
      C.fovPunch += heavy ? 3 : d.auto ? 0.5 : 1;
      C.vmKick = Math.min(0.09, C.vmKick + 0.018 + d.recoil * 0.35); C.vmKickR = Math.min(0.35, C.vmKickR + d.recoil * 1.6);
      if (d.pellets > 1 || d.sound === 'magnum') this.shake = Math.max(this.shake, 0.25);
      if (w.mag === 0 && w.reserve > 0) setTimeout(() => this.reload(), 250);
    }
    // Another player's shot: flash, tracers, sound
    remoteShot(m) {
      const mz = vec(m.m), d = mz.distanceTo(this.player.pos), k = typeof m.k === 'string' && SS.WSKIN && SS.WSKIN[m.k] ? m.k : null; // k: their weapon skin
      if (d < 30) { this.fx.muzzle(mz, k ? SS.Skins.flash(k) : m.fg ? SS.FORGE_COLOR : undefined); for (const e of m.e) this.fx.tracer(mz, vec(e), k ? SS.Skins.tracer(k) : m.fg ? SS.FORGE_COLOR : undefined); if (k && Array.isArray(m.e)) SS.Skins.trail(k, this, mz, m.e.slice(0, 3)); }
      SS.Audio.shot(m.s, clamp(1.2 - d / 28, 0.08, 1), mz); this.lastShot = this.clock; if (this.life && d < 16) this.life.bang();
      if (k) { SS.Skins.fireSound(k, clamp(1.1 - d / 28, 0.05, 0.8), mz); const r = this.remotes[m.by]; if (r && r.gun) r.gun.userData.shotT = performance.now(); }
    }
    splatterBehind(point, dir) {
      const r = this.rayWall(point, dir, 2.8);
      if (!r.hit) return;
      if (r.normal.y > 0.5) this.fx.floorSplat(r.point.x, r.point.z, rand(0.35, 0.9));
      else if (r.normal.y > -0.5 && !this.bareHit(r.point, r.normal)) this.fx.decal(Math.random() < 0.4 ? 'drip' : 'splat' + Math.floor(Math.random() * 3), r.point, r.normal, rand(0.45, 1.0), undefined, Math.random() < 0.4 ? 0 : rand(0, 6.28));
    }

    // ---------------- events ----------------
    addPoints(n, label) {
      const v = Math.round(n * (this.bounty > 0 ? 2 : 1) * (this.mode.id === 'blitz' ? 2 : 1) * (this.cu && n > 0 ? this.cu.pts : 1) * (this.charm === 'kinun' && n > 0 ? 1.25 : 1) * (this.emo && n > 0 ? this.emo.mult : 1)); // (the Fortune omamori; a taunt)
      this.points += v; if (SS.Prog && v > 0) SS.Prog.earn(this, v);
      const el = document.createElement('div'), L = label || '';
      el.className = 'pt' + (L ? ' big' : '') + (L === 'HEADSHOT' ? ' head' : /GIBBED|DISMEMBER|CRIPPLED/.test(L) ? ' gore' : L && L !== 'REVIVE' ? ' huge' : ''); el.textContent = `+${v}${L ? ' ' + L : ''}`;
      const now = performance.now(); this._ptStack = now - (this._ptLast || 0) < 350 ? ((this._ptStack || 0) + 1) % 7 : 0; this._ptLast = now; // quick kills stack instead of landing on top of each other
      el.style.top = 4 + this._ptStack * 25 + 'px'; el.style.setProperty('--dx', Math.round(rand(-16, 6)) + 'px');
      $('popups').appendChild(el); setTimeout(() => el.remove(), 1150);
    }
    // Host: a zombie died. Loot is decided here; points go to whoever killed it.
    // a kill with a skinned weapon: the skin's own effect and sting where the zombie fell (every client shows it)
    skinKill(z, by) {
      if (!this.skinFx || !SS.Skins) return;
      const id = by === this.myId ? this.curSkin : this.remotes[by] && this.remotes[by].sk; if (!id) return;
      const p = new V3(z.pos.x, (z.pos.y || 0) + 1.15 * (z.scale || 1), z.pos.z);
      this.skinFx.kill(id, p);
      SS.Skins.killSound(id, clamp(1.1 - p.distanceTo(this.player.pos) / 30, 0.1, 1), p);
    }
    onKill(z, head, overkill, by) {
      if (this.town && this.town.onKill) this.town.onKill(z, by);
      this.skinKill(z, by);
      if (z.boss) { // no weapons from zombies any more: bosses leave a medkit, ammo and Blood Money (spend it at the Mystery Box)
        this.spawnLoot('bounty', z.pos.x, z.pos.z, {});
        this.spawnLoot('medkit', z.pos.x + 0.7, z.pos.z, {}); this.spawnLoot('ammo', z.pos.x - 0.7, z.pos.z, {});
      } else this.dropLoot(z.pos.x, z.pos.z);
      if (by === this.myId) this.credit(z, head, overkill);
    }
    credit(z, head, overkill) {
      this.kills++; if (head) this.headshots++;
      if (this.specials) this.specials.onKill(); // a kill with a melee weapon in hand charges its special
      if (this.hexed('vampire')) { const p = this.player; p.hp = Math.min(p.maxHp, p.hp + (head ? 12 : 7)); }
      if (this.upg.thirst && this.mode.id !== 'hardcore') { const p = this.player; if (!p.down && !p.dead) p.hp = Math.min(p.maxHp, p.hp + this.upg.thirst * (head ? 3 : 2)); } // Blood Thirst (menu perk): every kill heals you
      if (this.perks) this.perks.onKill(head); // Bloodwine
      if (this.md) this.md.kill(z, head);
      if (this.hap) this.hap.kill(z, head); if (this.talk) this.talk.kill();
      if (z.was === 'feed') this.addPoints(50, 'TABLE MANNERS'); // (caught with its mouth full)
      if (!this.net && this.phase === 'wave' && this.wave > 0 && this.toSpawn <= 0 && !(this.md && this.md.waves) && SS.settings().slowmo !== false && this.aliveCount() === 0) { this.slowMo = 0.95; SS.Audio.slowDown && SS.Audio.slowDown(); } // the last one of the wave: time holds its breath (js/main.js)
      if (this.mode.id === 'gungame') { this.ggKills++; if (this.ggKills >= 4 + this.ggLevel) this.gunGame(this.ggLevel + 1); else if (this.weapon) this.weapon.reserve = this.weapon.max; }
      const C = this.cash, greedy = !z.boss && C && C.t > 0 && Math.hypot(z.pos.x - C.x, z.pos.z - C.z) < 2.2; // shot while it grabs for your money: it pays double
      const base = z.t.points * (head ? 1.5 : 1) * (greedy ? 2 : 1), km = this.pact ? this.pact.onKill(z, head) : 1; // Blood Pact: the combo and the pacts multiply it
      if (km !== 1) this.pact.bonus += Math.round(base * (km - 1));
      const cm = SS.Chain ? SS.Chain.mul(this) : 1; // the kill chain: what a kill is worth right now
      this.addPoints(base * km * cm, z.boss ? 'BOSS KILL' : head ? 'HEADSHOT' : overkill ? 'GIBBED' : greedy ? 'GREED' : '');
      if (z.dist < 2.6) this.screenBlood(head || overkill ? 3 : 1);
      if (SS.Prog) SS.Prog.kill(this, z, head, overkill); // XP, medals, contracts
      if (SS.Chain) SS.Chain.kill(this, z, head); if (SS.Mastery) SS.Mastery.kill(this, z, head); if (SS.Book) SS.Book.kill(this, z);
    }

    // ---------------- bosses ----------------
    bossIntro(z) {
      const n = z.t.name.toUpperCase();
      const sub = { butcher: 'It charges, and from further away it hooks you and drags you in. Sidestep the charge, shoot it while it is stunned.', screamer: 'Its scream hurts, slows you and calls the horde.', bloater: 'It spits bile from afar, then bursts when it dies. Keep moving.',
        abom: 'It smashes the ground and leaps at you from far away. Keep your distance, then shoot it while it recovers.', bride: 'She appears right behind you, and her wail drains your life. Keep turning, keep away.' }[z.q ? '' : z.type] || z.t.sub || '';
      if (z.q !== 2) this.message(n, this.grave ? 'It is yours. Climb in.' : sub, true);
      SS.Audio.bossRoar(1, this.sp(z));
      this.shake = Math.max(this.shake, 0.5); if (this.talk) this.talk.ev('boss');
    }
    // A boss ability effect: run it here and on every other client
    zfx(z, k, extra) { if (this.net) this.net.send(Object.assign({ t: 'zfx', id: z.id, k, x: r2(z.pos.x), z: r2(z.pos.z) }, extra || {})); this.playZfx(z, k, extra || {}); }
    playZfx(z, k, m = {}) {
      const near = clamp(1.3 - z.dist / 25, 0.15, 1), pan = this.sp(z);
      if (z.kind && z.kind.fx && z.kind.fx(z, k, m, near, pan)) return;
      if (this.life && this.life.fx(z, k, near, pan)) return;
      if (k === 'roar') SS.Audio.bossRoar(near, pan);
      else if (k === 'charge') SS.Audio.charge(near, pan);
      else if (k === 'slam') { SS.Audio.slam(near, pan); if (z.dist < 10) this.shake = Math.max(this.shake, 1 - z.dist / 10); }
      else if (k === 'scream') {
        SS.Audio.bossScream(near, pan);
        if (z.dist < 13 && !this.isOut()) { this.screamFx = 3; this.shake = Math.max(this.shake, 0.6); this.message('', 'Your ears are ringing...'); }
      } else if (k === 'quake') { // the abomination's ground slam
        SS.Audio.slam(Math.min(1, near * 1.3), pan); SS.Audio.boneCrack(0.5 * near, pan);
        this.fx.dirtBurst(new V3(z.pos.x, 0.05, z.pos.z), 110); this.fx.floorSplat(z.pos.x, z.pos.z, 1.6);
        if (z.dist < 12) this.shake = Math.max(this.shake, 1.4 - z.dist / 9);
      } else if (k === 'shed') { // it tears crawlers out of its own body
        const c = new V3(); z.J.chest.getWorldPosition(c);
        this.fx.chunks(c, 22, 5); this.fx.bleed(c, UP, 60, 5, 0.03); this.fx.floorSplat(z.pos.x, z.pos.z, 2.2, 'pool');
        SS.Audio.splat(near, pan); SS.Audio.boneCrack(0.8 * near, pan); SS.Audio.groan(near, pan, 0.5);
      } else if (k === 'hook') { if (this.horde) this.horde.hookFx(z, m.tx, m.tz); } // the butcher's chain
      else if (k === 'wail') { if (this.horde) this.horde.wailFx(z); }
      else if (k === 'leap') { SS.Audio.bossRoar(near, pan); this.fx.dirtBurst(new V3(z.pos.x, 0.05, z.pos.z), 60); if (z.dist < 14) this.shake = Math.max(this.shake, 0.4); }
      else if (k === 'vanish' || k === 'appear') { // the bride blinks out in a mist of blood, then she is right there
        const c = new V3(z.pos.x, 1.2, z.pos.z);
        this.fx.bleed(c, UP, 40, 2.5, 0.03); this.fx.gasPuff && this.fx.gasPuff(z.pos, 1.2);
        if (k === 'vanish') SS.Audio.vanish(near, pan);
        else {
          SS.Audio.appear(near, pan);
          if (z.dist < 4 && !this.isOut()) { this.shake = Math.max(this.shake, 0.7); this.screenBlood(1); }
        }
      }
    }
    abomSlam(z) { // host: the ground slam hurts and throws back everyone close
      this.zfx(z, 'quake');
      const R = 4.2;
      for (const t of this.targets()) {
        const d = Math.hypot(t.pos.x - z.pos.x, t.pos.z - z.pos.z);
        if (d < R) { const k = 1 - d / R, ux = (t.pos.x - z.pos.x) / (d || 1), uz = (t.pos.z - z.pos.z) / (d || 1); this.hurtTarget(t.id, Math.round(16 + 42 * k), ux * 9 * k, uz * 9 * k); }
      }
    }
    abomShed(z) { // host: two crawlers rip free of its body
      this.zfx(z, 'shed');
      for (let i = 0; i < 2; i++) {
        const a = rand(0, 6.28), at = new V3(z.pos.x + Math.sin(a) * 1.3, 0, z.pos.z + Math.cos(a) * 1.3);
        if (!this.canStand(at.x, at.z, 0.3)) continue;
        const c = this.spawnZombie('walker', at);
        c.set('chase'); c.root.position.y = 0; c.cripple();
        if (this.net) this.net.send({ t: 'zcr', id: c.id });
      }
    }
    bossScream(z) { // host: enrage nearby zombies and call in runners
      this.zfx(z, 'scream');
      for (const o of this.zombies) if (o !== z && o.state !== 'dead' && o.pos.distanceTo(z.pos) < 11) o.buff = 6;
      for (let i = 0; i < 2; i++) {
        const a = rand(0, 6.28), at = new V3(z.pos.x + Math.sin(a) * 1.6, 0, z.pos.z + Math.cos(a) * 1.6);
        if (this.canStand(at.x, at.z, 0.3)) this.spawnZombie('runner', at);
      }
    }
    bloaterBlast(z) { // host: the explosion hurts players and zombies nearby
      const R = 4.6;
      for (const t of this.targets()) {
        const d = Math.hypot(t.pos.x - z.pos.x, t.pos.z - z.pos.z);
        if (d < R) { const k = 1 - d / R, ux = (t.pos.x - z.pos.x) / (d || 1), uz = (t.pos.z - z.pos.z) / (d || 1); this.hurtTarget(t.id, Math.round(15 + 50 * k), ux * 8 * k, uz * 8 * k); }
      }
      const c = new V3();
      for (const o of this.zombies) {
        if (o === z || o.state === 'dead') continue;
        const d = Math.hypot(o.pos.x - z.pos.x, o.pos.z - z.pos.z);
        if (d < R) { o.J.chest.getWorldPosition(c); o.damage(o.boss ? 250 : 500, 'body', c, new V3(o.pos.x - z.pos.x, 0.5, o.pos.z - z.pos.z).normalize(), d, 'blast'); }
      }
    }

    hurtTarget(id, dmg, kx = 0, kz = 0) {
      if (this.md && this.md.bite && this.md.bite(id, dmg, kx, kz)) return; // Be the Dead: bites feed them, and the others are not people (js/grave.js)
      if (id === this.myId) this.hurtPlayer(dmg, kx, kz);
      else if (id === 'npc') { if (this.hap) this.hap.npcHurt(dmg); } // the survivor you are looking after
      else if (this.net) this.net.sendTo(id, { t: 'hurt', dmg, kx: r2(kx), kz: r2(kz) });
    }
    hurtPlayer(dmg, kx = 0, kz = 0) {
      const p = this.player;
      if (this.isOut() || this.over || this.held) return; // (held: shut in a coffin, nothing gets at you)
      if (this.specials && this.specials.inv > 0) return; // untouchable during some melee specials
      if (this.market) { dmg = this.market.hurt(dmg); if (dmg <= 0) return; } // the Warding omamori, the Love Letter
      if (this.mode.id === 'hardcore') dmg *= 1.5;
      if (p.armor > 0) { const soak = Math.min(p.armor, dmg * 0.7); p.armor -= soak; dmg -= soak; if (p.armor <= 0) { p.armor = 0; this.toast('ARMOR BROKEN'); } } // the vest takes most of it
      if (this.pact) dmg = this.pact.hurt(dmg); // Iron Hide, Fresh Meat, Second Wind
      if (this.md && this.md.hurt) dmg = this.md.hurt(dmg);
      p.hp -= dmg; p.regenT = 0;
      if (SS.Prog) SS.Prog.hurt(this); // (no Untouched medal this wave)
      if (this.perks) this.perks.onHurt(); // Phantom Phosphate
      if (kx || kz) p.knock.set(kx, 0, kz);
      this.shake = Math.max(0.6, Math.min(1.4, dmg / 40)); this.hurtFx = 1;
      this.camFx.kickP += 0.05 + dmg * 0.0015; this.camFx.kickR += rand(-0.09, 0.09);
      SS.Audio.hurt(this.isGirl()); this.screenBlood(dmg > 30 ? 3 : 2);
      this.fx.bleed(new V3(p.pos.x, 1.3, p.pos.z), new V3(rand(-1, 1), 0.5, rand(-1, 1)), 10, 2);
      if (p.hp <= 0) { p.hp = 0; if (this.market) this.market.fell(); if (this.net) this.goDown(); else if (!(this.perks && this.perks.selfRevive())) this.die(); } // solo: Lazarus Fizz gets you back up
    }
    goDown() {
      const p = this.player;
      p.down = true; p.bleed = this.perks ? this.perks.bleedTime() : 30; p.deadT = 0; this.firing = false; this.adsHeld = false; p.reloadT = 0;
      if (this.perks) this.perks.lose(); // going down costs you every drink
      SS.Audio.death(this.isGirl());
      this.message("YOU'RE DOWN", 'A teammate can revive you — hold E next to you.', true);
    }
    revived() {
      const p = this.player; if (!p.down) return;
      p.down = false; p.hp = p.maxHp * 0.5; p.regenT = 0;
      this.message('REVIVED', 'Get back in the fight.', true); SS.Audio.power(); if (this.talk) this.talk.ev('back');
    }
    screenBlood(n) {
      if (SS.settings().gore === 'low') return;
      if (SS.settings().gore === 'extreme') n += 1;
      const box = $('screenBlood');
      for (let i = 0; i < n; i++) {
        const img = document.createElement('img');
        img.src = pick(SS.screenSplats()); img.className = 'sb';
        const s = rand(25, 55);
        img.style.cssText = `left:${rand(-10, 80)}vw;top:${rand(-10, 70)}vh;width:${s}vw;transform:rotate(${rand(0, 360)}deg)`;
        box.appendChild(img); setTimeout(() => img.remove(), 4200);
      }
      while (box.children.length > 14) box.firstChild.remove();
    }
    hitmark(kill) { const h = $('hitmark'), c = kill ? 'kill' : ''; if (h.className !== c) h.className = c; SS.hit(h, { opacity: [1, 0] }, 250); }

    // ---------------- loot (host decides, everyone sees) ----------------
    dropLoot(x, z) {
      const r = Math.random() / (this.hexed('lootrain') ? 8 : 1) * (this.mode.id === 'hardcore' ? 2.5 : 1) / (this.pact ? this.pact.luck() : 1); // zombies never drop weapons: get those from the Mystery Box
      // drops are rare now (about 3 in 100 kills in all): a full ammo refill is a real find
      const table = [['ammo', 0.007], ['medkit', 0.006], ['armor', 0.004], ['adren', 0.003], ['fury', 0.003], ['bounty', 0.003], ['clock', 0.002], ['mag', 0.002], ['rites', 0.0015]];
      let acc = 0;
      for (const [kind, ch] of table) {
        acc += ch;
        if (r < acc) {
          this.spawnLoot(kind, x, z, {});
          return;
        }
      }
    }
    spawnLoot(kind, x, z, o) {
      if (!this.isHost) return;
      const id = this.lid++, life = o.life || (kind === 'weapon' ? 60 : 30);
      this.addLoot(id, kind, x, z, { type: o.type, rar: o.rar || 0, state: o.state, life });
      if (this.net) this.net.send({ t: 'ln', id, k: kind, x: r2(x), z: r2(z), ty: o.type, r: o.rar || 0, st: o.state || null, l: life });
    }
    addLoot(id, kind, x, z, o) {
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const item = new THREE.Group(); item.position.y = 0.45; g.add(item);
      let color;
      if (kind === 'weapon') {
        const fg = !!(o.state && o.state.forged), gun = SS.buildGun(o.type, o.rar, null, 'world', fg); gun.rotation.z = Math.PI / 2; gun.scale.setScalar(1.5); item.add(gun); item.userData.gun = gun;
        color = SS.wcolor(o.type, o.rar, fg);
      } else if (kind === 'ammo') {
        item.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.26), SS.std(0x3a4228, null, 0.8)));
        item.add(new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.05, 0.27), new THREE.MeshBasicMaterial({ color: 0xc8a030 })));
        color = 0xd8b040;
      } else if (kind === 'medkit') {
        item.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.22), SS.std(0xd8d8d0, null, 0.6)));
        const red = new THREE.MeshBasicMaterial({ color: 0xc01010 });
        item.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.21, 0.16), red), new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.21, 0.06), red));
        color = 0xff3030;
      } else if (kind === 'fury') {
        const sk = new THREE.Mesh(SS.G.skull(), new THREE.MeshBasicMaterial({ color: 0xff1a1a })); sk.scale.setScalar(1.6); item.add(sk);
        for (const s of [-1, 1]) { const e = new THREE.Mesh(SS.G.eye(), new THREE.MeshBasicMaterial({ color: 0x000000 })); e.position.set(s * 0.06, 0.04, 0.15); e.scale.setScalar(1.8); item.add(e); }
        color = 0xff0000;
      } else if (kind === 'clock') { // Stopped Clock: a brass pocket watch, its hands frozen at the dead hour
        const brass = SS.std(0xc89a3a, null, 0.3, { metalness: 0.85, emissive: 0x1a1000 });
        item.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 24).rotateX(Math.PI / 2), brass));
        const face = new THREE.Mesh(new THREE.CircleGeometry(0.128, 24), new THREE.MeshBasicMaterial({ color: 0xe8e0c8 })); face.position.z = 0.026; item.add(face);
        const ink = new THREE.MeshBasicMaterial({ color: 0x120c08 });
        const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.075, 0.004).translate(0, 0.035, 0), ink); h1.position.z = 0.03; h1.rotation.z = 0.5; item.add(h1);
        const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.11, 0.004).translate(0, 0.05, 0), ink); h2.position.z = 0.031; h2.rotation.z = -0.05; item.add(h2);
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 10), brass); crown.position.y = 0.17; item.add(crown);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 14), brass); ring.position.y = 0.205; item.add(ring);
        color = 0x9fd8ff;
      } else if (kind === 'adren') { // Adrenaline: a glass syringe of green serum
        const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 14), SS.std(0xdfe8e8, null, 0.1, { transparent: true, opacity: 0.45 }));
        const serum = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.2, 12), new THREE.MeshBasicMaterial({ color: 0x5aff6a })); serum.position.y = -0.04;
        const steel = SS.std(0xb8bec8, null, 0.2, { metalness: 0.9 });
        const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 6), steel); needle.position.y = -0.23;
        const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 6), steel); plunger.position.y = 0.2;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 14), SS.std(0x1a1a1a, null, 0.6)); cap.position.y = 0.26;
        item.add(glass, serum, needle, plunger, cap); item.rotation.z = 0.5;
        color = 0x6aff6a;
      } else if (kind === 'armor') { // Kevlar Vest: a worn police vest with its straps
        const cloth = SS.std(0x2a3024, null, 0.9);
        item.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.1), cloth));
        for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.08), cloth); st.position.set(s * 0.11, 0.25, 0); item.add(st); }
        const strap = SS.std(0x111111, null, 0.8);
        for (const y of [-0.06, -0.14]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.11), strap); b.position.y = y; item.add(b); }
        const tag = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.005), new THREE.MeshBasicMaterial({ color: 0xd8d8d0 })); tag.position.set(0, 0.1, 0.052); item.add(tag);
        color = 0x6a9aff;
      } else if (kind === 'mag') { // Bottomless Mag: a magazine with a round showing on top, glowing hot
        const steel = SS.std(0x2a2a2e, null, 0.4, { metalness: 0.7, emissive: 0x2a1000 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.06), steel); body.rotation.z = 0.15; item.add(body);
        const round = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 10).rotateX(Math.PI / 2), SS.std(0xd8a040, null, 0.25, { metalness: 0.9, emissive: 0x3a2000 }));
        round.position.set(-0.02, 0.17, 0); item.add(round);
        color = 0xffa040;
      } else if (kind === 'rites') { // Last Rites: a small wooden cross, burning
        const wood = SS.std(0x3a2414, null, 0.9, { emissive: 0x4a1200 });
        item.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), wood));
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.05), wood); bar.position.y = 0.08; item.add(bar);
        const fire = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
        fire.position.y = 0.29; item.add(fire);
        color = 0xff5a1a;
      } else {
        item.add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.035, 20).rotateX(Math.PI / 2), SS.std(0xd8a020, null, 0.25, { metalness: 0.9, emissive: 0x3a2800 })));
        color = 0xffc020;
      }
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.2, 3.2, 10, 1, true),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      beam.position.y = 1.6; g.add(beam);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 24).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
      ring.position.y = 0.02; g.add(ring);
      this.scene.add(g); if (this.fuse) this.fuse.wait.push(g); if (this.lod) this.lod.addTree(g); // far off: no shadow, and on lower settings its small parts are not drawn
      const rec = { id, kind, g, item, x, z, ph: rand(0, 6), life: o.life, type: o.type, rar: o.rar || 0, state: o.state, pending: 0, beam, ring, color };
      this.loot.push(rec); if (SS.WorldFx) SS.WorldFx.lootIn(this, rec); // it pops up out of the floor (js/worldfx.js)
    }
    findLoot(id) { return this.loot.find((l) => l.id === id); }
    removeLoot(l, taken) { // (taken: it leaps up and bursts first)
      if (taken && SS.WorldFx) SS.WorldFx.lootOut(this, l); else this.scene.remove(l.g);
      this.loot = this.loot.filter((x) => x !== l); if (this.nearLoot === l) this.nearLoot = null;
    }
    requestTake(l) {
      if (l.pending > 0) return;
      if (this.isHost) this.takeLoot(l.id, this.myId);
      else { l.pending = 1; this.net.send({ t: 'take', id: l.id }); }
    }
    takeLoot(id, by) { // host only
      const l = this.findLoot(id); if (!l) return;
      this.removeLoot(l, true);
      if (this.net) this.net.send({ t: 'lr', id, by });
      this.applyLoot(l, by);
    }
    applyLoot(l, by) {
      const p = this.player, mine = by === this.myId;
      if (mine && SS.Prog && l.kind !== 'weapon') SS.Prog.ev(this, { k: 'loot' });
      if (l.kind === 'fury') { this.fury = 15; this.message('BLOOD FURY', 'Double damage for everyone — 15s', true); SS.Audio.power(); return; }
      if (l.kind === 'bounty') { this.bounty = 20; this.message('BLOOD MONEY', 'Double points for everyone — 20s', true); SS.Audio.power(); return; }
      if (l.kind === 'clock') { this.frozen = 10; this.message('STOPPED CLOCK', 'The dead crawl for everyone — 10s', true); SS.Audio.power(); SS.Audio.bell(); return; }
      if (l.kind === 'mag') { this.bottomless = 15; this.message('BOTTOMLESS MAG', 'No reloading for everyone — 15s', true); SS.Audio.power(); return; }
      if (l.kind === 'rites') { // everything around the cross burns
        this.message('LAST RITES', 'Everything near it burns', true); this.pulseFx(l.x, l.z, 14, mine);
        if (this.isHost) {
          const c = new V3();
          for (const z of this.zombies) {
            if (z.state === 'dead' || z.hidden || z.state === 'rise') continue;
            const dx = z.pos.x - l.x, dz = z.pos.z - l.z, d = Math.hypot(dx, dz); if (d > 14) continue;
            z.J.chest.getWorldPosition(c);
            if (this.applyWfx) this.applyWfx(z, 'burn', by);
            z.damage(z.boss ? Math.round(z.maxHp * 0.25) : z.hp + 50, 'body', c, new V3(dx / (d || 1), 0.4, dz / (d || 1)).normalize(), d, by);
          }
        }
        return;
      }
      if (!mine) return;
      if (l.kind === 'armor') { p.armor = Math.min(100, (p.armor || 0) + 60); this.toast('KEVLAR VEST: +60 ARMOR'); SS.Audio.pickup(); return; }
      if (l.kind === 'adren') { p.adren = 20; p.stamina = 100; p.winded = false; this.message('ADRENALINE', 'Faster, no stamina loss and healing — 20s', true); SS.Audio.power(); SS.Audio.heartbeat(0.5); return; }
      if (l.kind === 'ammo') { p.weapons.forEach((w) => w && (w.reserve = w.max)); if (this.thr) this.thr.refill(); this.toast('AMMO REFILLED'); SS.Audio.ammo(); }
      else if (l.kind === 'medkit') { p.hp = Math.min(p.maxHp, p.hp + 50); this.toast('+50 HEALTH'); SS.Audio.pickup(); }
      else if (l.kind === 'weapon') this.giveWeapon(l);
    }
    giveWeapon(l) {
      if (this.talk && l.type && (l.rar >= 4 || (SS.WEAPONS[l.type] && SS.WEAPONS[l.type].wonder))) this.talk.ev('gun');
      const p = this.player, have = p.weapons.findIndex((w) => w && w.type === l.type);
      const nw = l.state ? Object.assign({}, l.state) : this.makeWeapon(l.type, l.rar); nw.rar = l.rar;
      const hw = have >= 0 ? p.weapons[have] : null;
      if (hw && hw.forged && !nw.forged) { // a forged weapon stays forged: a better find of the same gun only raises its rarity
        const up = l.rar > hw.rar; if (up) { hw.rar = l.rar; if (have === p.cur) this.equipModel(); }
        hw.reserve = hw.max; this.toast(up ? `${SS.forgedName(hw.type).toUpperCase()} GROWS STRONGER · ${SS.RARITY[hw.rar].name.toUpperCase()}` : 'Ammo refilled');
      } else if (have >= 0 && p.weapons[have].rar >= l.rar && !(nw.forged && !hw.forged)) {
        p.weapons[have].reserve = p.weapons[have].max; this.toast('Ammo refilled');
      } else if (have >= 0) {
        p.weapons[have] = nw; p.cur = have; this.equipModel();
      } else if (p.weapons.indexOf(null, 1) > 0) { // an empty hand (the second, or the third with Third Hand Tonic)
        const i = p.weapons.indexOf(null, 1); p.weapons[i] = nw; p.cur = i; this.equipModel();
      } else {
        const old = p.weapons[p.cur], x = p.pos.x + rand(-0.3, 0.3), z = p.pos.z + rand(-0.3, 0.3);
        if (this.isHost) this.spawnLoot('weapon', x, z, { type: old.type, rar: old.rar, state: old });
        else this.net.send({ t: 'drop', ty: old.type, r: old.rar, st: old, x: r2(x), z: r2(z) });
        p.weapons[p.cur] = nw; this.equipModel();
      }
      p.reloadT = 0; p.switchT = 0.35;
      SS.Audio.pickup();
    }
    updateLoot(dt) {
      const p = this.player; let near = null, nd = 1.8;
      for (const l of [...this.loot]) {
        l.ph += dt; l.life -= dt; l.pending = Math.max(0, l.pending - dt);
        if (SS.WorldFx) SS.WorldFx.lootIdle(this, l, dt); // each kind idles its own way
        else { l.item.rotation.y += dt * 1.5; l.item.position.y = 0.45 + Math.sin(l.ph * 2.5) * 0.07; l.g.visible = l.life > 6 || Math.sin(l.life * 12) > 0; }
        if (l.life <= 0 && this.isHost) { this.removeLoot(l); if (this.net) this.net.send({ t: 'lr', id: l.id, by: null }); continue; }
        if (this.isOut()) continue;
        const d = Math.hypot(l.x - p.pos.x, l.z - p.pos.z);
        if (l.kind === 'weapon') { if (d < nd) { nd = d; near = l; } continue; }
        if (d < 1.1 && !(l.kind === 'medkit' && p.hp >= p.maxHp)) this.requestTake(l);
      }
      this.nearLoot = near;
    }

    // ---------------- game modes ----------------
    gunGame(level) { // Gun Game: the next rung of the ladder, then the map's wonder weapon, then round again
      const wonder = Object.keys(SS.WEAPONS).find((k) => SS.WEAPONS[k].wonder && (SS.WEAPONS[k].map === this.map.id || (SS.WEAPONS[k].maps || []).includes(this.map.id)));
      const ladder = wonder ? [...SS.GUN_LADDER, wonder] : SS.GUN_LADDER, type = ladder[level % ladder.length], p = this.player;
      this.ggLevel = level; this.ggKills = 0;
      p.weapons = [this.makeWeapon(type, Math.min(4, Math.floor(level / ladder.length) + (level ? 1 : 0))), null]; p.cur = 0; p.reloadT = 0; p.switchT = 0.35;
      this.equipModel();
      if (level) { this.toast(`${SS.WEAPONS[type].name.toUpperCase()} · ${level + 1}/${ladder.length}`); SS.Audio.power(); }
    }
    roulette() { // Gun Roulette: whatever you hold turns into something else
      this.rouletteT = 15;
      const p = this.player, w = this.weapon, pool = SS.GUN_LADDER.filter((k) => !w || k !== w.type);
      const type = pick(pool); p.weapons[p.cur] = this.makeWeapon(type, Math.floor(rand(0, 3))); p.reloadT = 0; p.switchT = 0.35;
      this.equipModel();
      this.toast('ROULETTE: ' + SS.WEAPONS[type].name.toUpperCase()); SS.Audio.pickup();
    }

    // ---------------- waves (host) ----------------
    hexed(id) { return this.mut === id || this.hexes.includes(id); } // is this curse on? (Chaos can put several on one wave: js/chaos.js)
    waveCount(w) { const k = this.hexed('giants') ? 0.6 : this.hexed('tiny') ? 1.6 : 1; return Math.min(130, Math.round(k * (5 + (w - 1) * 3 + (w > 5 ? (w - 5) * 1.5 : 0)) * (1 + 0.5 * (this.players - 1)))); }
    pickType(w) {
      const own = this.md && this.md.who && this.md.who(w); if (own) return own;
      const r = Math.random();
      const t = [ // which zombies show up, by wave: walkers, then runners, brutes and the new species
        ['brute', w >= 5 ? Math.min(0.12, 0.025 * (w - 4)) : 0], ['riot', w >= 7 ? Math.min(0.1, 0.02 * (w - 6)) : 0],
        ['bomber', w >= 6 ? Math.min(0.08, 0.02 * (w - 5)) : 0], ['stalker', w >= 5 ? Math.min(0.1, 0.025 * (w - 4)) : 0],
        ['spitter', w >= 4 ? Math.min(0.1, 0.025 * (w - 3)) : 0], ['runner', w >= 3 ? Math.min(0.35, 0.09 * (w - 2)) : 0],
        ['hand', w >= 3 ? 0.05 : 0], ['dummy', w >= 4 ? Math.min(0.07, 0.03 + 0.01 * (w - 4)) : 0], ['digger', w >= 5 && !(this.town && this.town.noDirt) ? Math.min(0.07, 0.025 * (w - 4)) : 0], // the stranger ones (js/newdead.js)
        ['stitcher', w >= 6 ? 0.045 : 0], ['vigil', w >= 7 ? 0.045 : 0],
      ];
      const cap = { hand: 8, dummy: 3, digger: 3, stitcher: w >= 12 ? 2 : 1, vigil: w >= 12 ? 2 : 1 }, here = {}; for (const z of this.zombies) if (z.state !== 'dead') here[z.type] = (here[z.type] || 0) + 1;
      const all = t.reduce((a, x) => a + x[1], 0), k = all > 0.86 ? 0.86 / all : 1; // (always a few plain ones among them)
      let acc = 0; for (const [type, chance] of t) { acc += chance * k; if (r < acc) return cap[type] && (here[type] || 0) >= cap[type] ? 'walker' : type; }
      return 'walker';
    }
    nextBoss() { // every boss once, in an order of its own each match, an easier one first
      if (!this.bossBag || !this.bossBag.length) {
        const all = SS.BOSS_ORDER.slice().sort(() => Math.random() - 0.5);
        if (!this.bossBag) { const i = all.findIndex((b) => ['butcher', 'screamer', 'bloater'].includes(b)); all.unshift(all.splice(i, 1)[0]); }
        else if (all[0] === this.lastBoss) all.push(all.shift());
        this.bossBag = all;
      }
      return (this.lastBoss = this.bossBag.shift());
    }
    startWave() {
      this.wave++;
      const md = this.md; if (md && md.mutator) this.mut = md.mutator(this.wave); // (the Nightly Run: the same one all night; Chaos: new ones every wave)
      this.toSpawn = md && md.count ? md.count(this.wave) : this.waveCount(this.wave); this.phase = 'wave'; this.spawnT = 1.2;
      this.forceBrute = this.wave % 5 === 0;
      // a mini-boss every 3 waves: Butcher, Screamer, Bloater, repeat
      this.bossPending = md && md.boss ? md.boss(this.wave) : this.wave % 3 === 0 ? this.nextBoss() : null;
      if (this.bossPending) this.toSpawn++;
      this.spawnedThisWave = 0;
      if (this.net) this.net.send({ t: 'wave', n: this.wave, c: this.toSpawn, b: this.forceBrute || !!this.bossPending, mu: this.mut });
      this.waveStarted(this.wave, this.toSpawn, this.forceBrute || !!this.bossPending, this.mut);
    }
    waveStarted(n, count, brute, mu) {
      this.wave = n; this.phase = 'wave'; this.mut = mu || null; this.rouletteT = 15;
      this.scene.fog.far = this.hexed('blackout') ? Math.min(9, this.map.theme.fogFar) : this.map.theme.fogFar - Math.min(6, n * 0.35);
      SS.Audio.bell();
      if (this.pact) this.pact.waveStart();
      if (this.market) this.market.waveStarted(n); // Blood Bonds pay out
      if (SS.Prog) SS.Prog.waveStart(this, n);
      const M = this.mut && SS.MUTATORS.find((x) => x.id === this.mut), mm = (this.md && this.md.waveMsg && this.md.waveMsg(n, count)) || (!M && this.town && this.town.waveMsg && this.town.waveMsg(n)); /* (a map can have something to say: Nowhere's blood moon) */
      if (this.md) this.md.waveStart(n);
      if (this.talk && n > 1) this.talk.ev('wave');
      if (mm) this.message(mm[0], mm[1], true);
      else if (M) this.message(`WAVE ${n} · ${M.name}`, M.sub, true);
      else this.message('WAVE ' + n, n === 1 ? 'They are coming.' : brute ? 'Something big is coming...' : `${count} of them.`, true);
    }
    waveCleared(n) {
      this.phase = 'break'; this.phaseT = this.md && this.md.breakT ? this.md.breakT : this.mode.id === 'blitz' ? 3 : 12;
      if (this.hexed('blackout')) this.scene.fog.far = this.map.theme.fogFar - Math.min(6, n * 0.35);
      if (this.hexed('fury')) this.fury = Math.min(this.fury, 0.5);
      this.mut = null; this.hexes = [];
      this.addPoints(50 * n, 'WAVE CLEAR'); if (SS.Prog) SS.Prog.waveClear(this, n);
      { const cm = (this.md && this.md.clearMsg && this.md.clearMsg(n)) || (!this.pact && this.town && this.town.clearMsg && this.town.clearMsg(n)); if (cm) this.message(cm[0], cm[1], true); else this.message(`WAVE ${n} SURVIVED`, this.pact ? 'Sign a pact. Then get ready.' : 'Grab what you can. More are coming.', true); }
      SS.Audio.waveEnd(); if (this.md) this.md.waveClear(n); if (this.talk && !this.over) this.talk.ev('clear');
      if (this.pact && !this.over) this.pact.offer(n);
      const p = this.player; // downed or dead players get back up between waves
      if (this.net && (p.down || p.dead) && !this.over) { p.dead = false; p.down = true; this.revived(); }
      if (this.market) this.market.waveCleared(n); // the Night Peddler moves his cart
      if (this.pets && !this.over) this.pets.cleared(); // your companion is glad, and goes to look for something
    }
    // Spawn the next zombie of the wave (or an extra one of a given type at a given spot)
    spawnZombie(forceType, at, o) {
      let pos = at, type = forceType;
      if (!pos) {
        const tg = this.targets(), pts = tg.length ? tg.map((t) => t.pos) : [this.player.pos];
        const far = (s) => Math.min(...pts.map((p) => Math.hypot(s.c * S - p.x, s.r * S - p.z)));
        let cands = this.spawns.filter((s) => far(s) > 8);
        if (this.map.theme.nearSpawns && this.flow) { // a big map: only where the walk to the living is 10-50 m (stairs included)
          const near = cands.filter((s) => { const f = this.flow[s.r * this.cols + s.c]; return f >= 5 && f <= 25; });
          if (near.length) cands = near;
        }
        if (!cands.length) cands = this.spawns.slice().sort((a, b) => far(b) - far(a)).slice(0, 2);
        const s = pick(cands);
        pos = new V3(s.c * S + rand(-0.4, 0.4), 0, s.r * S + rand(-0.4, 0.4));
      }
      if (!type) {
        if (this.bossPending && this.spawnedThisWave >= 2) { type = this.bossPending; this.bossPending = null; }
        else if (this.forceBrute) { type = 'brute'; this.forceBrute = false; }
        else type = this.pickType(this.wave);
        this.toSpawn--; this.spawnedThisWave = (this.spawnedThisWave || 0) + 1;
      }
      const KD = SS.ZKIND && SS.ZKIND[type]; if (KD && KD.place && !at) pos = KD.place(this) || pos; // (some of them choose where you find them)
      if (type === 'hand' && !forceType && !at) for (let i = 0; i < 3; i++) { const q = new V3(pos.x + rand(-0.7, 0.7), 0, pos.z + rand(-0.7, 0.7)); if (this.canStand(q.x, q.z, 0.16)) this.spawnZombie('hand', q); } // hands come in packs
      const z = new Zombie(this, type, pos, this.md && this.md.scale ? this.md.scale() : this.wave, Object.assign({ id: this.zid++ }, o));
      this.zombies.push(z); this.zmap[z.id] = z;
      if (this.net) this.net.send({ t: 'zn', id: z.id, ty: type, x: r2(pos.x), z: r2(pos.z), sc: r2(z.scale), au: z.armsUp, tl: r2(z.tilt), f: r2(z.face), q: z.q });
      return z;
    }
    updateWaves(dt) {
      if (this.quest && this.quest.waves(dt)) return; // (the end of the Way Out: its boss brings his own)
      if (this.md && this.md.waves && this.md.waves(dt)) return; // (Till Dawn keeps its own time)
      if (this.phase === 'break') {
        if (!(this.pact && this.pact.open && !this.net)) this.phaseT -= dt; // solo: the break waits while you sign
        if (this.phaseT <= 0) this.startWave();
        return;
      }
      const alive = this.zombies.filter((z) => (z.state !== 'dead' || z.fake > 0) && !z.ally && !z.t.ghost && !z.t.extra).length; // (a bribed one does not hold the wave open)
      this.spawnT -= dt;
      const cc = SS.settings().crowdCap, cap = cc && cc !== 'auto' ? +cc : Math.round(Math.min(24, 16 + 3 * (this.players - 1)) * SS.qual().crowd); // lower quality: fewer bodies on screen
      if (this.toSpawn > 0 && alive < cap && this.spawnT <= 0) {
        this.spawnZombie(); this.spawnT = Math.max(0.35, 2.0 - this.wave * 0.12) * rand(0.6, 1.3) / Math.sqrt(this.players) * (this.mode.id === 'blitz' ? 0.5 : this.hexed('tiny') ? 0.6 : 1) * (this.md && this.md.rate ? this.md.rate() : 1);
      }
      if (this.toSpawn <= 0 && alive === 0) {
        if (this.net) this.net.send({ t: 'wcl', n: this.wave });
        this.waveCleared(this.wave);
      }
    }

    // ---------------- networking ----------------
    onNet(m, from) {
      const host = this.isHost;
      switch (m.t) {
        // --- guest → host ---
        case 'ps': if (host) this.applyRemoteState(from, m); break;
        case 'hit': if (host) { const z = this.zmap[m.id]; if (z) { z.damage(m.dmg, m.pt, vec(m.p), vec(m.d), m.ds, from); if (m.f) this.applyWfx(z, m.f, from); } } break;
        case 'wf': if (host) this.net.sendExcept(from, m); if (m.by !== this.myId && this.wonder) this.wonder.remote(m); break; // a wonder weapon shot
        case 'zf': { const z = this.zmap[m.id]; if (z && this.wonder && !host) this.wonder.mark(z, m.f); } break;
        case 'take': if (host) this.takeLoot(m.id, from); break;
        case 'box': if (host) this.net.sendExcept(from, m); if (this.box) this.box.onNet(m); break;
        case 'msp': if (host) this.net.sendExcept(from, m); if (m.by !== this.myId && this.specials) this.specials.play(m, false); break; // a melee special
        case 'om': if (host) this.net.sendExcept(from, m); if (m.by !== this.myId && SS.ODDMELEE) SS.ODDMELEE.net(this, m); break; // an odd melee weapon's trick (js/oddmelee.js)
        case 'mkb': if (host) { const z = this.zmap[m.id]; if (z && z.state !== 'dead') z.kb.add(new V3(m.x, 0, m.z)); } break;
        case 'ped': case 'pbuy': case 'zally': case 'zmark': case 'snp': case 'spr': if (this.market) this.market.onNet(m, from); break; // the Night Peddler, spray tags (js/market.js)
        case 'thr': if (host) this.net.sendExcept(from, m); if (m.by !== this.myId && this.thr && m.k) this.thr.start(m); break; // something thrown
        case 'cash': if (host) this.net.sendExcept(from, m); if (m.by !== this.myId) this.startCash(m); break;
        case 'pulse': if (host) { this.net.sendExcept(from, m); this.applyPulse(m); } if (m.by !== this.myId) this.pulseFx(m.x, m.z, m.r, false); break;
        case 'drop': if (host) this.spawnLoot('weapon', m.x, m.z, { type: m.ty, rar: m.r, state: m.st }); break;
        case 'left': this.removeRemote(from); break;
        // --- both directions ---
        case 'sh': if (host) this.net.sendExcept(from, m); if (m.by !== this.myId) this.remoteShot(m); break;
        case 'rev':
          if (m.id === this.myId) this.revived();
          else if (host && this.md && this.md.names && this.md.names[m.id]) this.md.raise(m.id);
          else if (host) this.net.sendTo(m.id, m);
          break;
        case 'door': if (host && this.net) this.net.sendExcept(from, m); this.openDoor(m.i); break; // someone paid: the door opens for everyone
        case 'sec': if (host && this.net) this.net.sendExcept(from, m); this.breakSecret(m.i); break; // a cracked wall came down
        case 'trn': if (this.town && this.town.onNet) this.town.onNet(m); break; // a train is coming (Tasogare Crossing: the host keeps the timetable)
        case 'egg': if (host && this.net) this.net.sendExcept(from, m); if (this.eggs) this.eggs.onNet(m); break; // a teammate set off the map's secret
        case 'perk': if (host && this.net) this.net.sendExcept(from, m); if (this.perks) this.perks.onNet(m); break; // a teammate bought a drink: the machine plays its tune
        case 'q': if (this.forge) this.forge.onNet(m, from); break; // The Witching Hour: a teammate asks the host for a quest step, or the host says what happened
        // --- host → guests ---
        case 'pl': for (const id in m.a) if (id !== this.myId) this.applyRemoteState(id, m.a[id]); break;
        case 'zn': if (!this.zmap[m.id]) { const z = new Zombie(this, m.ty, new V3(m.x, 0, m.z), this.wave, { id: m.id, puppet: true, sc: m.sc, au: m.au, tl: m.tl, f: m.f, q: m.q }); this.zombies.push(z); this.zmap[m.id] = z; } break;
        case 'zs':
          for (const [id, x, z, f, s, hp] of m.a) {
            const zb = this.zmap[id]; if (!zb || zb.state === 'dead') continue;
            zb.tx = x; zb.tz = z; zb.tf = f; if (hp !== undefined) zb.hpPct = hp;
            const st = STATES[s];
            if (st !== zb.state) { if (zb.state === 'rise') zb.root.position.y = 0; if (zb.state === 'blink') { zb.pos.x = x; zb.pos.z = z; } zb.set(st); }
          }
          this.leftCount = m.left; this.phase = m.ph ? 'break' : 'wave'; this.phaseT = m.pt;
          break;
        case 'zd': if (m.by !== this.myId) { const z = this.zmap[m.id]; if (z && m.a === 3 && z.kind && z.kind.blockFx) z.kind.blockFx(z, vec(m.p), vec(m.d)); else if (z && m.a === 1) this.fx.spark(vec(m.p), vec(m.d).negate()); else if (z && m.a === 2) { this.wardFx(vec(m.p)); this.hitFx(vec(m.p), vec(m.d), m.pt, z); } else if (z) this.hitFx(vec(m.p), vec(m.d), m.pt, z); } break;
        case 'zsv': { const z = this.zmap[m.id]; if (z) z.sever(m.s, vec(m.d), m.at); break; }
        case 'zcr': { const z = this.zmap[m.id]; if (z) z.cripple(m.s, m.at, m.d ? vec(m.d) : undefined); break; }
        case 'zk': { const z = this.zmap[m.id]; if (z) { z.kill(m.h, m.o, vec(m.d), m.v); this.skinKill(z, m.by); if (m.by === this.myId) this.credit(z, m.h, m.o); } break; }
        case 'ln': if (!this.findLoot(m.id)) this.addLoot(m.id, m.k, m.x, m.z, { type: m.ty, rar: m.r, state: m.st, life: m.l }); break;
        case 'lr': { const l = this.findLoot(m.id); if (l) { this.removeLoot(l, !!m.by); if (m.by) this.applyLoot(l, m.by); } break; }
        case 'wave': this.waveStarted(m.n, m.c, m.b, m.mu); break;
        case 'wcl': this.waveCleared(m.n); break;
        case 'hurt': this.hurtPlayer(m.dmg, m.kx || 0, m.kz || 0); break;
        case 'zfx': { const z = this.zmap[m.id]; if (z) { if (m.k === 'appear' && m.x !== undefined) { z.pos.x = z.tx = m.x; z.pos.z = z.tz = m.z; } this.playZfx(z, m.k, m); } break; }
        case 'spit': if (this.horde && !this.isHost) this.horde.launch(m); break; // acid flying (the host already threw it)
        case 'hp': if (this.hap) this.hap.onNet(m, from); break; // something happens (js/happenings.js)
        case 'say': if (host) this.net.sendExcept(from, m); if (this.talk && m.by !== this.myId) this.talk.onNet(m); break; // a teammate says something (js/chatter.js)
        case 'zup': case 'zgone': case 'grab': case 'bury': if (this.nd) this.nd.onNet(m); break; // (js/newdead.js)
        case 'em': if (this.emo) { if (m.k === 'rile') { if (host && this.remotes[from]) this.emo.rile(this.remotes[from].pos); } else if (!host) this.emo.onNet(m); } break; // an emote that does something, or one of the dead copying it
        case 'way': if (this.quest) this.quest.onNet(m, from); break; // the Way Out (js/quest.js)
        case 'mx': if (this.md) this.md.onNet(m, from); break; // the host's clock, the last boss... (js/modes.js)
        case 'over': this.endMatch(); break;
        default: break;
      }
    }
    netTick(dt) {
      if (!this.net) return;
      this.sendT -= dt;
      if (this.sendT <= 0) {
        this.sendT = 1 / 15;
        if (this.isHost) {
          const a = { [this.myId]: this.myState() };
          for (const id in this.remotes) if (this.remotes[id].last) a[id] = this.remotes[id].last;
          const zs = [];
          for (const z of this.zombies) if (z.state !== 'dead') { const e = [z.id, r2(z.pos.x), r2(z.pos.z), r2(z.face), Math.max(0, STATES.indexOf(z.state))]; if (z.boss) e.push(r2(z.hpPct)); zs.push(e); }
          this.net.send({ t: 'pl', a });
          this.net.send({ t: 'zs', a: zs, left: this.aliveCount() + this.toSpawn, ph: this.phase === 'break' ? 1 : 0, pt: Math.ceil(this.phaseT) });
        } else this.net.send(Object.assign({ t: 'ps' }, this.myState()));
      }
      // host: game over when every player is down or dead
      if (this.isHost && !this.over && this.wave > 0) {
        const allOut = this.isOut() && Object.values(this.remotes).every((r) => r.dn || r.dd);
        if (allOut) { this.net.send({ t: 'over' }); this.endMatch(); }
      }
    }

    // ---------------- main update ----------------
    update(dt) {
      if (this.paused && !this.net) return; // solo pauses; co-op keeps running
      const p = this.player, k = this.paused ? {} : this.keys;
      this.clock += dt; if (this.hap) this.hap.pre(); // (the lights as the map left them)
      this.shake = Math.max(0, this.shake - dt * 1.6); this.hurtFx = Math.max(0, this.hurtFx - dt * 1.2);
      this.fury = Math.max(0, this.fury - dt); this.bounty = Math.max(0, this.bounty - dt); this.frozen = Math.max(0, (this.frozen || 0) - dt); this.bottomless = Math.max(0, (this.bottomless || 0) - dt); p.adren = Math.max(0, (p.adren || 0) - dt); this.pulseCd = Math.max(0, this.pulseCd - dt); this.rainCd = Math.max(0, (this.rainCd || 0) - dt); if (this.cash) this.updateCash(dt);
      if (this.hexed('fury') && this.phase === 'wave') this.fury = Math.max(this.fury, 1); // Berserk: Blood Fury all wave
      if (this.hexed('roulette') && this.phase === 'wave' && !this.isOut() && (this.rouletteT -= dt) <= 0) this.roulette();
      p.fireCd = Math.max(0, p.fireCd - dt); p.switchT = Math.max(0, p.switchT - dt * (this.perk('quick') ? 1.8 : 1)); // Quicksilver: quicker swaps
      p.knifeCd = Math.max(0, p.knifeCd - dt); p.knifeT = Math.max(0, p.knifeT - dt); if (p.knA < 9) p.knA += dt; p.swingT = Math.max(0, (p.swingT || 0) - dt);
      p.kick = Math.max(0, p.kick - dt * 2); p.bloom = Math.max(0, p.bloom - dt * (this.firing ? 0.8 : 3));
      p.sprintLock = Math.max(0, (p.sprintLock || 0) - dt);
      if (p.reloadT > 0) {
        p.reloadT -= dt;
        if (p.reloadT <= 0) { const w = this.weapon, d = SS.wdef(w), take = Math.min(d.mag - w.mag, w.reserve); w.mag += take; w.reserve -= take; }
      }
      if (p.down || p.dead) p.deadT += dt;
      if (p.down) {
        p.bleed -= dt;
        if (p.bleed <= 0) { p.down = false; p.dead = true; this.message('YOU BLED OUT', 'Your team fights on without you...', true); }
      }
      if (this.net && p.dead && !this.over && !this.grave) { this.specT += dt; if (this.specT > 2.4) this.pickSpec(0, dt); } // dead in co-op: watch your team
      else { this.specT = 0; if (this.spec) this.stopSpec(); }

      // movement
      let ix = 0, iz = 0;
      let analog = this.md && this.md.slow ? this.md.slow() : 1; // (the jaws have your leg: js/grave.js)
      if (!this.isOut() && !this.stair && !this.held) {
        ix = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0);
        iz = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0);
        if (this.stick && !this.paused && (this.stick.x || this.stick.y)) { // touch stick
          ix = this.stick.x; iz = this.stick.y; analog *= Math.min(1, Math.hypot(ix, iz));
        }
        if (this.md && this.md.flipX) ix = -ix; // (Chaos: left is right)
      }
      SS.damp(this, 'ads', this.adsHeld && !this.isOut() && !p.sprint && !(p.drinkT > 0) && !(p.forgeT > 0) && !SS.WEAPONS[this.weapon.type].melee ? 1 : 0, 22, dt); // no aiming down a blade
      const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
      const mv = new V3(-sy * iz + cy * ix, 0, -cy * iz - sy * ix);
      const ml = mv.length();
      const sprintKey = k.ShiftLeft || k.ShiftRight || (this.stick && this.stick.run && !this.paused);
      if (this._noCrouch && !k.KeyC) this._noCrouch = false; // (after a jump out of a slide: crouch counts again once you let go)
      const crouchHeld = SS.settings().crouch !== 'toggle' && !this.paused && !this._noCrouch && k.KeyC;
      // sliding: crouch while you sprint and you drop into a slide along the way you were running, fast at first, then slowing
      // (you can shoot and aim on the way; Space jumps out of it; keep holding crouch and you stay down when it ends)
      const wantCrouch = !!(crouchHeld || this.crouchOn), crouchPress = wantCrouch && !this._crouchWas; this._crouchWas = wantCrouch;
      p.slideCd = Math.max(0, (p.slideCd || 0) - dt);
      if (crouchPress && p.sprint && ml > 0 && p.jy <= 0 && p.vy <= 0 && !(p.slideT > 0) && p.slideCd <= 0 && !this.isOut() && !this.stair && !this.paused) this.startSlide(mv.x / ml, mv.z / ml);
      if (p.slideT > 0 && (this.isOut() || this.stair)) this.endSlide();
      const sliding = p.slideT > 0;
      p.sprint = !sliding && !crouchHeld && !!sprintKey && iz > 0 && p.stamina > 1 && !p.winded && this.ads < 0.3 && !this.firing && p.sprintLock <= 0 && p.reloadT <= 0 && !(p.drinkT > 0) && !(p.forgeT > 0) && !(this.forge && this.forge.carrying) && !(this.quest && this.quest.carrying); // (no running with the witch-flame)
      // crouching: hold C (Settings: or tap it to toggle; the phone's ⤓ button toggles). Sprinting stands you up.
      if (p.sprint || this.isOut() || this.stair) this.crouchOn = false;
      const crouchT = !this.isOut() && !this.stair && (sliding || (!p.sprint && (this.crouchOn || crouchHeld))) ? 1 : 0;
      SS.damp(p, 'cr', crouchT, sliding ? 26 : 17, dt);
      p.sl = lerp(p.sl || 0, sliding ? 1 : 0, Math.min(1, dt * (sliding ? 14 : 7))); if (p.sl < 0.002) p.sl = 0; // (the body's slide pose)
      if (sliding) this.updateSlide(dt, ix);
      else if (ml > 0) {
        mv.divideScalar(ml);
        const spd = (this.ads > 0.5 ? 2.1 : p.sprint ? 6.0 * (this.perk('jack') ? 1.2 : 1) : 3.7) * (this.charm === 'kotsu' ? 1.1 : 1) * analog * (1 - 0.5 * p.cr) * (SS.WEAPONS[this.weapon.type].slow || 1) * (iz < 0 && Math.abs(ix) < 0.3 ? 0.8 : 1) * (this.screamFx > 0 ? 0.55 : 1) * (p.adren > 0 ? 1.2 : 1) * (this.pact ? this.pact.speed() : 1) * (this.cu ? this.cu.pspd : 1);
        this.slideMove(p.pos, mv.x * spd * dt, mv.z * spd * dt, 0.3);
        const before = Math.floor(p.walkT / Math.PI);
        p.walkT += dt * spd * 2.3;
        if (Math.floor(p.walkT / Math.PI) !== before) SS.Audio.step(p.sprint ? 0.14 : p.cr > 0.5 ? 0.035 : 0.08, this.surfaceAt(p.pos.x, p.pos.z));
      } else p.sprint = false;
      SS.damp(this, 'strafeInput', ix, 13, dt);
      if (p.knock.lengthSq() > 0.01) { // shoved by a boss hit or an explosion
        this.moveCircle(p.pos, p.knock.x * dt, p.knock.z * dt, 0.3);
        p.knock.multiplyScalar(Math.exp(-6 * dt));
      }
      // jumping: Space (or the phone's jump button) gives a short hop; a press just before landing still counts
      this.jumpBuf = Math.max(0, (this.jumpBuf || 0) - dt);
      if (this.jumpBuf > 0 && p.slideT > 0 && p.stamina >= JUMP_COST * (this.perk('jack') ? 0.5 : 1)) { this.endSlide(); this.crouchOn = false; this._noCrouch = true; } // jumping out of a slide: up on your feet, back to the sprint
      if (this.jumpBuf > 0 && this.crouchOn) { this.crouchOn = false; this.jumpBuf = 0; } // jump from a toggled crouch: stand up first
      const jumpCost = JUMP_COST * (this.perk('jack') ? 0.5 : 1); // Jackrabbit Juice: half the breath
      if (this.jumpBuf > 0 && p.jy <= 0 && p.vy <= 0 && !this.isOut() && !this.stair && !this.paused && p.stamina >= jumpCost) {
        this.jumpBuf = 0; p.vy = JUMP_V * (this.hexed('lowgrav') ? 1.35 : 1) * (this.cu && this.cu.grav < 1 ? 1.25 : 1); p.stamina -= jumpCost; p.regenT = Math.min(p.regenT, 4);
        SS.Audio.jump(this.surfaceAt(p.pos.x, p.pos.z));
      }
      if (p.jy > 0 || p.vy > 0) {
        p.vy -= GRAV * (this.hexed('lowgrav') ? 0.3 : 1) * (this.cu ? this.cu.grav : 1) * dt; p.jy += p.vy * dt;
        if (p.jy <= 0) { // touch down: the knees take it, the view dips and springs back
          const v = -p.vy; p.jy = 0; p.vy = 0;
          this.camFx.landV -= Math.min(1.6, v * 0.3);
          SS.Audio.land(Math.min(1, v / 6), this.surfaceAt(p.pos.x, p.pos.z));
        }
      }
      p.dirSign = iz < 0 ? -1 : 1;
      SS.damp(p, 'move', ml > 0 ? 1 : 0, 17, dt);
      if (this.links) { // stairs and ladders: step onto one to go up, down or under the street
        if (this.stair) this.updateStairs(dt);
        else if (!this.isOut() && !this.over) { const i = Math.round(p.pos.z / S) * this.cols + Math.round(p.pos.x / S); if (this.links[i] !== undefined) this.useStairs(i); }
      }
      p.stamina = clamp(p.stamina + (p.sprint && !(p.adren > 0) ? -24 * (this.perk('jack') ? 0.5 : 1) * (this.charm === 'kotsu' ? 0.8 : 1) : 34) * dt, 0, 100); // Jackrabbit: twice the run // refills fast while you are not sprinting
      if (p.stamina <= 1 && !p.winded) { // ran dry: drop straight to walking, no sprinting until the bar is full again
        p.winded = true; p.sprint = false; // the arms and camera ease back into the walking pose
        this.toast('OUT OF BREATH'); SS.Audio.breathe(0.5, 0);
      }
      else if (p.stamina >= 100 && p.winded) { p.winded = false; p.sprintLock = Math.max(p.sprintLock, 0.25); } // a short beat before you can run again
      p.regenT += dt; if (p.adren > 0 && !this.isOut()) p.hp = Math.min(p.maxHp, p.hp + 4 * dt); // adrenaline: healing while it lasts
      if (!this.isOut() && p.regenT > (this.perks ? this.perks.regenDelay() : 5) && p.hp < p.maxHp && !(this.md && this.md.noRegen) && this.mode.id !== 'hardcore' && this.mut !== 'vampire' && !(this.pact && this.pact.noRegen())) p.hp = Math.min(p.maxHp, p.hp + 10 * dt);

      if (SS.Touch.enabled && SS.settings().aimAssist && !this.isOut() && !this.paused && (this.firing || this.adsHeld)) this.assist(dt * 5);
      if (!this.isOut() && this.firing && !this.paused && !this.stair && !this.held) this.fire();
      if (SS.Chainsaw) SS.Chainsaw.tick(this, dt); // the chainsaw's engine, chain and shake

      this.updateDoors();
      // revive a downed teammate by holding E
      this.reviveTarget = null;
      if (this.net && !this.isOut()) {
        for (const id in this.remotes) { const r = this.remotes[id]; if (r.dn && Math.hypot(r.pos.x - p.pos.x, r.pos.z - p.pos.z) < 1.6) { this.reviveTarget = r; break; } }
      }
      if (this.reviveTarget && k.KeyE) {
        this.reviveT += dt;
        if (this.reviveT >= this.reviveTime()) { // (Lazarus Fizz: twice as fast)
          this.reviveT = 0; this.addPoints(100, 'REVIVE'); if (SS.Prog) SS.Prog.revive(this);
          if (this.isHost && this.md && this.md.names && this.md.names[this.reviveTarget.id]) this.md.raise(this.reviveTarget.id);
          else if (this.isHost) this.net.sendTo(this.reviveTarget.id, { t: 'rev', id: this.reviveTarget.id });
          else this.net.send({ t: 'rev', id: this.reviveTarget.id });
        }
      } else this.reviveT = 0;

      // zombies
      if (this.isHost) { this.flowT -= dt; if (this.flowT <= 0) { this.flowT = 0.3; this.computeFlow(); } }
      for (const z of this.zombies) z.update(dt);
      if (this.isHost) this.separate();
      { // the finished dead leave (the list is compacted in place: no new arrays every frame), and at most 14 bodies lie about
        const Z = this.zombies; let w = 0, bodies = 0, oldest = null;
        for (let i = 0; i < Z.length; i++) {
          const z = Z[i], done = z.state === 'dead' && (z.gone ? z.st > 0.1 : z.deadT > 11);
          if (done) { this.scene.remove(z.root); delete this.zmap[z.id]; continue; }
          Z[w++] = z; if (z.state === 'dead' && !z.gone) { bodies++; if (!oldest) oldest = z; }
        }
        Z.length = w;
        if (bodies > 14) oldest.deadT = Math.max(oldest.deadT, 9);
      }

      if (this.isHost && !this.over) this.updateWaves(dt);
      else if (!this.isHost && this.phase === 'break') this.phaseT = Math.max(0, this.phaseT - dt);
      this.updateLoot(dt); if (SS.WorldFx) SS.WorldFx.update(this, dt); if (this.lod) this.lod.update(); if (this.fuse) this.fuse.update(dt); if (SS.Prog) SS.Prog.update(this, dt); if (SS.Chain) SS.Chain.update(this, dt); if (SS.Mastery) SS.Mastery.update(this);
      if (this.box) this.box.update(dt);
      if (this.wallbuys) this.wallbuys.update(dt);
      if (this.eggs) this.eggs.update(dt);
      if (this.perks) this.perks.update(dt);
      if (this.market) this.market.update(dt);
      if (this.forge) this.forge.update(dt);
      if (this.quest) this.quest.update(dt);
      if (this.pact) this.pact.update(dt);
      if (this.horde) this.horde.update(dt);
      if (this.nd) this.nd.update(dt);
      if (this.hap) this.hap.update(dt);
      if (this.life) this.life.update(dt);
      if (this.talk) this.talk.update(dt);
      this.updatePulses(dt);
      if (this.specials) this.specials.update(dt);
      this.updateRemotes(dt);
      if (this.thr) this.thr.update(dt);
      if (this.pets) this.pets.update(dt);
      if (this.emo) this.emo.update(dt);
      this.poseAvatar(p, this.pJ, this.pRoot, this.isOut(), p.down); if (this.emo && !this.isOut()) this.emo.body(p, this.pJ, this.pRoot, null, dt);
      if (this.quest && this.quest.cam) this.quest.camera(dt); else if (this.md && this.md.cam && this.md.cam(dt)) { /* the view from above */ } else if (this.deathCam) this.updateDeathCam(dt); else if (this.spec) this.updateSpecCam(dt); else if (!(this.emo && this.emo.on && this.emo.camera(dt))) this.updateCamera(dt);
      this.updateViewmodel(dt);
      if (this.vm && this.vm.gun) this.vm.gun.userData.adsFade = 1 - (this.ads || 0) * 0.85; // a skin's aura thins out while you aim
      if (this.town) this.town.update(dt);
      if (this.sky) this.sky.update(dt);
      if (this.amb) this.amb.update(dt);
      this.fx.update(dt);
      if (this.skinFx) this.skinFx.update(dt);
      if (this.wonder) this.wonder.update(dt);
      this.updateAtmosphere(dt);
      if (this.md) this.md.update(dt);
      if (this.hap) this.hap.post(); // (and as they are while the power is out)
      this.netTick(dt);
      if (this.over) { // after a death: the body falls, then ~10 s of slideshow; ending the run yourself skips it
        this.endT += dt;
        const wait = this.won ? 3.4 : DEATH_WAIT; // (a win is worth looking at for a moment)
        if (!this.quit && !this.deathCam && !this.grave && this.endT > wait) this.startDeathCam();
        if (this.endT > (this.quit ? 4.5 : this.grave ? 5.5 : wait + DEATH_SHOT * 4 + 0.15) && !this.reported) { this.reported = true; this.opts.onEnd && this.opts.onEnd(this.result); }
      }
      if (this.net) this.updateMarks();
      this.updateHud();
    }
    separate() {
      const zs = this.zombies, tg = this.targets();
      for (let i = 0; i < zs.length; i++) {
        const a = zs[i]; if (a.state === 'dead' || a.state === 'rise' || a.t.ghost) continue;
        for (const t of tg) {
          const dpx = a.pos.x - t.pos.x, dpz = a.pos.z - t.pos.z, dp = Math.hypot(dpx, dpz);
          if (dp < 0.6 && dp > 1e-3) this.moveCircle(a.pos, (dpx / dp) * (0.6 - dp), (dpz / dp) * (0.6 - dp), 0.25);
        }
        for (let j = i + 1; j < zs.length; j++) {
          const b = zs[j]; if (b.state === 'dead' || b.state === 'rise' || b.t.ghost) continue;
          const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, d = Math.hypot(dx, dz);
          if (d < 0.6 && d > 1e-3) {
            const push = (0.6 - d) / 2, ux = (dx / d) * push, uz = (dz / d) * push;
            this.moveCircle(a.pos, ux, uz, 0.25); this.moveCircle(b.pos, -ux, -uz, 0.25);
          }
        }
      }
    }

    // crouched legs, blended in by cr: low on both feet when moving, down on the right knee when still
    // ---------------- sliding ----------------
    startSlide(dx, dz) {
      const p = this.player, C = this.camFx;
      p.slideT = SLIDE_T; p.slideX = dx; p.slideZ = dz; p.slideV = SLIDE_V * (this.perk('jack') ? 1.12 : 1) * (p.adren > 0 ? 1.1 : 1) * (this.screamFx > 0 ? 0.6 : 1);
      p.sprint = false; p.stamina = Math.max(0, p.stamina - SLIDE_COST); p.regenT = Math.min(p.regenT, 4); this._slideStuck = 0; this._slideFx = 0;
      C.fovPunch += 3; C.landV -= 0.45; // the drop: a dip, and the view widens with the speed
      SS.Audio.slide && SS.Audio.slide(this.surfaceAt(p.pos.x, p.pos.z));
    }
    updateSlide(dt, ix) {
      const p = this.player, t = 1 - p.slideT / SLIDE_T; // 0 → 1 through the slide
      if (ix) { const a = -ix * 1.1 * dt, c = Math.cos(a), s = Math.sin(a), x = p.slideX * c - p.slideZ * s; p.slideZ = p.slideX * s + p.slideZ * c; p.slideX = x; } // A/D steer it a little
      const v = p.slideV * (1 - 0.7 * t * t), bx = p.pos.x, bz = p.pos.z; // fast, then the friction wins
      this.slideMove(p.pos, p.slideX * v * dt, p.slideZ * v * dt, 0.3);
      const moved = Math.hypot(p.pos.x - bx, p.pos.z - bz);
      this._slideStuck = moved < v * dt * 0.3 ? (this._slideStuck || 0) + dt : 0; // ran into a wall: it ends there
      this._slideFx = (this._slideFx || 0) - dt;
      if (this._slideFx <= 0 && t < 0.85) { // dust off the ground behind you (more on dirt and snow)
        const surf = this.surfaceAt(p.pos.x, p.pos.z), soft = surf === 'dirt' || surf === 'gravel' || surf === 'snow';
        this._slideFx = soft ? 0.06 : 0.1; const P = this.fx.dirt; // a spray of grit thrown back
        for (let i = 0; i < (soft ? 5 : 2); i++) P.emit(new V3(p.pos.x - p.slideX * 0.3 + rand(-0.15, 0.15), 0.05, p.pos.z - p.slideZ * 0.3 + rand(-0.15, 0.15)), new V3(-p.slideX * rand(0.4, 1.8) + rand(-0.5, 0.5), rand(0.5, 1.6), -p.slideZ * rand(0.4, 1.8) + rand(-0.5, 0.5)), rand(0.35, 0.7), rand(0.015, 0.035));
      }
      p.slideT -= dt; p.move = 1;
      if (p.slideT <= 0 || this._slideStuck > 0.08) this.endSlide();
    }
    endSlide() { const p = this.player; p.slideT = 0; p.slideCd = SLIDE_CD; }
    // the body sliding: on one hip, the lead leg out straight, the other folded under (the lean back is in poseAvatar)
    poseSlide(J, k) {
      if (k <= 0.001) return;
      J.thL.rotation.x = lerp(J.thL.rotation.x, -1.35, k); J.knL.rotation.x = lerp(J.knL.rotation.x, 0.18, k);
      J.thR.rotation.x = lerp(J.thR.rotation.x, -0.15, k); J.knR.rotation.x = lerp(J.knR.rotation.x, 2.15, k);
      if (J.ftL) { J.ftL.rotation.x = lerp(J.ftL.rotation.x, 0.55, k); J.ftR.rotation.x = lerp(J.ftR.rotation.x, 0.35, k); }
      J.hips.position.y = lerp(J.hips.position.y, 0.34, k); J.hips.rotation.z = lerp(J.hips.rotation.z || 0, 0.12, k);
    }
    poseCrouch(J, cr, s, c, m, dir) {
      if (!J.ftL) return;
      if (cr <= 0.001) { J.ftL.rotation.x = 0; J.ftR.rotation.x = 0; return; }
      const st = s * 0.3 * m * dir, k = 1 - m; // the stride; k: how still
      const aL = lerp(1.0 - st, 1.3, k), bL = lerp(1.8 + Math.max(0, c) * 0.35 * m, 1.95, k);
      const aR = lerp(1.0 + st, 0.2, k), bR = lerp(1.8 + Math.max(0, -c) * 0.35 * m, 1.9, k);
      J.thL.rotation.x = lerp(J.thL.rotation.x, -aL, cr); J.knL.rotation.x = lerp(J.knL.rotation.x, bL, cr);
      J.thR.rotation.x = lerp(J.thR.rotation.x, -aR, cr); J.knR.rotation.x = lerp(J.knR.rotation.x, bR, cr);
      J.ftL.rotation.x = (aL - bL) * cr; J.ftR.rotation.x = (aR - bR + 1.0 * k) * cr; // feet flat (the kneeling one up on its toes)
      J.hips.position.y = lerp(J.hips.position.y, lerp(0.62, 0.55, k), cr);
    }
    // Pose any player body (you or a teammate) from its movement/aim state
    poseAvatar(p, J, r, out, down) {
      const dt = clamp(this.clock - (p._pc === undefined ? this.clock : p._pc), 0, 0.05); p._pc = this.clock; if (SS.Blend) SS.Blend.pre(J);
      // which way the feet go: forwards, backwards or across. The hips turn into it and the chest stays on the target
      if (dt > 0) {
        const vx = (p.pos.x - (p._ox === undefined ? p.pos.x : p._ox)) / dt, vz = (p.pos.z - (p._oz === undefined ? p.pos.z : p._oz)) / dt, sp = Math.hypot(vx, vz), S = Math.sin(p.yaw), C = Math.cos(p.yaw);
        if (sp > 0.5 && sp < 14) { const f = (-vx * S - vz * C) / sp, sd = (vx * C - vz * S) / sp; p._ds = f < (p._ds < 0 ? -0.15 : -0.45) ? -1 : 1; p._ha = -clamp(Math.atan2(sd * p._ds, Math.max(0.12, Math.abs(f))), -0.78, 0.78); } else if (sp <= 0.5) p._ha = 0;
        if (p.dirK === undefined) p.dirK = 1; SS.damp(p, 'dirK', p._ds || 1, 15, dt); SS.damp(p, 'hipA', p._ha || 0, 13, dt); p._ox = p.pos.x; p._oz = p.pos.z;
      }
      this.poseAvatar0(p, J, r, out, down);
      if (!out) { const a = (p.hipA || 0) * p.move * (1 - (p.sl || 0)); J.hips.rotation.y += a; J.spine.rotation.y -= a * 0.92; if (!(p.sl > 0)) J.hips.rotation.z += Math.sin(this.clock * 0.8) * 0.014 * (1 - p.move); }
      if (SS.Blend) {
        const held = this.tpGun(J), w = held ? held.id : 0;
        SS.Blend.post(J, r, out ? (down ? 'down' : 'out') : SS.Stab.on(p) ? 'knife' : p.drinkT > 0 ? 'drink' : p.sprint ? 'run' : p.switchT > 0 ? 'swap' : p.reloadT > 0 ? 'load' : 'hold', w, p.knifeT > 0 ? 0.07 : out ? 0.3 : 0.24, dt);
      }
    }
    poseAvatar0(p, J, r, out, down) {
      r.position.set(p.pos.x, 0, p.pos.z);
      if (out) {
        if (J.knife) J.knife.visible = false;
        const k = Math.min(1, p.deadT / 0.8);
        if (J.ftL) { J.ftL.rotation.x = 0; J.ftR.rotation.x = 0; J.hips.position.y = 0.95; } // (out of a crouch)
        r.rotation.x = -1.5 * k * k; r.position.y = 0.12 * k; J.handR.rotation.set(0, 0, 0); J.handL.rotation.set(0, 0, 0);
        if (down) { J.shR.rotation.set(-2.6 + Math.sin(this.clock * 2) * 0.3, 0, -0.3); J.shL.rotation.set(-0.3, 0, 1.0 * k); }
        else { J.shR.rotation.set(-0.3, 0, -1.2 * k); J.shL.rotation.set(-0.3, 0, 1.2 * k); }
        return;
      }
      r.rotation.y = p.yaw + Math.PI; r.rotation.x = 0;
      const s = Math.sin(p.walkT), c = Math.cos(p.walkT), m = p.move, dir = p.dirK === undefined ? 1 : p.dirK;
      const stride = (p.sprint ? 0.85 : 0.5) * m * dir;
      J.thL.rotation.x = -s * stride; J.thR.rotation.x = s * stride;
      J.knL.rotation.x = Math.max(0, c) * (p.sprint ? 1.3 : 0.7) * m + 0.05;
      J.knR.rotation.x = Math.max(0, -c) * (p.sprint ? 1.3 : 0.7) * m + 0.05;
      const air = Math.min(1, (p.jy || 0) * 5); // in the air: off the ground, knees pulled up
      if (air > 0) { r.position.y = p.jy; J.thL.rotation.x = lerp(J.thL.rotation.x, -0.55, air); J.thR.rotation.x = lerp(J.thR.rotation.x, -0.3, air); J.knL.rotation.x = lerp(J.knL.rotation.x, 1.0, air); J.knR.rotation.x = lerp(J.knR.rotation.x, 0.7, air); }
      J.hips.position.y = 0.95 - 0.02 * m + c * c * (p.sprint ? 0.05 : 0.025) * m;
      J.hips.rotation.y = s * 0.08 * m;
      this.poseCrouch(J, (p.cr || 0) * (1 - air), s, c, m, dir);
      if (J.hips.rotation.z) J.hips.rotation.z = 0; this.poseSlide(J, (p.sl || 0) * (1 - air)); // sliding
      const aim = p.pitch, breathe = Math.sin(this.clock * 1.6) * 0.015;
      J.head.rotation.set(-aim * 0.5 - 0.2 * (p.cr || 0) * (1 - (p.sl || 0)) + 0.42 * (p.sl || 0), 0, 0); // (sliding: the head stays level while the body leans back)
      J.handR.rotation.set(0, 0, 0); J.handL.rotation.set(0, 0, 0);
      const held = this.tpGun(J), mel = !!(held && held.userData.melee), shortGun = held && !mel && !this.tpInfo(held).long;
      this.handPose(J, -1, mel ? 'fist' : 'grip');
      if (SS.Stab.tp(this, p, J)) return; // the knife (js/knife.js)
      J.spine.rotation.set(0.05 + breathe - p.kick * 0.4 + 0.2 * (p.cr || 0) * (1 - (p.sl || 0)) - 0.5 * (p.sl || 0), 0, 0); // (crouched: leaning in; sliding: leaning back)
      const dkT = p === this.player ? (this.perks && this.perks.drink ? this.perks.drink.t : -1) : (p.dk > 0 && p.drinkT !== undefined ? p.drinkT : -1);
      if (dkT >= 0 && SS.Perks) { SS.Perks.pose(J, dkT); return; } // drinking a perk: the bottle to the mouth, the head back
      const wType =p.weapons ? (p.weapons[p.cur] && p.weapons[p.cur].type) : p.wType, wDef = SS.WEAPONS[wType];
      const holding = !p.sprint && !(p.reloadT > 0) && !(p.switchT > 0) && held;
      this.handPose(J, 1, holding ? (mel ? 'fist' : shortGun ? 'cup' : 'support') : 'relax');
      if (wDef && wDef.melee && !p.sprint && !(p.switchT > 0)) { this.poseMelee(p, J, wType); return; }
      if (p.sprint) {
        J.spine.rotation.x = 0.25 + c * c * 0.03; J.spine.rotation.y = -s * 0.13; J.head.rotation.y = s * 0.09; // the shoulders work against the hips
        J.shR.rotation.set(-0.75 + s * 0.16, 0, 0.3); J.elR.rotation.x = -0.9 - s * 0.08;
        J.shL.rotation.set(-0.7 + s * 0.16, 0, -0.55); J.elL.rotation.x = -1.0 - s * 0.08;
      } else if (p.reloadT > 0 || p.switchT > 0) {
        const t = p.reloadT > 0 ? 1 - p.reloadT / p.reloadMax : 1 - p.switchT / 0.45;
        J.shR.rotation.set(-1.0, 0, 0.35); J.elR.rotation.x = -0.6; J.handR.rotation.z = Math.sin(t * Math.PI) * 0.6;
        J.shL.rotation.set(-0.9 + Math.sin(t * Math.PI * 2) * 0.3, 0, -0.75); J.elL.rotation.x = -1.1;
      } else if (held) this.tpHold(p, J, held, aim);
      else {
        J.shR.rotation.set(-Math.PI / 2 - aim * 0.95 - p.kick, 0, 0.12); J.elR.rotation.x = -0.05;
        J.shL.rotation.set(-Math.PI / 2 - aim * 0.95 + 0.1 - p.kick, 0, -0.62); J.elL.rotation.x = -0.55;
      }
    }
    // ---------------- third person: the weapon held in both hands ----------------
    // The weapon is placed first (where it is held, which way it points), then both arms reach for it.
    tpGun(J) { for (const c of J.handR.children) if (c.userData.grip || c.userData.melee) return c; return null; }
    handPose(J, side, pose) { // close a hand round what it holds (the same cached shapes as first person, the low-detail ones)
      const hd = side < 0 ? J.handR : J.handL;
      if (hd.userData.hm === undefined) hd.userData.hm = hd.children.find((c) => c.isMesh && c.userData.hand) || null;
      const hm = hd.userData.hm; if (!hm || hm.userData.hand.pose === pose || !SS.Hands) return;
      hm.geometry = SS.Hands.hand(side, pose, hm.userData.hand.o); hm.userData.hand.pose = pose;
    }
    warmHands(all) { // every way these hands can close, made while the loading screen is up (all: whoever may join you, too)
      if (!SS.Hands || !this.pJ) return; const m = this.pJ.handR.children.find((c) => c.isMesh && c.userData.hand), o = m && m.userData.hand.o; if (o) SS.Hands.warm(o);
      if (all) for (const fem of [false, true]) for (const glove of [false, true]) SS.Hands.warm({ lo: true, fem, glove });
    }
    tpInfo(g) { // how the hands hold a weapon, in its own space, worked out once (the right hand: as seated; the left: as first person holds it)
      const u = g.userData; if (u.tp) return u.tp;
      const t = { seatQi: g.quaternion.clone().invert(), seatP: g.position.clone(), s: g.scale.x, long: false };
      if (u.melee) { // the left fist on the handle at its own place, gripping it the same way as the right (mirrored)
        const [zR, zL] = u.hands || [0, 0.2]; t.zR = zR * t.s;
        t.supQ = SS.meleeFist(-1);
        t.supP = new V3(0, 0, zL * t.s).sub(new V3(-0.026, -0.08, 0).applyQuaternion(t.supQ));
        return (u.tp = t);
      }
      g.updateWorldMatrix(true, true); // (its parents too: everything below is worked out in the gun's own space)
      const inv = g.matrixWorld.clone().invert(), box = new THREE.Box3(), parts = [], tm = new THREE.Matrix4();
      g.traverse((o) => { if (!o.isMesh) return; parts.push(o); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(tm.multiplyMatrices(inv, o.matrixWorld))); });
      const muz = u.muzzle ? new V3().setFromMatrixPosition(u.muzzle.matrixWorld).applyMatrix4(inv) : new V3(0, 0.05, box.max.z), grip = u.grip || new V3(0, -0.03, -0.012);
      t.long = !(u.type === 'pistol' || u.type === 'revolver') && box.max.z - box.min.z > 0.42;
      t.grip = grip.clone();
      if (t.long) {
        t.butt = new V3(0, Math.min(muz.y, 0.08) - 0.03, box.min.z + 0.02);
        const f = u.fore ? u.fore.clone() : new V3(0, grip.y + 0.04, grip.z + 0.22);
        // under the handguard (as in first person): the palm against its underside, the fingers up its far side
        const rc = new THREE.Raycaster(), cast = (o, d) => { rc.set(o.clone().applyMatrix4(g.matrixWorld), d.clone().transformDirection(g.matrixWorld)); rc.far = 1; const h = rc.intersectObjects(parts, false)[0]; return h ? h.point.applyMatrix4(inv) : null; };
        const up = cast(new V3(0, f.y - 0.25, f.z), new V3(0, 1, 0)), bottom = up && Math.abs(up.y - f.y) < 0.06 ? up.y : f.y;
        const side = cast(new V3(-0.3, bottom + 0.016, f.z), new V3(1, 0, 0)), far = side && side.x < -0.006 && side.x > -0.07 ? side.x : -0.024;
        // (the hand turned in toward the gun, so the palm cups it and the wrist hangs lower than the knuckles)
        t.supQ = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), 0.15).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), 0.42)).multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, -1, 0), new V3(1, 0, 0), new V3(0, 0, 1))));
        t.supP = new V3(far + 0.004, bottom - 0.009, f.z).sub(new V3(-0.0165, -0.09, 0).applyQuaternion(t.supQ)); t.foreMin = Math.min(f.z, grip.z + 0.14); // (short arms slide back along the handguard)
      } else { // the other hand wraps round the shooting hand from the left
        t.supQ = t.seatQi.clone();
        t.supP = new V3(0.006, -0.058, grip.z + 0.004).sub(new V3(-0.036, -0.08, 0).applyQuaternion(t.supQ));
      }
      return (u.tp = t);
    }
    // the weapon at O turned qg (the chest's space when local, else the body's), then both arms reach for it
    tpReach(J, t, O, qg, poleR, poleL, local) {
      const V = TPV;
      if (!local) { V.qc.copy(J.hips.quaternion).multiply(J.spine.quaternion).multiply(J.chest.quaternion).invert(); O.applyQuaternion(V.qc); qg.premultiply(V.qc); } // the body's frame → the chest's
      V.qh.copy(qg).multiply(t.seatQi); V.W.copy(t.seatP).applyQuaternion(V.qh).negate().add(O); // the right wrist: where it must be for the weapon to sit there
      armIK(J.shR, J.elR, J.handR, V.W, poleR, V.qh);
      V.qh.copy(qg).multiply(t.supQ); V.W.copy(t.supP).applyQuaternion(qg).add(O);
      if (t.long) { // the left hand as far up the handguard as the arm reaches
        V.Z.set(0, 0, 1).applyQuaternion(qg);
        for (let i = 0; i < 12 && V.W.distanceTo(TP.shL) > TP.reach && t.supP.z - 0.02 * (i + 1) >= t.foreMin - 1e-6; i++) V.W.addScaledVector(V.Z, -0.02);
      }
      armIK(J.shL, J.elL, J.handL, V.W, poleL, V.qh);
    }
    tpHold(p, J, g, aim) { // a gun: a long gun in the shoulder, the body turned a little side-on; a handgun held out in both hands
      const t = this.tpInfo(g), V = TPV, pitch = aim * 0.95 + (p.kick || 0) * 0.6;
      V.qg.setFromAxisAngle(XAX, -pitch);
      if (t.long) {
        J.spine.rotation.y = -0.42; J.head.rotation.set(-aim * 0.5 + 0.2, 0.38, 0.12, 'YXZ'); // side-on, the cheek down to the stock
        V.qc.copy(J.chest.quaternion).premultiply(J.spine.quaternion).premultiply(J.hips.quaternion); // the chest → the body
        V.P.copy(TP.pocket).applyQuaternion(V.qc); // the shoulder pocket, turned with the body
        V.O.copy(t.butt).applyQuaternion(V.qg).negate().add(V.P);
      } else { V.G.copy(TP.pistol).sub(TP.pivot).applyAxisAngle(XAX, -pitch).add(TP.pivot); V.O.copy(t.grip).applyQuaternion(V.qg).negate().add(V.G); }
      this.tpReach(J, t, V.O, V.qg, t.long ? POLE.rifleR : POLE.pistolR, t.long ? POLE.rifleL : POLE.pistolL);
    }

    // Realistic camera for both views: head bob, strafe/turn lean, breathing, recoil kick, fov punch,
    // smoothed third-person follow, first-person eye camera.
    updateCamera(dt = 1 / 60) {
      const p = this.player, cam = this.camera, out = this.isOut(), set = SS.settings(), C = this.camFx, fp = this.fp;
      const ease = (r) => 1 - Math.exp(-r * dt);
      SS.damp(C, 'sprint', p.sprint ? 1 : 0, p.sprint ? 11 : 9, dt); // smooth in and out of the sprint pose
      SS.damp(C, 'slide', p.slideT > 0 ? 1 : 0, p.slideT > 0 ? 17 : 10, dt); // sliding: the view tilts and widens
      const ampT = set.bob && !out ? p.move * (p.sprint ? 1.7 : this.ads > 0.5 ? 0.35 : 1) * (1 - 0.35 * p.cr) : 0;
      C.amp = lerp(C.amp, ampT, ease(6));
      const ph = p.walkT;
      const cph = Math.cos(ph), bobY = (0.5 - Math.sqrt(cph * cph + 0.05)) * 0.05 * C.amp;    // dip on every footstep
      const bobX = Math.sin(ph) * 0.028 * C.amp;                     // sway between feet
      const turn = clamp(-(p.yaw - C.lastYaw) / Math.max(dt, 1e-3) * 0.01, -0.045, 0.045); C.lastYaw = p.yaw;
      const rollT = set.bob && !out ? -(this.strafeInput || 0) * 0.022 + turn * (fp ? 1 : 0.4) + Math.sin(ph) * 0.007 * C.amp : 0;
      C.roll = lerp(C.roll, rollT, ease(7));
      C.kickP *= Math.exp(-10 * dt); C.kickY *= Math.exp(-10 * dt); C.kickR *= Math.exp(-8 * dt); C.fovPunch *= Math.exp(-9 * dt);
      this.screamFx = Math.max(0, this.screamFx - dt);
      const breathe = set.bob ? Math.sin(this.clock * 1.3) * 0.0022 + Math.sin(this.clock * 0.71) * 0.0014 : 0;
      const wobble = this.screamFx > 0 ? Math.sin(this.clock * 8) * 0.05 * Math.min(1, this.screamFx) : 0;
      C.landV += (-C.landY * 170 - C.landV * 17) * dt; C.landY = clamp(C.landY + C.landV * dt, -0.16, 0.05); // the landing dip springs back
      let pitch = p.pitch, height = 1.62 - 0.55 * p.cr - 0.18 * (p.sl || 0) + (p.jy || 0) + (set.bob ? C.landY : C.landY * 0.4);
      if (out) { pitch = lerp(-0.3, -1.0, Math.min(1, p.deadT / 2)); height = lerp(1.62, 0.6, Math.min(1, p.deadT / 1.5)); }
      if (this.stair) { const s = this.stair, d = s.up ? 1 : -1; height += s.t < STAIR_OUT ? d * (s.t / STAIR_OUT) * 0.8 : -d * Math.max(0, 1 - (s.t - STAIR_OUT) / STAIR_IN) * 0.5; } // climbing or going down
      const yaw = p.yaw;
      const dir = new V3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      const right = new V3(Math.cos(yaw), 0, -Math.sin(yaw));
      let head, dist = 0;
      if (fp) {
        // eyes: slightly forward of the head centre so you never see inside your own skull
        head = new V3(p.pos.x, height, p.pos.z);
        cam.position.copy(head).addScaledVector(new V3(-Math.sin(yaw), 0, -Math.cos(yaw)), 0.08).addScaledVector(right, bobX);
        cam.position.y += bobY;
        this.pRoot.visible = false;
      } else {
        // third person: the camera trails the body a little (spring), rotation stays instant for aiming
        C.follow.lerp(p.pos, ease(out ? 3 : 13));
        head = new V3(C.follow.x, height, C.follow.z);
        const want = lerp(out ? 3.2 : 2.3, 1.1, this.ads) - C.sprint * 0.25;
        const side = lerp(0.58, 0.48, this.ads), wide = head.clone().addScaledVector(right, side), shut = this.camBlocked(wide.x, wide.z);
        C.side = shut ? lerp(C.side === undefined ? 1 : C.side, 0, ease(24)) : lerp(C.side === undefined ? 1 : C.side, 1, ease(6)); // a wall at the shoulder: slip behind the head, and out again once there is room
        let pivot = head.clone().addScaledVector(right, side * C.side); pivot.y += (0.08 - C.sprint * 0.05) * C.side;
        if (this.camBlocked(pivot.x, pivot.z)) { pivot = head.clone(); C.side = 0; }
        dist = want;
        for (let d = 0.2; d <= want; d += 0.08) {
          const q = pivot.clone().addScaledVector(dir, -d);
          if (this.camBlocked(q.x, q.z) || q.y < 0.15 || (this.isRoofed(q.x, q.z) && q.y > WALL_H - 0.12)) { dist = Math.max(0.15, d - 0.25); break; }
        }
        C.dist = C.dist === undefined || dist < C.dist ? dist : lerp(C.dist, dist, ease(7)); dist = C.dist; // in at once when something is in the way, back out gently
        cam.position.copy(pivot).addScaledVector(dir, -dist).addScaledVector(right, bobX * 0.4);
        cam.position.y += bobY * 0.5;
        this.pRoot.visible = dist > 0.45;
      }
      const shake = set.shake ? this.shake : 0;
      if (shake > 0) { cam.position.x += rand(-1, 1) * shake * 0.06; cam.position.y += rand(-1, 1) * shake * 0.06; }
      cam.rotation.set(pitch + C.kickP + breathe, yaw + C.kickY, C.roll + C.kickR + wobble + C.slide * (set.bob ? 0.065 : 0.03) + (shake > 0 ? rand(-1, 1) * shake * 0.015 : 0));
      const wd = SS.WEAPONS[this.weapon.type], scope = this.vm && this.vm.gun && this.vm.gun.userData.scope;
      const zoom = fp ? (scope ? wd.zoom || 0.42 : this.vm && this.vm.adsDist < 0.25 ? 0.55 : 0.72) : 0.68; // optics zoom more, scopes most (first person only: third person aims like any gun)
      cam.fov = lerp(set.fov, set.fov * zoom, this.ads) + C.sprint * 6 + C.slide * 7 * (1 - this.ads) + C.fovPunch;
      cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      const vf = set.vmFov || 54; this.vmCam.fov = lerp(vf, vf * (fp ? 0.85 : 1), this.ads); this.vmCam.updateProjectionMatrix(); // the weapon's own lens (Settings: weapon field of view)
      // flashlight: from the chest in third person, from the gun in first person
      const light = fp ? cam.position.clone().addScaledVector(right, 0.12).add(new V3(0, -0.12, 0)) : head.clone().addScaledVector(right, 0.25).add(new V3(0, -0.15, 0)).addScaledVector(dir, 0.3);
      this.flashlight.position.copy(light);
      this.flashTarget.position.copy(cam.position).addScaledVector(dir, 14);
      this.fill.position.copy(cam.position).y += 0.3;
      SS.Audio.setListener(cam); // 3D sound follows the camera
      if (!this.indoor) SS.Audio.setSpace(this.isRoofed(cam.position.x, cam.position.z)); // the room you hear: a closed room or the open street
    }

    // ---------------- death slideshow: ~10 s of slow, sad shots around the map ----------------
    startDeathCam() {
      const p = this.player, corpse = new V3(p.pos.x, 0.35, p.pos.z), shots = [];
      if (this.won) { shots.push({ kind: 'orbit', c: new V3(p.pos.x, 1.2, p.pos.z), a0: p.yaw + Math.PI + rand(-0.5, 0.2), r: 3.1, h: 1.75 }); this.flashlight.intensity = 1.5; corpse.y = 0.9; } // you, still standing
      else shots.push({ kind: 'orbit', c: corpse, a0: rand(0, Math.PI * 2), r: 2.4, h: 2.3 }); // your body first
      for (let n = 0; n < 3; n++) { const s = this.pickShot(shots); if (s) shots.push(s); }
      while (shots.length < 4) shots.push({ kind: 'orbit', c: corpse, a0: rand(0, Math.PI * 2), r: 4.2, h: 3.1 });
      this.deathCam = { shots, i: -1, t: 0, dur: DEATH_SHOT };
      this.pRoot.visible = true; this.firing = false;
      document.body.classList.add('deathcam');
      $('dfTitle').textContent = this.won ? this.won[0] : this.net ? 'EVERYONE IS DEAD' : 'YOU DIED';
      $('dfSub').textContent = `${this.map.name}  ·  ${this.where()}  ·  ${this.kills} kills`;
      $('dfFade').style.opacity = 1; $('deathFx').classList.remove('hidden');
    }
    pickShot(prev) { // a random spot with a view: a zombie in sight if there is one, otherwise the longest open line
      const alive = this.zombies.filter((z) => z.state !== 'dead' && z.state !== 'rise');
      for (let k = 0; k < 50 && this.floors.length; k++) {
        const f = this.floors[Math.floor(Math.random() * this.floors.length)];
        const x = f.c * S + rand(-0.4, 0.4), z = f.r * S + rand(-0.4, 0.4);
        if (this.blocked(x, z) || this.camBlocked(x, z)) continue;
        if (prev.some((s) => Math.hypot((s.p || s.c).x - x, (s.p || s.c).z - z) < 6)) continue;
        const pos = new V3(x, this.isRoofed(x, z) ? rand(1.5, 2.2) : rand(1.7, 3.2), z);
        let look = null, zb = null;
        for (const q of alive) {
          const L = Math.hypot(q.pos.x - x, q.pos.z - z); if (L < 3 || L > 15) continue;
          const tg = new V3(q.pos.x, 1.1 * (q.scale || 1), q.pos.z), dir = tg.clone().sub(pos).normalize();
          if (this.rayWall(pos, dir, L).dist >= L - 0.5) { look = tg; zb = q; break; }
        }
        if (!look) {
          let best = 0;
          for (let a = 0; a < 8; a++) {
            const ang = rand(0, Math.PI * 2), dir = new V3(Math.sin(ang), -0.1, Math.cos(ang)).normalize(), r = this.rayWall(pos, dir, 18);
            if (r.dist > best) { best = r.dist; look = pos.clone().addScaledVector(dir, r.dist * 0.7); }
          }
          if (best < 5) continue; // too cramped to be a nice shot
        }
        const side = new V3(look.z - z, 0, -(look.x - x)).normalize().multiplyScalar((Math.random() < 0.5 ? -1 : 1) * rand(0.16, 0.3));
        const end = pos.clone().addScaledVector(side, DEATH_SHOT);
        if (this.camBlocked(end.x, end.z)) side.multiplyScalar(-1);
        if (this.camBlocked(pos.x + side.x * DEATH_SHOT, pos.z + side.z * DEATH_SHOT)) side.set(0, 0, 0);
        return { kind: 'drift', p: pos, look, zb, v: side, vy: rand(-0.06, 0.05) };
      }
      return null;
    }
    updateDeathCam(dt) {
      const D = this.deathCam, cam = this.camera, set = SS.settings(); D.t += dt;
      const i = Math.min(D.shots.length - 1, Math.floor(D.t / D.dur)), e = D.t - i * D.dur, k = Math.min(1, e / D.dur);
      if (i !== D.i) { D.i = i; this.onViewChange && this.onViewChange(); } // a hard cut: no motion blur across it
      const s = D.shots[i]; let pos, look;
      if (s.kind === 'orbit') {
        const a = s.a0 + k * 0.6;
        pos = new V3(s.c.x + Math.sin(a) * s.r, s.h - k * 0.4, s.c.z + Math.cos(a) * s.r);
        for (let j = 0; j < 10 && this.camBlocked(pos.x, pos.z); j++) { pos.x = lerp(pos.x, s.c.x, 0.25); pos.z = lerp(pos.z, s.c.z, 0.25); }
        if (this.isRoofed(pos.x, pos.z)) pos.y = Math.min(pos.y, WALL_H - 0.35);
        look = s.c;
      } else {
        pos = s.p.clone().addScaledVector(s.v, e); pos.y += s.vy * e;
        if (s.zb && s.zb.state !== 'dead') s.look.lerp(new V3(s.zb.pos.x, 1.1 * (s.zb.scale || 1), s.zb.pos.z), 1 - Math.exp(-2.5 * dt));
        look = s.look;
      }
      cam.position.copy(pos); cam.lookAt(look);
      cam.fov = set.fov * lerp(0.9, 0.78, k); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      // black dips between the shots (and a slow fade to black at the very end)
      const dip = Math.max(i === 0 ? 1 - e / 0.8 : 1 - e / 0.45, (e - (D.dur - 0.45)) / 0.45, 0);
      if (Math.abs(dip - (D.dip || 0)) > 0.004) { D.dip = dip; $('dfFade').style.opacity = Math.min(1, dip).toFixed(3); }
      this.flashlight.position.copy(pos); this.flashTarget.position.copy(look); this.fill.position.copy(pos);
      SS.Audio.setListener(cam);
    }

    updateAtmosphere(dt) {
      if (SS.lampCut && (this.lcT = (this.lcT || 0) - dt) <= 0) { // a machine that cannot keep up: only the nearest lamps shine (js/main.js autoRes)
        this.lcT = 0.5; const c = this.camera.position; for (const L of this.lamps) L.cd = (L.l.position.x - c.x) ** 2 + (L.l.position.z - c.z) ** 2; [...this.lamps].sort((a, b) => a.cd - b.cd).forEach((L, i) => { L.cut = i >= SS.lampCut; });
      }
      for (const L of this.lamps) {
        L.ph += dt; if (L.cut) { L.l.intensity = L.l.intensity > 0.02 ? L.l.intensity * Math.exp(-dt * 4) : 0; continue; }
        if (L.fire) { L.l.intensity = L.base * (0.82 + Math.sin(L.ph * 9) * 0.1 + Math.sin(L.ph * 23) * 0.06 + Math.random() * 0.08); continue; }
        if (L.pulse) { const k = Math.max(0, Math.sin(L.ph * 2.6)); L.l.intensity = L.base * (0.08 + 0.92 * k * k) * (Math.random() < 0.02 ? 0.2 : 1); L.bulb.visible = k > 0.15; continue; } // a slow red alarm pulse
        if (L.off > 0) L.off -= dt; else if (Math.random() < dt * 0.25) L.off = rand(0.05, 0.6);
        const f = L.off > 0 ? 0.03 : 0.75 + 0.25 * Math.sin(L.ph * 17) * Math.sin(L.ph * 5.3);
        L.l.intensity = L.base * f * ((this.town && this.town.lampMul) || 1); L.bulb.visible = f > 0.2; // (lampMul: brighter after dark)
      }
      this.hemi.intensity = this.map.theme.ambient * (this.fury > 0 ? 1.6 : 1) * ((this.town && this.town.amb) || 1) * ((this.town && this.town.dayAmb) || 1) * (1 + ((this.sky && this.sky.lit) || 0)); // a map can darken itself (Nattmark, under the street); lightning lights up the manor
      if (this.fury > 0) this.hemi.color.setHex(0xaa2020); else if (this.town && this.town.hemiCol) this.hemi.color.copy(this.town.hemiCol); else this.hemi.color.setHex(this.map.theme.sky);
      this.screamT -= dt;
      if (this.screamT <= 0) { this.screamT = rand(25, 55); SS.Audio.scream(); }
      const p = this.player;
      if (!this.isOut() && p.hp < p.maxHp * 0.35) {
        this.heartT -= dt;
        if (this.heartT <= 0) { SS.Audio.heartbeat(0.45); this.heartT = 0.75; }
      }
    }

    // ---------------- end of match ----------------
    die() {
      const p = this.player;
      p.dead = true; p.deadT = 0; this.firing = false; this.adsHeld = false;
      SS.Audio.death(this.isGirl());
      this.endMatch();
    }
    endMatch() {
      if (this.over) return;
      if (this.md && this.md.end && this.md.end()) return; // (nobody left: for one of them that is a win)
      this.over = true; this.firing = false;
      const E = this.md && this.md.endText ? this.md.endText() : null;
      this.lostAs = E; this.message(E ? E[0] : this.net ? 'EVERYONE IS DEAD' : 'YOU DIED', E ? E[1] : `You made it to ${this.where()}.`, true);
      this.finish();
    }
    where() { return this.md && this.md.where ? this.md.where() : `wave ${this.wave}`; }
    winMatch(big, sub) { // some nights end (Till Dawn, Boss Parade)
      if (this.over) return;
      this.won = [big, sub]; this.over = true; this.held = true; this.firing = false; this.adsHeld = false; this.player.sprint = false; this.keys = {};
      document.body.classList.add('won'); this.message(big, sub, true); SS.Audio.victory && SS.Audio.victory();
      if (SS.Prog && SS.Prog.win) SS.Prog.win(this); if (this.talk) this.talk.ev('win');
      this.finish();
    }
    forfeit() {
      if (this.over) return;
      if (this.net && !this.isHost) { // leave; the team keeps going
        this.player.dead = true; this.player.down = false;
        this.net.send(Object.assign({ t: 'ps' }, this.myState()));
      }
      if (this.net && this.isHost) this.net.send({ t: 'over' });
      this.quit = true; this.endMatch(); this.endT = 3.5;
    }
    finish() {
      const sv = this.sv, prevBest = sv.bestWave, ranked = !this.mode.unranked; // (a custom game leaves nothing in the save)
      const coins = !ranked ? 0 : Math.round((this.kills * 3 + this.headshots * 2 + Math.max(0, this.wave - 1) * 25 + Math.max(0, this.points - (this.pact ? this.pact.bonus : 0)) / 100) * this.mode.coins * (this.tonight() ? 1.5 : 1)) + (this.won ? 500 : 0); // (combo points do not count)
      const pay = !ranked && this.md && this.md.pay ? this.md.pay() : 0; if (pay) sv.coins += pay; if (this.md && this.md.pay) SS.Save.save(); // (Be the Dead pays for the night and nothing else)
      const newBest = ranked && this.wave > (sv.best[this.map.id] || 0);
      if (ranked) { sv.coins += coins; sv.kills += this.kills; sv.matches++;
      sv.bestWave = Math.max(sv.bestWave, this.wave);
      sv.best[this.map.id] = Math.max(sv.best[this.map.id] || 0, this.wave);
      const B = sv.mbest || (sv.mbest = {}), b = B[this.mode.id] || (B[this.mode.id] = { n: 0, w: 0 }); if (this.wave > b.n) { b.n = this.wave; b.t = this.where(); } if (this.won) b.w++; // the best night in every mode (shown on Play)
      SS.Save.save(); }
      this.result = {
        map: this.map.name + (this.mode.id !== 'classic' ? ' · ' + this.mode.name : ''), wave: this.wave, kills: this.kills, headshots: this.headshots, points: this.points, coins: coins + pay, total: sv.coins, newBest, coop: !!this.net, lost: this.lostAs, rows: this.md && this.md.rows ? this.md.rows() : null,
        unlocked: SS.MAPS.filter((m) => m.unlock > prevBest && m.unlock <= sv.bestWave).map((m) => m.name),
        pacts: this.pact ? this.pact.names() : null, combo: this.pact ? this.pact.best : 0,
        won: this.won, row: this.md && this.md.row ? this.md.row() : null, tonight: this.tonight(),
        prog: SS.Prog && ranked ? SS.Prog.end(this) : null, // XP, ranks, medals and contracts of this match
        way: this.quest ? this.quest.result() : null, // an ending (js/quest.js)
        night: this.md && this.md.result ? this.md.result() : null, // the Nightly Run (js/nightly.js)
        board: SS.Boards ? SS.Boards.end(this) : null, // where this puts you on the leaderboards (js/boards.js)
        almost: SS.Almost ? SS.Almost.end(this) : null, // records, and what you are closest to (js/almost.js)
      };
    }

    tonight() { return !!SS.modeTonight && this.mode.id === SS.modeTonight(); } // the mode of the night pays half as much again

    // ---------------- HUD ----------------
    message(big, sub, strong) {
      const m = $('msg'); m.querySelector('.big').textContent = big; m.querySelector('.sub').textContent = sub || '';
      m.classList.toggle('strong', !!strong); SS.replay(m, 'show');
    }
    toast(t) { const el = $('toast'); el.textContent = t; SS.replay(el, 'show'); }
    aliveCount() { let n = 0; for (const z of this.zombies) if (z.state !== 'dead' && !z.ally && !z.t.ghost && !z.t.extra) n++; return n; }
    // The HUD touches the page only when a value really changes: every write makes the browser restyle and lay it out again
    hT(id, v) { const c = this._hc || (this._hc = {}); if (c[id] === v) return; c[id] = v; const el = $(id); if (el) el.textContent = v; }
    hS(id, k, v) { const c = this._hs || (this._hs = {}), o = c[id] || (c[id] = {}); if (o[k] === v) return; o[k] = v; const el = $(id); if (el) el.style[k] = v; }
    updateHud() {
      const p = this.player, w = this.weapon, d = SS.wdef(w);
      const md = this.md; this.hT('waveNum', md && md.num ? md.num() : this.wave || '—');
      const tag = (this.mode.id !== 'classic' ? this.mode.icon + ' ' + this.mode.name.toUpperCase() : '') + (this.mut ? ' · ' + [this.mut, ...this.hexes].map((id) => SS.MUTATORS.find((x) => x.id === id).name).join(' + ') : '');
      if (tag !== this._modeTag) { this._modeTag = tag; $('modeTag').textContent = tag; }
      const left = this.isHost ? this.aliveCount() + this.toSpawn : this.leftCount;
      const ml = md && md.left ? md.left() : null; this.hT('zLeft', ml ? ml : this.phase === 'break' ? (this.wave ? `next wave in ${Math.ceil(this.phaseT)}` : `get ready ${Math.ceil(this.phaseT)}`) : `${left} left`);
      { // the wave number fills with blood as the wave dies, and drains again through the break while the next one comes
        let k; if (this.phase === 'break') { this._dialB = Math.max(this._dialB || 0, this.phaseT); k = this.wave ? this.phaseT / (this._dialB || 1) : 0; this._dialW = 0; }
        else { this._dialW = Math.max(this._dialW || 0, left); k = this._dialW ? 1 - left / this._dialW : 0; this._dialB = 0; }
        if (md && md.dial) k = md.dial();
        k = Math.round(Math.max(0, Math.min(1, k)) * 60) / 60; // (it goes there in a few steps: every one of them paints the big number again)
        const dn = performance.now(), d0 = this._dialK === undefined ? k : this._dialK; if (k !== d0 && dn - (this._dialT || 0) < 90) k = d0; else if (Math.abs(k - d0) > 0.05) k = Math.round((d0 + (k - d0) * 0.55) * 60) / 60; if (k !== d0) this._dialT = dn;
        if (k !== this._dialK) { this._dialK = k; const el = this._waveEl || (this._waveEl = document.querySelector('#hud .wave')); if (el) { el.style.setProperty('--k', k); el.classList.toggle('brk', this.phase === 'break'); } }
      }
      { // the score counts up (and down, in red, when you spend) with a bump
        const now = performance.now(), hdt = Math.min(0.1, (now - (this._hudT || now)) / 1000), sc = $('score'); this._hudT = now;
        if (this._pLast === undefined) this._pLast = this._pShow = this.points;
        if (this.points !== this._pLast) {
          const up = this.points > this._pLast; if (up) { sc.classList.remove('down'); SS.hit(sc, [{ transform: 'scale(1)' }, { transform: 'scale(1.2)', offset: 0.3 }, { transform: 'scale(1)' }], 350); } else SS.replay(sc, 'down');
          if (!up) { const el = document.createElement('div'); el.className = 'pt spend'; el.textContent = `-${this._pLast - this.points}`; $('popups').appendChild(el); setTimeout(() => el.remove(), 1150); }
          this._pLast = this.points;
        }
        const diff = this.points - this._pShow; this._pShow = Math.abs(diff) < 1 ? this.points : this._pShow + diff * Math.min(1, hdt * 9);
        if (this._pShow === this.points || now - (this._scT || 0) > 48) { this._scT = now; this.hT('score', Math.round(this._pShow)); } // (twenty times a second is a blur already)
      }
      this.hT('kills', this.kills);
      this.hS('hpFill', 'transform', `scaleX(${((1000 * Math.max(0, p.hp)) / p.maxHp | 0) / 1000})`); this.hT('hpText', Math.ceil(p.hp));
      this.hS('stamFill', 'transform', `scaleX(${(p.stamina * 5 | 0) / 500})`); $('stamFill').classList.toggle('winded', !!p.winded);
      this.hT('wName', (w.forged ? "✠ " : d.wonder ? "✦ " : "") + SS.wname(w.type, w.rar, w.forged)); this.hS('wName', 'color', SS.css(SS.wcolor(w.type, w.rar, w.forged)));
      this.hT('wAmmo', d.melee ? '∞' : w.mag); $('wAmmo').classList.toggle('low', !d.melee && w.mag <= Math.ceil(d.mag * 0.25));
      this.hT('wReserve', d.melee ? 'melee' : w.reserve);
      this.hS('reloadBar', 'transform', `scaleX(${p.reloadT > 0 ? ((1000 * (1 - p.reloadT / p.reloadMax)) | 0) / 1000 : 0})`);
      for (let i = 0; i < 3; i++) {
        const sw = p.weapons[i], id = SLOT_IDS[i], el = $(id); if (!el) continue;
        this.hS(id, 'display', i < p.weapons.length ? '' : 'none'); // the third slot only with Third Hand Tonic
        if (i >= p.weapons.length) continue;
        this.hT(id, sw ? `${i + 1}  ${sw.forged ? SS.forgedName(sw.type) : SS.WEAPONS[sw.type].name}` : `${i + 1}  —`);
        this.hS(id, 'borderColor', sw ? SS.css(SS.wcolor(sw.type, sw.rar, sw.forged)) : '#444'); el.classList.toggle('on', i === p.cur);
      }
      let prompt = '';
      if (this.reviveTarget) prompt = `Hold <kbd>E</kbd> Revive <b>${esc(this.reviveTarget.name)}</b> <span>${this.reviveT > 0 ? Math.round((this.reviveT / this.reviveTime()) * 100) + '%' : ''}</span>`;
      else if (p.down && p.selfRevT > 0) prompt = `<b style="color:#46d2ff">LAZARUS FIZZ</b> <span>getting back up in ${Math.ceil(p.selfRevT)}s</span>`;
      else if (p.down) prompt = `<b style="color:#ff3a3a">DOWN</b> <span>bleeding out in ${Math.ceil(p.bleed)}s — wait for a teammate</span>`;
      else if (p.dead && this.net && !this.over) prompt = this.spec || this.grave ? '' : '<span>You are dead. Your team must survive this wave to bring you back.</span>';
      else if (this.town && this.town.use && !this.isOut() && this.town.use.near()) prompt = this.town.use.prompt();
      else if (this.hap && this.hap.can && !this.isOut()) prompt = this.hap.prompt();
      else if (this.doorNear && !this.isOut()) prompt = `<kbd>E</kbd> Open <b>${esc(this.doorNear.area || this.doorNear.name)}</b> <span>${this.doorNear.cost} points</span>`;
      else if (this.wallbuys && this.wallbuys.near && !this.isOut()) prompt = this.wallbuys.prompt();
      else if (this.quest && this.quest.near && !this.isOut()) prompt = this.quest.prompt();
      else if (this.eggs && this.eggs.near && !this.isOut()) prompt = this.eggs.prompt();
      else if (this.forge && this.forge.near && !this.isOut() && this.forge.prompt()) prompt = this.forge.prompt();
      else if (this.perks && this.perks.near && !this.isOut() && this.perks.prompt()) prompt = this.perks.prompt();
      else if (this.market && this.market.near && !this.isOut()) prompt = this.market.prompt();
      else if (this.box && this.box.near && this.box.prompt() && (!this.nearLoot || this.box.state !== 'idle')) prompt = this.box.prompt();
      else if (this.nearLoot && !this.isOut()) {
        const l = this.nearLoot, lf = !!(l.state && l.state.forged), ld = SS.wdef({ type: l.type, forged: lf });
        prompt = `<kbd>E</kbd> Take <b style="color:${SS.css(SS.wcolor(l.type, l.rar, lf))}">${lf ? "✠ " : ld.wonder ? "✦ " : ""}${SS.wname(l.type, l.rar, lf)}</b> <span>${ld.odd ? "ONE OF A KIND" : ld.wonder ? "WONDER WEAPON" : "DMG " + Math.round(ld.dmg * SS.RARITY[l.rar].mult) + (ld.pellets > 1 ? "×" + ld.pellets : "")}</span>`;
      }
      else if (this.pets && this.pets.near && !this.isOut()) prompt = this.pets.prompt();
      if (this.over || (this.emo && (this.emo.on || this.emo.open))) prompt = '';
      if (prompt !== this._prompt) { this._prompt = prompt; $('prompt').innerHTML = prompt; $('prompt').style.display = prompt ? 'block' : 'none'; }
      let pu = '';
      if (this.fury > 0) pu += `<div class="pu fury">☠ BLOOD FURY ${Math.ceil(this.fury)}</div>`;
      if (this.bounty > 0) pu += `<div class="pu bounty">$ BLOOD MONEY ${Math.ceil(this.bounty)}</div>`;
      if (this.frozen > 0) pu += `<div class="pu clock">⧗ STOPPED CLOCK ${Math.ceil(this.frozen)}</div>`;
      if (this.bottomless > 0) pu += `<div class="pu mag">∞ BOTTOMLESS MAG ${Math.ceil(this.bottomless)}</div>`;
      if (p.adren > 0) pu += `<div class="pu adren">✚ ADRENALINE ${Math.ceil(p.adren)}</div>`;
      if (p.armor > 0) pu += `<div class="pu armor">⛨ ARMOR ${Math.ceil(p.armor)}</div>`;
      if (this.market) pu += this.market.hud(); // Night Peddler wares at work
      if (pu !== this._pu) { this._pu = pu; $('powerups').innerHTML = pu; }
      const ab = $('ability'), lv = this.upg.pulse || 0; // Shockwave cooldown
      if (ab) {
        ab.style.display = lv && !this.isOut() ? '' : 'none';
        if (lv) {
          const f = this.pulseCd / SS.PULSE[lv].cd, txt = f > 0 ? String(Math.ceil(this.pulseCd)) : (SS.Touch.enabled ? '⚡' : 'G');
          ab.style.setProperty('--cd', f.toFixed(3)); ab.classList.toggle('ready', f <= 0);
          if (ab._t !== txt) { ab._t = txt; ab.querySelector('b').textContent = txt; }
        }
      }
      const boss = this.zombies.find((z) => z.boss && z.state !== 'dead' && z.state !== 'rise');
      this.hS('bossBar', 'display', boss ? 'block' : 'none');
      if (boss) { this.hT('bossName', boss.t.name + (boss.enraged ? '  ·  ENRAGED' : '')); this.hS('bossFill', 'transform', `scaleX(${((1000 * (this.isHost ? Math.max(0, boss.hp / boss.maxHp) : boss.hpPct)) | 0) / 1000})`); }
      let team = '';
      for (const id in this.remotes) {
        const r = this.remotes[id]; if (this.md && this.md.hide && this.md.hide(id)) continue;
        team += `<div class="tm ${r.dn ? 'down' : r.dd ? 'dead' : ''}"><span>${SS.Prestige ? SS.Prestige.name(r.name, r.pr) : esc(r.name)}</span><i style="width:${r.dn || r.dd ? 0 : clamp(r.hp, 0, 100)}%"></i><em>${r.dn ? 'DOWN' : r.dd ? 'DEAD' : ''}</em></div>`;
      }
      if (team !== this._team) { this._team = team; $('team').innerHTML = team; }
      if (this.spec) { // who you are watching, and how they are doing
        const r = this.remotes[this.spec.id];
        if (r) {
          const nm = r.name + (r.dd ? '  ·  dead' : r.dn ? '  ·  down' : '');
          if (nm !== this._specNm) { this._specNm = nm; $('specName').textContent = nm; }
          $('specHp').style.width = (r.dn || r.dd ? 0 : clamp(r.hp, 0, 100)) + '%';
        }
      }
      const gap = 6 + d.spread * (1 + p.bloom) * (this.ads > 0.5 ? 0.45 : 1) * (p.move > 0.2 ? 1.4 : 1) * (1 - 0.3 * p.cr) * 260;
      const gp = Math.round(gap * 2) / 2 + 'px'; if (this._gap !== gp) { this._gap = gp; $('cross').style.setProperty('--gap', gp); }
      this.hS('cross', 'opacity', p.sprint || this.isOut() || (this.emo && (this.emo.on || this.emo.open)) || (this.fp && this.ads > 0.6 && !(this.vm.gun && this.vm.gun.userData.scope)) ? '0' : '1'); // scoped guns keep the crosshair as their reticle
      this.hS('hurt', 'opacity', '' + Math.round(1000 * (this.spec || this.grave ? 0 : Math.max(this.hurtFx * 0.8, 1 - p.hp / p.maxHp > 0.5 ? (1 - p.hp / p.maxHp) * 0.6 + Math.sin(this.clock * 5) * 0.08 : 0, this.isOut() ? Math.min(0.85, p.deadT / 2) : 0))) / 1000);
      document.body.classList.toggle('fury', this.fury > 0); document.body.classList.toggle('frozen', this.frozen > 0);
      document.body.classList.toggle('scream', this.screamFx > 0);
    }

    dispose() {
      if (SS.Chainsaw) SS.Chainsaw.stop(); // (the engine with it)
      if (SS.ODD) SS.ODD.quit(); if (SS.ODDMELEE) SS.ODDMELEE.quit();
      if (this.fuse) this.fuse.dispose();
      if (this.zbatch) this.zbatch.dispose(); // (first: its batches share the zombies' geometry, which must not be freed below)
      if (this.skinFx) this.skinFx.dispose();
      if (this.pact) this.pact.dispose(); if (SS.Chain) SS.Chain.dispose();
      if (this.md) this.md.dispose(); if (this.quest) this.quest.dispose();
      if (this.nd && this.nd.dispose) this.nd.dispose();
      if (this.hap) this.hap.dispose(); if (this.life) this.life.dispose(); if (this.talk) this.talk.dispose(); if (this.pets) this.pets.dispose(); if (this.emo) this.emo.dispose();
      // Body/gun geometries are shared caches; free only the per-match textures and instanced meshes.
      this.scene.traverse((o) => {
        if (o.isInstancedMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); }
        if (o.userData.free) o.userData.free(); // the clothes people wore
      });
      if (this.vmSleeve) this.vmSleeve.map.dispose();
      if (this.flashlight.shadow.map) this.flashlight.shadow.map.dispose();
      if (this.town && this.town.dispose) this.town.dispose(); // e.g. stop Ravenmoor's rain
      if (this.sky && this.sky.dispose) this.sky.dispose();
      if (this.amb) this.amb.dispose();
      $('popups').innerHTML = ''; $('screenBlood').innerHTML = ''; $('hurt').style.opacity = 0; $('team').innerHTML = ''; $('marks').innerHTML = ''; $('blackout').style.opacity = 0;
      document.body.classList.remove('fury', 'frozen', 'scream', 'deathcam', 'spectating', 'moon', 'won'); if ($('relic')) $('relic').style.display = 'none';
      $('deathFx').classList.add('hidden'); $('dfFade').style.opacity = 0;
      $('bossBar').style.display = 'none';
    }
  }
  SS.Game = Game;
  // Out of a match (the lobby, the posters): the weapon held low and ready with both hands, the way the body holds it in a match.
  // The grip goes to G (the chest's space), the barrel along d. False when nothing in the right hand can be held like that.
  const READY = { long: { G: new V3(-0.125, -0.2, 0.2), d: new V3(0.74, 0.1, 0.56).normalize() }, short: { G: new V3(-0.045, -0.24, 0.31), d: new V3(0.2, -0.42, 0.9).normalize() }, x: new V3(), y: new V3(), O: new V3(), q: new THREE.Quaternion(), m: new THREE.Matrix4() };
  SS.holdLow = function (J, gun, o = {}) {
    const P = Game.prototype; if (!gun || gun.parent !== J.handR) { P.handPose(J, 1, 'relax'); P.handPose(J, -1, 'relax'); return false; }
    if (gun.userData.melee) { P.handPose(J, 1, 'relax'); P.handPose(J, -1, 'fist'); return false; }
    const t = P.tpInfo(gun), L = t.long ? READY.long : READY.short, d = o.d || L.d; P.handPose(J, -1, 'grip'); P.handPose(J, 1, t.long ? 'support' : 'cup');
    READY.x.crossVectors(READY.y.set(0, 1, 0), d).normalize(); READY.y.crossVectors(d, READY.x); READY.q.setFromRotationMatrix(READY.m.makeBasis(READY.x, READY.y, d));
    READY.O.copy(t.grip).applyQuaternion(READY.q).negate().add(o.G || L.G); P.tpReach(J, t, READY.O, READY.q, t.long ? POLE.rifleR : POLE.pistolR, t.long ? POLE.rifleL : POLE.pistolL, true); return true;
  };
  // an emote takes the hands off the weapon
  const REST_Q = new THREE.Quaternion(); SS.letGo = (J, k) => { J.handL.quaternion.slerp(REST_Q, k); J.handR.quaternion.slerp(REST_Q, k); if (k > 0.35) { Game.prototype.handPose(J, 1, 'relax'); } };

  // Big blood splats used on the screen when you get hit
  let SPL = null;
  SS.screenSplats = function () {
    if (SPL) return SPL;
    SPL = [];
    for (let i = 0; i < 4; i++) {
      const c = SS.canvas(256, 256, (x, s) => {
        x.fillStyle = 'rgba(120,0,0,0.85)'; x.beginPath();
        for (let k = 0; k <= 26; k++) { const a = (k / 26) * Math.PI * 2, r = s * 0.18 * rand(0.6, 1.1); x.lineTo(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r); }
        x.fill();
        for (let k = 0; k < 30; k++) { const a = rand(0, 7), d = s * rand(0.15, 0.45); x.beginPath(); x.arc(s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d, rand(1, 9), 0, 7); x.fill(); }
        x.strokeStyle = 'rgba(110,0,0,0.8)'; x.lineCap = 'round';
        for (let k = 0; k < 7; k++) { const dx = s / 2 + rand(-40, 40); x.lineWidth = rand(3, 8); x.beginPath(); x.moveTo(dx, s / 2); x.lineTo(dx, s / 2 + rand(40, 120)); x.stroke(); }
      });
      SPL.push(c.toDataURL());
    }
    return SPL;
  };
})(window.SS);
