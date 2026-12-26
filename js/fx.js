// DEAD HOURS — gore & combat effects: blood particles, decals, gibs, tracers, muzzle flash
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand;
  const UP = new V3(0, 1, 0);
  const _t = new V3();
  // ---- gore kit: raw flesh, bone, guts; stumps and bullet wounds (built once) ----
  let GK = null;
  const goreKit = () => {
    if (GK) return GK;
    const R = (a, b) => a + Math.random() * (b - a);
    const flesh = SS.tex(64, 64, (x, s) => {
      x.fillStyle = '#5a0606'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 80; i++) { x.fillStyle = `rgba(${R(140, 210) | 0},${R(5, 30) | 0},${R(10, 30) | 0},${R(0.25, 0.7)})`; x.beginPath(); x.ellipse(R(0, s), R(0, s), R(1, 7), R(0.6, 2.5), R(0, 3), 0, 6.3); x.fill(); }
      for (let i = 0; i < 25; i++) { x.fillStyle = `rgba(20,0,0,${R(0.3, 0.7)})`; x.beginPath(); x.arc(R(0, s), R(0, s), R(0.6, 2.5), 0, 6.3); x.fill(); }
      for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(230,200,140,${R(0.3, 0.6)})`; x.beginPath(); x.arc(R(0, s), R(0, s), R(0.8, 2.2), 0, 6.3); x.fill(); }
    });
    const wound = (k) => SS.tex(64, 128, (x) => { // a bullet hole: torn rim, black centre, blood running down
      const cx = 32, cy = 26;
      for (let i = 0; i < 2 + k; i++) { const dx = cx + R(-7, 7), len = R(35, 95), w = R(2, 5); const g = x.createLinearGradient(0, cy, 0, cy + len); g.addColorStop(0, 'rgba(80,0,0,0.95)'); g.addColorStop(0.85, 'rgba(55,0,0,0.85)'); g.addColorStop(1, 'rgba(40,0,0,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(dx - w, cy); x.quadraticCurveTo(dx + R(-4, 4), cy + len / 2, dx - w * 0.4, cy + len); x.lineTo(dx + w * 0.4, cy + len); x.quadraticCurveTo(dx + R(-4, 4), cy + len / 2, dx + w, cy); x.fill(); x.fillStyle = 'rgba(60,0,0,0.9)'; x.beginPath(); x.arc(dx, cy + len - 2, w * 0.8, 0, 6.3); x.fill(); }
      for (let i = 0; i < 40; i++) { const a = R(0, 6.3), r = R(5, 18); x.fillStyle = `rgba(${R(60, 120) | 0},0,0,${R(0.4, 0.9)})`; x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, R(0.6, 2.6), 0, 6.3); x.fill(); }
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, 14); g.addColorStop(0, 'rgb(6,0,0)'); g.addColorStop(0.3, 'rgb(30,0,0)'); g.addColorStop(0.5, 'rgb(140,14,12)'); g.addColorStop(0.75, 'rgba(90,0,0,0.9)'); g.addColorStop(1, 'rgba(60,0,0,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 14, 0, 6.3); x.fill();
    });
    const M = (o) => new THREE.MeshStandardMaterial(o);
    const P = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => [g, x, y, z, rx, ry, rz, sx, sy, sz];
    const dome = new THREE.SphereGeometry(1, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 7), cone = new THREE.ConeGeometry(1, 1, 6), tor = new THREE.TorusGeometry(1, 0.38, 6, 10, Math.PI * 1.3);
    const stumpFlesh = (v) => SS.mergeParts('gkStumpF' + v, () => { const p = [P(dome, 0, 0, 0, 0, 0, 0, 1, 0.45, 1)]; for (let i = 0; i < 4; i++) { const a = i * 1.6 + v; p.push(P(box, Math.cos(a) * 0.9, -0.15, Math.sin(a) * 0.9, R(-0.6, 0.6), -a, R(0.3, 0.9), 0.35, 0.8, 0.06)); } return p; });
    const stumpBone = (v) => SS.mergeParts('gkStumpB' + v, () => [P(cyl, R(-0.1, 0.1), 0.45, 0, 0, 0, 0, 0.3, 0.9, 0.3), P(cone, 0.05, 1.0, 0.04, R(-0.5, 0.5), 0, R(-0.5, 0.5), 0.3, 0.35, 0.3)]);
    GK = {
      flesh: M({ color: 0xffffff, map: flesh, roughness: 0.28, metalness: 0.05, emissive: 0x1a0000 }),
      bone: M({ color: 0xe0d6c0, roughness: 0.55 }),
      gut: M({ color: 0xb05860, roughness: 0.22, metalness: 0.05, emissive: 0x140404 }),
      brain: M({ color: 0xc89090, roughness: 0.35, emissive: 0x100404 }),
      wounds: [0, 1, 2].map((k) => M({ map: wound(k), transparent: true, depthWrite: false, roughness: 0.22, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide })),
      woundG: new THREE.PlaneGeometry(1, 2).translate(0, -0.594, 0),
      sF: [0, 1, 2].map(stumpFlesh), sB: [0, 1, 2].map(stumpBone),
      gutsG: SS.mergeParts('gkGuts', () => [P(tor, 0, 0.3, 0.3, 0.4, 0, 0, 0.4, 0.4, 0.4), P(tor, -0.3, 0.2, 0.2, 1.2, 0.6, 0, 0.35, 0.35, 0.35), P(tor, 0.35, 0.15, 0.1, 0.2, -0.8, 1, 0.38, 0.38, 0.38)]),
      gutGib: new THREE.TorusGeometry(0.05, 0.018, 6, 10, Math.PI * 1.4),
      brainGib: new THREE.DodecahedronGeometry(0.035, 1),
      shard: new THREE.BoxGeometry(0.012, 0.06, 0.008),
    };
    return GK;
  };
  const rndDir = () => new V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();

  // Instanced particle system (one draw call per color)
  class Particles {
    constructor(scene, color, max, basic, cols) {
      this.max = max; this.list = []; this.cols = cols ? cols.map((c) => new THREE.Color(c)) : null;
      const mat = basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshStandardMaterial({ color: cols ? 0xffffff : color, roughness: 0.22 });
      this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 5, 4), mat, max);
      if (cols) this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
      this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh);
      this.d = new THREE.Object3D();
    }
    emit(p, v, life, s, grav = 1) {
      if (this.list.length >= this.max) this.list.shift();
      const q = { p: p.clone(), v, life, max: life, s, g: grav };
      if (this.cols) q.c = this.cols[Math.floor(Math.random() * this.cols.length)];
      this.list.push(q); return q;
    }
    update(dt, onLand) {
      this.list = this.list.filter((q) => {
        q.life -= dt; if (q.life <= 0) return false;
        q.v.y -= 9.8 * dt * q.g; q.p.addScaledVector(q.v, dt);
        if (q.p.y < 0.01) { if (onLand && onLand(q)) return false; q.p.y = 0.01; q.v.set(0, 0, 0); }
        return true;
      });
      let i = 0; const d = this.d, ic = this.mesh.instanceColor;
      for (const q of this.list) {
        const k = Math.min(1, (q.life / q.max) * 3), sp = q.v.length();
        d.position.copy(q.p);
        if (ic && sp > 0.5) { d.quaternion.setFromUnitVectors(UP, _t.copy(q.v).divideScalar(sp)); d.scale.set(q.s * k * 0.75, q.s * k * (1 + Math.min(1.6, sp * 0.2)), q.s * k * 0.75); } // drops stretch along their flight
        else { d.quaternion.identity(); d.scale.set(q.s * k, q.s * k * (1 + Math.min(2, sp * 0.15)), q.s * k); }
        d.updateMatrix(); this.mesh.setMatrixAt(i, d.matrix);
        if (ic) ic.setXYZ(i, q.c.r, q.c.g, q.c.b);
        i++;
      }
      this.mesh.count = i; this.mesh.instanceMatrix.needsUpdate = true; if (ic) ic.needsUpdate = true;
    }
  }

  SS.FX = class FX {
    constructor(scene, game) {
      this.scene = scene; this.game = game;
      SS.makeDecals();
      this.blood = new Particles(scene, 0x5a0000, 900, false, [0x5a0000, 0x4a0000, 0x6a0606, 0x7c0a08, 0x3c0000, 0x8a0c0a]); // dark and bright, venous and arterial
      this.rc = new THREE.Raycaster(); this.rc.layers.enable(1); this.wounds = []; this.mist = []; // (layer 1: the zombie parts drawn in batches)
      this.sparks = new Particles(scene, 0xffc870, 160, true);
      this.dirt = new Particles(scene, 0x2a2016, 220, false);
      this.gas = new Particles(scene, 0x7a8a30, 260, false);
      this.shells = []; this.shellGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.022, 6).rotateZ(Math.PI / 2);
      this.decalGeo = new THREE.PlaneGeometry(1, 1);
      this.decalMats = {}; this.decals = []; this.dn = 0; this.splatCd = 0;
      this.gibs = []; this.tracers = []; this.fountains = [];
      this.chunkGeo = [new THREE.IcosahedronGeometry(0.05, 0), new THREE.DodecahedronGeometry(0.035, 0), new THREE.IcosahedronGeometry(0.03, 0)];
      const Z = SS.zombieMats(); this.meat = Z.meat; this.bone = Z.bone;
      this.flashSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: SS.DECAL_TEX.flash, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      this.flashSprite.visible = false; scene.add(this.flashSprite);
      this.flashLight = new THREE.PointLight(0xffb060, 0, 9, 2); scene.add(this.flashLight);
      this.flashT = 0;
      const tm = new THREE.LineBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.8 });
      for (let i = 0; i < 12; i++) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
        const l = new THREE.Line(g, tm.clone()); l.visible = false; l.frustumCulled = false; scene.add(l); this.tracers.push({ l, t: 0 });
      }
    }

    // ---------- decals ----------
    mat(key) {
      if (!this.decalMats[key]) this.decalMats[key] = new THREE.MeshStandardMaterial({
        map: SS.DECAL_TEX[key], transparent: true, depthWrite: false, roughness: key === 'hole' ? 1 : 0.2,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
      return this.decalMats[key];
    }
    decal(key, pos, normal, w, h = w, rot = rand(0, 6.28), permanent = false) {
      const m = new THREE.Mesh(this.decalGeo, this.mat(key));
      const off = 0.008 + (this.dn++ % 25) * 0.0007;
      m.position.copy(pos).addScaledVector(normal, off + (this.game && this.game.rooms && this.game.rooms.faceAt && Math.abs(normal.y) < 0.5 ? this.game.rooms.faceAt(pos.x, pos.y, pos.z, normal.x, normal.z) : 0)); // (panelling stands a little proud of the wall)
      if (normal.y > 0.9) m.rotation.set(-Math.PI / 2, 0, rot);
      else { m.lookAt(m.position.clone().add(normal)); m.rotateZ(rot); }
      m.scale.set(w, h, 1); m.receiveShadow = true; m.renderOrder = 1;
      this.scene.add(m);
      if (!permanent) {
        this.decals.push(m);
        const keep = ({ low: 40, normal: 120, high: 260 })[SS.settings().decals] || 120;
        while (this.decals.length > keep) this.scene.remove(this.decals.shift());
      }
      return m;
    }
    floorSplat(x, z, size, key, permanent) { return this.decal(key || 'splat' + Math.floor(Math.random() * 3), new V3(x, 0, z), UP, size, size, rand(0, 6.28), permanent); }

    // ---------- particles ----------
    bleed(pos, dir, n = 12, force = 3, size = 0.022) {
      n = Math.max(1, Math.round(n * SS.goreMul()));
      for (let i = 0; i < n; i++) {
        const v = dir.clone().multiplyScalar(force * rand(0.3, 1)).addScaledVector(rndDir(), force * 0.5);
        v.y += rand(0, 1.5);
        this.blood.emit(pos, v, rand(0.7, 1.5), size * rand(0.6, 1.5));
      }
    }
    spark(pos, normal) {
      for (let i = 0; i < 6; i++) this.sparks.emit(pos, normal.clone().multiplyScalar(rand(1, 4)).addScaledVector(rndDir(), 1.5), rand(0.1, 0.3), 0.012, 0.5);
      for (let i = 0; i < 4; i++) this.dirt.emit(pos, normal.clone().multiplyScalar(rand(0.5, 2)).addScaledVector(rndDir(), 0.8), rand(0.3, 0.7), 0.015);
    }
    // Bloater gas: slow, rising, sickly green puffs
    gasCloud(pos, n = 40) {
      for (let i = 0; i < n; i++) this.gas.emit(pos, new V3(rand(-2.5, 2.5), rand(0.2, 1.6), rand(-2.5, 2.5)), rand(1.2, 2.6), rand(0.06, 0.16), -0.05);
    }
    gasPuff(pos, scale = 1) {
      this.gas.emit(new V3(pos.x + rand(-0.3, 0.3) * scale, rand(0.6, 1.4) * scale, pos.z + rand(-0.3, 0.3) * scale), new V3(rand(-0.2, 0.2), rand(0.1, 0.4), rand(-0.2, 0.2)), rand(1, 2), rand(0.04, 0.09), -0.04);
    }
    // Brass casing flying out of the gun
    shell(pos, vel) {
      if (!this.shellMat) this.shellMat = SS.gunMats().brass;
      const m = new THREE.Mesh(this.shellGeo, this.shellMat);
      m.position.copy(pos); m.rotation.set(rand(0, 6), rand(0, 6), 0); this.scene.add(m);
      this.shells.push({ m, v: vel, w: new V3(rand(-20, 20), rand(-20, 20), rand(-20, 20)), life: 2.5 });
      if (this.shells.length > 30) this.scene.remove(this.shells.shift().m);
    }
    dirtBurst(pos, n = 20) {
      for (let i = 0; i < n; i++) this.dirt.emit(pos, new V3(rand(-1.5, 1.5), rand(1.5, 4), rand(-1.5, 1.5)), rand(0.5, 1.1), rand(0.02, 0.05));
    }
    muzzle(pos, col) { // col: a weapon skin's flash colour
      this.flashSprite.position.copy(pos); this.flashSprite.visible = true;
      this.flashSprite.material.rotation = rand(0, 6.28);
      this.flashSprite.scale.setScalar(rand(0.25, 0.4));
      this.flashSprite.material.color.setHex(col === undefined ? 0xffffff : col);
      this.flashLight.color.setHex(col === undefined ? 0xffb060 : col); this.flashLight.position.copy(pos); this.flashLight.intensity = 3.5; this.flashT = 0.05;
    }
    tracer(a, b, col) {
      const t = this.tracers.find((x) => x.t <= 0) || this.tracers[0];
      t.l.material.color.setHex(col === undefined ? 0xffe0a0 : col);
      const p = t.l.geometry.attributes.position;
      p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true;
      t.l.visible = true; t.t = 0.05;
    }

    // ---------- gibs ----------
    gib(geometry, material, pos, vel, spin = 8, life = 12) {
      const m = new THREE.Mesh(geometry, material); m.castShadow = true;
      m.position.copy(pos); m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
      this.scene.add(m);
      this.gibs.push({ m, v: vel, w: rndDir().multiplyScalar(spin), life, bleed: 1.5, r: 0.05 });
      if (this.gibs.length > 60) this.scene.remove(this.gibs.shift().m);
      return m;
    }
    // Detach a body part (Object3D subtree) as a flying gib
    sever(part, vel, o = {}) {
      part.updateWorldMatrix(true, true);
      const wp = new V3(), wq = new THREE.Quaternion(), ws = new V3();
      part.getWorldPosition(wp); part.getWorldQuaternion(wq); part.getWorldScale(ws);
      const clone = part.clone(true);
      clone.traverse((o) => { if (o.userData.zb) { o.layers.mask = o.userData.zbMask || 1; delete o.userData.zb; } }); // the flying piece draws itself (out of the batches)
      part.visible = false;
      clone.position.copy(wp); clone.quaternion.copy(wq); clone.scale.copy(ws); clone.visible = true;
      this.scene.add(clone);
      const gb = { m: clone, v: vel, w: rndDir().multiplyScalar(6), life: 14, bleed: 2.5, r: o.r || 0.07 };
      if (o.tumble) { gb.axis = new V3(vel.z, 0, -vel.x).normalize(); gb.rate = o.tumble; }
      this.gibs.push(gb);
      if (this.gibs.length > 60) this.scene.remove(this.gibs.shift().m);
      if (o.cap) this.stump(clone, new V3(0, 0, 0), new V3(0, o.down ? -1 : 1, 0), o.cap); // the cut end is raw too
      this.bleed(wp, vel.clone().normalize(), 26, 2.8);
      return clone;
    }
    chunks(pos, n, force = 4) {
      n = Math.round(n * Math.min(1.5, SS.goreMul()));
      for (let i = 0; i < n; i++) {
        const isBone = Math.random() < 0.3;
        const v = rndDir().multiplyScalar(force * rand(0.4, 1)); v.y = Math.abs(v.y) + rand(1, 3);
        this.gib(SS.pick(this.chunkGeo), isBone ? this.bone : this.meat, pos, v, 12, rand(6, 12));
      }
    }
    fountain(obj, dur = 1.5, axis = false) { this.fountains.push({ obj, t: dur, axis }); }
    // chunks of a head (skull, brain) or a torso (guts)
    warm() { // every shape a kill can throw about, on the graphics card before the first one (main.js)
      const K = goreKit(), g = new THREE.Group(), a = (q, m) => g.add(new THREE.Mesh(q, m)); for (let i = 0; i < 3; i++) { a(K.sF[i], K.flesh); a(K.sB[i], K.bone); a(this.chunkGeo[i], this.meat); a(this.chunkGeo[i], this.bone); a(K.woundG, K.wounds[i]); }
      a(K.gutsG, K.gut); a(K.gutGib, K.gut); a(K.brainGib, K.brain); a(K.shard, K.bone); return g;
    }
    goreChunks(pos, n, force, kind) {
      const K = goreKit(); n = Math.round(n * Math.min(1.5, SS.goreMul()));
      for (let i = 0; i < n; i++) {
        const v = rndDir().multiplyScalar(force * rand(0.4, 1)); v.y = Math.abs(v.y) + rand(1, 3);
        const r = Math.random();
        if (kind === 'head') this.gib(r < 0.45 ? K.brainGib : K.shard, r < 0.45 ? K.brain : K.bone, pos, v, 12, rand(7, 12));
        else this.gib(r < 0.5 ? K.gutGib : SS.pick(this.chunkGeo), r < 0.5 ? K.gut : this.meat, pos, v, 10, rand(7, 12));
      }
    }
    // the raw end left where a part was torn off: flesh, a jagged bone, shreds of skin (+y of dir points to where the part was)
    stump(parent, pos, dir, r, kind) {
      const K = goreKit(), v = Math.floor(Math.random() * 3), g = new THREE.Group();
      g.position.copy(pos); g.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); g.scale.setScalar(r);
      g.add(new THREE.Mesh(K.sF[v], K.flesh), new THREE.Mesh(K.sB[v], K.bone));
      if (kind === 'waist') { const gu = new THREE.Mesh(K.gutsG, K.gut); gu.position.y = 0.2; g.add(gu); }
      if (kind === 'neck') { const tr = new THREE.Mesh(K.sB[(v + 1) % 3], K.gut); tr.position.set(0, -0.1, 0.45); tr.scale.set(0.8, 0.6, 0.8); g.add(tr); }
      for (const m of g.children) { m.castShadow = false; m.userData.gore = true; }
      parent.add(g); return g;
    }
    // a bullet hole on the body where the shot really hit, carried along by the limb; blood runs down from it
    wound(zb, point, dir, exit) {
      if (SS.settings().gore === 'low' || !zb || zb.gone || !zb.root.visible) return;
      if (!zb.visM) { zb.visM = []; zb.root.traverse((o) => { if (o.isMesh && !o.zref && !o.userData.gore && !o.userData.eye && o.material && !o.material.transparent && !(o.material.alphaTest > 0)) zb.visM.push(o); }); }
      const shown = (o) => { for (let p = o; p && p !== zb.root; p = p.parent) if (!p.visible) return false; return true; };
      const d = exit ? dir.clone().negate() : dir;
      this.rc.set(point.clone().addScaledVector(d, -0.55), d); this.rc.near = 0; this.rc.far = 1.2;
      const h = this.rc.intersectObjects(zb.visM, false).find((x) => x.face && shown(x.object));
      if (!h) return;
      const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(d) > 0) n.negate();
      const ref = _t.set(0, 1, 0).addScaledVector(n, -n.y); if (ref.lengthSq() < 0.01) ref.set(0, 0, 1); ref.normalize();
      const xa = new V3().crossVectors(ref, n).normalize(), sc = rand(0.05, 0.075) * (exit ? 1.6 : 1) * (SS.settings().gore === 'extreme' ? 1.25 : 1);
      const mw = new THREE.Matrix4().makeBasis(xa, ref, n).setPosition(h.point.clone().addScaledVector(n, 0.004)).scale(new V3(sc, sc, sc));
      const host = h.object.parent || h.object, K = goreKit();
      const m = new THREE.Mesh(K.woundG, SS.pick(K.wounds)); m.userData.gore = true; m.renderOrder = 2;
      new THREE.Matrix4().copy(host.matrixWorld).invert().multiply(mw).decompose(m.position, m.quaternion, m.scale);
      host.add(m);
      (zb.wounds || (zb.wounds = [])).push(m);
      if (zb.wounds.length > (SS.settings().gore === 'extreme' ? 10 : 6)) { const o = zb.wounds.shift(); if (o.parent) o.parent.remove(o); }
      this.wounds.push(m);
      while (this.wounds.length > 90) { const o = this.wounds.shift(); if (o.parent) o.parent.remove(o); }
      if (!exit && Math.random() < 0.45) this.wound(zb, point, dir, true); // and where it came out
    }
    // a puff of fine red mist where a bullet goes in
    mistPuff(pos, dir) {
      if (SS.settings().gore === 'low') return;
      if (!this.mistTex) this.mistTex = SS.tex(64, 64, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(120,6,6,0.9)'); g.addColorStop(0.5, 'rgba(90,0,0,0.45)'); g.addColorStop(1, 'rgba(60,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
      let s = this.mist.find((q) => q.t <= 0);
      if (!s) { if (this.mist.length >= 8) s = this.mist[0]; else { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.mistTex, transparent: true, depthWrite: false })); this.scene.add(sp); s = { sp, t: 0 }; this.mist.push(s); } }
      s.t = 0.4; s.sp.visible = true; s.sp.position.copy(pos).addScaledVector(dir, 0.12); s.v = dir.clone().multiplyScalar(0.8); s.sp.material.rotation = rand(0, 6.3);
    }

    update(dt) {
      this.splatCd -= dt; this.slapCd = (this.slapCd || 0) - dt;
      this.blood.update(dt, (q) => {
        if (this.splatCd <= 0 && Math.random() < 0.25 * Math.min(1.6, SS.goreMul())) { this.splatCd = 0.04; this.floorSplat(q.p.x, q.p.z, rand(0.12, 0.35)); }
        return true;
      });
      this.sparks.update(dt);
      this.dirt.update(dt);
      this.gas.update(dt, () => false);
      this.shells = this.shells.filter((s) => {
        s.life -= dt; if (s.life <= 0) { this.scene.remove(s.m); return false; }
        const p = s.m.position;
        if (p.y > 0.006 || s.v.y > 0) {
          s.v.y -= 9.8 * dt; p.addScaledVector(s.v, dt);
          s.m.rotation.x += s.w.x * dt; s.m.rotation.y += s.w.y * dt; s.m.rotation.z += s.w.z * dt;
          if (p.y < 0.006) { p.y = 0.006; if (s.v.y < -1.2) { s.v.y *= -0.35; s.v.x *= 0.5; s.v.z *= 0.5; s.w.multiplyScalar(0.4); } else s.v.set(0, 0, 0); }
        }
        return true;
      });
      if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) { this.flashSprite.visible = false; this.flashLight.intensity = 0; this.flashLight.color.setHex(0xffb060); } }
      for (const t of this.tracers) if (t.t > 0) { t.t -= dt; t.l.material.opacity = Math.max(0, t.t / 0.05) * 0.8; if (t.t <= 0) t.l.visible = false; }
      const tmp = new V3();
      for (const q of this.mist) if (q.t > 0) { q.t -= dt; const k = 1 - q.t / 0.4; q.sp.scale.setScalar(0.12 + k * 0.55); q.sp.material.opacity = 0.6 * (1 - k); q.sp.position.addScaledVector(q.v, dt); if (q.t <= 0) q.sp.visible = false; }
      this.fountains = this.fountains.filter((f) => {
        f.t -= dt; f.obj.getWorldPosition(tmp);
        if (f.axis) { // arterial: pulses out along the stump with the last heartbeats
          f.ph = (f.ph || 0) + dt * 15; const beat = Math.max(0, Math.sin(f.ph)) * Math.min(1, f.t);
          if (beat > 0.25) { const ax = new V3(0, 1, 0).transformDirection(f.obj.matrixWorld); this.bleed(tmp, ax.add(new V3(rand(-0.25, 0.25), 0.2, rand(-0.25, 0.25))).normalize(), 2, 2.5 + beat * 2.5, 0.022); }
        } else if (Math.random() < 0.8) this.bleed(tmp, new V3(rand(-0.3, 0.3), 1, rand(-0.3, 0.3)), 2, 3, 0.02);
        return f.t > 0;
      });
      const g = this.game;
      this.gibs = this.gibs.filter((b) => {
        b.life -= dt;
        if (b.life <= 0) { this.scene.remove(b.m); return false; }
        if (b.life < 2) { b.m.position.y -= dt * 0.08; return true; }
        const p = b.m.position;
        if (b.v.lengthSq() > 0.01 || p.y > b.r + 0.01) {
          b.v.y -= 9.8 * dt;
          const nx = p.x + b.v.x * dt, nz = p.z + b.v.z * dt;
          if (g && g.wallAt(nx, p.z)) b.v.x *= -0.4; else p.x = nx;
          if (g && g.wallAt(p.x, nz)) b.v.z *= -0.4; else p.z = nz;
          p.y += b.v.y * dt;
          if (b.axis) b.m.rotateOnWorldAxis(b.axis, b.rate * dt);
          else { b.m.rotation.x += b.w.x * dt; b.m.rotation.y += b.w.y * dt; b.m.rotation.z += b.w.z * dt; }
          if (p.y < b.r) {
            if (b.axis) b.rate *= 0.4;
            p.y = b.r;
            if (b.v.y < -2) {
              if (!b.dry) this.floorSplat(p.x, p.z, rand(0.2, 0.45));
              if (this.slapCd <= 0 && g && !b.dry) { // wet slap as body parts hit the floor
                this.slapCd = 0.07; const d = Math.hypot(p.x - g.player.pos.x, p.z - g.player.pos.z);
                if (d < 20) SS.Audio.gibSlap(0.32 * (1 - d / 20) * Math.min(1, -b.v.y / 6), { x: p.x, y: p.y, z: p.z });
              }
            }
            b.v.y *= -0.25; b.v.x *= 0.55; b.v.z *= 0.55; b.w.multiplyScalar(0.5);
            if (Math.abs(b.v.y) < 0.4) b.v.y = 0;
          }
        }
        if (b.bleed > 0) { b.bleed -= dt; if (Math.random() < 0.4) this.blood.emit(p, new V3(rand(-0.3, 0.3), rand(0, 0.5), rand(-0.3, 0.3)), 0.8, 0.015); }
        return true;
      });
    }
  };
})(window.SS);
