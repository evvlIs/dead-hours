// DEAD HOURS — every weapon moves its own way in your hands (first person).
// The guns are built with their working parts apart (js/guns.js, k.part): the slide, the magazine, the revolver's cylinder
// on its crane, the pump, the barrels that break open, the bolt, the LMG's feed cover, box and belt, the hammers. Here every
// weapon gets its own reload (a magazine dropped free and a new one slapped home, shells thumbed in one by one, a
// speedloader, the barrels broken open and the shells thrown over your shoulder, a belt laid in the tray and the cover
// slammed), what its parts do on every shot (the slide snaps back and locks open on the last round, the cylinder turns and
// the hammer falls, the pump is racked, the bolt is worked), its own draw (a longer one the first time you hold it), and an
// inspect (I). Melee weapons get their own swing, draw and inspect (js/anims2.js), wonder weapons their own charge.
// A clip is keyframes over normalised time: the gun's pose (added to everything else), the left hand (on the gun, holding a
// part or a prop wherever that is, or anywhere), every part and prop, and timed events (sounds, a magazine falling away).
(function (SS) {
  const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, PI = Math.PI;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const ss = (t) => t * t * (3 - 2 * t);
  const EASE = {
    s: ss, l: (t) => t, i: (t) => t * t * t, o: (t) => 1 - (1 - t) * (1 - t) * (1 - t),
    b: (t) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }, // a little past it and back
    k: (t) => (t < 1 ? 0 : 1), // holds, then snaps at the key
  };
  const Z = [0, 0, 0, 0, 0, 0];
  let EMBER_TEX = null;

  // ---------------- keyframes ----------------
  // a track: [[t, value, ease], ...] in time order; a value is a number or [x, y, z, rx, ry, rz] (missing: 0)
  function samp(tr, t, out) {
    const n = tr.length;
    let a = tr[0], b = null, f = 0;
    if (t >= tr[n - 1][0]) a = tr[n - 1];
    else if (t > tr[0][0]) { let i = 0; while (tr[i + 1][0] <= t) i++; a = tr[i]; b = tr[i + 1]; f = (EASE[b[2]] || ss)((t - a[0]) / (b[0] - a[0])); }
    if (typeof a[1] === 'number') return b ? lerp(a[1], b[1], f) : a[1];
    for (let k = 0; k < 6; k++) out[k] = b ? lerp(a[1][k] || 0, b[1][k] || 0, f) : a[1][k] || 0;
    return out;
  }
  function seg(tr, t) { // the keys either side of t and how far between them
    const n = tr.length;
    if (t <= tr[0][0]) return [tr[0], tr[0], 0];
    if (t >= tr[n - 1][0]) return [tr[n - 1], tr[n - 1], 0];
    let i = 0; while (tr[i + 1][0] <= t) i++;
    return [tr[i], tr[i + 1], (EASE[tr[i + 1][2]] || ss)((t - tr[i][0]) / (tr[i + 1][0] - tr[i][0]))];
  }
  const step = (tr, t) => { let v = null; for (const k of tr) if (k[0] <= t) v = k[1]; return v; }; // on/off keys

  // ---------------- the left hand ----------------
  // gun space: +x your left, +y up, +z toward the muzzle. A frame: which way the palm faces and the forearm runs
  const basis = (xh, yh) => {
    const x = new V3(...xh).normalize(), y = new V3(...yh); y.addScaledVector(x, -y.dot(x)).normalize();
    return new Q().setFromRotationMatrix(new M4().makeBasis(x, y, new V3().crossVectors(x, y)));
  };
  const FR = {
    under: basis([0, -1, 0], [1, 0, 0]),         // palm up under the gun, the forearm off to the left (how it holds a handguard)
    low: basis([0, -1, 0.35], [0.55, -0.8, 0.1]), // palm up below it, the forearm coming up from beneath
    mag: basis([0, 0.25, 1], [0.8, -0.6, 0]),     // palm back round the front of a magazine, thumb up
    over: basis([0, 1, 0], [1, -0.4, 0]),         // palm down over the top
    side: basis([1, 0, 0], [0.2, -1, 0.15]),      // palm flat on its left side, fingers up
    back: basis([0, 0.2, -1], [0.7, -0.7, 0]),    // palm toward the muzzle: pushing something in from behind
    pinch: basis([0, 0.6, -0.8], [0.8, -0.6, 0]), // fingertips round something small from behind and above
  };
  const CLOSED = { fist: new V3(-0.026, -0.08, 0), cup: new V3(-0.036, -0.08, 0), relax: new V3(-0.024, -0.086, 0), support: new V3(-0.02, -0.074, 0) }; // the point inside the curled fingers
  const DOWNARM = new V3(0, -0.48, -0.15); // (a forearm hangs down from a raised hand)

  // ---------------- what a weapon does: parts, props and clips (filled in below) ----------------
  const DEF = {};
  SS.WANIM = DEF;

  // a few shapes for the props
  let PM = null;
  const pmats = () => PM || (PM = { brass: SS.gunMats().brass, red: SS.gunMats().shellRed, black: SS.gunMats().black, steel: SS.gunMats().steel });
  function shellMesh() { // a 12 gauge shell along +z, its brass head at the origin
    const g = new THREE.Group(), m = pmats();
    const b = new THREE.Mesh(SS.geo('anShB', () => new THREE.CylinderGeometry(0.0091, 0.0091, 0.056, 14).rotateX(PI / 2).translate(0, 0, 0.034)), m.red);
    const h = new THREE.Mesh(SS.geo('anShH', () => new THREE.CylinderGeometry(0.0098, 0.0098, 0.012, 14).rotateX(PI / 2).translate(0, 0, 0.006)), m.brass);
    const r = new THREE.Mesh(SS.geo('anShR', () => new THREE.CylinderGeometry(0.0104, 0.0104, 0.0022, 14).rotateX(PI / 2)), m.brass);
    g.add(b, h, r); return g;
  }
  function loaderMesh() { // a speedloader: six rounds round a black hub, the knob behind
    const g = new THREE.Group(), m = pmats();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2, x = Math.cos(a) * 0.013, y = Math.sin(a) * 0.013;
      const c = new THREE.Mesh(SS.geo('anRd', () => new THREE.CylinderGeometry(0.0043, 0.0043, 0.03, 10).rotateX(PI / 2)), m.brass); c.position.set(x, y, 0.015); g.add(c);
      const tip = new THREE.Mesh(SS.geo('anRdT', () => new THREE.SphereGeometry(0.0042, 8, 6, 0, PI * 2, 0, PI / 2).rotateX(PI / 2)), m.steel); tip.position.set(x, y, 0.03); g.add(tip);
    }
    const hub = new THREE.Mesh(SS.geo('anHub', () => new THREE.CylinderGeometry(0.019, 0.019, 0.009, 18).rotateX(PI / 2)), m.black); hub.position.z = -0.005; g.add(hub);
    const knob = new THREE.Mesh(SS.geo('anKnob', () => new THREE.CylinderGeometry(0.009, 0.011, 0.016, 14).rotateX(PI / 2)), m.black); knob.position.z = -0.017; g.add(knob);
    return g;
  }

  function regroup(part) {
    if (!part || part.userData.regrouped) return; part.userData.regrouped = true;
    const groups = new Map();
    for (const m of part.children.slice()) {
      const k = Math.round(m.position.x * 1000) + ',' + Math.round(m.position.y * 1000);
      let gr = groups.get(k);
      if (!gr) { gr = new THREE.Group(); gr.position.set(m.position.x, m.position.y, 0); groups.set(k, gr); }
      part.remove(m); m.position.x -= gr.position.x; m.position.y -= gr.position.y; gr.add(m);
    }
    for (const gr of groups.values()) part.add(gr);
  }

  // ======================= the player of clips =======================
  class WeaponAnim {
    constructor(game) {
      this.g = game; this.L = {}; this.debris = []; this.drawn = new WeakSet(); this.forged = new WeakSet();
      this.spin = 0; this.spinTo = 0; this.vmRoot = null; this.def = null; this.things = {};
      this.lastShot = -1; this.hq = new Q(); this.tmp = [0, 0, 0, 0, 0, 0];
    }
    // a gun has just been put in your hands (first person): its parts, its props, its draw
    equip(gun, w) {
      const g = this.g, vm = g.vm, d = SS.WEAPONS[w.type];
      this.clearDebris(); this.L = {}; this.gun = gun; this.w = w; this.vmRoot = vm.root;
      this.def = DEF[w.type] || (d.melee ? DEF._melee : d.wonder ? DEF._wonder : null);
      if (this.def && this.def.setup) this.def.setup(gun, w, this);
      this.things = {};
      const P = gun.userData.parts || {};
      for (const k in P) this.thing(k, P[k], true);
      if (this.def && this.def.props) for (const [k, make, parent, pos, rot] of this.def.props(gun, w, this)) {
        const o = make(); o.visible = false; o.traverse((m) => { if (m.isMesh) m.userData.noProbe = true; });
        if (pos) o.position.set(...pos); if (rot) o.rotation.set(...rot);
        (parent && P[parent] ? P[parent] : gun).add(o); this.thing(k, o, false);
      }
      this.spin = this.spinTo = 0;
      // its draw: the long one the first time it is in your hands (and the forge's reveal), the quick one after that
      if (!this.def) return;
      if (w.forged && !this.forged.has(w)) { // back from the forge: its own flourish, slowed, with witch-fire coming off it
        this.forged.add(w); this.drawn.add(w);
        const F = this.def.first, fd = F && typeof F !== 'function' ? F.dur || 1.1 : 1.1;
        if (F) this.play('first', { reveal: true, dur: fd * 1.6 }); else this.play('inspect', { reveal: true });
        this.revealT = 0; return;
      }
      const first = !this.drawn.has(w); this.drawn.add(w);
      if (first && this.def.first) this.play('first'); else this.play('draw', { dur: Math.max(0.3, this.g.player.switchT || 0.38) + 0.08 });
    }
    thing(name, o, vis) { this.things[name] = { o, p0: o.position.clone(), q0: o.quaternion.clone(), vis0: vis }; }
    // ---- layers ----
    play(kind, o = {}) {
      const D = this.def; if (!D) return false;
      let clip = null;
      if (kind === 'reload') clip = (o.empty && D.reloadE) || D.reload;
      else if (kind === 'draw') clip = D.draw;
      else if (kind === 'first') clip = D.first || D.draw;
      else if (kind === 'inspect') clip = D.inspect;
      else if (kind === 'fire') clip = D.fire;
      else if (kind === 'swing') clip = D.swing && (Array.isArray(D.swing) ? D.swing[(this.swingN = ((this.swingN || 0) + 1)) % D.swing.length] : D.swing);
      if (typeof clip === 'function') clip = clip(this.w, this, o);
      if (!clip) return false;
      if (kind === 'draw' || kind === 'first') { delete this.L.inspect; delete this.L.draw; }
      if (kind === 'reload') { this.fade('inspect'); this.fade('draw'); }
      if (kind === 'fire' || kind === 'swing') { this.fade('inspect', 0.1); this.fade('draw', 0.1); }
      const slot = kind === 'first' ? 'draw' : kind === 'swing' ? 'fire' : kind;
      this.L[slot] = { kind, clip, t: 0, last: -1, w: 1, fadeT: 0, dur: o.dur || clip.dur || 1, ext: !!o.ext, reveal: !!o.reveal, pr: { reload: 4, inspect: 3, fire: 2, draw: 1 }[slot] };
      if (o.reveal) this.revealT = 0;
      return true;
    }
    fade(slot, time = 0.16) { const l = this.L[slot]; if (l && !l.fadeT) { l.fadeT = time; l.fadeMax = time; } }
    has(slot) { const l = this.L[slot]; return !!(l && !l.fadeT); }
    past(slot, t) { const l = this.L[slot]; return !!(l && !l.fadeT && l.t >= t); }
    get busy() { return this.has('inspect') || (this.L.draw && !this.L.draw.fadeT && this.L.draw.kind === 'first' && this.L.draw.t < 0.98); }
    // the game asks: a reload starts (its own time), a shot, an inspect, a swing
    reload(dur, empty) { return this.play('reload', { dur, empty, ext: true }); }
    swing() { return this.play('swing'); } // a melee blow: this weapon's own, the next of its swings
    shot(w, fireMax) { this.lastShot = this.g.clock; this.fireMax = fireMax; if (this.def && this.def.onShot) this.def.onShot(w, this); return this.play('fire'); }
    inspect() {
      const g = this.g, p = g.player;
      if (!this.def || !this.def.inspect || !g.fp || p.reloadT > 0 || p.switchT > 0 || g.ads > 0.3 || p.sprint || p.knifeT > 0 || p.drinkT > 0 || p.forgeT > 0 || (p.swingT || 0) > 0 || (p.sawRev || 0) > 0.05 || g.isOut()) return;
      if (this.has('inspect')) { this.fade('inspect', 0.2); return; } // a second press puts it away
      this.play('inspect');
    }
    // ---- every frame, before the gun is placed: move the parts, add the gun's pose ----
    pose(dt, pos, rot, lower = 0) {
      const g = this.g, p = g.player, D = this.def; if (!D) return false;
      // interruptions: aiming, sprinting, the knife, a perk or the forge put an inspect or a flourish away
      if ((g.ads > 0.25 || p.sprint || p.knifeT > 0 || lower > 0.02 || p.drinkT > 0 || p.forgeT > 0) && this.L.inspect) this.fade('inspect');
      if ((g.ads > 0.25 || p.sprint || p.knifeT > 0 || lower > 0.02) && this.L.draw && this.L.draw.kind === 'first' && !this.L.draw.reveal && this.L.draw.t > 0.25) this.fade('draw', 0.12);
      // the reload runs on the game's own clock (a perk makes it quicker, a weapon swap cuts it short)
      const R = this.L.reload;
      if (R && !R.fadeT && (this.hold === undefined || this.hold === null)) {
        if (p.reloadT > 0) R.t = 1 - p.reloadT / (p.reloadMax || 1);
        else if (R.t > 0.85) { R.t = 1; this.events(R); this.fade('reload', 0.06); } // done: what is left of it still sounds
        else this.fade('reload', 0.14); // cut short
      }
      const hold = this.hold; // (testing: every clip held at one moment)
      for (const k in this.L) {
        const l = this.L[k];
        if (hold !== undefined && hold !== null) { l.t = hold; l.last = hold; l.w = 1; continue; }
        if (l.fadeT) { l.fadeT -= dt; l.w = Math.max(0, l.fadeT / l.fadeMax); if (l.fadeT <= 0) { delete this.L[k]; continue; } }
        else if (k === 'fire') {
          if (l.kind === 'swing') l.t = p.swingMax && (p.swingT || 0) > 0 ? 1 - p.swingT / p.swingMax : 1; // a melee swing runs on the game's own swing
          else { const cyc = l.clip.dur || 0.1, span = Math.min(cyc, (this.fireMax || cyc) * 0.94); l.t = Math.min(1, (g.clock - this.lastShot) / span); }
          if (l.t >= 1) { this.events(l); delete this.L[k]; continue; }
        }
        else if (k === 'draw') { const sw = l.kind === 'draw' ? Math.max(0.2, l.dur * (g.perk && g.perk('quick') ? 0.55 : 1)) : l.dur; l.t = Math.min(1, l.t + dt / sw); if (l.t >= 1) { delete this.L[k]; continue; } }
        else if (k !== 'reload') { l.t = Math.min(1, l.t + dt / l.dur); if (l.t >= 1) { delete this.L[k]; continue; } }
        this.events(l);
      }
      // the gun (and for a melee blow, the slant of the whole view: lean)
      const o = this.tmp; this.lean = 0;
      for (const k in this.L) {
        const l = this.L[k], c = l.clip; if (c.lean) this.lean += samp(c.lean, l.t) * l.w;
        if (!c.gun) continue;
        const v = samp(c.gun, l.t, o), w = l.w;
        pos.x += v[0] * w; pos.y += v[1] * w; pos.z += v[2] * w; rot.x += v[3] * w; rot.y += v[4] * w; rot.z += v[5] * w;
      }
      // the parts and props: their rest, what the weapon's state says (a slide locked open...), and every clip
      const st = D.state ? D.state(this.w, this, dt) : null;
      this.spin += (this.spinTo - this.spin) * (1 - Math.exp(-16 * dt));
      for (const name in this.things) {
        const T = this.things[name], acc = [0, 0, 0, 0, 0, 0];
        let vis = null, vp = -1;
        if (st && st[name]) { const s = st[name]; if (typeof s === 'number') acc[2] += s; else for (let i = 0; i < 6; i++) acc[i] += s[i] || 0; }
        for (const k in this.L) {
          const l = this.L[k], c = l.clip;
          if (c.th && c.th[name]) {
            const tr = c.th[name], v = samp(tr, l.t, o), ax = (D.axes && D.axes[name]) || 2;
            if (typeof v === 'number') acc[ax] += v * l.w; else for (let i = 0; i < 6; i++) acc[i] += v[i] * l.w;
          }
          if (c.vis && c.vis[name] && l.pr > vp) { const s = step(c.vis[name], l.t); if (s !== null && !(l.fadeT && l.w < 0.5)) { vis = s; vp = l.pr; } }
        }
        if (D.gf && D.gf[name] && (acc[0] || acc[1] || acc[2])) { // given in the gun's frame: into the parent's
          const qp = new Q(); let pa = T.o.parent; while (pa && pa !== this.gun) { qp.premultiply(pa.quaternion); pa = pa.parent; }
          const v = new V3(acc[0], acc[1], acc[2]).applyQuaternion(qp.invert()); acc[0] = v.x; acc[1] = v.y; acc[2] = v.z;
        }
        T.o.position.set(T.p0.x + acc[0], T.p0.y + acc[1], T.p0.z + acc[2]);
        T.o.quaternion.copy(T.q0); if (acc[3] || acc[4] || acc[5]) T.o.quaternion.multiply(this.hq.setFromEuler(new THREE.Euler(acc[3], acc[4], acc[5])));
        T.o.visible = vis === null ? T.vis0 : !!vis;
      }
      return true;
    }
    events(l) {
      const ev = l.clip.ev; if (!ev || l.fadeT) { l.last = l.t; return; }
      for (const e of ev) if (e[0] > l.last && e[0] <= l.t) this.fire(e, l);
      l.last = l.t;
    }
    fire(e, l) {
      const [, kind, a, b] = e, g = this.g;
      if (kind === 'snd') SS.Audio.hand && SS.Audio.hand(a, b === undefined ? 0.5 : b);
      else if (kind === 'drop') this.queueDrop = (this.queueDrop || []).concat([[a, b || {}]]);
      else if (kind === 'kick') { g.camFx.vmKickR += a * 3; g.camFx.vmKick += a * 0.6; if (b) g.camFx.kickP += b; } // a jolt as something seats
      else if (kind === 'spin') this.spinTo += a;
      else if (kind === 'fn') a(this, l);
    }
    // ---- after the gun is placed: the left hand, things thrown away ----
    // returns the left hand { p, q, e, h } or null for its usual place
    hands(vm) {
      const D = this.def; if (!D) return null;
      if (this.queueDrop) { for (const [name, o] of this.queueDrop) this.drop(name, o); this.queueDrop = null; }
      let best = null;
      for (const k in this.L) { const l = this.L[k]; if (l.clip.lh && (!best || l.pr > best.pr)) best = l; }
      if (!best) return D.restOn ? this.resolve('r', vm) : null; // (the hand on a pump rides it)
      const [a, b, f] = seg(best.clip.lh, best.t);
      const A = this.resolve(a[1], vm), B = b === a ? A : this.resolve(b[1], vm);
      const out = { p: A.p.clone().lerp(B.p, f), q: A.q.clone().slerp(B.q, f), e: A.e.clone().lerp(B.e, f), h: f < 0.5 ? A.h : B.h };
      if (best.w < 1) { const R = this.resolve('r', vm); out.p.lerp(R.p, 1 - best.w); out.q.slerp(R.q, 1 - best.w); out.e.lerp(R.e, 1 - best.w); if (best.w < 0.5) out.h = R.h; }
      return out;
    }
    rel(name) { // a part or prop: where it is in the gun's own space now
      const T = this.things[name]; if (!T) return null;
      const m = new M4().compose(T.o.position, T.o.quaternion, T.o.scale); let pa = T.o.parent;
      while (pa && pa !== this.gun) { pa.updateMatrix(); m.premultiply(pa.matrix); pa = pa.parent; }
      const p = new V3(), q = new Q(), s = new V3(); m.decompose(p, q, s); return { p, q };
    }
    resolve(tg, vm) {
      const D = this.def;
      if (tg === 'r' || !tg) { // its usual place (on a pump or barrels that move, with them)
        const p = vm.wristL.clone(), q = vm.handLq0.clone();
        const on = D.restOn && this.rel(D.restOn), T = D.restOn && this.things[D.restOn];
        if (on && T) { // (a top-level part: its rest is its own p0, q0) how far it has moved, applied to the hand
          const k = new M4().compose(on.p, on.q, new V3(1, 1, 1)).multiply(new M4().compose(T.p0, T.q0, new V3(1, 1, 1)).invert());
          p.applyMatrix4(k); q.premultiply(new Q().setFromRotationMatrix(k));
        }
        return { p, q, e: p.clone().add(vm.elbowLd), h: vm.handLpose };
      }
      let q = FR[tg.f || 'under'].clone(), gp = new V3(...(tg.g || [0, 0, 0]));
      if (tg.r) q.premultiply(new Q().setFromEuler(new THREE.Euler(...tg.r)));
      if (tg.on) { const T = this.rel(tg.on); if (T) { q.premultiply(T.q); gp.applyQuaternion(T.q).add(T.p); } }
      const h = tg.h || 'relax', p = gp.sub(CLOSED[h].clone().applyQuaternion(q));
      const fy = new V3(0, 1, 0).applyQuaternion(q), rd = vm.elbowLd.clone().normalize();
      const e = p.clone().addScaledVector(fy.multiplyScalar(0.3).addScaledVector(rd, 0.4).add(DOWNARM).normalize(), 0.32); // the forearm hangs back down toward where it comes from
      return { p, q, e, h };
    }
    // a part or prop let go of: a copy of it tumbles away (out of the bottom of the screen)
    drop(name, o) {
      const T = this.things[name]; if (!T || !this.vmRoot) return;
      const root = this.vmRoot; root.updateMatrixWorld(true);
      const inv = new M4().copy(root.matrixWorld).invert();
      const list = o.each ? T.o.children.filter((c) => c.isMesh || c.isGroup) : [T.o];
      for (const src of list) {
        const c = src.clone(); c.visible = true; c.traverse((m) => { m.visible = true; });
        const m = new M4().multiplyMatrices(inv, src.matrixWorld); m.decompose(c.position, c.quaternion, c.scale);
        root.add(c);
        const v = new V3(...(o.v || [0, -1.2, 0])).add(new V3((Math.random() - 0.5) * (o.jit || 0.2), (Math.random() - 0.5) * (o.jit || 0.2), (Math.random() - 0.5) * (o.jit || 0.2)));
        this.debris.push({ o: c, v, w: new V3((Math.random() - 0.5) * (o.spin || 8), (Math.random() - 0.5) * (o.spin || 8), (Math.random() - 0.5) * (o.spin || 8)), t: 0, life: o.life || 1.1 });
      }
      if (o.snd) setTimeout(() => SS.Audio.hand && SS.Audio.hand(o.snd, o.vol || 0.25), (o.after || 0.45) * 1000);
    }
    update(dt) { // what was thrown away falls
      for (let i = this.debris.length - 1; i >= 0; i--) {
        const d = this.debris[i]; d.t += dt; d.v.y -= 7 * dt;
        d.o.position.addScaledVector(d.v, dt); d.o.rotation.x += d.w.x * dt; d.o.rotation.y += d.w.y * dt; d.o.rotation.z += d.w.z * dt;
        if (d.t > d.life) { if (d.o.parent) d.o.parent.remove(d.o); this.debris.splice(i, 1); }
      }
      // a forged weapon's first moments in your hands: embers of witch-fire rise off it
      if (this.revealT !== undefined && this.revealT !== null) {
        this.revealT += dt;
        if (this.revealT < 2.4 && this.gun && this.vmRoot && this.g.fp) { this.emberAcc = (this.emberAcc || 0) + dt * 30; while (this.emberAcc >= 1) { this.emberAcc--; this.ember(); } }
        if (this.revealT > 4) this.revealT = null;
      }
      for (let i = (this.embers || []).length - 1; i >= 0; i--) {
        const e = this.embers[i]; e.t += dt; e.o.position.addScaledVector(e.v, dt); e.v.x += Math.sin(e.t * 7 + e.ph) * 0.02 * dt;
        e.o.material.opacity = Math.max(0, Math.sin(Math.min(1, e.t / e.life) * Math.PI)) * 0.9;
        if (e.t >= e.life) { if (e.o.parent) e.o.parent.remove(e.o); e.o.material.dispose(); this.embers.splice(i, 1); }
      }
    }
    ember() {
      if (!EMBER_TEX) { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); EMBER_TEX = new THREE.CanvasTexture(c); }
      const m = new THREE.SpriteMaterial({ map: EMBER_TEX, color: SS.FORGE_COLOR || 0x3cf2e4, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
      const o = new THREE.Sprite(m), r = Math.random, gp = this.gun.position;
      o.scale.setScalar(0.004 + r() * 0.008); o.position.set(gp.x + (r() - 0.5) * 0.16, gp.y + (r() - 0.6) * 0.1, gp.z + (r() - 0.5) * 0.2);
      this.vmRoot.add(o); (this.embers || (this.embers = [])).push({ o, v: new V3((r() - 0.5) * 0.03, 0.06 + r() * 0.12, (r() - 0.5) * 0.03), t: 0, life: 0.7 + r() * 0.8, ph: r() * 6 });
    }
    clearDebris() { for (const d of this.debris) if (d.o.parent) d.o.parent.remove(d.o); this.debris = []; }
  }
  SS.WeaponAnim = WeaponAnim;

  // ======================= the guns =======================
  // gun keys: [t, [right, up, back, muzzle up, muzzle left, roll (top to the right)], ease]  (camera space, added to its pose)
  // hand keys: [t, 'r' (its usual place) | { g: grip point, f: frame, h: hand pose, on: a part or prop it holds, r: turn }, ease]
  const T6 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => [x, y, z, rx, ry, rz];
  const RAISE = (x, y, rx, ry, rz) => T6(x, y, 0.04, rx, ry, rz); // where a draw starts: low, turned and out of sight
  const PISTOL_MAG = (d) => T6(0, -0.984 * d, -0.177 * d); // the pistol's magazine slides along the rake of its grip
  const DOWN = (d, fwd = 0) => T6(0, -d, fwd * d);

  // ---------- the service pistol ----------
  DEF.pistol = {
    state: (w, A) => ({ slide: w.mag === 0 && !A.past('reload', 0.74) ? -0.028 : 0, hammer: w.mag === 0 && !A.past('reload', 0.74) ? T6(0, 0, 0, -0.45) : null }), // empty: the slide locks back
    fire: { dur: 0.1, th: { slide: [[0, 0], [0.22, -0.027, 'o'], [1, 0, 'i']], hammer: [[0, T6()], [0.25, T6(0, 0, 0, -0.5), 'o'], [1, T6(), 'i']] } },
    reload: (w, A, o) => pistolReload(o.empty),
    reloadE: (w, A, o) => pistolReload(true),
    draw: {
      gun: [[0, RAISE(0.05, -0.2, -1.0, -0.15, -0.55)], [0.72, T6(0, 0.008, 0, 0.07, 0, -0.03), 'o'], [1, Z]],
      lh: [[0, { g: [0.07, -0.16, 0.0], f: 'low', h: 'relax' }], [0.45, { g: [0.04, -0.09, 0.0], f: 'low', h: 'relax' }], [0.9, 'r']],
      ev: [[0.05, 'snd', 'draw', 0.4], [0.7, 'snd', 'grip', 0.3]],
    },
    first: { dur: 1.15, // a press check: the slide eased back to see brass in the chamber
      gun: [[0, RAISE(0.05, -0.2, -1.0, -0.15, -0.55)], [0.28, T6(-0.01, 0.012, 0.01, 0.08, 0.08, 0.32), 'o'], [0.42, T6(-0.012, 0.016, 0.015, 0.1, 0.14, 0.46)], [0.62, T6(-0.012, 0.016, 0.015, 0.1, 0.14, 0.46)], [0.8, T6(0, 0.004, 0, 0.02, 0, 0.04)], [1, Z]],
      th: { slide: [[0.4, 0], [0.48, -0.013, 's'], [0.6, -0.013], [0.66, 0, 'i']] },
      lh: [[0, { g: [0.07, -0.16, 0.0], f: 'low', h: 'relax' }], [0.3, { on: 'slide', g: [0.0, 0.019, 0.072], f: 'over', h: 'fist' }], [0.62, { on: 'slide', g: [0.0, 0.019, 0.072], f: 'over', h: 'fist' }], [0.74, { g: [0.05, 0.03, 0.1], f: 'over', h: 'relax' }], [0.92, 'r']],
      ev: [[0.03, 'snd', 'draw', 0.4], [0.47, 'snd', 'slideBack', 0.35], [0.66, 'snd', 'slide', 0.4]],
    },
    inspect: { dur: 3.3,
      gun: [[0, Z], [0.12, T6(-0.03, 0.04, 0.06, 0.18, 0.55, 0.62)], [0.32, T6(-0.03, 0.045, 0.065, 0.22, 0.62, 0.66)], [0.46, T6(0.02, 0.03, 0.05, 0.08, -0.5, -1.25)], [0.62, T6(0.02, 0.035, 0.055, 0.12, -0.56, -1.3)], [0.74, T6(0, 0.02, 0.03, 0.38, 0.08, 0.22)], [0.9, T6(0, 0.02, 0.02, 0.32, 0.05, 0.16)], [1, Z]],
      th: { mag: [[0.74, T6()], [0.79, PISTOL_MAG(0.032), 's'], [0.85, PISTOL_MAG(0.032)], [0.89, T6(), 'i']] },
      lh: [[0, 'r'], [0.1, { g: [0.08, -0.1, 0.04], f: 'low', h: 'relax' }], [0.7, { g: [0.06, -0.1, 0.02], f: 'low', h: 'relax' }], [0.77, { on: 'mag', g: [0, -0.016, 0.004], f: 'under', h: 'fist' }], [0.89, { on: 'mag', g: [0, -0.016, 0.004], f: 'under', h: 'fist' }], [1, 'r']],
      ev: [[0.79, 'snd', 'magOut', 0.22], [0.89, 'snd', 'magIn', 0.28]],
    },
  };
  function pistolReload(empty) {
    const hold = { on: 'mag', g: [0, -0.016, 0.004], f: 'under', h: 'fist' };
    const c = {
      gun: [[0, Z], [0.14, T6(-0.05, 0.085, 0.02, 0.2, 0.16, 0.6)], [0.2, T6(-0.05, 0.08, 0.02, 0.16, 0.16, 0.56)], [0.48, T6(-0.055, 0.08, 0.025, 0.17, 0.14, 0.52)],
        [0.53, T6(-0.055, 0.096, 0.025, 0.25, 0.14, 0.5), 'o'], [0.6, T6(-0.045, 0.08, 0.02, 0.17, 0.12, 0.44)]],
      th: { mag: [[0.15, T6()], [0.2, PISTOL_MAG(0.06), 'i'], [0.21, T6(0.06, -0.3, 0.05, 0.5, 0, 0.3), 'k'], [0.3, T6(0.05, -0.22, 0.04, 0.4, 0, 0.25)], [0.44, PISTOL_MAG(0.035), 's'], [0.52, T6(), 'i']] },
      vis: { mag: [[0.2, 0], [0.27, 1]] },
      lh: [[0, 'r'], [0.12, { g: [0.08, -0.17, 0.02], f: 'low', h: 'relax' }], [0.29, hold], [0.52, hold], [0.6, { g: [0.05, -0.1, 0.0], f: 'low', h: 'relax' }]],
      ev: [[0.17, 'snd', 'magOut', 0.5], [0.2, 'drop', 'mag', { v: [0.15, -1.4, 0.25], snd: 'clatter', after: 0.5 }], [0.5, 'snd', 'magIn', 0.6], [0.53, 'kick', 0.004]],
    };
    if (empty) { // then the slide: pulled back an inch further and let go, it slams forward
      const s = { on: 'slide', g: [0.0, 0.017, -0.072], f: 'over', h: 'fist' };
      c.gun.push([0.66, T6(-0.03, 0.06, 0.03, 0.1, -0.08, -0.12)], [0.74, T6(-0.03, 0.056, 0.036, 0.08, -0.1, -0.14)], [0.76, T6(-0.025, 0.066, 0.02, 0.18, -0.06, -0.1), 'o'], [0.9, Z]);
      c.th.slide = [[0.62, 0], [0.7, -0.007, 's'], [0.74, -0.007], [0.745, 0, 'i']];
      c.lh.push([0.66, s], [0.74, s], [0.78, { g: [0.05, 0.06, -0.11], f: 'over', h: 'relax' }, 'o'], [0.94, 'r']);
      c.ev.push([0.74, 'snd', 'slide', 0.65], [0.75, 'kick', 0.006]);
    } else { c.gun.push([0.86, Z]); c.lh.push([0.84, 'r']); }
    return c;
  }

  // ---------- the .44 revolver ----------
  const COCK = T6(0, 0, 0, -0.5); // the hammer back
  DEF.revolver = {
    axes: { crane: 5, cyl: 5 }, // (a plain number turns these round their own z)
    state: (w, A) => ({ cyl: T6(0, 0, 0, 0, 0, A.spin), hammer: COCK }),
    onShot: (w, A) => { A.spinTo += PI / 3; },
    fire: { dur: 0.2, th: { hammer: [[0, T6()], [0.08, T6(0, 0, 0, 0.5), 'o'], [0.35, T6(0, 0, 0, 0.5)], [1, T6()]] } },
    props: () => [['loader', loaderMesh, 'cyl', [0, 0, -0.024]]],
    gf: { loader: true },
    setup: (gun) => regroup(gun.userData.parts && gun.userData.parts.carts),
    reload: { // swing it out, punch the empties out, a speedloader in, flick it shut
      gun: [[0, Z], [0.1, T6(0.0, 0.02, 0.02, 0.1, 0.18, -0.5)], [0.17, T6(0.005, 0.035, 0.03, 0.85, 0.15, -0.65), 'o'], [0.28, T6(0.005, 0.04, 0.03, 0.95, 0.12, -0.6)], [0.34, T6(-0.03, 0.03, -0.03, -0.55, -0.35, -0.45), 's'],
        [0.64, T6(-0.03, 0.032, -0.028, -0.5, -0.35, -0.42)], [0.72, T6(0, 0.01, 0.02, -0.2, 0.05, -0.3)], [0.79, T6(0, 0.018, 0.02, 0.05, 0.02, 0.35), 'o'], [0.86, T6(0, 0.006, 0, 0.02, 0, -0.05)], [1, Z]],
      th: {
        crane: [[0.06, 0], [0.14, -1.45, 'o'], [0.74, -1.45], [0.8, 0, 'i']],
        carts: [[0.2, 0], [0.24, -0.032, 'o'], [0.26, -0.032], [0.5, 0, 'k']],
        loader: [[0.36, T6(0.06, -0.22, -0.16, 0.5, 0, 0)], [0.52, T6(0.0, -0.01, -0.05, 0.1, 0, 0), 's'], [0.58, T6(0, 0, -0.02)], [0.62, T6(), 'i'], [0.68, T6(0, 0, 0, 0, 0, 0.6)]],
        hammer: [[0.84, T6(0, 0, 0, 0.5)], [0.9, T6(), 'o']],
      },
      vis: { carts: [[0.26, 0], [0.69, 1]], loader: [[0.34, 1], [0.69, 0]] },
      lh: [[0, 'r'], [0.1, { g: [0.045, 0.0, 0.03], f: 'side', h: 'relax' }], [0.15, { g: [0.065, 0.02, 0.03], f: 'side', h: 'relax' }], [0.2, { on: 'cyl', g: [0.0, 0.0, 0.05], f: 'mag', h: 'relax' }], [0.26, { on: 'cyl', g: [0.0, 0.0, 0.04], f: 'mag', h: 'relax' }],
        [0.36, { on: 'loader', g: [0.014, 0, -0.018], f: 'side', h: 'fist' }], [0.68, { on: 'loader', g: [0.014, 0, -0.018], f: 'side', h: 'fist' }], [0.74, { g: [0.08, -0.12, 0.0], f: 'low', h: 'relax' }], [0.92, 'r']],
      ev: [[0.08, 'snd', 'cylOut', 0.55], [0.23, 'snd', 'eject', 0.55], [0.26, 'drop', 'carts', { each: true, v: [0.1, -1.0, 0.25], jit: 0.5, spin: 14, snd: 'casings', after: 0.55, vol: 0.3 }], [0.6, 'snd', 'shell', 0.45], [0.63, 'snd', 'shell', 0.4], [0.68, 'snd', 'click', 0.4], [0.79, 'snd', 'cylIn', 0.65], [0.79, 'kick', 0.005], [0.84, 'spin', PI / 3], [0.88, 'snd', 'cock', 0.4]],
    },
    draw: {
      gun: [[0, RAISE(0.05, -0.2, -1.05, -0.1, -0.6)], [0.72, T6(0, 0.006, 0, 0.06, 0, -0.04), 'o'], [1, Z]],
      lh: [[0, { g: [0.07, -0.16, 0.0], f: 'low', h: 'relax' }], [0.5, { g: [0.04, -0.09, 0.0], f: 'low', h: 'relax' }], [0.9, 'r']],
      ev: [[0.05, 'snd', 'draw', 0.4], [0.72, 'snd', 'grip', 0.3]],
    },
    first: { dur: 1.3, // the cylinder spun with the palm, the hammer thumbed back
      gun: [[0, RAISE(0.05, -0.2, -1.05, -0.1, -0.6)], [0.3, T6(0.0, 0.01, 0.015, 0.08, 0.16, -0.35), 'o'], [0.62, T6(0.0, 0.012, 0.015, 0.1, 0.18, -0.4)], [0.78, T6(0, 0.004, 0, 0.03, 0, 0.0)], [1, Z]],
      th: { hammer: [[0.7, T6(0, 0, 0, 0.5)], [0.78, T6(), 'o']] },
      lh: [[0, { g: [0.07, -0.16, 0.0], f: 'low', h: 'relax' }], [0.3, { g: [0.04, 0.03, 0.035], f: 'side', h: 'relax' }], [0.4, { g: [0.035, 0.07, 0.03], f: 'side', h: 'relax' }], [0.48, { g: [0.04, 0.03, 0.035], f: 'side', h: 'relax' }], [0.56, { g: [0.035, 0.07, 0.03], f: 'side', h: 'relax' }], [0.66, { g: [0.06, -0.06, 0.02], f: 'low', h: 'relax' }], [0.92, 'r']],
      ev: [[0.03, 'snd', 'draw', 0.4], [0.36, 'spin', PI * 2], [0.36, 'snd', 'spin', 0.5], [0.52, 'spin', PI * 2], [0.76, 'snd', 'cock', 0.45]],
    },
    inspect: { dur: 3.6, // swung out, turned to look into the chambers, spun, flicked shut
      gun: [[0, Z], [0.1, T6(-0.01, 0.03, 0.05, 0.15, 0.3, -0.55)], [0.2, T6(-0.01, 0.04, 0.06, 0.45, 0.45, -0.85)], [0.42, T6(-0.01, 0.045, 0.065, 0.5, 0.5, -0.9)], [0.55, T6(0.0, 0.03, 0.05, 0.1, 0.2, -0.5)], [0.66, T6(0.01, 0.03, 0.05, 0.05, -0.5, 0.9), 'o'], [0.8, T6(0.01, 0.03, 0.05, 0.08, -0.55, 0.95)], [1, Z]],
      th: { crane: [[0.08, 0], [0.16, -1.45, 'o'], [0.55, -1.45], [0.62, 0, 'i']] },
      lh: [[0, 'r'], [0.08, { g: [0.065, 0.02, 0.03], f: 'side', h: 'relax' }], [0.18, { g: [0.08, -0.08, 0.04], f: 'low', h: 'relax' }], [0.36, { on: 'cyl', g: [0.024, 0.0, 0.0], f: 'side', h: 'relax' }], [0.44, { g: [0.08, -0.1, 0.04], f: 'low', h: 'relax' }], [0.94, 'r']],
      ev: [[0.1, 'snd', 'cylOut', 0.45], [0.38, 'spin', PI * 4], [0.38, 'snd', 'spin', 0.55], [0.6, 'snd', 'cylIn', 0.55], [0.6, 'kick', 0.004]],
    },
  };

  // ---------- the compact SMG ----------
  DEF.smg = {
    reload: (w, A, o) => smgReload(o.empty),
    reloadE: () => smgReload(true),
    draw: {
      gun: [[0, RAISE(0.05, -0.22, -0.95, -0.25, 0.5)], [0.74, T6(0, 0.006, 0, 0.05, 0, 0.03), 'o'], [1, Z]],
      lh: [[0, { g: [0.1, -0.2, 0.12], f: 'low', h: 'relax' }], [0.5, { g: [0.06, -0.1, 0.18], f: 'low', h: 'relax' }], [0.92, 'r']],
      ev: [[0.05, 'snd', 'draw', 0.45], [0.75, 'snd', 'grip', 0.3]],
    },
    first: { dur: 1.25, // a slap on the magazine, then the charging handle pulled and let fly
      gun: [[0, RAISE(0.05, -0.22, -0.95, -0.25, 0.5)], [0.25, T6(0, 0.01, 0.01, 0.05, 0.1, 0.35), 'o'], [0.36, T6(0, 0.02, 0.01, 0.12, 0.1, 0.35), 'o'], [0.42, T6(0, 0.01, 0.01, 0.05, 0.1, 0.3)], [0.55, T6(0.005, 0.015, 0.02, 0.06, -0.1, -0.35)], [0.72, T6(0.005, 0.018, 0.022, 0.08, -0.12, -0.4)], [0.76, T6(0, 0.022, 0.01, 0.14, -0.1, -0.3), 'o'], [0.88, T6(0, 0.004, 0, 0.02, 0, 0)], [1, Z]],
      th: { mag: [[0.33, T6()], [0.36, T6(0, 0.004, 0), 'o'], [0.4, T6()]], chand: [[0.58, 0], [0.7, -0.1, 's'], [0.73, -0.1], [0.75, 0, 'i']] },
      lh: [[0, { g: [0.1, -0.2, 0.12], f: 'low', h: 'relax' }], [0.26, { on: 'mag', g: [0, -0.115, 0.02], f: 'low', h: 'relax' }], [0.34, { on: 'mag', g: [0, -0.125, 0.02], f: 'low', h: 'relax' }], [0.37, { on: 'mag', g: [0, -0.11, 0.02], f: 'low', h: 'relax' }, 'o'],
        [0.56, { on: 'chand', g: [-0.012, 0.012, 0.0], f: 'over', h: 'fist' }], [0.73, { on: 'chand', g: [-0.012, 0.012, 0.0], f: 'over', h: 'fist' }], [0.8, { g: [0.03, 0.06, 0.1], f: 'over', h: 'relax' }], [0.95, 'r']],
      ev: [[0.03, 'snd', 'draw', 0.45], [0.36, 'snd', 'slap', 0.5], [0.62, 'snd', 'slideBack', 0.4], [0.75, 'snd', 'charge', 0.55], [0.76, 'kick', 0.004]],
    },
    inspect: { dur: 3.2,
      gun: [[0, Z], [0.12, T6(-0.02, 0.04, 0.07, 0.15, -0.5, -0.75)], [0.34, T6(-0.02, 0.045, 0.075, 0.18, -0.55, -0.8)], [0.5, T6(0.0, 0.035, 0.06, 0.3, 0.1, 0.5)], [0.66, T6(0.0, 0.035, 0.06, 0.32, 0.12, 0.55)], [0.8, T6(0.01, 0.03, 0.06, 0.1, 0.45, 0.4)], [0.92, T6(0.01, 0.03, 0.05, 0.08, 0.45, 0.4)], [1, Z]],
      th: { mag: [[0.52, T6()], [0.57, DOWN(0.03, 0.15), 's'], [0.62, DOWN(0.03, 0.15)], [0.66, T6(), 'i']] },
      lh: [[0, 'r'], [0.12, 'r'], [0.36, 'r'], [0.48, { on: 'mag', g: [0, -0.09, 0.02], f: 'mag', h: 'fist' }], [0.67, { on: 'mag', g: [0, -0.09, 0.02], f: 'mag', h: 'fist' }], [0.78, 'r']],
      ev: [[0.56, 'snd', 'magOut', 0.25], [0.66, 'snd', 'magIn', 0.3]],
    },
  };
  function smgReload(empty) { // empty: the charging handle locked back first, then slapped down once the new magazine is in
    const hold = { on: 'mag', g: [0, -0.085, 0.022], f: 'mag', h: 'fist' }, ch = { on: 'chand', g: [-0.012, 0.012, 0.0], f: 'over', h: 'fist' };
    const c = { lock: empty, gun: [], th: {}, vis: { mag: [[0.34, 0], [0.4, 1]] }, lh: [[0, 'r']], ev: [] };
    let t0 = 0;
    if (empty) {
      c.gun.push([0, Z], [0.06, T6(0.005, 0.02, 0.02, 0.06, -0.12, -0.35)], [0.12, T6(0.005, 0.02, 0.025, 0.08, -0.14, -0.4)]);
      c.th.chand = [[0.02, 0], [0.08, -0.1, 's'], [0.855, -0.1], [0.865, 0, 'i']]; // locked back until the slap
      c.lh.push([0.05, ch], [0.1, ch]); c.ev.push([0.08, 'snd', 'slideBack', 0.45]); t0 = 0.1;
    } else c.gun.push([0, Z]);
    const s = (t) => t0 + t * (1 - t0) * (empty ? 0.78 : 0.9); // the magazine swap fits in what is left
    c.gun.push([s(0.1), T6(-0.01, 0.0, 0.02, 0.05, 0.1, 0.5)], [s(0.3), T6(-0.015, -0.005, 0.02, 0.0, 0.12, 0.55)], [s(0.6), T6(-0.015, 0.0, 0.025, 0.04, 0.1, 0.5)], [s(0.66), T6(-0.015, 0.012, 0.025, 0.1, 0.1, 0.46), 'o'], [s(0.72), T6(-0.01, 0.004, 0.02, 0.05, 0.08, 0.4)]);
    c.th.mag = [[s(0.14), T6()], [s(0.26), DOWN(0.14, 0.15), 's'], [s(0.3), T6(0.12, -0.3, 0.1, 0.4, 0, 0.6), 'k'], [s(0.4), T6(0.08, -0.26, 0.06, 0.3, 0, 0.4)], [s(0.58), DOWN(0.035, 0.15), 's'], [s(0.65), T6(), 'i']];
    c.vis.mag = [[s(0.3), 0], [s(0.38), 1]];
    c.lh.push([s(0.13), hold], [s(0.28), hold], [s(0.34), { g: [0.12, -0.24, 0.12], f: 'low', h: 'relax' }], [s(0.4), hold], [s(0.65), hold], [s(0.7), { on: 'mag', g: [0, -0.125, 0.025], f: 'low', h: 'relax' }, 'o'], [s(0.74), { on: 'mag', g: [0, -0.11, 0.025], f: 'low', h: 'relax' }]);
    c.ev.push([s(0.15), 'snd', 'magOut', 0.55], [s(0.28), 'drop', 'mag', { v: [0.3, -1.2, 0.3], snd: 'clatter', after: 0.5 }], [s(0.63), 'snd', 'magIn', 0.6], [s(0.7), 'snd', 'slap', 0.45], [s(0.66), 'kick', 0.004]);
    if (empty) { // the HK slap
      c.gun.push([0.84, T6(0.005, 0.018, 0.02, 0.08, -0.12, -0.35)], [0.88, T6(0, 0.026, 0.015, 0.16, -0.1, -0.28), 'o'], [0.97, Z]);
      c.lh.push([0.83, ch], [0.86, ch], [0.9, { g: [0.02, 0.08, 0.1], f: 'over', h: 'relax' }, 'o'], [0.99, 'r']);
      c.ev.push([0.86, 'snd', 'charge', 0.6], [0.87, 'kick', 0.005]);
    } else { c.gun.push([0.95, Z]); c.lh.push([0.9, 'r']); }
    return c;
  }

  // ---------- the pump shotgun ----------
  const SHELL_IN = (dx = 0) => T6(dx, -0.045, -0.03, -0.35); // a shell below the loading port
  DEF.shotgun = {
    restOn: 'pump', // the hand rides the pump
    props: () => [['shell', shellMesh, null, [0, 0.03, 0.1]]],
    fire: { dur: 0.72, // racked: back and forward (in time with the pump sounds the shot already makes, at 0.36 s and 0.52 s)
      gun: [[0, Z], [0.46, Z], [0.6, T6(0, -0.004, -0.008, 0.035, 0, -0.06)], [0.8, T6(0, 0.003, 0.004, 0.025, 0, 0.02)], [1, Z]],
      th: { pump: [[0.48, 0], [0.6, -0.09, 'o'], [0.7, -0.09], [0.8, 0, 'i']] },
    },
    reload: (w, A, o) => shotgunReload(o.empty),
    reloadE: () => shotgunReload(true),
    draw: {
      gun: [[0, RAISE(0.06, -0.22, -0.9, -0.3, 0.45)], [0.75, T6(0, 0.006, 0, 0.05, 0, 0.02), 'o'], [1, Z]],
      lh: [[0, { g: [0.1, -0.22, 0.2], f: 'low', h: 'relax' }], [0.5, { g: [0.06, -0.1, 0.24], f: 'low', h: 'relax' }], [0.92, 'r']],
      ev: [[0.05, 'snd', 'draw', 0.45], [0.75, 'snd', 'grip', 0.3]],
    },
    first: { dur: 1.1, // one-handed? no: a hard rack to say hello
      gun: [[0, RAISE(0.06, -0.22, -0.9, -0.3, 0.45)], [0.32, T6(0, 0.008, 0.01, 0.06, 0.05, 0.1), 'o'], [0.5, T6(0, 0.0, -0.01, 0.12, 0.05, -0.12)], [0.66, T6(0, 0.012, 0.012, 0.0, 0.02, 0.1), 'o'], [0.84, T6(0, 0.004, 0, 0.02, 0, 0)], [1, Z]],
      th: { pump: [[0.36, 0], [0.48, -0.09, 'o'], [0.52, -0.09], [0.64, 0, 'i']] },
      lh: [[0, { g: [0.1, -0.22, 0.2], f: 'low', h: 'relax' }], [0.3, 'r'], [1, 'r']],
      ev: [[0.03, 'snd', 'draw', 0.45], [0.42, 'snd', 'pumpBack', 0.65], [0.62, 'snd', 'pumpFwd', 0.7], [0.64, 'kick', 0.006]],
    },
    inspect: { dur: 3.2,
      gun: [[0, Z], [0.12, T6(-0.03, 0.04, 0.08, 0.12, 0.55, 0.6)], [0.34, T6(-0.03, 0.045, 0.085, 0.15, 0.6, 0.65)], [0.48, T6(0.0, 0.03, 0.06, 0.06, -0.35, -0.6)], [0.62, T6(0.0, 0.035, 0.065, 0.08, -0.38, -0.65)], [0.74, T6(0, 0.02, 0.04, 0.2, 0.05, 0.1)], [0.9, T6(0, 0.015, 0.03, 0.15, 0.0, 0.05)], [1, Z]],
      th: { pump: [[0.74, 0], [0.8, -0.045, 's'], [0.86, -0.045], [0.9, 0, 'i']] },
      lh: [[0, 'r'], [1, 'r']],
      ev: [[0.79, 'snd', 'pumpBack', 0.3], [0.89, 'snd', 'pumpFwd', 0.35]],
    },
  };
  function shotgunReload(empty) { // shells thumbed into the loading port one after another
    const c = { gun: [[0, Z], [0.08, T6(-0.03, 0.02, 0.03, 0.14, 0.1, 0.95)]], th: { shell: [] }, vis: { shell: [] }, lh: [[0, 'r']], ev: [] };
    const n = 3, span = empty ? 0.62 : 0.74;
    for (let i = 0; i < n; i++) {
      const b = 0.08 + (i * span) / n, d = span / n, at = (f) => b + d * f, hold = { on: 'shell', g: [0, -0.009, 0.012], f: 'low', h: 'fist' };
      c.th.shell.push([at(0), T6(0.1, -0.3, -0.05, -0.8)], [at(0.3), T6(0.08, -0.25, -0.05, -0.8), 'k'], [at(0.62), SHELL_IN(), 's'], [at(0.8), T6(0, -0.012, -0.01, -0.12)], [at(0.95), T6(0, 0, 0.02), 'i']);
      c.vis.shell.push([at(0.25), 1], [at(0.97), 0]);
      c.lh.push([at(0.15), { g: [0.12, -0.22, 0.02], f: 'low', h: 'relax' }], [at(0.32), hold], [at(0.8), hold], [at(0.97), { on: 'shell', g: [0, -0.02, 0.0], f: 'low', h: 'relax' }]);
      c.gun.push([at(0.85), T6(-0.03, 0.022, 0.03, 0.15, 0.1, 0.93)], [at(0.95), T6(-0.03, 0.026, 0.03, 0.17, 0.1, 0.92), 'o']);
      c.ev.push([at(0.93), 'snd', 'shell', 0.6]);
    }
    if (empty) { // and racked to chamber one
      c.gun.push([0.74, T6(0, 0.01, 0.02, 0.05, 0.05, 0.2)], [0.84, T6(0, 0.0, 0.0, 0.12, 0.03, -0.08)], [0.92, T6(0, 0.012, 0.01, 0.0, 0.0, 0.06), 'o'], [1, Z]);
      c.th.pump = [[0.76, 0], [0.84, -0.09, 'o'], [0.87, -0.09], [0.93, 0, 'i']];
      c.lh.push([0.76, 'r'], [1, 'r']);
      c.ev.push([0.8, 'snd', 'pumpBack', 0.6], [0.91, 'snd', 'pumpFwd', 0.65], [0.93, 'kick', 0.005]);
    } else { c.gun.push([0.95, Z]); c.lh.push([0.9, 'r']); }
    return c;
  }

  // ---------- the assault rifle ----------
  DEF.rifle = {
    reload: (w, A, o) => rifleReload(o.empty, 'rifle'),
    reloadE: () => rifleReload(true, 'rifle'),
    draw: {
      gun: [[0, RAISE(0.06, -0.24, -0.85, -0.35, 0.5)], [0.75, T6(0, 0.006, 0, 0.05, 0, 0.02), 'o'], [1, Z]],
      lh: [[0, { g: [0.1, -0.22, 0.2], f: 'low', h: 'relax' }], [0.5, { g: [0.06, -0.1, 0.24], f: 'low', h: 'relax' }], [0.92, 'r']],
      ev: [[0.05, 'snd', 'draw', 0.45], [0.75, 'snd', 'grip', 0.3]],
    },
    first: { dur: 1.2, // the charging handle pulled and let ride
      gun: [[0, RAISE(0.06, -0.24, -0.85, -0.35, 0.5)], [0.3, T6(0, 0.01, 0.01, 0.06, 0.0, 0.12), 'o'], [0.5, T6(0.005, 0.02, 0.04, 0.12, -0.08, -0.12)], [0.62, T6(0.005, 0.022, 0.045, 0.14, -0.1, -0.14)], [0.66, T6(0, 0.03, 0.03, 0.2, -0.06, -0.08), 'o'], [0.82, T6(0, 0.004, 0, 0.02, 0, 0)], [1, Z]],
      th: { chand: [[0.48, 0], [0.6, -0.065, 's'], [0.63, -0.065], [0.65, 0, 'i']] },
      lh: [[0, { g: [0.1, -0.22, 0.2], f: 'low', h: 'relax' }], [0.42, { on: 'chand', g: [0.0, 0.012, 0.008], f: 'over', h: 'fist' }], [0.63, { on: 'chand', g: [0.0, 0.012, 0.008], f: 'over', h: 'fist' }], [0.7, { g: [0.04, 0.07, -0.02], f: 'over', h: 'relax' }], [0.92, 'r']],
      ev: [[0.03, 'snd', 'draw', 0.45], [0.55, 'snd', 'slideBack', 0.4], [0.65, 'snd', 'charge', 0.6], [0.66, 'kick', 0.005]],
    },
    inspect: { dur: 3.2,
      gun: [[0, Z], [0.12, T6(-0.03, 0.035, 0.08, 0.12, 0.6, 0.55)], [0.34, T6(-0.03, 0.04, 0.085, 0.15, 0.65, 0.6)], [0.48, T6(0.0, 0.03, 0.07, 0.3, 0.1, 0.5)], [0.66, T6(0.0, 0.03, 0.07, 0.32, 0.12, 0.55)], [0.8, T6(0.01, 0.03, 0.06, 0.06, -0.45, -0.5)], [0.92, T6(0.01, 0.03, 0.05, 0.05, -0.45, -0.5)], [1, Z]],
      th: { mag: [[0.5, T6()], [0.55, DOWN(0.03, 0.2), 's'], [0.6, DOWN(0.03, 0.2)], [0.64, T6(), 'i']] },
      lh: [[0, 'r'], [0.38, 'r'], [0.47, { on: 'mag', g: [0, -0.09, 0.024], f: 'mag', h: 'fist' }], [0.66, { on: 'mag', g: [0, -0.09, 0.024], f: 'mag', h: 'fist' }], [0.76, 'r']],
      ev: [[0.54, 'snd', 'magOut', 0.25], [0.64, 'snd', 'magIn', 0.3]],
    },
  };
  function rifleReload(empty, kind) { // the old magazine stripped out and stowed, a new one seated with a push and a slap; empty: the charging handle
    const hold = { on: 'mag', g: [0, -0.088, 0.024], f: 'mag', h: 'fist' };
    const c = {
      gun: [[0, Z], [0.12, T6(-0.012, -0.004, 0.02, 0.04, 0.14, 0.55)], [0.3, T6(-0.015, -0.01, 0.02, 0.0, 0.15, 0.6)], [0.52, T6(-0.015, 0.0, 0.025, 0.04, 0.13, 0.55)], [0.57, T6(-0.015, 0.016, 0.025, 0.11, 0.13, 0.5), 'o'], [0.63, T6(-0.01, 0.004, 0.02, 0.05, 0.1, 0.42)]],
      th: { mag: [[0.13, T6()], [0.26, DOWN(0.15, 0.18), 's'], [0.33, T6(0.1, -0.34, 0.05, 0.5, 0, 0.5)], [0.34, T6(0.1, -0.34, 0.05, 0.5, 0, 0.5)], [0.42, T6(0.07, -0.25, 0.04, 0.35, 0, 0.35)], [0.5, DOWN(0.035, 0.18), 's'], [0.56, T6(), 'i']] },
      vis: { mag: [[0.32, 0], [0.36, 1]] },
      lh: [[0, 'r'], [0.13, hold], [0.56, hold], [0.62, { on: 'mag', g: [0, -0.13, 0.03], f: 'low', h: 'relax' }, 'o'], [0.66, { on: 'mag', g: [0, -0.115, 0.03], f: 'low', h: 'relax' }]],
      ev: [[0.15, 'snd', 'magOut', 0.55], [0.32, 'snd', 'pouch', 0.35], [0.54, 'snd', 'magIn', 0.6], [0.6, 'snd', 'slap', 0.4], [0.57, 'kick', 0.004]],
    };
    if (empty) {
      const ch = { on: 'chand', g: [0.0, 0.012, 0.008], f: 'over', h: 'fist' };
      c.gun.push([0.72, T6(0.005, 0.02, 0.04, 0.12, -0.08, -0.1)], [0.8, T6(0.005, 0.022, 0.045, 0.14, -0.1, -0.12)], [0.83, T6(0, 0.03, 0.03, 0.2, -0.06, -0.06), 'o'], [0.94, Z]);
      c.th.chand = [[0.7, 0], [0.79, -0.065, 's'], [0.81, -0.065], [0.83, 0, 'i']];
      c.lh.push([0.72, ch], [0.81, ch], [0.86, { g: [0.04, 0.07, -0.02], f: 'over', h: 'relax' }], [0.97, 'r']);
      c.ev.push([0.75, 'snd', 'slideBack', 0.4], [0.83, 'snd', 'charge', 0.6], [0.84, 'kick', 0.005]);
    } else { // a tap on the forward assist
      c.gun.push([0.72, T6(-0.005, 0.01, 0.02, 0.06, 0.05, 0.2)], [0.75, T6(-0.008, 0.012, 0.02, 0.07, 0.05, 0.24), 'o'], [0.9, Z]);
      c.lh.push([0.7, { g: [0.03, 0.074, -0.03], f: 'side', h: 'relax' }], [0.74, { g: [0.024, 0.074, -0.03], f: 'side', h: 'relax' }, 'o'], [0.88, 'r']);
      c.ev.push([0.74, 'snd', 'tap', 0.4]);
    }
    return c;
  }

  // ---------- the battle rifle: a magazine rocked out at the front and rocked back in ----------
  DEF.battle = {
    axes: {},
    reload: (w, A, o) => battleReload(o.empty),
    reloadE: () => battleReload(true),
    draw: DEF.rifle.draw,
    first: { dur: 1.2, // the handle on its right side, pulled from over the top
      gun: [[0, RAISE(0.06, -0.24, -0.85, -0.35, 0.5)], [0.3, T6(0, 0.01, 0.01, 0.06, 0.0, 0.12), 'o'], [0.5, T6(0.008, 0.02, 0.03, 0.1, -0.12, -0.38)], [0.62, T6(0.008, 0.022, 0.035, 0.12, -0.14, -0.42)], [0.66, T6(0, 0.03, 0.02, 0.18, -0.1, -0.3), 'o'], [0.82, T6(0, 0.004, 0, 0.02, 0, 0)], [1, Z]],
      th: { chand: [[0.48, 0], [0.6, -0.08, 's'], [0.63, -0.08], [0.65, 0, 'i']] },
      lh: [[0, { g: [0.1, -0.22, 0.2], f: 'low', h: 'relax' }], [0.42, { on: 'chand', g: [-0.012, 0.012, 0.0], f: 'over', h: 'fist' }], [0.63, { on: 'chand', g: [-0.012, 0.012, 0.0], f: 'over', h: 'fist' }], [0.7, { g: [0.02, 0.08, 0.06], f: 'over', h: 'relax' }], [0.92, 'r']],
      ev: [[0.03, 'snd', 'draw', 0.45], [0.55, 'snd', 'slideBack', 0.4], [0.65, 'snd', 'charge', 0.6], [0.66, 'kick', 0.005]],
    },
    inspect: { dur: 3.3,
      gun: [[0, Z], [0.14, T6(0.0, 0.03, 0.08, 0.1, -0.55, -0.7)], [0.34, T6(0.0, 0.035, 0.085, 0.12, -0.6, -0.75)], [0.5, T6(-0.02, 0.035, 0.07, 0.15, 0.55, 0.65)], [0.68, T6(-0.02, 0.04, 0.075, 0.18, 0.6, 0.7)], [0.82, T6(0, 0.02, 0.05, 0.3, 0.05, 0.2)], [0.92, T6(0, 0.015, 0.04, 0.28, 0.05, 0.18)], [1, Z]],
      th: { mag: [[0.82, T6()], [0.86, T6(0, 0, 0, -0.1), 's'], [0.9, T6(), 'i']] },
      lh: [[0, 'r'], [0.8, { on: 'mag', g: [0, -0.1, 0.026], f: 'mag', h: 'fist' }], [0.91, { on: 'mag', g: [0, -0.1, 0.026], f: 'mag', h: 'fist' }], [1, 'r']],
      ev: [[0.9, 'snd', 'magIn', 0.3]],
    },
  };
  function battleReload(empty) {
    const hold = { on: 'mag', g: [0, -0.08, 0.026], f: 'mag', h: 'fist' }, ROCK = -0.32;
    const c = {
      gun: [[0, Z], [0.1, T6(-0.012, 0.01, 0.02, 0.1, 0.12, 0.5)], [0.3, T6(-0.015, 0.0, 0.02, 0.05, 0.14, 0.55)], [0.52, T6(-0.015, 0.004, 0.025, 0.06, 0.12, 0.5)], [0.58, T6(-0.015, 0.014, 0.025, 0.12, 0.12, 0.46), 'o'], [0.64, T6(-0.01, 0.004, 0.02, 0.06, 0.1, 0.4)]],
      th: { mag: [[0.12, T6()], [0.2, T6(0, -0.004, 0.006, ROCK), 's'], [0.28, T6(0.04, -0.13, 0.04, ROCK - 0.2), 's'], [0.29, T6(0.12, -0.34, 0.06, -0.6), 'k'], [0.4, T6(0.08, -0.26, 0.05, -0.5)], [0.5, T6(0, -0.012, 0.012, ROCK), 's'], [0.57, T6(), 's']] },
      vis: { mag: [[0.29, 0], [0.38, 1]] },
      lh: [[0, 'r'], [0.12, hold], [0.27, hold], [0.33, { g: [0.12, -0.26, 0.12], f: 'low', h: 'relax' }], [0.4, hold], [0.57, hold], [0.63, { on: 'mag', g: [0, -0.12, 0.03], f: 'low', h: 'relax' }]],
      ev: [[0.16, 'snd', 'magOut', 0.55], [0.29, 'drop', 'mag', { v: [0.25, -1.3, 0.2], snd: 'clatter', after: 0.5 }], [0.5, 'snd', 'click', 0.4], [0.56, 'snd', 'magIn', 0.65], [0.58, 'kick', 0.004]],
    };
    if (empty) {
      const ch = { on: 'chand', g: [-0.012, 0.012, 0.0], f: 'over', h: 'fist' };
      c.gun.push([0.72, T6(0.008, 0.02, 0.03, 0.1, -0.12, -0.38)], [0.8, T6(0.008, 0.022, 0.035, 0.12, -0.14, -0.42)], [0.83, T6(0, 0.03, 0.02, 0.18, -0.1, -0.3), 'o'], [0.95, Z]);
      c.th.chand = [[0.7, 0], [0.79, -0.08, 's'], [0.81, -0.08], [0.83, 0, 'i']];
      c.lh.push([0.71, ch], [0.81, ch], [0.86, { g: [0.02, 0.08, 0.06], f: 'over', h: 'relax' }], [0.97, 'r']);
      c.ev.push([0.75, 'snd', 'slideBack', 0.4], [0.83, 'snd', 'charge', 0.6], [0.84, 'kick', 0.005]);
    } else { c.gun.push([0.88, Z]); c.lh.push([0.8, 'r']); }
    return c;
  }

  // ---------- the heavy LMG: the cover up, the box off, a new belt laid in, the cover slammed ----------
  DEF.lmg = {
    axes: { cover: 3 },
    fire: { dur: 0.08, th: { belt: [[0, T6()], [0.3, T6(0.0015, 0.0015, 0), 'o'], [1, T6()]] } },
    reload: {
      gun: [[0, Z], [0.07, T6(-0.01, 0.0, 0.0, 0.03, 0.12, 0.25)], [0.18, T6(-0.012, 0.004, 0.0, 0.05, 0.12, 0.27)], [0.3, T6(-0.02, 0.02, 0.03, 0.05, 0.2, 0.55)], [0.5, T6(-0.02, 0.018, 0.03, 0.05, 0.2, 0.55)], [0.56, T6(-0.02, 0.03, 0.03, 0.1, 0.2, 0.5), 'o'],
        [0.66, T6(-0.012, 0.004, 0.0, 0.05, 0.12, 0.27)], [0.79, T6(-0.012, 0.004, 0.0, 0.05, 0.12, 0.27)], [0.82, T6(-0.012, -0.01, 0.0, -0.02, 0.12, 0.27), 'o'], [0.9, T6(0, 0.006, 0, 0.02, 0, 0)], [1, Z]],
      th: {
        cover: [[0.1, 0], [0.18, 0.85, 'o'], [0.76, 0.85], [0.81, 0, 'i']],
        box: [[0.22, T6()], [0.3, T6(0.03, -0.1, 0.0, 0, 0, 0.3), 's'], [0.31, T6(0.12, -0.36, 0.0, 0, 0, 0.6), 'k'], [0.4, T6(0.1, -0.3, 0.0, 0, 0, 0.5)], [0.52, T6(0.02, -0.04, 0, 0, 0, 0.1), 's'], [0.56, T6(), 'i']],
        belt: [[0.56, T6(0.01, -0.06, 0)], [0.6, T6(0.01, -0.06, 0)], [0.7, T6(), 's']],
      },
      vis: { box: [[0.31, 0], [0.4, 1]], belt: [[0.24, 0], [0.6, 1]] },
      lh: [[0, 'r'], [0.08, { g: [0.035, 0.11, -0.03], f: 'over', h: 'relax' }], [0.12, { on: 'cover', g: [0.03, 0.006, -0.09], f: 'over', h: 'fist' }], [0.19, { on: 'cover', g: [0.03, 0.006, -0.09], f: 'over', h: 'fist' }],
        [0.24, { on: 'box', g: [0.045, -0.04, 0.0], f: 'side', h: 'relax' }], [0.3, { on: 'box', g: [0.045, -0.04, 0.0], f: 'side', h: 'relax' }], [0.35, { g: [0.12, -0.25, 0.1], f: 'low', h: 'relax' }], [0.4, { on: 'box', g: [0.045, -0.04, 0.0], f: 'side', h: 'relax' }], [0.56, { on: 'box', g: [0.045, -0.04, 0.0], f: 'side', h: 'relax' }],
        [0.6, { on: 'belt', g: [0.005, 0.02, 0.0], f: 'pinch', h: 'fist' }], [0.7, { on: 'belt', g: [0.005, 0.03, 0.0], f: 'pinch', h: 'fist' }], [0.75, { on: 'cover', g: [0.0, 0.01, -0.1], f: 'over', h: 'relax' }], [0.81, { on: 'cover', g: [0.0, 0.012, -0.1], f: 'over', h: 'relax' }], [0.9, 'r']],
      ev: [[0.15, 'snd', 'coverOpen', 0.6], [0.28, 'snd', 'boxOut', 0.55], [0.31, 'drop', 'box', { v: [0.4, -1.0, 0.1], spin: 3, snd: 'thud', after: 0.45, vol: 0.4 }], [0.55, 'snd', 'boxIn', 0.6], [0.56, 'kick', 0.005], [0.64, 'snd', 'belt', 0.55], [0.81, 'snd', 'coverClose', 0.7], [0.82, 'kick', 0.01]],
    },
    draw: {
      gun: [[0, RAISE(0.08, -0.26, -0.75, -0.4, 0.45)], [0.7, T6(0, -0.004, 0, 0.0, 0, 0.02), 'o'], [0.85, T6(0, 0.004, 0, 0.03, 0, 0)], [1, Z]],
      lh: [[0, { g: [0.1, -0.24, 0.22], f: 'low', h: 'relax' }], [0.55, { g: [0.06, -0.1, 0.25], f: 'low', h: 'relax' }], [0.95, 'r']],
      ev: [[0.05, 'snd', 'draw', 0.5], [0.72, 'snd', 'heavy', 0.4]],
    },
    first: { dur: 1.35, // heaved up off the hip, and a fist on the cover to be sure
      gun: [[0, RAISE(0.1, -0.3, -0.6, -0.55, 0.6)], [0.35, T6(0.01, -0.01, 0.01, -0.06, 0.05, 0.1), 'o'], [0.45, T6(0, 0.01, 0.0, 0.05, 0, 0.02)], [0.58, T6(0, 0.01, 0.01, 0.06, 0.02, 0.06)], [0.62, T6(0, -0.004, 0.01, -0.02, 0.02, 0.06), 'o'], [0.8, T6(0, 0.003, 0, 0.02, 0, 0)], [1, Z]],
      lh: [[0, { g: [0.1, -0.24, 0.22], f: 'low', h: 'relax' }], [0.4, 'r'], [0.5, { on: 'cover', g: [0.0, 0.03, -0.08], f: 'over', h: 'fist' }], [0.6, { on: 'cover', g: [0.0, 0.016, -0.08], f: 'over', h: 'fist' }, 'i'], [0.68, { on: 'cover', g: [0.0, 0.03, -0.08], f: 'over', h: 'fist' }], [0.9, 'r']],
      ev: [[0.03, 'snd', 'draw', 0.5], [0.38, 'snd', 'heavy', 0.45], [0.6, 'snd', 'thud', 0.4], [0.6, 'kick', 0.006]],
    },
    inspect: { dur: 3.6,
      gun: [[0, Z], [0.12, T6(-0.02, 0.04, 0.06, 0.15, 0.3, 0.3)], [0.4, T6(-0.02, 0.045, 0.065, 0.18, 0.32, 0.32)], [0.55, T6(0.0, 0.03, 0.06, 0.06, -0.45, -0.45)], [0.75, T6(0.0, 0.035, 0.06, 0.08, -0.5, -0.5)], [0.9, T6(0, 0.01, 0.02, 0.03, 0, 0)], [1, Z]],
      th: { cover: [[0.14, 0], [0.22, 0.55, 'o'], [0.36, 0.55], [0.42, 0, 'i']] },
      lh: [[0, 'r'], [0.1, { on: 'cover', g: [0.03, 0.006, -0.09], f: 'over', h: 'fist' }], [0.4, { on: 'cover', g: [0.03, 0.006, -0.09], f: 'over', h: 'fist' }], [0.5, 'r']],
      ev: [[0.18, 'snd', 'coverOpen', 0.4], [0.42, 'snd', 'coverClose', 0.5]],
    },
  };

  // ---------- the double barrel: the lever, the break, the shells over your shoulder, two more, snapped shut ----------
  DEF.dbarrel = {
    axes: { barrels: 3, lever: 4 },
    restOn: 'barrels', // the hand under the forend goes with the barrels
    setup: (gun) => regroup(gun.userData.parts && gun.userData.parts.shells),
    state: (w, A) => ({ hamR: w.mag < 2 && !A.past('reload', 0.8) ? T6(0, 0, 0, 0.55) : null, hamL: w.mag < 1 && !A.past('reload', 0.86) ? T6(0, 0, 0, 0.55) : null }),
    props: () => [['pair', () => { const g = new THREE.Group(); for (const s of [-1, 1]) { const m = shellMesh(); m.position.x = s * 0.0125; g.add(m); } return g; }, 'barrels', [0, 0.016, 0.0095]]],
    reload: {
      gun: [[0, Z], [0.06, T6(-0.02, 0.04, 0.0, 0.04, 0.02, 0.05)], [0.15, T6(-0.035, 0.075, -0.01, -0.3, 0.08, 0.2), 'o'], [0.2, T6(-0.035, 0.072, -0.01, -0.34, 0.08, 0.2)], [0.23, T6(-0.035, 0.1, -0.01, 0.25, 0.06, 0.12), 'o'], [0.3, T6(-0.035, 0.08, -0.01, -0.28, 0.08, 0.2)],
        [0.6, T6(-0.035, 0.08, -0.01, -0.3, 0.08, 0.22)], [0.66, T6(-0.035, 0.074, -0.01, -0.34, 0.07, 0.2)], [0.7, T6(-0.025, 0.07, 0.0, 0.22, 0.03, 0.06), 'o'], [0.78, T6(0, 0.02, 0.0, 0.04, 0, 0)], [0.88, T6(0, 0.01, 0.01, 0.05, 0.03, -0.1)], [1, Z]],
      th: {
        lever: [[0.02, 0], [0.07, 0.55, 'o'], [0.7, 0.55], [0.71, 0, 'i']],
        barrels: [[0.07, 0], [0.15, 0.62, 'o'], [0.66, 0.62], [0.71, 0, 'i']],
        shells: [[0.18, 0], [0.21, -0.014, 'o'], [0.22, -0.014], [0.45, 0, 'k']],
        pair: [[0.32, T6(0.06, -0.22, -0.16, -0.6)], [0.5, T6(0, -0.004, -0.07, -0.1), 's'], [0.55, T6(0, 0, -0.03)], [0.6, T6(), 'i']],
        hamR: [[0.78, T6(0, 0, 0, 0.0)], [0.8, T6(0, 0, 0, -0.15), 'o'], [0.82, T6()]], hamL: [[0.84, T6(0, 0, 0, 0)], [0.86, T6(0, 0, 0, -0.15), 'o'], [0.88, T6()]],
      },
      vis: { shells: [[0.23, 0], [0.6, 1]], pair: [[0.3, 1], [0.6, 0]] },
      lh: [[0, 'r'], [0.22, 'r'], [0.3, { g: [0.1, -0.24, 0.0], f: 'low', h: 'relax' }], [0.36, { on: 'pair', g: [0.0, -0.016, 0.012], f: 'low', h: 'fist' }], [0.6, { on: 'pair', g: [0.0, -0.016, 0.012], f: 'low', h: 'fist' }], [0.66, 'r'], [1, 'r']],
      ev: [[0.05, 'snd', 'lever', 0.5], [0.1, 'snd', 'breakOpen', 0.65], [0.22, 'drop', 'shells', { each: true, v: [-0.4, 1.3, 1.2], jit: 0.4, spin: 16, snd: 'casings', after: 0.6, vol: 0.25 }], [0.22, 'snd', 'eject', 0.5], [0.55, 'snd', 'shell', 0.5], [0.59, 'snd', 'shell', 0.5], [0.7, 'snd', 'snapShut', 0.75], [0.71, 'kick', 0.01], [0.8, 'snd', 'cock', 0.4], [0.86, 'snd', 'cock', 0.4]],
    },
    draw: {
      gun: [[0, RAISE(0.06, -0.24, -0.9, -0.3, 0.4)], [0.75, T6(0, 0.006, 0, 0.05, 0, 0.02), 'o'], [1, Z]],
      lh: [[0, { g: [0.1, -0.24, 0.18], f: 'low', h: 'relax' }], [0.5, { g: [0.06, -0.1, 0.2], f: 'low', h: 'relax' }], [0.92, 'r']],
      ev: [[0.05, 'snd', 'draw', 0.45], [0.75, 'snd', 'grip', 0.3]],
    },
    first: { dur: 1.15, // carried in broken open and snapped shut with a flick of the wrist
      gun: [[0, RAISE(0.06, -0.24, -0.9, -0.3, 0.4)], [0.36, T6(0, 0.004, 0.02, -0.25, 0.05, 0.12), 'o'], [0.5, T6(0, 0.0, 0.025, -0.3, 0.05, 0.12)], [0.56, T6(0, 0.03, 0.015, 0.22, 0.02, 0.05), 'o'], [0.72, T6(0, 0.006, 0, 0.03, 0, 0)], [1, Z]],
      th: { barrels: [[0, 0.62], [0.5, 0.62], [0.55, 0, 'i']], lever: [[0, 0.55], [0.54, 0.55], [0.55, 0, 'i']] },
      lh: [[0, { g: [0.1, -0.24, 0.18], f: 'low', h: 'relax' }], [0.35, 'r'], [1, 'r']],
      ev: [[0.03, 'snd', 'draw', 0.45], [0.55, 'snd', 'snapShut', 0.75], [0.56, 'kick', 0.008]],
    },
    inspect: { dur: 3.3, // broken open to look at the brass, snapped shut
      gun: [[0, Z], [0.12, T6(-0.02, 0.03, 0.06, 0.1, 0.5, 0.5)], [0.3, T6(-0.02, 0.035, 0.065, 0.12, 0.55, 0.55)], [0.4, T6(0, 0.02, 0.05, -0.3, 0.1, 0.2)], [0.62, T6(0, 0.025, 0.055, -0.35, 0.12, 0.25)], [0.68, T6(0, 0.03, 0.03, 0.2, 0.02, 0.05), 'o'], [0.84, T6(0.0, 0.02, 0.04, 0.05, -0.4, -0.4)], [0.94, T6(0.0, 0.02, 0.04, 0.05, -0.4, -0.4)], [1, Z]],
      th: { lever: [[0.36, 0], [0.4, 0.55, 'o'], [0.67, 0.55], [0.68, 0, 'i']], barrels: [[0.4, 0], [0.46, 0.5, 'o'], [0.64, 0.5], [0.68, 0, 'i']] },
      lh: [[0, 'r'], [1, 'r']],
      ev: [[0.39, 'snd', 'lever', 0.4], [0.43, 'snd', 'breakOpen', 0.5], [0.68, 'snd', 'snapShut', 0.6], [0.69, 'kick', 0.006]],
    },
  };

  // ---------- the marksman rifle: the bolt worked after every shot ----------
  const BOLT = { up: T6(0, 0, 0, 0, 0, 1.1), back: T6(0, 0, -0.075, 0, 0, 1.1) };
  const KNOB = { on: 'bolt', g: [0.056, -0.018, 0.0], f: 'pinch', h: 'fist' };
  function boltCycle(t0, t1, quiet) { // the left hand works the bolt between t0 and t1 (bolt keys, hand keys, gun keys, sounds)
    const at = (f) => t0 + (t1 - t0) * f;
    return {
      th: [[at(0.18), T6()], [at(0.32), BOLT.up, 'o'], [at(0.5), BOLT.back, 's'], [at(0.58), BOLT.back], [at(0.74), BOLT.up, 'i'], [at(0.84), T6(), 'o']],
      lh: [[at(0.0), 'r'], [at(0.17), KNOB], [at(0.86), KNOB], [at(1), 'r']],
      gun: [[at(0.0), Z], [at(0.2), T6(0.004, -0.008, 0.012, -0.05, 0.08, -0.22)], [at(0.6), T6(0.006, -0.01, 0.016, -0.06, 0.1, -0.26)], [at(0.86), T6(0.003, -0.006, 0.01, -0.03, 0.06, -0.18)], [at(1), Z]],
      ev: quiet ? [] : [[at(0.3), 'snd', 'boltOpen', 0.55], [at(0.72), 'snd', 'boltClose', 0.6]],
    };
  }
  DEF.sniper = {
    fire: (() => { const b = boltCycle(0.276, 0.9, true); return { dur: 1.05, th: { bolt: b.th }, lh: b.lh, gun: b.gun }; })(),
    reload: (() => {
      const hold = { on: 'mag', g: [0, -0.04, 0.028], f: 'mag', h: 'fist' }, b = boltCycle(0.58, 0.98);
      return {
        gun: [[0, Z], [0.1, T6(-0.01, 0.0, 0.02, 0.04, 0.12, 0.42)], [0.5, T6(-0.012, 0.004, 0.025, 0.05, 0.12, 0.45)], [0.54, T6(-0.012, 0.016, 0.025, 0.11, 0.12, 0.42), 'o'], [0.58, Z]].concat(b.gun.slice(1)),
        th: { mag: [[0.1, T6()], [0.2, DOWN(0.07), 's'], [0.27, T6(0.1, -0.3, 0.02, 0.4, 0, 0.4)], [0.36, T6(0.06, -0.22, 0.02, 0.3, 0, 0.3)], [0.47, DOWN(0.03), 's'], [0.53, T6(), 'i']], bolt: b.th },
        vis: { mag: [[0.26, 0], [0.34, 1]] },
        lh: [[0, 'r'], [0.1, hold], [0.22, hold], [0.28, { g: [0.12, -0.24, 0.08], f: 'low', h: 'relax' }], [0.36, hold], [0.53, hold]].concat(b.lh.slice(1)),
        ev: [[0.12, 'snd', 'magOut', 0.5], [0.26, 'snd', 'pouch', 0.3], [0.51, 'snd', 'magIn', 0.6], [0.54, 'kick', 0.004]].concat(b.ev),
      };
    })(),
    draw: DEF.rifle.draw,
    first: (() => { const b = boltCycle(0.3, 0.95); return { dur: 1.5,
      gun: [[0, RAISE(0.06, -0.24, -0.85, -0.35, 0.5)], [0.3, Z, 'o']].concat(b.gun.slice(1)), th: { bolt: b.th },
      lh: [[0, { g: [0.1, -0.22, 0.2], f: 'low', h: 'relax' }], [0.28, 'r']].concat(b.lh.slice(1)), ev: [[0.03, 'snd', 'draw', 0.45]].concat(b.ev) }; })(),
    inspect: { dur: 3.4, // the bolt eased open to look at the round in the chamber, the scope turned to the light
      gun: [[0, Z], [0.12, T6(-0.02, 0.03, 0.08, 0.1, 0.55, 0.45)], [0.3, T6(-0.02, 0.035, 0.085, 0.12, 0.6, 0.5)], [0.42, T6(0.004, -0.004, 0.03, -0.02, 0.1, -0.3)], [0.66, T6(0.006, -0.006, 0.035, -0.03, 0.12, -0.34)], [0.82, T6(0.01, 0.03, 0.06, 0.08, -0.45, -0.45)], [0.94, T6(0.01, 0.03, 0.06, 0.08, -0.45, -0.45)], [1, Z]],
      th: { bolt: [[0.44, T6()], [0.5, BOLT.up, 'o'], [0.56, T6(0, 0, -0.035, 0, 0, 1.1), 's'], [0.62, T6(0, 0, -0.035, 0, 0, 1.1)], [0.66, BOLT.up, 'i'], [0.7, T6(), 'o']] },
      lh: [[0, 'r'], [0.4, 'r'], [0.46, KNOB], [0.7, KNOB], [0.78, 'r']],
      ev: [[0.49, 'snd', 'boltOpen', 0.35], [0.66, 'snd', 'boltClose', 0.4]],
    },
  };
})(window.SS = window.SS || {});
