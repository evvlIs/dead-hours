// DEAD HOURS — level of detail for the map
// A map is made of thousands of small things (paper strips, bolts, cans, cables...). Far away they are a few pixels, but
// every one still costs a draw call, and another in every shadow pass. This walks the map's meshes a slice per frame:
// - small things far off stop casting shadows (their shadow would be a speck), and
// - the tiniest stop being drawn past a distance that grows with their size (on Ultra only where they are less than a pixel).
// Lights that are dark right now (a flashlight switched off, a sun that has set) skip their shadow pass altogether.
(function (SS) {
  const HIDE = 2; // the layer things wait on while too far away to see (the camera draws layer 0)
  const OBR = THREE.Object3D.prototype.onBeforeRender;
  const _c = new THREE.Vector3();
  // past what distance a thing of radius r (metres) is no longer drawn: base + per metre of radius
  const DRAW = { low: [16, 80], medium: [22, 110], high: [30, 150], ultra: [48, 260] };
  const shadowDist = (r) => 20 + 40 * r;

  class Lod {
    constructor(game, skip) {
      this.g = game; this.items = []; this.i = 0; this.lights = [];
      // (the dark-light check runs right before each frame is drawn, after everything else has had its say)
      const prev = game.scene.onBeforeRender; this._prev = prev;
      game.scene.onBeforeRender = (rr, sc, cam, rt) => { prev.call(sc, rr, sc, cam, rt); this.lightsUpdate(); };
      const add = this.add = (o) => {
        if (o.isLight && o.castShadow !== undefined && o.shadow) { this.lights.push(o); return; }
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.zref || !o.geometry || o.name === 'zbatch') return;
        const geo = o.geometry; if (!geo.boundingSphere) geo.computeBoundingSphere();
        const bs = geo.boundingSphere; if (!bs || !(bs.radius >= 0) || !isFinite(bs.radius)) return;
        o.updateWorldMatrix(true, false);
        const r = bs.radius * o.matrixWorld.getMaxScaleOnAxis(); if (r > 6) return; // big things: always
        const m = o.material;
        // drawn or not by distance: solid, ordinary things only. Not glows, see-through or self-animating things, and nothing
        // that shines (bulbs, lit windows): a far light in the dark matters even when it is a pixel
        const glow = !!m && (m.isMeshBasicMaterial || (m.emissive && m.emissiveIntensity > 0 && m.emissive.r + m.emissive.g + m.emissive.b > 0.15));
        const dr = !!m && !Array.isArray(m) && !glow && !m.transparent && m.blending === THREE.NormalBlending && o.frustumCulled !== false && o.onBeforeRender === OBR && r < 1.2;
        const cs = !!o.castShadow && r < 2.5;
        if (dr || cs) this.items.push({ o, r, c: bs.center, dr, cs, hid: false, off: false, mask: 1, top: this.top });
      };
      for (const ch of game.scene.children) if ((!skip || !skip.has(ch) || ch.isLight) && ch !== game.pRoot) { this.top = ch; ch.traverse(add); }
      this.seen = new Set(game.scene.children); this.late = false;
    }
    // once the match is under way: what was built after the map (the clock-forge, the Mystery Box, perk machines, wall weapons...)
    scanLate() {
      const g = this.g, bodies = new Set();
      for (const z of g.zombies) bodies.add(z.root);
      for (const id in g.remotes) { const r = g.remotes[id]; bodies.add(r.root); bodies.add(r.ring); }
      for (const ch of g.scene.children) if (!this.seen.has(ch) && ch !== g.pRoot && !bodies.has(ch) && ch.name !== 'zbatch' && !ch.isLight) { this.top = ch; ch.traverse(this.add); }
      this.seen = null;
    }
    // something put down during the match (a weapon on the floor...): far off, it loses its shadow and its small parts too
    addTree(root) { if (!root) return; this.top = root; root.traverse(this.add); }
    // a light that is dark right now keeps its old shadow map instead of drawing a new one every frame
    // (and the sun's or the moon's is drawn every second frame, on Ultra only on fast screens: map and light belong together, so nothing swims)
    lightsUpdate() {
      const every = SS.settings().quality === 'ultra' && !(SS.pace && SS.pace.hz > 90) ? 1 : 2; this.fr = (this.fr || 0) + 1;
      for (const l of this.lights) { const c = l.color; l.shadow.autoUpdate = !!(l.castShadow && l.visible && l.intensity > 0.02 && c.r + c.g + c.b > 0.02) && (!l.isDirectionalLight || !l.shadow.map || this.fr % every === 0); }
    }
    update() {
      if (!this.late) { this.late = true; this.scanLate(); }
      const n = this.items.length; if (!n) return;
      const set = SS.settings(), D = DRAW[set.quality] || null, shadows = !!set.shadows, cam = this.g.camera.position;
      const per = Math.min(n, Math.max(60, Math.ceil(n / 20))); // the whole map every ~20 frames
      for (let k = 0; k < per; k++) {
        if (this.i >= n) this.i = 0;
        const it = this.items[this.i], o = it.o, r = it.r;
        if (it.fused || (it.top && !it.top.parent)) { this.items[this.i] = this.items[this.items.length - 1]; this.items.pop(); if (this.items.length < n) break; continue; } // (picked up, gone: dropped from the list)
        this.i++;
        const d = _c.copy(it.c).applyMatrix4(o.matrixWorld).distanceTo(cam);
        if (it.dr) { // drawn at all? (3 m of slack so nothing flickers on the line)
          const far = D ? D[0] + D[1] * r : Infinity, hide = it.hid ? d > far - 3 : d > far;
          if (hide !== it.hid) { it.hid = hide; if (hide) { it.mask = o.layers.mask; o.layers.set(HIDE); } else o.layers.mask = it.mask; }
        }
        if (it.cs) { // casting a shadow?
          const sd = shadowDist(r), off = shadows && (it.off ? d > sd - 3 : d > sd);
          if (off !== it.off) { it.off = off; o.castShadow = !off; }
        }
      }
    }
    // everything back as it was built (Settings → Ultra does this by itself, a slice at a time)
    reset() {
      for (const l of this.lights) l.shadow.autoUpdate = true;
      for (const it of this.items) { if (it.hid) { it.o.layers.mask = it.mask; it.hid = false; } if (it.off) { it.o.castShadow = true; it.off = false; } }
    }
  }
  SS.Lod = Lod;
})(window.SS);
