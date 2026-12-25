// DEAD HOURS — detailed procedural guns (used in hands, first-person view, loot and teammates)
// Barrel points along +z, the grip/hand is at the origin. userData holds attach points:
//   muzzle (Object3D), eject (Object3D), sight (eye point for aiming), fore (support hand), mag (magazine)
(function (SS) {
  const V3 = THREE.Vector3, PI = Math.PI;
  let M = null;
  function mats() {
    if (M) return M;
    const tex = (draw) => { const t = SS.tex(128, 128, draw); t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
    const noise = (x, s, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
    const brushed = tex((x, s) => { x.fillStyle = '#808080'; x.fillRect(0, 0, s, s); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? 255 : 0},${Math.random() < 0.5 ? 255 : 0},${Math.random() < 0.5 ? 255 : 0},0.05)`; x.fillRect(0, Math.random() * s, s, 1); } noise(x, s, 400, 0.12); });
    const stipple = tex((x, s) => { x.fillStyle = '#808080'; x.fillRect(0, 0, s, s); noise(x, s, 2600, 0.35); });
    const grain = tex((x, s) => {
      x.fillStyle = '#7a4a26'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${Math.random() < 0.6 ? '40,20,8' : '150,100,60'},${0.15 + Math.random() * 0.3})`; x.lineWidth = 0.5 + Math.random() * 1.5; x.beginPath(); const y = Math.random() * s; x.moveTo(0, y); x.bezierCurveTo(s * 0.3, y + Math.random() * 10 - 5, s * 0.6, y + Math.random() * 10 - 5, s, y + Math.random() * 6 - 3); x.stroke(); }
    });
    const std = (color, map, rough, metal, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, map: map || null, roughness: rough, metalness: metal }, extra || {}));
    M = {
      steel: std(0x34363b, brushed, 0.32, 0.85),
      park: std(0x3d3e39, stipple, 0.62, 0.55),
      poly: std(0x1d1e20, stipple, 0.78, 0.05),
      polyTan: std(0x6b5a40, stipple, 0.78, 0.05),
      wood: std(0xb07a4a, grain, 0.55, 0.0),
      rubber: std(0x0f0f10, null, 0.95, 0.0),
      black: std(0x050505, null, 0.9, 0.2),
      brass: std(0xb08d3c, null, 0.3, 0.9),
      shellRed: std(0x8a1a14, null, 0.5, 0.1),
      glass: std(0x10202a, null, 0.05, 0.9, { emissive: 0x020608 }),
      lens: std(0x6a9ab8, null, 0.05, 0.5, { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }), // scope glass you can see through
      dot: new THREE.MeshBasicMaterial({ color: 0xff2020 }),
      tritium: new THREE.MeshBasicMaterial({ color: 0x9cff7a }),
    };
    return M;
  }
  SS.gunMats = mats;

  // ---------- refined shapes: rounded boxes, round parts with chamfered ends, bevelled side profiles ----------
  // a box whose edges and corners are rounded (radius r), with normals that follow the round
  function rboxGeo(w, h, d, r, seg) {
    const s = seg * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, s, s, s), p = g.attributes.position, n = g.attributes.normal, hs = 0.5 / s, v = new V3(), sg = Math.sign;
    const bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      v.set(x - sg(x) * hs, y - sg(y) * hs, z - sg(z) * hs).normalize();
      p.setXYZ(i, sg(x) * bx + v.x * r, sg(y) * by + v.y * r, sg(z) * bz + v.z * r); n.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  }
  // how round a part's edges are: small parts a touch, big housings more, hair-thin plates not at all
  const autoR = (w, h, d) => { const mn = Math.min(w, h, d); return mn < 0.003 ? 0 : Math.min(mn * 0.25, 0.0045 + Math.max(0, mn - 0.03) * 0.08); };
  const boxGeo = (w, h, d, r) => {
    if (r === undefined) r = autoR(w, h, d);
    return r > 0.0004 ? SS.geo(`rb${w}_${h}_${d}_${r}`, () => rboxGeo(w, h, d, r, r > 0.003 ? 2 : 1)) : SS.geo(`b${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d));
  };
  // a round part along y, radius r at -y and r2 at +y, with small chamfers that catch the light on both ends
  function lcylGeo(r, len, r2, seg) {
    const h = len / 2, c = Math.min(0.0025, Math.min(r, r2) * 0.2, len * 0.18), P = [], pt = (x, y) => P.push(new THREE.Vector2(x, y));
    pt(0, -h); pt(r - c, -h); pt(r - c, -h); pt(r, -h + c); pt(r2, h - c); pt(r2 - c, h); pt(r2 - c, h); pt(0, h); // the doubled points keep the flat ends flat
    return new THREE.LatheGeometry(P, seg);
  }
  const cylGeo = (r, len, r2, seg, axis) => {
    const fine = seg > 8 && Math.min(r, r2) >= 0.0035; // 6 and 8 sided parts (hex flash hiders, octagonal brakes) stay faceted
    return SS.geo(`${fine ? 'L' : 'c'}${axis}${r}_${r2}_${len}_${seg}`, () => {
      const g = fine ? lcylGeo(r, len, r2, Math.max(seg, r > 0.014 ? 28 : 20)) : new THREE.CylinderGeometry(r2, r, len, seg);
      return axis === 'z' ? g.rotateX(PI / 2) : axis === 'x' ? g.rotateZ(PI / 2) : g;
    });
  };
  // smooth normals over soft bends (bevels, filleted corners) but keep the flat side faces flat
  function smoothN(geo, crease) {
    geo.computeVertexNormals();
    const pos = geo.attributes.position, nor = geo.attributes.normal, fn = Float32Array.from(nor.array), out = nor.array, cos = Math.cos(crease), map = new Map();
    const key = (i) => `${Math.round(pos.getX(i) * 1e6)}_${Math.round(pos.getY(i) * 1e6)}_${Math.round(pos.getZ(i) * 1e6)}`;
    for (let i = 0; i < pos.count; i++) { const k = key(i); let a = map.get(k); if (!a) map.set(k, (a = [])); a.push(i); }
    const cap = (i) => Math.abs(fn[i * 3]) > 0.9995;
    for (const a of map.values()) for (const i of a) {
      if (cap(i)) continue;
      let x = 0, y = 0, z = 0;
      for (const j of a) { if (cap(j)) continue; const d = fn[i * 3] * fn[j * 3] + fn[i * 3 + 1] * fn[j * 3 + 1] + fn[i * 3 + 2] * fn[j * 3 + 2]; if (d >= cos) { x += fn[j * 3]; y += fn[j * 3 + 1]; z += fn[j * 3 + 2]; } }
      const l = Math.hypot(x, y, z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
    }
    nor.needsUpdate = true; return geo;
  }
  // texture coordinates projected from the side each face looks at: one 12 cm tile, so grain and stipple keep their scale on big parts
  function projUV(geo) {
    geo.computeBoundingBox();
    const bb = geo.boundingBox, L = 0.12, pos = geo.attributes.position, nor = geo.attributes.normal, uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = (pos.getX(i) - bb.min.x) / L, y = (pos.getY(i) - bb.min.y) / L, z = (pos.getZ(i) - bb.min.z) / L, ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
      if (ax >= ay && ax >= az) { uv[i * 2] = z; uv[i * 2 + 1] = y; } else if (ay >= az) { uv[i * 2] = z; uv[i * 2 + 1] = x; } else { uv[i * 2] = x; uv[i * 2 + 1] = y; }
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
  }
  // an outline through [z, y(, fillet)] points, every corner rounded by its own fillet (or the default one)
  function outline(path, pts, rad) {
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const [x, y, rr] = pts[i], r = rr !== undefined ? rr : rad;
      if (!r) { if (i) path.lineTo(x, y); else path.moveTo(x, y); continue; }
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y), d = Math.min(r, la * 0.45, lb * 0.45);
      const x0 = x + ((a[0] - x) / la) * d, y0 = y + ((a[1] - y) / la) * d, x1 = x + ((b[0] - x) / lb) * d, y1 = y + ((b[1] - y) / lb) * d;
      if (i) path.lineTo(x0, y0); else path.moveTo(x0, y0);
      path.quadraticCurveTo(x, y, x1, y1);
    }
  }
  // a part drawn as a side view (z forward, y up), w thick across x, its edges bevelled round; holes cut right through
  function profGeo(pts, w, o) {
    const b = o.b !== undefined ? o.b : Math.min(w * 0.2, 0.004), s = new THREE.Shape();
    outline(s, pts, o.r !== undefined ? o.r : 0.0012);
    for (const hp of o.holes || []) { const p = new THREE.Path(); outline(p, hp, o.hr !== undefined ? o.hr : 0.002); s.holes.push(p); }
    const depth = Math.max(0.0004, w - 2 * b);
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 4, steps: 1 });
    g.rotateY(-PI / 2); g.translate(depth / 2, 0, 0);
    return projUV(smoothN(g, 0.7));
  }

  // Small builder for one gun
  function kit(g) {
    const geo = SS.geo, m = mats();
    let tgt = g, pv = null; // a moving part being built (js/anims.js moves it): what follows goes into it, placed round its pivot
    const add = (mesh, x, y, z, rx = 0, ry = 0, rz = 0) => { if (pv) { x -= pv.x; y -= pv.y; z -= pv.z; } mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.castShadow = true; tgt.add(mesh); return mesh; };
    const shape = (pts, w, mat, o = {}) => add(new THREE.Mesh(geo('p' + JSON.stringify([pts, w, o.b, o.r, o.holes, o.hr]), () => profGeo(pts, w, o)), mat), o.x || 0, o.y || 0, o.z || 0, o.rx || 0, o.ry || 0, o.rz || 0);
    return {
      m, shape,
      // rounded box (radius picked from its size); rbox takes the radius; pbox is a crisp plain box for inlays, slots and serrations
      box: (w, h, d, x, y, z, mat, rx, ry, rz) => add(new THREE.Mesh(boxGeo(w, h, d), mat), x, y, z, rx, ry, rz),
      rbox: (w, h, d, r, x, y, z, mat, rx, ry, rz) => add(new THREE.Mesh(boxGeo(w, h, d, r), mat), x, y, z, rx, ry, rz),
      pbox: (w, h, d, x, y, z, mat, rx, ry, rz) => add(new THREE.Mesh(boxGeo(w, h, d, 0), mat), x, y, z, rx, ry, rz),
      // cylinder along z (r at the back, r2 at the front)
      cyl: (r, len, x, y, z, mat, seg = 16, r2 = r) => add(new THREE.Mesh(cylGeo(r, len, r2, seg, 'z'), mat), x, y, z),
      // cylinder along y
      cylY: (r, len, x, y, z, mat, seg = 12) => add(new THREE.Mesh(cylGeo(r, len, r, seg, 'y'), mat), x, y, z),
      // cylinder along x
      cylX: (r, len, x, y, z, mat, seg = 10) => add(new THREE.Mesh(cylGeo(r, len, r, seg, 'x'), mat), x, y, z),
      sph: (r, x, y, z, mat) => add(new THREE.Mesh(geo(`s2${r}`, () => new THREE.SphereGeometry(r, 16, 12)), mat), x, y, z),
      // a ring round the z axis (grooves, scope rings, swivels)
      ring: (R, t, x, y, z, mat, rx = 0, ry = 0, rz = 0) => add(new THREE.Mesh(geo(`rg${R}_${t}`, () => new THREE.TorusGeometry(R, t, 8, 28)), mat), x, y, z, rx, ry, rz),
      // trigger guard loop under the frame (in the y/z plane)
      guard: (r, x, y, z) => add(new THREE.Mesh(geo(`t2${r}`, () => new THREE.TorusGeometry(r, 0.0032, 8, 20, PI)), m.park), x, y, z, 0, PI / 2, PI),
      // a curved trigger blade hanging from (z, y)
      trig: (z, y, mat) => shape([[z - 0.003, y + 0.009], [z + 0.002, y + 0.009], [z - 0.0005, y, 0.006], [z + 0.003, y - 0.008, 0.002], [z, y - 0.0095, 0.002], [z - 0.0045, y - 0.001, 0.006]], 0.0045, mat, { b: 0.0012, r: 0.001 }),
      // a contoured pistol grip: finger grooves up the front, a palm swell at the back, a flared heel; (y, z) is its centre
      grip: (mat, y, z, o = {}) => {
        const w = o.w || 0.032, h = o.h || 0.095, d = o.d || 0.046, f = d / 2, bk = -d / 2, H = h / 2;
        return shape([[bk + 0.003, H], [f, H], [f + 0.0015, H * 0.55, 0.006], [f - 0.0035, H * 0.3, 0.007], [f + 0.0015, H * 0.03, 0.007], [f - 0.0035, -H * 0.24, 0.007], [f + 0.001, -H * 0.5, 0.007], [f - 0.001, -H * 0.86, 0.006], [f + 0.0015, -H, 0.003], [bk - 0.002, -H, 0.004], [bk - 0.0035, -H * 0.4, 0.016], [bk - 0.001, H * 0.4, 0.016]],
          w, mat, { b: Math.min(0.0045, w * 0.15), x: o.x || 0, y, z, rx: o.rake !== undefined ? o.rake : 0.3 });
      },
      // a magazine hanging from (z, y): h long, d deep, w wide, curving forward by `curve` at the bottom, with a base plate
      mag: (mat, o) => {
        const n = 8, F = [], B = [], c = o.curve || 0, d = o.d;
        let L0 = null;
        for (let i = 0; i <= n; i++) {
          const t = i / n, cz = o.z + c * t * t, cy = o.y - o.h * t, tz = 2 * c * t, ty = -o.h, L = Math.hypot(tz, ty), nz = -ty / L, ny = tz / L;
          F.push([cz + (nz * d) / 2, cy + (ny * d) / 2]); B.push([cz - (nz * d) / 2, cy - (ny * d) / 2]);
          L0 = { cz, cy, tz: tz / L, ty: ty / L };
        }
        F[n].push(0.003); B[n].push(0.003);
        const body = shape(F.concat(B.reverse()), o.w, mat, { b: Math.min(0.004, o.w * 0.15), r: 0 });
        add(new THREE.Mesh(boxGeo(o.w + 0.004, 0.008, d + 0.008), o.base || mat), 0, L0.cy + L0.ty * 0.003, L0.cz + L0.tz * 0.003, Math.atan2(-L0.tz, -L0.ty));
        return body;
      },
      // a stock drawn from the receiver (zf) back to the butt (zb): top and bottom heights at both ends
      stock: (mat, o) => shape([[o.zf, o.yt], [o.zb, o.ytb, 0.012], [o.zb, o.ybb, 0.01], [o.zf + (o.zb - o.zf) * 0.4, (o.yb + o.ybb) / 2, 0.03], [o.zf, o.yb]], o.w, mat, { b: Math.min(0.008, o.w * 0.2) }),
      // picatinny rail: base + teeth
      rail: (len, x, y, z, w = 0.022) => {
        add(new THREE.Mesh(boxGeo(w, 0.006, len, 0.0012), m.park), x, y, z);
        const n = Math.floor(len / 0.01);
        for (let i = 0; i < n; i++) add(new THREE.Mesh(boxGeo(w + 0.002, 0.004, 0.005, 0.0008), m.park), x, y + 0.005, z - len / 2 + 0.005 + i * 0.01);
      },
      redDot: (x, y, z) => {
        add(new THREE.Mesh(boxGeo(0.026, 0.012, 0.05), m.park), x, y + 0.006, z);
        add(new THREE.Mesh(geo('rdTube2', () => new THREE.CylinderGeometry(0.017, 0.017, 0.05, 24, 1, true).rotateX(PI / 2)), m.poly), x, y + 0.03, z);
        add(new THREE.Mesh(geo('rdRing2', () => new THREE.TorusGeometry(0.017, 0.003, 8, 24)), m.poly), x, y + 0.03, z + 0.025);
        add(new THREE.Mesh(geo('rdRing2', () => new THREE.TorusGeometry(0.017, 0.003, 8, 24)), m.poly), x, y + 0.03, z - 0.025);
        add(new THREE.Mesh(boxGeo(0.012, 0.012, 0.03), m.poly), x, y + 0.018, z); // the post that holds the tube up
        const lens = add(new THREE.Mesh(geo('rdLens', () => new THREE.CircleGeometry(0.0155, 18)), new THREE.MeshStandardMaterial({ color: 0x9ab8d0, metalness: 0.6, roughness: 0.05, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })), x, y + 0.03, z + 0.01);
        add(new THREE.Mesh(geo('rdDot', () => new THREE.CircleGeometry(0.0016, 8)), m.dot), x, y + 0.03, z + 0.009, 0, PI, 0);
        add(new THREE.Mesh(cylGeo(0.006, 0.008, 0.006, 16, 'x'), m.poly), x + 0.02, y + 0.03, z);
        return lens;
      },
      scope: (x, y, z) => {
        g.userData.scope = true; // marks a scoped gun (keeps the crosshair as reticle)
        for (const dz of [-0.035, 0.035]) { add(new THREE.Mesh(boxGeo(0.014, 0.022, 0.012), m.park), x, y + 0.008, z + dz); add(new THREE.Mesh(geo('scRing2', () => new THREE.TorusGeometry(0.0145, 0.003, 8, 24)), m.park), x, y + 0.032, z + dz); }
        add(new THREE.Mesh(geo('scTubeO', () => new THREE.CylinderGeometry(0.013, 0.013, 0.16, 24, 1, true).rotateX(PI / 2)), m.steel), x, y + 0.032, z);
        add(new THREE.Mesh(geo('scObjO2', () => new THREE.CylinderGeometry(0.021, 0.014, 0.05, 24, 1, true).rotateX(PI / 2)), m.steel), x, y + 0.032, z + 0.1);
        add(new THREE.Mesh(geo('scEyeO2', () => new THREE.CylinderGeometry(0.014, 0.018, 0.04, 24, 1, true).rotateX(PI / 2)), m.steel), x, y + 0.032, z - 0.095);
        add(new THREE.Mesh(geo('scObjR', () => new THREE.TorusGeometry(0.0205, 0.0018, 8, 24)), m.steel), x, y + 0.032, z + 0.125);
        add(new THREE.Mesh(geo('scEyeR', () => new THREE.TorusGeometry(0.0178, 0.0024, 8, 24)), m.rubber), x, y + 0.032, z - 0.115);
        add(new THREE.Mesh(geo('scLensF', () => new THREE.CircleGeometry(0.019, 18)), m.lens), x, y + 0.032, z + 0.126);
        add(new THREE.Mesh(geo('scLensB', () => new THREE.CircleGeometry(0.016, 18)), m.lens), x, y + 0.032, z - 0.116, 0, PI, 0);
        add(new THREE.Mesh(cylGeo(0.008, 0.016, 0.008, 20, 'y'), m.steel), x, y + 0.05, z); add(new THREE.Mesh(cylGeo(0.0085, 0.005, 0.0085, 20, 'y'), m.rubber), x, y + 0.055, z);
        add(new THREE.Mesh(cylGeo(0.008, 0.016, 0.008, 20, 'x'), m.steel), x + 0.018, y + 0.032, z); add(new THREE.Mesh(cylGeo(0.0085, 0.005, 0.0085, 20, 'x'), m.rubber), x + 0.024, y + 0.032, z);
      },
      // the pieces that follow make one moving part (a slide, a magazine, a cylinder...) turning round (x, y, z), maybe inside
      // another part; null: back to the frame
      part: (name, x = 0, y = 0, z = 0, parent) => {
        if (!name) { tgt = g; pv = null; return null; }
        const P = g.userData.parts || (g.userData.parts = {});
        if (!P[name]) {
          const o = new THREE.Group(), up = parent && P[parent]; o.name = name; o.userData.pv = new V3(x, y, z);
          if (up) { o.position.copy(o.userData.pv).sub(up.userData.pv); up.add(o); } else { o.position.set(x, y, z); g.add(o); }
          P[name] = o;
        }
        tgt = P[name]; pv = P[name].userData.pv; return P[name];
      },
      point: (name, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); g.add(o); g.userData[name] = o; return o; },
    };
  }

  SS.gunKit = kit;

  // ================= Rarity finishes: every tier looks its worth =================
  // Rusty: pitted orange rust and worn wood · Sturdy: clean steel, a green inlay · Tuned: blued steel and carbon fibre, a blue inlay
  // Wicked: black obsidian steel with purple filigree that glows · Bloodforged: blackened steel engraved with gold scrollwork,
  // a carved bone grip, veins of molten red that pulse, a gilded spiked muzzle brake, spikes along the top and a little skull charm
  const FIN = {};
  const ftex = (draw, n = 256) => { const t = SS.tex(n, n, draw); t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const scroll = (x, s, col, w, n) => { // curling engraved scrollwork
    x.strokeStyle = col; x.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      let px = Math.random() * s, py = Math.random() * s, a = Math.random() * 6.28, r = 6 + Math.random() * 14; x.lineWidth = w * (0.6 + Math.random() * 0.8); x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 40; k++) { a += 0.22 + k * 0.004; r *= 0.975; px += Math.cos(a) * r * 0.25; py += Math.sin(a) * r * 0.25; x.lineTo(px, py); }
      x.stroke();
      for (let k = 0; k < 3; k++) { const lx = px + (Math.random() - 0.5) * 20, ly = py + (Math.random() - 0.5) * 20; x.beginPath(); x.ellipse(lx, ly, 4, 1.6, Math.random() * 3, 0, 6.3); x.stroke(); } // little leaves
    }
  };
  function finish(rar) {
    if (FIN[rar]) return FIN[rar];
    const m = mats(), std = (color, map, rough, metal, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, map: map || null, roughness: rough, metalness: metal }, extra || {}));
    let F = null;
    if (rar === 0) {
      const rust = ftex((x, s) => {
        x.fillStyle = '#5a5654'; x.fillRect(0, 0, s, s);
        for (let i = 0; i < 70; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); const px = Math.random() * s, py = Math.random() * s, r = 6 + Math.random() * 30; x.save(); x.translate(px, py); x.scale(r, r * (0.5 + Math.random())); g.addColorStop(0, `rgba(${140 + Math.random() * 40 | 0},${60 + Math.random() * 30 | 0},20,0.85)`); g.addColorStop(1, 'rgba(120,50,20,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); }
        for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '40,18,8' : '200,110,50'},${Math.random() * 0.5})`; x.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); } // pitting
      });
      F = { steel: std(0xffffff, rust, 0.8, 0.45), park: std(0xd8c8b8, rust, 0.85, 0.35), wood: std(0x8a6a4a, m.wood.map, 0.8, 0) };
    } else if (rar === 1) F = {};
    else if (rar === 2) {
      const carbon = ftex((x, s) => { x.fillStyle = '#121418'; x.fillRect(0, 0, s, s); const c = 16; for (let yy = 0; yy < s; yy += c) for (let xx = 0; xx < s; xx += c) { const g = x.createLinearGradient(xx, yy, xx + c, yy + c); const o = ((xx + yy) / c) % 2; g.addColorStop(0, o ? '#2a2e36' : '#0c0e12'); g.addColorStop(1, o ? '#0c0e12' : '#2a2e36'); x.fillStyle = g; x.fillRect(xx + 1, yy + 1, c - 2, c - 2); } }, 128);
      carbon.repeat.set(3, 3);
      F = { steel: std(0x2a3a52, m.steel.map, 0.22, 0.9), park: std(0x1e2836, m.park.map, 0.4, 0.75), poly: std(0xffffff, carbon, 0.35, 0.3), polyTan: std(0xffffff, carbon, 0.35, 0.3) };
    } else if (rar === 3) {
      const fil = ftex((x, s) => { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); scroll(x, s, '#c070ff', 1.6, 22); });
      const obs = ftex((x, s) => { x.fillStyle = '#16121c'; x.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '90,60,130' : '0,0,0'},${Math.random() * 0.25})`; x.fillRect(Math.random() * s, Math.random() * s, 2, 2); } scroll(x, s, 'rgba(200,140,255,0.35)', 1.4, 22); });
      const glow = { emissive: 0xa04aff, emissiveIntensity: 0.9, emissiveMap: fil };
      F = { steel: std(0xffffff, obs, 0.3, 0.5, glow), park: std(0x3a2a48, obs, 0.35, 0.45, glow), poly: std(0x1a1420, m.poly.map, 0.6, 0.2), polyTan: std(0x1a1420, m.poly.map, 0.6, 0.2), wood: std(0x3a1a3a, m.wood.map, 0.5, 0.1),
        core: new THREE.MeshBasicMaterial({ color: 0xd08aff }), aura: 0xa04aff };
    } else {
      const veins = ftex((x, s) => { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); x.lineCap = 'round'; for (let i = 0; i < 30; i++) { let px = Math.random() * s, py = Math.random() * s, a = Math.random() * 6.28; x.strokeStyle = `rgba(255,${60 + Math.random() * 80 | 0},20,1)`; for (let k = 0; k < 9; k++) { x.lineWidth = 2.6 * (1 - k / 9) + 0.5; x.beginPath(); x.moveTo(px, py); a += (Math.random() - 0.5) * 1.6; px += Math.cos(a) * 12; py += Math.sin(a) * 12; x.lineTo(px, py); x.stroke(); } } });
      const black = ftex((x, s) => { x.fillStyle = '#100c0c'; x.fillRect(0, 0, s, s); for (let i = 0; i < 1200; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '60,40,30' : '0,0,0'},${Math.random() * 0.3})`; x.fillRect(Math.random() * s, Math.random() * s, 2, 2); } scroll(x, s, '#d8a840', 2.2, 18); scroll(x, s, '#8a6420', 1, 14); }); // gold scrollwork on blackened steel
      const bone = ftex((x, s) => { x.fillStyle = '#d8ccb0'; x.fillRect(0, 0, s, s); for (let i = 0; i < 50; i++) { x.strokeStyle = `rgba(120,96,64,${0.2 + Math.random() * 0.3})`; x.lineWidth = 1; x.beginPath(); const y = Math.random() * s; x.moveTo(0, y); x.bezierCurveTo(s * 0.3, y + 6, s * 0.6, y - 6, s, y); x.stroke(); } scroll(x, s, 'rgba(70,40,20,0.75)', 2, 10); });
      const pulse = { emissive: 0xff3a10, emissiveIntensity: 1.2, emissiveMap: veins };
      F = { steel: std(0xffffff, black, 0.35, 0.45, pulse), park: std(0xe8b850, null, 0.3, 0.55, { emissive: 0x3a2400, emissiveIntensity: 0.6 }), poly: std(0xcdbf9c, bone, 0.55, 0.05), polyTan: std(0xcdbf9c, bone, 0.55, 0.05), wood: std(0xd8c8a4, bone, 0.5, 0.05), // aged carved bone
        gold: std(0xf0c050, null, 0.28, 0.6, { emissive: 0x4a2c00, emissiveIntensity: 0.7 }), core: new THREE.MeshBasicMaterial({ color: 0xff5a1a }), bone: std(0xe8dcc0, null, 0.6, 0), aura: 0xff3a10, pulse: true };
    }
    return (FIN[rar] = F);
  }
  function dressGun(g, type, rar, A, skinned) { // skinned: a weapon skin (js/skins.js) paints the gun instead of the rarity finish
    const m = mats(), F = finish(rar), swap = { [m.steel.uuid]: F.steel, [m.park.uuid]: F.park, [m.poly.uuid]: F.poly, [m.polyTan.uuid]: F.polyTan, [m.wood.uuid]: F.wood };
    const meshes = []; g.traverse((o) => { if (o.isMesh) meshes.push(o); });
    if (!skinned) for (const o of meshes) { const n = swap[o.material.uuid]; if (n) o.material = n; }
    if (rar === 0) return;
    if (skinned) { if (rar >= 3) g.userData.aura = F.aura; return; } // a skin covers the whole gun: no rarity strips or rune ring on top of it
    const col = SS.RARITY[rar].color;
    const acc = rar >= 3 ? new THREE.MeshBasicMaterial({ color: col }) : new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.4, metalness: 0.5 });
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const me = new THREE.Mesh(geo, mat); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); g.add(me); return me; };
    for (const s of [-1, 1]) add(SS.geo(`acc${A.accentLen}`, () => new THREE.BoxGeometry(0.003, 0.006, A.accentLen)), acc, s * (A.accentX || 0.0245), A.accentY, A.accentZ);
    if (rar < 3) return;
    const mz = g.userData.muzzle ? g.userData.muzzle.position : new V3(0, A.accentY, A.accentZ + A.accentLen);
    // a glowing ring of runes round the barrel just behind the muzzle
    add(SS.geo('runeRing', () => new THREE.TorusGeometry(0.016, 0.0024, 6, 20)), F.core, mz.x, mz.y, mz.z - 0.03);
    if (rar === 3) { // Wicked: a barbed crown on the muzzle
      for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; add(SS.geo('wBarb', () => new THREE.ConeGeometry(0.0035, 0.022, 5)), F.steel, mz.x + Math.cos(a) * 0.014, mz.y + Math.sin(a) * 0.014, mz.z + 0.006, PI / 2 - 0.35 * Math.sin(a), 0, -0.35 * Math.cos(a)); }
    } else { // Bloodforged: a gilded spiked muzzle brake, spikes down the top, a little skull charm, and veins that pulse like a heartbeat
      const brake = add(SS.geo('bfBrake', () => new THREE.CylinderGeometry(0.017, 0.015, 0.04, 8).rotateX(PI / 2)), F.gold, mz.x, mz.y, mz.z + 0.012);
      for (let i = 0; i < 3; i++) add(SS.geo('bfSlot', () => new THREE.BoxGeometry(0.036, 0.004, 0.006)), m.black, mz.x, mz.y, mz.z + 0.0 + i * 0.011);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; add(SS.geo('bfSpike', () => new THREE.ConeGeometry(0.004, 0.03, 5)), F.gold, mz.x + Math.cos(a) * 0.017, mz.y + Math.sin(a) * 0.017, mz.z + 0.034, PI / 2, 0, 0); }
      const n = Math.max(3, Math.round(A.accentLen / 0.04));
      for (let i = 0; i < n; i++) add(SS.geo('bfTop', () => new THREE.ConeGeometry(0.0045, 0.018, 4)), F.gold, 0, A.accentY + 0.02, A.accentZ - A.accentLen / 2 + (i + 0.5) * A.accentLen / n, -0.5);
      const charm = new THREE.Group(); charm.position.set(-0.03, A.accentY - 0.03, A.accentZ - A.accentLen / 2); g.add(charm);
      for (let i = 0; i < 3; i++) add(SS.geo('bfLink', () => new THREE.TorusGeometry(0.004, 0.0012, 4, 8)), F.gold, charm.position.x, charm.position.y - i * 0.007, charm.position.z, 0, i % 2 ? PI / 2 : 0, 0);
      const sk = add(SS.geo('bfSkull', () => new THREE.SphereGeometry(0.008, 8, 6).scale(1, 1.1, 1)), F.bone, charm.position.x, charm.position.y - 0.027, charm.position.z);
      for (const s of [-1, 1]) add(SS.geo('bfEye', () => new THREE.SphereGeometry(0.0022, 5, 4)), F.core, charm.position.x + s * 0.003, charm.position.y - 0.026, charm.position.z + 0.007);
      if (!F.beat) { F.beat = true; brake.onBeforeRender = () => { const t = performance.now() * 0.001, b = Math.pow(Math.max(0, Math.sin(t * 4.2)), 8) + Math.pow(Math.max(0, Math.sin(t * 4.2 - 0.7)), 10) * 0.6; F.steel.emissiveIntensity = 0.7 + b * 1.4; F.core.color.setRGB(1, 0.3 + b * 0.4, 0.1 + b * 0.2); }; F.beatMesh = brake; }
      else brake.onBeforeRender = F.beatMesh.onBeforeRender;
    }
    g.userData.aura = F.aura; // loot and the Mystery Box can glow in the gun's colour
  }

  // ================= Forged in The Witching Hour (js/forge.js) =================
  // The clock-forge makes a weapon into another one: blackened witch-iron with veins of cold teal fire running through
  // the engraving, brass clockwork, ebony furniture with runes burnt into it, a flared bell of a muzzle with bone fangs round
  // its mouth and a ring of fire inside, a vial of souls, a gear on each side that never stops turning, a pocket-watch charm,
  // and on every gun something of its own: four barrels, a gravedigger's spade, organ pipes, a lantern, a bell, a scythe.
  // Every part added here is marked noProbe, so the hands still find the grip and the handguard where they were.
  const TEAL = 0x3cf2e4;
  let FF = null;
  function forgeMats() {
    if (FF) return FF;
    const std = (color, map, rough, metal, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, map: map || null, roughness: rough, metalness: metal }, extra || {}));
    const rune = (x, cx, cy, r) => { // a made-up rune: a stave and a branch or two
      x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx, cy + r); const k = Math.random();
      if (k < 0.33) { x.moveTo(cx, cy - r * 0.4); x.lineTo(cx + r * 0.6, cy - r); x.moveTo(cx, cy + r * 0.1); x.lineTo(cx + r * 0.6, cy - r * 0.4); }
      else if (k < 0.66) { x.moveTo(cx - r * 0.6, cy - r * 0.2); x.lineTo(cx + r * 0.6, cy - r * 0.8); x.moveTo(cx - r * 0.6, cy + r * 0.6); x.lineTo(cx, cy); }
      else { x.moveTo(cx, cy); x.lineTo(cx + r * 0.6, cy + r * 0.6); x.moveTo(cx, cy); x.lineTo(cx - r * 0.6, cy + r * 0.6); x.moveTo(cx, cy - r * 0.5); x.lineTo(cx + r * 0.5, cy - r); }
      x.stroke();
    };
    const veins = ftex((x, s) => { // what glows: the veins along the engraving, and runes
      x.fillStyle = '#000'; x.fillRect(0, 0, s, s); scroll(x, s, '#ffffff', 1.4, 14);
      x.strokeStyle = '#ffffff'; x.lineWidth = 1.5; x.lineCap = 'round'; for (let i = 0; i < 10; i++) rune(x, Math.random() * s, Math.random() * s, 5 + Math.random() * 4);
    });
    const iron = ftex((x, s) => { // blackened, hammered iron with the engraving cut into it
      x.fillStyle = '#17191e'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 150; i++) { const px = Math.random() * s, py = Math.random() * s, r = 3 + Math.random() * 9, gr = x.createRadialGradient(px - r * 0.3, py - r * 0.3, 0, px, py, r); gr.addColorStop(0, 'rgba(130,140,150,0.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
      for (let i = 0; i < 1300; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '90,110,120' : '0,0,0'},${Math.random() * 0.25})`; x.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); }
      scroll(x, s, 'rgba(70,200,190,0.22)', 1, 10);
    });
    const ebony = ftex((x, s) => { // near-black wood with a brass wire inlay
      x.fillStyle = '#1d1411'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(${Math.random() < 0.6 ? '0,0,0' : '80,52,40'},${0.2 + Math.random() * 0.3})`; x.lineWidth = 0.5 + Math.random() * 1.5; x.beginPath(); const y = Math.random() * s; x.moveTo(0, y); x.bezierCurveTo(s * 0.3, y + (Math.random() - 0.5) * 12, s * 0.7, y + (Math.random() - 0.5) * 12, s, y); x.stroke(); }
      x.strokeStyle = 'rgba(210,170,90,0.6)'; x.lineWidth = 1.2; for (let i = 0; i < 5; i++) { const y = Math.random() * s; x.beginPath(); x.moveTo(0, y); x.lineTo(s, y + (Math.random() - 0.5) * 6); x.stroke(); }
    });
    const burnt = ftex((x, s) => { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); x.strokeStyle = '#ffffff'; x.lineWidth = 1.6; x.lineCap = 'round'; for (let i = 0; i < 18; i++) rune(x, Math.random() * s, Math.random() * s, 5 + Math.random() * 4); });
    FF = {
      steel: std(0xffffff, iron, 0.3, 0.75, { emissive: TEAL, emissiveIntensity: 0.9, emissiveMap: veins }),
      park: std(0xc8a04e, null, 0.28, 0.9, { emissive: 0x2a1c04, emissiveIntensity: 0.5 }), // brass fittings
      wood: std(0xffffff, ebony, 0.45, 0.1, { emissive: TEAL, emissiveIntensity: 0.55, emissiveMap: burnt }),
      dark: std(0x101216, null, 0.45, 0.7),
      edge: std(0x1c2226, null, 0.18, 0.9, { emissive: TEAL, emissiveIntensity: 0.55 }), // a blade's edge burning cold
      bone: std(0xe2d6bc, null, 0.6, 0),
      glass: std(0xa8e0e8, null, 0.05, 0.4, { transparent: true, opacity: 0.3, depthWrite: false }),
      core: new THREE.MeshBasicMaterial({ color: 0x8afff4 }), soul: new THREE.MeshBasicMaterial({ color: TEAL }),
    };
    FF.pulse = () => { // the veins and the souls breathe slowly (shared by every forged weapon)
      const t = performance.now() * 0.001, b = 0.5 + 0.5 * Math.sin(t * 2.1);
      FF.steel.emissiveIntensity = 0.55 + b * 0.55; FF.wood.emissiveIntensity = 0.35 + b * 0.35; FF.soul.color.setRGB(0.2 + b * 0.35, 0.9 + b * 0.1, 0.85 + b * 0.1);
    };
    return FF;
  }
  SS.forgeMats = forgeMats;
  const markForged = (g, from) => { for (let i = from; i < g.children.length; i++) g.children[i].traverse((o) => { o.userData.noProbe = true; }); };
  // the little pieces every forged weapon is made of
  function forgeKit(g) {
    const F = forgeMats(), geo = SS.geo;
    const add = (gm, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(gm, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
    const point = (o, dir) => { o.quaternion.setFromUnitVectors(new V3(0, 1, 0), dir.clone().normalize()); return o; };
    const K = {
      add, point,
      // a flared brass mouth on the muzzle (r0 at the barrel, r1 at the rim, L long), bone fangs round the rim and a ring of fire inside
      bell(x, y, z, r0, r1, L, fangs = 6) {
        add(geo(`fgBell${r0}_${r1}_${L}`, () => new THREE.LatheGeometry([[r0 * 0.7, 0], [r0, 0], [r0 * 1.05, L * 0.3], [r0 * 1.22, L * 0.58], [r1 * 0.94, L * 0.88], [r1, L], [r1 * 0.84, L], [r0 * 0.9, L * 0.45], [r0 * 0.7, L * 0.2]].map(([a, b]) => new THREE.Vector2(a, b)), 22).rotateX(PI / 2)), F.park, x, y, z);
        add(geo(`fgBellR${r1}`, () => new THREE.TorusGeometry(r1 * 0.97, Math.max(0.0012, r1 * 0.08), 6, 24)), F.park, x, y, z + L);
        add(geo(`fgBellC${r1}`, () => new THREE.TorusGeometry(r1 * 0.66, Math.max(0.001, r1 * 0.07), 5, 20)), F.core, x, y, z + L * 0.72);
        for (let i = 0; i < fangs; i++) {
          const a = (i / fangs) * PI * 2 + PI / fangs, cx = Math.cos(a), cy = Math.sin(a);
          point(add(geo(`fgFang${r1}`, () => new THREE.ConeGeometry(r1 * 0.2, r1 * 0.95, 5)), F.bone, x + cx * r1 * 0.9, y + cy * r1 * 0.9, z + L + r1 * 0.32), new V3(-cx * 0.45, -cy * 0.45, 1));
        }
      },
      // a brass band round the barrel with a thread of fire through it
      band(x, y, z, R) { add(geo(`fgBand${R}`, () => new THREE.TorusGeometry(R, R * 0.17, 6, 24)), F.park, x, y, z); add(geo(`fgBandC${R}`, () => new THREE.TorusGeometry(R * 1.06, R * 0.06, 4, 24)), F.core, x, y, z); },
      // a cog standing on the side of the gun (its face toward x), turning all the time
      gear(x, y, z, R, dir = 1) {
        const gm = geo(`fgGear${R}`, () => {
          const sh = new THREE.Shape(), n = 10, r = R * 0.8;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * PI * 2, w = (PI * 2) / n;
            [[r, a], [R, a + w * 0.14], [R, a + w * 0.42], [r, a + w * 0.56]].forEach(([rr, aa], j) => { const px = Math.cos(aa) * rr, py = Math.sin(aa) * rr; if (!i && !j) sh.moveTo(px, py); else sh.lineTo(px, py); });
          }
          sh.closePath();
          const hole = new THREE.Path(); hole.absarc(0, 0, R * 0.3, 0, PI * 2, true); sh.holes.push(hole);
          for (let i = 0; i < 4; i++) { const h = new THREE.Path(), a = (i * PI) / 2 + PI / 4; h.absarc(Math.cos(a) * R * 0.56, Math.sin(a) * R * 0.56, R * 0.12, 0, PI * 2, true); sh.holes.push(h); }
          return new THREE.ExtrudeGeometry(sh, { depth: R * 0.18, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -R * 0.09).rotateY(PI / 2);
        });
        const o = add(gm, F.park, x, y, z), sp = 0.0011 * dir * (0.9 + Math.random() * 0.3);
        o.onBeforeRender = () => { o.rotation.x = performance.now() * sp; F.pulse(); };
        add(geo(`fgHub${R}`, () => new THREE.CylinderGeometry(R * 0.3, R * 0.3, R * 0.24, 12).rotateZ(PI / 2)), F.soul, x, y, z);
        return o;
      },
      // a glass vial of souls lying along the gun, brass caps on both ends
      vial(x, y, z, len, r) {
        add(geo(`fgVialG${len}_${r}`, () => new THREE.CylinderGeometry(r, r, len, 14, 1, true).rotateX(PI / 2)), F.glass, x, y, z).renderOrder = 2;
        add(geo(`fgVialL${len}_${r}`, () => new THREE.CylinderGeometry(r * 0.74, r * 0.74, len * 0.9, 12).rotateX(PI / 2)), F.soul, x, y, z);
        for (const s of [-1, 1]) add(geo(`fgVialC${r}`, () => new THREE.CylinderGeometry(r * 1.25, r * 1.25, r * 0.9, 14).rotateX(PI / 2)), F.park, x, y, z + s * (len / 2 + r * 0.3));
      },
      // a pocket watch on three links, its face burning teal
      charm(x, y, z) {
        for (let i = 0; i < 3; i++) add(geo('fgLink', () => new THREE.TorusGeometry(0.004, 0.0012, 4, 8)), F.park, x, y - i * 0.007, z, 0, i % 2 ? PI / 2 : 0, 0);
        add(geo('fgWatch', () => new THREE.CylinderGeometry(0.0095, 0.0095, 0.0045, 18).rotateZ(PI / 2)), F.park, x, y - 0.03, z);
        add(geo('fgWatchF', () => new THREE.CircleGeometry(0.0078, 18).rotateY(PI / 2)), F.core, x + 0.0024, y - 0.03, z);
        add(geo('fgWatchH', () => new THREE.BoxGeometry(0.0008, 0.006, 0.0012).translate(0, 0.0026, 0)), F.dark, x + 0.0028, y - 0.03, z, 0.6, 0, 0);
      },
    };
    return K;
  }
  function forgeGun(g, type, A) {
    const F = forgeMats(), m = mats(), first = g.children.length;
    // the finish: witch-iron, brass, ebony
    const swap = new Map([[m.steel, F.steel], [m.park, F.park], [m.poly, F.wood], [m.polyTan, F.wood], [m.wood, F.wood]]);
    g.traverse((o) => { if (o.isMesh && !Array.isArray(o.material)) { const n = swap.get(o.material); if (n) o.material = n; } });
    const K = forgeKit(g), k = kit(g), mzO = g.userData.muzzle, M = mzO.position.clone(), sx = A.accentX + 0.0035, long = !['pistol', 'revolver'].includes(type);
    for (const s of [-1, 1]) K.gear(s * (sx + 0.0025), A.accentY + 0.005, A.accentZ - A.accentLen * 0.32, long ? 0.017 : 0.0125, s);
    K.vial(sx + 0.0085, A.accentY - 0.009, A.accentZ + A.accentLen * 0.2, Math.min(0.058, A.accentLen * 0.42), long ? 0.0068 : 0.0055);
    K.charm(sx + 0.006, A.accentY - 0.016, A.accentZ - A.accentLen * 0.5);
    let L = 0;
    switch (type) {
      case 'pistol': L = 0.036; K.bell(0, M.y, M.z, 0.0072, 0.015, L); break;
      case 'revolver': // Coffin Nail: a coffin on each side of the barrel, a nail of fire through each lid
        L = 0.04; K.bell(0, M.y, M.z, 0.0102, 0.019, L); K.band(0, M.y, M.z - 0.03, 0.0112);
        for (const s of [-1, 1]) { k.shape([[0.095, 0.0545], [0.112, 0.0595], [0.186, 0.0565], [0.186, 0.0455], [0.112, 0.0425], [0.095, 0.0475]], 0.003, F.dark, { b: 0.0008, x: s * 0.0082 }); k.sph(0.0016, s * 0.0099, 0.0512, 0.142, F.core); }
        break;
      case 'smg': { // Bonechatter: a jawbone under the muzzle, its teeth biting up at the barrel
        L = 0.045; K.bell(0, M.y, M.z, 0.0095, 0.019, L);
        const jy = M.y - 0.024; k.rbox(0.016, 0.007, 0.085, 0.003, 0, jy, M.z - 0.03, F.bone);
        for (let i = 0; i < 6; i++) for (const s of [-1, 1]) K.point(K.add(SS.geo('fgTooth', () => new THREE.ConeGeometry(0.0026, 0.011, 5)), F.bone, s * 0.0045, jy + 0.008, M.z - 0.065 + i * 0.012), new V3(0, 1, 0.25));
        break;
      }
      case 'shotgun': { // Graveshaker: a gravedigger's spade bolted under the muzzle
        L = 0.05; K.bell(0, M.y, M.z, 0.012, 0.024, L, 8);
        k.box(0.008, 0.022, 0.05, 0, M.y - 0.024, M.z - 0.02, F.park);
        k.shape([[M.z - 0.04, M.y - 0.03], [M.z + 0.05, M.y - 0.026], [M.z + 0.12, M.y - 0.046], [M.z + 0.05, M.y - 0.068], [M.z - 0.04, M.y - 0.064]], 0.0045, F.edge, { b: 0.0012, r: 0.004 });
        k.cyl(0.0035, 0.05, 0, M.y - 0.047, M.z - 0.06, F.wood, 10);
        break;
      }
      case 'rifle': // Midnight Requiem: organ pipes along both sides of the handguard
        L = 0.05; K.bell(0, M.y, M.z, 0.0095, 0.02, L); K.band(0, M.y, M.z - 0.035, 0.0105);
        for (const s of [-1, 1]) [0.13, 0.1, 0.075].forEach((len, j) => {
          const y = M.y - 0.016 + j * 0.011, z = M.z - 0.07 - len / 2;
          k.cyl(0.0048, len, s * 0.031, y, z, F.park, 12); k.pbox(0.0034, 0.0022, 0.008, s * 0.031 + s * 0.003, y + 0.002, z + len / 2 - 0.012, F.core);
        });
        break;
      case 'lmg': { // The Long Night: a lantern swinging off the side, a chain looped along the gun
        L = 0.055; K.bell(0, M.y, M.z, 0.011, 0.022, L, 8); K.band(0, M.y, M.z - 0.04, 0.012);
        const lx = 0.042, ly = M.y - 0.03, lz = M.z - 0.17;
        k.box(0.004, 0.016, 0.004, lx, ly + 0.03, lz, F.park); k.ring(0.005, 0.0013, lx, ly + 0.02, lz, F.park, 0, PI / 2, 0);
        K.add(SS.geo('fgLampTop', () => new THREE.ConeGeometry(0.014, 0.012, 6)), F.park, lx, ly + 0.012, lz);
        K.add(SS.geo('fgLampGlass', () => new THREE.CylinderGeometry(0.011, 0.011, 0.024, 10, 1, true)), F.glass, lx, ly - 0.006, lz).renderOrder = 2;
        K.add(SS.geo('fgLampFire', () => new THREE.SphereGeometry(0.0065, 10, 8).scale(1, 1.5, 1)), F.soul, lx, ly - 0.006, lz);
        for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + PI / 4; k.box(0.002, 0.026, 0.002, lx + Math.cos(a) * 0.011, ly - 0.006, lz + Math.sin(a) * 0.011, F.park); }
        k.cylY(0.012, 0.004, lx, ly - 0.02, lz, F.park, 10);
        for (let i = 0; i < 9; i++) k.ring(0.0045, 0.0012, -0.034, M.y - 0.012 - Math.sin((i / 8) * PI) * 0.018, M.z - 0.32 + i * 0.016, F.park, 0, i % 2 ? PI / 2 : 0, 0);
        break;
      }
      case 'dbarrel': // Twin Coffins: two more barrels, one on each side, and coffin plates on the action
        for (const s of [-1, 1]) {
          k.cyl(0.0105, 0.36, s * 0.0372, 0.057, 0.32, F.steel, 24); k.cyl(0.0072, 0.362, s * 0.0372, 0.057, 0.321, m.black, 14);
          K.bell(s * 0.0372, 0.057, 0.5, 0.0105, 0.0145, 0.026, 4); K.bell(s * 0.0125, 0.06, 0.52, 0.012, 0.0155, 0.028, 4);
          k.shape([[-0.05, 0.052], [-0.03, 0.062], [0.045, 0.058], [0.045, 0.036], [-0.03, 0.032], [-0.05, 0.042]], 0.003, F.dark, { b: 0.0008, x: s * 0.0262 });
          k.sph(0.0018, s * 0.028, 0.047, 0.0, F.core);
        }
        for (const z of [0.2, 0.42]) k.box(0.092, 0.006, 0.012, 0, 0.044, z, F.park);
        L = 0.03; mzO.position.z = 0.52 + L; break;
      case 'sniper': { // Thirteenth Bell: a church bell hanging under the barrel, its clapper a drop of fire
        L = 0.055; K.bell(0, M.y, M.z, 0.0095, 0.02, L); K.band(0, M.y, M.z - 0.04, 0.0105); K.band(0, M.y, M.z - 0.2, 0.0105);
        const bz = M.z - 0.11, by = M.y - 0.05;
        k.box(0.004, 0.03, 0.006, 0, M.y - 0.022, bz, F.park); k.ring(0.006, 0.0014, 0, by + 0.024, bz, F.park, 0, PI / 2, 0);
        K.add(SS.geo('fgChBell', () => new THREE.LatheGeometry([[0, 0.032], [0.008, 0.031], [0.011, 0.024], [0.012, 0.012], [0.016, 0.003], [0.019, 0], [0.017, 0], [0.009, 0.012], [0.006, 0.026], [0, 0.028]].map(([a, b]) => new THREE.Vector2(a, b)), 20)), F.park, 0, by - 0.012, bz);
        K.add(SS.geo('fgClap', () => new THREE.SphereGeometry(0.0045, 8, 6)), F.soul, 0, by - 0.014, bz);
        break;
      }
      case 'battle': { // Hollow Oath: a scythe blade curving down under the barrel
        L = 0.05; K.bell(0, M.y, M.z, 0.01, 0.021, L); K.band(0, M.y, M.z - 0.04, 0.0112);
        const P = [], Q = [];
        for (let i = 0; i <= 8; i++) { const t = i / 8, z = M.z - 0.09 + t * 0.24, y = M.y - 0.026 - t * t * 0.07; P.push([z, y]); Q.push([z - t * 0.01, y - 0.026 * (1 - t) - 0.002]); }
        k.shape(P.concat(Q.reverse()), 0.004, F.edge, { b: 0.001, r: 0.002 });
        k.box(0.01, 0.02, 0.03, 0, M.y - 0.02, M.z - 0.08, F.park);
        break;
      }
    }
    if (type !== 'dbarrel') mzO.position.z = M.z + L + 0.004; // the shot leaves from the bell's mouth
    g.userData.aura = TEAL; g.userData.forged = true;
    markForged(g, first);
  }
  // melee: the blade or head in witch-iron, the edge burning, the handle in ebony; brass rune bands and a watch charm
  function forgeMelee(g, type) {
    const F = forgeMats(), MM = SS.meleeMats ? SS.meleeMats() : null; if (!MM) return;
    if (!F.melee) {
      const map = F.melee = new Map(), edge = F.edge, emb = MM.ember;
      for (const n of ['coat', 'satin', 'knife', 'cleaverSteel', 'burnish', 'galv', 'malleable', 'face', 'forged', 'paintBlack', 'axePaint', 'barPaint', 'nail', 'wire', 'iron']) if (MM[n]) map.set(MM[n], F.steel);
      for (const n of ['edge', 'edgeClean', 'cleaverEdge', 'hamon']) if (MM[n]) map.set(MM[n], edge);
      for (const n of ['ash', 'hickory', 'walnut', 'charWood', 'leather', 'ito', 'tape', 'duct', 'fiberglass', 'rubber']) if (MM[n]) map.set(MM[n], F.wood);
      if (MM.boneT) map.set(MM.boneT, F.bone);
      if (emb) map.set(emb, new THREE.MeshStandardMaterial({ color: 0x06201e, roughness: 0.4, metalness: 0.6, emissive: TEAL, emissiveIntensity: 2.2, emissiveMap: emb.emissiveMap || null }));
    }
    if (SS.ODDMELEE && !F.odd) { F.odd = true; for (const [m, n] of SS.ODDMELEE.painted()) { const q = F.melee.get(MM[n]); if (q) F.melee.set(m, q); } }
    g.traverse((o) => { if (!o.isMesh) return; if (Array.isArray(o.material)) o.material = o.material.map((mm) => F.melee.get(mm) || mm); else { const n = F.melee.get(o.material); if (n) o.material = n; } });
    const first = g.children.length, K = forgeKit(g), hs = g.userData.hands || [0, 0.2], hi = Math.max(hs[0], hs[1]), lo = Math.min(hs[0], hs[1]);
    for (const z of [hi + 0.075, lo - 0.06]) K.band(0, 0, z, 0.0175);
    K.gear(0.019, 0, hi + 0.12, 0.012, 1);
    K.charm(0.008, -0.018, lo - 0.085);
    // the blunt ones grow teeth: a ring of soul-fire and bone fangs round the head, spiked faces on the sledge
    const geo = SS.geo, ring = (z, R) => { K.add(geo(`fgSoulR${R}`, () => new THREE.TorusGeometry(R, R * 0.13, 6, 24)), F.core, 0, 0, z); K.add(geo(`fgSoulB${R}`, () => new THREE.TorusGeometry(R * 1.02, R * 0.2, 6, 24)), F.park, 0, 0, z - R * 0.32); };
    const fangs = (z, R, n, len, y0 = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, cx = Math.cos(a), cy = Math.sin(a); K.point(K.add(geo(`fgMFang${len}`, () => new THREE.ConeGeometry(len * 0.22, len, 5).translate(0, len / 2, 0)), F.bone, cx * R, y0 + cy * R, z), new V3(cx, cy, 0.25)); } };
    if (type === 'bat') { ring(0.46, 0.036); fangs(0.6, 0.038, 7, 0.05); fangs(0.66, 0.035, 5, 0.04); K.add(geo('fgBatCap', () => new THREE.CircleGeometry(0.03, 18)), F.soul, 0, 0, 0.7); }
    else if (type === 'pipe') { ring(0.36, 0.024); fangs(0.42, 0.022, 6, 0.035); }
    else if (type === 'crowbar') { ring(0.34, 0.019); for (let i = 0; i < 3; i++) K.point(K.add(geo('fgMFang0.03', () => new THREE.ConeGeometry(0.0066, 0.03, 5).translate(0, 0.015, 0)), F.bone, 0, -0.006, 0.4 + i * 0.05), new V3(0, -1, 0.3)); }
    else if (type === 'sledge') {
      ring(0.62, 0.024);
      for (const sy of [-1, 1]) { // both faces of the head: a glowing plate and four iron spikes
        K.add(geo('fgSledgeP', () => new THREE.BoxGeometry(0.056, 0.006, 0.072)), F.soul, 0, sy * 0.09, 0.745);
        for (const [dx, dz] of [[-0.016, -0.02], [0.016, -0.02], [-0.016, 0.02], [0.016, 0.02]]) K.point(K.add(geo('fgSledgeS', () => new THREE.ConeGeometry(0.007, 0.03, 5).translate(0, 0.015, 0)), F.steel, dx, sy * 0.092, 0.745 + dz), new V3(0, sy, 0));
      }
    }
    g.userData.aura = TEAL; g.userData.forged = true;
    markForged(g, first);
  }
  // a wonder weapon, Unbound: a fanged brass collar round its mouth, gears on its flanks, a vial of souls
  // its own fire turns to witch-fire: every glowing part burns teal, the rest darkens a little toward the forge's iron
  const WTINT = new WeakMap(), TC3 = new THREE.Color(TEAL), IRON3 = new THREE.Color(0x0c2a28);
  function tintWonder(g) {
    const sw = (m) => {
      if (!m) return m; let n = WTINT.get(m); if (n) return n;
      n = m.clone();
      if (n.isMeshBasicMaterial || n.isSpriteMaterial || n.isPointsMaterial || n.isLineBasicMaterial) n.color.lerp(TC3, 0.85);
      else if (n.color) { n.color.lerp(IRON3, 0.22); if (n.emissive && n.emissive.getHex() !== 0 && n.emissiveIntensity > 0) n.emissive.copy(TC3); }
      WTINT.set(m, n); WTINT.set(n, n); return n;
    };
    g.traverse((o) => { if ((o.isMesh || o.isSprite || o.isPoints || o.isLine) && o.material) o.material = Array.isArray(o.material) ? o.material.map(sw) : sw(o.material); });
  }
  function forgeWonder(g) {
    tintWonder(g);
    const first = g.children.length, K = forgeKit(g), bb = new THREE.Box3().setFromObject(g), my = (bb.min.y + bb.max.y) / 2, mz = (bb.min.z + bb.max.z) / 2;
    const mu = g.userData.muzzle ? g.userData.muzzle.position : new V3(0, my, bb.max.z);
    K.bell(mu.x, mu.y, mu.z - 0.012, 0.018, 0.03, 0.03, 8);
    for (const s of [-1, 1]) K.gear(s < 0 ? bb.min.x - 0.003 : bb.max.x + 0.003, my, mz, 0.022, s);
    K.vial(bb.max.x + 0.009, my - 0.022, mz + 0.05, 0.05, 0.0065);
    g.userData.aura = TEAL; g.userData.forged = true;
    markForged(g, first);
  }
  SS.forgeWeapon = (g, type) => { const d = SS.WEAPONS[type]; if (d && d.wonder) forgeWonder(g); else if (d && d.melee) forgeMelee(g); return g; };

  // skin: a weapon skin id (js/skins.js) or null; ctx: where the gun is shown ('vm' first person, 'world', 'menu')
  // forged: made over by The Witching Hour (js/forge.js): its own look, and no skin (the forge burns it away)
  SS.buildGun = function (type, rar = 0, skin = null, ctx = 'world', forged = false) {
    if (forged) skin = null;
    if (SS.WEAPONS[type] && SS.WEAPONS[type].wonder && SS.buildWonder) { const wo = SS.buildWonder(type); if (forged) forgeWonder(wo); return wo; } // js/wonder.js
    if (SS.WEAPONS[type] && SS.WEAPONS[type].melee && SS.buildMelee) { const me = SS.buildMelee(type); if (skin && SS.Skins) SS.Skins.apply(me, skin, ctx); if (forged) forgeMelee(me, type); return me; } // js/melee.js
    const g = new THREE.Group();
    const k = kit(g), m = k.m;
    const { box, rbox, pbox, shape, cyl, cylY, cylX, sph, rail } = k;
    const optic = rar >= 2; // Tuned and better come with a red dot / scope
    let sight = [0, 0.08, 0], fore = [0, -0.04, 0], mag = [0, -0.08, 0], accentLen = 0.15, accentY = 0.05, accentZ = 0.05, accentX = 0.0245;
    switch (type) {
      case 'pistol': { // striker pistol: one-piece polymer frame, chamfered slide with angled serrations
        // frame: dust cover, trigger guard, raked grip and beavertail in one moulding
        shape([[-0.034, 0.04], [0.13, 0.04], [0.13, 0.017, 0.003], [0.069, 0.014, 0.004], [0.065, -0.007, 0.009], [0.05, -0.016, 0.006], [0.026, -0.015, 0.004], [0.019, 0.0, 0.004], [0.012, -0.035, 0.012], [0.004, -0.083, 0.006], [0.0, -0.09, 0.003], [-0.05, -0.088, 0.005], [-0.047, -0.07, 0.012], [-0.032, -0.004, 0.012], [-0.05, 0.026, 0.006], [-0.045, 0.034, 0.003]],
          0.029, m.poly, { b: 0.0035, holes: [[[0.029, 0.008], [0.058, 0.008], [0.057, -0.003, 0.005], [0.049, -0.0075, 0.004], [0.031, -0.007, 0.003]]] });
        shape([[0.011, -0.012], [0.004, -0.076], [-0.042, -0.074], [-0.031, -0.012]], 0.0312, m.rubber, { b: 0.0012, r: 0.006 }); // stippled grip panels
        for (let i = 0; i < 3; i++) pbox(0.0292, 0.0022, 0.004, 0, 0.0158, 0.09 + i * 0.013, m.black);                 // accessory slots under the dust cover
        k.part('mag', 0, -0.0915, -0.024);
        box(0.031, 0.007, 0.054, 0, -0.0915, -0.024, m.park, 0.04);                                                  // magazine baseplate
        box(0.021, 0.084, 0.03, 0, -0.0475, -0.016, m.black, 0.178); cyl(0.0045, 0.026, 0, -0.0045, -0.006, m.brass, 10); // its body and the top round, hidden in the grip
        k.part(null);
        // slide (it runs back on every shot: js/anims.js)
        k.part('slide', 0, 0.055, 0.06);
        shape([[-0.037, 0.0395], [0.153, 0.0395], [0.153, 0.062, 0.003], [0.145, 0.0715, 0.004], [-0.033, 0.0715, 0.003], [-0.037, 0.066, 0.002]], 0.03, m.steel, { b: 0.003 });
        for (let i = 0; i < 6; i++) pbox(0.0306, 0.021, 0.0014, 0, 0.0555, -0.029 + i * 0.0045, m.black, -0.2);     // rear serrations
        for (let i = 0; i < 4; i++) pbox(0.0306, 0.018, 0.0014, 0, 0.0555, 0.118 + i * 0.0045, m.black, 0.2);      // front serrations
        pbox(0.0016, 0.012, 0.032, 0.0147, 0.0625, 0.086, m.black); pbox(0.011, 0.0016, 0.032, 0.0085, 0.0712, 0.086, m.black); // ejection port
        pbox(0.0012, 0.008, 0.024, 0.0154, 0.0625, 0.087, m.brass);                                                // barrel hood in the port
        cyl(0.0068, 0.006, 0, 0.055, 0.1545, m.steel, 20); cyl(0.0042, 0.0064, 0, 0.055, 0.155, m.black, 16);       // crown + bore
        k.part(null); cyl(0.0036, 0.004, 0, 0.0445, 0.1535, m.steel, 12); k.part('slide');                        // recoil spring guide
        box(0.022, 0.005, 0.008, 0, 0.074, -0.024, m.park); for (const s of [-1, 1]) { box(0.0075, 0.006, 0.008, s * 0.0073, 0.0795, -0.024, m.park); sph(0.0012, s * 0.0073, 0.0795, -0.0282, m.tritium); } // rear sight + dots
        box(0.004, 0.009, 0.007, 0, 0.0755, 0.14, m.park); sph(0.0013, 0, 0.0785, 0.1363, m.tritium);               // front sight + dot
        k.part(null);
        k.part('hammer', 0, 0.063, -0.034);
        shape([[-0.034, 0.06], [-0.029, 0.069], [-0.04, 0.08, 0.003], [-0.047, 0.078, 0.002], [-0.042, 0.062]], 0.0065, m.steel, { b: 0.0015 }); // hammer
        k.part(null);
        k.trig(0.036, 0.004, m.park);
        box(0.003, 0.006, 0.02, 0.0158, 0.036, 0.016, m.park); box(0.003, 0.008, 0.008, 0.016, 0.034, 0.008, m.park); // slide stop
        box(0.0026, 0.005, 0.012, 0.0155, 0.031, 0.08, m.park);                                                    // takedown lever
        box(0.0032, 0.007, 0.007, 0.0155, 0.01, 0.014, m.park);                                                    // magazine release
        cylX(0.0019, 0.0296, 0, 0.026, 0.006, m.steel, 12); cylX(0.0019, 0.0296, 0, 0.03, 0.064, m.steel, 12);      // frame pins
        sight = [0, 0.079, -0.02]; fore = [-0.01, -0.05, -0.005]; mag = [0, -0.09, -0.02];
        k.point('muzzle', 0, 0.055, 0.162); k.point('eject', 0.02, 0.064, 0.085);
        accentLen = 0.12; accentY = 0.055; accentZ = 0.06; accentX = 0.0152;
        break;
      }
      case 'revolver': {
        // frame with the cylinder window and the trigger guard cut through it
        shape([[-0.046, 0.068, 0.006], [-0.032, 0.081, 0.004], [0.053, 0.081, 0.002], [0.053, 0.02, 0.003], [0.038, 0.016, 0.004], [0.032, -0.001, 0.008], [0.016, -0.012, 0.006], [-0.004, -0.009, 0.006], [-0.02, 0.012, 0.005], [-0.05, 0.026, 0.008], [-0.058, 0.048, 0.008]],
          0.03, m.steel, { b: 0.0018, holes: [[[-0.004, 0.026], [0.046, 0.026], [0.046, 0.0745], [-0.004, 0.0745]], [[0.002, 0.016], [0.027, 0.018], [0.025, 0.002, 0.005], [0.013, -0.004, 0.004], [0.003, -0.001, 0.003]]] });
        k.part('crane', 0.016, 0.022, 0.022); k.part('cyl', 0, 0.05, 0.022, 'crane');                             // (the cylinder turns, and swings out on its crane)
        cyl(0.023, 0.046, 0, 0.05, 0.022, m.steel, 28);                                                            // cylinder
        for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; cyl(0.0048, 0.047, Math.cos(a) * 0.013, 0.05 + Math.sin(a) * 0.013, 0.022, m.black, 8); } // chambers
        for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + PI / 6; pbox(0.005, 0.0028, 0.028, Math.cos(a) * 0.0222, 0.05 + Math.sin(a) * 0.0222, 0.022, m.black, 0, 0, a); } // flutes
        cyl(0.0045, 0.006, 0, 0.05, 0.0465, m.steel, 14);                                                          // centre pin
        k.part('carts', 0, 0.05, 0.022, 'cyl');                                                                     // six rounds: their rims show when it swings out
        for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; cyl(0.0057, 0.0026, Math.cos(a) * 0.013, 0.05 + Math.sin(a) * 0.013, -0.0014, m.brass, 12); cyl(0.0043, 0.03, Math.cos(a) * 0.013, 0.05 + Math.sin(a) * 0.013, 0.014, m.brass, 10); }
        k.part(null);
        cyl(0.0105, 0.155, 0, 0.063, 0.1275, m.steel, 24); cyl(0.0055, 0.157, 0, 0.063, 0.1275, m.black, 14);       // barrel + bore
        shape([[0.05, 0.061], [0.205, 0.061], [0.205, 0.047, 0.004], [0.07, 0.043, 0.012], [0.05, 0.042]], 0.013, m.steel, { b: 0.003 }); // full under-lug
        box(0.0068, 0.005, 0.152, 0, 0.0745, 0.129, m.park);                                                       // top rib
        shape([[0.188, 0.076], [0.205, 0.076], [0.199, 0.0885, 0.001], [0.19, 0.0885, 0.001]], 0.0035, m.park, { b: 0.0008 }); pbox(0.0037, 0.006, 0.0016, 0, 0.0835, 0.1885, m.dot); // ramp front sight + insert
        pbox(0.0036, 0.0022, 0.016, 0, 0.0813, -0.024, m.black);                                                   // rear notch
        k.part('hammer', 0, 0.072, -0.036);
        shape([[-0.034, 0.07], [-0.028, 0.078], [-0.04, 0.093, 0.003], [-0.056, 0.098, 0.002], [-0.059, 0.092, 0.002], [-0.046, 0.084, 0.003], [-0.044, 0.066]], 0.008, m.steel, { b: 0.0018 }); // hammer
        k.part(null);
        k.trig(0.013, 0.008, m.steel);
        shape([[-0.004, 0.0], [-0.014, -0.035, 0.012], [-0.024, -0.075, 0.012], [-0.03, -0.098, 0.008], [-0.062, -0.096, 0.01], [-0.074, -0.07, 0.016], [-0.07, -0.02, 0.02], [-0.058, 0.03, 0.008], [-0.036, 0.024]], 0.033, m.wood, { b: 0.006 }); // wood grip
        cylX(0.0055, 0.0336, 0, -0.04, -0.045, m.brass, 16);                                                       // grip medallions
        box(0.004, 0.008, 0.014, -0.0165, 0.046, -0.014, m.steel);                                                 // cylinder release
        cylX(0.0022, 0.031, 0, 0.008, -0.008, m.steel, 12); cylX(0.0022, 0.031, 0, 0.056, -0.03, m.steel, 12);      // side plate screws
        sight = [0, 0.083, -0.03]; fore = [-0.01, -0.05, -0.02]; mag = [0, 0.05, 0.022];
        k.point('muzzle', 0, 0.063, 0.208); k.point('eject', 0.02, 0.05, 0.02);
        accentLen = 0.14; accentY = 0.052; accentZ = 0.12; accentX = 0.0072;
        break;
      }
      case 'smg': {
        shape([[-0.072, 0.024], [0.19, 0.024], [0.192, 0.068, 0.004], [0.182, 0.0745, 0.004], [-0.062, 0.0745, 0.004], [-0.072, 0.066, 0.006]], 0.044, m.steel, { b: 0.004 }); // upper receiver
        shape([[-0.066, 0.028], [0.168, 0.028], [0.168, 0.008, 0.003], [0.163, -0.014, 0.003], [0.107, -0.014, 0.003], [0.1, 0.004, 0.004], [0.074, 0.006, 0.004], [0.07, -0.006, 0.008], [0.054, -0.017, 0.006], [0.026, -0.016, 0.004], [0.016, 0.0, 0.004], [-0.02, 0.006, 0.004], [-0.06, 0.012, 0.006]],
          0.046, m.park, { b: 0.003, holes: [[[0.028, 0.009], [0.064, 0.009], [0.063, -0.003, 0.005], [0.053, -0.009, 0.004], [0.03, -0.008, 0.003]]] }); // lower: magwell + guard
        k.part('mag', 0, -0.006, 0.135);
        k.mag(m.park, { z: 0.135, y: -0.006, h: 0.114, d: 0.034, w: 0.026, curve: 0.018, base: m.poly });
        k.part(null);
        shape([[0.155, 0.058], [0.272, 0.058, 0.004], [0.278, 0.03, 0.008], [0.272, 0.008, 0.005], [0.155, 0.01]], 0.05, m.poly, { b: 0.006 }); // handguard
        for (let i = 0; i < 4; i++) pbox(0.0504, 0.0024, 0.08, 0, 0.022 + i * 0.009, 0.215, m.black);             // grip grooves
        cyl(0.0085, 0.06, 0, 0.052, 0.3, m.steel, 20); cyl(0.013, 0.035, 0, 0.052, 0.335, m.park, 24);             // barrel + muzzle device
        for (let i = 0; i < 3; i++) pbox(0.0268, 0.0026, 0.016, 0, 0.052, 0.337, m.black, 0, 0, (i * PI) / 3);      // device ports
        cyl(0.0055, 0.0362, 0, 0.052, 0.3352, m.black, 14);
        box(0.01, 0.026, 0.012, 0, 0.07, 0.265, m.park); box(0.003, 0.012, 0.004, 0, 0.088, 0.265, m.park);        // front sight tower + post
        const hood = new THREE.Mesh(SS.geo('hood2', () => new THREE.TorusGeometry(0.011, 0.002, 8, 16, PI)), m.park); hood.position.set(0, 0.083, 0.265); g.add(hood);
        box(0.018, 0.008, 0.014, 0, 0.0785, -0.045, m.park); cylY(0.009, 0.014, 0, 0.089, -0.045, m.park, 20);    // drum rear sight
        k.part('chand', -0.035, 0.065, 0.19);
        cylX(0.004, 0.03, -0.035, 0.065, 0.19, m.park); sph(0.006, -0.05, 0.065, 0.19, m.poly);                    // charging handle
        k.part(null);
        pbox(0.0012, 0.006, 0.12, -0.0222, 0.065, 0.13, m.black);                                                  // its slot
        pbox(0.0016, 0.014, 0.04, 0.0222, 0.055, 0.07, m.black);                                                   // ejection port
        cylX(0.0045, 0.047, 0, 0.018, -0.03, m.steel, 14); box(0.003, 0.004, 0.014, -0.0245, 0.018, -0.024, m.steel, 0.6); // selector
        cylX(0.0019, 0.0466, 0, 0.016, 0.0, m.steel, 10); cylX(0.0019, 0.0466, 0, 0.016, 0.1, m.steel, 10);        // pins
        k.grip(m.poly, -0.03, -0.012, { rake: 0.28, w: 0.032, h: 0.095, d: 0.045 });
        k.trig(0.04, 0.004, m.park);
        for (const s of [-1, 1]) { cyl(0.0035, 0.18, s * 0.02, 0.05, -0.155, m.steel, 12); cylY(0.005, 0.016, s * 0.02, 0.05, -0.066, m.steel, 14); } // folding wire stock + hinges
        box(0.05, 0.062, 0.012, 0, 0.032, -0.246, m.rubber);
        if (optic) { rail(0.1, 0, 0.078, 0.06); k.redDot(0, 0.082, 0.06); sight = [0, 0.112, 0.04]; }
        else sight = [0, 0.094, -0.045];
        fore = [0, 0.002, 0.22]; mag = [0, -0.06, 0.14];
        k.point('muzzle', 0, 0.052, 0.355); k.point('eject', 0.03, 0.06, 0.07);
        accentLen = 0.2; accentY = 0.05; accentZ = 0.06; accentX = 0.0225;
        break;
      }
      case 'shotgun': {
        shape([[-0.1, 0.016], [0.1, 0.016], [0.1, 0.079, 0.004], [-0.084, 0.079, 0.008], [-0.1, 0.062, 0.012]], 0.042, m.steel, { b: 0.004 }); // receiver
        shape([[-0.085, 0.022], [0.058, 0.022], [0.058, 0.01, 0.003], [0.052, 0.006, 0.004], [0.05, -0.004, 0.007], [0.034, -0.012, 0.006], [0.012, -0.011, 0.004], [0.004, 0.004, 0.004], [-0.03, 0.01, 0.008], [-0.08, 0.012, 0.006]],
          0.038, m.park, { b: 0.0025, holes: [[[0.014, 0.012], [0.044, 0.012], [0.043, 0.0, 0.005], [0.034, -0.005, 0.004], [0.016, -0.004, 0.003]]] }); // trigger group + guard
        pbox(0.0016, 0.024, 0.06, 0.0212, 0.058, 0.02, m.black);                                                   // ejection port
        pbox(0.026, 0.0016, 0.036, 0, 0.0152, 0.079, m.black);                                                     // loading port
        cyl(0.0115, 0.5, 0, 0.073, 0.33, m.steel, 24); cyl(0.008, 0.502, 0, 0.073, 0.331, m.black, 16);            // barrel + bore
        box(0.007, 0.0034, 0.49, 0, 0.0885, 0.335, m.park); for (let i = 0; i < 10; i++) pbox(0.0035, 0.003, 0.004, 0, 0.0855, 0.1 + i * 0.05, m.park); // vent rib on posts
        sph(0.0032, 0, 0.0918, 0.575, m.brass);                                                                    // bead
        cyl(0.011, 0.42, 0, 0.046, 0.3, m.steel, 20); cyl(0.0122, 0.022, 0, 0.046, 0.515, m.steel, 20);            // magazine tube + cap
        box(0.014, 0.04, 0.018, 0, 0.0595, 0.5, m.park);                                                           // barrel clamp
        k.part('pump', 0, 0.044, 0.25);
        const pump = cyl(0.0235, 0.15, 0, 0.044, 0.25, m.wood, 28); pump.scale.y = 0.8;                           // pump
        for (let i = 0; i < 7; i++) k.ring(0.0228, 0.0012, 0, 0.044, 0.19 + i * 0.02, m.black).scale.y = 0.8;
        for (const s of [-1, 1]) pbox(0.002, 0.004, 0.11, s * 0.0205, 0.038, 0.12, m.steel);                       // action bars
        k.part(null);
        shape([[-0.06, 0.03], [-0.096, 0.07, 0.01], [-0.2, 0.06, 0.04], [-0.3, 0.057, 0.008], [-0.302, -0.028, 0.008], [-0.2, -0.012, 0.06], [-0.12, -0.003, 0.03], [-0.075, 0.012, 0.012]], 0.04, m.wood, { b: 0.008 }); // stock
        box(0.042, 0.088, 0.016, 0, 0.0145, -0.309, m.rubber, -0.012); pbox(0.0405, 0.084, 0.0016, 0, 0.0145, -0.3008, m.black); // recoil pad + spacer
        k.ring(0.005, 0.0012, 0, -0.022, -0.27, m.steel, 0, PI / 2, 0);                                            // sling swivel
        k.trig(0.027, 0.006, m.park);
        cylX(0.0028, 0.04, 0, 0.018, -0.006, m.steel, 12);                                                         // cross-bolt safety
        box(0.005, 0.05, 0.1, 0.0235, 0.045, -0.002, m.poly);                                                      // side saddle with four shells
        for (let i = 0; i < 4; i++) { cylY(0.0092, 0.044, 0.0335, 0.047, -0.036 + i * 0.023, m.shellRed, 16); cylY(0.0096, 0.009, 0.0335, 0.0215, -0.036 + i * 0.023, m.brass, 16); }
        sight = [0, 0.092, -0.02]; fore = [0, 0.01, 0.25]; mag = [0, 0.012, 0.03];
        k.point('muzzle', 0, 0.073, 0.585); k.point('eject', 0.03, 0.06, 0.02);
        accentLen = 0.16; accentY = 0.047; accentZ = 0.0; accentX = 0.0215;
        break;
      }
      case 'rifle': {
        shape([[-0.072, 0.046], [0.13, 0.046], [0.13, 0.089, 0.002], [-0.066, 0.089, 0.002], [-0.072, 0.08, 0.003]], 0.038, m.park, { b: 0.003 }); // upper receiver
        shape([[-0.062, 0.047], [0.108, 0.047], [0.108, 0.024, 0.003], [0.104, -0.014, 0.003], [0.062, -0.016, 0.003], [0.054, -0.012, 0.004], [0.012, -0.014, 0.005], [0.002, 0.0, 0.004], [-0.022, 0.008, 0.004], [-0.056, 0.02, 0.006], [-0.064, 0.036, 0.006]],
          0.034, m.park, { b: 0.0025, holes: [[[0.014, 0.011], [0.05, 0.011], [0.05, 0.0, 0.004], [0.044, -0.006, 0.003], [0.016, -0.006, 0.003]]] }); // lower: flared magwell + integral guard
        k.part('mag', 0, -0.008, 0.083);
        k.mag(m.poly, { z: 0.083, y: -0.008, h: 0.12, d: 0.036, w: 0.026, curve: 0.022, base: m.rubber });
        k.part(null);
        pbox(0.0016, 0.014, 0.05, 0.0192, 0.068, 0.05, m.black); cyl(0.0018, 0.05, 0.0195, 0.06, 0.05, m.steel, 8);  // ejection port + dust cover hinge
        box(0.01, 0.016, 0.03, 0.019, 0.074, -0.016, m.park); cyl(0.0055, 0.012, 0.024, 0.074, -0.034, m.park, 16); // forward assist
        k.part('chand', 0, 0.087, -0.09);
        box(0.012, 0.006, 0.026, 0, 0.087, -0.082, m.park); box(0.036, 0.007, 0.008, 0, 0.087, -0.094, m.park);     // charging handle
        k.part(null);
        rail(0.2, 0, 0.092, 0.03);
        box(0.003, 0.012, 0.007, -0.0175, 0.03, 0.066, m.park); box(0.003, 0.007, 0.007, 0.0178, 0.022, 0.058, m.park); // bolt catch, magazine release
        cylX(0.005, 0.0355, 0, 0.036, -0.028, m.park, 16); box(0.003, 0.004, 0.014, -0.0185, 0.036, -0.022, m.park, -0.4); // selector
        for (const [y, z] of [[0.034, 0.0], [0.03, 0.03], [0.04, -0.055], [0.04, 0.1]]) cylX(0.0019, 0.0346, 0, y, z, m.steel, 10); // pins
        rbox(0.044, 0.046, 0.22, 0.009, 0, 0.068, 0.24, m.poly);                                                   // handguard
        for (const y of [0.058, 0.078]) for (let i = 0; i < 5; i++) pbox(0.0446, 0.006, 0.024, 0, y, 0.162 + i * 0.04, m.black); // M-LOK slots
        rail(0.2, 0, 0.094, 0.24, 0.02);
        cyl(0.0085, 0.13, 0, 0.068, 0.415, m.steel, 20);                                                          // barrel
        box(0.014, 0.03, 0.014, 0, 0.083, 0.372, m.park); for (const s of [-1, 1]) box(0.003, 0.014, 0.008, s * 0.0065, 0.104, 0.372, m.park); pbox(0.0024, 0.012, 0.0024, 0, 0.105, 0.372, m.park); // front sight block, ears, post
        cyl(0.011, 0.045, 0, 0.068, 0.49, m.park, 20); for (let i = 0; i < 3; i++) pbox(0.0226, 0.0024, 0.026, 0, 0.068, 0.494, m.black, 0, 0, (i * PI) / 3 + PI / 6); // birdcage flash hider
        cyl(0.0052, 0.0455, 0, 0.068, 0.4903, m.black, 12);
        k.grip(m.poly, -0.03, -0.045, { rake: 0.32, w: 0.03, h: 0.09, d: 0.042 });
        k.trig(0.028, 0.006, m.park);
        cyl(0.0135, 0.15, 0, 0.06, -0.15, m.park, 20); cyl(0.016, 0.008, 0, 0.06, -0.078, m.park, 10); box(0.03, 0.03, 0.004, 0, 0.055, -0.0735, m.park); // buffer tube, castle nut, end plate
        shape([[-0.158, 0.08], [-0.266, 0.082, 0.006], [-0.268, 0.0, 0.006], [-0.25, -0.004, 0.01], [-0.2, 0.026, 0.02], [-0.158, 0.036, 0.006]], 0.04, m.poly, { b: 0.006 }); // collapsible stock
        box(0.042, 0.088, 0.012, 0, 0.039, -0.274, m.rubber); box(0.006, 0.006, 0.036, 0, 0.043, -0.14, m.poly);    // butt pad, lock lever
        k.ring(0.005, 0.0012, 0, -0.008, -0.26, m.steel, 0, PI / 2, 0);                                            // sling loop
        box(0.016, 0.014, 0.012, 0, 0.103, -0.05, m.park);                                                         // rear sight
        if (rar >= 4) { k.scope(0, 0.096, 0.03); sight = [0, 0.128, -0.01]; }
        else if (optic) { k.redDot(0, 0.096, 0.03); sight = [0, 0.126, 0.01]; }
        else sight = [0, 0.112, -0.05];
        fore = [0, 0.04, 0.25]; mag = [0, -0.07, 0.1];
        k.point('muzzle', 0, 0.068, 0.515); k.point('eject', 0.03, 0.07, 0.05);
        accentLen = 0.18; accentY = 0.068; accentZ = 0.24; accentX = 0.0225;
        break;
      }
      case 'lmg': {
        shape([[-0.1, 0.014], [0.2, 0.014], [0.205, 0.08, 0.004], [0.19, 0.088, 0.004], [-0.09, 0.088, 0.006], [-0.1, 0.075, 0.006]], 0.058, m.park, { b: 0.005 }); // receiver
        k.part('cover', 0, 0.097, 0.122);
        shape([[-0.045, 0.087], [0.125, 0.087], [0.125, 0.098, 0.003], [0.1, 0.106, 0.004], [-0.035, 0.106, 0.004], [-0.045, 0.097, 0.003]], 0.06, m.steel, { b: 0.003 }); // feed cover
        box(0.012, 0.01, 0.03, 0.03, 0.098, -0.03, m.steel);                                                       // cover latch
        k.part(null);
        shape([[-0.075, 0.016], [0.056, 0.016], [0.054, 0.0, 0.004], [0.048, -0.008, 0.007], [0.03, -0.014, 0.006], [0.012, -0.012, 0.004], [0.002, 0.002, 0.004], [-0.03, 0.006, 0.006], [-0.07, 0.008, 0.004]],
          0.04, m.park, { b: 0.0025, holes: [[[0.014, 0.01], [0.046, 0.01], [0.045, 0.0, 0.004], [0.038, -0.006, 0.003], [0.016, -0.006, 0.003]]] }); // trigger housing + guard
        cyl(0.012, 0.46, 0, 0.062, 0.43, m.steel, 24);                                                             // barrel
        cyl(0.022, 0.26, 0, 0.062, 0.31, m.steel, 28);                                                             // heat shield
        for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) cylX(0.0045, 0.046, 0, 0.068 - j * 0.014, 0.2 + i * 0.03, m.black, 8); // vent holes
        cyl(0.016, 0.05, 0, 0.062, 0.66, m.park, 8); cyl(0.006, 0.052, 0, 0.062, 0.661, m.black, 8);               // muzzle brake
        const handle = new THREE.Mesh(SS.geo('lmgH2', () => new THREE.TorusGeometry(0.04, 0.006, 8, 20, PI)), m.poly); handle.position.set(0, 0.105, 0.26); handle.rotation.set(0, PI / 2, 0); g.add(handle);
        for (const z of [0.22, 0.3]) box(0.012, 0.024, 0.012, 0, 0.093, z, m.park);                               // carry handle mounts
        k.part('box', -0.01, 0.014, 0.108);
        box(0.085, 0.1, 0.11, -0.01, -0.035, 0.108, m.park);                                                       // ammo box
        box(0.087, 0.012, 0.112, -0.01, 0.014, 0.108, m.steel); box(0.006, 0.014, 0.012, 0.034, 0.0, 0.108, m.steel); // lid + latch
        for (let i = 0; i < 2; i++) pbox(0.0856, 0.004, 0.09, -0.01, -0.06 + i * 0.03, 0.108, m.park);             // stamped ribs
        k.part(null); k.part('belt', -0.03, 0.05, 0.15);
        for (let i = 0; i < 5; i++) { const s = cyl(0.0045, 0.024, -0.032 + i * 0.002, 0.03 + i * 0.012, 0.15, m.brass, 8); s.rotation.set(0, PI / 2, 0); } // belt
        k.part(null);
        for (const s of [-1, 1]) { const leg = cyl(0.004, 0.2, s * 0.012, 0.035, 0.5, m.steel, 8); leg.rotation.x = 0.06; } // folded bipod
        k.grip(m.poly, -0.03, -0.045, { rake: 0.3, w: 0.032, h: 0.09, d: 0.044 });
        k.trig(0.028, 0.004, m.park);
        shape([[-0.095, 0.072], [-0.29, 0.07, 0.008], [-0.292, 0.0, 0.006], [-0.2, 0.012, 0.03], [-0.098, 0.02, 0.008]], 0.044, m.poly, { b: 0.007 }); // stock
        box(0.046, 0.074, 0.016, 0, 0.035, -0.298, m.rubber);
        rail(0.12, 0, 0.109, 0.02);
        if (optic) { k.redDot(0, 0.111, 0.01); sight = [0, 0.142, -0.01]; } else { box(0.016, 0.02, 0.01, 0, 0.116, -0.04, m.park); sight = [0, 0.13, -0.05]; }
        fore = [-0.01, -0.0, 0.25]; mag = [-0.01, -0.04, 0.108];
        k.point('muzzle', 0, 0.062, 0.69); k.point('eject', 0.035, 0.05, 0.03);
        accentLen = 0.2; accentY = 0.05; accentZ = 0.05; accentX = 0.0295;
        break;
      }
      case 'dbarrel': { // side-by-side double barrel with exposed hammers
        shape([[-0.06, 0.024], [0.052, 0.024, 0.004], [0.06, 0.034, 0.006], [0.058, 0.064, 0.006], [0.05, 0.072, 0.004], [-0.03, 0.072, 0.006], [-0.062, 0.05, 0.012]], 0.05, m.steel, { b: 0.004 }); // box-lock action
        pbox(0.0505, 0.0016, 0.07, 0, 0.058, 0.0, m.brass); pbox(0.0505, 0.0016, 0.07, 0, 0.034, 0.0, m.brass);      // engraved inlay lines
        cylX(0.008, 0.0506, 0, 0.046, -0.022, m.brass, 20);                                                        // medallion
        k.part('barrels', 0, 0.044, 0.05);
        for (const s of [-1, 1]) { cyl(0.012, 0.46, s * 0.0125, 0.06, 0.29, m.steel, 24); cyl(0.0085, 0.462, s * 0.0125, 0.06, 0.291, m.black, 16); }
        box(0.008, 0.006, 0.44, 0, 0.074, 0.29, m.park);                                                           // top rib
        box(0.02, 0.012, 0.42, 0, 0.046, 0.29, m.park);                                                            // bottom rib
        sph(0.0035, 0, 0.08, 0.505, m.brass);                                                                      // bead
        shape([[0.112, 0.05], [0.29, 0.05, 0.004], [0.297, 0.034, 0.008], [0.28, 0.021, 0.008], [0.13, 0.021, 0.008], [0.108, 0.032, 0.006]], 0.046, m.wood, { b: 0.008 }); // splinter forend
        box(0.008, 0.004, 0.014, 0, 0.0195, 0.25, m.steel);                                                        // forend latch
        k.part('shells', 0, 0.06, 0.06, 'barrels');                                                                 // two shells in the breech: the rims show when it breaks open
        for (const s of [-1, 1]) { cyl(0.0104, 0.0026, s * 0.0125, 0.06, 0.0592, m.brass, 16); cyl(0.0083, 0.05, s * 0.0125, 0.06, 0.084, m.shellRed, 14); }
        k.part(null);
        cylX(0.0045, 0.052, 0, 0.044, 0.05, m.steel, 16);                                                          // hinge pin
        k.part('lever', 0, 0.075, -0.012);
        shape([[-0.012, 0.0715], [-0.03, 0.0715], [-0.05, 0.075, 0.004], [-0.052, 0.079, 0.002], [-0.03, 0.078, 0.003]], 0.012, m.steel, { b: 0.002 }); // top lever
        k.part(null);
        for (const s of [-1, 1]) { k.part(s > 0 ? 'hamL' : 'hamR', s * 0.014, 0.062, -0.05); shape([[-0.045, 0.064], [-0.04, 0.072], [-0.05, 0.087, 0.003], [-0.062, 0.091, 0.002], [-0.064, 0.085, 0.002], [-0.054, 0.079, 0.003], [-0.054, 0.058]], 0.007, m.steel, { b: 0.0015, x: s * 0.014 }); } // hammers
        k.part(null);
        shape([[-0.045, 0.026], [0.05, 0.026], [0.046, 0.008, 0.008], [0.032, -0.008, 0.008], [0.0, -0.008, 0.006], [-0.03, 0.01, 0.01]], 0.012, m.park, { b: 0.002, holes: [[[0.0, 0.02], [0.04, 0.02], [0.037, 0.006, 0.006], [0.029, -0.002, 0.005], [0.006, -0.002, 0.004]]] }); // trigger guard strap
        k.trig(0.026, 0.012, m.park); k.trig(0.012, 0.012, m.park);                                                // two triggers
        shape([[-0.055, 0.03], [-0.062, 0.05, 0.004], [-0.1, 0.064, 0.02], [-0.33, 0.052, 0.008], [-0.332, -0.038, 0.008], [-0.2, -0.018, 0.06], [-0.12, 0.002, 0.03], [-0.07, 0.018, 0.01]], 0.042, m.wood, { b: 0.008 }); // straight English stock
        box(0.044, 0.09, 0.016, 0, 0.007, -0.338, m.rubber, -0.02);
        sight = [0, 0.085, -0.04]; fore = [0, 0.012, 0.2]; mag = [0, 0.06, 0.03];
        k.point('muzzle', 0, 0.06, 0.52); k.point('eject', 0.02, 0.06, 0.04);
        accentLen = 0.1; accentY = 0.045; accentZ = 0.0; accentX = 0.0255;
        break;
      }
      case 'sniper': { // marksman rifle: round receiver, long fluted barrel, thumbhole stock, always a long scope
        shape([[0.3, 0.054, 0.004], [-0.09, 0.054], [-0.13, 0.088, 0.02], [-0.335, 0.098, 0.01], [-0.36, 0.094, 0.006], [-0.362, -0.02, 0.006], [-0.33, -0.024, 0.006], [-0.12, -0.075, 0.03], [-0.085, -0.088, 0.006], [-0.045, -0.088, 0.005], [-0.036, -0.072, 0.006], [-0.012, 0.002, 0.006], [0.12, 0.004, 0.01], [0.29, 0.014, 0.01], [0.302, 0.032, 0.006]],
          0.046, m.polyTan, { b: 0.007, holes: [[[-0.056, 0.024, 0.008], [-0.078, -0.058, 0.01], [-0.11, -0.054, 0.012], [-0.14, 0.03, 0.015], [-0.118, 0.05, 0.01]]] }); // thumbhole stock
        box(0.048, 0.118, 0.016, 0, 0.037, -0.369, m.rubber);                                                     // butt pad
        shape([[-0.004, 0.006], [0.058, 0.006], [0.054, -0.01, 0.008], [0.04, -0.02, 0.006], [0.008, -0.019, 0.005], [-0.004, -0.006, 0.004]], 0.016, m.park, { b: 0.002, holes: [[[0.006, 0.003], [0.047, 0.003], [0.044, -0.007, 0.004], [0.036, -0.013, 0.003], [0.01, -0.012, 0.003]]] }); // trigger guard
        k.trig(0.024, 0.0, m.park);
        k.part('mag', 0, 0.02, 0.085);
        box(0.026, 0.045, 0.05, 0, 0.0, 0.085, m.park); box(0.028, 0.006, 0.054, 0, -0.025, 0.085, m.poly);        // box magazine
        k.part(null);
        cyl(0.019, 0.22, 0, 0.065, 0.03, m.steel, 28); cyl(0.0205, 0.01, 0, 0.065, 0.13, m.steel, 28);            // round receiver + front ring
        k.part('bolt', 0, 0.065, -0.04);
        cyl(0.011, 0.026, 0, 0.065, -0.093, m.steel, 20, 0.016);                                                   // bolt shroud
        k.part(null);
        pbox(0.002, 0.012, 0.05, 0.0186, 0.07, 0.03, m.black);                                                     // ejection port
        k.part('bolt', 0, 0.065, -0.04);
        const bh = cylX(0.0042, 0.036, 0.036, 0.058, -0.04, m.steel, 14); bh.rotation.z = -0.5; sph(0.0085, 0.056, 0.047, -0.04, m.steel); // bolt handle + knob
        k.part(null);
        cyl(0.011, 0.5, 0, 0.065, 0.39, m.steel, 24);                                                              // barrel
        for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; pbox(0.003, 0.003, 0.3, Math.cos(a) * 0.0105, 0.065 + Math.sin(a) * 0.0105, 0.36, m.black); } // flutes
        cyl(0.017, 0.06, 0, 0.065, 0.665, m.park, 8); for (let i = 0; i < 3; i++) cylX(0.004, 0.036, 0, 0.065, 0.65 + i * 0.012, m.black); // muzzle brake
        box(0.02, 0.012, 0.02, 0, 0.012, 0.285, m.steel);                                                          // bipod mount
        for (const s of [-1, 1]) { const leg = cyl(0.004, 0.18, s * 0.012, 0.012, 0.37, m.steel, 8); leg.rotation.x = -0.12; } // folded bipod
        box(0.022, 0.006, 0.2, 0, 0.085, 0.03, m.park);                                                            // scope base
        for (const dz of [-0.06, 0.06]) { box(0.014, 0.024, 0.012, 0, 0.096, 0.03 + dz, m.park); k.ring(0.0175, 0.0035, 0, 0.122, 0.03 + dz, m.park); } // scope rings
        const tube = (r, len, x, y, z, r2 = r) => { const t = new THREE.Mesh(SS.geo(`tb2${r}_${r2}_${len}`, () => new THREE.CylinderGeometry(r2, r, len, 28, 1, true).rotateX(PI / 2)), m.steel); t.position.set(x, y, z); g.add(t); return t; }; // open tubes: aiming looks straight through
        tube(0.016, 0.26, 0, 0.122, 0.03);                                                                         // long scope
        tube(0.017, 0.07, 0, 0.122, 0.19, 0.027); tube(0.027, 0.03, 0, 0.122, 0.235);
        tube(0.02, 0.05, 0, 0.122, -0.115, 0.016);
        k.ring(0.027, 0.002, 0, 0.122, 0.25, m.steel); k.ring(0.02, 0.0028, 0, 0.122, -0.14, m.rubber);              // objective rim, eyecup
        const lensF = new THREE.Mesh(SS.geo('snLensF', () => new THREE.CircleGeometry(0.025, 18)), m.lens); lensF.position.set(0, 0.122, 0.251); g.add(lensF);
        const lensB = new THREE.Mesh(SS.geo('snLensB', () => new THREE.CircleGeometry(0.018, 18)), m.lens); lensB.position.set(0, 0.122, -0.141); lensB.rotation.y = PI; g.add(lensB);
        cylY(0.009, 0.02, 0, 0.145, 0.03, m.steel, 20); cylY(0.0095, 0.006, 0, 0.151, 0.03, m.rubber, 20);         // elevation turret
        cylX(0.009, 0.02, 0.022, 0.122, 0.03, m.steel, 20); cylX(0.0095, 0.006, 0.028, 0.122, 0.03, m.rubber, 20);  // windage turret
        cylX(0.008, 0.016, -0.02, 0.122, 0.03, m.steel, 20);                                                       // parallax knob
        g.userData.scope = true;
        sight = [0, 0.122, -0.04]; fore = [0, 0.01, 0.2]; mag = [0, -0.01, 0.085];
        k.point('muzzle', 0, 0.065, 0.7); k.point('eject', 0.03, 0.066, 0.04);
        accentLen = 0.2; accentY = 0.03; accentZ = 0.13; accentX = 0.0235;
        break;
      }
      case 'battle': { // battle rifle: wood furniture, straight 20-round mag, slotted flash hider
        shape([[-0.095, 0.04], [0.155, 0.04], [0.158, 0.084, 0.004], [0.15, 0.09, 0.003], [-0.08, 0.09, 0.006], [-0.095, 0.078, 0.008]], 0.04, m.steel, { b: 0.0035 }); // receiver
        pbox(0.0016, 0.016, 0.05, 0.0202, 0.07, 0.05, m.black);
        k.part('chand', -0.034, 0.07, 0.08);
        cylX(0.004, 0.03, -0.034, 0.07, 0.08, m.steel); sph(0.006, -0.05, 0.07, 0.08, m.steel);                    // charging handle
        k.part(null);
        shape([[-0.07, 0.042], [0.122, 0.042], [0.122, 0.016, 0.003], [0.118, 0.004, 0.003], [0.064, 0.004, 0.003], [0.058, 0.008, 0.004], [0.056, -0.004, 0.007], [0.042, -0.011, 0.006], [0.012, -0.009, 0.004], [0.004, 0.006, 0.004], [-0.03, 0.012, 0.006], [-0.068, 0.026, 0.006]],
          0.036, m.park, { b: 0.0025, holes: [[[0.014, 0.017], [0.048, 0.017], [0.047, 0.005, 0.004], [0.04, -0.002, 0.003], [0.016, -0.002, 0.003]]] }); // trigger group, magwell, guard
        k.part('mag', 0, 0.008, 0.091);
        k.mag(m.park, { z: 0.091, y: 0.008, h: 0.1, d: 0.048, w: 0.03, curve: 0.006, base: m.poly });
        k.part(null);
        shape([[0.158, 0.075], [0.42, 0.075, 0.006], [0.426, 0.034, 0.008], [0.4, 0.028, 0.006], [0.158, 0.03, 0.004]], 0.046, m.wood, { b: 0.008 }); // handguard
        for (let i = 0; i < 4; i++) pbox(0.026, 0.002, 0.014, 0, 0.0752, 0.22 + i * 0.05, m.black);
        box(0.048, 0.05, 0.008, 0, 0.052, 0.43, m.steel);                                                          // handguard cap
        cyl(0.006, 0.2, 0, 0.088, 0.33, m.steel, 12); box(0.018, 0.032, 0.02, 0, 0.076, 0.44, m.park);             // gas tube + block
        cyl(0.009, 0.2, 0, 0.065, 0.52, m.steel, 20);                                                              // barrel
        cyl(0.013, 0.06, 0, 0.065, 0.645, m.park, 6);                                                              // flash hider
        for (let i = 0; i < 4; i++) pbox(0.0275, 0.002, 0.04, 0, 0.065, 0.65, m.black, 0, 0, (i * PI) / 4);
        cyl(0.005, 0.062, 0, 0.065, 0.646, m.black, 8);
        box(0.014, 0.02, 0.014, 0, 0.072, 0.6, m.park); box(0.026, 0.008, 0.012, 0, 0.082, 0.6, m.park);           // front sight with ears
        for (const s of [-1, 1]) box(0.004, 0.022, 0.006, s * 0.011, 0.094, 0.6, m.park);
        pbox(0.003, 0.016, 0.003, 0, 0.093, 0.6, m.park);
        k.grip(m.wood, -0.025, -0.04, { rake: 0.35, w: 0.032, h: 0.085, d: 0.045 });
        k.trig(0.03, 0.01, m.park);
        shape([[-0.07, 0.03], [-0.092, 0.082, 0.01], [-0.12, 0.08, 0.02], [-0.345, 0.07, 0.008], [-0.347, -0.02, 0.008], [-0.22, -0.006, 0.05], [-0.13, 0.016, 0.03], [-0.08, 0.022, 0.01]], 0.042, m.wood, { b: 0.008 }); // stock
        box(0.044, 0.094, 0.014, 0, 0.025, -0.353, m.rubber);
        if (rar >= 4) { rail(0.12, 0, 0.093, 0.03); k.scope(0, 0.096, 0.03); sight = [0, 0.128, -0.01]; }
        else if (optic) { rail(0.12, 0, 0.093, 0.03); k.redDot(0, 0.096, 0.03); sight = [0, 0.126, 0.01]; }
        else { box(0.018, 0.022, 0.014, 0, 0.1, -0.06, m.park); sight = [0, 0.104, -0.08]; }
        fore = [0, 0.02, 0.3]; mag = [0, -0.07, 0.1];
        k.point('muzzle', 0, 0.065, 0.68); k.point('eject', 0.03, 0.07, 0.05);
        accentLen = 0.18; accentY = 0.065; accentZ = 0.03; accentX = 0.0205;
        break;
      }
    }
    const skinned = !!(skin && SS.Skins && SS.WSKIN[skin]);
    if (!forged) dressGun(g, type, rar, { accentLen, accentY, accentZ, accentX }, skinned);
    g.userData.sight = new V3(...sight); g.userData.fore = new V3(...fore); g.userData.mag = new V3(...mag);
    const GZ = { revolver: -0.04, rifle: -0.045, lmg: -0.045, sniper: -0.045, battle: -0.04, dbarrel: -0.03, shotgun: -0.03 }; // where the hand closes round the grip
    g.userData.grip = new V3(0, -0.03, GZ[type] !== undefined ? GZ[type] : -0.012);
    g.userData.type = type;
    if (forged) forgeGun(g, type, { accentLen, accentY, accentZ, accentX });
    if (skinned) SS.Skins.apply(g, skin, ctx, { accentLen, accentY, accentZ });
    return g;
  };
  // a gun in a body's right hand (third person, teammates, the menu): the grip inside the closed fingers, index on the trigger
  // A melee weapon in a fist, in the weapon's space: the handle through it (its z), the thumb side toward the head and its x turned
  // the way first person shows it (xs 1: the right fist; -1: the left, a mirror image). First and third person hold it the same way.
  SS.MELEE_POSE = { pitch: 0.98, lean: 0.3, roll: Math.PI }; // at rest in first person: held up and across the body, the edge facing away from you
  SS.meleeFist = function (xs) {
    const MP = SS.MELEE_POSE, toGun = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, MP.lean)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(MP.pitch, PI, MP.roll))).invert();
    const z = new V3(0, 0, 1), x = new V3(0, 0.2 * xs, xs).normalize().applyQuaternion(toGun);
    x.addScaledVector(z, -x.dot(z)).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new V3().crossVectors(z, x), z));
  };
  SS.MELEE_TP_SCALE = 1.35; // a size up in third person, so it reads from behind
  SS.seatGun = function (gun) {
    if (gun.userData.melee) { // the right fist round the handle where first person holds it: the head out of the thumb side, the edge toward the knuckles
      const s = SS.MELEE_TP_SCALE, zR = (gun.userData.hands || [0])[0], q = SS.meleeFist(1).invert();
      gun.scale.setScalar(s); gun.quaternion.copy(q);
      gun.position.set(0, 0, zR * s).applyQuaternion(q).negate().add(new V3(0.026, -0.08, 0)); return gun;
    }
    if (!gun.userData.grip) gun.userData.grip = new V3(0, -0.03, SS.findGripZ(gun)); // the wonder weapons: find it on the model
    gun.rotation.set(Math.PI / 2, 0, 0);
    gun.position.set(0.03, -0.066 + gun.userData.grip.z, 0.025); return gun;
  };
  // Where a gun's grip is, by casting rays at the model across it at grip height: the solid column nearest the guess
  SS.findGripZ = function (gun, guess = -0.012) {
    const parts = [], rc = new THREE.Raycaster(), hits = [];
    gun.traverse((o) => { if (o.isMesh && !o.userData.noProbe) parts.push(o); });
    gun.updateMatrixWorld(true);
    const M = gun.matrixWorld, inv = M.clone().invert();
    for (let z = -0.14; z <= 0.06; z += 0.004) {
      rc.set(new V3(-0.3, -0.05, z).applyMatrix4(M), new V3(1, 0, 0).transformDirection(M)); rc.far = 1;
      const h = rc.intersectObjects(parts, false)[0]; hits.push(!!(h && h.point.applyMatrix4(inv).x < 0.03));
    }
    let best = null;
    for (let i = 0; i < hits.length;) {
      if (!hits[i]) { i++; continue; }
      let j = i; while (j < hits.length && hits[j]) j++;
      const z0 = -0.14 + i * 0.004, z1 = -0.14 + (j - 1) * 0.004, mid = (z0 + z1) / 2;
      if (z1 - z0 < 0.12 && (best === null || Math.abs(mid - guess) < Math.abs(best - guess))) best = mid;
      i = j;
    }
    return best !== null && Math.abs(best - guess) < 0.06 ? best : guess;
  };
})(window.SS);
