// DEAD HOURS — the dead, drawn in batches
// A zombie is built from ~40 small meshes, so a horde of 30 cost the renderer well over a thousand draw calls a frame,
// and as many again for every light that casts shadows. The meshes stay where they are (animation, hit tests, wounds and
// severed limbs all work as before), but they move to layer 1, which the camera does not draw. Every frame, right after the
// scene's matrices are updated and before anything is drawn, the world matrix of every visible part is copied into one
// InstancedMesh per geometry and material: the whole horde costs ~150 draws instead. All of them share one buffer, which goes
// to the graphics card once a frame (_io in js/three.min.js says where in it a batch begins); and shadows, which have no
// colour, get batches of their own that only care about the shape (_so: seen by the lights, not by you).
(function (SS) {
  const LAYER = 1;
  const OBR = THREE.Object3D.prototype.onBeforeRender, OAR = THREE.Object3D.prototype.onAfterRender, OBC = THREE.Material.prototype.onBeforeCompile;
  const NOOP = () => {};
  const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sph = new THREE.Sphere(), _a = new THREE.Vector3(), _b = new THREE.Vector3();

  // a part can go in a batch when it is a plain, solid mesh drawn the ordinary way
  function okPart(o) {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.zref) return false; // (hitboxes stay put: shots test them)
    const m = o.material, g = o.geometry;
    if (!m || Array.isArray(m) || m.transparent || m.visible === false || m.isShaderMaterial || m.onBeforeCompile !== OBC) return false;
    if (o.renderOrder !== 0 || o.onBeforeRender !== OBR || o.onAfterRender !== OAR) return false;
    if (!g || !g.isBufferGeometry || (g.morphAttributes && Object.keys(g.morphAttributes).length)) return false;
    return true;
  }
  // mirrored parts (a negative scale) turn inside out in a batch: they get their own, drawn through a mirror
  const det3 = (e) => e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]);
  const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1);

  class ZBatch {
    constructor(game) {
      this.g = game; this.scene = game.scene; this.list = []; this.batches = new Map(); this.all = []; this.skip = false;
      this.shad = new Map(); this.used = 0; this.slots = 1024; this.arr = new Float32Array(this.slots * 16); this.attr = this.newAttr();
      this.stats = { zombies: 0, parts: 0, drawn: 0, batches: 0 };
      const r = game.renderer, ext = r && r.extensions;
      this.ok = SS.ZBatch.enabled !== false && !!r && (r.capabilities.isWebGL2 || !!(ext && (ext.has ? ext.has('ANGLE_instanced_arrays') : ext.get('ANGLE_instanced_arrays'))));
      if (!this.ok) return;
      const prev = this.scene.onBeforeRender;
      this.scene.onBeforeRender = (rr, sc, cam, rt) => { prev.call(sc, rr, sc, cam, rt); this.update(cam); };
      this._prevOBR = prev;
    }
    // a new zombie: its solid parts move to layer 1 and are drawn from the batches from now on
    add(z) {
      if (!this.ok || !z || !z.root) return;
      const parts = [];
      z.root.traverse((o) => {
        if (o === z.root || !okPart(o)) return;
        o.userData.zbMask = o.layers.mask; o.layers.set(LAYER); o.userData.zb = 1;
        parts.push({ o, geo: null, mat: null, cs: false, rs: false, b: null, bm: null });
      });
      z.zbParts = parts; this.list.push(z);
    }
    // a part goes back to being drawn on its own (it changed into something a batch cannot draw, or left its zombie)
    release(rec) {
      const o = rec.o; if (!o.userData.zb) return;
      o.layers.mask = o.userData.zbMask || 1; delete o.userData.zb; rec.dead = true;
    }
    releaseAll(z) { if (z.zbParts) for (const rec of z.zbParts) this.release(rec); z.zbParts = null; }
    batch(geo, mat, cs, rs, mir) {
      const key = geo.id + ':' + mat.id + ':' + (rs ? 1 : 0) + (mir ? 'm' : '');
      let b = this.batches.get(key);
      if (!b) { b = { key, geo, mat, rs, mir, so: false, off: 0, cap: 0, n: 0, mesh: null }; this.make(b, 8); this.batches.set(key, b); this.all.push(b); }
      return b;
    }
    shadow(geo, mat, mir) { // the same shape in any colour throws the same shadow
      const key = geo.id + ':' + (mat.shadowSide !== null ? 's' + mat.shadowSide : mat.side) + (mir ? 'm' : '');
      let b = this.shad.get(key);
      if (!b) { b = { key, geo, mat, rs: false, mir, so: true, off: 0, cap: 0, n: 0, mesh: null }; this.make(b, 8); this.shad.set(key, b); this.all.push(b); }
      return b;
    }
    newAttr() { const a = new THREE.BufferAttribute(this.arr, 16); a.setUsage(THREE.DynamicDrawUsage); return a; }
    make(b, cap) { // room for `cap` parts in the shared buffer, keeping what is in it (a batch that grows moves to the end)
      const old = b.off * 16, off = this.used; this.used += cap;
      if (this.used > this.slots) { // the buffer itself is full: twice as big, for everybody
        while (this.used > this.slots) this.slots *= 2; const arr = new Float32Array(this.slots * 16); arr.set(this.arr); this.arr = arr;
        for (const q of this.all) q.mesh.dispose(); this.attr = this.newAttr(); for (const q of this.all) q.mesh.instanceMatrix = this.attr;
      }
      if (b.n) this.arr.copyWithin(off * 16, old, old + b.n * 16);
      b.off = off; b.cap = cap;
      if (!b.mesh) {
        const mesh = b.mesh = new THREE.InstancedMesh(b.geo, b.mat, 0);
        mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.castShadow = b.so; mesh.receiveShadow = b.rs; mesh.raycast = NOOP; if (b.so) mesh._so = true;
        if (b.mir) mesh.matrix.copy(MIRROR); mesh.matrixWorld.copy(mesh.matrix);
        mesh.userData.zbatch = 1; mesh.name = 'zbatch'; mesh.instanceMatrix = this.attr; mesh.count = 0; mesh.visible = false; this.scene.add(mesh);
      }
      b.mesh._io = off * 64;
    }
    put(b, e) { // one part's world matrix into the batch (mirrored ones through the batch's mirror)
      if (b.n >= b.cap) this.make(b, b.cap * 2);
      const a = this.arr, k = (b.off + b.n) * 16;
      for (let j = 0; j < 16; j++) a[k + j] = e[j];
      if (b.mir) { a[k] = -e[0]; a[k + 4] = -e[4]; a[k + 8] = -e[8]; a[k + 12] = -e[12]; }
      b.n++;
    }
    flush() { // hand it all over: one upload
      let any = false; for (const b of this.all) { const m = b.mesh; m.count = b.n; m.visible = b.n > 0; if (b.n) any = true; }
      if (any) { const im = this.attr; im.updateRange.offset = 0; im.updateRange.count = this.used * 16; im.needsUpdate = true; }
    }
    casting() { // is anything throwing shadows just now?
      if (!this._cast) { const s = this._cast = []; this.scene.traverse((o) => { if (o.isLight && o.shadow) s.push(o); }); }
      for (const l of this._cast) if (l.castShadow && l.visible && l.intensity > 0.01) return true;
      return false;
    }
    // the lights whose shadows a zombie just off screen can still throw into view
    suns() {
      if (!this._suns) { const s = this._suns = []; this.scene.traverse((o) => { if (o.isDirectionalLight) s.push(o); }); }
      return this._suns;
    }
    update(cam) {
      if (!this.ok || this.skip) return;
      try { this.fill(cam); } catch (e) { console.error('zombie batches: switched off', e); this.off(); }
    }
    fill(cam) {
      for (const b of this.all) b.n = 0;
      _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
      const cx = cam.matrixWorld.elements[12], cz = cam.matrixWorld.elements[14];
      // where shadows fall: one offset per metre of height for each sun or moon that casts them
      let shX = 0, shZ = 0, shadows = false;
      for (const l of this.suns()) {
        if (!l.castShadow || !l.visible || !(l.intensity > 0.01)) continue;
        _a.setFromMatrixPosition(l.matrixWorld); _b.setFromMatrixPosition(l.target.matrixWorld); _b.sub(_a).normalize();
        const k = 1 / Math.max(0.12, -_b.y); shX = _b.x * k; shZ = _b.z * k; shadows = true; break;
      }
      const cast = this.g.renderer.shadowMap.enabled && this.casting();
      let zs = 0, ps = 0, drawn = 0, w = 0;
      for (let i = 0; i < this.list.length; i++) {
        const z = this.list[i], root = z.root;
        if (!root.parent || !z.zbParts) { if (z.zbParts) this.releaseAll(z); continue; } // gone: (if it ever comes back, it draws itself)
        this.list[w++] = z;
        if (!root.visible) continue;
        // on screen, or close, or its shadow could reach the screen?
        const s = root.scale.y || 1, px = root.position.x, pz = root.position.z, py = root.position.y + 0.95 * s;
        let show = (px - cx) * (px - cx) + (pz - cz) * (pz - cz) < 49;
        if (!show) { _sph.center.set(px, py, pz); _sph.radius = 1.7 * s; show = _fr.intersectsSphere(_sph); }
        if (!show && shadows) {
          const L = Math.min(22, 2.1 * s * Math.hypot(shX, shZ)), f = L / Math.max(1e-3, Math.hypot(shX, shZ));
          _sph.center.set(px + shX * f * 0.5, py * 0.5, pz + shZ * f * 0.5); _sph.radius = 1.7 * s + L * 0.5; show = _fr.intersectsSphere(_sph);
        }
        zs++;
        if (!show) continue;
        drawn++;
        const parts = z.zbParts;
        for (let j = 0; j < parts.length; j++) {
          const rec = parts[j]; if (rec.dead) continue;
          const o = rec.o;
          let vis = o.visible, p = o.parent;
          while (vis && p !== root) { if (!p) break; vis = p.visible; p = p.parent; }
          if (!p) { this.release(rec); continue; } // taken off this body
          if (!vis) continue;
          const m = o.material, gm = o.geometry;
          if (m !== rec.mat || gm !== rec.geo || o.castShadow !== rec.cs || o.receiveShadow !== rec.rs || m.transparent) {
            if (!okPart(o)) { this.release(rec); continue; }
            rec.mat = m; rec.geo = gm; rec.cs = o.castShadow; rec.rs = o.receiveShadow; rec.b = rec.bm = rec.s = rec.sm = null;
          }
          const e = o.matrixWorld.elements, mir = det3(e) < 0;
          let b = mir ? rec.bm : rec.b;
          if (!b) { b = this.batch(gm, m, rec.cs, rec.rs, mir); if (mir) rec.bm = b; else rec.b = b; }
          this.put(b, e); ps++;
          if (cast && rec.cs) { let s = mir ? rec.sm : rec.s; if (!s) { s = this.shadow(gm, m, mir); if (mir) rec.sm = s; else rec.s = s; } this.put(s, e); }
        }
      }
      this.list.length = w;
      this.flush();
      const st = this.stats; st.zombies = zs; st.drawn = drawn; st.parts = ps; st.batches = this.all.length;
    }
    // Make the batches for this map's dead and draw them once, hidden, while the loading screen is up:
    // the shaders that draw zombies in batches compile now instead of when the first one climbs out of the ground.
    warm() {
      if (!this.ok || !SS.buildZombie) return;
      try {
        const g = this.g, types = ['walker', 'runner', 'brute'], c = g.camera.position;
        for (const t of types) {
          const h = SS.buildZombie(t, false, g.map.id);
          h.root.position.set(c.x, c.y - 300, c.z); h.root.updateMatrixWorld(true);
          h.root.traverse((o) => {
            if (o === h.root || !o.visible || !okPart(o)) return;
            const e = o.matrixWorld.elements, b = this.batch(o.geometry, o.material, o.castShadow, o.receiveShadow, det3(e) < 0);
            if (b.n === 0) this.put(b, e);
            if (o.castShadow) { const s = this.shadow(o.geometry, o.material, det3(e) < 0); if (s.n === 0) this.put(s, e); }
          });
        }
        this.flush();
        this.skip = true; g.renderer.render(this.scene, g.camera);
      } catch (e) { console.warn('zombie batches: warm-up', e); }
      this.skip = false;
      for (const b of this.all) b.n = 0; this.flush();
    }
    // something went wrong: every zombie draws itself again, as before
    off() {
      for (const z of this.list) this.releaseAll(z);
      this.list.length = 0; this.dispose(); this.ok = false;
    }
    dispose() {
      for (const b of this.all) { this.scene.remove(b.mesh); if (b.mesh.dispose) b.mesh.dispose(); }
      this.all.length = 0; this.batches.clear(); this.shad.clear();
      if (this._prevOBR) { this.scene.onBeforeRender = this._prevOBR; this._prevOBR = null; }
    }
  }
  ZBatch.enabled = true; // (SS.ZBatch.enabled = false before a match: every zombie draws itself, the old way)
  ZBatch.okPart = okPart;
  SS.ZBatch = ZBatch;
})(window.SS);
