// DEAD HOURS — gore & combat effects: blood particles, decals, gibs, tracers, muzzle flash
(function (SS) {
  const V3 = THREE.Vector3, rand = SS.rand;
  const UP = new V3(0, 1, 0);
  const rndDir = () => new V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();

  // Instanced particle system (one draw call per color)
  class Particles {
    constructor(scene, color, max, basic) {
      this.max = max; this.list = [];
      const mat = basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness: 0.25 });
      this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 5, 4), mat, max);
      this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh);
      this.d = new THREE.Object3D();
    }
    emit(p, v, life, s, grav = 1) {
      if (this.list.length >= this.max) this.list.shift();
      this.list.push({ p: p.clone(), v, life, max: life, s, g: grav });
    }
    update(dt, onLand) {
      this.list = this.list.filter((q) => {
        q.life -= dt; if (q.life <= 0) return false;
        q.v.y -= 9.8 * dt * q.g; q.p.addScaledVector(q.v, dt);
        if (q.p.y < 0.01) { if (onLand && onLand(q)) return false; q.p.y = 0.01; q.v.set(0, 0, 0); }
        return true;
      });
      let i = 0; const d = this.d;
      for (const q of this.list) {
        const k = Math.min(1, (q.life / q.max) * 3);
        d.position.copy(q.p); d.scale.set(q.s * k, q.s * k * (1 + Math.min(2, q.v.length() * 0.15)), q.s * k);
        d.updateMatrix(); this.mesh.setMatrixAt(i++, d.matrix);
      }
      this.mesh.count = i; this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  SS.FX = class FX {
    constructor(scene, game) {
      this.scene = scene; this.game = game;
      SS.makeDecals();
      this.blood = new Particles(scene, 0x5a0000, 700, false);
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
      m.position.copy(pos).addScaledVector(normal, off);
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
    sever(part, vel) {
      part.updateWorldMatrix(true, true);
      const wp = new V3(), wq = new THREE.Quaternion(), ws = new V3();
      part.getWorldPosition(wp); part.getWorldQuaternion(wq); part.getWorldScale(ws);
      const clone = part.clone(true);
      part.visible = false;
      clone.position.copy(wp); clone.quaternion.copy(wq); clone.scale.copy(ws); clone.visible = true;
      this.scene.add(clone);
      this.gibs.push({ m: clone, v: vel, w: rndDir().multiplyScalar(6), life: 14, bleed: 2, r: 0.07 });
      if (this.gibs.length > 60) this.scene.remove(this.gibs.shift().m);
      this.bleed(wp, vel.clone().normalize(), 18, 2.5);
    }
    chunks(pos, n, force = 4) {
      n = Math.round(n * Math.min(1.5, SS.goreMul()));
      for (let i = 0; i < n; i++) {
        const isBone = Math.random() < 0.3;
        const v = rndDir().multiplyScalar(force * rand(0.4, 1)); v.y = Math.abs(v.y) + rand(1, 3);
        this.gib(SS.pick(this.chunkGeo), isBone ? this.bone : this.meat, pos, v, 12, rand(6, 12));
      }
    }
    fountain(obj, dur = 1.5) { this.fountains.push({ obj, t: dur }); }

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
      this.fountains = this.fountains.filter((f) => {
        f.t -= dt; f.obj.getWorldPosition(tmp);
        if (Math.random() < 0.8) this.bleed(tmp, new V3(rand(-0.3, 0.3), 1, rand(-0.3, 0.3)), 2, 3, 0.02);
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
          b.m.rotation.x += b.w.x * dt; b.m.rotation.y += b.w.y * dt; b.m.rotation.z += b.w.z * dt;
          if (p.y < b.r) {
            p.y = b.r;
            if (b.v.y < -2) {
              this.floorSplat(p.x, p.z, rand(0.2, 0.45));
              if (this.slapCd <= 0 && g) { // wet slap as body parts hit the floor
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
