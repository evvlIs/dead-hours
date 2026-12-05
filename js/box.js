// DEAD HOURS — the Mystery Box. Spend points at the box: the lid creaks open, a warped music box plays and guns flicker
// above it faster than you can read them, slowing down until one stays. Take it before it sinks back into the box.
// Sometimes a grinning doll pops out instead: you get your points back and the box vanishes to another spot on the map.
// In co-op the player who opens it rolls the result and tells everyone, so all players see the same show.
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand, S = 2;
  const clamp01 = (t) => Math.min(1, Math.max(0, t));
  const ease = (t) => 1 - Math.pow(1 - clamp01(t), 3);
  const OPEN = 0.55, CYCLE = 4.2, READY = 12, CLOSE = 0.6, DOLL = 6.2;
  const BW = 1.5, BH = 0.62, BD = 0.72;
  // what this box can give: the standard pool plus the wonder weapon of the current map (only ever found here)
  SS.boxPool = (g) => { const p = Object.assign({}, SS.BOX.pool), w = SS.wonderFor(g.map.id); if (w) p[w] = SS.BOX.wonder; return p; };

  // dark weathered planks, iron bands, rivets, old blood and two painted question marks (glowing in the emissive copy)
  function chestTex(glow) {
    return SS.tex(256, 128, (x, w, h) => {
      if (glow) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); }
      else {
        x.fillStyle = '#24160f'; x.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 21) { x.fillStyle = `rgb(${rand(38, 58) | 0},${rand(24, 34) | 0},${rand(16, 22) | 0})`; x.fillRect(0, y, w, 19); x.fillStyle = 'rgba(0,0,0,0.65)'; x.fillRect(0, y + 19, w, 2); }
        for (let i = 0; i < 50; i++) { x.strokeStyle = 'rgba(0,0,0,0.22)'; x.beginPath(); const y = rand(0, h); x.moveTo(0, y); x.lineTo(w, y + rand(-3, 3)); x.stroke(); }
        x.fillStyle = '#34343a'; x.fillRect(0, 0, w, 9); x.fillRect(0, h - 9, w, 9); x.fillRect(w * 0.06, 0, 11, h); x.fillRect(w * 0.94 - 11, 0, 11, h);
        x.fillStyle = '#5a5a62'; for (const bx of [w * 0.06 + 5.5, w * 0.94 - 5.5]) for (let y = 16; y < h; y += 24) { x.beginPath(); x.arc(bx, y, 2.6, 0, 7); x.fill(); }
        for (let i = 0; i < 5; i++) { x.fillStyle = `rgba(70,0,0,${rand(0.4, 0.8)})`; x.beginPath(); x.ellipse(rand(0, w), rand(0, h), rand(4, 14), rand(3, 9), rand(0, 3), 0, 7); x.fill(); }
      }
      x.font = 'bold 80px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = glow ? '#ff2a3a' : '#5a0a10';
      x.fillText('?', w * 0.3, h * 0.56); x.fillText('?', w * 0.7, h * 0.56);
    });
  }

  class MysteryBox {
    constructor(g) {
      this.g = g; this.state = 'idle'; this.t = 0; this.clock = 0; this.uses = 0; this.near = false;
      this.spots = g.boxSpots.map(({ c, r }) => ({ c, r, ry: this.facing(c, r) }));
      const st = g.start, d = (s) => Math.hypot(s.c - st.c, s.r - st.r);
      this.spot = this.spots.reduce((b, s, i) => (d(s) < d(this.spots[b]) ? i : b), 0); // starts next to the players
      this.build();
      this.place(this.spot);
    }
    // turn the box so its back is against the nearest wall
    facing(c, r) {
      const g = this.g, wall = (cc, rr) => '#hjkg'.includes(g.tile(cc, rr));
      if (wall(c, r - 1)) return 0;
      if (wall(c, r + 1)) return Math.PI;
      if (wall(c - 1, r)) return Math.PI / 2;
      if (wall(c + 1, r)) return -Math.PI / 2;
      return 0;
    }
    build() {
      const g = this.g, root = this.root = new THREE.Group();
      const mat = SS.std(0xffffff, chestTex(false), 0.8, { emissive: 0xffffff, emissiveMap: chestTex(true), emissiveIntensity: 1 });
      this.mat = mat;
      const body = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, BD).translate(0, BH / 2 + 0.06, 0), mat); body.castShadow = true; body.receiveShadow = true; root.add(body);
      const iron = SS.std(0x2a2a2e, null, 0.4, { metalness: 0.7 });
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), iron); f.position.set(a * (BW / 2 - 0.06), 0.04, b * (BD / 2 - 0.06)); root.add(f); }
      // the lid hinges at the back edge
      this.lid = new THREE.Group(); this.lid.position.set(0, BH + 0.06, -BD / 2); root.add(this.lid);
      const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(BW + 0.04, 0.1, BD + 0.04).translate(0, 0.05, BD / 2), mat); lidMesh.castShadow = true; this.lid.add(lidMesh);
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.04), SS.std(0x8a7030, null, 0.3, { metalness: 0.8 })); lock.position.set(0, -0.02, BD + 0.03); this.lid.add(lock);
      // light inside: a sickly violet glow that floods out when it opens
      this.glowMat = new THREE.MeshBasicMaterial({ color: 0xc040ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(BW - 0.12, BD - 0.12).rotateX(-Math.PI / 2), this.glowMat); glow.position.y = BH + 0.04; root.add(glow);
      this.light = new THREE.PointLight(0xb040ff, 0.7, 7, 2); this.light.position.set(0, 1.1, 0.3); g.scene.add(this.light); // in the scene, not the root: hiding the box must not change the light count (that recompiles every shader and freezes the game)
      // a tall faint beam so you can find the box from across the map
      this.beamMat = new THREE.MeshBasicMaterial({ color: 0xa030ff, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.6, 18, 16, 1, true), this.beamMat); beam.position.y = 9; root.add(beam); this.beam = beam;
      // a floating red question mark
      const qTex = SS.tex(64, 64, (x, s) => { x.font = 'bold 56px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#ff0020'; x.shadowBlur = 12; x.fillStyle = '#ff4050'; x.fillText('?', s / 2, s / 2 + 3); });
      this.q = new THREE.Sprite(new THREE.SpriteMaterial({ map: qTex, transparent: true, depthWrite: false, fog: false })); this.q.scale.setScalar(0.55); this.q.position.y = 1.5; root.add(this.q);
      const wax = SS.std(0xd8d0b8, null, 0.7), flameMat = new THREE.MeshBasicMaterial({ color: 0xffb040 });
      this.flames = [];
      for (const [a, b, hh] of [[-0.98, 0.32, 0.26], [-1.05, -0.05, 0.16], [0.98, 0.36, 0.2], [1.02, -0.12, 0.3]]) { // melted candles on the floor around it
        const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, hh, 8), wax); cd.position.set(a, hh / 2, b);
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 6), flameMat); fl.position.set(a, hh + 0.045, b);
        root.add(cd, fl); this.flames.push({ fl, cd, ph: rand(0, 6) });
      }
      // what floats out of the box: every possible gun (for the spin) and a doll
      this.disp = new THREE.Group(); this.disp.position.y = 0.6; this.disp.visible = false; root.add(this.disp);
      this.models = {};
      for (const type of Object.keys(SS.boxPool(g))) { // every gun it can give, including this map's wonder weapon
        const m = SS.buildGun(type, 0); m.rotation.y = Math.PI / 2; m.scale.setScalar(1.45); m.visible = false; this.disp.add(m); this.models[type] = m;
      }
      this.doll = this.buildDoll(); this.doll.visible = false; this.disp.add(this.doll);
      this.ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      this.ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.46, 32), this.ringMat); this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = -0.12; this.disp.add(this.ring);
      g.scene.add(root);
    }
    // a cracked porcelain doll with a stitched grin
    buildDoll() {
      const d = new THREE.Group(), porc = SS.std(0xf0e6dc, null, 0.3), dark = new THREE.MeshBasicMaterial({ color: 0x050202 });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 14), porc); head.position.y = 0.2; d.add(head);
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8).scale(1, 1.2, 0.5), dark); eye.position.set(s * 0.055, 0.23, 0.13); d.add(eye);
        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2020 })); glint.position.set(s * 0.055, 0.23, 0.15); d.add(glint);
        const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.025, 12), new THREE.MeshBasicMaterial({ color: 0xe87890 })); cheek.position.set(s * 0.085, 0.17, 0.128); cheek.rotation.y = s * 0.55; d.add(cheek);
        const curl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8).scale(0.8, 1.6, 0.8), SS.std(0x2a1408, null, 0.7)); curl.position.set(s * 0.14, 0.14, -0.03); d.add(curl);
      }
      const grin = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 16, Math.PI), new THREE.MeshBasicMaterial({ color: 0x8a0010 })); grin.rotation.z = Math.PI; grin.position.set(0, 0.165, 0.128); d.add(grin);
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.158, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), SS.std(0x2a1408, null, 0.7)); hair.position.y = 0.21; hair.rotation.x = -0.3; d.add(hair);
      const bow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6).scale(1.6, 0.8, 0.6), SS.std(0x7a1020, null, 0.6)); bow.position.set(0.07, 0.35, 0.02); d.add(bow);
      const dress = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.32, 14), SS.std(0xffffff, SS.fabricTex(0xb88aa0, 'lace', 1.2), 0.9)); dress.position.y = -0.06; d.add(dress);
      for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.2, 6), porc); arm.position.set(s * 0.13, 0.06, 0.02); arm.rotation.z = s * -2.3; d.add(arm); }
      return d;
    }
    place(i) {
      const s = this.spots[i]; this.spot = i;
      this.root.position.set(s.c * S, 0, s.r * S); this.root.rotation.set(0, s.ry, 0); this.root.scale.setScalar(1); this.root.visible = true;
    }
    get pos() { return this.root.position; }
    sound() { return { x: this.pos.x, y: 1, z: this.pos.z }; }

    // ---------- local player ----------
    prompt() {
      const g = this.g, cost = SS.BOX.cost;
      if (this.state === 'idle') return g.points >= cost ? `<kbd>E</kbd> Mystery Box <b>${cost}</b> <span>points — random weapon</span>` : `Mystery Box <b style="color:#ff5a5a">${cost}</b> <span>points needed · you have ${g.points}</span>`;
      if (this.state === 'ready' && this.owner === g.myId) {
        const r = this.res, d = SS.WEAPONS[r.w], rar = SS.RARITY[r.r];
        if (d.wonder) return `<kbd>E</kbd> Take <b style="color:${SS.css(d.color)}">✦ ${d.name} ✦</b> <span>WONDER WEAPON · ${Math.ceil(READY - this.t)}s</span>`;
        return `<kbd>E</kbd> Take <b style="color:${SS.css(rar.color)}">${rar.name} ${d.name}</b> <span>DMG ${Math.round(d.dmg * rar.mult)}${d.pellets > 1 ? '×' + d.pellets : ''} · ${Math.ceil(READY - this.t)}s</span>`;
      }
      if (this.state === 'open') return '<span>The box is choosing…</span>';
      return '';
    }
    interact() {
      const g = this.g, cost = SS.BOX.cost;
      if (this.state === 'ready' && this.owner === g.myId) { this.take(); return; }
      if (this.state !== 'idle') return;
      if (g.points < cost) { SS.Audio.deny(); g.toast(`You need ${cost} points — kill more zombies`); return; }
      g.points -= cost;
      const r = this.roll(), m = { t: 'box', a: 'o', by: g.myId, w: r.w, r: r.r, d: r.doll ? 1 : 0, mv: r.mv };
      if (g.net) g.net.send(m);
      this.start(m);
    }
    roll() {
      const g = this.g, have = g.player.weapons.filter(Boolean).map((w) => w.type);
      let pool = Object.entries(SS.boxPool(g)).filter(([t]) => !have.includes(t)); // never the gun you already carry
      if (!pool.length) pool = Object.entries(SS.boxPool(g));
      let x = Math.random() * pool.reduce((a, [, w]) => a + w, 0), w = pool[0][0];
      for (const [t, wt] of pool) { x -= wt; if (x <= 0) { w = t; break; } }
      const r = SS.WEAPONS[w].wonder ? 0 : Math.min(4, Math.max(1, SS.rollRarity(g.wave + 4, 1)));
      const doll = this.spots.length > 1 && this.uses >= 3 && Math.random() < 0.2;
      let mv = this.spot;
      if (doll) { do { mv = Math.floor(Math.random() * this.spots.length); } while (mv === this.spot); }
      return { w, r, doll, mv };
    }
    take() {
      const g = this.g, r = this.res;
      g.giveWeapon({ type: r.w, rar: r.r });
      g.toast(SS.wname(r.w, r.r));
      if (g.net) g.net.send({ t: 'box', a: 't', by: g.myId });
      this.close();
    }
    onNet(m) {
      if (m.a === 'o') this.start(m);
      else if (m.a === 't' && this.state === 'ready') this.close();
    }

    // ---------- the show (runs on every client) ----------
    start(m) {
      const g = this.g;
      this.res = m; this.owner = m.by; this.state = 'open'; this.t = 0; this.uses++; this.swapT = 0; this.cur = null;
      if (this.final) { this.disp.remove(this.final); this.final = null; }
      if (!m.d) { this.final = SS.buildGun(m.w, m.r); this.final.rotation.y = Math.PI / 2; this.final.scale.setScalar(1.45); this.final.visible = false; this.disp.add(this.final); this.ringMat.color.setHex(SS.wcolor(m.w, m.r)); }
      this.disp.visible = false; this.disp.position.y = 0.55; this.doll.visible = false; this.doll.scale.setScalar(0.01); this.ringMat.opacity = 0;
      SS.Audio.boxOpen(this.sound()); SS.Audio.musicBox(this.sound());
      const top = new V3(this.pos.x, BH + 0.1, this.pos.z);
      g.fx.dirtBurst(top, 26);
      if (m.by === g.myId) g.message('', 'The box is choosing…');
    }
    showModel(type) {
      if (this.cur) this.cur.visible = false;
      this.cur = type ? this.models[type] : null;
      if (this.cur) this.cur.visible = true;
    }
    reveal() {
      const g = this.g, m = this.res;
      this.showModel(null);
      if (m.d) { // the doll: refund, laugh, and the box leaves
        this.state = 'doll'; this.t = 0; this.doll.visible = true;
        SS.Audio.dollLaugh(this.sound());
        if (m.by === g.myId) { g.points += SS.BOX.cost; g.message('BYE BYE', 'The box moved. Your points came back.', true); }
        else g.message('', 'The box is moving...');
        return;
      }
      this.state = 'ready'; this.t = 0; this.final.visible = true;
      SS.Audio.boxReveal(this.sound());
      const wd = SS.WEAPONS[m.w];
      if (wd.wonder) { // the jackpot: a choir, a burst of its color, and everyone hears about it
        if (SS.Audio.wonderReveal) SS.Audio.wonderReveal(this.sound());
        if (g.wonder) g.wonder.burst(new V3(this.pos.x, this.disp.position.y + 0.2, this.pos.z), wd.color, 50, 3.5, 0.3, 1.1);
        g.message('✦ WONDER WEAPON ✦', m.by === g.myId ? `${wd.name} — ${wd.desc}` : `Someone found the ${wd.name}`, true);
      }
      for (let i = 0; i < 14; i++) g.fx.sparks.emit(new V3(this.pos.x, this.disp.position.y + 0.1, this.pos.z), new V3(rand(-2, 2), rand(1, 3.5), rand(-2, 2)), rand(0.3, 0.7), 0.02, 0.4);
    }
    close() { this.state = 'close'; this.t = 0; if (this.final) this.final.visible = false; this.disp.visible = false; }

    update(dt) {
      const g = this.g; this.t += dt; this.clock += dt;
      for (const m of [this.cur, this.final]) if (m && m.visible && m.userData.tick) m.userData.tick(dt, this.clock); // animated wonder models
      for (const f of this.flames) { f.ph += dt * 9; f.fl.scale.set(1, 0.8 + Math.sin(f.ph) * 0.2 + Math.random() * 0.1, 1); }
      const st = this.state;
      let lid = 0, glow = 0.12 + Math.sin(this.clock * 2.2) * 0.05;
      if (st === 'idle') {
        this.q.visible = true; this.q.position.y = 1.5 + Math.sin(this.clock * 2) * 0.08; this.q.material.rotation = Math.sin(this.clock * 1.3) * 0.15;
        this.beamMat.opacity = 0.13 + Math.sin(this.clock * 1.7) * 0.03;
        this.mat.emissiveIntensity = 0.75 + Math.sin(this.clock * 3) * 0.25;
      } else this.q.visible = false;
      if (st === 'open') {
        lid = ease(this.t / OPEN); glow = 0.2 + 0.7 * lid;
        const c = this.t - OPEN * 0.6;
        if (c > 0) {
          this.disp.visible = true;
          this.disp.position.y = 0.55 + 0.75 * ease(c / CYCLE);
          this.disp.rotation.y = Math.sin(this.clock * 2.5) * 0.25;
          this.swapT -= dt;
          if (this.swapT <= 0) { // flick through the guns, slowing down as it decides
            const types = Object.keys(this.models).filter((t) => !this.cur || this.models[t] !== this.cur);
            this.showModel(types[Math.floor(Math.random() * types.length)]);
            this.swapT = 0.05 + 0.32 * Math.pow(clamp01(c / CYCLE), 2.2);
            SS.Audio.boxTick(this.sound());
          }
          if (c >= CYCLE) this.reveal();
        }
      } else if (st === 'ready') {
        lid = 1; glow = 0.75 + Math.sin(this.clock * 6) * 0.15;
        this.disp.visible = true; this.disp.rotation.y = Math.sin(this.clock * 1.5) * 0.35;
        this.disp.position.y = 1.3 - 0.72 * clamp01(this.t / READY); // it sinks back into the box
        this.ringMat.opacity = 0.55 + Math.sin(this.clock * 8) * 0.2;
        if (this.t >= READY) this.close();
      } else if (st === 'doll') {
        lid = 1; glow = 0.9;
        this.disp.visible = true; this.disp.position.y = 1.0 + Math.sin(this.t * 10) * 0.03;
        this.doll.scale.setScalar(ease(this.t / 0.35)); this.doll.rotation.y = Math.sin(this.t * 6) * 0.6; this.doll.rotation.z = Math.sin(this.t * 13) * 0.15;
        const up = clamp01((this.t - 1.8) / 1.4); // then the whole box rises, spins and is gone
        if (up > 0) {
          if (!this.goneFx) { this.goneFx = true; SS.Audio.boxGone(this.sound()); g.fx.dirtBurst(new V3(this.pos.x, 0.1, this.pos.z), 60); }
          this.root.position.y = up * up * 6; this.root.rotation.y = this.spots[this.spot].ry + up * up * 9; this.root.scale.setScalar(Math.max(0.01, 1 - up));
        }
        if (this.t > 3.3) this.root.visible = false;
        if (this.t >= DOLL) {
          this.goneFx = false; this.state = 'idle'; this.t = 0; this.uses = 0;
          this.disp.visible = false; this.doll.visible = false;
          this.place(this.res.mv);
          SS.Audio.boxAppear(this.sound()); g.fx.dirtBurst(new V3(this.pos.x, 0.1, this.pos.z), 70);
          this.light.intensity = 9; this.flashT = 0.6;
        }
      } else if (st === 'close') {
        lid = 1 - ease(this.t / CLOSE); glow = 0.2 + 0.6 * lid;
        if (this.t >= CLOSE) { this.state = 'idle'; this.t = 0; this.ringMat.opacity = 0; }
      }
      this.lid.rotation.x = -1.95 * lid;
      this.glowMat.opacity = Math.max(0, glow - 0.1) * (st === 'idle' ? 0 : 1);
      this.flashT = Math.max(0, (this.flashT || 0) - dt);
      this.light.intensity = !this.root.visible ? 0 : this.flashT > 0 ? 2 + this.flashT * 12 : 0.6 + glow * 3.2;
      this.light.position.set(0, 1.1, 0.3); this.root.localToWorld(this.light.position);
      // can the local player use it?
      const p = g.player;
      this.near = this.root.visible && !g.isOut() && Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z) < 2.6 &&
        (st === 'idle' || (st === 'ready' && this.owner === g.myId) || st === 'open');
    }
  }
  SS.MysteryBox = MysteryBox;
})(window.SS);
