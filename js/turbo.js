// DEAD HOURS — turbo: the same picture for less work
// Nothing in here changes how the game looks. It is loaded right after three.js and before everything else, and does this:
// 1. Lamps that are off or too far away to reach a pixel are skipped by the shaders (they used to be worked out in full).
// 2. Things that have not moved since the last frame do not have their place in the world worked out again.
// 3. Everything solid is drawn grouped by shader, then by material, then front to back: far fewer switches on the graphics card.
// 4. SS.Fuse: the small things a map is made of are baked together into a few big meshes while the match starts. The originals
//    stay where they are (collisions, secrets, quests, doors all still work on them); one that moves, hides, changes or goes
//    is taken out of the big mesh in the same moment and draws itself again.
// 5. SS.Gpu: what a match has put on the graphics card is taken off it again when the match ends, and what the next one needs is
//    put there while the loading screen is up instead of in the middle of a fight.
window.SS = window.SS || {};
(function (SS) {
  if (!window.THREE || /[?&]turbo=0/.test(location.search)) return; // (?turbo=0 in the address: the old way, to compare)
  const O3 = THREE.Object3D.prototype, OBR = O3.onBeforeRender, OAR = O3.onAfterRender;

  // ---------- 1. lamps that reach nothing cost nothing ----------
  {
    const C = THREE.ShaderChunk, RE = 'RE_Direct( directLight, geometry, material, reflectedLight );';
    let n = 0; const src = C.lights_fragment_begin, end = src.indexOf('NUM_DIR_LIGHTS'); // (the sun and the moon reach everything)
    const head = src.slice(0, end).split(RE).join('if ( directLight.visible ) { ' + RE + ' }').replace(/if \( directLight\.visible \)/g, (m) => (n++, m));
    if (end > 0 && n === 2) C.lights_fragment_begin = head + src.slice(end);
  }

  // (nothing in the game bends: a part that rides on something needs one matrix, not a blend of four)
  Object.assign(THREE.ShaderChunk, {
    skinbase_vertex: '#ifdef USE_SKINNING\n\tmat4 boneMatX = getBoneMatrix( skinIndex.x );\n#endif',
    skinning_vertex: '#ifdef USE_SKINNING\n\ttransformed = ( boneMatX * vec4( transformed, 1.0 ) ).xyz;\n#endif',
    skinnormal_vertex: '#ifdef USE_SKINNING\n\tobjectNormal = mat3( boneMatX ) * objectNormal;\n#endif',
  });

  // ---------- 2. standing still is free ----------
  // (moved: what SS.Fuse has baked and somebody has now moved)
  const moved = []; let epoch = 0;
  O3.updateMatrix = function () {
    const p = this.position, q = this.quaternion, s = this.scale, c = this._tm;
    if (c && c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q._x && c[4] === q._y && c[5] === q._z && c[6] === q._w && c[7] === s.x && c[8] === s.y && c[9] === s.z) return;
    const t = c || (this._tm = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    t[0] = p.x; t[1] = p.y; t[2] = p.z; t[3] = q._x; t[4] = q._y; t[5] = q._z; t[6] = q._w; t[7] = s.x; t[8] = s.y; t[9] = s.z;
    this.matrix.compose(p, q, s); this.matrixWorldNeedsUpdate = true;
    if (c) { this._mv = epoch; if (this._fz) moved.push(this); }
  };
  // a new parent means a new place in the world, even if nothing else changed
  const add0 = O3.add; O3.add = function (o) { if (arguments.length === 1 && o) { o._tm = null; o.matrixWorldNeedsUpdate = true; for (let p = this; p; p = p.parent) if (p._cut) p._cut = false; } return add0.apply(this, arguments); };

  // ---------- 5a. what is on the graphics card ----------
  const LIVE = new Set();
  {
    const E = THREE.EventDispatcher.prototype, a0 = E.addEventListener, r0 = E.removeEventListener;
    E.addEventListener = function (type, fn) { if (type === 'dispose' && (this.isBufferGeometry || (this.isTexture && !this.isDepthTexture))) LIVE.add(this); return a0.call(this, type, fn); };
    E.removeEventListener = function (type, fn) { if (type === 'dispose') LIVE.delete(this); return r0.call(this, type, fn); };
  }
  const freeable = (o) => o.isBufferGeometry || (o.image && !o.isVideoTexture && (o.image.data || o.image.getContext || o.image.src));
  SS.Gpu = {
    LIVE,
    mark() { return new Set(LIVE); },
    // everything put there since the mark goes (three.js puts a thing back by itself if it is ever drawn again)
    free(mark) { let n = 0; for (const o of [...LIVE]) if (!(mark && mark.has(o)) && freeable(o)) { o.dispose(); n++; } return n; },
    // pictures that have been painted over since they were sent there: sent again
    pics(r, scene) { const seen = new Set(); scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) { if (!m || seen.has(m)) continue; seen.add(m); for (const k in m) { const t = m[k]; if (t && t.isTexture && !seen.has(t)) { seen.add(t); if (t.version > 0 && t.image && (t.image.width || t.image.data)) try { r.initTexture(t); } catch (e) { /* it goes up when it is drawn */ } } } } }); },
    // behind the loading screen: every picture and every shape of this scene goes to the card now
    warm(r, scene, cam) {
      const seen = new Set(), M = (m) => { for (const k in m) { const t = m[k]; if (t && t.isTexture && !seen.has(t)) { seen.add(t); if (t.image && (t.image.width || t.image.data) && t.version > 0) try { r.initTexture(t); } catch (e) { /* it goes up when it is drawn */ } } } };
      const cull = []; scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (!seen.has(m)) { seen.add(m); M(m); if (m.uniforms) for (const k in m.uniforms) { const u = m.uniforms[k]; if (u && u.value && u.value.isTexture) M({ u: u.value }); } } }); if (o.frustumCulled && (o.isMesh || o.isLine || o.isPoints)) { cull.push(o); o.frustumCulled = false; } });
      try { if (cam) r.render(scene, cam); } finally { for (const o of cull) o.frustumCulled = true; }
    },
  };

  // ---------- 3. the order things are drawn in ----------
  // (three.js r128 means to sort by shader but the field it looks at is empty, so it switched shader with almost every material)
  // A material used both on a single thing and on a batch (InstancedMesh) needs two shaders. three.js remembers only the last one, so it
  // worked the other one out again, from nothing, every time it met the material: fifty times a frame, more than all the drawing. Now each kind has its own memory.
  let batch = false;
  THREE.InstancedMesh.prototype.onBeforeRender = () => { batch = true; }; THREE.InstancedMesh.prototype.onAfterRender = () => { batch = false; };
  SS.turboSort = (r) => {
    r.debug.checkShaderErrors = /[?&]check/.test(location.search); // (?check in the address: every shader is waited for and its mistakes are printed)
    const props = r.properties, get0 = props.get, twin = new WeakMap();
    props.get = (o) => { if (!batch || !o.isMaterial) return get0(o); let t = twin.get(o); if (!t) twin.set(o, (t = {})); return t; };
    const pid = (m) => { let k = m._pid; if (k === undefined) { const p = props.get(m).currentProgram; if (!p) return -1; k = m._pid = p.id; } return k; };
    r.setOpaqueSort((a, b) => {
      if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;
      if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
      const m = a.material, n = b.material;
      if (m !== n) { const p = pid(m), q = pid(n); return p !== q ? p - q : m.id - n.id; }
      const i = a.object.isInstancedMesh ? 1 : 0, j = b.object.isInstancedMesh ? 1 : 0; if (i !== j) return i - j; // (one material on both kinds: two shaders, so not mixed)
      return a.z !== b.z ? a.z - b.z : a.id - b.id;
    });
  };

  // ---------- 4. small things baked together ----------
  const PLAIN = { position: 3, normal: 3, uv: 2, color: 3 }, MAXV = 65000, HIDE = 2;
  const DRAW = { low: [16, 80], medium: [22, 110], high: [30, 150], ultra: [48, 260] }; // (as in js/lod.js: past this the smallest are not drawn)
  const _m = new THREE.Matrix4(), _n3 = new THREE.Matrix3(), _v = new THREE.Vector3(), _s = new THREE.Sphere(), _w = new THREE.Vector3(), _box = new THREE.Box3();
  const NOOP = () => {};

  // can this one be baked at all?
  // (see-through things only where the order inside the baked mesh cannot matter: glows that add up, and layers with a drawing order of their own)
  const fitM = (m, o) => !!m && (m.transparent ? m.depthWrite === false && (m.blending === THREE.AdditiveBlending || o.renderOrder !== 0) : m.blending === THREE.NormalBlending && m.depthWrite !== false) && m.visible !== false && !m.isShaderMaterial && !m.wireframe && m.depthTest !== false
    && (m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile || !!m.userData.real); // (a shader of its own may need the thing's own axes; js/real.js is taught to bring them along)
  function fit(o) {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.zref || o.userData.noFuse || o.userData.zb || o.userData.fuse || o.name === 'zbatch') return false;
    const m = o.material, g = o.geometry; if (Array.isArray(m) ? !m.length || !m.every((q) => fitM(q, o)) : !fitM(m, o)) return false;
    if (!o.frustumCulled || o.customDepthMaterial || o.onBeforeRender !== OBR || o.onAfterRender !== OAR) return false;
    if (!g || !g.isBufferGeometry || Object.keys(g.morphAttributes || {}).length || g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return false;
    const A = g.attributes, P = A.position; if (!P || P.count > 5000 || P.count < 3 || (!A.normal && ![].concat(m).every((q) => q.isMeshBasicMaterial))) return false;
    for (const k in A) if (PLAIN[k] !== A[k].itemSize || A[k].isInterleavedBufferAttribute || A[k].normalized || A[k].usage === THREE.DynamicDrawUsage) return false;
    return true;
  }
  // two materials that say the same thing are one material, for as long as both keep saying it. Their colour, shine and glow may differ:
  // those go into the baked mesh, corner by corner, and MIX reads them from there
  const DULL = { uuid: 1, id: 1, name: 1, userData: 1, version: 1, _pid: 1, _listeners: 1, onBeforeCompile: 1, customProgramCacheKey: 1, color: 1, vertexColors: 1 }, STD = { emissive: 1, emissiveIntensity: 1, roughness: 1, metalness: 1 };
  function says(m) {
    const st = m.isMeshStandardMaterial; let s = ''; for (const k of Object.keys(m)) { if (DULL[k] || (st && STD[k])) continue; const v = m[k]; if (v === null || v === undefined || typeof v === 'function') continue; s += k + ':' + (typeof v !== 'object' ? v : v.isColor ? v.r.toFixed(4) + v.g.toFixed(4) + v.b.toFixed(4) : v.isTexture ? 'T' + v.id : v.isVector2 ? v.x + ',' + v.y : JSON.stringify(v)) + ';'; }
    return m.userData.real ? s + JSON.stringify(m.userData.real) : s;
  }
  const sig = (m, t = []) => { const c = m.color, e = m.emissive; t[0] = c ? c.r : 0; t[1] = c ? c.g : 0; t[2] = c ? c.b : 0; t[3] = e ? e.r + e.g * 7 + e.b * 31 : 0; t[4] = m.emissiveIntensity || 0; t[5] = m.opacity; t[6] = m.map ? m.map.id : 0; t[7] = m.visible ? 1 : 0; t[8] = m.version; t[9] = m.transparent ? 1 : 0; t[10] = m.roughness || 0; t[11] = m.metalness || 0; return t; };

  // how one material looks, as numbers: colour, glow, roughness, metal
  const look1 = (m) => { const c = m.color || { r: 1, g: 1, b: 1 }, st = m.isMeshStandardMaterial, e = st && m.emissive, i = e ? m.emissiveIntensity : 0; return [c.r, c.g, c.b, e ? e.r * i : 0, e ? e.g * i : 0, e ? e.b * i : 0, st ? m.roughness : 1, st ? m.metalness : 0]; };
  let WHITE = null; const white = () => { if (!WHITE) { WHITE = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat); WHITE.needsUpdate = true; } return WHITE; };
  function mixed(m) {
    const n = m.clone(), std = m.isMeshStandardMaterial, real = m.userData.real ? m.onBeforeCompile : null; n.name = 'mix'; n.color.setRGB(1, 1, 1); n.vertexColors = true; if (!n.map) n.map = white(); // (a plain colour is a white picture, painted: one shader for both)
    if (m.defines) n.defines = Object.assign({}, m.defines);
    if (std) {
      n.onBeforeCompile = function (sh) {
        if (real) real.call(this, sh); const C = THREE.ShaderChunk;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aMx; attribute vec3 aEm; varying vec2 vMx; varying vec3 vEm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMx = aMx; vEm = aEm;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMx; varying vec3 vEm;').replace('#include <roughnessmap_fragment>', C.roughnessmap_fragment).replace('#include <metalnessmap_fragment>', C.metalnessmap_fragment)
          .replace('float roughnessFactor = roughness;', 'float roughnessFactor = vMx.x;').replace('float metalnessFactor = metalness;', 'float metalnessFactor = vMx.y;').replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = vEm;');
      };
      n.customProgramCacheKey = () => 'mix' + (real ? 'real' : '');
    }
    return n;
  }
  // what decides which shader a baked material needs
  const kindOf = (m) => m.type + (m.side || 0) + '|' + ['normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'emissiveMap', 'alphaMap', 'aoMap', 'envMap', 'specularMap', 'gradientMap'].map((k) => (m[k] ? 1 : 0)).join('') + '|' + [m.alphaTest, m.flatShading, m.fog, m.toneMapped, m.dithering, m.premultipliedAlpha, m.combine].join() + (m.userData.real ? 'r' + JSON.stringify(m.defines) : '');
  const ONE = new THREE.Matrix4();

  class Fuse {
    constructor(game) {
      this.g = game; this.scene = game.scene; this.lod = game.lod; this.recs = []; this.meshes = []; this.anc = new Map(); this.mats = new Map(); this.matL = []; this.t = 0; this.stage = 0; this.i = 0; this.j = 0; this.n = 0; this.again = new Set(); this.tries = new WeakMap(); this.todo = []; this.inst = []; this.tamed = []; this.mine = []; this.wait = []; this.bones = []; this.skels = []; this.first = true; this.rig = !!(game.renderer || SS.renderer) && (game.renderer || SS.renderer).capabilities.floatVertexTextures;
      this.stats = { seen: 0, baked: 0, out: 0, meshes: 0 };
      const box = this.box = new THREE.Group(); box.name = 'zbatch'; box.userData.fuse = 1; box.matrixAutoUpdate = false; box.updateMatrixWorld = NOOP; this.scene.add(box); // (what is baked stands where it is)
    }
    skipped() {
      const g = this.g, s = new Set(); for (const z of g.zombies) s.add(z.root);
      for (const id in g.remotes) { s.add(g.remotes[id].root); s.add(g.remotes[id].ring); }
      return s;
    }
    // while the loading screen is up: the shaders the baked meshes will want. One small triangle of each kind, to be drawn once and taken away again
    warm() {
      const K = new Map(), box = new THREE.Group(), geo = (rig) => { const G = new THREE.BufferGeometry(), a = (k, n, A = Float32Array) => G.setAttribute(k, new THREE.BufferAttribute(new A(3 * n), n)); a('position', 3); a('normal', 3); a('uv', 2); a('color', 3); a('aMx', 2); a('aEm', 3); a('aRP', 3); a('aRN', 3); if (rig) a('skinIndex', 4, Uint16Array); return G; };
      this.scene.traverse((o) => { if (o.isMesh && fit(o)) for (const m of [].concat(o.material)) { const k = kindOf(m); if (!K.has(k)) K.set(k, m); } });
      const g0 = geo(false), g1 = geo(true), hold = new THREE.Group(); box.add(hold);
      for (const m of K.values()) for (const rig of this.rig ? [0, 1] : [0]) {
        const q = mixed(m); let o; if (rig) { q.skinning = true; o = new THREE.SkinnedMesh(g1, q); o.bind(this.sk0 || (this.sk0 = new THREE.Skeleton([hold], [ONE])), ONE); } else o = new THREE.Mesh(g0, q);
        o.castShadow = o.receiveShadow = true; o.raycast = NOOP; box.add(o); this.mine.push(q);
      }
      if (this.sk0) this.skels.push(this.sk0); box.name = 'zbatch'; this.kinds = K.size; return box;
    }
    // first look: who is there (or, later on, only the ones in "only")
    look(only) {
      epoch++; this.look0 = []; const put = (o, top, root) => this.look0.push({ o, top, root, m: o.matrixWorld.elements.slice(), mat: o.material, geo: o.geometry, pv: o.geometry.attributes.position.version });
      if (only) for (const o of only) { let r = o; while (r.parent && r.parent !== this.scene) r = r.parent; if (r.parent && !o._fz && fit(o)) put(o, null, r); }
      else {
        const skip = this.skipped();
        for (const top of this.scene.children) {
          if (skip.has(top) || top.isLight || top.name === 'zbatch' || top.userData.fuse) continue;
          const L = [], walk = (o) => { if (o.userData.noFuse) return; if (fit(o)) L.push(o); else if (o.isInstancedMesh && !o.frustumCulled && o.instanceMatrix.usage !== THREE.DynamicDrawUsage && [].concat(o.material).every((m) => m && !m.isShaderMaterial)) this.inst.push({ im: o, v: o.instanceMatrix.version, n: o.count }); for (const c of o.children) walk(c); }; walk(top);
          const big = L.length > 40 && top !== this.g.pRoot ? top : null; // (a storey, a part of town: its big meshes come and go with it)
          for (const o of L) put(o, big, top);
        }
      }
      this.said = new Map(); this.hear = 0; // (what their materials say is written down over the next frames)
      this.stats.seen += this.look0.length;
    }
    // second look: whoever has not stirred goes in. What moves as one piece (a ride, an arm) is baked too, as a part of the piece that moves
    // (a few milliseconds a frame: "yield" hands the frame back)
    *choose() {
      const late = () => performance.now() > this.until;
      const B = new Map(), lodOf = new Map(); if (this.lod) for (const it of this.lod.items) lodOf.set(it.o, it);
      const word = new Map(); for (const [m, s] of this.said) { if (late()) yield; const w = says(m); word.set(m, w + look1(m).join() === s ? w : 'only ' + m.id); } this.said = null; const nr = new Map(); const num = (s) => { let n = nr.get(s); if (!n) nr.set(s, (n = nr.size + 1)); return n; };
      for (const r of this.look0) {
        if (late()) yield; const o = r.o, rig = this.rig && this.first && r.root !== this.g.pRoot, self = o._mv === epoch; if ((self && !rig) || o._fz || o.material !== r.mat || o.geometry !== r.geo || r.geo.attributes.position.version !== r.pv || !o.visible || !fit(o)) continue;
        let hold = self ? o : null, p = o.parent, layer = 0; while (p && p !== this.scene) { if (!hold && p._mv === epoch) hold = p; if (p.isGroup && p.renderOrder) layer = 1; p = p.parent; } if (!p || layer) continue;
        if (!hold || !o.matrixAutoUpdate) { const e = o.matrixWorld.elements; let ok = true; for (let k = 0; ok && k < 16; k++) if (Math.abs(e[k] - r.m[k]) > 1e-6) ok = false; if (!ok) continue; } // (hold: the nearest thing above it that moves)
        const it = lodOf.get(o); if (o.layers.mask !== 1 && !(it && it.hid)) continue;
        const cs = it && it.off ? true : o.castShadow, g = r.geo, A = g.attributes; if (!g.boundingSphere) g.computeBoundingSphere();
        _s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); if (!(_s.radius > 0) || !isFinite(_s.radius)) continue; const R = _s.radius, size = R < 0.16 ? 0 : R < 0.5 ? 1 : R < 1.2 ? 2 : 3, cell = size < 2 ? 28 : 20;
        const rec = { o, root: r.root, it, geo: g, pv: r.pv, mat: r.mat, on: true, p: o.parent, hold, self, rig: !!hold && rig, top: hold ? null : r.top, parts: [], cs: o.castShadow, ro: o.renderOrder };
        if (rec.rig) { const h = hold.matrixWorld.elements; rec.reach = Math.hypot(_s.center.x - h[12], _s.center.y - h[13], _s.center.z - h[14]) + R; }
        const full = g.index ? g.index.count : A.position.count, G = Array.isArray(r.mat) ? g.groups.map((q) => ({ m: r.mat[q.materialIndex], a: q.start, n: Math.min(q.count, full - q.start) })).filter((q) => q.m && q.n > 0) : [{ m: r.mat, a: 0, n: full }];
        for (const q of G) {
          const m = q.m, lamp = m.isMeshBasicMaterial || (m.emissive && m.emissiveIntensity > 0 && m.emissive.r + m.emissive.g + m.emissive.b > 0.15);
          const kind = num(word.get(m)) + '|' + (cs ? 1 : 0) + (o.receiveShadow ? 1 : 0) + (A.uv ? 'u' : '') + (A.normal ? '' : 'f') + (o.renderOrder ? 'o' + o.renderOrder : '') + '|', key = kind + (rec.rig ? 'r' + (size < 2 ? 1 : 2) + '|' + Math.floor(hold.matrixWorld.elements[12] / 40) + ',' + Math.floor(hold.matrixWorld.elements[14] / 40) : hold ? 'h' + hold.id : size + '|' + (r.top ? r.top.id : 0) + '|' + Math.floor(_s.center.x / cell) + ',' + Math.floor(_s.center.z / cell) + ',' + Math.floor((_s.center.y + 1) / 6));
          let b = B.get(key); if (!b) B.set(key, (b = { mat: m, cs, rs: o.receiveShadow, uv: !!A.uv, nor: !!A.normal, ro: o.renderOrder, real: !!m.userData.real, top: rec.top, hold: rec.rig ? null : hold, rig: rec.rig, far: (!hold || rec.rig) && size < 3 && !lamp, list: [], v: 0, n: 0, R: 0, wide: hold ? null : kind + Math.min(size, 2) + '|' + (r.top ? r.top.id : 0) + '|', c: hold ? null : _s.center.clone() }));
          b.list.push({ r: rec, m, a: q.a, n: q.n, b: null, i0: 0, i1: 0 }); b.v += A.position.count; b.n += q.n; b.R = Math.max(b.R, R);
        }
      }
      this.look0 = null;
      for (const cell of [60, 1e6]) { // nobody of its kind nearby: then with those further away
        const W = new Map(); for (const [k, b] of B) { if (b.list.length > 1 || !b.wide || b.v > 1600) continue; const w = b.wide + cell + '|' + Math.floor(b.c.x / cell) + ',' + Math.floor(b.c.z / cell), e = W.get(w); if (!e) W.set(w, [k]); else e.push(k); }
        for (const [w, ks] of W) { if (ks.length < 2) continue; const a = B.get(ks[0]); for (const k of ks) { const b = B.get(k); B.delete(k); if (b === a) continue; a.list.push(...b.list); a.v += b.v; a.n += b.n; a.R = Math.max(a.R, b.R); a.far = a.far && b.far; } B.set(w, a); }
      }
      const alone = new Set(); for (const b of B.values()) if (b.list.length < 2) alone.add(b); // (nobody to share with: it stays as it is...
      for (const b of B.values()) { // ...unless it is one face of a box whose other faces go in: then all of it does)
        if (alone.has(b) && !Array.isArray(b.list[0].r.mat)) continue;
        let c = null; for (const q of b.list) { const v = q.r.geo.attributes.position.count; if (!c || c.v + v > MAXV) this.todo.push((c = Object.assign({}, b, { list: [], v: 0, n: 0 }))); c.list.push(q); c.v += v; c.n += q.n; }
      }
      for (const b of this.todo) { // more than one colour (or shine, or glow) in it: they go into the mesh
        if (late()) yield;
        const a = b.list[0].m, A = look1(a).join(); b.mix = b.rig || b.list.some((q) => q.m !== a && (look1(q.m).join() !== A || q.m.vertexColors !== a.vertexColors)); if (b.mix) { b.mat = mixed(a); if (b.rig) b.mat.skinning = true; this.mine.push(b.mat); } b.col = b.mix || !!a.vertexColors; b.std = b.mix && !!a.isMeshStandardMaterial;
      }
    }
    // one big mesh, a few milliseconds at a time (false: more to do)
    bake(b, until) {
      let w = b.w; if (!w) { w = b.w = { i: 0, v: 0, n: 0, P: new Float32Array(b.v * 3), N: b.nor ? new Float32Array(b.v * 3) : null, U: b.uv ? new Float32Array(b.v * 2) : null, C: b.col ? new Float32Array(b.v * 3) : null, X: b.std ? new Float32Array(b.v * 2) : null, E: b.std ? new Float32Array(b.v * 3) : null, RP: b.real ? new Float32Array(b.v * 3) : null, RN: b.real ? new Float32Array(b.v * 3) : null, SI: b.rig ? new Uint16Array(b.v * 4) : null, I: new Uint16Array(b.n) }; }
      while (w.i < b.list.length) {
        const q = b.list[w.i++], r = q.r, o = r.o, g = r.geo, A = g.attributes, p = A.position.array, n = b.nor ? A.normal.array : p, vc = A.position.count, v0 = w.v; _m.copy(o.matrixWorld);
        let sx = 1, sy = 1, sz = 1; if (w.RP) { const s = _m.elements; sx = Math.hypot(s[0], s[1], s[2]); sy = Math.hypot(s[4], s[5], s[6]); sz = Math.hypot(s[8], s[9], s[10]); }
        if (r.hold) { if (r.self) _m.identity(); else { _m.copy(o.matrix); for (let u = o.parent; u && u !== r.hold; u = u.parent) _m.premultiply(u.matrix); } } // (its place on the thing that moves)
        if (w.SI) { let k = this.bones.indexOf(r.hold); if (k < 0) k = this.bones.push(r.hold) - 1; for (let i = v0 * 4, e4 = (v0 + vc) * 4; i < e4; i += 4) w.SI[i] = k; const H = b.holds || (b.holds = new Map()); H.set(r.hold, Math.max(H.get(r.hold) || 0, r.reach)); }
        const e = _m.elements, flip = _m.determinant() < 0; _n3.getNormalMatrix(_m); const N = _n3.elements;
        for (let i = 0; i < vc; i++) {
          const a = i * 3, d = (v0 + i) * 3, x = p[a], y = p[a + 1], z = p[a + 2], nx = n[a], ny = n[a + 1], nz = n[a + 2];
          w.P[d] = e[0] * x + e[4] * y + e[8] * z + e[12]; w.P[d + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; w.P[d + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          if (!w.N) continue; let X = N[0] * nx + N[3] * ny + N[6] * nz, Y = N[1] * nx + N[4] * ny + N[7] * nz, Z = N[2] * nx + N[5] * ny + N[8] * nz; const l = Math.hypot(X, Y, Z) || 1; w.N[d] = X / l; w.N[d + 1] = Y / l; w.N[d + 2] = Z / l;
          if (w.RP) { w.RP[d] = x * sx; w.RP[d + 1] = y * sy; w.RP[d + 2] = z * sz; w.RN[d] = nx; w.RN[d + 1] = ny; w.RN[d + 2] = nz; }
        }
        if (w.U) w.U.set(A.uv.array.subarray(0, vc * 2), v0 * 2); if (w.C) { const k = b.mix ? look1(q.m) : [1, 1, 1], ca = q.m.vertexColors && A.color ? A.color.array : null; for (let i = 0; i < vc; i++) { const d = (v0 + i) * 3, a = i * 3; for (let j = 0; j < 3; j++) { w.C[d + j] = k[j] * (ca ? ca[a + j] : 1); if (w.E) w.E[d + j] = k[3 + j]; } if (w.X) { w.X[(v0 + i) * 2] = k[6]; w.X[(v0 + i) * 2 + 1] = k[7]; } } }
        const ix = g.index ? g.index.array : null; q.i0 = w.n;
        for (let i = q.a; i + 2 < q.a + q.n; i += 3) { const a = ix ? ix[i] : i, c = ix ? ix[i + 1] : i + 1, d = ix ? ix[i + 2] : i + 2; w.I[w.n++] = v0 + a; if (flip) { w.I[w.n++] = v0 + d; w.I[w.n++] = v0 + c; } else { w.I[w.n++] = v0 + c; w.I[w.n++] = v0 + d; } }
        q.i1 = w.n; w.v += vc;
        if (performance.now() > until && w.i < b.list.length) return false;
      }
      const G = new THREE.BufferGeometry(), at = (k, a, s) => { if (a) G.setAttribute(k, new THREE.BufferAttribute(a, s)); };
      at('position', w.P, 3); at('normal', w.N, 3); at('uv', w.U, 2); at('color', w.C, 3); at('aMx', w.X, 2); at('aEm', w.E, 3); at('aRP', w.RP, 3); at('aRN', w.RN, 3); at('skinIndex', w.SI, 4); G.setIndex(new THREE.BufferAttribute(w.I, 1)); G.computeBoundingSphere();
      const m = new (b.rig ? THREE.SkinnedMesh : THREE.Mesh)(G, b.mat); if (b.rig) { b.hl = [...b.holds]; b.holds = null; m._bs = new THREE.Sphere(); } m.castShadow = b.cs; m.receiveShadow = b.rs; m.matrixAutoUpdate = false; m.raycast = NOOP; m.userData.fuse = 1; m.userData.noCollide = true; m.name = 'fuse'; m.visible = false; m.renderOrder = b.ro;
      b.w = null; b.mesh = m; b.idx = G.index; b.live = 0; this.meshes.push(b); for (const q of b.list) { q.b = b; this.range(q, false); }
      if (b.rig && this.sk0) m.bind(this.sk0, ONE); if (!b.rig || this.sk0) { m.frustumCulled = false; m.visible = true; (b.hold || this.box).add(m); } return true; // (it goes to the graphics card now, a few each frame, but draws nothing yet)
    }
    // everything baked: the big meshes take over from the originals (they stay in the scene, on a layer nothing draws), all in one frame
    swap(from) {
      if (this.bones.length) { const sk = new THREE.Skeleton(this.bones, this.bones.map(() => ONE)); this.skels.push(sk); for (let k = from; k < this.meshes.length; k++) if (this.meshes[k].rig) this.meshes[k].mesh.bind(sk, ONE); this.bones = []; } this.first = false;
      const T = new Set(); for (let k = from; k < this.meshes.length; k++) { const b = this.meshes[k]; b.mesh.frustumCulled = true; if (!b.mesh.parent) (b.hold || this.box).add(b.mesh); for (const q of b.list) { q.r.parts.push(q); T.add(q.r); } }
      for (const r of T) {
        const o = r.o; if (o._fz) continue; let ok = o.material === r.mat && o.geometry === r.geo && r.geo.attributes.position.version === r.pv && o.parent === r.p && (r.self || o._mv !== epoch);
        const up = [], end = r.hold || this.scene; let p = r.self ? end : o.parent; while (p && p !== end) { if (p._mv === epoch) ok = false; up.push(p); p = p.parent; } if (!p) ok = false; if (!ok) continue;
        if (r.it) { const it = r.it; if (it.hid) { it.hid = false; o.layers.mask = it.mask; } if (it.off) { it.off = false; o.castShadow = true; } it.fused = true; }
        r.cs = o.castShadow; r.on = false; o.layers.set(HIDE); o._fz = r; this.recs.push(r); this.stats.baked++;
        for (const u of up) { let a = this.anc.get(u); if (!a) { this.anc.set(u, (a = { p: u, up: u.parent, on: u.visible, recs: [] })); if (!u._fz) u._fz = a; } a.recs.push(r); }
        if (r.rig) for (let u = r.self ? o.parent : r.hold; u && u !== this.scene; u = u.parent) { let a = this.anc.get(u); if (!a) this.anc.set(u, (a = { p: u, up: u.parent, on: u.visible, recs: [] })); a.recs.push(r); } // (these may move as they like; but are they to be seen?)
        for (const q of r.parts) { let e = this.mats.get(q.m); if (!e) { this.mats.set(q.m, (e = { m: q.m, s: sig(q.m), recs: [], base: null })); this.matL.push(e); } e.recs.push(r); if (q.b.mat !== q.m) { let f = this.mats.get(q.b.mat); if (!f) { this.mats.set(q.b.mat, (f = { m: q.b.mat, s: sig(q.b.mat), recs: [], base: null })); this.matL.push(f); } (f.base || (f.base = new Set())).add(r); } }
        this.show(r); this.cut(o, r);
      }
      this.stats.meshes = this.meshes.length;
    }
    // nothing left to draw in here: the renderer need not even look (three.min.js knows _cut)
    // (true: its place in the world is not needed either. 2: that it is, something rides on it)
    cut(o, r) { let v = true; for (let p = o; p && p !== this.scene; p = p.parent) { if (p === r.hold) v = r.rig ? 2 : 0; if (!v || (p !== o && (p.type !== 'Group' && p.type !== 'Object3D' && !p._fz))) return; for (const c of p.children) { if (!c._cut && !((c.type === 'Group' || c.type === 'Object3D') && !c.children.length)) return; if (c._cut === 2) v = 2; } p._cut = v; } }
    // rows of the same thing (InstancedMesh) had to be drawn even behind your back, because nobody knew where they stand
    tame() {
      for (const t of this.inst) { const im = t.im; if (im.instanceMatrix.version !== t.v || im.count !== t.n || !im.count) continue; const g = im.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const box = new THREE.Box3();
        for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, _m); _s.copy(g.boundingSphere).applyMatrix4(_m); if (isFinite(_s.radius)) { box.expandByPoint(_v.copy(_s.center).addScalar(_s.radius)); box.expandByPoint(_v.copy(_s.center).addScalar(-_s.radius)); } }
        if (box.isEmpty()) continue; im._bs = box.getBoundingSphere(new THREE.Sphere()); im._bs.radius += 0.3; im.frustumCulled = true; this.tamed.push(t); }
      this.inst = [];
    }
    // is it to be seen right now? (hidden, or in something hidden)
    seen(r) { const top = r.top, end = (!r.rig && r.hold) || this.scene; for (let p = r.o; p && p !== end; p = p.parent) if (!p.visible && p !== top) return false; return true; }
    show(r) { if (r.dead) return; const on = this.seen(r); if (on !== r.on) { r.on = on; for (const q of r.parts) this.range(q, on); } }
    range(q, on) {
      const b = q.b, I = b.idx.array; if (on) { if (q.keep) I.set(q.keep, q.i0); b.live++; } else { if (!q.keep) q.keep = I.slice(q.i0, q.i1); I.fill(0, q.i0, q.i1); b.live = Math.max(0, b.live - 1); }
      const u = b.idx.updateRange; if (u.count < 0) { /* (the card has everything so far. If not, this adds to what it still has to fetch: a mesh out of sight fetches nothing for a while) */ u.offset = q.i0; u.count = q.i1 - q.i0; } else { const e = Math.max(u.offset + u.count, q.i1); u.offset = Math.min(u.offset, q.i0); u.count = e - u.offset; } b.idx.needsUpdate = true;
    }
    // it moved, changed or is gone: out of the big mesh, and it draws itself again
    out(r, back) {
      if (r.dead) return; if (r.on) for (const q of r.parts) this.range(q, false); r.dead = true; for (const q of r.parts) { q.keep = null; const b = q.b; b.gone = (b.gone || 0) + 1; if (b.gone >= b.list.length) this.empty = true; } const o = r.o; if (o._fz === r) o._fz = null; for (let p = o; p; p = p.parent) if (p._cut) p._cut = false; if (o.layers.mask === 1 << HIDE) o.layers.mask = 1; this.stats.out++;
      if (r.it) { r.it.fused = false; if (this.lod && this.lod.items && o.parent) this.lod.items.push(r.it); }
      if (back && o.parent) { const n = this.tries.get(o) || 0; if (n < 2) { this.tries.set(o, n + 1); this.again.add(o); } } // (what holds it has started to move: it can ride along with that)
    }
    update(dt) {
      this.n++; this.t += dt; THREE.Object3D.tick = this.n;
      for (let i = this.tamed.length; i-- > 0;) { const t = this.tamed[i], im = t.im; if (im.instanceMatrix.version !== t.v || im.count !== t.n) { im._bs = null; im.frustumCulled = false; this.tamed.splice(i, 1); } }
      if (this.stage === 0) { if (this.t < 0.35) return; this.look(); this.stage = 1; this.t = 0; moved.length = 0; return; } // who stands still?
      if (this.stage === 1 && this.look0 && this.hear < this.look0.length) { const until = performance.now() + 1; while (this.hear < this.look0.length && performance.now() < until) { const r = this.look0[this.hear++]; for (const m of [].concat(r.mat)) if (!this.said.has(m)) this.said.set(m, says(m) + look1(m).join()); } this.t = 0; }
      else if (this.stage === 1) { if (this.t > 1.3) { this.from = this.meshes.length; this.tame(); this.pick = this.choose(); this.stage = 1.5; } }
      else if (this.stage === 1.5) { this.until = performance.now() + 1.6; if (this.pick.next().done) { this.pick = null; this.stage = 2; } }
      else if (this.stage === 2) {
        const until = performance.now() + 1.6; let done = true; while (this.todo.length) { if (!this.bake(this.todo[0], until)) { done = false; break; } this.todo.shift(); if (performance.now() > until) { done = !this.todo.length; break; } }
        if (done) { this.swap(this.from); this.stage = 4; this.t = 0; }
      } else if (this.wait.length && this.t > 1.2) { // put down during the match (a gun on the floor is forty little things)
        const L = []; for (const w of this.wait) if (w.parent) w.traverse((o) => { if (o.isMesh) L.push(o); }); this.wait.length = 0; if (L.length) { this.look(L); this.stage = 1; } this.t = 0;
      } else if (this.again.size > 7 && this.t > 2) { this.look(this.again); this.again.clear(); this.stage = 1; this.t = 0; }
      if (!this.recs.length) return;
      for (const o of moved) { const f = o._fz; if (!f) continue; if (f.self) continue; if (f.recs) { for (const r of f.recs) this.out(r, true); if (o._fz === f) o._fz = null; this.anc.delete(o); } else this.out(f); } moved.length = 0;
      for (const a of this.anc.values()) { // things that hold them
        const p = a.p; if (p.parent !== a.up) { for (const r of a.recs) this.out(r); if (p._fz === a) p._fz = null; this.anc.delete(p); continue; }
        if (p.visible !== a.on) { a.on = p.visible; for (const r of a.recs) if (r.top !== p) this.show(r); }
      }
      const N = this.recs.length, per = Math.ceil(N / 5); // each of them, twelve times a second
      for (let k = 0; k < per; k++) {
        if (this.i >= this.recs.length) this.i = 0; const r = this.recs[this.i]; if (!r) break; if (r.dead) { this.recs[this.i] = this.recs[this.recs.length - 1]; this.recs.pop(); continue; } this.i++;
        const o = r.o; if (o.parent !== r.p || o.material !== r.mat || o.geometry !== r.geo || r.geo.attributes.position.version !== r.pv || o.castShadow !== r.cs || o.layers.mask !== 1 << HIDE || o.renderOrder !== r.ro) { this.out(r); continue; }
        this.show(r);
      }
      for (let k = Math.ceil(this.matL.length / 6); k-- > 0;) { // and their materials: one that starts to glow, fade or change colour leaves the others
        if (this.j >= this.matL.length) this.j = 0; const e = this.matL[this.j++]; if (!e) break; const s = sig(e.m, SG); let same = true; for (let i = 0; i < 12; i++) if (s[i] !== e.s[i]) { same = false; break; } if (same) continue;
        sig(e.m, e.s); if (e.base) for (const r of e.base) this.out(r); for (const r of e.recs) if (!r.dead && r.parts.some((q) => q.m === e.m && q.b.mat !== e.m)) this.out(r);
      }
      const q = SS.settings().quality, D = DRAW[q] || null, sh = !!SS.settings().shadows, cam = this.g.camera.position;
      for (const b of this.meshes) {
        const m = b.mesh; if (b.rig) { // what rides in it is where, right now?
          _box.makeEmpty(); for (const [h, R] of b.hl) { const e = h.matrixWorld.elements; _v.set(e[12] - R, e[13] - R, e[14] - R); _box.min.min(_v); _v.set(e[12] + R, e[13] + R, e[14] + R); _box.max.max(_v); } _box.getBoundingSphere(m._bs); m._bs.radius += 0.5;
        }
        let on = b.live > 0 && (!b.top || (b.top.visible && b.top.parent === this.scene));
        if (on && (b.far || b.cs)) { const s = m._bs || m.geometry.boundingSphere; _w.copy(s.center); if (b.hold) _w.applyMatrix4(m.matrixWorld); const d = _w.distanceTo(cam) - s.radius; if (b.far && D && d > D[0] + D[1] * b.R) on = false; if (b.cs) m.castShadow = !sh || d < 20 + 40 * b.R; }
        m.visible = on;
      }
      if (this.empty) { this.empty = false; for (let i = this.meshes.length; i-- > 0;) { const b = this.meshes[i]; if (b.mesh && b.gone >= b.list.length && this.stage === 4) { if (b.mesh.parent) b.mesh.parent.remove(b.mesh); b.mesh.geometry.dispose(); this.meshes.splice(i, 1); } } }
    }
    dispose() { for (const b of this.meshes) { if (b.mesh.parent) b.mesh.parent.remove(b.mesh); b.mesh.geometry.dispose(); } for (const m of this.mine) m.dispose(); for (const s of this.skels) s.dispose(); this.mine.length = this.skels.length = this.wait.length = 0; for (const r of this.recs) if (!r.dead) { r.o._fz = null; r.o.layers.mask = 1; for (let p = r.o; p; p = p.parent) if (p._cut) p._cut = false; } for (const a of this.anc.values()) if (a.p._fz === a) a.p._fz = null; this.meshes.length = this.recs.length = this.matL.length = 0; this.anc.clear(); this.mats.clear(); moved.length = 0; this.stage = 9; }
  }
  const SG = [];
  Fuse.enabled = true; // (SS.Fuse.enabled = false before a match: everything draws itself, the old way)
  SS.Fuse = Fuse;
})(window.SS);
